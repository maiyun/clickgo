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
import * as lZip from './zip';
import * as lTool from './tool';
import * as lTask from './task';
import * as lDom from './dom';
import * as lFs from './fs';
import * as lHost from './host';
import * as lCore from './core';
import * as lForm from './form';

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

/** --- 当前全局主题 --- */
export let global: ITheme | null = null;

/** --- 主题任务前缀占位符 --- */
const taskIdPlaceholder = '__CLICKGO_THEME_TASK_ID__';

/** --- 主题对象对应的预处理样式 --- */
const styleCache = new WeakMap<ITheme, Promise<string | false>>();

/** --- 处于 system 模式的任务主题目标，用于独立宿主在运行中自动跟随 dom.is.dark 切换 --- */
const systemModeTargets = new Map<string, IThemeModeTargets>();
let darkListenerBound = false;

function ensureDarkListener(): void {
    if (darkListenerBound || typeof lDom.onDarkChange !== 'function') {
        return;
    }
    darkListenerBound = true;
    if (typeof lHost.onTaskRelease === 'function') {
        lHost.onTaskRelease((taskId) => {
            systemModeTargets.delete(taskId);
        });
    }
    lDom.onDarkChange(() => {
        for (const [taskId, targets] of Array.from(systemModeTargets.entries())) {
            const task = taskId === sysId ? true : lTask.getOrigin(taskId);
            if (!task || (typeof task === 'object' && task.ending)) {
                systemModeTargets.delete(taskId);
                continue;
            }
            if (lHost.getThemePolicy() === 'task-only' && taskId !== sysId) {
                continue;
            }
            applyMode(taskId, 'system', targets).catch(() => {});
        }
    });
}

/**
 * --- 任务结束时清理其自动跟随系统亮暗色的主题绑定（框架内部调用） ---
 * @param taskId 已结束的任务 ID
 * @internal
 */
export function releaseTaskTheme(taskId: string): void {
    systemModeTargets.delete(taskId);
}

/**
 * --- 预处理主题样式，任务 ID 在实际加载时再替换 ---
 * @param theme 主题对象
 * @returns 带任务 ID 占位符的样式
 */
async function prepareStyle(theme: ITheme): Promise<string | false> {
    const cached = styleCache.get(theme);
    if (cached) {
        return cached;
    }
    const preparing = (async (): Promise<string | false> => {
        const style = theme.files[theme.config.style + '.css'];
        if (typeof style !== 'string') {
            return false;
        }
        const scoped = lTool.stylePrepend(style, `cg-theme-task${taskIdPlaceholder}-`).style;
        return lTool.styleUrl2DataUrl(theme.config.style, scoped, theme.files);
    })();
    styleCache.set(theme, preparing);
    return preparing;
}

/**
 * --- cgt 文件 blob 转 IThemePkg 对象，会自动创建 object url，请注意释放 ---
 * @param blob blob 对象
 */
export async function read(blob: Blob): Promise<ITheme | false> {
    const z = await lZip.get(blob);
    if (!z) {
        return false;
    }
    const configContent = await z.getContent('config.json');
    if (!configContent) {
        return false;
    }
    const config: IThemeConfig = JSON.parse(configContent);
    const files: Record<string, Blob | string> = {};
    // --- 读取包文件 ---
    const list = z.readDir('/', {
        'hasChildren': true
    });
    for (const file of list) {
        const mime = lTool.getMimeByPath(file.name);
        if (['txt', 'json', 'js', 'css', 'xml', 'html'].includes(mime.ext)) {
            const fab = await z.getContent(file.path + file.name, 'string');
            if (!fab) {
                continue;
            }
            files[file.path + file.name] = fab.replace(/^\ufeff/, '');
        }
        else {
            const fab = await z.getContent(file.path + file.name, 'arraybuffer');
            if (!fab) {
                continue;
            }
            files[file.path + file.name] = new Blob([fab], {
                'type': mime.mime
            });
        }
    }
    return {
        'type': 'theme',
        'config': config,
        'files': files
    };
}

