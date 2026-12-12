import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { SourceTextModule, SyntheticModule } from 'node:vm';
import {
    insertMarkdownLink,
    parseInlineMarkdown,
    sanitizeHref,
    toggleInlineFormat
} from '../../sources/control/arteditor/lib/markdown.js';

// --- 1. Markdown 解析与安全校验 ---
assert.deepEqual(parseInlineMarkdown('plain text'), [
    { 'type': 'text', 'text': 'plain text' }
]);
assert.deepEqual(parseInlineMarkdown('a **bold** and *italic* and ***both***'), [
    { 'type': 'text', 'text': 'a ' },
    { 'type': 'text', 'text': 'bold', 'bold': true },
    { 'type': 'text', 'text': ' and ' },
    { 'type': 'text', 'text': 'italic', 'italic': true },
    { 'type': 'text', 'text': ' and ' },
    { 'type': 'text', 'text': 'both', 'bold': true, 'italic': true }
]);
assert.deepEqual(parseInlineMarkdown('visit [Home](/home) or [Docs](https://example.com "_blank")'), [
    { 'type': 'text', 'text': 'visit ' },
    { 'type': 'link', 'text': 'Home', 'href': '/home', 'target': '_self' },
    { 'type': 'text', 'text': ' or ' },
    { 'type': 'link', 'text': 'Docs', 'href': 'https://example.com', 'target': '_blank' }
]);
assert.deepEqual(parseInlineMarkdown('bad [xss](javascript:alert(1)) ok'), [
    { 'type': 'text', 'text': 'bad [xss](javascript:alert(1)) ok' }
]);
assert.equal(sanitizeHref('https://example.com/a'), 'https://example.com/a');
assert.equal(sanitizeHref('/relative/path'), '/relative/path');
assert.equal(sanitizeHref('mailto:test@example.com'), 'mailto:test@example.com');
assert.equal(sanitizeHref('javascript:alert(1)'), '');
assert.equal(sanitizeHref('data:text/html,hi'), '');

// --- 2. 行内加粗/倾斜切换与链接插入 ---
const wrapped = toggleInlineFormat('hello world', 6, 11, '**', 'bold');
assert.deepEqual(wrapped, { 'value': 'hello **world**', 'selectionStart': 8, 'selectionEnd': 13 });
const unwrappedOuter = toggleInlineFormat(wrapped.value, wrapped.selectionStart, wrapped.selectionEnd, '**', 'bold');
assert.deepEqual(unwrappedOuter, { 'value': 'hello world', 'selectionStart': 6, 'selectionEnd': 11 });
const unwrappedInner = toggleInlineFormat('hello **world**', 6, 15, '**', 'bold');
assert.deepEqual(unwrappedInner, { 'value': 'hello world', 'selectionStart': 6, 'selectionEnd': 11 });
const nestedItalic = toggleInlineFormat(wrapped.value, wrapped.selectionStart, wrapped.selectionEnd, '*', 'italic');
assert.deepEqual(nestedItalic, { 'value': 'hello ***world***', 'selectionStart': 9, 'selectionEnd': 14 });
const noSelection = toggleInlineFormat('hello ', 6, 6, '*', 'italic');
assert.deepEqual(noSelection, { 'value': 'hello *italic*', 'selectionStart': 7, 'selectionEnd': 13 });

const linkSame = insertMarkdownLink('read docs now', 5, 9, 'docs', '/docs', false);
assert.deepEqual(linkSame, { 'value': 'read [docs](/docs) now', 'selectionStart': 18, 'selectionEnd': 18 });
const linkBlank = insertMarkdownLink('read docs now', 5, 9, '', 'https://example.com', true);
assert.deepEqual(linkBlank, {
    'value': 'read [https://example.com](https://example.com "_blank") now',
    'selectionStart': 56,
    'selectionEnd': 56
});
const linkInvalid = insertMarkdownLink('read docs', 5, 9, 'docs', 'javascript:void(0)', true);
assert.equal(linkInvalid.value, 'read docs');

// --- 3. 控件打包体逻辑验证 ---
const bundled = await readFile(new URL('../../sources/control/arteditor/code.pack.js', import.meta.url), 'utf8');
let linkPopHidden = false;
class AbstractControl {
    constructor() {
        this.refs = {
            'linkBtn': {
                'hidePop': () => {
                    linkPopHidden = true;
                }
            }
        };
        this.watchers = new Map();
        this.emitted = [];
    }
    propBoolean(name) {
        return this.props[name] === true || this.props[name] === 'true';
    }
    watch(name, fn, opt = {}) {
        this.watchers.set(name, fn);
        if (opt.immediate) {
            fn();
        }
    }
    emit(name, value) {
        this.emitted.push([name, value]);
    }
    nextTick() {
        return Promise.resolve();
    }
    l(key) {
        return this.localeData.en[key] ?? key;
    }
}
const clickgo = new SyntheticModule(['control', 'tool'], function() {
    this.setExport('control', { AbstractControl });
    this.setExport('tool', {
        'clone': structuredClone,
        'urlResolve': (pre, url) => `${pre.replace(/\/$/, '')}/${url.replace(/^\//, '')}`
    });
});
const mod = new SourceTextModule(`
import * as runtime from 'clickgo';
const clickgo = { modules: { clickgo: runtime } };
${bundled}
export default emodule;
`);
await mod.link(() => clickgo);
await mod.evaluate();
const Arteditor = mod.namespace.default;

