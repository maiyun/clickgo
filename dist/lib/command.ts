import * as lCore from './core';
import * as lTask from './task';
import * as lData from './command/data';
import * as lWebMcp from './command/webmcp';
import * as lGuide from './command/guide';
import * as lFile from './command/file';
import * as lNative from './native';
import type {
    TJson, TResult, IContext, IMetadata, IDefinition, IInfo, IAgentOptions,
    TWebMcpStatus, IAgentInfo, IBridge, IPageBridge,
} from './command/types';

export { showPalette } from './command/palette';
export { showAgentGuide } from './command/agent-guide';
export type { IFileInfo, IFileOptions, IFileChunk } from './command/file';
export type {
    TJson, ISchema, TResult, IContext, IMetadata, IDefinition, IInfo, IBridge, IPageBridge,
    IAgentOptions, TWebMcpStatus, TWebMcpRegistrationStatus, IAgentInfo,
} from './command/types';

/** --- 命令注册表内部条目 --- */
interface IEntry {
    'id': number;
    'metadata': IMetadata;
    'formId': string;
    'panelId': string;
    'exposed': boolean;
    'concurrent': boolean;
    'permissions': string[];
    'enabled'?: IDefinition['enabled'];
    'execute': IDefinition['execute'];
    'controllers': Set<AbortController>;
}

/** --- 按 App 隔离的命令注册表 --- */
const registries = new Map<string, Map<string, IEntry>>();

/** --- 命令实例自增标识，用于区分同名重注册 --- */
let entryId = 0;

/** --- 页面级 WebMCP 接口可用状态 --- */
let webMcpStatus: TWebMcpStatus | undefined;

/** --- 浏览器 WebMCP 工具发布器 --- */
const webPublisher = lWebMcp.create<IEntry>({
    'getCommands': (taskId) => [...registries.get(taskId)?.values() ?? []].filter(entry => entry.exposed),
    'isCurrent': (taskId, entry) => registries.get(taskId)?.get(entry.metadata.name) === entry,
    'execute': (taskId, entry, args, options) => executeAgent(taskId, entry.metadata.name, args, options),
});

/**
 * --- 初始化页面级 WebMCP 接入状态，由框架在执行 Boot.main 前自动调用 ---
 * @returns 无返回值
 */
export function init(): void {
    getWebMcpContext();
}

/**
 * --- 构造成功结果 ---
 * @param data 可跨入口传输的 JSON 数据
 * @param files 本次命令明确交付的框架文件，可省略；不能传入其他 App 的文件
 * @returns 成功结果
 */
export function success<T extends TJson>(data: T, files?: lFile.IFileInfo[]): TResult<T> {
    return files === undefined ? { 'ok': true, 'data': data } : { 'ok': true, 'data': data, 'files': files };
}

/**
 * --- 构造业务失败结果，不抛异常 ---
 * @param code 稳定的业务错误码
 * @param message 可公开的错误说明
 * @returns 失败结果
 */
export function failure(code: string, message: string): TResult<never> {
    return { 'ok': false, 'error': { 'code': code, 'message': message } };
}

/**
 * --- 主动释放旧导出的缓存，释放后代理不能继续读取；不删除磁盘文件 ---
 * @param current 文件所属的 App/Form/Panel，Form/Panel 只能释放自身范围
 * @param fileId 先前交付的文件标识
 * @returns 是否找到并释放，已释放或不属于当前范围为 false
 */
export function releaseFile(current: lCore.TCurrent, fileId: string): boolean {
    return lFile.release(owner(current), fileId);
}

/** --- 清理所属范围时的框架级扩展回调集合（如 automation 会话与缓存回收） --- */
const clearListeners = new Set<(taskId: string, formId: string, panelId: string) => void>();

/** --- 框架保留 UI 命令前缀，禁止业务代码占用 --- */
const RESERVED_UI_PREFIX = 'clickgo.ui.';

/**
 * --- 注册所属范围清理监听（供框架内部模块随 Form/Panel/Task 销毁联动回收） ---
 * @internal
 * @param listener 清理回调
 * @returns 无返回值
 */
