// Run after TypeScript compilation: node dist/abox/test/host-provider.mjs
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFile } from 'node:fs/promises';
import ts from 'typescript';
import { JSDOM } from 'jsdom';

const dom = new JSDOM('<!doctype html><html><head></head><body><div id="cg-wrap"></div></body></html>', {
    'url': 'https://example.test/',
});

/**
 * --- 从实际 TS 源码在隔离 VM 上下文中加载模块，用于精确验证各宿主驱动路由 ---
 * @param relPath 相对 dist/abox/test/ 的源码路径
 * @param modules 依赖模块替身
 * @param extra 附加全局对象
 * @returns 模块导出对象
 */
async function loadModule(relPath, modules, extra = {}) {
    const source = await readFile(new URL(relPath, import.meta.url), 'utf8');
    const exports = {};
    const scope = {
        exports,
        require: (name) => {
            if (Object.hasOwn(modules, name)) {
                return modules[name];
            }
            throw new Error(`Missing mock module "${name}" required by ${relPath}`);
        },
        window: dom.window,
        document: dom.window.document,
        navigator: dom.window.navigator,
        localStorage: dom.window.localStorage,
        Blob,
        File: dom.window.File,
        FileReader: dom.window.FileReader,
        TextEncoder,
        URL: dom.window.URL,
        atob,
        btoa,
        setTimeout,
        clearTimeout,
        ...extra,
    };
    const compiled = ts.transpileModule(source, {
        compilerOptions: {
            module: ts.ModuleKind.CommonJS,
            target: ts.ScriptTarget.ES2022,
        },
    }).outputText;
    vm.runInNewContext(compiled, scope);
    return exports;
}

// --- 共享桩状态 ---
const sysId = 'test-sys-id';
const tasks = {
    't1': {
        'id': 't1', 'appId': 'net.maiyun.notepad', 'path': '/apps/notepad.cga', 'current': '/storage/',
        'ending': false, 'customTheme': false,
        'app': { 'config': { 'version': '4.0.7', 'update': 'https://example.test/notepad/latest.json' } },
    },
    't2': {
        'id': 't2', 'appId': 'net.maiyun.beads', 'path': '/mounted/store/beads.cga', 'current': '/storage/',
        'ending': false, 'customTheme': false,
        'app': { 'config': { 'version': '2.2.10' } },
    },
};
const runtimes = {
    't1': { 'permissions': ['root'] },
    't2': { 'permissions': [] },
};
for (const tid of Object.keys(tasks)) {
    const root = dom.window.document.createElement('div');
    root.id = `cg-style-task${tid}`;
    dom.window.document.head.appendChild(root);
}

const triggeredEvents = [];
const notifyCalls = [];
const fsMounts = {};

const mockTask = {
    'systemTaskInfo': { 'taskId': '', 'formId': '', 'length': 0 },
    getOrigin: (id) => tasks[id] ?? null,
    getOriginList: async () => tasks,
    getRuntime: (_sys, id) => runtimes[id] ?? null,
    hasUpdateFeedTask: () => Object.values(tasks).some(
        (item) => !item.ending && typeof item.app?.config?.update === 'string' && Boolean(item.app.config.update.trim())
    ),
    checkPermission: async (taskId, perm) => {
        if (taskId === sysId) {
            return [true];
        }
        const perms = runtimes[taskId]?.permissions ?? [];
        if (perms.includes('root') || perms.includes(perm)) {
            return [true];
        }
        if (perm.startsWith('fs.') && perm.endsWith('r') && perms.includes(perm.slice(0, -1) + 'w')) {
            return [true];
        }
        return [false];
    },
};

const mockCore = {
    'config': { 'locale': 'en' },
    trigger: async (name, ...args) => {
        triggeredEvents.push({ name, args });
    },
};

const dialogCalls = [];
const dialogReplies = [];
const aliveForms = new Set(['f1']);
const mockForm = {
    'elements': { 'wrap': dom.window.document.getElementById('cg-wrap') },
    get: (id) => aliveForms.has(id) ? { 'formId': id } : null,
    dialog: async (_owner, opts) => {
        dialogCalls.push(opts);
        const reply = dialogReplies.shift();
        return typeof reply === 'function' ? reply(opts) : reply;
    },
    notify: (opts) => { notifyCalls.push(opts); },
    superConfirm: async () => { superConfirmCalls++; return true; },
};
let superConfirmCalls = 0;

const mockTool = {
    escapeHTML: (s) => s,
    urlResolve: (_base, p) => {
        const clean = p.replace(/\\/g, '/').replace(/\/+/g, '/');
        return clean.startsWith('/') ? clean : `/${clean}`;
    },
    getMimeByPath: () => ({ 'ext': 'txt', 'mime': 'text/plain' }),
    stylePrepend: (style) => ({ 'style': style }),
    styleUrl2DataUrl: async (_p, style) => style,
};

let mockColorScheme = 'system';
const pushedThemeStyles = [];
const removedThemeTasks = [];
const darkListeners = new Set();
const mockDom = {
    'is': { 'dark': false },
    onDarkChange: (fn) => {
        darkListeners.add(fn);
        return () => darkListeners.delete(fn);
    },
    pushStyle: (taskId, style, type, name) => {
        if (type === 'theme') {
            pushedThemeStyles.push({ taskId, style, name });
        }
    },
    removeStyle: (taskId, type) => {
        if (type === 'theme') {
            removedThemeTasks.push(taskId);
        }
    },
    getStyleCount: () => 0,
    setColorScheme: (_sys, scheme) => {
        mockColorScheme = scheme;
        const next = scheme === 'dark';
        const changed = mockDom.is.dark !== next;
        mockDom.is.dark = next;
        if (changed) {
            for (const fn of darkListeners) {
                fn(next);
            }
        }
        return true;
    },
    getColorScheme: () => mockColorScheme,
};

let nativeMode = false;
let nativeFrame = false;
const nativeInvokes = [];
const mockClickgo = {
    isNative: () => nativeMode,
    hasFrame: () => nativeFrame,
    getPlatform: () => 'linux',
    getDirname: () => 'https://example.test/clickgo',
    getCdn: () => 'https://cdn.jsdelivr.net',
};

// --- 内存 OPFS 桩（用于验证纯 OPFS /appdata/ 与 Web SQLite 能力探测） ---
let opfsEnabled = false;
function createMemoryOpfsRoot() {
    function makeDir(name) {
        const children = new Map();
        return {
            'kind': 'directory',
            'name': name,
            async getDirectoryHandle(childName, opts = {}) {
                const existing = children.get(childName);
                if (existing) {
                    if (existing.kind !== 'directory') {
                        throw new Error('TypeMismatchError');
                    }
                    return existing;
                }
                if (opts.create) {
                    const dir = makeDir(childName);
                    children.set(childName, dir);
                    return dir;
                }
                throw new Error('NotFoundError');
            },
            async getFileHandle(childName, opts = {}) {
                const existing = children.get(childName);
                if (existing) {
                    if (existing.kind !== 'file') {
                        throw new Error('TypeMismatchError');
                    }
                    return existing;
                }
                if (opts.create) {
                    let bytes = new Uint8Array(0);
                    let mtime = Date.now();
                    const fileHandle = {
                        'kind': 'file',
                        'name': childName,
                        async getFile() {
                            const blob = new Blob([bytes]);
                            Object.defineProperty(blob, 'lastModified', { 'value': mtime });
                            return blob;
                        },
                        async createWritable() {
                            const chunks = [];
                            return {
                                async write(data) {
                                    if (typeof data === 'string') {
                                        chunks.push(new TextEncoder().encode(data));
                                    }
                                    else if (data instanceof Blob) {
                                        chunks.push(new Uint8Array(await data.arrayBuffer()));
                                    }
                                    else if (data instanceof Uint8Array) {
                                        chunks.push(new Uint8Array(data));
                                    }
                                },
                                async close() {
                                    const total = chunks.reduce((sum, c) => sum + c.byteLength, 0);
                                    const merged = new Uint8Array(total);
                                    let offset = 0;
                                    for (const c of chunks) {
                                        merged.set(c, offset);
                                        offset += c.byteLength;
                                    }
                                    bytes = merged;
                                    mtime = Date.now();
                                },
                            };
                        },
                    };
                    children.set(childName, fileHandle);
                    return fileHandle;
                }
                throw new Error('NotFoundError');
            },
            async removeEntry(childName, opts = {}) {
                const existing = children.get(childName);
                if (!existing) {
                    throw new Error('NotFoundError');
                }
                if (existing.kind === 'directory' && !opts.recursive && existing._size() > 0) {
                    throw new Error('InvalidModificationError');
                }
                children.delete(childName);
            },
            async *entries() {
                for (const entry of children.entries()) {
                    yield entry;
                }
            },
            _size() {
                return children.size;
            },
        };
    }
    return makeDir('');
}
let opfsRoot = createMemoryOpfsRoot();
Object.defineProperty(dom.window.navigator, 'storage', {
    'configurable': true,
    get: () => (opfsEnabled ? { getDirectory: async () => opfsRoot } : undefined),
});

