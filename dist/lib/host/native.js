import * as clickgo from '../../clickgo';
import * as lNative from '../native';
import * as lTool from '../tool';
// ================
// --- 公开 API ---
// ================
/**
 * --- 将 Native 返回的无前缀路径规范为 ClickGo 标准 /storage/... 路径 ---
 * @param parsedPath 经 lNative.parsePath 规范化的路径（以 / 开头）
 * @returns 完整 ClickGo 标准路径
 */
export function toStorageVfsPath(parsedPath) {
    if (parsedPath.startsWith('/storage/')) {
        return parsedPath;
    }
    const clean = parsedPath.startsWith('/') ? parsedPath : `/${parsedPath}`;
    return `/storage${clean}`;
}
/**
 * --- 从 ClickGo 标准 /storage/... 路径剥离前缀，供 Native 桥接命令使用 ---
 * @param vfsPath ClickGo 标准路径
 * @returns 去掉 /storage 后的 / 开头路径；非 /storage 路径返回 null
 */
export function fromStorageVfsPath(vfsPath) {
    if (vfsPath === '/storage' || vfsPath === '/storage/') {
        return '/';
    }
    if (vfsPath.startsWith('/storage/')) {
        return vfsPath.slice(8);
    }
    return null;
}
/** --- 将 Native stat 载荷转为标准 IStats --- */
function toNativeStats(item) {
    if (!item) {
        return null;
    }
    const mtimeMs = item.modifiedMs ?? 0;
    const mdate = new Date(mtimeMs);
    const ctimeMs = item.ctimeMs ?? item.createdMs ?? mtimeMs;
    const birthtimeMs = item.birthtimeMs ?? item.createdMs ?? mtimeMs;
    return {
        isFile: () => Boolean(item.isFile),
        isDirectory: () => Boolean(item.isDir),
        isSymbolicLink: () => Boolean(item.isSymlink),
        'size': item.size ?? 0,
        'blksize': 4096,
        'atimeMs': mtimeMs,
        'mtimeMs': mtimeMs,
        'ctimeMs': ctimeMs,
        'birthtimeMs': birthtimeMs,
        'atime': item.atime ?? mdate,
        'mtime': item.mtime ?? mdate,
        'ctime': item.ctime ?? new Date(ctimeMs),
        'birthtime': item.birthtime ?? new Date(birthtimeMs),
    };
}
/** --- 将 Native 目录列表载荷转为标准 IDirent[] --- */
function toNativeDirents(ls) {
    if (!Array.isArray(ls)) {
        return [];
    }
    return ls.map((item) => ({
        isFile: () => Boolean(item.isFile),
        isDirectory: () => Boolean(item.isDir),
        isSymbolicLink: () => false,
        'name': String(item.name ?? ''),
    }));
}
/** --- 按字节分片读取 Blob 或转为文本 --- */
function readSlicedBlob(bytes, path, options) {
    const blob = new Blob([bytes.buffer], {
        'type': lTool.getMimeByPath(path).mime,
    });
    const sliced = (options.start !== undefined || options.end !== undefined)
        ? blob.slice(options.start ?? 0, options.end, blob.type)
        : blob;
    return options.encoding ? sliced.text() : sliced;
}
function base64ToBytes(b64) {
    const fromBase64 = Uint8Array.fromBase64;
    if (typeof fromBase64 === 'function') {
        return fromBase64.call(Uint8Array, b64);
    }
    const bin = atob(b64);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; ++i) {
        out[i] = bin.charCodeAt(i);
    }
    return out;
}
function bytesToBase64(bytes) {
    const toBase64 = Uint8Array.prototype.toBase64;
    if (typeof toBase64 === 'function') {
        return toBase64.call(bytes);
    }
    const chunks = [];
    const step = 0x8000;
    for (let i = 0; i < bytes.length; i += step) {
        chunks.push(String.fromCharCode(...bytes.subarray(i, i + step)));
    }
    return btoa(chunks.join(''));
}
/**
 * --- 创建 Native 本地磁盘 /storage/ 驱动（仅真实本地环境可用，不开放给外部宿主覆写） ---
 * @returns Native 本地 /storage/ 驱动
 */
