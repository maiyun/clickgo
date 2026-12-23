/**
 * Copyright 2007-2025 MAIYUN.NET
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   https://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */
import * as clickgo from '../clickgo';
import * as lForm from './form';
import * as lCore from './core';
import * as lTask from './task';
import * as activeRuntime from './dom/active';

/** --- 系统级 ID --- */
let sysId = '';

/**
 * --- 初始化系统级 ID，仅能设置一次 ---
 * @param id 系统级 ID
 */
export function initSysId(id: string): void {
    if (sysId) {
        return;
    }
    sysId = id;
}

/** --- style list 的 div --- */
const topClass: string[] = ['#cg-form-list', '#cg-pop-list', '#cg-notify', '#cg-alert', '#cg-keyboard', '#cg-simpletask', '#cg-launcher', '#cg-confirm'];
function classUnfold(after?: string, out: string[] = []): string {
    const arr: string[] = [];
    for (const name of topClass) {
        if (out.includes(name)) {
            continue;
        }
        arr.push(name + (after ? (' ' + after) : ''));
    }
    return arr.join(', ');
}

// --- hue 色盘 ---
const hueCount = 360 / 32;
let hueCssVar = '';
/** --- hue 色盘 --- */
export const hues: string[] = [];
for (let i = 0; i < 32; ++i) {
    const hue = (i * hueCount).toFixed(2);
    hueCssVar += `--hue-${i}:${hue}; `;
    hues.push(hue);
}
const styleList: HTMLDivElement = document.createElement('div');
styleList.style.display = 'none';
document.getElementsByTagName('body')[0].appendChild(styleList);
styleList.insertAdjacentHTML('beforeend', '<style id=\'cg-global-cursor\'></style>');
styleList.insertAdjacentHTML('beforeend', '<style id=\'cg-global-transition\'></style>');
styleList.insertAdjacentHTML('beforeend', `<style id='cg-global'>
${classUnfold()} {-webkit-user-select: none; user-select: none; cursor: default; box-sizing: border-box; background-clip: padding-box;}
${topClass.slice(0, 4).join(', ')} {left: 0; top: 0; width: 0; height: 0; position: absolute;}
${classUnfold('img')} {vertical-align: bottom;}
${classUnfold('::selection', ['#cg-launcher'])} {background-color: rgba(0, 0, 0, .1);}
${classUnfold('*')}, ${classUnfold('*::after')}, ${classUnfold('*::before')} {box-sizing: border-box; background-clip: padding-box; -webkit-tap-highlight-color: rgba(0, 0, 0, 0); flex-shrink: 0;}
${classUnfold(' > div')} {font-family: var(--g-family); font-size: var(--g-size); line-height: 1; -webkit-font-smoothing: antialiased; text-shadow: 0 0 1px color-mix(in srgb, currentColor 40%, transparent); fill: currentColor; stroke: currentColor;}
#cg-wrap { ${hueCssVar}}
</style>`);

/**
 * --- 判断一个元素是否还存在于页面当中 ---
 * @param el 要判断的元素
 */
export function inPage(el: HTMLElement): boolean {
    return document.body.contains(el);
}

/** --- RTL 横向原生 scrollLeft 的实现类型 --- */
type TRtlScrollType = 'default' | 'negative' | 'reverse';

/** --- 浏览器 RTL 横向原生 scrollLeft 的实现类型 --- */
let rtlScrollType: TRtlScrollType | undefined;

/**
 * --- 获取当前浏览器 RTL 横向原生 scrollLeft 的实现类型 ---
 * @returns 原生 scrollLeft 的实现类型
 */
function getRtlScrollType(): TRtlScrollType {
    if (rtlScrollType) {
        return rtlScrollType;
    }
    const el = document.createElement('div');
    const child = document.createElement('div');
    el.dir = 'rtl';
    el.style.cssText = 'width:4px;height:1px;overflow:scroll;visibility:hidden;position:absolute;';
    child.style.width = '8px';
    el.appendChild(child);
    document.body.appendChild(el);
    if (el.scrollLeft > 0) {
        rtlScrollType = 'default';
    }
    else {
        el.scrollLeft = 1;
        rtlScrollType = el.scrollLeft === 0 ? 'negative' : 'reverse';
    }
    el.remove();
    return rtlScrollType;
}

/**
 * --- 判断元素的 inline 方向是否为 RTL ---
 * @param el 要判断的元素；控件首次渲染时可能尚未生成实际元素
 * @returns 是否 RTL
 */
export function isRtl(el: Element | null | undefined): boolean {
    if (!(el instanceof Element)) {
        return false;
    }
    return getComputedStyle(el).direction === 'rtl';
}

/**
 * --- 按已计算的横向范围与方向获取标准化后的物理横向滚动位置 ---
 * @param el 滚动元素
 * @param max 最大可滚动距离
 * @param rtl 是否 RTL
 */
function getScrollLeftWith(el: HTMLElement, max: number, rtl: boolean): number {
    if (!rtl || !max) {
        return Math.min(max, Math.max(0, el.scrollLeft));
    }
    switch (getRtlScrollType()) {
        case 'negative': {
            return Math.min(max, Math.max(0, max + el.scrollLeft));
        }
        case 'reverse': {
            return Math.min(max, Math.max(0, max - el.scrollLeft));
        }
        default: {
            return Math.min(max, Math.max(0, el.scrollLeft));
        }
    }
}

/**
 * --- 按已计算的横向范围与方向设置标准化后的物理横向滚动位置 ---
 * @param el 滚动元素
 * @param value 物理横向滚动位置
 * @param max 最大可滚动距离
 * @param rtl 是否 RTL
 */
function setScrollLeftWith(el: HTMLElement, value: number, max: number, rtl: boolean): void {
    value = Math.min(max, Math.max(0, value));
    if (!rtl || !max) {
        el.scrollLeft = value;
        return;
    }
    switch (getRtlScrollType()) {
        case 'negative': {
            el.scrollLeft = value - max;
            return;
        }
        case 'reverse': {
            el.scrollLeft = max - value;
            return;
        }
        default: {
            el.scrollLeft = value;
        }
    }
}

/**
 * --- 获取标准化后的物理横向滚动位置（距内容物理左侧） ---
 * @param el 滚动元素
 * @returns 物理横向滚动位置
 */
export function getScrollLeft(el: HTMLElement): number {
    const max = Math.max(0, el.scrollWidth - el.clientWidth);
    return getScrollLeftWith(el, max, max > 0 && isRtl(el));
}

/**
 * --- 设置标准化后的物理横向滚动位置（距内容物理左侧） ---
 * @param el 滚动元素
 * @param value 物理横向滚动位置
 */
export function setScrollLeft(el: HTMLElement, value: number): void {
    const max = Math.max(0, el.scrollWidth - el.clientWidth);
    setScrollLeftWith(el, value, max, max > 0 && isRtl(el));
}

/**
 * --- 获取标准化后的逻辑 inline 横向滚动位置（距 inline-start） ---
 * @param el 滚动元素
 * @returns 逻辑横向滚动位置
 */
export function getScrollInlineOffset(el: HTMLElement): number {
    const max = Math.max(0, el.scrollWidth - el.clientWidth);
    if (!max) {
        return 0;
    }
    const rtl = isRtl(el);
    const left = getScrollLeftWith(el, max, rtl);
    return rtl ? max - left : left;
}

/**
 * --- 设置标准化后的逻辑 inline 横向滚动位置（距 inline-start） ---
 * @param el 滚动元素
 * @param value 逻辑横向滚动位置
 */
export function setScrollInlineOffset(el: HTMLElement, value: number): void {
    const max = Math.max(0, el.scrollWidth - el.clientWidth);
    if (!max) {
        el.scrollLeft = 0;
        return;
    }
    const rtl = isRtl(el);
    value = Math.min(max, Math.max(0, value));
    setScrollLeftWith(el, rtl ? max - value : value, max, rtl);
}

// --- 计算 dpi ---
const dpiDiv = document.createElement('div');
dpiDiv.style.visibility = 'hidden';
dpiDiv.style.width = '1in';
document.getElementsByTagName('body')[0].appendChild(dpiDiv);
export const dpi: number = dpiDiv.getBoundingClientRect().width;
dpiDiv.remove();

/** --- 相关状态 --- */
export let is: {
    'move': boolean;
    'shift': boolean;
    'ctrl': boolean;
    'meta': boolean;
    /** --- 当前是否是全屏 --- */
    'full': boolean;
    /** --- 是否是黑暗模式 --- */
    'dark': boolean;
    /** --- 虚拟键盘是否正在显示 --- */
    'keyboard': boolean;
    /** --- 动画开启状态 --- */
    'transition': boolean;
    /** --- 宿主页面当前是否可见且拥有焦点 --- */
    'active': boolean;
};

/** --- 全局 cursor 设置的 style 标签 --- */
let globalCursorStyle: HTMLStyleElement;
/** --- 上次设置的全局 cursor 值，避免重复改写样式表触发全文档重算 --- */
let lastGlobalCursor: string = '';

/**
 * --- 设置全局鼠标样式 ---
 * @param type 样式或留空，留空代表取消
 */
export function setGlobalCursor(type?: string): void {
    const next = type ?? '';
    if (next === lastGlobalCursor) {
        return;
    }
    lastGlobalCursor = next;
    if (!globalCursorStyle) {
        globalCursorStyle = document.getElementById('cg-global-cursor') as HTMLStyleElement;
    }
    if (!globalCursorStyle) {
        return;
    }
    globalCursorStyle.textContent = next ? `*, *::after, *::before {cursor: ${next} !important;}` : '';
}

