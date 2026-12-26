/**
 * Copyright 2025 MAIYUN.NET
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
import * as lTool from './lib/tool';
import * as lAutomation from './lib/automation';
import * as lCommand from './lib/command';
import * as lControl from './lib/control';
import * as lCore from './lib/core';
import * as lDb from './lib/db';
import * as lDom from './lib/dom';
import * as lForm from './lib/form';
import * as lFs from './lib/fs';
import * as lHost from './lib/host';
import * as lNative from './lib/native';
import type * as lNativeEvents from './lib/native/events';
import * as lSecret from './lib/secret';
import * as lSound from './lib/sound';
import * as lStorage from './lib/storage';
import * as lSystem from './lib/system';
import * as lTask from './lib/task';
import * as lTheme from './lib/theme';
import * as lZip from './lib/zip';
// --- 获取自身 ---
import * as clickgo from './clickgo';

/** --- 系统级 ID --- */
const sysId = lTool.random(16, lTool.RANDOM_LUN);
lTask.initSysId(sysId);
lControl.initSysId(sysId);
lCore.initSysId(sysId);
lDom.initSysId(sysId);
lForm.initSysId(sysId);
lFs.initSysId(sysId);
lHost.initSysId(sysId);
lStorage.initSysId(sysId);
lTheme.initSysId(sysId);
lNative.initSysId(sysId);
lAutomation.initSysId(sysId);

/** --- 原生模块 --- */
export const modules: {
    /* eslint-disable @typescript-eslint/naming-convention */
    'clickgo': typeof clickgo;
    /** --- 原生 vue --- */
    'vue': typeof import('vue');
    /** --- 原生 jszip --- */
    'jszip': typeof import('jszip');
    /** --- 原生 pointer --- */
    'pointer': typeof import('@litert/pointer');
    /** --- Monaco 模块的加载资源 --- */
    'monaco-editor': lCore.IMonacoLoader;
    /** --- 原生 mpegts 对象 --- */
    'mpegts': typeof import('mpegts.js');
    /** --- 原生 fabric --- */
    'fabric': typeof import('fabric');
    /* eslint-enable */

    /** --- 其他任何模块 --- */
    [key: string]: any;
} = {
    'clickgo': clickgo,
} as any;

const version = '10.5.2';
/** --- 获取当前版本 --- */
export function getVersion(): string {
    return version;
}

const hostBridge = (window as any).__CLICKGO_HOST__ as {
    'protocolVersion'?: string;
    'meta'?: {
        'platform'?: NodeJS.Platform;
        'frame'?: boolean;
        'update'?: boolean;
    };
} | undefined;
const native = Boolean(hostBridge);
/** --- 是否是 native 环境 --- */
export function isNative(): boolean {
    return native;
}

const dirname = import.meta.url.slice(0, import.meta.url.lastIndexOf('/'));
/** --- 获取当前 ClickGo 所在的目录，不以 / 结尾 --- */
export function getDirname(): string {
    return dirname;
}

/** --- 当前平台（web 则只返回 web） --- */
let platform: NodeJS.Platform | 'web' = 'web';
/** --- native 是否含有窗体外边框 --- */
let frame: boolean = false;

if (!(window as any).clickgo) {
    (window as any).clickgo = {};
}
(window as any).clickgo.modules = modules;
/** --- 用户定义的 ClickGo 信息 --- */
const userClickGo = (window as any).clickgo;

/** --- 所有网页宿主共用的命令发现及调用入口，无需 WebMCP 或应用自行注入 --- */
Object.defineProperty(userClickGo, 'command', { 'value': lCommand.createPageBridge(), 'enumerable': true });

/** --- 用户定义的全局对象 --- */
export const global = userClickGo.global ?? {};

/** --- 读取用户的 cdn 设置 --- */
const cdn = userClickGo.config?.cdn ?? 'https://cdn.jsdelivr.net';
/** --- 获取当前 cdn 前缀 --- */
export function getCdn(): string {
    return cdn;
}

