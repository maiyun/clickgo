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
import * as clickgo from '../../clickgo';
import * as lCore from '../core';
import * as lDom from '../dom';
import * as lSound from '../sound';
import * as lTask from '../task';
import * as lTool from '../tool';
import { refreshNotifyPosition } from './notification';
import { state, info } from './state';
import type { ISystemElements } from './system.types';
import { changeFocus, changeFocusMaxZIndex } from './window';

/** --- 系统级高危询问框的可选配置（全部省略时与旧签名完全兼容） --- */
export interface ISuperConfirmOptions {
    /** --- 可选标题栏文本，省略时隐藏标题栏 --- */
    'title'?: string;
    /** --- 可选确认按钮文案，省略时沿用当前语种默认 ok 文案 --- */
    'okText'?: string;
    /** --- 可选取消按钮文案，省略时沿用当前语种默认 cancel 文案 --- */
    'cancelText'?: string;
    /** --- 是否按高危警示态渲染标题与确认按钮 --- */
    'danger'?: boolean;
    /** --- 外部取消信号，触发时立即关闭弹窗并返回 false --- */
    'signal'?: AbortSignal;
}

/** --- 系统询问框当前等待中的关闭回调 --- */
let superConfirmClose: ((result: boolean) => void) | undefined;

/** --- 系统询问框遮罩点击闪烁定时器 --- */
let superConfirmFlashTimer: number | undefined;

/** --- 虚拟键盘关闭动画定时器 --- */
let keyboardHideTimer: number | undefined;

/** --- 虚拟键盘显隐代数，用于在快速切换时跳过过期回调 --- */
let keyboardGeneration: number = 0;

/** --- 启动器文件夹展开/收起代数，按文件夹容器隔离 --- */
const folderGenerations = new WeakMap<HTMLElement, number>();

/** --- 启动器当前是否处于显示状态（不含关闭动画） --- */
let launcherShown: boolean = false;

/** --- 启动器关闭动画定时器 --- */
let launcherHideTimer: ReturnType<typeof setTimeout> | undefined;

/** --- 宿主是否已完成初始化，避免重复挂载 --- */
let inited: boolean = false;

/** --- 系统任务栏的 Vue 根实例 --- */
export let simpleSystemTaskRoot: lCore.IVue;

/** --- 启动器的 Vue 根实例 --- */
export let launcherRoot: lCore.IVue;