const mockNative = {
    parsePath: (p) => p.replace(/\\/g, '/'),
    formatPath: (p) => p,
    invoke: async (current, cmd, payload) => {
        nativeInvokes.push({ current, cmd, payload });
        if (cmd === 'storage.get') {
            return { 'exists': true, 'value': '1.8' };
        }
        if (cmd === 'storage.set' || cmd === 'storage.remove') {
            return true;
        }
        if (cmd === 'storage.keys') {
            return ['lineHeight', 'theme'];
        }
        if (cmd === 'secret.isAvailable') {
            return true;
        }
        if (cmd === 'secret.get') {
            return 'sec\\with\\backslash';
        }
        if (cmd === 'secret.set' || cmd === 'secret.remove') {
            return true;
        }
        if (cmd === 'system.dialog.open') {
            return ['/home/user/demo.txt'];
        }
        if (cmd === 'system.dialog.save') {
            return '/home/user/out.txt';
        }
        if (cmd === 'appdata.writeText' || cmd === 'appdata.writeBase64' || cmd === 'appdata.mkdir'
            || cmd === 'appdata.remove' || cmd === 'appdata.rename' || cmd === 'appdata.copyFile') {
            return true;
        }
        if (cmd === 'appdata.readText') {
            return `native-appdata:${payload.path}`;
        }
        if (cmd === 'appdata.readBase64') {
            return Buffer.from(`native-appdata:${payload.path}`, 'utf8').toString('base64');
        }
        if (cmd === 'appdata.stat') {
            return { 'isFile': true, 'isDir': false, 'isSymlink': false, 'size': 20, 'modifiedMs': 2000 };
        }
        if (cmd === 'appdata.listDir') {
            return [{ 'name': 'history.json', 'isFile': true, 'isDir': false }];
        }
        return null;
    },
    fs: {
        readText: async (_cur, path) => `native:${path}`,
        readBytes: async (_cur, path) => new TextEncoder().encode(`native:${path}`),
        writeText: async () => true,
        writeBytes: async () => true,
        remove: async () => true,
        stat: async () => ({ 'isFile': true, 'isDir': false, 'isSymlink': false, 'size': 12, 'modifiedMs': 1000 }),
        mkdir: async () => true,
        rename: async () => true,
        listDir: async () => [{ 'name': 'demo.txt', 'isFile': true, 'isDir': false }],
        copyFile: async () => true,
    },
    db: {
        openApp: async (_cur, name) => ({ 'handleId': `app:${name}` }),
        openFile: async (_cur, path) => ({ 'handleId': `file:${path}` }),
        execute: async () => ({ 'changes': 1 }),
        query: async () => ({ 'rows': [] }),
        close: async () => true,
    },
    clipboard: {
        readText: async () => 'native-clip',
        writeText: async () => true,
    },
    notify: async () => true,
    openUrl: async () => true,
    checkUpdates: async () => ({ 'status': 'available', 'currentVersion': '4.0.7', 'version': '4.0.8' }),
    downloadUpdate: async () => ({ 'status': 'downloaded', 'currentVersion': '4.0.7', 'version': '4.0.8' }),
    installUpdate: async () => ({ 'status': 'restarting', 'currentVersion': '4.0.7', 'version': '4.0.8' }),
    getUpdateState: async () => ({ 'status': 'idle', 'currentVersion': '4.0.7' }),
    autostart: {
        get: async () => true,
        set: async () => true,
    },
    tray: { update: async () => true },
    min: async () => true,
    max: async () => true,
    unmaximize: async () => true,
    restore: async () => true,
    size: async () => true,
    minSize: async () => true,
    maximizable: async () => true,
    startDragging: async () => true,
    close: async () => true,
    setTitle: async () => true,
    isMax: async () => false,
    on() {},
};

const mockFsForWeb = {
    mount: (_cur, name, handler) => {
        fsMounts[name] = handler;
        return true;
    },
};

// --- 加载 host/web, host/web-db, host/native, host, storage, secret, db, system, fs, theme ---
const webFeedRequests = [];
let mockWebFeedFetch = async (url, opts) => {
    webFeedRequests.push({ url, opts });
    return {
        'ok': true,
        'json': async () => ({
            'version': '4.0.7',
            'platforms': {},
            'cga': { 'version': '4.0.9', 'url': 'https://example.test/notepad/app.cga', 'sha256': 'abc' },
        }),
    };
};
const toolVersion = await loadModule('../../lib/tool/version.ts', {});
const hostWeb = await loadModule('../../lib/host/web.ts', {
    '../form': mockForm,
    '../fs': mockFsForWeb,
    '../tool/version': toolVersion,
}, {
    'fetch': (url, opts) => mockWebFeedFetch(url, opts),
    'AbortSignal': AbortSignal,
});
const hostWebDb = await loadModule('../../lib/host/web-db.ts', {});
const hostNative = await loadModule('../../lib/host/native.ts', {
    '../../clickgo': mockClickgo,
    '../native': mockNative,
    '../tool': mockTool,
});
const host = await loadModule('../../lib/host.ts', {
    '../clickgo': mockClickgo,
    './core': mockCore,
    './dom': mockDom,
    './task': mockTask,
    './host/types': {},
    './host/web': hostWeb,
    './host/web-db': hostWebDb,
    './host/native': hostNative,
});
const storage = await loadModule('../../lib/storage.ts', {
    './core': mockCore,
    './form': mockForm,
    './host': host,
    './tool': mockTool,
});
const secret = await loadModule('../../lib/secret.ts', {
    './host': host,
});
const db = await loadModule('../../lib/db.ts', {
    './host': host,
    './task': mockTask,
    './tool': mockTool,
});
const updateLocale = await loadModule('../../lib/system/update-locale.ts', {});
const updatePrompt = await loadModule('../../lib/system/update-prompt.ts', {
    '../core': mockCore,
    '../form': mockForm,
    '../host': host,
    '../tool': mockTool,
    './update-locale': updateLocale,
});
const system = await loadModule('../../lib/system.ts', {
    './host': host,
    './system/update-prompt': updatePrompt,
});
const fsMod = await loadModule('../../lib/fs.ts', {
    '../clickgo': mockClickgo,
    './tool': mockTool,
    './task': mockTask,
    './form': mockForm,
    './core': mockCore,
    './host': host,
});
const theme = await loadModule('../../lib/theme.ts', {
    './zip': {},
    './tool': mockTool,
    './task': mockTask,
    './dom': mockDom,
    './fs': fsMod,
    './host': host,
    './core': mockCore,
    './form': mockForm,
});

// --- 让 webfile 挂载直接接入真实的 fsMod.mount ---
mockFsForWeb.mount = fsMod.mount;

host.initSysId(sysId);
storage.initSysId(sysId);
fsMod.initSysId(sysId);
theme.initSysId(sysId);

// ====================================
// --- 1. 独立网页模式（Standalone） ---
// ====================================
host.init();
assert.equal(host.getMode(), 'standalone');
assert.equal(host.getThemePolicy(), 'global');
assert.equal(host.can('storage'), true);
assert.equal(host.can('secret'), false);
assert.equal(host.can('fs.storage'), false);
assert.equal(host.can('fs.appdata'), false, 'OPFS unavailable => fs.appdata is false (no IDB fallback)');
assert.equal(await fsMod.stats('t2', '/appdata'), null);
assert.equal(await fsMod.putContent('t2', '/appdata/a.txt', 'fail'), false);
assert.equal(host.can('db'), false);
assert.equal(host.can('dialog.open'), true);
assert.equal(host.can('dialog.save'), true);
assert.equal(host.can('tray'), false);
assert.equal(host.can('update', 't1'), true, 'Standalone web task with config.update supports built-in update check');
assert.equal(host.can('update', 't2'), false, 'Standalone web task without config.update reports update=false');
assert.equal(host.can('update'), true);

// --- 内置语义版本比较与 latest.json 清单解析 ---
assert.equal(toolVersion.compareVersion('2.9.99', '2.10.0'), -1);
assert.equal(toolVersion.isNewerVersion('2.2.10', '2.2.11'), true);
assert.equal(toolVersion.isNewerVersion('2.2.10-beta.1', '2.2.10'), true);
assert.equal(toolVersion.isNewerVersion('2.2.10', '2.2.10-beta.1'), false);
assert.equal(toolVersion.isNewerVersion('2.2.10-rc.1', '2.2.10-rc.2'), true);
assert.equal(toolVersion.isNewerVersion('02.0.1', '2.0.2'), null);
assert.equal(toolVersion.parseUpdateFeed({
    'version': 'v4.0.0',
    'platforms': { 'linux-x64': { 'url': 'https://example.test/a.deb', 'sha256': '11' } },
    'cga': { 'version': 'v4.0.9', 'url': 'https://example.test/app.cga', 'sha256': '22' },
})?.cga?.version, '4.0.9');
assert.equal(toolVersion.parseUpdateFeed({ 'version': 'bad' }), null);