if (native && hostBridge?.meta) {
    platform = hostBridge.meta.platform ?? 'web';
    frame = Boolean(hostBridge.meta.frame);
}

/** --- 获取当前平台（web 则只返回 web） --- */
export function getPlatform(): NodeJS.Platform | 'web' {
    return platform;
}

let device: {
    'type': 'unknown' | 'mobile' | 'desktop';
    'os': 'unknown' | 'android' | 'ios' | 'windows' | 'macos' | 'linux';
} = {
    'type': 'unknown',
    'os': 'unknown',
};

/** --- 获取当前设备信息（支持 native 和 web） --- */
export function getDevice(): typeof device {
    if (device.type !== 'unknown') {
        return device;
    }
    const ua = navigator.userAgent.toLowerCase();

    // --- 先判断操作系统 ---
    if (ua.includes('android')) {
        device.os = 'android';
    }
    else if (ua.includes('iphone') || ua.includes('ipad') || ua.includes('ipod')) {
        device.os = 'ios';
    }
    else if (ua.includes('windows') || ua.includes('win32')) {
        device.os = 'windows';
    }
    else if (ua.includes('mac os') || ua.includes('darwin')) {
        device.os = 'macos';
    }
    else if (ua.includes('linux')) {
        device.os = 'linux';
    }

    device.type = ['windows', 'macos', 'linux'].includes(device.os) ? 'desktop' : 'mobile';

    return device;
}

/**
 * --- 是否含有窗体外边框 ---
 */
export function hasFrame(): boolean {
    return frame;
}

/** --- 全局类 --- */
export abstract class AbstractBoot {

    /**
     * --- Native 普通启动及再次启动事件；网页不触发，App/Form 要求 root ---
     * @param event 业务参数、原生工作目录、来源及请求 ID
     * @returns 无；各层级独立收到通知，同一业务动作由应用选择一处执行
     */
    public onNativeLaunch(event: lNativeEvents.INativeLaunchEvent): void | Promise<void>;
    public onNativeLaunch(): void {
        return;
    }

    /**
     * --- 宿主外部文件打开事件（Native 文件关联/拖入、WebOS 双击文件等） ---
     * @param paths 完整 ClickGo 标准路径（如 /storage/... 或 /mounted/...）
     * @param info 来源与请求 ID
     * @returns 无；各层级独立通知，业务自行确认、保存和打开
     */
    public onOpenFiles(paths: string[], info: lHost.IOpenFilesInfo): void | Promise<void>;
    public onOpenFiles(): void {
        return;
    }

    /**
     * --- 宿主登录态变更事件 ---
     * @param session 最新宿主非敏感会话信息
     * @returns 无返回值
     */
    public onAuthChanged(session: lHost.IAuthSession): void | Promise<void>;
    public onAuthChanged(): void {
        return;
    }

    /**
     * --- 宿主自定义扩展服务事件 ---
     * @param service 服务命名空间
     * @param event 事件名
     * @param data 附加事件数据
     * @returns 无返回值
     */
    public onHostServiceEvent(service: string, event: string, data?: any): void | Promise<void>;
    public onHostServiceEvent(): void {
        return;
    }

    /** --- 当前是否是 debug 模式 --- */
    private readonly _debug: boolean = false;

    /** --- 切勿传给 App --- */
    protected _sysId: string = '';

    public setSysId(sysId: string): void {
        if (this._sysId) {
            return;
        }
        this._sysId = sysId;
    }

    /** --- 判断当前是否是 debug 模式 --- */
    public isDebug(): boolean {
        return this._debug;
    }

    public constructor(opt: {
        'debug'?: boolean;
    } = {}) {
        if (opt.debug) {
            this._debug = true;
        }
    }

    /** --- 入口方法 --- */
    public abstract main(): void | Promise<void>;

    /** --- 全局错误事件 --- */
    public onError(taskId: string, formId: string, error: Error, info: string): void | Promise<void>;
    public onError(): void {
        return;
    }

