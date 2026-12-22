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
import * as lTask from './task';
import * as lTool from './tool';

// ================
// --- 公开 API ---
// ================

/**
 * --- 查询当前宿主是否提供数据库能力（Native 为内置 SQLite，WebOS 可接云端库或 OPFS SQLite） ---
 * @returns 是否可用
 */
export function isAvailable(): boolean {
    return lHost.can('db');
}

/**
 * --- 打开当前应用专属隔离数据库（按 config.id 隔离） ---
 * @param current 当前任务或窗体
 * @param name 数据库名，默认为 default
 * @returns 数据库句柄，宿主不支持或打开失败返回 null
 */
export async function openApp(
    current: lCore.TCurrent,
    name: string = 'default'
): Promise<{ 'handleId': string; } | null> {
    const driver = lHost.getDbDriver();
    const ctx = lHost.resolveContext(current);
    if (!driver || !ctx) {
        return null;
    }
    return driver.openApp(ctx, name);
}

/**
 * --- 按 ClickGo 标准虚拟路径打开指定数据库文件（如 /storage/path/to/data.db） ---
 * @param current 当前任务或窗体
 * @param path ClickGo 标准路径
 * @returns 数据库句柄，无权限、宿主不支持或打开失败返回 null
 */
export async function openFile(
    current: lCore.TCurrent,
    path: string
): Promise<{ 'handleId': string; } | null> {
    const driver = lHost.getDbDriver();
    const ctx = lHost.resolveContext(current);
    if (!driver?.openFile || !ctx) {
        return null;
    }
    const normPath = lTool.urlResolve('/', path.replace(/\\/g, '/'));
    const granted = await lTask.checkPermission(ctx.taskId, `fs.${normPath}r`, false);
    if (!granted[0]) {
        return null;
    }
    return driver.openFile(ctx, normPath);
}

/**
 * --- 执行写语句（INSERT / UPDATE / DELETE / DDL） ---
 * @param current 当前任务或窗体
 * @param handleId 数据库句柄 ID
 * @param sql SQL 语句
 * @param params 绑定参数列表
 * @returns 执行结果，失败返回 null
 */
export async function execute(
    current: lCore.TCurrent,
    handleId: string,
    sql: string,
    params: any[] = []
): Promise<Record<string, any> | null> {
    const driver = lHost.getDbDriver();
    const ctx = lHost.resolveContext(current);
    if (!driver || !ctx) {
        return null;
    }
    return driver.execute(ctx, handleId, sql, params);
}

/**
 * --- 执行查询语句（SELECT） ---
 * @param current 当前任务或窗体
 * @param handleId 数据库句柄 ID
 * @param sql SQL 语句
 * @param params 绑定参数列表
 * @returns 查询结果，失败返回 null
 */
export async function query(
    current: lCore.TCurrent,
    handleId: string,
    sql: string,
    params: any[] = []
): Promise<Record<string, any> | null> {
    const driver = lHost.getDbDriver();
    const ctx = lHost.resolveContext(current);
    if (!driver || !ctx) {
        return null;
    }
    return driver.query(ctx, handleId, sql, params);
}

/**
 * --- 关闭已打开的数据库句柄 ---
 * @param current 当前任务或窗体
 * @param handleId 数据库句柄 ID
 * @returns 是否关闭成功
 */
export async function close(current: lCore.TCurrent, handleId: string): Promise<boolean> {
    const driver = lHost.getDbDriver();
    const ctx = lHost.resolveContext(current);
    if (!driver || !ctx) {
        return false;
    }
    return driver.close(ctx, handleId);
}
