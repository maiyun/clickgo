import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import ts from 'typescript';
import { JSDOM } from 'jsdom';

const plain = (value) => JSON.parse(JSON.stringify(value));

async function loadTs(relPath, mocks = {}) {
    const fileUrl = new URL(relPath, import.meta.url);
    const source = await readFile(fileUrl, 'utf8');
    const transpiled = ts.transpileModule(source, {
        compilerOptions: {
            module: ts.ModuleKind.CommonJS,
            target: ts.ScriptTarget.ES2022,
            esModuleInterop: true,
        },
        fileName: fileUrl.pathname,
    });
    const mod = { exports: {} };
    const req = (name) => {
        if (Object.prototype.hasOwnProperty.call(mocks, name)) {
            return mocks[name];
        }
        throw new Error(`Unexpected require: ${name} in ${relPath}`);
    };
    const ctx = vm.createContext({
        module: mod,
        exports: mod.exports,
        require: req,
        console,
        setTimeout,
        clearTimeout,
        setInterval,
        clearInterval,
        queueMicrotask,
        AbortController,
        AbortSignal,
        Blob,
        CustomEvent: globalThis.CustomEvent,
        Event: globalThis.Event,
        InputEvent: globalThis.InputEvent ?? globalThis.Event,
        MouseEvent: globalThis.MouseEvent,
        KeyboardEvent: globalThis.KeyboardEvent,
        WheelEvent: globalThis.WheelEvent,
        HTMLElement: globalThis.HTMLElement,
        HTMLInputElement: globalThis.HTMLInputElement,
        HTMLTextAreaElement: globalThis.HTMLTextAreaElement,
        HTMLSelectElement: globalThis.HTMLSelectElement,
        HTMLCanvasElement: globalThis.HTMLCanvasElement,
        HTMLImageElement: globalThis.HTMLImageElement,
        XMLSerializer: globalThis.XMLSerializer,
        Image: globalThis.Image,
        Element: globalThis.Element,
        Node: globalThis.Node,
        CSS: globalThis.CSS,
        crypto: globalThis.crypto,
        window: globalThis.window,
        document: globalThis.document,
        getComputedStyle: globalThis.window.getComputedStyle.bind(globalThis.window),
        requestAnimationFrame: (cb) => setTimeout(() => cb(Date.now()), 10),
        cancelAnimationFrame: (id) => clearTimeout(id),
        Date,
        Math,
        Number,
        String,
        Boolean,
        Array,
        Object,
        Map,
        Set,
        WeakMap,
        WeakSet,
        Promise,
        Error,
        RegExp,
        JSON,
        parseInt,
        parseFloat,
    });
    new vm.Script(transpiled.outputText, { filename: fileUrl.pathname }).runInContext(ctx);
    return mod.exports;
}

const dom = new JSDOM('<!doctype html><html><body><div id="wrap"></div></body></html>', {
    url: 'https://clickgo.example/',
});
for (const key of [
    'window', 'document', 'HTMLElement', 'HTMLInputElement', 'HTMLTextAreaElement',
    'HTMLSelectElement', 'HTMLCanvasElement', 'HTMLImageElement', 'XMLSerializer',
    'Element', 'Node', 'Event', 'CustomEvent', 'MouseEvent',
    'KeyboardEvent', 'WheelEvent',
]) {
    Object.defineProperty(globalThis, key, { configurable: true, value: dom.window[key] });
}
globalThis.CSS = { escape: (s) => String(s).replace(/([^\w-])/g, '\\$1') };

const doc = dom.window.document;
const wrapEl = doc.getElementById('wrap');

// --- 最小化 ClickGo 运行时替身 ---
const taskId = 'task-auto';
const formId = 'form-main';
const modalFormId = 'form-modal';
const formEl = doc.createElement('div');
formEl.style.zIndex = '10';
wrapEl.appendChild(formEl);

const modalEl = doc.createElement('div');
modalEl.style.zIndex = '20';

const mainVroot = {
    title: 'Universal Demo Form',
    formHash: 'demo',
    loading: false,
    isMask: false,
};
const modalVroot = {
    title: 'Modal Dialog',
    formHash: '',
    loading: false,
    isMask: false,
};

const taskStore = {
    [taskId]: {
        id: taskId,
        ending: false,
        locale: { lang: 'en' },
        app: { config: { name: 'demo' } },
        forms: {
            [formId]: {
                closed: false,
                vapp: { _container: formEl },
                vroot: mainVroot,
            },
        },
    },
};

