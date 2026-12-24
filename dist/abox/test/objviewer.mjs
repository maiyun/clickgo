import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import ts from 'typescript';
import { JSDOM } from 'jsdom';

const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'https://example.test/' });
for (const name of ['window', 'document', 'Element', 'HTMLElement', 'SVGElement', 'Node', 'Event', 'MouseEvent', 'KeyboardEvent']) {
    globalThis[name] = dom.window[name];
}
const vue = await import('vue');
const observers = new Map();
const instances = [];
const parentKey = Symbol('viewer');
class AbstractControl {
    propBoolean(name) { return this.props[name] !== false && this.props[name] !== 'false' && this.props[name] !== undefined; }
    propNumber(name) { return Number(this.props[name]); }
}
const clickgo = {
    control: { AbstractControl }, form: { doFocusAndPopEvent: async () => {} },
    dom: {
        watchSizeMulti(_owner, element, callback) { observers.set(element, callback); return true; },
        unwatchSizeMulti(_owner, element, callback) { if (observers.get(element) === callback) observers.delete(element); }
    }
};
const cache = new Map();
function load(url) {
    if (cache.has(url.href)) return cache.get(url.href);
    const module = { exports: {} };
    cache.set(url.href, module.exports);
    const code = ts.transpileModule(readFileSync(url, 'utf8'), {
        compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 }
    }).outputText;
    new Function('require', 'module', 'exports', code)(specifier => {
        if (specifier === 'clickgo') return clickgo;
        return load(new URL(specifier.replace(/\.js$/, '') + '.ts', url));
    }, module, module.exports);
    cache.set(url.href, module.exports);
    return module.exports;
}
const directory = new URL('../../sources/control/', import.meta.url);
const { arrange } = load(new URL('objviewer/lib/layout.ts', directory));
const node = (id, extra = {}) => ({ id, width: 184, height: 80, x: 0, y: 0, hub: false, ...extra });
const links = [
    { source: 'hub', target: 'a', status: 'online' }, { source: 'hub', target: 'b' },
    { source: 'b', target: 'c' }, { source: 'c', target: 'hub' }, { source: 'missing', target: 'a' }
];

function validScene(scene, separate = true) {
    const visibleNodes = scene.nodes.filter(n => !n.hidden);
    for (const n of visibleNodes) {
        assert.ok([n.x, n.y, n.width, n.height].every(Number.isFinite));
        assert.ok(n.x >= 47.999 && n.y >= 47.999);
        assert.ok(n.x + n.width <= scene.width - 47.9 && n.y + n.height <= scene.height - 47.9);
    }
    for (const g of scene.groups) {
        assert.ok([g.x, g.y, g.width, g.height].every(Number.isFinite));
        assert.ok(g.x >= 47.999 && g.y >= 47.999);
        assert.ok(g.x + g.width <= scene.width - 47.9 && g.y + g.height <= scene.height - 47.9);
    }
    for (const edge of scene.edges) assert.ok(!/NaN|Infinity/.test(edge.path));
    if (!separate) return;
    for (let a = 0; a < visibleNodes.length; ++a) for (let b = a + 1; b < visibleNodes.length; ++b) {
        const x = visibleNodes[a], y = visibleNodes[b];
        assert.ok(x.x + x.width <= y.x + .01 || y.x + y.width <= x.x + .01 ||
            x.y + x.height <= y.y + .01 || y.y + y.height <= x.y + .01, 'automatic layout overlaps nodes');
    }
    for (let a = 0; a < scene.groups.length; ++a) for (let b = a + 1; b < scene.groups.length; ++b) {
        const x = scene.groups[a], y = scene.groups[b];
        assert.ok(x.x + x.width <= y.x + .01 || y.x + y.width <= x.x + .01 ||
            x.y + x.height <= y.y + .01 || y.y + y.height <= x.y + .01, 'automatic layout overlaps groups');
    }
}

