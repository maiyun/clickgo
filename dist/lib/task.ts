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
import * as lCore from './core';
import * as lCommand from './command';
import * as lDom from './dom';
import * as lTool from './tool';
import * as lForm from './form';
import { cleanupPop } from './form/popup';
import { restoreFocusAfterTaskEnd, unregisterPanelRoot } from './form/window';
import * as lControl from './control';
import * as lFs from './fs';
import * as lHost from './host';
import * as lTheme from './theme';
import * as lNative from './native';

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

/**
 * --- 判断是否是系统级的 task id ---
 * @param id 任务 id
 */
function isSys(id: string): boolean {
    return id === sysId;
}

/** --- 任务启动顺序 --- */
let index = -1;

/** --- 递增的启动文件打开请求 ID --- */
let openFilesSeq = 0;

/** --- 当前运行的程序 --- */
const list: Record<string, ITask> = {};

/** --- 任务的 runtime 数据，关闭任务后也需要清除 --- */
const runtime: Record<string, IRuntime> = {};

/** --- 当前注册的系统任务栏 --- */
export let systemTaskInfo: ISystemTaskInfo;

/** --- 系统任务栏尺寸订阅，替换/结束时单独释放 --- */
let systemSizeElement: HTMLElement | undefined;
let systemSizeTaskId = '';
let systemPositionVersion = 0;

/** --- 托盘只保存可复制的数据，不保存跨应用的回调或 Vue 对象 --- */
const trays: Record<string, ITrayInfo> = {};
/** --- 仅图标更新参与图标读取的竞争，提示/菜单更新不会取消图标读取 --- */
const trayIconVersions = new WeakMap<ITrayInfo, number>();
let trayIndex = 0;

/** --- 托盘菜单命令；separator 项只显示分隔线 --- */
export interface ITrayMenuItem {
    'id': string;
    'label': string;
    'disabled'?: boolean;
    'separator'?: boolean;
}

/** --- 托盘注册数据；包内图标请用 /package/ 开头的路径 --- */
export interface ITrayOptions {
    'icon': string;
    'tip'?: string;
    'menu'?: ITrayMenuItem[];
}

/** --- 提供给任务栏的托盘快照，icon 已解析为跨任务可用的 URL --- */
export interface ITrayInfo {
    'id': string;
    'taskId': string;
    'icon': string;
    'tip': string;
    'menu': ITrayMenuItem[];
}

/**
 * --- 只复制菜单公开字段，剔除重复命令和跨应用回调 ---
 * @param menu 菜单数据
 * @returns 独立的菜单数据
 */
function copyTrayMenu(menu: ITrayMenuItem[]): ITrayMenuItem[] {
    const ids = new Set<string>();
    return menu.filter(item => {
        if (ids.has(item.id)) {
            return false;
        }
        ids.add(item.id);
        return true;
    }).map(item => ({
        'id': item.id, 'label': item.label, 'disabled': !!item.disabled, 'separator': !!item.separator
    }));
}

/**
 * --- 解析所属应用的图标，任务栏无需访问应用包 ---
 * @param current 所属任务
 * @param icon 图标路径或 URL
 * @returns 可共享的 URL
 */
async function resolveTrayIcon(current: string, icon: string): Promise<string> {
    if (/^(data:|https?:\/\/)/i.test(icon) || !icon) {
        return icon;
    }
    const content = await lFs.getContent(current, icon);
    return content instanceof Blob ? lTool.blob2DataUrl(content) : '';
}

/**
 * --- 注册托盘；不依赖当前是否存在任务栏 ---
 * @param current 所属任务
 * @param options 图标、提示和菜单
 * @returns 托盘 ID，任务已结束时返回 false
 */
export async function createTray(current: lCore.TCurrent, options: ITrayOptions): Promise<string | false> {
    const taskId = typeof current === 'string' ? current : current.taskId;
    const task = list[taskId];
    if (!task) {
        return false;
    }
    const data = { 'icon': options.icon, 'tip': options.tip, 'menu': copyTrayMenu(options.menu ?? []) };
    const icon = await resolveTrayIcon(taskId, data.icon);
    if (list[taskId] !== task) {
        return false;
    }
    const id = `tray${++trayIndex}`;
    trays[id] = {
        'id': id, 'taskId': taskId, 'icon': icon, 'tip': data.tip ?? '', 'menu': data.menu
    };
    await lCore.trigger('trayCreated', taskId, id);
    const trayDriver = lHost.getTrayDriver();
    const ctx = trayDriver ? lHost.resolveContext(taskId) : null;
    if (trayDriver && ctx) {
        await trayDriver.sync(ctx, trays);
    }
    return id;
}

/**
 * --- 更新自己的托盘；并发图标更新以最后发起的一次为准 ---
 * @param current 所属任务
 * @param id 托盘 ID
 * @param options 要修改的字段
 * @returns 是否仍拥有该托盘
 */
export async function updateTray(
    current: lCore.TCurrent, id: string, options: Partial<ITrayOptions>
): Promise<boolean> {
    const taskId = typeof current === 'string' ? current : current.taskId;
    const tray = trays[id];
    if (!list[taskId] || tray?.taskId !== taskId) {
        return false;
    }
    const data = {
        'icon': options.icon, 'tip': options.tip,
        'menu': options.menu === undefined ? undefined : copyTrayMenu(options.menu)
    };
    if (data.tip !== undefined) {
        tray.tip = data.tip;
    }
    if (data.menu !== undefined) {
        tray.menu = data.menu;
    }
    if (data.icon !== undefined) {
        const version = (trayIconVersions.get(tray) ?? 0) + 1;
        trayIconVersions.set(tray, version);
        const icon = await resolveTrayIcon(taskId, data.icon);
        if ((trays[id] !== tray) || (trayIconVersions.get(tray) !== version)) {
            return false;
        }
        tray.icon = icon;
    }
    await lCore.trigger('trayChanged', taskId, id);
    const trayDriver = lHost.getTrayDriver();
    const ctx = trayDriver ? lHost.resolveContext(taskId) : null;
    if (trayDriver && ctx) {
        await trayDriver.sync(ctx, trays);
    }
    return true;
}

/**
 * --- 删除自己的托盘 ---
 * @param current 所属任务
 * @param id 托盘 ID
 * @returns 是否删除
 */
export function removeTray(current: lCore.TCurrent, id: string): boolean {
    const taskId = typeof current === 'string' ? current : current.taskId;
    if (trays[id]?.taskId !== taskId) {
        return false;
    }
    delete trays[id];
    lCore.trigger('trayRemoved', taskId, id).catch(() => {});
    const trayDriver = lHost.getTrayDriver();
    const ctx = trayDriver ? lHost.resolveContext(taskId) : null;
    if (trayDriver && ctx) {
        trayDriver.sync(ctx, trays).catch(() => {});
    }
    return true;
}

/**
 * --- 获取托盘快照；系统任务栏/root 可读全部，普通任务只能读自己的 ---
 * @param current 调用任务
 * @returns 托盘快照
 */
export function getTrayList(current: lCore.TCurrent): Record<string, ITrayInfo> {
    const taskId = typeof current === 'string' ? current : current.taskId;
    const all = isSys(taskId) || (systemTaskInfo?.taskId === taskId) || runtime[taskId]?.permissions.includes('root');
    return Object.fromEntries(Object.entries(trays).filter(([, tray]) => all || (tray.taskId === taskId))
        .map(([id, tray]) => [id, lTool.clone(tray)]));
}

/**
 * --- 当前系统任务栏投递点击/菜单命令到托盘所属 App 和 Form ---
 * @param current 当前系统任务栏
 * @param id 托盘 ID
 * @param menuId 菜单 ID；省略表示左键点击
 * @returns 是否投递；过期、禁用或非系统任务栏的命令返回 false
 */
export async function activateTray(current: lCore.TCurrent, id: string, menuId?: string): Promise<boolean> {
    const taskId = typeof current === 'string' ? current : current.taskId;
    const tray = trays[id];
    if ((systemTaskInfo?.taskId !== taskId) || !tray) {
        return false;
    }
    const task = list[tray.taskId];
    if (!task) {
        return false;
    }
    if (menuId !== undefined && !tray.menu.some(item => (item.id === menuId) && !item.disabled && !item.separator)) {
        return false;
    }
    const receivers = [task.class, ...Object.values(task.forms).map(form => form.vroot)];
    for (const receiver of receivers) {
        if ((list[tray.taskId] !== task) || (trays[id] !== tray)) {
            break;
        }
        if ((receiver !== task.class) && !Object.values(task.forms).some(form =>
            (form.vroot === receiver) && !form.closed)) {
            continue;
        }
        try {
            if (menuId === undefined) {
                await receiver?.onTrayClick(id);
            }
            else {
                await receiver?.onTrayMenuClick(id, menuId);
            }
        }
        catch (error) {
            lCore.trigger('error', tray.taskId, '', error instanceof Error ? error : new Error(String(error)), 'task.activateTray').catch(() => {});
        }
    }
    return true;
}

/**
 * --- 获取任务的 runtime 数据，仅系统可以获取 ---
 * @param current 当前任务 ID
 * @param taskId 任务 ID
 */
export function getRuntime(current: lCore.TCurrent, taskId: string): IRuntime | null {
    if (typeof current !== 'string') {
        current = current.taskId;
    }
    if (!isSys(current)) {
        return null;
    }
    return runtime[taskId];
}