const coreRuntime = {
    config: { locale: 'en' },
    trigger: async () => {},
    getModule: async () => null,
};
const taskRuntime = {
    getOrigin: (id) => taskStore[id] ?? null,
    checkPermission: async () => [true],
    getList: () => [{ id: taskId, name: 'demo' }],
    createTimer: () => 1,
    removeTimer: () => {},
};
const formRuntime = {
    getTaskId: (fid) => (fid === formId || fid === modalFormId ? taskId : ''),
    getFocus: () => formId,
};
const openPops = [];
const formPopup = {
    getOpenPops: () => openPops.filter(p => p.isConnected && !p.hasAttribute('data-cg-pop-none')),
};

let confirmResponse = true;
const confirmCalls = [];
const formSystem = {
    elements: { wrap: wrapEl, confirm: null, popList: doc.createElement('div') },
    superConfirm: async (_sysId, html, opt) => {
        confirmCalls.push({ html, opt });
        return confirmResponse;
    },
};

const controlMap = new WeakMap();
let semanticHandler = null;
const controlRuntime = {
    getControlInstance: (el) => controlMap.get(el) ?? null,
    setSemanticMountHandler: (fn) => { semanticHandler = fn; },
};

const toolHelper = await loadTs('../../lib/tool/helper.ts', {});
const tool = {
    escapeHTML: (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'),
    logicalOr: (a, b) => (a ? a : b),
    clone: (v) => (v === undefined ? undefined : structuredClone(v)),
    deepClone: (v) => structuredClone(v),
    blob2DataUrl: async (blob) => `data:application/octet-stream;base64,${Buffer.from(await blob.arrayBuffer()).toString('base64')}`,
};
const sample = await loadTs('../../lib/command/sample.ts', {});
const schema = await loadTs('../../lib/command/schema.ts', {
    '../tool/helper.js': toolHelper,
    './sample': sample,
});
const guide = await loadTs('../../lib/command/guide.ts', {});
const cmdData = await loadTs('../../lib/command/data.ts', { './schema': schema });
const webMcp = await loadTs('../../lib/command/webmcp.ts', { './data': cmdData });
const fileStore = await loadTs('../../lib/command/file.ts', {
    '../task': taskRuntime,
    '../tool': tool,
});
const nativeRuntime = {
    getMcpInfo: async () => null,
    getCommandEntry: async () => null,
};

// --- 加载 command + automation 真实 TS 源码 ---
const command = await loadTs('../../lib/command.ts', {
    './core': coreRuntime,
    './task': taskRuntime,
    './command/data': cmdData,
    './command/webmcp': webMcp,
    './command/guide': guide,
    './command/file': fileStore,
    './native': nativeRuntime,
    './command/palette': { showPalette: () => {} },
    './command/agent-guide': { showAgentGuide: () => {} },
});
const formState = await loadTs('../../lib/form/state.ts', {});
const autoLocale = await loadTs('../../lib/automation/locale.ts', {
    '../core': coreRuntime,
    '../task': taskRuntime,
    '../tool': tool,
});
const autoOverlay = await loadTs('../../lib/automation/overlay.ts', {
    '../form/system': formSystem,
    './locale': autoLocale,
});
const autoSnapshot = await loadTs('../../lib/automation/snapshot.ts', {
    '../command': command,
    '../control': controlRuntime,
    '../form': formRuntime,
    '../form/popup': formPopup,
    '../form/state': formState,
    '../form/system': formSystem,
    '../task': taskRuntime,
});
const autoActions = await loadTs('../../lib/automation/actions.ts', {
    '../command': command,
    '../form/state': formState,
    '../form/system': formSystem,
    '../tool': tool,
    './locale': autoLocale,
    './overlay': autoOverlay,
    './snapshot': autoSnapshot,
});
const automation = await loadTs('../../lib/automation.ts', {
    './command': command,
    './control': controlRuntime,
    './automation/actions': autoActions,
    './automation/capture': { captureForm: async () => ({ ok: true, data: { blob: new Blob(['png']), dataUrl: 'data:image/png;base64,', width: 320, height: 240, mimeType: 'image/png' } }) },
    './automation/overlay': autoOverlay,
    './automation/snapshot': autoSnapshot,
});

automation.initSysId('sys-test');

// --- 构造零 ai-name 的通用交互 DOM（仅破坏性按钮标 ai-danger） ---
// 1. 必填文本框（靠相邻 label.must 推导名称与 required）
const kwField = doc.createElement('div');
kwField.className = 'app-form-field';
const kwLabel = doc.createElement('label');
kwLabel.className = 'must';
kwLabel.textContent = 'Keyword Search:';
const kwInput = doc.createElement('input');
kwInput.type = 'text';
kwInput.placeholder = 'Enter keyword';
kwInput.maxLength = 64;
kwField.append(kwLabel, kwInput);
formEl.appendChild(kwField);

// 2. 密码框（强制脱敏为 "***"）
const pwdField = doc.createElement('div');
pwdField.className = 'app-form-field';
const pwdLabel = doc.createElement('label');
pwdLabel.textContent = 'API Secret';
const pwdInput = doc.createElement('input');
pwdInput.type = 'password';
pwdInput.value = 'top-secret-password';
pwdField.append(pwdLabel, pwdInput);
formEl.appendChild(pwdField);

// 3. 普通自定义 HTML 按钮（无 ai-name，纯 div[role=button]）
let customClicks = 0;
let customDblClicks = 0;
let customRightClicks = 0;
let customHovers = 0;
const customBtn = doc.createElement('div');
customBtn.setAttribute('role', 'button');
customBtn.setAttribute('tabindex', '0');
customBtn.textContent = 'Custom HTML Action';
customBtn.addEventListener('click', () => { ++customClicks; });
customBtn.addEventListener('dblclick', () => { ++customDblClicks; });
customBtn.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    ++customRightClicks;
});
customBtn.addEventListener('mouseover', () => { ++customHovers; });
formEl.appendChild(customBtn);

