import * as lCommand from './command';
import * as lControl from './control';
import { executeAction, waitForFormIdle } from './automation/actions';
import { captureForm } from './automation/capture';
import * as lOverlay from './automation/overlay';
import {
    clearSnapshotCache, collectSnapshot, isFormLoading, resolveForm, UI_COMMAND_PREFIX,
} from './automation/snapshot';
import type {
    IActOptions, IActResult, IBatchResult, IBatchStep,
    ICaptureOptions, ICaptureResult, IDangerConfirmRequest, ISession, ISessionAct,
    ISnapshotNode, ISnapshotResult, IStartOptions, IWaitOptions,
    TAction, TAutomationResult, TDangerConfirmHandler, TScrollDirection, TTarget,
} from './automation/types';

export type {
    TAction, TScrollDirection, IRect, IAutomationNotice, ISnapshotPanel,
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

/** --- 已自动挂载 clickgo.ui.* 保留命令的任务集合 --- */
const exposedTasks = new Set<string>();

/** --- 按任务隔离的自定义高危确认处理器（应用内嵌 AI 聊天面板可借此渲染内联确认卡片） --- */
const taskDangerConfirmHandlers = new Map<string, TDangerConfirmHandler>();

/** --- 全局兜底高危确认处理器 --- */
let globalDangerConfirmHandler: TDangerConfirmHandler | null = null;

/** --- 是否已完成生命周期挂接 --- */
let initialized = false;

/**
 * --- 初始化自动化子系统（仅框架启动时调用一次） ---
 * @internal
 * @param id 系统级 ID
 * @returns 无返回值
 */
export function initSysId(id: string): void {
    if (sysId) {
        return;
    }
    sysId = id;
    if (!initialized) {
        initialized = true;
        lControl.setSemanticMountHandler((taskId) => {
            notifySemanticControl(taskId);
        });
        lCommand.onClearOwner((taskId, formId) => {
            clearOwner(taskId, formId);
        });
    }
}

/** --- 暂停活跃会话的空闲自动结束计时器（等待人工确认高危动作期间使用） --- */
function pauseActiveSessionIdle(): void {
    if (activeSession?.idleTimer !== undefined) {
        clearTimeout(activeSession.idleTimer);
        activeSession.idleTimer = undefined;
    }
}

/** --- 按任务路由查找并执行自定义高危确认处理器；未注册或返回 null/undefined 时回退默认确认框 --- */
async function dispatchDangerConfirm(req: IDangerConfirmRequest): Promise<boolean | null | undefined> {
    const handler = taskDangerConfirmHandlers.get(req.taskId) ?? globalDangerConfirmHandler;
    if (!handler) {
        return undefined;
    }
    try {
        return await handler(req);
    }
    catch {
        return false;
    }
}

/**
 * --- 注册自定义高危操作确认处理器（供内嵌 <chat> 面板的应用将确认渲染为底部内联确认卡片） ---
 * @param handler 确认回调；传 null 清除。回调返回 true 放行、false 拒绝，返回 null/undefined 自动回退系统确认框
 * @param target 可选限定目标任务或窗体；省略时作为全局兜底处理器
 * @returns 注销函数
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
    const taskId = typeof target === 'string'
        ? (lFormTaskId(target) ?? target)
        : target.taskId;
    if (!taskId) {
        return () => {};
    }
    if (handler) {
        taskDangerConfirmHandlers.set(taskId, handler);
    }
    else {
        taskDangerConfirmHandlers.delete(taskId);
    }
    return () => {
        if (taskDangerConfirmHandlers.get(taskId) === handler) {
            taskDangerConfirmHandlers.delete(taskId);
        }
    };
}

/** --- 将 formId 解析为所属 taskId（若本身为 taskId 则原样返回） --- */
function lFormTaskId(id: string): string | null {
    const resolved = resolveForm(id);
    return resolved ? resolved.taskId : null;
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
 * --- 采集目标窗体（及活动 Panel、Shadow DOM 与打开浮层）的通用交互快照 ---
 * 无需逐个手写 ai-name，自动发现可见可交互元素，密码自动脱敏，同时返回紧凑文本 tree 视图。
 * @param target 目标窗体、面板、控件或任务 ID
 * @returns 通用交互快照结果
 */
export function snapshot(target: TTarget): TAutomationResult<ISnapshotResult> {
    const res = collectSnapshot(target);
    if (res.ok && activeSession?.active && res.data.taskId === activeSession.taskId) {
        touchActiveSession();
    }
    return res;
}

/**
 * --- 执行单步通用 UI 原子操作（支持 click/dblclick/rightclick/hover/type/press/drag/scroll/wait） ---
 * @param target 目标窗体、面板、控件或任务 ID
 * @param options 单步动作配置
 * @returns 单步执行结果
 */
export function act(target: TTarget, options: IActOptions): Promise<TAutomationResult<IActResult>>;
/**
 * --- 顺序执行一组通用 UI 指令（遇错/取消/Esc 即停） ---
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
    if (input.action === 'wait') {
        return runSingleWait(target, input);
    }
    return executeAction(target, input, {
        'sysId': sysId,
        'sessionSignal': activeSession?.active ? activeSession.controller.signal : undefined,
        'touchActivity': touchActiveSession,
        'pauseIdle': pauseActiveSessionIdle,
        'confirmDanger': dispatchDangerConfirm,
    });
}

/** --- 单步 action="wait" 的统一执行器（支持等元素出现、等 loading 结束或纯延时） --- */
async function runSingleWait(
    target: TTarget,
    step: IActOptions
): Promise<TAutomationResult<IActResult>> {
    const signal = step.signal ?? (activeSession?.active ? activeSession.controller.signal : undefined);
    const wanted = (step.name ?? step.text ?? '').trim();
    if (wanted) {
        const waited = await waitFor(target, wanted, {
            'timeout': step.timeout,
            'signal': signal,
        });
        if (!waited.ok) {
            return waited;
        }
        return {
            'ok': true,
            'data': {
                'action': 'wait',
                'ref': waited.data.ref,
                'role': waited.data.role,
                'name': waited.data.name,
                ...(waited.data.value !== undefined ? { 'value': waited.data.value } : {}),
            },
        };
    }
    if (isFormLoading(target)) {
        await waitForFormIdle(target, step.timeout ?? 5000, signal, touchActiveSession);
    }
    else if (typeof step.timeout === 'number' && step.timeout > 0) {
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
            }, Math.min(30000, step.timeout!));
            signal?.addEventListener('abort', onAbort, { 'once': true });
        });
    }
    if (signal?.aborted) {
        return lCommand.failure('user-aborted', 'Wait was aborted');
    }
    return { 'ok': true, 'data': { 'action': 'wait' } };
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
        const res = step.action === 'wait'
            ? await runSingleWait(target, { ...step, 'signal': step.signal ?? signal })
            : await act(target, { ...step, 'signal': step.signal ?? signal });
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
    if (activeSession?.active) {
        const resolved = resolveForm(target);
        if (resolved?.taskId === activeSession.taskId) {
            touchActiveSession();
        }
    }
    return captureForm(target, options);
}

