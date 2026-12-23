/**
 * Copyright 2007-2026 MAIYUN.NET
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
import * as lForm from '../form';
import * as lHost from '../host';
import * as lTool from '../tool';
import { locale } from './update-locale';

// ================
// --- 公开类型 ---
// ================

/** --- 内置更新交互流程向外同步的实时状态 --- */
export interface IUpdatePromptStatus {
    'status': 'idle' | 'checking' | 'downloading' | 'restarting';
    'text': string;
    'installing': boolean;
    'progress'?: lHost.IUpdateProgress;
}

/** --- 内置更新交互弹窗结果 --- */
export type TUpdatePromptResult = 'restarting' | 'up-to-date' | 'disabled' | 'cancelled' | 'error' | 'busy';

/** --- 内置更新交互流程参数 --- */
export interface IUpdatePromptOptions {
    /** --- 是否为启动挂载后的自动静默检测（true 时仅发现 available/downloaded 弹窗）；默认 false --- */
    'automatic'?: boolean;
    /** --- 安装前执行的业务检查（如未保存确认）；返回 false 时取消安装 --- */
    beforeInstall?: () => boolean | Promise<boolean>;
    /** --- 状态变化回调，供业务同步状态栏文案、锁定编辑与放行 onClose --- */
    onStatus?: (info: IUpdatePromptStatus) => void;
}

// ================
// --- 内部状态 ---
// ================

interface IPromptSession {
    'checking': boolean;
    'installing': boolean;
    'listenerBound': boolean;
    'onStatus'?: (info: IUpdatePromptStatus) => void;
    'handleInstallFailed': () => Promise<void>;
}

const sessions = new Map<string, IPromptSession>();

// ================
// --- 公开 API ---
// ================

/**
 * --- 统一的跨宿主更新检测、下载进度、安装确认与失败恢复交互流程（内置 16 语种文案） ---
 * @param current 发起更新检查的业务 Form
 * @param options 静默模式、安装前未保存钩子与状态栏回调
 * @returns 本次更新流程结束结果
 */