/** --- 全局 transition 设置的 style 标签 --- */
let globalTransitionStyle: HTMLStyleElement;
/** --- 上次设置的全局 transition 启用状态 --- */
let lastGlobalTransition: boolean | null = null;

/**
 * ---启用/禁用全局 transition ---
 * @param enable 是否启用
 */
export function setGlobalTransition(enable: boolean): void {
    if (lastGlobalTransition === enable) {
        if (is) {
            is.transition = enable;
        }
        return;
    }
    lastGlobalTransition = enable;
    if (!globalTransitionStyle) {
        globalTransitionStyle = document.getElementById('cg-global-transition') as HTMLStyleElement;
    }
    if (globalTransitionStyle) {
        if (!enable && !globalTransitionStyle.textContent) {
            globalTransitionStyle.textContent = '*, *::after, *::before {transition: none !important;}';
        }
        if (globalTransitionStyle.sheet) {
            globalTransitionStyle.disabled = enable;
        }
        else {
            globalTransitionStyle.textContent = enable ? '' : '*, *::after, *::before {transition: none !important;}';
        }
    }
    if (is) {
        is.transition = enable;
    }
}

// --- 添加 touchstart 事件，优化点击行为 ---
document.addEventListener('touchstart', function() {
    // --- 空操作，仅为了激活某些浏览器的点击行为 ---
});

/** --- 已插入的 form/panel 样式及引用数，task -> style --- */
const formStyleCache = new Map<string, Map<string, {
    'element': HTMLStyleElement;
    'refs': number;
}>>();

/** --- form/panel 实例持有的样式，task -> form -> panel --- */
const formStyleOwners = new Map<string, Map<string, Map<string, Set<string>>>>();

/**
 * --- 释放 form/panel 实例持有的共享样式 ---
 * @param taskId 任务 ID
 * @param formId 窗体 ID
 * @param panelId 面板 ID，不传时释放窗体及其全部面板
 * @returns 是否找到共享样式记录
 */
function removeFormStyle(taskId: string, formId: string, panelId?: string): boolean {
    const taskOwners = formStyleOwners.get(taskId);
    const panelOwners = taskOwners?.get(formId);
    const taskStyles = formStyleCache.get(taskId);
    if (!panelOwners || !taskStyles) {
        return false;
    }
    const panelIds = panelId === undefined ? [...panelOwners.keys()] : [panelId];
    for (const id of panelIds) {
        const styles = panelOwners.get(id);
        if (!styles) {
            continue;
        }
        for (const style of styles) {
            const entry = taskStyles.get(style);
            if (!entry) {
                continue;
            }
            --entry.refs;
            if (entry.refs > 0) {
                continue;
            }
            entry.element.remove();
            taskStyles.delete(style);
        }
        panelOwners.delete(id);
    }
    if (!panelOwners.size) {
        taskOwners!.delete(formId);
    }
    if (!taskOwners!.size) {
        formStyleOwners.delete(taskId);
    }
    if (!taskStyles.size) {
        formStyleCache.delete(taskId);
    }
    return true;
}

/**
 * --- 创建任务时连同一起创建的 style 标签 ---
 * @param taskId 任务 id
 */
export function createToStyleList(taskId: string): void {
    formStyleCache.delete(taskId);
    formStyleOwners.delete(taskId);
    styleList.insertAdjacentHTML('beforeend', `<div id="cg-style-task${taskId}"><div class="cg-style-control"></div><div class="cg-style-theme"></div><style class="cg-style-global"></style><div class="cg-style-form"></div></div>`);
}

/**
 * --- 任务结束时需要移除 task 的所有 style ---
 * @param taskId 任务 id
 */
export function removeFromStyleList(taskId: string): void {
    document.getElementById('cg-style-task' + taskId)?.remove();
    formStyleCache.delete(taskId);
    formStyleOwners.delete(taskId);
}

/**
 * --- 将 style 内容写入 dom ---
 * @param taskId 当前任务 ID
 * @param style 样式内容
 * @param type 插入的类型
 * @param formId 当前窗体 ID（global 下可空，theme 下为主题唯一标识符，control 下为控件名）
 * @param panelId 若是 panel 中创建的则需要指定 panelId，仅 type 为 form 有效
 */
export function pushStyle(taskId: string, style: string, type: 'global' | 'theme' | 'control' | 'form' = 'global', formId: string = '', panelId?: string): void {
    const el = document.querySelector(`#cg-style-task${taskId} > .cg-style-${type}`);
    if (!el) {
        return;
    }
    if (type === 'global') {
        el.innerHTML = style;
    }
    else if (type === 'theme' || type === 'control') {
        el.insertAdjacentHTML('beforeend', `<style data-name="${formId}">${style}</style>`);
    }
    else {
        // --- form ---
        let taskOwners = formStyleOwners.get(taskId);
        if (!taskOwners) {
            taskOwners = new Map();
            formStyleOwners.set(taskId, taskOwners);
        }
        let panelOwners = taskOwners.get(formId);
        if (!panelOwners) {
            panelOwners = new Map();
            taskOwners.set(formId, panelOwners);
        }
        const panelKey = panelId ?? '';
        let styles = panelOwners.get(panelKey);
        if (!styles) {
            styles = new Set();
            panelOwners.set(panelKey, styles);
        }
        if (styles.has(style)) {
            return;
        }
        styles.add(style);
        let taskStyles = formStyleCache.get(taskId);
        if (!taskStyles) {
            taskStyles = new Map();
            formStyleCache.set(taskId, taskStyles);
        }
        const cached = taskStyles.get(style);
        if (cached) {
            ++cached.refs;
            return;
        }
        const styleElement = document.createElement('style');
        styleElement.className = 'cg-style-form' + formId;
        styleElement.dataset.panel = panelKey;
        styleElement.textContent = style;
        el.appendChild(styleElement);
        taskStyles.set(style, {
            'element': styleElement,
            'refs': 1
        });
    }
}

/**
 * --- 移除 style 样式 dom ---
 * @param taskId 要移除的任务 ID
 * @param type 移除的类型
 * @param formId 要移除的窗体 ID
 * @param panelId type 为 form 模式下若不指定则当前 form 包含 panel 的样式都会被移除
 */
export function removeStyle(taskId: string, type: 'global' | 'theme' | 'control' | 'form' = 'global', formId: string = '', panelId?: string): void {
    const styleTask = document.getElementById('cg-style-task' + taskId);
    if (!styleTask) {
        return;
    }
    if (type === 'global') {
        const el = styleTask.querySelector(`.cg-style-global`);
        if (!el) {
            return;
        }
        el.innerHTML = '';
    }
    else if (type === 'theme' || type === 'control') {
        if (!formId) {
            const el = styleTask.querySelector(`.cg-style-${type}`);
            if (!el) {
                return;
            }
            el.innerHTML = '';
        }
        else {
            const elist = styleTask.querySelectorAll(`.cg-style-${type} > [data-name='${formId}']`);
            for (let i = 0; i < elist.length; ++i) {
                elist.item(i).remove();
            }
        }
    }
    else {
        // --- form ---
        if (removeFormStyle(taskId, formId, panelId)) {
            return;
        }
        const elist = styleTask.querySelectorAll('.cg-style-form' + formId.toString() + (panelId ? '[data-panel="' + panelId.toString() + '"]' : ''));
        for (let i = 0; i < elist.length; ++i) {
            elist.item(i).remove();
        }
    }
}

/**
 * --- 获取任务中子类有几个子元素 ---
 * @param taskId 任务 ID
 * @param type 类型
 */
export function getStyleCount(taskId: clickgo.core.TCurrent, type: 'theme' | 'control' | 'form'): number {
    if (typeof taskId !== 'string') {
        taskId = taskId.taskId;
    }
    return document.querySelectorAll(`#cg-style-task${taskId} > .cg-style-${type} > style`).length;
}

// ---------------------
// --- watchPosition ---
// ---------------------

/**
 * --- 监听中的标签对象，对应 formId -> 数组列表 ---
 */
const watchPositionObjects: Record<
    /** --- formId --- */
    string,
    Record<
        /** --- panelId 或 default --- */
        string,
        Record<
            /** --- index 值 --- */
            string,
            IWatchPositionItem
        >
    >
> = {};

/** --- 监视元素的 data-cg-poindex --- */
let watchPositionIndex: number = 0;

/**
 * --- 添加监视 Element 对象位置，元素移除后自动停止监视，已经监视中的不会再次监视，请短时间使用（虽然本方法也可以监听 element 的大小改变，但这是监听位置改变的副产品，如果仅仅监听大小改变请使用效率更高的 watch size） ---
 * @param el 要监视的大小
 * @param cb 回调函数
 * @param immediate 立刻先执行一次回调
 */