    /**
     * --- 宿主活跃状态改变时广播；初始化不通知，内部切换 Form 不触发 ---
     * @param active 页面可见且拥有焦点时为 true；切换页签、窗口或焦点移出页面时为 false
     * @returns 无
     */
    public onActiveChanged(active: boolean): void | Promise<void>;
    public onActiveChanged(): void {
        return;
    }

    /** --- 屏幕大小改变事件 --- */
    public onScreenResize(): void | Promise<void>;
    public onScreenResize(): void {
        return;
    }

    /** --- 系统配置变更事件 --- */
    public onConfigChanged<T extends lCore.IConfig, TK extends keyof T>(n: TK, v: T[TK]): void | Promise<void>;
    public onConfigChanged(): void {
        return;
    }

    /** --- 窗体创建事件 --- */
    public onFormCreated(
        taskId: string, formId: string, title: string, icon: string, showInSystemTask: boolean
    ): void | Promise<void>;
    public onFormCreated(): void {
        return;
    }

    /** --- 窗体销毁事件 */
    public onFormRemoved(taskId: string, formId: string, title: string, icon: string): void | Promise<void>;
    public onFormRemoved(): void {
        return;
    }

    /** --- 窗体标题改变事件 */
    public onFormTitleChanged(taskId: string, formId: string, title: string): void | Promise<void>;
    public onFormTitleChanged(): void | Promise<void> {
        return;
    }

    /** --- 窗体图标改变事件 --- */
    public onFormIconChanged(taskId: string, formId: string, icon: string): void | Promise<void>;
    public onFormIconChanged(): void | Promise<void> {
        return;
    }

    /** --- 窗体最小化状态改变事件 --- */
    public onFormStateMinChanged(taskId: string, formId: string, state: boolean): void | Promise<void>;
    public onFormStateMinChanged(): void {
        return;
    }

    /** --- 窗体最大化状态改变事件 --- */
    public onFormStateMaxChanged(taskId: string, formId: string, state: boolean): void | Promise<void>;
    public onFormStateMaxChanged(): void {
        return;
    }

    /** --- 窗体显示状态改变事件 --- */
    public onFormShowChanged(taskId: string, formId: string, state: boolean): void | Promise<void>;
    public onFormShowChanged(): void {
        return;
    }

    /** --- 窗体获得焦点事件 --- */
    public onFormFocused(taskId: string, formId: string): void | Promise<void>;
    public onFormFocused(): void {
        return;
    }

    /** --- 窗体丢失焦点事件 --- */
    public onFormBlurred(taskId: string, formId: string): void | Promise<void>;
    public onFormBlurred(): void {
        return;
    }

    /** --- 窗体闪烁事件 --- */
    public onFormFlash(taskId: string, formId: string): void | Promise<void>;
    public onFormFlash(): void {
        return;
    }

    /** --- 窗体是否显示在任务栏属性改变事件 --- */
    public onFormShowInSystemTaskChange(taskId: string, formId: string, value: boolean): void | Promise<void>;
    public onFormShowInSystemTaskChange(): void {
        return;
    }

    /** --- 窗体的 formHash 改变事件 --- */
    public onFormHashChange(
        taskId: string, formId: string, value: string, data: Record<string, any>
    ): void | Promise<void>;
    public onFormHashChange(): void {
        return;
    }

    /**
     * --- 托盘注册通知；通过 task.getTrayList(this) 读取快照 ---
     * @param taskId 所属任务
     * @param trayId 托盘 ID
     * @returns 无返回值
     */
    public onTrayCreated(taskId: string, trayId: string): void | Promise<void>;
    public onTrayCreated(): void {
        return;
    }

    /**
     * --- 托盘数据变更通知 ---
     * @param taskId 所属任务
     * @param trayId 托盘 ID
     * @returns 无返回值
     */
    public onTrayChanged(taskId: string, trayId: string): void | Promise<void>;
    public onTrayChanged(): void {
        return;
    }

