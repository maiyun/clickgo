import * as lForm from '../form';
import * as lFs from '../fs';
import { isNewerVersion, parseUpdateFeed } from '../tool/version';
// ================
// --- 内部常量与状态 ---
// ================
const MAX_STORAGE_BYTES = 1048576;
const WEBFILE_MOUNT_NAME = 'webfile';
const textEncoder = new TextEncoder();
/** --- 浏览器文件框打开/保存的虚拟文件表（id -> entry） --- */
const webFiles = new Map();
let webFileSeq = 0;
let webFileMounted = false;
/** --- 独立网页更新驱动按任务缓存的最新状态（taskId -> state） --- */
const webUpdateStates = new Map();
// ================
// --- 公开 API ---
// ================
/**
 * --- 创建基于浏览器 localStorage 的默认 KV 存储驱动（按 appId 隔离，单应用上限 1 MiB） ---
 * @returns 默认 Web 存储驱动
 */
export function createWebStorageDriver() {
    const getLs = () => {
        try {
            return typeof localStorage === 'undefined' ? null : localStorage;
        }
        catch {
            return null;
        }
    };
    const readSizes = (ls, appId) => {
        const raw = ls.getItem(`clickgo-size-${appId}`);
        if (!raw) {
            return {};
        }
        try {
            const parsed = JSON.parse(raw);
            return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
                ? parsed
                : {};
        }
        catch {
            return {};
        }
    };
    return {
        get: (ctx, key) => {
            const ls = getLs();
            if (!ls) {
                return Promise.resolve(false);
            }
            try {
                const raw = ls.getItem(`clickgo-item-${ctx.appId}-${key}`);
                if (raw === null) {
                    return Promise.resolve(null);
                }
                return Promise.resolve({ 'value': JSON.parse(raw) });
            }
            catch {
                return Promise.resolve(false);
            }
        },
        set: (ctx, key, value) => {
            const ls = getLs();
            if (!ls) {
                return Promise.resolve(false);
            }
            try {
                const raw = JSON.stringify(value);
                const vsize = textEncoder.encode(raw).length;
                const sizes = readSizes(ls, ctx.appId);
                sizes[key] = vsize;
                const total = Object.values(sizes).reduce((sum, n) => sum + n, 0);
                if (total > MAX_STORAGE_BYTES) {
                    return Promise.resolve(false);
                }
                ls.setItem(`clickgo-size-${ctx.appId}`, JSON.stringify(sizes));
                ls.setItem(`clickgo-item-${ctx.appId}-${key}`, raw);
                return Promise.resolve(true);
            }
            catch {
                return Promise.resolve(false);
            }
        },
        remove: (ctx, key) => {
            const ls = getLs();
            if (!ls) {
                return Promise.resolve(false);
            }
            try {
                const sizes = readSizes(ls, ctx.appId);
                if (sizes[key] !== undefined) {
                    delete sizes[key];
                    if (Object.keys(sizes).length > 0) {
                        ls.setItem(`clickgo-size-${ctx.appId}`, JSON.stringify(sizes));
                    }
                    else {
                        ls.removeItem(`clickgo-size-${ctx.appId}`);
                    }
                }
                ls.removeItem(`clickgo-item-${ctx.appId}-${key}`);
                return Promise.resolve(true);
            }
            catch {
                return Promise.resolve(false);
            }
        },
        keys: (ctx) => {
            const ls = getLs();
            if (!ls) {
                return Promise.resolve([]);
            }
            return Promise.resolve(Object.keys(readSizes(ls, ctx.appId)));
        },
        list: (ctx) => {
            const ls = getLs();
            if (!ls) {
                return Promise.resolve({});
            }
            return Promise.resolve(readSizes(ls, ctx.appId));
        },
        all: () => {
            const ls = getLs();
            if (!ls) {
                return Promise.resolve({});
            }
            const rtn = {};
            for (let i = 0; i < ls.length; ++i) {
                const k = ls.key(i);
                if (!k?.startsWith('clickgo-size-')) {
                    continue;
                }
                const appId = k.slice(13);
                const sizes = readSizes(ls, appId);
                rtn[appId] = Object.values(sizes).reduce((sum, n) => sum + n, 0);
            }
            return Promise.resolve(rtn);
        },
        clear: (appId) => {
            const ls = getLs();
            if (!ls || !appId) {
                return Promise.resolve(0);
            }
            let count = 0;
            ls.removeItem(`clickgo-size-${appId}`);
            const prefix = `clickgo-item-${appId}-`;
            const keysToRemove = [];
            for (let i = 0; i < ls.length; ++i) {
                const k = ls.key(i);
                if (k?.startsWith(prefix)) {
                    keysToRemove.push(k);
                }
            }
            for (const k of keysToRemove) {
                ls.removeItem(k);
                ++count;
            }
            return Promise.resolve(count);
        },
    };
}
/**
 * --- 判断当前浏览器是否支持 OPFS（Origin Private File System） ---
 * @returns 是否支持
 */
