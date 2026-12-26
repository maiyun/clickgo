import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFile } from 'node:fs/promises';
import ts from 'typescript';
import { JSDOM } from 'jsdom';

const dom = new JSDOM('<!doctype html><body><div id="cg-wrap"></div></body>');
const { window: win } = dom;
const doc = win.document;

/** --- 运行真实 TS 源码，隔离测试依赖 --- */
async function loadTs(relPath, modules, extra = {}) {
    const source = await readFile(new URL(relPath, import.meta.url), 'utf8');
    const scope = {
        exports: {},
        require: (name) => {
            if (!(name in modules)) {
                throw new Error(`Unexpected require: ${name} in ${relPath}`);
            }
            return modules[name];
        },
        AbortController,
        Blob,
        CustomEvent: win.CustomEvent,
        Event: win.Event,
        InputEvent: win.InputEvent ?? win.Event,
        KeyboardEvent: win.KeyboardEvent,
        HTMLElement: win.HTMLElement,
        HTMLInputElement: win.HTMLInputElement,
        HTMLTextAreaElement: win.HTMLTextAreaElement,
        HTMLCanvasElement: win.HTMLCanvasElement,
        HTMLImageElement: win.HTMLImageElement,
        XMLSerializer: win.XMLSerializer,
        crypto: globalThis.crypto,
        window: win,
        document: doc,
        getComputedStyle: win.getComputedStyle.bind(win),
        setTimeout,
        clearTimeout,
        console,
        ...extra,
    };
    vm.runInNewContext(ts.transpileModule(source, {
        compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
    }).outputText, scope);
    return scope.exports;
}

const tasks = {};
const activePanels = {};
const panelRoots = {};
const controlMap = new WeakMap();
let semanticHandler = null;
let focusFormId = null;