export function createNativeStorageFsDriver() {
    return {
        getContent: async (ctx, path, options = {}) => {
            if (options.encoding && options.start === undefined && options.end === undefined) {
                return lNative.fs.readText(ctx.taskId, path);
            }
            const bytes = await lNative.fs.readBytes(ctx.taskId, path);
            if (bytes === null) {
                return null;
            }
            return readSlicedBlob(bytes, path, options);
        },
        putContent: async (ctx, path, data) => {
            if (typeof data === 'string') {
                return lNative.fs.writeText(ctx.taskId, path, data);
            }
            const bytes = new Uint8Array(await data.arrayBuffer());
            return lNative.fs.writeBytes(ctx.taskId, path, bytes);
        },
        unlink: (ctx, path) => lNative.fs.remove(ctx.taskId, path, false),
        stats: async (ctx, path) => toNativeStats(await lNative.fs.stat(ctx.taskId, path)),
        mkdir: (ctx, path) => lNative.fs.mkdir(ctx.taskId, path, true),
        rmdir: (ctx, path) => lNative.fs.remove(ctx.taskId, path, true),
        rename: (ctx, oldPath, newPath) => lNative.fs.rename(ctx.taskId, oldPath, newPath),
        readDir: async (ctx, path) => toNativeDirents(await lNative.fs.listDir(ctx.taskId, path)),
        copyFile: (ctx, src, dest) => lNative.fs.copyFile(ctx.taskId, src, dest),
    };
}
/**
 * --- 创建 Native 应用私有目录 /appdata/ 驱动（由 Rust 按 auth.app_id 严格沙箱隔离，无需全局磁盘 fs.* 权限） ---
 * @returns Native /appdata/ 驱动
 */
function createNativeAppDataDriver() {
    return {
        getContent: async (ctx, path, options = {}) => {
            try {
                if (options.encoding && options.start === undefined && options.end === undefined) {
                    const text = await lNative.invoke(ctx.taskId, 'appdata.readText', { 'path': path });
                    return typeof text === 'string' ? text : null;
                }
                const b64 = await lNative.invoke(ctx.taskId, 'appdata.readBase64', { 'path': path });
                if (typeof b64 !== 'string') {
                    return null;
                }
                return await readSlicedBlob(base64ToBytes(b64), path, options);
            }
            catch {
                return null;
            }
        },
        putContent: async (ctx, path, data) => {
            try {
                if (typeof data === 'string') {
                    return await lNative.invoke(ctx.taskId, 'appdata.writeText', {
                        'path': path,
                        'content': data,
                        'createParents': true,
                    }) === true;
                }
                const bytes = new Uint8Array(await data.arrayBuffer());
                return await lNative.invoke(ctx.taskId, 'appdata.writeBase64', {
                    'path': path,
                    'dataBase64': bytesToBase64(bytes),
                    'createParents': true,
                }) === true;
            }
            catch {
                return false;
            }
        },
        unlink: async (ctx, path) => {
            try {
                return await lNative.invoke(ctx.taskId, 'appdata.remove', {
                    'path': path,
                    'recursive': false,
                }) === true;
            }
            catch {
                return false;
            }
        },
        stats: async (ctx, path) => {
            try {
                return toNativeStats(await lNative.invoke(ctx.taskId, 'appdata.stat', { 'path': path }));
            }
            catch {
                return null;
            }
        },
        mkdir: async (ctx, path) => {
            try {
                return await lNative.invoke(ctx.taskId, 'appdata.mkdir', {
                    'path': path,
                    'recursive': true,
                }) === true;
            }
            catch {
                return false;
            }
        },
        rmdir: async (ctx, path) => {
            try {
                return await lNative.invoke(ctx.taskId, 'appdata.remove', {
                    'path': path,
                    'recursive': true,
                }) === true;
            }
            catch {
                return false;
            }
        },
        rename: async (ctx, oldPath, newPath) => {
            try {
                return await lNative.invoke(ctx.taskId, 'appdata.rename', {
                    'from': oldPath,
                    'to': newPath,
                }) === true;
            }
            catch {
                return false;
            }
        },
        readDir: async (ctx, path) => {
            try {
                return toNativeDirents(await lNative.invoke(ctx.taskId, 'appdata.listDir', { 'path': path }));
            }
            catch {
                return [];
            }
        },
        copyFile: async (ctx, src, dest) => {
            try {
                return await lNative.invoke(ctx.taskId, 'appdata.copyFile', {
                    'from': src,
                    'to': dest,
                }) === true;
            }
            catch {
                return false;
            }
        },
    };
}
/**
 * --- 创建内置 Native 宿主驱动，将统一 ClickGo API 透明桥接到 Rust 宿主 ---
 * @returns Native 宿主提供者
 */