/** --- 系统宿主 DOM 节点 --- */
export const elements: ISystemElements = {
    'wrap': document.createElement('div'),
    'list': document.createElement('div'),
    'popList': document.createElement('div'),
    'circular': document.createElement('div'),
    'rectangle': document.createElement('div'),
    'keyboard': document.createElement('div'),
    'notify': document.createElement('div'),
    'alert': document.createElement('div'),
    'simpletask': document.createElement('div'),
    'launcher': document.createElement('div'),
    'confirm': document.createElement('div'),
    init: function(): void {
        this.wrap.id = 'cg-wrap';
        setLocaleAttributes(this.wrap, lCore.config?.locale ?? lTool.lang.getCodeByAccept());
        document.getElementsByTagName('body')[0].appendChild(this.wrap);
        // --- 滚动边界与触摸手势由 global.scss 的 touch-action / overscroll-behavior 在合成线程处理，避免根级非 passive 监听阻塞全站滚动 ---
        this.wrap.addEventListener('contextmenu', (e): void => {
            e.preventDefault();
        });

        this.list.id = 'cg-form-list';
        this.wrap.appendChild(this.list);

        this.popList.id = 'cg-pop-list';
        this.wrap.appendChild(this.popList);

        this.circular.id = 'cg-circular';
        this.wrap.appendChild(this.circular);

        this.rectangle.setAttribute('data-pos', '');
        this.rectangle.id = 'cg-rectangle';
        this.wrap.appendChild(this.rectangle);

        this.notify.id = 'cg-notify';
        this.wrap.appendChild(this.notify);
        this.alert.id = 'cg-alert';
        this.wrap.appendChild(this.alert);

        this.simpletask.id = 'cg-simpletask';
        this.wrap.appendChild(this.simpletask);
        const simpletaskApp = clickgo.modules.vue.createApp({
            'template': '<div v-for="(item, formId) of forms" class="cg-simpletask-item" @click="click(formId)"><div v-if="item.icon" class="cg-simpletask-icon" :style="{\'background-image\': \'url(\' + item.icon + \')\'}"></div><div>{{item.title}}</div></div>',
            data: function() {
                return {
                    'forms': {},
                };
            },
            'watch': {
                'forms': {
                    handler: function(this: any): void {
                        const length = Object.keys(this.forms).length;
                        if (length > 0) {
                            if (elements.simpletask.style.bottom !== '0px') {
                                elements.simpletask.style.bottom = '0px';
                                lCore.trigger('screenResize').catch(() => {});
                            }
                        }
                        else {
                            if (elements.simpletask.style.bottom === '0px') {
                                elements.simpletask.style.bottom = '-46px';
                                lCore.trigger('screenResize').catch(() => {});
                            }
                        }
                    },
                    'deep': true,
                },
            },
            'methods': {
                click: async function(formId: string): Promise<void> {
                    await changeFocus(formId);
                },
            },
            mounted: function(this: any): void {
                simpleSystemTaskRoot = this;
            },
        });
        simpletaskApp.mount('#cg-simpletask');

        this.launcher.id = 'cg-launcher';
        this.wrap.appendChild(this.launcher);

        const waiting = (): void => {
            if (!lCore.config) {
                setTimeout(() => {
                    waiting();
                }, 150);
                return;
            }
            const launcherApp = clickgo.modules.vue.createApp({
                'template': '<div class="cg-launcher-search" @pointerdown="listClick">' +
                    '<input v-if="folderName === \'\'" class="cg-launcher-sinput" :placeholder="search" v-model="name">' +
                    '<input v-else class="cg-launcher-foldername" :value="folderName" @change="folderNameChange">' +
                '</div>' +
                '<div class="cg-launcher-list" @pointerdown="listClick" :class="[folderName === \'\' ? \'\' : \'cg-folder-open\']">' +
                    '<div v-for="item of list" class="cg-launcher-item">' +
                        '<div class="cg-launcher-inner">' +
                            '<div v-if="!item.list || item.list.length === 0" class="cg-launcher-icon" :style="{\'background-image\': \'url(\' + item.icon + \')\'}" @pointerdown="iconClick($event, item)"></div>' +
                            '<div v-else class="cg-launcher-folder" @pointerdown="openFolder($event, item)">' +
                                '<div>' +
                                    '<div v-for="sub of item.list" class="cg-launcher-item">' +
                                        '<div class="cg-launcher-inner">' +
                                            '<div class="cg-launcher-icon" :style="{\'background-image\': \'url(\' + sub.icon + \')\'}" @pointerdown="subIconClick($event, sub)"></div>' +
                                            '<div class="cg-launcher-name">{{sub.name}}</div>' +
                                        '</div>' +
                                        '<div class="cg-launcher-space"></div>' +
                                    '</div>' +
                                '</div>' +
                            '</div>' +
                            '<div class="cg-launcher-name">{{item.name}}</div>' +
                        '</div>' +
                        '<div class="cg-launcher-space"></div>' +
                    '</div>' +
                '</div>',
                data: function() {
                    return {
                        'name': '',
                        'folderName': '',
                        'folderItem': {},
                    };
                },
                'computed': {
                    search: function() {
                        return info.locale[lCore.config.locale]?.search ?? info.locale['en'].search;
                    },
                    list: function(this: any) {
                        if (this.name === '') {
                            return lCore.config['launcher.list'];
                        }
                        const list = [];
                        const query = this.name.toLowerCase();
                        for (const item of lCore.config['launcher.list']) {
                            if (item.list && item.list.length > 0) {
                                for (const sub of item.list) {
                                    if (sub.name.toLowerCase().includes(query)) {
                                        list.push(sub);
                                    }
                                }
                            }
                            else {
                                if (item.name.toLowerCase().includes(query)) {
                                    list.push(item);
                                }
                            }
                        }
                        return list;
                    },
                },
                'methods': {
                    listClick: function(this: lCore.IVue, e: PointerEvent): void {
                        if (e.currentTarget !== e.target &&
                            !(e.target as HTMLElement).classList.contains('cg-launcher-space')) {
                            return;
                        }
                        clickgo.modules.pointer.click(e, () => {
                            if (this.folderName === '') {
                                hideLauncher();
                            }
                            else {
                                this.closeFolder();
                            }
                        });
                    },
                    iconClick: function(
                        this: lCore.IVue,
                        e: PointerEvent,
                        item: lCore.IConfigLauncherItem
                    ): void {
                        clickgo.modules.pointer.click(e, async () => {
                            hideLauncher();
                            await lTask.run(state.sysId, item.path!, {
                                'icon': item.icon,
                            });
                        });
                    },
                    subIconClick: function(
                        this: lCore.IVue,
                        e: PointerEvent,
                        item: lCore.IConfigLauncherItem
                    ): void {
                        if (!(e.currentTarget as HTMLElement).closest('.cg-launcher-folder > div')?.classList.contains('cg-show')) {
                            return;
                        }
                        clickgo.modules.pointer.click(e, async () => {
                            hideLauncher();
                            await lTask.run(state.sysId, item.path!, {
                                'icon': item.icon,
                            });
                        });
                    },
                    closeFolder: function(this: any): void {
                        this.folderName = '';
                        const el = this.folderEl as HTMLDivElement;
                        const generation = (folderGenerations.get(el) ?? 0) + 1;
                        folderGenerations.set(el, generation);
                        const rect = (el.parentNode as HTMLDivElement).getBoundingClientRect();
                        el.classList.remove('cg-show');
                        el.style.left = `${rect.left + 30}px`;
                        el.style.top = `${rect.top}px`;
                        el.style.width = '';
                        el.style.height = '';
                        setTimeout(() => {
                            if (folderGenerations.get(el) !== generation) {
                                return;
                            }
                            el.style.position = '';
                            el.style.left = '';
                            el.style.top = '';
                        }, 150);
                    },
                    openFolder: function(this: lCore.IVue, e: PointerEvent, item: lCore.IConfigLauncherItem): void {
                        const el = (e.currentTarget as HTMLDivElement).firstElementChild as HTMLDivElement;
                        if (el.classList.contains('cg-show') && el !== e.target) {
                            return;
                        }
                        e.stopPropagation();
                        clickgo.modules.pointer.click(e, () => {
                            if (this.folderName !== '') {
                                this.closeFolder();
                                return;
                            }
                            this.folderName = item.name;
                            this.folderItem = item;
                            this.folderEl = el;
                            const generation = (folderGenerations.get(el) ?? 0) + 1;
                            folderGenerations.set(el, generation);
                            const searchEl = document.getElementsByClassName('cg-launcher-search')[0] as HTMLDivElement;
                            const rect = el.getBoundingClientRect();
                            el.style.left = `${rect.left}px`;
                            el.style.top = `${rect.top}px`;
                            el.style.position = 'fixed';
                            requestAnimationFrame(() => {
                                if (folderGenerations.get(el) !== generation) {
                                    return;
                                }
                                el.classList.add('cg-show');
                                el.style.left = '50px';
                                el.style.top = `${searchEl.offsetHeight}px`;
                                el.style.width = 'calc(100% - 100px)';
                                el.style.height = `calc(100% - 50px - ${searchEl.offsetHeight}px)`;
                            });
                        });
                    },
                    folderNameChange: function(this: any, e: InputEvent): void {
                        const input = e.target as HTMLInputElement;
                        const val = input.value.trim();
                        if (val === '') {
                            input.value = this.folderName;
                            return;
                        }
                        this.folderName = val;
                        lCore.trigger('launcherFolderNameChanged', this.folderItem.id ?? '', val).catch(() => {});
                    },
                },
                mounted: function(this: any): void {
                    launcherRoot = this;
                },
            });
            launcherApp.mount('#cg-launcher');
        };
        waiting();

        this.confirm.id = 'cg-confirm';
        this.confirm.setAttribute('data-cg-automation-ignore', '');
        this.wrap.appendChild(this.confirm);

        this.confirm.innerHTML = '<div class="cg-confirm-box" role="alertdialog" aria-modal="true">' +
            '<div id="cg-confirm-title"></div>' +
            '<div id="cg-confirm-content"></div>' +
            '<div class="cg-confirm-controls">' +
                '<button type="button" id="cg-confirm-cancel" class="cg-confirm-btn cg-cancel"></button>' +
                '<button type="button" id="cg-confirm-ok" class="cg-confirm-btn cg-ok"></button>' +
            '</div>' +
        '</div>';
        this.confirm.style.display = 'none';
        for (const choice of ['cancel', 'ok']) {
            const btn = document.getElementById(`cg-confirm-${choice}`);
            if (btn) {
                btn.addEventListener('click', () => {
                    superConfirmClose?.(choice === 'ok');
                });
            }
        }
        this.confirm.addEventListener('pointerdown', (e) => {
            if (e.target !== this.confirm || superConfirmClose === undefined) {
                return;
            }
            lSound.play('blocked');
            const box = this.confirm.querySelector<HTMLElement>('.cg-confirm-box');
            if (!box) {
                return;
            }
            clearTimeout(superConfirmFlashTimer);
            box.classList.remove('cg-flash');
            void box.offsetWidth;
            box.classList.add('cg-flash');
            superConfirmFlashTimer = window.setTimeout(() => {
                superConfirmFlashTimer = undefined;
                box.classList.remove('cg-flash');
            }, 420);
        });

        this.keyboard.id = 'cg-keyboard';
        this.keyboard.dir = 'ltr';
        this.keyboard.lang = 'en';
        this.wrap.appendChild(this.keyboard);
        this.keyboard.innerHTML = '<div v-for="line of list">' +
            '<div v-for="row of line" :style="{\'width\': row[2] ? (row[2] * 50 + \'px\') : \'50px\'}" :class="[!row[0]&&\'cg-keyboard-null\',row[0]===\'Caps\'&&caps&&\'cg-keyboard-checked\',row[0]===\'Shift\'&&shift&&\'cg-keyboard-checked\']" @click="click(row)">' +
                '<div v-if="row[1]">{{row[1]}}</div>' +
                '<svg v-if="row[0] === \'[x]\'" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6 6l12 12"/><path d="M18 6L6 18"/></svg>' +
                '<div v-else>{{row[0]}}</div>' +
            '</div>' +
        '</div>';
        const keyboardApp = clickgo.modules.vue.createApp({
            data: function() {
                return {
                    'caps': false,
                    'shift': false,
                    'list': [
                        [
                            ['`', '~'],
                            ['1', '!'],
                            ['2', '@'],
                            ['3', '#'],
                            ['4', '$'],
                            ['5', '%'],
                            ['6', '^'],
                            ['7', '&'],
                            ['8', '*'],
                            ['9', '('],
                            ['0', ')'],
                            ['-', '_'],
                            ['=', '+'],
                            ['Back', '', 1.2],
                        ],
                        [
                            ['Tab', '', 1.2],
                            ['q', 'Q'],
                            ['w', 'W'],
                            ['e', 'E'],
                            ['r', 'R'],
                            ['t', 'T'],
                            ['y', 'Y'],
                            ['u', 'U'],
                            ['i', 'I'],
                            ['o', 'O'],
                            ['p', 'P'],
                            ['[', '{'],
                            [']', '}'],
                            ['\\', '|'],
                        ],
                        [
                            ['Caps', '', 1.6],
                            ['a', 'A'],
                            ['s', 'S'],
                            ['d', 'D'],
                            ['f', 'F'],
                            ['g', 'G'],
                            ['h', 'H'],
                            ['j', 'J'],
                            ['k', 'K'],
                            ['l', 'L'],
                            [';', ':'],
                            ['\'', '"'],
                            ['Enter', '', 1.6],
                        ],
                        [
                            ['Shift', '', 2],
                            ['z', 'Z'],
                            ['x', 'X'],
                            ['c', 'C'],
                            ['v', 'V'],
                            ['b', 'B'],
                            ['n', 'N'],
                            ['m', 'M'],
                            [',', '<'],
                            ['.', '>'],
                            ['/', '?'],
                            ['', '', 2.2],
                        ],
                        [
                            ['', '', 4.2],
                            [' ', ' ', 5.8],
                            ['[x]', '', 4.2],
                        ],
                    ],
                };
            },
            'methods': {
                /* eslint-disable @typescript-eslint/no-deprecated */
                click: function(this: any, row: string[]): void {
                    if (!row[0]) {
                        return;
                    }
                    switch (row[0]) {
                        case 'Tab': {
                            document.execCommand('insertText', false, '\t');
                            break;
                        }
                        case 'Back': {
                            document.execCommand('delete');
                            break;
                        }
                        case 'Caps': {
                            this.caps = !this.caps;
                            break;
                        }
                        case 'Enter': {
                            document.execCommand('insertText', false, '\n');
                            break;
                        }
                        case 'Shift': {
                            this.shift = !this.shift;
                            break;
                        }
                        case '[x]': {
                            hideKeyboard();
                            break;
                        }
                        case '`':
                        case '1':
                        case '2':
                        case '3':
                        case '4':
                        case '5':
                        case '6':
                        case '7':
                        case '8':
                        case '9':
                        case '0':
                        case '-':
                        case '=': {
                            document.execCommand('insertText', false, row[this.shift ? 1 : 0]);
                            if (this.shift) {
                                this.shift = false;
                            }
                            break;
                        }
                        default: {
                            let useUpper = Boolean(this.caps);
                            if (this.shift) {
                                useUpper = !useUpper;
                            }
                            document.execCommand('insertText', false, row[useUpper ? 1 : 0]);
                            if (this.shift) {
                                this.shift = false;
                            }
                        }
                    }
                },
                /* eslint-enable @typescript-eslint/no-deprecated */
            },
        });
        keyboardApp.mount('#cg-keyboard');
        const down = (e: PointerEvent): void => {
            e.preventDefault();
            e.stopPropagation();
            clickgo.modules.pointer.move(e, {
                'object': e.currentTarget as HTMLElement,
                move: (_ev, offset): void => {
                    this.keyboard.style.left = `${parseFloat(this.keyboard.style.left) + offset.ox}px`;
                    this.keyboard.style.top = `${parseFloat(this.keyboard.style.top) + offset.oy}px`;
                },
            });
        };
        this.keyboard.addEventListener('pointerdown', down);
    },
};