// --- 独立网页默认更新驱动自动读取 config.update 指向的 latest.json ---
const webUpdateAvailable = await system.update.check('t1');
assert.deepEqual({ ...webUpdateAvailable }, { 'status': 'downloaded', 'currentVersion': '4.0.7', 'version': '4.0.9' });
assert.match(webFeedRequests[0].url, /^https:\/\/example\.test\/notepad\/latest\.json\?t=\d+$/);
assert.equal(webFeedRequests[0].opts.cache, 'no-store');
assert.equal(webFeedRequests[0].opts.credentials, 'omit');
assert.deepEqual({ ...(await system.update.check('t2')) }, {
    'status': 'disabled', 'currentVersion': '2.2.10', 'reason': 'not-enabled',
});
mockWebFeedFetch = async (url, opts) => {
    webFeedRequests.push({ url, opts });
    return { 'ok': true, 'json': async () => ({ 'version': '4.0.7', 'cga': { 'version': '4.0.7' } }) };
};
assert.deepEqual({ ...(await system.update.check('t1')) }, { 'status': 'up-to-date', 'currentVersion': '4.0.7' });
mockWebFeedFetch = async () => Promise.reject(new TypeError('offline'));
assert.deepEqual({ ...(await system.update.check('t1')) }, {
    'status': 'error', 'currentVersion': '4.0.7', 'errorCode': 'check-failed',
});
const customWebUpdater = host.createWebUpdateDriver({
    resolveEndpoint: () => '/stc/latest.json',
});
mockWebFeedFetch = async (url, opts) => {
    webFeedRequests.push({ url, opts });
    return { 'ok': true, 'json': async () => ({ 'version': '5.0.0' }) };
};
assert.deepEqual({
    ...(await customWebUpdater.check({
        'taskId': 't1', 'appId': 'net.maiyun.notepad', 'hasStableAppId': true, 'path': '/apps/notepad.cga',
        'version': '4.0.7', 'update': 'https://example.test/notepad/latest.json', 'isSys': false,
    })),
}, { 'status': 'downloaded', 'currentVersion': '4.0.7', 'version': '5.0.0' });
assert.match(webFeedRequests.at(-1).url, /^\/stc\/latest\.json\?t=\d+$/);
host.releaseTaskResources('t1');
assert.equal((await system.update.getState('t1'))?.status, 'idle');

// --- 启用浏览器 OPFS 后：/appdata/ 按 appId 隔离、免权限弹窗、支持文本/二进制与跨空间复制 ---
opfsEnabled = true;
opfsRoot = createMemoryOpfsRoot();
assert.equal(host.can('fs.appdata'), true);
assert.equal((await fsMod.stats('t2', '/appdata'))?.isDirectory(), true);
assert.equal((await fsMod.readDir('t2', '/')).some((item) => item.name === 'appdata' && item.isDirectory()), true);
assert.equal(await fsMod.mkdir('t2', '/appdata/history/images'), true);
assert.equal(await fsMod.putContent('t2', '/appdata/history/index.json', '{"items":1}'), true);
assert.equal(await fsMod.getContent('t2', '/appdata/history/index.json', 'utf8'), '{"items":1}');
assert.equal(await fsMod.getContent('t1', '/appdata/history/index.json', 'utf8'), null, 'appId isolation between t1 and t2');
assert.equal(await fsMod.putContent('t2', '/appdata/history/images/a.bin', new Blob([new Uint8Array([1, 2, 3, 4])])), true);
const appDataSlice = await fsMod.getContent('t2', '/appdata/history/images/a.bin', { 'start': 1, 'end': 3 });
assert.ok(appDataSlice instanceof Blob);
assert.deepEqual(Array.from(new Uint8Array(await appDataSlice.arrayBuffer())), [2, 3]);
assert.equal((await fsMod.stats('t2', '/appdata/history/images/a.bin'))?.size, 4);
assert.equal(await fsMod.copyFile('t2', '/appdata/history/index.json', '/appdata/history/index.bak.json'), true);
assert.equal(await fsMod.rename('t2', '/appdata/history/index.bak.json', '/appdata/history/index.moved.json'), true);
assert.equal(await fsMod.getContent('t2', '/appdata/history/index.moved.json', 'utf8'), '{"items":1}');
assert.equal((await fsMod.readDir('t2', '/appdata/history')).some((item) => item.name === 'index.moved.json'), true);
assert.equal(await fsMod.unlink('t2', '/appdata/history/index.moved.json'), true);
assert.equal(await fsMod.unlink('t2', '/appdata/history/images/a.bin'), true);
assert.equal(await fsMod.rmdir('t2', '/appdata/history/images'), true);
assert.equal(await fsMod.stats('t2', '/appdata/history/images'), null);
assert.equal(await fsMod.putContent('t2', '/appdata/../escape.txt', 'nope'), false);
opfsEnabled = false;

// --- 非 sysId 禁止注册宿主驱动 ---
assert.equal(host.register('t1', { 'mode': 'desktop' }), false);
assert.equal(host.getMode(), 'standalone');

// --- localStorage 按 appId 隔离异步读写 ---
assert.equal(await storage.set('t1', 'lineHeight', '1.8'), true);
assert.equal(await storage.set('t2', 'lineHeight', '1.2'), true);
assert.equal(await storage.get('t1', 'lineHeight'), '1.8');
assert.equal(await storage.get('t2', 'lineHeight'), '1.2');
assert.deepEqual(Array.from(await storage.keys('t1')), ['lineHeight']);
assert.equal(await storage.remove('t1', 'lineHeight'), true);
assert.equal(await storage.get('t1', 'lineHeight'), null);
assert.equal(await storage.get('t2', 'lineHeight'), '1.2');

// --- 独立网页 secret 不可用且不退回明文 ---
assert.equal(await secret.isAvailable('t1'), false);
assert.equal(await secret.set('t1', 'token', 'abc'), false);
assert.equal(await secret.get('t1', 'token'), false);

// --- 独立网页 saveDialog 返回统一标准 /mounted/webfile/... 路径，非 root 任务 t2 也能直接读写，并支持跨空间复制到 /appdata/ ---
opfsEnabled = true;
const webSavePath = await fsMod.saveDialog('t2', { 'defaultName': 'hello.txt' });
assert.ok(webSavePath?.startsWith('/mounted/webfile/'));
assert.ok(webSavePath?.endsWith('/hello.txt'));
assert.equal(await fsMod.putContent('t2', webSavePath, 'web saved text'), true);
const readBackBlob = await fsMod.getContent('t2', webSavePath);
assert.ok(readBackBlob instanceof Blob);
assert.equal(await readBackBlob.text(), 'web saved text');
assert.equal(await fsMod.copyFile('t2', webSavePath, '/appdata/imported.txt'), true);
assert.equal(await fsMod.getContent('t2', '/appdata/imported.txt', 'utf8'), 'web saved text');
opfsEnabled = false;

// --- 任务结束释放 webfile 句柄 ---
host.releaseTaskResources('t2');
assert.equal(await fsMod.getContent('t2', webSavePath), null);

// ===========================================
// --- 2. Native 驱动适配（Rust 宿主透明桥接） ---
// ===========================================
nativeMode = true;
nativeFrame = false;
const nativeProvider = hostNative.createNativeHostProvider();
assert.equal(host.register(sysId, nativeProvider), true);
assert.equal(host.getMode(), 'native');
assert.equal(host.can('secret'), true);
assert.equal(host.can('fs.storage'), true);
assert.equal(host.can('db'), true);
assert.equal(host.can('window.host'), true);
assert.equal(host.isWindowManaged(0), true);
assert.equal(host.isWindowManaged(1), false);

// --- Native storage 走 Rust 持久化而非 localStorage ---
assert.equal(await storage.get('t1', 'lineHeight'), '1.8');
assert.deepEqual(Array.from(await storage.keys('t1')), ['lineHeight', 'theme']);
assert.equal(nativeInvokes.some((item) => item.cmd === 'storage.get' && item.current === 't1'), true);

// --- Native secret 保留反斜杠原值（不误替换 \ 为 /） ---
assert.equal(await secret.isAvailable('t1'), true);
assert.equal(await secret.get('t1', 'apiKey'), 'sec\\with\\backslash');

// --- Native 文件框返回带 /storage 前缀的统一标准路径，直接交 fsMod 读写 ---
const nativeOpenPaths = await fsMod.openDialog('t1');
assert.deepEqual(Array.from(nativeOpenPaths), ['/storage/home/user/demo.txt']);
assert.equal(await fsMod.getContent('t1', nativeOpenPaths[0], 'utf8'), 'native:/home/user/demo.txt');
const nativeSavePath = await fsMod.saveDialog('t1', { 'path': '/storage/home/user/out.txt' });
assert.equal(nativeSavePath, '/storage/home/user/out.txt');