export function isWebAppDataSupported() {
    return typeof navigator !== 'undefined' && typeof navigator.storage?.getDirectory === 'function';
}
/**
 * --- 创建基于浏览器 OPFS 的 /appdata/ 应用私有目录驱动（按 appId 隔离，无冗余 IDB 降级） ---
 * @returns OPFS 应用私有目录驱动
 */
export function createWebAppDataDriver() {
    const getAppRoot = async (appId, create) => {
        if (!isWebAppDataSupported()) {
            return null;
        }
        try {
            const root = await navigator.storage.getDirectory();
            const base = await root.getDirectoryHandle('clickgo-appdata', { 'create': create });
            return await base.getDirectoryHandle(encodeAppDataDir(appId), { 'create': create });
        }
        catch {
            return null;
        }
    };
    const resolveDir = async (root, segments, create) => {
        let dir = root;
        for (const seg of segments) {
            try {
                dir = await dir.getDirectoryHandle(seg, { 'create': create });
            }
            catch {
                return null;
            }
        }
        return dir;
    };
    const copyFileInOpfs = async (root, srcSegs, destSegs) => {
        const srcParent = await resolveDir(root, srcSegs.slice(0, -1), false);
        if (!srcParent) {
            return false;
        }
        try {
            const srcHandle = await srcParent.getFileHandle(srcSegs[srcSegs.length - 1], { 'create': false });
            const file = await srcHandle.getFile();
            const destParent = await resolveDir(root, destSegs.slice(0, -1), true);
            if (!destParent) {
                return false;
            }
            const destHandle = await destParent.getFileHandle(destSegs[destSegs.length - 1], { 'create': true });
            if (!destHandle.createWritable) {
                return false;
            }
            const writable = await destHandle.createWritable();
            await writable.write(file);
            await writable.close();
            return true;
        }
        catch {
            return false;
        }
    };
    return {
        getContent: async (ctx, path, options = {}) => {
            const segs = splitAppDataSegments(path);
            if (!segs || segs.length === 0) {
                return null;
            }
            const root = await getAppRoot(ctx.appId, false);
            if (!root) {
                return null;
            }
            const parent = await resolveDir(root, segs.slice(0, -1), false);
            if (!parent) {
                return null;
            }
            try {
                const fh = await parent.getFileHandle(segs[segs.length - 1], { 'create': false });
                const file = await fh.getFile();
                const sliced = (options.start !== undefined || options.end !== undefined)
                    ? file.slice(options.start ?? 0, options.end, file.type)
                    : file;
                if (!options.encoding) {
                    return sliced;
                }
                return await readBlobAsText(sliced, options.encoding);
            }
            catch {
                return null;
            }
        },
        putContent: async (ctx, path, data) => {
            const segs = splitAppDataSegments(path);
            if (!segs || segs.length === 0) {
                return false;
            }
            const root = await getAppRoot(ctx.appId, true);
            if (!root) {
                return false;
            }
            const parent = await resolveDir(root, segs.slice(0, -1), true);
            if (!parent) {
                return false;
            }
            try {
                const fh = await parent.getFileHandle(segs[segs.length - 1], { 'create': true });
                if (!fh.createWritable) {
                    return false;
                }
                const writable = await fh.createWritable();
                await writable.write(data);
                await writable.close();
                return true;
            }
            catch {
                return false;
            }
        },
        unlink: async (ctx, path) => {
            const segs = splitAppDataSegments(path);
            if (!segs || segs.length === 0) {
                return false;
            }
            const root = await getAppRoot(ctx.appId, false);
            if (!root) {
                return false;
            }
            const parent = await resolveDir(root, segs.slice(0, -1), false);
            if (!parent) {
                return false;
            }
            try {
                await parent.getFileHandle(segs[segs.length - 1], { 'create': false });
                await parent.removeEntry(segs[segs.length - 1], { 'recursive': false });
                return true;
            }
            catch {
                return false;
            }
        },
        stats: async (ctx, path) => {
            const segs = splitAppDataSegments(path);
            if (!segs) {
                return null;
            }
            if (segs.length === 0) {
                return isWebAppDataSupported() ? buildStats(true, 0, new Date()) : null;
            }
            const root = await getAppRoot(ctx.appId, false);
            if (!root) {
                return null;
            }
            const parent = await resolveDir(root, segs.slice(0, -1), false);
            if (!parent) {
                return null;
            }
            const name = segs[segs.length - 1];
            try {
                const fh = await parent.getFileHandle(name, { 'create': false });
                const file = await fh.getFile();
                return buildStats(false, file.size, new Date(file.lastModified || Date.now()));
            }
            catch { }
            try {
                await parent.getDirectoryHandle(name, { 'create': false });
                return buildStats(true, 0, new Date());
            }
            catch {
                return null;
            }
        },
        mkdir: async (ctx, path) => {
            const segs = splitAppDataSegments(path);
            if (!segs || segs.length === 0) {
                return false;
            }
            const root = await getAppRoot(ctx.appId, true);
            if (!root) {
                return false;
            }
            return (await resolveDir(root, segs, true)) !== null;
        },
        rmdir: async (ctx, path) => {
            const segs = splitAppDataSegments(path);
            if (!segs || segs.length === 0) {
                return false;
            }
            const root = await getAppRoot(ctx.appId, false);
            if (!root) {
                return false;
            }
            const parent = await resolveDir(root, segs.slice(0, -1), false);
            if (!parent) {
                return false;
            }
            try {
                await parent.getDirectoryHandle(segs[segs.length - 1], { 'create': false });
                await parent.removeEntry(segs[segs.length - 1], { 'recursive': false });
                return true;
            }
            catch {
                return false;
            }
        },
        rename: async (ctx, oldPath, newPath) => {
            const oldSegs = splitAppDataSegments(oldPath);
            const newSegs = splitAppDataSegments(newPath);
            if (!oldSegs || !newSegs || oldSegs.length === 0 || newSegs.length === 0) {
                return false;
            }
            const root = await getAppRoot(ctx.appId, false);
            if (!root) {
                return false;
            }
            const srcParent = await resolveDir(root, oldSegs.slice(0, -1), false);
            if (!srcParent) {
                return false;
            }
            try {
                const srcHandle = await srcParent.getFileHandle(oldSegs[oldSegs.length - 1], { 'create': false });
                const destParent = await resolveDir(root, newSegs.slice(0, -1), true);
                if (!destParent) {
                    return false;
                }
                const destName = newSegs[newSegs.length - 1];
                if (typeof srcHandle.move === 'function') {
                    await srcHandle.move(destParent, destName);
                    return true;
                }
                const copied = await copyFileInOpfs(root, oldSegs, newSegs);
                if (!copied) {
                    return false;
                }
                await srcParent.removeEntry(oldSegs[oldSegs.length - 1], { 'recursive': false });
                return true;
            }
            catch {
                return false;
            }
        },
        readDir: async (ctx, path) => {
            const segs = splitAppDataSegments(path);
            if (!segs) {
                return [];
            }
            const root = await getAppRoot(ctx.appId, false);
            if (!root) {
                return [];
            }
            const dir = await resolveDir(root, segs, false);
            if (!dir) {
                return [];
            }
            const out = [];
            try {
                for await (const [name, handle] of dir.entries()) {
                    const isDir = handle.kind === 'directory';
                    out.push({
                        isFile: () => !isDir,
                        isDirectory: () => isDir,
                        isSymbolicLink: () => false,
                        'name': name,
                    });
                }
            }
            catch {
                return [];
            }
            return out;
        },
        copyFile: async (ctx, src, dest) => {
            const srcSegs = splitAppDataSegments(src);
            const destSegs = splitAppDataSegments(dest);
            if (!srcSegs || !destSegs || srcSegs.length === 0 || destSegs.length === 0) {
                return false;
            }
            const root = await getAppRoot(ctx.appId, false);
            if (!root) {
                return false;
            }
            return copyFileInOpfs(root, srcSegs, destSegs);
        },
    };
}
/**
 * --- 创建浏览器默认文件打开/保存对话框驱动，选中文件自动映射为 /mounted/webfile/<id>/<name> ---
 * @param getSysId 获取系统级 ID 的回调
 * @returns Web 文件对话框驱动
 */