export async function promptUpdate(
    current: lForm.AbstractForm,
    options: IUpdatePromptOptions = {}
): Promise<TUpdatePromptResult> {
    const formId = current.formId;
    if (!formId || !isFormAlive(formId)) {
        return 'cancelled';
    }
    const automatic = options.automatic === true;
    const text = (): Record<string, string> => resolveTexts(current);

    let session = sessions.get(formId);
    if (!session) {
        session = {
            'checking': false,
            'installing': false,
            'listenerBound': false,
            'onStatus': options.onStatus,
            'handleInstallFailed': async (): Promise<void> => {},
        };
        sessions.set(formId, session);
    }
    if (session.checking || session.installing) {
        return 'busy';
    }
    session.onStatus = options.onStatus;

    const emit = (info: IUpdatePromptStatus): void => {
        try {
            session.onStatus?.(info);
        }
        catch {
            // --- 业务状态回调异常不中断更新流程 ---
        }
    };

    const handleInstallFailed = async (): Promise<void> => {
        if (!session.installing) {
            return;
        }
        session.installing = false;
        session.checking = false;
        emit({ 'status': 'idle', 'text': '', 'installing': false });
        if (isFormAlive(formId)) {
            await lForm.dialog(current, text()['install-failed']);
        }
        else {
            sessions.delete(formId);
        }
    };
    session.handleInstallFailed = handleInstallFailed;

    const driver = lHost.getUpdateDriver();
    const ctx = lHost.resolveContext(current);
    if (!session.listenerBound && driver?.onState && ctx) {
        session.listenerBound = true;
        driver.onState(ctx, (state): void => {
            if (!isFormAlive(formId)) {
                sessions.delete(formId);
                return;
            }
            if (state.status === 'downloading' && session.checking) {
                const t = text();
                const msg = state.progress
                    ? formatText(t['downloading-progress'], [Math.floor(state.progress.percent).toString()])
                    : t['downloading'];
                emit({
                    'status': 'downloading',
                    'text': msg,
                    'installing': false,
                    'progress': state.progress,
                });
            }
            if (state.errorCode === 'install-failed') {
                session.handleInstallFailed().catch(() => {});
            }
        }, formId);
    }

    session.checking = true;
    if (!automatic) {
        emit({ 'status': 'checking', 'text': text()['checking'], 'installing': false });
    }

    try {
        if (!lHost.can('update', current) || !driver || !ctx) {
            if (!automatic && isFormAlive(formId)) {
                await lForm.dialog(current, {
                    'title': text()['title'],
                    'content': lTool.escapeHTML(text()['disabled']),
                });
            }
            return 'disabled';
        }
        const result = await driver.check(ctx);
        if (!isFormAlive(formId)) {
            sessions.delete(formId);
            return 'cancelled';
        }
        if (!result) {
            if (!automatic) {
                await lForm.dialog(current, text()['check-failed']);
            }
            return 'error';
        }
        if (automatic && result.status !== 'available' && result.status !== 'downloaded') {
            return result.status === 'up-to-date' || result.status === 'disabled' ? result.status : 'error';
        }

        const installReady = async (version?: string): Promise<TUpdatePromptResult> => {
            const t = text();
            const installButton = t['install'];
            const content = version ? formatText(t['ready-version'], [version]) : t['ready'];
            const action = await lForm.dialog(current, {
                'title': t['ready-title'],
                'content': lTool.escapeHTML(content),
                'buttons': [t['later'], installButton],
            });
            if (action !== installButton || !isFormAlive(formId)) {
                return 'cancelled';
            }
            if (options.beforeInstall) {
                const allowed = await options.beforeInstall();
                if (!allowed || !isFormAlive(formId)) {
                    return 'cancelled';
                }
            }
            session.installing = true;
            emit({ 'status': 'restarting', 'text': text()['restarting'], 'installing': true });
            try {
                const installed = await driver.install(ctx);
                if (!installed || installed.status !== 'restarting') {
                    await handleInstallFailed();
                    return 'error';
                }
                return 'restarting';
            }
            catch {
                await handleInstallFailed();
                return 'error';
            }
        };

        switch (result.status) {
            case 'available': {
                const t = text();
                const downloadButton = t['download'];
                const targetVersion = result.version ?? result.currentVersion;
                const action = await lForm.dialog(current, {
                    'title': t['available-title'],
                    'content': lTool.escapeHTML(formatText(t['available'], [targetVersion, result.currentVersion])),
                    'buttons': [t['later'], downloadButton],
                });
                if (action !== downloadButton || !isFormAlive(formId)) {
                    return 'cancelled';
                }
                emit({ 'status': 'downloading', 'text': text()['downloading'], 'installing': false });
                const downloaded = await driver.download(ctx);
                if (!isFormAlive(formId)) {
                    sessions.delete(formId);
                    return 'cancelled';
                }
                if (!downloaded || downloaded.status !== 'downloaded') {
                    await lForm.dialog(current, text()['download-failed']);
                    return 'error';
                }
                return await installReady(downloaded.version ?? result.version);
            }
            case 'downloaded': {
                return await installReady(result.version);
            }
            case 'up-to-date': {
                const t = text();
                await lForm.dialog(current, {
                    'title': t['title'],
                    'content': lTool.escapeHTML(formatText(t['up-to-date'], [result.currentVersion])),
                });
                return 'up-to-date';
            }
            case 'disabled': {
                const t = text();
                await lForm.dialog(current, {
                    'title': t['title'],
                    'content': lTool.escapeHTML(t['disabled']),
                });
                return 'disabled';
            }
            default: {
                const t = text();
                await lForm.dialog(current, {
                    'title': t['title'],
                    'content': lTool.escapeHTML(t['check-failed']),
                });
                return 'error';
            }
        }
    }
    catch {
        if (!automatic && isFormAlive(formId)) {
            await lForm.dialog(current, text()['check-failed']);
        }
        return 'error';
    }
    finally {
        if (!session.installing) {
            session.checking = false;
            emit({ 'status': 'idle', 'text': '', 'installing': false });
        }
        if (!isFormAlive(formId)) {
            sessions.delete(formId);
        }
    }
}

// ================
// --- 内部辅助函数 ---
// ================

function isFormAlive(formId: string): boolean {
    return Boolean(lForm.get(formId));
}

function resolveTexts(current: lForm.AbstractForm): Record<string, string> {
    const lang = current.locale || lCore.config?.locale || 'en';
    return locale[lang] ?? locale['en'];
}

function formatText(template: string, params: string[]): string {
    let idx = 0;
    return template.replace(/\?/g, () => params[idx++] ?? '');
}