// --- 宽屏自动分层与窄屏紧凑纵排基础不变量 ---
for (const compact of [false, true]) {
    const input = [node('hub', { width: 144, height: 136, hub: true }), ...['a', 'b', 'c', 'island'].map(id => node(id))];
    const before = JSON.stringify(input);
    const scene = arrange(input, links, compact, 'hub', 72);
    validScene(scene);
    assert.equal(scene.edges.length, 4);
    assert.equal(JSON.stringify(input), before, 'layout must not mutate caller data');
    assert.deepEqual(scene, arrange(input, links, compact, 'hub', 72), 'layout is deterministic');
}
assert.deepEqual(arrange([], [], false, '', 72), { nodes: [], groups: [], edges: [], width: 0, height: 0 });
validScene(arrange([node('a', { width: NaN, height: Infinity })], [{ source: 'a', target: 'a' }], false, '', NaN));

// --- 动画参数归一化与几何解耦 ---
const motionNodes = [node('a'), node('b')];
for (const compact of [false, true]) {
    const base = arrange(motionNodes, [{ source: 'a', target: 'b' }], compact, 'a', 48);
    assert.deepEqual([base.edges[0].animation, base.edges[0].direction, base.edges[0].duration, base.edges[0].dotCount],
        ['none', 'forward', 3, 3]);
    for (const direction of ['forward', 'reverse', 'both']) {
        const scene = arrange(motionNodes, [{ source: 'a', target: 'b', animation: 'dots', direction, duration: 2, dotCount: 4 }], compact, 'a', 48);
        assert.deepEqual(scene.nodes, base.nodes, 'animation must not change relationship layout');
        assert.equal(scene.edges[0].path, base.edges[0].path, 'animation must keep the source-to-target geometry');
    }
}
for (const [input, expected] of [
    [{ animation: 'unknown', direction: 'unknown', duration: NaN, dotCount: Infinity }, ['none', 'forward', 3, 3]],
    [{ animation: 'dash', direction: 'reverse', duration: -1, dotCount: 0 }, ['dash', 'reverse', .25, 1]],
    [{ animation: 'dots', direction: 'both', duration: 100, dotCount: 100 }, ['dots', 'both', 60, 8]],
    [{ duration: 1.75, dotCount: 2.6 }, ['none', 'forward', 1.75, 3]]
]) {
    for (const target of ['a', 'b']) {
        const edge = arrange(motionNodes, [{ source: 'a', target, ...input }], false, 'a', 48).edges[0];
        assert.deepEqual([edge.animation, edge.direction, edge.duration, edge.dotCount], expected);
    }
}
for (const count of [1, 2, 3, 12, 40]) {
    const nodes = Array.from({ length: count }, (_, i) => node(String(i), { width: 160 + i % 4 * 20, height: 60 + i % 3 * 20 }));
    const edges = nodes.slice(1).map(n => ({ source: '0', target: n.id }));
    validScene(arrange(nodes, edges, false, '0', 36));
}

// --- 子树对齐、分支簇间距与统一直角圆角折线 ---
const treeNodes = [
    node('root', { width: 144, height: 136, hub: true }),
    node('dc-a', { width: 144, height: 120, hub: true }),
    node('dc-b', { width: 144, height: 120, hub: true }),
    node('a1'), node('a2'), node('b1'), node('b2')
];
const treeEdges = [
    { source: 'root', target: 'dc-a' }, { source: 'root', target: 'dc-b' },
    { source: 'dc-a', target: 'a1' }, { source: 'dc-a', target: 'a2' },
    { source: 'dc-b', target: 'b1' }, { source: 'dc-b', target: 'b2' }
];
const treeScene = arrange(treeNodes, treeEdges, false, 'root', 48);
validScene(treeScene);
const byIdTree = new Map(treeScene.nodes.map(n => [n.id, n]));
const dcACenter = byIdTree.get('dc-a').x + byIdTree.get('dc-a').width / 2;
const aSpanCenter = (byIdTree.get('a1').x + byIdTree.get('a2').x + byIdTree.get('a2').width) / 2;
assert.ok(Math.abs(dcACenter - aSpanCenter) < .01, 'parent must center directly above its subtree');
const siblingGap = byIdTree.get('a2').x - (byIdTree.get('a1').x + byIdTree.get('a1').width);
const clusterGapActual = byIdTree.get('b1').x - (byIdTree.get('a2').x + byIdTree.get('a2').width);
assert.ok(clusterGapActual > siblingGap, 'different subtrees must have wider separation than siblings');
assert.ok(treeScene.edges.every(e => /\bQ\b/.test(e.path)), 'non-collinear orthogonal edges must emit rounded corners');
const hubEdgeStartY = Number(treeScene.edges[0].path.match(/^M\s+[\d.]+\s+([\d.]+)/)[1]);
assert.ok(hubEdgeStartY >= byIdTree.get('root').y + byIdTree.get('root').height + 5.9,
    'orthogonal edge leaving hub must start below its caption');