/** --- 获取原始 list --- */
export async function getOriginList(current: lCore.TCurrent): Promise<Record<string, ITask>> {
    if (typeof current !== 'string') {
        current = current.taskId;
    }
    if (isSys(current)) {
        return list;
    }
    if (!list[current]) {
        return {};
    }
    const p = await checkPermission(current, 'root');
    if (!p[0]) {
        return {};
    }
    return list;
}

/** --- get 的重试次数 --- */
const getRetry: {
    'hour': string;
    'count': number;
} = {
    'hour': '',
    'count': 0,
};

/**
 * --- 获取任务及其应用包简略信息 ---
 * @param taskId 任务 id
 */
export function get(taskId: lCore.TCurrent): ITaskInfo | null {
    if (typeof taskId !== 'string') {
        taskId = taskId.taskId;
    }
    const task = getOrigin(taskId);
    if (!task) {
        return null;
    }
    return {
        'id': taskId,
        'name': task.app.config.name,
        'ver': task.app.config.ver,
        'version': task.app.config.version,
        'author': task.app.config.author,
        'locale': task.locale.lang,
        'customTheme': task.customTheme,
        'formCount': Object.keys(task.forms).length,
        'icon': task.app.icon,
        'path': task.path,
        'current': task.current,
    };
}

/**
 * --- 获取任务对象 ---
 * @param taskId 任务 ID
 */
export function getOrigin(taskId: lCore.TCurrent): ITask | null {
    if (typeof taskId !== 'string') {
        taskId = taskId.taskId;
    }
    if (!list[taskId]) {
        const now = new Date();
        const hour = `${now.getUTCFullYear()}${now.getUTCMonth().toString().padStart(2, '0')}${now.getUTCDate().toString().padStart(2, '0')}${now.getUTCHours().toString().padStart(2, '0')}`;
        if (getRetry.hour !== hour) {
            getRetry.hour = hour;
            getRetry.count = 0;
        }
        else {
            ++getRetry.count;
            if (getRetry.count > 10) {
                // --- 警告 ---
                const err = new Error(`task.get retry, ${hour}: ${getRetry.count}`);
                lCore.trigger('error', '', '', err, err.message).catch(() => {});
            }
        }
        return null;
    }
    return list[taskId];
}

/**
 * --- 检查当前运行中的任务是否存在声明了 config.update 的应用（框架宿主层内部使用） ---
 * @internal
 */
export function hasUpdateFeedTask(): boolean {
    for (const item of Object.values(list)) {
        if (!item.ending && typeof item.app?.config?.update === 'string' && item.app.config.update.trim()) {
            return true;
        }
    }
    return false;
}

/** --- 当前有焦点的任务 ID --- */
let focusId: string | null = null;

/**
 * --- 设置 task focus id ---
 * @param id task id 或 null
 */
export function setFocus(id?: string): boolean {
    if (!id) {
        focusId = null;
        return true;
    }
    if (!list[id]) {
        return false;
    }
    focusId = id;
    return true;
}

/** --- 获取当前有焦点的任务 ID --- */
export async function getFocus(current: lCore.TCurrent): Promise<string | null> {
    if (typeof current !== 'string') {
        current = current.taskId;
    }
    if (isSys(current)) {
        return focusId;
    }
    if (!list[current]) {
        return null;
    }
    const p = await checkPermission(current, 'root');
    if (!p[0]) {
        return null;
    }
    return focusId;
}

/** --- task lib 用到的语言包 --- */
const localeData: Record<string, {
    'loading': string;
}> = {
    'en': {
        'loading': 'Loading...',
    },
    'sc': {
        'loading': '加载中……'
    },
    'tc': {
        'loading': '載入中……'
    },
    'ja': {
        'loading': '読み込み中...'
    },
    'ko': {
        'loading': '로딩 중...'
    },
    'th': {
        'loading': 'กำลังโหลด...'
    },
    'es': {
        'loading': 'Cargando...'
    },
    'de': {
        'loading': 'Laden...'
    },
    'fr': {
        'loading': 'Chargement en cours...'
    },
    'pt': {
        'loading': 'Carregando...'
    },
    'ru': {
        'loading': 'Загрузка...'
    },
    'vi': {
        'loading': 'Đang tải...'
    },
    'ar': {
        'loading': 'جارٍ التحميل...'
    },
    'id': {
        'loading': 'Memuat...'
    },
    'it': {
        'loading': 'Caricamento...'
    },
    'tr': {
        'loading': 'Yükleniyor...'
    }
};

/** --- 检查浏览器是否可安全加载加密的 CGA 文件 --- */
function checkCgaLoadEnvironment(current: string): boolean {
    if (
        clickgo.isNative() ||
        (globalThis.crypto?.subtle && (
            location.hostname === '127.0.0.1' ||
            (location.protocol === 'https:' && globalThis.isSecureContext)
        ))
    ) {
        return true;
    }

    const locale = lCore.config.locale;
    const text = locale === 'ar' ? {
        'title': 'تعذر تحميل التطبيق',
        'content': 'هذه الصفحة ليست ضمن سياق HTTPS آمن، لذلك لا يمكن فك تشفير تطبيق CGA وتحميله. استخدم HTTPS ثم حاول مجددًا.',
        'button': 'حسنًا'
    } : (locale === 'sc' ? {
        'title': '无法加载应用',
        'content': '当前页面不是 HTTPS 安全上下文，无法解密并加载 CGA 应用。请使用 HTTPS 访问后重试。',
        'button': '知道了'
    } : (locale === 'tc' ? {
        'title': '無法載入應用程式',
        'content': '目前頁面不是 HTTPS 安全內容，無法解密並載入 CGA 應用程式。請使用 HTTPS 存取後重試。',
        'button': '知道了'
    } : {
        'title': 'Unable to load app',
        'content': 'This page is not an HTTPS secure context, so the CGA app cannot be decrypted and loaded. Please use HTTPS and try again.',
        'button': 'Got it'
    }));
    const error = new Error(text.content);
    clickgo.showBrowserWarning(text);
    lCore.trigger('error', current, '', error, error.message).catch(() => {});
    return false;
}

// --- 创建 frame 监听 ---
let frameTimer: number = 0;
const frameMaps: Record<string, number> = {};

/**
 * --- 创建 frame 监听，formId 存在则为窗体范围，否则为任务级范围 ---
 * @param current 当前任务 ID
 * @param fun 监听回调
 * @param opt 选项,count:执行次数，默认无限次,formId:限定在当前任务的某个窗体
 */
export function onFrame(current: lCore.TCurrent, fun: () => void | Promise<void>, opt: {
    'count'?: number;
    'formId'?: string;
} = {}): number {
    if (typeof current !== 'string') {
        current = current.taskId;
    }
    const formId = opt.formId;
    if (!current) {
        return 0;
    }
    const task = list[current];
    if (!task) {
        return 0;
    }
    if (formId && !task.forms[formId]) {
        return 0;
    }
    const ft = ++frameTimer;
    /** --- 执行几次，0 代表无限次 --- */
    const count = opt.count ?? 0;
    /** --- 当前已经执行的次数 --- */
    let c: number = 0;
    let timer: number;
    const timerHandler = async (): Promise<void> => {
        ++c;
        if (formId && task.forms[formId] === undefined) {
            // --- form 已经没了 ---
            delete task.timers['1x' + ft.toString()];
            delete frameMaps[ft];
            return;
        }
        try {
            await fun();
        }
        catch {}
        if (task.timers['1x' + ft.toString()] === undefined) {
            return;
        }
        if (count > 1) {
            if (c === count) {
                // --- 终止循环 ---
                delete task.timers['1x' + ft.toString()];
                delete frameMaps[ft];
                return;
            }
            else {
                // --- 接着循环 ---
                timer = requestAnimationFrame(function() {
                    timerHandler().catch(() => {});
                });
                frameMaps[ft] = timer;
            }
        }
        else if (count === 1) {
            // --- 不循环 ---
            delete task.timers['1x' + ft.toString()];
            delete frameMaps[ft];
        }
        else {
            // --- 无限循环 ---
            timer = requestAnimationFrame(function() {
                timerHandler().catch(() => {});
            });
            frameMaps[ft] = timer;
        }
    };
    /** --- timer 对象 number --- */
    timer = requestAnimationFrame(function() {
        timerHandler().catch(() => {});
    });
    frameMaps[ft] = timer;
    task.timers['1x' + ft.toString()] = formId ?? '';
    return ft;
}

/**
 * --- 移除 frame 监听 ---
 * @param current 当前任务 ID
 * @param ft 监听 ID
 */
export function offFrame(current: lCore.TCurrent, ft: number): void {
    if (typeof current !== 'string') {
        current = current.taskId;
    }
    if (!list[current]) {
        return;
    }
    const formId = list[current].timers['1x' + ft.toString()];
    if (formId === undefined) {
        return;
    }
    cancelAnimationFrame(frameMaps[ft]);
    delete list[current].timers['1x' + ft.toString()];
    delete frameMaps[ft];
}

/**
 * --- 获取某个任务的已授权权限列表 ---
 * @param current 当前任务 ID
 */
export function getPermissions(current: lCore.TCurrent): string[] {
    if (typeof current !== 'string') {
        current = current.taskId;
    }
    if (list[current] === undefined) {
        return [];
    }
    return lTool.clone(runtime[current].permissions);
}

/**
 * --- 获取 task list 的简略情况 ---
 */
