import * as rollup from 'rollup';
import * as fs from 'fs';
import * as os from 'os';
import * as terser from 'terser';
import * as lCompiler from './compiler/compiler.js';

/** --- 按有界并发执行异步任务列表 --- */
async function runBounded<T>(
    items: T[],
    limit: number,
    worker: (item: T, index: number) => Promise<void>
): Promise<void> {
    if (!items.length) {
        return;
    }
    let cursor = 0;
    const count = Math.max(1, Math.min(limit, items.length));
    const tasks: Array<Promise<void>> = [];
    for (let i = 0; i < count; ++i) {
        tasks.push((async () => {
            while (cursor < items.length) {
                const index = cursor++;
                await worker(items[index], index);
            }
        })());
    }
    await Promise.all(tasks);
}

/** --- 并行构建并发度 --- */
const buildConcurrency = Math.max(2, Math.min(4, os.cpus().length));

// ------------
// --- 插件 ---
// ------------

/** --- 压缩 --- */
function terserPlugin(): rollup.InputPluginOption {
    return {
        'name': 'pre-terser',
        generateBundle: async function(options, bundle) {
            for (const [, chunkOrAsset] of Object.entries(bundle)) {
                if (chunkOrAsset.type !== 'chunk') {
                    continue;
                }
                const result = await terser.minify(chunkOrAsset.code);
                chunkOrAsset.code = result.code ?? '';
            }
        }
    };
}

// ---------------------------------------------
// ------- 检查控件的 info.md 文件是否缺少 -------
// --- 以及文件内的参数与事件是否与实际安全一致 ---
// ---------------------------------------------

const checkList = (await fs.promises.readdir('dist/sources/control/', {
    'withFileTypes': true,
})).filter(item => item.isDirectory() && !item.name.startsWith('.'));

const checkLogs: string[][] = checkList.map(() => []);

await runBounded(checkList, 16, async (item, index) => {
    const logs = checkLogs[index];
    const name = item.name;
    const path = 'dist/sources/control/' + name;

    // --- 检查 info.md 是否存在 ---
    try {
        await fs.promises.access(path + '/info.md');
    }
    catch {
        logs.push(`[${name}] info.md missing`);
        return;
    }

    // --- 读取文件 ---
    const [info, code] = await Promise.all([
        fs.promises.readFile(path + '/info.md', 'utf8'),
        fs.promises.readFile(path + '/code.ts', 'utf8').catch(() => ''),
    ]);

    // --- 解析 code.ts ---
    let propsMatch = /public\s+props:\s*\{([\s\S]+?)\}\s*=/.exec(code);
    propsMatch ??= /public\s+props\s*=\s*\{([\s\S]+?)\}/.exec(code);
    propsMatch ??= /public\s+props\s*:[^={]+\s*=\s*\{([\s\S]+?)\}/.exec(code);

    const codeProps: string[] = [];
    if (propsMatch) {
        let propStr = propsMatch[1];
        // --- 移除嵌套对象 ---
        let oldStr = '';
        while (propStr !== oldStr) {
            oldStr = propStr;
            propStr = propStr.replace(/\{[^{}]*?\}/g, '');
        }

        const matches = propStr.matchAll(/'(.+?)'\s*\??:/g);
        for (const match of matches) {
            codeProps.push(match[1]);
        }
    }

    // --- 解析 emits，直接在原始 code 中查找所有 'key': 模式，无需完整匹配整个对象 ---
    const codeEmits: string[] = [];
    const emitsRegex = /public\s+emits(?:\s*:[^=]+)?\s*=\s*\{[\s\S]*?\};/;
    const emitsFullMatch = emitsRegex.exec(code);
    if (emitsFullMatch) {
        // --- 从 emits 对象中提取所有的键 ---
        const emitsContent = emitsFullMatch[0];
        const emitsKeys = emitsContent.matchAll(/'([^']+)'\s*:/g);
        for (const match of emitsKeys) {
            if (!match[1].startsWith('update:')) {
                codeEmits.push(match[1]);
            }
        }
    }

    // --- 解析 info.md ---
    const infoProps: string[] = [];
    const infoEmits: string[] = [];
    const lines = info.split('\n');
    let mode: 'props' | 'emits' | '' = '';

    for (const line of lines) {
        if (line.startsWith('### 参数')) {
            mode = 'props';
            continue;
        }
        if (line.startsWith('### 事件')) {
            mode = 'emits';
            continue;
        }
        if (line.startsWith('### ')) {
            mode = '';
            continue;
        }
        if (mode === '' || !line.startsWith('#### ')) {
            continue;
        }
        const key = line.slice(5).trim();
        if (mode === 'props') {
            infoProps.push(key);
        }
        else {
            infoEmits.push(key);
        }
    }

    // --- 比对 ---
    for (const prop of codeProps) {
        if (!infoProps.includes(prop)) {
            logs.push(`[${name}] Prop '${prop}' not documented in info.md`);
        }
    }
    for (const prop of infoProps) {
        if (!codeProps.includes(prop)) {
            logs.push(`[${name}] Documented prop '${prop}' not found in code.ts`);
        }
    }

    for (const emit of codeEmits) {
        if (!infoEmits.includes(emit)) {
            logs.push(`[${name}] Event '${emit}' not documented in info.md`);
        }
    }
    for (const emit of infoEmits) {
        if (!codeEmits.includes(emit)) {
            logs.push(`[${name}] Documented event '${emit}' not found in code.ts`);
        }
    }
});

