import * as lCommand from './command';
import * as lControl from './control';
import { executeAction, isFormLoading } from './automation/actions';
import { captureForm } from './automation/capture';
import * as lOverlay from './automation/overlay';
import {
    clearSnapshotCache, collectSnapshot, resolveForm, UI_COMMAND_PREFIX,
} from './automation/snapshot';
import type {
    IActOptions, IActResult, IBatchResult, IBatchStep, ICaptureOptions, ICaptureResult,
    IDangerConfirmRequest, ISession, ISessionAct, ISnapshotNode, ISnapshotResult,
    IStartOptions, IWaitOptions, TAutomationResult, TDangerConfirmHandler, TTarget,
} from './automation/types';

export type {
    TAction, TScrollDirection, IRect, IOptionSummary, IAutomationNotice, ISnapshotPanel,
    ISnapshotNode, ISnapshotResult, IStartOptions, IActOptions, IActResult,
    IBatchStep, IBatchResult, ICaptureOptions, ICaptureResult, IWaitOptions,
    IDangerConfirmRequest, TDangerConfirmHandler,
    TTarget, ISession, ISessionAct, TAutomationResult,
} from './automation/types';

/** --- MCP 自动启动会话时的默认空闲自动收起毫秒数 --- */
const DEFAULT_MCP_IDLE_MS = 15000;

/** --- 单次批量顺序执行允许的最大指令步数 --- */
export const MAX_BATCH_STEPS = 20;

/** --- 内部活跃会话状态（同一时刻仅允许一个可视化指针场景） --- */
interface IActiveSession {
    'taskId': string;
    'formId': string;
    'controller': AbortController;
    'idleTimeout': number;
    'idleTimer'?: ReturnType<typeof setTimeout>;
    'externalSignal'?: AbortSignal;
    'onExternalAbort'?: () => void;
    'active': boolean;
}

/** --- 系统级 ID，保留用于校验框架初始化 --- */
let sysId = '';

/** --- 当前正在运行的可视化自动化会话 --- */
let activeSession: IActiveSession | null = null;

/** --- 已自动向 clickgo.command 挂接 UI 保留命令的 taskId 集合 --- */
const exposedTasks = new Set<string>();

/** --- 任务级高危控件确认处理器（按 taskId 隔离，随任务销毁自动清理） --- */
const taskDangerConfirmHandlers = new Map<string, TDangerConfirmHandler>();

/** --- 全局兜底高危控件确认处理器 --- */
let globalDangerConfirmHandler: TDangerConfirmHandler | null = null;

/** --- 是否已向 control.ts 注册语义控件挂载监听 --- */
let controlHookBound = false;

/**
 * --- 初始化系统级 ID 并挂载语义控件自动发现钩子（仅初始化一次） ---
 * @param id 系统级 ID
 * @returns 无返回值
 */
export function initSysId(id: string): void {
    if (sysId) {
        return;
    }
    sysId = id;
    if (!controlHookBound) {
        controlHookBound = true;
        lControl.setSemanticMountHandler((taskId) => {
            notifySemanticControl(taskId);
        });
        lCommand.onClearOwner((taskId, formId, panelId) => {
            if (!panelId) {
                clearOwner(taskId, formId);
            }
        });
    }
}

/** --- 暂停活跃会话的空闲自动结束计时器（等待人工确认期间防止误超时） --- */
function pauseActiveSessionIdle(): void {
    if (activeSession?.idleTimer !== undefined) {
        clearTimeout(activeSession.idleTimer);
        activeSession.idleTimer = undefined;
    }
}

/** --- 按任务优先、全局兜底查找已注册的高危确认处理器 --- */
async function dispatchDangerConfirm(req: IDangerConfirmRequest): Promise<boolean | null | undefined> {
    const taskHandler = taskDangerConfirmHandlers.get(req.taskId);
    if (taskHandler) {
        const res = await taskHandler(req);
        if (res !== null && res !== undefined) {
            return res;
        }
    }
    if (globalDangerConfirmHandler) {
        return globalDangerConfirmHandler(req);
    }
    return undefined;
}

