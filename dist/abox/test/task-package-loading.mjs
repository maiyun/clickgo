import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import ts from 'typescript';

const requests = new Map();
const styles = [];
const progress = [];
const events = [];
let id = 0;
let taskApi;
function getContent(taskId, path) {
    return new Promise((resolve, reject) => requests.set(path, { resolve, reject }));
}
const tool = {
    urlResolve: (base, path) => path,
    random: () => `id${++id}`,
    stateMachine() {},
    runIife: () => class { async main() { events.push('main'); } },
    stylePrepend: style => ({ prep: '', style }),
    styleUrl2DataUrl: async (base, style) => style,
    layoutAddTagClassAndReTagName: layout => layout,
    layoutClassPrepend: layout => layout,
    eventsAttrWrap: layout => layout,
    getClassPrototype: () => ({ method: {}, access: {} }),
};
const core = { config: { locale: 'en' }, trigger: async (...args) => { events.push(args); } };
const form = { notify() {}, notifyContent() {} };
const dom = { createToStyleList() {}, removeFromStyleList() {}, pushStyle: (taskId, style) => styles.push(style) };
const zip = { get: async blob => {
    const label = await blob.text();
    return {
        readDir: path => path === '/' ? [{ name: 'same', isFile: false }] : [
            { path: 'same/', name: 'layout.html' }, { path: 'same/', name: 'style.css' },
        ],
        getContent: async path => path.endsWith('config.json') ?
            JSON.stringify({ name: 'same', layout: 'layout', style: 'style' }) :
            path.endsWith('html') ? `<div>${label}</div>` : label,
    };
} };
tool.getMimeByPath = name => ({ ext: name.split('.').pop() });
async function load(file, modules) {
    const source = await readFile(new URL(`../../lib/${file}.ts`, import.meta.url), 'utf8');
    const exports = {};
    vm.runInNewContext(ts.transpileModule(source, {
        compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
    }).outputText, { exports, require: name => modules[name] ?? {}, Blob, setTimeout, clearTimeout,
        window: { innerWidth: 800, innerHeight: 600 } });
    return exports;
}
const clickgo = { isNative: () => false, getDirname: () => '/clickgo/', modules: { vue: { reactive: value => value, watch() {} } } };
const common = { '../clickgo': clickgo, './tool': tool, './core': core, './fs': { getContent }, './dom': dom, './form': form };
const controls = await load('control', { ...common, './zip': zip, './task': { getOrigin: taskId => taskApi.getOrigin(taskId) } });
const themeOrder = [];
taskApi = await load('task', { ...common, './control': controls, './theme': {
    read: async blob => ({ name: await blob.text() }),
    load: async (taskId, theme) => { themeOrder.push(theme?.name ?? 'global'); },
} });
taskApi.initSysId('sys');
taskApi.init();
const app = {
    type: 'app', config: { id: 'net.example.concurrent', name: 'Concurrent packages', controls: ['/a', '/b.cgc'], themes: ['/light', '/dark'] },
    package: { getContent: async path => path === '/app.js' ? 'app fixture' : null },
};
const running = taskApi.run('sys', app, { notify: false, progress: (loaded, total, type, path) => progress.push(path) });
await new Promise(resolve => setImmediate(resolve));
assert.deepEqual([...requests.keys()], ['/light.cgt', '/dark.cgt', '/a.cgc', '/b.cgc'], 'all themes and controls request before the first package completes');
requests.get('/b.cgc').resolve(new Blob(['second']));
requests.get('/dark.cgt').resolve(new Blob(['dark']));
await new Promise(resolve => setImmediate(resolve));
assert.deepEqual(styles, [], 'later downloads cannot change registration order');
assert.deepEqual(themeOrder, [], 'themes wait for controls and preceding themes');
requests.get('/a.cgc').resolve(new Blob(['first']));
await new Promise(resolve => setImmediate(resolve));
assert.deepEqual(styles, ['first', 'second'], 'CSS registers in configured order');
assert.deepEqual(progress, ['/a.cgc', '/b.cgc']);
requests.get('/light.cgt').resolve(new Blob(['light']));
const taskId = await running;
assert.equal(typeof taskId, 'string');
assert.ok(taskApi.getOrigin(taskId).controls.same.layout.includes('second'), 'last configured duplicate control wins');
assert.deepEqual(themeOrder, ['light', 'dark'], 'theme application preserves configured order');
assert.equal(events.at(-1), 'main');
assert.equal(taskApi.getOrigin(taskId).appId, 'net.example.concurrent');
app.config.id = 'net.example.changed';
assert.equal(taskApi.getOrigin(taskId).appId, 'net.example.concurrent', 'running identity cannot change with configuration edits');

requests.clear();
const failed = taskApi.run('sys', { ...app, config: { ...app.config, controls: ['/missing', '/later'], themes: ['/unused'] } }, { notify: false });
await new Promise(resolve => setImmediate(resolve));
requests.get('/later.cgc').reject(new Error('later request failure'));
requests.get('/unused.cgt').reject(new Error('unused theme failure'));
await new Promise(resolve => setImmediate(resolve));
requests.get('/missing.cgc').resolve(null);
assert.equal(await failed, -905, 'missing control retains the task failure code');
await new Promise(resolve => setImmediate(resolve));
assert.deepEqual(themeOrder, ['light', 'dark'], 'failure does not apply prefetched themes');
console.log('Concurrent CGC/CGT downloads, ordered registration/themes, duplicate controls and failure handling passed.');

