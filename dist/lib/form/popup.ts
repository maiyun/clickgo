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
import type * as lCore from '../core';
import * as lDom from '../dom';
import * as lTool from '../tool';
import { state } from './state';
import { elements } from './system';
import { changeFocus } from './window';

/** --- showPop 选项 --- */
export interface IShowPopOptions {
    /** --- 自定义宽高 --- */
    'size'?: { 'width'?: number; 'height'?: number; };
    /** --- 为 true 时 pop 为空也会记录触发元素 --- */
    'null'?: boolean;
    /** --- 是否随内容尺寸更新位置 --- */
    'autoPosition'?: boolean;
    /** --- 是否随原元素位置更新 --- */
    'autoScroll'?: boolean;
    /** --- 默认加入 pop 流，为 false 时不会随全局点击自动隐藏 --- */
    'flow'?: boolean;
    /** --- 滚动内容默认 auto；带外部箭头的提示框使用 visible --- */
    'overflow'?: 'auto' | 'visible';
    /** --- 展示托管方式 --- */
    'way'?: 'normal' | 'click' | 'hover';
}

/** --- 记录浮层原有与已应用的视口尺寸限制，避免重复读取计算样式 --- */
interface IPopViewportStyle {
    'maxWidthSource': string;
    'maxWidthApplied': string;
    'maxHeightSource': string;
    'maxHeightApplied': string;
}

/** --- 当前处于 pop 流中的浮层层级栈与打开时间戳 --- */
const popInfo: {
    'list': HTMLElement[];
    'elList': HTMLElement[];
    'wayList': Array<'normal' | 'click' | 'hover'>;
    'time': number[];
    'lastZIndex': number;
} = {
    'list': [],
    'elList': [],
    'wayList': [],
    'time': [],
    'lastZIndex': 0,
};

/** --- 浮层显示/隐藏版本号，用于跳过过期延迟回调 --- */
const versions = new WeakMap<HTMLElement, number>();

/** --- 记录由浮层模块接管尺寸监听的节点，释放时避免误删外部监听 --- */
const sizeOwned = new WeakSet<HTMLElement>();

/** --- 记录由浮层模块接管位置监听的节点，释放时避免误删外部监听 --- */
const positionOwned = new WeakSet<HTMLElement>();

/** --- 非流式浮层到触发元素的映射，用于宿主卸载时统一清理 --- */
const flowing = new Map<HTMLElement, HTMLElement>();

/** --- 浮层视口约束样式缓存 --- */
const popViewportStyles = new WeakMap<HTMLElement, IPopViewportStyle>();

/** --- 上一次流式 showPop 的时间戳，防止 5ms 内重复触发 --- */
let lastShowPopTime: number = 0;

/**
 * --- 将标签追加到 pop 层 ---
 * @param el 要追加的标签
 * @returns 无返回值
 */
export function appendToPop(el: HTMLElement): void {
    elements.popList.appendChild(el);
}

/**
 * --- 将标签从 pop 层移除 ---
 * @param el 要移除的标签
 * @returns 无返回值
 */
export function removeFromPop(el: HTMLElement): void {
    elements.popList.removeChild(el);
}

/**
 * --- 读取当前处于打开状态的浮层元素列表（按层级由低到高） ---
 * @returns 正在显示的浮层根元素数组
 */
export function getOpenPops(): HTMLElement[] {
    const result: HTMLElement[] = [];
    for (const pop of popInfo.list) {
        if (pop.isConnected && !pop.hasAttribute('data-cg-pop-none')) {
            result.push(pop);
        }
    }
    return result;
}

/**
 * --- 获取 pop 显示出来的坐标并报系统全局记录 ---
 * @param el 响应的元素
 * @param pop 要显示 pop 元素
 * @param direction 要显示方向（以 $el 为准的 h 水平 v 垂直 t 垂直水平居中）或坐标
 * @param opt 显示选项
 * @returns 无返回值
 */
