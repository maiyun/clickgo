import * as clickgo from '../clickgo';
import * as lCore from './core';
import * as lDom from './dom';
import * as lTask from './task';
import type {
    IAuthDriver,
    IAuthGrant,
    IAuthRequestOptions,
    IAuthSession,
    IAutostartDriver,
    IClipboardDriver,
    IDbDriver,
    IFileDialogDriver,
    IHostContext,
    IHostProvider,
    INotifyDriver,
    IOpenFilesInfo,
    IPermissionDriver,
    ISecretDriver,
    IStorageDriver,
    IStorageFsDriver,
    ITrayDriver,
    IUpdateDriver,
    IWindowDriver,
    TColorScheme,
    THostCapability,
    THostMode,
    THostServiceHandler,
    TThemePolicy,
} from './host/types';
import {
    createWebAppDataDriver,
    createWebClipboardDriver,
    createWebFileDialogDriver,
    createWebNotifyDriver,
    createWebStorageDriver,
    createWebUpdateDriver,
    isWebAppDataSupported,
    releaseWebFiles,
    releaseWebUpdateState,
    webOpenUrl,
} from './host/web';
import { createWebDbDriver, isWebDbSupported, type IWebDbDriver } from './host/web-db';
import { createNativeHostProvider, createNativeStorageFsDriver } from './host/native';

export * from './host/types';
export { createWebUpdateDriver } from './host/web';

// ================
// --- 内部状态 ---
// ================

let sysId = '';
let initialized = false;
let explicitMode: THostMode | null = null;
let explicitThemePolicy: TThemePolicy | null = null;

let storageDriver: IStorageDriver = createWebStorageDriver();
let appDataDriver: IStorageFsDriver | null = null;
let appDataExplicit = false;
let secretDriver: ISecretDriver | null = null;
let localFsDriver: IStorageFsDriver | null = null;
let fileDialogDriver: IFileDialogDriver = createWebFileDialogDriver(() => sysId);
let dbDriver: IDbDriver | null = null;
let dbExplicit = false;
let defaultWebAppDataDriver: IStorageFsDriver | null = null;
let defaultWebDbDriver: IWebDbDriver | null = null;
let clipboardDriver: IClipboardDriver = createWebClipboardDriver();
let notifyDriver: INotifyDriver = createWebNotifyDriver();
let openUrlDriver: (ctx: IHostContext, url: string) => Promise<boolean> = webOpenUrl;
let authDriver: IAuthDriver | null = null;
const serviceHandlers = new Map<string, THostServiceHandler>();
const taskReleaseListeners = new Set<(taskId: string) => void>();
let updateDriver: IUpdateDriver | null = null;
let updateExplicit = false;
let defaultWebUpdateDriver: IUpdateDriver | null = null;
let autostartDriver: IAutostartDriver | null = null;
let reloadDriver: ((ctx: IHostContext) => Promise<boolean>) | null = null;
let reloadExplicit = false;
let permissionDriver: IPermissionDriver | null = null;
let trayDriver: ITrayDriver | null = null;
let windowDriver: IWindowDriver | null = null;

// ================
// --- 公开 API ---
// ================

/**
 * --- 初始化系统级 ID，仅能设置一次 ---
 * @param id 系统级 ID
 * @returns 无返回值
 */
export function initSysId(id: string): void {
    if (sysId) {
        return;
    }
    sysId = id;
}

/**
 * --- 按当前运行环境初始化默认宿主驱动；Native 环境自动装配 Rust 宿主适配器 ---
 * @returns 无返回值
 */
export function init(): void {
    if (initialized) {
        return;
    }
    initialized = true;
    if (clickgo.isNative()) {
        applyProvider(createNativeHostProvider());
    }
}

/**
 * --- 由宿主 Boot 注册或覆写宿主驱动（供 MAIYUN.RUN 等 WebOS 或定制网页壳接管能力） ---
 * @param current 仅允许系统级 sysId 调用
 * @param provider 要覆写的宿主驱动集合，未提供的域保留框架默认实现
 * @returns 是否注册成功
 */