/**
 * --- 注册 ai-danger 高危控件的自定义确认处理器（如路由至 <chat> 底部内联确认卡片） ---
 * 传入 target 时仅绑定到该任务，并在任务销毁时自动清理；省略 target 时作为全局兜底处理器。
 * 处理器返回 true 放行、false 拒绝；返回 null/undefined 时自动回退框架默认确认框。
 * @param handler 确认处理器；传 null 表示移除当前作用域已注册的处理器
 * @param target 可选目标窗体、面板、控件或任务 ID
 * @returns 用于解除本次注册的清理函数
 */
export function setDangerConfirmHandler(
    handler: TDangerConfirmHandler | null,
    target?: TTarget
): () => void {
    if (target === undefined) {
        globalDangerConfirmHandler = handler;
        return () => {
            if (globalDangerConfirmHandler === handler) {
                globalDangerConfirmHandler = null;
            }
        };
    }
    let taskId = '';
    if (typeof target === 'string') {
        const resolved = resolveForm(target);
        taskId = resolved ? resolved.taskId : target;
    }
    else {
        const resolved = resolveForm(target);
        if (resolved) {
            taskId = resolved.taskId;
        }
        else if (target && typeof target === 'object' && 'taskId' in target &&
            typeof (target as { 'taskId'?: unknown; }).taskId === 'string') {
            taskId = (target as { 'taskId': string; }).taskId;
        }
    }
    if (!taskId) {
        return () => { };
    }
    if (!handler) {
        taskDangerConfirmHandlers.delete(taskId);
        return () => { };
    }
    taskDangerConfirmHandlers.set(taskId, handler);
    return () => {
        if (taskDangerConfirmHandlers.get(taskId) === handler) {
            taskDangerConfirmHandlers.delete(taskId);
        }
    };
}

/** --- 重置活跃会话的空闲自动结束计时器 --- */
function touchActiveSession(): void {
    if (!activeSession?.active) {
        return;
    }
    if (activeSession.idleTimer !== undefined) {
        clearTimeout(activeSession.idleTimer);
        activeSession.idleTimer = undefined;
    }
    if (activeSession.idleTimeout > 0) {
        const current = activeSession;
        current.idleTimer = setTimeout(() => {
            if (activeSession === current) {
                stop();
            }
        }, current.idleTimeout);
    }
}

/**
 * --- 判断当前是否存在运行中的可视化自动化会话 ---
 * @param target 可选限定目标任务或窗体
 * @returns 是否处于活跃自动化会话
 */
export function isActive(target?: TTarget): boolean {
    if (!activeSession?.active) {
        return false;
    }
    if (target === undefined) {
        return true;
    }
    const resolved = resolveForm(target);
    if (!resolved) {
        return false;
    }
    return activeSession.taskId === resolved.taskId &&
        (!resolved.formId || activeSession.formId === resolved.formId);
}

/**
 * --- 结束当前可视化自动化会话，中止进行中动作并隐藏顶层虚拟指针 ---
 * @param target 可选限定仅在匹配该任务或窗体时停止
 * @returns 无返回值
 */
export function stop(target?: TTarget): void {
    if (!activeSession) {
        lOverlay.hideOverlay();
        return;
    }
    if (target !== undefined) {
        const resolved = resolveForm(target);
        if (resolved && resolved.taskId !== activeSession.taskId) {
            return;
        }
    }
    const current = activeSession;
    activeSession = null;
    current.active = false;
    if (current.idleTimer !== undefined) {
        clearTimeout(current.idleTimer);
        current.idleTimer = undefined;
    }
    if (current.externalSignal && current.onExternalAbort) {
        current.externalSignal.removeEventListener('abort', current.onExternalAbort);
    }
    if (!current.controller.signal.aborted) {
        current.controller.abort();
    }
    lOverlay.hideOverlay();
}

/**
 * --- 采集目标窗体及其所有当前活动 Panel 的语义快照 ---
 * 仅包含显式标注了 ai-name / data-cg-ai-name 的可见控件，密码框自动脱敏。
 * @param target 目标窗体、面板、控件或任务 ID
 * @returns 语义快照结果
 */
export function snapshot(target: TTarget): TAutomationResult<ISnapshotResult> {
    return collectSnapshot(target);
}