export function showPop(
    el: HTMLElement | lCore.IVue,
    pop: HTMLElement | lCore.IVue | undefined,
    direction: 'h' | 'v' | 't' | PointerEvent | { 'x': number; 'y': number; },
    opt: IShowPopOptions = {}
): void {
    if (!(el instanceof Element)) {
        if (!el.$el) {
            return;
        }
        el = el.$el;
    }
    if (pop && !(pop instanceof Element)) {
        if (!pop.$el) {
            return;
        }
        pop = pop.$el;
    }
    opt.null ??= false;
    opt.size ??= {};
    opt.flow ??= true;
    if (!pop && !opt.null) {
        return;
    }
    if (pop && !opt.flow) {
        if (pop.dataset.cgLevel !== undefined) {
            hidePop(pop);
        }
        pop.removeAttribute('data-cg-pop-none');
        pop.dataset.cgFlow = '';
        releaseSize(pop);
        flowing.set(pop, el);
        const version = nextVersion(pop);
        lTool.sleep(34).then(() => {
            if (versions.get(pop) !== version || pop.dataset.cgFlow === undefined) {
                return;
            }
            refreshPopPosition(el, pop, direction, opt.size, opt.overflow, true);
            if (opt.autoPosition) {
                if (lDom.watchSize(state.sysId, pop, () => {
                    refreshPopPosition(el, pop, direction, opt.size, opt.overflow);
                })) {
                    sizeOwned.add(pop);
                }
            }
            pop.dataset.cgOpen = '';
        }).catch(() => {});
        return;
    }
    const now = Date.now();
    if (now - lastShowPopTime < 5) {
        lastShowPopTime = now;
        return;
    }
    lastShowPopTime = now;
    if (pop?.dataset.cgFlow !== undefined) {
        hidePop(pop);
    }
    if (el.dataset.cgPopOpen !== undefined) {
        return;
    }
    const parentPop = lDom.findParentByData(el, 'cg-pop');
    if (parentPop?.dataset.cgLevel !== undefined) {
        const nextlevel = parseInt(parentPop.dataset.cgLevel, 10) + 1;
        if (popInfo.elList[nextlevel]) {
            hidePop(popInfo.elList[nextlevel]);
        }
    }
    else {
        hidePop();
    }
    if (!pop) {
        popInfo.elList.push(el);
        el.dataset.cgPopOpen = '';
        el.dataset.cgLevel = (popInfo.elList.length - 1).toString();
        return;
    }
    pop.removeAttribute('data-cg-pop-none');
    popInfo.list.push(pop);
    popInfo.elList.push(el);
    popInfo.wayList.push(opt.way ?? 'normal');
    popInfo.time.push(Date.now());
    pop.dataset.cgLevel = (popInfo.list.length - 1).toString();
    const version = nextVersion(pop);
    el.dataset.cgLevel = (popInfo.elList.length - 1).toString();
    lTool.sleep(34).then(() => {
        if (versions.get(pop) !== version || pop.dataset.cgLevel === undefined) {
            return;
        }
        refreshPopPosition(el, pop, direction, opt.size, opt.overflow, true);
        if (opt.autoPosition && typeof direction === 'string') {
            if (lDom.watchSize(state.sysId, pop, () => {
                refreshPopPosition(el, pop, direction, opt.size, opt.overflow);
            })) {
                sizeOwned.add(pop);
            }
        }
        if (opt.autoScroll && typeof direction === 'string') {
            if (lDom.watchPosition(el, () => {
                refreshPopPosition(el, pop, direction, opt.size, opt.overflow);
            })) {
                positionOwned.add(el);
            }
        }
        pop.dataset.cgOpen = '';
        el.dataset.cgPopOpen = '';
    }).catch(() => {});
}

/**
 * --- 隐藏正在显示中的所有 pop，或指定 pop/el ---
 * @param pop 要隐藏的浮层或触发元素；省略时隐藏全部
 * @returns 无返回值
 */