// 4. 拖拽滑块目标（原生 <input type="range">，记录轨迹并验证边界夹紧）
const dragEvents = [];
const sliderInput = doc.createElement('input');
sliderInput.type = 'range';
sliderInput.min = '0';
sliderInput.max = '100';
sliderInput.value = '30';
sliderInput.setAttribute('aria-label', 'Throttle Slider');
sliderInput.getBoundingClientRect = () => ({ left: 100, top: 200, width: 200, height: 16, right: 300, bottom: 216 });
sliderInput.addEventListener('mousedown', (e) => { dragEvents.push(['down', e.clientX, e.clientY]); });
sliderInput.addEventListener('mousemove', (e) => { dragEvents.push(['move', e.clientX, e.clientY]); });
sliderInput.addEventListener('mouseup', (e) => { dragEvents.push(['up', e.clientX, e.clientY]); });
formEl.appendChild(sliderInput);

// 4b. 标准 WAI-ARIA 树节点（内含展开按钮与行内复选框，零控件特判自动发现）
const treeRow = doc.createElement('div');
treeRow.setAttribute('role', 'option');
treeRow.setAttribute('aria-selected', 'false');
const treeExpand = doc.createElement('div');
treeExpand.setAttribute('role', 'button');
treeExpand.setAttribute('aria-expanded', 'false');
treeExpand.setAttribute('aria-label', 'Folder A');
const treeCheck = doc.createElement('div');
treeCheck.setAttribute('role', 'checkbox');
treeCheck.setAttribute('aria-checked', 'false');
treeCheck.setAttribute('aria-label', 'Folder A');
const treeText = doc.createElement('span');
treeText.textContent = 'Folder A';
treeRow.append(treeExpand, treeCheck, treeText);
formEl.appendChild(treeRow);

// 5. 高危按钮（唯一需要标 ai-danger 的场景；内层 span 用于验证坐标点击也能拦截）
let dangerClicks = 0;
const dangerBtn = doc.createElement('button');
dangerBtn.setAttribute('ai-danger', 'Purge all cached records?');
const dangerSpan = doc.createElement('span');
dangerSpan.textContent = 'Purge Cache';
dangerBtn.appendChild(dangerSpan);
dangerBtn.addEventListener('click', () => {
    ++dangerClicks;
    formState.recordFormNotice({ kind: 'alert', type: 'primary', message: 'Cache purged successfully' });
});
formEl.appendChild(dangerBtn);