/**
 * --- 执行单个语义控件操作（自动驱动虚拟指针、高亮边框并在命中 ai-danger 时强制人工确认） ---
 * @param target 目标窗体、面板、控件或任务 ID
 * @param options 单步动作配置
 * @returns 单步执行结果
 */
export function act(target: TTarget, options: IActOptions): Promise<TAutomationResult<IActResult>>;
/**
 * --- 顺序执行一组语义指令（支持连续动画/操作与 wait 等待，遇错/取消/Esc 即停） ---
 * @param target 目标窗体、面板、控件或任务 ID
 * @param steps 有序指令数组（单次最多 MAX_BATCH_STEPS 步）
 * @param options 外部取消信号
 * @returns 包含已完成步骤结果与可选中断位置的批量结果
 */
export function act(
    target: TTarget,
    steps: IBatchStep[],
    options?: { 'signal'?: AbortSignal; }
): Promise<TAutomationResult<IBatchResult>>;
export function act(
    target: TTarget,
    input: IActOptions | IBatchStep[],
    options: { 'signal'?: AbortSignal; } = {}
): Promise<TAutomationResult<IActResult | IBatchResult>> {
    if (Array.isArray(input)) {
        return runBatch(target, input, options);
    }
    return executeAction(target, input, {
        'sysId': sysId,
        'sessionSignal': activeSession?.active ? activeSession.controller.signal : undefined,
        'touchActivity': touchActiveSession,
        'pauseIdle': pauseActiveSessionIdle,
        'confirmDanger': dispatchDangerConfirm,
    });
}

/** --- 顺序执行批量 UI 指令的内部实现 --- */
async function runBatch(
    target: TTarget,
    steps: IBatchStep[],
    options: { 'signal'?: AbortSignal; } = {}
): Promise<TAutomationResult<IBatchResult>> {
    if (!Array.isArray(steps) || steps.length === 0) {
        return lCommand.failure('invalid-input', 'steps must be a non-empty array');
    }
    if (steps.length > MAX_BATCH_STEPS) {
        return lCommand.failure('invalid-input', `At most ${MAX_BATCH_STEPS} steps are allowed per batch`);
    }
    const signal = options.signal ?? (activeSession?.active ? activeSession.controller.signal : undefined);
    const results: IActResult[] = [];

    for (let i = 0; i < steps.length; ++i) {
        if (signal?.aborted) {
            return {
                'ok': true,
                'data': {
                    'total': steps.length,
                    'completed': results.length,
                    'done': false,
                    'results': results,
                    'stoppedAt': {
                        'index': i,
                        'code': 'user-aborted',
                        'message': 'Automation session was aborted by user',
                    },
                },
            };
        }
        const step = steps[i];
        if (step.action === 'wait') {
            const waited = await waitFor(target, step.name ?? '', {
                'timeout': step.timeout,
                'signal': step.signal ?? signal,
            });
            if (!waited.ok) {
                return {
                    'ok': true,
                    'data': {
                        'total': steps.length,
                        'completed': results.length,
                        'done': false,
                        'results': results,
                        'stoppedAt': {
                            'index': i,
                            'code': waited.error.code,
                            'message': waited.error.message,
                        },
                    },
                };
            }
            results.push({
                'ref': waited.data.ref,
                'name': waited.data.name,
                'control': waited.data.control,
                'action': 'read',
                ...(waited.data.value !== undefined ? { 'value': waited.data.value } : {}),
                ...(waited.data.label !== undefined ? { 'label': waited.data.label } : {}),
            });
            continue;
        }

        const res = await act(target, {
            ...step,
            'action': step.action,
            'signal': step.signal ?? signal,
        });
        if (!res.ok) {
            return {
                'ok': true,
                'data': {
                    'total': steps.length,
                    'completed': results.length,
                    'done': false,
                    'results': results,
                    'stoppedAt': {
                        'index': i,
                        'code': res.error.code,
                        'message': res.error.message,
                    },
                },
            };
        }
        results.push(res.data);
    }

    return {
        'ok': true,
        'data': {
            'total': steps.length,
            'completed': results.length,
            'done': true,
            'results': results,
        },
    };
}

/**
 * --- 截取目标窗体的可视化图像（零外部依赖，自动脱敏密码框内容） ---
 * @param target 目标窗体、面板、控件或任务 ID
 * @param options 截屏选项
 * @returns 含 Blob、dataUrl 与尺寸的结果
 */