export function createNativeHostProvider() {
    return {
        'appdata': createNativeAppDataDriver(),
        'storage': {
            get: async (ctx, key) => {
                try {
                    const res = await lNative.invoke(ctx.taskId, 'storage.get', { 'key': key });
                    if (res === undefined) {
                        return false;
                    }
                    return res?.exists ? { 'value': res.value } : null;
                }
                catch {
                    return false;
                }
            },
            set: async (ctx, key, value) => {
                try {
                    return await lNative.invoke(ctx.taskId, 'storage.set', { 'key': key, 'value': value }) === true;
                }
                catch {
                    return false;
                }
            },
            remove: async (ctx, key) => {
                try {
                    return await lNative.invoke(ctx.taskId, 'storage.remove', { 'key': key }) === true;
                }
                catch {
                    return false;
                }
            },
            keys: async (ctx) => {
                try {
                    const res = await lNative.invoke(ctx.taskId, 'storage.keys');
                    return Array.isArray(res) ? res.filter((k) => typeof k === 'string') : [];
                }
                catch {
                    return [];
                }
            },
        },
        'secret': {
            isAvailable: async (ctx) => {
                try {
                    return await lNative.invoke(ctx.taskId, 'secret.isAvailable') === true;
                }
                catch {
                    return false;
                }
            },
            get: async (ctx, key) => {
                try {
                    const res = await lNative.invoke(ctx.taskId, 'secret.get', { 'key': key });
                    if (res === undefined) {
                        return false;
                    }
                    return typeof res === 'string' ? res : null;
                }
                catch {
                    return false;
                }
            },
            set: async (ctx, key, value) => {
                try {
                    return await lNative.invoke(ctx.taskId, 'secret.set', { 'key': key, 'value': value }) === true;
                }
                catch {
                    return false;
                }
            },
            remove: async (ctx, key) => {
                try {
                    return await lNative.invoke(ctx.taskId, 'secret.remove', { 'key': key }) === true;
                }
                catch {
                    return false;
                }
            },
        },
        'fileDialog': {
            open: async (ctx, options) => {
                const rawPath = options.path ? (fromStorageVfsPath(options.path) ?? options.path) : undefined;
                const res = await lNative.invoke(ctx.taskId, 'system.dialog.open', {
                    'title': options.title,
                    'path': rawPath ? lNative.formatPath(rawPath) : undefined,
                    'filters': options.filters ?? [],
                    'directory': Boolean(options.props?.directory),
                    'multiple': Boolean(options.props?.multi),
                });
                if (!Array.isArray(res) || res.length === 0) {
                    return null;
                }
                return res
                    .filter((item) => typeof item === 'string')
                    .map((item) => toStorageVfsPath(lNative.parsePath(item)));
            },
            save: async (ctx, options) => {
                const rawPath = options.path ? (fromStorageVfsPath(options.path) ?? options.path) : undefined;
                const res = await lNative.invoke(ctx.taskId, 'system.dialog.save', {
                    'title': options.title,
                    'defaultName': options.defaultName,
                    'path': rawPath ? lNative.formatPath(rawPath) : undefined,
                    'filters': options.filters ?? [],
                });
                return typeof res === 'string' ? toStorageVfsPath(lNative.parsePath(res)) : null;
            },
        },
        'db': {
            openApp: (ctx, name) => lNative.db.openApp(ctx.taskId, name),
            openFile: (ctx, path) => {
                const rel = fromStorageVfsPath(path);
                if (!rel) {
                    return Promise.resolve(null);
                }
                return lNative.db.openFile(ctx.taskId, rel);
            },
            execute: (ctx, handleId, sql, params) => lNative.db.execute(ctx.taskId, handleId, sql, params),
            query: (ctx, handleId, sql, params) => lNative.db.query(ctx.taskId, handleId, sql, params),
            close: (ctx, handleId) => lNative.db.close(ctx.taskId, handleId),
        },
        'clipboard': {
            readText: (ctx) => lNative.clipboard.readText(ctx.taskId),
            writeText: (ctx, text) => lNative.clipboard.writeText(ctx.taskId, text),
        },
        'notify': {
            send: (ctx, title, body) => lNative.notify(ctx.taskId, title, body),
        },
        openUrl: (ctx, url) => lNative.openUrl(ctx.taskId, url),
        'update': isNativeUpdateDisabled() ? null : {
            check: (ctx) => lNative.checkUpdates(ctx.taskId),
            download: (ctx) => lNative.downloadUpdate(ctx.taskId),
            install: (ctx) => lNative.installUpdate(ctx.taskId),
            getState: (ctx) => lNative.getUpdateState(ctx.taskId),
            onState: (ctx, handler, formId) => {
                lNative.on(ctx.taskId, 'update-state', handler, false, formId);
            },
        },
        'autostart': {
            get: (ctx) => lNative.autostart.get(ctx.taskId),
            set: (ctx, enabled) => lNative.autostart.set(ctx.taskId, enabled),
        },
        'tray': {
            sync: (ctx, trays) => {
                const first = Object.values(trays).find((item) => item.taskId === ctx.taskId);
                if (!first) {
                    return lNative.tray.update(ctx.taskId, { 'tooltip': '', 'menu': [] });
                }
                return lNative.tray.update(ctx.taskId, {
                    'tooltip': first.tip,
                    'menu': first.menu.map((item) => ({
                        'id': item.id,
                        'label': item.label,
                        'disabled': item.disabled,
                    })),
                });
            },
        },
        'window': {
            isManaged: (findex) => findex === 0 && !clickgo.hasFrame(),
            min: (current) => lNative.min(current),
            max: (current) => lNative.max(current),
            unmaximize: (current) => lNative.unmaximize(current),
            restore: (current) => lNative.restore(current),
            size: (current, width, height, center) => lNative.size(current, width, height, center),
            minSize: (current, width, height) => lNative.minSize(current, width, height),
            maximizable: (current, val) => lNative.maximizable(current, val),
            startDragging: (current) => lNative.startDragging(current),
            close: (current) => lNative.close(current),
            setTitle: (current, title) => lNative.setTitle(current, title),
            isMax: (current) => lNative.isMax(current),
            on: (current, event, handler, formId) => {
                lNative.on(current, event, handler, false, formId);
            },
        },
    };
}
/**
 * --- 判断 Native 宿主是否通过 meta.update = false 声明禁用自更新（如 Mac App Store / Flatpak / Snap / MSIX） ---
 * @returns 明确声明禁用时返回 true；旧壳未提供该字段时回退 false 保持兼容
 */
function isNativeUpdateDisabled() {
    if (typeof window === 'undefined') {
        return false;
    }
    const bridge = window['__CLICKGO_HOST__'];
    return bridge?.meta?.update === false;
}