// 6. 被 data-cg-automation-ignore 排除的区域
const ignoredBox = doc.createElement('div');
ignoredBox.setAttribute('data-cg-automation-ignore', '');
const ignoredBtn = doc.createElement('button');
ignoredBtn.textContent = 'Secret Drawer Button';
ignoredBox.appendChild(ignoredBtn);
formEl.appendChild(ignoredBox);

// 7. 打开的系统浮层（标准 WAI-ARIA option，零类名耦合）
const popWrap = doc.createElement('div');
const popInner = doc.createElement('div');
popInner.setAttribute('role', 'option');
popInner.setAttribute('aria-selected', 'false');
popInner.textContent = 'Asia-Pacific (AS)';
let popItemClicked = 0;
popInner.addEventListener('click', () => { ++popItemClicked; });
popWrap.appendChild(popInner);
doc.body.appendChild(popWrap);

// =========================================================================
// --- 测试 1：零 ai-name 通用快照、密码脱敏、必填推导、排除区与 tree 序列化 ---
// =========================================================================
{
    const snap = automation.snapshot(formId);
    assert.equal(snap.ok, true);
    const names = snap.data.nodes.map(n => n.name);
    assert.ok(names.includes('Keyword Search'), 'should derive name from sibling label.must');
    assert.ok(names.includes('API Secret'), 'should discover password input');
    assert.ok(names.includes('Custom HTML Action'), 'should discover custom role=button without ai-name');
    assert.ok(names.includes('Throttle Slider'), 'should discover slider');
    assert.ok(names.includes('Purge Cache'), 'should discover danger button');
    assert.ok(!names.includes('Secret Drawer Button'), 'must exclude data-cg-automation-ignore subtree');
    assert.ok(
        snap.data.nodes.some(n => n.role === 'button' && n.name === 'Folder A' && n.expanded === false),
        'should discover WAI-ARIA tree expand button inside option row'
    );
    assert.ok(
        snap.data.nodes.some(n => n.role === 'checkbox' && n.name === 'Folder A' && n.checked === false),
        'should discover WAI-ARIA checkbox inside option row'
    );

    const kwNode = snap.data.nodes.find(n => n.name === 'Keyword Search');
    assert.equal(kwNode.role, 'textbox');
    assert.equal(kwNode.required, true);
    assert.equal(kwNode.maxlength, 64);

    const pwdNode = snap.data.nodes.find(n => n.name === 'API Secret');
    assert.equal(pwdNode.role, 'password');
    assert.equal(pwdNode.value, '***', 'password must always be masked as ***');

    const dangerNode = snap.data.nodes.find(n => n.name === 'Purge Cache');
    assert.equal(dangerNode.danger, true);
    assert.equal(dangerNode.dangerMessage, 'Purge all cached records?');
    assert.ok(snap.data.tree.includes('[danger: Purge all cached records?]'));
}

// =========================================================================
// --- 测试 2：通用原语 type / press / click / dblclick / rightclick / hover / drag ---
// =========================================================================
{
    let enterPressed = false;
    kwInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            enterPressed = true;
        }
    });
    const rType = await automation.act(formId, { name: 'Keyword Search', action: 'type', text: 'edge-node', enter: true, duration: 0 });
    assert.equal(rType.ok, true);
    assert.equal(kwInput.value, 'edge-node');
    assert.equal(enterPressed, true);

    let ctrlAPressed = false;
    kwInput.addEventListener('keydown', (e) => {
        if (e.ctrlKey && e.key.toLowerCase() === 'a') {
            ctrlAPressed = true;
        }
    });
    const rPress = await automation.act(formId, { name: 'Keyword Search', action: 'press', key: 'Control+a', duration: 0 });
    assert.equal(rPress.ok, true);
    assert.equal(ctrlAPressed, true);

    assert.equal((await automation.act(formId, { name: 'Custom HTML Action', action: 'hover', duration: 0 })).ok, true);
    assert.equal(customHovers, 1);

    assert.equal((await automation.act(formId, { name: 'Custom HTML Action', action: 'click', duration: 0 })).ok, true);
    assert.equal(customClicks, 1);

    assert.equal((await automation.act(formId, { name: 'Custom HTML Action', action: 'dblclick', duration: 0 })).ok, true);
    assert.equal(customDblClicks, 1);

    assert.equal((await automation.act(formId, { name: 'Custom HTML Action', action: 'rightclick', duration: 0 })).ok, true);
    assert.equal(customRightClicks, 1, 'rightclick must dispatch contextmenu');

    const rDrag = await automation.act(formId, { name: 'Throttle Slider', action: 'drag', dx: 60, dy: 0, duration: 0 });
    assert.equal(rDrag.ok, true);
    assert.equal(dragEvents[0][0], 'down');
    assert.ok(dragEvents.some(e => e[0] === 'move'), 'drag must emit pointer/mouse move frames');
    assert.equal(dragEvents[dragEvents.length - 1][0], 'up');
    assert.equal(dragEvents[dragEvents.length - 1][1], dragEvents[0][1] + 60);
    assert.equal(sliderInput.value, '60');

    // 验证已到 100% 边界再向右拖拽时，终点坐标被夹紧在轨道右边界（300）内
    sliderInput.value = '100';
    dragEvents.length = 0;
    const rClamp = await automation.act(formId, { name: 'Throttle Slider', action: 'drag', dx: 80, dy: 0, duration: 0 });
    assert.equal(rClamp.ok, true);
    assert.equal(dragEvents[dragEvents.length - 1][1], 300);
    assert.equal(sliderInput.value, '100');
}

