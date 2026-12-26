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
import * as lCore from '../core';
import * as lSound from '../sound';
import * as lTool from '../tool';
import { recordFormNotice } from './state';
import { elements } from './system';
import type { INotifyOptions, INotifyContentOptions } from './types';

/** --- 下一个 alert 的纵向偏移，负值表示向上堆叠 --- */
let alertBottom: number = 0;

/** --- alert 自增序号 --- */
let lastAlertId: number = 0;

/** --- notify 自增序号 --- */
let lastNotifyId: number = 0;

/** --- notify 自动隐藏定时器，记录到期时间戳以便只缩短不延长 --- */
const hideTimers = new Map<number, { 'deadline': number; 'timer': number; }>();

/** --- 监听 notify 高度变化以重新排布位置 --- */
let notifyResizeObserver: ResizeObserver | undefined;

/** --- notify id 到 DOM 节点的 O(1) 索引 --- */
const notifyElements = new Map<number, HTMLElement>();

/** --- 同帧待切换为可见的 notify 队列，合并批量弹出的帧内重排 --- */
const enteringQueue: Array<{
    'id': number;
    'el': HTMLElement;
    'timeout': number;
}> = [];
let enteringFrameScheduled = false;

/** --- 按 notifyId 查找通知元素，优先 O(1) 索引 --- */
function getNotifyElement(notifyId: number): HTMLElement | null {
    const cached = notifyElements.get(notifyId);
    if (cached) {
        if (cached.isConnected) {
            return cached;
        }
        notifyElements.delete(notifyId);
    }
    return elements.notify.querySelector<HTMLElement>(`[data-notifyid="${notifyId}"]`);
}

/** --- 同一动画帧批量提交新通知的入场状态并仅重排一次 --- */
function flushEnteringQueue(): void {
    enteringFrameScheduled = false;
    const batch = enteringQueue.splice(0);
    let anyVisible = false;
    for (const item of batch) {
        if (!item.el.isConnected || item.el.dataset.state === 'leaving') {
            continue;
        }
        item.el.dataset.state = 'visible';
        anyVisible = true;
    }
    if (anyVisible) {
        refreshNotifyPosition();
    }
    for (const item of batch) {
        if (!item.el.isConnected || item.el.dataset.state === 'leaving') {
            continue;
        }
        item.el.style.opacity = '1';
        scheduleHide(item.id, item.timeout);
    }
}

/**
 * --- 从下方弹出 alert ---
 * @param content 内容
 * @param type 样式，可留空
 * @returns alert id
 */
export function alert(content: string, type?: 'default' | 'primary' | 'info' | 'warning' | 'danger' | 'cg'): number {
    recordFormNotice({
        'kind': 'alert',
        'type': type ?? 'default',
        'message': String(content ?? ''),
    });
    const nid = ++lastAlertId;
    const timeout = 3000;
    const el = document.createElement('div');
    const y = alertBottom;
    el.classList.add('cg-alert-wrap');
    el.classList.add(`cg-${type ?? 'default'}`);
    el.setAttribute('data-alertid', nid.toString());
    el.style.transform = `translateY(${y + 10}px)`;
    el.style.opacity = '0';
    el.innerHTML = '<div class="cg-alert-content">' +
        '<div class="cg-alert-icon"></div>' +
        `<div>${lTool.escapeHTML(content)}</div>` +
    '</div>';
    elements.alert.appendChild(el);
    lSound.play('bubble');
    alertBottom -= el.offsetHeight + 10;
    requestAnimationFrame(() => {
        el.style.transform = `translateY(${y}px)`;
        el.style.opacity = '1';
        const timer = window.setTimeout(() => {
            clearTimeout(timer);
            const alertHeight = el.offsetHeight;
            el.style.opacity = '0';
            setTimeout(() => {
                alertBottom += alertHeight + 10;
                const alertElementList = document.getElementsByClassName('cg-alert-wrap') as HTMLCollectionOf<HTMLDivElement>;
                let needSub = false;
                for (const alertElement of alertElementList) {
                    if (alertElement === el) {
                        needSub = true;
                        continue;
                    }
                    if (needSub) {
                        alertElement.style.transform = alertElement.style.transform.replace(
                            /translateY\(([-0-9]+)px\)/,
                            (_match: string, offset: string): string => `translateY(${parseInt(offset, 10) + alertHeight + 10}px)`
                        );
                    }
                }
                el.remove();
            }, 100);
        }, timeout);
    });
    return nid;
}

