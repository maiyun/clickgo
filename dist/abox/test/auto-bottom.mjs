import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import { JSDOM } from 'jsdom';
import { getClassPrototype } from '../../lib/tool.js';

const dom = new JSDOM('<!doctype html><html><body></body></html>');
for (const name of ['window', 'document', 'Element', 'HTMLElement', 'HTMLTextAreaElement', 'HTMLInputElement', 'Node']) {
    Object.defineProperty(globalThis, name, { configurable: true, value: dom.window[name] });
}

class AbstractControl {
    constructor() {
        this.refs = {};
        this._emits = [];
        this._watchers = new Map();
    }
    propBoolean(name) {
        const val = this.props[name];
        return val === true || val === 'true' || val === '';
    }
    propInt(name) {
        const val = parseInt(this.props[name]);
        return Number.isNaN(val) ? 0 : val;
    }
    propNumber(name) {
        const val = parseFloat(this.props[name]);
        return Number.isNaN(val) ? 0 : val;
    }
    propArray(name) {
        return Array.isArray(this.props[name]) ? this.props[name] : [];
    }
    parentByName() {
        return null;
    }
    nextTick() {
        return Promise.resolve();
    }
    watch(name, cb, opts) {
        this._watchers.set(name, cb);
        if (opts?.immediate) {
            void cb();
        }
    }
    async triggerWatch(name) {
        const cb = this._watchers.get(name);
        if (cb) {
            await cb();
        }
    }
    emit(name, val) {
        this._emits.push([name, val]);
    }
}

function createScrollElement(tag, initial = {}) {
    const el = document.createElement(tag);
    let scrollTop = initial.scrollTop ?? 0;
    let scrollHeight = initial.scrollHeight ?? 100;
    let clientHeight = initial.clientHeight ?? 100;
    let scrollWidth = initial.scrollWidth ?? 100;
    let clientWidth = initial.clientWidth ?? 100;
    let offsetHeight = initial.offsetHeight ?? scrollHeight;
    let offsetWidth = initial.offsetWidth ?? scrollWidth;
    const scrollToCalls = [];

    Object.defineProperties(el, {
        scrollTop: {
            configurable: true,
            get: () => scrollTop,
            set: v => {
                const max = Math.max(0, scrollHeight - clientHeight);
                scrollTop = Math.max(0, Math.min(max, v));
            },
        },
        scrollHeight: { configurable: true, get: () => scrollHeight, set: v => { scrollHeight = v; } },
        clientHeight: { configurable: true, get: () => clientHeight, set: v => { clientHeight = v; } },
        scrollWidth: { configurable: true, get: () => scrollWidth, set: v => { scrollWidth = v; } },
        clientWidth: { configurable: true, get: () => clientWidth, set: v => { clientWidth = v; } },
        offsetHeight: { configurable: true, get: () => offsetHeight, set: v => { offsetHeight = v; } },
        offsetWidth: { configurable: true, get: () => offsetWidth, set: v => { offsetWidth = v; } },
    });
    el.scrollTo = opts => {
        scrollToCalls.push(opts);
    };
    el._scrollToCalls = scrollToCalls;
    return el;
}

