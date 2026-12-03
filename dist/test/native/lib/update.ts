import { app } from 'electron';

/** --- 下载进度，不含下载地址或本地文件路径 --- */
export interface IUpdateProgress {
    /** --- 下载完成百分比，0–100 --- */
    'percent': number;
    /** --- 已下载字节数 --- */
    'transferred': number;
    /** --- 总字节数 --- */
    'total': number;
    /** --- 每秒下载字节数 --- */
    'bytesPerSecond': number;
}

/** --- 软件级更新状态，错误仅暴露稳定代码，不含供应方原始错误 --- */
export interface IUpdateState {
    'status': 'idle' | 'checking' | 'available' | 'up-to-date' | 'disabled' | 'error' |
        'downloading' | 'downloaded' | 'restarting';
    'currentVersion': string;
    'version'?: string;
    'progress'?: IUpdateProgress;
    'reason'?: 'not-enabled' | 'development' | 'portable';
    'errorCode'?: 'check-failed' | 'download-failed' | 'not-ready' | 'install-failed';
}

/** --- 已归一化的更新检测结果 --- */
export interface IUpdateCheck {
    'available': boolean;
    'version': string;
}

/** --- 更新器适配；失败转换为 false，检测不可用为 null，禁止自动下载和退出时安装 --- */
export interface IUpdateDriver {
    check: () => Promise<IUpdateCheck | null | false>;
    download: () => Promise<boolean>;
    install: () => boolean;
}

/** --- 仅由 launcher 在主进程显式启用 --- */
let enabled = false;

/** --- 软件级状态；进程内只允许一个检测和一个下载 --- */
let state: IUpdateState = { 'status': 'disabled', 'currentVersion': app.getVersion(), 'reason': 'not-enabled' };
let checking: Promise<IUpdateState> | undefined;
let downloading: Promise<IUpdateState> | undefined;
let downloadedVersion: string | undefined;
let driver: IUpdateDriver | undefined;
let pendingDriver: Promise<IUpdateDriver | false> | undefined;
const listeners = new Set<(state: IUpdateState) => void>();

/**
 * --- 主进程设置是否提供更新能力，不设置更新源 ---
 * @param value 是否启用，更新源使用打包后的 build.publish 配置
 * @returns 无返回值
 */
export function setEnabled(value: boolean): void {
    enabled = value;
    publish(disabled() ?? { 'status': 'idle', 'currentVersion': app.getVersion() });
}

/**
 * --- 取得软件级更新状态副本，进度对象也独立复制 ---
 * @returns 当前状态，尚未检测时为 idle，当前环境不能更新时为 disabled
 */
export function getUpdateState(): IUpdateState {
    const unavailable = disabled();
    if (unavailable !== null) {
        return unavailable;
    }
    return state.progress ? { ...state, 'progress': { ...state.progress } } : { ...state };
}

/**
 * --- 主进程监听软件级状态和下载进度 ---
 * @param handler 状态副本回调，不含 URL、凭据或安装路径
 * @returns 取消订阅函数
 */
export function onUpdateState(handler: (state: IUpdateState) => void): () => void {
    listeners.add(handler);
    return (): void => { listeners.delete(handler); };
}

/**
 * --- 手动检测软件更新，合并并发请求；下载后保持当前安装目标 ---
 * @returns 状态；检测失败为 error，开发、便携或未启用时为 disabled
 */
export function checkUpdates(): Promise<IUpdateState> {
    const unavailable = disabled();
    if (unavailable !== null) {
        return Promise.resolve(unavailable);
    }
    if (downloading || downloadedVersion) {
        if (downloadedVersion && state.status === 'error') {
            publish({ ...state, 'status': 'downloaded', 'errorCode': undefined });
        }
        return Promise.resolve(getUpdateState());
    }
    if (checking) {
        return checking;
    }
    checking = Promise.resolve().then(async (): Promise<IUpdateState> => {
        publish({ 'status': 'checking', 'currentVersion': app.getVersion() });
        const updater = await load();
        const result = updater === false ? false : await updater.check();
        if (result === false) {
            publish({ 'status': 'error', 'currentVersion': app.getVersion(), 'errorCode': 'check-failed' });
        }
        else if (result === null) {
            publish({ 'status': 'disabled', 'currentVersion': app.getVersion() });
        }
        else {
            publish({ 'status': result.available ? 'available' : 'up-to-date',
                'currentVersion': app.getVersion(), 'version': result.version });
        }
        return getUpdateState();
    }).finally((): void => { checking = undefined; });
    return checking;
}

/**
 * --- 下载已检测版本，由更新器校验文件，合并并发请求 ---
 * @returns 状态；未检测到更新为 not-ready，下载失败为 download-failed
 */