// --- 分区容器（网格、5 区域自动折行外侧走廊走线、折叠汇聚与去重） ---
const fiveNodes = [
    node('gw', { width: 144, height: 136, hub: true }),
    node('cn1', { group: 'dc:cn' }), node('cn2', { group: 'dc:cn' }), node('cn3', { group: 'dc:cn' }),
    node('gz1', { group: 'dc:gz' }),
    node('hk1', { group: 'dc:hk' }), node('hk2', { group: 'dc:hk' }),
    node('sg1', { group: 'dc:sg' }), node('sg2', { group: 'dc:sg' }),
    node('s01', { group: 'dc:s0' })
];
const fiveGroups = [
    { id: 'dc:cn', label: 'Shanghai', description: '3 servers', status: 'warning', columns: 2 },
    { id: 'dc:gz', label: 'Guangzhou', description: '1 server', status: 'online' },
    { id: 'dc:hk', label: 'Hong Kong', description: '2 servers', status: 'online', columns: 2 },
    { id: 'dc:sg', label: 'Singapore', description: '2 servers', status: 'online', columns: 2 },
    { id: 'dc:s0', label: 'Standalone S0', description: '1 server', status: 'online' },
    { id: 'dc:cn', label: 'Duplicate' },
    { id: 'gw', label: 'Conflict with node' }
];
const fiveEdges = [
    { source: 'gw', target: 'dc:cn', status: 'warning' },
    { source: 'gw', target: 'dc:gz', status: 'online' },
    { source: 'gw', target: 'dc:hk', status: 'online' },
    { source: 'gw', target: 'dc:sg', status: 'online' },
    { source: 'gw', target: 'dc:s0', status: 'online' },
    { source: 'cn1', target: 'hk1', label: 'Sync', status: 'online' },
    { source: 'hk1', target: 'hk2', status: 'online' }
];
for (const compact of [false, true]) {
    const scene = arrange(fiveNodes, fiveEdges, compact, 'gw', 48, fiveGroups);
    validScene(scene);
    assert.equal(scene.groups.length, 5, 'duplicate and node-colliding group IDs must be ignored');
    for (const g of scene.groups) {
        for (const memberId of g.nodeIds) {
            const m = scene.nodes.find(n => n.id === memberId);
            assert.ok(m.x >= g.x && m.x + m.width <= g.x + g.width, 'group member must fit horizontally inside group');
            assert.ok(m.y >= g.y + 44 && m.y + m.height <= g.y + g.height, 'group member must stay below group header');
        }
    }
    if (!compact) {
        const distinctRows = new Set(scene.groups.map(g => Math.round(g.y)));
        assert.equal(distinctRows.size, 2, '5 region groups must automatically wrap into 2 balanced rows');
        const secondRowEdge = scene.edges.find(e => e.target === 'dc:sg');
        assert.ok((secondRowEdge.path.match(/\bQ\b/g) ?? []).length >= 3,
            'wrapped second-row group edge must route through outer corridor with rounded turns');
    }
}
const collapsedScene = arrange(fiveNodes, fiveEdges, false, 'gw', 48, [
    { id: 'dc:cn', label: 'Shanghai', status: 'online' },
    { id: 'dc:hk', label: 'Hong Kong', status: 'warning', collapsed: true }
]);
validScene(collapsedScene);
assert.equal(collapsedScene.nodes.find(n => n.id === 'hk1').hidden, true);
assert.equal(collapsedScene.nodes.find(n => n.id === 'hk2').hidden, true);
const crossEdge = collapsedScene.edges.find(e => e.source === 'cn1' && e.target === 'hk1');
assert.equal(crossEdge.resolvedTarget, 'dc:hk', 'cross-group edge into collapsed group must retarget group box');
assert.equal(collapsedScene.edges.some(e => e.source === 'hk1' && e.target === 'hk2'), false,
    'internal edges inside a collapsed group must be omitted');

