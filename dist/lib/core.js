import * as clickgo from '../clickgo';
import * as lFs from './fs';
import * as lForm from './form';
import { getActivePanelRoots } from './form/window';
import * as lSound from './sound';
import * as lTask from './task';
import * as lTool from './tool';
import { createPackage } from './core/package.js';
/** --- 系统级 ID --- */
let sysId = '';
/**
 * --- 初始化系统级 ID，仅能设置一次 ---
 * @param id 系统级 ID
 */
export function initSysId(id) {
    if (sysId) {
        return;
    }
    sysId = id;
}
/** --- Config 原始参考对象 --- */
const configOrigin = {
    'locale': 'en',
    'task.position': 'bottom',
    'task.mode': 'bar',
    'task.margin': 8,
    'task.pin': {},
    'desktop.icon.storage': true,
    'desktop.icon.recycler': true,
    'desktop.wallpaper': null,
    'desktop.path': null,
    'launcher.list': [],
    'sound.volume': lSound.DEFAULT_VOLUME,
};
/** --- Config 配置对象 --- */
export let config;
/** --- App 抽象类 --- */
export class AbstractApp {
    onNativeLaunch() {
        return;
    }
    onOpenFiles() {
        return;
    }
    onAuthChanged() {
        return;
    }
    onHostServiceEvent() {
        return;
    }
    /** --- 当前 js 文件在包内的完整路径 --- */
    filename = '';
    /** --- 系统会自动设置本项 --- */
    taskId = '';
    /**
     * --- 以某个窗体进行正式启动这个 app（入口 form），不启动则任务也启动失败 ---
     * @param form 窗体对象
     */
    async run(form) {
        await form.show();
    }
    onError() {
        return;
    }
    onActiveChanged() {
        return;
    }
    onScreenResize() {
        return;
    }
    onConfigChanged() {
        return;
    }
    onFormCreated() {
        return;
    }
    onFormRemoved() {
        return;
    }
    onFormTitleChanged() {
        return;
    }
    onFormIconChanged() {
        return;
    }
    onFormStateMinChanged() {
        return;
    }
    onFormStateMaxChanged() {
        return;
    }
    onFormShowChanged() {
        return;
    }
    onFormFocused() {
        return;
    }
    onFormBlurred() {
        return;
    }
    onFormFlash() {
        return;
    }
    onFormShowInSystemTaskChange() {
        return;
    }
    onFormHashChange() {
        return;
    }
    onTrayCreated() {
        return;
    }
    onTrayChanged() {
        return;
    }
    onTrayRemoved() {
        return;
    }
    onTrayClick() {
        return;
    }
    onTrayMenuClick() {
        return;
    }
    onTaskStarted() {
        return;
    }
    onTaskEnded() {
        return;
    }
    onWebMcpStatusChanged() {
        return;
    }
    onLauncherShowChanged() {
        return;
    }
    onLauncherFolderNameChanged() {
        return;
    }
    onHashChanged() {
        return;
    }
    onKeydown() {
        return;
    }
    onKeyup() {
        return;
    }
}
/** --- boot 类 --- */
let boot;
export function setBoot(b) {
    if (boot) {
        return;
    }
    b.setSysId(sysId);
    boot = b;
}
/** --- 系统要处理的全局响应事件 --- */
const globalEvents = {
    screenResize: function () {
        lForm.refreshMaxPosition();
        lForm.refreshNotifyPosition();
    },
    formRemoved: function (taskId, formId) {
        if (!lForm.simpleSystemTaskRoot.forms[formId]) {
            return;
        }
        delete lForm.simpleSystemTaskRoot.forms[formId];
    },
    formTitleChanged: function (taskId, formId, title) {
        if (!lForm.simpleSystemTaskRoot.forms[formId]) {
            return;
        }
        lForm.simpleSystemTaskRoot.forms[formId].title = title;
    },
    formIconChanged: function (taskId, formId, icon) {
        if (!lForm.simpleSystemTaskRoot.forms[formId]) {
            return;
        }
        lForm.simpleSystemTaskRoot.forms[formId].icon = icon;
    },
    formStateMinChanged: function (taskId, formId, state) {
        if (lTask.systemTaskInfo.taskId) {
            return;
        }
        if (state) {
            const item = lForm.get(formId);
            if (!item) {
                return;
            }
            lForm.simpleSystemTaskRoot.forms[formId] = {
                'title': item.title,
                'icon': item.icon
            };
        }
        else {
            if (!lForm.simpleSystemTaskRoot.forms[formId]) {
                return;
            }
            delete lForm.simpleSystemTaskRoot.forms[formId];
        }
    }
};
/**
 * --- 主动触发系统级事件，用 this.trigger 替代 ---
 */
