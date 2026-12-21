import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { JSDOM } from 'jsdom';
import ts from 'typescript';

const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'https://example.test/progress' });
for (const name of ['window', 'document', 'Element', 'HTMLElement', 'SVGElement', 'Node']) {
    globalThis[name] = dom.window[name];
}
const vue = await import('vue');

class AbstractControl {}

async function createProgressComponent() {
    const directory = new URL('../../sources/control/progress/', import.meta.url);
    const source = await readFile(new URL('code.ts', directory), 'utf8');
    const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
    const module = { exports: {} };
    new Function('require', 'module', 'exports', compiled)(() => ({ control: { AbstractControl } }), module, module.exports);
    const Control = module.exports.default;
    const defaults = new Control().props;
    const props = Object.fromEntries(Object.entries(defaults).map(([key, value]) => [key, { default: value }]));
    const template = await readFile(new URL('layout.html', directory), 'utf8');
    return {
        props,
        setup(properties) {
            const control = new Control();
            const exposed = {};
            Object.defineProperty(exposed, 'props', { get: () => properties });
            for (const key of Object.keys(defaults)) {
                Object.defineProperty(exposed, key, { enumerable: true, get: () => properties[key] });
            }
            for (let proto = Control.prototype; proto !== Object.prototype; proto = Object.getPrototypeOf(proto)) {
                for (const key of Object.getOwnPropertyNames(proto)) {
                    if (key === 'constructor' || Object.hasOwn(exposed, key)) { continue; }
                    const desc = Object.getOwnPropertyDescriptor(proto, key);
                    if (desc?.get) {
                        const computed = vue.computed(() => desc.get.call(exposed));
                        Object.defineProperty(exposed, key, { enumerable: true, get: () => computed.value });
                    }
                }
            }
            vue.markRaw(exposed);
            return exposed;
        },
        template,
    };
}

const Progress = await createProgressComponent();

const cases = [
    { input: 0, expected: 0 },
    { input: 50, expected: 50 },
    { input: 100, expected: 100 },
    { input: 33.5, expected: 33.5 },
    { input: 0.25, expected: 0.25 },
    { input: '75.25', expected: 75.25 },
    { input: -12, expected: 0 },
    { input: '-5.5', expected: 0 },
    { input: 120, expected: 100 },
    { input: '185.4', expected: 100 },
    { input: Infinity, expected: 100 },
    { input: -Infinity, expected: 0 },
    { input: Number.NaN, expected: 0 },
    { input: '', expected: 0 },
    { input: '   ', expected: 0 },
    { input: 'abc', expected: 0 },
];

for (const item of cases) {
    const host = document.createElement('div');
    document.body.appendChild(host);
    const app = vue.createApp({
        components: { 'cg-progress': Progress },
        setup: () => ({ val: item.input }),
        template: '<cg-progress :model-value="val" type="cg" />',
    });
    app.mount(host);
    await vue.nextTick();

    const wrap = host.querySelector('.wrap');
    const block = host.querySelector('.block');
    assert.ok(wrap && block, `missing progress elements for input=${String(item.input)}`);
    assert.equal(wrap.getAttribute('role'), 'progressbar');
    assert.equal(wrap.getAttribute('aria-valuemin'), '0');
    assert.equal(wrap.getAttribute('aria-valuemax'), '100');
    assert.equal(wrap.getAttribute('aria-valuenow'), String(item.expected));
    assert.equal(block.style.width, `${item.expected}%`);

    app.unmount();
    host.remove();
}

const css = await readFile(new URL('../../sources/control/progress/style.scss', import.meta.url), 'utf8');
assert.match(css, /overflow:\s*hidden/);

console.log(`progress control tests passed (${cases.length} cases)`);