// =========================================================================
// --- 测试 3：系统浮层（下拉选项 / 右键菜单）自动纳入快照并可直接点击 ---
// =========================================================================
{
    openPops.push(popWrap);
    const snapPop = automation.snapshot(formId);
    assert.equal(snapPop.ok, true);
    const optNode = snapPop.data.nodes.find(n => n.name === 'Asia-Pacific (AS)');
    assert.ok(optNode, 'open popup option must be discovered automatically');
    assert.equal(optNode.inPopup, true);
    assert.equal(optNode.role, 'option');
    assert.ok(snapPop.data.tree.includes('--- open popup ---'));

    const clickOpt = await automation.act(formId, { ref: optNode.ref, action: 'click', duration: 0 });
    assert.equal(clickOpt.ok, true);
    assert.equal(popItemClicked, 1);
    openPops.length = 0;
}

// =========================================================================
// --- 测试 4：ai-danger 硬拦截（取消拒绝 / 确认放行 + 坐标点击内层子元素拦截 + notices 捕获） ---
// =========================================================================
{
    confirmResponse = false;
    const denied = await automation.act(formId, { name: 'Purge Cache', action: 'click', duration: 0 });
    assert.equal(denied.ok, false);
    assert.equal(denied.error.code, 'user-cancelled');
    assert.equal(dangerClicks, 0);

    // 验证坐标点击命中 dangerBtn 内部 <span> 时依然强制拦截
    doc.elementsFromPoint = () => [dangerSpan, dangerBtn, formEl];
    const deniedCoord = await automation.act(formId, { action: 'click', x: 50, y: 50, duration: 0 });
    assert.equal(deniedCoord.ok, false);
    assert.equal(deniedCoord.error.code, 'user-cancelled');
    assert.equal(dangerClicks, 0);

    // 确认放行并验证 notices 捕获到点击后产生的 alert
    confirmResponse = true;
    const approved = await automation.act(formId, { name: 'Purge Cache', action: 'click', duration: 0 });
    assert.equal(approved.ok, true);
    assert.equal(approved.data.confirmed, true);
    assert.equal(dangerClicks, 1);
    assert.deepEqual(plain(approved.data.notices), [
        { kind: 'alert', type: 'primary', message: 'Cache purged successfully' },
    ]);
}

// =========================================================================
// --- 测试 5：模态子窗体自动穿透（isMask=true 时定位至顶层模态窗） ---
// =========================================================================
{
    let modalOkClicks = 0;
    const modalBtn = doc.createElement('button');
    modalBtn.textContent = 'Confirm Dialog';
    modalBtn.addEventListener('click', () => { ++modalOkClicks; });
    modalEl.appendChild(modalBtn);
    wrapEl.appendChild(modalEl);

    taskStore[taskId].forms[modalFormId] = {
        closed: false,
        vapp: { _container: modalEl },
        vroot: modalVroot,
    };
    mainVroot.isMask = true;

    const snapModal = automation.snapshot(formId);
    assert.equal(snapModal.ok, true);
    assert.equal(snapModal.data.formId, modalFormId);
    assert.ok(snapModal.data.nodes.some(n => n.name === 'Confirm Dialog'));

    const clickModal = await automation.act(formId, { name: 'Confirm Dialog', action: 'click', duration: 0 });
    assert.equal(clickModal.ok, true);
    assert.equal(modalOkClicks, 1);

    mainVroot.isMask = false;
    delete taskStore[taskId].forms[modalFormId];
}