// --- 同行卡片等高对齐、分区四边等距 18px 内边距与单分区 3 节点单行排布 ---
const singleGroupNodes = [
    node('n1', { group: 'dc:sh', height: 84 }),
    node('n2', { group: 'dc:sh', height: 116 }),
    node('n3', { group: 'dc:sh', height: 96 })
];
const singleGroupScene = arrange(singleGroupNodes, [], false, '', 48, [
    { id: 'dc:sh', label: 'Shanghai', description: '3 online', status: 'warning' }
]);
validScene(singleGroupScene);
const shGroup = singleGroupScene.groups[0];
assert.ok(singleGroupScene.nodes.every(n => n.y === singleGroupScene.nodes[0].y),
    'single group with 3 cards must lay out in 1 balanced row of 3 columns');
assert.ok(singleGroupScene.nodes.every(n => n.rowHeight === 116 && n.height === 116),
    'cards in the same grid row must stretch to equal row height');
const firstCard = singleGroupScene.nodes[0];
const lastCard = singleGroupScene.nodes[2];
assert.equal(firstCard.x - (shGroup.x + 1), 18, 'left inner padding must be 18px');
assert.equal((shGroup.x + shGroup.width - 1) - (lastCard.x + lastCard.width), 18, 'right inner padding must be 18px');
assert.equal(firstCard.y - (shGroup.y + 59), 18, 'top inner padding below header must be 18px');
assert.equal((shGroup.y + shGroup.height - 1) - (firstCard.y + firstCard.height), 18, 'bottom inner padding must be 18px');

const multiGroup3Nodes = [
    node('a1', { group: 'g1', height: 84 }), node('a2', { group: 'g1', height: 116 }), node('a3', { group: 'g1', height: 96 }),
    node('b1', { group: 'g2', height: 84 })
];
const multiGroupScene = arrange(multiGroup3Nodes, [], false, '', 48, [
    { id: 'g1', label: 'G1' }, { id: 'g2', label: 'G2' }
]);
validScene(multiGroupScene);
assert.equal(multiGroupScene.nodes[0].rowHeight, 116);
assert.equal(multiGroupScene.nodes[1].rowHeight, 116);
assert.equal(multiGroupScene.nodes[2].rowHeight, 96, 'second row card in multi-group 2-column layout keeps its own row height');
assert.ok(multiGroupScene.nodes[2].y > multiGroupScene.nodes[0].y, 'multi-group 3 cards stay in 2 compact columns');

