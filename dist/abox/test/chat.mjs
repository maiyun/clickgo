import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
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
        this.element = { isConnected: true, dataset: {}, parentElement: null };
        this.refs = {};
        this.slots = {};
        this.locale = 'sc';
        this._watchers = new Map();
        this._emitted = [];
    }
    propBoolean(key) {
        const val = this.props[key];
        return val === true || val === '' || val === 'true';
    }
    propNumber(key) {
        const num = Number(this.props[key]);
        return Number.isFinite(num) ? num : 0;
    }
    l(key) {
        return this.localeData?.[this.locale]?.[key] ?? this.localeData?.en?.[key] ?? key;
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

// --- 1. Test Drawer push companion mode, resize clamping, RTL direction, narrow auto-fallback & cleanup ---
const drawerSource = await readFile(new URL('../../sources/control/drawer/code.ts', import.meta.url), 'utf8');
let resizeHandler = null;
let pointerMoveOpt = null;
let unwatchedCount = 0;
let rtlMode = false;
let timerSeq = 0;
let lastTimerCb = null;
const drawerClickgoMock = {
    control: { AbstractControl: MockAbstractControl },
    dom: {
        isRtl: () => rtlMode,
        watchSizeMulti: (_cur, _el, cb) => {
            resizeHandler = cb;
            return true;
        },
        unwatchSizeMulti: () => {
            ++unwatchedCount;
        },
    },
    task: {
        createTimer: (_cur, cb) => {
            lastTimerCb = cb;
            return ++timerSeq;
        },
        removeTimer: () => {
            lastTimerCb = null;
        },
    },
    modules: {
        pointer: {
            move: (_ev, opt) => {
                pointerMoveOpt = opt;
                return { cancel: () => undefined };
            },
        },
    },
};

const DrawerControl = loadControlClass(drawerSource, drawerClickgoMock);
const drawer = new DrawerControl();
const parentEl = { clientWidth: 1200 };
drawer.element = {
    parentElement: parentEl,
    getBoundingClientRect: () => ({ width: 380 }),
};
drawer.props.mode = 'push';
drawer.props.modelValue = true;
drawer.props.width = 380;
drawer.props.resizable = true;
drawer.props.minWidth = 280;
drawer.props.maxWidth = 560;
drawer.props.collapseWidth = 760;
drawer.onMounted();

assert.equal(drawer.isPushActive, true, 'wide parent activates push companion mode');
assert.equal(drawer.animating, false, 'initial mount does not trigger slide animation');
assert.equal(drawer.showResizer, true, 'resizer visible in open push mode');
assert.equal(drawer.wrapStyle.width, '380px');

// Explicit modelValue toggle enables animation briefly and clears on timer or parent resize
drawer._watchers.get('modelValue')(false);
assert.equal(drawer.animating, true, 'explicit toggle activates transition');
lastTimerCb();
assert.equal(drawer.animating, false, 'timer finishes transition');

// Drag left in LTR increases width (clientX decreases), clamped at maxWidth=560
drawer.startResize({ clientX: 800, preventDefault() {}, stopPropagation() {} });
pointerMoveOpt.move({ clientX: 740 });
assert.equal(drawer.draggedWidth, 440, 'drag left 60px widens from 380 to 440');
pointerMoveOpt.move({ clientX: 500 });
assert.equal(drawer.draggedWidth, 560, 'drag clamps to maxWidth');
pointerMoveOpt.finish({}, { cancelled: false });
assert.equal(drawer._emitted.at(-1).name, 'update:width');
assert.equal(drawer._emitted.at(-1).payload, 560);

// RTL flips drag direction
rtlMode = true;
drawer.startResize({ clientX: 500, preventDefault() {}, stopPropagation() {} });
pointerMoveOpt.move({ clientX: 100 });
assert.equal(drawer.draggedWidth, 280, 'RTL drag left shrinks width and clamps to minWidth');
pointerMoveOpt.finish({}, { cancelled: true });
assert.equal(drawer.draggedWidth, 560, 'cancel restores pre-drag width');
rtlMode = false;

// Keyboard resize adjusts by 10px
drawer.onResizerKeydown({ key: 'ArrowRight', preventDefault() {} });
assert.equal(drawer.draggedWidth, 550);

// Narrow parent falls back to overlay mode without losing state
parentEl.clientWidth = 600;
resizeHandler();
assert.equal(drawer.isPushActive, false, 'narrow parent falls back to overlay mode');
assert.equal(drawer.showResizer, false, 'resizer hidden in overlay fallback');

// Clicking backdrop in fallback closes drawer
drawer.click({ target: drawer.element });
assert.equal(drawer._emitted.at(-1).name, 'changed');

// Custom #title slot enables header even when title prop is empty
drawer.props.title = '';
drawer.slots = {};
assert.equal(drawer.showHeader, false, 'empty title and no header slots hides header');
drawer.slots = { 'title': () => [] };
assert.equal(drawer.showHeader, true, '#title slot alone shows header');

drawer.onBeforeUnmount();
assert.equal(unwatchedCount, 1, 'unmount unsubscribes parent size watcher');

// --- 2. Test Chat control: per-message styles, long collapse, attachments, tool calls, contextmenu & link-click ---
const chatSource = await readFile(new URL('../../sources/control/chat/code.ts', import.meta.url), 'utf8');
let showPopCalls = 0;
let hidePopCalls = 0;
let lastPopEl = null;
let menuCb = null;
let selectedTextMock = '';
let selectedRangeMock = null;
let clipboardWrites = [];
let execCommandCalls = [];
const chatClickgoMock = {
    control: { AbstractControl: MockAbstractControl },
    core: {
        getModule: async (name) => (name === 'marked' ? {} : null),
    },
    tool: {
        execCommand: (cmd) => {
            execCommandCalls.push(cmd);
        },
    },
    form: {
        showPop: (_el, popEl) => {
            ++showPopCalls;
            lastPopEl = popEl;
        },
        hidePop: () => {
            ++hidePopCalls;
        },
    },
    modules: {
        pointer: {
            menu: (_e, cb) => {
                menuCb = cb;
            },
        },
    },
};

let lastAddedRange = null;
const ChatControl = loadControlClass(chatSource, chatClickgoMock, {
    window: {
        getSelection: () => ({
            rangeCount: selectedRangeMock ? 1 : 0,
            isCollapsed: !selectedTextMock,
            getRangeAt: () => selectedRangeMock,
            toString: () => selectedTextMock,
            removeAllRanges: () => {
                lastAddedRange = null;
            },
            addRange: (r) => {
                lastAddedRange = r;
            },
        }),
    },
    document: {
        createRange: () => ({
            selectedNode: null,
            selectNodeContents(node) {
                this.selectedNode = node;
            },
            cloneRange() {
                return this;
            },
        }),
    },
    navigator: {
        clipboard: {
            writeText: async (text) => {
                clipboardWrites.push(text);
            },
        },
    },
});
const chat = new ChatControl();
await chat.onMounted();
assert.equal(chat.markedReady, true);

// Per-message variant / avatar / name override
chat.props.peerVariant = 'flat';
const aiFlat = { id: 'm1', side: 'peer', type: 'markdown', sender: { name: 'AI', tag: 'AI' }, content: 'Hello' };
const humanBubble = { id: 'm2', side: 'peer', type: 'text', variant: 'bubble', showAvatar: true, showName: true, sender: { name: 'Jordan' }, content: 'Hi' };
assert.equal(chat.resolveVariant(aiFlat), 'flat');
assert.equal(chat.resolveVariant(humanBubble), 'bubble');
assert.equal(chat.shouldShowAvatar(aiFlat), false);
assert.equal(chat.shouldShowAvatar(humanBubble), true);
assert.equal(chat.senderInitial(humanBubble), 'J');

// Long user message auto-collapse & toggle
const longUserMsg = { id: 'm_long', side: 'self', type: 'text', content: Array.from({ length: 12 }, (_, i) => `Line ${i + 1}`).join('\n') };
const shortUserMsg = { id: 'm_short', side: 'self', type: 'text', content: 'Short text' };
assert.equal(chat.isMessageCollapsible(longUserMsg), true);
assert.equal(chat.isMessageCollapsible(shortUserMsg), false);
chat.toggleTextExpand(longUserMsg.id);
assert.equal(chat.isTextExpanded(longUserMsg.id), true);

// Attachments: images vs files + pending remove
const attMsg = {
    id: 'm_att',
    side: 'self',
    attachments: [
        { id: 'i1', type: 'image', name: 'a.png', url: 'https://example.com/a.png' },
        { id: 'f1', type: 'file', name: 'log.txt', size: 2048 },
    ],
};
assert.equal(chat.imageAttachments(attMsg).length, 1);
assert.equal(chat.fileAttachments(attMsg).length, 1);
assert.equal(chat.formatSize(2048), '2.0 KB');
chat.props.attachments = [...attMsg.attachments];
chat.onRemovePendingAttachment(attMsg.attachments[0], 0);
assert.equal(chat._emitted.some(e => e.name === 'update:attachments' && e.payload.length === 1), true);

// Tool call formatting (api_call nested params + tall scroll check)
const tool = {
    id: 'call_1',
    name: 'api_call',
    status: 'done',
    input: '{"endpoint":"locator/list","params":"{\\"dc\\":\\"cn\\"}"}',
    output: JSON.stringify({ ok: true, items: Array.from({ length: 20 }, (_, i) => ({ id: i })) }),
};
assert.ok(chat.toolInputText(tool).includes('"dc": "cn"'));
assert.equal(chat.isCodeScrollable(chat.toolInputText(tool)), false);
assert.equal(chat.isCodeScrollable(chat.toolOutputText(tool)), true);
assert.equal(chat.toolStatusTagType(tool), 'primary');

// Context menu respects active text selection
chat.slots = { 'message-menu': () => null };
chat.refs.msgMenu = {};
selectedTextMock = 'copied snippet';
chat.onMessagePointerDown(aiFlat, { pointerType: 'mouse' });
menuCb({ clientX: 100, clientY: 200 });
assert.equal(showPopCalls, 0, 'selection suppresses message-level context menu');
selectedTextMock = '';
menuCb({ clientX: 100, clientY: 200 });
assert.equal(showPopCalls, 1, 'empty selection pops message-level context menu');

// Link click interception via preventDefault
let domPrevented = false;
chat.emit = (name, payload) => {
    if (name === 'link-click' && payload.detail.href === '#accountlist') {
        payload.preventDefault();
    }
    chat._emitted.push({ name, payload });
};
chat.onContentClick(aiFlat, {
    target: { closest: () => ({ getAttribute: (k) => (k === 'href' ? '#accountlist' : '_blank') }) },
    preventDefault: () => {
        domPrevented = true;
    },
});
assert.equal(domPrevented, true, 'link-click preventDefault cancels native navigation');

// Mixed image + file attachment click emits original msg.attachments index
const mixedImg = { id: 'a_img', type: 'image', name: 'snap.png', url: 'https://example.com/snap.png' };
const mixedFile = { id: 'a_file', type: 'file', name: 'filter.json', size: 2048 };
const mixedMsg = { id: 'm_mix', side: 'self', type: 'text', attachments: [mixedImg, mixedFile] };
chat._emitted.length = 0;
chat.onAttachmentClick(mixedMsg, mixedFile, 0);
assert.equal(chat._emitted[0].name, 'attachment-click');
assert.equal(chat._emitted[0].payload.detail.index, 1, 'file attachment index should reflect original msg.attachments order');

// Full-panel file drag-and-drop overlay & built-in + file picker
let dropPrevented = false;
const dragFileEvent = {
    dataTransfer: { types: ['Files'], dropEffect: '' },
    preventDefault: () => { dropPrevented = true; },
};
chat.onDragEnter(dragFileEvent);
assert.equal(chat.dropActive, true, 'file dragenter activates drop overlay');
assert.equal(dropPrevented, true);
chat.onDragEnter(dragFileEvent);
chat.onDragLeave(dragFileEvent);
assert.equal(chat.dropActive, true, 'nested child dragleave keeps overlay active');
chat.onDragLeave(dragFileEvent);
assert.equal(chat.dropActive, false, 'leaving outer panel hides overlay');

chat._emitted.length = 0;
chat.onDragEnter(dragFileEvent);
const fakeFile = { name: 'report.pdf', size: 1024, type: 'application/pdf' };
chat.onPanelDrop({ dataTransfer: { files: [fakeFile] }, preventDefault: () => {} });
assert.equal(chat.dropActive, false, 'drop clears overlay');
assert.equal(chat._emitted[0].name, 'paste-files');
assert.equal(chat._emitted[0].payload.detail.source, 'drop');
assert.equal(chat._emitted[0].payload.detail.files[0].name, 'report.pdf');

let inputClicked = 0;
chat.refs.fileInput = { value: 'old', click: () => { ++inputClicked; } };
chat.emit = (name, payload) => {
    chat._emitted.push({ name, payload });
};
chat._emitted.length = 0;
chat.onAttachClick();
assert.equal(inputClicked, 1, 'attach click opens hidden file input by default');
chat.onFileInputChange({ target: { files: [fakeFile], value: 'report.pdf' } });
assert.equal(chat._emitted.at(-1).name, 'paste-files');
assert.equal(chat._emitted.at(-1).payload.detail.source, 'select');

chat.emit = (name, payload) => {
    if (name === 'attach-click') {
        payload.preventDefault();
    }
    chat._emitted.push({ name, payload });
};
chat.onAttachClick();
assert.equal(inputClicked, 1, 'preventDefault on attach-click suppresses native picker');

chat.element.dataset.cgPopOpen = '';
chat.onBeforeUnmount();
assert.equal(hidePopCalls, 1, 'unmount hides active message menu');

// Layout & teleport style invariants
const labelLayout = await readFile(new URL('../../sources/control/label/layout.html', import.meta.url), 'utf8');
assert.ok(labelLayout.includes(':data-cg-efno="propBoolean(\'copy\') ? \'\' : undefined"'), 'label copy must opt out of eflow drag');
assert.ok(labelLayout.includes(':data-cg-flow-down-cancel="propBoolean(\'copy\') ? \'\' : undefined"'), 'label copy must opt out of flow drag');

const chatLayout = await readFile(new URL('../../sources/control/chat/layout.html', import.meta.url), 'utf8');
const codeInnerMatches = chatLayout.match(/<div class="tool-code-inner"[^>]*>/g) ?? [];
assert.equal(codeInnerMatches.length, 4, 'chat tool detail should have 4 tool-code-inner blocks');
for (const tag of codeInnerMatches) {
    assert.ok(tag.includes('data-cg-efno'), `every tool-code-inner must opt out of eflow drag: ${tag}`);
}
const chatCss = await readFile(new URL('../../sources/control/chat/style.css', import.meta.url), 'utf8');
assert.ok(/(?:^|\})\.token-grid\{/.test(chatCss), 'teleported .token-grid must be top-level');
assert.ok(/(?:^|\})\.pop\{/.test(chatCss), 'teleported .pop must be top-level');
assert.equal(chatCss.includes('box-shadow:var(--g-pop-shadow)'), false, '.pop must not erase default [data-cg-pop] shadow fallback');
assert.ok(/\.pending-attach-name\{[^}]*min-width:0/.test(chatCss), 'pending attachment name must shrink inside chip max-width');

const textLayout = await readFile(new URL('../../sources/control/text/layout.html', import.meta.url), 'utf8');
assert.ok(textLayout.includes("!propBoolean('autoHeight') || size.sh > size.ch + 1"), 'auto-height text hides scrollbar until overflowing');
const textCss = await readFile(new URL('../../sources/control/text/style.css', import.meta.url), 'utf8');
assert.ok(/\.auto-height \.multi-t textarea\{[^}]*max-height:inherit/.test(textCss), 'auto-height textarea must clamp to host max-height');

// Control dependency configs replace duplicate bundling in pack.ts
const chatConfig = JSON.parse(await readFile(new URL('../../sources/control/chat/config.json', import.meta.url), 'utf8'));
assert.deepEqual(chatConfig.controls, ['/clickgo/control/marked']);
const mdConfig = JSON.parse(await readFile(new URL('../../sources/control/mdeditor/config.json', import.meta.url), 'utf8'));
assert.deepEqual(mdConfig.controls, ['/clickgo/control/monaco', '/clickgo/control/marked']);

// MenulistItem #hover slot event isolation & CSS swap
const miSource = await readFile(new URL('../../sources/control/menulist-item/code.ts', import.meta.url), 'utf8');
let miHidePopCalls = 0;
let miHoverCalls = 0;
const MenulistItemControl = loadControlClass(miSource, {
    control: { AbstractControl: MockAbstractControl },
    getDevice: () => ({ type: 'desktop', os: 'linux' }),
    form: {
        showPop: () => {},
        hidePop: () => { ++miHidePopCalls; },
    },
    modules: {
        pointer: {
            hover: () => { ++miHoverCalls; },
        },
    },
});
const mi = new MenulistItemControl();
const hoverTarget = { closest: (sel) => (sel === '[data-cg-mi-hover]' ? {} : null) };
const normalTarget = { closest: () => null };
mi.down({ target: hoverTarget });
assert.equal(miHoverCalls, 0, 'pointerdown inside #hover must not trigger item hover pop');
mi.tap({ target: hoverTarget, detail: {} });
assert.equal(miHidePopCalls, 0, 'tap inside #hover must not select or close parent menu');
mi.down({ target: normalTarget });
assert.equal(miHoverCalls, 1, 'pointerdown outside #hover still triggers normal hover');
mi.tap({ target: normalTarget, detail: {} });
assert.equal(miHidePopCalls, 1, 'tap outside #hover selects and hides menu normally');

const miCss = await readFile(new URL('../../sources/control/menulist-item/style.css', import.meta.url), 'utf8');
assert.ok(miCss.includes(':has(.hover [data-cg-pop-open])'), 'menulist-item keeps hover slot open while nested pop is open');
assert.ok(/@media\s*\(hover:\s*none\)/.test(miCss), 'menulist-item keeps hover slot accessible on touch devices');

// Empty attribute before class= must not generate duplicate class attributes in layoutAddTagClassAndReTagName
const { layoutAddTagClassAndReTagName } = await import('../../lib/tool/helper.js');
const transformedImg = layoutAddTagClassAndReTagName('<img alt="" class="avatar-img" />', false);
assert.equal((transformedImg.match(/\bclass=/g) ?? []).length, 1, 'empty alt="" before class= must keep a single class attribute');
assert.ok(transformedImg.includes('class="tag-img avatar-img"'));

// Process auto-collapse: contiguous reasoning + tool messages group into a single collapsible process block
chat.props.collapseProcess = true;
chat.props.pending = true;
chat.props.messages = [
    { id: 'u1', side: 'self', type: 'text', content: 'Check status' },
    { id: 'r1', side: 'peer', type: 'reasoning', content: 'Planning tool calls...' },
    { id: 't1', side: 'peer', type: 'tool', tools: [{ id: 'c1', name: 'api_catalog', status: 'done' }] },
    { id: 't2', side: 'peer', type: 'tool', tools: [{ id: 'c2', name: 'api_call', status: 'running' }] },
];
let grouped = chat.displayMessages;
assert.equal(grouped.length, 2, 'contiguous reasoning and tool messages collapse into 1 process block');
assert.equal(grouped[1].type, 'process');
assert.equal(grouped[1].process.status, 'running');
assert.equal(chat.isProcessOpen(grouped[1]), true, 'running process defaults to open');
assert.ok(chat.processSummary(grouped[1]).includes('api_call'));

// Once final assistant answer arrives, process auto-collapses to compact summary
chat.props.pending = false;
chat.props.messages = [
    { id: 'u1', side: 'self', type: 'text', content: 'Check status' },
    { id: 'r1', side: 'peer', type: 'reasoning', content: 'Done thinking' },
    { id: 't1', side: 'peer', type: 'tool', tools: [{ id: 'c1', name: 'api_catalog', status: 'done' }] },
    { id: 'a1', side: 'peer', type: 'markdown', content: 'All healthy.' },
];
grouped = chat.displayMessages;
assert.equal(grouped.length, 3);
assert.equal(grouped[1].type, 'process');
assert.equal(grouped[1].process.status, 'done');
// Multi-step completed process collapses reasoning steps by default and allows manual toggle
assert.equal(chat.isProcessReasoningOpen(grouped[1], grouped[1].process.steps[0], 0), false);
chat.toggleProcessReasoning(grouped[1], grouped[1].process.steps[0], 0);
assert.equal(chat.isProcessReasoningOpen(grouped[1], grouped[1].process.steps[0], 0), true);
chat.toggleProcessReasoning(grouped[1], grouped[1].process.steps[0], 0);
assert.equal(chat.isProcessReasoningOpen(grouped[1], grouped[1].process.steps[0], 0), false);
// Single-step pure reasoning or running last reasoning step defaults open and can still collapse
const singleReasoningProc = {
    id: 'proc_single',
    side: 'peer',
    type: 'process',
    process: {
        status: 'done',
        steps: [{ id: 'rs_only', type: 'reasoning', content: 'Only reasoning' }],
    },
};
assert.equal(chat.isProcessReasoningOpen(singleReasoningProc, singleReasoningProc.process.steps[0], 0), true);
chat.toggleProcessReasoning(singleReasoningProc, singleReasoningProc.process.steps[0], 0);
assert.equal(chat.isProcessReasoningOpen(singleReasoningProc, singleReasoningProc.process.steps[0], 0), false);
const runningTailProc = {
    id: 'proc_run_tail',
    side: 'peer',
    type: 'process',
    process: {
        status: 'running',
        steps: [
            { id: 't_prev', type: 'tool', tools: [{ id: 'c_prev', name: 'api_call', status: 'done' }] },
            { id: 'rs_live', type: 'reasoning', content: 'Streaming tail reasoning' },
        ],
    },
};
assert.equal(chat.isProcessReasoningOpen(runningTailProc, runningTailProc.process.steps[1], 1), true);
assert.equal(chat.isProcessOpen(grouped[1]), false, 'completed process auto-collapses');
chat.toggleProcess(grouped[1]);
assert.equal(chat.isProcessOpen(grouped[1]), true, 'manual toggle overrides auto-collapse');

// Streaming message snapshot sync & cursor state
chat.props.messages = [
    { id: 's1', side: 'peer', type: 'markdown', content: 'Part 1', reasoning: 'Think 1', streaming: true },
];
chat.syncStreamingMessages();
assert.equal(chat.renderedContent(chat.props.messages[0]), 'Part 1');
assert.equal(chat.renderedReasoning(chat.props.messages[0]), 'Think 1');
chat.props.messages[0].content = 'Part 1 + Part 2';
chat.props.messages[0].streaming = false;
chat.syncStreamingMessages();
assert.equal(chat.renderedContent(chat.props.messages[0]), 'Part 1 + Part 2');
assert.equal(Object.keys(chat.streamSnapshots).length, 0, 'finished streaming message cleans up snapshot');

// Inline bottom interaction card: confirm & form (radio/checkbox/other/required validation)
chat._emitted.length = 0;
chat.props.interaction = {
    id: 'int_confirm_1',
    kind: 'confirm',
    danger: true,
    title: 'Confirm delete',
    description: 'Delete selected record?',
};
assert.equal(chat.canSubmitInteraction, true);
chat.submitInteraction();
assert.equal(chat._emitted.at(-1).name, 'interaction-submit');
assert.equal(chat._emitted.at(-1).payload.detail.confirmed, true);

chat._emitted.length = 0;
chat.cancelInteraction();
assert.equal(chat._emitted.at(-1).name, 'interaction-cancel');

chat._emitted.length = 0;
chat.props.interaction = {
    id: 'int_form_1',
    kind: 'form',
    title: 'Select options',
    fields: [
        {
            key: 'env',
            label: 'Environment',
            type: 'radio',
            required: true,
            allowCustom: true,
            options: [{ value: 'prod', label: 'Prod' }, { value: 'dev', label: 'Dev' }],
        },
        {
            key: 'tags',
            label: 'Tags',
            type: 'checkbox',
            allowCustom: true,
            defaultValue: ['fast'],
            options: [{ value: 'fast', label: 'Fast' }, { value: 'safe', label: 'Safe' }],
        },
    ],
};
assert.equal(chat.isInteractionStepped, true, 'multi-field form defaults to stepped mode');
assert.equal(chat.interactionStepIndex, 0);
assert.equal(chat.interactionActiveFields.length, 1);
assert.equal(chat.interactionActiveFields[0].key, 'env');
assert.equal(chat.canNextInteractionStep, false, 'required first step blocks advancing until answered');
assert.equal(chat.canSubmitInteraction, false, 'required radio field blocks submission until selected');
chat.selectInteractionRadioCustom('env');
assert.equal(chat.canNextInteractionStep, false, 'custom radio requires non-empty custom text');
chat.updateInteractionText('env', 'staging', true);
assert.equal(chat.canNextInteractionStep, true);
chat.nextInteractionStep();
assert.equal(chat.interactionStepIndex, 1);
assert.equal(chat.interactionActiveFields[0].key, 'tags');
assert.equal(chat.isLastInteractionStep, true);
assert.equal(chat.interactionOptionGridClass(chat.interactionActiveFields[0]), 'cols-compact');
chat.prevInteractionStep();
assert.equal(chat.interactionStepIndex, 0);
chat.nextInteractionStep();
chat.toggleInteractionCheckbox('tags', 'safe');
chat.toggleInteractionCheckboxCustom('tags');
chat.updateInteractionText('tags', 'custom-tag', true);
assert.equal(chat.canSubmitInteraction, true);
chat.submitInteraction();
const formEvt = chat._emitted.at(-1);
assert.equal(formEvt.name, 'interaction-submit');
assert.deepEqual(JSON.parse(JSON.stringify(formEvt.payload.detail.values)), {
    env: 'staging',
    tags: ['fast', 'safe', 'custom-tag'],
});

// Explicit layout='all' shows all fields at once without stepper
chat.props.interaction = { ...chat.props.interaction, id: 'int_form_all', layout: 'all' };
assert.equal(chat.isInteractionStepped, false);
assert.equal(chat.interactionActiveFields.length, 2);

// Composer locked state must not put a "disabled" class on the ancestor of the stop button
// (otherwise @litert/pointer's ancestor /disabled/i check blocks clicking the cancel button)
assert.ok(chatLayout.includes('class="composer-box" :class="[propBoolean(\'disabled\') && \'is-locked\']"'), 'composer-box must use is-locked instead of disabled class');
assert.ok(!chatLayout.includes('class="composer-box" :class="[propBoolean(\'disabled\') && \'disabled\']"'), 'composer-box must not attach disabled class');
assert.ok(chatCss.includes('.composer-box.is-locked'), 'composer-box.is-locked rule must be compiled');
assert.ok(chatCss.includes('.composer-send.stop:disabled'), 'stop button disabled rule must be compiled');
assert.ok(chatCss.includes('.process-note'), 'process-note styles must be compiled');

// Multi-step turn with interleaved intermediate assistant commentary:
// stays expanded while running or tail-streaming, then collapses everything before the final reply into ONE process block
chat.props.collapseProcess = true;
chat.props.pending = true;
chat.props.messages = [
    { id: 'u2', side: 'self', type: 'text', content: 'Create an order' },
    { id: 'm1', side: 'peer', type: 'markdown', content: 'Opening order menu first.' },
    { id: 't1', side: 'peer', type: 'tool', tools: [{ id: 'c1', name: 'ui_act', display: 'Operate UI', status: 'done' }] },
    { id: 'm2', side: 'peer', type: 'markdown', content: 'Checking area options next.' },
    { id: 't2', side: 'peer', type: 'tool', tools: [{ id: 'c2', name: 'ui_capture', display: 'Capture UI', status: 'running' }] },
];
let turnGrouped = chat.displayMessages;
assert.equal(turnGrouped.length, 2, 'entire running turn collapses into 1 live process block');
assert.equal(turnGrouped[1].type, 'process');
assert.equal(turnGrouped[1].process.status, 'running');
assert.equal(chat.isProcessOpen(turnGrouped[1]), true, 'running turn process stays open so intermediate notes remain visible');
assert.deepEqual(Array.from(turnGrouped[1].process.steps, s => s.type), ['text', 'tool', 'text', 'tool']);

// While final reply is still streaming (pending=false because stream bubble replaces pending), keep process open
chat.props.pending = false;
chat.props.messages = [
    { id: 'u2', side: 'self', type: 'text', content: 'Create an order' },
    { id: 'm1', side: 'peer', type: 'markdown', content: 'Opening order menu first.' },
    { id: 't1', side: 'peer', type: 'tool', tools: [{ id: 'c1', name: 'ui_act', display: 'Operate UI', status: 'done' }] },
    { id: 'm2', side: 'peer', type: 'markdown', content: 'Checking area options next.' },
    { id: 't2', side: 'peer', type: 'tool', tools: [{ id: 'c2', name: 'ui_capture', display: 'Capture UI', status: 'done' }] },
    { id: 'm_stream', side: 'peer', type: 'markdown', content: 'Order created...', streaming: true },
];
turnGrouped = chat.displayMessages;
assert.equal(turnGrouped.length, 3);
assert.equal(turnGrouped[1].type, 'process');
assert.equal(turnGrouped[1].process.status, 'running', 'process stays open while final reply is streaming');
assert.equal(turnGrouped[2].id, 'm_stream');

// Once final reply finishes, process auto-collapses into ONE summary row and ONLY final reply stays outside
chat.props.messages = [
    { id: 'u2', side: 'self', type: 'text', content: 'Create an order' },
    { id: 'm1', side: 'peer', type: 'markdown', content: 'Opening order menu first.' },
    { id: 't1', side: 'peer', type: 'tool', tools: [{ id: 'c1', name: 'ui_act', display: 'Operate UI', status: 'done' }] },
    { id: 'm2', side: 'peer', type: 'markdown', content: 'Checking area options next.' },
    { id: 't2', side: 'peer', type: 'tool', tools: [{ id: 'c2', name: 'ui_capture', display: 'Capture UI', status: 'done' }] },
    { id: 'm_final', side: 'peer', type: 'markdown', content: 'Done! Order DE001 created.' },
];
turnGrouped = chat.displayMessages;
assert.equal(turnGrouped.length, 3, 'completed multi-step turn renders [user, 1 collapsed process, final answer]');
assert.equal(turnGrouped[1].type, 'process');
assert.equal(turnGrouped[1].process.status, 'done');
assert.equal(chat.isProcessOpen(turnGrouped[1]), false, 'completed turn auto-collapses all intermediate commentary and tools');
assert.deepEqual(Array.from(turnGrouped[1].process.steps, s => s.type), ['text', 'tool', 'text', 'tool']);
assert.equal(turnGrouped[2].id, 'm_final');

// --- 5. Test paste from clipboardData.items and forwarded right-click paste-files ---
chat._emitted.length = 0;
chat.props.disabled = false;
chat.props.readonly = false;
let pastePrevented = false;
const clipImageFile = { name: 'clip.png', type: 'image/png', size: 128 };
chat.onInputPaste({
    clipboardData: {
        files: [],
        items: [{ kind: 'file', getAsFile: () => clipImageFile }],
        getData: () => '',
    },
    preventDefault: () => {
        pastePrevented = true;
    },
});
assert.equal(pastePrevented, true, 'pure image paste prevents default text insertion');
assert.equal(chat._emitted.length, 1);
assert.equal(chat._emitted[0].name, 'paste-files');
assert.equal(chat._emitted[0].payload.detail.source, 'paste');
assert.equal(chat._emitted[0].payload.detail.files.length, 1);
assert.equal(chat._emitted[0].payload.detail.files[0], clipImageFile);

chat._emitted.length = 0;
chat.onInputPasteFiles({ detail: { files: [clipImageFile] } });
assert.equal(chat._emitted.length, 1);
assert.equal(chat._emitted[0].name, 'paste-files');
assert.equal(chat._emitted[0].payload.detail.source, 'paste');
assert.equal(chat._emitted[0].payload.detail.files.length, 1);
assert.equal(chat._emitted[0].payload.detail.files[0], clipImageFile);

// --- 6. Test built-in plain-text context menu (copy & selectAll) ---
const plainTextEl = {
    nodeType: 1,
    textContent: 'Hello plain text',
    closest: (sel) => (sel === '[data-cg-chat-text]' ? plainTextEl : null),
    contains: (node) => node === plainTextEl,
};
const textMenuEl = { id: 'text-menu' };
const msgMenuEl = { id: 'msg-menu' };
chat.refs.textMenu = textMenuEl;
chat.refs.msgMenu = msgMenuEl;
chat.props.selectable = true;
chat.slots = {};

// Right-click unselected plain text without #message-menu opens built-in text menu with copy disabled & selectAll enabled
selectedTextMock = '';
selectedRangeMock = null;
showPopCalls = 0;
lastPopEl = null;
chat.onMessagePointerDown(humanBubble, { pointerType: 'mouse' });
menuCb({ clientX: 120, clientY: 200, target: plainTextEl });
assert.equal(showPopCalls, 1, 'opens built-in text menu for plain text message');
assert.equal(lastPopEl, textMenuEl);
assert.equal(chat.textMenuHasSelection, false);
assert.equal(chat.textMenuHasContent, true);

// Select all selects the plain-text node contents
lastAddedRange = null;
await chat.execTextMenuCmd('selectAll');
assert.equal(lastAddedRange?.selectedNode, plainTextEl, 'selectAll selects plain-text message node');

// Right-click selected plain text even when #message-menu slot exists still opens built-in text menu and copies
chat.slots = { 'message-menu': () => [] };
selectedTextMock = 'plain text';
selectedRangeMock = {
    startContainer: plainTextEl,
    endContainer: plainTextEl,
    cloneRange() {
        return this;
    },
};
showPopCalls = 0;
lastPopEl = null;
clipboardWrites = [];
chat.onMessagePointerDown(humanBubble, { pointerType: 'mouse' });
menuCb({ clientX: 130, clientY: 210, target: plainTextEl });
assert.equal(showPopCalls, 1);
assert.equal(lastPopEl, textMenuEl, 'selected text takes precedence over #message-menu');
assert.equal(chat.textMenuHasSelection, true);
await chat.execTextMenuCmd('copy');
assert.deepEqual(clipboardWrites, ['plain text'], 'copy writes selected text to clipboard');

// Right-click unselected plain text when #message-menu slot exists opens #message-menu
selectedTextMock = '';
selectedRangeMock = null;
showPopCalls = 0;
lastPopEl = null;
chat.onMessagePointerDown(humanBubble, { pointerType: 'mouse' });
menuCb({ clientX: 140, clientY: 220, target: plainTextEl });
assert.equal(showPopCalls, 1);
assert.equal(lastPopEl, msgMenuEl, 'unselected plain text with #message-menu opens custom message menu');

console.log('Drawer push companion and Chat control tests passed.');