export function watchPosition(
    el: HTMLElement,
    cb: (state: {
        'position': boolean;
        'size': boolean;
    }) => void | Promise<void>,
    immediate: boolean = false
): boolean {
    if (isWatchPosition(el)) {
        return false;
    }
    if (immediate) {
        try {
            const r = cb({
                'position': false,
                'size': false
            });
            if (r instanceof Promise) {
                r.catch(() => {});
            }
        }
        catch {}
    }
    const formWrap = findParentByData(el, 'form-id');
    if (!formWrap) {
        return false;
    }
    const formId = formWrap.dataset.formId!;
    // --- 获取监视标签的所属 panel ---
    const panelWrap = findParentByData(el, 'panel-id');
    const panelId = panelWrap ? panelWrap.dataset.panelId! : 'default';
    // --- 创建 object ---
    if (!watchPositionObjects[formId]) {
        watchPositionObjects[formId] = {};
    }
    if (!watchPositionObjects[formId][panelId]) {
        watchPositionObjects[formId][panelId] = {};
    }
    watchPositionObjects[formId][panelId][watchPositionIndex] = {
        'el': el,
        'rect': el.getBoundingClientRect(),
        'handler': cb
    };
    el.dataset.cgPoindex = watchPositionIndex.toString();
    ++watchPositionIndex;
    ensureWatchTimer();
    return true;
}

/**
 * --- 移除监视 Element 对象位置 ---
 * @param el 要移除监视
 */
export function unwatchPosition(el: HTMLElement): void {
    const index = el.dataset.cgPoindex;
    if (index === undefined) {
        return;
    }
    const formWrap = findParentByData(el, 'form-id');
    if (!formWrap) {
        el.removeAttribute('data-cg-poindex');
        return;
    }
    const formId = formWrap.dataset.formId!;
    // --- 获取监视标签的所属 panel ---
    const panelWrap = findParentByData(el, 'panel-id');
    const panelId = panelWrap ? panelWrap.dataset.panelId! : 'default';
    el.removeAttribute('data-cg-poindex');
    if (!watchPositionObjects[formId]?.[panelId]) {
        return;
    }
    delete watchPositionObjects[formId][panelId][index];
    if (Object.keys(watchPositionObjects[formId][panelId]).length) {
        return;
    }
    delete watchPositionObjects[formId][panelId];
    if (Object.keys(watchPositionObjects[formId]).length) {
        return;
    }
    delete watchPositionObjects[formId];
    stopWatchTimerIfIdle();
}

/**
 * --- 检测一个标签是否正在被 watchSize ---
 * @param el 要检测的标签
 */
export function isWatchPosition(el: HTMLElement): boolean {
    return el.dataset.cgPoindex ? true : false;
}

/**
 * --- 清除某个窗体的所有 watch position 监视，虽然窗体结束后相关监视永远不会再被执行，但是会形成冗余 ---
 * @param formId 窗体 id
 * @param panelId 若指定则只清除当前窗体的某个 panel 的 watch
 */
export function clearWatchPosition(formId: string, panelId?: string): void {
    if (!watchPositionObjects[formId]) {
        return;
    }
    for (const panel in watchPositionObjects[formId]) {
        if (panelId) {
            if (panel !== panelId) {
                continue;
            }
        }
        for (const index in watchPositionObjects[formId][panel]) {
            const item = watchPositionObjects[formId][panel][index];
            item.el.removeAttribute('data-cg-poindex');
        }
        delete watchPositionObjects[formId][panel];
    }
    if (Object.keys(watchPositionObjects[formId]).length) {
        return;
    }
    delete watchPositionObjects[formId];
    stopWatchTimerIfIdle();
}

// -----------------
// --- watchSize ---
// -----------------

/** --- 被监视中的元素 --- */
const watchSizeList: Record<string, IWatchSizeItem> = {};

/**
 * --- 获取当前 watch size 中的元素总数 ---
 * @param taskId 留空则获取全部总数 ---
 */
export function getWatchSizeCount(taskId?: lCore.TCurrent): number {
    if (!taskId) {
        return Object.keys(watchSizeList).length;
    }
    if (typeof taskId !== 'string') {
        taskId = taskId.taskId;
    }
    let count = 0;
    for (const id in watchSizeList) {
        const item = watchSizeList[id];
        if ((item.handler?.taskId !== taskId) && !item.handlers.some(handler => handler.taskId === taskId)) {
            continue;
        }
        ++count;
    }
    return count;
}

/** --- 监视元素的 data-cg-roindex --- */
let watchSizeIndex: number = 0;

// --- 创建 ro 对象 ---
const resizeObserver = new ResizeObserver(function(entries): void {
    for (const entrie of entries) {
        const el = entrie.target as HTMLElement;
        if (!document.body.contains(el)) {
            resizeObserver.unobserve(el);
            const index = el.dataset.cgRoindex;
            el.removeAttribute('data-cg-roindex');
            if (index !== undefined) {
                delete watchSizeList[index];
            }
            continue;
        }
        const info = getWatchSizeInfo(el);
        if (!info) {
            continue;
        }
        const handlers = info.item.handler ? [info.item.handler, ...info.item.handlers] : [...info.item.handlers];
        for (const handler of handlers) {
            try {
                const r = handler.handler();
                if (r instanceof Promise) {
                    r.catch(() => {});
                }
            }
            catch {}
        }
    }
});

/**
 * --- 获取元素的尺寸监听记录，索引残留或被复制时自动清理 ---
 * @param el 要查询的元素
 */
function getWatchSizeInfo(el: HTMLElement): {
    'index': string;
    'item': IWatchSizeItem;
} | null {
    const index = el.dataset.cgRoindex;
    if (index === undefined) {
        return null;
    }
    const item = watchSizeList[index];
    if (item?.el === el) {
        return {
            'index': index,
            'item': item
        };
    }
    el.removeAttribute('data-cg-roindex');
    return null;
}

/**
 * --- 创建元素的尺寸监听记录 ---
 * @param el 要监听的元素
 */
function createWatchSizeInfo(el: HTMLElement): {
    'index': string;
    'item': IWatchSizeItem;
} {
    const index = watchSizeIndex.toString();
    const item: IWatchSizeItem = {
        'el': el,
        'handlers': []
    };
    resizeObserver.observe(el, {
        'box': 'border-box',
    });
    watchSizeList[index] = item;
    el.dataset.cgRoindex = index;
    ++watchSizeIndex;
    return {
        'index': index,
        'item': item
    };
}

/**
 * --- 移除没有订阅者的尺寸监听记录 ---
 * @param info 尺寸监听记录
 */
function removeWatchSizeInfo(info: {
    'index': string;
    'item': IWatchSizeItem;
}): void {
    if (info.item.handler || info.item.handlers.length) {
        return;
    }
    resizeObserver.unobserve(info.item.el);
    info.item.el.removeAttribute('data-cg-roindex');
    delete watchSizeList[info.index];
}

/**
 * --- 添加监视 Element 对象大小，元素移除后自动停止监视，已经通过本方法监视的不会再次监视 ---
 * @param current 当前执行的任务
 * @param el 要监视的大小
 * @param cb 回调函数
 * @param immediate 立刻先执行一次回调
 */
export function watchSize(
    current: lCore.TCurrent,
    el: HTMLElement,
    cb: () => void | Promise<void>,
    immediate: boolean = false,
): boolean {
    if (typeof current !== 'string') {
        current = current.taskId;
    }
    if ((current !== sysId) && !lTask.getOrigin(current)) {
        return false;
    }
    const info = getWatchSizeInfo(el);
    if (info?.item.handler) {
        return false;
    }
    if (immediate) {
        try {
            const r = cb();
            if (r instanceof Promise) {
                r.catch(() => {});
            }
        }
        catch {}
    }
    const item = info?.item ?? createWatchSizeInfo(el).item;
    item.handler = {
        'handler': cb,
        'taskId': current
    };
    return true;
}

/**
 * --- 移除监视 Element 对象大小 ---
 * @param el 要移除监视
 */
export function unwatchSize(el: HTMLElement): void {
    const info = getWatchSizeInfo(el);
    if (!info?.item.handler) {
        return;
    }
    delete info.item.handler;
    removeWatchSizeInfo(info);
}

/**
 * --- 添加可与其他订阅者共存的 Element 大小监视 ---
 * @param current 当前执行的任务
 * @param el 要监视的大小
 * @param cb 回调函数
 * @param immediate 立刻先执行一次回调
 */
export function watchSizeMulti(
    current: lCore.TCurrent,
    el: HTMLElement,
    cb: () => void | Promise<void>,
    immediate: boolean = false,
): boolean {
    if (typeof current !== 'string') {
        current = current.taskId;
    }
    if ((current !== sysId) && !lTask.getOrigin(current)) {
        return false;
    }
    const info = getWatchSizeInfo(el);
    if (info?.item.handlers.some(handler => (handler.handler === cb) && (handler.taskId === current))) {
        return false;
    }
    if (immediate) {
        try {
            const r = cb();
            if (r instanceof Promise) {
                r.catch(() => {});
            }
        }
        catch {}
    }
    const item = info?.item ?? createWatchSizeInfo(el).item;
    item.handlers.push({
        'handler': cb,
        'taskId': current
    });
    return true;
}

/**
 * --- 移除当前任务的可共存 Element 大小监视 ---
 * @param current 当前执行的任务
 * @param el 要移除监视的元素
 * @param cb 只移除此回调，留空则移除当前任务在本元素上的全部可共存回调
 */
export function unwatchSizeMulti(
    current: lCore.TCurrent,
    el: HTMLElement,
    cb?: () => void | Promise<void>
): void {
    if (typeof current !== 'string') {
        current = current.taskId;
    }
    const info = getWatchSizeInfo(el);
    if (!info) {
        return;
    }
    info.item.handlers = info.item.handlers.filter(handler => {
        if (handler.taskId !== current) {
            return true;
        }
        return cb ? handler.handler !== cb : false;
    });
    removeWatchSizeInfo(info);
}