// --- Vue 组件交互、分区、聚焦降噪、Pop Toolbar、事件与 focusNode() 回归 ---
async function component(name) {
    const Control = load(new URL(name + '/code.ts', directory)).default;
    const defaults = new Control().props;
    const props = Object.fromEntries(Object.entries(defaults).map(([key, value]) => [key, { default: () => value }]));
    const template = readFileSync(new URL(name + '/layout.html', directory), 'utf8');
    return {
        props, emits: ['update:modelValue', 'select', 'hover', 'contextmenu'],
        setup(properties, context) {
            const original = new Control();
            vue.markRaw(original.access);
            const state = vue.reactive(original);
            const instance = vue.getCurrentInstance();
            const parent = vue.inject(parentKey, null);
            const exposed = {};
            for (const key of Object.keys(original)) {
                if (key === 'props' || key === 'emits') continue;
                Object.defineProperty(exposed, key, { enumerable: true, get: () => state[key], set: v => { state[key] = v; } });
            }
            Object.defineProperties(exposed, {
                props: { get: () => properties }, refs: { get: () => instance.refs },
                element: { get: () => instance.proxy.$el }, slots: { get: () => context.slots }
            });
            for (const key of Object.keys(defaults)) Object.defineProperty(exposed, key, { enumerable: true, get: () => properties[key] });
            for (let proto = Control.prototype; proto !== Object.prototype; proto = Object.getPrototypeOf(proto)) {
                for (const key of Object.getOwnPropertyNames(proto)) {
                    if (key === 'constructor' || Object.hasOwn(exposed, key)) continue;
                    const descriptor = Object.getOwnPropertyDescriptor(proto, key);
                    if (descriptor.get) {
                        const value = vue.computed(() => descriptor.get.call(exposed));
                        Object.defineProperty(exposed, key, { enumerable: true, get: () => value.value });
                    }
                    else if (typeof descriptor.value === 'function') exposed[key] = (...args) => descriptor.value.apply(exposed, args);
                }
            }
            exposed.nextTick = vue.nextTick;
            exposed.watch = (source, callback, options) => vue.watch(typeof source === 'string' ? () => properties[source] : source, callback, options);
            exposed.emit = (event, value) => context.emit(event, value);
            exposed.parentByName = target => target === 'objviewer' ? parent : null;
            exposed.slotsAll = name => context.slots[name]?.() ?? [];
            exposed.hasSlot = (name = 'default') => Boolean(context.slots[name]?.().length);
            exposed.l = key => exposed.localeData.en[key];
            vue.markRaw(exposed);
            if (name === 'objviewer') vue.provide(parentKey, exposed);
            exposed.onCreated?.();
            vue.onMounted(() => {
                if (name === 'objviewer-item') {
                    Object.defineProperties(exposed.element, {
                        offsetWidth: { get: () => properties.variant === 'hub' ? 144 : 184 },
                        offsetHeight: { get: () => properties.variant === 'hub' ? 136 : 80 + Math.floor(properties.description.length / 30) * 16 }
                    });
                }
                else if (name === 'objviewer') {
                    Object.defineProperties(exposed.element, {
                        clientWidth: { get: () => 900, configurable: true },
                        clientHeight: { get: () => 520, configurable: true }
                    });
                }
                exposed.onMounted?.();
            });
            vue.onUpdated(() => exposed.onUpdated?.());
            vue.onBeforeUnmount(() => exposed.onBeforeUnmount?.());
            instances.push({ name, control: exposed });
            return exposed;
        },
        render: vue.compile(template, { isCustomElement: tag => tag.startsWith('cg-') && tag !== 'cg-panzoom' })
    };
}
const Viewer = await component('objviewer');
const Item = await component('objviewer-item');
const viewState = { zoomData: 1, xData: 0, yData: 0, width: 900, height: 462, access: { fitted: true } };
const View = {
    props: ['contentWidth', 'contentHeight'],
    emits: ['change'],
    setup(_, { slots, expose, emit }) {
        const api = {
            get zoomData() { return viewState.zoomData; },
            get xData() { return viewState.xData; },
            get yData() { return viewState.yData; },
            get width() { return viewState.width; },
            get height() { return viewState.height; },
            access: viewState.access,
            clamp: v => Math.min(2, Math.max(0.05, v)),
            setView(zoom, x, y) {
                viewState.zoomData = zoom; viewState.xData = x; viewState.yData = y;
                emit('change', { zoom, x, y });
            },
            zoomFit() { api.setView(1, 0, 0); },
            zoomTo(zoom) { api.setView(api.clamp(zoom), viewState.xData, viewState.yData); }
        };
        expose(api);
        return () => vue.h('div', slots.default?.());
    }
};
const state = vue.reactive({
    ids: ['hub', 'a', 'b'], groups: [], edges: links, selected: '', disabled: false,
    toolbarTrigger: 'selected', focusDim: true, controls: true, description: '', invalid: false, showToolbar: false, groupMap: {}
});
const selections = [];
const hovers = [];
const menus = [];
let actions = 0;
const host = document.createElement('div'); document.body.append(host);
const app = vue.createApp({
    render: () => {
        const slots = {
            default: () => state.ids.map(id => vue.h(Item, {
                key: id, nodeId: state.invalid ? '' : id, group: state.groupMap[id] ?? '', label: id,
                description: state.description, variant: id === 'hub' ? 'hub' : 'card'
            }, { default: () => id === 'a' ? vue.h('button', { onClick: () => { ++actions; } }, 'Node action') : [] }))
        };
        if (state.showToolbar) {
            slots.toolbar = (target) => vue.h('button', { class: 'pop-btn' }, `${target.kind}:${target.id}`);
        }
        return vue.h(Viewer, {
            groups: state.groups, edges: state.edges, root: 'hub',
            toolbarTrigger: state.toolbarTrigger, focusDim: state.focusDim, controls: state.controls,
            disabled: state.disabled, modelValue: state.selected,
            'onUpdate:modelValue': value => { state.selected = value; },
            onSelect: e => selections.push(e.detail),
            onHover: e => hovers.push(e.detail),
            onContextmenu: e => menus.push(e.detail)
        }, slots);
    }
});
app.component('cg-panzoom', View);
app.config.compilerOptions.isCustomElement = tag => tag.startsWith('cg-') && tag !== 'cg-panzoom';
app.mount(host);
const flush = async () => { for (let i = 0; i < 10; ++i) await vue.nextTick(); };
await flush();
const viewer = instances.find(i => i.name === 'objviewer').control;
const item = id => [...viewer.access.items.values()].find(i => i.props.nodeId === id);
assert.equal(viewer.scene.nodes.length, 3);
assert.equal(viewer.scene.edges.length, 2);
assert.equal(observers.size, 4);

