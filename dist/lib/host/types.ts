import type * as lCore from '../core';
import type * as lFs from '../fs';
import type * as lTool from '../tool';
import type * as lTask from '../task';

// ================
// --- 公开类型 ---
// ================

/** --- ClickGo 运行宿主形态 --- */
export type THostMode = 'standalone' | 'native' | 'desktop';

/** --- 主题作用域策略：global 允许应用修改全局主题，task-only 仅限当前任务 --- */
export type TThemePolicy = 'global' | 'task-only';

/** --- 宿主亮暗色策略：system 跟随真实操作系统/浏览器，light/dark 由 WebOS 等宿主主导 --- */
export type TColorScheme = 'system' | 'light' | 'dark';

/** --- 宿主能力探测键 --- */
export type THostCapability =
    'storage' |
    'secret' |
    'fs.storage' |
    'fs.appdata' |
    'dialog.open' |
    'dialog.save' |
    'db' |
    'clipboard' |
    'notify' |
    'openUrl' |
    'auth' |
    'tray' |
    'window.host' |
    'update' |
    'autostart' |
    'mcp' |
    'net.raw';

/** --- 外部文件打开请求来源 --- */
export type TOpenFilesSource = 'startup' | 'second-instance' | 'association' | 'drop' | 'host';

/** --- 外部文件打开事件上下文 --- */
export interface IOpenFilesInfo {
    'requestId': number;
    'source': TOpenFilesSource;
}

/** --- 框架解析后的可信任务上下文，业务代码不可伪造 --- */
export interface IHostContext {
    /** --- 当前任务 ID 或 sysId --- */
    'taskId': string;
    /** --- 应用隔离标识：优先 config.id，缺省回退任务路径 --- */
    'appId': string;
    /** --- 是否具备显式声明的稳定 config.id --- */
    'hasStableAppId': boolean;
    /** --- 应用运行路径 --- */
    'path': string;
    /** --- 当前应用版本字符串（来自 config.json） --- */
    'version'?: string;
    /** --- 当前应用声明的更新清单地址（来自 config.json 的 update） --- */
    'update'?: string;
    /** --- 是否为系统级调用 --- */
    'isSys': boolean;
}

/** --- KV 持久存储允许保存的可序列化 JSON 值 --- */
export type TStorageValue = lTool.TJson | Record<string, any> | any[];

/** --- KV 持久存储值包装，区分不存在与读取失败 --- */
export interface IStoredValue<T extends TStorageValue = TStorageValue> {
    'value': T;
}

/** --- 应用级 KV 持久存储驱动 --- */
export interface IStorageDriver {
    get(ctx: IHostContext, key: string): Promise<IStoredValue | null | false>;
    set(ctx: IHostContext, key: string, value: TStorageValue): Promise<boolean>;
    remove(ctx: IHostContext, key: string): Promise<boolean>;
    keys?(ctx: IHostContext): Promise<string[]>;
    list?(ctx: IHostContext): Promise<Record<string, number>>;
    all?(): Promise<Record<string, number>>;
    clear?(appId: string): Promise<number>;
}

/** --- 加密密钥存储驱动 --- */
export interface ISecretDriver {
    isAvailable(ctx: IHostContext): Promise<boolean>;
    get(ctx: IHostContext, key: string): Promise<string | null | false>;
    set(ctx: IHostContext, key: string, value: string): Promise<boolean>;
    remove(ctx: IHostContext, key: string): Promise<boolean>;
}

/** --- /storage/ 根目录的文件系统驱动，路径为去除 /storage 前缀后的 / 开头标准路径 --- */
export interface IStorageFsDriver {
    getContent?(ctx: IHostContext, path: string, options?: {
        'encoding'?: BufferEncoding;
        'start'?: number;
        'end'?: number;
        'progress'?: (loaded: number, total: number) => void | Promise<void>;
    }): Promise<Blob | string | null>;
    putContent?(ctx: IHostContext, path: string, data: string | Blob, options?: {
        'encoding'?: BufferEncoding | null;
        'mode'?: string | number;
        'flag'?: string | number;
    }): Promise<boolean>;
    readLink?(ctx: IHostContext, path: string, encoding?: BufferEncoding): Promise<string | null>;
    symlink?(ctx: IHostContext, filePath: string, linkPath: string, type?: 'dir' | 'file' | 'junction'): Promise<boolean>;
    unlink?(ctx: IHostContext, path: string): Promise<boolean>;
    stats?(ctx: IHostContext, path: string): Promise<lFs.IStats | null>;
    mkdir?(ctx: IHostContext, path: string, mode?: number): Promise<boolean>;
    rmdir?(ctx: IHostContext, path: string): Promise<boolean>;
    chmod?(ctx: IHostContext, path: string, mod: string | number): Promise<boolean>;
    rename?(ctx: IHostContext, oldPath: string, newPath: string): Promise<boolean>;
    readDir?(ctx: IHostContext, path: string, encoding?: BufferEncoding): Promise<lFs.IDirent[]>;
    copyFile?(ctx: IHostContext, src: string, dest: string): Promise<boolean>;
}