/**
 * --- 检测一个标签是否正在被 watchSize ---
 * @param el 要检测的标签
 */
export function isWatchSize(el: HTMLElement): boolean {
    return getWatchSizeInfo(el) ? true : false;
}

/**
 * --- 清除某个任务的所有 watch size 监视 ---
 * @param taskId 任务 id
 */
export function clearWatchSize(taskId: lCore.TCurrent): void {
    if (typeof taskId !== 'string') {
        taskId = taskId.taskId;
    }
    for (const index in watchSizeList) {
        const item = watchSizeList[index];
        if (item.handler?.taskId === taskId) {
            delete item.handler;
        }
        item.handlers = item.handlers.filter(handler => handler.taskId !== taskId);
        if (item.handler || item.handlers.length) {
            continue;
        }
        resizeObserver.unobserve(item.el);
        item.el.removeAttribute('data-cg-roindex');
        delete watchSizeList[index];
    }
}

// -------------
// --- watch ---
// -------------

/** --- 监视 dom 变动中的元素 */
const watchList: Record<string, IWatchItem> = {};

/**
 * --- 获取当前 watch 中的元素总数 ---
 * @param taskId 留空则获取全部总数 ---
 */
export function getWatchCount(taskId?: string): number {
    if (!taskId) {
        return Object.keys(watchList).length;
    }
    let count = 0;
    for (const id in watchList) {
        if (watchList[id].taskId !== taskId) {
            continue;
        }
        ++count;
    }
    return count;
}

/** --- 监视元素的 data-cg-moindex --- */
let watchIndex: number = 0;

/**
 * --- 添加 DOM 内容变化监视 ---
 * @param current 当前任务
 * @param el dom 对象
 * @param cb 回调
 * @param mode 监听模式，默认 default
 */
export function watch(current: lCore.TCurrent, el: HTMLElement, cb: (mutations: MutationRecord[]) => void | Promise<void>, mode: 'child' | 'childsub' | 'style' | 'text' | 'default' = 'default', immediate: boolean = false): boolean {
    if (typeof current !== 'string') {
        current = current.taskId;
    }
    if ((current !== sysId) && !lTask.getOrigin(current)) {
        return false;
    }
    if (isWatch(el)) {
        return false;
    }
    if (immediate) {
        try {
            const r = cb([]);
            if (r instanceof Promise) {
                r.catch(() => {});
            }
        }
        catch {}
    }
    const index = watchIndex;
    let moi: MutationObserverInit;
    switch (mode) {
        case 'child': {
            moi = {
                'childList': true
            };
            break;
        }
        case 'childsub': {
            moi = {
                'childList': true,
                'subtree': true
            };
            break;
        }
        case 'style': {
            moi = {
                'attributeFilter': ['style', 'class'],
                'attributeOldValue': true,
                'attributes': true
            };
            break;
        }
        case 'text': {
            moi = {
                'characterData': true,
                'childList': true,
                'subtree': true
            };
            break;
        }
        default: {
            moi = {
                'attributeFilter': ['style', 'class'],
                'attributeOldValue': true,
                'attributes': true,
                'characterData': true,
                'childList': true,
                'subtree': true
            };
        }
    }
    const mo = new MutationObserver((mutations) => {
        if (!document.body.contains(el)) {
            mo.disconnect();
            el.removeAttribute('data-cg-moindex');
            delete watchList[index];
            return;
        }
        try {
            const r = cb(mutations);
            if (r instanceof Promise) {
                r.catch(() => {});
            }
        }
        catch {}
    });
    mo.observe(el, moi);
    watchList[index] = {
        'el': el,
        'mo': mo,
        'taskId': current,
    };
    el.dataset.cgMoindex = index.toString();
    ++watchIndex;
    return true;
    /*
    {
        'attributeFilter': ['style', 'class'],
        'attributes': true,
        'characterData': true,
        'childList': true,
        'subtree': true
    }
    */
}

/**
 * --- 移除监视 Element 对象变动 ---
 * @param taskId 任务 id
 * @param el 要移除监视
 */
export function unwatch(taskId: lCore.TCurrent, el: HTMLElement): void {
    if (typeof taskId !== 'string') {
        taskId = taskId.taskId;
    }
    const index = el.dataset.cgMoindex;
    if (index === undefined) {
        return;
    }
    const item = watchList[index];
    if (item.taskId !== taskId) {
        return;
    }
    el.removeAttribute('data-cg-moindex');
    watchList[index].mo.disconnect();
    delete watchList[index];
}

/**
 * --- 检测一个标签是否正在被 watchSize ---
 * @param el 要检测的标签
 */
export function isWatch(el: HTMLElement): boolean {
    return el.dataset.cgMoindex ? true : false;
}

/**
 * --- 清除某个任务下面的所有 watch 监视 ---
 * @param taskId 任务 id
 */
export function clearWatch(taskId: lCore.TCurrent): void {
    if (typeof taskId !== 'string') {
        taskId = taskId.taskId;
    }
    for (const index in watchList) {
        const item = watchList[index];
        if (taskId !== item.taskId) {
            continue;
        }
        item.el.removeAttribute('data-cg-moindex');
        item.mo.disconnect();
        delete watchList[index];
    }
}

// ----------------------
// --- watch cg timer ---
// ----------------------

// --- watch 和 watchSize 依靠 cg 去清除元素已经消失但还占用 map 的情况 ---
// --- style 和 property 因为是我们自己实现的，随时就能知道元素是否已经被移除了 ---

/**
 * --- 立即清理已脱离文档的 watchSize 与 watch 监听记录，避免游离 DOM 滞留至后台定时周期 ---
 */
export function pruneDetachedWatchers(): void {
    for (const index in watchSizeList) {
        const item = watchSizeList[index];
        if (document.body.contains(item.el)) {
            continue;
        }
        resizeObserver.unobserve(item.el);
        item.el.removeAttribute('data-cg-roindex');
        delete watchSizeList[index];
    }
    for (const index in watchList) {
        const item = watchList[index];
        if (document.body.contains(item.el)) {
            continue;
        }
        item.mo.disconnect();
        item.el.removeAttribute('data-cg-moindex');
        delete watchList[index];
    }
}

const watchCgTimerHandler = function(): void {
    pruneDetachedWatchers();
    window.setTimeout(watchCgTimerHandler, 1000 * 60 * 7);
};
watchCgTimerHandler();

// ------------------
// --- watchStyle ---
// ------------------

/**
 * --- 样式变化通知回调 ---
 * @param name CSS 属性名
 * @param value 当前计算样式值
 * @param old 上次记录的计算样式值
 * @returns 无返回值，可异步完成
 */
export type TWatchStyleCallback = (name: string, value: string, old: string) => void | Promise<void>;

/** --- 单个属性的上次值与订阅者 --- */
interface IWatchStyleName {
    'val': string;
    'cb': TWatchStyleCallback[];
}

/** --- 元素所属 Form/Panel 的样式监听记录 --- */
interface IWatchStyleItem {
    'el': HTMLElement;
    'sd': CSSStyleDeclaration & Record<string, string>;
    'formId': string;
    'panelId': string;
    'index': string;
    'names': Record<string, IWatchStyleName>;
}

const watchStyleList: Record<
    /** --- formId --- */
    string,
    Record<
        /** --- panelId 或 default --- */
        string,
        Record<
            /** --- index 值 --- */
            string,
            IWatchStyleItem
        >
    >
> = {};

/** --- 按真实元素查询记录，避免复制或移除后的 DOM 索引指向其他监听 --- */
const watchStyleElements = new WeakMap<HTMLElement, IWatchStyleItem>();

/** --- 监视元素的 data-cg-styleindex --- */
let watchStyleIndex: number = 0;

/**
 * --- 移除一条样式监听记录及空的 Form/Panel 分组 ---
 * @param item 要移除的监听记录
 * @returns 无返回值
 */
function removeWatchStyleItem(item: IWatchStyleItem): void {
    const panels = watchStyleList[item.formId];
    const items = panels?.[item.panelId];
    if (items?.[item.index] === item) {
        delete items[item.index];
        if (!Object.keys(items).length) {
            delete panels[item.panelId];
        }
        if (!Object.keys(panels).length) {
            delete watchStyleList[item.formId];
        }
    }
    if (watchStyleElements.get(item.el) === item) {
        watchStyleElements.delete(item.el);
        item.el.removeAttribute('data-cg-styleindex');
    }
    stopWatchTimerIfIdle();
}

/**
 * --- 监听一个标签的计算后样式的变化 ---
 * @param el 对象
 * @param name 样式名
 * @param cb 变更回调
 * @param immediate 是否立刻执行一次
 * @returns 无返回值
 */