// --- Native db.openFile 自动剥离 /storage 前缀 ---
const nativeDb = await db.openFile('t1', '/storage/home/user/data.db');
assert.deepEqual({ ...nativeDb }, { 'handleId': 'file:/home/user/data.db' });

// --- Native /appdata/ 路由到 appdata.* 沙盒命令，非 root 任务 t2 无需 fs.* 权限即可读写 ---
assert.equal(host.can('fs.appdata'), true);
assert.equal(await fsMod.putContent('t2', '/appdata/notes/a.txt', 'hello native appdata'), true);
assert.equal(nativeInvokes.some((item) => item.cmd === 'appdata.writeText' && item.current === 't2' && item.payload.path === '/notes/a.txt'), true);
assert.equal(await fsMod.getContent('t2', '/appdata/notes/a.txt', 'utf8'), 'native-appdata:/notes/a.txt');
const nativeAppDataBlob = await fsMod.getContent('t2', '/appdata/notes/bin.dat');
assert.ok(nativeAppDataBlob instanceof Blob);
assert.equal(await nativeAppDataBlob.text(), 'native-appdata:/notes/bin.dat');
assert.equal((await fsMod.readDir('t2', '/appdata/'))[0]?.name, 'history.json');

// ========================================================
// --- 3. MAIYUN.RUN（Desktop WebOS 自定义云端宿主驱动） ---
// ========================================================
nativeMode = false;
const cloudKv = new Map();
const cloudSecrets = new Map();
const cloudFiles = new Map([['/Docs/readme.txt', 'hello cloud']]);
const dbLog = [];
const cloudNotify = [];
let clip = '';
let openedUrl = '';

// --- 线上云盘通过 fs.mount 挂载在 /mounted/cloud/，绝不占用本地 /storage/ ---
assert.equal(fsMod.mount(sysId, 'cloud', {
    async getContent(relPath, opts) {
        if (!cloudFiles.has(relPath)) {
            return null;
        }
        const text = cloudFiles.get(relPath);
        const encoding = typeof opts === 'string' ? opts : opts?.encoding;
        return encoding ? text : new Blob([text], { 'type': 'text/plain' });
    },
    async putContent(relPath, data) {
        cloudFiles.set(relPath, typeof data === 'string' ? data : await data.text());
        return true;
    },
}), true);

assert.equal(host.register(sysId, {
    'mode': 'desktop',
    'tray': null,
    'window': null,
    'storage': {
        async get(ctx, key) {
            const full = `${ctx.appId}:${key}`;
            return cloudKv.has(full) ? { 'value': cloudKv.get(full) } : null;
        },
        async set(ctx, key, value) {
            cloudKv.set(`${ctx.appId}:${key}`, value);
            return true;
        },
        async remove(ctx, key) {
            cloudKv.delete(`${ctx.appId}:${key}`);
            return true;
        },
        async keys(ctx) {
            const prefix = `${ctx.appId}:`;
            return Array.from(cloudKv.keys()).filter((k) => k.startsWith(prefix)).map((k) => k.slice(prefix.length));
        },
    },
    'secret': {
        async isAvailable() { return true; },
        async get(ctx, key) {
            const full = `${ctx.appId}:${key}`;
            return cloudSecrets.has(full) ? cloudSecrets.get(full) : null;
        },
        async set(ctx, key, value) {
            cloudSecrets.set(`${ctx.appId}:${key}`, value);
            return true;
        },
        async remove(ctx, key) {
            cloudSecrets.delete(`${ctx.appId}:${key}`);
            return true;
        },
    },
    'fileDialog': {
        async open() { return ['/mounted/cloud/Docs/readme.txt']; },
        async save(_ctx, opts) { return `/mounted/cloud/Docs/${opts.defaultName ?? 'out.txt'}`; },
    },
    'db': {
        async openApp(ctx, name) { dbLog.push(['openApp', ctx.appId, name]); return { 'handleId': 'cloud-db-1' }; },
        async execute(_ctx, handleId, sql) { dbLog.push(['exec', handleId, sql]); return { 'changes': 1 }; },
        async query(_ctx, handleId, sql) { dbLog.push(['query', handleId, sql]); return { 'rows': [] }; },
        async close(_ctx, handleId) { dbLog.push(['close', handleId]); return true; },
    },
    'clipboard': {
        async readText() { return clip; },
        async writeText(_ctx, text) { clip = text; return true; },
    },
    'notify': {
        async send(ctx, title, body) { cloudNotify.push({ 'appId': ctx.appId, title, body }); return true; },
    },
    async openUrl(_ctx, url) {
        openedUrl = url;
        return true;
    },
}), true);

assert.equal(host.getMode(), 'desktop');
assert.equal(host.getThemePolicy(), 'task-only');
assert.equal(host.can('tray'), false, 'Web desktop without mounted systemTask or trayDriver has no tray');
mockTask.systemTaskInfo.taskId = 'sys-bar';
assert.equal(host.can('tray'), true, 'Mounting systemTask enables tray capability');
assert.equal(host.can('fs.storage'), false, 'Web desktop host must not fake local /storage/');
assert.equal(host.isWindowManaged(0), false);
assert.equal(await fsMod.getContent('t1', '/storage/Docs/readme.txt', 'utf8'), null);

// --- 云端 KV 与 appId 隔离 ---
assert.equal(await storage.set('t1', 'lineHeight', '2.0'), true);
assert.equal(await storage.get('t1', 'lineHeight'), '2.0');
assert.equal(await storage.get('t2', 'lineHeight'), null);
assert.equal(cloudKv.get('net.maiyun.notepad:lineHeight'), '2.0');

// --- 云盘文件框自动为非 root 任务 t2 授权并经 /mounted/cloud/ 读写同一标准 VFS 路径 ---
const cloudPicked = await fsMod.openDialog('t2');
assert.deepEqual(Array.from(cloudPicked), ['/mounted/cloud/Docs/readme.txt']);
assert.equal(await fsMod.getContent('t2', cloudPicked[0], 'utf8'), 'hello cloud');
const cloudSaved = await fsMod.saveDialog('t2', { 'defaultName': 'note.txt' });
assert.equal(cloudSaved, '/mounted/cloud/Docs/note.txt');
assert.equal(await fsMod.putContent('t2', cloudSaved, 'cloud write ok'), true);
assert.equal(cloudFiles.get('/Docs/note.txt'), 'cloud write ok');

// --- 云端数据库 / 剪贴板 / 通知 / 外链 ---
const cdb = await db.openApp('t1', 'main');
assert.deepEqual({ ...cdb }, { 'handleId': 'cloud-db-1' });
assert.equal(dbLog[0][1], 'net.maiyun.notepad');
assert.equal(await system.clipboard.writeText('t1', 'webos-clip'), true);
assert.equal(await system.clipboard.readText('t1'), 'webos-clip');
assert.equal(await system.notify('t1', 'Saved', 'Synced to cloud'), true);
assert.equal(cloudNotify[0].appId, 'net.maiyun.notepad');
assert.equal(await system.openUrl('t1', 'https://maiyun.run'), true);
assert.equal(openedUrl, 'https://maiyun.run');

// --- task-only 主题策略：普通任务调 setMain 不污染全局 #cg-wrap ---
const wrap = dom.window.document.getElementById('cg-wrap');
theme.setMain('oklch(.78 .13 175)', undefined, 't1');
assert.equal(wrap.style.getPropertyValue('--main'), '');
const scopedStyle = dom.window.document.querySelector('#cg-style-taskt1 style[data-cg-main]');
assert.ok(scopedStyle?.textContent?.includes('--main:oklch(.78 .13 175)'));
// --- sysId 仍允许设置全局主色 ---
theme.setMain('#2563eb', undefined, sysId);
assert.equal(wrap.style.getPropertyValue('--main'), '#2563eb');

// --- theme.applyMode 在 WebOS（task-only）下：system 无条件跟随宿主（含默认无主题包），light/dark 仅替换本任务且不叠加 ---
const lightTheme = { 'type': 'theme', 'config': { 'name': 'software-light', 'ver': 1, 'version': '1', 'author': 'cg', 'style': 's', 'files': [] }, 'files': { 's.css': '.a{color:black}' } };
const darkTheme = { 'type': 'theme', 'config': { 'name': 'software-dark', 'ver': 1, 'version': '1', 'author': 'cg', 'style': 's', 'files': [] }, 'files': { 's.css': '.a{color:white}' } };
const osTheme = { 'type': 'theme', 'config': { 'name': 'modern-dark', 'ver': 1, 'version': '1', 'author': 'cg', 'style': 's', 'files': [] }, 'files': { 's.css': '.a{color:gray}' } };