export function createWebFileDialogDriver(getSysId) {
    const ensureMounted = () => {
        if (webFileMounted) {
            return;
        }
        const sysId = getSysId();
        if (!sysId) {
            return;
        }
        webFileMounted = lFs.mount(sysId, WEBFILE_MOUNT_NAME, createWebFileMountHandler());
    };
    const registerEntry = (entry) => {
        ensureMounted();
        const id = `f${++webFileSeq}`;
        const safeName = sanitizeFileName(entry.name);
        webFiles.set(id, {
            'id': id,
            'ownerTaskId': entry.ownerTaskId,
            'name': safeName,
            'blob': entry.blob,
            'handle': entry.handle,
            'downloadOnWrite': entry.downloadOnWrite,
            'mtime': new Date(),
        });
        return `/mounted/${WEBFILE_MOUNT_NAME}/${id}/${safeName}`;
    };
    return {
        open: async (ctx, options) => {
            if (typeof window === 'undefined' || typeof document === 'undefined') {
                return null;
            }
            const win = window;
            const multiple = Boolean(options.props?.multi);
            if (!options.props?.directory && typeof win.showOpenFilePicker === 'function') {
                try {
                    const pickerOpts = toPickerTypes(options.filters);
                    const handles = await win.showOpenFilePicker({
                        'multiple': multiple,
                        'excludeAcceptAllOption': pickerOpts.excludeAcceptAllOption,
                        ...(pickerOpts.types.length > 0 ? { 'types': pickerOpts.types } : {}),
                    });
                    const paths = [];
                    for (const handle of handles) {
                        const file = await handle.getFile();
                        paths.push(registerEntry({
                            'ownerTaskId': ctx.taskId,
                            'name': file.name || handle.name,
                            'blob': file,
                            'handle': handle,
                        }));
                    }
                    return paths.length > 0 ? paths : null;
                }
                catch {
                    return null;
                }
            }
            const files = await pickFilesByInput(options.filters, multiple);
            if (!files || files.length === 0) {
                return null;
            }
            return files.map((file) => registerEntry({
                'ownerTaskId': ctx.taskId,
                'name': file.name,
                'blob': file,
                'downloadOnWrite': true,
            }));
        },
        save: async (ctx, options) => {
            if (typeof window === 'undefined' || typeof document === 'undefined') {
                return null;
            }
            const win = window;
            const suggested = (options.defaultName ?? '') || 'untitled.txt';
            if (typeof win.showSaveFilePicker === 'function') {
                try {
                    const pickerOpts = toPickerTypes(options.filters);
                    const handle = await win.showSaveFilePicker({
                        'suggestedName': suggested,
                        'excludeAcceptAllOption': pickerOpts.excludeAcceptAllOption,
                        ...(pickerOpts.types.length > 0 ? { 'types': pickerOpts.types } : {}),
                    });
                    return registerEntry({
                        'ownerTaskId': ctx.taskId,
                        'name': handle.name || suggested,
                        'blob': new Blob([]),
                        'handle': handle,
                    });
                }
                catch {
                    return null;
                }
            }
            return registerEntry({
                'ownerTaskId': ctx.taskId,
                'name': suggested,
                'blob': new Blob([]),
                'downloadOnWrite': true,
            });
        },
    };
}
/**
 * --- 释放指定任务在 Web 虚拟文件挂载点持有的全部文件句柄 ---
 * @param taskId 结束的任务 ID
 * @returns 无返回值
 */