export function hidePop(pop?: HTMLElement | lCore.IVue): void {
    if (pop && !(pop instanceof HTMLElement)) {
        if (!pop.$el) {
            return;
        }
        pop = pop.$el;
    }
    if (!pop) {
        if (popInfo.elList.length === 0) {
            return;
        }
        hidePop(popInfo.elList[0]);
        return;
    }
    if (pop.dataset.cgFlow !== undefined) {
        const version = nextVersion(pop);
        flowing.delete(pop);
        pop.removeAttribute('data-cg-flow');
        pop.removeAttribute('data-cg-open');
        releaseSize(pop);
        lTool.sleep(334).then(() => {
            if (versions.get(pop) !== version
                || pop.dataset.cgFlow !== undefined
                || pop.dataset.cgLevel !== undefined) {
                return;
            }
            pop.dataset.cgPopNone = '';
        }).catch(() => {});
        return;
    }
    if (pop.dataset.cgLevel === undefined) {
        return;
    }
    const isPop = pop.dataset.cgPop !== undefined;
    const level = pop.dataset.cgLevel ? parseInt(pop.dataset.cgLevel, 10) : -1;
    if (level === -1) {
        return;
    }
    if (popInfo.elList[level + 1]) {
        hidePop(popInfo.elList[level + 1]);
    }
    if (isPop) {
        const version = nextVersion(pop);
        pop.removeAttribute('data-cg-open');
        pop.removeAttribute('data-cg-level');
        releaseSize(pop);
        releasePosition(popInfo.elList[level]);
        popInfo.elList[level].removeAttribute('data-cg-pop-open');
        popInfo.elList[level].removeAttribute('data-cg-level');
        lTool.sleep(334).then(() => {
            if (versions.get(pop) !== version
                || pop.dataset.cgLevel !== undefined
                || pop.dataset.cgFlow !== undefined) {
                return;
            }
            pop.dataset.cgPopNone = '';
        }).catch(() => {});
    }
    else {
        if (popInfo.list[level]) {
            const opop = popInfo.list[level];
            const version = nextVersion(opop);
            opop.removeAttribute('data-cg-open');
            opop.removeAttribute('data-cg-level');
            releaseSize(popInfo.list[level]);
            releasePosition(pop);
            lTool.sleep(334).then(() => {
                if (versions.get(opop) !== version
                    || opop.dataset.cgLevel !== undefined
                    || opop.dataset.cgFlow !== undefined) {
                    return;
                }
                opop.dataset.cgPopNone = '';
            }).catch(() => {});
        }
        pop.removeAttribute('data-cg-pop-open');
        pop.removeAttribute('data-cg-level');
    }
    popInfo.list.splice(level);
    popInfo.elList.splice(level);
    popInfo.wayList.splice(level);
    popInfo.time.splice(level);
}

/**
 * --- 检测 pop 是不是刚刚显示的 ---
 * @param el 触发元素或浮层层级
 * @returns 是否在 100 毫秒内显示
 */
export function isJustPop(el: HTMLElement | number): boolean {
    if (el instanceof HTMLElement) {
        const level = el.dataset.cgLevel;
        if (!level) {
            return false;
        }
        el = parseInt(level, 10);
    }
    const time = popInfo.time[el];
    if (Date.now() - time >= 100) {
        return false;
    }
    return true;
}

/**
 * --- 点下 pointerdown 屏幕任意一位置时根据点击处处理隐藏 pop 和焦点丢失事件，鼠标和 touch 只会响应一个 ---
 * @param e 事件对象
 * @returns 处理完成
 */
export async function doFocusAndPopEvent(e: PointerEvent): Promise<void> {
    const target = e.target;
    if (!target) {
        return;
    }
    const paths: HTMLElement[] = (e as any).path ?? (e.composedPath ? e.composedPath() : []);
    let isCgPopOpen: HTMLElement | null = null;
    for (const item of paths) {
        if (!item.tagName) {
            continue;
        }
        if (item.dataset.cgLevel !== undefined && item.dataset.cgPop === undefined) {
            isCgPopOpen = item;
            continue;
        }
        if (item.classList.contains('cg-form-wrap')) {
            const formId = item.getAttribute('data-form-id') ?? '';
            // --- 在切换焦点前先判定是否同一次按下刚打开的浮层，避免异步耗时超过 100ms 后把刚打开的浮层关掉 ---
            const justPop = isCgPopOpen !== null && isJustPop(isCgPopOpen);
            await changeFocus(formId);
            if (!justPop) {
                hidePop();
            }
            return;
        }
        if (item.tagName.toLowerCase() === 'body') {
            break;
        }
    }
    for (const item of paths) {
        if (!item.tagName) {
            continue;
        }
        if (item.tagName.toLowerCase() === 'body') {
            break;
        }
        if (item.dataset.cgPop !== undefined) {
            if (item.dataset.cgLevel) {
                const nextlevel = parseInt(item.dataset.cgLevel, 10) + 1;
                if (popInfo.wayList[nextlevel] === 'click' && !isJustPop(nextlevel)) {
                    hidePop(popInfo.list[nextlevel]);
                }
            }
            return;
        }
    }
    hidePop();
    await changeFocus();
}

/**
 * --- 在移除 DOM 前清除其中的浮层及监听 ---
 * @param root 将要移除的元素
 * @returns 无返回值
 */