/**
 * --- 加载 theme 给任务 ---
 * @param taskId 要给某任务 ID 加载主题
 * @param theme ITheme 对象，undefined 代表加载全局的默认主题
 */
export async function load(taskId: lCore.TCurrent, theme?: ITheme): Promise<boolean> {
    if (typeof taskId !== 'string') {
        taskId = taskId.taskId;
    }
    const t = lTask.getOrigin(taskId);
    if (!t) {
        return false;
    }
    /** --- 是否加载全局的主题到本任务 --- */
    const isGlobal = theme ? false : true;
    // --- 如果当前是自定，来设置的是全局，则不修改 ---
    if (t.customTheme && isGlobal) {
        return true;
    }
    if (!theme) {
        // --- 等同于 if (isGlobal) { ---
        // --- 设置系统主题 ---
        if (!global) {
            // --- 但系统主题不存在，也算设置成功了 ---
            return true;
        }
        // --- 当前任务非自定，可以设置为系统主题 ---
        theme = global;
    }
    const preparedStyle = await prepareStyle(theme);
    if (!preparedStyle) {
        return false;
    }
    let style = preparedStyle.replaceAll(taskIdPlaceholder, taskId);
    // --- 替换 [CGTMP-GLOBAL] ---
    style = style.replace(/\[CGTMP-GLOBAL\] +::selection/g, `#cg-form-list > [data-task-id="${taskId}"] ::selection, #cg-pop-list > [data-task-id="${taskId}"] ::selection`);
    style = style.replace(/\[CGTMP-GLOBAL\]/g, `#cg-form-list > [data-task-id="${taskId}"], #cg-pop-list > [data-task-id="${taskId}"]`);
    if (!t.customTheme) {
        // --- 如果当前 task 不是自定主题 ---
        if (!isGlobal) {
            // --- 但当前设置为自定，则任务标识设置为自定 ---
            t.customTheme = true;
        }
        // --- 只要 task 之前是全局主题，本次就要清除原主题所有内容 ---
        lDom.removeStyle(taskId, 'theme');
    }
    lDom.pushStyle(taskId, style, 'theme', theme.config.name);
    return true;
}

/**
 * --- 移除当前 task 的 theme（只能移除自定的） ---
 * @param taskId 任务 ID
 * @param name 要移除的主题
 */
export async function remove(taskId: lCore.TCurrent, name: string): Promise<void> {
    if (typeof taskId !== 'string') {
        taskId = taskId.taskId;
    }
    const t = lTask.getOrigin(taskId);
    if (!t) {
        return;
    }
    if (!t.customTheme) {
        // --- 当前是系统主题，无权限移除 ---
        return;
    }
    lDom.removeStyle(taskId, 'theme', name);
    // --- 判断是否所有自定主题都被移除干净 ---
    if (lDom.getStyleCount(taskId, 'theme') === 0) {
        // --- 全部干净了，切换为系统主题 ---
        t.customTheme = false;
        if (global) {
            await load(taskId);
        }
    }
}

/**
 * --- 清除一个 task 中所有加载的 theme（只能清除自定） ---
 * @param taskId 要清除的任务 id
 */
export async function clear(taskId: lCore.TCurrent): Promise<void> {
    if (typeof taskId !== 'string') {
        taskId = taskId.taskId;
    }
    const t = lTask.getOrigin(taskId);
    if (!t) {
        return;
    }
    // --- 当前自定才可清除 ---
    if (!t.customTheme) {
        // --- 当前是系统，则不许清除 ---
        return;
    }
    lDom.removeStyle(taskId, 'theme');
    t.customTheme = false;
    if (global) {
        await load(taskId);
    }
}

/**
 * --- 将 cgt 主题设置到全局所有任务；多任务桌面宿主（task-only）下普通任务调用自动降级为仅对本任务生效 ---
 * @param theme 主题对象或主题路径（不带 .cgt）
 * @param current 如果要读包内对象或由任务调用，则传入当前任务
 */