export function capture(target: TTarget, options?: ICaptureOptions): Promise<TAutomationResult<ICaptureResult>> {
    return captureForm(target, options);
}

/**
 * --- 等待指定语义名称的控件在当前活动视图中可见 ---
 * @param target 目标窗体、面板、控件或任务 ID
 * @param name 目标控件的 ai-name
 * @param options 超时、轮询间隔与取消信号
 * @returns 命中后的语义节点；超时返回 timeout
 */
export async function waitFor(
    target: TTarget,
    name: string,
    options: IWaitOptions = {}
): Promise<TAutomationResult<ISnapshotNode>> {
    const wanted = name.trim();
    if (!wanted) {
        return lCommand.failure('invalid-input', 'Control name must not be empty');
    }
    const wantedLower = wanted.toLowerCase();
    const timeout = Math.max(0, options.timeout ?? 5000);
    const interval = Math.max(30, options.interval ?? 120);
    const signal = options.signal ?? (activeSession?.active ? activeSession.controller.signal : undefined);
    const deadline = Date.now() + timeout;

    while (true) {
        if (signal?.aborted) {
            return lCommand.failure('user-aborted', 'Wait was aborted');
        }
        const snap = collectSnapshot(target, { 'includeCommands': false });
        if (!snap.ok) {
            return snap;
        }
        const found = snap.data.nodes.find(n => n.name === wanted) ??
            snap.data.nodes.find(n => n.name.toLowerCase() === wantedLower);
        if (found && !found.disabled && !isFormLoading(target)) {
            touchActiveSession();
            return { 'ok': true, 'data': found };
        }
        if (Date.now() >= deadline) {
            return lCommand.failure('timeout', `Timed out waiting for control "${wanted}"`);
        }
        await new Promise<void>((resolve) => {
            let timer: ReturnType<typeof setTimeout> | undefined;
            const onAbort = (): void => {
                if (timer !== undefined) {
                    clearTimeout(timer);
                }
                resolve();
            };
            timer = setTimeout(() => {
                signal?.removeEventListener('abort', onAbort);
                resolve();
            }, interval);
            signal?.addEventListener('abort', onAbort, { 'once': true });
        });
    }
}

/**
 * --- 启动可视化自动化会话：显示顶层虚拟指针、状态提示条并启用 Esc 一键接管 ---
 * @param target 目标窗体、面板、控件或任务 ID
 * @param options 会话标签、空闲超时与外部取消信号
 * @returns 会话句柄；目标窗体不可用时返回 null
 */
export function start(target: TTarget, options: IStartOptions = {}): ISession | null {
    const resolved = resolveForm(target);
    if (!resolved) {
        return null;
    }
    if (activeSession) {
        stop();
    }
    const controller = new AbortController();
    const state: IActiveSession = {
        'taskId': resolved.taskId,
        'formId': resolved.formId,
        'controller': controller,
        'idleTimeout': Math.max(0, options.idleTimeout ?? 0),
        'active': true,
    };
    if (options.signal) {
        state.externalSignal = options.signal;
        state.onExternalAbort = (): void => {
            if (activeSession === state) {
                stop();
            }
        };
        if (options.signal.aborted) {
            controller.abort();
            state.active = false;
            return null;
        }
        options.signal.addEventListener('abort', state.onExternalAbort, { 'once': true });
    }

    activeSession = state;
    const rect = resolved.rootEl.getBoundingClientRect();
    lOverlay.showOverlay({
        'taskId': resolved.taskId,
        'label': options.label,
        'showStatus': options.showStatus,
        'initialX': rect.width > 0 ? Math.round(rect.left + Math.min(48, rect.width / 4)) : 80,
        'initialY': rect.height > 0 ? Math.round(rect.top + Math.min(48, rect.height / 4)) : 80,
        'onStop': () => {
            if (activeSession === state) {
                stop();
            }
        },
    });
    touchActiveSession();

    const formId = resolved.formId;
    const sessionAct: ISessionAct = ((
        input: IActOptions | IBatchStep[],
        opt?: { 'signal'?: AbortSignal; }
    ): Promise<TAutomationResult<IActResult | IBatchResult>> => {
        if (Array.isArray(input)) {
            return act(formId, input, { 'signal': opt?.signal ?? controller.signal });
        }
        return act(formId, { ...input, 'signal': input.signal ?? controller.signal });
    }) as ISessionAct;

    return {
        'taskId': resolved.taskId,
        'formId': formId,
        'signal': controller.signal,
        'isActive': () => activeSession === state && state.active,
        'snapshot': () => snapshot(formId),
        'act': sessionAct,
        'capture': (capOpt) => capture(formId, capOpt),
        'waitFor': (name, waitOpt) => waitFor(formId, name, { ...waitOpt, 'signal': waitOpt?.signal ?? controller.signal }),
        'stop': () => {
            if (activeSession === state) {
                stop();
            }
        },
    };
}

