// Run: node dist/abox/test/otp.mjs
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import { JSDOM } from 'jsdom';
import ts from 'typescript';

const source = await readFile(new URL('../../sources/control/otp/code.ts', import.meta.url), 'utf8');
const dom = new JSDOM('<!doctype html><html><body></body></html>');

class AbstractControl {
    constructor() {
        this.refs = {};
        this._watchers = new Map();
        this._emits = [];
        this._parentContent = null;
    }

    propBoolean(key) {
        const value = this.props[key];
        return value === true || value === 'true' || value === '';
    }

    propNumber(key) {
        return Number(this.props[key]);
    }

    emit(name, ...args) {
        this._emits.push([name, ...args]);
    }

    watch(key, cb, opts) {
        this._watchers.set(key, cb);
        if (opts?.immediate) {
            cb();
        }
    }

    parentByName(name) {
        return name === 'content' ? this._parentContent : null;
    }

    triggerWatch(key) {
        this._watchers.get(key)?.();
    }
}

let clipboardText = '';
const shownPops = [];
const hiddenPops = [];
const mockNavigator = {
    clipboard: {
        readText: async () => clipboardText,
        writeText: async (text) => { clipboardText = text; },
    }
};

const moduleExports = {};
vm.runInNewContext(ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 }
}).outputText, {
    exports: moduleExports,
    navigator: mockNavigator,
    require: (name) => {
        assert.equal(name, 'clickgo');
        return {
            control: { AbstractControl },
            form: {
                showPop: (el, pop, ev) => shownPops.push({ el, pop, ev }),
                hidePop: () => hiddenPops.push(true),
            },
            modules: {
                pointer: {
                    menu: (ev, cb) => cb(),
                }
            }
        };
    }
});

const OtpControl = moduleExports.default;

function createControl(propOverrides = {}, options = {}) {
    const control = new OtpControl();
    Object.assign(control.props, propOverrides);
    const wrap = dom.window.document.createElement('div');
    const len = control.lengthComp;
    const inputs = [];
    for (let i = 0; i < len; ++i) {
        const input = dom.window.document.createElement('input');
        input.className = 'cell';
        wrap.appendChild(input);
        inputs.push(input);
    }
    dom.window.document.body.appendChild(wrap);
    control.element = wrap;
    if (options.content) {
        control._parentContent = options.content;
    }
    if (options.vModel) {
        const origEmit = control.emit.bind(control);
        control.emit = (name, ...args) => {
            origEmit(name, ...args);
            if (name === 'update:modelValue') {
                control.props.modelValue = args[0];
                control.triggerWatch('modelValue');
            }
        };
    }
    control.onMounted();
    return { control, wrap, inputs };
}

const cases = [];
function test(name, fn) {
    cases.push([name, fn]);
}

test('single-digit typing advances focus, filters invalid chars, and emits complete on final digit', () => {
    const { control, inputs } = createControl({ length: 4 }, { vModel: true });

    // Invalid letter in number mode is rejected
    inputs[0].value = 'a';
    control.cellInput(0, { target: inputs[0], inputType: 'insertText', data: 'a' });
    assert.equal(inputs[0].value, '');
    assert.equal(control.props.modelValue, '');

    // Type 4 digits one by one
    for (const [idx, digit] of ['1', '2', '3', '4'].entries()) {
        inputs[idx].value = digit;
        control.cellInput(idx, { target: inputs[idx], inputType: 'insertText', data: digit });
        if (idx < 3) {
            assert.equal(dom.window.document.activeElement, inputs[idx + 1]);
        }
    }
    assert.equal(control.props.modelValue, '1234');
    assert.equal(control.isComplete, true);
    assert.deepEqual(control._emits.filter(e => e[0] === 'complete'), [['complete', '1234']]);
});

test('overwriting a filled cell takes the newly typed character and advances focus', () => {
    const { control, inputs } = createControl({ length: 4, modelValue: '1234' }, { vModel: true });
    inputs[1].value = '29';
    control.cellInput(1, { target: inputs[1], inputType: 'insertText', data: '9' });
    assert.equal(control.props.modelValue, '1934');
    assert.equal(inputs[1].value, '9');
    assert.equal(dom.window.document.activeElement, inputs[2]);
    assert.deepEqual(control._emits.filter(e => e[0] === 'complete'), [['complete', '1934']]);
});

