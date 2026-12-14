import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import ts from 'typescript';
import { JSDOM } from 'jsdom';

const dom = new JSDOM('<!doctype html><div id="form" class="cg-form-wrap" data-form-id="form"><button id="a"></button><button id="b"></button><div data-cg-pop id="pop"><button id="child-trigger"></button></div><div data-cg-pop id="child-pop"></div></div>');
const { window } = dom, { document, Element, HTMLElement } = window;
const pending = [];
const size = new Map(), positions = new Map();
const source = await readFile(new URL('../../lib/form/popup.ts', import.meta.url), 'utf8');
const exports = {};
const FakeDate = class extends Date { static now() { return now; } };
let now = 1000;
let onChangeFocus = null;
const lDom = {
    findParentByData: (el, name) => {
        let parent = el.parentNode;
        while (parent && parent.getAttribute) {
            if (parent.getAttribute(`data-${name}`) !== null) return parent;
            parent = parent.parentNode;
        }
        return null;
    },
    watchSize(_id, el, cb) { if (size.has(el)) return false; size.set(el, cb); return true; },
    unwatchSize(el) { size.delete(el); },
    watchPosition(el, cb) { if (positions.has(el)) return false; positions.set(el, cb); return true; },
    unwatchPosition(el) { positions.delete(el); },
};
const modules = {
    '../dom': lDom,
    '../tool': { sleep: delay => new Promise(resolve => pending.push({ delay, resolve })) },
    './state': { state: { sysId: 'sys' } },
    './system': { elements: { popList: document.body } },
    './window': { changeFocus: async (...args) => { await onChangeFocus?.(...args); } },
};
vm.runInNewContext(ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS } }).outputText, {
    exports, require: name => modules[name], window, document, Element, HTMLElement, PointerEvent: window.MouseEvent,
    getComputedStyle: window.getComputedStyle.bind(window), Date: FakeDate,
});
const popup = exports;
const form = document.querySelector('#form'), a = document.querySelector('#a'), b = document.querySelector('#b'), pop = document.querySelector('#pop');
a.getBoundingClientRect = () => ({ left: 10, top: 10, right: 30, bottom: 30, width: 20, height: 20 });
b.getBoundingClientRect = () => ({ left: 100, top: 10, right: 120, bottom: 30, width: 20, height: 20 });
async function drain(delay) { for (const item of pending.splice(0).filter(item => item.delay === delay)) item.resolve(); await Promise.resolve(); }
popup.showPop(a, pop, 'v', { autoPosition: true, autoScroll: true });
popup.hidePop(pop);
now += 10;
popup.showPop(b, pop, 'v', { autoPosition: true, autoScroll: true });
await drain(34);
assert.equal(pop.style.left, '100px', 'only the latest opening positions the popup');
assert.equal(size.size, 1);
assert.equal(positions.has(a), false);
assert.equal(positions.has(b), true);
popup.cleanupPop(form);
assert.equal(size.size, 0);
assert.equal(positions.size, 0);
assert.equal(pop.hasAttribute('data-cg-open'), false);
const externalSize = () => {}, externalPosition = () => {};
size.set(pop, externalSize); positions.set(a, externalPosition);
now += 10;
popup.showPop(a, pop, 'v', { autoPosition: true, autoScroll: true });
await drain(34);
popup.hidePop(pop);
assert.equal(size.get(pop), externalSize, 'cleanup preserves an existing size subscription');
assert.equal(positions.get(a), externalPosition, 'cleanup preserves an existing position subscription');
size.clear(); positions.clear();
now += 10;
popup.showPop(a, pop, 'v', { flow: false, autoPosition: true });
popup.cleanupPop(form);
await drain(34);
assert.equal(pop.hasAttribute('data-cg-open'), false, 'removed flow popup cannot reopen from pending callback');
assert.equal(size.size, 0);