const smallApp = { ...app, config: { id: 'net.example.concurrent', name: 'Renamed App', controls: [] } };
const relocated = await taskApi.run('sys', smallApp, { notify: false, path: '/moved/app.cga' });
assert.equal(taskApi.getOrigin(relocated).appId, taskApi.getOrigin(taskId).appId);
assert.notEqual(taskApi.getOrigin(relocated).path, taskApi.getOrigin(taskId).path);
for (const id of [undefined, '/invalid/path.cga', '', 'x'.repeat(129)]) {
    const legacy = await taskApi.run('sys', { ...smallApp, config: { ...smallApp.config, id } }, { notify: false });
    assert.equal(typeof legacy, 'string', 'legacy or invalid-ID Apps still start');
    assert.equal(taskApi.getOrigin(legacy).appId, undefined);
}
console.log('Fixed App identity survives task restarts, path/name changes and config edits; legacy Apps still start.');

// Control-level config.controls dependency loading: auto-fetch, dedupe, cycles and override order
const depDefs = new Map([
    ['/chat.cgc', { name: 'chat', layout: '<div>chat</div>', style: 'chat-css', controls: ['/marked'] }],
    ['/marked.cgc', { name: 'marked', layout: '<div>base-marked</div>', style: 'base-marked-css' }],
    ['/override-marked.cgc', { name: 'marked', layout: '<div>custom-marked</div>', style: 'custom-marked-css' }],
    ['/cyc-a.cgc', { name: 'cyca', layout: '<div>a</div>', style: 'a-css', controls: ['/cyc-b'] }],
    ['/cyc-b.cgc', { name: 'cycb', layout: '<div>b</div>', style: 'b-css', controls: ['/cyc-a'] }],
]);
const depFetches = [];
const depStyles = [];
const depProgress = [];
const depZip = {
    get: async blob => {
        const key = await blob.text();
        const def = depDefs.get(key);
        return {
            readDir: path => path === '/' ? [{ name: def.name, isFile: false }] : [
                { path: `${def.name}/`, name: 'layout.html' },
                { path: `${def.name}/`, name: 'style.css' },
            ],
            getContent: async path => {
                if (path.endsWith('config.json')) {
                    return JSON.stringify({ name: def.name, layout: 'layout', style: 'style', controls: def.controls });
                }
                return path.endsWith('html') ? def.layout : def.style;
            },
        };
    },
};
const depControls = await load('control', {
    ...common,
    './fs': {
        getContent: async (_taskId, path) => {
            depFetches.push(path);
            return depDefs.has(path) ? new Blob([path]) : null;
        },
    },
    './dom': { createToStyleList() {}, removeFromStyleList() {}, pushStyle: (_taskId, style) => depStyles.push(style) },
    './zip': depZip,
    './task': { getOrigin: tid => depTaskApi.getOrigin(tid) },
});
const depTaskApi = await load('task', {
    ...common,
    './control': depControls,
    './theme': { read: async () => ({ name: 't' }), load: async () => {} },
});
depTaskApi.initSysId('sys');
depTaskApi.init();

// 1) Auto-load dependency + preserve later custom override
const depTask1 = await depTaskApi.run('sys', {
    type: 'app',
    config: { id: 'net.example.deps1', name: 'Deps1', controls: ['/chat', '/override-marked'], themes: [] },
    package: { getContent: async path => path === '/app.js' ? 'app fixture' : null },
}, { notify: false, progress: (l, t, type, p) => { if (type === 'control') depProgress.push([l, t, p]); } });
assert.equal(typeof depTask1, 'string');
assert.deepEqual(depFetches, ['/chat.cgc', '/override-marked.cgc', '/marked.cgc']);
assert.deepEqual(depStyles, ['chat-css', 'base-marked-css', 'custom-marked-css'], 'auto-loaded dep registers before later override');
assert.ok(depTaskApi.getOrigin(depTask1).controls.marked.layout.includes('custom-marked'), 'later app override still wins over auto-loaded dep');
assert.deepEqual(depProgress.at(-1), [3, 3, '/override-marked.cgc']);

// 2) Deduplicate already-listed dependency & survive cyclic dependencies
depFetches.length = 0;
depStyles.length = 0;
const depTask2 = await depTaskApi.run('sys', {
    type: 'app',
    config: { id: 'net.example.deps2', name: 'Deps2', controls: ['/marked', '/chat', '/cyc-a'], themes: [] },
    package: { getContent: async path => path === '/app.js' ? 'app fixture' : null },
}, { notify: false });
assert.equal(typeof depTask2, 'string');
assert.deepEqual(depFetches, ['/marked.cgc', '/chat.cgc', '/cyc-a.cgc', '/cyc-b.cgc'], 'each control package is fetched once even with shared or cyclic deps');
assert.deepEqual(depStyles, ['base-marked-css', 'chat-css', 'a-css', 'b-css'], 'no duplicate CSS registration');
assert.ok(depTaskApi.getOrigin(depTask2).controls.cyca && depTaskApi.getOrigin(depTask2).controls.cycb);
console.log('Control-level config.controls auto-loading, deduplication, cycle safety and override order passed.');