// WebOS 无主题包（默认基础皮肤，global === null）时，t1 选 system 不强加载 software-*
assert.equal(await theme.applyMode('t1', 'system', { 'light': lightTheme, 'dark': darkTheme }), 1);
assert.equal(tasks.t1.customTheme, false);
assert.equal(theme.global, null);

// WebOS 启用全局主题 modern-dark
assert.equal(await theme.setGlobal(osTheme, sysId), 1);
assert.equal(theme.global, osTheme);
// t1 显式切到 dark：仅作用于 t1，不改全局 theme.global
assert.equal(await theme.applyMode('t1', 'dark', { 'light': lightTheme, 'dark': darkTheme }), 1);
assert.equal(tasks.t1.customTheme, true);
assert.equal(theme.global, osTheme);
assert.equal(pushedThemeStyles.at(-1).name, 'software-dark');
// t1 再切到 light：先清旧自定义样式防叠加，再推新样式
const removalsBeforeSwitch = removedThemeTasks.length;
assert.equal(await theme.applyMode('t1', 'light', { 'light': lightTheme, 'dark': darkTheme }), 1);
assert.equal(removedThemeTasks.length, removalsBeforeSwitch + 1);
assert.equal(pushedThemeStyles.at(-1).name, 'software-light');
// t1 切回 system：清除自定义主题并立即继承 WebOS 全局主题 modern-dark
assert.equal(await theme.applyMode('t1', 'system', { 'light': lightTheme, 'dark': darkTheme }), 1);
assert.equal(tasks.t1.customTheme, false);
assert.equal(pushedThemeStyles.at(-1).name, 'modern-dark');

// 独占宿主（global 模式）下，system 按 dom.is.dark 加载对应主题，传 null 清回默认基础皮肤
mockTask.systemTaskInfo.taskId = '';
assert.equal(host.register(sysId, { 'mode': 'standalone' }), true);
mockDom.is.dark = true;
assert.equal(await theme.applyMode('t1', 'system', { 'light': lightTheme, 'dark': darkTheme }), 1);
assert.equal(theme.global, darkTheme);
assert.equal(await theme.applyMode('t1', 'light', { 'light': null, 'dark': darkTheme }), 1);
assert.equal(theme.global, null);
assert.equal(host.register(sysId, { 'mode': 'desktop' }), true);

// --- WebOS 切换亮暗色驱动 dom.is.dark，非 sysId 不可篡改 ---
assert.equal(host.setColorScheme('t1', 'dark'), false);
assert.equal(host.setColorScheme(sysId, 'dark'), true);
assert.equal(host.getColorScheme(), 'dark');
assert.equal(mockDom.is.dark, true);
assert.equal(host.setColorScheme(sysId, 'light'), true);
assert.equal(mockDom.is.dark, false);
assert.equal(host.setColorScheme(sysId, 'system'), true);
assert.equal(host.getColorScheme(), 'system');

// --- 宿主定向分发 openFiles，默认授 w 权限（允许编辑保存），显式传 r 时仅授读权限 ---
assert.equal(
    await host.dispatchOpenFiles(sysId, ['/mounted/cloud/Docs/shared.txt'], { 'requestId': 9, 'source': 'host' }, 't2'),
    true
);
assert.equal(runtimes.t2.permissions.includes('fs./mounted/cloud/Docs/shared.txtw'), true);
assert.equal(triggeredEvents.at(-1).name, 'openFiles');
assert.deepEqual(Array.from(triggeredEvents.at(-1).args[1].paths), ['/mounted/cloud/Docs/shared.txt']);
assert.equal(triggeredEvents.at(-1).args[1].targetTaskId, 't2');
assert.equal(
    await host.dispatchOpenFiles(sysId, ['/mounted/cloud/Docs/readonly.txt'], { 'requestId': 10, 'source': 'host' }, 't2', 'r'),
    true
);
assert.equal(runtimes.t2.permissions.includes('fs./mounted/cloud/Docs/readonly.txtr'), true);
assert.equal(runtimes.t2.permissions.includes('fs./mounted/cloud/Docs/readonly.txtw'), false);

// =========================================================================
// --- 4. systemTask 动态挂载 / 替换 / 卸载与 themePolicy 切换边界回归 ---
// =========================================================================
mockTask.systemTaskInfo.taskId = '';
assert.equal(host.register(sysId, { 'mode': null, 'themePolicy': null, 'tray': null }), true);
assert.equal(host.getMode(), 'standalone');
assert.equal(host.getThemePolicy(), 'global');
assert.equal(host.can('tray'), false);

// --- 运行中动态挂载 systemTask：无需 host.register 自动切为 desktop / task-only / tray:true ---
mockTask.systemTaskInfo.taskId = 'bar1';
assert.equal(host.getMode(), 'desktop');
assert.equal(host.getThemePolicy(), 'task-only');
assert.equal(host.can('tray'), true);

// --- task-only 期间普通任务设置自定义主题与任务级主色，不影响全局 ---
assert.equal(await theme.setGlobal(darkTheme, 't1'), 1);
assert.equal(tasks.t1.customTheme, true);
assert.equal(theme.global, null);
theme.setMain('#10b981', undefined, 't1');
assert.ok(dom.window.document.querySelector('#cg-style-taskt1 style[data-cg-main]'));

// --- 替换为新 systemTask：保持 desktop / task-only / tray:true 平滑过渡 ---
mockTask.systemTaskInfo.taskId = 'bar2';
assert.equal(host.getMode(), 'desktop');
assert.equal(host.getThemePolicy(), 'task-only');
assert.equal(host.can('tray'), true);

// --- 卸载 systemTask：自动回退 standalone / global / tray:false ---
mockTask.systemTaskInfo.taskId = '';
assert.equal(host.getMode(), 'standalone');
assert.equal(host.getThemePolicy(), 'global');
assert.equal(host.can('tray'), false);

// --- 切回 global 后，此前在 task-only 下写过自定主题与主色的任务调用 setGlobal / setMain 不被旧样式遮蔽 ---
const pushedBeforeRevert = pushedThemeStyles.length;
assert.equal(await theme.setGlobal(lightTheme, 't1'), 1);
assert.equal(tasks.t1.customTheme, false);
assert.equal(theme.global, lightTheme);
assert.equal(
    pushedThemeStyles.slice(pushedBeforeRevert).some((item) => item.taskId === 't1' && item.name === 'software-light'),
    true
);
theme.setMain('#ef4444', undefined, 't1');
assert.equal(dom.window.document.querySelector('#cg-style-taskt1 style[data-cg-main]'), null);
assert.equal(wrap.style.getPropertyValue('--main'), '#ef4444');

// --- task-only 设过自定主题且 global === null，切回 global 后调 clearGlobal 也能清掉旧自定主题 ---
await theme.clearGlobal(sysId);
mockTask.systemTaskInfo.taskId = 'bar3';
assert.equal(await theme.setGlobal(darkTheme, 't1'), 1);
assert.equal(tasks.t1.customTheme, true);
assert.equal(theme.global, null);
mockTask.systemTaskInfo.taskId = '';
const removalsBeforeClear = removedThemeTasks.length;
await theme.clearGlobal('t1');
assert.equal(tasks.t1.customTheme, false);
assert.equal(removedThemeTasks.length, removalsBeforeClear + 1);

// --- WebOS 显式锁定 themePolicy:'task-only' 时，任务栏崩溃重启间隙 tray 准确变 false，但主题隔离不松动 ---
assert.equal(host.register(sysId, { 'themePolicy': 'task-only' }), true);
assert.equal(host.can('tray'), false);
assert.equal(host.getThemePolicy(), 'task-only');

// --- Native 下挂载 systemTask：mode 保持 native，themePolicy 自动升级为 task-only ---
nativeMode = true;
assert.equal(host.register(sysId, { 'mode': null, 'themePolicy': null }), true);
mockTask.systemTaskInfo.taskId = 'native-bar';
assert.equal(host.getMode(), 'native');
assert.equal(host.getThemePolicy(), 'task-only');
assert.equal(host.can('tray'), true);
mockTask.systemTaskInfo.taskId = '';
assert.equal(host.getThemePolicy(), 'global');