export function onClearOwner(listener: (taskId: string, formId: string, panelId: string) => void): void {
    clearListeners.add(listener);
}

/**
 * --- 注册框架保留系统命令（如 clickgo.ui.* 自动化命令），与业务命令共用校验、权限、WebMCP 与 Native MCP ---
 * @internal
 * @param current 所属任务或范围
 * @param definition 保留命令定义
 * @returns 是否注册成功
 */
export function registerSystemCommand<T extends Record<string, TJson>>(
    current: lCore.TCurrent,
    definition: IDefinition<T>
): boolean {
    return registerDefinition(current, definition);
}

/**
 * --- 注册命令；重复名称、不支持的 schema 或已销毁的实例返回 false ---
 * @param current 所属任务/Form/Panel；销毁时自动移除其命令
 * @param definition 元数据、可用条件与唯一业务执行函数
 * @returns 是否注册成功
 */
export function register<T extends Record<string, TJson>>(
    current: lCore.TCurrent, definition: IDefinition<T>
): boolean {
    if (definition?.name === lFile.READ_COMMAND || definition?.name?.startsWith(RESERVED_UI_PREFIX)) {
        return false;
    }
    return registerDefinition(current, definition);
}

/**
 * --- 取消尚在执行的命令并解除注册；取消是协作式，不回滚已产生的业务效果 ---
 * @param current 所属任务/Form/Panel
 * @param name 命令名称
 * @returns 是否找到并移除命令
 */
export function unregister(current: lCore.TCurrent, name: string): boolean {
    const { taskId, formId, panelId } = owner(current);
    const registry = registries.get(taskId);
    const entry = registry?.get(name);
    if (!entry || formId && entry.formId !== formId || panelId && entry.panelId !== panelId) {
        return false;
    }
    registry!.delete(name);
    for (const controller of entry.controllers) {
        controller.abort();
    }
    if (!registry!.size) {
        registries.delete(taskId);
    }
    if (entry.exposed) {
        webPublisher.refresh(taskId);
    }
    return true;
}

/**
 * --- 清理所属 Panel、Form 或整个任务的命令 ---
 * @param current 所属任务/Form/Panel
 * @returns 无返回值
 */
export function clear(current: lCore.TCurrent): void {
    const { taskId, formId, panelId } = owner(current);
    clearOwner(taskId, formId, panelId);
}

/**
 * --- 框架生命周期使用的按所属范围清理入口 ---
 * @internal
 * @param taskId 所属任务
 * @param formId 所属 Form，不传时清理任务
 * @param panelId 所属 Panel，不传时清理整个 Form
 * @returns 无返回值
 */
export function clearOwner(taskId: string, formId = '', panelId = ''): void {
    lFile.clear({ 'taskId': taskId, 'formId': formId, 'panelId': panelId });
    const registry = registries.get(taskId);
    let removedExposed = false;
    if (registry) {
        for (const [name, entry] of registry) {
            if ((!formId || entry.formId === formId) && (!panelId || entry.panelId === panelId)) {
                registry.delete(name);
                for (const controller of entry.controllers) {
                    controller.abort();
                }
                if (entry.exposed) {
                    removedExposed = true;
                }
            }
        }
        if (!registry.size) {
            registries.delete(taskId);
        }
    }
    if (!formId) {
        disconnectWebMcp(taskId);
    }
    else if (removedExposed) {
        webPublisher.refresh(taskId);
    }
    for (const listener of clearListeners) {
        listener(taskId, formId, panelId);
    }
}

/**
 * --- 获取独立元数据和当前状态，不导出业务函数 ---
 * @param current 所属应用
 * @returns 命令列表
 */
export function list(current: lCore.TCurrent): IInfo[] {
    const { taskId } = owner(current);
    const infos: IInfo[] = [];
    const panelCache = new Map<string, boolean>();
    for (const entry of registries.get(taskId)?.values() ?? []) {
        let reason: string;
        try {
            reason = disabledReason(taskId, entry, false, panelCache);
        }
        catch {
            reason = 'Availability check failed';
        }
        infos.push({
            ...lData.copy(entry.metadata),
            'taskId': taskId,
            'formId': entry.formId,
            'exposed': entry.exposed,
            'panelId': entry.panelId,
            'enabled': !reason,
            'disabledReason': reason,
            'running': entry.controllers.size,
        });
    }
    return infos;
}