/**
 * --- 刷新系统根节点及任务窗体的语言方向 ---
 * @param taskId 仅刷新指定任务，省略时刷新全部任务
 * @param targetWraps 仅刷新新插入的指定包装节点，避免每次开窗重算全量窗体和通知布局
 * @returns 无返回值
 */
export function refreshLocaleDirection(taskId?: string, targetWraps?: HTMLElement[]): void {
    const systemLocale = lCore.config?.locale ?? lTool.lang.getCodeByAccept();
    if (targetWraps) {
        const task = taskId ? lTask.getOrigin(taskId) : null;
        const locale = lTool.logicalOr(task?.locale.lang ?? '', systemLocale);
        for (const wrap of targetWraps) {
            setLocaleAttributes(wrap, locale);
        }
        return;
    }
    setLocaleAttributes(elements.wrap, systemLocale);
    refreshNotifyPosition();
    const selector = taskId ? `[data-task-id="${taskId}"]` : '[data-task-id]';
    const wraps = [
        ...elements.list.querySelectorAll<HTMLElement>(`:scope > .cg-form-wrap${selector}`),
        ...elements.popList.querySelectorAll<HTMLElement>(`:scope > ${selector}`),
    ];
    for (const wrap of wraps) {
        const currentTaskId = wrap.dataset.taskId;
        const task = currentTaskId ? lTask.getOrigin(currentTaskId) : null;
        const locale = lTool.logicalOr(task?.locale.lang ?? '', systemLocale);
        setLocaleAttributes(wrap, locale);
    }
}

