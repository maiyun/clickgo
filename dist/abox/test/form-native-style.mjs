// Run: node dist/abox/test/form-native-style.mjs
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { JSDOM } from 'jsdom';

const dom = new JSDOM('<!doctype html><html><head></head><body></body></html>');
for (const name of ['window', 'document', 'Element', 'SVGElement', 'Node', 'HTMLElement']) {
    globalThis[name] = dom.window[name];
}
const { createApp, compile, nextTick } = await import('vue');
const template = await readFile(new URL('../../sources/control/form/layout.html', import.meta.url), 'utf8');
const controlCss = await readFile(new URL('../../sources/control/form/style.css', import.meta.url), 'utf8');
const render = compile(template);
const baseStyle = document.createElement('style');
baseStyle.textContent = controlCss;
const theme = document.createElement('style');
theme.textContent = `
    .wrap { border: 3px solid black !important; border-radius: 24px !important; box-shadow: 0 0 8px black !important; }
    .wrap > .inner, .wrap > .inner > .header, .wrap > .inner > .content, .wrap > .inner > .footer { border-radius: 24px !important; }
    .child-control { border: 1px solid blue; border-radius: 12px; }
`;
document.head.append(baseStyle, theme);

for (const mode of ['web', 'native-framed', 'native-frameless']) {
    const nativeFirst = mode === 'native-frameless';
    const nativeMode = mode !== 'web';
    for (const border of ['normal', 'thin', 'plain', 'none']) {
        const host = document.createElement('div');
        document.body.append(host);
        const app = createApp({
            render,
            data: () => ({
                border, isNative: nativeMode, isNativeNoFrameFirst: nativeFirst, flashTimer: undefined,
                stateMinData: false, stateMaxData: false, taskPosition: 'bottom',
                isShow: true, isInside: false, formFocus: false, widthData: 500,
                heightData: 400, leftData: 0, topData: 0, zIndex: 1, hideZIndex: 0,
                isMask: false, isResize: false, iconDataUrl: '', title: 'Notepad',
                isMin: true, isMax: true, isClose: true, direction: 'v',
                background: '', backgroundStyle: {}, padding: '', contentPadding: undefined, stepShowData: false, stepData: [],
                stepValue: '', isLoading: false, slots: { footer: false }, isSizeGrip: false,
            }),
            methods: { nativeMoveMethod() {}, moveMethod() {}, minMethod() {}, maxMethod() {}, closeMethod() {}, stepDown() {} },
        });
        app.component('cg-step', { render: () => null });
        app.component('cg-loading', { render: () => null });
        const form = app.mount(host);
        const wrap = host.querySelector('.wrap');
        assert.equal(wrap.classList.contains('native-first'), nativeFirst);
        // --- 校验进入动画：Native 无边框首窗禁入场缓动与位移，普通与有边框窗体保留原有动效 ---
        form.isShow = false;
        await nextTick();
        const hiddenStyle = dom.window.getComputedStyle(wrap);
        assert.equal(hiddenStyle.opacity, '0');
        if (nativeFirst) {
            assert.equal(hiddenStyle.transition, 'none');
            assert.equal(hiddenStyle.transform, 'none');
        }
        else {
            assert.ok(hiddenStyle.transition.includes('.3s'));
            assert.ok(hiddenStyle.transform.includes('translateX(10px)'));
        }
        form.isShow = true;
        await nextTick();
        const shownStyle = dom.window.getComputedStyle(wrap);
        assert.equal(shownStyle.opacity, '1');
        if (nativeFirst) {
            assert.equal(shownStyle.transition, 'none');
            assert.equal(shownStyle.transform, 'none');
        }
        else {
            assert.ok(shownStyle.transform.includes('translateX(0px)'));
        }
        assert.equal(wrap.style.maxWidth, nativeMode ? '' : '100vw');
        assert.equal(wrap.style.maxHeight, nativeMode ? '' : '100vh');
        const inner = host.querySelector('.inner');
        const content = host.querySelector('.content');
        const header = host.querySelector('.header');
        assert.equal(Boolean(header), border === 'normal' || border === 'thin');
        const child = document.createElement('div');
        child.className = 'child-control';
        content.append(child);
        if (!nativeMode && border === 'none') {
            form.leftData = 700;
            form.topData = 600;
            await nextTick();
            assert.deepEqual([wrap.style.left, wrap.style.top], ['700px', '600px']);
        }
        for (const focused of [false, true]) {
            form.formFocus = focused;
            form.stateMaxData = focused;
            for (const hasFooter of [false, true, false]) {
                form.slots.footer = hasFooter;
                await nextTick();
                const footer = host.querySelector('.footer');
                assert.equal(Boolean(footer), hasFooter);
                assert.equal(inner.classList.contains('has-footer'), hasFooter);
                for (const el of [wrap, inner, content, header, footer].filter(Boolean)) {
                    assert.equal(el.style.getPropertyPriority('border-radius'), nativeFirst ? 'important' : '');
                    assert.equal(dom.window.getComputedStyle(el).borderRadius, nativeFirst ? '0' : '24px');
                }
                if (footer) {
                    const footerChild = child.cloneNode();
                    footer.querySelector('.footer-content').append(footerChild);
                    assert.equal(dom.window.getComputedStyle(footerChild).borderRadius, '12px');
                    assert.equal(dom.window.getComputedStyle(footerChild).borderTopWidth, '1px');
                }
            }
            for (const property of ['border', 'box-shadow']) {
                assert.equal(wrap.style.getPropertyPriority(property), nativeFirst ? 'important' : '');
            }
            assert.equal(dom.window.getComputedStyle(wrap).boxShadow, nativeFirst ? 'none' : '0 0 8px black');
            assert.equal(dom.window.getComputedStyle(wrap).borderTopWidth, nativeFirst ? '0px' : '3px');
            assert.equal(dom.window.getComputedStyle(child).borderRadius, '12px');
            assert.equal(dom.window.getComputedStyle(child).borderTopWidth, '1px');
        }
        app.unmount();
        host.remove();
    }
}
console.log('Native first-Form styling, dynamic footer, theme overrides and ordinary Form isolation checks passed.');