// =========================================================================
// --- 测试 6：clickgo.ui.* 保留命令挂载、禁止业务抢注与 clearOwner 清理 ---
// =========================================================================
{
    assert.equal(typeof semanticHandler, 'function');
    assert.equal(command.register(taskId, {
        name: 'clickgo.ui.hijack',
        description: 'must fail',
        execute: () => command.success(),
    }), false, 'business code must not register reserved clickgo.ui.* prefix');

    semanticHandler(taskId);
    const bridge = command.createPageBridge();
    const names = bridge.list(taskId).map(c => c.name);
    for (const expected of [
        'clickgo.ui.start',
        'clickgo.ui.snapshot',
        'clickgo.ui.act',
        'clickgo.ui.capture',
        'clickgo.ui.stop',
    ]) {
        assert.ok(names.includes(expected), `missing exposed command ${expected}`);
    }

    const mcpSnap = await bridge.execute(taskId, 'clickgo.ui.snapshot', {});
    assert.equal(mcpSnap.ok, true);
    assert.ok(typeof mcpSnap.data.tree === 'string' && mcpSnap.data.tree.includes('Keyword Search'));

    const mcpBatch = await bridge.execute(taskId, 'clickgo.ui.act', {
        steps: [
            { name: 'Keyword Search', action: 'type', text: 'via-mcp' },
            { name: 'Custom HTML Action', action: 'click' },
        ],
    });
    assert.equal(mcpBatch.ok, true);
    assert.equal(mcpBatch.data.done, true);
    assert.equal(kwInput.value, 'via-mcp');

    await bridge.execute(taskId, 'clickgo.ui.stop', {});
    assert.equal(automation.isActive(formId), false);

    automation.start(formId);
    assert.equal(automation.isActive(formId), true);
    command.clearOwner(taskId);
    assert.equal(automation.isActive(formId), false);
    assert.equal(bridge.list(taskId).length, 0);
}

// =========================================================================
// --- 测试 7：复合 combobox（内嵌 input）不重复导出无名 textbox，且支持单控件宿主 aria-label 继承 ---
// =========================================================================
{
    const areaField = doc.createElement('div');
    areaField.className = 'app-form-field';
    areaField.innerHTML = `
        <label>Area:</label>
        <div class="greatselect_wrap">
            <div class="greatselect_content" role="combobox">
                <div class="levelselect_label">China</div>
                <div class="text_wrap">
                    <div class="text_single">
                        <input type="text" placeholder="Select area" />
                    </div>
                </div>
            </div>
        </div>
    `;
    formEl.appendChild(areaField);

    const phoneField = doc.createElement('div');
    phoneField.className = 'app-form-field';
    phoneField.innerHTML = `
        <label>Phone:</label>
        <div class="app-form-grid">
            <div class="text_wrap" aria-label="Phone">
                <div class="text_single">
                    <input type="text" aria-required="true" />
                </div>
            </div>
            <div class="text_wrap">
                <div class="text_single">
                    <input type="text" placeholder="Extension" />
                </div>
            </div>
        </div>
    `;
    formEl.appendChild(phoneField);

    const snap7 = automation.snapshot(formId);
    assert.equal(snap7.ok, true);
    const areaNode = snap7.data.nodes.find(n => n.role === 'combobox' && n.name === 'Area');
    assert.ok(areaNode, 'composite combobox should resolve sibling label "Area"');
    assert.equal(areaNode.value, 'China');
    assert.equal(areaNode.placeholder, 'Select area');

    // 内嵌 input 不得重复导出为独立 textbox
    const phantomTextboxes = snap7.data.nodes.filter(n => n.role === 'textbox' && (n.name === 'textbox' || n.name === 'Select area' || n.name === 'Area'));
    assert.equal(phantomTextboxes.length, 0, 'embedded combobox input must not emit a duplicate textbox node');

    // 同组多输入框中带宿主 aria-label 的输入框正确继承名称
    const phoneNode = snap7.data.nodes.find(n => n.role === 'textbox' && n.name === 'Phone');
    assert.ok(phoneNode, 'host wrapper aria-label should be inherited by inner input');
    assert.equal(phoneNode.required, true);
    const extNode = snap7.data.nodes.find(n => n.role === 'textbox' && n.name === 'Extension');
    assert.ok(extNode, 'sibling input should still derive name from placeholder');

    // 对复合 combobox 执行 type 时直接写入内嵌 input，并在下一次快照反映组合值
    const typedArea = await automation.act(formId, {
        ref: areaNode.ref,
        action: 'type',
        text: 'Shaanxi',
        duration: 0,
    });
    assert.equal(typedArea.ok, true);
    const snap7After = automation.snapshot(formId);
    const areaAfter = snap7After.data.nodes.find(n => n.role === 'combobox' && n.name === 'Area');
    assert.equal(areaAfter.value, 'China / Shaanxi');

    areaField.remove();
    phoneField.remove();
}