/** --- 文件选择/保存对话框扩展名过滤项 --- */
export interface IFileDialogFilter {
    'name': string;
    'accept': string[];
}

/** --- 打开文件/目录对话框选项 --- */
export interface IOpenDialogOptions {
    'title'?: string;
    'path'?: string;
    'filters'?: IFileDialogFilter[];
    'props'?: {
        'file'?: boolean;
        'directory'?: boolean;
        'multi'?: boolean;
    };
}

/** --- 保存文件对话框选项 --- */
export interface ISaveDialogOptions {
    'title'?: string;
    'defaultName'?: string;
    'path'?: string;
    'filters'?: IFileDialogFilter[];
}

/** --- 文件打开/保存对话框驱动，统一返回完整 ClickGo 标准路径 --- */
export interface IFileDialogDriver {
    open?(ctx: IHostContext, options: IOpenDialogOptions): Promise<string[] | null>;
    save?(ctx: IHostContext, options: ISaveDialogOptions): Promise<string | null>;
}

/** --- 数据库（SQLite / 云端关系库）驱动 --- */
export interface IDbDriver {
    openApp(ctx: IHostContext, name?: string): Promise<{ 'handleId': string; } | null>;
    openFile?(ctx: IHostContext, path: string): Promise<{ 'handleId': string; } | null>;
    execute(ctx: IHostContext, handleId: string, sql: string, params?: any[]): Promise<Record<string, any> | null>;
    query(ctx: IHostContext, handleId: string, sql: string, params?: any[]): Promise<Record<string, any> | null>;
    close(ctx: IHostContext, handleId: string): Promise<boolean>;
}

/** --- 剪贴板驱动 --- */
export interface IClipboardDriver {
    readText(ctx: IHostContext): Promise<string | null>;
    writeText(ctx: IHostContext, text: string): Promise<boolean>;
}

/** --- 通知驱动 --- */
export interface INotifyDriver {
    send(ctx: IHostContext, title: string, body: string): Promise<boolean>;
}

/** --- 权限审批驱动（供 WebOS / 自定义宿主接管弹窗） --- */
export interface IPermissionDriver {
    approve(ctx: IHostContext, permissions: string[], highRisk: boolean): Promise<boolean>;
}

/** --- 外部托盘同步驱动 --- */
export interface ITrayDriver {
    sync(ctx: IHostContext, trays: Record<string, lTask.ITrayInfo>): Promise<boolean>;
}

/** --- 宿主窗口代理驱动（如 Native 无边框实体首窗） --- */
export interface IWindowDriver {
    /** --- 判断指定序号的窗体是否由外部宿主窗口代理 --- */
    isManaged(findex: number): boolean;
    min(current: lCore.TCurrent): Promise<boolean>;
    max(current: lCore.TCurrent): Promise<boolean>;
    unmaximize(current: lCore.TCurrent): Promise<boolean>;
    restore(current: lCore.TCurrent): Promise<boolean>;
    size(current: lCore.TCurrent, width: number, height: number, center?: boolean): Promise<boolean>;
    minSize(current: lCore.TCurrent, width: number, height: number): Promise<boolean>;
    maximizable(current: lCore.TCurrent, val: boolean): Promise<boolean>;
    startDragging(current: lCore.TCurrent): Promise<boolean>;
    close(current: lCore.TCurrent): Promise<boolean>;
    setTitle?(current: lCore.TCurrent, title: string): Promise<boolean>;
    isMax?(current: lCore.TCurrent): Promise<boolean>;
    on(
        current: lCore.TCurrent,
        event: 'close-request' | 'maximize' | 'unmaximize',
        handler: () => void,
        formId?: string
    ): void;
}

/** --- 宿主身份基础会话（仅含非敏感用户状态，不得直接暴露宿主主站会话令牌） --- */
export interface IAuthSession {
    /** --- 当前宿主是否已登录 --- */
    'loggedIn': boolean;
    /** --- 身份体系标识（如 'byterun' / 'maiyun'），供业务确认是否匹配自身账号体系 --- */
    'provider': string;
    /** --- 用户唯一标识（未登录时可缺省） --- */
    'uid'?: string;
    /** --- 用户显示名称 --- */
    'name'?: string;
    /** --- 用户头像地址 --- */
    'avatar'?: string;
    /** --- 额外非敏感资料 --- */
    'extra'?: Record<string, any>;
}

/** --- 业务向宿主请求应用级授权凭据的参数 --- */
export interface IAuthRequestOptions {
    /** --- 宿主未登录时是否允许弹出统一登录窗，默认 true --- */
    'interactive'?: boolean;
    /** --- 可选申请权限范围 --- */
    'scopes'?: string[];
    /** --- 可选自定义参数（如受众 audience、state） --- */
    'params'?: Record<string, any>;
}

