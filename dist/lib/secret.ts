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
// --- 内部常量 ---
// ================

const MAX_KEY_LENGTH = 128;

// ================
// --- 公开 API ---
// ================

/**
 * --- 查询当前宿主是否提供加密密钥存储服务（Native 为系统密钥链，WebOS 可接云端保险箱） ---
 * @param current 当前任务或窗体
 * @returns 是否可以安全保存敏感字符串
 */
export async function isAvailable(current: lCore.TCurrent): Promise<boolean> {
    const driver = lHost.getSecretDriver();
    if (!driver) {
        return false;
    }
    const ctx = lHost.resolveContext(current);
    if (!ctx) {
        return false;
    }
    return driver.isAvailable(ctx);
}

/**
 * --- 读取当前应用的加密字符串，按 config.id 隔离 ---
 * @param current 当前任务或窗体
 * @param key 非空存储键，最多 128 个 UTF-16 码元
 * @returns 解密后的字符串；未找到为 null；缺少稳定 App ID、宿主不支持或读取失败为 false
 */
export async function get(current: lCore.TCurrent, key: string): Promise<string | null | false> {
    if (!isValidKey(key)) {
        return false;
    }
    const driver = lHost.getSecretDriver();
    const ctx = lHost.resolveContext(current);
    if (!driver || !ctx || (!ctx.hasStableAppId && !ctx.isSys)) {
        return false;
    }
    return driver.get(ctx, key);
}

/**
 * --- 加密保存敏感字符串，按 config.id 隔离，宿主不支持时不回退明文 ---
 * @param current 当前任务或窗体
 * @param key 非空存储键，最多 128 个 UTF-16 码元
 * @param value 敏感字符串
 * @returns 是否保存成功
 */
export async function set(current: lCore.TCurrent, key: string, value: string): Promise<boolean> {
    if (!isValidKey(key) || typeof value !== 'string') {
        return false;
    }
    const driver = lHost.getSecretDriver();
    const ctx = lHost.resolveContext(current);
    if (!driver || !ctx || (!ctx.hasStableAppId && !ctx.isSys)) {
        return false;
    }
    return driver.set(ctx, key, value);
}

/**
 * --- 删除当前应用的加密记录 ---
 * @param current 当前任务或窗体
 * @param key 非空存储键，最多 128 个 UTF-16 码元
 * @returns 是否删除成功
 */
export async function remove(current: lCore.TCurrent, key: string): Promise<boolean> {
    if (!isValidKey(key)) {
        return false;
    }
    const driver = lHost.getSecretDriver();
    const ctx = lHost.resolveContext(current);
    if (!driver || !ctx || (!ctx.hasStableAppId && !ctx.isSys)) {
        return false;
    }
    return driver.remove(ctx, key);
}

// ================
// --- 内部辅助函数 ---
// ================

function isValidKey(key: string): boolean {
    return typeof key === 'string' && key.length > 0 && key.length <= MAX_KEY_LENGTH;
}