/**
 * --- 获取仍可调用的 App 标识与名称，供网页及 Native 代理发现目标 ---
 * @returns 未开始退出的 App 列表
 */
export function listTasks(): Array<{ 'id': string; 'name': string; }> {
    return lTask.getList().filter(info => {
        const task = lTask.getOrigin(info.id);
        return task && !task.ending;
    }).map(info => ({ 'id': info.id, 'name': info.name }));
}

/**
 * --- 获取当前环境的统一接入信息，不另行维护命令清单或启用服务 ---
 * @param current 限定目标 App；省略时由代理发现并选择 App
 * @param options 是否主动导出 HTTP 连接凭据，默认不包含
 * @returns 独立信息；目标已退出为 null，无权限导出凭据为 false
 */
export async function getAgentInfo(
    current?: lCore.TCurrent,
    options: IAgentOptions = {}
): Promise<IAgentInfo | null | false> {
    const taskId = current === undefined ? null : owner(current).taskId;
    if (taskId !== null && !listTasks().some(app => app.id === taskId)) {
        return null;
    }
    let http: lNative.IMcpInfo | null = null;
    if (options.includeMcpCredentials) {
        if (current === undefined) {
            return false;
        }
        const info = await lNative.getMcpInfo(current);
        if (info === false) {
            return false;
        }
        http = info;
    }
    const native = await lNative.getCommandEntry();
    const apps = listTasks().filter(app => taskId === null || app.id === taskId);
    if (taskId !== null && !apps.length) {
        return null;
    }
    const location = document.location;
    const url = location?.protocol === 'http:' || location?.protocol === 'https:'
        ? `${location.origin}${location.pathname}` : null;
    const supported = getWebMcpContext() !== null;
    const publication = supported ? webPublisher.describe(apps.map(app => app.id)) : null;
    return {
        'schemaVersion': 1,
        'apps': apps,
        'targetTaskId': taskId,
        'browser': { 'url': url, 'api': 'window[\'clickgo\'][\'command\']' },
        'webMcp': {
            'supported': supported,
            'status': supported ? 'ready' : 'unsupported',
            'registrationStatus': publication?.registrationStatus ?? null,
            'publishedTaskIds': publication?.publishedTaskIds ?? [],
        },
        'native': native,
        'http': http,
    };
}

/**
 * --- 生成简短英文接入说明，不嵌入临时 App ID；代理通过接口实时发现 ---
 * @param current 校验当前 App 生命周期与凭据导出权限；省略时生成页面通用说明
 * @param options 是否主动导出 HTTP 连接凭据，默认不包含
 * @returns Markdown 说明；目标已退出为 null，无权限导出凭据为 false
 */
export async function getAgentGuide(
    current?: lCore.TCurrent,
    options: IAgentOptions = {}
): Promise<string | null | false> {
    const info = await getAgentInfo(current, options);
    if (info === null || info === false) {
        return info;
    }
    return lGuide.format(info);
}

/**
 * --- 应用界面直接执行已注册的业务命令 ---
 * @param current 所属任务/Form
 * @param name 命令名称
 * @param args 参数，默认空对象
 * @param options 取消信号
 * @returns 业务结果
 */
export function execute(
    current: lCore.TCurrent,
    name: string,
    args: Record<string, TJson> = {},
    options: { 'signal'?: AbortSignal; } = {}
): Promise<TResult> {
    return run(owner(current).taskId, name, args, options.signal, 'user', false);
}

/**
 * --- 代理直接按 taskId 执行公开命令，与界面共用校验和业务执行器 ---
 * @param taskId 目标 App
 * @param name 命令名称
 * @param args 参数，默认空对象
 * @param options 取消信号
 * @returns 结构化结果；未公开或不存在的命令返回 not-found
 */
export function executeAgent(
    taskId: string,
    name: string,
    args: Record<string, TJson> = {},
    options: { 'signal'?: AbortSignal; } = {}
): Promise<TResult> {
    return run(taskId, name, args, options.signal, 'agent', true);
}