export function getList(): ITaskInfo[] {
    const rtn: ITaskInfo[] = [];
    for (const tid in list) {
        const item = get(tid);
        if (item) {
            rtn.push(item);
        }
    }
    return rtn;
}

/** --- initProgress 的 type --- */
export enum EIPTYPE {
    'APP',
    'LOCAL',
    'CONTROL',
    'THEME',
    'STYLE',
    'PERMISSION',
    'START',
    'DONE',
}

/**
 * --- 运行一个应用 ---
 * @param current 当前任务 ID
 * @param url app 路径（以 .cga 结尾的文件），或 APP 包对象
 * @param opt 选项
 * @returns 字符串代表成功，否则代表错误代号
 */
export async function run(
    current: lCore.TCurrent, url: string | lCore.IApp, opt: ITaskRunOptions = {}
): Promise<string | number> {
    if (typeof current !== 'string') {
        current = current.taskId;
    }
    if (!isSys(current) && !list[current]) {
        return 0;
    }
    if (typeof url === 'string' && url.endsWith('.cga')) {
        // --- Web Crypto 仅可在 HTTPS 安全上下文中解密 CGA ---
        if (!checkCgaLoadEnvironment(current)) {
            return -9;
        }
    }
    /** --- 总步骤 --- */
    const initTotal = 7;
    let initMsg = 'Load app ...';
    await opt.initProgress?.(0, initTotal, EIPTYPE.APP, initMsg);
    /** --- 要显示的应用图标 --- */
    let icon = clickgo.getDirname() + '/icon.png';
    if (opt.icon) {
        icon = opt.icon;
    }
    // -- notify ---
    opt.notify ??= true;
    /** --- 弹出 notify 框 --- */
    const notifyId: number | undefined = opt.notify ? lForm.notify({
        'title': localeData[lCore.config.locale]?.loading ?? localeData['en'].loading,
        'content': typeof url === 'string' ? url : url.config.name,
        'note': initMsg,
        'icon': icon,
        'timeout': 0,
        'progress': true,
    }) : undefined;
    let app: lCore.IApp | null = null;
    if (typeof url === 'string') {
        // --- 检测 url 是否合法 ---
        if (!url.endsWith('.cga')) {
            if (notifyId) {
                lForm.notifyContent(notifyId, {
                    'note': 'Error -1',
                    'timeout': 3_000,
                });
            }
            return -1;
        }
        // --- 非 ntid 模式下 current 以 location 为准 ---
        if (
            !url.startsWith('/clickgo/') &&
            !url.startsWith('/storage/') &&
            !url.startsWith('/mounted/') &&
            !url.startsWith('/package/') &&
            !url.startsWith('/current/')
        ) {
            url = lTool.urlResolve(location.href, url);
        }
        // --- 获取并加载 app 对象 ---
        app = await lCore.fetchApp(current, url, {
            'notify': {
                'id': notifyId,
                'loaded': 0,
                'total': initTotal,
            },
            progress: async (loaded, total, per) => {
                await opt.progress?.(loaded, total, 'app', url as string);
                await opt.perProgress?.(per);
            },
            'after': opt.after,
        });
    }
    else if (url.type !== 'app') {
        if (notifyId) {
            lForm.notifyContent(notifyId, {
                'note': 'Error -2',
                'timeout': 3_000,
            });
        }
        return -2;
    }
    else {
        app = url;
    }
    if (!app) {
        if (notifyId) {
            lForm.notifyContent(notifyId, {
                'note': 'Error -3',
                'timeout': 3_000,
            });
        }
        return -3;
    }
    /** --- 申请任务ID --- */
    let taskId = '';
    do {
        taskId = lTool.random(8, lTool.RANDOM_LUN);
    }
    while (list[taskId]);
    /** --- .cga 文件路径 --- */
    const path = opt.path ?? ((typeof url === 'string') ? url : '/runtime/' + lTool.random(16, lTool.RANDOM_LN) + '.cga');
    const lio = path.lastIndexOf('/');
    const currentPath = path.slice(0, lio);
    // --- 创建任务对象 ---
    list[taskId] = {
        'id': taskId,
        // --- 保存启动时的固定标识；无 ID 的旧 App 仍可运行，但不能使用 Native 持久存储 ---
        'appId': typeof app.config.id === 'string' && /^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/.test(app.config.id) ?
            app.config.id : undefined,
        'app': app,
        'class': null as any,
        'customTheme': false,
        'locale': clickgo.modules.vue.reactive({
            'lang': '',
            'data': {},
        }),
        'path': path,
        'current': currentPath,

        'forms': {},
        'controls': {},
        'timers': {},
        'threads': {},
    };
    /** --- 如果当前运行的应用没权限，则不能设置 permissions --- */
    let permissions = opt.permissions ?? [];
    if (!(await checkPermission(current, 'root'))[0]) {
        permissions = [];
    }
    runtime[taskId] = clickgo.modules.vue.reactive({
        'dialogFormIds': [],
        'dialogCreating': 0,
        'permissions': permissions,
        'index': ++index,
    });
    // --- locale ---
    if (app.config.locales) {
        for (let path in app.config.locales) {
            const locale = app.config.locales[path];
            if (!path.endsWith('.json')) {
                path += '.json';
            }
            initMsg = `Load local '${path}' ...`;
            await opt.initProgress?.(1, initTotal, EIPTYPE.LOCAL, initMsg);
            const per = 1 / initTotal;
            await opt.perProgress?.(per);
            if (notifyId) {
                lForm.notifyContent(notifyId, {
                    'note': initMsg,
                    'progress': per,
                });
            }
            const lcontent = await lFs.getContent(taskId, path, {
                'encoding': 'utf8',
            });
            if (!lcontent) {
                continue;
            }
            try {
                const data = JSON.parse(lcontent);
                loadLocaleData(taskId, locale, data, '');
            }
            catch {}
        }
    }
    let expo: any = [];
    try {
        // --- 先检查有没有要加载的通用模块 ---
        if (app.config.modules?.length) {
            for (const m of app.config.modules) {
                if (clickgo.modules[m]) {
                    continue;
                }
                // --- 要加载库 ---
                if (!lCore.checkModule(m)) {
                    // --- 没模块，不加载 ---
                    continue;
                }
                if (!(await lCore.loadModule(m))) {
                    if (notifyId) {
                        lForm.notifyContent(notifyId, {
                            'note': 'Error -4',
                            'timeout': 3_000,
                        });
                    }
                    return -4;
                }
            }
        }
        const code = await app.package.getContent('/app.js');
        if (typeof code !== 'string') {
            if (notifyId) {
                lForm.notifyContent(notifyId, {
                    'note': 'Error -5',
                    'timeout': 3_000,
                });
            }
            return -5;
        }
        // --- 仅代码包含 eval 字样时才执行词法状态机校验，避免启动期无谓全量分词 ---
        let goOn = true;
        if (code.includes('eval')) {
            lTool.stateMachine(code, 0, (event) => {
                if (event.state !== lTool.ESTATE.WORD) {
                    return true;
                }
                if (event.word !== 'eval') {
                    return true;
                }
                lForm.notify({
                    'title': 'Error',
                    'content': `The "${event.word}" is prohibited.\nFile: "${path}".`,
                    'type': 'danger'
                });
                goOn = false;
                return false;
            });
        }
        if (!goOn) {
            if (notifyId) {
                lForm.notifyContent(notifyId, {
                    'note': 'Error -6',
                    'timeout': 3_000,
                });
            }
            return -6;
        }
        // --- 判断结束 ---
        expo = lTool.runIife(code);
        if (!expo) {
            if (notifyId) {
                lForm.notifyContent(notifyId, {
                    'note': 'Error -7',
                    'timeout': 3_000,
                });
            }
            return -7;
        }
    }
    catch (e: any) {
        delete list[taskId];
        lCore.trigger('error', taskId, '', e, e.message + '(-1)').catch(() => {});
        if (notifyId) {
            lForm.notifyContent(notifyId, {
                'note': 'Error -8',
                'timeout': 3_000,
            });
        }
        return -8;
    }
    // --- 创建 Task 总 style ---
    lDom.createToStyleList(taskId);
    // --- 主题包与控件包同时读取，主题应用仍在控件注册完成后按配置顺序执行 ---
    const themePackages = (app.config.themes ?? []).map((path) => {
        path = lTool.urlResolve('/', path + '.cgt');
        return { 'path': path, 'file': lFs.getContent(taskId, path).catch(() => null) };
    });
    // --- 加载 control ---
    initMsg = 'Control initialization ...';
    await opt.initProgress?.(2, initTotal, EIPTYPE.CONTROL, initMsg);
    const per = 2 / initTotal;
    await opt.perProgress?.(per);
    if (notifyId) {
        lForm.notifyContent(notifyId, {
            'note': initMsg,
            'progress': 2 / initTotal,
        });
    }
    const r = await lControl.init(taskId, {
        progress: async (loaded, total, path) => {
            await opt.progress?.(loaded, total, 'control', path);
            let per = loaded / total;
            per = Math.min((2 / initTotal) + (1 / initTotal * per), 1);
            await opt.perProgress?.(per);
            if (notifyId) {
                lForm.notifyContent(notifyId, {
                    'note': 'Loaded ' + path,
                    'progress': per,
                });
            }
        },
    });
    if (r < 0) {
        lDom.removeFromStyleList(taskId);
        delete list[taskId];
        if (notifyId) {
            lForm.notifyContent(notifyId, {
                'note': 'Error ' + (-900 + r).toString(),
                'timeout': 3_000,
            });
        }
        return -900 + r;
    }
    // --- 加载 theme ---
    if (app.config.themes?.length) {
        for (const pkg of themePackages) {
            const path = pkg.path;
            initMsg = `Load theme '${path}' ...`;
            await opt.initProgress?.(3, initTotal, EIPTYPE.THEME, initMsg);
            const per = 3 / initTotal;
            await opt.perProgress?.(per);
            if (notifyId) {
                lForm.notifyContent(notifyId, {
                    'note': initMsg,
                    'progress': per,
                });
            }
            const file = await pkg.file;
            if (file && typeof file !== 'string') {
                const th = await lTheme.read(file);
                if (th) {
                    await lTheme.load(taskId, th);
                }
            }
        }
    }
    else {
        // --- 加载全局主题 ---
        if (lTheme.global) {
            initMsg = 'Load global theme ...';
            await opt.initProgress?.(3, initTotal, EIPTYPE.THEME, initMsg);
            const per = 3 / initTotal;
            await opt.perProgress?.(per);
            if (notifyId) {
                lForm.notifyContent(notifyId, {
                    'note': initMsg,
                    'progress': per,
                });
            }
            await lTheme.load(taskId);
        }
    }
    // --- 加载任务级全局样式 ---
    if (app.config.style) {
        const style = await lFs.getContent(taskId, app.config.style + '.css', {
            'encoding': 'utf8'
        });
        if (style) {
            const r = lTool.stylePrepend(style, 'cg-task' + taskId.toString() + '_');
            initMsg = 'Style initialization ...';
            await opt.initProgress?.(4, initTotal, EIPTYPE.STYLE, initMsg);
            const per = 4 / initTotal;
            await opt.perProgress?.(per);
            if (notifyId) {
                lForm.notifyContent(notifyId, {
                    'note': initMsg,
                    'progress': per,
                });
            }
            lDom.pushStyle(taskId, await lTool.styleUrl2DataUrl(
                app.config.style, r.style, (path) => app.package.getContent(path)
            ));
        }
    }
    // --- 触发 taskStarted 事件 ---
    lCore.trigger('taskStarted', taskId).catch(() => {});
    // --- 请求权限 ---
    if (app.config.permissions) {
        initMsg = 'Permission initialization ...';
        await opt.initProgress?.(5, initTotal, EIPTYPE.PERMISSION, initMsg);
        const per = 5 / initTotal;
        await opt.perProgress?.(per);
        if (notifyId) {
            lForm.notifyContent(notifyId, {
                'note': initMsg,
                'progress': per,
            });
        }
        await checkPermission(taskId, app.config.permissions, true, undefined);
    }
    // --- Native 环境下为任务向 Rust 宿主注册隔离会话 ---
    if (clickgo.isNative()) {
        await lNative.registerTaskSession(
            sysId,
            taskId,
            list[taskId].appId ?? `task.${taskId}`,
            runtime[taskId].permissions
        );
    }
    // --- 由系统或 root 宿主启动并携带初始打开文件时，提前授予单文件权限并在 main() 后自动投递 onOpenFiles ---
    const launchOpenFiles = Array.isArray(opt.openFiles) && opt.openFiles.length > 0 &&
        (isSys(current) || runtime[current]?.permissions.includes('root'))
        ? opt.openFiles.filter((p): p is string => typeof p === 'string' && p.startsWith('/'))
        : [];
    const launchOpenFilesAccess: 'r' | 'w' = opt.openFilesAccess === 'r' ? 'r' : 'w';
    if (launchOpenFiles.length > 0) {
        lHost.grantFilePermissions(taskId, launchOpenFiles, launchOpenFilesAccess);
    }
    // --- 执行 app ---
    const appCls: lCore.AbstractApp = new expo();
    appCls.filename = path;
    appCls.taskId = taskId;
    list[taskId].class = appCls;
    initMsg = 'Starting ...';
    await opt.initProgress?.(6, initTotal, EIPTYPE.START, initMsg);
    const per6 = 6 / initTotal;
    await opt.perProgress?.(per6);
    if (notifyId) {
        lForm.notifyContent(notifyId, {
            'note': initMsg,
            'progress': per6,
        });
    }
    await appCls.main(opt.data ?? {});
    if (launchOpenFiles.length > 0 && list[taskId] && !list[taskId].ending) {
        await lHost.dispatchOpenFiles(
            sysId,
            launchOpenFiles,
            { 'requestId': ++openFilesSeq, 'source': opt.openFilesSource ?? 'host' },
            taskId,
            launchOpenFilesAccess
        );
    }
    initMsg = 'Done.';
    await opt.initProgress?.(7, initTotal, EIPTYPE.DONE, initMsg);
    const per7 = 7 / initTotal;
    await opt.perProgress?.(per7);
    if (notifyId) {
        lForm.notifyContent(notifyId, {
            'note': initMsg,
            'progress': per7,
            'timeout': 3_000,
        });
    }
    return taskId;
}