export function downloadUpdate(): Promise<IUpdateState> {
    const unavailable = disabled();
    if (unavailable !== null) {
        return Promise.resolve(unavailable);
    }
    if (downloading) {
        return downloading;
    }
    if (downloadedVersion) {
        if (state.status !== 'restarting') {
            publish({ ...state, 'status': 'downloaded', 'errorCode': undefined });
        }
        return Promise.resolve(getUpdateState());
    }
    if (checking || state.status !== 'available' || !state.version) {
        return Promise.resolve({ ...getUpdateState(), 'status': 'error', 'errorCode': 'not-ready' });
    }
    const version = state.version;
    downloading = Promise.resolve().then(async (): Promise<IUpdateState> => {
        publish({ 'status': 'downloading', 'currentVersion': app.getVersion(), 'version': version });
        const updater = await load();
        if (updater !== false && await updater.download()) {
            downloadedVersion = version;
            publish({ 'status': 'downloaded', 'currentVersion': app.getVersion(), 'version': version });
        }
        else {
            publish({ 'status': 'error', 'currentVersion': app.getVersion(), 'version': version,
                'errorCode': 'download-failed' });
        }
        return getUpdateState();
    }).finally((): void => { downloading = undefined; });
    return downloading;
}

/**
 * --- 安装本进程已成功下载并校验的版本，业务须先确认并保存文档 ---
 * @returns restarting 表示已交给安装器；未就绪或安装失败返回 error，重复调用不重复启动
 */
export function installUpdate(): IUpdateState {
    const unavailable = disabled();
    if (unavailable !== null) {
        return unavailable;
    }
    if (!downloadedVersion || downloading || checking || !driver) {
        return { ...getUpdateState(), 'status': 'error', 'errorCode': 'not-ready' };
    }
    if (state.status === 'restarting') {
        return getUpdateState();
    }
    publish({ 'status': 'restarting', 'currentVersion': app.getVersion(), 'version': downloadedVersion });
    if (!driver.install()) {
        publish({ ...state, 'status': 'error', 'errorCode': 'install-failed' });
    }
    return getUpdateState();
}

/**
 * --- 读取当前环境不能更新的原因 ---
 * @returns 禁用状态，可更新时为 null
 */
function disabled(): IUpdateState | null {
    const currentVersion = app.getVersion();
    if (!enabled) {
        return { 'status': 'disabled', 'currentVersion': currentVersion, 'reason': 'not-enabled' };
    }
    if (!app.isPackaged) {
        return { 'status': 'disabled', 'currentVersion': currentVersion, 'reason': 'development' };
    }
    if (process.env.PORTABLE_EXECUTABLE_FILE) {
        return { 'status': 'disabled', 'currentVersion': currentVersion, 'reason': 'portable' };
    }
    return null;
}

/**
 * --- 发布已确定的状态，监听者错误不阻断更新流程 ---
 * @param value 新状态
 * @returns 无返回值
 */
function publish(value: IUpdateState): void {
    state = value;
    for (const listener of listeners) {
        try {
            listener(getUpdateState());
        }
        catch {
            // --- 单个订阅者不能阻断其他订阅者或安装状态 ---
        }
    }
}

/**
 * --- 将进度数值归一化为非负有限数 ---
 * @param value 原始数值
 * @returns 非负有限数值，异常值归零
 */
function finite(value: number): number {
    return Number.isFinite(value) ? Math.max(0, value) : 0;
}

/**
 * --- 按需加载 electron-updater 并挂载事件；安装异步失败允许业务恢复编辑和重试 ---
 * @returns 适配器，初始化失败为 false
 */
function load(): Promise<IUpdateDriver | false> {
    if (pendingDriver) {
        return pendingDriver;
    }
    pendingDriver = (async (): Promise<IUpdateDriver | false> => {
        try {
            const module = await import('electron-updater');
            const updater = module.default.autoUpdater;
            updater.autoDownload = false;
            updater.autoInstallOnAppQuit = false;
            updater.on('error', (error): void => {
                updater.logger?.error(error);
                if (state.status === 'restarting') {
                    publish({ ...state, 'status': 'error', 'errorCode': 'install-failed' });
                }
            });
            updater.on('download-progress', (progress): void => {
                if (state.status === 'downloading') {
                    publish({ ...state, 'progress': {
                        'percent': Math.min(100, finite(progress.percent)),
                        'transferred': finite(progress.transferred),
                        'total': finite(progress.total),
                        'bytesPerSecond': finite(progress.bytesPerSecond),
                    } });
                }
            });
            const loaded: IUpdateDriver = {
                check: async (): Promise<IUpdateCheck | null | false> => {
                    try {
                        const result = await updater.checkForUpdates();
                        if (!result) {
                            return null;
                        }
                        return { 'available': result.isUpdateAvailable, 'version': result.updateInfo.version };
                    }
                    catch (error) {
                        updater.logger?.error(error);
                        return false;
                    }
                },
                download: async (): Promise<boolean> => {
                    try {
                        return (await updater.downloadUpdate()).length > 0;
                    }
                    catch (error) {
                        updater.logger?.error(error);
                        return false;
                    }
                },
                install: (): boolean => {
                    try {
                        updater.quitAndInstall(false, true);
                        return true;
                    }
                    catch (error) {
                        updater.logger?.error(error);
                        return false;
                    }
                },
            };
            driver = loaded;
            return loaded;
        }
        catch {
            pendingDriver = undefined;
            return false;
        }
    })();
    return pendingDriver;
}