/**
 * --- 创建绑定单个 App 的可复用代理接口，调用方无需反复传入 taskId ---
 * @param current 所属应用
 * @returns 不可修改的桥接接口
 */
export function createBridge(current: lCore.TCurrent): IBridge {
    const { taskId } = owner(current);
    return Object.freeze({
        'taskId': taskId,
        'list': () => list(taskId).filter(info => info.exposed),
        'execute': (
            name: string,
            args: Record<string, TJson> = {},
            options: { 'signal'?: AbortSignal; } = {}
        ) => executeAgent(taskId, name, args, options),
    });
}

/**
 * --- 网页入口直接读取框架的任务及命令状态，无需应用或宿主重复发布与清理 ---
 * @returns 不可修改的网页命令接口
 */
export function createPageBridge(): IPageBridge {
    return Object.freeze({
        'getAgentInfo': (taskId?: string) => getAgentInfo(taskId),
        'getAgentGuide': (taskId?: string) => getAgentGuide(taskId),
        'listTasks': listTasks,
        'list': (taskId: string) => {
            const task = lTask.getOrigin(taskId);
            return task && !task.ending ? list(taskId).filter(info => info.exposed) : [];
        },
        'execute': executeAgent,
    });
}

/**
 * --- 手动将当前 App 已公开的命令发布到浏览器 WebMCP ---
 * 公开命令注册或移除时框架自动同步，通常无需调用。
 * 仅在发布失败需重试、主动撤销后需恢复，或浏览器稍后才提供 WebMCP 接口时调用。
 * 同一浏览器接口下保留已发布工具，只补齐缺失项；不重置 App 的命令或业务状态。
 * @param current 所属应用
 * @returns 是否发布成功；浏览器不支持、App 已退出、发布中途撤销或注册失败时返回 false
 */
export async function connectWebMcp(current: lCore.TCurrent): Promise<boolean> {
    const publication = publishWebMcp(owner(current).taskId);
    return publication?.pending ?? false;
}

/**
 * --- 撤销当前 App 的 WebMCP 工具；不改变页面级接入状态，下次公开命令注册时自动发布 ---
 * @param current 所属应用
 * @returns 无返回值
 */
export function disconnectWebMcp(current: lCore.TCurrent): void {
    const { taskId } = owner(current);
    webPublisher.disconnect(taskId);
}

/**
 * --- 提取任务、Form 与 Panel 标识 ---
 * @param current 调用者实例或任务 ID
 * @returns 规范化的所属范围
 */
function owner(current: lCore.TCurrent): { 'taskId': string; 'formId': string; 'panelId': string; } {
    if (typeof current === 'string') {
        return { 'taskId': current, 'formId': '', 'panelId': '' };
    }
    return {
        'taskId': current.taskId,
        'formId': 'formId' in current ? current.formId : '',
        'panelId': 'panelId' in current ? current.panelId : '',
    };
}

/**
 * --- 检查命令当前是否不可用并返回原因文本 ---
 * @param taskId 所属任务
 * @param entry 注册条目
 * @param ignoreRunning 是否忽略并发运行检查
 * @returns 不可用原因，可用时返回空串
 */
function disabledReason(
    taskId: string,
    entry: IEntry,
    ignoreRunning = false,
    panelCache?: Map<string, boolean>
): string {
    const task = lTask.getOrigin(taskId);
    const form = task?.forms[entry.formId];
    if (!task || task.ending || entry.formId && (!form || form.closed)) {
        return 'Owner is no longer available';
    }
    if (entry.panelId) {
        const cacheKey = `${entry.formId}\0${entry.panelId}`;
        let panelExists = panelCache?.get(cacheKey);
        if (panelExists === undefined) {
            panelExists = Boolean(form?.vapp._container.querySelector(`[data-panel-id="${entry.panelId}"]`));
            panelCache?.set(cacheKey, panelExists);
        }
        if (!panelExists) {
            return 'Owner is no longer available';
        }
    }
    if (!ignoreRunning && !entry.concurrent && entry.controllers.size) {
        return 'Command is running';
    }
    const state = entry.enabled ? entry.enabled() : true;
    if (state === true) {
        return '';
    }
    return typeof state === 'string' && state ? state : 'Command is disabled';
}

