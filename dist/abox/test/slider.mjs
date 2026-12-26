import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { JSDOM } from 'jsdom';
import ts from 'typescript';

const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'https://example.test/slider' });
for (const name of ['window', 'document', 'Element', 'HTMLElement', 'SVGElement', 'Node']) {
    globalThis[name] = dom.window[name];
}
const vue = await import('vue');

class AbstractControl {
    propBoolean(key) {
        const val = this.props[key];
        return val === true || val === '' || val === 'true';
    }
    propNumber(key) {
        const val = this.props[key];
        return val === '' || val === null || val === undefined ? Number.NaN : Number(val);
    }
    emit(name, ...args) {
        this.__emit(name, ...args);
    }
}

async function createSliderComponent() {
    const directory = new URL('../../sources/control/slider/', import.meta.url);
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
        emits: Object.keys(new Control().emits),
        setup(properties, ctx) {
            const exposed = {};
            Object.defineProperty(exposed, 'props', { get: () => properties });
            Object.defineProperty(exposed, '__emit', { get: () => ctx.emit });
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
                    else if (typeof desc?.value === 'function') {
                        exposed[key] = desc.value.bind(exposed);
                    }
                }
            }
            vue.markRaw(exposed);
            return exposed;
        },
        template,
    };
}

const Slider = await createSliderComponent();

async function mountSlider(template, state = {}) {
    const host = document.createElement('div');
    document.body.appendChild(host);
    const app = vue.createApp({
        components: { 'cg-slider': Slider },
        setup: () => state,
        template,
    });
    app.mount(host);
    await vue.nextTick();
    return {
        host,
        wrap: host.querySelector('.wrap'),
        input: host.querySelector('.input'),
        value: host.querySelector('.value'),
        unmount() {
            app.unmount();
            host.remove();
        },
    };
}

// 1. 默认横向
{
    const m = await mountSlider('<cg-slider :model-value="40" :min="0" :max="100" :show-value="true" />');
    assert.ok(m.wrap.classList.contains('h'), 'default direction should be h');
    assert.ok(!m.wrap.classList.contains('v'), 'default direction should not have v');
    assert.equal(m.input.getAttribute('aria-orientation'), 'horizontal');
    assert.equal(m.input.style.getPropertyValue('--slider-progress'), '40%');
    assert.equal(m.value?.textContent, '40');
    m.unmount();
}

// 2. 竖向方向
{
    const m = await mountSlider('<cg-slider :model-value="75" direction="v" :min="0" :max="100" :show-value="true" />');
    assert.ok(m.wrap.classList.contains('v'), 'vertical direction should add class v');
    assert.ok(!m.wrap.classList.contains('h'), 'vertical direction should not have class h');
    assert.equal(m.input.getAttribute('aria-orientation'), 'vertical');
    assert.equal(m.input.style.getPropertyValue('--slider-progress'), '75%');
    assert.equal(m.value?.textContent, '75');
    m.unmount();
}

// 3. 非法 direction 回退到横向
{
    const m = await mountSlider('<cg-slider :model-value="20" direction="invalid" />');
    assert.ok(m.wrap.classList.contains('h'), 'invalid direction should fall back to h');
    assert.equal(m.input.getAttribute('aria-orientation'), 'horizontal');
    m.unmount();
}

// 4. 动态切换方向
{
    const dir = vue.ref('h');
    const m = await mountSlider('<cg-slider :model-value="50" :direction="dir" />', { dir });
    assert.ok(m.wrap.classList.contains('h'));
    assert.equal(m.input.getAttribute('aria-orientation'), 'horizontal');
    dir.value = 'v';
    await vue.nextTick();
    assert.ok(m.wrap.classList.contains('v'));
    assert.equal(m.input.getAttribute('aria-orientation'), 'vertical');
    m.unmount();
}

// 5. 样式关键规则检查（主控件与主题）
const sliderScss = await readFile(new URL('../../sources/control/slider/style.scss', import.meta.url), 'utf8');
assert.match(sliderScss, /&\.v\s*\{/);
assert.match(sliderScss, /writing-mode:\s*vertical-lr/);
assert.match(sliderScss, /linear-gradient\(to top,/);

const softwareScss = await readFile(new URL('../../sources/theme/software-light/_shared.scss', import.meta.url), 'utf8');
assert.match(softwareScss, /&\.slider_v\s*\{/);

const classicScss = await readFile(new URL('../../sources/theme/classic-light/style.scss', import.meta.url), 'utf8');
assert.match(classicScss, /&\.slider_v\s*\{/);

console.log('slider control tests passed');