export function register(current: string, provider: IHostProvider): boolean {
    if (!sysId || current !== sysId) {
        return false;
    }
    init();
    applyProvider(provider);
    return true;
}

/**
 * --- 获取当前宿主运行形态；未显式覆写时按 Native 环境与当前是否挂载系统任务栏动态推导 ---
 * @returns standalone（独立网页）、native（桌面壳）或 desktop（挂载系统任务栏的桌面环境）
 */
export function getMode(): THostMode {
    if (explicitMode !== null) {
        return explicitMode;
    }
    if (clickgo.isNative()) {
        return 'native';
    }
    return hasSystemTask() ? 'desktop' : 'standalone';
}

/**
 * --- 获取当前宿主的主题作用域策略；未显式覆写时随系统任务栏挂载自动切至 task-only ---
 * @returns global 或 task-only
 */
export function getThemePolicy(): TThemePolicy {
    if (explicitThemePolicy !== null) {
        return explicitThemePolicy;
    }
    return (explicitMode === 'desktop' || hasSystemTask()) ? 'task-only' : 'global';
}

/**
 * --- 设置宿主亮暗色策略，同步驱动 clickgo.dom.is.dark（WebOS 切换主题时调用，让跟随系统的应用同步变色） ---
 * @param current 仅允许系统级 sysId 调用
 * @param scheme system 跟随真实 OS/浏览器，light/dark 固定为宿主当前明暗态
 * @returns 是否设置成功
 */
export function setColorScheme(current: string, scheme: TColorScheme): boolean {
    if (!sysId || current !== sysId) {
        return false;
    }
    return lDom.setColorScheme(sysId, scheme);
}

/**
 * --- 读取当前宿主亮暗色策略 ---
 * @returns system、light 或 dark
 */
export function getColorScheme(): TColorScheme {
    return lDom.getColorScheme();
}

/**
 * --- 查询当前宿主是否具备某项能力，替代业务侧零散的 isNative() 判断 ---
 * @param capability 能力标识
 * @param current 可选任务或窗体；查询 'update' 时传入可精确判断当前应用是否声明了独立网页更新源
 * @returns 当前宿主是否支持该能力
 */
export function can(capability: THostCapability, current?: lCore.TCurrent): boolean {
    switch (capability) {
        case 'storage':
            return Boolean(storageDriver);
        case 'secret':
            return Boolean(secretDriver);
        case 'fs.storage':
            return Boolean(getStorageFsDriver());
        case 'fs.appdata':
            return Boolean(getAppDataDriver());
        case 'dialog.open':
            return Boolean(fileDialogDriver.open);
        case 'dialog.save':
            return Boolean(fileDialogDriver.save);
        case 'db':
            return Boolean(getDbDriver());
        case 'clipboard':
            return Boolean(clipboardDriver);
        case 'notify':
            return Boolean(notifyDriver);
        case 'openUrl':
            return Boolean(openUrlDriver);
        case 'auth':
            return Boolean(authDriver);
        case 'tray':
            return Boolean(trayDriver) || hasSystemTask();
        case 'window.host':
            return Boolean(windowDriver);
        case 'update': {
            if (updateExplicit) {
                return Boolean(updateDriver);
            }
            if (getMode() !== 'standalone') {
                return false;
            }
            if (current !== undefined) {
                return Boolean(resolveContext(current)?.update?.trim());
            }
            return typeof lTask.hasUpdateFeedTask === 'function' ? lTask.hasUpdateFeedTask() : false;
        }
        case 'autostart':
            return Boolean(autostartDriver);
        case 'mcp':
        case 'net.raw':
            return clickgo.isNative();
        default:
            return false;
    }
}

/**
 * --- 由框架将当前任务或窗体解析为可信宿主上下文；任务不存在或正在退出时返回 null ---
 * @param current 任务 ID、App、Form 或 sysId
 * @returns 可信上下文；无效或已退出任务返回 null
 */