export function watchStyle(
    el: HTMLElement,
    name: string | string[],
    cb: TWatchStyleCallback,
    immediate: boolean = false
): void {
    if (typeof name === 'string') {
        name = [name];
    }
    if (!name.length) {
        return;
    }
    const formWrap = findParentByData(el, 'form-id');
    if (!formWrap) {
        return;
    }
    const formId = formWrap.dataset.formId!;
    const panelWrap = findParentByData(el, 'panel-id');
    const panelId = panelWrap ? panelWrap.dataset.panelId! : 'default';
    let item = watchStyleElements.get(el);
    if (item && ((item.formId !== formId) || (item.panelId !== panelId))) {
        removeWatchStyleItem(item);
        item = undefined;
    }
    if (!item) {
        const index = (watchStyleIndex++).toString();
        item = {
            'el': el,
            'sd': getComputedStyle(el) as CSSStyleDeclaration & Record<string, string>,
            'formId': formId,
            'panelId': panelId,
            'index': index,
            'names': {}
        };
        watchStyleList[formId] ??= {};
        watchStyleList[formId][panelId] ??= {};
        watchStyleList[formId][panelId][index] = item;
        watchStyleElements.set(el, item);
        el.dataset.cgStyleindex = index;
        ensureWatchTimer();
    }
    for (const n of name) {
        if (watchStyleElements.get(el) !== item) {
            return;
        }
        const entry = item.names[n];
        const value = (!entry || immediate) ? item.sd[n] : entry.val;
        if (!entry) {
            item.names[n] = {
                'val': value,
                'cb': [cb]
            };
        }
        else {
            entry.cb.push(cb);
        }
        if (immediate) {
            const result = cb(n, value, '');
            if (result instanceof Promise) {
                result.catch(() => {});
            }
        }
    }
}

/**
 * --- 取消元素的样式监听，可只移除指定属性或指定回调 ---
 * @param el 要取消监听的元素，移出页面后仍可取消
 * @param name 样式名，留空则匹配全部属性
 * @param cb 只移除此回调，留空则移除匹配属性的全部回调
 * @returns 无返回值
 */
export function unwatchStyle(el: HTMLElement, name?: string | string[], cb?: TWatchStyleCallback): void {
    const item = watchStyleElements.get(el);
    if (!item) {
        return;
    }
    const names = name === undefined ? Object.keys(item.names) : (typeof name === 'string' ? [name] : name);
    for (const n of names) {
        const entry = item.names[n];
        if (!entry) {
            continue;
        }
        if (cb) {
            entry.cb = entry.cb.filter(handler => handler !== cb);
            if (entry.cb.length) {
                continue;
            }
        }
        delete item.names[n];
    }
    if (!Object.keys(item.names).length) {
        removeWatchStyleItem(item);
    }
}

/**
 * --- 检测一个标签是否正在被 watchStyle ---
 * @param el 要检测的标签
 * @returns 是否有属于该元素的样式监听
 */
export function isWatchStyle(el: HTMLElement): boolean {
    return watchStyleElements.has(el);
}

/**
 * --- 清除某个窗体的所有 watch style 监视 ---
 * @param formId 窗体 id
 * @param panelId 若指定则只清除当前窗体的某个 panel 的 watch
 * @returns 无返回值
 */
export function clearWatchStyle(formId: string, panelId?: string): void {
    const panels = watchStyleList[formId];
    if (!panels) {
        return;
    }
    for (const panel in panels) {
        if ((panelId !== undefined) && (panel !== panelId)) {
            continue;
        }
        for (const index in panels[panel]) {
            removeWatchStyleItem(panels[panel][index]);
        }
    }
}

/**
 * --- 先采集本轮全部样式变化，再通知订阅者，避免回调写入与计算样式读取交错 ---
 * @param formId 当前焦点 Form
 * @param panelIds 当前活跃 Panel 列表
 * @returns 无返回值
 */
function checkWatchStyle(formId: string, panelIds: string[]): void {
    const panels = watchStyleList[formId];
    if (!panels) {
        return;
    }
    const pending: Array<{
        'item': IWatchStyleItem;
        'entry': IWatchStyleName;
        'name': string;
        'value': string;
        'old': string;
        'callbacks': TWatchStyleCallback[];
    }> = [];
    const collect = (items: Record<string, IWatchStyleItem> | undefined): void => {
        if (!items) {
            return;
        }
        for (const index in items) {
            const item = items[index];
            if (!document.body.contains(item.el)) {
                removeWatchStyleItem(item);
                continue;
            }
            for (const name in item.names) {
                const entry = item.names[name];
                const value = item.sd[name];
                if (value === entry.val) {
                    continue;
                }
                const old = entry.val;
                entry.val = value;
                pending.push({
                    'item': item,
                    'entry': entry,
                    'name': name,
                    'value': value,
                    'old': old,
                    'callbacks': [...entry.cb]
                });
            }
        }
    };
    collect(panels.default);
    for (const id of panelIds) {
        collect(panels[id]);
    }
    for (const change of pending) {
        if (!document.body.contains(change.item.el)) {
            removeWatchStyleItem(change.item);
            continue;
        }
        for (const cb of change.callbacks) {
            // --- 前面的回调可能销毁控件、取消监听或重新注册，旧通知不能作用到新的记录 ---
            if ((watchStyleElements.get(change.item.el) !== change.item)
                || (change.item.names[change.name] !== change.entry)
                || !change.entry.cb.includes(cb)) {
                continue;
            }
            // --- 本轮已经保存所有新值，一个订阅者异常不能丢弃其他订阅者的通知 ---
            try {
                const result = cb(change.name, change.value, change.old);
                if (result instanceof Promise) {
                    result.catch(() => {});
                }
            }
            catch {}
        }
    }
}

// ---------------------
// --- watchProperty ---
// ---------------------

interface IWatchPropertyItem {
    'el': HTMLElement;
    'names': Record<string, {
        'val': string;
        'cb': Array<(name: string, value: string) => void | Promise<void>>;
    }>;
}

/**
 * --- 监听中的标签对象，对应 formId -> 数组列表 ---
 */
const watchPropertyObjects: Record<
    /** --- formId --- */
    string,
    Record<
        /** --- panelId 或 default --- */
        string,
        Record<
            /** --- index 值 --- */
            string,
            IWatchPropertyItem
        >
    >
> = {};

/** --- 监视元素的 data-cg-propertyindex --- */
let watchPropertyIndex: number = 0;

/**
 * --- 监听一个对象的属性变化 ---
 * @param el 对象
 * @param name 属性名
 * @param cb 回调函数
 * @param immediate 是否立即执行一次
 */
export function watchProperty(
    el: HTMLElement,
    name: string | string[],
    cb: (name: string, value: any) => void | Promise<void>,
    immediate: boolean = false
): void {
    if (typeof name === 'string') {
        name = [name];
    }
    // --- 获取监视标签的所属 wrap ---
    const formWrap = findParentByData(el, 'form-id');
    if (!formWrap) {
        return;
    }
    const formId = formWrap.dataset.formId!;
    // --- 获取监视标签的所属 panel ---
    const panelWrap = findParentByData(el, 'panel-id');
    const panelId = panelWrap ? panelWrap.dataset.panelId! : 'default';
    /** --- 监视 index 值 --- */
    const index = el.dataset.cgPropertyindex;
    if (index) {
        // --- 已经有监听了 ---
        const item = watchPropertyObjects[formId][panelId][index];
        for (const n of name) {
            if (!item.names[n]) {
                item.names[n] = {
                    'val': (item.el as any)[n],
                    'cb': [cb]
                };
            }
            else {
                item.names[n].cb.push(cb);
            }
            if (immediate) {
                cb(n, (item.el as any)[n]) as any;
            }
        }
        return;
    }
    // --- 创建 object ---
    if (!watchPropertyObjects[formId]) {
        watchPropertyObjects[formId] = {};
    }
    if (!watchPropertyObjects[formId][panelId]) {
        watchPropertyObjects[formId][panelId] = {};
    }
    // --- 创建监听 ---
    watchPropertyObjects[formId][panelId][watchPropertyIndex] = {
        'el': el,
        'names': {}
    };
    const item = watchPropertyObjects[formId][panelId][watchPropertyIndex];
    for (const n of name) {
        item.names[n] = {
            'val': (item.el as any)[n],
            'cb': [cb]
        };
        if (immediate) {
            cb(n, (item.el as any)[n]) as any;
        }
    }
    el.dataset.cgPropertyindex = watchPropertyIndex.toString();
    ++watchPropertyIndex;
    ensureWatchTimer();
}

/**
 * --- 检测一个标签是否正在被 watchProperty ---
 * @param el 要检测的标签
 */
export function isWatchProperty(el: HTMLElement): boolean {
    return el.dataset.cgPropertyindex ? true : false;
}

/**
 * --- 清除某个窗体的所有 watch property 监视，虽然窗体结束后相关监视永远不会再被执行，但是会形成冗余 ---
 * @param formId 窗体 id
 * @param panelId 若指定则只清除当前窗体的某个 panel 的 watch
 */
export function clearWatchProperty(formId: string, panelId?: string): void {
    if (!watchPropertyObjects[formId]) {
        return;
    }
    for (const panel in watchPropertyObjects[formId]) {
        if (panelId) {
            if (panel !== panelId) {
                continue;
            }
        }
        for (const index in watchPropertyObjects[formId][panel]) {
            const item = watchPropertyObjects[formId][panel][index];
            item.el.removeAttribute('data-cg-propertyindex');
        }
        delete watchPropertyObjects[formId][panel];
    }
    if (Object.keys(watchPropertyObjects[formId]).length) {
        return;
    }
    delete watchPropertyObjects[formId];
    stopWatchTimerIfIdle();
}

// -------------------
// --- watch timer ---
// -------------------