export async function trigger(name, taskId = '', formId = '', param1 = '', param2 = '', param3 = true) {
    const taskList = await lTask.getOriginList(sysId);
    const eventName = 'on' + name[0].toUpperCase() + name.slice(1);
    switch (name) {
        case 'nativeLaunch':
        case 'openFiles': {
            // --- 系统入口才可分发，不能由普通 App 伪造宿主文件请求 ---
            if (taskId !== sysId || !formId || typeof formId !== 'object') {
                return;
            }
            const payload = formId;
            /**
             * --- 各接收方取得独立副本，监听异常不阻止其他层级 ---
             * @param receiver 宿主 Boot、授权 App 或已挂载 Form
             * @param receiverTaskId 接收方任务 ID，Boot 为空
             * @param receiverFormId Form ID，其余为空
             * @returns 无
             */
            const notify = (receiver, receiverTaskId, receiverFormId) => {
                if (!receiver) {
                    return;
                }
                const report = (error) => {
                    void trigger('error', receiverTaskId, receiverFormId, error instanceof Error ? error : new Error(String(error)), eventName).catch(() => { });
                };
                try {
                    if (name === 'nativeLaunch') {
                        const event = payload;
                        Promise.resolve(receiver.onNativeLaunch?.({ ...event, 'args': [...event.args] })).catch(report);
                    }
                    else {
                        const event = payload;
                        Promise.resolve(receiver.onOpenFiles?.([...event.paths], { ...event.info })).catch(report);
                    }
                }
                catch (error) {
                    report(error);
                }
            };
            const targetTaskId = name === 'openFiles'
                ? payload.targetTaskId
                : undefined;
            if (!targetTaskId) {
                notify(boot, '', '');
            }
            for (const tid in taskList) {
                const task = taskList[tid];
                if (task.ending) {
                    continue;
                }
                if (targetTaskId) {
                    if (tid !== targetTaskId) {
                        continue;
                    }
                }
                else if (!lTask.getRuntime(sysId, tid)?.permissions.includes('root')) {
                    continue;
                }
                notify(task.class, tid, '');
                for (const fid in task.forms) {
                    const form = task.forms[fid];
                    if (!task.ending && !form.closed) {
                        notify(form.vroot, tid, fid);
                    }
                }
            }
            break;
        }
        case 'authChanged': {
            if (taskId !== sysId || !formId || typeof formId !== 'object') {
                return;
            }
            const rawSession = formId;
            const cloneSession = () => ({
                ...rawSession,
                ...(rawSession.extra ? { 'extra': lTool.clone(rawSession.extra) } : {}),
            });
            const notify = (receiver, receiverTaskId, receiverFormId) => {
                if (!receiver?.onAuthChanged) {
                    return;
                }
                const report = (error) => {
                    void trigger('error', receiverTaskId, receiverFormId, error instanceof Error ? error : new Error(String(error)), eventName).catch(() => { });
                };
                try {
                    Promise.resolve(receiver.onAuthChanged(cloneSession())).catch(report);
                }
                catch (error) {
                    report(error);
                }
            };
            notify(boot, '', '');
            for (const tid in taskList) {
                const task = taskList[tid];
                if (task.ending) {
                    continue;
                }
                notify(task.class, tid, '');
                for (const fid in task.forms) {
                    const form = task.forms[fid];
                    if (!task.ending && !form.closed) {
                        notify(form.vroot, tid, fid);
                    }
                }
            }
            break;
        }
        case 'hostServiceEvent': {
            if (taskId !== sysId || !formId || typeof formId !== 'object') {
                return;
            }
            const payload = formId;
            const notify = (receiver, receiverTaskId, receiverFormId) => {
                if (!receiver?.onHostServiceEvent) {
                    return;
                }
                const report = (error) => {
                    void trigger('error', receiverTaskId, receiverFormId, error instanceof Error ? error : new Error(String(error)), eventName).catch(() => { });
                };
                try {
                    const clonedData = payload.data === undefined ? undefined : lTool.clone(payload.data);
                    Promise.resolve(receiver.onHostServiceEvent(payload.service, payload.event, clonedData)).catch(report);
                }
                catch (error) {
                    report(error);
                }
            };
            if (!payload.targetTaskId) {
                notify(boot, '', '');
            }
            for (const tid in taskList) {
                const task = taskList[tid];
                if (task.ending) {
                    continue;
                }
                if (payload.targetTaskId && tid !== payload.targetTaskId) {
                    continue;
                }
                notify(task.class, tid, '');
                for (const fid in task.forms) {
                    const form = task.forms[fid];
                    if (!task.ending && !form.closed) {
                        notify(form.vroot, tid, fid);
                    }
                }
            }
            break;
        }
        case 'error': {
            // --- boot 是抽象类，具体实现的方法是动态的 ---
            boot?.[eventName](taskId, formId, param1, param2);
            for (const tid in taskList) {
                const t = taskList[tid];
                const rt = lTask.getRuntime(sysId, tid);
                if (!taskId || (taskId === tid) || rt?.permissions.includes('root')) {
                    // --- 动态调用 app 实例的方法 ---
                    t.class?.[eventName](taskId, formId, param1, param2);
                    for (const fid in t.forms) {
                        t.forms[fid].vroot[eventName]?.(taskId, formId, param1, param2);
                    }
                }
            }
            break;
        }
        case 'screenResize': {
            globalEvents.screenResize();
            // --- boot 是抽象类，具体实现的方法是动态的 ---
            boot?.[eventName]();
            for (const tid in taskList) {
                const t = taskList[tid];
                // --- 动态调用 app 实例的方法 ---
                t.class?.[eventName]();
                for (const fid in t.forms) {
                    t.forms[fid].vroot[eventName]?.();
                }
            }
            break;
        }
        case 'configChanged': {
            // --- boot 是抽象类，具体实现的方法是动态的 ---
            boot?.[eventName]();
            for (const tid in taskList) {
                const t = taskList[tid];
                // --- 动态调用 app 实例的方法 ---
                t.class?.[eventName](taskId, formId);
                for (const fid in t.forms) {
                    t.forms[fid].vroot[eventName]?.(taskId, formId);
                }
            }
            break;
        }
        case 'formCreated':
        case 'formRemoved': {
            globalEvents[name]?.(taskId, formId, param1, param2, param3);
            boot?.[eventName](taskId, formId, param1, param2, param3);
            for (const tid in taskList) {
                const t = taskList[tid];
                const rt = lTask.getRuntime(sysId, tid);
                if ((taskId === tid) || rt?.permissions.includes('root')) {
                    t.class?.[eventName](taskId, formId, param1, param2, param3);
                    for (const fid in t.forms) {
                        t.forms[fid].vroot[eventName]?.(taskId, formId, param1, param2, param3);
                    }
                }
            }
            break;
        }
        case 'formTitleChanged':
        case 'formIconChanged': {
            globalEvents[name]?.(taskId, formId, param1);
            boot?.[eventName](taskId, formId, param1);
            for (const tid in taskList) {
                const t = taskList[tid];
                const rt = lTask.getRuntime(sysId, tid);
                if ((taskId === tid) || rt?.permissions.includes('root')) {
                    t.class?.[eventName](taskId, formId, param1);
                    for (const fid in t.forms) {
                        t.forms[fid].vroot[eventName]?.(taskId, formId, param1);
                    }
                }
            }
            break;
        }
        case 'formStateMinChanged':
        case 'formStateMaxChanged':
        case 'formShowChanged': {
            globalEvents[name]?.(taskId, formId, param1);
            boot?.[eventName](taskId, formId, param1);
            for (const tid in taskList) {
                const t = taskList[tid];
                const rt = lTask.getRuntime(sysId, tid);
                if ((taskId === tid) || rt?.permissions.includes('root')) {
                    t.class?.[eventName](taskId, formId, param1);
                    for (const fid in t.forms) {
                        t.forms[fid].vroot[eventName]?.(taskId, formId, param1);
                    }
                }
            }
            break;
        }
        case 'formFocused':
        case 'formBlurred':
        case 'formFlash': {
            globalEvents[name]?.(taskId, formId);
            boot?.[eventName](taskId, formId);
            for (const tid in taskList) {
                const t = taskList[tid];
                const rt = lTask.getRuntime(sysId, tid);
                if ((taskId === tid) || rt?.permissions.includes('root')) {
                    t.class?.[eventName](taskId, formId);
                    for (const fid in t.forms) {
                        t.forms[fid].vroot[eventName]?.(taskId, formId);
                    }
                }
            }
            break;
        }
        case 'formShowInSystemTaskChange': {
            globalEvents[name]?.(taskId, formId, param1);
            boot?.[eventName](taskId, formId, param1);
            for (const tid in taskList) {
                const t = taskList[tid];
                const rt = lTask.getRuntime(sysId, tid);
                if ((taskId === tid) || rt?.permissions.includes('root')) {
                    t.class?.[eventName](taskId, formId, param1);
                    for (const fid in t.forms) {
                        t.forms[fid].vroot[eventName]?.(taskId, formId, param1);
                    }
                }
            }
            break;
        }
        case 'formHashChange': {
            globalEvents[name]?.(taskId, formId, param1, param2);
            boot?.[eventName](taskId, formId, param1, param2);
            for (const tid in taskList) {
                const t = taskList[tid];
                const rt = lTask.getRuntime(sysId, tid);
                if ((taskId === tid) || rt?.permissions.includes('root')) {
                    t.class?.[eventName](taskId, formId, param1, param2);
                    for (const fid in t.forms) {
                        t.forms[fid].vroot[eventName]?.(taskId, formId, param1, param2);
                    }
                }
            }
            break;
        }
        case 'trayCreated':
        case 'trayChanged':
        case 'trayRemoved': {
            const observer = boot;
            observer?.[eventName]?.(taskId, formId);
            for (const tid in taskList) {
                const t = taskList[tid];
                const rt = lTask.getRuntime(sysId, tid);
                if ((taskId !== tid) && (lTask.systemTaskInfo.taskId !== tid) && !rt?.permissions.includes('root')) {
                    continue;
                }
                try {
                    const app = t.class;
                    await app?.[eventName]?.(taskId, formId);
                    for (const fid in t.forms) {
                        await t.forms[fid].vroot[eventName]?.(taskId, formId);
                    }
                }
                catch (error) {
                    trigger('error', tid, '', error instanceof Error ? error : new Error(String(error)), eventName).catch(() => { });
                }
            }
            break;
        }
        case 'taskStarted':
        case 'taskEnded': {
            globalEvents[name]?.(taskId, formId);
            boot?.[eventName](taskId, formId);
            for (const tid in taskList) {
                const t = taskList[tid];
                const rt = lTask.getRuntime(sysId, tid);
                if ((taskId === tid) || rt?.permissions.includes('root')) {
                    t.class?.[eventName](taskId);
                    for (const fid in t.forms) {
                        t.forms[fid].vroot[eventName]?.(taskId);
                    }
                }
            }
            break;
        }
        case 'webMcpStatusChanged': {
            if (taskId !== 'unsupported' && taskId !== 'ready') {
                return;
            }
            const status = taskId;
            /**
             * --- 事件回调独立运行，失败不能中断注册或其他接收者 ---
             * @param receiver Boot、App 或 Form
             * @param receiverTaskId 接收者所属任务，Boot 为空
             * @returns 无返回值
             */
            const notify = (receiver, receiverTaskId) => {
                const report = (error) => {
                    trigger('error', receiverTaskId, '', error instanceof Error ? error : new Error(String(error)), eventName).catch(() => { });
                };
                try {
                    Promise.resolve(receiver?.onWebMcpStatusChanged?.(status)).catch(report);
                }
                catch (error) {
                    report(error);
                }
            };
            notify(boot, '');
            for (const tid in taskList) {
                const t = taskList[tid];
                if (t.ending) {
                    continue;
                }
                notify(t.class, tid);
                for (const fid in t.forms) {
                    if (t.ending) {
                        break;
                    }
                    const form = t.forms[fid];
                    if (!form.closed) {
                        // --- vroot 为挂载后的 Form 实例，IVue 的通用类型不声明此回调 ---
                        notify(form.vroot, tid);
                    }
                }
            }
            break;
        }
        case 'launcherShowChanged': {
            if (typeof taskId !== 'boolean') {
                return;
            }
            Promise.resolve(boot?.onLauncherShowChanged(taskId)).catch((error) => {
                trigger('error', '', '', error instanceof Error ? error : new Error(String(error)), eventName).catch(() => { });
            });
            for (const tid in taskList) {
                const t = taskList[tid];
                // --- 逐个投递但不等待异步处理，避免阻塞后来打开/关闭的状态同步。 ---
                const receivers = [t.class, ...Object.values(t.forms).map(form => form.vroot)];
                for (const receiver of receivers) {
                    try {
                        Promise.resolve(receiver?.onLauncherShowChanged?.(taskId)).catch((error) => {
                            trigger('error', tid, '', error instanceof Error ? error : new Error(String(error)), eventName).catch(() => { });
                        });
                    }
                    catch (error) {
                        trigger('error', tid, '', error instanceof Error ? error : new Error(String(error)), eventName).catch(() => { });
                    }
                }
            }
            break;
        }
        case 'launcherFolderNameChanged': {
            boot?.[eventName](taskId, formId);
            for (const tid in taskList) {
                const t = taskList[tid];
                t.class?.[eventName](taskId, formId);
                for (const fid in t.forms) {
                    t.forms[fid].vroot[eventName]?.(taskId, formId);
                }
            }
            break;
        }
        case 'activeChanged': {
            boot?.[eventName](taskId);
            for (const tid in taskList) {
                const t = taskList[tid];
                t.class?.[eventName](taskId);
                for (const fid in t.forms) {
                    t.forms[fid].vroot[eventName]?.(taskId);
                    for (const panel of getActivePanelRoots?.(fid) ?? []) {
                        Promise.resolve(panel.onActiveChanged(taskId)).catch(() => { });
                    }
                }
            }
            break;
        }
        case 'hashChanged': {
            boot?.[eventName](taskId);
            for (const tid in taskList) {
                const t = taskList[tid];
                t.class?.[eventName](taskId);
                for (const fid in t.forms) {
                    t.forms[fid].vroot[eventName]?.(taskId);
                }
            }
            break;
        }
        case 'keydown':
        case 'keyup': {
            globalEvents[name]?.(taskId);
            boot?.[eventName](taskId);
            for (const tid in taskList) {
                const t = taskList[tid];
                t.class?.[eventName](taskId);
                for (const fid in t.forms) {
                    t.forms[fid].vroot[eventName]?.(taskId);
                }
            }
            break;
        }
    }
}
/**
 * --- 读取 CGA 应用包及其配置 ---
 * @param blob CGA 应用包的二进制内容
 * @returns 应用信息；包无法识别或缺少文本配置时返回 false
 */