/**
 * --- 显示最高级别系统询问框（权限申请、卸载、清空及 AI 高危操作共用） ---
 * @param current 系统级 ID
 * @param html 询问框内容 HTML（动态内容由调用方先 escapeHTML）
 * @param opt 可选标题、按钮文案、高危样式与取消信号
 * @returns 用户选择；ID 不匹配、已有询问框或信号中止时返回 false
 */
export function superConfirm(
    current: string,
    html: string,
    opt: ISuperConfirmOptions = {}
): Promise<boolean> {
    return new Promise((resolve) => {
        if (current !== state.sysId || opt.signal?.aborted) {
            resolve(false);
            return;
        }
        if (superConfirmClose !== undefined) {
            resolve(false);
            return;
        }
        const box = elements.confirm.querySelector<HTMLElement>('.cg-confirm-box');
        const titleEl = document.getElementById('cg-confirm-title');
        const contentEl = document.getElementById('cg-confirm-content');
        const cancelEl = document.getElementById('cg-confirm-cancel');
        const okEl = document.getElementById('cg-confirm-ok');

        if (box) {
            box.classList.toggle('cg-danger', Boolean(opt.danger));
        }
        if (titleEl) {
            if (opt.title) {
                titleEl.textContent = opt.title;
                titleEl.style.display = 'block';
            }
            else {
                titleEl.textContent = '';
                titleEl.style.display = 'none';
            }
        }
        if (contentEl) {
            contentEl.innerHTML = html;
        }
        const loc = info.locale[lCore.config.locale] ?? info.locale['en'];
        if (cancelEl) {
            cancelEl.textContent = opt.cancelText ?? loc.cancel;
        }
        if (okEl) {
            okEl.textContent = opt.okText ?? loc.ok;
        }

        let settled = false;
        let onAbort: () => void = (): void => {};
        const finish = (result: boolean): void => {
            if (settled) {
                return;
            }
            settled = true;
            if (superConfirmClose === finish) {
                superConfirmClose = undefined;
            }
            opt.signal?.removeEventListener('abort', onAbort);
            clearTimeout(superConfirmFlashTimer);
            superConfirmFlashTimer = undefined;
            elements.confirm.style.display = 'none';
            if (box) {
                box.classList.remove('cg-danger', 'cg-flash');
            }
            changeFocusMaxZIndex().catch(() => {});
            resolve(result);
        };
        onAbort = (): void => {
            finish(false);
        };

        superConfirmClose = finish;
        opt.signal?.addEventListener('abort', onAbort, { 'once': true });
        elements.confirm.style.display = 'flex';
        lSound.play('warning');
        cancelEl?.focus();
    });
}