export function resolveContext(current: lCore.TCurrent): IHostContext | null {
    const taskId = typeof current === 'string' ? current : current?.taskId;
    if (!taskId) {
        return null;
    }
    if (sysId && taskId === sysId) {
        return {
            'taskId': sysId,
            'appId': 'clickgo.system',
            'hasStableAppId': true,
            'path': '/clickgo/',
            'isSys': true,
        };
    }
    const task = lTask.getOrigin(taskId);
    if (!task || task.ending) {
        return null;
    }
    const hasStableAppId = Boolean(task.appId);
    const appConfig = task.app?.config;
    return {
        'taskId': task.id,
        'appId': task.appId ?? task.path,
        'hasStableAppId': hasStableAppId,
        'path': task.path,
        'version': appConfig?.version ?? '',
        'update': typeof appConfig?.update === 'string' ? appConfig.update : '',
        'isSys': false,
    };
}

/**
 * --- 统一向应用投递外部文件打开请求（Native 文件关联/拖入或 MAIYUN.RUN 双击云盘文件） ---
 * @param current 仅允许系统级 sysId 调用
 * @param paths 完整 ClickGo 标准路径列表（如 /storage/... 或 /mounted/...）
 * @param info 请求来源与标识
 * @param targetTaskId 指定目标任务 ID；省略时按系统事件广播给 Boot 与授权任务
 * @param access 自动授予目标任务的单文件权限，默认 'w'（允许编辑后保存回原文件），只读场景可传 'r'
 * @returns 是否成功进入分发
 */
export async function dispatchOpenFiles(
    current: string,
    paths: string[],
    info: IOpenFilesInfo,
    targetTaskId?: string,
    access: 'r' | 'w' = 'w'
): Promise<boolean> {
    if (!sysId || current !== sysId) {
        return false;
    }
    const validPaths = paths.filter((p): p is string => typeof p === 'string' && p.startsWith('/'));
    if (validPaths.length === 0) {
        return false;
    }
    if (targetTaskId) {
        grantFilePermissions(targetTaskId, validPaths, access);
    }
    await lCore.trigger('openFiles', sysId, {
        'paths': validPaths,
        'info': { ...info },
        'targetTaskId': targetTaskId,
    });
    return true;
}

/**
 * --- 宿主统一身份入口（独立网页与 Native 默认未注册，WebOS 等平台宿主可通过 host.register({ auth }) 接入） ---
 */
export const auth = {
    /** --- 返回当前宿主声明的身份体系标识（未接入时返回空串） --- */
    getProvider: (): string => authDriver?.provider ?? '',
    /** --- 读取当前宿主非敏感登录态（宿主未接入或任务无效返回 null） --- */
    getSession: async (current: lCore.TCurrent): Promise<IAuthSession | null> => {
        if (!authDriver) {
            return null;
        }
        const ctx = resolveContext(current);
        if (!ctx) {
            return null;
        }
        try {
            const session = await authDriver.getSession(ctx);
            if (!session) {
                return null;
            }
            return {
                ...session,
                'provider': session.provider || authDriver.provider,
                ...(session.extra ? { 'extra': { ...session.extra } } : {}),
            };
        }
        catch {
            return null;
        }
    },
    /** --- 向宿主申请按可信 appId 签发的应用级授权凭据（未登录时可由宿主弹出统一登录窗） --- */
    request: async (current: lCore.TCurrent, options: IAuthRequestOptions = {}): Promise<IAuthGrant | null> => {
        if (!authDriver) {
            return null;
        }
        const ctx = resolveContext(current);
        if (!ctx) {
            return null;
        }
        try {
            const grant = await authDriver.requestAuth(ctx, {
                'interactive': true,
                ...options,
            });
            if (!grant) {
                return null;
            }
            return {
                ...grant,
                'provider': grant.provider || authDriver.provider,
                ...(grant.session ? { 'session': { ...grant.session } } : {}),
                ...(grant.extra ? { 'extra': { ...grant.extra } } : {}),
            };
        }
        catch {
            return null;
        }
    },
    /** --- 宿主在登录/登出/切换账号后调用（仅允许 sysId），向全部运行中的应用广播 onAuthChanged --- */
    notifyChanged: async (current: string, session: IAuthSession): Promise<boolean> => {
        if (!sysId || current !== sysId) {
            return false;
        }
        const normalized: IAuthSession = {
            ...session,
            'loggedIn': Boolean(session.loggedIn),
            'provider': session.provider || (authDriver?.provider ?? ''),
            ...(session.extra ? { 'extra': { ...session.extra } } : {}),
        };
        await lCore.trigger('authChanged', sysId, normalized);
        return true;
    },
};