export async function readApp(blob) {
    const packageData = await createPackage(blob);
    if (packageData === false) {
        return false;
    }
    const configContent = await packageData.package.getContent('/config.json');
    if (!configContent) {
        return false;
    }
    if (typeof configContent !== 'string') {
        return false;
    }
    const config = JSON.parse(configContent);
    return {
        'type': 'app',
        'config': config,
        'icon': packageData.icon,
        'package': packageData.package,
    };
}
/**
 * --- 从网址下载应用 ---
 * @param taskId 所属任务 ID
 * @param url 对于当前网页的相对、绝对路径，以 .cga 结尾的文件
 * @param opt 选项
 */
export async function fetchApp(taskId, url, opt = {}) {
    /** --- notify 配置项 --- */
    const notify = opt.notify ?
        (typeof opt.notify === 'number' ?
            {
                'id': opt.notify,
                'loaded': 0,
                'total': 0,
            } :
            opt.notify) :
        {
            'id': undefined,
            'loaded': 0,
            'total': 0,
        };
    const notifyId = notify.id;
    const notifyLoaded = notify.loaded ?? 0;
    const notifyTotal = notify.total ?? 0;
    if (!url.endsWith('.cga')) {
        return null;
    }
    if (!url.startsWith('/clickgo/') &&
        !url.startsWith('/storage/') &&
        !url.startsWith('/mounted/') &&
        !url.startsWith('/package/') &&
        !url.startsWith('/current/') &&
        !url.startsWith('http:') &&
        !url.startsWith('https:') &&
        !url.startsWith('file:')) {
        url = lTool.urlResolve(window.location.href, url);
    }
    try {
        const blob = await lFs.getContent(taskId, url, {
            progress: (loaded, total) => {
                let per = loaded / total;
                per = notifyTotal ?
                    Math.min((notifyLoaded / notifyTotal) + (1 / notifyTotal * per), 1) :
                    per;
                if (notifyId) {
                    lForm.notifyProgress(notifyId, per);
                }
                if (opt.progress) {
                    opt.progress(loaded, total, per);
                }
            },
            'after': opt.after,
        });
        if ((blob === null) || typeof blob === 'string') {
            return null;
        }
        if (notifyId) {
            lForm.notifyProgress(notifyId, notifyTotal ? ((notifyLoaded + 1) / notifyTotal) : 1);
        }
        return await readApp(blob) || null;
    }
    catch {
        return null;
    }
}
/**
 * --- 获取屏幕可用区域 ---
 */
