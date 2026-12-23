import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFile } from 'node:fs/promises';
import ts from 'typescript';
import { JSDOM } from 'jsdom';

const dom = new JSDOM('<!doctype html><body></body>');
const tasks = {};
let permission = async () => [true];
const notices = [];
const eventErrors = [];
const rootTasks = new Set();
const extract = (tree, name) => tree.statements.find(node => ts.isFunctionDeclaration(node) &&
    node.name?.text === name).getText(tree);
const coreSource = await readFile(new URL('../../lib/core.ts', import.meta.url), 'utf8');
const coreTree = ts.createSourceFile('core.ts', coreSource, ts.ScriptTarget.ES2022, true);
const coreScope = {
    exports: {}, sysId: 'system',
    lTask: { getOriginList: async () => tasks,
        getRuntime: (_current, id) => ({ permissions: rootTasks.has(id) ? ['root'] : [] }) },
    boot: { onWebMcpStatusChanged: (...args) => notices.push({ receiver: 'boot', status: args[0], argumentCount: args.length }),
        onError: (taskId, _formId, error) => eventErrors.push({ taskId, error }) },
};
vm.runInNewContext(ts.transpileModule(extract(coreTree, 'trigger'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText, coreScope);

/**
 * --- 运行实际源码，隔离测试中的任务和协议适配器 ---
 * @param path 源码路径
 * @param modules 模块替身
 * @param extra 运行环境
 * @returns 公开 API
 */
async function load(path, modules, extra = {}) {
    const source = await readFile(new URL(path, import.meta.url), 'utf8');
    const scope = { exports: {}, require: name => modules[name], AbortController, Blob, crypto: globalThis.crypto,
        document: dom.window.document, ...extra };
    vm.runInNewContext(ts.transpileModule(source, {
        compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
    }).outputText, scope);
    return scope.exports;
}

const toolHelper = await load('../../lib/tool/helper.ts', {});
const toolEncoding = await load('../../lib/tool/encoding.ts', {});
const tool = await load('../../lib/tool.ts', { './tool/helper.js': toolHelper, './tool/encoding.js': toolEncoding });
const sample = await load('../../lib/command/sample.ts', {});
const schema = await load('../../lib/command/schema.ts', {
    '../tool/helper.js': toolHelper,
    './sample': sample,
});
assert.equal(schema.isJson({ value: [1, null] }), true);
assert.equal(schema.isJson(1, undefined, 65), false);
const known = {};
assert.equal(schema.isJson(known, new Set([known])), false);
const guide = await load('../../lib/command/guide.ts', {});
const data = await load('../../lib/command/data.ts', { './schema': schema });
const webMcp = await load('../../lib/command/webmcp.ts', { './data': data });
let fileNow = Date.now();
const fileTimers = new Map();
let fileTimerId = 0;
let beforeFileRead;
const taskRuntime = {
    getOrigin: id => tasks[id], checkPermission: (...args) => permission(...args),
    getList: () => Object.values(tasks).map(item => ({ id: item.id, name: item.app.config.name })),
    createTimer: (id, callback, _delay, options) => {
        const timer = ++fileTimerId;
        tasks[id].timers[timer] = options.formId ?? '';
        fileTimers.set(timer, callback);
        return timer;
    },
    removeTimer: (id, timer) => { delete tasks[id].timers[timer]; fileTimers.delete(timer); },
};
const fileStore = await load('../../lib/command/file.ts', {
    '../task': taskRuntime,
    '../tool': { blob2DataUrl: async blob => {
        await beforeFileRead?.();
        return `data:application/octet-stream;base64,${Buffer.from(await blob.arrayBuffer()).toString('base64')}`;
    } },
}, {
    Date: class extends Date { static now() { return fileNow; } },
});
let native;
const guideWindow = {};
const command = await load('../../lib/command.ts', {
    './core': coreScope.exports,
    './tool': tool,
    './task': taskRuntime,
    './command/agent-guide': guideWindow,
    './command/schema': schema,
    './command/guide': guide,
    './command/data': data,
    './command/webmcp': webMcp,
    './command/file': fileStore,
    './native': { getCommandEntry: () => native.getCommandEntry(), getMcpInfo: current => native.getMcpInfo(current) },
});
const objectSchema = { type: 'object', additionalProperties: false };
const definition = (name, extra = {}) => ({ name, description: `Execute ${name}`, inputSchema: objectSchema,
    execute: () => command.success(null), ...extra });
const plain = value => JSON.parse(JSON.stringify(value));

const selectedCommands = new Map();
const publisher = webMcp.create({
    getCommands: id => [...selectedCommands.get(id)?.values() ?? []],
    isCurrent: (id, entry) => selectedCommands.get(id)?.get(entry.metadata.name) === entry,
    execute: async (_id, entry) => ({ ok: true, data: entry.id }),
});
const protocolEntry = id => ({ id, metadata: { name: 'same', description: 'Command', inputSchema: objectSchema } });
const originalEntry = protocolEntry(1);
selectedCommands.set('protocol', new Map([['same', originalEntry]]));
let oldRegistration;
let oldRegistrationSignal;
let completeOldRegistration;
const originalPublication = publisher.publish('protocol', { registerTool: (item, options) => {
    oldRegistration = item;
    oldRegistrationSignal = options.signal;
    return new Promise(resolve => { completeOldRegistration = resolve; });
} });
await Promise.resolve();
let replacementTool;
const newContext = { registerTool: item => { replacementTool = item; } };
const replacementPublication = publisher.publish('protocol', newContext);
assert.equal(oldRegistrationSignal.aborted, true);
assert.equal(await replacementPublication.pending, true);
completeOldRegistration();
assert.equal(await originalPublication.pending, false);
assert.equal(JSON.parse(await oldRegistration.execute({})).error.code, 'not-found');
assert.deepEqual(JSON.parse(await replacementTool.execute({})), { ok: true, data: 1 });
const staleTool = replacementTool;
selectedCommands.get('protocol').set('same', protocolEntry(2));
publisher.refresh('protocol');
assert.equal(await replacementPublication.pending, true);
assert.equal(JSON.parse(await staleTool.execute({})).error.code, 'not-found');
assert.deepEqual(JSON.parse(await replacementTool.execute({})), { ok: true, data: 2 });
selectedCommands.set('failed-protocol', new Map([['same', protocolEntry(3)]]));
const failedPublication = publisher.publish('failed-protocol', { registerTool: () => Promise.reject(new Error('No registration')) });
assert.equal(await failedPublication.pending, false);
selectedCommands.set('pending-protocol', new Map([['same', protocolEntry(4)]]));
let completePendingRegistration;
const pendingPublication = publisher.publish('pending-protocol', { registerTool: () =>
    new Promise(resolve => { completePendingRegistration = resolve; }) });
await Promise.resolve();
assert.deepEqual(plain(publisher.describe(['pending-protocol', 'protocol', 'failed-protocol'])), {
    registrationStatus: 'failed', publishedTaskIds: ['protocol'],
});
assert.deepEqual(plain(publisher.describe(['failed-protocol', 'pending-protocol', 'protocol'])), {
    registrationStatus: 'failed', publishedTaskIds: ['protocol'],
});
publisher.disconnect('pending-protocol');
completePendingRegistration();
assert.equal(await pendingPublication.pending, false);
publisher.disconnect('protocol');
publisher.disconnect('failed-protocol');

// --- 页面初始化不依赖 App 或公开命令；通知只有一个状态参数。 ---
command.init();
await new Promise(setImmediate);
assert.deepEqual(notices, [{ receiver: 'boot', status: 'unsupported', argumentCount: 1 }]);
command.init();
await new Promise(setImmediate);
assert.equal(notices.length, 1, 'initializing the same page state does not emit another event');

/**
 * --- 提供真实 Panel DOM 和多个 Form，便于核实销毁边界 ---
 * @param id 任务 ID
 * @returns 主 Form 对象
 */
function task(id) {
    const container = dom.window.document.createElement('div');
    container.dataset.taskId = id;
    container.dataset.formId = 'main';
    container.className = 'cg-form-wrap';
    container.innerHTML = '<div data-panel-id="panel"></div>';
    dom.window.document.body.append(container);
    const observer = receiver => ({
        onWebMcpStatusChanged: (...args) => notices.push({ receiver: `${id}:${receiver}`, status: args[0], argumentCount: args.length }),
        onError() {},
    });
    const current = { taskId: id, formId: 'main', ...observer('main') };
    const main = { closed: false, vroot: current, vapp: { _container: container } };
    tasks[id] = { id, appId: `net.example.${id}`, path: `/apps/${id}.cga`, class: observer('app'),
        forms: { main, other: { closed: false, vroot: observer('other') } }, threads: {}, timers: {},
        app: { config: { name: `App ${id}` }, package: { clear() {} } } };
    return current;
}

const first = task('first');
const second = task('second');
const nativeCommand = await load('../../lib/command/native.ts', {
    '../command': command, '../task': { getOrigin: id => tasks[id] },
});
// --- 连接设置只通过 Native 与 root 检查，并兼容尚未提供 MCP 的旧宿主。 ---
let nativeEnvironment = false;
let nativePermission = false;
let connection;
let entry;
let nativeQueries = 0;
let persistenceResult;
let persistenceArgs;
const nativeEvents = await load('../../lib/native/events.ts', {});
const hostStub = { dispatchOpenFiles: async () => true };
native = await load('../../lib/native.ts', {
    './native/events': nativeEvents,
    './host': hostStub,
    './host/native': { toStorageVfsPath: (p) => (p.startsWith('/storage/') ? p : `/storage${p}`) },
    '../clickgo': { isNative: () => nativeEnvironment },
    './core': {}, './tool': { random: () => 'test-session', 'RANDOM_LUNS': '' },
    './task': { getOrigin: id => tasks[id], checkPermission: async (_current, name) => {
        assert.equal(name, 'root');
        return [nativePermission];
    } },
    './command/native': nativeCommand,
}, { 'window': { '__CLICKGO_HOST__': {
    'protocolVersion': '4.0',
    takeBootToken: () => 'test-boot-token',
    on: () => () => {},
    off: () => {},
    invoke: async (token, command, payload) => {
        if (command === 'host.session.register') {
            return {
                'sessionToken': `session-${payload.appId}`,
                'taskId': payload.taskId,
                'appId': payload.appId,
                'granted': [],
                'pending': [],
            };
        }
        ++nativeQueries;
        if (command === 'host.commandEntry') {
            assert.equal(token, 'test-boot-token');
            return entry;
        }
        if (command.startsWith('storage.') || command.startsWith('secret.')) {
            const [area, action] = command.split('.');
            const appId = token.startsWith('session-') ? token.slice(8) : '';
            persistenceArgs = [appId, area, action, payload?.key, payload?.value];
            if (command === 'storage.get') {
                if (persistenceResult === undefined) { return undefined; }
                return persistenceResult === null ? { 'exists': false } : { 'exists': true, 'value': persistenceResult.value };
            }
            return persistenceResult;
        }
        assert.equal(command, 'mcp.info');
        return connection;
    },
} } });
native.initSysId('test-sys');
nativeEnvironment = true;
await native.registerTaskSession('test-sys', 'first', tasks.first.appId, ['root']);
await native.registerTaskSession('test-sys', 'second', tasks.second.appId, []);
nativeEnvironment = false;
assert.equal(await native.getMcpInfo(first), null);
nativeEnvironment = true;
assert.equal(await native.getMcpInfo(first), false);
assert.equal(nativeQueries, 0);
nativePermission = true;
assert.equal(await native.getMcpInfo(first), null);
connection = null;
assert.equal(await native.getMcpInfo(first), null);
connection = { 'transport': 'streamable-http', 'url': 'http://localhost/mcp', 'token': 'test' };
assert.deepEqual(await native.getMcpInfo(first), connection);

// --- 统一说明按实际环境生成；默认不查询凭据，网页入口不能绕过 root 导出。 ---
nativeEnvironment = false;
dom.reconfigure({ url: 'https://user:password@example.test/demo?session=private-query#private-hash' });
const browserInfo = await command.getAgentInfo(first);
assert.equal(browserInfo.browser.url, 'https://example.test/demo');
assert.equal(browserInfo.native, null);
assert.equal(browserInfo.http, null);
assert.equal(browserInfo.webMcp.status, 'unsupported');
assert.deepEqual(plain(browserInfo.apps), [{ id: 'first', name: 'App first' }]);
assert.equal(await command.getAgentInfo('missing'), null);
const browserGuide = await command.getAgentGuide(first);
assert.ok(browserGuide.includes("window['clickgo']['command']"));
assert.ok(browserGuide.includes('inputSchema'));
assert.ok(browserGuide.includes('WebMCP is not supported by this browser.'));
assert.equal(browserGuide.includes('Local MCP (stdio)'), false);
assert.ok(browserGuide.length < 450);
for (const secret of ['password', 'private-query', 'private-hash', 'App first', '"first"']) {
    assert.equal(browserGuide.includes(secret), false);
}
nativeEnvironment = true;
assert.equal(await native.getCommandEntry(), null, 'older Native hosts have no process entry');
entry = { name: 'Business software', platform: 'linux', command: '/software path/app', args: ['/source/index2.js'],
    startup: 'existing', mcp: { enabled: true, discovery: true } };
assert.deepEqual(await native.getCommandEntry(), entry);
const queriesBeforeGuide = nativeQueries;
const nativeGuide = await command.getAgentGuide(first);
assert.equal(nativeQueries, queriesBeforeGuide + 1, 'default export reads entry metadata, not HTTP credentials');
const configurations = [...nativeGuide.matchAll(/```json\n([\s\S]*?)\n```/g)].map(match => JSON.parse(match[1]));
assert.deepEqual(configurations.find(config => config.command && config.args.includes('--mcp')),
    { command: entry.command, args: [...entry.args, '--mcp'] });
assert.equal(configurations.length, 1, 'one process entry is enough; CLI discovers syntax with --help');
assert.ok(nativeGuide.includes('`--cli --help`'));
assert.ok(nativeGuide.length < 1000);
assert.equal(nativeGuide.includes('Bearer'), false);
assert.equal(nativeGuide.includes('"first"'), false);
assert.equal(nativeGuide.includes('App first'), false);
assert.equal(await command.getAgentGuide(second), nativeGuide, 'shareable guidance must not contain per-App IDs');
entry.startup = 'auto';
assert.ok((await command.getAgentGuide(first)).includes('automatically open'));
entry.startup = 'existing';
nativePermission = false;
assert.equal(await command.getAgentGuide(first, { includeMcpCredentials: true }), false);
assert.equal(await command.getAgentInfo(undefined, { includeMcpCredentials: true }), false);
nativePermission = true;
connection.token = 'explicit-test-credential';
assert.ok((await command.getAgentGuide(first, { includeMcpCredentials: true })).includes('Bearer explicit-test-credential'));
const publicBridge = command.createPageBridge();
assert.equal((await publicBridge.getAgentInfo('first', { includeMcpCredentials: true })).http, null);
assert.equal((await publicBridge.getAgentGuide('first', { includeMcpCredentials: true })).includes(connection.token), false);
entry = undefined;
const legacyGuide = await command.getAgentGuide(first, { includeMcpCredentials: true });
assert.ok(legacyGuide.includes('HTTP MCP'));
assert.equal(legacyGuide.includes('Local MCP (stdio)'), false);
let releaseEntry;
entry = new Promise(resolve => { releaseEntry = resolve; });
const staleGuide = command.getAgentGuide(second);
tasks.second.ending = true;
releaseEntry(null);
assert.equal(await staleGuide, null, 'an App exiting during Native IPC must not be exported');
tasks.second.ending = false;
entry = undefined;
nativeEnvironment = false;
const panel = { ...first, panelId: 'panel' };
assert.equal(command.register(first, definition('shared', { execute: () => command.success('first') })), true);
assert.equal(command.register(second, definition('shared', { execute: () => command.success('second') })), true);
assert.equal((await command.execute(first, 'shared')).data, 'first');
assert.equal((await command.execute(second, 'shared')).data, 'second');
assert.equal(command.register(first, definition('shared')), false);
assert.equal(command.register('missing', definition('absent')), false);
assert.equal(command.register(first, definition('invalid name')), false);
assert.equal(command.register(first, definition('bad-title', { title: 1 })), false);
assert.equal(command.register(first, definition('bad-hint', { annotations: { readOnlyHint: 'true' } })), false);
assert.equal(command.register(first, definition('bad-permission', { permissions: 'root' })), false);
assert.equal(command.register(first, definition('bad-enabled', { enabled: true })), false);
assert.equal(command.register(first, definition('bad-output-schema', { outputSchema: false })), false);

// --- Schema 不支持的约束不能静默跳过；不补默认值、不转换参数类型。 ---
for (const inputSchema of [
    { type: 'object', format: 'email' }, { type: 'object', $schema: 1 },
    { type: 'object', properties: { value: 42 } }, { type: 'object', required: ['value', 'value'] },
    { type: 'object', enum: [{ a: 1, b: 2 }, { b: 2, a: 1 }] },
    { type: 'object', $ref: 'https://example.invalid/schema' },
    { type: 'object', properties: { value: { pattern: '[' } } },
    { type: 'object', properties: { value: { type: ['string', 'null'] } } },
    { type: 'object', not: { $ref: '#' } },
]) {
    assert.equal(command.register(first, definition('bad-schema', { inputSchema })), false);
}
const params = {
    type: 'object', properties: {
        amount: { type: 'integer', minimum: 1, maximum: 10, default: 2 },
        label: { type: 'string', minLength: 1, maxLength: 1, pattern: '^.$' },
    }, required: ['amount', 'label'], additionalProperties: false,
};
let received;
assert.equal(command.register(first, definition('validated', {
    inputSchema: params, exposed: true,
    execute: args => { received = args; return command.success(args); },
})), true);
params.properties.amount.minimum = 99;
for (const args of [{}, { amount: '2', label: 'a' }, { amount: 0, label: 'a' }, { amount: 2, label: '' },
    { amount: 2, label: 'ab' }, { amount: 2, label: 'a', extra: true }, [], null,
    { amount: NaN, label: 'a' }, { amount: 2, label: undefined }, new Date(),
    { amount: 2, label: 'a', nested: new Array(1) }]) {
    assert.equal((await command.execute(first, 'validated', args)).error.code, 'invalid-input');
}
const getter = { label: 'a', get amount() { assert.fail('Input getters must not be executed'); } };
assert.equal((await command.execute(first, 'validated', getter)).error.code, 'invalid-input');
const cycle = {};
cycle.self = cycle;
assert.equal(tool.isJson(cycle), false);
assert.equal(tool.isJson({ n: Infinity }), false);
assert.equal(tool.isJson([,]), false);
const array = [1];
array.extra = 2;
assert.equal(tool.isJson(array), false);
const args = { amount: 2, label: '🧵' };
const result = await command.execute(first, 'validated', args);
assert.deepEqual(plain(result), { ok: true, data: args });
received.amount = 3;
assert.equal(args.amount, 2);
assert.equal(result.data.amount, 2);
const infos = command.list(first);
infos.find(info => info.name === 'validated').inputSchema.properties.amount.minimum = 100;
assert.equal((await command.execute(first, 'validated', args)).ok, true);

// --- 标准组合、本地引用、布尔子 schema 和对象相等语义。 ---
const nested = { type: 'object', $defs: { item: { type: 'string', enum: ['x', 'y'] } },
    properties: {
        values: { type: 'array', items: { $ref: '#/$defs/item' }, minItems: 1, maxItems: 2, uniqueItems: true },
        choice: { oneOf: [{ const: 1 }, { const: 2 }] },
        limit: { allOf: [{ type: 'number', exclusiveMinimum: 0 }, { exclusiveMaximum: 3 }] },
        optional: { anyOf: [{ type: 'null' }, { type: 'boolean' }], not: { const: false } },
        impossible: false,
    }, required: ['values'], additionalProperties: false };
assert.equal(schema.check(nested), null);
assert.equal(schema.validate({ values: ['x', 'y'], choice: 2, limit: 1, optional: null }, nested), null);
for (const input of [{ values: ['x', 'x'] }, { values: [] }, { values: ['z'] }, { values: ['x'], choice: 3 },
    { values: ['x'], limit: 0 }, { values: ['x'], limit: 3 }, { values: ['x'], optional: false },
    { values: ['x'], impossible: null }]) {
    assert.notEqual(schema.validate(input, nested), null);
}
assert.equal(schema.validate({ b: 2, a: 1 }, { enum: [{ a: 1, b: 2 }] }), null);
assert.notEqual(schema.validate([{ a: 1, b: 2 }, { b: 2, a: 1 }], { uniqueItems: true }), null);
assert.notEqual(schema.validate({}, { required: ['toString'] }), null);
assert.notEqual(schema.validate(JSON.parse('{"__proto__": 1}'), objectSchema), null);
const recursive = { anyOf: [{ type: 'null' }, { type: 'object', properties: { next: { $ref: '#' } },
    required: ['next'], additionalProperties: false }] };
assert.equal(schema.check(recursive), null);
assert.equal(schema.validate({ next: { next: null } }, recursive), null);
assert.notEqual(schema.validate({}, { anyOf: [{ $ref: '#' }, { $ref: '#' }] }), null);
assert.notEqual(schema.check({ anyOf: [{ $ref: '#' }, { $ref: '#' }] }), null);
const pointers = { $defs: { 'a/b ~': { type: 'number' } }, $ref: '#/$defs/a~1b%20~0' };
assert.equal(schema.check(pointers), null);
assert.equal(schema.validate(2, pointers), null);
assert.notEqual(schema.check({ $ref: '#/$defs/~2', $defs: { '~2': {} } }), null);

// --- 生成值须能通过命令执行时的校验，包括嵌套字段和声明的可选参数。 ---
const sampleSchema = {
    type: 'object', additionalProperties: false, required: ['tags', 'ratio', 'code', 'limit', 'count', 'title'],
    $defs: { tag: { type: 'string', enum: ['left', 'right'] } },
    properties: {
        tags: { type: 'array', uniqueItems: true, minItems: 2, maxItems: 2, items: { $ref: '#/$defs/tag' } },
        ratio: { type: 'number', allOf: [{ exclusiveMinimum: 0.25 }, { exclusiveMaximum: 0.3 }] },
        code: { type: 'string', pattern: '^[A-Z]{2}[0-9]{3}$' },
        limit: { type: 'integer', minimum: 5.5, maximum: 6.5 },
        count: { type: 'integer', minimum: 1, default: 8 },
        title: { type: 'string', minLength: 2, examples: ['', 'Demo'] },
        options: { type: 'object', properties: { enabled: { const: false } }, required: ['enabled'] },
    },
};
const exampleArgs = schema.sampleInput(sampleSchema);
assert.ok(exampleArgs);
assert.equal(data.readInput(exampleArgs, sampleSchema).ok, true);
assert.deepEqual(plain(exampleArgs.tags).sort(), ['left', 'right']);
assert.match(exampleArgs.code, /^[A-Z]{2}[0-9]{3}$/);
assert.equal(exampleArgs.limit, 6);
assert.equal(exampleArgs.count, 8);
assert.equal(exampleArgs.title, 'Demo');
assert.deepEqual(plain(exampleArgs.options), { enabled: false });
const composed = { ...nested, required: ['values', 'choice', 'limit', 'optional'] };
assert.equal(data.readInput(schema.sampleInput(composed), composed).ok, true);
assert.deepEqual(plain(schema.sampleInput(objectSchema)), {});
const prototypeKey = JSON.parse('{"type":"object","properties":{"__proto__":{"const":"ok"}},"required":["__proto__"]}');
assert.equal(Object.hasOwn(schema.sampleInput(prototypeKey), '__proto__'), true);
const impossibleSchema = { type: 'object', properties: { x: false }, required: ['x'] };
assert.equal(schema.sampleInput(impossibleSchema), null);

// --- 面板只填当前命令的输入框；保留失败前的草稿，由用户另行触发执行。 ---
const paletteAlerts = [];
let testPalette;
const panelModule = await load('../../lib/command/palette.ts', {
    '../command': command, './schema': schema, '../tool': tool,
    '../form': {
        AbstractForm: class { watch() {} },
        get: () => first,
        alert: message => paletteAlerts.push(message),
        create: async (_current, Form) => {
            testPalette = Object.assign(new Form(), { locale: 'en', showDialog() { this.onMounted(); } });
            return testPalette;
        },
    },
});
assert.equal(command.register(first, definition('no-sample', { inputSchema: impossibleSchema })), true);
await panelModule.showPalette(first);
testPalette.selected = ['validated'];
received = undefined;
testPalette.generateArgs();
const generatedText = testPalette.args;
const generatedArgs = JSON.parse(generatedText);
assert.equal(generatedText, JSON.stringify(generatedArgs, null, 2));
assert.equal(generatedArgs.amount, 2);
assert.equal(received, undefined);
await testPalette.submit();
assert.deepEqual(plain(received), generatedArgs);
testPalette.selected = ['no-sample'];
testPalette.args = '{"x":"draft"}';
testPalette.generateArgs();
assert.equal(testPalette.args, '{"x":"draft"}');
assert.equal(paletteAlerts.length, 1);
testPalette.selected = ['shared'];
testPalette.generateArgs();
assert.deepEqual(JSON.parse(testPalette.args), {});
command.unregister(first, 'no-sample');

// --- 桥接只公开明确允许的命令，绑定实例且不可被调用方改写。 ---
const bridge = command.createBridge(first);
assert.equal(Object.isFrozen(bridge), true);
assert.deepEqual(plain(bridge.list().map(info => info.name)), ['validated']);
assert.equal((await bridge.execute('shared')).error.code, 'not-found');
assert.equal((await bridge.execute('validated', args)).ok, true);
let context;
command.register(first, definition('source', { exposed: true, execute: (input, ctx) => {
    context = ctx;
    return command.success(ctx.source);
} }));
assert.equal((await command.execute(first, 'source')).data, 'user');
assert.equal((await bridge.execute('source')).data, 'agent');
assert.equal(context.taskId, 'first');

// --- 直接代理入口保留来源、公开范围及输入校验，与可复用桥接共享执行器。 ---
assert.equal((await command.executeAgent('first', 'source')).data, 'agent');
assert.equal((await command.executeAgent('first', 'shared')).error.code, 'not-found');
assert.equal((await command.executeAgent('first', 'validated', {})).error.code, 'invalid-input');
const cancelledAgent = new AbortController();
cancelledAgent.abort();
assert.equal((await command.executeAgent('first', 'source', {}, { 'signal': cancelledAgent.signal })).error.code,
    'cancelled');

// --- Native 按 taskId 直接读取与执行公开命令，不为单次请求创建桥接。 ---
const nativeApps = await nativeCommand.invoke({ method: 'listTasks', id: 'apps' });
assert.equal(nativeApps.data.length, 2);
assert.equal((await nativeCommand.invoke({ method: 'list', id: 'list', taskId: 'first' })).data.length, 2);
assert.equal((await nativeCommand.invoke({ method: 'execute', id: 'source', taskId: 'first', name: 'source' })).data, 'agent');
assert.equal((await nativeCommand.invoke({ method: 'execute', id: 'private', taskId: 'first', name: 'shared' })).error.code,
    'not-found');
assert.equal((await nativeCommand.invoke({ method: 'execute', id: 'missing', taskId: 'gone', name: 'source' })).error.code,
    'unavailable');

// --- 网页入口覆盖所有 App；私有命令、跨任务同名命令与原有鉴权保持边界。 ---
const pageBridge = command.createPageBridge();
assert.equal(Object.isFrozen(pageBridge), true);
assert.deepEqual(plain(pageBridge.listTasks()), [{ id: 'first', name: 'App first' }, { id: 'second', name: 'App second' }]);
assert.deepEqual(plain(command.listTasks()), plain(pageBridge.listTasks()));
assert.deepEqual(plain(pageBridge.list('first').map(info => info.name)), ['validated', 'source']);
assert.deepEqual(plain(pageBridge.list('missing')), []);
assert.equal((await pageBridge.execute('first', 'shared')).error.code, 'not-found');
assert.equal((await pageBridge.execute('missing', 'source')).error.code, 'not-found');
assert.equal((await pageBridge.execute('first', 'source')).data, 'agent');
assert.equal((await pageBridge.execute('first', 'validated', {})).error.code, 'invalid-input');
for (const current of [first, second]) {
    command.register(current, definition('page-shared', { exposed: true,
        execute: (input, ctx) => command.success(ctx.taskId) }));
}
assert.equal((await pageBridge.execute('first', 'page-shared')).data, 'first');
assert.equal((await pageBridge.execute('second', 'page-shared')).data, 'second');
assert.equal((await command.executeAgent('first', 'page-shared')).data, 'first');
assert.equal((await command.executeAgent('second', 'page-shared')).data, 'second');
command.register(first, definition('page-protected', { exposed: true, permissions: ['native.form'] }));
permission = async () => [false];
assert.equal((await pageBridge.execute('first', 'page-protected')).error.code, 'permission-denied');
assert.equal((await command.executeAgent('first', 'page-protected')).error.code, 'permission-denied');
permission = async () => [true];
tasks.second.ending = true;
assert.equal(pageBridge.listTasks().some(info => info.id === 'second'), false);
assert.equal(command.listTasks().some(info => info.id === 'second'), false);
assert.deepEqual(plain(pageBridge.list('second')), []);
assert.equal((await pageBridge.execute('second', 'page-shared')).error.code, 'unavailable');
tasks.second.ending = false;
command.unregister(first, 'page-shared');
command.unregister(second, 'page-shared');
command.unregister(first, 'page-protected');

// --- 权限检查期间就占用命令；权限返回后重新确认业务状态。 ---
let allow;
let enabled = true;
permission = () => new Promise(resolve => { allow = resolve; });
command.register(first, definition('protected', { permissions: ['native.form'], enabled: () => enabled }));
const pending = command.execute(first, 'protected');
assert.equal(command.list(first).find(info => info.name === 'protected').running, 1);
assert.equal((await command.execute(first, 'protected')).error.code, 'unavailable');
enabled = false;
allow([true]);
assert.equal((await pending).error.code, 'unavailable');
assert.equal(command.list(first).find(info => info.name === 'protected').running, 0);
enabled = true;
permission = async () => [false];
assert.equal((await command.execute(first, 'protected')).error.code, 'permission-denied');
permission = async () => [true];
assert.equal((await command.execute(first, 'protected')).ok, true);
command.register(first, definition('disabled', { enabled: () => 'Select a document' }));
assert.equal((await command.execute(first, 'disabled')).error.message, 'Select a document');

// --- 可恢复的插件异常、错误结果、输出约束和取消不会遗留占用。 ---
command.register(first, definition('reject', { execute: () => Promise.reject(new Error('private path')) }));
assert.deepEqual(plain(await command.execute(first, 'reject')),
    { ok: false, error: { code: 'execution-failed', message: 'Command execution failed' } });
assert.equal(command.list(first).find(info => info.name === 'reject').running, 0);
command.register(first, definition('business-error', { execute: () => command.failure('document-missing', 'Open a document') }));
assert.equal((await command.execute(first, 'business-error')).error.code, 'document-missing');
for (const output of [undefined, { ok: true }, { ok: false, error: { code: '' } }, { ok: 1, data: null },
    { ok: true, data: new Date() }]) {
    command.register(first, definition('bad-output', { execute: () => output }));
    assert.equal((await command.execute(first, 'bad-output')).error.code, 'invalid-output');
    command.unregister(first, 'bad-output');
}
command.register(first, definition('output-schema', { outputSchema: { type: 'object', required: ['value'] },
    execute: () => command.success({}) }));
assert.equal((await command.execute(first, 'output-schema')).error.code, 'invalid-output');
let finish;
let runningSignal;
command.register(first, definition('slow', { execute: (input, ctx) => {
    runningSignal = ctx.signal;
    return new Promise(resolve => { finish = resolve; });
} }));
const cancel = new AbortController();
cancel.abort();
assert.equal((await command.execute(first, 'slow', {}, { signal: cancel.signal })).error.code, 'cancelled');
const activeCancel = new AbortController();
const slow = command.execute(first, 'slow', {}, { signal: activeCancel.signal });
activeCancel.abort();
assert.equal(runningSignal.aborted, true);
finish(command.success(null));
assert.equal((await slow).error.code, 'cancelled');
assert.equal(command.list(first).find(info => info.name === 'slow').running, 0);

// --- Native 跨进程取消只影响指定请求，执行结束后释放请求与命令占用。 ---
command.register(first, definition('native-slow', { exposed: true, execute: (input, ctx) => {
    runningSignal = ctx.signal;
    return new Promise(resolve => { finish = resolve; });
} }));
const nativeSlow = nativeCommand.invoke({ method: 'execute', id: 'slow-id', taskId: 'first', name: 'native-slow' });
await Promise.resolve();
assert.equal((await nativeCommand.invoke({ method: 'execute', id: 'slow-id', taskId: 'first', name: 'native-slow' })).error.code,
    'invalid-input');
await nativeCommand.invoke({ method: 'cancel', id: 'other-id' });
assert.equal(runningSignal.aborted, false);
await nativeCommand.invoke({ method: 'cancel', id: 'slow-id' });
assert.equal(runningSignal.aborted, true);
finish(command.success(null));
assert.equal((await nativeSlow).error.code, 'cancelled');
assert.equal(command.list(first).find(info => info.name === 'native-slow').running, 0);
command.unregister(first, 'native-slow');
const concurrent = [];
command.register(first, definition('parallel', { concurrent: true, execute: () =>
    new Promise(resolve => concurrent.push(resolve)) }));
const parallel = [command.execute(first, 'parallel'), command.execute(first, 'parallel')];
assert.equal(command.list(first).find(info => info.name === 'parallel').running, 2);
for (const resolve of concurrent) {
    resolve(command.success(null));
}
assert.equal((await Promise.all(parallel)).every(value => value.ok), true);

// --- WebMCP 自动接入、能力检测、共享执行、注册变化和迟到发布。 ---
assert.equal(await command.connectWebMcp(first), false);
const published = new Map();
const controllers = new Map();
dom.window.document.modelContext = { registerTool: async (tool, options) => {
    published.set(tool.name, tool);
    controllers.set(tool.name, options.signal);
    options.signal.addEventListener('abort', () => published.delete(tool.name), { once: true });
} };
task('root-observer');
rootTasks.add('root-observer');
task('other-observer');
const automatic = task('automatic');
command.init();
await new Promise(setImmediate);
for (const receiver of ['boot', 'automatic:app', 'automatic:main', 'automatic:other', 'root-observer:app',
    'other-observer:app', 'other-observer:main', 'other-observer:other']) {
    assert.deepEqual(notices.filter(notice => notice.receiver === receiver && notice.status === 'ready'),
        [{ receiver, status: 'ready', argumentCount: 1 }],
        'the page interface becomes ready before any tools, for ordinary Apps and root Apps alike');
}
const pageReadyNotices = notices.length;
command.register(automatic, definition('private'));
assert.equal((await command.getAgentInfo(automatic)).webMcp.status, 'ready');
assert.equal((await command.getAgentInfo(automatic)).webMcp.registrationStatus, 'idle');
assert.equal(published.size, 0, 'private commands do not create WebMCP tools');
let automaticValue = 0;
command.register(automatic, definition('automatic.add', { exposed: true,
    execute: () => command.success(++automaticValue) }));
command.register(automatic, definition('automatic.read', { exposed: true,
    execute: () => command.success(automaticValue) }));
await new Promise(setImmediate);
const automaticInfo = await command.getAgentInfo(automatic);
assert.equal(automaticInfo.webMcp.status, 'ready');
assert.equal(automaticInfo.webMcp.registrationStatus, 'ready');
assert.deepEqual(plain(automaticInfo.webMcp.publishedTaskIds), ['automatic']);
assert.equal(published.size, 2, 'public commands register without any business connection call');
assert.equal(notices.length, pageReadyNotices, 'publishing App tools does not change page integration status');
const privateChanges = notices.length;
command.register(automatic, definition('private-next'));
command.unregister(automatic, 'private-next');
await new Promise(setImmediate);
assert.equal(notices.length, privateChanges, 'private commands do not restart WebMCP registration');
const automaticTool = [...published.values()].find(tool => tool.name.endsWith('_automatic.add'));
assert.equal(JSON.parse(await automaticTool.execute({})).data, 1);
assert.equal((await command.execute(automatic, 'automatic.read')).data, 1,
    'automatically published tools use the same executor as UI commands');
command.unregister(automatic, 'automatic.add');
await new Promise(setImmediate);
assert.equal(published.size, 1, 'unregister automatically revokes a tool');
command.unregister(automatic, 'automatic.read');
await new Promise(setImmediate);
assert.equal((await command.getAgentInfo(automatic)).webMcp.status, 'ready');
assert.equal((await command.getAgentInfo(automatic)).webMcp.registrationStatus, 'idle');
assert.equal(notices.length, pageReadyNotices, 'removing the last tool does not disconnect the page');
command.clear(automatic);
await new Promise(setImmediate);
assert.equal(published.size, 0, 'App cleanup revokes its tools without business teardown');
assert.equal(JSON.parse(await automaticTool.execute({})).error.code, 'not-found');

// --- 原接入方法仍可显式重同步，但默认发布不依赖它。 ---
assert.equal(await command.connectWebMcp(first), true);
const webInfo = await command.getAgentInfo(first);
assert.equal(webInfo.webMcp.supported, true);
assert.equal(webInfo.webMcp.status, 'ready');
assert.deepEqual(plain(webInfo.webMcp.publishedTaskIds), ['first']);
assert.equal(published.size, 2);
const sourceTool = [...published.values()].find(tool => tool.name.endsWith('_source'));
assert.equal(JSON.parse(await sourceTool.execute({})).data, 'agent');
const toolCancel = new AbortController();
toolCancel.abort();
assert.equal(JSON.parse(await sourceTool.execute({}, { signal: toolCancel.signal })).error.code, 'cancelled');
command.unregister(first, 'source');
await command.connectWebMcp(first);
assert.equal(published.size, 1);
assert.equal(JSON.parse(await sourceTool.execute({})).error.code, 'not-found');
command.register(second, definition('validated', { exposed: true }));
await new Promise(setImmediate);
assert.equal(published.size, 2, 'same names from different instances do not collide');
const oldTool = [...published.values()].find(tool => tool.name.includes('first'));
command.disconnectWebMcp(first);
assert.deepEqual(plain((await command.getAgentInfo(first)).webMcp.publishedTaskIds), []);
assert.equal((await command.getAgentInfo(first)).webMcp.status, 'ready');
assert.equal(published.size, 1);
assert.equal(JSON.parse(await oldTool.execute(args)).error.code, 'not-found');
assert.equal((await bridge.execute('validated', args)).ok, true);
command.disconnectWebMcp(second);

let releaseRegistration;
let registrations = 0;
let delayedSignal;
dom.window.document.modelContext = { registerTool: (tool, options) => {
    ++registrations;
    delayedSignal = options.signal;
    return new Promise(resolve => { releaseRegistration = resolve; });
} };
const delayed = task('delayed');
command.register(delayed, definition('first', { exposed: true }));
await Promise.resolve();
const pendingInfo = await command.getAgentInfo(delayed);
assert.equal(pendingInfo.webMcp.status, 'ready');
assert.equal(pendingInfo.webMcp.registrationStatus, 'registering');
assert.deepEqual(plain(pendingInfo.webMcp.publishedTaskIds), [], 'pending tools are not reported as published');
command.register(delayed, definition('later', { exposed: true }));
command.clear(delayed);
releaseRegistration();
await new Promise(setImmediate);
assert.equal(delayedSignal.aborted, true);
assert.equal(registrations, 1, 'disconnect prevents publishing the next tool after an awaited registration');
assert.equal((await command.getAgentInfo(delayed)).webMcp.status, 'ready');
assert.equal((await command.getAgentInfo(delayed)).webMcp.registrationStatus, 'idle');
assert.equal(notices.length, pageReadyNotices, 'late registration and cancellation do not emit page state changes');
let registrationFails = true;
dom.window.document.modelContext = { registerTool: () => registrationFails
    ? Promise.reject(new Error('registration unavailable')) : undefined };
command.register(second, definition('retry', { exposed: true }));
await new Promise(setImmediate);
assert.equal((await command.getAgentInfo(second)).webMcp.registrationStatus, 'failed');
assert.ok((await command.getAgentGuide(second)).includes('WebMCP tool registration failed'));
assert.equal((await command.getAgentInfo()).webMcp.registrationStatus, 'failed', 'diagnostics retain App registration failures');
for (const current of [undefined, first, second, automatic]) {
    assert.equal((await command.getAgentInfo(current)).webMcp.status, 'ready',
        'page readiness is shared across App selection, including an App with failed tools');
}
assert.equal(notices.length, pageReadyNotices, 'a tool failure is not a browser disconnection');
registrationFails = false;
command.register(second, definition('next', { exposed: true }));
await new Promise(setImmediate);
assert.equal((await command.getAgentInfo(second)).webMcp.registrationStatus, 'ready', 'new public commands automatically retry failed registration');
assert.equal(await command.connectWebMcp(second), true, 'explicit resynchronization remains compatible');
tasks.second.ending = true;
assert.equal(await command.connectWebMcp(second), false, 'an exiting App cannot publish tools');
tasks.second.ending = false;
command.disconnectWebMcp(second);
assert.equal(notices.length, pageReadyNotices, 'retry and App tool withdrawal do not emit page state changes');

// --- 实际全局分发：关闭/退出隔离、异步回调互不等待、同步和异步异常均隔离。 ---
const eventOwner = task('event-owner');
tasks['event-owner'].forms.other.closed = true;
tasks['root-observer'].ending = true;
const beforeEvent = notices.length;
let finishObserver;
tasks['event-owner'].class.onWebMcpStatusChanged = () => new Promise(resolve => { finishObserver = resolve; });
await coreScope.exports.trigger('webMcpStatusChanged', 'unsupported');
assert.ok(notices.slice(beforeEvent).some(notice => notice.receiver === 'event-owner:main'),
    'an asynchronous App callback must not delay Form delivery');
assert.equal(notices.slice(beforeEvent).some(notice => notice.receiver === 'event-owner:other' ||
    notice.receiver.startsWith('root-observer:')), false, 'closed Forms and exiting Apps are skipped');
finishObserver();
tasks['root-observer'].ending = false;
tasks['event-owner'].class.onWebMcpStatusChanged = () => Promise.reject(new Error('Observer rejected'));
tasks['event-owner'].forms.other.closed = false;
tasks['event-owner'].forms.other.vroot.onWebMcpStatusChanged = () => JSON.parse('invalid observer result');
await coreScope.exports.trigger('webMcpStatusChanged', 'ready');
await new Promise(setImmediate);
assert.equal(eventErrors.length, 2, 'observer errors are forwarded without interrupting other delivery');
assert.ok(eventErrors.every(error => error.taskId === 'event-owner'));
const beforeInvalidEvent = notices.length;
await coreScope.exports.trigger('webMcpStatusChanged', 'invalid-status');
await coreScope.exports.trigger('webMcpStatusChanged', 'registering');
await coreScope.exports.trigger('webMcpStatusChanged', 'failed');
await coreScope.exports.trigger('webMcpStatusChanged', eventOwner.taskId, 'ready');
assert.equal(notices.length, beforeInvalidEvent, 'invalid state cannot enter the global event pipeline');
delete tasks['event-owner'];

const previousContext = dom.window.document.modelContext;
delete dom.window.document.modelContext;
command.disconnectWebMcp(delayed);
assert.equal((await command.getAgentInfo(delayed)).webMcp.status, 'unsupported');
assert.equal((await command.getAgentInfo(delayed)).webMcp.registrationStatus, null);
dom.window.document.modelContext = previousContext;

const unsupportedOwner = task('unsupported-owner');
command.register(unsupportedOwner, definition('published', { exposed: true }));
await new Promise(setImmediate);
delete dom.window.document.modelContext;
command.init();
command.disconnectWebMcp(unsupportedOwner);
await new Promise(setImmediate);
assert.equal(notices.filter(notice => notice.receiver === 'unsupported-owner:main')
    .at(-1).status, 'unsupported',
    'only an actual page capability change reports unsupported');
dom.window.document.modelContext = previousContext;
command.clear(unsupportedOwner);
delete tasks['unsupported-owner'];

// --- 运行实际 Form.remove、Panel.removePanel 和 task.end，检查生命周期集成。 ---
const formSource = await readFile(new URL('../../lib/form/remove.ts', import.meta.url), 'utf8');
const formTree = ts.createSourceFile('remove.ts', formSource, ts.ScriptTarget.ES2022, true);
const createSource = await readFile(new URL('../../lib/form/create.ts', import.meta.url), 'utf8');
const createTree = ts.createSourceFile('create.ts', createSource, ts.ScriptTarget.ES2022, true);
const callbacks = [];
const lifecycleScope = {
    exports: {}, sysId: 'system', state: { sysId: 'system' }, list: tasks, runtime: {}, frameMaps: {}, trays: {},
    lTask: { getOrigin: id => tasks[id], getRuntime: () => ({ dialogFormIds: [] }) },
    lCommand: command, lCore: { trigger: async () => {} },
    lDom: { is: { transition: true }, findParentByClass: element => element.closest('.cg-form-wrap'),
        removeStyle() {}, clearWatchStyle() {}, clearWatchProperty() {}, clearWatchPosition() {},
        removeFromStyleList() {}, clearWatchSize() {}, clearWatch() {}, pruneDetachedWatchers() {} },
    lNative: { clear() {} }, lHost: { getWindowDriver: () => null, releaseTaskResources() {} }, lControl: { clearComponents() {} },
    clickgo: { isNative: () => false }, clearSystem: async () => {},
    getTaskId: id => id === 'main' ? 'first' : '', getPopElement: () => null, registerFormDom() {}, unregisterFormDom() {},
    setTimeout: callback => callbacks.push(callback),
    clearTimeout() {}, cancelAnimationFrame() {}, activePanels: {}, cleanupPop() {}, restoreFocusAfterHide() {},
    restoreFocusAfterTaskEnd() {}, unregisterPanelRoot() {}, registerPanelRoot() {}, elements: { popList: { querySelector: () => null } },
    lForm: { elements: { list: { querySelectorAll: () => [] } }, activePanels: {} },
};
vm.runInNewContext(ts.transpileModule(extract(formTree, 'hideForm') + '\n' + extract(formTree, 'remove') + '\n' + extract(formTree, 'removePanel'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText, lifecycleScope);
command.register(panel, definition('panel-command'));
command.register(first, definition('form-command'));
const panelContainer = tasks.first.forms.main.vapp._container.querySelector('[data-panel-id]');
const panelApp = { _container: panelContainer, unmount() { command.clearOwner('first', 'main', 'panel'); } };
assert.equal(lifecycleScope.exports.removePanel('panel', panelApp, tasks.first.forms.main.vapp._container), true);
assert.equal(command.list(first).some(info => info.name === 'panel-command'), false);
assert.equal(command.list(first).some(info => info.name === 'form-command'), true);
assert.equal(command.register(panel, definition('stale-panel')), false);
tasks.first.forms.main.vroot.$refs = { form: { title: 'Main', iconDataUrl: '', $data: {} } };
assert.equal(lifecycleScope.exports.remove('main'), true);
assert.equal(command.list(first).length, 0, 'commands revoked before closing animation finishes');
assert.equal(pageBridge.list('first').length, 0);
assert.equal(callbacks.length, 1);
assert.equal(command.register(first, definition('stale-form')), false);

// --- Panel 的真正 Vue 卸载回调负责清理，不依赖使用者手工解除注册。 ---
const panelHooks = [];
const visit = node => {
    if (ts.isPropertyAssignment(node) && ['beforeUnmount', 'unmounted'].includes(node.name.text) &&
        node.initializer.getText(createTree).includes('clearOwner(t.id, formId, panelId)')) {
        panelHooks.push(node.initializer.getText(createTree));
    }
    ts.forEachChild(node, visit);
};
visit(createTree);
assert.equal(panelHooks.length, 2);
const hookScope = { ...lifecycleScope, t: tasks.second, formId: 'main', panelId: 'panel' };
command.register({ ...second, panelId: 'panel' }, definition('owned-panel'));
for (const hook of panelHooks) {
    const callback = vm.runInNewContext(ts.transpileModule(`const hook = ${hook};`, {
        compilerOptions: { target: ts.ScriptTarget.ES2022 },
    }).outputText + '\nhook;', { ...hookScope });
    await callback.call({ onBeforeUnmount() {}, onUnmounted() {}, $nextTick: async () => {} });
}
assert.equal(command.list(second).some(info => info.name === 'owned-panel'), false);

const taskSource = await readFile(new URL('../../lib/task.ts', import.meta.url), 'utf8');
const taskTree = ts.createSourceFile('task.ts', taskSource, ts.ScriptTarget.ES2022, true);

// --- 通过公开窗口入口挂载接入说明，使用真实命令注册和页面级事件。 ---
const guideForms = new Map();
const paletteRequests = [];
let clipboardText;
let allowCopy = true;
let guideSnapshots = 0;
const copyAlerts = [];
const clipboard = { writeText: async value => {
    if (!allowCopy) throw new Error('Clipboard unavailable');
    clipboardText = value;
} };
const submitPalette = async (current, options) => paletteRequests.push({ taskId: current.taskId, options });
Object.assign(guideWindow, await load('../../lib/command/agent-guide.ts', {
    '../command': {
        createBridge: command.createBridge,
        getAgentInfo: (...args) => { ++guideSnapshots; return command.getAgentInfo(...args); },
    },
    './guide': guide, '../tool': tool, './palette': { showPalette: submitPalette },
    './agent-guide-locale': await load('../../lib/command/agent-guide-locale.ts', {}),
    '../form': {
        AbstractForm: class {},
        alert: (...args) => copyAlerts.push(args),
        get: formId => Object.values(tasks).some(item => item.forms[formId] && !item.forms[formId].closed) ? {} : null,
        create: async (current, Form, _data, options) => {
            const form = Object.assign(new Form(), { taskId: current.taskId, formId: current.taskId + '-guide', locale: 'en' });
            tasks[current.taskId].forms[form.formId] = { closed: false, vroot: form };
            form.showDialog = async () => {
                assert.equal(current.loading, false, 'parent is interactive before opening the modal');
                await form.onMounted();
            };
            guideForms.set(current.taskId, { form, layout: options.layout });
            return form;
        },
    },
}, { navigator: { clipboard } }));

async function waitForGuide(predicate) {
    for (let i = 0; i < 40; ++i) {
        if (predicate()) return;
        await new Promise(resolve => setTimeout(resolve, 25));
    }
    assert.fail('Agent guide did not update automatically');
}

async function mountGuide(id, instructions) {
    let finish;
    let fail;
    let pending = true;
    let failure = false;
    const registration = new Promise((resolve, reject) => {
        finish = () => { pending = false; resolve(); };
        fail = () => { pending = false; failure = true; reject(new Error('Browser registration failed')); };
    });
    dom.window.document.modelContext = { registerTool: () => {
        if (failure) return Promise.reject(new Error('Browser registration failed'));
        return pending ? registration : undefined;
    } };
    const current = task(id);
    command.register(current, definition('private-command'));
    command.register(current, definition('public-command', { exposed: true }));
    await command.showAgentGuide(current, { instructions });
    const { form, layout } = guideForms.get(id);
    assert.equal(form.commandCount, 1, 'only exposed commands in the caller task are counted');
    assert.equal(form.appName, 'App ' + id);
    assert.equal(form.nativeEntry, false);
    assert.ok(form.guide.includes("window['clickgo']['command']"));
    assert.equal((await command.getAgentInfo(id)).webMcp.registrationStatus, 'registering');
    return { form, layout, finish, fail, retry: () => { failure = false; } };
}

await command.showAgentGuide({ taskId: 'none', formId: 'already-closed' });
await command.showAgentGuide({ taskId: second.taskId, formId: second.formId, loading: true });
assert.equal(guideForms.size, 0, 'closed or currently loading parents do not open a modal');
const workflow = 'Read the document before updating it.\n<label>{{businessValue}}</label>';
const readyGuide = await mountGuide('guide-ready', workflow);
assert.ok(readyGuide.form.guide.endsWith('\n\n' + workflow), 'preserve multi-line business instructions verbatim');
assert.ok(!readyGuide.layout.includes(workflow), 'business instructions are displayed as data');
await readyGuide.form.copy();
assert.equal(clipboardText, readyGuide.form.guide, 'copy includes both the platform and business instructions');
assert.equal(readyGuide.form.preview, false);
allowCopy = false;
await readyGuide.form.copy();
assert.equal(readyGuide.form.preview, true, 'a denied copy opens the same text for manual selection');
assert.equal(copyAlerts.at(-1)[1], 'warning');
allowCopy = true;
await readyGuide.form.openPalette();
assert.deepEqual(plain(paletteRequests), [{ taskId: 'guide-ready', options: { exposedOnly: true } }]);
readyGuide.finish();
await new Promise(setImmediate);
assert.equal((await command.getAgentInfo('guide-ready')).webMcp.registrationStatus, 'ready');
const beforeAdditional = notices.length;
const beforeAdditionalSnapshots = guideSnapshots;
command.register('guide-ready', definition('another-public-command', { exposed: true }));
await new Promise(setImmediate);
assert.equal(notices.length, beforeAdditional, 'App command changes do not trigger browser integration events');
assert.equal(guideSnapshots, beforeAdditionalSnapshots, 'tool synchronization does not refresh the page capability UI');
await readyGuide.form.refresh();
assert.equal(readyGuide.form.commandCount, 2);

const failedGuide = await mountGuide('guide-failed');
failedGuide.fail();
await new Promise(setImmediate);
assert.equal((await command.getAgentInfo('guide-failed')).webMcp.registrationStatus, 'failed');
assert.equal(notices.length, beforeAdditional, 'tool rejection does not emit global disconnection');
await failedGuide.form.refresh();
assert.ok(failedGuide.form.guide.includes('WebMCP tool registration failed'));
assert.ok(!failedGuide.form.guide.includes(workflow), 'additional instructions are isolated by window');
assert.equal(Object.keys(tasks['guide-failed'].timers).length, 0);
failedGuide.retry();
assert.equal(await command.connectWebMcp('guide-failed'), true);
await failedGuide.form.refresh();
assert.ok(!failedGuide.form.guide.includes('WebMCP tool registration failed'));

const guideContext = dom.window.document.modelContext;
delete dom.window.document.modelContext;
command.init();
await waitForGuide(() => [readyGuide, failedGuide].every(({ form }) => form.guide.includes('WebMCP is not supported')));
dom.window.document.modelContext = guideContext;
command.init();
await waitForGuide(() => [readyGuide, failedGuide].every(({ form }) => !form.guide.includes('WebMCP is not supported')));
command.clear('guide-ready');
await readyGuide.form.refresh();
assert.equal(readyGuide.form.commandCount, 0);
assert.ok(readyGuide.form.guide.includes(workflow), 'an App can access its instructions with zero public commands');
delete tasks['guide-ready'];

// --- 后返回的旧 Native 快照不能覆盖新请求已经显示的网页说明。 ---
let finishOldInfo;
nativeEnvironment = true;
entry = new Promise(resolve => { finishOldInfo = resolve; });
const oldGuideRequest = failedGuide.form.refresh();
nativeEnvironment = false;
await failedGuide.form.refresh();
const latestGuide = failedGuide.form.guide;
finishOldInfo({ name: 'Stale software', platform: 'linux', command: '/stale/software', args: [],
    startup: 'existing', mcp: { enabled: true, discovery: true } });
await oldGuideRequest;
assert.equal(failedGuide.form.guide, latestGuide);
assert.equal(failedGuide.form.nativeEntry, false);

// --- Native 说明不会请求 HTTP 凭据，包括关闭前尚未返回的查询。 ---
entry = { name: 'My app', platform: 'linux', command: '/test/software', args: [],
    startup: 'existing', mcp: { enabled: true, discovery: true } };
nativeEnvironment = true;
const beforeNativeGuide = nativeQueries;
await failedGuide.form.refresh();
assert.equal(nativeQueries, beforeNativeGuide + 1, 'the window uses one credential-free connection snapshot');
assert.equal(failedGuide.form.nativeEntry, true);
assert.ok(failedGuide.form.guide.includes('Local MCP (stdio)'));
let finishClosedInfo;
entry = new Promise(resolve => { finishClosedInfo = resolve; });
const closingGuide = failedGuide.form.refresh();
const guideBeforeClose = failedGuide.form.guide;
tasks['guide-failed'].forms[failedGuide.form.formId].closed = true;
failedGuide.form.onBeforeUnmount?.();
delete tasks['guide-failed'].forms[failedGuide.form.formId];
finishClosedInfo(null);
await closingGuide;
assert.equal(failedGuide.form.guide, guideBeforeClose);
assert.equal(failedGuide.form.nativeEntry, true);
assert.equal(Object.keys(tasks['guide-failed'].timers).length, 0);
command.clear('guide-failed');
delete tasks['guide-failed'];
nativeEnvironment = false;
entry = undefined;

task('closing');
tasks.closing.forms = {};
command.register('closing', definition('exit-command', { exposed: true, execute: (input, ctx) => {
    runningSignal = ctx.signal;
    return new Promise(resolve => { finish = resolve; });
} }));
const exitingCommand = command.execute('closing', 'exit-command');
let finishThread;
tasks.closing.threads.worker = { end: () => new Promise(resolve => { finishThread = resolve; }) };
vm.runInNewContext(ts.transpileModule(extract(taskTree, 'end'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText, lifecycleScope);
const ending = lifecycleScope.exports.end('closing');
assert.equal(pageBridge.listTasks().some(info => info.id === 'closing'), false);
assert.equal(pageBridge.list('closing').length, 0);
assert.equal((await pageBridge.execute('closing', 'exit-command')).error.code, 'not-found');
assert.equal(runningSignal.aborted, true);
assert.equal(command.list('closing').length, 0);
assert.equal(command.register('closing', definition('during-exit')), false);
finish(command.success(null));
assert.equal((await exitingCommand).error.code, 'cancelled');
finishThread();
assert.equal(await ending, true);
assert.equal(tasks.closing, undefined);
assert.equal(pageBridge.listTasks().some(info => info.id === 'closing'), false);
// --- App 存储与密钥通过统一 host/storage/secret 路由到 Native 驱动，无需 root；退出后拒绝访问。 ---
const hostNativeMod = await load('../../lib/host/native.ts', {
    '../../clickgo': { isNative: () => nativeEnvironment, hasFrame: () => false },
    '../native': native,
    '../tool': { getMimeByPath: () => ({ 'ext': 'txt', 'mime': 'text/plain' }) },
});
const hostWebMod = await load('../../lib/host/web.ts', {
    '../form': { notify() {} },
    '../fs': { mount: () => true },
}, { TextEncoder });
const hostWebDbMod = await load('../../lib/host/web-db.ts', {});
const hostMod = await load('../../lib/host.ts', {
    '../clickgo': { isNative: () => nativeEnvironment, getCdn: () => 'https://cdn.jsdelivr.net' },
    './core': {},
    './dom': { setColorScheme: () => true, getColorScheme: () => 'system' },
    './task': { getOrigin: id => tasks[id], getRuntime: () => ({ 'permissions': [] }) },
    './host/types': {},
    './host/web': hostWebMod,
    './host/web-db': hostWebDbMod,
    './host/native': hostNativeMod,
});
hostMod.initSysId('test-sys');
const unifiedStorage = await load('../../lib/storage.ts', {
    './core': { 'config': { 'locale': 'en' } },
    './form': { superConfirm: async () => true },
    './host': hostMod,
    './tool': { escapeHTML: s => s },
});
const unifiedSecret = await load('../../lib/secret.ts', {
    './host': hostMod,
});
nativeEnvironment = true;
hostMod.init();
const persistenceOwner = task('persistent-owner');
await native.registerTaskSession('test-sys', 'persistent-owner', tasks['persistent-owner'].appId, []);
nativePermission = false;
let beforePersistence = nativeQueries;
persistenceResult = { value: 'without-root' };
assert.equal(await unifiedStorage.get(persistenceOwner, 'preferences'), 'without-root');
assert.deepEqual(persistenceArgs, ['net.example.persistent-owner', 'storage', 'get', 'preferences', undefined]);
persistenceResult = true;
assert.equal(await unifiedSecret.isAvailable(persistenceOwner), true);
assert.equal(nativeQueries, beforePersistence + 2);
const anotherPersistenceOwner = task('another-persistent-owner');
await native.registerTaskSession('test-sys', 'another-persistent-owner', tasks['another-persistent-owner'].appId, []);
assert.equal(await unifiedSecret.set(anotherPersistenceOwner, 'credential', 'value'), true);
assert.equal(persistenceArgs[0], 'net.example.another-persistent-owner');
tasks['another-persistent-owner'].appId = tasks['persistent-owner'].appId;
await native.registerTaskSession('test-sys', 'another-persistent-owner', tasks['another-persistent-owner'].appId, []);
assert.equal(await unifiedStorage.set(anotherPersistenceOwner, 'preferences', true), true);
assert.equal(persistenceArgs[0], 'net.example.persistent-owner', 'same App ID shares storage across task IDs and paths');
command.clear(anotherPersistenceOwner);
delete tasks['another-persistent-owner'];
const unconfiguredOwner = task('unconfigured-owner');
delete tasks['unconfigured-owner'].appId;
await native.registerTaskSession('test-sys', 'unconfigured-owner', 'task.unconfigured-owner', []);
beforePersistence = nativeQueries;
assert.equal(await unifiedSecret.set(unconfiguredOwner, 'credential', 'value'), false);
assert.equal(nativeQueries, beforePersistence, 'missing App ID cannot store secrets');
assert.equal(await unifiedSecret.isAvailable(unconfiguredOwner), true, 'capability checks need no storage identity');
command.clear(unconfiguredOwner);
delete tasks['unconfigured-owner'];
tasks['persistent-owner'].path = '/relocated/app.cga';
persistenceResult = null;
assert.equal(await unifiedStorage.get(persistenceOwner, 'missing'), null);
assert.equal(persistenceArgs[0], 'net.example.persistent-owner');
persistenceResult = { value: false };
assert.equal(await unifiedStorage.get(persistenceOwner, 'disabled'), false);
persistenceResult = true;
assert.equal(await unifiedStorage.set(persistenceOwner, 'preferences', false), true);
assert.equal(await unifiedStorage.remove(persistenceOwner, 'preferences'), true);
assert.equal(await unifiedSecret.isAvailable(persistenceOwner), true);
persistenceResult = 'secret-value';
assert.equal(await unifiedSecret.get(persistenceOwner, 'credential'), 'secret-value');
persistenceResult = undefined;
assert.equal(await unifiedStorage.get(persistenceOwner, 'unsupported'), null);
assert.equal(await unifiedSecret.get(persistenceOwner, 'unsupported'), false);
beforePersistence = nativeQueries;
tasks['persistent-owner'].ending = true;
assert.equal(await unifiedStorage.set(persistenceOwner, 'preferences', false), false);
assert.equal(nativeQueries, beforePersistence);
nativeEnvironment = false;
assert.equal(await unifiedStorage.get(persistenceOwner, 'preferences'), null);
command.clear(persistenceOwner);
delete tasks['persistent-owner'];

// --- 文件来自已执行的原生导出；JS、WebMCP、Native 都读取相同的不可变字节。 ---
const fileForm = task('files');
const otherFiles = task('other-files');
const bytes = Uint8Array.from({ length: 200003 }, (_, index) => index * 29 % 256);
const publishedFiles = new Map();
dom.window.document.modelContext = { registerTool: (tool, options) => {
    publishedFiles.set(tool.name, tool);
    options.signal.addEventListener('abort', () => publishedFiles.delete(tool.name), { once: true });
} };
let fileContext;
let exportsMade = 0;
command.register(fileForm, definition('document.export', { exposed: true, execute: (_args, ctx) => {
    ++exportsMade;
    fileContext = ctx;
    const file = ctx.createFile(new Blob([bytes], { type: 'application/octet-stream' }), { fileName: '图纸.bin' });
    assert.notEqual(file, false);
    return command.success({ exported: true }, [file]);
} }));
assert.equal(command.register(fileForm, definition('clickgo.file.read')), false, 'framework command names are reserved');
const delivery = await command.executeAgent('files', 'document.export');
assert.equal(delivery.ok, true);
const info = delivery.files[0];
assert.equal(info.byteLength, bytes.length);
assert.equal(info.expiresAt - info.createdAt, 600000);
assert.match(info.uri, /^clickgo-file:\/\/\/task\/files\//);
assert.equal(info.readCommand, 'clickgo.file.read');
assert.equal(fileContext.createFile(new Blob(), { fileName: 'late.txt' }), false, 'finished callbacks cannot create files later');
const assembled = [];
let nextOffset = 0;
do {
    const part = await command.createPageBridge().execute('files', info.readCommand, {
        fileId: info.fileId, offset: nextOffset, length: 32768,
    });
    assert.equal(part.ok, true);
    assert.equal(part.data.file.fileId, info.fileId);
    assembled.push(Buffer.from(part.data.data, 'base64'));
    nextOffset = part.data.nextOffset;
} while (nextOffset !== null);
assert.deepEqual(Buffer.concat(assembled), Buffer.from(bytes));
assert.equal(exportsMade, 1, 'reading does not regenerate the document');
await command.connectWebMcp(fileForm);
const fileReadTool = [...publishedFiles.values()].find(tool => tool.name.endsWith('_clickgo.file.read'));
assert.ok(fileReadTool, 'the framework publishes file reading without App registration');
const webChunk = JSON.parse(await fileReadTool.execute({ fileId: info.fileId, offset: 0, length: info.readChunkSize }));
assert.deepEqual(Buffer.from(webChunk.data.data, 'base64'), Buffer.from(bytes));
const nativeChunk = await nativeCommand.invoke({ method: 'execute', id: 'file-read', taskId: 'files',
    name: info.readCommand, args: { fileId: info.fileId, length: 1 } });
assert.equal(Buffer.from(nativeChunk.data.data, 'base64')[0], bytes[0]);
info.fileName = 'changed.bin';
assert.equal((await command.executeAgent('files', info.readCommand, { fileId: info.fileId })).data.file.fileName,
    '图纸.bin', 'returned metadata is detached from the stored snapshot');

// --- 私有导出不公开文件，其他 App 不能借用已知句柄；伪造结果也不能授权读取。 ---
command.register(fileForm, definition('private.export', { execute: (_args, ctx) => {
    const file = ctx.createFile(new Blob(['private']), { fileName: 'private.txt' });
    return command.success(null, [file]);
} }));
const privateFile = (await command.execute(fileForm, 'private.export')).files[0];
assert.equal((await command.executeAgent('files', info.readCommand, { fileId: privateFile.fileId })).ok, false);
command.register(otherFiles, definition('forged.export', { exposed: true,
    execute: () => command.success(null, [info]) }));
assert.equal((await command.executeAgent('other-files', 'forged.export')).error.code, 'invalid-output');
assert.equal(await fileStore.read('other-files', info.fileId), false);
for (const args of [{ offset: -1 }, { length: 0 }, { length: 393217 }, { offset: bytes.length + 1 }]) {
    assert.equal((await command.executeAgent('files', info.readCommand, { fileId: info.fileId, ...args })).ok, false);
}
const eof = await command.executeAgent('files', info.readCommand, { fileId: info.fileId, offset: bytes.length });
assert.equal(eof.data.data, '');
assert.equal(eof.data.nextOffset, null);

// --- 失败、无效输出、异常和取消均释放未交付文件；没有隐式发布副作用。 ---
const timerCount = fileTimers.size;
command.register(fileForm, definition('file.disposable', { exposed: true, execute: (_args, ctx) => {
    const file = ctx.createFile(new Blob(['temporary'], { type: 'text/plain;charset=utf-8' }),
        { fileName: 'temporary.txt' });
    return command.success(null, [file]);
} }));
const disposable = (await command.executeAgent('files', 'file.disposable')).files[0];
assert.equal(disposable.mimeType, 'text/plain;charset=utf-8', 'standard MIME parameters survive file delivery');
assert.equal(command.releaseFile(otherFiles, disposable.fileId), false);
assert.equal(command.releaseFile({ ...fileForm, formId: 'other' }, disposable.fileId), false);
assert.equal(command.releaseFile(fileForm, disposable.fileId), true);
assert.equal(command.releaseFile(fileForm, disposable.fileId), false);
assert.equal((await command.executeAgent('files', info.readCommand, { fileId: disposable.fileId })).ok, false);
assert.equal(fileTimers.size, timerCount);
for (const outcome of ['failure', 'invalid', 'throw', 'omitted']) {
    command.register(fileForm, definition(`file.${outcome}`, { exposed: true, execute: (_args, ctx) => {
        assert.notEqual(ctx.createFile(new Blob(['unused']), { fileName: 'unused.txt' }), false);
        if (outcome === 'throw') throw new Error('test failure');
        if (outcome === 'invalid') return command.success(undefined);
        if (outcome === 'omitted') return command.success(null);
        return command.failure('failed', 'Could not export');
    } }));
    await command.executeAgent('files', `file.${outcome}`);
    assert.equal(fileTimers.size, timerCount, outcome);
}
const cancelledFile = new AbortController();
command.register(fileForm, definition('file.cancel', { exposed: true, execute: (_args, ctx) => {
    const file = ctx.createFile(new Blob(['cancelled']), { fileName: 'cancelled.txt' });
    cancelledFile.abort();
    assert.equal(ctx.createFile(new Blob(), { fileName: 'after-cancel.txt' }), false);
    return command.success(null, [file]);
} }));
assert.equal((await command.executeAgent('files', 'file.cancel', {}, { signal: cancelledFile.signal })).error.code,
    'cancelled');
assert.equal(fileTimers.size, timerCount);

// --- 每个 App 的缓存有界，到期后即时拒绝读取，清理回调释放实际缓存。 ---
command.register(fileForm, definition('file.capacity', { exposed: true, execute: (_args, ctx) => {
    const available = [];
    for (let index = 0; index < 6; ++index) {
        const file = ctx.createFile(new Blob(), { fileName: `empty-${index}.txt` });
        assert.notEqual(file, false); available.push(file);
    }
    assert.equal(ctx.createFile(new Blob(), { fileName: 'ninth.txt' }), false);
    assert.equal(ctx.createFile(new Blob(), { fileName: '../invalid.txt' }), false);
    return command.success(null, available);
} }));
assert.equal((await command.executeAgent('files', 'file.capacity')).files.length, 6);
fileNow += 600000;
assert.equal((await command.executeAgent('files', info.readCommand, { fileId: info.fileId })).ok, false);
for (const callback of [...fileTimers.values()]) callback();
assert.equal(fileTimers.size, 0);

// --- Panel/Form 销毁及在途读取结束后的二次检查，不影响同 App 的其他范围。 ---
const panelFileForm = { ...fileForm, panelId: 'panel' };
command.register(panelFileForm, definition('panel.export', { exposed: true, execute: (_args, ctx) => {
    const file = ctx.createFile(new Blob(['panel']), { fileName: 'panel.txt' });
    return command.success(null, [file]);
} }));
const panelFile = (await command.executeAgent('files', 'panel.export')).files[0];
const freshFile = (await command.executeAgent('files', 'document.export')).files[0];
command.clear(panelFileForm);
assert.equal((await command.executeAgent('files', info.readCommand, { fileId: panelFile.fileId })).ok, false);
assert.equal((await command.executeAgent('files', info.readCommand, { fileId: freshFile.fileId })).ok, true);
beforeFileRead = () => command.clear(fileForm);
assert.equal((await command.executeAgent('files', info.readCommand, { fileId: freshFile.fileId })).ok, false);
beforeFileRead = undefined;
assert.equal(fileTimers.size, 0);
command.clear('files'); command.clear('other-files');
assert.equal(JSON.parse(await fileReadTool.execute({ fileId: freshFile.fileId })).ok, false);
console.log('Command files: exact bytes, public delivery, WebMCP/Native, bounds, cancellation, expiry and owner cleanup passed.');

command.clear(second);
dom.window.close();
console.log('Command isolation, JSON Schema, shared execution, permissions, cancellation, WebMCP and lifecycle passed.');