const toolHelper = await loadTs('../../lib/tool/helper.ts', {});
const tool = {
    logicalOr: (a, b) => (a ? a : b),
    clone: (v) => (v === undefined ? undefined : structuredClone(v)),
    escapeHTML: (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'),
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

const taskRuntime = {
    getOrigin: (id) => tasks[id],
    checkPermission: async () => [true],
    getList: () => Object.values(tasks).map(t => ({ id: t.id, name: t.app.config.name })),
    createTimer: () => 1,
    removeTimer: () => {},
};
const fileStore = await loadTs('../../lib/command/file.ts', {
    '../task': taskRuntime,
    '../tool': tool,
});
const coreRuntime = {
    config: { locale: 'en' },
    trigger: async () => {},
};
const nativeRuntime = {
    getMcpInfo: async () => null,
    getCommandEntry: async () => null,
};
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

const formWindow = {
    getActivePanelRoots: (fid) => panelRoots[fid] ?? [],
};
const formRuntime = {
    getTaskId: (fid) => {
        for (const tid in tasks) {
            if (tasks[tid].forms[fid]) {
                return tid;
            }
        }
        return '';
    },
    getFocus: () => focusFormId,
    getActivePanel: (fid) => activePanels[fid] ?? [],
};
const confirmWrap = doc.createElement('div');
confirmWrap.id = 'cg-confirm';
confirmWrap.style.display = 'none';
confirmWrap.innerHTML = '<div class="cg-confirm-box">' +
    '<div id="cg-confirm-title"></div>' +
    '<div id="cg-confirm-content"></div>' +
    '<div class="cg-confirm-controls">' +
        '<button type="button" id="cg-confirm-cancel" class="cg-confirm-btn cg-cancel"></button>' +
        '<button type="button" id="cg-confirm-ok" class="cg-confirm-btn cg-ok"></button>' +
    '</div>' +
'</div>';
doc.getElementById('cg-wrap').appendChild(confirmWrap);
let confirmResolve = null;
doc.getElementById('cg-confirm-cancel').addEventListener('click', () => {
    confirmWrap.style.display = 'none';
    const r = confirmResolve;
    confirmResolve = null;
    r?.(false);
});
doc.getElementById('cg-confirm-ok').addEventListener('click', () => {
    confirmWrap.style.display = 'none';
    const r = confirmResolve;
    confirmResolve = null;
    r?.(true);
});
const formSystem = {
    elements: {
        wrap: doc.getElementById('cg-wrap'),
        confirm: confirmWrap,
    },
    superConfirm: (current, html, opt = {}) => new Promise((resolve) => {
        if (current !== 'sys_test' || opt.signal?.aborted || confirmResolve) {
            resolve(false);
            return;
        }
        doc.getElementById('cg-confirm-title').textContent = opt.title ?? '';
        doc.getElementById('cg-confirm-content').innerHTML = html;
        confirmWrap.querySelector('.cg-confirm-box').classList.toggle('cg-danger', Boolean(opt.danger));
        confirmWrap.style.display = 'flex';
        confirmResolve = resolve;
        opt.signal?.addEventListener('abort', () => {
            if (confirmResolve === resolve) {
                confirmResolve = null;
                confirmWrap.style.display = 'none';
                resolve(false);
            }
        }, { once: true });
    }),
};
const controlRuntime = {
    getControlInstance: (el) => controlMap.get(el) ?? null,
    setSemanticMountHandler: (fn) => { semanticHandler = fn; },
};

const autoLocale = await loadTs('../../lib/automation/locale.ts', {
    '../core': coreRuntime,
    '../task': taskRuntime,
    '../tool': tool,
});
const autoOverlay = await loadTs('../../lib/automation/overlay.ts', {
    '../form/system': formSystem,
    './locale': autoLocale,
});
const formState = await loadTs('../../lib/form/state.ts', {});
const autoSnapshot = await loadTs('../../lib/automation/snapshot.ts', {
    '../command': command,
    '../control': controlRuntime,
    '../form': formRuntime,
    '../form/window': formWindow,
    '../form/state': formState,
    '../form/system': formSystem,
    '../task': taskRuntime,
});
const popupCalls = { 'shown': [], 'hidden': 0 };
const formPopup = {
    showPop: (el, pop, dir, opt) => {
        popupCalls.shown.push({ el, pop, dir, opt });
        if (pop) {
            pop.setAttribute('data-cg-open', '');
        }
    },
    hidePop: () => {
        ++popupCalls.hidden;
        for (const call of popupCalls.shown) {
            call.pop?.removeAttribute('data-cg-open');
        }
    },
};
const autoActions = await loadTs('../../lib/automation/actions.ts', {
    '../command': command,
    '../form/popup': formPopup,
    '../form/state': formState,
    '../form/system': formSystem,
    '../tool': tool,
    './locale': autoLocale,
    './overlay': autoOverlay,
    './snapshot': autoSnapshot,
});
const autoCapture = await loadTs('../../lib/automation/capture.ts', {
    '../command': command,
    './overlay': autoOverlay,
    './snapshot': autoSnapshot,
});
const automation = await loadTs('../../lib/automation.ts', {
    './command': command,
    './control': controlRuntime,
    './core': coreRuntime,
    './automation/actions': autoActions,
    './automation/capture': autoCapture,
    './automation/overlay': autoOverlay,
    './automation/snapshot': autoSnapshot,
});

automation.initSysId('sys_test');

// --- 构造带 Form + 嵌套 Panel（1 活动 + 1 隐藏缓存）的真实 DOM 场景 ---
const formEl = doc.createElement('div');
formEl.className = 'cg-form-wrap';
doc.getElementById('cg-wrap').appendChild(formEl);

// 1. 普通语义文本框
const textEl = doc.createElement('div');
textEl.setAttribute('data-cg-control', 'text');
textEl.setAttribute('ai-name', 'Keyword Search');
const nativeInput = doc.createElement('input');
textEl.appendChild(nativeInput);
const textCtrl = {
    controlName: 'text',
    props: { type: 'text', placeholder: 'Enter keyword', disabled: false, readonly: false },
    value: '',
    propBoolean: (k) => Boolean(textCtrl.props[k]),
    emitted: [],
    emit: (ev, val) => { textCtrl.emitted.push([ev, val]); },
};
nativeInput.addEventListener('input', () => {
    textCtrl.value = nativeInput.value;
    textCtrl.emit('update:modelValue', textCtrl.value);
});
controlMap.set(textEl, textCtrl);
formEl.appendChild(textEl);

// 2. 密码文本框（必须自动脱敏）
const pwdEl = doc.createElement('div');
pwdEl.setAttribute('data-cg-control', 'text');
pwdEl.setAttribute('ai-name', 'Secret Token');
const pwdInput = doc.createElement('input');
pwdInput.type = 'password';
pwdInput.value = 'top-secret-password';
pwdEl.appendChild(pwdInput);
const pwdCtrl = {
    controlName: 'text',
    props: { type: 'password', disabled: false, readonly: false },
    value: 'top-secret-password',
    propBoolean: (k) => Boolean(pwdCtrl.props[k]),
};
controlMap.set(pwdEl, pwdCtrl);
formEl.appendChild(pwdEl);

// 3. Select 下拉控件
const selectEl = doc.createElement('div');
selectEl.setAttribute('data-cg-control', 'select');
selectEl.setAttribute('ai-name', 'Region Filter');
const selectCtrl = {
    controlName: 'select',
    props: {
        multi: false,
        search: true,
        remote: false,
        disabled: false,
        data: [
            { value: 'cn', label: 'China Mainland' },
            { value: 'as', label: 'Asia-Pacific' },
        ],
        map: {},
    },
    value: ['cn'],
    label: ['China Mainland'],
    listValue: ['cn'],
    listLabel: ['China Mainland'],
    propBoolean: (k) => Boolean(selectCtrl.props[k]),
    emitted: [],
    emit: (ev, val) => { selectCtrl.emitted.push([ev, val]); },
    updateValue: () => { selectCtrl.emit('update:modelValue', [...selectCtrl.value]); },
};
controlMap.set(selectEl, selectCtrl);
formEl.appendChild(selectEl);

// 4. Switch 开关
const switchEl = doc.createElement('div');
switchEl.setAttribute('data-cg-control', 'switch');
switchEl.setAttribute('ai-name', 'Auto Sync');
const switchCtrl = {
    controlName: 'switch',
    props: { disabled: false, modelValue: false },
    mapComp: { true: true, false: false },
    value: false,
    propBoolean: (k) => Boolean(switchCtrl.props[k]),
    click: () => { switchCtrl.value = !switchCtrl.value; },
};
controlMap.set(switchEl, switchCtrl);
formEl.appendChild(switchEl);

// 5. 未标注语义的普通按钮（不应出现在快照中）
const hiddenBtn = doc.createElement('div');
hiddenBtn.setAttribute('data-cg-control', 'button');
hiddenBtn.textContent = 'Internal Unlabeled Button';
formEl.appendChild(hiddenBtn);

// 6. 高危按钮（ai-danger 硬拦截）
let dangerClicked = 0;
const dangerBtn = doc.createElement('div');
dangerBtn.setAttribute('data-cg-control', 'button');
dangerBtn.setAttribute('ai-name', 'Purge Cache');
dangerBtn.setAttribute('ai-danger', 'Purge all cached records?');
dangerBtn.textContent = 'Purge Cache';
dangerBtn.addEventListener('click', () => { ++dangerClicked; });
const dangerCtrl = {
    controlName: 'button',
    props: { disabled: false },
    isDisabled: false,
    propBoolean: () => false,
};
controlMap.set(dangerBtn, dangerCtrl);
formEl.appendChild(dangerBtn);

// 7. 嵌套 Panel：活动 panel_1 + 隐藏缓存 panel_2
const panelWrap = doc.createElement('div');
const panel1El = doc.createElement('div');
panel1El.setAttribute('data-panel-id', 'p_active');
const p1Btn = doc.createElement('div');
p1Btn.setAttribute('data-cg-control', 'button');
p1Btn.setAttribute('ai-name', 'Panel Action');
p1Btn.textContent = 'Run Panel Action';
let p1Clicked = 0;
p1Btn.addEventListener('tap', () => { ++p1Clicked; });
panel1El.appendChild(p1Btn);

const panel2El = doc.createElement('div');
panel2El.setAttribute('data-panel-id', 'p_cached');
panel2El.style.display = 'none';
const p2Btn = doc.createElement('div');
p2Btn.setAttribute('data-cg-control', 'button');
p2Btn.setAttribute('ai-name', 'Hidden Panel Action');
panel2El.appendChild(p2Btn);

panelWrap.appendChild(panel1El);
panelWrap.appendChild(panel2El);
formEl.appendChild(panelWrap);

const taskId = 'task_auto_1';
const formId = 'form_auto_1';
focusFormId = formId;
activePanels[formId] = ['p_active'];
panelRoots[formId] = [{ panelId: 'p_active', path: 'panels/overview', qs: { dc: 'cn' } }];
tasks[taskId] = {
    id: taskId,
    ending: false,
    app: { config: { name: 'Automation Demo' } },
    locale: { lang: 'en' },
    timers: {},
    forms: {
        [formId]: {
            closed: false,
            vapp: { _container: formEl },
            vroot: { title: 'Demo Form', formHash: 'overview?dc=cn', isMask: false },
        },
    },
};

/** --- 归一化跨 VM Realm 对象原型供 strict deepEqual 比较 --- */
const plain = (v) => JSON.parse(JSON.stringify(v));

// --- 测试 1：语义快照过滤未标注控件、密码自动脱敏、穿透活动 Panel 并排除隐藏缓存 Panel ---
const snap1 = automation.snapshot(formId);
assert.equal(snap1.ok, true);
assert.equal(snap1.data.title, 'Demo Form');
assert.equal(snap1.data.panels.length, 1);
assert.equal(snap1.data.panels[0].panelId, 'p_active');
assert.deepEqual(plain(snap1.data.panels[0].qs), { dc: 'cn' });
const nodeNames = snap1.data.nodes.map(n => n.name);
assert.deepEqual(plain(nodeNames), ['Keyword Search', 'Secret Token', 'Region Filter', 'Auto Sync', 'Purge Cache', 'Panel Action']);
const secretNode = snap1.data.nodes.find(n => n.name === 'Secret Token');
assert.equal(secretNode.value, '***', 'password control must be masked');
const panelNode = snap1.data.nodes.find(n => n.name === 'Panel Action');
assert.equal(panelNode.panelId, 'p_active');
assert.equal(panelNode.panelPath, 'panels/overview');

// --- 测试 2：方式 A 语义控件挂载自动向 clickgo.command 暴露 clickgo.ui.* 且禁止业务抢注保留前缀 ---
assert.equal(typeof semanticHandler, 'function');
semanticHandler(taskId);
assert.equal(command.register(taskId, {
    name: 'clickgo.ui.hijack',
    description: 'Should fail',
    inputSchema: { type: 'object', properties: {} },
    execute: () => command.success({}),
}), false, 'business code must not register reserved clickgo.ui.* prefix');

const pageBridge = command.createPageBridge();
const exposedNames = pageBridge.list(taskId).map(c => c.name);
assert.deepEqual(plain(exposedNames), [
    'clickgo.ui.start',
    'clickgo.ui.snapshot',
    'clickgo.ui.act',
    'clickgo.ui.capture',
    'clickgo.ui.stop',
]);

// --- 测试 3：业务命令不会与 UI 保留命令混淆，snapshot.commands 仅列公开业务命令 ---
assert.equal(command.register(taskId, {
    name: 'export.report',
    description: 'Export CSV',
    exposed: true,
    inputSchema: { type: 'object', properties: {} },
    execute: () => command.success({ exported: true }),
}), true);
const snapWithCmd = automation.snapshot(formId);
assert.deepEqual(plain(snapWithCmd.data.commands), ['export.report']);

// --- 测试 4：直接脚本执行 input / select / toggle / click（穿透活动 Panel） ---
const actInput = await automation.act(formId, { name: 'Keyword Search', action: 'input', value: 'edge-gw', duration: 0 });
assert.equal(actInput.ok, true);
assert.equal(textCtrl.value, 'edge-gw');

const actSelect = await automation.act(formId, { name: 'Region Filter', action: 'select', label: 'Asia-Pacific', duration: 0 });
assert.equal(actSelect.ok, true);
assert.deepEqual(plain(selectCtrl.value), ['as']);
assert.equal(actSelect.data.label, 'Asia-Pacific');

const actToggle = await automation.act(formId, { name: 'Auto Sync', action: 'toggle', value: true, duration: 0 });
assert.equal(actToggle.ok, true);
assert.equal(switchCtrl.value, true);

const actPanelClick = await automation.act(formId, { ref: panelNode.ref, action: 'click', duration: 0 });
assert.equal(actPanelClick.ok, true);
assert.equal(p1Clicked, 1);

// --- 测试 5：陈旧引用校验（Panel 切换后旧 ref 被拒绝返回 stale-ref） ---
panel1El.style.display = 'none';
activePanels[formId] = ['p_cached'];
const staleRes = await automation.act(formId, { ref: panelNode.ref, action: 'click', duration: 0 });
assert.equal(staleRes.ok, false);
assert.equal(staleRes.error.code, 'stale-ref');

// --- 测试 6：高危操作复用 #cg-confirm (superConfirm) 程序硬拦截（点取消不执行；点确认才执行） ---
const cancelPromise = automation.act(formId, { name: 'Purge Cache', action: 'click', duration: 0 });
await new Promise(r => setTimeout(r, 10));
const cancelBtn = doc.getElementById('cg-confirm-cancel');
assert.equal(confirmWrap.style.display, 'flex', 'superConfirm #cg-confirm must open');
assert.ok(confirmWrap.querySelector('.cg-confirm-box').classList.contains('cg-danger'));
cancelBtn.click();
const cancelRes = await cancelPromise;
assert.equal(cancelRes.ok, false);
assert.equal(cancelRes.error.code, 'user-cancelled');
assert.equal(dangerClicked, 0, 'cancelled high-risk action must never execute');

const confirmPromise = automation.act(formId, { name: 'Purge Cache', action: 'click', duration: 0 });
await new Promise(r => setTimeout(r, 10));
const okBtn = doc.getElementById('cg-confirm-ok');
assert.equal(confirmWrap.style.display, 'flex', 'superConfirm #cg-confirm must open again');
okBtn.click();
const confirmRes = await confirmPromise;
assert.equal(confirmRes.ok, true);
assert.equal(confirmRes.data.confirmed, true);
assert.equal(dangerClicked, 1, 'confirmed high-risk action must execute once');

// --- 测试 7：通过 MCP / window.clickgo.command 端到端走完整会话（start -> act -> stop + Esc 接管） ---
const mcpStart = await pageBridge.execute(taskId, 'clickgo.ui.start', { label: 'MCP Agent' });
assert.equal(mcpStart.ok, true);
assert.equal(automation.isActive(formId), true);
const mcpSnap = await pageBridge.execute(taskId, 'clickgo.ui.snapshot', {});
assert.equal(mcpSnap.ok, true);
assert.ok(mcpSnap.data.nodes.some(n => n.name === 'Keyword Search'));
// 模拟用户按 Esc 一键接管
win.dispatchEvent(new win.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
assert.equal(automation.isActive(formId), false, 'pressing Escape must stop the automation session');

// --- 测试 8：run() 托管执行结束后自动隐藏虚拟指针 ---
let insideActive = false;
const runRes = await automation.run(formId, async (session) => {
    insideActive = session.isActive();
    const r = await session.act({ name: 'Auto Sync', action: 'toggle', value: false, duration: 0 });
    return r.ok;
}, { label: 'Run Test' });
assert.equal(runRes.ok, true);
assert.equal(runRes.data, true);
assert.equal(insideActive, true);
assert.equal(automation.isActive(formId), false);

// --- 测试 8b：一次性顺序批量指令 act([...]) & MCP clickgo.ui.act(steps) 遇高危取消立即中止后续步骤 ---
const batchCancelPromise = automation.act(formId, [
    { name: 'Keyword Search', action: 'input', value: 'batch-1', duration: 0 },
    { name: 'Purge Cache', action: 'click', duration: 0 },
    { name: 'Keyword Search', action: 'input', value: 'should-not-run', duration: 0 },
]);
await new Promise(r => setTimeout(r, 10));
doc.getElementById('cg-confirm-cancel').click();
const batchCancelRes = await batchCancelPromise;
assert.equal(batchCancelRes.ok, true);
assert.equal(batchCancelRes.data.done, false);
assert.equal(batchCancelRes.data.completed, 1);
assert.equal(batchCancelRes.data.stoppedAt.index, 1);
assert.equal(batchCancelRes.data.stoppedAt.code, 'user-cancelled');
assert.equal(textCtrl.value, 'batch-1', 'step after cancelled high-risk action must not execute');

const mcpBatch = await pageBridge.execute(taskId, 'clickgo.ui.act', {
    steps: [
        { name: 'Keyword Search', action: 'input', value: 'mcp-batch-ok' },
        { name: 'Region Filter', action: 'select', value: 'cn' },
        { name: 'Auto Sync', action: 'toggle', value: true },
    ],
});
assert.equal(mcpBatch.ok, true);
assert.equal(mcpBatch.data.done, true);
assert.equal(mcpBatch.data.completed, 3);
assert.equal(textCtrl.value, 'mcp-batch-ok');
assert.deepEqual(plain(selectCtrl.value), ['cn']);
assert.equal(switchCtrl.value, true);
await pageBridge.execute(taskId, 'clickgo.ui.stop', {});
assert.equal(automation.isActive(formId), false);

// --- 测试 8c：Nav 与嵌套折叠 Nav-item（快照自动含折叠子树，act 传单值自动先展开父分组再点子项） ---
const navEl = doc.createElement('div');
navEl.setAttribute('data-cg-control', 'nav');
navEl.setAttribute('ai-name', 'Main Nav');
const navCtrl = {
    controlName: 'nav',
    props: { modelValue: 'index' },
    selected: 'index',
    layer: false,
    showData: true,
    propBoolean: () => false,
    select: (name) => { navCtrl.selected = name; },
};
controlMap.set(navEl, navCtrl);

const navGroupEl = doc.createElement('div');
navGroupEl.setAttribute('data-cg-control', 'nav-item');
navGroupEl.setAttribute('ai-name', 'AI Menu Group');
const navGroupHeader = doc.createElement('div');
navGroupHeader.textContent = 'AI';
const navGroupMenu = doc.createElement('div');
navGroupEl.appendChild(navGroupHeader);
navGroupEl.appendChild(navGroupMenu);
let navGroupClicks = 0;
const navGroupCtrl = {
    controlName: 'nav-item',
    props: { label: 'AI', name: '' },
    hasChild: true,
    showData: false,
    overName: 'AI',
    isSelected: false,
    propBoolean: () => false,
    click: () => {
        ++navGroupClicks;
        navGroupCtrl.showData = !navGroupCtrl.showData;
    },
};
controlMap.set(navGroupEl, navGroupCtrl);

const navLeafEl = doc.createElement('div');
navLeafEl.setAttribute('data-cg-control', 'nav-item');
navLeafEl.setAttribute('ai-name', 'Wiki Leaf Item');
const navLeafHeader = doc.createElement('div');
navLeafHeader.textContent = 'Knowledge Base';
navLeafEl.appendChild(navLeafHeader);
let navLeafClicks = 0;
const navLeafCtrl = {
    controlName: 'nav-item',
    props: { label: 'Knowledge Base', name: 'aiwikilist' },
    hasChild: false,
    showData: false,
    overName: 'aiwikilist',
    get isSelected() { return navCtrl.selected === 'aiwikilist'; },
    propBoolean: () => false,
    click: () => {
        ++navLeafClicks;
        navCtrl.select('aiwikilist');
    },
};
controlMap.set(navLeafEl, navLeafCtrl);
navGroupMenu.appendChild(navLeafEl);
navEl.appendChild(navGroupEl);
formEl.appendChild(navEl);

const snapNav = automation.snapshot(formId);
const navNode = snapNav.data.nodes.find(n => n.name === 'Main Nav');
assert.ok(navNode, 'Main Nav must appear in snapshot');
assert.deepEqual(plain(navNode.options), [{ value: 'aiwikilist', label: 'AI / Knowledge Base' }]);
assert.equal(
    snapNav.data.nodes.some(n => n.name === 'Wiki Leaf Item'),
    false,
    'collapsed child nav-item must be hidden from direct snapshot nodes'
);

// 只需传 ref + 单值 value（无需 action、无需 label），自动展开折叠父项 AI 并选中子项
const navAct = await automation.act(formId, { ref: navNode.ref, value: 'Knowledge Base', duration: 0 });
assert.equal(navAct.ok, true);
assert.equal(navGroupCtrl.showData, true, 'collapsed parent nav-item must be auto-expanded');
assert.equal(navGroupClicks, 1);
assert.equal(navLeafClicks, 1);
assert.equal(navCtrl.selected, 'aiwikilist');

// 展开后子项独立语义节点可见且可直接点击
const snapNavAfter = automation.snapshot(formId);
const leafNode = snapNavAfter.data.nodes.find(n => n.name === 'Wiki Leaf Item');
assert.ok(leafNode, 'expanded child nav-item must now be visible');
assert.equal(leafNode.checked, true);

// 也可对已展开的分组传分组名将其折叠回去
const navCollapseAct = await automation.act(formId, { ref: navNode.ref, value: 'AI', duration: 0 });
assert.equal(navCollapseAct.ok, true);
assert.equal(navGroupCtrl.showData, false, 'expanded parent nav-item must collapse when clicked via nav');

// --- 测试 8d：超大 Nav（>100 叶子项）自动降级为按层渐进展开，支持展开分组、选中子项与折叠回顶层 ---
const megaNavEl = doc.createElement('div');
megaNavEl.setAttribute('data-cg-control', 'nav');
megaNavEl.setAttribute('ai-name', 'Mega Nav');
const megaNavCtrl = {
    controlName: 'nav',
    props: { modelValue: '' },
    selected: '',
    layer: false,
    showData: true,
    propBoolean: () => false,
    select: (name) => { megaNavCtrl.selected = name; },
};
controlMap.set(megaNavEl, megaNavCtrl);

const megaGroupCtrls = [];
for (let g = 1; g <= 6; ++g) {
    const gEl = doc.createElement('div');
    gEl.setAttribute('data-cg-control', 'nav-item');
    const gHead = doc.createElement('div');
    gHead.textContent = `Group ${g}`;
    const gMenu = doc.createElement('div');
    gEl.appendChild(gHead);
    gEl.appendChild(gMenu);
    const gCtrl = {
        controlName: 'nav-item',
        props: { label: `Group ${g}`, name: '' },
        hasChild: true,
        showData: false,
        overName: '',
        isSelected: false,
        propBoolean: () => false,
        click: () => { gCtrl.showData = !gCtrl.showData; },
    };
    controlMap.set(gEl, gCtrl);
    megaGroupCtrls.push(gCtrl);
    for (let i = 1; i <= 20; ++i) {
        const lEl = doc.createElement('div');
        lEl.setAttribute('data-cg-control', 'nav-item');
        const lHead = doc.createElement('div');
        lHead.textContent = `Item ${g}-${i}`;
        lEl.appendChild(lHead);
        const routeName = `g${g}_item${i}`;
        const lCtrl = {
            controlName: 'nav-item',
            props: { label: `Item ${g}-${i}`, name: routeName },
            hasChild: false,
            showData: false,
            overName: routeName,
            get isSelected() { return megaNavCtrl.selected === routeName; },
            propBoolean: () => false,
            click: () => { megaNavCtrl.select(routeName); },
        };
        controlMap.set(lEl, lCtrl);
        gMenu.appendChild(lEl);
    }
    megaNavEl.appendChild(gEl);
}
formEl.appendChild(megaNavEl);

const snapMega1 = automation.snapshot(formId);
const megaNode1 = snapMega1.data.nodes.find(n => n.name === 'Mega Nav');
assert.ok(megaNode1, 'Mega Nav must appear in snapshot');
assert.equal(megaNode1.options.length, 6, 'mega nav (>100 leaves) must expose top-level groups first');
assert.equal(megaNode1.options[4].value, 'Group 5');
assert.equal(megaNode1.options[4].label, 'Group 5 (collapsed, 20 items)');
assert.match(megaNode1.label, /Progressive tree/i);

// 展开 Group 5（即使直接传快照里的完整 label 也能宽容匹配）
const megaExpand = await automation.act(formId, {
    ref: megaNode1.ref,
    value: 'Group 5 (collapsed, 20 items)',
    duration: 0,
});
assert.equal(megaExpand.ok, true);
assert.equal(megaGroupCtrls[4].showData, true);

const snapMega2 = automation.snapshot(formId);
const megaNode2 = snapMega2.data.nodes.find(n => n.name === 'Mega Nav');
assert.equal(megaNode2.options.length, 26, 'expanded group + its 20 leaves + 5 collapsed groups');
assert.ok(megaNode2.options.some(o => o.value === 'Group 5' && o.label === 'Group 5 (expanded)'));
assert.ok(megaNode2.options.some(o => o.value === 'g5_item18' && o.label === 'Group 5 / Item 5-18'));

// 选中 Group 5 下的第 18 项
const megaPick = await automation.act(formId, { ref: megaNode2.ref, value: 'g5_item18', duration: 0 });
assert.equal(megaPick.ok, true);
assert.equal(megaNavCtrl.selected, 'g5_item18');

// 折叠回 Group 5
const megaFold = await automation.act(formId, { ref: megaNode2.ref, value: 'Group 5', duration: 0 });
assert.equal(megaFold.ok, true);
assert.equal(megaGroupCtrls[4].showData, false);
const snapMega3 = automation.snapshot(formId);
const megaNode3 = snapMega3.data.nodes.find(n => n.name === 'Mega Nav');
assert.equal(megaNode3.options.length, 6, 'collapsing group restores top-level list');

// --- 测试 8b：ai-danger 内联确认处理器（路由至 <chat> 卡片、不弹全屏遮罩；返回 null 回退 superConfirm；异常 fail-closed） ---
let inlineConfirmCalls = 0;
let lastInlineReq = null;
const disposeInline = automation.setDangerConfirmHandler(async (req) => {
    ++inlineConfirmCalls;
    lastInlineReq = req;
    assert.equal(confirmWrap.style.display, 'none', 'inline confirm must not open global fullscreen superConfirm');
    return true;
}, formId);
const inlineApprove = await automation.act(formId, {
    name: 'Purge Cache',
    action: 'click',
    reason: 'Clear stale CDN edges',
    duration: 0,
});
assert.equal(inlineApprove.ok, true);
assert.equal(inlineApprove.data.confirmed, true);
assert.equal(inlineConfirmCalls, 1);
assert.equal(lastInlineReq.node.name, 'Purge Cache');
assert.equal(lastInlineReq.reason, 'Clear stale CDN edges');

// 处理器返回 false 直接拒绝，不弹 superConfirm
automation.setDangerConfirmHandler(() => false, formId);
const inlineReject = await automation.act(formId, { name: 'Purge Cache', action: 'click', duration: 0 });
assert.equal(inlineReject.ok, false);
assert.equal(inlineReject.error.code, 'user-cancelled');
assert.equal(confirmWrap.style.display, 'none');

// 处理器抛异常 fail-closed 拒绝执行
automation.setDangerConfirmHandler(() => {
    throw new Error('handler crashed');
}, formId);
const inlineCrash = await automation.act(formId, { name: 'Purge Cache', action: 'click', duration: 0 });
assert.equal(inlineCrash.ok, false);
assert.equal(inlineCrash.error.code, 'user-cancelled');

// 处理器返回 null 时自动回退框架默认 superConfirm
automation.setDangerConfirmHandler(() => null, formId);
const fallbackPromise = automation.act(formId, { name: 'Purge Cache', action: 'click', duration: 0 });
await new Promise(r => setTimeout(r, 10));
assert.equal(confirmWrap.style.display, 'flex', 'returning null falls back to superConfirm');
doc.getElementById('cg-confirm-cancel').click();
const fallbackRes = await fallbackPromise;
assert.equal(fallbackRes.ok, false);
disposeInline();
automation.setDangerConfirmHandler(null, formId);

// --- 测试 8e：link / button #pop 弹出菜单（支持 teleport 至窗体外浮层、子菜单展开、高危菜单项确认与取消关闭） ---
const systemPopHost = doc.createElement('div');
doc.getElementById('cg-wrap').appendChild(systemPopHost);

const moreLinkEl = doc.createElement('div');
moreLinkEl.setAttribute('data-cg-control', 'link');
moreLinkEl.setAttribute('ai-name', 'More Actions Alice');
moreLinkEl.textContent = 'More';
const morePopEl = doc.createElement('div');
morePopEl.setAttribute('data-cg-pop', '');
systemPopHost.appendChild(morePopEl);

// 菜单项 1：普通操作
let resetPwdClicks = 0;
const itemPwdEl = doc.createElement('div');
itemPwdEl.setAttribute('data-cg-control', 'menulist-item');
itemPwdEl.setAttribute('ai-name', 'Reset Password');
const itemPwdWrap = doc.createElement('div');
itemPwdWrap.innerHTML = '<div class="menulist-item_inner">Reset Password</div>';
itemPwdEl.appendChild(itemPwdWrap);
itemPwdEl.addEventListener('tap', () => { ++resetPwdClicks; });
controlMap.set(itemPwdEl, { controlName: 'menulist-item', props: { disabled: false, label: '' }, propBoolean: () => false });
morePopEl.appendChild(itemPwdEl);

// 菜单项 2：禁用项（快照过滤且直接传值返回 disabled）
const itemDisabledEl = doc.createElement('div');
itemDisabledEl.setAttribute('data-cg-control', 'menulist-item');
itemDisabledEl.setAttribute('ai-name', 'Clear MFA');
itemDisabledEl.setAttribute('data-cg-disabled', '');
itemDisabledEl.innerHTML = '<div><div class="menulist-item_inner">Clear MFA</div></div>';
controlMap.set(itemDisabledEl, { controlName: 'menulist-item', props: { disabled: true, label: '' }, propBoolean: (k) => k === 'disabled' });
morePopEl.appendChild(itemDisabledEl);

// 菜单项 3：带嵌套子菜单的父项（传送到独立 systemPopHost）
const itemSubParentEl = doc.createElement('div');
itemSubParentEl.setAttribute('data-cg-control', 'menulist-item');
itemSubParentEl.innerHTML = '<div><div class="menulist-item_inner">Repair</div></div>';
const subPopEl = doc.createElement('div');
subPopEl.setAttribute('data-cg-pop', '');
systemPopHost.appendChild(subPopEl);
let subLeafClicks = 0;
const subLeafEl = doc.createElement('div');
subLeafEl.setAttribute('data-cg-control', 'menulist-item');
subLeafEl.setAttribute('ai-name', 'Repair Pickup');
const subLeafWrap = doc.createElement('div');
subLeafWrap.innerHTML = '<div class="menulist-item_inner">Pickup Address</div>';
subLeafEl.appendChild(subLeafWrap);
subLeafEl.addEventListener('tap', () => { ++subLeafClicks; });
controlMap.set(subLeafEl, { controlName: 'menulist-item', props: { disabled: false, label: '' }, propBoolean: () => false });
subPopEl.appendChild(subLeafEl);
controlMap.set(itemSubParentEl, {
    controlName: 'menulist-item',
    props: { disabled: false, label: '' },
    refs: { pop: subPopEl },
    propBoolean: () => false,
});
morePopEl.appendChild(itemSubParentEl);

// 菜单项 4：高危菜单项
let removeItemClicks = 0;
const itemRemoveEl = doc.createElement('div');
itemRemoveEl.setAttribute('data-cg-control', 'menulist-item');
itemRemoveEl.setAttribute('ai-name', 'Remove');
itemRemoveEl.setAttribute('ai-danger', 'Permanently remove Alice?');
const itemRemoveWrap = doc.createElement('div');
itemRemoveWrap.innerHTML = '<div class="menulist-item_inner">Remove</div>';
itemRemoveEl.appendChild(itemRemoveWrap);
itemRemoveEl.addEventListener('tap', () => { ++removeItemClicks; });
controlMap.set(itemRemoveEl, { controlName: 'menulist-item', props: { disabled: false, label: '' }, propBoolean: () => false });
morePopEl.appendChild(itemRemoveEl);

let moreDownCalls = 0;
controlMap.set(moreLinkEl, {
    controlName: 'link',
    props: { disabled: false },
    refs: { pop: morePopEl },
    propBoolean: () => false,
    down: () => {
        ++moreDownCalls;
        formPopup.showPop(moreLinkEl, morePopEl, 'v', { autoScroll: true });
    },
});
formEl.appendChild(moreLinkEl);

const snapPop = automation.snapshot(formId);
const moreNode = snapPop.data.nodes.find(n => n.name === 'More Actions Alice');
assert.ok(moreNode, 'link with #pop must appear in snapshot');
assert.deepEqual(plain(moreNode.options), [
    { value: 'Reset Password', label: 'Reset Password' },
    { value: 'Repair Pickup', label: 'Repair / Pickup Address' },
    { value: 'Remove', label: 'Remove [danger]' },
]);

// 1) 普通菜单项：一步打开浮层并点击
const actMoreNormal = await automation.act(formId, { ref: moreNode.ref, value: 'Reset Password', duration: 0 });
assert.equal(actMoreNormal.ok, true);
assert.equal(moreDownCalls, 1);
assert.equal(resetPwdClicks, 1);
assert.equal(actMoreNormal.data.value, 'Reset Password');

// 2) 嵌套子菜单项：自动打开主浮层 + 子浮层并点击
const actMoreSub = await automation.act(formId, { ref: moreNode.ref, value: 'Repair / Pickup Address', duration: 0 });
assert.equal(actMoreSub.ok, true);
assert.equal(subLeafClicks, 1);
assert.ok(popupCalls.shown.some(c => c.pop === subPopEl && c.dir === 'h'));

// 3) 禁用菜单项直接拒绝
const actMoreDisabled = await automation.act(formId, { ref: moreNode.ref, value: 'Clear MFA', duration: 0 });
assert.equal(actMoreDisabled.ok, false);
assert.equal(actMoreDisabled.error.code, 'disabled');

// 4) 高危菜单项：取消时不执行且关闭弹出层；确认后执行
const hiddenBeforeCancel = popupCalls.hidden;
const popDangerCancel = automation.act(formId, { ref: moreNode.ref, value: 'Remove [danger]', duration: 0 });
await new Promise(r => setTimeout(r, 80));
assert.equal(confirmWrap.style.display, 'flex', 'dangerous popup menu item must require confirmation');
doc.getElementById('cg-confirm-cancel').click();
const popDangerCancelRes = await popDangerCancel;
assert.equal(popDangerCancelRes.ok, false);
assert.equal(popDangerCancelRes.error.code, 'user-cancelled');
assert.equal(removeItemClicks, 0);
assert.ok(popupCalls.hidden > hiddenBeforeCancel, 'cancelled popup danger must close popup');

const popDangerOk = automation.act(formId, { ref: moreNode.ref, value: 'Remove', duration: 0 });
await new Promise(r => setTimeout(r, 80));
assert.equal(confirmWrap.style.display, 'flex');
doc.getElementById('cg-confirm-ok').click();
const popDangerOkRes = await popDangerOk;
assert.equal(popDangerOkRes.ok, true);
assert.equal(popDangerOkRes.data.confirmed, true);
assert.equal(removeItemClicks, 1);

// --- 测试 8f：顶栏 <menu> + <menu-item>、number、slider、date、daterange、page、colorist、mdeditor、levelselect、accordion-item ---
// 1) 顶栏 <menu>（一步展开 <menu-item> 下拉菜单并点击）
const menuBarEl = doc.createElement('div');
menuBarEl.setAttribute('data-cg-control', 'menu');
menuBarEl.setAttribute('ai-name', 'App Menu Bar');
const fileMenuItemEl = doc.createElement('div');
fileMenuItemEl.setAttribute('data-cg-control', 'menu-item');
fileMenuItemEl.innerHTML = '<div><div class="menu-item_inner">File</div></div>';
const filePopEl = doc.createElement('div');
filePopEl.setAttribute('data-cg-pop', '');
systemPopHost.appendChild(filePopEl);
let saveMenuClicks = 0;
const saveMenuEl = doc.createElement('div');
saveMenuEl.setAttribute('data-cg-control', 'menulist-item');
saveMenuEl.setAttribute('ai-name', 'Save Document');
saveMenuEl.innerHTML = '<div><div class="menulist-item_inner">Save</div></div>';
saveMenuEl.addEventListener('tap', () => { ++saveMenuClicks; });
controlMap.set(saveMenuEl, { controlName: 'menulist-item', props: { disabled: false, label: '' }, propBoolean: () => false });
filePopEl.appendChild(saveMenuEl);
controlMap.set(fileMenuItemEl, {
    controlName: 'menu-item',
    props: { disabled: false },
    refs: { pop: filePopEl },
    propBoolean: () => false,
});
menuBarEl.appendChild(fileMenuItemEl);
formEl.appendChild(menuBarEl);

// 2) number 控件（输入并触发 checkNumber 边界裁剪）
const numEl = doc.createElement('div');
numEl.setAttribute('data-cg-control', 'number');
numEl.setAttribute('ai-name', 'Max Retries');
const numInput = doc.createElement('input');
numEl.appendChild(numInput);
const numCtrl = {
    controlName: 'number',
    props: { min: 1, max: 10, step: 1, placeholder: '1..10' },
    value: '3',
    propBoolean: () => false,
    checkNumber: () => {
        if (Number(numInput.value) > 10) {
            numInput.value = '10';
            numCtrl.value = '10';
        }
    },
};
numInput.addEventListener('input', () => { numCtrl.value = numInput.value; });
controlMap.set(numEl, numCtrl);
formEl.appendChild(numEl);

// 3) slider 控件
const sliderEl = doc.createElement('div');
sliderEl.setAttribute('data-cg-control', 'slider');
sliderEl.setAttribute('ai-name', 'Opacity Slider');
const sliderInput = doc.createElement('input');
sliderInput.type = 'range';
sliderEl.appendChild(sliderInput);
const sliderCtrl = {
    controlName: 'slider',
    props: { min: 0, max: 100, step: 5, modelValue: 20 },
    minComp: 0,
    maxComp: 100,
    stepComp: 5,
    get valueComp() { return sliderCtrl.props.modelValue; },
    propBoolean: () => false,
    emit: (ev, val) => {
        if (ev === 'update:modelValue') {
            sliderCtrl.props.modelValue = val;
        }
    },
};
controlMap.set(sliderEl, sliderCtrl);
formEl.appendChild(sliderEl);

// 4) date 控件
const dateEl = doc.createElement('div');
dateEl.setAttribute('data-cg-control', 'date');
dateEl.setAttribute('ai-name', 'Publish Date');
const dateCtrl = {
    controlName: 'date',
    props: { disabled: false, mode: 'date' },
    tzData: 8,
    timestamp: undefined,
    dateStr: '',
    timeStr: '',
    propBoolean: () => false,
    clear: () => { dateCtrl.timestamp = undefined; dateCtrl.dateStr = ''; },
    emit: () => {},
};
controlMap.set(dateEl, dateCtrl);
formEl.appendChild(dateEl);

// 5) daterange 控件
const drEl = doc.createElement('div');
drEl.setAttribute('data-cg-control', 'daterange');
drEl.setAttribute('ai-name', 'Report Range');
let lastShortcut = '';
const drCtrl = {
    controlName: 'daterange',
    props: { disabled: false },
    tzData: 0,
    value: [],
    display: [],
    propBoolean: () => false,
    selectShortcut: (id) => {
        lastShortcut = id;
        drCtrl.value = [1700000000000, 1700604800000];
        drCtrl.display = ['2023-11-14', '2023-11-21'];
    },
    commitRange: (r) => {
        drCtrl.value = r;
        drCtrl.display = r.length === 2 ? ['start', 'end'] : [];
    },
};
controlMap.set(drEl, drCtrl);
formEl.appendChild(drEl);

// 6) page 控件
const pageEl = doc.createElement('div');
pageEl.setAttribute('data-cg-control', 'page');
pageEl.setAttribute('ai-name', 'Orders Page');
const pageCtrl = {
    controlName: 'page',
    props: { total: 120, count: 20 },
    page: 1,
    maxPage: 6,
    countSelect: ['20'],
    countsComp: [{ value: '20', label: '20 / Page' }, { value: '50', label: '50 / Page' }],
    propBoolean: () => false,
    changed: () => { pageCtrl.maxPage = Math.ceil(120 / Number(pageCtrl.countSelect[0])); },
    refresh: () => {},
    emit: () => {},
};
controlMap.set(pageEl, pageCtrl);
formEl.appendChild(pageEl);

// 7) colorist 控件
const colorEl = doc.createElement('div');
colorEl.setAttribute('data-cg-control', 'colorist');
colorEl.setAttribute('ai-name', 'Brand Color');
const colorCtrl = {
    controlName: 'colorist',
    props: { mode: 'hex' },
    color: '#0066f5',
    value: '#0066f5',
    paletteChanged: { detail: { value: '#0066f5' } },
    propBoolean: () => false,
    ok: () => { colorCtrl.value = colorCtrl.color; },
};
controlMap.set(colorEl, colorCtrl);
formEl.appendChild(colorEl);

// 8) mdeditor 控件
const mdEl = doc.createElement('div');
mdEl.setAttribute('data-cg-control', 'mdeditor');
mdEl.setAttribute('ai-name', 'Notice Editor');
let mdMonacoVal = '';
const mdCtrl = {
    controlName: 'mdeditor',
    props: { modelValue: '', mode: 'split' },
    currentMode: 'split',
    access: { instance: { setValue: (v) => { mdMonacoVal = v; } } },
    propBoolean: () => false,
    emit: (ev, val) => {
        if (ev === 'update:modelValue') {
            mdCtrl.props.modelValue = val;
        }
    },
};
controlMap.set(mdEl, mdCtrl);
formEl.appendChild(mdEl);

// 9) levelselect 控件
const lsEl = doc.createElement('div');
lsEl.setAttribute('data-cg-control', 'levelselect');
lsEl.setAttribute('ai-name', 'Area Selector');
const lsCtrl = {
    controlName: 'levelselect',
    props: { data: [{ value: 'cn', label: 'China' }] },
    value: [],
    label: [],
    nowlistComp: [{ value: 'cn', label: 'China' }],
    propBoolean: () => false,
    selectLevelValue: async (arr) => {
        lsCtrl.value = [...arr];
        lsCtrl.label = [...arr];
    },
};
controlMap.set(lsEl, lsCtrl);
formEl.appendChild(lsEl);

// 10) accordion-item 控件
const accEl = doc.createElement('div');
accEl.setAttribute('data-cg-control', 'accordion-item');
accEl.setAttribute('ai-name', 'Advanced Section');
const accCtrl = {
    controlName: 'accordion-item',
    props: { title: 'Advanced' },
    isDisabled: false,
    expanded: false,
    propBoolean: () => false,
    toggle: () => { accCtrl.expanded = !accCtrl.expanded; },
};
controlMap.set(accEl, accCtrl);
formEl.appendChild(accEl);

const snapExtra = automation.snapshot(formId);
const menuBarNode = snapExtra.data.nodes.find(n => n.name === 'App Menu Bar');
assert.deepEqual(plain(menuBarNode.options), [{ value: 'Save Document', label: 'File / Save' }]);

const actMenuBar = await automation.act(formId, { ref: menuBarNode.ref, value: 'File / Save', duration: 0 });
assert.equal(actMenuBar.ok, true);
assert.equal(saveMenuClicks, 1);

const actNum = await automation.act(formId, { name: 'Max Retries', value: 25, duration: 0 });
assert.equal(actNum.ok, true);
assert.equal(numCtrl.value, '10', 'number control must clamp via checkNumber');

const actSlider = await automation.act(formId, { name: 'Opacity Slider', value: 43, duration: 0 });
assert.equal(actSlider.ok, true);
assert.equal(sliderCtrl.props.modelValue, 45, 'slider must snap to step 5');

const actDate = await automation.act(formId, { name: 'Publish Date', value: '2026-12-26', duration: 0 });
assert.equal(actDate.ok, true);
assert.equal(dateCtrl.dateStr, '2026-12-26');
const actDateClear = await automation.act(formId, { name: 'Publish Date', clear: true, duration: 0 });
assert.equal(actDateClear.ok, true);
assert.equal(dateCtrl.timestamp, undefined);

const actDrShortcut = await automation.act(formId, { name: 'Report Range', value: 'last7days', duration: 0 });
assert.equal(actDrShortcut.ok, true);
assert.equal(lastShortcut, 'last7days');
const actDrCustom = await automation.act(formId, { name: 'Report Range', value: '2026-12-01 ~ 2026-12-26', duration: 0 });
assert.equal(actDrCustom.ok, true);
assert.equal(drCtrl.value.length, 2);
assert.ok(drCtrl.value[0] < drCtrl.value[1]);

const actPageNext = await automation.act(formId, { name: 'Orders Page', value: 'next', duration: 0 });
assert.equal(actPageNext.ok, true);
assert.equal(pageCtrl.page, 2);
const actPageCount = await automation.act(formId, { name: 'Orders Page', value: 'count:50', duration: 0 });
assert.equal(actPageCount.ok, true);
assert.equal(pageCtrl.maxPage, 3);

const actColor = await automation.act(formId, { name: 'Brand Color', value: '#ff5500', duration: 0 });
assert.equal(actColor.ok, true);
assert.equal(colorCtrl.value, '#ff5500');

const actMd = await automation.act(formId, { name: 'Notice Editor', value: '# Hello', duration: 0 });
assert.equal(actMd.ok, true);
assert.equal(mdMonacoVal, '# Hello');
assert.equal(mdCtrl.props.modelValue, '# Hello');

const actLs = await automation.act(formId, { name: 'Area Selector', value: 'cn/bj', duration: 0 });
assert.equal(actLs.ok, true);
assert.deepEqual(plain(lsCtrl.value), ['cn', 'bj']);

const actAcc = await automation.act(formId, { name: 'Advanced Section', value: true, duration: 0 });
assert.equal(actAcc.ok, true);
assert.equal(accCtrl.expanded, true);

// --- 测试 8g：Select 展开下拉、平滑滚动定位目标项并关闭浮层 + DateRange 展开快捷浮层 ---
let scrollSelShowPop = 0;
let scrollSelHidePop = 0;
const scrollSelEl = doc.createElement('div');
scrollSelEl.setAttribute('data-cg-control', 'select');
scrollSelEl.setAttribute('ai-name', 'Long Region List');
const scrollFlowEl = doc.createElement('div');
const scrollData = Array.from({ length: 16 }, (_, i) => {
    const rowEl = doc.createElement('div');
    rowEl.className = 'item';
    rowEl.getBoundingClientRect = () => ({ left: 100, top: 200 + i * 32, width: 180, height: 32, right: 280, bottom: 232 + i * 32 });
    scrollFlowEl.appendChild(rowEl);
    return { value: `r${i}`, label: `Region ${i}` };
});
const scrollGlCtrl = {
    offset: 0,
    client: 160,
    length: 16 * 32,
    propBoolean: () => false,
    refs: {
        flow: {
            element: scrollFlowEl,
            getPos: (idx) => ({ start: idx * 32, end: (idx + 1) * 32 }),
        },
    },
};
const scrollSelCtrl = {
    controlName: 'select',
    value: ['r0'],
    label: ['Region 0'],
    listValue: ['r0'],
    listLabel: ['Region 0'],
    props: { data: scrollData },
    propBoolean: () => false,
    emit: () => {},
    refs: {
        gs: {
            showPop: () => { ++scrollSelShowPop; },
            hidePop: () => { ++scrollSelHidePop; },
        },
        list: {
            dataGl: scrollData,
            findGl: (val) => scrollData.findIndex(r => r.value === val),
            refs: { gl: scrollGlCtrl },
        },
    },
};
controlMap.set(scrollSelEl, scrollSelCtrl);
formEl.appendChild(scrollSelEl);

const actScrollSel = await automation.act(formId, { name: 'Long Region List', value: 'r13', duration: 0 });
assert.equal(actScrollSel.ok, true);
assert.equal(scrollSelShowPop, 1, 'select must open dropdown pop during pointer interaction');
assert.ok(scrollGlCtrl.offset > 200, 'select must scroll greatlist offset to bring offscreen row into view');
assert.equal(scrollSelHidePop, 1, 'select must close dropdown pop after selection');
assert.deepEqual(plain(scrollSelCtrl.value), ['r13']);

// --- 测试 8.5：list（tree + check + multi）快照导出与按节点/分组勾选与清空 ---
const treeListEl = doc.createElement('div');
treeListEl.setAttribute('data-cg-control', 'list');
treeListEl.setAttribute('ai-name', 'Permission Tree');
const orderGroupNode = {
    value: 'group_order',
    label: 'Orders',
    format: {
        tree: 0,
        children: [
            { value: 'order.list', label: 'List', format: { tree: -1, children: [] } },
            { value: 'order.update', label: 'Update', format: { tree: -1, children: [] } },
        ],
    },
};
const treeListEmits = [];
const treeListCtrl = {
    controlName: 'list',
    values: ['order.list'],
    dataFormat: [
        orderGroupNode,
        { value: 'ai.chat', label: 'AI Chat', format: { tree: -1, children: [] } },
    ],
    props: { tree: true, check: true, multi: true, modelValue: ['order.list'] },
    propBoolean: (k) => k === 'tree' || k === 'check' || k === 'multi',
    emit: (ev, val) => { treeListEmits.push([ev, val]); },
};
controlMap.set(treeListEl, treeListCtrl);
formEl.appendChild(treeListEl);

const snapTree = automation.snapshot(formId);
const treeNode = snapTree.data.nodes.find(n => n.name === 'Permission Tree');
assert.ok(treeNode);
assert.equal(treeNode.multi, true);
assert.deepEqual(plain(treeNode.value), ['order.list']);
assert.ok(treeNode.options.some(o => o.value === 'order.update' && o.label === 'Orders / Update'));

// 传入父分组名 "Orders" + 叶子值 "ai.chat" 自动展开组内全部叶子并勾选
const actTreeGroup = await automation.act(formId, { name: 'Permission Tree', value: ['Orders', 'ai.chat'], duration: 0 });
assert.equal(actTreeGroup.ok, true);
assert.equal(orderGroupNode.format.tree, 1, 'tree parent group must auto-expand');
assert.deepEqual(plain(treeListCtrl.values), ['order.list', 'order.update', 'ai.chat']);

// clear 清空全部勾选
const actTreeClear = await automation.act(formId, { name: 'Permission Tree', clear: true, duration: 0 });
assert.equal(actTreeClear.ok, true);
assert.deepEqual(plain(treeListCtrl.values), []);

// --- 测试 9：任务销毁时 clearOwner 自动清理会话与保留命令 ---
automation.start(formId);
assert.equal(automation.isActive(formId), true);
command.clearOwner(taskId);
assert.equal(automation.isActive(formId), false);
assert.equal(pageBridge.list(taskId).length, 0);

console.log('automation tests passed');