/** --- 本页用到的语言包 --- */
const locale: Record<string, {
    'unknown': string;
    'root': string;
    // eslint-disable-next-line @typescript-eslint/naming-convention
    'apply-permission': string;
    // eslint-disable-next-line @typescript-eslint/naming-convention
    'native.form': string;
    'hash': string;
    'fs': string;
    'readonly': string;
    // eslint-disable-next-line @typescript-eslint/naming-convention
    'read-write': string;
}> = {
    'sc': {
        'unknown': '未知权限',
        'root': '<b>危险！</b>最高权限！请一定确认是否允许！',
        'apply-permission': '正在申请权限，请您仔细确认',
        'native.form': '实体窗体控制',
        'hash': '可修改地址栏 hash',
        'fs': '文件系统',
        'readonly': '只读',
        'read-write': '读写'
    },
    'tc': {
        'unknown': '未知許可權',
        'root': '<b>危險！</b>最高許可權！請一定確認是否允許！',
        'apply-permission': '正在申請許可權，請您仔細確認',
        'native.form': '實體視窗控制',
        'hash': '可修改位址列 hash',
        'fs': '檔案系統',
        'readonly': '唯讀',
        'read-write': '讀寫'
    },
    'en': {
        'unknown': 'Unknown',
        'root': '<b>Danger!</b> Highest permission! Please confirm if you want to allow!',
        'apply-permission': 'Applying permission, please confirm carefully',
        'native.form': 'Native window control',
        'hash': 'Can modify address bar "hash"',
        'fs': 'File system',
        'readonly': 'Read-only',
        'read-write': 'Read and write'
    },
    'ja': {
        'unknown': '不明な権限',
        'root': '<b>危険！</b>最高権限です！許可するかどうか必ず確認してください！',
        'apply-permission': '権限を申請中です。よくご確認ください',
        'native.form': 'ネイティブフォームコントロール',
        'hash': 'アドレスバーの "hash" を変更できます',
        'fs': 'ファイルシステム',
        'readonly': '読み取り専用',
        'read-write': '読み書き可能'
    },
    'ko': {
        'unknown': '알 수 없는 권한',
        'root': '<b>위험!</b> 최고 권한입니다! 반드시 허용할 것인지 확인하십시오!',
        'apply-permission': '권한을 신청 중입니다. 주의 깊게 확인하십시오',
        'native.form': '네이티브 폼 제어',
        'hash': '주소 표시 줄 "hash" 를 수정할 수 있습니다',
        'fs': '파일 시스템',
        'readonly': '읽기 전용',
        'read-write': '읽기 및 쓰기',
    },
    'th': {
        'unknown': 'สิทธิ์ที่ไม่รู้จัก',
        'root': '<b>อันตราย!</b> สิทธิ์สูงสุด! โปรดตรวจสอบว่าต้องการอนุญาตหรือไม่!',
        'apply-permission': 'กำลังขอสิทธิ์ โปรดตรวจสอบอย่างรอบคอบ',
        'native.form': 'การควบคุมแบบฟอร์มแบบ Native',
        'hash': 'สามารถแก้ไขแถบที่อยู่ "hash"',
        'fs': 'ระบบไฟล์',
        'readonly': 'อ่านได้อย่างเดียว',
        'read-write': 'อ่านและเขียนได้'
    },
    'es': {
        'unknown': 'Permiso desconocido',
        'root': '<b>¡Peligro!</b> ¡Permiso máximo! ¡Asegúrese de permitirlo!',
        'apply-permission': 'Solicitando permiso. Por favor, compruebe cuidadosamente',
        'native.form': 'Control de formulario nativo',
        'hash': 'Puede modificar el "hash" de la barra de direcciones',
        'fs': 'Sistema de archivos',
        'readonly': 'Solo lectura',
        'read-write': 'Lectura y escritura',
    },
    'de': {
        'unknown': 'Unbekannte Berechtigung',
        'root': '<b>Gefahr!</b> Höchste Berechtigung! Bitte stellen Sie unbedingt sicher, ob dies erlaubt ist!',
        'apply-permission': 'Bitte bestätigen Sie die Berechtigungsanfrage sorgfältig',
        'native.form': 'Natives Formularsteuerelement',
        'hash': 'Adressleisten "hash" bearbeiten',
        'fs': 'Dateisystem',
        'readonly': 'Schreibgeschützt',
        'read-write': 'Lesen/Schreiben'
    },
    'fr': {
        'unknown': 'Autorisation inconnue',
        'root': '<b>Danger !</b> Autorisation maximale ! Veuillez vous assurer que vous êtes autorisé à le faire !',
        'apply-permission': 'Demande d\'autorisation en cours, veuillez vérifier attentivement',
        'native.form': 'Contrôle de formulaire natif',
        'hash': 'Modifier le "hash" de la barre d\'adresse',
        'fs': 'Système de fichiers',
        'readonly': 'Lecture seule',
        'read-write': 'Lecture/écriture'
    },
    'pt': {
        'unknown': 'Permissão desconhecida',
        'root': '<b>Perigo!</b> Permissão máxima! Certifique-se de ter permissão para fazê-lo!',
        'apply-permission': 'Solicitando permissão, por favor confirme cuidadosamente',
        'native.form': 'Controle de formulário nativo',
        'hash': 'Editar "hash" da barra de endereço',
        'fs': 'Sistema de arquivos',
        'readonly': 'Somente leitura',
        'read-write': 'Leitura/escrita'
    },
    'ru': {
        'unknown': 'Неизвестное разрешение',
        'root': '<b>Опасность!</b> Максимальное разрешение! Пожалуйста, обязательно убедитесь, что это разрешено!',
        'apply-permission': 'Выполняется запрос на разрешение, пожалуйста, внимательно подтвердите',
        'native.form': 'Нативный элемент формы',
        'hash': 'Изменить "hash" адресной строки',
        'fs': 'Файловая система',
        'readonly': 'Только для чтения',
        'read-write': 'Чтение/запись'
    },
    'vi': {
        'unknown': 'Quyền không xác định',
        'root': '<b>Nguy hiểm!</b> Quyền hạn cao nhất! Hãy đảm bảo rằng bạn được phép làm điều này!',
        'apply-permission': 'Đang yêu cầu quyền truy cập, vui lòng xác nhận cẩn thận',
        'native.form': 'Thiết bị kiểm soát biểu mẫu gốc',
        'hash': 'Chỉnh sửa "hash" thanh địa chỉ',
        'fs': 'Hệ thống tập tin',
        'readonly': 'Chỉ đọc',
        'read-write': 'Đọc/ghi'
    },
    'ar': {
        'unknown': 'صلاحية غير معروفة',
        'root': '<b>تحذير:</b> هذه أعلى صلاحية. تحقق جيدًا قبل السماح بها.',
        'apply-permission': 'يطلب التطبيق صلاحيات. يرجى التحقق بعناية',
        'native.form': 'التحكم في نافذة النظام',
        'hash': 'تعديل "hash" في شريط العنوان',
        'fs': 'نظام الملفات',
        'readonly': 'للقراءة فقط',
        'read-write': 'قراءة وكتابة'
    },
    'id': {
        'unknown': 'Izin tidak dikenal',
        'root': '<b>Bahaya:</b> Ini adalah izin tertinggi. Pastikan sebelum mengizinkannya.',
        'apply-permission': 'Aplikasi meminta izin. Harap periksa dengan cermat',
        'native.form': 'Kontrol jendela native',
        'hash': 'Mengubah "hash" bilah alamat',
        'fs': 'Sistem berkas',
        'readonly': 'Hanya baca',
        'read-write': 'Baca dan tulis'
    },
    'it': {
        'unknown': 'Autorizzazione sconosciuta',
        'root': '<b>Pericolo:</b> questa è l’autorizzazione massima. Verifica prima di consentirla.',
        'apply-permission': 'L’app richiede autorizzazioni. Verifica attentamente',
        'native.form': 'Controllo finestra nativa',
        'hash': 'Modifica dell’"hash" nella barra degli indirizzi',
        'fs': 'File system',
        'readonly': 'Sola lettura',
        'read-write': 'Lettura e scrittura'
    },
    'tr': {
        'unknown': 'Bilinmeyen izin',
        'root': '<b>Tehlike:</b> Bu en yüksek izindir. İzin vermeden önce dikkatle doğrulayın.',
        'apply-permission': 'Uygulama izin istiyor. Lütfen dikkatle kontrol edin',
        'native.form': 'Yerel pencere denetimi',
        'hash': 'Adres çubuğundaki "hash" değerini değiştirme',
        'fs': 'Dosya sistemi',
        'readonly': 'Salt okunur',
        'read-write': 'Okuma ve yazma'
    }
};