/**
 * --- 等待指定名称的可见可交互元素就绪（同时等待窗体 loading 结束且非 disabled） ---
 * @param target 目标窗体、面板、控件或任务 ID
 * @param name 目标元素可读名称（支持精确或包含匹配）
 * @param options 超时、轮询间隔与取消信号
 * @returns 命中后的节点；超时返回 timeout
 */
export async function waitFor(
    target: TTarget,
    name: string,
    options: IWaitOptions = {}
): Promise<TAutomationResult<ISnapshotNode>> {
    const wanted = name.trim();
    if (!wanted) {
        return lCommand.failure('invalid-input', 'Target name must not be empty');
    }
    const wantedLower = wanted.toLowerCase();
    const timeout = Math.max(0, options.timeout ?? 5000);
    const interval = Math.max(30, options.interval ?? 100);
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
        const found = snap.data.nodes.find(n => n.name === wanted)
            ?? snap.data.nodes.find(n => n.name.toLowerCase() === wantedLower)
            ?? snap.data.nodes.find(n => n.name.toLowerCase().includes(wantedLower));
        if (found && !found.disabled && !isFormLoading(target)) {
            touchActiveSession();
            return { 'ok': true, 'data': found };
        }
        if (Date.now() >= deadline) {
            return lCommand.failure('timeout', `Timed out waiting for element "${wanted}"`);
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
 * --- 当某 App 挂载窗体或语义元素时，自动在 clickgo.command 挂接通用 clickgo.ui.* 保留命令 ---
 * 业务零样板注册，WebMCP、Native MCP、window.clickgo.command 与内置 AI 抽屉共用同一出口。
 * @internal
 * @param taskId 所属 App 任务 ID
 * @returns 无返回值
 */
export function notifySemanticControl(taskId: string): void {
    if (!taskId || exposedTasks.has(taskId)) {
        return;
    }
    exposedTasks.add(taskId);

    lCommand.registerSystemCommand(taskId, {
        'name': `${UI_COMMAND_PREFIX}start`,
        'title': 'Start UI Automation',
        'description': 'Show the virtual cursor and status bar to start an interactive UI automation session on the active form.',
        'exposed': true,
        'inputSchema': {
            'type': 'object',
            'properties': {
                'formId': { 'type': 'string', 'description': 'Optional target form ID; defaults to the active form.' },
                'label': { 'type': 'string', 'description': 'Optional status banner label shown to the user.' },
                'idleTimeout': { 'type': 'integer', 'minimum': 0, 'maximum': 300000 },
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

    lCommand.registerSystemCommand(taskId, {
        'name': `${UI_COMMAND_PREFIX}snapshot`,
        'title': 'Snapshot Interactive UI',
        'description': 'Inspect the active ClickGo form, active nested panels, Shadow DOM, and open popups, returning all visible interactive elements (passwords masked), a compact tree string, recent notices, and exposed commands.',
        'exposed': true,
        'concurrent': true,
        'inputSchema': {
            'type': 'object',
            'properties': {
                'formId': { 'type': 'string', 'description': 'Optional target form ID; defaults to the active form.' },
            },
            'additionalProperties': false,
        },
        'annotations': { 'readOnlyHint': true, 'idempotentHint': true },
        'execute': (args) => {
            const target = typeof args['formId'] === 'string' && args['formId'] ? args['formId'] : taskId;
            return snapshot(target) as unknown as lCommand.TResult;
        },
    });

    const commonActProps: Record<string, lCommand.ISchema> = {
        'action': {
            'type': 'string',
            'enum': ['click', 'dblclick', 'rightclick', 'hover', 'type', 'press', 'drag', 'scroll', 'wait'],
        },
        'ref': { 'type': 'string', 'description': 'Element ref from clickgo.ui.snapshot (e.g. "e12").' },
        'name': { 'type': 'string', 'description': 'Readable element name (alternative to ref).' },
        'x': { 'type': 'number', 'description': 'Viewport X coordinate (for coordinate-based click/drag/scroll).' },
        'y': { 'type': 'number', 'description': 'Viewport Y coordinate (for coordinate-based click/drag/scroll).' },
        'text': { 'type': 'string', 'description': 'Text to type when action="type".' },
        'clear': { 'type': 'boolean', 'description': 'Clear existing input before typing (default true).' },
        'enter': { 'type': 'boolean', 'description': 'Press Enter after typing (default false).' },
        'key': { 'type': 'string', 'description': 'Key to press when action="press" (e.g. "Enter", "Escape", "Control+a").' },
        'toRef': { 'type': 'string', 'description': 'Destination element ref when action="drag".' },
        'toName': { 'type': 'string', 'description': 'Destination element name when action="drag".' },
        'toX': { 'type': 'number', 'description': 'Destination viewport X when action="drag".' },
        'toY': { 'type': 'number', 'description': 'Destination viewport Y when action="drag".' },
        'dx': { 'type': 'number', 'description': 'Relative horizontal drag offset in px.' },
        'dy': { 'type': 'number', 'description': 'Relative vertical drag offset in px.' },
        'direction': { 'type': 'string', 'enum': ['up', 'down', 'left', 'right'] },
        'distance': { 'type': 'integer', 'minimum': 20, 'maximum': 3000 },
        'timeout': { 'type': 'integer', 'minimum': 50, 'maximum': 30000 },
        'reason': { 'type': 'string', 'description': 'Optional explanation shown if high-risk ai-danger confirmation triggers.' },
    };
    const stepItemSchema: lCommand.ISchema = {
        'type': 'object',
        'properties': commonActProps,
        'additionalProperties': false,
    };
    const parseActArgs = (raw: Record<string, unknown>): IBatchStep => ({
        'action': typeof raw['action'] === 'string' ? raw['action'] as TAction : undefined,
        'ref': typeof raw['ref'] === 'string' ? raw['ref'] : undefined,
        'name': typeof raw['name'] === 'string' ? raw['name'] : undefined,
        'x': typeof raw['x'] === 'number' ? raw['x'] : undefined,
        'y': typeof raw['y'] === 'number' ? raw['y'] : undefined,
        'text': typeof raw['text'] === 'string' ? raw['text'] : undefined,
        'clear': typeof raw['clear'] === 'boolean' ? raw['clear'] : undefined,
        'enter': typeof raw['enter'] === 'boolean' ? raw['enter'] : undefined,
        'key': typeof raw['key'] === 'string' ? raw['key'] : undefined,
        'toRef': typeof raw['toRef'] === 'string' ? raw['toRef'] : undefined,
        'toName': typeof raw['toName'] === 'string' ? raw['toName'] : undefined,
        'toX': typeof raw['toX'] === 'number' ? raw['toX'] : undefined,
        'toY': typeof raw['toY'] === 'number' ? raw['toY'] : undefined,
        'dx': typeof raw['dx'] === 'number' ? raw['dx'] : undefined,
        'dy': typeof raw['dy'] === 'number' ? raw['dy'] : undefined,
        'direction': typeof raw['direction'] === 'string' ? raw['direction'] as TScrollDirection : undefined,
        'distance': typeof raw['distance'] === 'number' ? raw['distance'] : undefined,
        'timeout': typeof raw['timeout'] === 'number' ? raw['timeout'] : undefined,
        'reason': typeof raw['reason'] === 'string' ? raw['reason'] : undefined,
    });

    lCommand.registerSystemCommand(taskId, {
        'name': `${UI_COMMAND_PREFIX}act`,
        'title': 'Operate UI Element',
        'description': 'Drive the virtual pointer and keyboard to run one universal action or a sequence of steps (click, dblclick, rightclick, hover, type, press, drag, scroll, wait). Elements marked ai-danger always require explicit human confirmation.',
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
                },
                ...commonActProps,
            },
            'additionalProperties': false,
        },
        'annotations': { 'readOnlyHint': false, 'consequentialHint': true },
        'execute': async (args, context) => {
            const target = typeof args['formId'] === 'string' && args['formId'] ? args['formId'] : taskId;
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
                return await act(target, steps, { 'signal': context.signal }) as unknown as lCommand.TResult;
            }
            return await act(target, {
                ...parseActArgs(args),
                'signal': context.signal,
            }) as unknown as lCommand.TResult;
        },
    });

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
                'includePointer': { 'type': 'boolean' },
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