for (const logs of checkLogs) {
    for (const line of logs) {
        console.log(line);
    }
}

// --------------------------
// --- 先编译 ClickGo 核心 ---
// --------------------------

const clickgoBundle = await rollup.rollup({
    'input': './dist/clickgo.js',
    'plugins': [
        terserPlugin(),
    ],
    'onwarn': (warning, warn) => {
        if (warning.code === 'CIRCULAR_DEPENDENCY') {
            return;
        }
        warn(warning);
    },
});
await clickgoBundle.write({
    'file': './dist/index.js',
    'format': 'es',
});
await clickgoBundle.close();
console.log('CLICKGO CORE');

// ---------------
// --- 编译控件 ---
// ---------------

const controlTasks: Array<{ 'name': string; 'paths': string[]; 'save': string; }> = [];
const list = checkList;
for (const item of list) {
    if (['accordion-item', 'anchor', 'breadcrumb-item', 'bgroup', 'alert', 'alayout', 'alayout-row', 'alayout-cell', 'alayout2', 'alayout2-cell', 'grid', 'grid-cell', 'check', 'circle', 'content', 'dialog', 'dock', 'dock-column', 'dock-group', 'dock-item', 'file', 'floatbar', 'greatlist', 'greatselect', 'group', 'html', 'vflow', 'video', 'img', 'imgviewer', 'panzoom', 'label', 'layout', 'hske', 'icon', 'levelselect', 'list', 'loading', 'marquee', 'menu', 'menu-item', 'menulist', 'menulist-item', 'menulist-split', 'flow', 'eflow', 'radio', 'scroll', 'select', 'sgroup', 'sidebar-toggle', 'slider', 'stab', 'stab-item', 'statusbar', 'statusbar-item', 'toolbar', 'toolbar-split', 'toolbox', 'toolbox-group', 'step', 'svg', 'switch', 'arrow', 'tab', 'tag', 'text', 'tip', 'title', 'task-item', 'task-start', 'task-tray', 'table-item', 'nav-item', 'nav-title', 'panel', 'desc-body', 'desc-cell', 'desc-head', 'desc-header', 'desc-row', 'link', 'date', 'daterange', 'progress', 'datepanel', 'calendar', 'empty', 'palette', 'colorist', 'uploader', 'setting', 'setting-item', 'delete', 'timeline', 'timeline-item', 'number', 'otp', 'web', 'objviewer-item'].includes(item.name)) {
        continue;
    }

    const base = 'dist/sources/control/';
    /** --- 最终打包的文件名 --- */
    let name = item.name;

    /** --- 最终要打包的 --- */
    const paths: string[] = [
        base + item.name,
    ];

    if (item.name === 'button') {
        name = 'common';
        paths.push(base + 'bgroup');
        paths.push(base + 'alert');
        paths.push(base + 'alayout');
        paths.push(base + 'alayout-row');
        paths.push(base + 'alayout-cell');
        paths.push(base + 'alayout2');
        paths.push(base + 'alayout2-cell');
        paths.push(base + 'grid');
        paths.push(base + 'grid-cell');
        paths.push(base + 'check');
        paths.push(base + 'circle');
        paths.push(base + 'content');
        paths.push(base + 'dialog');
        paths.push(base + 'file');
        paths.push(base + 'greatlist');
        paths.push(base + 'greatselect');
        paths.push(base + 'group');
        paths.push(base + 'html');
        paths.push(base + 'vflow');
        paths.push(base + 'eflow');
        paths.push(base + 'video');
        paths.push(base + 'img');
        paths.push(base + 'panzoom');
        paths.push(base + 'imgviewer');
        paths.push(base + 'label');
        paths.push(base + 'layout');
        paths.push(base + 'hske');
        paths.push(base + 'icon');
        paths.push(base + 'levelselect');
        paths.push(base + 'list');
        paths.push(base + 'loading');
        paths.push(base + 'marquee');
        paths.push(base + 'menu');
        paths.push(base + 'menu-item');
        paths.push(base + 'menulist');
        paths.push(base + 'menulist-item');
        paths.push(base + 'menulist-split');
        paths.push(base + 'flow');
        paths.push(base + 'radio');
        paths.push(base + 'scroll');
        paths.push(base + 'select');
        paths.push(base + 'sgroup');
        paths.push(base + 'sidebar-toggle');
        paths.push(base + 'slider');
        paths.push(base + 'dock');
        paths.push(base + 'dock-column');
        paths.push(base + 'dock-group');
        paths.push(base + 'dock-item');
        paths.push(base + 'stab');
        paths.push(base + 'stab-item');
        paths.push(base + 'statusbar');
        paths.push(base + 'statusbar-item');
        paths.push(base + 'toolbar');
        paths.push(base + 'toolbar-split');
        paths.push(base + 'toolbox');
        paths.push(base + 'toolbox-group');
        paths.push(base + 'step');
        paths.push(base + 'svg');
        paths.push(base + 'switch');
        paths.push(base + 'arrow');
        paths.push(base + 'tab');
        paths.push(base + 'tag');
        paths.push(base + 'text');
        paths.push(base + 'tip');
        paths.push(base + 'title');
        paths.push(base + 'panel');
        paths.push(base + 'link');
        paths.push(base + 'date');
        paths.push(base + 'daterange');
        paths.push(base + 'progress');
        paths.push(base + 'datepanel');
        paths.push(base + 'calendar');
        paths.push(base + 'empty');
        paths.push(base + 'palette');
        paths.push(base + 'colorist');
        paths.push(base + 'uploader');
        paths.push(base + 'setting');
        paths.push(base + 'setting-item');
        paths.push(base + 'anchor');
        paths.push(base + 'floatbar');
        paths.push(base + 'delete');
        paths.push(base + 'timeline');
        paths.push(base + 'timeline-item');
        paths.push(base + 'number');
        paths.push(base + 'otp');
        paths.push(base + 'web');
    }
    else if (item.name === 'task') {
        paths.push(base + 'task-item');
        paths.push(base + 'task-start');
        paths.push(base + 'task-tray');
    }
    else if (item.name === 'accordion') {
        paths.push(base + 'accordion-item');
    }
    else if (item.name === 'breadcrumb') {
        paths.push(base + 'breadcrumb-item');
    }
    else if (item.name === 'table') {
        paths.push(base + 'table-item');
    }
    else if (item.name === 'nav') {
        paths.push(base + 'nav-item');
        paths.push(base + 'nav-title');
    }
    else if (item.name === 'desc') {
        paths.push(base + 'desc-body');
        paths.push(base + 'desc-cell');
        paths.push(base + 'desc-head');
        paths.push(base + 'desc-header');
        paths.push(base + 'desc-row');
    }
    else if (item.name === 'objviewer') {
        paths.push(base + 'objviewer-item');
    }

    controlTasks.push({
        'name': name,
        'paths': paths,
        'save': 'dist/control/' + name,
    });
}