const motionEdge = { source: 'hub', target: 'a', animation: 'dots', direction: 'forward', duration: 3, dotCount: 3 };
state.edges = [motionEdge]; await flush();
const motions = () => [...host.querySelectorAll('animateMotion')];
const drawn = () => host.querySelector('svg.links > g');
assert.equal(host.querySelectorAll('svg.links path').length, 1, 'dots must retain one stationary base line');
assert.equal(drawn().classList.contains('flow'), false);
assert.equal(motions().length, 3);
assert.deepEqual(motions().map(e => e.getAttribute('begin')), ['0s', '-1s', '-2s']);
assert.ok(motions().every(e => e.namespaceURI === 'http://www.w3.org/2000/svg' && e.getAttribute('keyPoints') === '0;1' &&
    e.getAttribute('keyTimes') === '0;1' && e.getAttribute('calcMode') === 'linear' && e.getAttribute('repeatCount') === 'indefinite'));
const previousMotion = motions()[0];
state.edges[0].direction = 'reverse'; await flush();
assert.ok(motions().every(e => e.getAttribute('keyPoints') === '1;0'));
assert.equal(previousMotion.isConnected, false, 'native motion must restart when direction changes');
state.edges[0].direction = 'both'; state.edges[0].dotCount = 2; state.edges[0].duration = 4; await flush();
assert.equal(motions().length, 4);
assert.deepEqual(motions().map(e => [e.getAttribute('keyPoints'), e.getAttribute('begin'), e.getAttribute('dur')]),
    [['0;1', '0s', '4s'], ['0;1', '-2s', '4s'], ['1;0', '-1s', '4s'], ['1;0', '-3s', '4s']]);
for (const [width, target] of [[900, 'a'], [380, 'a'], [380, 'hub']]) {
    viewer.width = width; state.edges[0].target = target; viewer.schedule(); await flush();
    assert.ok(motions().every(e => e.getAttribute('path') === viewer.scene.edges[0].path), 'motion must follow updated orthogonal, compact and loop paths');
}
state.edges[0].animation = 'dash'; await flush();
assert.equal(motions().length, 0);
assert.equal(host.querySelectorAll('svg.links path').length, 2);
assert.equal(host.querySelectorAll('svg.links path.reverse').length, 1);
assert.ok(drawn().classList.contains('flow') && drawn().classList.contains('duplex'));
state.edges[0].direction = 'reverse'; await flush();
assert.equal(host.querySelectorAll('svg.links path').length, 1);
assert.ok(host.querySelector('svg.links path').classList.contains('reverse'));
state.edges[0].animation = 'none'; await flush();
assert.equal(drawn().classList.contains('flow'), false);
assert.equal(host.querySelectorAll('svg.links path').length, 1);