export function cleanupPop(root: HTMLElement): void {
    for (const [pop, anchor] of [...flowing]) {
        if (root === pop || root.contains(pop) || root === anchor || root.contains(anchor)) {
            hidePop(pop);
        }
    }
    const index = popInfo.elList.findIndex(
        (el, i) => root === el
            || root.contains(el)
            || Boolean(popInfo.list[i] && (root === popInfo.list[i] || root.contains(popInfo.list[i])))
    );
    if (index >= 0) {
        hidePop(popInfo.elList[index]);
    }
}

/**
 * --- 递增并返回指定浮层的版本号 ---
 * @param el 浮层元素
 * @returns 新版本号
 */
function nextVersion(el: HTMLElement): number {
    const next = (versions.get(el) ?? 0) + 1;
    versions.set(el, next);
    return next;
}

/**
 * --- 释放浮层自身注册的尺寸监听 ---
 * @param el 浮层元素
 * @returns 无返回值
 */
function releaseSize(el: HTMLElement): void {
    if (sizeOwned.delete(el)) {
        lDom.unwatchSize(el);
    }
}

/**
 * --- 释放触发元素上注册的位置监听 ---
 * @param el 触发元素
 * @returns 无返回值
 */
function releasePosition(el: HTMLElement): void {
    if (positionOwned.delete(el)) {
        lDom.unwatchPosition(el);
    }
}

/**
 * --- 根据触发元素或坐标计算浮层位置与视口约束 ---
 * @param el 触发元素
 * @param pop 浮层元素
 * @param direction 显示方向或坐标
 * @param size 自定义宽高
 * @param overflow 溢出模式
 * @param opening 是否首次打开
 * @returns 无返回值
 */