// fs.{path}{r/w}，path 以 / 结尾则是路径权限，不以 / 结尾是文件权限

/**
 * --- 检测应用是否有相应的权限（如果 taskId 是 sysId 则直接成功） ---
 * @param taskId 要检查的 taskId
 * @param vals 要检测的权限
 * @param apply 如果没有权限是否自动弹出申请，默认为否
 * @param applyHandler 向用户申请成功的权限列表回调
 */
export async function checkPermission(
    taskId: lCore.TCurrent,
    vals: string | string[],
    apply: boolean = false,
    applyHandler?: (list: string[]) => void | Promise<void>,
): Promise<boolean[]> {
    if (typeof taskId !== 'string') {
        taskId = taskId.taskId;
    }
    if (typeof vals === 'string') {
        vals = [vals];
    }
    if (isSys(taskId)) {
        return new Array(vals.length).fill(true);
    }
    const task = list[taskId];
    if (!task) {
        return new Array(vals.length).fill(false);
    }
    const rtn: boolean[] = [];
    /** --- 需要申请的权限 --- */
    const applyList: string[] = [];
    for (const val of vals) {
        if (runtime[taskId].permissions.includes('root')) {
            // --- 有 root 权限，一定成功 ---
            rtn.push(true);
            continue;
        }
        if (val.startsWith('fs.')) {
            // --- fs 判断比较特殊 ---
            let yes = false;
            const path = val.slice(3, -1);
            for (const v of runtime[taskId].permissions) {
                if (!v.startsWith('fs.')) {
                    continue;
                }
                const pa = v.slice(3, -1);
                if (pa.endsWith('/')) {
                    if (!path.startsWith(pa)) {
                        continue;
                    }
                }
                else if (pa !== path) {
                    continue;
                }
                // --- 找到了 ---
                if (val.endsWith('w')) {
                    // --- 用户要求读写 ---
                    if (v.endsWith('r')) {
                        // --- 但目前只有读的权限 ---
                        continue;
                    }
                }
                // --- 正常，有权限 ---
                yes = true;
                break;
            }
            rtn.push(yes);
            if (!yes && apply) {
                // --- 要申请权限 ---
                applyList.push(val);
            }
            continue;
        }
        // --- 其他权限判断 ---
        const result = runtime[taskId].permissions.includes(val);
        if (!result && apply) {
            // --- 要申请权限 ---
            applyList.push(val);
        }
        rtn.push(result);
    }
    // --- 申请权限 ---
    if (applyList.length) {
        let html = '<div>"' + lTool.escapeHTML(task.app.config.name) + '" ' + ((locale[lCore.config.locale]?.['apply-permission'] ?? locale['en']['apply-permission']) + ':') + '</div>';
        for (const item of applyList) {
            if (item.startsWith('fs.')) {
                // --- fs 判断比较特殊 ---
                const path = item.slice(3, -1);
                html += '<div style="margin-top: 10px;">' +
                    (locale[lCore.config.locale]?.fs ?? locale['en'].fs) + ' ' + lTool.escapeHTML(path) + ' ' + (item.endsWith('r') ? (locale[lCore.config.locale]?.readonly ?? locale['en'].readonly) : (locale[lCore.config.locale]?.['read-write'] ?? locale['en']['read-write'])) +
                    '<div style="color: hsl(0,0%,60%);">' + lTool.escapeHTML(item) + '</div>' +
                '</div>';
                continue;
            }
            const lang = (locale as any)[lCore.config.locale]?.[item] ?? (locale as any)['en'][item];
            html += '<div style="margin-top: 10px;">' +
                (lang ?? locale[lCore.config.locale]?.unknown ?? locale['en'].unknown) +
                '<div style="color: hsl(0,0%,60%);">' + lTool.escapeHTML(item) + '</div>' +
            '</div>';
        }
        const isHighRisk = applyList.some(item => item === 'root' || (item.startsWith('fs.') && item.endsWith('w')));
        const permDriver = lHost.getPermissionDriver();
        const permCtx = permDriver ? lHost.resolveContext(taskId) : null;
        const approved = permDriver && permCtx
            ? await permDriver.approve(permCtx, [...applyList], isHighRisk)
            : await lForm.superConfirm(sysId, html, { 'danger': isHighRisk });
        if (approved) {
            // --- 所有 false 变成 true ---
            for (let i = 0; i < rtn.length; ++i) {
                if (rtn[i]) {
                    continue;
                }
                rtn[i] = true;
            }
            for (const item of applyList) {
                runtime[taskId].permissions.push(item);
            }
            try {
                await applyHandler?.(applyList);
            }
            catch {}
        }
    }
    return rtn;
}

/**
 * --- 完全结束任务 ---
 * @param taskId 要结束的任务 id
 */