export async function setGlobal(theme: ITheme | string, current: lCore.TCurrent | null = null): Promise<number> {
    if (typeof theme === 'string') {
        // --- 是个路径 ---
        const f = await lFs.getContent(current, theme + '.cgt');
        if (!f) {
            return 0;
        }
        if (typeof f === 'string') {
            return -1;
        }
        const t = await read(f);
        if (!t) {
            return -2;
        }
        theme = t;
    }
    const callerId = current ? (typeof current === 'string' ? current : current.taskId) : '';
    if (lHost.getThemePolicy() === 'task-only' && callerId !== sysId) {
        if (!callerId) {
            return 0;
        }
        return (await replaceTaskTheme(callerId, theme)) ? 1 : 0;
    }
    if (callerId && callerId !== sysId) {
        const callerTask = lTask.getOrigin(callerId);
        if (callerTask?.customTheme) {
            // --- 若此前在 task-only 阶段设置过自定义主题，回退到 global 后先清本任务覆盖再应用全局 ---
            lDom.removeStyle(callerId, 'theme');
            callerTask.customTheme = false;
        }
    }
    global = theme;
    const tlist = await lTask.getOriginList(sysId);
    await Promise.all(Object.keys(tlist).map(taskId => load(taskId)));
    return 1;
}

/**
 * --- 按系统/亮色/暗色语义应用主题，自动适配独占宿主与 WebOS 多应用宿主 ---
 * @param current 当前任务或窗体
 * @param mode 主题模式：system（跟随系统）、light 或 dark
 * @param themes 应用在亮/暗模式下的目标主题对象或路径（不带 .cgt）；传 null 表示默认无主题包基础皮肤
 * @returns 1 成功，0 路径未找到或无效，-1 文件内容无效，-2 解析失败
 */
export async function applyMode(
    current: lCore.TCurrent,
    mode: TThemeMode,
    themes: IThemeModeTargets = {}
): Promise<number> {
    const callerId = typeof current === 'string' ? current : current.taskId;
    if (!callerId) {
        return 0;
    }
    if (mode === 'system') {
        systemModeTargets.set(callerId, { ...themes });
        ensureDarkListener();
    }
    else {
        systemModeTargets.delete(callerId);
    }
    if (lHost.getThemePolicy() === 'task-only' && callerId !== sysId) {
        if (mode === 'system') {
            // --- 多应用宿主下跟随系统即无条件继承宿主当前主题（含无 .cgt 的默认基础皮肤） ---
            await clear(callerId);
            return 1;
        }
        const target = mode === 'dark' ? themes.dark : themes.light;
        if (target === null || target === undefined) {
            const task = lTask.getOrigin(callerId);
            if (!task) {
                return 0;
            }
            lDom.removeStyle(callerId, 'theme');
            task.customTheme = true;
            return 1;
        }
        return setGlobal(target, callerId);
    }
    const dark = mode === 'dark' || (mode === 'system' && Boolean(lDom.is?.dark));
    const target = dark ? themes.dark : themes.light;
    if (target === null || target === undefined) {
        await clearGlobal(current);
        return 1;
    }
    return setGlobal(target, current);
}

/**
 * --- 清除全局主题；多任务桌面宿主（task-only）下仅允许系统级调用 ---
 * @param current 可选调用方；task-only 模式下非 sysId 调用自动降级为清除本任务自定主题
 */
export async function clearGlobal(current: lCore.TCurrent | null = null): Promise<void> {
    const callerId = current ? (typeof current === 'string' ? current : current.taskId) : '';
    if (lHost.getThemePolicy() === 'task-only' && callerId !== sysId) {
        if (callerId) {
            await clear(callerId);
        }
        return;
    }
    if (callerId && callerId !== sysId) {
        const callerTask = lTask.getOrigin(callerId);
        if (callerTask?.customTheme) {
            lDom.removeStyle(callerId, 'theme');
            callerTask.customTheme = false;
        }
    }
    if (!global) {
        return;
    }
    global = null;
    const tlist = await lTask.getOriginList(sysId);
    for (const taskId in tlist) {
        const t = tlist[taskId];
        if (t.customTheme) {
            continue;
        }
        lDom.removeStyle(t.id, 'theme');
    }
}