async function loadControl(relJsPath, clickgo) {
    const source = await readFile(new URL(relJsPath, import.meta.url), 'utf8');
    // Load compiled ES module via Function/vm by replacing clickgo import with stub.
    const cjs = source
        .replace(/import \* as clickgo from ['"]clickgo['"];?/, 'const clickgo = __clickgo;')
        .replace(/export default class /, 'module.exports.default = class ');
    const mod = { exports: {} };
    vm.runInNewContext(cjs, {
        module: mod,
        exports: mod.exports,
        __clickgo: clickgo,
        Math,
        Number,
        Promise,
        RegExp,
        parseFloat,
        parseInt,
    });
    const inst = new mod.exports.default();
    const proto = getClassPrototype(inst);
    for (const [k, fn] of Object.entries(proto.method)) {
        inst[k] = fn.bind(inst);
    }
    return inst;
}

// =========================================================================
// --- 1. Text control tests ---
// =========================================================================
{
    let propCallback = null;
    let sizeCallback = null;
    const clickgo = {
        control: { AbstractControl },
        dom: {
            isWatchProperty: () => false,
            watchProperty: (_el, _names, cb) => { propCallback = cb; },
            watchSize: (_ctx, _el, cb) => { sizeCallback = cb; },
            getScrollInlineOffset: () => 0,
            setScrollInlineOffset: () => {},
        },
        tool: { execCommand: () => {} },
        form: { hidePop: () => {}, showPop: () => {}, hideKeyboard: () => {}, showKeyboard: () => {} },
        modules: { pointer: { gesture: () => {}, menu: () => {} } },
    };

    const text = await loadControl('../../sources/control/text/code.js', clickgo);
    text.props.type = 'multi';
    text.props.autoBottom = true;
    text.props.modelValue = 'line1\nline2';
    const textarea = createScrollElement('textarea', {
        scrollHeight: 400,
        clientHeight: 100,
        scrollTop: 0,
    });
    textarea.value = text.props.modelValue;
    text.refs.text = textarea;

    text.onMounted();
    await Promise.resolve();

    // Mounted with autoBottom=true and default scrollTop=0 -> sticks to bottom (300)
    assert.equal(textarea.scrollTop, 300, 'text should stick to bottom on mount');
    assert.equal(text.size.st, 300, 'text size.st should sync on mount');

    // Queued native scroll event from programmatic scroll must not cancel stickiness,
    // even if scrollHeight already grew before the scroll event runs.
    textarea.scrollHeight = 500;
    text.scrollEvent();
    assert.equal(textarea.scrollTop, 300);

    // Next text append -> still sticks to new bottom (400)
    text.props.modelValue = 'line1\nline2\nline3';
    textarea.value = text.props.modelValue;
    await text.triggerWatch('modelValue');
    assert.equal(textarea.scrollTop, 400, 'text should follow appended content to bottom');
    assert.equal(text.size.st, 400);

    // User scrolls up to 150 -> leaves bottom
    textarea.scrollTop = 150;
    text.scrollEvent();

    // Appending more text while scrolled up must NOT jump to bottom
    textarea.scrollHeight = 700;
    text.props.modelValue += '\nline4';
    textarea.value = text.props.modelValue;
    await text.triggerWatch('modelValue');
    propCallback('scrollHeight', 700);
    assert.equal(textarea.scrollTop, 150, 'text must not jump when user scrolled away');

    // User drags back to within 2px tolerance of bottom (599 vs max 600) -> resumes autoBottom
    textarea.scrollTop = 599;
    text.scrollEvent();

    // New content grows scrollHeight to 800 -> automatically sticks to 700
    textarea.scrollHeight = 800;
    propCallback('scrollHeight', 800);
    assert.equal(textarea.scrollTop, 700, 'text should resume sticking once user returns to bottom');

    // Container shrinks (resize) while at bottom -> stays at new bottom (750)
    textarea.clientHeight = 50;
    sizeCallback();
    assert.equal(textarea.scrollTop, 750, 'text should stay at bottom on container resize');

    // User scrolls up, then calls toBottom() -> jumps to bottom and resumes sticking
    textarea.scrollTop = 200;
    text.scrollEvent();
    text.toBottom();
    assert.equal(textarea.scrollTop, 750, 'toBottom() should scroll immediately to bottom');

    textarea.scrollHeight = 900;
    propCallback('scrollHeight', 900);
    assert.equal(textarea.scrollTop, 850, 'toBottom() should restore autoBottom stickiness');

    // Smooth toBottom(true): intermediate downward scroll events keep stickiness, upward cancels it
    textarea.scrollTop = 100;
    text.scrollEvent();
    text.toBottom(true);
    assert.equal(textarea._scrollToCalls.length, 1);
    assert.equal(textarea._scrollToCalls[0].top, 850);
    assert.equal(textarea._scrollToCalls[0].behavior, 'smooth');
    // Intermediate downward frame
    textarea.scrollTop = 400;
    text.scrollEvent();
    // User interrupts by scrolling upward
    textarea.scrollTop = 350;
    text.scrollEvent();
    textarea.scrollHeight = 1000;
    propCallback('scrollHeight', 1000);
    assert.equal(textarea.scrollTop, 350, 'upward scroll during smooth toBottom must cancel stickiness');
}

// =========================================================================
// --- 2. Eflow control tests ---
// =========================================================================
{
    const sizeCallbacks = new Map();
    const clickgo = {
        control: { AbstractControl },
        dom: {
            watchSize: (_ctx, el, cb, immediate) => {
                sizeCallbacks.set(el, cb);
                if (immediate) {
                    cb();
                }
            },
            getScrollInlineOffset: () => 0,
            setScrollInlineOffset: () => {},
            getScrollLeft: () => 0,
            setScrollLeft: () => {},
            findParentByData: () => null,
        },
        form: { doFocusAndPopEvent: async () => {} },
        modules: { pointer: { move: () => {} } },
    };

    const eflow = await loadControl('../../sources/control/eflow/code.js', clickgo);
    eflow.props.direction = 'v';
    eflow.props.autoBottom = true;
    const left = createScrollElement('div', {
        scrollHeight: 500,
        clientHeight: 200,
        scrollTop: 0,
    });
    const inner = createScrollElement('div', {
        offsetHeight: 500,
        offsetWidth: 200,
    });
    eflow.refs.left = left;
    eflow.refs.inner = inner;

    eflow.onMounted();

    // Mounted with autoBottom=true -> immediately positioned at bottom (300)
    assert.equal(left.scrollTop, 300, 'eflow should stick to bottom on mount');
    assert.equal(eflow.offset, 300);

    // Content grows -> watchSize on inner keeps eflow at bottom (450)
    left.scrollHeight = 650;
    inner.offsetHeight = 650;
    sizeCallbacks.get(inner)();
    assert.equal(left.scrollTop, 450, 'eflow should follow content growth to bottom');
    assert.equal(eflow.offset, 450);

    // User scrolls up to 120 -> detaches from bottom
    left.scrollTop = 120;
    eflow.scrollHandler();

    // More content arrives -> must stay at 120
    left.scrollHeight = 800;
    inner.offsetHeight = 800;
    sizeCallbacks.get(inner)();
    assert.equal(left.scrollTop, 120, 'eflow must not jump when user scrolled away');

    // User scrolls back to bottom (600) -> re-attaches
    left.scrollTop = 600;
    eflow.scrollHandler();

    // Content grows to 900 -> follows to 700
    left.scrollHeight = 900;
    inner.offsetHeight = 900;
    sizeCallbacks.get(inner)();
    assert.equal(left.scrollTop, 700, 'eflow should resume sticking after user scrolls back to bottom');

    // Default toBottom() preserves smooth scrolling and restores stickiness
    left.scrollTop = 100;
    eflow.scrollHandler();
    eflow.toBottom();
    assert.equal(left._scrollToCalls.length, 1);
    assert.equal(left._scrollToCalls[0].top, 900);
    assert.equal(left._scrollToCalls[0].behavior, 'smooth');

    // Instant toBottom(false) jumps directly and restores stickiness
    left.scrollTop = 50;
    eflow.scrollHandler();
    eflow.toBottom(false);
    assert.equal(left.scrollTop, 700, 'eflow.toBottom(false) should jump immediately to bottom');

    left.scrollHeight = 1000;
    inner.offsetHeight = 1000;
    sizeCallbacks.get(inner)();
    assert.equal(left.scrollTop, 800, 'eflow.toBottom(false) should restore stickiness');

    // Horizontal direction ignores autoBottom and toBottom
    eflow.props.direction = 'h';
    await eflow.triggerWatch('direction');
    left.scrollTop = 100;
    left.scrollHeight = 1200;
    inner.offsetHeight = 1200;
    sizeCallbacks.get(inner)();
    eflow.toBottom(false);
    assert.equal(left.scrollTop, 100, 'horizontal eflow should ignore autoBottom and toBottom');
}

console.log('auto-bottom tests passed');