/** --- 宿主按可信 ctx.appId 签发的应用专属授权凭据（交由业务后端换取自有会话） --- */
export interface IAuthGrant {
    /** --- 身份体系标识 --- */
    'provider': string;
    /** --- 一次性授权码（推荐交业务后端校验换取应用自有会话） --- */
    'code'?: string;
    /** --- 应用专属短期令牌（不得为宿主主站令牌） --- */
    'token'?: string;
    /** --- 凭据过期时间戳（毫秒） --- */
    'expiresAt'?: number;
    /** --- 授权完成后的最新会话状态 --- */
    'session'?: IAuthSession;
    /** --- 额外字段 --- */
    'extra'?: Record<string, any>;
}

/** --- 宿主统一身份驱动（如 WebOS 接管平台通行证） --- */
export interface IAuthDriver {
    /** --- 身份体系标识 --- */
    'provider': string;
    getSession(ctx: IHostContext): Promise<IAuthSession | null>;
    requestAuth(ctx: IHostContext, options?: IAuthRequestOptions): Promise<IAuthGrant | null>;
}

/** --- 宿主自定义扩展服务处理器（由框架自动注入可信 ctx，业务不可伪造 appId） --- */
export type THostServiceHandler = (
    ctx: IHostContext,
    action: string,
    payload?: Record<string, any>
) => any | Promise<any>;

/** --- 更新下载进度：百分比 0–100，其余值为字节数或字节/秒 --- */
export interface IUpdateProgress {
    'percent': number;
    'transferred': number;
    'total': number;
    'bytesPerSecond': number;
}

/** --- 跨宿主软件更新状态，不含敏感更新源凭据与内部路径 --- */
export interface IUpdateState {
    'status': 'idle' | 'checking' | 'available' | 'up-to-date' | 'disabled' | 'error' |
        'downloading' | 'downloaded' | 'restarting';
    'currentVersion': string;
    'version'?: string;
    'progress'?: IUpdateProgress;
    'reason'?: 'not-enabled' | 'development' | 'portable';
    'errorCode'?: 'check-failed' | 'download-failed' | 'not-ready' | 'install-failed';
}

/** --- 跨宿主应用更新驱动（Native 自动桥接 Rust 更新器，独立网页默认内置读取 latest.json，WebOS 可按需覆写） --- */
export interface IUpdateDriver {
    check(ctx: IHostContext): Promise<IUpdateState | null | false>;
    download(ctx: IHostContext): Promise<IUpdateState | null | false>;
    install(ctx: IHostContext): Promise<IUpdateState | null | false>;
    getState(ctx: IHostContext): Promise<IUpdateState | null | false>;
    onState?(ctx: IHostContext, handler: (state: IUpdateState) => void | Promise<void>, formId?: string): void;
}

/** --- 独立网页标准 latest.json 更新驱动选项 --- */
export interface IWebUpdateDriverOptions {
    /** --- 自定义更新清单地址解析器；默认读取应用 config.json 声明的 update 地址 --- */
    resolveEndpoint?: (ctx: IHostContext) => string | null | undefined;
    /** --- 清单请求超时时间（毫秒），默认 15000 --- */
    'timeoutMs'?: number;
}

/** --- 跨宿主自启驱动（Native 为开机自启，WebOS 可接管为登录桌面后自动启动） --- */
export interface IAutostartDriver {
    get(ctx: IHostContext): Promise<boolean>;
    set(ctx: IHostContext, enabled: boolean): Promise<boolean>;
}

/** --- 宿主能力提供者；Boot 注册时仅需传入要覆写的域，其余自动走框架默认驱动。云端/虚拟文件系统统一通过 fs.mount 挂载至 /mounted/，不覆写本地 /storage/ --- */
export interface IHostProvider {
    'mode'?: THostMode | null;
    'themePolicy'?: TThemePolicy | null;
    'storage'?: IStorageDriver;
    'appdata'?: IStorageFsDriver | null;
    'secret'?: ISecretDriver | null;
    'fileDialog'?: IFileDialogDriver;
    'db'?: IDbDriver | null;
    'clipboard'?: IClipboardDriver;
    'notify'?: INotifyDriver;
    'openUrl'?: (ctx: IHostContext, url: string) => Promise<boolean>;
    'auth'?: IAuthDriver | null;
    'services'?: Record<string, THostServiceHandler | null>;
    'update'?: IUpdateDriver | null;
    'autostart'?: IAutostartDriver | null;
    'reload'?: ((ctx: IHostContext) => Promise<boolean>) | null;
    'permission'?: IPermissionDriver;
    'tray'?: ITrayDriver | null;
    'window'?: IWindowDriver | null;
}