// =========================================================================
// --- 5. WebOS 覆写 /appdata/ 与 Web 懒加载 SQLite WASM 驱动验证 ---
// =========================================================================
nativeMode = false;
const cloudAppData = new Map();
assert.equal(host.register(sysId, {
    'mode': 'desktop',
    'appdata': {
        async getContent(ctx, relPath) {
            return cloudAppData.get(`${ctx.appId}:${relPath}`) ?? null;
        },
        async putContent(ctx, relPath, data) {
            cloudAppData.set(`${ctx.appId}:${relPath}`, typeof data === 'string' ? data : await data.text());
            return true;
        },
        async unlink(ctx, relPath) {
            return cloudAppData.delete(`${ctx.appId}:${relPath}`);
        },
        async stats(ctx, relPath) {
            if (!cloudAppData.has(`${ctx.appId}:${relPath}`)) {
                return null;
            }
            const d = new Date();
            return {
                isFile: () => true,
                isDirectory: () => false,
                isSymbolicLink: () => false,
                'size': cloudAppData.get(`${ctx.appId}:${relPath}`).length,
                'blksize': 4096,
                'atimeMs': d.getTime(),
                'mtimeMs': d.getTime(),
                'ctimeMs': d.getTime(),
                'birthtimeMs': d.getTime(),
                'atime': d,
                'mtime': d,
                'ctime': d,
                'birthtime': d,
            };
        },
        async mkdir() { return true; },
        async rmdir() { return true; },
        async rename() { return true; },
        async readDir() { return []; },
        async copyFile() { return true; },
    },
}), true);
assert.equal(host.can('fs.appdata'), true);
assert.equal(await fsMod.putContent('t2', '/appdata/state.json', '{"v":1}'), true);
assert.equal(await fsMod.getContent('t2', '/appdata/state.json', 'utf8'), '{"v":1}');
assert.equal(await fsMod.getContent('t1', '/appdata/state.json', 'utf8'), null);

// --- Web SQLite WASM 驱动：首次 openApp 才创建 Worker（零闲时开销）、按任务隔离句柄并随 releaseTask 回收 ---
let workerCreatedCount = 0;
const workerCalls = [];
const mockWebDbDriver = hostWebDb.createWebDbDriver({
    getCdn: () => 'https://cdn.jsdelivr.net',
    createWorker: () => {
        workerCreatedCount++;
        let seq = 0;
        const mockWorker = {
            'onmessage': null,
            'onerror': null,
            postMessage(msg) {
                workerCalls.push(msg);
                let data = null;
                if (msg.action === 'openApp') {
                    data = { 'handleId': `wdb_${++seq}` };
                }
                else if (msg.action === 'execute') {
                    data = { 'rowsAffected': 1, 'lastInsertRowid': 42 };
                }
                else if (msg.action === 'query') {
                    data = { 'columns': ['id', 'name'], 'rows': [[42, 'beads']] };
                }
                else if (msg.action === 'close' || msg.action === 'closeTask') {
                    data = true;
                }
                queueMicrotask(() => {
                    mockWorker.onmessage?.({ 'data': { 'id': msg.id, 'ok': true, 'data': data } });
                });
            },
            terminate() {},
        };
        return mockWorker;
    },
});
assert.equal(workerCreatedCount, 0, 'Worker must be lazy-created on first openApp');
assert.equal(host.register(sysId, { 'db': mockWebDbDriver }), true);
assert.equal(host.can('db'), true);
assert.equal(await db.openApp('t1', '../escape'), null, 'Invalid DB name rejected before spawning worker');
assert.equal(workerCreatedCount, 0);
const wdb = await db.openApp('t1', 'app_cache');
assert.equal(workerCreatedCount, 1);
assert.equal(wdb?.handleId, 'wdb_1');
assert.equal(await db.openFile('t1', '/storage/a.db'), null, 'Web SQLite does not support raw openFile');
const execRes = await db.execute('t1', 'wdb_1', 'INSERT INTO t VALUES (?)', ['beads']);
assert.deepEqual({ ...execRes }, { 'rowsAffected': 1, 'lastInsertRowid': 42 });
assert.equal(await db.execute('t2', 'wdb_1', 'DELETE FROM t'), null, 'Other task cannot access t1 handle');
const queryRes = await db.query('t1', 'wdb_1', 'SELECT id, name FROM t');
assert.deepEqual(Array.from(queryRes.columns), ['id', 'name']);
assert.equal(queryRes.rows[0][1], 'beads');
await mockWebDbDriver.releaseTask('t1');
assert.equal(workerCalls.some((c) => c.action === 'closeTask' && c.payload?.taskId === 't1'), true);
assert.equal(await db.query('t1', 'wdb_1', 'SELECT 1'), null, 'Closed handle rejected after releaseTask');

// =========================================================================
// --- 6. WebOS 统一身份（host.auth）、扩展服务（host.services）与账号切换静默卸载重挂 ---
// =========================================================================
assert.equal(host.can('auth'), false);
assert.equal(host.auth.getProvider(), '');
assert.equal(await host.auth.getSession('t2'), null);
assert.equal(await host.auth.request('t2'), null);
assert.equal(host.hasService('maiyun.pay'), false);
assert.equal(await host.invokeService('t2', 'maiyun.pay.createOrder'), null);

let loggedUser = { 'loggedIn': true, 'provider': 'byterun', 'uid': 'u100', 'name': 'Alice' };
const authRequests = [];
const serviceCalls = [];
assert.equal(host.register(sysId, {
    'auth': {
        'provider': 'byterun',
        async getSession() {
            return { ...loggedUser };
        },
        async requestAuth(ctx, opts) {
            authRequests.push({ 'appId': ctx.appId, 'opts': opts });
            return {
                'provider': 'byterun',
                'code': `code_for_${ctx.appId}`,
                'session': { ...loggedUser },
            };
        },
    },
    'services': {
        'maiyun.pay': async (ctx, action, payload) => {
            serviceCalls.push({ 'appId': ctx.appId, action, payload });
            return { 'ok': true, 'action': action, 'appId': ctx.appId };
        },
    },
}), true);

assert.equal(host.can('auth'), true);
assert.equal(host.auth.getProvider(), 'byterun');
const session = await host.auth.getSession('t2');
assert.equal(session?.loggedIn, true);
assert.equal(session?.uid, 'u100');
const grant = await host.auth.request('t2', { 'scopes': ['profile'] });
assert.equal(grant?.provider, 'byterun');
assert.equal(grant?.code, 'code_for_net.maiyun.beads');
assert.equal(authRequests[0].appId, 'net.maiyun.beads');
assert.equal(authRequests[0].opts.interactive, true);

// --- 非 sysId 禁止伪造登录态变更或平台服务事件 ---
assert.equal(await host.auth.notifyChanged('t1', { 'loggedIn': false, 'provider': 'byterun' }), false);
assert.equal(await host.emitServiceEvent('t1', 'maiyun.pay', 'paid', { 'id': 1 }), false);

// --- sysId 切换账号：静默卸载/重挂 /mounted/cloud/（不弹 superConfirm）、切换存储驱动并广播 onAuthChanged ---
const confirmsBeforeSilent = superConfirmCalls;
assert.equal(await fsMod.unmount('cloud', sysId), true);
assert.equal(superConfirmCalls, confirmsBeforeSilent, 'sysId unmount must not pop superConfirm');
assert.equal(await fsMod.getContent('t2', '/mounted/cloud/Docs/readme.txt', 'utf8'), null);
assert.equal(fsMod.mount(sysId, 'cloud', {
    async getContent(relPath) {
        return relPath === '/Docs/readme.txt' ? 'hello user B' : null;
    },
}), true);
assert.equal(await fsMod.getContent('t2', '/mounted/cloud/Docs/readme.txt', 'utf8'), 'hello user B');
// --- 普通调用（不传 sysId）仍弹出 superConfirm ---
assert.equal(await fsMod.unmount('cloud'), true);
assert.equal(superConfirmCalls, confirmsBeforeSilent + 1);

loggedUser = { 'loggedIn': true, 'provider': 'byterun', 'uid': 'u200', 'name': 'Bob' };
assert.equal(await host.auth.notifyChanged(sysId, loggedUser), true);
assert.equal(triggeredEvents.at(-1).name, 'authChanged');
assert.equal(triggeredEvents.at(-1).args[1].uid, 'u200');

// --- 平台自定义扩展服务调用、事件分发与注销 ---
assert.equal(host.hasService('maiyun.pay'), true);
assert.deepEqual(Array.from(host.listServices()), ['maiyun.pay']);
const payRes = await host.invokeService('t2', 'maiyun.pay.createOrder', { 'amount': 99 });
assert.deepEqual({ ...payRes }, { 'ok': true, 'action': 'createOrder', 'appId': 'net.maiyun.beads' });
assert.equal(await host.emitServiceEvent(sysId, 'maiyun.pay', 'paid', { 'orderId': 'o1' }, 't2'), true);
assert.equal(triggeredEvents.at(-1).name, 'hostServiceEvent');
assert.equal(triggeredEvents.at(-1).args[1].service, 'maiyun.pay');
assert.equal(triggeredEvents.at(-1).args[1].event, 'paid');
assert.equal(triggeredEvents.at(-1).args[1].targetTaskId, 't2');
assert.equal(host.register(sysId, { 'services': { 'maiyun.pay': null }, 'auth': null }), true);
assert.equal(host.hasService('maiyun.pay'), false);
assert.equal(host.can('auth'), false);