/**
 * --- 内部注册命令实现，供公开注册及框架保留文件读取命令共用 ---
 * @param current 所属任务/Form/Panel
 * @param definition 命令定义
 * @returns 是否注册成功
 */
function registerDefinition<T extends Record<string, TJson>>(
    current: lCore.TCurrent,
    definition: IDefinition<T>
): boolean {
    const { taskId, formId, panelId } = owner(current);
    const task = lTask.getOrigin(taskId);
    const form = task?.forms[formId];
    if (!task || task.ending || formId && (!form || form.closed) ||
        panelId && !form?.vapp._container.querySelector(`[data-panel-id="${panelId}"]`)) {
        return false;
    }
    const metadata = lData.readMetadata(definition);
    const registry = registries.get(taskId);
    if (metadata === false || registry?.has(metadata.name)) {
        return false;
    }
    const entry: IEntry = {
        'id': ++entryId,
        'metadata': metadata,
        'formId': formId,
        'panelId': panelId,
        'exposed': definition.exposed === true,
        'concurrent': definition.concurrent === true,
        'permissions': [...definition.permissions ?? []],
        'enabled': definition.enabled,
        'execute': definition.execute as IDefinition['execute'],
        'controllers': new Set(),
    };
    const target = registry ?? new Map<string, IEntry>();
    target.set(metadata.name, entry);
    registries.set(taskId, target);
    if (entry.exposed) {
        publishWebMcp(taskId);
    }
    return true;
}

/**
 * --- 统一执行入口，处理参数校验、权限检查、取消信号与导出文件提交 ---
 * @param taskId 所属 App
 * @param name 命令名称
 * @param args 原始参数
 * @param signal 外部取消信号
 * @param source 调用来源
 * @param exposedOnly 是否仅允许执行公开命令
 * @returns 结构化命令结果
 */
async function run(
    taskId: string,
    name: string,
    args: Record<string, TJson>,
    signal: AbortSignal | undefined,
    source: IContext['source'],
    exposedOnly: boolean
): Promise<TResult> {
    const entry = registries.get(taskId)?.get(name);
    if (!entry || exposedOnly && !entry.exposed) {
        return failure('not-found', 'Command was not found');
    }
    if (signal?.aborted) {
        return failure('cancelled', 'Command was cancelled');
    }
    const controller = new AbortController();
    const createdFiles: string[] = [];
    const retainedFiles = new Set<string>();
    const abort = (): void => {
        controller.abort();
    };
    try {
        const input = lData.readInput(args, entry.metadata.inputSchema);
        if (!input.ok) {
            return input;
        }
        const reason = disabledReason(taskId, entry);
        if (reason) {
            return failure('unavailable', reason);
        }
        entry.controllers.add(controller);
        signal?.addEventListener('abort', abort, { 'once': true });
        for (const permission of entry.permissions) {
            const allowed = (await lTask.checkPermission(taskId, permission))[0];
            if (controller.signal.aborted) {
                return failure('cancelled', 'Command was cancelled');
            }
            if (!allowed) {
                return failure('permission-denied', 'Command permission was denied');
            }
        }
        if (controller.signal.aborted || registries.get(taskId)?.get(name) !== entry) {
            return failure('cancelled', 'Command was cancelled');
        }
        const currentReason = disabledReason(taskId, entry, true);
        if (currentReason) {
            return failure('unavailable', currentReason);
        }
        const result: unknown = await entry.execute(input.data, {
            'taskId': taskId,
            'formId': entry.formId,
            'panelId': entry.panelId,
            'source': source,
            'signal': controller.signal,
            'createFile': (blob, options) => {
                if (controller.signal.aborted || !entry.controllers.has(controller) ||
                    registries.get(taskId)?.get(name) !== entry) {
                    return false;
                }
                const file = lFile.create(
                    { 'taskId': taskId, 'formId': entry.formId, 'panelId': entry.panelId },
                    blob,
                    options
                );
                if (file !== false) {
                    createdFiles.push(file.fileId);
                }
                return file;
            },
        });
        if (controller.signal.aborted) {
            return failure('cancelled', 'Command was cancelled');
        }
        const output = lData.readResult(result, entry.metadata.outputSchema);
        if (output.ok && output.files?.length) {
            const files = lFile.commit(taskId, output.files, entry.exposed);
            if (files === false) {
                return failure('invalid-output', 'Command returned an unavailable file');
            }
            output.files = files;
            if (entry.exposed) {
                ensureFileReader(taskId);
            }
            for (const file of files) {
                retainedFiles.add(file.fileId);
            }
        }
        return output;
    }
    catch {
        return failure('execution-failed', 'Command execution failed');
    }
    finally {
        for (const fileId of createdFiles) {
            if (!retainedFiles.has(fileId)) {
                lFile.remove(taskId, fileId);
            }
        }
        entry.controllers.delete(controller);
        signal?.removeEventListener('abort', abort);
    }
}