state.edges = links; viewer.width = 900; viewer.height = 520; viewer.schedule(); await flush();
host.querySelector('button').click(); await flush();
assert.equal(actions, 1); assert.equal(state.selected, ''); assert.equal(selections.length, 0);
item('a').element.click(); await flush();
assert.equal(state.selected, 'a'); assert.deepEqual(selections.map(s => [s.nodeId, s.kind]), [['a', 'node']]);
assert.equal(item('b').isDimmed, true, 'unrelated node must dim when focusDim is enabled');
assert.equal(item('hub').isDimmed, false, 'directly connected node must remain bright');
item('a').element.click(); await flush(); assert.equal(selections.length, 1);
item('b').element.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })); await flush();
assert.equal(state.selected, 'b');

// --- 分区选中、Pop Toolbar 投影、悬停、右键与 focusNode() 测试 ---
state.groups = [
    { id: 'grp:1', label: 'Cluster 1', status: 'online' },
    { id: 'grp:2', label: 'Cluster 2', status: 'warning' }
];
state.groupMap = { a: 'grp:1', b: 'grp:2' };
state.edges = [{ source: 'hub', target: 'grp:1' }, { source: 'hub', target: 'grp:2' }];
state.showToolbar = true; await flush();
const groupHeaders = host.querySelectorAll('.group-header');
assert.equal(groupHeaders.length, 2);
groupHeaders[0].click(); await flush();
assert.equal(state.selected, 'grp:1');
assert.deepEqual(selections.at(-1), { nodeId: 'grp:1', label: 'Cluster 1', kind: 'group' });
assert.equal(item('a').isDimmed, false, 'members of selected group must remain bright');
assert.equal(item('b').isDimmed, true, 'nodes in unrelated group must dim');
assert.ok(host.querySelector('.toolbar-pop .pop-btn').textContent === 'group:grp:1', 'toolbar slot must render for selected group');
const beforeLeft = host.querySelector('.toolbar-pop').style.left;
viewer.refs.view.setView(1.2, 40, 20); await flush();
assert.notEqual(host.querySelector('.toolbar-pop').style.left, beforeLeft, 'toolbar must track panzoom viewport transforms');
host.querySelector('.wrap').dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await flush();
assert.equal(state.selected, '', 'Escape must clear current selection');
assert.equal(host.querySelector('.toolbar-pop'), null, 'Escape must dismiss floating toolbar');

// --- 轻点空白画布取消选中，拖拽平移不取消选中 ---
groupHeaders[0].click(); await flush();
assert.equal(state.selected, 'grp:1');
const viewEl = host.querySelector('.view');
viewEl.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true, button: 0, clientX: 50, clientY: 50 }));
viewEl.dispatchEvent(new MouseEvent('pointerup', { bubbles: true, button: 0, clientX: 80, clientY: 50 })); await flush();
assert.equal(state.selected, 'grp:1', 'dragging on empty canvas must keep selection');
viewEl.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true, button: 0, clientX: 50, clientY: 50 }));
viewEl.dispatchEvent(new MouseEvent('pointerup', { bubbles: true, button: 0, clientX: 52, clientY: 51 })); await flush();
assert.equal(state.selected, '', 'tapping empty canvas must clear selection');
assert.equal(host.querySelector('.toolbar-pop'), null, 'clearing selection must hide toolbar');

// --- 悬停事件与右键菜单事件 ---
item('b').element.dispatchEvent(new MouseEvent('mouseenter', { bubbles: false })); await flush();
assert.deepEqual(hovers.at(-1), { nodeId: 'b', label: 'b', kind: 'node' });
item('b').element.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 120, clientY: 80 })); await flush();
assert.equal(menus.at(-1).nodeId, 'b'); assert.equal(menus.at(-1).kind, 'node'); assert.equal(menus.at(-1).clientX, 120);
item('b').element.dispatchEvent(new MouseEvent('mouseleave', { bubbles: false })); await flush();
assert.deepEqual(hovers.at(-1), { nodeId: '', label: '', kind: '' });