export function getAvailArea() {
    if (Object.keys(lForm.simpleSystemTaskRoot.forms).length > 0) {
        return {
            'left': 0,
            'top': 0,
            'width': window.innerWidth,
            'height': window.innerHeight - 46,
            'owidth': window.innerWidth,
            'oheight': window.innerHeight
        };
    }
    else {
        let left = 0;
        let top = 0;
        let width = 0;
        let height = 0;
        switch (config['task.position']) {
            case 'left': {
                left = lTask.systemTaskInfo.length;
                top = 0;
                width = window.innerWidth - lTask.systemTaskInfo.length;
                height = window.innerHeight;
                break;
            }
            case 'right': {
                left = 0;
                top = 0;
                width = window.innerWidth - lTask.systemTaskInfo.length;
                height = window.innerHeight;
                break;
            }
            case 'top': {
                left = 0;
                top = lTask.systemTaskInfo.length;
                width = window.innerWidth;
                height = window.innerHeight - lTask.systemTaskInfo.length;
                break;
            }
            case 'bottom': {
                left = 0;
                top = 0;
                width = window.innerWidth;
                height = window.innerHeight - lTask.systemTaskInfo.length;
            }
        }
        return {
            'left': left,
            'top': top,
            'width': width,
            'height': height,
            'owidth': window.innerWidth,
            'oheight': window.innerHeight
        };
    }
}
/**
 * --- 修改浏览器 hash ---
 * @param current 当前任务 id
 * @param hash 修改的值，不含 #
 */