/**
 * --- 按需为已交付导出文件的 App 注册保留文件读取命令 ---
 * @param taskId 所属 App
 * @returns 无返回值
 */
function ensureFileReader(taskId: string): void {
    if (registries.get(taskId)?.has(lFile.READ_COMMAND)) {
        return;
    }
    registerDefinition(taskId, {
        'name': lFile.READ_COMMAND,
        'title': 'Read an exported file',
        'description': 'Read the exact file returned in a command result files list. ' +
            'Use its fileId, start at byte offset 0 and use readChunkSize as length. ' +
            'Decode each Base64 data segment and append bytes until nextOffset is null. ' +
            'Files expire after 10 minutes or when their Panel, Form or App closes. ' +
            'Keep binary content out of chat; do not regenerate a file because a browser download event was missed.',
        'inputSchema': {
            'type': 'object',
            'properties': {
                'fileId': { 'type': 'string', 'minLength': 1, 'maxLength': 64 },
                'offset': { 'type': 'integer', 'minimum': 0, 'default': 0 },
                'length': {
                    'type': 'integer',
                    'minimum': 1,
                    'maximum': lFile.MAX_CHUNK_BYTES,
                    'default': lFile.DEFAULT_CHUNK_BYTES,
                },
            },
            'required': ['fileId'],
            'additionalProperties': false,
        },
        'exposed': true,
        'concurrent': true,
        'annotations': {
            'readOnlyHint': true,
            'idempotentHint': true,
            'openWorldHint': false,
            'untrustedContentHint': true,
        },
        'execute': async (args, context) => {
            const chunk = await lFile.read(taskId, args['fileId'] as string, {
                'offset': args['offset'] as number | undefined,
                'length': args['length'] as number | undefined,
                'signal': context.signal,
            });
            return chunk === false
                ? failure('file-unavailable', 'The exported file expired or its owner closed')
                : success({ ...chunk, 'file': { ...chunk.file } });
        },
    });
}

/**
 * --- 读取浏览器 WebMCP 接口并在页面接入状态变化时触发全局事件 ---
 * @returns 可用的 WebMCP 接口，不支持时返回 null
 */
function getWebMcpContext(): lWebMcp.IContext | null {
    const context = (document as unknown as {
        'modelContext'?: lWebMcp.IContext;
    }).modelContext;
    const status = typeof context?.registerTool === 'function' ? 'ready' : 'unsupported';
    if (webMcpStatus !== status) {
        webMcpStatus = status;
        lCore.trigger('webMcpStatusChanged', status).catch(() => { });
    }
    return status === 'ready' ? context ?? null : null;
}

/**
 * --- 在任务存活且浏览器支持 WebMCP 时发布或同步该任务的工具 ---
 * @param taskId 所属 App
 * @returns 发布记录，不可发布时返回 null
 */
function publishWebMcp(taskId: string): lWebMcp.IPublication<IEntry> | null {
    const task = lTask.getOrigin(taskId);
    const context = getWebMcpContext();
    if (!task || task.ending || context === null) {
        return null;
    }
    return webPublisher.publish(taskId, context);
}