// --- focusNode() 定位节点、分区及折叠分区内隐藏节点回退 ---
assert.equal(viewer.focusNode('a'), true);
assert.equal(viewer.focusNode('missing-id'), false);
state.groups = [
    { id: 'grp:1', label: 'Cluster 1', status: 'online' },
    { id: 'grp:2', label: 'Cluster 2', status: 'warning', collapsed: true }
];
await flush();
assert.equal(item('b').placed, false, 'node inside collapsed group must be hidden');
assert.equal(viewer.focusNode('b'), true, 'focusNode on node inside collapsed group must fall back to its group');

// --- 右下角悬浮控制条显隐切换（默认显示） ---
assert.ok(host.querySelector('[data-cg-target="tools"]'), 'zoom controls must be visible by default');
state.controls = false; await flush();
assert.equal(host.querySelector('[data-cg-target="tools"]'), null, 'controls=false must hide floating zoom controls');
state.controls = true; await flush();
assert.ok(host.querySelector('[data-cg-target="tools"]'), 'controls=true must restore floating zoom controls');

// --- 禁用、节点增删、动态高度、窄屏自动紧凑及销毁清理 ---
state.groups = []; state.groupMap = {}; state.showToolbar = false; state.edges = links; await flush();
state.selected = 'b'; await flush();
state.disabled = true; await flush(); item('a').element.click(); await flush(); assert.equal(state.selected, 'b');
state.disabled = false; state.ids = ['hub', 'a']; await flush();
assert.equal(state.selected, ''); assert.equal(viewer.scene.edges.length, 1); assert.equal(observers.size, 3);
state.ids = ['hub', 'a', 'b']; await flush(); assert.equal(item('b').placed, true);
const beforeHeight = viewer.scene.height;
state.description = 'Expanded details '.repeat(12); await flush();
for (const callback of observers.values()) callback(); await flush();
assert.ok(viewer.scene.height > beforeHeight);
state.invalid = true; await flush(); assert.equal(viewer.scene.nodes.length, 0);
state.invalid = false; await flush(); assert.ok([...viewer.access.items.values()].every(i => i.placed));
viewer.width = 380; viewer.schedule(); await flush();
assert.equal(viewer.compact, true); assert.ok(viewer.scene.height > viewer.scene.width);
state.ids = []; await flush(); assert.equal(viewer.scene.nodes.length, 0); assert.equal(observers.size, 1);
app.unmount(); await flush(); assert.equal(viewer.access.items, null); assert.equal(observers.size, 0);

// --- 样式层叠回归：.nodes 必须透传指针事件给底层分区头，节点卡片自身恢复响应，画布全铺且控制条悬浮 ---
const viewerCss = readFileSync(new URL('objviewer/style.scss', directory), 'utf8');
const itemCss = readFileSync(new URL('objviewer-item/style.scss', directory), 'utf8');
assert.ok(/\.nodes\s*\{[^}]*pointer-events:\s*none/.test(viewerCss), '.nodes layer must not block group headers');
assert.ok(/pointer-events:\s*auto/.test(itemCss), 'objviewer-item must keep pointer events enabled');
assert.ok(/\.view\s*\{[^}]*inset:\s*0\s*;/.test(viewerCss), '.view must fill the full wrap height without a bottom strip');
assert.ok(/\.tools\s*\{[^}]*z-index:\s*3/.test(viewerCss), '.tools must float above canvas below toolbar-pop');

console.log('Objviewer: unified auto layout, multi-row region wrapping with corridor orthogonal routing, grouped grids & collapsed retargeting, focus dimming, viewport-anchored floating toolbar, hover/contextmenu events, focusNode() targeting, motion, keyboard selection, disabled/removal/resize and lifecycle cleanup passed.');