    /**
     * --- 托盘删除通知 ---
     * @param taskId 所属任务
     * @param trayId 托盘 ID
     * @returns 无返回值
     */
    public onTrayRemoved(taskId: string, trayId: string): void | Promise<void>;
    public onTrayRemoved(): void {
        return;
    }

    /** --- 任务开始事件 --- */
    public onTaskStarted(taskId: string): void | Promise<void>;
    public onTaskStarted(): void | Promise<void> {
        return;
    }

    /** --- 任务结束事件 --- */
    public onTaskEnded(taskId: string): void | Promise<void>;
    public onTaskEnded(): void | Promise<void> {
        return;
    }

    /**
     * --- 页面级 WebMCP 接入状态变化，独立于各 App 的工具发布 ---
     * @param status 浏览器接入状态，与 command.getAgentInfo 的 webMcp.status 一致
     * @returns 无返回值
     */
    public onWebMcpStatusChanged(status: lCommand.TWebMcpStatus): void | Promise<void>;
    public onWebMcpStatusChanged(): void {
        return;
    }

    /**
     * --- Launcher 显示状态改变事件 ---
     * @param state 是否显示
     * @returns 无返回值
     */
    public onLauncherShowChanged(state: boolean): void | Promise<void>;
    public onLauncherShowChanged(): void {
        return;
    }

    /** --- launcher 文件夹名称修改事件 --- */
    public onLauncherFolderNameChanged(id: string, name: string): void | Promise<void>;
    public onLauncherFolderNameChanged(): void {
        return;
    }

    /** --- location hash 改变事件 --- */
    public onHashChanged(hash: string): void | Promise<void>;
    public onHashChanged(): void {
        return;
    }

    /** --- 键盘按下事件 --- */
    public onKeydown(e: KeyboardEvent): void | Promise<void>;
    public onKeydown(): void {
        return;
    }

    /** --- 键盘弹起事件 --- */
    public onKeyup(e: KeyboardEvent): void | Promise<void>;
    public onKeyup(): void {
        return;
    }

    /** --- 环境文件准备加载时的事件 --- */
    public onRuntimeFileLoad(url: string): void | Promise<void>;
    public onRuntimeFileLoad(): void {
        return;
    }

    /** --- 环境文件加载完成的事件 --- */
    public onRuntimeFileLoaded(url: string, state: number): void | Promise<void>;
    public onRuntimeFileLoaded(): void {
        return;
    }

}

/** --- 显示浏览器运行环境提示 --- */
export function showBrowserWarning(text: {
    'title': string;
    'content': string;
    'button': string;
}): void {
    document.getElementById('cg-browser-warning')?.remove();
    const el = document.createElement('div');
    const locale = lCore.config?.locale ?? lTool.lang.getCodeByAccept();
    el.id = 'cg-browser-warning';
    el.lang = lTool.lang.getTag(locale);
    el.dir = lTool.lang.getDirection(locale);
    el.setAttribute('role', 'alert');
    el.setAttribute('aria-live', 'polite');

    const icon = document.createElement('div');
    icon.className = 'cg-browser-warning-icon';
    icon.textContent = '!';
    el.appendChild(icon);

    const body = document.createElement('div');
    body.className = 'cg-browser-warning-body';
    el.appendChild(body);

    const title = document.createElement('div');
    title.className = 'cg-browser-warning-title';
    title.textContent = text.title;
    body.appendChild(title);

    const content = document.createElement('div');
    content.className = 'cg-browser-warning-content';
    content.textContent = text.content;
    body.appendChild(content);

    const button = document.createElement('button');
    button.className = 'cg-browser-warning-button';
    button.type = 'button';
    button.textContent = text.button;
    button.addEventListener('click', () => {
        el.remove();
    });
    body.appendChild(button);

    document.body.appendChild(el);
}