const editor = new Arteditor();
editor.props.preview = true;
editor.props.modelValue = [
    { 'type': 'p', 'value': 'Hello world' },
    { 'type': 'img', 'value': 'a.png', 'desc': 'Pic' }
];
editor.onMounted();
assert.equal(editor.previewData, true, 'initial preview prop must sync immediately');
editor.changePreview('write');
assert.equal(editor.previewData, false);

// 经 cg-text 公开 getSelection / setSelection 接口读写选区（零 DOM 穿透）。
const textSelection = { 'start': 6, 'end': 11, 'focused': false };
editor.setParagraphRef(0, {
    'getSelection': () => ({
        'start': textSelection.start,
        'end': textSelection.end,
        'text': editor.value[0].value.slice(textSelection.start, textSelection.end)
    }),
    'setSelection': (start, end, focus) => {
        textSelection.start = start;
        textSelection.end = end ?? start;
        textSelection.focused = Boolean(focus);
    },
    'focus': () => {
        textSelection.focused = true;
    }
});

editor.onParagraphFocus(0);
editor.applyInline('**');
assert.equal(editor.value[0].value, 'Hello **world**');
await Promise.resolve();
assert.deepEqual(textSelection, { 'start': 8, 'end': 13, 'focused': true });
editor.toggleParagraphStyle('b');
assert.equal(editor.value[0].b, true);
editor.prepareLink();
assert.equal(editor.linkText, 'world');
editor.linkUrl = 'https://example.com';
editor.linkNewTab = true;
editor.confirmLink();
assert.equal(editor.value[0].value, 'Hello **[world](https://example.com "_blank")**');
assert.equal(linkPopHidden, true);

// Move and remove keep focusIndex valid.
editor.move(0, 1);
assert.equal(editor.focusIndex, 1);
assert.equal(editor.value[1].type, 'p');
editor.remove(1);
assert.equal(editor.value.length, 1);
assert.equal(editor.focusIndex, 0);

// Readonly blocks mutations and imgselect.
editor.props.readonly = true;
const beforeReadonly = editor.emitted.length;
editor.add('passage');
editor.imgSelect(0);
editor.remove(0);
assert.equal(editor.emitted.length, beforeReadonly);

// --- 4. cg-text 选区 API 与 cg-button.hidePop 验证 ---
const textCode = await readFile(new URL('../../sources/control/text/code.js', import.meta.url), 'utf8');
const textMod = new SourceTextModule(textCode);
const textClickgo = new SyntheticModule(['control', 'dom', 'tool', 'form', 'modules'], function() {
    this.setExport('control', {
        'AbstractControl': class {
            constructor() {
                this.watchers = new Map();
                this.emitted = [];
            }
            propInt(name) { return parseInt(this.props[name], 10); }
            propBoolean(name) { return this.props[name] === true || this.props[name] === 'true'; }
            propNumber(name) { return Number(this.props[name]); }
            watch(name, fn) { this.watchers.set(name, fn); }
            emit(name, value) { this.emitted.push([name, value]); }
            nextTick() { return Promise.resolve(); }
            parentByName() { return null; }
        }
    });
    this.setExport('dom', {
        'isWatchProperty': () => true,
        'setScrollInlineOffset': () => {},
        'getScrollInlineOffset': () => 0
    });
    this.setExport('tool', {});
    this.setExport('form', {});
    this.setExport('modules', {});
});
await textMod.link(() => textClickgo);
await textMod.evaluate();
const TextCtrl = textMod.namespace.default;
const txt = new TextCtrl();
txt.props.modelValue = 'hello world';
txt.value = 'hello world';
let txtFocused = false;
txt.refs = {
    'text': {
        'value': 'hello world',
        'selectionStart': 2,
        'selectionEnd': 7,
        'focus': () => { txtFocused = true; },
        'setSelectionRange': function(s, e) {
            this.selectionStart = s;
            this.selectionEnd = e;
        }
    }
};
assert.deepEqual(txt.getSelection(), { 'start': 2, 'end': 7, 'text': 'llo w' });
txt.setSelection(-5, 999, true);
assert.equal(txtFocused, true);
assert.deepEqual(txt.getSelection(), { 'start': 0, 'end': 11, 'text': 'hello world' });
txt.props.type = 'number';
assert.deepEqual(txt.getSelection(), { 'start': 0, 'end': 0, 'text': '' });

const btnCode = await readFile(new URL('../../sources/control/button/code.js', import.meta.url), 'utf8');
const hiddenTargets = [];
const btnMod = new SourceTextModule(btnCode);
const btnClickgo = new SyntheticModule(['control', 'form', 'tool', 'modules'], function() {
    this.setExport('control', { 'AbstractControl': class {} });
    this.setExport('form', { 'hidePop': (el) => hiddenTargets.push(el) });
    this.setExport('tool', {});
    this.setExport('modules', {});
});
await btnMod.link(() => btnClickgo);
await btnMod.evaluate();
const BtnCtrl = btnMod.namespace.default;
const btn = new BtnCtrl();
btn.element = { 'dataset': { 'cgPopOpen': '' } };
btn.refs = { 'arrow': { 'dataset': { 'cgPopOpen': '' } } };
btn.hidePop();
assert.deepEqual(hiddenTargets, [btn.element, btn.refs.arrow]);

console.log('Arteditor, Text selection API and Button hidePop checks passed.');