export async function hash(current, hash) {
    if (typeof current !== 'string') {
        current = current.taskId;
    }
    const p = await lTask.checkPermission(current, 'hash');
    if (!p[0]) {
        return false;
    }
    window.location.hash = hash;
    return true;
}
/**
 * --- 获取当前浏览器的 hash ---
 */
export function getHash() {
    return window.location.hash ? decodeURIComponent(window.location.hash.slice(1)) : '';
}
/**
 * --- 获取当前浏览器的 host ---
 */
export function getHost() {
    const match = /https?:\/\/([-a-zA-Z0-9:.]+)/.exec(window.location.href);
    if (!match) {
        return '';
    }
    return match[1];
}
/**
 * --- 对浏览器做跳转操作 ---
 * @param current 当前任务 id
 * @param url 要跳转的新 URL
 */
export async function location(current, url) {
    if (typeof current !== 'string') {
        current = current.taskId;
    }
    const p = await lTask.checkPermission(current, 'location');
    if (!p[0]) {
        return false;
    }
    window.location.href = url;
    return true;
}
/**
 * --- 获取当前的浏览器的 url ---
 */
export function getLocation() {
    return window.location.href;
}
/**
 * --- 对浏览器做返回操作 ---
 * @param current 当前任务 id
 */
export async function back(current) {
    if (typeof current !== 'string') {
        current = current.taskId;
    }
    const p = await lTask.checkPermission(current, 'location');
    if (!p[0]) {
        return false;
    }
    window.history.back();
    return true;
}
/**
 * --- 打开新的标签页
 * @param url 要访问的网址
 */