// =========================================================================
// --- 7. 跨宿主 update / autostart / reload 与 fs.mount protected / publicRead ---
// =========================================================================
// --- Native 模式下 system.update 与 system.autostart 自动桥接 Rust 宿主 ---
nativeMode = true;
// 商店/沙盒版（meta.update === false）自动禁用更新驱动，隐藏业务菜单入口
dom.window.__CLICKGO_HOST__ = { 'meta': { 'platform': 'linux', 'frame': false, 'update': false } };
assert.equal(host.register(sysId, hostNative.createNativeHostProvider()), true);
assert.equal(host.can('update'), false, 'Store/sandbox Native host (meta.update=false) must hide update capability');
delete dom.window.__CLICKGO_HOST__;
assert.equal(host.register(sysId, hostNative.createNativeHostProvider()), true);
assert.equal(host.can('update'), true);
assert.equal(host.can('autostart'), true);
assert.equal((await system.update.check('t1'))?.version, '4.0.8');
assert.equal((await system.update.download('t1'))?.status, 'downloaded');
assert.equal((await system.update.install('t1'))?.status, 'restarting');
assert.equal(await system.autostart.get('t1'), true);
assert.equal(await system.autostart.set('t1', false), true);
assert.equal(await system.reload('t1'), false, 'Native without explicit reload driver returns false');

// --- WebOS 覆写 update / autostart / reload，上下文携带可信 version/update/path ---
nativeMode = false;
const webOsUpdateCalls = [];
const webOsReloadCalls = [];
let webOsAutostart = false;
const updateListeners = [];
assert.equal(host.register(sysId, {
    'mode': 'desktop',
    'update': {
        async check(ctx) {
            webOsUpdateCalls.push({ 'op': 'check', 'appId': ctx.appId, 'path': ctx.path, 'version': ctx.version, 'update': ctx.update });
            return { 'status': 'available', 'currentVersion': ctx.version ?? '', 'version': '9.0.0' };
        },
        async download(ctx) {
            webOsUpdateCalls.push({ 'op': 'download', 'appId': ctx.appId });
            const st = { 'status': 'downloaded', 'currentVersion': ctx.version ?? '', 'version': '9.0.0' };
            for (const fn of updateListeners) {
                await fn(st);
            }
            return st;
        },
        async install(ctx) {
            webOsUpdateCalls.push({ 'op': 'install', 'appId': ctx.appId });
            return { 'status': 'restarting', 'currentVersion': ctx.version ?? '', 'version': '9.0.0' };
        },
        async getState(ctx) {
            return { 'status': 'idle', 'currentVersion': ctx.version ?? '' };
        },
        onState(_ctx, handler) {
            updateListeners.push(handler);
        },
    },
    'autostart': {
        async get() { return webOsAutostart; },
        async set(_ctx, enabled) { webOsAutostart = enabled; return true; },
    },
    'reload': null,
}), true);
assert.equal(host.can('update'), true);
assert.equal(host.can('autostart'), true);
assert.equal(await system.reload('t2'), false, 'Desktop host without reload driver must not reload whole page');
let seenUpdateEvent = '';
system.update.onState('t1', (st) => { seenUpdateEvent = st.status; });
assert.equal((await system.update.check('t1'))?.version, '9.0.0');
assert.equal(webOsUpdateCalls[0].update, 'https://example.test/notepad/latest.json');
assert.equal(webOsUpdateCalls[0].version, '4.0.7');
assert.equal((await system.update.download('t1'))?.status, 'downloaded');
assert.equal(seenUpdateEvent, 'downloaded');
assert.equal(await system.autostart.set('t2', true), true);
assert.equal(await system.autostart.get('t2'), true);

assert.equal(host.register(sysId, {
    async reload(ctx) {
        webOsReloadCalls.push({ 'taskId': ctx.taskId, 'appId': ctx.appId, 'path': ctx.path });
        return true;
    },
}), true);
assert.equal(await system.reload('t2'), true);
assert.equal(webOsReloadCalls[0].path, '/mounted/store/beads.cga');

// --- fs.mount 的 protected 与 publicRead 仅 sysId 挂载时生效 ---
assert.equal(fsMod.mount(sysId, 'store', {
    'protected': true,
    async getContent(relPath) {
        return relPath === '/beads.cga' ? 'cga-bytes' : null;
    },
}), true);
assert.equal(fsMod.mount(sysId, 'public', {
    'protected': true,
    'publicRead': true,
    async getContent(relPath) {
        return relPath === '/wall.txt' ? 'shared-wallpaper' : null;
    },
    async putContent() {
        return true;
    },
}), true);
// 非 root 任务 t2 不能偷读 /mounted/store/，但可免弹窗读 /mounted/public/，且仍不能写 /mounted/public/
assert.equal(await fsMod.getContent('t2', '/mounted/store/beads.cga', 'utf8'), null);
assert.equal(await fsMod.getContent('t2', '/mounted/public/wall.txt', 'utf8'), 'shared-wallpaper');
assert.equal(await fsMod.putContent('t2', '/mounted/public/wall.txt', 'tamper'), false);
// 非 sysId 禁止卸载 protected 挂载点（且不弹 superConfirm）
const confirmsBeforeProtected = superConfirmCalls;
assert.equal(await fsMod.unmount('store'), false);
assert.equal(await fsMod.unmount('store', 't1'), false);
assert.equal(superConfirmCalls, confirmsBeforeProtected);
// sysId 可静默卸载
assert.equal(await fsMod.unmount('store', sysId), true);
assert.equal(await fsMod.unmount('public', sysId), true);
// 普通任务挂载声明 protected / publicRead 会被框架剥离
assert.equal(fsMod.mount('t1', 'sneaky', {
    'protected': true,
    'publicRead': true,
    async getContent() { return 'secret'; },
}), true);
assert.equal(await fsMod.getContent('t2', '/mounted/sneaky/a.txt', 'utf8'), null, 'Non-sysId mount cannot grant publicRead');
assert.equal(await fsMod.unmount('sneaky'), true, 'Non-sysId mount cannot lock protected');

// --- 8. system.update.prompt 内置 16 语种更新交互 & theme.applyMode 自动跟随 dom.is.dark ---
const promptForm = { 'taskId': 't1', 'formId': 'f1', 'locale': 'sc' };
const promptStatuses = [];
// WebOS 更新驱动返回 available -> 用户确认下载 -> 收到进度 -> beforeInstall 取消
dialogCalls.length = 0;
dialogReplies.length = 0;
dialogReplies.push('立即下载', '重启并更新');
const cancelledByHook = await system.update.prompt(promptForm, {
    'automatic': true,
    beforeInstall: async () => false,
    onStatus: (info) => promptStatuses.push(info),
});
assert.equal(cancelledByHook, 'cancelled');
assert.equal(promptStatuses.at(-1)?.installing, false);
assert.equal(promptStatuses.at(-1)?.status, 'idle');

// beforeInstall 放行 -> install 成功返回 restarting
dialogCalls.length = 0;
dialogReplies.length = 0;
promptStatuses.length = 0;
dialogReplies.push('立即下载', '重启并更新');
const restartingPrompt = await system.update.prompt(promptForm, {
    'automatic': false,
    beforeInstall: async () => true,
    onStatus: (info) => promptStatuses.push(info),
});
assert.equal(restartingPrompt, 'restarting');
assert.equal(promptStatuses.at(-1)?.installing, true);
assert.equal(promptStatuses.at(-1)?.status, 'restarting');

// 异步收到 install-failed 事件后恢复编辑态并仅弹一次错误提示
dialogCalls.length = 0;
for (const fn of updateListeners) {
    await fn({ 'status': 'error', 'currentVersion': '4.0.7', 'errorCode': 'install-failed' });
}
assert.equal(promptStatuses.at(-1)?.installing, false);
assert.equal(dialogCalls.length, 1);

// 独立宿主（global）下 applyMode('system') 自动响应 dom.is.dark 切换；task-only 下不擅自加载自定义主题
const lightThemeObj = { 'type': 'theme', 'config': { 'name': 'auto-light', 'ver': 1, 'version': '1.0.0', 'author': 't', 'style': 's', 'files': [] }, 'files': { 's.css': '.a{color:#fff}' } };
const darkThemeObj = { 'type': 'theme', 'config': { 'name': 'auto-dark', 'ver': 1, 'version': '1.0.0', 'author': 't', 'style': 's', 'files': [] }, 'files': { 's.css': '.a{color:#000}' } };
assert.equal(host.register(sysId, { 'mode': 'standalone', 'themePolicy': null }), true);
mockDom.setColorScheme(sysId, 'light');
pushedThemeStyles.length = 0;
assert.equal(await theme.applyMode('t1', 'system', { 'light': lightThemeObj, 'dark': darkThemeObj }), 1);
assert.equal(pushedThemeStyles.at(-1)?.name, 'auto-light');
mockDom.setColorScheme(sysId, 'dark');
await new Promise((resolve) => setTimeout(resolve, 10));
assert.equal(pushedThemeStyles.at(-1)?.name, 'auto-dark', 'Standalone system mode must auto-switch to dark theme');
// 切到显式 light 后不再跟随 dom.is.dark
assert.equal(await theme.applyMode('t1', 'light', { 'light': lightThemeObj, 'dark': darkThemeObj }), 1);
const countAfterExplicitLight = pushedThemeStyles.length;
mockDom.setColorScheme(sysId, 'light');
mockDom.setColorScheme(sysId, 'dark');
await new Promise((resolve) => setTimeout(resolve, 10));
assert.equal(pushedThemeStyles.length, countAfterExplicitLight, 'Explicit light mode must not auto-switch on dark change');
theme.releaseTaskTheme('t1');