/**
 * --- 显示系统级虚拟键盘 ---
 * @returns 无返回值
 */
export function showKeyboard(): void {
    if (lDom.is.keyboard && keyboardHideTimer === undefined) {
        return;
    }
    clearTimeout(keyboardHideTimer);
    keyboardHideTimer = undefined;
    const generation = ++keyboardGeneration;
    lDom.is.keyboard = true;
    elements.keyboard.style.display = 'flex';
    requestAnimationFrame(() => {
        if (generation !== keyboardGeneration) {
            return;
        }
        elements.keyboard.style.left = `${(window.innerWidth - elements.keyboard.offsetWidth) / 2}px`;
        elements.keyboard.style.top = `${window.innerHeight - elements.keyboard.offsetHeight - 50}px`;
        requestAnimationFrame(() => {
            if (generation !== keyboardGeneration) {
                return;
            }
            elements.keyboard.style.opacity = '1';
            elements.keyboard.style.transform = 'translateY(0)';
        });
    });
}

/**
 * --- 隐藏系统级虚拟键盘 ---
 * @returns 无返回值
 */
export function hideKeyboard(): void {
    const generation = ++keyboardGeneration;
    clearTimeout(keyboardHideTimer);
    elements.keyboard.style.opacity = '0';
    elements.keyboard.style.transform = 'translateY(-10px)';
    keyboardHideTimer = window.setTimeout(() => {
        if (generation !== keyboardGeneration) {
            return;
        }
        keyboardHideTimer = undefined;
        elements.keyboard.style.display = 'none';
        lDom.is.keyboard = false;
    }, 300);
}