/**
 * --- 检查当前宿主是否注册了指定命名空间的扩展服务 ---
 * @param namespace 服务命名空间（如 'maiyun.pay'）
 * @returns 是否已注册
 */
export function hasService(namespace: string): boolean {
    return typeof namespace === 'string' && serviceHandlers.has(namespace);
}

/**
 * --- 列出当前宿主已注册的全部扩展服务命名空间 ---
 * @returns 命名空间数组
 */
export function listServices(): string[] {
    return Array.from(serviceHandlers.keys());
}

/**
 * --- 调用宿主注册的自定义扩展服务（如 'maiyun.pay.checkout'），框架自动注入可信 ctx ---
 * @param current 当前任务或窗体
 * @param service 服务调用名（支持已注册命名空间 + '.action' 或精确命名空间）
 * @param payload 可选请求载荷
 * @returns 服务返回结果；未注册、任务无效或异常返回 null
 */
export async function invokeService<T = any>(
    current: lCore.TCurrent,
    service: string,
    payload?: Record<string, any>
): Promise<T | null> {
    if (typeof service !== 'string' || !service) {
        return null;
    }
    const ctx = resolveContext(current);
    if (!ctx) {
        return null;
    }
    const resolved = resolveServiceHandler(service);
    if (!resolved) {
        return null;
    }
    try {
        return await resolved.handler(ctx, resolved.action, payload) as T;
    }
    catch {
        return null;
    }
}

/**
 * --- 由宿主向应用分发自定义扩展服务事件（仅允许 sysId 调用），触发 onHostServiceEvent ---
 * @param current 仅允许系统级 sysId 调用
 * @param service 服务命名空间
 * @param event 事件名
 * @param data 可选事件数据
 * @param targetTaskId 指定目标任务 ID；省略时广播给全部运行中任务与 Boot
 * @returns 是否成功进入分发
 */
export async function emitServiceEvent(
    current: string,
    service: string,
    event: string,
    data?: any,
    targetTaskId?: string
): Promise<boolean> {
    if (!sysId || current !== sysId || !service || !event) {
        return false;
    }
    await lCore.trigger('hostServiceEvent', sysId, {
        'service': service,
        'event': event,
        'data': data,
        'targetTaskId': targetTaskId,
    });
    return true;
}

/**
 * --- 读取已解析的 KV 存储驱动（框架内部模块使用） ---
 * @internal
 */
export function getStorageDriver(): IStorageDriver {
    return storageDriver;
}

/**
 * --- 读取已解析的密钥驱动（框架内部模块使用） ---
 * @internal
 */
export function getSecretDriver(): ISecretDriver | null {
    return secretDriver;
}

/**
 * --- 读取本地 /storage/ 文件系统驱动；严格限定仅在真实本地（Native）环境可用 ---
 * @internal
 */
export function getStorageFsDriver(): IStorageFsDriver | null {
    if (!clickgo.isNative()) {
        return null;
    }
    localFsDriver ??= createNativeStorageFsDriver();
    return localFsDriver;
}

/**
 * --- 读取已解析的文件对话框驱动（框架内部模块使用） ---
 * @internal
 */
export function getFileDialogDriver(): IFileDialogDriver {
    return fileDialogDriver;
}