// =========================================================================
// --- 测试 8：持久虚拟鼠标会话跨多步操作保持停留，且每步结束后自动清理临时高亮与动作标签 ---
// =========================================================================
{
    const session = automation.start(formId, { label: 'AI Assistant', idleTimeout: 60000 });
    assert.ok(session);
    assert.equal(automation.isActive(formId), true);
    assert.equal(autoOverlay.getOverlaySnapshot().visible, true);

    const step1 = await session.act({ name: 'Keyword Search', action: 'type', text: 'persistent', duration: 0 });
    assert.equal(step1.ok, true);
    // 单步完成后：虚拟鼠标仍保持可见停留，但临时目标高亮框与动作气泡已清理
    const overlayAfterStep1 = autoOverlay.getOverlaySnapshot();
    assert.equal(overlayAfterStep1.visible, true, 'cursor must remain visible across multi-step AI actions');
    assert.equal(overlayAfterStep1.highlight, null, 'temporary target highlight should clear after step finishes');
    assert.equal(overlayAfterStep1.label, '', 'temporary action badge should clear after step finishes');

    // 中间读取快照保活而不隐藏指针
    const midSnap = session.snapshot();
    assert.equal(midSnap.ok, true);
    assert.equal(autoOverlay.getOverlaySnapshot().visible, true);

    // 显式结束会话后虚拟鼠标才收起
    session.stop();
    assert.equal(automation.isActive(formId), false);
    assert.equal(autoOverlay.getOverlaySnapshot().visible, false);
}