export function getWatchInfo(): IGetWatchInfoResult {
    const rtn: IGetWatchInfoResult = {
        'formId': '',
        'default': {},
        'panels': {}
    };
    const formId = lForm.getFocus();
    if (!formId) {
        return rtn;
    }
    rtn.formId = formId;
    const panelIds = lForm.getActivePanel(formId);
    const handler = (item: {
        'el': HTMLElement;
        'names'?: Record<string, any>;
    }, type: 'style' | 'property' | 'position', panelId?: string): void => {
        if (panelId) {
            if (!rtn.panels[panelId]) {
                rtn.panels[panelId] = {};
            }
        }
        const ritem = panelId ? rtn.panels[panelId] : rtn.default;
        /** --- 控件名 --- */
        const cname = item.el.dataset.cgControl ?? findParentByData(item.el, 'cg-control')?.dataset.cgControl ?? 'unknown';
        if (!ritem[cname]) {
            ritem[cname] = {
                'style': {
                    'count': 0,
                    'list': []
                },
                'property': {
                    'count': 0,
                    'list': []
                },
                'position': {
                    'count': 0
                }
            };
        }
        ++ritem[cname][type].count;
        if (item.names && type !== 'position') {
            for (const name in item.names) {
                if (ritem[cname][type].list.includes(name)) {
                    continue;
                }
                ritem[cname][type].list.push(name);
            }
        }
    };
    // --- 先执行窗体默认的 ---
    if (watchStyleList[formId]) {
        if (watchStyleList[formId].default) {
            for (const index in watchStyleList[formId].default) {
                handler(watchStyleList[formId].default[index], 'style');
            }
        }
        // --- 再执行活跃的 panel 的 ---
        for (const id of panelIds) {
            if (watchStyleList[formId][id]) {
                for (const index in watchStyleList[formId][id]) {
                    handler(watchStyleList[formId][id][index], 'style', id.toString());
                }
            }
        }
    }
    // --- 先执行窗体默认的 ---
    if (watchPropertyObjects[formId]) {
        if (watchPropertyObjects[formId].default) {
            for (const index in watchPropertyObjects[formId].default) {
                handler(watchPropertyObjects[formId].default[index], 'property');
            }
        }
        // --- 再执行活跃的 panel 的 ---
        for (const id of panelIds) {
            if (watchPropertyObjects[formId]?.[id]) {
                for (const index in watchPropertyObjects[formId][id]) {
                    handler(watchPropertyObjects[formId][id][index], 'property', id.toString());
                }
            }
        }
    }
    // --- 先执行窗体默认的 ---
    if (watchPositionObjects[formId]) {
        if (watchPositionObjects[formId].default) {
            for (const index in watchPositionObjects[formId].default) {
                handler(watchPositionObjects[formId].default[index], 'position');
            }
        }
        // --- 再执行活跃的 panel 的 ---
        for (const id of panelIds) {
            if (watchPositionObjects[formId]?.[id]) {
                for (const index in watchPositionObjects[formId][id]) {
                    handler(watchPositionObjects[formId][id][index], 'position', id.toString());
                }
            }
        }
    }
    return rtn;
}

/** --- 是否已完成 dom.init 初始化 --- */
let inited = false;

/** --- watch style / property / position 共用的 rAF 调度 ID --- */
let watchTimer = 0;

/**
 * --- 判断对象是否包含任意键，避免 Object.keys 临时数组分配 ---
 * @param obj 目标对象
 */
function hasAnyKey(obj: Record<string, unknown>): boolean {
    for (const key in obj) {
        if (Object.prototype.hasOwnProperty.call(obj, key)) {
            return true;
        }
    }
    return false;
}

/**
 * --- 是否存在任意活跃的 rAF 轮询订阅 ---
 */
function hasActiveWatchTimer(): boolean {
    return hasAnyKey(watchStyleList) || hasAnyKey(watchPropertyObjects) || hasAnyKey(watchPositionObjects);
}

/**
 * --- 先采集全部属性变化再回调，避免读写交错 ---
 * @param formId 当前焦点 Form
 * @param panelIds 当前活跃 Panel 列表
 */
function checkWatchProperty(formId: string, panelIds: string[]): void {
    const panels = watchPropertyObjects[formId];
    if (!panels) {
        return;
    }
    const pending: Array<{
        'el': HTMLElement;
        'name': string;
        'value': any;
        'callbacks': Array<(name: string, value: string) => void | Promise<void>>;
    }> = [];
    const collect = (panelId: string): void => {
        const items = panels[panelId];
        if (!items) {
            return;
        }
        for (const index in items) {
            const item = items[index];
            if (!document.body.contains(item.el)) {
                delete items[index];
                if (!hasAnyKey(items)) {
                    delete panels[panelId];
                }
                if (!hasAnyKey(panels)) {
                    delete watchPropertyObjects[formId];
                }
                continue;
            }
            for (const name in item.names) {
                const value = (item.el as any)[name];
                if (value === item.names[name].val) {
                    continue;
                }
                item.names[name].val = value;
                pending.push({
                    'el': item.el,
                    'name': name,
                    'value': value,
                    'callbacks': [...item.names[name].cb]
                });
            }
        }
    };
    collect('default');
    for (const id of panelIds) {
        collect(id.toString());
    }
    for (const change of pending) {
        if (!document.body.contains(change.el)) {
            continue;
        }
        for (const cb of change.callbacks) {
            try {
                const r = cb(change.name, change.value);
                if (r instanceof Promise) {
                    r.catch(() => {});
                }
            }
            catch {}
        }
    }
}

/**
 * --- 先批量读取全部元素几何再通知订阅者，消除多浮层同步回流 ---
 * @param formId 当前焦点 Form
 * @param panelIds 当前活跃 Panel 列表
 */
function checkWatchPosition(formId: string, panelIds: string[]): void {
    const panels = watchPositionObjects[formId];
    if (!panels) {
        return;
    }
    const pending: Array<{
        'item': IWatchPositionItem;
        'panelId': string;
        'index': string;
        'position': boolean;
        'size': boolean;
    }> = [];
    const collect = (panelId: string): void => {
        const items = panels[panelId];
        if (!items) {
            return;
        }
        for (const index in items) {
            const item = items[index];
            if (!document.body.contains(item.el)) {
                delete items[index];
                if (!hasAnyKey(items)) {
                    delete panels[panelId];
                }
                if (!hasAnyKey(panels)) {
                    delete watchPositionObjects[formId];
                }
                continue;
            }
            const rect = item.el.getBoundingClientRect();
            const position = (item.rect.left !== rect.left) || (item.rect.top !== rect.top);
            const size = (item.rect.width !== rect.width) || (item.rect.height !== rect.height);
            item.rect = rect;
            if (position || size) {
                pending.push({
                    'item': item,
                    'panelId': panelId,
                    'index': index,
                    'position': position,
                    'size': size
                });
            }
        }
    };
    collect('default');
    for (const id of panelIds) {
        collect(id.toString());
    }
    for (const change of pending) {
        const activeItem = watchPositionObjects[formId]?.[change.panelId]?.[change.index];
        if ((activeItem !== change.item) || !document.body.contains(change.item.el)) {
            continue;
        }
        try {
            const r = change.item.handler({
                'position': change.position,
                'size': change.size
            });
            if (r instanceof Promise) {
                r.catch(() => {});
            }
        }
        catch {}
    }
}

const watchTimerHandler = function(): void {
    watchTimer = 0;
    if (lForm.getFocus) {
        /** --- 获得当前获得焦点的窗体 --- */
        const formId = lForm.getFocus();
        if (formId) {
            /** --- 活跃的 panel --- */
            const panelIds = lForm.getActivePanel(formId);
            checkWatchStyle(formId, panelIds);
            checkWatchProperty(formId, panelIds);
            checkWatchPosition(formId, panelIds);
        }
    }
    if (inited && !document.hidden && hasActiveWatchTimer()) {
        watchTimer = requestAnimationFrame(watchTimerHandler);
    }
};

/**
 * --- 按需启动 rAF 轮询，空闲时保持停止以节省 CPU ---
 */
function ensureWatchTimer(): void {
    if (!inited || document.hidden || watchTimer || !hasActiveWatchTimer()) {
        return;
    }
    watchTimer = requestAnimationFrame(watchTimerHandler);
}

/**
 * --- 当所有 rAF 轮询订阅均为空时停止轮询 ---
 */
function stopWatchTimerIfIdle(): void {
    if (!watchTimer || hasActiveWatchTimer()) {
        return;
    }
    cancelAnimationFrame(watchTimer);
    watchTimer = 0;
}

/**
 * --- 通过 data 名查找上层所有标签是否存在 ---
 * @param el 当前标签
 * @param name 要查找的 data 名
 * @param value data 对应的值，留空则代表只要匹配了名就可以
 */
export function findParentByData(el: HTMLElement, name: string, value?: string): HTMLElement | null {
    for (let parent = el.parentNode as HTMLElement | null; parent; parent = parent.parentNode as HTMLElement | null) {
        if (!parent.tagName) {
            continue;
        }
        if (parent.tagName.toLowerCase() === 'body') {
            break;
        }
        const v = parent.getAttribute('data-' + name);
        if (v !== null) {
            if (value) {
                if (value === v) {
                    return parent;
                }
                // --- value 不匹配 ---
                continue;
            }
            return parent;
        }
    }
    return null;
}

/**
 * --- 通过 class 名查找上层所有标签是否存在 ---
 * @param el 当前标签
 * @param name 要查找的 class 名
 */
export function findParentByClass(el: HTMLElement, name: string): HTMLElement | null {
    for (let parent = el.parentNode as HTMLElement | null; parent; parent = parent.parentNode as HTMLElement | null) {
        if (!parent.tagName) {
            continue;
        }
        if (parent.tagName.toLowerCase() === 'body') {
            break;
        }
        if (parent.classList.contains(name)) {
            return parent;
        }
    }
    return null;
}

