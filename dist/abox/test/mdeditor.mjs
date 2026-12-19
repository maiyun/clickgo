import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import { JSDOM } from 'jsdom';
import ts from 'typescript';

function loadControlClass(sourceText, clickgoMock, extraGlobals = {}) {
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
        ...extraGlobals,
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

// --- 2. Test Marked sanitization, CSS merging & selectable passthrough ---
const markedSource = await readFile(new URL('../../sources/control/marked/code.ts', import.meta.url), 'utf8');
const markedLayout = await readFile(new URL('../../sources/control/marked/layout.html', import.meta.url), 'utf8');
const mdeditorLayout = await readFile(new URL('../../sources/control/mdeditor/layout.html', import.meta.url), 'utf8');
const MarkedControl = loadControlClass(markedSource, clickgoMock);
const markedCtrl = new MarkedControl();
assert.equal(markedCtrl.props.selectable, false, 'marked selectable defaults to false');
assert.equal(editorCtrl.props.selectable, false, 'mdeditor selectable defaults to false');
assert.ok(markedLayout.includes(':selectable="selectable"'), 'marked forwards selectable to cg-html');
assert.ok(mdeditorLayout.includes(':selectable="selectable"'), 'mdeditor forwards selectable to cg-marked');
markedCtrl.props.modelValue = 'hello';
markedCtrl.props.css = 'p{color:red}';
await markedCtrl.onMounted();
assert.ok(markedCtrl.html.includes('target="_blank" rel="noopener noreferrer"'));
assert.ok(!markedCtrl.html.includes('javascript:alert'), 'unsafe javascript: links are stripped');
assert.ok(markedCtrl.mergedCss.includes('color:var(--cg)') && markedCtrl.mergedCss.includes('p{color:red}'));
assert.ok(!markedCtrl.mergedCss.includes('var(--g-main-color)'), 'marked CSS uses real --cg theme variable');
assert.ok(markedCtrl.mergedCss.includes('a[target="_blank"]::after') && markedCtrl.mergedCss.includes('mask-image:url("data:image/svg+xml,'), 'blank links render external-link icon via mask-image');
assert.ok(markedCtrl.mergedCss.includes("viewBox='0 0 24 24'") && markedCtrl.mergedCss.includes("stroke='currentColor'"), 'external-link SVG follows 24x24 currentColor icon spec');

// --- Verify explicit target="_self" is preserved without forcing _blank, while unsafe protocols remain stripped ---
clickgoMock.modules.marked.parse = () => '<p><a href="#accountlist" target="_self">Accounts</a> <a href="javascript:alert(1)" target="_self">Bad</a></p>';
markedCtrl.props.modelValue = 'self-link';
markedCtrl._watchers.get('modelValue')('self-link');
assert.ok(markedCtrl.html.includes('<a href="#accountlist" target="_self">Accounts</a>'), 'explicit target="_self" is preserved');
assert.ok(!markedCtrl.html.includes('target="_blank"'), 'explicit target="_self" does not get target="_blank"');
assert.ok(!markedCtrl.html.includes('javascript:alert'), 'unsafe javascript: links with target="_self" are still stripped');

// --- Verify real stylePrepend scopes a[target="_blank"]::after cleanly without breaking SVG data URL ---
const { stylePrepend } = await import('../../lib/tool/helper.js');
const scopedCss = stylePrepend(markedCtrl.mergedCss, 'cg-test_').style;
assert.ok(scopedCss.includes('.cg-test_tag-a{color:var(--cg);text-decoration:none}'), 'a rule is scoped properly');
assert.ok(scopedCss.includes('.cg-test_tag-a[target="_blank"]::after{content:"";display:inline-block;'), 'target="_blank" icon pseudo-element is scoped properly');

// --- 3. Test cg-html selectable, scoped Ctrl+A, and context menu ---
const dom = new JSDOM('<!doctype html><html><body><div id="outside">outside text</div><div id="host" tabindex="-1"><div id="content"><p>Hello <strong>World</strong></p><input id="txt" type="text"><input id="chk" type="checkbox"></div><div id="pop"></div></div></body></html>');
const { window } = dom;
const { document } = window;
const outsideEl = document.getElementById('outside');
const hostEl = document.getElementById('host');
const contentEl = document.getElementById('content');
const popEl = document.getElementById('pop');
const txtInput = document.getElementById('txt');
const chkInput = document.getElementById('chk');

let deviceOs = 'linux';
const execCommands = [];
const clipboardWrites = [];
let showPopCalls = [];
let hidePopCount = 0;
let menuCallback = null;

const htmlClickgoMock = {
    control: { AbstractControl: MockAbstractControl },
    getDevice: () => ({ os: deviceOs, type: 'desktop' }),
    tool: {
        layoutAddTagClassAndReTagName: (s) => s,
        layoutClassPrepend: (s) => s,
        stylePrepend: (style, prep) => ({ style: `${prep}${style}`, prep }),
        execCommand: (ac) => { execCommands.push(ac); },
    },
    form: {
        showPop: (el, pop, ev) => {
            showPopCalls.push({ el, pop, ev });
            el.dataset.cgPopOpen = '';
        },
        hidePop: () => {
            ++hidePopCount;
            delete hostEl.dataset.cgPopOpen;
        },
    },
    modules: {
        pointer: {
            menu: (_e, cb) => {
                menuCallback = cb;
            },
        },
    },
};

const fakeNavigator = {
    clipboard: {
        writeText: async (text) => { clipboardWrites.push(text); },
    },
};

const htmlSource = await readFile(new URL('../../sources/control/html/code.ts', import.meta.url), 'utf8');
const htmlLayout = await readFile(new URL('../../sources/control/html/layout.html', import.meta.url), 'utf8');
assert.ok(htmlLayout.includes(':data-cg-efno="propBoolean(\'selectable\') ? \'\' : undefined"'), 'html disables parent eflow drag when selectable');
assert.ok(htmlLayout.includes(':data-cg-flow-down-cancel="propBoolean(\'selectable\') ? \'\' : undefined"'), 'html disables parent flow selection drag when selectable');
const HtmlControl = loadControlClass(htmlSource, htmlClickgoMock, {
    window,
    document,
    navigator: fakeNavigator,
});
const htmlCtrl = new HtmlControl();
htmlCtrl.element = hostEl;
htmlCtrl.refs = { content: contentEl, pop: popEl };
htmlCtrl.props.html = '<p>Hello <strong>World</strong></p>';
htmlCtrl.onMounted();

// Default non-selectable: style omits cursor overrides, down & keydown do nothing
assert.equal(htmlCtrl.props.selectable, false);
assert.ok(!htmlCtrl.style.includes('a{cursor:pointer}'));
htmlCtrl.down({ pointerType: 'mouse', button: 2 });
assert.equal(menuCallback, null, 'non-selectable ignores right-click menu');

// Enable selectable: cursor rules added
htmlCtrl.props.selectable = true;
assert.ok(htmlCtrl.style.includes('a{cursor:pointer}'));
assert.ok(htmlCtrl.style.includes('img,hr,input[type=checkbox]'));

// Touch pointerdown does not hijack mobile long-press menu
htmlCtrl.down({ pointerType: 'touch', button: 0 });
assert.equal(menuCallback, null, 'touch pointerdown skips custom pointer.menu');

// Right-click with selection OUTSIDE cg-html marks hasSelection=false and does not copy outside text
const outRange = document.createRange();
outRange.selectNodeContents(outsideEl);
window.getSelection().removeAllRanges();
window.getSelection().addRange(outRange);
htmlCtrl.down({ pointerType: 'mouse', button: 2 });
assert.ok(typeof menuCallback === 'function');
menuCallback({ clientX: 10, clientY: 20 });
assert.equal(showPopCalls.length, 1);
assert.equal(htmlCtrl.hasSelection, false, 'selection outside control is ignored');
assert.equal(htmlCtrl.hasContent, true);
await htmlCtrl.execCmd('copy');
await htmlCtrl.execCmd('copyPlain');
assert.equal(execCommands.length, 0, 'copy does not copy outside selection');
assert.equal(clipboardWrites.length, 0, 'copyPlain does not copy outside selection');

// Select inside content, right-click opens menu, re-right-click hides old pop first
const inRange = document.createRange();
inRange.selectNodeContents(contentEl.querySelector('strong'));
window.getSelection().removeAllRanges();
window.getSelection().addRange(inRange);
const prevHideCount = hidePopCount;
htmlCtrl.down({ pointerType: 'mouse', button: 2 });
assert.ok(hidePopCount > prevHideCount, 'new right-click hides previous open pop');
menuCallback({ clientX: 30, clientY: 40 });
assert.equal(htmlCtrl.hasSelection, true);

// Copy (rich+plain via execCommand) works even if selection collapsed before click by restoring snapshot
window.getSelection().removeAllRanges();
await htmlCtrl.execCmd('copy');
assert.deepEqual(execCommands, ['copy']);
assert.equal(window.getSelection().toString(), 'World');

// Copy as plain text uses navigator.clipboard.writeText
await htmlCtrl.execCmd('copyPlain');
assert.deepEqual(clipboardWrites, ['World']);

// Select all scopes strictly to contentEl and focuses hostEl
await htmlCtrl.execCmd('selectAll');
assert.equal(window.getSelection().toString(), 'Hello World');
assert.equal(document.activeElement, hostEl);

// Ctrl+A on non-editable target inside hostEl intercepts and selects only contentEl
window.getSelection().removeAllRanges();
let prevented = false;
let stopped = false;
htmlCtrl.keydown({
    key: 'a',
    ctrlKey: true,
    metaKey: false,
    altKey: false,
    shiftKey: false,
    isComposing: false,
    target: chkInput,
    preventDefault: () => { prevented = true; },
    stopPropagation: () => { stopped = true; },
});
assert.equal(prevented, true);
assert.equal(stopped, true);
assert.equal(window.getSelection().toString(), 'Hello World');

// Ctrl+A on nested text input is NOT hijacked
prevented = false;
stopped = false;
htmlCtrl.keydown({
    key: 'a',
    ctrlKey: true,
    metaKey: false,
    altKey: false,
    shiftKey: false,
    isComposing: false,
    target: txtInput,
    preventDefault: () => { prevented = true; },
    stopPropagation: () => { stopped = true; },
});
assert.equal(prevented, false, 'Ctrl+A inside nested text input passes through');

// Toggling selectable back to false clears scoped selection and closes pop
hostEl.dataset.cgPopOpen = '';
const hideBeforeDisable = hidePopCount;
htmlCtrl.props.selectable = false;
htmlCtrl._watchers.get('selectable')(false);
assert.equal(window.getSelection().rangeCount, 0, 'scoped selection cleared when selectable turns false');
assert.ok(hidePopCount > hideBeforeDisable, 'open pop closed when selectable turns false');

// Non-HTTPS (no navigator.clipboard) skips custom context menu
fakeNavigator.clipboard = undefined;
menuCallback = null;
htmlCtrl.props.selectable = true;
htmlCtrl.down({ pointerType: 'mouse', button: 2 });
assert.equal(menuCallback, null, 'missing navigator.clipboard skips context menu');

dom.window.close();
console.log('Mdeditor, Marked, and Html selectable tests passed.');