/**
 * --- 设置主色；独占宿主下作用于全局，多任务桌面宿主（task-only）下普通任务调用仅作用于本任务 ---
 * @param color 如 oklch(.7 .2 43)，留空为还原
 * @param hue 主色的 hue 值，留空为还原
 * @param current 可选调用任务，供 task-only 宿主隔离作用域
 */
export function setMain(color?: string, hue?: number, current: lCore.TCurrent | null = null): void {
    const callerId = current ? (typeof current === 'string' ? current : current.taskId) : '';
    if (lHost.getThemePolicy() === 'task-only' && callerId !== sysId) {
        if (!callerId || typeof document === 'undefined') {
            return;
        }
        const styleRoot = document.getElementById(`cg-style-task${callerId}`);
        if (!styleRoot) {
            return;
        }
        styleRoot.querySelector('style[data-cg-main]')?.remove();
        const rules: string[] = [];
        if (color) {
            rules.push(`--main:${color};`);
        }
        if (hue) {
            rules.push(`--main-hue:${hue.toString()};`);
        }
        if (rules.length > 0) {
            const el = document.createElement('style');
            el.dataset.cgMain = '1';
            el.textContent = `#cg-form-list > [data-task-id="${callerId}"], #cg-pop-list > [data-task-id="${callerId}"]{${rules.join('')}}`;
            styleRoot.appendChild(el);
        }
        return;
    }
    if (callerId && callerId !== sysId && typeof document !== 'undefined') {
        // --- 若此前在 task-only 阶段写过任务级主色样式，切回 global 后同步移除以免高优先级遮蔽 ---
        document.getElementById(`cg-style-task${callerId}`)?.querySelector('style[data-cg-main]')?.remove();
    }
    if (color) {
        lForm.elements.wrap.style.setProperty('--main', color);
    }
    else {
        lForm.elements.wrap.style.removeProperty('--main');
    }
    if (hue) {
        lForm.elements.wrap.style.setProperty('--main-hue', hue.toString());
    }
    else {
        lForm.elements.wrap.style.removeProperty('--main-hue');
    }
}

/**
 * --- 在任务作用域内原子替换自定义主题，先编译成功再清除旧样式，避免反复切换叠加 ---
 * @param taskId 目标任务 ID
 * @param theme 已解析的主题对象
 * @returns 是否替换成功
 */
async function replaceTaskTheme(taskId: string, theme: ITheme): Promise<boolean> {
    const t = lTask.getOrigin(taskId);
    if (!t) {
        return false;
    }
    const preparedStyle = await prepareStyle(theme);
    if (!preparedStyle) {
        return false;
    }
    let style = preparedStyle.replaceAll(taskIdPlaceholder, taskId);
    style = style.replace(/\[CGTMP-GLOBAL\] +::selection/g, `#cg-form-list > [data-task-id="${taskId}"] ::selection, #cg-pop-list > [data-task-id="${taskId}"] ::selection`);
    style = style.replace(/\[CGTMP-GLOBAL\]/g, `#cg-form-list > [data-task-id="${taskId}"], #cg-pop-list > [data-task-id="${taskId}"]`);
    lDom.removeStyle(taskId, 'theme');
    t.customTheme = true;
    lDom.pushStyle(taskId, style, 'theme', theme.config.name);
    return true;
}

// --- 类型 ---

/** --- 应用主题偏好模式 --- */
export type TThemeMode = 'system' | 'light' | 'dark';

/** --- 亮/暗模式对应的目标主题（传 null 表示默认无主题包基础皮肤） --- */
export interface IThemeModeTargets {
    'light'?: ITheme | string | null;
    'dark'?: ITheme | string | null;
}

/** --- 主题对象 --- */
export interface ITheme {
    'type': 'theme';
    /** --- 主题对象配置文件 --- */
    'config': IThemeConfig;
    /** --- 所有已加载的文件内容 --- */
    'files': Record<string, Blob | string>;
}

/** --- 主题文件包的 config --- */
export interface IThemeConfig {
    'name': string;
    'ver': number;
    'version': string;
    'author': string;

    /** --- 不带扩展名，系统会在末尾添加 .css --- */
    'style': string;

    /** --- 将要加载的文件 --- */
    'files': string[];
}