/**
 * --- 托管运行一段多步 UI 自动化脚本：自动启动虚拟指针场景，并在结束或中断后自动收起指针 ---
 * @param target 目标窗体、面板、控件或任务 ID
 * @param runner 接收会话句柄的异步脚本函数
 * @param options 会话启动配置
 * @returns 脚本返回值；目标窗体不可用时返回 unavailable 失败结果
 */
export async function run<T>(
    target: TTarget,
    runner: (session: ISession) => Promise<T>,
    options: IStartOptions = {}
): Promise<TAutomationResult<T>> {
    const session = start(target, options);
    if (!session) {
        return lCommand.failure('unavailable', 'Target form is not available or has been closed');
    }
    try {
        const data = await runner(session);
        return { 'ok': true, 'data': data };
    }
    catch (err) {
        const msg = err instanceof Error ? err.message : 'Automation script failed';
        return lCommand.failure('execution-failed', msg);
    }
    finally {
        session.stop();
    }
}

/**
 * --- 方式 A：当某 App 挂载了任意标注 ai-name 的语义控件时，自动在 clickgo.command 挂接 UI 保留命令 ---
 * 业务零样板注册，WebMCP、Native MCP、window.clickgo.command 与内置 AI 抽屉天然复用同一套命令出口。
 * @internal
 * @param taskId 所属 App 任务 ID
 * @returns 无返回值
 */