/**
 * --- 检查浏览器是否支持 ClickGo 使用的现代颜色语法，不支持时显示升级提示 ---
 */
function checkBrowserColorSupport(): void {
    if (
        (typeof CSS !== 'undefined') &&
        CSS.supports('color', 'oklch(.7 .2 43)') &&
        CSS.supports('color', 'color-mix(in oklch, #000000, #ffffff)') &&
        CSS.supports('color', 'oklch(from #ff6600 l c h)')
    ) {
        return;
    }

    const locale = lCore.config.locale;
    showBrowserWarning(locale === 'sc' ? {
        'title': '浏览器版本较低',
        'content': '当前浏览器无法完整显示界面颜色，建议升级浏览器后继续使用。',
        'button': '知道了'
    } : (locale === 'tc' ? {
        'title': '瀏覽器版本較低',
        'content': '目前瀏覽器無法完整顯示介面色彩，建議升級瀏覽器後繼續使用。',
        'button': '知道了'
    } : {
        'title': 'Browser update recommended',
        'content': 'Your browser cannot display all interface colors. Please update it for the best experience.',
        'button': 'Got it'
    }));
}

/**
 * --- 启动 ClickGo ---
 * @param boot 启动类
 */
export async function launcher(boot: AbstractBoot): Promise<void> {
    // --- 先加载核心库 ---
    await lTool.loadScripts([
        `${cdn}/npm/vue@3.5.42/dist/vue.global${boot.isDebug() ? '' : '.prod.min'}.js`,
    ]);
    // --- 再加载三方库，防止 Vue 没加载好，三方库加载会有异常 ---
    await lTool.loadScripts([
        // --- 加载 jszip ---
        `${cdn}/npm/jszip@3.10.1/dist/jszip.min.js`,
        // --- 加载 pointer ---
        `${cdn}/npm/@litert/pointer@1.8.0/dist/index.umd.min.js`,
    ]);
    await lTool.loadLinks([
        `${cdn}/npm/@fortawesome/fontawesome-free@7.2.0/css/all.min.css`,
    ]);
    modules.vue = (window as any).Vue;
    modules.jszip = (window as any).JSZip;
    modules.pointer = (window as any).pointer;
    modules.pointer.addMoveHook('down', () => {
        lDom.is.move = true;
    });
    modules.pointer.addMoveHook('up', () => {
        lDom.is.move = false;
    });
    // --- 加载 clickgo 的 global css ---
    const globalUrl = `${dirname}/global.css`;
    try {
        let style = await (await fetch(globalUrl)).text();
        // --- 将 style 里的 url 转换一下路径 ---
        const reg = /url\(['"]?([/\w.-]+)['"]?\)/g;
        let match: RegExpExecArray | null = null;
        while ((match = reg.exec(style))) {
            style = style.replace(match[0], `url('${lTool.urlResolve(dirname + '/', match[1])}')`);
        }
        document.getElementById('cg-global')?.insertAdjacentHTML('afterbegin', style);
    }
    catch {
        alert(`ClickGo: "${globalUrl}" load failed.`);
    }
    // --- 初始化各个模块 ---
    lForm.init();
    lCore.init();
    lSound.init();
    checkBrowserColorSupport();
    lDom.init();
    lTask.init();
    lNative.init();
    lHost.init();
    lCore.setBoot(boot);
    lCommand.init();
    // --- 判断 TouchEvent 是否存在（例如某些浏览器可能不存在这个对象） ---
    if (!((window as any).TouchEvent)) {
        (window as any).TouchEvent = CustomEvent;
    }
    // --- 执行回调 ---
    await boot.main();
    lNative.ready(sysId);
}

export {
    lAutomation as automation, lCommand as command, lControl as control, lCore as core,
    lDb as db, lDom as dom, lForm as form, lFs as fs, lHost as host, lNative as native,
    lSecret as secret, lSound as sound, lStorage as storage, lSystem as system,
    lTask as task, lTheme as theme, lTool as tool, lZip as zip
};