/**
 * --- 按当前可用区域和实际高度重新排列通知 ---
 * @returns 无返回值
 */
export function refreshNotifyPosition(): void {
    const children = elements.notify.children;
    if (!children.length) {
        return;
    }
    const rtl = lTool.lang.getDirection(lCore.config.locale) === 'rtl';
    const area = lCore.getAvailArea();
    let y = area.top + area.height - window.innerHeight - 10;
    const x = rtl ? area.left + 10 : area.left + area.width - window.innerWidth - 10;
    const positions: Array<{ 'el': HTMLElement; 'transform': string; }> = [];
    for (let i = 0; i < children.length; ++i) {
        const el = children[i] as HTMLElement;
        const entering = el.dataset.state === 'entering';
        let translateX = x;
        if (entering) {
            translateX = rtl ? -280 : 280;
        }
        positions.push({
            'el': el,
            'transform': `translateY(${y}px) translateX(${translateX}px)`,
        });
        if (i + 1 < children.length) {
            y -= el.offsetHeight + 10;
        }
    }
    for (const item of positions) {
        if (item.el.style.transform !== item.transform) {
            item.el.style.transform = item.transform;
        }
    }
}

/**
 * --- 弹出右下角信息框 ---
 * @param opt 通知参数，timeout 默认 5 秒，最大 10 分钟
 * @returns notify id，一定大于 0
 */
export function notify(opt: INotifyOptions): number {
    if (opt.note && !opt.content) {
        opt.content = 'Notify';
    }
    const nid = ++lastNotifyId;
    let timeout = 5_000;
    const maxTimeout = 60_000 * 10;
    if (opt.timeout !== undefined) {
        if (opt.timeout < 0) {
            timeout = 5_000;
        }
        else if (opt.timeout === 0 || opt.timeout > maxTimeout) {
            timeout = maxTimeout;
        }
        else {
            timeout = opt.timeout;
        }
    }
    if (opt.progress && !opt.type) {
        opt.type = 'progress';
    }
    const el = document.createElement('div');
    el.classList.add('cg-notify-wrap');
    el.setAttribute('data-notifyid', nid.toString());
    el.dataset.state = 'entering';
    el.style.opacity = '0';
    el.classList.add(opt.title && opt.content ? 'cg-notify-full' : 'cg-notify-only');
    el.innerHTML = `<div class="cg-notify-icon cg-${lTool.escapeHTML(opt.type ?? 'primary')}"></div>` +
    '<div style="flex: 1;">' +
        (opt.title ? `<div class="cg-notify-title">${lTool.escapeHTML(opt.title)}</div>` : '') +
        (opt.content ? `<div class="cg-notify-content">${lTool.escapeHTML(opt.content).replace(/\r\n/g, '\n').replace(/\r/g, '\n').replace(/\n/g, '<br>')}</div>` : '') +
        (opt.note ? `<div class="cg-notify-note">${lTool.escapeHTML(opt.note)}</div>` : '') +
        (opt.progress ? '<div class="cg-notify-progress"></div>' : '') +
    '</div>';
    if (opt.icon) {
        const iconEl = el.childNodes.item(0) as HTMLElement;
        iconEl.style.background = `url(${opt.icon})`;
        iconEl.style.backgroundSize = '14px';
    }
    elements.notify.appendChild(el);
    notifyElements.set(nid, el);
    notifyResizeObserver ??= new ResizeObserver(refreshNotifyPosition);
    notifyResizeObserver.observe(el);
    refreshNotifyPosition();
    enteringQueue.push({
        'id': nid,
        'el': el,
        'timeout': timeout,
    });
    if (!enteringFrameScheduled) {
        enteringFrameScheduled = true;
        requestAnimationFrame(flushEnteringQueue);
    }
    return nid;
}