export async function end(taskId: lCore.TCurrent): Promise<boolean> {
    if (typeof taskId !== 'string') {
        taskId = taskId.taskId;
    }
    const task = list[taskId];
    if (!task || task.ending) {
        return true;
    }
    // --- 先撤销命令，禁止退出等待期间继续执行或重新注册 ---
    task.ending = true;
    lCommand.clear(taskId);
    // --- 若由外部宿主窗口代理且为最后一个任务，先关闭宿主实体窗口 ---
    if (lHost.getWindowDriver() && (Object.keys(list).length === 1)) {
        const closed = (await lHost.getWindowDriver()?.close(sysId)) === true;
        // --- Native 整窗交由操作系统关闭并销毁 WebView 时保留当前画面，避免系统关窗动画期间删 DOM 露出底色 ---
        if (closed && clickgo.isNative()) {
            return true;
        }
    }
    // --- 先把线程移除了 ---
    for (const path in list[taskId].threads) {
        await list[taskId].threads[path].end();
    }
    restoreFocusAfterTaskEnd(taskId);
    // --- 移除窗体 list ---
    for (const fid in task.forms) {
        // --- 结束任务挨个关闭窗体 ---
        const f = task.forms[fid];
        f.closed = true;
        const popContainer = lForm.elements.popList.querySelector<HTMLElement>('[data-form-id="' + f.id.toString() + '"]');
        cleanupPop(f.vapp._container);
        if (popContainer) {
            cleanupPop(popContainer);
        }
        lCore.trigger('formRemoved', taskId, f.id, f.vroot.$refs.form.title, f.vroot.$refs.form.iconDataUrl).catch(() => {});
        try {
            f.vapp.unmount();
        }
        catch (err: any) {
            const msg = `Message: ${err.message}\nTask id: ${task.id}\nForm id: ${fid}\nFunction: task.end, unmount.`;
            lForm.notify({
                'title': 'Form Unmount Error',
                'content': msg,
                'type': 'danger'
            });
        }
        f.dialog?.finish();
        f.vapp._container.remove();
        popContainer?.remove();
        lDom.clearWatchStyle(fid);
        lDom.clearWatchProperty(fid);
        lDom.clearWatchPosition(fid);
        delete lForm.activePanels[fid];
        unregisterPanelRoot(fid);
    }
    // --- 移除可能残留的 form wrap ---
    const flist = lForm.elements.list.querySelectorAll('.cg-form-wrap[data-task-id="' + taskId.toString() + '"]');
    for (const f of flist) {
        f.remove();
    }
    // --- 移除 style ---
    lDom.removeFromStyleList(taskId);
    lControl.clearComponents(taskId);
    // --- 移除所有 timer ---
    for (const timer in list[taskId].timers) {
        if (timer.startsWith('1x')) {
            const ft = timer.slice(2);
            cancelAnimationFrame(frameMaps[ft]);
            delete frameMaps[ft];
        }
        else {
            clearTimeout(parseFloat(timer));
        }
    }
    // --- 移除各类监听 ---
    lDom.clearWatchSize(taskId);
    lDom.clearWatch(taskId);
    lNative.clear(taskId);
    lHost.releaseTaskResources(taskId);
    if (clickgo.isNative()) {
        await lNative.unregisterTaskSession(sysId, taskId);
    }
    task.app.package.clear();
    for (const id in trays) {
        if (trays[id].taskId === taskId) {
            removeTray(taskId, id);
        }
    }
    // --- 移除 task ---
    delete list[taskId];
    delete runtime[taskId];
    // --- 先清理系统任务栏状态，确保 taskEnded 监听方读取到最新的 systemTaskInfo 与 host 状态 ---
    await clearSystem(taskId);
    // --- 触发 taskEnded 事件 ---
    lCore.trigger('taskEnded', taskId).catch(() => {});
    return true;
}

/**
 * --- 加载 locale data 对象到 task ---
 * @param taskId 任务 ID
 * @param lang 语言名，如 sc
 * @param data 数据
 * @param pre 前置
 */
export function loadLocaleData(taskId: lCore.TCurrent, lang: string, data: Record<string, any>, pre: string = ''): void {
    if (typeof taskId !== 'string') {
        taskId = taskId.taskId;
    }
    if (!taskId) {
        return;
    }
    if (!list[taskId].locale.data[lang]) {
        list[taskId].locale.data[lang] = {};
    }
    for (const k in data) {
        const v = data[k];
        if (typeof v === 'object') {
            loadLocaleData(taskId, lang, v, pre + k + '.');
        }
        else {
            list[taskId].locale.data[lang][pre + k] = v;
        }
    }
}

/**
 * --- 加载 locale 文件 json ---
 * @param taskId 所属的 taskId
 * @param lang 语言名，如 sc
 * @param path 绝对或者相对 app 路径的地址
 */
export async function loadLocale(taskId: lCore.TCurrent, lang: string, path: string): Promise<boolean> {
    if (typeof taskId !== 'string') {
        taskId = taskId.taskId;
    }
    const task = list[taskId];
    if (!task) {
        return false;
    }
    /** --- 获取的语言文件 --- */
    const fcontent = await lFs.getContent(taskId, path + '.json', {
        'encoding': 'utf8',
    });
    if (!fcontent) {
        return false;
    }
    try {
        const data = JSON.parse(fcontent);
        loadLocaleData(task.id, lang, data, '');
        return true;
    }
    catch {
        return false;
    }
}

/**
 * --- 清除任务的所有加载的语言包 ---
 * @param taskId 要清除的任务 id
 */
export function clearLocale(taskId: lCore.TCurrent): void {
    if (typeof taskId !== 'string') {
        taskId = taskId.taskId;
    }
    const task = list[taskId];
    if (!task) {
        return;
    }
    task.locale.data = {};
}

/**
 * --- 加载全新 locale（老 locale 的所有语言的缓存会被卸载） ---
 * @param taskId 要加载的任务 id
 * @param lang 语言名，如 sc
 * @param path 绝对或者相对 app 路径的地址
 */
export function setLocale(taskId: lCore.TCurrent, lang: string, path: string): Promise<boolean> {
    clearLocale(taskId);
    return loadLocale(taskId, lang, path);
}

/**
 * --- 设置本 task 的语言 name ---
 * @param current 当前任务 id
 * @param lang 语言名，如 sc
 */
export function setLocaleLang(current: lCore.TCurrent, lang: string): void {
    if (typeof current !== 'string') {
        current = current.taskId;
    }
    const task = list[current];
    if (!task) {
        return;
    }
    task.locale.lang = lang;
    lForm.refreshLocaleDirection(current);
}

/**
 * --- 清除 task 的语言设置 ---
 * @param current 当前任务 id
 */
export function clearLocaleLang(current: lCore.TCurrent): void {
    if (typeof current !== 'string') {
        current = current.taskId;
    }
    const task = list[current];
    if (!task) {
        return;
    }
    task.locale.lang = '';
    lForm.refreshLocaleDirection(current);
}

/**
 * --- 创建 timer ---
 * @param current 所属的 taskId
 * @param fun 执行函数
 * @param delay 延迟/间隔，毫秒
 * @param opt 选项, formId: 可省略，省略代表生命周期为当前整个任务，否则只是当前窗体，immediate: 立即执行，默认 false，count: 执行次数，0 为无限次，默认 0
 */
export function createTimer(
    current: lCore.TCurrent,
    fun: () => void | Promise<void>,
    delay: number,
    opt: ICreateTimerOptions = {}
): number {
    if (typeof current !== 'string') {
        current = current.taskId;
    }
    const formId = opt.formId;
    const task = list[current];
    if (!task) {
        return 0;
    }
    if (formId && !task.forms[formId]) {
        return 0;
    }
    /** --- 执行几次，0 代表无限次 --- */
    const count = opt.count ?? 0;
    /** --- 当前已经执行的次数 --- */
    let c: number = 0;
    // --- 是否立即执行 ---
    if (opt.immediate) {
        const r = fun();
        if (r instanceof Promise) {
            r.catch(() => {});
        }
        ++c;
        if (count > 0 && c === count) {
            return 0;
        }
    }
    let timer: number;
    const timerHandler = (): void => {
        ++c;
        if (formId && task.forms[formId] === undefined) {
            // --- form 已经没了 ---
            clearTimeout(timer);
            delete task.timers[timer];
            return;
        }
        const r = fun();
        if (r instanceof Promise) {
            r.catch(() => {});
        }
        if (count > 0 && c === count) {
            clearTimeout(timer);
            delete task.timers[timer];
            return;
        }
    };
    /** --- timer 对象 number --- */
    if (count === 1) {
        timer = window.setTimeout(timerHandler, delay);
    }
    else {
        timer = window.setInterval(timerHandler, delay);
    }
    task.timers[timer] = formId ?? '';
    return timer;
}

/**
 * --- 移除 timer ---
 * @param current 当前任务 id
 * @param timer ID
 */
export function removeTimer(current: lCore.TCurrent, timer: number): void {
    if (typeof current !== 'string') {
        current = current.taskId;
    }
    if (!list[current]) {
        return;
    }
    const formId = list[current].timers[timer];
    if (formId === undefined) {
        // --- undefined 代表 timer 不存在，为空代表不限定 form ---
        return;
    }
    // --- 放在这，防止一个 task 能结束 别的 task 的 timer ---
    clearTimeout(timer);
    delete list[current].timers[timer];
}

/**
 * --- 暂停一小段时间 ---
 * @param current 当前任务 id
 * @param fun 回调函数
 * @param delay 暂停时间
 */
export function sleep(current: lCore.TCurrent, fun: () => void | Promise<void>, delay: number): number {
    return createTimer(current, fun, delay, {
        'count': 1
    });
}

/** --- systemTaskInfo 原始参考对象 --- */
const systemTaskInfoOrigin: ISystemTaskInfo = {
    'taskId': '',
    'formId': '',
    'length': 0,
};

