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
import * as lCommand from '../command';
import * as lTask from '../task';
import * as lDom from '../dom';
import * as lHost from '../host';
import * as lNative from '../native';
import { state } from './state';
import type { IForm } from './types';
import { getTaskId, restoreFocusAfterHide, activePanels, unregisterPanelRoot, unregisterFormDom, getPopElement } from './window';
import { cleanupPop } from './popup';

/**
 * --- 隐藏窗体并撤下其浮层与模态遮罩，关闭中的窗体在卸载后返回结果 ---
 * @param form 当前窗体
 * @param runtime 所属任务的运行状态
 */
export function hideForm(form: IForm, runtime: lTask.IRuntime): void {
    const root = form.vroot;
    const control = root.$refs.form.$data;
    if (control.isShow) {
        control.hideZIndex = control.zIndex;
    }
    control.isShow = false;
    cleanupPop(form.vapp._container);
    const pop = getPopElement(form.id);
    if (pop) {
        cleanupPop(pop);
    }
    const dialog = form.dialog;
    if (dialog) {
        const index = runtime.dialogFormIds.indexOf(form.id);
        if (index >= 0) {
            runtime.dialogFormIds.splice(index, 1);
        }
        if (!form.closed) {
            if (root.topMost !== dialog.topMost) {
                root.topMost = dialog.topMost;
            }
            if (root.bottomMost !== dialog.bottomMost) {
                root.bottomMost = dialog.bottomMost;
            }
            dialog.finish();
        }
    }
    restoreFocusAfterHide(form.id, runtime.dialogFormIds.at(-1), dialog?.focus ?? null);
}

/**
 * --- 移除一个 form（关闭窗口） ---
 * @param formId 要移除的 form id
 */
export function remove(formId: string): boolean {
    const taskId = getTaskId(formId);
    const task = lTask.getOrigin(taskId);
    if (!task?.forms[formId]) {
        return false;
    }
    if (task.forms[formId].closed) {
        return false;
    }
    const rt = lTask.getRuntime(state.sysId, taskId);
    if (!rt) {
        return false;
    }
    const form = task.forms[formId];
    form.closed = true;
    // --- 关闭动画开始即撤销命令，不等 DOM 延迟卸载 ---
    lCommand.clearOwner(taskId, formId);
    const hasHostWindow = Boolean(lHost.getWindowDriver());
    const isDirectHostClose = Boolean(form.vroot.isNativeNoFrameFirst)
        || (hasHostWindow
            && (Object.keys(task.forms).length === 1)
            && (lTask.getList().length === 1));
    if (isDirectHostClose) {
        // --- Native 独占宿主窗口直接交给系统关闭，不播放 WebView 内缓动淡出动画避免露出底色 ---
        lTask.end(taskId).catch(() => {});
        return true;
    }
    const title = form.vroot.$refs.form.title;
    const icon = form.vroot.$refs.form.iconDataUrl;
    hideForm(form, rt);
    // --- 关闭动画开始即解除系统任务栏身份，避免延迟期间 tray/mode/布局滞后 ---
    if ((lTask.systemTaskInfo?.taskId === taskId) && (lTask.systemTaskInfo.formId === formId)) {
        lTask.clearSystem(taskId).catch(() => {});
    }
    setTimeout(() => {
        (async () => {
            // --- 等待关闭动画后清理窗体 ---
            const task = lTask.getOrigin(taskId);
            if (!task) {
                // --- 可能这时候 task 已经被结束了 ---
                return true;
            }
            if (!task.forms[formId]) {
                return;
            }
            const popElement = getPopElement(formId);
            const form = task.forms[formId];
            try {
                form.vapp.unmount();
            }
            catch (error) {
                lCore.trigger('error', taskId, formId, error instanceof Error ? error : new Error(String(error)),
                    'Form unmount').catch(() => {});
            }
            form.vapp._container.remove();
            popElement?.remove();
            unregisterFormDom(formId);
            lDom.pruneDetachedWatchers();
            form.dialog?.finish();
            delete task.forms[formId];
            if ((lTask.systemTaskInfo?.taskId === taskId) && (lTask.systemTaskInfo.formId === formId)) {
                await lTask.clearSystem(taskId);
            }
            // --- 移除 form 的 style ---
            lDom.removeStyle(taskId, 'form', formId);
            // --- 触发 formRemoved 事件 ---
            lCore.trigger('formRemoved', taskId, formId, title, icon).catch(() => {});
            lDom.clearWatchStyle(formId);
            lDom.clearWatchProperty(formId);
            lDom.clearWatchPosition(formId);
            lNative.clear(taskId, formId);
            delete activePanels[formId];
            unregisterPanelRoot(formId);
            // --- 检测是否已经没有窗体了，如果没有了的话就要结束任务了 ---
            if (Object.keys(task.forms).length === 0) {
                await lTask.end(taskId);
            }
        })().catch(() => {});
    }, lDom.is.transition ? 300 : 0);
    return true;
}

/**
 * --- 移除 panel 挂载，通常发生在 panel 控件的 onBeforeUnmount 中 ---
 * @param id panel id
 * @param vapp panel 的 vapp 对象 ---
 * @param el panel 控件
 */
export function removePanel(id: string, vapp: lCore.IVApp, el: HTMLElement): boolean {
    const formWrap = lDom.findParentByClass(el, 'cg-form-wrap');
    if (!formWrap) {
        return false;
    }
    const formId = formWrap.dataset.formId;
    if (!formId) {
        return false;
    }
    const taskId = formWrap.dataset.taskId;
    if (!taskId) {
        return false;
    }
    cleanupPop(vapp._container);
    const formPop = getPopElement(formId);
    for (const pop of formPop?.querySelectorAll<HTMLElement>('[data-cg-panel-owner="' + id + '"]') ?? []) {
        cleanupPop(pop);
    }
    vapp.unmount();
    vapp._container.remove();
    el.querySelector('[data-panel-id="' + id + '"]')?.remove();
    lDom.pruneDetachedWatchers();
    // --- 移除 form 的 style ---
    lDom.removeStyle(taskId, 'form', formId, id);
    lDom.clearWatchStyle(formId, id);
    lDom.clearWatchProperty(formId, id);
    lDom.clearWatchPosition(formId, id);
    unregisterPanelRoot(formId, id);
    if (activePanels[formId]) {
        const io = activePanels[formId].indexOf(id);
        if (io >= 0) {
            activePanels[formId].splice(io, 1);
        }
        if (!activePanels[formId].length) {
            delete activePanels[formId];
            unregisterPanelRoot(formId);
        }
    }
    return true;
}