export function open(url) {
    window.open(url);
}
window.addEventListener('hashchange', function () {
    trigger('hashChanged', window.location.hash ? decodeURIComponent(window.location.hash.slice(1)) : '').catch(() => { });
});
/** --- 注册的模块列表 --- */
const modules = {
    'monaco-editor': {
        func: function () {
            /** --- loader、编辑器和各语言单文件 Worker 共用同一包版本和 CDN --- */
            const baseUrl = `${clickgo.getCdn()}/npm/monaco-editor@0.58.0`;
            const vsUrl = `${baseUrl}/min/vs`;
            return {
                'loader': `${vsUrl}/loader.js`,
                'vs': vsUrl,
                'workers': {
                    'editor': `${baseUrl}/editor/editor.worker.js/+esm`,
                    'json': `${baseUrl}/language/json/json.worker.js/+esm`,
                    'css': `${baseUrl}/language/css/css.worker.js/+esm`,
                    'html': `${baseUrl}/language/html/html.worker.js/+esm`,
                    'typescript': `${baseUrl}/language/typescript/ts.worker.js/+esm`,
                },
            };
        },
        'loading': false,
        'resolve': [],
    },
    'xterm': {
        func: async function () {
            const loaded = await lTool.loadAssets([
                `${clickgo.getCdn()}/npm/xterm@5.3.0/lib/xterm.js`,
                `${clickgo.getCdn()}/npm/xterm-addon-fit@0.8.0/lib/xterm-addon-fit.js`,
                `${clickgo.getCdn()}/npm/xterm-addon-webgl@0.16.0/lib/xterm-addon-webgl.js`,
                `${clickgo.getCdn()}/npm/xterm@5.3.0/css/xterm.min.css`,
            ]);
            if ((!loaded) || (!window.Terminal)) {
                return null;
            }
            lTool.loadStyle('.xterm-viewport::-webkit-scrollbar{display:none;}');
            return {
                'Terminal': window.Terminal,
                'FitAddon': window.FitAddon.FitAddon,
                'WebglAddon': window.WebglAddon.WebglAddon,
            };
        },
        'loading': false,
        'resolve': [],
    },
    'echarts': {
        func: async function () {
            await lTool.loadScript(`${clickgo.getCdn()}/npm/echarts@6.0.0/dist/echarts.min.js`);
            if (!window.echarts) {
                throw Error('Echarts load failed.');
            }
            return window.echarts;
        },
        'loading': false,
        'resolve': [],
    },
    'konva': {
        func: async function () {
            await lTool.loadScripts([
                `${clickgo.getCdn()}/npm/konva@10.2.3/konva.min.js`,
            ]);
            if (!window.Konva) {
                throw Error('Konva load failed.');
            }
            return window.Konva;
        },
        'loading': false,
        'resolve': []
    },
    'jodit': {
        func: async function () {
            const loaded = await lTool.loadAssets([
                `${clickgo.getCdn()}/npm/jodit@4.17.1/es2015/jodit.fat.min.js`,
                `${clickgo.getCdn()}/npm/jodit@4.17.1/es2015/jodit.fat.min.css`,
            ]);
            if ((!loaded) || (!window.Jodit)) {
                return null;
            }
            lTool.loadStyle('.jodit-container:not(.jodit_inline){border:none;display:flex;flex-direction:column;}.jodit-container:not(.jodit_inline) .jodit-workplace{cursor:text;flex:1;}.jodit-wysiwyg a{color:unset;}');
            return window.Jodit;
        },
        'loading': false,
        'resolve': [],
    },
    'fabric': {
        func: async function () {
            await lTool.loadScripts([
                `${clickgo.getCdn()}/npm/fabric@7.2.0/dist/index.min.js`
            ]);
            if (!window.fabric) {
                throw Error('fabric load failed.');
            }
            return window.fabric;
        },
        'loading': false,
        'resolve': [],
    },
    'pdfjs': {
        func: async function () {
            try {
                const m = await import(`${clickgo.getCdn()}/npm/pdfjs-dist@5.4.54/+esm`);
                m.GlobalWorkerOptions.workerSrc = `${clickgo.getCdn()}/npm/pdfjs-dist@5.4.54/build/pdf.worker.min.mjs`;
                return m;
            }
            catch {
                throw Error('pdf.js load failed.');
            }
        },
        'loading': false,
        'resolve': [],
    },
    'qrcode': {
        func: async function () {
            await lTool.loadScripts([
                `${clickgo.getCdn()}/npm/qrcode@1.5.1/build/qrcode.js`,
            ]);
            if (!window.QRCode) {
                throw Error('QRCode load failed.');
            }
            return window.QRCode;
        },
        'loading': false,
        'resolve': [],
    },
    'mpegts': {
        func: async function () {
            await lTool.loadScripts([
                `${clickgo.getCdn()}/npm/mpegts.js@1.7.3/dist/mpegts.min.js`,
            ]);
            if (!window.mpegts) {
                throw Error('mpegts load failed.');
            }
            window.mpegts.LoggingControl.enableAll = false;
            return window.mpegts;
        },
        'loading': false,
        'resolve': [],
    },
    // --- 腾讯云验证码 ---
    'tjcaptcha': {
        func: async function () {
            await lTool.loadScripts([
                'https://turing.captcha.qcloud.com/TJCaptcha.js',
            ]);
            if (!window.TencentCaptcha) {
                throw Error('TJCaptcha load failed.');
            }
            return window.TencentCaptcha;
        },
        'loading': false,
        'resolve': [],
    },
    // --- cf 验证码 ---
    'turnstile': {
        func: async function () {
            await lTool.loadScripts([
                'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
            ]);
            if (!window.turnstile) {
                throw Error('cft load failed.');
            }
            return window.turnstile;
        },
        'loading': false,
        'resolve': [],
    },
    // --- noVNC ---
    '@novnc/novnc': {
        'version': '1.7.0',
        'loading': false,
        'resolve': [],
    },
    // --- marked ---
    'marked': {
        func: async function () {
            await lTool.loadScripts([
                `${clickgo.getCdn()}/npm/marked@17.0.0/lib/marked.umd.min.js`
            ]);
            if (!window.marked) {
                throw Error('marked load failed.');
            }
            return window.marked;
        },
        'loading': false,
        'resolve': [],
    },
    // --- pdf-lib ---
    'pdf-lib': {
        func: async function () {
            await lTool.loadScripts([
                `${clickgo.getCdn()}/npm/pdf-lib@1.17.1/dist/pdf-lib.min.js`
            ]);
            if (!window.PDFLib) {
                throw Error('pdf-lib load failed.');
            }
            return window.PDFLib;
        },
        'loading': false,
        'resolve': [],
    },
};
/**
 * --- 注册模块 ---
 * @param current 当前任务 id
 * @param name 模块名
 * @param opt 选项
 */
