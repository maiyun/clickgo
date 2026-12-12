import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import ts from 'typescript';

function loadControlClass(sourceText, clickgoMock) {
    const transpiled = ts.transpileModule(sourceText, {
        compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: false },
    }).outputText;
    const mod = { exports: {} };
    vm.runInNewContext(transpiled, {
        exports: mod.exports,
        module: mod,
        require: (id) => {
            if (id === 'clickgo') {
                return clickgoMock;
            }
            throw new Error(`Unexpected require: ${id}`);
        },
        setTimeout,
        clearTimeout,
    });
    return mod.exports.default;
}

class MockAbstractControl {
    constructor() {
        this.element = { isConnected: true };
        this.refs = {};
        this.locale = 'en';
        this._watchers = new Map();
        this._emitted = [];
    }
    propBoolean(key) {
        const val = this.props[key];
        return val === true || val === '' || val === 'true';
    }
    watch(key, cb, opt) {
        this._watchers.set(key, cb);
        if (opt?.immediate) {
            cb(this.props[key]);
        }
    }
    emit(name, payload) {
        this._emitted.push({ name, payload });
    }
}

let styleCallback = null;
const clickgoMock = {
    control: { AbstractControl: MockAbstractControl },
    theme: { global: { config: { name: 'light' } } },
    dom: {
        watchStyle(_el, _props, cb, immediate) {
            styleCallback = cb;
            if (immediate) {
                cb('background-color', 'rgb(255, 255, 255)');
            }
        },
    },
    core: {
        async getModule(name) {
            if (name === 'marked') {
                return clickgoMock.modules.marked;
            }
            return null;
        },
    },
    modules: {
        marked: {
            parse(md) {
                return `<p><a href="https://example.com">ok</a><a href="javascript:alert(1)">bad</a>${md}</p>`;
            },
        },
    },
};

// --- 1. Test Mdeditor ---
const mdSource = await readFile(new URL('../../sources/control/mdeditor/code.ts', import.meta.url), 'utf8');
const MdeditorControl = loadControlClass(mdSource, clickgoMock);
const editorCtrl = new MdeditorControl();
editorCtrl.onMounted();

// Default mode, toolbar, and theme auto-detection
assert.equal(editorCtrl.currentMode, 'split');
assert.equal(editorCtrl.monacoTheme, 'vs');
assert.equal(editorCtrl.toolbarGroups.length, 5);
styleCallback('background-color', 'rgb(24, 24, 28)');
assert.equal(editorCtrl.monacoTheme, 'vs-dark', 'auto theme follows dark computed background');
editorCtrl.props.theme = 'light';
assert.equal(editorCtrl.monacoTheme, 'vs', 'explicit light theme overrides auto detection');
editorCtrl.props.theme = 'auto';

// Custom toolbar filtering
editorCtrl.props.toolbar = [['bold', 'unknown', 'italic'], [], ['image']];
assert.deepEqual(JSON.parse(JSON.stringify(editorCtrl.toolbarGroups)), [['bold', 'italic'], ['image']]);

// Mode switching
editorCtrl.setMode('preview');
assert.equal(editorCtrl.currentMode, 'preview');
assert.equal(editorCtrl.formatDisabled, true);
assert.equal(editorCtrl._emitted.at(-1).name, 'update:mode');
assert.equal(editorCtrl._emitted.at(-1).payload, 'preview');
editorCtrl.setMode('edit');
assert.equal(editorCtrl.currentMode, 'edit');
assert.equal(editorCtrl.formatDisabled, false);
editorCtrl.setMode('split');

// Mock Monaco editor for formatting edits and scroll sync
let textLines = ['hello world', 'second line'];
let selection = { startLineNumber: 1, startColumn: 1, endLineNumber: 1, endColumn: 6 };
let scrollTop = 0;
let scrollListener = null;
let undoStops = 0;
let disposed = false;

const mockMonacoInstance = {
    getModel: () => ({
        getValueInRange: (sel) => {
            if (sel.startLineNumber === sel.endLineNumber) {
                return textLines[sel.startLineNumber - 1].slice(sel.startColumn - 1, sel.endColumn - 1);
            }
            return '';
        },
        getLineContent: (line) => textLines[line - 1],
        getLineMaxColumn: (line) => textLines[line - 1].length + 1,
    }),
    getSelection: () => selection,
    setSelection: (sel) => { selection = sel; },
    setPosition: (pos) => { selection = { startLineNumber: pos.lineNumber, startColumn: pos.column, endLineNumber: pos.lineNumber, endColumn: pos.column }; },
    focus() {},
    pushUndoStop() { ++undoStops; },
    executeEdits(_source, edits) {
        const edit = edits[0];
        if (edit.range.startLineNumber === edit.range.endLineNumber) {
            const line = textLines[edit.range.startLineNumber - 1];
            textLines[edit.range.startLineNumber - 1] =
                line.slice(0, edit.range.startColumn - 1) + edit.text + line.slice(edit.range.endColumn - 1);
        }
        else {
            const next = edit.text.split('\n');
            textLines.splice(edit.range.startLineNumber - 1, edit.range.endLineNumber - edit.range.startLineNumber + 1, ...next);
        }
    },
    getScrollHeight: () => 1000,
    getLayoutInfo: () => ({ height: 200 }),
    getScrollTop: () => scrollTop,
    setScrollTop: (val) => { scrollTop = val; },
    onDidScrollChange: (cb) => {
        scrollListener = cb;
        return { dispose: () => { disposed = true; } };
    },
};