/**
 * --- 将任务注册为系统 task ---
 * @param taskId task id
 * @param formId task bar 的 form id
 */
export function setSystem(taskId: lCore.TCurrent, formId: string): boolean {
    if (typeof taskId !== 'string') {
        taskId = taskId.taskId;
    }
    const task = list[taskId];
    if (!task) {
        return false;
    }
    const f = task.forms[formId];
    if (!f || f.closed) {
        return false;
    }
    if (f.vroot.position === undefined) {
        lForm.notify({
            'title': 'Warning',
            'content': `Task id is "${taskId}" app is not an available task app, position not found.`,
            'type': 'warning'
        });
        return false;
    }
    if (systemTaskInfo.taskId && systemTaskInfo.taskId !== taskId) {
        lForm.notify({
            'title': 'Info',
            'content': 'More than 1 system-level task application is currently running.',
            'type': 'info'
        });
    }
    systemTaskInfo.taskId = taskId;
    systemTaskInfo.formId = formId;
    releaseSystemSize();
    systemSizeElement = f.vroot.$el;
    systemSizeTaskId = taskId;
    lDom.watchSizeMulti(taskId, f.vroot.$el, onSystemBarResize);
    lForm.simpleSystemTaskRoot.forms = {};
    refreshSystemPosition();
    return true;
}

/** --- 记录最近一次已应用的任务栏布局，避免 ResizeObserver 重复触发 screenResize --- */
let lastSystemLayout: {
    'taskId': string;
    'formId': string;
    'width': number;
    'height': number;
    'left': number;
    'top': number;
    'innerWidth': number;
    'innerHeight': number;
    'position': string;
    'mode': string;
    'margin': number;
} | null = null;

/** --- 任务栏自身尺寸变化回调，仅在实际尺寸、坐标或视口与上次定位不一致时重新排布 --- */
function onSystemBarResize(): void {
    const dock = lCore.config['task.mode'] === 'dock';
    const configuredMargin = Number(lCore.config['task.margin']);
    const margin = dock && Number.isFinite(configuredMargin) ?
        Math.max(0, Math.min(configuredMargin, Math.min(window.innerWidth, window.innerHeight) / 4)) : 0;
    const formControl = list[systemTaskInfo.taskId]?.forms[systemTaskInfo.formId]?.vroot?.$refs?.form;
    if (lastSystemLayout && systemSizeElement
        && lastSystemLayout.taskId === systemTaskInfo.taskId
        && lastSystemLayout.formId === systemTaskInfo.formId
        && lastSystemLayout.width === systemSizeElement.offsetWidth
        && lastSystemLayout.height === systemSizeElement.offsetHeight
        && lastSystemLayout.left === formControl?.leftData
        && lastSystemLayout.top === formControl?.topData
        && lastSystemLayout.innerWidth === window.innerWidth
        && lastSystemLayout.innerHeight === window.innerHeight
        && lastSystemLayout.position === lCore.config['task.position']
        && lastSystemLayout.mode === lCore.config['task.mode']
        && lastSystemLayout.margin === margin) {
        return;
    }
    refreshSystemPosition();
}

/**
 * --- 清除系统任务设定 ---
 * @param taskId 清除的 taskId
 */
export async function clearSystem(taskId: lCore.TCurrent): Promise<boolean> {
    if (typeof taskId !== 'string') {
        taskId = taskId.taskId;
    }
    if (systemTaskInfo.taskId !== taskId) {
        return false;
    }
    releaseSystemSize();
    systemTaskInfo.taskId = '';
    systemTaskInfo.formId = '';
    systemTaskInfo.length = 0;
    lCore.trigger('screenResize').catch(() => {});
    // --- 如果此时已经有最小化的窗体，那么他将永远“不见天日”，需要将他们传递给 simpletask ---
    const tasks = await getOriginList(sysId);
    // --- 等待期间若已有新系统任务栏接管，不再回写兜底栏 ---
    if (systemTaskInfo.taskId) {
        return true;
    }
    for (const taskId in tasks) {
        const forms = lForm.getList(taskId);
        for (const formId in forms) {
            const f = forms[formId];
            if (!f.stateMin) {
                continue;
            }
            lForm.simpleSystemTaskRoot.forms[formId] = {
                'title': f.title,
                'icon': f.icon
            };
        }
    }
    return true;
}

/**
 * --- 刷新系统任务的 form 的位置以及 length ---
 */
export function refreshSystemPosition(): void {
    const version = ++systemPositionVersion;
    if (systemTaskInfo.taskId) {
        const taskId = systemTaskInfo.taskId;
        const formId = systemTaskInfo.formId;
        const form = list[taskId]?.forms[formId];
        if (!form) {
            return;
        }
        const dock = lCore.config['task.mode'] === 'dock';
        const configuredMargin = Number(lCore.config['task.margin']);
        const margin = dock && Number.isFinite(configuredMargin) ?
            Math.max(0, Math.min(configuredMargin, Math.min(window.innerWidth, window.innerHeight) / 4)) : 0;
        // --- 更新 task bar 的位置 ---
        switch (lCore.config['task.position']) {
            case 'left':
            case 'right': {
                form.vroot.$refs.form.setPropData('width', 0);
                form.vroot.$refs.form.setPropData('height', dock ? 0 : window.innerHeight);
                break;
            }
            case 'top':
            case 'bottom': {
                form.vroot.$refs.form.setPropData('width', dock ? 0 : window.innerWidth);
                form.vroot.$refs.form.setPropData('height', 0);
                break;
            }
        }
        // --- 等待 Vue 应用尺寸参数；版本和实例校验阻止旧任务栏的延迟定位 ---
        clickgo.modules.vue.nextTick(() => {
            if ((version !== systemPositionVersion) || (systemTaskInfo.taskId !== taskId) ||
                (systemTaskInfo.formId !== formId) || (list[taskId]?.forms[formId] !== form)) {
                return;
            }
            const width = form.vroot.$el.offsetWidth;
            const height = form.vroot.$el.offsetHeight;
            let left = dock ? Math.max(0, (window.innerWidth - width) / 2) : 0;
            let top = dock ? Math.max(0, (window.innerHeight - height) / 2) : 0;
            switch (lCore.config['task.position']) {
                case 'left': {
                    systemTaskInfo.length = Math.min(window.innerWidth, width + margin);
                    left = margin;
                    break;
                }
                case 'right': {
                    systemTaskInfo.length = Math.min(window.innerWidth, width + margin);
                    left = Math.max(0, window.innerWidth - width - margin);
                    break;
                }
                case 'top': {
                    systemTaskInfo.length = Math.min(window.innerHeight, height + margin);
                    top = margin;
                    break;
                }
                case 'bottom': {
                    systemTaskInfo.length = Math.min(window.innerHeight, height + margin);
                    top = Math.max(0, window.innerHeight - height - margin);
                    break;
                }
            }
            lastSystemLayout = {
                'taskId': taskId,
                'formId': formId,
                'width': width,
                'height': height,
                'left': left,
                'top': top,
                'innerWidth': window.innerWidth,
                'innerHeight': window.innerHeight,
                'position': lCore.config['task.position'],
                'mode': lCore.config['task.mode'],
                'margin': margin,
            };
            form.vroot.$refs.form.setPropData('left', left);
            form.vroot.$refs.form.setPropData('top', top);
            lCore.trigger('screenResize').catch(() => {});
        }).catch(() => {});
    }
    else {
        lCore.trigger('screenResize').catch(() => {});
    }
}

/**
 * --- 释放旧任务栏的订阅及未完成定位 ---
 * @returns 无返回值
 */
function releaseSystemSize(): void {
    ++systemPositionVersion;
    lastSystemLayout = null;
    if (systemSizeElement) {
        lDom.unwatchSizeMulti(systemSizeTaskId, systemSizeElement, onSystemBarResize);
    }
    systemSizeElement = undefined;
    systemSizeTaskId = '';
}

// --- 需要初始化 ---

let inited = false;
export function init(): void {
    if (inited) {
        return;
    }
    inited = true;
    systemTaskInfo = clickgo.modules.vue.reactive({
        'taskId': '',
        'formId': '',
        'length': 0,
    });
    clickgo.modules.vue.watch(systemTaskInfo, function() {
        // --- 检测有没有缺少的 key ---
        for (const key in systemTaskInfoOrigin) {
            if ((systemTaskInfo as any)[key] !== undefined) {
                continue;
            }
            lForm.notify({
                'title': 'Warning',
                'content': 'There is a software that maliciously removed the system task info item.\nKey: ' + key,
                'type': 'warning',
            });
            (systemTaskInfo as any)[key] = (systemTaskInfoOrigin as any)[key] ?? 0;
        }
        // --- 有没有多余的或值有问题的 ---
        for (const key in systemTaskInfo) {
            if (!Object.keys(systemTaskInfoOrigin).includes(key)) {
                lForm.notify({
                    'title': 'Warning',
                    'content': 'There is a software that maliciously modifies the system task info item.\nKey: ' + key,
                    'type': 'warning',
                });
                delete (systemTaskInfo as any)[key];
                continue;
            }
            if (typeof (systemTaskInfo as any)[key] === typeof (systemTaskInfoOrigin as any)[key]) {
                continue;
            }
            lForm.notify({
                'title': 'Warning',
                'content': 'There is a software that maliciously modifies the system task info item.\nKey: ' + key,
                'type': 'warning'
            });
            (systemTaskInfo as any)[key] = (systemTaskInfoOrigin as any)[key];
        }
    }, {
        'deep': true
    });
}