// =========================================================================
// --- 测试 9：captureForm 必须内联 SVGElement 尺寸/绘制样式并同步 select/checkbox/忽略区 ---
// =========================================================================
{
    let capturedSvgXml = '';
    const prevImage = globalThis.Image;
    const prevCreateElement = doc.createElement.bind(doc);

    globalThis.Image = class MockImage {
        set src(val) {
            const prefix = 'data:image/svg+xml;charset=utf-8,';
            capturedSvgXml = val.startsWith(prefix) ? decodeURIComponent(val.slice(prefix.length)) : val;
            queueMicrotask(() => {
                if (typeof this.onload === 'function') {
                    this.onload();
                }
            });
        }
    };
    doc.createElement = (tag, opts) => {
        const el = prevCreateElement(tag, opts);
        if (String(tag).toLowerCase() === 'canvas') {
            el.getContext = () => ({
                scale: () => {},
                drawImage: () => {},
            });
            el.toDataURL = () => 'data:image/png;base64,MOCK';
            el.toBlob = (cb) => cb(new Blob(['png'], { type: 'image/png' }));
        }
        return el;
    };

    const autoCapture = await loadTs('../../lib/automation/capture.ts', {
        '../command': command,
        './overlay': autoOverlay,
        './snapshot': autoSnapshot,
    });

    const docStyle = doc.createElement('style');
    docStyle.textContent = '.cg-btn::before { border: 1px solid var(--cg); } .cg-slider > input::-webkit-slider-thumb { border: 2px solid var(--cg); }';
    doc.head.appendChild(docStyle);
    wrapEl.className = 'task-scope-test';
    wrapEl.style.setProperty('--cg', 'oklch(0.65 0.2 35)');

    const svgWrap = doc.createElement('div');
    const svgNs = 'http://www.w3.org/2000/svg';
    const navIcon = doc.createElementNS(svgNs, 'svg');
    navIcon.setAttribute('viewBox', '0 0 24 24');
    navIcon.style.width = '18px';
    navIcon.style.height = '18px';
    navIcon.style.flexShrink = '0';
    navIcon.getBoundingClientRect = () => ({ left: 0, top: 0, width: 18, height: 18, right: 18, bottom: 18 });
    const navPath = doc.createElementNS(svgNs, 'path');
    navPath.setAttribute('d', 'M4 4h16v16H4z');
    navPath.style.fill = 'none';
    navPath.style.stroke = 'rgb(34, 34, 34)';
    navPath.style.strokeWidth = '2px';
    navIcon.appendChild(navPath);

    const ignoredBar = doc.createElement('div');
    ignoredBar.setAttribute('data-cg-automation-ignore', '');
    ignoredBar.setAttribute('data-test-ignored-flow', '1');
    ignoredBar.getBoundingClientRect = () => ({ left: 0, top: 0, width: 980, height: 48, right: 980, bottom: 48 });
    ignoredBar.textContent = 'SENSITIVE_TOOLBAR_TEXT';

    const ignoredOverlay = doc.createElement('div');
    ignoredOverlay.setAttribute('data-cg-automation-ignore', '');
    ignoredOverlay.setAttribute('data-test-ignored-overlay', '1');
    ignoredOverlay.style.position = 'fixed';
    ignoredOverlay.textContent = 'FLOATING_OVERLAY';

    const sliderBox = doc.createElement('div');
    sliderBox.className = 'cg-slider';
    const rangeInput = doc.createElement('input');
    rangeInput.type = 'range';
    rangeInput.style.setProperty('--slider-progress', '30%');
    sliderBox.appendChild(rangeInput);

    const sel = doc.createElement('select');
    const optA = doc.createElement('option');
    optA.value = 'a';
    optA.textContent = 'Alpha';
    const optB = doc.createElement('option');
    optB.value = 'b';
    optB.textContent = 'Beta';
    sel.append(optA, optB);
    sel.value = 'b';

    svgWrap.append(navIcon, ignoredBar, ignoredOverlay, sliderBox, sel);
    formEl.appendChild(svgWrap);

    const cap = await autoCapture.captureForm(formId, { includePointer: false });
    assert.equal(cap.ok, true);
    assert.ok(capturedSvgXml.includes('width="18"'), 'root <svg> must lock computed width attribute');
    assert.ok(capturedSvgXml.includes('height="18"'), 'root <svg> must lock computed height attribute');
    assert.ok(capturedSvgXml.includes('flex-shrink:0'), 'root <svg> must preserve flex-shrink');
    assert.ok(capturedSvgXml.includes('stroke:rgb(34, 34, 34)'), 'inner SVG <path> must inline computed stroke');
    assert.ok(capturedSvgXml.includes('stroke-width:2px'), 'inner SVG <path> must inline computed stroke-width');
    assert.ok(capturedSvgXml.includes('data-test-ignored-flow="1"'), 'in-flow ignored container must stay as spacer');
    assert.ok(capturedSvgXml.includes('height:48px!important'), 'in-flow ignored spacer must preserve its height');
    assert.ok(capturedSvgXml.includes('visibility:hidden!important'), 'in-flow ignored spacer must be hidden');
    assert.ok(!capturedSvgXml.includes('SENSITIVE_TOOLBAR_TEXT'), 'in-flow ignored content must be stripped');
    assert.ok(!capturedSvgXml.includes('data-test-ignored-overlay'), 'fixed ignored overlay must be removed');
    assert.ok(capturedSvgXml.includes('value="b" selected="selected"'), '<select> selected option must be preserved');
    assert.ok(!capturedSvgXml.includes('top-secret-password'), 'password value must remain masked');
    assert.ok(capturedSvgXml.includes('.cg-btn::before'), 'document stylesheet pseudo-element rules must be embedded');
    assert.ok(capturedSvgXml.includes('::-webkit-slider-thumb'), 'slider thumb pseudo-element rules must be embedded');
    assert.ok(capturedSvgXml.includes('class="task-scope-test"'), 'ancestor scope class must be preserved');
    assert.ok(capturedSvgXml.includes('--cg:oklch(0.65 0.2 35)'), 'ancestor CSS custom properties must be preserved');
    assert.ok(capturedSvgXml.includes('--slider-progress:30%'), 'element inline CSS custom properties must be preserved');

    svgWrap.remove();
    docStyle.remove();
    wrapEl.className = '';
    wrapEl.style.removeProperty('--cg');
    doc.createElement = prevCreateElement;
    globalThis.Image = prevImage;
}

console.log('automation tests passed');