/**
 * --- 通过 tagname 查找上层所有标签是否存在 ---
 * @param el 当前标签
 * @param name 要查找的 tagname 名，小写，如 table
 */
export function findParentByTag(el: HTMLElement, name: string): HTMLElement | null {
    for (let parent = el.parentNode as HTMLElement | null; parent; parent = parent.parentNode as HTMLElement | null) {
        if (!parent.tagName) {
            continue;
        }
        const tag = parent.tagName.toLowerCase();
        if (tag === 'body') {
            break;
        }
        if (tag === name) {
            return parent;
        }
    }
    return null;
}

/**
 * --- 判断一个元素是当前同级的第几位 ---
 * @param el 要判断的元素
 */
export function index(el: HTMLElement): number {
    let index = 0;
    let p = el.previousElementSibling;
    while (true) {
        if (!p) {
            break;
        }
        ++index;
        p = p.previousElementSibling;
    }
    return index;
}

/**
 * --- 查找指定 el 的同级所有元素 ---
 * @param el 基准
 * @returns HTMLElement[]
 */
export function siblings(el: HTMLElement): HTMLElement[] {
    if (!el.parentNode) {
        return [];
    }
    const list: HTMLElement[] = [];
    for (let i = 0; i < el.parentNode.children.length; ++i) {
        const e = el.parentNode.children.item(i) as HTMLElement;
        if (e === el) {
            continue;
        }
        list.push(e);
    }
    return list;
}

/**
 * --- 查找指定 el 的同级的存在 data 的元素 ---
 * @param el 基准
 * @param name data 名，不含 data-
 * @returns HTMLElement[]
 */
export function siblingsData(el: HTMLElement, name: string): HTMLElement[] {
    const list = siblings(el);
    const olist: HTMLElement[] = [];
    for (const item of list) {
        if (item.getAttribute('data-' + name) === null) {
            continue;
        }
        olist.push(item);
    }
    return olist;
}

/**
 * --- 全屏 ---
 */
export async function fullscreen(): Promise<boolean> {
    const he = document.getElementsByTagName('html')[0] as any;
    if (he.webkitRequestFullscreen) {
        await he.webkitRequestFullscreen();
        return true;
    }
    else if (he.requestFullscreen) {
        await he.requestFullscreen();
        return true;
    }
    else {
        return false;
    }
}

/**
 * --- 退出全屏 ---
 */
export async function exitFullscreen(): Promise<boolean> {
    const d = document as any;
    if (d.webkitExitFullscreen) {
        await d.webkitExitFullscreen();
        return true;
    }
    else if (d.exitFullscreen) {
        await d.exitFullscreen();
        return true;
    }
    else {
        return false;
    }
}

/**
 * --- 创建 element ---
 * @param tagName 标签名
 */
export function createElement<T extends keyof HTMLElementTagNameMap>(tagName: T): HTMLElementTagNameMap[T] {
    return document.createElement(tagName);
}

/** --- 获取元素的相对位置信息 --- */
export function getElementRPosition(el: HTMLElement, wrap: HTMLElement): {
    'left': number;
    'top': number;
    'width': number;
    'height': number;
} {
    const rect = el.getBoundingClientRect();
    const wrapRect = wrap.getBoundingClientRect();

    return {
        'left': rect.left - wrapRect.left,
        'top': rect.top - wrapRect.top,
        'width': rect.width,
        'height': rect.height
    };
}

/** --- 根据角位置获取八角坐标 --- */
export function getRectPoint(el: HTMLElement, wrap: HTMLElement, pos: 'lt' | 't' | 'tr' | 'r' | 'rb' | 'b' | 'bl' | 'l'): {
    'x': number;
    'y': number;
} {
    const p = getElementRPosition(el, wrap);
    const centerX = p.left + p.width / 2;
    const centerY = p.top + p.height / 2;

    switch (pos) {
        case 't': {
            return { 'x': centerX, 'y': p.top };
        }
        case 'tr': {
            return { 'x': p.left + p.width, 'y': p.top };
        }
        case 'r': {
            return { 'x': p.left + p.width, 'y': centerY };
        }
        case 'rb': {
            return { 'x': p.left + p.width, 'y': p.top + p.height };
        }
        case 'b': {
            return { 'x': centerX, 'y': p.top + p.height };
        }
        case 'bl': {
            return { 'x': p.left, 'y': p.top + p.height };
        }
        case 'l': {
            return { 'x': p.left, 'y': centerY };
        }
        case 'lt': {
            return { 'x': p.left, 'y': p.top };
        }
        default: {
            return { 'x': centerX, 'y': centerY };
        }
    }
}

/** --- 麦克风状态,0-未对讲,1-准备中,2-对讲中 --- */
let micState = 0;

/** --- 麦克风通过 WebSocket 对讲的 WebSocket 实例 --- */
let micWs: WebSocket | null = null;

const blob = new Blob([`
const minRms = .2;

class MicrophoneProcessor extends AudioWorkletProcessor {
    constructor() {
        super();
        this.voice = false;     // --- 当前是否是说话状态 ---
        this.voiceStart = 0;    // --- 从静音到说话时的开始时间 ---
        this.voiceLast = 0;     // --- 最后一次说话的时间 ---
        this.lastPost = 0;      // --- 最后一次发送 buffer 的时间 ---
    }
    // --- 计算音频帧的平均音量（均方根） ---
    // --- 大于等于 minRms 代表可能在说话 ---
    calculateVolume(channel) {
        let sum = 0;
        for (let i = 0; i < channel.length; i++) {
            // --- 平方和 ---
            sum += channel[i] * channel[i];
        }
        // --- 均方根 ---
        const rms = Math.sqrt(sum / channel.length);
        return rms;
    }

    process(inputs, outputs) {
        // --- 获取输入音频数据（单声道） ---
        const input = inputs[0];
        const channel = input[0];
        const now = Date.now();
        
        // --- 计算当前帧的音量 ---
        const volume = this.calculateVolume(channel);
        this.port.postMessage({
            'type': 'process',
            'rms': volume,
        });
        if (volume > minRms) {
            this.voiceLast = now;
        }

        // --- 判断是否要发送 buffer ---
        if (this.voice) {
            // --- 说话中 ---
            if (volume >= minRms) {
                // --- 继续说话 ---
            }
            else {
                // --- 判断是否说话结束 ---
                if (now - this.voiceLast >= 1_000) {
                    // --- 说话结束 ---
                    this.voice = false;
                    this.voiceStart = 0;
                    this.port.postMessage({
                        'type': 'voice-end'
                    });
                }
                // --- 不结束，等待到 1 秒观察 ---
            }
        }
        else {
            // --- 静音中 ---
            if (volume >= minRms) {
                // --- 判断是否要说话开始 ---
                if (this.voiceStart === 0) {
                    this.voiceStart = now;
                }
                if (now - this.voiceStart >= 300) {
                    // --- 说话开始 ---
                    this.voice = true;
                    this.port.postMessage({
                        'type': 'voice-start'
                    });
                }
                // --- 不开始，等待到 300ms 观察 ---
            }
            else {
                // --- 当前没声音，判断是否是真的安静了 ---
                if (now - this.voiceLast > 300) {
                    // --- 又安静了 ---
                    this.voiceStart = 0;
                }
            }
        }

        if (
            (now - this.voiceLast >= 3_000) &&
            (now - this.lastPost < 15_000)
        ) {
            // --- 超过 3 秒没声音直接 buffer 都不发送 ---
            return true;
        }

        // --- 转换为 Int16 ---
        const output = new Int16Array(channel.length);
        for (let i = 0; i < channel.length; i++) {
            // --- 限制范围并转换 ---
            const sample = Math.max(-1, Math.min(1, channel[i]));
            output[i] = sample < 0 ? sample * 32768 : sample * 32767;
        }

        // --- 通过消息将处理后的数据发送到主线程 ---
        this.lastPost = now;
        this.port.postMessage(output.buffer, [output.buffer]);
        
        // --- 保持处理器运行 ---
        return true;
    }
}

// --- 注册处理器 ---
registerProcessor('microphone-processor', MicrophoneProcessor);
`], { 'type': 'application/javascript' });
/** --- 音频处理器 --- */
const micProcessor = URL.createObjectURL(blob);

