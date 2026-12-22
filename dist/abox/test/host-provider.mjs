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
    't1': { 'id': 't1', 'appId': 'net.maiyun.notepad', 'path': '/apps/notepad.cga', 'current': '/storage/', 'ending': false, 'customTheme': false },
    't2': { 'id': 't2', 'appId': 'net.maiyun.beads', 'path': '/apps/beads.cga', 'current': '/storage/', 'ending': false, 'customTheme': false },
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

const mockForm = {
    'elements': { 'wrap': dom.window.document.getElementById('cg-wrap') },
    notify: (opts) => { notifyCalls.push(opts); },
    superConfirm: async () => true,
};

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
const mockDom = {
    'is': { 'dark': false },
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
        mockDom.is.dark = scheme === 'dark';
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
};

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

// --- 加载 host/web, host/native, host, storage, secret, db, system, fs, theme ---
const hostWeb = await loadModule('../../lib/host/web.ts', {
    '../form': mockForm,
    '../fs': mockFsForWeb,
});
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
const system = await loadModule('../../lib/system.ts', {
    './host': host,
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
assert.equal(host.can('db'), false);
assert.equal(host.can('dialog.open'), true);
assert.equal(host.can('dialog.save'), true);
assert.equal(host.can('tray'), false);
assert.equal(host.can('update'), false);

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

// --- 独立网页 saveDialog 返回统一标准 /mounted/webfile/... 路径，非 root 任务 t2 也能直接读写 ---
const webSavePath = await fsMod.saveDialog('t2', { 'defaultName': 'hello.txt' });
assert.ok(webSavePath?.startsWith('/mounted/webfile/'));
assert.ok(webSavePath?.endsWith('/hello.txt'));
assert.equal(await fsMod.putContent('t2', webSavePath, 'web saved text'), true);
const readBackBlob = await fsMod.getContent('t2', webSavePath);
assert.ok(readBackBlob instanceof Blob);
assert.equal(await readBackBlob.text(), 'web saved text');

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

console.log('Host provider, unified storage/secret/fs/db/system, themePolicy and openFiles checks passed.');
