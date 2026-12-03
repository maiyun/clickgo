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
import type * as lDom from '../dom';
import { elements } from './system';

/** --- 圆圈特效代数，用于在重新触发时跳过过期帧回调 --- */
let circularGeneration: number = 0;

/** --- 矩形特效代数，用于在隐藏或重新显示时跳过过期帧回调 --- */
let rectangleGeneration: number = 0;

/**
 * --- 根据 border 方向获取理论窗体大小 ---
 * @param border 显示的位置代号或自定义矩形
 * @param area 布局区域，默认避开任务栏
 * @returns 对应区域内的窗体矩形
 */
export function getRectByBorder(
    border: lDom.TDomBorderCustom,
    area: lCore.IAvailArea = lCore.getAvailArea()
): { 'width': number; 'height': number; 'left': number; 'top': number; } {
    let width!: number;
    let height!: number;
    let left!: number;
    let top!: number;
    if (typeof border === 'string') {
        switch (border) {
            case 'lt': {
                width = area.width / 2;
                height = area.height / 2;
                left = area.left;
                top = area.top;
                break;
            }
            case 't': {
                width = area.width;
                height = area.height;
                left = area.left;
                top = area.top;
                break;
            }
            case 'tr': {
                width = area.width / 2;
                height = area.height / 2;
                left = area.left + area.width / 2;
                top = area.top;
                break;
            }
            case 'r': {
                width = area.width / 2;
                height = area.height;
                left = area.left + area.width / 2;
                top = area.top;
                break;
            }
            case 'rb': {
                width = area.width / 2;
                height = area.height / 2;
                left = area.left + area.width / 2;
                top = area.top + area.height / 2;
                break;
            }
            case 'b': {
                width = area.width;
                height = area.height / 2;
                left = area.left;
                top = area.top + area.height / 2;
                break;
            }
            case 'bl': {
                width = area.width / 2;
                height = area.height / 2;
                left = area.left;
                top = area.top + area.height / 2;
                break;
            }
            case 'l': {
                width = area.width / 2;
                height = area.height;
                left = area.left;
                top = area.top;
                break;
            }
            default: {
                break;
            }
        }
    }
    else {
        width = border.width ?? area.width;
        height = border.height ?? area.height;
        left = border.left ?? area.left;
        top = border.top ?? area.top;
    }
    return {
        'width': width,
        'height': height,
        'left': left,
        'top': top,
    };
}

/**
 * --- 显示从小到大的圆圈动画特效对象 ---
 * @param x X 坐标
 * @param y Y 坐标
 * @returns 无返回值
 */
export function showCircular(x: number, y: number): void {
    const circular = elements.circular;
    const generation = ++circularGeneration;
    circular.style.transition = 'none';
    requestAnimationFrame(() => {
        if (generation !== circularGeneration) {
            return;
        }
        circular.style.width = '6px';
        circular.style.height = '6px';
        circular.style.left = `${x - 3}px`;
        circular.style.top = `${y - 3}px`;
        circular.style.opacity = '1';
        requestAnimationFrame(() => {
            if (generation !== circularGeneration) {
                return;
            }
            circular.style.transition = 'all .3s var(--g-cubic)';
            requestAnimationFrame(() => {
                if (generation !== circularGeneration) {
                    return;
                }
                circular.style.width = '60px';
                circular.style.height = '60px';
                circular.style.left = `${x - 30}px`;
                circular.style.top = `${y - 30}px`;
                circular.style.opacity = '0';
            });
        });
    });
}

/**
 * --- 移动矩形到新位置 ---
 * @param border 显示的位置代号或自定义矩形
 * @returns 无返回值
 */
export function moveRectangle(border: lDom.TDomBorderCustom): void {
    const rectangle = elements.rectangle;
    const dataReady = rectangle.getAttribute('data-ready') ?? '0';
    if (dataReady === '0') {
        return;
    }
    const setDataBorder = typeof border === 'string'
        ? border
        : `o-${border.left}-${border.top ?? 'n'}-${border.width}-${border.height ?? 'n'}`;
    if (rectangle.getAttribute('data-dir') !== setDataBorder) {
        rectangle.setAttribute('data-dir', setDataBorder);
    }
    const pos = getRectByBorder(border);
    const width = pos.width - 20;
    const height = pos.height - 20;
    const left = pos.left + 10;
    const top = pos.top + 10;
    if (!Number.isNaN(width) && !Number.isNaN(height) && !Number.isNaN(left) && !Number.isNaN(top)) {
        const widthStyle = `${width}px`;
        const heightStyle = `${height}px`;
        const leftStyle = `${left}px`;
        const topStyle = `${top}px`;
        if (rectangle.style.width !== widthStyle) {
            rectangle.style.width = widthStyle;
        }
        if (rectangle.style.height !== heightStyle) {
            rectangle.style.height = heightStyle;
        }
        if (rectangle.style.left !== leftStyle) {
            rectangle.style.left = leftStyle;
        }
        if (rectangle.style.top !== topStyle) {
            rectangle.style.top = topStyle;
        }
    }
}

/**
 * --- 显示从小到大的矩形动画特效对象 ---
 * @param x 起始 X 坐标
 * @param y 起始 Y 坐标
 * @param border 最大时位置代号或自定义矩形
 * @returns 无返回值
 */
export function showRectangle(x: number, y: number, border: lDom.TDomBorderCustom): void {
    const rectangle = elements.rectangle;
    const generation = ++rectangleGeneration;
    rectangle.setAttribute('data-ready', '0');
    rectangle.style.transition = 'none';
    requestAnimationFrame(() => {
        if (generation !== rectangleGeneration) {
            return;
        }
        rectangle.style.width = '5px';
        rectangle.style.height = '5px';
        rectangle.style.left = `${x - 10}px`;
        rectangle.style.top = `${y - 10}px`;
        rectangle.style.opacity = '1';
        rectangle.setAttribute('data-ready', '0');
        rectangle.setAttribute('data-dir', '');
        requestAnimationFrame(() => {
            if (generation !== rectangleGeneration) {
                return;
            }
            rectangle.style.transition = 'all .3s var(--g-cubic)';
            requestAnimationFrame(() => {
                if (generation !== rectangleGeneration) {
                    return;
                }
                rectangle.setAttribute('data-ready', '1');
                moveRectangle(border);
            });
        });
    });
}

/**
 * --- 结束时隐藏拖动提示矩形 ---
 * @returns 无返回值
 */
export function hideRectangle(): void {
    const rectangle = elements.rectangle;
    ++rectangleGeneration;
    rectangle.setAttribute('data-ready', '0');
    rectangle.style.opacity = '0';
}
