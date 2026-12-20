import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import ts from 'typescript';

async function load(path, modules = {}) {
    const source = await readFile(new URL(path, import.meta.url), 'utf8');
    const code = ts.transpileModule(source, {
        compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
    }).outputText;
    const exports = {};
    vm.runInNewContext(code, { exports, require: name => modules[name] ?? {}, console, Error, setTimeout, clearTimeout, window: { addEventListener() {} } });
    return exports;
}

class Target {
    listeners = new Map();
    addEventListener(name, callback) {
        const callbacks = this.listeners.get(name) ?? [];
        callbacks.push(callback);
        this.listeners.set(name, callbacks);
    }
    emit(name) {
        for (const callback of this.listeners.get(name) ?? []) callback();
    }
}

const { isHostActive, watchActive } = await load('../../lib/dom/active.ts');
assert.equal(isHostActive({ visibilityState: 'visible', hasFocus: () => true }), true);
assert.equal(isHostActive({ visibilityState: 'visible', hasFocus: () => false }), false);
assert.equal(isHostActive({ visibilityState: 'hidden', hasFocus: () => true }), false);
assert.equal(isHostActive({ visibilityState: 'hidden', hasFocus: () => false }), false);
function fixture(visibilityState, focused) {
    const win = new Target();
    const doc = new Target();
    doc.visibilityState = visibilityState;
    doc.hasFocus = () => focused;
    const changes = [];
    watchActive(win, doc, active => changes.push(active));
    return { win, doc, changes, focus: value => { focused = value; } };
}

for (const [visibility, focus] of [['visible', true], ['visible', false], ['hidden', true], ['hidden', false]]) {
    const f = fixture(visibility, focus);
    assert.deepEqual(f.changes, [], 'initial state must not notify');
    f.win.emit('focus');
    f.win.emit('blur');
    f.doc.emit('visibilitychange');
    assert.deepEqual(f.changes, [], 'unchanged state must not notify');
}
const state = fixture('visible', true);
state.focus(false);
state.win.emit('blur');
state.win.emit('blur');
state.doc.visibilityState = 'hidden';
state.doc.emit('visibilitychange');
state.focus(true);
state.win.emit('focus');
assert.deepEqual(state.changes, [false], 'focus while hidden must stay inactive');
state.doc.visibilityState = 'visible';
state.doc.emit('visibilitychange');
state.doc.emit('visibilitychange');
state.doc.visibilityState = 'hidden';
state.doc.emit('visibilitychange');
state.doc.visibilityState = 'visible';
state.doc.emit('visibilitychange');
assert.deepEqual(state.changes, [false, true, false, true]);
const hidden = fixture('hidden', false);
hidden.doc.visibilityState = 'visible';
hidden.doc.emit('visibilitychange');
assert.deepEqual(hidden.changes, []);
hidden.focus(true);
hidden.win.emit('focus');
assert.deepEqual(hidden.changes, [true]);

const calls = [];
function receiver(id) {
    return {
        onActiveChanged(active) {
            calls.push([id, active]);
        },
    };
}
const boot = { ...receiver('boot'), setSysId() {} };
const tasks = {
    first: { class: receiver('app1'), forms: {
        one: { vroot: receiver('form1') },
        two: { vroot: receiver('form2') },
    } },
    second: { class: receiver('app2'), forms: { three: { vroot: receiver('form3') } } },
};
const formWindow = await load('../../lib/form/window.ts', {
    '../sound': { play() { return false; } },
    '../task': { getOrigin: id => tasks[id] },
});
const panel1 = receiver('panel1');
const panel2 = receiver('panel2');
const panel3 = receiver('panel3');
formWindow.registerPanelRoot('one', 'p1', panel1);
formWindow.registerPanelRoot('one', 'p2', panel2);
formWindow.registerPanelRoot('three', 'p3', panel3);
assert.equal(formWindow.setActivePanel('first', 'one', 'p1'), true);
assert.equal(formWindow.setActivePanel('second', 'three', 'p3'), true);

const core = await load('../../lib/core.ts', {
    './sound': { DEFAULT_VOLUME: 0.8, normalizeVolume: v => v, syncVolume() {} },
    './task': { getOriginList: async () => tasks, getRuntime: () => ({ permissions: [] }) },
    './form/window': formWindow,
});
core.initSysId('system');
core.setBoot(boot);
await core.trigger('activeChanged', false);
assert.deepEqual(calls, [
    ['boot', false], ['app1', false], ['form1', false], ['panel1', false], ['form2', false],
    ['app2', false], ['form3', false], ['panel3', false],
], 'only active panels should receive onActiveChanged');

// --- 切换 panel 本身不触发 onActiveChanged，且切换后仅新活跃 panel 接收宿主变化 ---
calls.length = 0;
assert.equal(formWindow.removeActivePanel('first', 'one', 'p1'), true);
assert.equal(formWindow.setActivePanel('first', 'one', 'p2'), true);
assert.deepEqual(calls, [], 'switching panels must not trigger onActiveChanged');

await core.trigger('activeChanged', true);
assert.deepEqual(calls, [
    ['boot', true], ['app1', true], ['form1', true], ['panel2', true], ['form2', true],
    ['app2', true], ['form3', true], ['panel3', true],
]);

// --- 卸载 panel 或销毁窗体后不再接收事件 ---
calls.length = 0;
formWindow.unregisterPanelRoot('one', 'p2');
formWindow.unregisterPanelRoot('three');
await core.trigger('activeChanged', false);
assert.deepEqual(calls, [
    ['boot', false], ['app1', false], ['form1', false], ['form2', false],
    ['app2', false], ['form3', false],
]);

// --- 核实 panel 控件隐藏旧面板时按 (this, this.formId, this.activeId) 调用 removeActivePanel ---
const panelCode = await readFile(new URL('../../sources/control/panel/code.ts', import.meta.url), 'utf8');
assert.ok(panelCode.includes('removeActivePanel(this, this.formId, this.activeId)'), 'panel control must pass formId before activeId');

// --- 核实 dom.is.active 随宿主状态初始化与同步 ---
const domSource = await readFile(new URL('../../lib/dom.ts', import.meta.url), 'utf8');
assert.ok(domSource.includes("'active': activeRuntime.isHostActive(document)"), 'dom.is.active must initialize from isHostActive(document)');
assert.ok(domSource.includes('is.active = active;'), 'dom.is.active must update when active state changes');

console.log('active state and broadcast regression passed');