const previewPane = { scrollHeight: 1800, clientHeight: 200, scrollTop: 0 };
editorCtrl.refs.previewPane = previewPane;
editorCtrl.onEditorInit({ monaco: {}, instance: mockMonacoInstance });

// Bold wraps selection and records undo stops
editorCtrl.applyTool('bold');
assert.equal(textLines[0], '**hello** world');
assert.ok(undoStops >= 2);

// Heading replaces existing heading prefix cleanly
textLines = ['## title'];
selection = { startLineNumber: 1, startColumn: 1, endLineNumber: 1, endColumn: 1 };
editorCtrl.applyTool('heading', 3);
assert.equal(textLines[0], '### title');

// Ordered list prefixes multiple lines sequentially
textLines = ['alpha', 'beta'];
selection = { startLineNumber: 1, startColumn: 1, endLineNumber: 2, endColumn: 5 };
editorCtrl.applyTool('ol');
assert.deepEqual(JSON.parse(JSON.stringify(textLines)), ['1. alpha', '2. beta']);

// Image select & upload callbacks
textLines = [''];
selection = { startLineNumber: 1, startColumn: 1, endLineNumber: 1, endColumn: 1 };
editorCtrl.applyTool('image');
const imgSelectEvent = editorCtrl._emitted.find((e) => e.name === 'imgselect');
assert.ok(imgSelectEvent);
imgSelectEvent.payload('https://example.com/a.png', { alt: 'logo' });
assert.equal(textLines[0], '![logo](https://example.com/a.png)');

textLines = [''];
selection = { startLineNumber: 1, startColumn: 1, endLineNumber: 1, endColumn: 1 };
editorCtrl.onEditorPasteImage({ detail: { file: { type: 'image/png' } } });
const imgUploadEvent = editorCtrl._emitted.find((e) => e.name === 'imgupload');
assert.ok(imgUploadEvent);
imgUploadEvent.payload.detail.callback('https://example.com/b.png', { width: 320, align: 'center' });
assert.equal(textLines[0], '<div align="center"><img src="https://example.com/b.png" width="320"></div>');

// Bidirectional scroll sync with anti-feedback guard
scrollTop = 400; // 400 / (1000 - 200) = 0.5
scrollListener();
assert.equal(previewPane.scrollTop, 800, 'editor scroll syncs preview proportionally');
// Immediate preview scroll while locked by editor does not overwrite editor
previewPane.scrollTop = 1600;
editorCtrl.onPreviewScroll();
assert.equal(scrollTop, 400, 'anti-feedback lock prevents immediate reverse bounce');
// Release lock and test preview -> editor sync
editorCtrl.access.syncSource = '';
previewPane.scrollTop = 1200; // 1200 / (1800 - 200) = 0.75
editorCtrl.onPreviewScroll();
assert.equal(scrollTop, 600, 'preview scroll syncs editor proportionally');

// Toggle scroll sync off
editorCtrl.toggleScrollSync();
assert.equal(editorCtrl.scrollSyncEnabled, false);
editorCtrl.access.syncSource = '';
scrollTop = 0;
scrollListener();
assert.equal(previewPane.scrollTop, 1200, 'disabled scroll sync leaves preview untouched');

// Unmount disposes scroll listener
editorCtrl.onBeforeUnmount();
assert.equal(disposed, true);

// --- 2. Test Marked sanitization & CSS merging ---
const markedSource = await readFile(new URL('../../sources/control/marked/code.ts', import.meta.url), 'utf8');
const MarkedControl = loadControlClass(markedSource, clickgoMock);
const markedCtrl = new MarkedControl();
markedCtrl.props.modelValue = 'hello';
markedCtrl.props.css = 'p{color:red}';
await markedCtrl.onMounted();
assert.ok(markedCtrl.html.includes('target="_blank" rel="noopener noreferrer"'));
assert.ok(!markedCtrl.html.includes('javascript:alert'), 'unsafe javascript: links are stripped');
assert.ok(markedCtrl.mergedCss.includes('var(--g-main-color)') && markedCtrl.mergedCss.includes('p{color:red}'));

console.log('Mdeditor and Marked tests passed.');