/**
 * --- 读取应用私有数据目录 /appdata/ 驱动（未显式覆写时在网页端默认使用 OPFS） ---
 * @internal
 */
export function getAppDataDriver(): IStorageFsDriver | null {
    if (appDataExplicit) {
        return appDataDriver;
    }
    if (!isWebAppDataSupported()) {
        return null;
    }
    defaultWebAppDataDriver ??= createWebAppDataDriver();
    return defaultWebAppDataDriver;
}

/**
 * --- 读取已解析的数据库驱动；未显式覆写且浏览器支持 Worker + OPFS 时返回懒加载 SQLite WASM 驱动 ---
 * @internal
 */
export function getDbDriver(): IDbDriver | null {
    if (dbExplicit) {
        return dbDriver;
    }
    if (!isWebDbSupported()) {
        return null;
    }
    defaultWebDbDriver ??= createWebDbDriver({
        getCdn: (): string => clickgo.getCdn(),
    });
    return defaultWebDbDriver;
}

/**
 * --- 读取已解析的剪贴板驱动（框架内部模块使用） ---
 * @internal
 */
export function getClipboardDriver(): IClipboardDriver {
    return clipboardDriver;
}

/**
 * --- 读取已解析的通知驱动（框架内部模块使用） ---
 * @internal
 */
export function getNotifyDriver(): INotifyDriver {
    return notifyDriver;
}

/**
 * --- 读取已解析的外链打开驱动（框架内部模块使用） ---
 * @internal
 */
export function getOpenUrlDriver(): (ctx: IHostContext, url: string) => Promise<boolean> {
    return openUrlDriver;
}

/**
 * --- 读取已解析的应用更新驱动；独立网页未显式覆写时默认提供读取 latest.json 的内置驱动 ---
 * @internal
 */
export function getUpdateDriver(): IUpdateDriver | null {
    if (updateExplicit) {
        return updateDriver;
    }
    if (getMode() === 'standalone') {
        defaultWebUpdateDriver ??= createWebUpdateDriver();
        return defaultWebUpdateDriver;
    }
    return null;
}

/**
 * --- 读取已解析的自启驱动（框架内部模块使用） ---
 * @internal
 */
export function getAutostartDriver(): IAutostartDriver | null {
    return autostartDriver;
}

/**
 * --- 读取已解析的应用重载驱动；仅独立网页默认支持刷新页面，多任务桌面须由宿主覆写以免误刷整个桌面 ---
 * @internal
 */
export function getReloadDriver(): ((ctx: IHostContext) => Promise<boolean>) | null {
    if (reloadExplicit) {
        return reloadDriver;
    }
    if (getMode() === 'standalone' && typeof window !== 'undefined' && typeof window.location?.reload === 'function') {
        return (): Promise<boolean> => {
            window.location.reload();
            return Promise.resolve(true);
        };
    }
    return null;
}

/**
 * --- 读取已解析的权限审批驱动（框架内部模块使用） ---
 * @internal
 */
export function getPermissionDriver(): IPermissionDriver | null {
    return permissionDriver;
}

/**
 * --- 读取已解析的外部托盘同步驱动（框架内部模块使用） ---
 * @internal
 */
export function getTrayDriver(): ITrayDriver | null {
    return trayDriver;
}

/**
 * --- 读取已解析的宿主窗口代理驱动（框架内部模块使用） ---
 * @internal
 */
export function getWindowDriver(): IWindowDriver | null {
    return windowDriver;
}

/**
 * --- 判断指定序号窗体是否由外部宿主窗口代理（框架内部模块使用） ---
 * @internal
 */
export function isWindowManaged(findex: number): boolean {
    return windowDriver ? windowDriver.isManaged(findex) : false;
}

/**
 * --- 为任务授予单文件隐式读写权限（文件框选中或宿主打开文件后调用） ---
 * @internal
 */