// --- 编译测试控件（必须在 demo 应用打包前完成） ---
controlTasks.push({
    'name': 'custombtn',
    'paths': ['dist/test/control'],
    'save': 'dist/app/demo/res/',
});

await runBounded(controlTasks, buildConcurrency, async (task) => {
    try {
        /** --- 控件个数 --- */
        const number = await lCompiler.control(task.paths, task.save);
        console.log('CONTROL', `[${task.name}]`, number);
    }
    catch {
        // --- 单个控件打包失败不中断其他控件 ---
    }
});

// ---------------
// --- 编译主题 ---
// ---------------

const themeList = (await fs.promises.readdir('dist/sources/theme/', {
    'withFileTypes': true,
})).filter(item => item.isDirectory() && !item.name.startsWith('.'));

await runBounded(themeList, buildConcurrency, async (item) => {
    const result = await lCompiler.theme('dist/sources/theme/' + item.name, 'dist/theme/');
    console.log('THEME', `[${item.name}]`, result);
});

// ---------------
// --- 编译应用---
// ---------------

const appTasks: Array<{ 'name': string; 'path': string; 'icon'?: string; }> = [
    { 'name': 'task', 'path': 'dist/app/task' },
    { 'name': 'demo', 'path': 'dist/app/demo' },
    { 'name': 'cga', 'path': 'dist/test/cga/app', 'icon': 'dist/test/cga/icon.png' },
    { 'name': 'showcase', 'path': 'dist/test/showcase/app' },
    { 'name': 'cloud', 'path': 'dist/test/cloud/app' },
];

await runBounded(appTasks, buildConcurrency, async (app) => {
    const result = await lCompiler.application(app.path, app.icon);
    console.log('APPLICATION', `[${app.name}]`, result);
});