export function notifySemanticControl(taskId: string): void {
    if (!taskId || exposedTasks.has(taskId)) {
        return;
    }
    exposedTasks.add(taskId);

    // --- 1. clickgo.ui.start：显式进入可视化指针操作场景 ---
    lCommand.registerSystemCommand(taskId, {
        'name': `${UI_COMMAND_PREFIX}start`,
        'title': 'Start UI Automation',
        'description': 'Show the top-level virtual cursor and status bar to start an interactive UI automation session on the active form.',
        'exposed': true,
        'inputSchema': {
            'type': 'object',
            'properties': {
                'formId': { 'type': 'string', 'description': 'Optional target form ID; defaults to the active form of this app.' },
                'label': { 'type': 'string', 'description': 'Optional status banner label shown to the user.' },
                'idleTimeout': { 'type': 'integer', 'minimum': 0, 'maximum': 300000, 'description': 'Idle auto-stop timeout in ms (default 15000).' },
            },
            'additionalProperties': false,
        },
        'annotations': { 'readOnlyHint': false, 'idempotentHint': true },
        'execute': (args) => {
            const target = typeof args['formId'] === 'string' && args['formId'] ? args['formId'] : taskId;
            const session = start(target, {
                'label': typeof args['label'] === 'string' ? args['label'] : undefined,
                'idleTimeout': typeof args['idleTimeout'] === 'number' ? args['idleTimeout'] : DEFAULT_MCP_IDLE_MS,
            });
            if (!session) {
                return lCommand.failure('unavailable', 'Target form is not available');
            }
            return lCommand.success({ 'taskId': session.taskId, 'formId': session.formId, 'active': true });
        },
    });

    // --- 2. clickgo.ui.snapshot：只读导出当前 Form 与所有活动 Panel 的语义控件树 ---
    lCommand.registerSystemCommand(taskId, {
        'name': `${UI_COMMAND_PREFIX}snapshot`,
        'title': 'Snapshot Semantic UI',
        'description': 'Inspect the active ClickGo form and all active nested panels, returning only semantically annotated controls (passwords masked) and exposed business commands.',
        'exposed': true,
        'concurrent': true,
        'inputSchema': {
            'type': 'object',
            'properties': {
                'formId': { 'type': 'string', 'description': 'Optional target form ID; defaults to the active form of this app.' },
            },
            'additionalProperties': false,
        },
        'annotations': { 'readOnlyHint': true, 'idempotentHint': true },
        'execute': (args) => {
            const target = typeof args['formId'] === 'string' && args['formId'] ? args['formId'] : taskId;
            return snapshot(target) as unknown as lCommand.TResult;
        },
    });

    // --- 3. clickgo.ui.act：驱动虚拟指针执行单步或一组顺序指令（steps），高危控件程序硬拦截 ---
    const commonActProps: Record<string, lCommand.ISchema> = {
        'ref': { 'type': 'string', 'description': 'Deterministic control ref from clickgo.ui.snapshot (e.g. "e1").' },
        'name': { 'type': 'string', 'description': 'Semantic ai-name of the control (alternative to ref).' },
        'value': {
            'description': 'Input text, toggle boolean, or option value/label for select, nav (auto-expands collapsed groups), and tab controls.',
            'anyOf': [
                { 'type': 'string' },
                { 'type': 'boolean' },
                { 'type': 'array', 'items': { 'type': 'string' } },
            ],
        },
        'label': { 'type': 'string', 'description': 'Optional alias for value when matching by option label.' },
        'clear': { 'type': 'boolean', 'description': 'Clear existing selection before selecting.' },
        'scrollDirection': { 'type': 'string', 'enum': ['up', 'down', 'left', 'right'] },
        'scrollDistance': { 'type': 'integer', 'minimum': 20, 'maximum': 2000 },
        'reason': { 'type': 'string', 'description': 'Optional explanation shown to the user if high-risk confirmation triggers.' },
    };
    const stepItemSchema: lCommand.ISchema = {
        'type': 'object',
        'properties': {
            ...commonActProps,
            'action': { 'type': 'string', 'enum': ['click', 'input', 'select', 'toggle', 'read', 'scroll', 'wait'] },
            'timeout': { 'type': 'integer', 'minimum': 100, 'maximum': 30000, 'description': 'Wait timeout in ms when action="wait".' },
        },
        'additionalProperties': false,
    };
    const parseActArgs = (raw: Record<string, unknown>): IBatchStep => ({
        'ref': typeof raw['ref'] === 'string' ? raw['ref'] : undefined,
        'name': typeof raw['name'] === 'string' ? raw['name'] : undefined,
        'action': typeof raw['action'] === 'string' ? raw['action'] as IBatchStep['action'] : undefined,
        'value': raw['value'] as IBatchStep['value'],
        'label': typeof raw['label'] === 'string' ? raw['label'] : undefined,
        'clear': typeof raw['clear'] === 'boolean' ? raw['clear'] : undefined,
        'scrollDirection': typeof raw['scrollDirection'] === 'string'
            ? raw['scrollDirection'] as IBatchStep['scrollDirection']
            : undefined,
        'scrollDistance': typeof raw['scrollDistance'] === 'number' ? raw['scrollDistance'] : undefined,
        'timeout': typeof raw['timeout'] === 'number' ? raw['timeout'] : undefined,
        'reason': typeof raw['reason'] === 'string' ? raw['reason'] : undefined,
    });

    lCommand.registerSystemCommand(taskId, {
        'name': `${UI_COMMAND_PREFIX}act`,
        'title': 'Operate Semantic UI Control',
        'description': 'Move the virtual pointer to operate one control or an ordered sequence of steps (via steps[]) with click, input, select, toggle, read, scroll, or wait. Stops on first error/cancel; controls marked ai-danger always require explicit human confirmation.',
        'exposed': true,
        'inputSchema': {
            'type': 'object',
            'properties': {
                'formId': { 'type': 'string', 'description': 'Optional target form ID.' },
                'steps': {
                    'type': 'array',
                    'minItems': 1,
                    'maxItems': MAX_BATCH_STEPS,
                    'items': stepItemSchema,
                    'description': 'Optional ordered sequence of actions to play continuously in one call (stops immediately on error, Esc takeover, or cancelled high-risk confirmation).',
                },
                ...commonActProps,
                'action': { 'type': 'string', 'enum': ['click', 'input', 'select', 'toggle', 'read', 'scroll'] },
            },
            'additionalProperties': false,
        },
        'annotations': { 'readOnlyHint': false, 'consequentialHint': true },
        'execute': async (args, context) => {
            const target = typeof args['formId'] === 'string' && args['formId'] ? args['formId'] : taskId;
            // --- 若调用方未显式先调 start，自动进入带空闲收起的指针场景 ---
            if (!isActive(target)) {
                start(target, { 'idleTimeout': DEFAULT_MCP_IDLE_MS });
            }
            if (Array.isArray(args['steps'])) {
                const steps: IBatchStep[] = [];
                for (const raw of args['steps']) {
                    if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
                        steps.push(parseActArgs(raw as Record<string, unknown>));
                    }
                }
                const batchRes = await act(target, steps, { 'signal': context.signal });
                return batchRes as unknown as lCommand.TResult;
            }
            const parsed = parseActArgs(args);
            const res = await act(target, {
                ...parsed,
                'action': parsed.action === 'wait' ? undefined : parsed.action,
                'signal': context.signal,
            });
            return res as unknown as lCommand.TResult;
        },
    });

    // --- 4. clickgo.ui.capture：窗体截屏并复用 clickgo.command 的 createFile 文件交付通道 ---
    lCommand.registerSystemCommand(taskId, {
        'name': `${UI_COMMAND_PREFIX}capture`,
        'title': 'Capture Form Screenshot',
        'description': 'Capture a PNG screenshot of the active ClickGo form (passwords masked) and deliver it as an exported command file.',
        'exposed': true,
        'concurrent': true,
        'inputSchema': {
            'type': 'object',
            'properties': {
                'formId': { 'type': 'string', 'description': 'Optional target form ID.' },
                'includePointer': { 'type': 'boolean', 'description': 'Include the virtual pointer and highlight overlay in the image.' },
            },
            'additionalProperties': false,
        },
        'annotations': { 'readOnlyHint': true, 'idempotentHint': true },
        'execute': async (args, context) => {
            const target = typeof args['formId'] === 'string' && args['formId'] ? args['formId'] : taskId;
            const cap = await captureForm(target, {
                'includePointer': args['includePointer'] === true,
                'format': 'png',
                'includeDataUrl': false,
            });
            if (!cap.ok) {
                return cap;
            }
            const file = context.createFile(cap.data.blob, {
                'fileName': 'clickgo-form.png',
                'mimeType': cap.data.mimeType,
            });
            if (file === false) {
                return lCommand.failure('capture-failed', 'Failed to export captured screenshot file');
            }
            return lCommand.success({
                'width': cap.data.width,
                'height': cap.data.height,
                'mimeType': cap.data.mimeType,
            }, [file]);
        },
    });

    // --- 5. clickgo.ui.stop：显式结束可视化指针会话并立即收起指针 ---
    lCommand.registerSystemCommand(taskId, {
        'name': `${UI_COMMAND_PREFIX}stop`,
        'title': 'Stop UI Automation',
        'description': 'End the active UI automation session and hide the virtual pointer and status bar immediately.',
        'exposed': true,
        'inputSchema': {
            'type': 'object',
            'properties': {},
            'additionalProperties': false,
        },
        'annotations': { 'readOnlyHint': false, 'idempotentHint': true },
        'execute': () => {
            stop(taskId);
            return lCommand.success({ 'active': false });
        },
    });
}

/**
 * --- 框架生命周期清理：窗体或任务销毁时自动回收指针场景、快照引用与保留命令状态 ---
 * @internal
 * @param taskId 所属任务
 * @param formId 所属窗体，不传时清理整个任务
 * @returns 无返回值
 */
export function clearOwner(taskId: string, formId = ''): void {
    clearSnapshotCache(taskId, formId);
    if (activeSession?.taskId === taskId && (!formId || activeSession.formId === formId)) {
        stop();
    }
    if (!formId) {
        exposedTasks.delete(taskId);
        taskDangerConfirmHandlers.delete(taskId);
    }
}