// --- 9. Native 独占宿主窗口关闭不走 WebView 内缓动隐藏动画，也不在系统关窗期间删 DOM 露底 ---
const removeSource = await readFile(new URL('../../lib/form/remove.ts', import.meta.url), 'utf8');
const removeTree = ts.createSourceFile('remove.ts', removeSource, ts.ScriptTarget.ES2022, true);
const taskSource = await readFile(new URL('../../lib/task.ts', import.meta.url), 'utf8');
const taskTree = ts.createSourceFile('task.ts', taskSource, ts.ScriptTarget.ES2022, true);
const extractFn = (tree, name) => tree.statements.find(
    (node) => ts.isFunctionDeclaration(node) && node.name?.text === name
).getText(tree);

let closeWindowReturn = true;
let closeWindowCalls = 0;
let windowDriverStub = {
    close: async () => {
        ++closeWindowCalls;
        return closeWindowReturn;
    },
};
const endCalls = [];
const delayedCallbacks = [];
const closeTasks = {};
let isNativeForClose = true;
const closeScope = {
    'exports': {},
    'sysId': sysId,
    'state': { 'sysId': sysId },
    'list': closeTasks,
    'runtime': {},
    'frameMaps': {},
    'trays': {},
    'lTask': {
        'systemTaskInfo': { 'taskId': '', 'formId': '', 'length': 0 },
        getOrigin: (id) => closeTasks[id],
        getRuntime: () => ({ 'dialogFormIds': [] }),
        getList: () => Object.values(closeTasks),
        end: async (id) => {
            endCalls.push(id);
            return true;
        },
        clearSystem: async () => {},
    },
    'lCommand': { clearOwner() {}, clear() {} },
    'lCore': { trigger: async () => {} },
    'lDom': {
        'is': { 'transition': true },
        removeStyle() {},
        clearWatchStyle() {},
        clearWatchProperty() {},
        clearWatchPosition() {},
        removeFromStyleList() {},
        clearWatchSize() {},
        clearWatch() {},
        pruneDetachedWatchers() {},
    },
    'lHost': {
        getWindowDriver: () => windowDriverStub,
        releaseTaskResources() {},
    },
    'lNative': {
        clear() {},
        unregisterTaskSession: async () => {},
    },
    'lControl': { clearComponents() {} },
    'clickgo': { isNative: () => isNativeForClose },
    'clearSystem': async () => {},
    getTaskId: (fid) => Object.keys(closeTasks).find((tid) => Boolean(closeTasks[tid].forms[fid])) ?? '',
    getPopElement: () => null,
    unregisterFormDom() {},
    'setTimeout': (cb) => delayedCallbacks.push(cb),
    clearTimeout() {},
    cancelAnimationFrame() {},
    'activePanels': {},
    cleanupPop() {},
    restoreFocusAfterHide() {},
    restoreFocusAfterTaskEnd() {},
    unregisterPanelRoot() {},
    'lForm': {
        'elements': {
            'list': { querySelectorAll: () => [] },
            'popList': { querySelector: () => null },
        },
        'activePanels': {},
        notify() {},
    },
};
vm.runInNewContext(ts.transpileModule(
    `${extractFn(removeTree, 'hideForm')}\n${extractFn(removeTree, 'remove')}\n${extractFn(taskTree, 'end')}`,
    { 'compilerOptions': { 'module': ts.ModuleKind.CommonJS, 'target': ts.ScriptTarget.ES2022 } }
).outputText, closeScope);

const makeCloseForm = (id, isNativeNoFrameFirst) => {
    const formState = { 'isShow': true, 'zIndex': 10, 'hideZIndex': 0 };
    let unmounted = false;
    let removed = false;
    return {
        'id': id,
        'closed': false,
        'vroot': {
            'isNativeNoFrameFirst': isNativeNoFrameFirst,
            '$refs': { 'form': { 'title': id, 'iconDataUrl': '', '$data': formState } },
        },
        'vapp': {
            '_container': { remove: () => { removed = true; } },
            unmount: () => { unmounted = true; },
        },
        get formState() { return formState; },
        get unmounted() { return unmounted; },
        get removed() { return removed; },
    };
};

// 9a) Native 无边框首窗调用 remove()：跳过 hideForm 动画和 300ms 延迟，直接调 task.end()
const mainFrm = makeCloseForm('f-main', true);
closeTasks['solo'] = {
    'id': 'solo', 'ending': false, 'forms': { 'f-main': mainFrm }, 'threads': {}, 'timers': {},
    'app': { 'package': { clear() {} } },
};
assert.equal(closeScope.exports.remove('f-main'), true);
assert.equal(mainFrm.formState.isShow, true, 'Native frameless first form must not trigger fade-out hideForm');
assert.equal(delayedCallbacks.length, 0, 'Native frameless first form must not wait 300ms animation timer');
assert.deepEqual(endCalls, ['solo']);

// 9b) Native 有边框模式（window.frame: true）关闭唯一任务的唯一窗体：同样直接交由系统关窗
endCalls.length = 0;
const framedFrm = makeCloseForm('f-framed', false);
closeTasks['solo'].forms = { 'f-framed': framedFrm };
assert.equal(closeScope.exports.remove('f-framed'), true);
assert.equal(framedFrm.formState.isShow, true, 'Sole Native framed form must skip fade-out animation');
assert.equal(delayedCallbacks.length, 0);
assert.deepEqual(endCalls, ['solo']);

// 9c) Native 内的子窗体/模态框关闭：仍走正常 hideForm 淡出动画与 300ms 延迟
endCalls.length = 0;
const parentFrm = makeCloseForm('f-parent', true);
const childFrm = makeCloseForm('f-child', false);
closeTasks['solo'].forms = { 'f-parent': parentFrm, 'f-child': childFrm };
assert.equal(closeScope.exports.remove('f-child'), true);
assert.equal(childFrm.formState.isShow, false, 'Secondary child form in Native must still play close animation');
assert.equal(delayedCallbacks.length, 1);
assert.deepEqual(endCalls, []);

// 9d) 非 Native / 无宿主窗口驱动（独立网页或 WebOS）：唯一窗体仍走正常关闭动画
delayedCallbacks.length = 0;
windowDriverStub = null;
const webFrm = makeCloseForm('f-web', false);
closeTasks['solo'].forms = { 'f-web': webFrm };
assert.equal(closeScope.exports.remove('f-web'), true);
assert.equal(webFrm.formState.isShow, false, 'Web form must still play close animation');
assert.equal(delayedCallbacks.length, 1);

// 9e) task.end() 在 Native 下 windowDriver.close() 返回 true 时保留 DOM 不闪底色；返回 false 时回落完整清理
windowDriverStub = {
    close: async () => {
        ++closeWindowCalls;
        return closeWindowReturn;
    },
};
const nativeEndFrm = makeCloseForm('f-end', true);
closeTasks['solo'] = {
    'id': 'solo', 'ending': false, 'forms': { 'f-end': nativeEndFrm }, 'threads': {}, 'timers': {},
    'app': { 'package': { clear() {} } },
};
closeWindowCalls = 0;
closeWindowReturn = true;
isNativeForClose = true;
assert.equal(await closeScope.exports.end('solo'), true);
assert.equal(closeWindowCalls, 1);
assert.equal(nativeEndFrm.unmounted, false, 'Native window close must keep DOM intact during OS close animation');
assert.equal(nativeEndFrm.removed, false);

const fallbackFrm = makeCloseForm('f-fallback', true);
closeTasks['solo'] = {
    'id': 'solo', 'ending': false, 'forms': { 'f-fallback': fallbackFrm }, 'threads': {}, 'timers': {},
    'app': { 'package': { clear() {} } },
};
closeWindowReturn = false;
assert.equal(await closeScope.exports.end('solo'), true);
assert.equal(fallbackFrm.unmounted, true, 'Fallback cleanup runs when host window close returns false');
assert.equal(fallbackFrm.removed, true);
assert.equal(closeTasks['solo'], undefined);

console.log('Host provider, unified storage/appdata/secret/fs/db/system/auth/services/update/autostart/mount-guards, themePolicy, native direct-close and openFiles checks passed.');
