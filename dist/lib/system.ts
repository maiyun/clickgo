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
import type * as lCore from './core';
import * as lHost from './host';

// ================
// --- 公开 API ---
// ================

/** --- 跨宿主剪贴板读写（Native 走系统剪贴板，Web 走 Clipboard API，WebOS 可自定义） --- */
export const clipboard = {
    readText: async (current: lCore.TCurrent): Promise<string | null> => {
        const ctx = lHost.resolveContext(current);
        if (!ctx) {
            return null;
        }
        return lHost.getClipboardDriver().readText(ctx);
    },
    writeText: async (current: lCore.TCurrent, text: string): Promise<boolean> => {
        const ctx = lHost.resolveContext(current);
        if (!ctx) {
            return false;
        }
        return lHost.getClipboardDriver().writeText(ctx, text);
    },
};

/**
 * --- 发送跨宿主通知（Native 走系统通知，WebOS 走通知中心，独立网页回退页内通知） ---
 * @param current 当前任务或窗体
 * @param title 通知标题
 * @param body 通知正文
 * @returns 是否发送成功
 */
export async function notify(current: lCore.TCurrent, title: string, body: string): Promise<boolean> {
    const ctx = lHost.resolveContext(current);
    if (!ctx) {
        return false;
    }
    return lHost.getNotifyDriver().send(ctx, title, body);
}

/**
 * --- 打开外部链接（Native 走默认浏览器，独立网页走新标签，WebOS 可接管路由） ---
 * @param current 当前任务或窗体
 * @param url 目标 URL
 * @returns 是否打开成功
 */
export async function openUrl(current: lCore.TCurrent, url: string): Promise<boolean> {
    const ctx = lHost.resolveContext(current);
    if (!ctx) {
        return false;
    }
    return lHost.getOpenUrlDriver()(ctx, url);
}