test('full-code paste distributes across all cells from index 0 and strips separators', () => {
    const { control, inputs } = createControl({ length: 6 }, { vModel: true });
    let prevented = false;
    control.cellPaste(3, {
        preventDefault: () => { prevented = true; },
        clipboardData: { getData: () => '482-916' }
    });
    assert.equal(prevented, true);
    assert.equal(control.props.modelValue, '482916');
    assert.deepEqual(inputs.map(i => i.value), ['4', '8', '2', '9', '1', '6']);
    assert.equal(dom.window.document.activeElement, inputs[5]);
    assert.deepEqual(control._emits.filter(e => e[0] === 'complete'), [['complete', '482916']]);
});

test('partial paste starts at focused cell and moves focus to next empty cell', () => {
    const { control, inputs } = createControl({ length: 6, modelValue: '12' }, { vModel: true });
    control.cellPaste(2, {
        preventDefault: () => {},
        clipboardData: { getData: () => '34' }
    });
    assert.equal(control.props.modelValue, '1234');
    assert.deepEqual(inputs.map(i => i.value), ['1', '2', '3', '4', '', '']);
    assert.equal(dom.window.document.activeElement, inputs[4]);
    assert.deepEqual(control._emits.filter(e => e[0] === 'complete'), []);
});

test('multi-character autofill via input distributes across cells and emits complete', () => {
    const { control, inputs } = createControl({ length: 6 }, { vModel: true });
    inputs[0].value = '654321';
    control.cellInput(0, { target: inputs[0], inputType: 'insertReplacementText', data: '654321' });
    assert.equal(control.props.modelValue, '654321');
    assert.deepEqual(inputs.map(i => i.value), ['6', '5', '4', '3', '2', '1']);
    assert.deepEqual(control._emits.filter(e => e[0] === 'complete'), [['complete', '654321']]);
});

test('backspace clears current cell first, then steps back and clears previous cell', () => {
    const { control, inputs } = createControl({ length: 4, modelValue: '123' }, { vModel: true });
    // Cell 2 has '3': first Backspace clears cell 2
    control.cellKeydown(2, { key: 'Backspace', preventDefault: () => {} });
    assert.equal(control.props.modelValue, '12');
    assert.equal(inputs[2].value, '');

    // Cell 2 is now empty: second Backspace moves to cell 1 and clears it
    control.cellKeydown(2, { key: 'Backspace', preventDefault: () => {} });
    assert.equal(control.props.modelValue, '1');
    assert.equal(inputs[1].value, '');
    assert.equal(dom.window.document.activeElement, inputs[1]);

    // Arrow navigation and Home/End
    control.cellKeydown(1, { key: 'ArrowRight', preventDefault: () => {} });
    assert.equal(dom.window.document.activeElement, inputs[2]);
    control.cellKeydown(2, { key: 'ArrowLeft', preventDefault: () => {} });
    assert.equal(dom.window.document.activeElement, inputs[1]);
    control.cellKeydown(1, { key: 'End', preventDefault: () => {} });
    assert.equal(dom.window.document.activeElement, inputs[3]);
    control.cellKeydown(3, { key: 'Home', preventDefault: () => {} });
    assert.equal(dom.window.document.activeElement, inputs[0]);
});

test('alphanumeric and text modes filter characters according to type', () => {
    const alpha = createControl({ length: 4, type: 'alphanumeric' }, { vModel: true });
    alpha.control.cellPaste(0, {
        preventDefault: () => {},
        clipboardData: { getData: () => 'A-1_b!2' }
    });
    assert.equal(alpha.control.props.modelValue, 'A1b2');

    const text = createControl({ length: 4, type: 'text' }, { vModel: true });
    text.control.cellPaste(0, {
        preventDefault: () => {},
        clipboardData: { getData: () => 'A @ # 9' }
    });
    assert.equal(text.control.props.modelValue, 'A@#9');
});