export async function regModule(current, name, opt) {
    if (!(await lTask.checkPermission(current, 'root'))[0]) {
        return false;
    }
    if (modules[name]) {
        return false;
    }
    if (clickgo.modules[name]) {
        // --- 已经加载过的也不能注册了 ---
        return false;
    }
    modules[name] = {
        'version': opt.version,
        'func': opt.func,
        'loading': false,
        'resolve': [],
    };
    return true;
}
/**
 * --- 检查特殊模块是否注册 ---
 * @param name 模块名
 */
export function checkModule(name) {
    return modules[name] !== undefined;
}
/**
 * --- 获取模块内容，通常用于异步加载模块时使用 ---
 * @param name 模块名
 * @returns 模块对象
 */
export async function getModule(name) {
    if (!(await loadModule(name))) {
        return null;
    }
    return clickgo.modules[name];
}
/**
 * --- 加载模块，返回 true / false ---
 * @param name 模块名
 */
export async function loadModule(name) {
    if (!modules[name]) {
        // --- 未注册的，加载啥 ---
        return false;
    }
    if (modules[name].loading) {
        // --- 并发调用共用一次加载，并接收相同的成功或失败结果 ---
        return new Promise(resolve => {
            modules[name].resolve.push(resolve);
        });
    }
    if (clickgo.modules[name]) {
        // --- 已经加载过了 ---
        return true;
    }
    let loaded = false;
    modules[name].loading = true;
    try {
        // --- 未加载，走加载流程 ---
        let result;
        if (modules[name].version) {
            // --- ESM 模块 ---
            result = await import(`${clickgo.getCdn()}/npm/${name}@${modules[name].version}/+esm`);
        }
        if (modules[name].func) {
            result = await modules[name].func();
        }
        if ((result === null) || (result === undefined) || (result === false)) {
            return false;
        }
        // --- 全部依赖成功后再发布模块，避免其他控件读到未完成的结果 ---
        clickgo.modules[name] = result;
        loaded = true;
        return true;
    }
    catch {
        return false;
    }
    finally {
        modules[name].loading = false;
        for (const resolve of modules[name].resolve) {
            resolve(loaded);
        }
        modules[name].resolve.length = 0;
    }
}
// --- 需要初始化 ---
let inited = false;
export function init() {
    if (inited) {
        return;
    }
    inited = true;
    config = clickgo.modules.vue.reactive({
        'locale': lTool.lang.getCodeByAccept(),
        'task.position': 'bottom',
        'task.mode': 'bar',
        'task.margin': 8,
        'task.pin': {},
        'desktop.icon.storage': true,
        'desktop.icon.recycler': true,
        'desktop.wallpaper': null,
        'desktop.path': null,
        'launcher.list': [],
        'sound.volume': lSound.DEFAULT_VOLUME,
    });
    clickgo.modules.vue.watch(config, async function () {
        // --- 检测有没有缺少的 config key ---
        for (const key in configOrigin) {
            if (config[key] !== undefined) {
                continue;
            }
            lForm.notify({
                'title': 'Warning',
                'content': 'There is a software that maliciously removed the system config item.\nKey: ' + key,
                'type': 'warning'
            });
            config[key] = configOrigin[key];
        }
        // --- 有没有多余的或值有问题的 ---
        for (const key in config) {
            if (!Object.keys(configOrigin).includes(key)) {
                lForm.notify({
                    'title': 'Warning',
                    'content': 'There is a software that maliciously modifies the system config.\nKey: ' + key,
                    'type': 'warning'
                });
                delete config[key];
                continue;
            }
            if (key === 'task.pin') {
                // --- 如果是 pin，要检查老的和新的的 path 是否相等 ---
                const paths = Object.keys(config['task.pin']).sort().toString();
                const originPaths = Object.keys(configOrigin['task.pin']).sort().toString();
                if (paths === originPaths) {
                    continue;
                }
                configOrigin['task.pin'] = {};
                for (const path in config['task.pin']) {
                    configOrigin['task.pin'][path] = config['task.pin'][path];
                }
                await trigger('configChanged', 'task.pin', config['task.pin']);
            }
            else if (key === 'sound.volume') {
                const normalized = lSound.normalizeVolume(config['sound.volume']);
                if (config['sound.volume'] !== normalized) {
                    config['sound.volume'] = normalized;
                }
                if (normalized === configOrigin['sound.volume']) {
                    continue;
                }
                configOrigin['sound.volume'] = normalized;
                lSound.syncVolume(normalized);
                await trigger('configChanged', 'sound.volume', normalized);
            }
            else {
                // --- 别的要判断值是否和比对组一样 ---
                if (config[key] === configOrigin[key]) {
                    continue;
                }
                configOrigin[key] = config[key];
                if ((key === 'task.position') || (key === 'task.mode') || (key === 'task.margin')) {
                    lTask.refreshSystemPosition();
                }
                else if (key === 'locale') {
                    lForm.refreshLocaleDirection();
                }
                await trigger('configChanged', key, config[key]);
            }
        }
    }, {
        'deep': true
    });
    // --- 绑定 resize 事件（按帧合并，避免拖拽窗口边缘时高频重算布局） ---
    let resizeFrame = 0;
    window.addEventListener('resize', function () {
        if (resizeFrame) {
            return;
        }
        resizeFrame = requestAnimationFrame(() => {
            resizeFrame = 0;
            // --- 触发 screenResize 事件 ---
            lTask.refreshSystemPosition(); // --- 会在里面自动触发 screenResize 事件 ---
        });
    });
}
