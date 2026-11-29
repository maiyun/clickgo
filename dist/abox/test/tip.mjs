import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFile } from 'node:fs/promises';
import ts from 'typescript';

const pending = new Map();
const calls = [];
let hover;
const target = {
    addEventListener(name, callback) { this[name] = callback; },
    removeEventListener(name, callback) { assert.equal(this[name], callback); delete this[name]; },
};
const span = { previousElementSibling: target, remove() {} };
const pop = { dataset: {} };
const showCalls = [];
const clickgo = {
    control: { AbstractControl: class {
        constructor() { this.refs = { span, pop }; this.props = {}; }
        propBoolean(name) { return !!this.props[name]; }
    } },
    modules: { pointer: { hover(_event, options) { hover = options; options.enter(); } } },
    form: {
        showPop(el, popEl, direction, opt) { calls.push('show'); showCalls.push({ el, popEl, direction, opt }); },
        hidePop() { calls.push('hide'); },
    },
    tool: { sleep(ms) { return new Promise(resolve => {
        if (!pending.has(ms)) pending.set(ms, []);
        pending.get(ms).push(resolve);
    }); } },
};
const source = await readFile(new URL('../../sources/control/tip/code.ts', import.meta.url), 'utf8');
const exports = {};
vm.runInNewContext(ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText, { exports, require: () => clickgo, window: { innerWidth: 800, innerHeight: 600 } });
const tip = new exports.default();
tip.onMounted();

function enter() {
    target.pointerenter({ type: 'pointerenter', currentTarget: target });
    return hover;
}
async function finish(ms) {
    const resolve = pending.get(ms).shift();
    assert.ok(resolve, `expected a ${ms} ms wait`);
    resolve();
    await Promise.resolve();
}

const first = enter();
first.leave();
const second = enter();
second.leave();
await finish(150);
assert.deepEqual(calls, ['show', 'show'], 'an earlier leave cannot shorten the current hide delay');
await finish(150);
assert.deepEqual(calls, ['show', 'show', 'hide']);

const third = enter();
third.leave();
tip.onUnmounted();
await finish(150);
assert.equal(calls.at(-1), 'show', 'unmount cancels pending hide work');
assert.equal(target.pointerenter, undefined);
assert.equal(target.pointerdown, undefined);

// Standalone manual tip mode (no default slot)
const sibling = { addEventListener() { throw new Error('standalone tip must not bind previousElementSibling'); } };
let spanRemoved = false;
const manualSpan = { previousElementSibling: sibling, remove() { spanRemoved = true; } };
const styleProps = {};
const manualPop = {
    dataset: { cgOpen: '' },
    offsetWidth: 120,
    offsetHeight: 40,
    clientLeft: 1,
    clientTop: 1,
    style: { setProperty(name, value) { styleProps[name] = value; } },
};
const manualTip = new exports.default();
manualTip.slots = { content: () => [] };
manualTip.refs = { span: manualSpan, pop: manualPop };
manualTip.onMounted();
assert.equal(spanRemoved, false, 'standalone tip keeps span as showPop anchor');
const beforeShow = showCalls.length;
manualTip.show({ left: 200, top: 150, width: 36, height: 56 });
assert.equal(showCalls.length, beforeShow + 1);
assert.equal(showCalls.at(-1).el, manualSpan);
assert.deepEqual({ ...showCalls.at(-1).direction }, { x: 200, y: 150 });
// Drain any earlier 34ms waits before finishing manualTip's 34ms positioning wait
while ((pending.get(34)?.length ?? 0) > 1) { pending.get(34).shift()(); }
await finish(34);
assert.equal(manualPop.dataset.tipDirection, 'top');
assert.equal(manualPop.style.left, '158px');
assert.equal(manualPop.style.top, '100px');
assert.equal(styleProps['--tip-arrow-x'], '59px');
const hiding = manualTip.hide();
await finish(150);
await hiding;
assert.equal(calls.at(-1), 'hide');
manualTip.show({ left: 200, top: 150, width: 36, height: 56 });
manualTip.hide(true);
assert.equal(calls.at(-1), 'hide', 'immediate hide skips 150ms delay');
console.log('Tip rapid re-entry, unmount timing, and manual rect positioning passed.');