/**
 * --- 修改 notify 的进度条进度 ---
 * @param notifyId notify id
 * @param per 进度，0 - 100 或 0% - 100% (0 - 1)
 * @returns 无返回值
 */
export function notifyProgress(notifyId: number, per: number): void {
    const el = getNotifyElement(notifyId);
    if (!el) {
        return;
    }
    const progress = el.querySelector<HTMLElement>('.cg-notify-progress');
    if (!progress) {
        return;
    }
    if (per > 100) {
        per = 100;
    }
    else if (per === 1) {
        const current = parseFloat(progress.style.width);
        if (current > 1) {
            per = 100;
        }
    }
    if (per === 100) {
        progress.style.transitionDelay = '.1s';
    }
    progress.style.width = `${per < 1 ? per * 100 : per}%`;
}

/**
 * --- 修改 notify 的提示信息 ---
 * @param notifyId notify id
 * @param opt 参数，timeout 只能缩短通知存续时间
 * @returns 无返回值
 */
export function notifyContent(notifyId: number, opt: INotifyContentOptions): void {
    const el = getNotifyElement(notifyId);
    if (!el) {
        return;
    }
    if (opt.title) {
        const title = el.querySelector<HTMLElement>('.cg-notify-title');
        if (!title) {
            return;
        }
        title.innerHTML = lTool.escapeHTML(opt.title);
    }
    if (opt.content) {
        const content = el.querySelector<HTMLElement>('.cg-notify-content');
        if (!content) {
            return;
        }
        content.innerHTML = lTool.escapeHTML(opt.content).replace(/\r\n/g, '\n').replace(/\r/g, '\n').replace(/\n/g, '<br>');
    }
    if (opt.note) {
        const note = el.querySelector<HTMLElement>('.cg-notify-note');
        if (!note) {
            return;
        }
        note.innerHTML = lTool.escapeHTML(opt.note);
    }
    if (opt.progress !== undefined) {
        notifyProgress(notifyId, opt.progress);
    }
    if (opt.timeout) {
        scheduleHide(notifyId, opt.timeout);
    }
    refreshNotifyPosition();
}

/**
 * --- 隐藏 notify ---
 * @param notifyId 要隐藏的 notify id
 * @returns 无返回值
 */
export function hideNotify(notifyId: number): void {
    const el = getNotifyElement(notifyId);
    if (!el || el.dataset.state === 'leaving') {
        return;
    }
    el.dataset.state = 'leaving';
    const scheduled = hideTimers.get(notifyId);
    if (scheduled) {
        clearTimeout(scheduled.timer);
    }
    hideTimers.delete(notifyId);
    el.style.opacity = '0';
    setTimeout(() => {
        notifyElements.delete(notifyId);
        notifyResizeObserver?.unobserve(el);
        el.remove();
        refreshNotifyPosition();
    }, 100);
}

/**
 * --- 为指定 notify 安排自动隐藏定时器，仅在更早到期时覆盖 ---
 * @param id notify id
 * @param delay 延迟毫秒数
 * @returns 无返回值
 */
function scheduleHide(id: number, delay: number): void {
    const deadline = Date.now() + Math.max(0, delay);
    const existing = hideTimers.get(id);
    if (existing && existing.deadline <= deadline) {
        return;
    }
    if (existing) {
        clearTimeout(existing.timer);
    }
    const timer = window.setTimeout(() => {
        hideTimers.delete(id);
        hideNotify(id);
    }, delay);
    hideTimers.set(id, {
        'deadline': deadline,
        'timer': timer,
    });
}