function refreshPopPosition(
    el: HTMLElement,
    pop: HTMLElement,
    direction: 'h' | 'v' | 't' | PointerEvent | { 'x': number; 'y': number; },
    size: { 'width'?: number; 'height'?: number; } = {},
    overflow: 'auto' | 'visible' = 'auto',
    opening: boolean = false
): void {
    const viewportPadding = 4;
    const maxWidth = Math.max(0, window.innerWidth - viewportPadding * 2);
    const maxHeight = Math.max(0, window.innerHeight - viewportPadding * 2);
    let viewportStyle = popViewportStyles.get(pop);
    if (!viewportStyle) {
        const computedStyle = getComputedStyle(pop);
        viewportStyle = {
            'maxWidthSource': computedStyle.maxWidth === 'none' ? '' : computedStyle.maxWidth,
            'maxWidthApplied': '',
            'maxHeightSource': computedStyle.maxHeight === 'none' ? '' : computedStyle.maxHeight,
            'maxHeightApplied': '',
        };
        popViewportStyles.set(pop, viewportStyle);
    }
    else {
        const widthChanged = pop.style.maxWidth !== viewportStyle.maxWidthApplied;
        const heightChanged = pop.style.maxHeight !== viewportStyle.maxHeightApplied;
        if (widthChanged || heightChanged) {
            const computedStyle = getComputedStyle(pop);
            if (widthChanged) {
                viewportStyle.maxWidthSource = computedStyle.maxWidth === 'none' ? '' : computedStyle.maxWidth;
            }
            if (heightChanged) {
                viewportStyle.maxHeightSource = computedStyle.maxHeight === 'none' ? '' : computedStyle.maxHeight;
            }
        }
    }
    const maxWidthStyle = viewportStyle.maxWidthSource ? `min(${viewportStyle.maxWidthSource}, ${maxWidth}px)` : `${maxWidth}px`;
    const maxHeightStyle = viewportStyle.maxHeightSource ? `min(${viewportStyle.maxHeightSource}, ${maxHeight}px)` : `${maxHeight}px`;
    if (pop.style.maxWidth !== maxWidthStyle) {
        pop.style.maxWidth = maxWidthStyle;
    }
    if (pop.style.maxHeight !== maxHeightStyle) {
        pop.style.maxHeight = maxHeightStyle;
    }
    viewportStyle.maxWidthApplied = pop.style.maxWidth;
    viewportStyle.maxHeightApplied = pop.style.maxHeight;
    if (pop.style.boxSizing !== 'border-box') {
        pop.style.boxSizing = 'border-box';
    }
    if (pop.style.overflow !== overflow) {
        pop.style.overflow = overflow;
    }
    if (pop.style.overscrollBehavior !== 'contain') {
        pop.style.overscrollBehavior = 'contain';
    }
    if (size.width !== undefined) {
        const widthStyle = `${Math.max(0, Math.min(size.width, maxWidth))}px`;
        if (pop.style.width !== widthStyle) {
            pop.style.width = widthStyle;
        }
    }
    if (size.height !== undefined) {
        const heightStyle = `${Math.max(0, Math.min(size.height, maxHeight))}px`;
        if (pop.style.height !== heightStyle) {
            pop.style.height = heightStyle;
        }
    }
    const width = Math.min(pop.offsetWidth, maxWidth);
    const height = Math.min(pop.offsetHeight, maxHeight);
    let left: number;
    let top: number;
    const rtl = getComputedStyle(el).direction === 'rtl';
    if (typeof direction === 'string') {
        const bcr = el.getBoundingClientRect();
        if (direction === 'v') {
            left = rtl ? bcr.right - width : bcr.left;
            top = bcr.top + bcr.height;
        }
        else if (direction === 'h') {
            left = rtl ? bcr.left - width + 2 : bcr.right - 2;
            top = bcr.top - 2;
        }
        else {
            pop.removeAttribute('data-pop-t-bottom');
            left = bcr.left + bcr.width / 2 - width / 2;
            top = bcr.top - height - 10;
        }
        if (width + left > window.innerWidth - viewportPadding) {
            if (direction === 'v') {
                left = bcr.left + bcr.width - width;
            }
            else if (direction === 'h') {
                left = bcr.left - width + 2;
            }
            else {
                left = window.innerWidth - viewportPadding - width;
            }
        }
        if (left < viewportPadding) {
            if (direction === 'v') {
                left = bcr.left;
            }
            else if (direction === 'h') {
                left = bcr.right - 2;
            }
            else {
                left = viewportPadding;
            }
        }
        if (height + top > window.innerHeight - viewportPadding) {
            if (direction === 'v') {
                top = bcr.top - height;
            }
            else if (direction === 'h') {
                top = bcr.top + bcr.height - height + 2;
            }
        }
        else if (top < 0 && direction === 't') {
            top = bcr.top + bcr.height + 10;
            pop.dataset.popTBottom = '';
        }
    }
    else {
        let x: number;
        let y: number;
        if (direction instanceof PointerEvent) {
            x = direction.clientX;
            y = direction.clientY;
        }
        else {
            x = direction.x;
            y = direction.y;
        }
        left = rtl ? x - width - 5 : x + 5;
        top = y + 7;
        if (width + left > window.innerWidth - viewportPadding) {
            left = x - width - 5;
        }
        else if (left < viewportPadding) {
            left = x + 5;
        }
        if (height + top > window.innerHeight - viewportPadding) {
            top = y - height - 5;
        }
    }
    left = Math.max(viewportPadding, Math.min(left, window.innerWidth - viewportPadding - width));
    top = Math.max(viewportPadding, Math.min(top, window.innerHeight - viewportPadding - height));
    if (opening && pop.style.left && (pop.style.left !== `${left}px` || pop.style.top !== `${top}px`)) {
        const transition = pop.style.transition;
        pop.style.transition = 'none';
        pop.removeAttribute('data-cg-open');
        void pop.offsetWidth;
        pop.style.transition = transition;
    }
    const leftStyle = `${left}px`;
    const topStyle = `${top}px`;
    if (pop.style.left !== leftStyle) {
        pop.style.left = leftStyle;
    }
    if (pop.style.top !== topStyle) {
        pop.style.top = topStyle;
    }
    if (opening) {
        pop.style.zIndex = (++popInfo.lastZIndex).toString();
    }
}

/**
 * --- 按下 Escape 时关闭当前浮层流并归还焦点给首个触发元素 ---
 * @param e 键盘事件
 * @returns 无返回值
 */
function keydownPop(e: KeyboardEvent): void {
    if (e.key !== 'Escape' || e.isComposing || !popInfo.list.length) {
        return;
    }
    const anchor = popInfo.elList[0];
    hidePop();
    anchor.focus({ 'preventScroll': true });
    e.preventDefault();
}

window.addEventListener('pointerdown', (e) => {
    doFocusAndPopEvent(e).catch(() => {});
});

window.addEventListener('keydown', keydownPop);