/** --- 线程抽象类 --- */
export abstract class AbstractThread {

    /** --- 当前文件在包内的路径 --- */
    public get filename(): string {
        // --- pack 时系统自动在继承类中重写本函数 ---
        return '';
    }

    /** --- 系统会自动设置本项 --- */
    public taskId: string = '';

    /** --- 线程入口 --- */
    public abstract main(data: Record<string, any>): void | Promise<void>;

    /** --- 线程接收事件 --- */
    public onMessage(e: MessageEvent): void | Promise<void>;
    public onMessage(): void {
        return;
    }

    /** --- 线程结束事件 --- */
    public onEnded(): void | Promise<void>;
    public onEnded(): void {
        return;
    }

    /** --- 报错 --- */
    public onError(e: any): void | Promise<void>;
    public onError(): void {
        return;
    }

    /** --- 发送数据 --- */
    public send(data: Record<string, any>): void {
        self.postMessage(data);
    }

    /** --- 关闭线程 --- */
    public close(): void {
        self.postMessage({
            'cmd': 'cg-terminate',
        });
    }

}

/** --- 线程类对应的运行标识，供各任务分别去重 --- */
const threadClasses = new WeakMap<new () => AbstractThread, string>();
/** --- 新线程类的标识序号 --- */
let threadClassId = 0;

/**
 * --- 运行线程（同一个线程类只能运行一个） ---
 * 线程类在独立的 Worker 中执行，不能使用主线程中的外部变量或模块。
 * @param current 当前任务 id
 * @param cls 线程类
 * @param data 线程初始化数据
 */
export function runThread(
    current: lCore.TCurrent,
    cls: new () => AbstractThread,
    data?: Record<string, any>,
): IThread {
    if (typeof current !== 'string') {
        current = current.taskId;
    }
    /** --- 当前的 task 对象 --- */
    const t = getOrigin(current);
    if (!t) {
        const err = new Error('task.runThread: -1');
        lCore.trigger('error', '', '', err, err.message).catch(() => {});
        throw err;
    }
    let threadKey = threadClasses.get(cls);
    if (!threadKey) {
        threadKey = String(++threadClassId);
        threadClasses.set(cls, threadKey);
    }
    if (t.threads[threadKey]) {
        return t.threads[threadKey];
    }
    // --- Worker 使用独立的 AbstractThread，匿名类与打包后的具名类均替换其父类引用 ---
    const clsStr = cls.toString().replace(/^class(?:\s+\w+)?\s+extends\s+[^\{]+\{/, 'class extends AbstractThread {');
    const blob = new Blob([`const AbstractThread = ${AbstractThread.toString()};
const cgCustomThread = ${clsStr};
const threadCls = new cgCustomThread();
threadCls.taskId = '${t.id}';
self.onmessage = async function(e) {
    if (e.data.cmd === 'cg-init') {
        await threadCls.main(e.data.data);
        return;
    }
    if (e.data.cmd === 'cg-terminate') {
        await threadCls.onEnded();
        self.postMessage({
            'cmd': 'cg-terminate',
        });
        return;
    }
    threadCls.onMessage(e);
}
self.onerror = function(e) {
    threadCls.onError(e);
}
`], { 'type': 'application/javascript' });
    const burl = URL.createObjectURL(blob);
    /** --- 线程实体 --- */
    const worker = new Worker(burl);
    URL.revokeObjectURL(burl);
    worker.postMessage({
        'cmd': 'cg-init',
        'data': data ?? {},
    });
    const messages: Array<(ev: MessageEvent) => any | Promise<void>> = [];
    worker.onmessage = (e) => {
        if (e.data.cmd === 'cg-terminate') {
            // --- 有可能是内部主动 close ---
            worker.terminate();
            delete t.threads[threadKey];
            return;
        }
        for (const item of messages) {
            item(e);
        }
    };
    const rtn: IThread = {
        on: (name: 'message', handler: (e: MessageEvent) => any | Promise<void>): void => {
            if (name !== 'message') {
                return;
            }
            messages.push(handler);
        },
        off: (name: 'message', handler: (e: MessageEvent) => any | Promise<void>): void => {
            if (name !== 'message') {
                return;
            }
            const index = messages.indexOf(handler);
            if (index === -1) {
                return;
            }
            messages.splice(index, 1);
        },
        /** --- 发送数据 --- */
        send: (data: Record<string, any>) => {
            worker.postMessage(data);
        },
        /** --- 结束线程 --- */
        end: (): Promise<void> => {
            return new Promise<void>(resolve => {
                worker.postMessage({
                    'cmd': 'cg-terminate',
                });
                worker.onmessage = () => {
                    // --- 无论返回什么都结束 ---
                    resolve();
                    worker.terminate();
                    delete t.threads[threadKey];
                };
            });
        },
    };
    t.threads[threadKey] = rtn;
    return rtn;
}

// --- 类型 ---

export interface IThread {
    /** --- 绑定事件 --- */
    on: (name: 'message', handler: (e: MessageEvent) => any | Promise<void>) => void;
    /** --- 移除事件 --- */
    off: (name: 'message', handler: (e: MessageEvent) => any | Promise<void>) => void;
    /** --- 发送数据 --- */
    send: (data: Record<string, any>) => void;
    /** --- 结束线程 --- */
    end: () => Promise<void>;
}

/** --- 运行中的任务对象 --- */
export interface ITask {
    /** --- 已开始退出；框架释放异步资源期间拒绝新命令 --- */
    'ending'?: boolean;
    'id': string;
    /** --- 启动时确定的固定 App ID，与运行实例 ID 和加载路径无关 --- */
    readonly 'appId'?: string;
    'app': lCore.IApp;
    'class': lCore.AbstractApp;
    'customTheme': boolean;
    'locale': {
        'lang': string;
        'data': Record<string, Record<string, string>>;
    };
    /** --- 当前 app 自己的完整路径，如 /x/xx.cga，或 /x/x，末尾不含 / --- */
    'path': string;
    /** --- 当前 app 运行路径，末尾不含 / --- */
    'current': string;

    /** --- 窗体对象列表 --- */
    'forms': Record<string, lForm.IForm>;
    /** --- 已解析的控件处理后的对象，任务启动时解析，窗体创建时部分复用 --- */
    'controls': Record<string, {
        'layout': string;

        'files': Record<string, Blob | string>;
        /** --- 控件对象配置文件 --- */
        'config': lControl.IControlConfig;

        'props': Record<string, any>;
        'emits': Record<string, any>;
        'data': Record<string, any>;
        'access': Record<string, any>;
        'methods': Record<string, any>;
        'computed': Record<string, any>;
    }>;
    /** --- 任务中的 timer 列表 --- */
    'timers': Record<string, string>;
    /** --- 文件名 -> thread 控制对象 --- */
    'threads': Record<string, IThread>;
}

export interface IRuntime {
    'dialogFormIds': string[];
    /** --- 正在异步创建 dialog 的数量，用于防止快速重复调用产生多个 dialog --- */
    'dialogCreating': number;
    'permissions': string[];
    'index': number;
}

/** --- 系统任务信息 --- */
export interface ISystemTaskInfo {
    'taskId': string;
    'formId': string;
    'length': number;
}

export interface ITaskRunOptions {
    'icon'?: string;
    /** --- 初始化进度回调 --- */
    'initProgress'?: (loaded: number, total: number, type: EIPTYPE, msg: string) => void | Promise<void>;
    /** --- 加载进度回调（根据 type 分为不同阶段） --- */
    'progress'?: (loaded: number, total: number, type: 'app' | 'control', path: string) => void | Promise<void>;
    /** --- 返回总加载进度百分比（0 - 1） --- */
    'perProgress'?: (per: number) => void | Promise<void>;
    /** --- 显示 notify 窗口 --- */
    'notify'?: boolean;
    /** --- 直接赋予此任务相应权限，有 "root" 权限的应用才能设置 --- */
    'permissions'?: string[];
    /** --- 如果是网络加载 cga，则网址后面会附带，如 ?123 --- */
    'after'?: string;
    /** --- 给 task 传值 --- */
    'data'?: Record<string, any>;
    /** --- 启动后自动通过 onOpenFiles 投递的完整 ClickGo 标准路径列表（需 sysId 或 root 权限） --- */
    'openFiles'?: string[];
    /** --- openFiles 请求来源，默认 host --- */
    'openFilesSource'?: lHost.TOpenFilesSource;
    /** --- 自动授予目标任务的单文件权限，默认 w（可编辑保存），只读场景传 r --- */
    'openFilesAccess'?: 'r' | 'w';
    /** --- 执行文件的基路径，一般在传入 APP 包时使用，以 .cga 结尾 --- */
    'path'?: string;
}

export interface ICreateTimerOptions {
    'formId'?: string;

    'immediate'?: boolean;
    'count'?: number;
}

/** --- Task 及其应用包的简略信息，通常在 list 当中 --- */
export interface ITaskInfo {
    /** --- 任务 ID --- */
    'id': string;
    /** --- 应用名 --- */
    'name': string;
    /** --- 发行版本 --- */
    'ver': number;
    /** --- 发行版本字符串 --- */
    'version': string;
    /** --- 作者 --- */
    'author': string;
    'locale': string;
    'customTheme': boolean;
    'formCount': number;
    'icon': string;
    'path': string;
    'current': string;
}