export function releaseWebFiles(taskId) {
    for (const [id, entry] of webFiles) {
        if (entry.ownerTaskId === taskId) {
            webFiles.delete(id);
        }
    }
}
/**
 * --- 创建浏览器默认剪贴板驱动 ---
 * @returns 剪贴板驱动
 */
export function createWebClipboardDriver() {
    return {
        readText: async () => {
            if (typeof navigator === 'undefined' || !navigator.clipboard?.readText) {
                return null;
            }
            try {
                return await navigator.clipboard.readText();
            }
            catch {
                return null;
            }
        },
        writeText: async (_ctx, text) => {
            if (typeof navigator === 'undefined' || !navigator.clipboard?.writeText) {
                return false;
            }
            try {
                await navigator.clipboard.writeText(text);
                return true;
            }
            catch {
                return false;
            }
        },
    };
}
/**
 * --- 创建浏览器默认通知驱动（回退到 ClickGo 页内通知） ---
 * @returns 通知驱动
 */
export function createWebNotifyDriver() {
    return {
        send: (_ctx, title, body) => {
            lForm.notify({
                'title': title,
                'content': body,
            });
            return Promise.resolve(true);
        },
    };
}
/**
 * --- 浏览器默认外链打开方法 ---
 * @param _ctx 宿主上下文
 * @param url 目标地址
 * @returns 是否成功打开
 */