/**
 * --- 查询 Launcher 当前显示状态，供首次挂载时同步 ---
 * @returns 是否显示
 */
export function getLauncherShow(): boolean {
    return launcherShown;
}

/**
 * --- 显示 launcher 界面；状态变化时通知所有应用与窗体 ---
 * @returns 无返回值
 */
export function showLauncher(): void {
    if (launcherShown) {
        return;
    }
    launcherShown = true;
    clearTimeout(launcherHideTimer);
    launcherHideTimer = undefined;
    elements.launcher.style.display = 'flex';
    requestAnimationFrame(() => {
        if (launcherShown) {
            elements.launcher.classList.add('cg-show');
        }
    });
    lCore.trigger('launcherShowChanged', true).catch(() => {});
}

/**
 * --- 隐藏 launcher 界面；重复关闭不重复通知或安排清理 ---
 * @returns 无返回值
 */
export function hideLauncher(): void {
    if (!launcherShown) {
        return;
    }
    launcherShown = false;
    elements.launcher.classList.remove('cg-show');
    launcherHideTimer = setTimeout(() => {
        launcherHideTimer = undefined;
        if (launcherRoot.folderName !== '') {
            launcherRoot.closeFolder();
        }
        launcherRoot.name = '';
        elements.launcher.style.display = 'none';
    }, 300);
    lCore.trigger('launcherShowChanged', false).catch(() => {});
}

/**
 * --- 初始化系统宿主，多次调用仅执行一次 ---
 * @returns 无返回值
 */
export function init(): void {
    if (inited) {
        return;
    }
    inited = true;
    elements.init();
}

/**
 * --- 为宿主或窗体节点写入 lang 与 dir 语言方向属性 ---
 * @param el 目标节点
 * @param locale 语言码
 * @returns 无返回值
 */
function setLocaleAttributes(el: HTMLElement, locale: string): void {
    el.lang = lTool.lang.getTag(locale);
    el.dir = lTool.lang.getDirection(locale);
}