test('focus and blur fire only when entering or leaving the whole control', () => {
    const { control, inputs } = createControl({ length: 4 });
    control.cellFocus(0, { target: inputs[0] });
    assert.equal(control.isFocus, true);
    assert.equal(control._emits.filter(e => e[0] === 'focus').length, 1);

    // Move focus internally from cell 0 to cell 1
    control.cellBlur({ relatedTarget: inputs[1] });
    control.cellFocus(1, { target: inputs[1] });
    assert.equal(control.isFocus, true);
    assert.equal(control._emits.filter(e => e[0] === 'focus').length, 1);
    assert.equal(control._emits.filter(e => e[0] === 'blur').length, 0);

    // Leave control
    control.cellBlur({ relatedTarget: dom.window.document.body });
    assert.equal(control.isFocus, false);
    assert.equal(control.activeIndex, -1);
    assert.equal(control._emits.filter(e => e[0] === 'blur').length, 1);
});

test('disabled and readonly block mutations; clear and require check work properly', () => {
    const disabled = createControl({ length: 4, disabled: true, modelValue: '12' }, { vModel: true });
    disabled.inputs[2].value = '3';
    disabled.control.cellInput(2, { target: disabled.inputs[2] });
    assert.equal(disabled.control.props.modelValue, '12');

    const content = { controls: [], remove(ctrl) { this.controls = this.controls.filter(c => c !== ctrl); } };
    const req = createControl({ length: 4, require: true, modelValue: '12' }, { vModel: true, content });
    assert.equal(content.controls.includes(req.control), true);
    assert.equal(req.control.check(), false);
    assert.equal(req.control.dangerBorder, true);

    req.control.cellPaste(0, { preventDefault: () => {}, clipboardData: { getData: () => '1234' } });
    assert.equal(req.control.check(), true);
    assert.equal(req.control.dangerBorder, false);

    req.control.clear();
    assert.equal(req.control.props.modelValue, '');
    req.control.onUnmounted();
    assert.equal(content.controls.includes(req.control), false);
});

test('without v-model, complete fires once and does not duplicate on identical re-entry', () => {
    const { control, inputs } = createControl({ length: 4 }, { vModel: false });
    control.cellPaste(0, { preventDefault: () => {}, clipboardData: { getData: () => '9876' } });
    assert.deepEqual(control._emits.filter(e => e[0] === 'complete'), [['complete', '9876']]);

    inputs[3].value = '6';
    control.cellInput(3, { target: inputs[3], inputType: 'insertText', data: '6' });
    assert.deepEqual(control._emits.filter(e => e[0] === 'complete'), [['complete', '9876']]);
});

test('context menu opens on cellDown and execCmd supports copy, cut, and paste', async () => {
    shownPops.length = 0;
    clipboardText = '';
    const { control, inputs } = createControl({ length: 6, modelValue: '123456' }, { vModel: true });
    control.refs.pop = dom.window.document.createElement('div');

    control.cellDown(2, { target: inputs[2] });
    assert.equal(shownPops.length, 1);

    await control.execCmd('copy');
    assert.equal(clipboardText, '123456');
    assert.equal(control.props.modelValue, '123456');

    await control.execCmd('cut');
    assert.equal(clipboardText, '123456');
    assert.equal(control.props.modelValue, '');

    clipboardText = '482-916';
    await control.execCmd('paste');
    assert.equal(control.props.modelValue, '482916');
    assert.deepEqual(control._emits.filter(e => e[0] === 'complete'), [['complete', '482916']]);

    // Masked OTP blocks copy/cut
    clipboardText = '';
    const masked = createControl({ length: 4, mask: true, modelValue: '9999' }, { vModel: true });
    await masked.control.execCmd('copy');
    await masked.control.execCmd('cut');
    assert.equal(clipboardText, '');
    assert.equal(masked.control.props.modelValue, '9999');
});

for (const [name, fn] of cases) {
    await fn();
    console.log(`PASS ${name}`);
}
console.log(`${cases.length}/${cases.length} OTP cases passed.`);