export function webOpenUrl(_ctx, url) {
    if (typeof window === 'undefined' || !/^https?:\/\//i.test(url)) {
        return Promise.resolve(false);
    }
    return Promise.resolve(window.open(url, '_blank', 'noopener,noreferrer') !== null);
}
// ================
// --- 内部辅助函数 ---
// ================
function sanitizeFileName(name) {
    const cleaned = name.replace(/[\\/]/g, '_').trim();
    return cleaned || 'untitled.txt';
}
function encodeAppDataDir(appId) {
    const cleaned = appId.replace(/[^a-zA-Z0-9._-]/g, '_').replace(/^\.+/, '_');
    if (cleaned && cleaned === appId && cleaned.length <= 96) {
        return cleaned;
    }
    let hash = 2166136261;
    for (let i = 0; i < appId.length; ++i) {
        hash ^= appId.charCodeAt(i);
        hash = Math.imul(hash, 16777619);
    }
    return `${(cleaned || 'app').slice(0, 48)}_${(hash >>> 0).toString(16)}`;
}
function splitAppDataSegments(relPath) {
    const segs = [];
    for (const seg of relPath.split(/[\\/]/)) {
        if (!seg) {
            continue;
        }
        if (seg === '.' || seg === '..' || seg.includes('\0') || seg.includes(':')) {
            return null;
        }
        segs.push(seg);
    }
    return segs;
}
function readBlobAsText(blob, encoding) {
    const lower = encoding.toLowerCase();
    if ((lower === 'utf8' || lower === 'utf-8') && typeof blob.text === 'function') {
        return blob.text().catch(() => null);
    }
    if (typeof FileReader === 'undefined') {
        return blob.text().catch(() => null);
    }
    return new Promise((resolve) => {
        const reader = new FileReader();
        reader.addEventListener('load', () => {
            resolve(typeof reader.result === 'string' ? reader.result : null);
        });
        reader.addEventListener('error', () => {
            resolve(null);
        });
        try {
            reader.readAsText(blob, encoding);
        }
        catch {
            resolve(null);
        }
    });
}
function parseWebFileId(relPath) {
    const trimmed = relPath.replace(/^\/+/, '');
    if (!trimmed) {
        return null;
    }
    const parts = trimmed.split('/');
    if (parts.length === 1) {
        return { 'id': parts[0], 'fileName': '' };
    }
    return { 'id': parts[0], 'fileName': parts.slice(1).join('/') };
}
function buildStats(isDir, size, date) {
    const ms = date.getTime();
    return {
        isFile: () => !isDir,
        isDirectory: () => isDir,
        isSymbolicLink: () => false,
        'size': size,
        'blksize': 4096,
        'atimeMs': ms,
        'mtimeMs': ms,
        'ctimeMs': ms,
        'birthtimeMs': ms,
        'atime': date,
        'mtime': date,
        'ctime': date,
        'birthtime': date,
    };
}
/**
 * --- 创建读取标准 ClickGo latest.json 清单的默认独立网页更新驱动 ---
 * @param options 可选清单地址解析器与超时设置；默认直接读取应用 config.json 的 update 字段
 * @returns 独立网页更新驱动
 */