/** --- 麦克风通过 WebSocket 对讲 --- */
export const mic = {
    /**
     * --- 开始对讲 ---
     * @param ws ws:// wss://
     * @param opts 选项
     */
    start: async function(ws: string, opts: {
        /** --- 需要初次 message 认证返回 { "result": 1 } 后才开始对讲，默认为 true --- */
        'rtn'?: boolean;
        /** --- 开始事件回调，此时说话才会被发送 --- */
        onStart?: () => void | Promise<void>;
        /** --- 有人声开始 --- */
        onVoiceStart?: () => void | Promise<void>;
        /** --- 有人声结束 --- */
        onVoiceEnd?: () => void | Promise<void>;
        /** --- rms 音量回调 --- */
        onProcess?: (data: {
            'rms': number;
        }) => void | Promise<void>;
        /** --- 结束事件回调，主动结束也会回调 --- */
        onStop?: () => void | Promise<void>;
    } = {}): Promise<boolean> {
        if (micState > 0) {
            return true;
        }
        // --- 进入准备状态 ---
        micState = 1;
        const rtn = opts.rtn ??= true;
        try {
            /** --- 获取设备 --- */
            const stream = await navigator.mediaDevices.getUserMedia({
                'audio': true,
            });
            micWs = new WebSocket(ws);
            if (rtn) {
                micWs.onmessage = async ev => {
                    try {
                        const json = JSON.parse(ev.data);
                        if (json.result <= 0) {
                            mic.stop();
                            return;
                        }
                        micState = 2;   // --- 进入对讲状态 ---
                        await opts.onStart?.();
                    }
                    catch {
                        mic.stop();
                    }
                };
            }
            micWs.onopen = async () => {
                if (rtn) {
                    return;
                }
                micState = 2;   // --- 进入对讲状态 ---
                await opts.onStart?.();
            };
            micWs.onclose = () => {
                // --- 可能还没成功就失败了，在这里设置 ---
                micWs = null;
                micState = 0;
            };
            /** --- 目标采样率 --- */
            const targetSampleRate = 8000;
            const audioCtx = new AudioContext({
                'sampleRate': targetSampleRate,
            });
            /** --- 创建音频源节点 --- */
            const source = audioCtx.createMediaStreamSource(stream);
            await audioCtx.audioWorklet.addModule(micProcessor);
            /** --- 创建AudioWorklet节点 --- */
            const workletNode = new AudioWorkletNode(audioCtx, 'microphone-processor');
            // --- 连接节点 ---
            source.connect(workletNode);
            workletNode.connect(audioCtx.destination);
            // --- 监听事件 ---
            workletNode.port.onmessage = async ev => {
                if (!micWs) {
                    // --- micWs 没了，触发清理 ---
                    const tracks = stream.getTracks();
                    for (const track of tracks) {
                        track.stop();
                    }
                    await audioCtx.close();
                    workletNode.port.close();
                    workletNode.disconnect();
                    source.disconnect();
                    await opts.onStop?.();
                    return;
                }
                if (micState !== 2) {
                    return;
                }
                if (micWs.readyState === WebSocket.CLOSING || micWs.readyState === WebSocket.CLOSED) {
                    mic.stop();
                    return;
                }
                if (ev.data.type === 'voice-start') {
                    await opts.onVoiceStart?.();
                    return;
                }
                if (ev.data.type === 'voice-end') {
                    await opts.onVoiceEnd?.();
                    return;
                }
                if (ev.data.type === 'process') {
                    await opts.onProcess?.({
                        'rms': ev.data.rms,
                    });
                    return;
                }
                micWs.send(ev.data);
            };
            return true;
        }
        catch (err) {
            console.error('[LIB][DOM]', err);
            micState = 0;
            return false;
        }
    },
    /** --- 结束对讲 --- */
    stop: function() {
        micState = 0;
        if (!micWs) {
            return;
        }
        micWs.close();
    }
};

/** --- 系统级亮暗色覆写状态：system 跟随浏览器/OS，light/dark 由宿主（如 WebOS）主导 --- */
let colorSchemeMode: 'system' | 'light' | 'dark' = 'system';
let osDarkMode = false;
const darkChangeListeners = new Set<(dark: boolean) => void>();

/**
 * --- 订阅系统亮暗态（dom.is.dark）变化，供框架内部模块（如 theme.applyMode）自动响应 ---
 * @param listener 变化回调，参数为最新是否深色
 * @returns 取消订阅函数
 * @internal
 */
export function onDarkChange(listener: (dark: boolean) => void): () => void {
    darkChangeListeners.add(listener);
    return (): void => {
        darkChangeListeners.delete(listener);
    };
}

function setDarkState(next: boolean): void {
    if (!is) {
        return;
    }
    const prev = Boolean(is.dark);
    is.dark = next;
    if (prev !== next) {
        for (const listener of darkChangeListeners) {
            try {
                listener(next);
            }
            catch {
                // --- 单个订阅异常不影响其他主题响应 ---
            }
        }
    }
}

/**
 * --- 由宿主（如 WebOS）覆盖或恢复 ClickGo 系统亮暗态（驱动 dom.is.dark） ---
 * @param current 仅允许系统级 sysId 调用
 * @param scheme system 跟随真实 OS/浏览器，light/dark 强制指定宿主亮暗态
 * @returns 是否设置成功
 */
export function setColorScheme(current: string, scheme: 'system' | 'light' | 'dark'): boolean {
    if (!sysId || current !== sysId) {
        return false;
    }
    colorSchemeMode = scheme;
    setDarkState(scheme === 'system' ? osDarkMode : scheme === 'dark');
    return true;
}

/**
 * --- 获取当前宿主亮暗色策略 ---
 * @returns system、light 或 dark
 */
export function getColorScheme(): 'system' | 'light' | 'dark' {
    return colorSchemeMode;
}

// --- 需要初始化 ---

export function init(): void {
    if (inited) {
        return;
    }
    inited = true;
    osDarkMode = window.matchMedia('(prefers-color-scheme: dark)').matches;
    is = clickgo.modules.vue.reactive({
        'move': false,
        'shift': false,
        'ctrl': false,
        'meta': false,
        'full': false,
        'dark': colorSchemeMode === 'system' ? osDarkMode : colorSchemeMode === 'dark',
        'keyboard': false,
        'transition': true,
        'active': activeRuntime.isHostActive(document),
    });
    // --- 统一页签和窗口切换，更新响应式状态并广播活跃状态的变化 ---
    activeRuntime.watchActive(window, document, (active) => {
        is.active = active;
        lCore.trigger('activeChanged', active).catch(() => {});
    });
    // --- 处理 timer 类，窗体消失或无订阅时不进行监听 ---
    document.addEventListener('visibilitychange', function() {
        if (document.hidden) {
            if (watchTimer) {
                cancelAnimationFrame(watchTimer);
                watchTimer = 0;
            }
        }
        else {
            ensureWatchTimer();
        }
    });
    // --- 监听 fullscreen 情况的变动 ---
    document.addEventListener('fullscreenchange', function() {
        if ((document as any).webkitFullscreenElement) {
            is.full = true;
            return;
        }
        if (document.fullscreenElement) {
            is.full = true;
            return;
        }
        is.full = false;
    });
    // --- 键盘按下 ---
    window.addEventListener('keydown', function(e: KeyboardEvent) {
        switch (e.key) {
            case 'Shift': {
                is.shift = true;
                break;
            }
            case 'Control': {
                is.ctrl = true;
                break;
            }
            case 'Meta': {
                is.meta = true;
                break;
            }
        }
        lCore.trigger('keydown', e).catch(() => {});
    });
    // --- 键盘弹起 ---
    window.addEventListener('keyup', function(e: KeyboardEvent) {
        switch (e.key) {
            case 'Shift': {
                is.shift = false;
                break;
            }
            case 'Control': {
                is.ctrl = false;
                break;
            }
            case 'Meta': {
                is.meta = false;
                break;
            }
        }
        lCore.trigger('keyup', e).catch(() => {});
    });
    // --- 监测暗/亮模式：仅当宿主处于 system 模式时才随浏览器/OS 切换 ---
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', e => {
        osDarkMode = e.matches;
        if (colorSchemeMode === 'system') {
            setDarkState(e.matches);
        }
    });
    // --- 按需启动 timer（存在订阅时才调度） ---
    ensureWatchTimer();
}

// --- 类型 ---

/** --- 方向类型，从左上开始 --- */
export type TDomBorder = 'lt' | 't' | 'tr' | 'r' | 'rb' | 'b' | 'bl' | 'l' | '';

export type TDomBorderCustom = TDomBorder | { 'left': number; 'top'?: number; 'width': number; 'height'?: number; };

/** --- Element 的大小 --- */
export interface IDomSize {
    'top': number;
    'right': number;
    'bottom': number;
    'left': number;
    'width': number;
    'height': number;
    'padding': {
        'top': number;
        'right': number;
        'bottom': number;
        'left': number;
    };
    'border': {
        'top': number;
        'right': number;
        'bottom': number;
        'left': number;
    };
    'clientHeight': number;
    'clientWidth': number;
    'innerWidth': number;
    'innerHeight': number;
    'scrollWidth': number;
    'scrollHeight': number;
}

/** --- 监视位置中的元素 --- */
export interface IWatchPositionItem {
    'el': HTMLElement;
    'rect': DOMRect;
    'handler': (state: {
        'position': boolean;
        'size': boolean;
    }) => void | Promise<void>;
}

/** --- 监视大小中的元素 --- */
export interface IWatchSizeItem {
    'el': HTMLElement;
    'handler'?: {
        'handler': () => void | Promise<void>;
        'taskId': string;
    };
    'handlers': Array<{
        'handler': () => void | Promise<void>;
        'taskId': string;
    }>;
}

/** --- 监视变化中的元素 --- */
export interface IWatchItem {
    'el': HTMLElement;
    'mo': MutationObserver;
    'taskId'?: string;
}

/** --- 获取当前正在监视中的 property、style 和 position 的元素信息 --- */
export interface IGetWatchInfoResult {
    'formId': string;
    'default': Record<string, {
        'style': {
            'list': string[];
            'count': number;
        };
        'property': {
            'list': string[];
            'count': number;
        };
        'position': {
            'count': number;
        };
    }>;
    'panels': Record<string,
        Record<string, {
            'style': {
                'list': string[];
                'count': number;
            };
            'property': {
                'list': string[];
                'count': number;
            };
            'position': {
                'count': number;
            };
        }>
    >;
}