export function grantFilePermissions(taskId: string, paths: string[], access: 'r' | 'w'): void {
    if (!sysId || taskId === sysId) {
        return;
    }
    const runtime = lTask.getRuntime(sysId, taskId);
    if (!runtime) {
        return;
    }
    for (const p of paths) {
        const perm = `fs.${p}${access}`;
        if (!runtime.permissions.includes(perm)) {
            runtime.permissions.push(perm);
        }
    }
}

/**
 * --- 注册任务结束时的宿主资源清理回调（框架内部模块使用） ---
 * @param listener 清理回调
 * @internal
 */
export function onTaskRelease(listener: (taskId: string) => void): void {
    taskReleaseListeners.add(listener);
}

/**
 * --- 任务结束时清理宿主层为其分配的临时资源（如 Web 虚拟文件句柄） ---
 * @internal
 */
export function releaseTaskResources(taskId: string): void {
    releaseWebFiles(taskId);
    releaseWebUpdateState(taskId);
    if (defaultWebDbDriver) {
        defaultWebDbDriver.releaseTask(taskId).catch(() => {});
    }
    for (const listener of taskReleaseListeners) {
        try {
            listener(taskId);
        }
        catch {
            // --- 单个模块清理异常不阻断其余资源释放 ---
        }
    }
}

// ================
// --- 内部辅助函数 ---
// ================

function hasSystemTask(): boolean {
    return Boolean(lTask.systemTaskInfo?.taskId);
}

function resolveServiceHandler(service: string): {
    'namespace': string;
    'action': string;
    'handler': THostServiceHandler;
} | null {
    const direct = serviceHandlers.get(service);
    if (direct) {
        return { 'namespace': service, 'action': '', 'handler': direct };
    }
    let bestNs = '';
    for (const ns of serviceHandlers.keys()) {
        if (service.startsWith(`${ns}.`) && ns.length > bestNs.length) {
            bestNs = ns;
        }
    }
    if (!bestNs) {
        return null;
    }
    const handler = serviceHandlers.get(bestNs);
    if (!handler) {
        return null;
    }
    return {
        'namespace': bestNs,
        'action': service.slice(bestNs.length + 1),
        'handler': handler,
    };
}

function applyProvider(provider: IHostProvider): void {
    if (provider.mode !== undefined) {
        explicitMode = provider.mode;
    }
    if (provider.themePolicy !== undefined) {
        explicitThemePolicy = provider.themePolicy;
    }
    if (provider.storage !== undefined) {
        storageDriver = provider.storage;
    }
    if (provider.appdata !== undefined) {
        appDataExplicit = true;
        appDataDriver = provider.appdata;
    }
    if (provider.secret !== undefined) {
        secretDriver = provider.secret;
    }
    if (provider.fileDialog !== undefined) {
        fileDialogDriver = provider.fileDialog;
    }
    if (provider.db !== undefined) {
        dbExplicit = true;
        dbDriver = provider.db;
    }
    if (provider.clipboard !== undefined) {
        clipboardDriver = provider.clipboard;
    }
    if (provider.notify !== undefined) {
        notifyDriver = provider.notify;
    }
    if (provider.openUrl !== undefined) {
        openUrlDriver = provider.openUrl;
    }
    if (provider.auth !== undefined) {
        authDriver = provider.auth;
    }
    if (provider.services !== undefined) {
        for (const [ns, handler] of Object.entries(provider.services)) {
            if (!ns) {
                continue;
            }
            if (handler === null) {
                serviceHandlers.delete(ns);
            }
            else if (typeof handler === 'function') {
                serviceHandlers.set(ns, handler);
            }
        }
    }
    if (provider.update !== undefined) {
        updateExplicit = true;
        updateDriver = provider.update;
    }
    if (provider.autostart !== undefined) {
        autostartDriver = provider.autostart;
    }
    if (provider.reload !== undefined) {
        reloadExplicit = true;
        reloadDriver = provider.reload;
    }
    if (provider.permission !== undefined) {
        permissionDriver = provider.permission;
    }
    if (provider.tray !== undefined) {
        trayDriver = provider.tray;
    }
    if (provider.window !== undefined) {
        windowDriver = provider.window;
    }
}
