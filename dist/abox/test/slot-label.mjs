import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import { JSDOM } from 'jsdom';
import ts from 'typescript';
import { getClassPrototype } from '../../lib/tool.js';

const dom = new JSDOM('<!doctype html><html><body></body></html>');
for (const name of ['window', 'document', 'Element', 'HTMLElement', 'SVGElement', 'Node', 'Comment', 'Text']) {
    Object.defineProperty(globalThis, name, { 'configurable': true, 'value': dom.window[name] });
}
const vue = await import('vue');

// --- 从真实 dist/lib/control.ts 加载 hasRenderableSlotNodes 与 AbstractControl.prototype.hasSlot ---
const controlSource = await readFile(new URL('../../lib/control.ts', import.meta.url), 'utf8');
const controlExports = {};
vm.runInNewContext(ts.transpileModule(controlSource, {
    'compilerOptions': { 'module': ts.ModuleKind.CommonJS, 'target': ts.ScriptTarget.ES2022 }
}).outputText, {
    'exports': controlExports,
    require: id => id === '../clickgo' ? { 'modules': { vue } } : {}
});
const { hasRenderableSlotNodes, AbstractControl: RealAbstractControl } = controlExports;

class AbstractControl {
    get element() { return this.$el; }
    get refs() { return this.$refs; }
    get formFocus() { return true; }
    watch(...args) { return this.$watch(...args); }
    emit(...args) { this.$emit(...args); }
    nextTick() { return this.$nextTick(); }
    propBoolean(name) { return this.props[name] === true || this.props[name] === 'true'; }
    get hasSlot() {
        return Object.getOwnPropertyDescriptor(RealAbstractControl.prototype, 'hasSlot').get.call(this);
    }
}

const clickgo = {
    'control': { AbstractControl },
    'modules': { vue }
};

async function loadControl(name) {
    const source = await readFile(new URL(`../../sources/control/${name}/code.ts`, import.meta.url), 'utf8');
    const template = await readFile(new URL(`../../sources/control/${name}/layout.html`, import.meta.url), 'utf8');
    const exports = {};
    vm.runInNewContext(ts.transpileModule(source, {
        'compilerOptions': { 'module': ts.ModuleKind.CommonJS, 'target': ts.ScriptTarget.ES2022 }
    }).outputText, { exports, require: () => clickgo });
    const instance = new exports.default();
    const prototype = getClassPrototype(instance);
    return {
        template,
        'props': Object.fromEntries(Object.entries(instance.props).map(([k, v]) => [k, { 'default': v }])),
        'emits': instance.emits,
        'data': () => Object.fromEntries(Object.entries(instance).filter(([k]) => !['props', 'emits'].includes(k))),
        'computed': prototype.access,
        'methods': prototype.method,
        created() {
            this.props = this.$props;
            this.slots = this.$slots;
        },
        async mounted() {
            await this.$nextTick();
            this.onMounted?.();
        }
    };
}

const Check = await loadControl('check');
const Radio = await loadControl('radio');

// --- 直接单测 hasRenderableSlotNodes ---
assert.equal(hasRenderableSlotNodes([]), false);
assert.equal(hasRenderableSlotNodes([vue.createCommentVNode('note')]), false);
assert.equal(hasRenderableSlotNodes([vue.createTextVNode('')]), false);
assert.equal(hasRenderableSlotNodes([vue.createTextVNode('   \n\t ')]), false);
assert.equal(hasRenderableSlotNodes([vue.createTextVNode('面板登录')]), true);
assert.equal(hasRenderableSlotNodes([vue.createTextVNode('0')]), true);
assert.equal(hasRenderableSlotNodes([vue.h(vue.Fragment, [vue.createCommentVNode('v-if')])]), false);
assert.equal(hasRenderableSlotNodes([vue.h(vue.Fragment, [vue.createTextVNode('动态文本')])]), true);
assert.equal(hasRenderableSlotNodes([vue.h('span', 'tag')]), true);

// --- 真实 Vue 挂载 Check 与 Radio 覆盖静态文本、动态文本、空/空白、注释、条件元素、片段 ---
const state = vue.reactive({
    'checked': true,
    'radio': 'a',
    'dynamicText': '面板登录',
    'showEl': false,
    'showFrag': false
});

const host = document.createElement('div');
document.body.append(host);

const app = vue.createApp({
    'components': { 'cg-check': Check, 'cg-radio': Radio },
    setup() {
        return { state };
    },
    'template': `
        <div>
            <cg-check id="c-empty" v-model="state.checked"></cg-check>
            <cg-check id="c-space" v-model="state.checked">   </cg-check>
            <cg-check id="c-comment" v-model="state.checked"><!-- only comment --></cg-check>
            <cg-check id="c-text" v-model="state.checked">Token access</cg-check>
            <cg-check id="c-dyn" v-model="state.checked">{{ state.dynamicText }}</cg-check>
            <cg-check id="c-el" v-model="state.checked"><span v-if="state.showEl">Element</span></cg-check>
            <cg-check id="c-frag" v-model="state.checked"><template v-if="state.showFrag">Fragment</template></cg-check>
            <cg-radio id="r-empty" v-model="state.radio" value="a"></cg-radio>
            <cg-radio id="r-text" v-model="state.radio" value="a">Radio text</cg-radio>
            <cg-radio id="r-dyn" v-model="state.radio" value="b">{{ state.dynamicText }}</cg-radio>
        </div>
    `
});

app.mount(host);
await vue.nextTick();

const hasLabel = id => host.querySelector(`#${id} .label`) !== null;
const labelText = id => host.querySelector(`#${id} .label`)?.textContent?.trim() ?? null;

assert.equal(hasLabel('c-empty'), false, 'empty check hides .label');
assert.equal(hasLabel('c-space'), false, 'whitespace-only check hides .label');
assert.equal(hasLabel('c-comment'), false, 'comment-only check hides .label');
assert.equal(labelText('c-text'), 'Token access', 'plain text check renders .label');
assert.equal(labelText('c-dyn'), '面板登录', 'dynamic text check renders .label');
assert.equal(hasLabel('c-el'), false, 'v-if=false element hides .label');
assert.equal(hasLabel('c-frag'), false, 'v-if=false fragment hides .label');
assert.equal(hasLabel('r-empty'), false, 'empty radio hides .label');
assert.equal(labelText('r-text'), 'Radio text', 'plain text radio renders .label');
assert.equal(labelText('r-dyn'), '面板登录', 'dynamic text radio renders .label');

// --- 响应式变更：清空文本 / 显示条件元素与片段 / 恢复文本 ---
state.dynamicText = '';
state.showEl = true;
state.showFrag = true;
await vue.nextTick();

assert.equal(hasLabel('c-dyn'), false, 'check hides .label when dynamic text becomes empty');
assert.equal(hasLabel('r-dyn'), false, 'radio hides .label when dynamic text becomes empty');
assert.equal(labelText('c-el'), 'Element', 'check shows .label when v-if element becomes true');
assert.equal(labelText('c-frag'), 'Fragment', 'check shows .label when v-if fragment becomes true');

state.dynamicText = '0';
await vue.nextTick();
assert.equal(labelText('c-dyn'), '0', 'check renders "0" as non-empty label');
assert.equal(labelText('r-dyn'), '0', 'radio renders "0" as non-empty label');

app.unmount();
console.log('Check/Radio slot label rendering and empty-slot hiding tests passed.');