export function createWebUpdateDriver(options = {}) {
    const timeoutMs = options.timeoutMs ?? 15000;
    return {
        check: async (ctx) => {
            const currentVersion = ctx.version ?? '';
            const rawEndpoint = options.resolveEndpoint ? options.resolveEndpoint(ctx) : ctx.update;
            const endpoint = typeof rawEndpoint === 'string' ? rawEndpoint.trim() : '';
            if (!endpoint) {
                const disabled = {
                    'status': 'disabled',
                    'currentVersion': currentVersion,
                    'reason': 'not-enabled',
                };
                webUpdateStates.set(ctx.taskId, disabled);
                return disabled;
            }
            const failed = {
                'status': 'error',
                'currentVersion': currentVersion,
                'errorCode': 'check-failed',
            };
            const url = `${endpoint}${endpoint.includes('?') ? '&' : '?'}t=${Date.now()}`;
            try {
                const signal = typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function'
                    ? AbortSignal.timeout(timeoutMs)
                    : undefined;
                const response = await fetch(url, {
                    'method': 'GET',
                    'credentials': 'omit',
                    'cache': 'no-store',
                    ...(signal ? { 'signal': signal } : {}),
                });
                if (!response.ok) {
                    webUpdateStates.set(ctx.taskId, failed);
                    return failed;
                }
                const feed = parseUpdateFeed(await response.json());
                const remoteVersion = feed?.cga?.version ?? feed?.version ?? '';
                const newer = remoteVersion ? isNewerVersion(currentVersion, remoteVersion) : null;
                if (!remoteVersion || newer === null) {
                    webUpdateStates.set(ctx.taskId, failed);
                    return failed;
                }
                const state = newer
                    ? { 'status': 'downloaded', 'currentVersion': currentVersion, 'version': remoteVersion }
                    : { 'status': 'up-to-date', 'currentVersion': currentVersion };
                webUpdateStates.set(ctx.taskId, state);
                return state;
            }
            catch {
                webUpdateStates.set(ctx.taskId, failed);
                return failed;
            }
        },
        download: (ctx) => {
            const state = {
                'status': 'downloaded',
                'currentVersion': ctx.version ?? '',
                'version': webUpdateStates.get(ctx.taskId)?.version,
            };
            webUpdateStates.set(ctx.taskId, state);
            return Promise.resolve(state);
        },
        install: (ctx) => {
            const currentVersion = ctx.version ?? '';
            const version = webUpdateStates.get(ctx.taskId)?.version;
            if (typeof window === 'undefined' || typeof window.location?.reload !== 'function') {
                const failed = {
                    'status': 'error',
                    'currentVersion': currentVersion,
                    ...(version ? { 'version': version } : {}),
                    'errorCode': 'install-failed',
                };
                webUpdateStates.set(ctx.taskId, failed);
                return Promise.resolve(failed);
            }
            const restarting = {
                'status': 'restarting',
                'currentVersion': currentVersion,
                ...(version ? { 'version': version } : {}),
            };
            webUpdateStates.set(ctx.taskId, restarting);
            window.location.reload();
            return Promise.resolve(restarting);
        },
        getState: (ctx) => {
            return Promise.resolve(webUpdateStates.get(ctx.taskId) ?? {
                'status': 'idle',
                'currentVersion': ctx.version ?? '',
            });
        },
    };
}
/**
 * --- 释放指定任务在默认网页更新驱动中缓存的状态 ---
 * @param taskId 已结束的任务 ID
 * @returns 无返回值
 */