const menuSource = await readFile(new URL('../../sources/control/menulist-item/code.ts', import.meta.url), 'utf8');
const menuExports = {};
const clickgo = {
    control: { AbstractControl: class { propBoolean(key) { return !!this.props[key]; } } },
    form: { getFocus: () => 'form', hidePop: popup.hidePop },
    getDevice: () => ({ type: 'desktop', os: 'linux' }),
};
vm.runInNewContext(ts.transpileModule(menuSource, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS } }).outputText, {
    exports: menuExports, window, CustomEvent: window.CustomEvent, require: () => clickgo,
});
const item = new menuExports.default();
item._keydown = item._keydown.bind(item);
item.formId = 'form';
item.parentByName = () => undefined;
item.slots = {};
item.element = pop.appendChild(document.createElement('button'));
Object.assign(item.props, { alt: 'Ctrl+R', altPopup: true });
let clicks = 0;
item.element.addEventListener('click', () => ++clicks);
item._updateShortcut();
function pressReload() {
    const event = new window.KeyboardEvent('keydown', { key: 'r', ctrlKey: true, cancelable: true });
    window.dispatchEvent(event);
    return event.defaultPrevented;
}
assert.equal(pressReload(), false, 'closed popup leaves Ctrl+R to the browser');
now += 10;
popup.showPop(a, pop, 'v');
assert.equal(pressReload(), false, 'popup cannot intercept Ctrl+R before it opens');
await drain(34);
assert.equal(pressReload(), true, 'open popup handles Ctrl+R');
assert.equal(clicks, 1);
assert.equal(pressReload(), false, 'closing the popup releases Ctrl+R immediately');
now += 10;
popup.showPop(a, pop, 'v');
await drain(34);
window.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Escape', cancelable: true }));
assert.equal(pressReload(), false, 'Escape releases Ctrl+R');
assert.equal(clicks, 1);
item.props.altPopup = false;
assert.equal(pressReload(), true, 'ordinary form shortcuts can still work with a closed popup');
assert.equal(clicks, 2);
item.onBeforeUnmount();
assert.equal(pressReload(), false, 'unmount removes the shortcut listener');

// --- 菜单项通过 tap 收起浮层，避免外部点击把焦点切进 iframe 触发 window.blur 后取消收起；快捷键派发的 tap 不重复触发 _select ---
now += 10;
popup.showPop(a, pop, 'v', { way: 'click' });
await drain(34);
assert.equal(pop.hasAttribute('data-cg-open'), true);
item.tap(new window.CustomEvent('tap', { detail: { originalEvent: { type: 'keydown' } } }));
assert.equal(pop.hasAttribute('data-cg-open'), true, 'keydown tap leaves selection to _keydown');
item.tap(new window.CustomEvent('tap', { detail: { originalEvent: { type: 'pointerdown' } } }));
assert.equal(pop.hasAttribute('data-cg-open'), false, 'pointer tap closes opened popup');

// --- 嵌套弹层：父级 watchSize / watchPosition 刷新位置不得把父级 zIndex 抬高盖住子级 ---
const childTrigger = document.querySelector('#child-trigger');
const childPop = document.querySelector('#child-pop');
childTrigger.getBoundingClientRect = () => ({ left: 20, top: 80, right: 60, bottom: 100, width: 40, height: 20 });
now += 10;
popup.showPop(a, pop, 'v', { autoPosition: true, autoScroll: true });
await drain(34);
now += 10;
popup.showPop(childTrigger, childPop, 'v', { autoPosition: true, autoScroll: true, way: 'click' });
await drain(34);
const parentZ = Number(pop.style.zIndex);
const childZ = Number(childPop.style.zIndex);
assert.ok(childZ > parentZ, 'child popup opens above parent popup');
size.get(pop)?.();
positions.get(a)?.();
assert.equal(Number(pop.style.zIndex), parentZ, 'parent reposition keeps its zIndex');
assert.ok(Number(childPop.style.zIndex) > Number(pop.style.zIndex), 'parent reposition never covers child popup');
popup.hidePop();

// --- 表单内打开浮层时，即使 await changeFocus 耗时超过 100ms，也不应误关同次按下刚打开的浮层 ---
now += 10;
popup.showPop(a, pop, 'v', { way: 'click' });
onChangeFocus = async () => { now += 150; };
await popup.doFocusAndPopEvent({ target: a, composedPath: () => [a, form, document.body] });
onChangeFocus = null;
await drain(34);
assert.equal(pop.hasAttribute('data-cg-open'), true, 'slow changeFocus does not close just-opened popup');
now += 150;
await popup.doFocusAndPopEvent({ target: a, composedPath: () => [a, form, document.body] });
assert.equal(pop.hasAttribute('data-cg-open'), false, 'subsequent pointerdown still closes opened popup');

dom.window.close();
console.log('Popup stale opening, listener ownership, form cleanup, nested zIndex, slow focus and shortcut scope passed.');