export function releaseWebUpdateState(taskId) {
    webUpdateStates.delete(taskId);
}
function createWebFileMountHandler() {
    return {
        'protected': true,
        getContent: async (relPath, options) => {
            const parsed = parseWebFileId(relPath);
            if (!parsed?.fileName) {
                return null;
            }
            const entry = webFiles.get(parsed.id);
            if (!entry) {
                return null;
            }
            let blob = entry.blob;
            if (entry.handle) {
                try {
                    blob = await entry.handle.getFile();
                    entry.blob = blob;
                }
                catch {
                    // --- 句柄不可再读时保留最近缓存快照 ---
                }
            }
            const opts = typeof options === 'string' ? { 'encoding': options } : (options ?? {});
            const sliced = (opts.start !== undefined || opts.end !== undefined)
                ? blob.slice(opts.start ?? 0, opts.end, blob.type)
                : blob;
            if (!opts.encoding) {
                return sliced;
            }
            return readBlobAsText(sliced, opts.encoding);
        },
        putContent: async (relPath, data) => {
            const parsed = parseWebFileId(relPath);
            if (!parsed?.fileName) {
                return false;
            }
            const entry = webFiles.get(parsed.id);
            if (!entry) {
                return false;
            }
            const blob = typeof data === 'string'
                ? new Blob([data], { 'type': 'text/plain;charset=utf-8' })
                : data;
            if (entry.handle?.createWritable) {
                try {
                    const writable = await entry.handle.createWritable();
                    await writable.write(blob);
                    await writable.close();
                    entry.blob = blob;
                    entry.mtime = new Date();
                    return true;
                }
                catch {
                    return false;
                }
            }
            entry.blob = blob;
            entry.mtime = new Date();
            if (entry.downloadOnWrite) {
                triggerBrowserDownload(blob, entry.name);
            }
            return true;
        },
        stats: (relPath) => {
            const parsed = parseWebFileId(relPath);
            if (!parsed) {
                return buildStats(true, 0, new Date());
            }
            const entry = webFiles.get(parsed.id);
            if (!entry) {
                return null;
            }
            if (!parsed.fileName) {
                return buildStats(true, 0, entry.mtime);
            }
            return buildStats(false, entry.blob.size, entry.mtime);
        },
        readDir: (relPath) => {
            const parsed = parseWebFileId(relPath);
            if (!parsed) {
                return Array.from(webFiles.keys()).map((id) => ({
                    isFile: () => false,
                    isDirectory: () => true,
                    isSymbolicLink: () => false,
                    'name': id,
                }));
            }
            const entry = webFiles.get(parsed.id);
            if (!entry || parsed.fileName) {
                return [];
            }
            return [{
                    isFile: () => true,
                    isDirectory: () => false,
                    isSymbolicLink: () => false,
                    'name': entry.name,
                }];
        },
        unlink: (relPath) => {
            const parsed = parseWebFileId(relPath);
            if (!parsed) {
                return false;
            }
            return webFiles.delete(parsed.id);
        },
    };
}
function triggerBrowserDownload(blob, fileName) {
    if (typeof document === 'undefined' || typeof URL === 'undefined' || typeof URL.createObjectURL !== 'function') {
        return;
    }
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => {
        URL.revokeObjectURL(url);
    }, 1000);
}
function toPickerTypes(filters) {
    if (!filters || filters.length === 0) {
        return { 'types': [], 'excludeAcceptAllOption': false };
    }
    let allowAll = false;
    const types = [];
    for (const filter of filters) {
        const exts = [];
        for (const raw of filter.accept) {
            if (raw === '*' || raw === '.*') {
                allowAll = true;
                continue;
            }
            const clean = raw.replace(/^\.+/, '');
            if (clean) {
                exts.push(`.${clean}`);
            }
        }
        if (exts.length > 0) {
            types.push({
                'description': filter.name,
                'accept': { 'application/octet-stream': exts },
            });
        }
    }
    return {
        'types': types,
        'excludeAcceptAllOption': !allowAll && types.length > 0,
    };
}
function pickFilesByInput(filters, multiple) {
    return new Promise((resolve) => {
        const input = document.createElement('input');
        input.type = 'file';
        input.multiple = multiple;
        input.style.display = 'none';
        if (filters && filters.length > 0) {
            const hasAll = filters.some((f) => f.accept.includes('*'));
            if (!hasAll) {
                const exts = filters.flatMap((f) => f.accept)
                    .map((ext) => ext.replace(/^\.+/, ''))
                    .filter(Boolean)
                    .map((ext) => `.${ext}`);
                if (exts.length > 0) {
                    input.accept = exts.join(',');
                }
            }
        }
        let settled = false;
        const finish = (files) => {
            if (settled) {
                return;
            }
            settled = true;
            input.remove();
            resolve(files);
        };
        input.addEventListener('change', () => {
            const list = input.files ? Array.from(input.files) : [];
            finish(list.length > 0 ? list : null);
        });
        input.addEventListener('cancel', () => {
            finish(null);
        });
        document.body.appendChild(input);
        input.click();
    });
}
