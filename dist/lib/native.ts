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
import * as clickgo from '../clickgo';
import * as lCore from './core';
import * as lTask from './task';
import * as lCommandNative from './command/native';
import type * as lNativeStorage from './native/storage';
import * as lNativeEvents from './native/events';

export * as storage from './native/storage';
export * as secret from './native/secret';
export { checkUpdates, downloadUpdate, installUpdate, getUpdateState, onUpdateState } from './native/update';
export type { IUpdateState, IUpdateProgress } from './native/update';
export type { INativeLaunchEvent, INativeOpenFilesInfo, TNativeOpenFilesSource } from './native/events';

// ================
// --- 公开类型 ---
// ================

/** --- 宿主权限范围约束，可限定路径、URL、主机端口或业务自定义资源 --- */
export interface IPermissionScope {
    'paths'?: string[];
    'urls'?: string[];
    'hosts'?: string[];
    'resources'?: string[];
    'deny'?: string[];
}

/** --- 宿主权限规则：支持点分简写字符串（如 net.*、root）或带范围的对象 --- */
export type TPermissionRule = string | {
    'allow': string;
    'scope'?: IPermissionScope;
} | {
    'deny': string;
    'scope'?: IPermissionScope;
};

/** --- 任务在 Rust 宿主侧注册后的会话快照 --- */
export interface IRegisteredSession {
    'sessionToken': string;
    'taskId': string;
    'appId': string;
    'granted': TPermissionRule[];
    'pending': TPermissionRule[];
}

/** --- 本地 MCP 客户端连接设置 --- */
export interface IMcpInfo {
    'transport': 'streamable-http';
    'url': string;
    'token': string;
}

/** --- 当前 Native 的公开进程入口，不包含 HTTP 连接凭据 --- */
export interface ICommandEntry {
    'name': string;
    'platform': string;
    'command': string;
    'args': string[];
    'startup': 'existing' | 'auto';
    'mcp': { 'enabled': boolean; 'discovery': boolean; };
}

/** --- 托盘菜单项配置 --- */
export interface ITrayMenuItem {
    'id': string;
    'label'?: string;
    'disabled'?: boolean;
    'checked'?: boolean;
    'separator'?: boolean;
}

interface IHostBridge {
    'protocolVersion': string;
    'meta'?: {
        'platform'?: NodeJS.Platform;
        'frame'?: boolean;
    };
    takeBootToken(): string | null;
    invoke(sessionToken: string, command: string, payload?: Record<string, any>): Promise<any>;
    on(eventName: string, handler: (payload: any) => void, taskId?: string | null): () => void;
    off(eventName: string, handler: (payload: any) => void): void;
}

// ================
// --- 内部状态 ---
// ================

/** --- 系统级 ID --- */
let sysId = '';
/** --- 宿主一次性颁发的 Boot 令牌 --- */
let bootToken = '';
/** --- 每个 ClickGo 任务对应的 Rust 宿主隔离会话 --- */
const taskSessions = new Map<string, IRegisteredSession>();
/** --- 用户添加的监听表（taskId -> key -> handler） --- */
const methods: Record<string, Record<string, {
    'once': boolean;
    'handler': (...param: any[]) => any | Promise<any>;
    'unsubscribe'?: () => void;
}>> = {};

let inited = false;
let hostReady = false;
let resumeEvents: (() => void) | null = null;

const nativeFromBase64 = (Uint8Array as unknown as {
    'fromBase64'?: (b64: string) => Uint8Array;
}).fromBase64;
const nativeToBase64 = (Uint8Array.prototype as unknown as {
    'toBase64'?: () => string;
}).toBase64;

function bytesToBase64(bytes: Uint8Array): string {
    if (typeof nativeToBase64 === 'function') {
        return nativeToBase64.call(bytes);
    }
    const chunks: string[] = [];
    const step = 0x8000;
    for (let i = 0; i < bytes.length; i += step) {
        chunks.push(String.fromCharCode(...bytes.subarray(i, i + step)));
    }
    return btoa(chunks.join(''));
}

function base64ToBytes(b64: string): Uint8Array {
    if (typeof nativeFromBase64 === 'function') {
        return nativeFromBase64.call(Uint8Array, b64);
    }
    const raw = atob(b64);
    const out = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; ++i) {
        out[i] = raw.charCodeAt(i);
    }
    return out;
}

function getHostBridge(): IHostBridge | null {
    const bridge = (window as any).__CLICKGO_HOST__ as IHostBridge | undefined;
    return bridge ?? null;
}

function ensureBootToken(): string {
    if (bootToken) {
        return bootToken;
    }
    const bridge = getHostBridge();
    if (!bridge) {
        return '';
    }
    const taken = bridge.takeBootToken();
    if (taken) {
        bootToken = taken;
    }
    return bootToken;
}

function resolveTaskId(current: lCore.TCurrent): string {
    return typeof current === 'string' ? current : current.taskId;
}

function resolveSessionToken(current: lCore.TCurrent): string {
    const id = resolveTaskId(current);
    if (id === sysId) {
        return ensureBootToken();
    }
    return taskSessions.get(id)?.sessionToken ?? '';
}

function mapHostEventName(name: string): string {
    if (name === 'maximize') {
        return 'window.maximize';
    }
    if (name === 'unmaximize') {
        return 'window.unmaximize';
    }
    if (name === 'close-request') {
        return 'window.closeRequested';
    }
    if (name === 'update-state') {
        return 'update.state';
    }
    return name;
}

/**
 * --- 将宿主返回的操作系统路径转为 ClickGo 统一路径（Windows 盘符 C:\a\b 转为 /c/a/b） ---
 * @param rawPath 宿主原生路径
 * @returns 以 / 开头的 ClickGo 路径（不含 /storage 前缀）
 */
export function parsePath(rawPath: string): string {
    const cleaned = rawPath.replace(/^\\\\\?\\/, '');
    const norm = cleaned.replace(/\\/g, '/');
    const winMatch = /^([A-Za-z]):(?:\/(.*))?$/.exec(norm);
    if (winMatch) {
        const drive = winMatch[1].toLowerCase();
        const rest = winMatch[2] ?? '';
        return rest ? `/${drive}/${rest}` : `/${drive}/`;
    }
    return rawPath;
}

/**
 * --- 将 ClickGo 统一路径转为宿主操作系统路径（Windows 下 /c/a/b 转为 C:\a\b） ---
 * @param cgPath ClickGo 路径（不含 /storage 前缀）
 * @returns 供宿主原生接口使用的系统路径
 */
export function formatPath(cgPath: string): string {
    if (clickgo.getPlatform() !== 'win32') {
        return cgPath;
    }
    if (cgPath === '/') {
        return cgPath;
    }
    const driveColon = /^\/?([A-Za-z]):(?:[\\/](.*))?$/.exec(cgPath);
    if (driveColon) {
        const rest = (driveColon[2] ?? '').replace(/\//g, '\\');
        return `${driveColon[1].toUpperCase()}:\\${rest}`;
    }
    const cgDrive = /^\/([A-Za-z])(?:\/(.*))?$/.exec(cgPath);
    if (cgDrive) {
        const rest = (cgDrive[2] ?? '').replace(/\//g, '\\');
        return `${cgDrive[1].toUpperCase()}:\\${rest}`;
    }
    return cgPath.replace(/\//g, '\\');
}

// ================
// --- 公开 API ---
// ================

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
 * --- 初始化 Native 桥接并订阅全局系统启动与文件打开事件 ---
 * @returns 无返回值
 */
export function init(): void {
    if (inited) {
        return;
    }
    inited = true;
    const bridge = getHostBridge();
    if (!bridge) {
        return;
    }
    ensureBootToken();
    resumeEvents = lNativeEvents.createNativeEventDispatcher({
        'ready': () => hostReady && clickgo.isNative(),
        'read': async () => {
            const token = ensureBootToken();
            if (!token) {
                return null;
            }
            try {
                const list = await bridge.invoke(token, 'system.events.drain', {});
                return Array.isArray(list) ? list as lNativeEvents.TNativeEvent[] : null;
            }
            catch {
                return null;
            }
        },
        'dispatch': async (event: lNativeEvents.TNativeEvent) => {
            if (event.type === 'launch') {
                await lCore.trigger('nativeLaunch', sysId, event.event);
            }
            else if (event.type === 'openFiles') {
                await lCore.trigger('nativeOpenFiles', sysId, {
                    'paths': Array.isArray(event.paths) ? event.paths.map(parsePath) : [],
                    'info': event.info,
                });
            }
        },
        'error': () => {},
    });
    bridge.on('system.events.notify', () => {
        resumeEvents?.();
    });
    bridge.on('system.launch', (ev: lNativeEvents.INativeLaunchEvent) => {
        void lCore.trigger('nativeLaunch', sysId, ev).catch(() => {});
    });
    bridge.on('system.openFiles', (ev: {
        'paths': string[];
        'source'?: lNativeEvents.TNativeOpenFilesSource;
        'requestId'?: number;
    }) => {
        if (!Array.isArray(ev?.paths)) {
            return;
        }
        void lCore.trigger('nativeOpenFiles', sysId, {
            'paths': ev.paths.map(parsePath),
            'info': {
                'requestId': ev.requestId ?? 0,
                'source': ev.source ?? 'drop',
            },
        }).catch(() => {});
    });
    bridge.on('host.command.request', (req: lCommandNative.IRequest) => {
        if (!req || typeof req.id !== 'string' || typeof req.method !== 'string') {
            return;
        }
        void lCommandNative.invoke(req).then((result) => {
            const token = ensureBootToken();
            if (!token) {
                return;
            }
            return bridge.invoke(token, 'host.command.reply', {
                'id': req.id,
                'result': result,
            });
        }).catch(() => {});
    });
}

/**
 * --- 完成宿主业务初始化，预留给 Boot 完成后调用并拉取冷启动暂存事件 ---
 * @param current 系统级 ID
 * @returns 无返回值
 */
export function ready(current: string): void {
    if (current !== sysId) {
        return;
    }
    init();
    hostReady = true;
    resumeEvents?.();
}

/**
 * --- 为新启动的 ClickGo 任务向 Rust 宿主注册隔离会话 ---
 * @param current 仅支持 sysId
 * @param taskId 任务 ID
 * @param appId 应用固定 ID
 * @param permissions 申请的权限规则列表
 * @returns 注册后的会话快照，非 Native 环境返回 null
 */
export async function registerTaskSession(
    current: string,
    taskId: string,
    appId: string,
    permissions: TPermissionRule[] = []
): Promise<IRegisteredSession | null> {
    if (current !== sysId || !clickgo.isNative()) {
        return null;
    }
    const token = ensureBootToken();
    const bridge = getHostBridge();
    if (!bridge || !token) {
        return null;
    }
    const reg = await bridge.invoke(token, 'host.session.register', {
        'taskId': taskId,
        'appId': appId,
        'permissions': permissions,
    }) as IRegisteredSession;
    taskSessions.set(taskId, reg);
    return reg;
}

/**
 * --- 派生一个受限子会话（需调用方持有 host.session.register 或 root 权限） ---
 * @param current 调用任务
 * @param taskId 子任务 ID
 * @param appId 子应用 ID
 * @param permissions 子会话申请的权限规则列表
 * @returns 注册后的会话快照；失败抛出宿主错误或返回 null
 */
export async function registerChildSession(
    current: lCore.TCurrent,
    taskId: string,
    appId: string,
    permissions: TPermissionRule[] = []
): Promise<IRegisteredSession | null> {
    if (!clickgo.isNative()) {
        return null;
    }
    const reg = await invoke(current, 'host.session.register', {
        'taskId': taskId,
        'appId': appId,
        'permissions': permissions,
    }) as IRegisteredSession | null;
    if (reg) {
        taskSessions.set(taskId, reg);
    }
    return reg;
}

/**
 * --- 读取指定任务已注册的宿主会话信息（不含令牌原文） ---
 * @param current 任务或窗体
 * @returns 会话元数据；未注册时返回 null
 */
export function getSession(current: lCore.TCurrent): Omit<IRegisteredSession, 'sessionToken'> | null {
    const reg = taskSessions.get(resolveTaskId(current));
    if (!reg) {
        return null;
    }
    return {
        'taskId': reg.taskId,
        'appId': reg.appId,
        'granted': reg.granted,
        'pending': reg.pending,
    };
}

/**
 * --- 注销结束任务的宿主会话并自动释放其名下全部句柄 ---
 * @param current 仅支持 sysId
 * @param taskId 已结束的任务 ID
 * @returns 无返回值
 */
export async function unregisterTaskSession(current: string, taskId: string): Promise<void> {
    if (current !== sysId || !clickgo.isNative()) {
        return;
    }
    taskSessions.delete(taskId);
    const token = ensureBootToken();
    const bridge = getHostBridge();
    if (!bridge || !token) {
        return;
    }
    try {
        await bridge.invoke(token, 'host.session.unregister', { 'taskId': taskId });
    }
    catch {}
}

/**
 * --- 按当前任务的 sessionToken 向 Rust 宿主调用域点分命令 ---
 * @param current 当前任务、窗体或 sysId
 * @param command 域点分命令名，如 fs.readText 或 ext.demo.daemonStatus
 * @param payload JSON 请求参数
 * @returns 命令返回数据，非 Native 环境返回 null
 */
export async function invoke(
    current: lCore.TCurrent,
    command: string,
    payload: Record<string, any> = {}
): Promise<any> {
    if (!clickgo.isNative()) {
        return null;
    }
    const bridge = getHostBridge();
    const token = resolveSessionToken(current);
    if (!bridge || !token) {
        return null;
    }
    return bridge.invoke(token, command, payload);
}

/**
 * --- 向宿主发送系统级指令（仅 sysId 可调用） ---
 * @param current 仅支持 sysId
 * @param command 域点分命令名
 * @param payload JSON 请求参数
 * @returns 命令返回数据
 */
export async function invokeSys(
    current: string,
    command: string,
    payload: Record<string, any> = {}
): Promise<any> {
    if (current !== sysId) {
        return null;
    }
    return invoke(sysId, command, payload);
}

/**
 * --- 监听 Rust 宿主推送的事件，按任务 ID 自动隔离 ---
 * @param current 当前任务或窗体
 * @param name 事件名
 * @param handler 回调函数
 * @param once 是否只触发一次
 * @param formId 限定某个窗体，窗体关闭时自动解绑
 */
export function on(
    current: lCore.TCurrent,
    name: string,
    handler: (...param: any[]) => any | Promise<any>,
    once: boolean = false,
    formId?: string
): void {
    const taskId = resolveTaskId(current);
    if (taskId !== sysId && !lTask.getOrigin(taskId) && !taskSessions.has(taskId)) {
        return;
    }
    if (!methods[taskId]) {
        methods[taskId] = {};
    }
    const key = name + '-' + (formId ? formId.toString() : '');
    methods[taskId][key]?.unsubscribe?.();

    const bridge = getHostBridge();
    const hostEvent = mapHostEventName(name);
    let unsubscribe: (() => void) | undefined;
    if (bridge) {
        const wrapper = (payload: any): void => {
            void handler(payload);
            if (once) {
                off(taskId, name, formId);
            }
        };
        unsubscribe = bridge.on(hostEvent, wrapper, taskId === sysId ? null : taskId);
    }

    methods[taskId][key] = {
        'once': once,
        'handler': handler,
        'unsubscribe': unsubscribe,
    };
}

/**
 * --- 监听宿主事件（仅触发一次） ---
 * @param current 当前任务或窗体
 * @param name 事件名
 * @param handler 回调函数
 * @param formId 限定某个窗体
 */
export function once(
    current: lCore.TCurrent,
    name: string,
    handler: (...param: any[]) => any | Promise<any>,
    formId?: string
): void {
    on(current, name, handler, true, formId);
}

/**
 * --- 解除宿主事件监听 ---
 * @param current 当前任务或窗体
 * @param name 事件名
 * @param formId 限定某个窗体
 */
export function off(current: lCore.TCurrent, name: string, formId?: string): void {
    const taskId = resolveTaskId(current);
    if (!methods[taskId]) {
        return;
    }
    const key = name + '-' + (formId ? formId.toString() : '');
    if (!methods[taskId][key]) {
        return;
    }
    methods[taskId][key].unsubscribe?.();
    delete methods[taskId][key];
}

/**
 * --- 清除某个窗体或某个任务的全部宿主事件监听 ---
 * @param taskId 任务或窗体
 * @param formId 窗体 ID，留空则清除整个任务的所有监听
 */
export function clear(taskId: lCore.TCurrent, formId?: string): void {
    const id = resolveTaskId(taskId);
    if (!methods[id]) {
        return;
    }
    if (!formId) {
        for (const key in methods[id]) {
            methods[id][key].unsubscribe?.();
        }
        delete methods[id];
        return;
    }
    for (const key in methods[id]) {
        if (!key.endsWith('-' + formId.toString())) {
            continue;
        }
        methods[id][key].unsubscribe?.();
        delete methods[id][key];
    }
}

/**
 * --- 获取当前宿主事件监听统计 ---
 * @param taskId 指定任务，留空返回全部
 * @returns 按任务和窗体汇总的监听计数
 */
export function getListenerList(taskId?: lCore.TCurrent): Record<string, Record<string, Record<string, number>>> {
    const targetId = taskId === undefined ? undefined : resolveTaskId(taskId);
    const rtn: Record<string, Record<string, Record<string, number>>> = {};
    for (const tid in methods) {
        if (targetId && tid !== targetId) {
            continue;
        }
        rtn[tid] = {};
        for (const key in methods[tid]) {
            const lio = key.lastIndexOf('-');
            const name = key.slice(0, lio);
            const fid = key.slice(lio + 1);
            if (!rtn[tid][fid]) {
                rtn[tid][fid] = {};
            }
            rtn[tid][fid][name] = (rtn[tid][fid][name] ?? 0) + 1;
        }
    }
    return rtn;
}

// ================
// --- 宿主与权限 ---
// ================

/** --- 读取宿主及当前会话信息 --- */
export function getHostInfo(current: lCore.TCurrent): Promise<Record<string, any> | null> {
    return invoke(current, 'host.info');
}

/** --- 校验当前会话是否拥有某权限或资源范围 --- */
export function checkPermission(
    current: lCore.TCurrent,
    payload: { 'action': string; 'path'?: string; 'url'?: string; 'host'?: string; 'resource'?: string; }
): Promise<{ 'allowed': boolean; 'error'?: { 'code': string; 'message': string; }; } | null> {
    return invoke(current, 'host.permission.check', payload);
}

/** --- 弹窗向用户动态申请额外权限 --- */
export function requestPermission(
    current: lCore.TCurrent,
    rules: TPermissionRule[],
    reason?: string
): Promise<{ 'approved': boolean; 'granted'?: TPermissionRule[]; } | null> {
    return invoke(current, 'host.permission.request', {
        'rules': rules,
        'reason': reason,
    });
}

// ================
// --- 窗口控制 ---
// ================

/** --- 直接退出整个 Native 进程 --- */
export async function quit(current: lCore.TCurrent): Promise<boolean> {
    if (!clickgo.isNative()) {
        return false;
    }
    await invoke(current, 'host.quit');
    return true;
}

/** --- 关闭当前 Native 实体窗体（quitOnClose=false 时保留托盘与 Rust 后台） --- */
export async function close(current: lCore.TCurrent): Promise<boolean> {
    if (!clickgo.isNative()) {
        return false;
    }
    await invoke(current, 'window.close');
    return true;
}

/** --- 设置实体窗体逻辑尺寸，可选同时居中 --- */
export async function size(
    current: lCore.TCurrent,
    width: number,
    height: number,
    center: boolean = false
): Promise<boolean> {
    if (!clickgo.isNative()) {
        return false;
    }
    await invoke(current, 'window.setSize', {
        'width': width,
        'height': height,
        'center': center,
    });
    return true;
}

/** --- 设置实体窗体最小尺寸，0 表示不限制对应方向 --- */
export async function minSize(current: lCore.TCurrent, width: number, height: number): Promise<boolean> {
    if (!clickgo.isNative() || !Number.isInteger(width) || !Number.isInteger(height) || (width < 0) || (height < 0)) {
        return false;
    }
    await invoke(current, 'window.setMinSize', {
        'width': width,
        'height': height,
    });
    return true;
}

/** --- 最大化实体窗体 --- */
export async function max(current: lCore.TCurrent): Promise<boolean> {
    if (!clickgo.isNative()) {
        return false;
    }
    await invoke(current, 'window.maximize');
    return true;
}

/** --- 最小化实体窗体 --- */
export async function min(current: lCore.TCurrent): Promise<boolean> {
    if (!clickgo.isNative()) {
        return false;
    }
    await invoke(current, 'window.minimize');
    return true;
}

/** --- 取消最大化 --- */
export async function unmaximize(current: lCore.TCurrent): Promise<boolean> {
    if (!clickgo.isNative()) {
        return false;
    }
    await invoke(current, 'window.unmaximize');
    return true;
}

/** --- 从最小化或最大化还原实体窗体 --- */
export async function restore(current: lCore.TCurrent): Promise<boolean> {
    if (!clickgo.isNative()) {
        return false;
    }
    await invoke(current, 'window.restore');
    return true;
}

/** --- 切换实体窗体最大化状态 --- */
export async function toggleMaximize(current: lCore.TCurrent): Promise<boolean> {
    if (!clickgo.isNative()) {
        return false;
    }
    await invoke(current, 'window.toggleMaximize');
    return true;
}

/** --- 触发操作系统原生无边框窗口拖拽 --- */
export async function startDragging(current: lCore.TCurrent): Promise<boolean> {
    if (!clickgo.isNative()) {
        return false;
    }
    await invoke(current, 'window.startDragging');
    return true;
}

/** --- 激活并聚焦实体窗体 --- */
export async function activate(current: lCore.TCurrent): Promise<boolean> {
    if (!clickgo.isNative()) {
        return false;
    }
    await invoke(current, 'window.activate');
    return true;
}

/** --- 设置实体窗体是否允许最大化 --- */
export async function maximizable(current: lCore.TCurrent, val: boolean): Promise<boolean> {
    if (!clickgo.isNative()) {
        return false;
    }
    await invoke(current, 'window.maximizable', { 'value': val });
    return true;
}

/** --- 从启动页尺寸展开至配置的主窗体尺寸 --- */
export async function enterMain(current: lCore.TCurrent): Promise<boolean> {
    if (!clickgo.isNative()) {
        return false;
    }
    await invoke(current, 'window.enterMain');
    return true;
}

/** --- 设置实体窗体标题 --- */
export async function setTitle(current: lCore.TCurrent, title: string): Promise<boolean> {
    if (!clickgo.isNative()) {
        return false;
    }
    await invoke(current, 'window.setTitle', { 'title': title });
    return true;
}

/** --- 获取实体窗体状态快照（最大化、最小化、可见性与尺寸） --- */
export function getWindowState(current: lCore.TCurrent): Promise<Record<string, any> | null> {
    return invoke(current, 'window.state');
}

/** --- 判断实体窗体当前是否处于最大化状态 --- */
export async function isMax(current: lCore.TCurrent = sysId): Promise<boolean> {
    if (!clickgo.isNative()) {
        return false;
    }
    return Boolean(await invoke(current, 'window.isMax'));
}

/** --- 测试与宿主的连通性 --- */
export async function ping(val: string): Promise<string> {
    if (!clickgo.isNative()) {
        return '';
    }
    const info = await invoke(sysId, 'host.info');
    return info ? val : '';
}

// ================
// --- 对话框与系统 ---
// ================

/** --- 弹出原生文件/目录选择框，选中路径会自动获得临时单文件读取授权 --- */
export async function open(options: {
    'title'?: string;
    'path'?: string;
    'filters'?: Array<{ 'name': string; 'accept': string[]; }>;
    'props'?: { 'file'?: boolean; 'directory'?: boolean; 'multi'?: boolean; };
} = {}, current: lCore.TCurrent = sysId): Promise<string[] | null> {
    if (!clickgo.isNative()) {
        return null;
    }
    const res = await invoke(current, 'system.dialog.open', {
        'title': options.title,
        'path': options.path ? formatPath(options.path) : undefined,
        'filters': options.filters ?? [],
        'directory': Boolean(options.props?.directory),
        'multiple': Boolean(options.props?.multi),
    });
    return Array.isArray(res) && res.length > 0
        ? res.filter((item): item is string => typeof item === 'string').map(parsePath)
        : null;
}

/** --- 弹出原生文件保存框，选中路径会自动获得临时单文件写入授权 --- */
export async function save(options: {
    'title'?: string;
    'defaultName'?: string;
    'path'?: string;
    'filters'?: Array<{ 'name': string; 'accept': string[]; }>;
} = {}, current: lCore.TCurrent = sysId): Promise<string | null> {
    if (!clickgo.isNative()) {
        return null;
    }
    const res = await invoke(current, 'system.dialog.save', {
        'title': options.title,
        'defaultName': options.defaultName,
        'path': options.path ? formatPath(options.path) : undefined,
        'filters': options.filters ?? [],
    });
    return typeof res === 'string' ? parsePath(res) : null;
}

/** --- 弹出系统原生通知 --- */
export async function notify(current: lCore.TCurrent, title: string, body: string): Promise<boolean> {
    if (!clickgo.isNative()) {
        return false;
    }
    return await invoke(current, 'system.notify', { 'title': title, 'body': body }) === true;
}

/** --- 弹出操作系统原生消息框，返回点击按钮索引（0=确认/主按钮，1=取消/次按钮） --- */
export async function dialog(options: string | {
    'type'?: 'info' | 'error' | 'question' | 'warning';
    'title'?: string;
    'message'?: string;
    'detail'?: string;
    'buttons'?: string[];
} = {}, current: lCore.TCurrent = sysId): Promise<number> {
    if (!clickgo.isNative()) {
        return 0;
    }
    const payload = typeof options === 'string'
        ? { 'message': options }
        : {
            'type': options.type,
            'title': options.title,
            'message': options.message ?? '',
            'detail': options.detail,
            'buttons': options.buttons ?? [],
        };
    const idx = await invoke(current, 'system.dialog.message', payload);
    return typeof idx === 'number' ? idx : 0;
}

/** --- 使用系统默认浏览器或关联程序打开 URL --- */
export async function openUrl(current: lCore.TCurrent, url: string): Promise<boolean> {
    if (!clickgo.isNative()) {
        return false;
    }
    return await invoke(current, 'system.openUrl', { 'url': url }) === true;
}

/** --- 系统剪贴板读写 --- */
export const clipboard = {
    readText: (current: lCore.TCurrent): Promise<string | null> =>
        invoke(current, 'system.clipboard.readText'),
    writeText: async (current: lCore.TCurrent, text: string): Promise<boolean> =>
        await invoke(current, 'system.clipboard.writeText', { 'text': text }) === true,
};

/** --- 开机自启配置 --- */
export const autostart = {
    get: async (current: lCore.TCurrent): Promise<boolean> =>
        await invoke(current, 'system.autostart.get') === true,
    set: async (current: lCore.TCurrent, enabled: boolean): Promise<boolean> =>
        await invoke(current, 'system.autostart.set', { 'enabled': enabled }) === true,
};

// ================
// --- 领域化子模块 ---
// ================

/** --- 系统托盘控制 --- */
export const tray = {
    update: (current: lCore.TCurrent, opts: { 'tooltip'?: string; 'menu'?: ITrayMenuItem[]; }): Promise<boolean> =>
        invoke(current, 'tray.update', opts),
};

/** --- 本地文件系统、哈希与防抖监听 --- */
export const fs = {
    stat: (current: lCore.TCurrent, path: string): Promise<Record<string, any> | null> =>
        invoke(current, 'fs.stat', { 'path': formatPath(path) }),
    readText: (current: lCore.TCurrent, path: string): Promise<string | null> =>
        invoke(current, 'fs.readText', { 'path': formatPath(path) }),
    writeText: (
        current: lCore.TCurrent, path: string, content: string, createParents: boolean = true
    ): Promise<boolean> => invoke(current, 'fs.writeText', {
        'path': formatPath(path), 'content': content, 'createParents': createParents,
    }),
    readBase64: (current: lCore.TCurrent, path: string): Promise<string | null> =>
        invoke(current, 'fs.readBase64', { 'path': formatPath(path) }),
    writeBase64: (
        current: lCore.TCurrent, path: string, dataBase64: string, createParents: boolean = true
    ): Promise<boolean> => invoke(current, 'fs.writeBase64', {
        'path': formatPath(path), 'dataBase64': dataBase64, 'createParents': createParents,
    }),
    readBytes: async (current: lCore.TCurrent, path: string): Promise<Uint8Array | null> => {
        const b64 = await invoke(current, 'fs.readBase64', { 'path': formatPath(path) });
        return typeof b64 === 'string' ? base64ToBytes(b64) : null;
    },
    writeBytes: (
        current: lCore.TCurrent,
        path: string,
        data: Uint8Array | ArrayBuffer,
        createParents: boolean = true
    ): Promise<boolean> => {
        const bytes = data instanceof Uint8Array ? data : new Uint8Array(data);
        return invoke(current, 'fs.writeBase64', {
            'path': formatPath(path), 'dataBase64': bytesToBase64(bytes), 'createParents': createParents,
        });
    },
    rename: (current: lCore.TCurrent, from: string, to: string): Promise<boolean> =>
        invoke(current, 'fs.rename', { 'from': formatPath(from), 'to': formatPath(to) }),
    copyFile: (current: lCore.TCurrent, from: string, to: string): Promise<boolean> =>
        invoke(current, 'fs.copyFile', { 'from': formatPath(from), 'to': formatPath(to) }),
    readChunk: (
        current: lCore.TCurrent, path: string, offset: number, length: number
    ): Promise<Record<string, any> | null> => invoke(current, 'fs.readChunk', {
        'path': formatPath(path), 'offset': offset, 'length': length,
    }),
    listDir: (current: lCore.TCurrent, path: string): Promise<Array<Record<string, any>> | null> =>
        invoke(current, 'fs.listDir', { 'path': formatPath(path) }),
    mkdir: (current: lCore.TCurrent, path: string, recursive: boolean = true): Promise<boolean> =>
        invoke(current, 'fs.mkdir', { 'path': formatPath(path), 'recursive': recursive }),
    remove: (current: lCore.TCurrent, path: string, recursive: boolean = false): Promise<boolean> =>
        invoke(current, 'fs.remove', { 'path': formatPath(path), 'recursive': recursive }),
    hash: (current: lCore.TCurrent, path: string, algorithm: 'blake3' | 'sha256' = 'blake3'): Promise<string | null> =>
        invoke(current, 'fs.hash', { 'path': formatPath(path), 'algorithm': algorithm }),
    watch: (current: lCore.TCurrent, opts: { 'path': string; 'recursive'?: boolean; 'debounceMs'?: number; 'ignore'?: string[]; }): Promise<{ 'handleId': string; } | null> =>
        invoke(current, 'fs.watch', { ...opts, 'path': formatPath(opts.path) }),
    unwatch: (current: lCore.TCurrent, handleId: string): Promise<boolean> =>
        invoke(current, 'fs.unwatch', { 'handleId': handleId }),
};

/** --- 本地内置 SQLite（支持按 appId 自动隔离与外部文件） --- */
export const db = {
    openApp: (current: lCore.TCurrent, name: string = 'default'): Promise<{ 'handleId': string; } | null> =>
        invoke(current, 'db.openApp', { 'name': name }),
    openFile: (current: lCore.TCurrent, path: string): Promise<{ 'handleId': string; } | null> =>
        invoke(current, 'db.openFile', { 'path': formatPath(path) }),
    execute: (
        current: lCore.TCurrent, handleId: string, sql: string, params: any[] = []
    ): Promise<Record<string, any> | null> => invoke(current, 'db.execute', {
        'handleId': handleId, 'sql': sql, 'params': params,
    }),
    query: (
        current: lCore.TCurrent, handleId: string, sql: string, params: any[] = []
    ): Promise<Record<string, any> | null> => invoke(current, 'db.query', {
        'handleId': handleId, 'sql': sql, 'params': params,
    }),
    close: (current: lCore.TCurrent, handleId: string): Promise<boolean> =>
        invoke(current, 'db.close', { 'handleId': handleId }),
};

/** --- 原生网络（绕过 CORS 的 HTTP、流式上传下载、WebSocket 与 TCP） --- */
export const net = {
    httpRequest: (current: lCore.TCurrent, opts: Record<string, any>): Promise<Record<string, any> | null> =>
        invoke(current, 'net.http.request', opts),
    httpDownload: (current: lCore.TCurrent, opts: Record<string, any>): Promise<Record<string, any> | null> =>
        invoke(current, 'net.http.download', opts),
    httpUpload: (current: lCore.TCurrent, opts: Record<string, any>): Promise<Record<string, any> | null> =>
        invoke(current, 'net.http.upload', opts),
    wsConnect: (current: lCore.TCurrent, url: string, headers: Record<string, string> = {}): Promise<{ 'handleId': string; } | null> =>
        invoke(current, 'net.ws.connect', { 'url': url, 'headers': headers }),
    wsSend: (current: lCore.TCurrent, handleId: string, payload: { 'text'?: string; 'dataBase64'?: string; }): Promise<boolean> =>
        invoke(current, 'net.ws.send', { 'handleId': handleId, ...payload }),
    wsClose: (current: lCore.TCurrent, handleId: string): Promise<boolean> =>
        invoke(current, 'net.ws.close', { 'handleId': handleId }),
    tcpListen: (current: lCore.TCurrent, addr: string): Promise<{ 'handleId': string; 'localAddr': string; } | null> =>
        invoke(current, 'net.tcp.listen', { 'addr': addr }),
    tcpConnect: (current: lCore.TCurrent, addr: string): Promise<{ 'handleId': string; } | null> =>
        invoke(current, 'net.tcp.connect', { 'addr': addr }),
    tcpWrite: (current: lCore.TCurrent, handleId: string, text: string): Promise<boolean> =>
        invoke(current, 'net.tcp.write', { 'handleId': handleId, 'text': text }),
    tcpClose: (current: lCore.TCurrent, handleId: string): Promise<boolean> =>
        invoke(current, 'net.tcp.close', { 'handleId': handleId }),
};

/** --- 开发者自定义 Rust 扩展命令调用入口（ext.<namespace>.<action>） --- */
export const ext = {
    invoke: (current: lCore.TCurrent, command: string, payload: Record<string, any> = {}): Promise<any> =>
        invoke(current, command, payload),
};

// ================
// --- 持久存储与 MCP ---
// ================

/**
 * --- 按当前任务在宿主侧绑定的固定 App ID 访问持久存储与密钥服务 ---
 * @internal
 * @hidden
 */
export async function callPersistence(
    current: lCore.TCurrent,
    area: 'storage' | 'secret',
    action: 'get' | 'set' | 'remove' | 'isAvailable',
    key?: string,
    value?: lNativeStorage.TJson
): Promise<lNativeStorage.IStoredValue | string | boolean | null> {
    if (!clickgo.isNative()) {
        return false;
    }
    const taskId = resolveTaskId(current);
    const task = lTask.getOrigin(taskId);
    if (!task || task.ending) {
        return false;
    }
    if ((area !== 'secret' || action !== 'isAvailable') && !task.appId) {
        return false;
    }
    try {
        if (area === 'storage') {
            if (action === 'get') {
                const res = await invoke(current, 'storage.get', { 'key': key });
                if (res === undefined) {
                    return false;
                }
                return res?.exists ? { 'value': res.value } : null;
            }
            if (action === 'set') {
                return await invoke(current, 'storage.set', { 'key': key, 'value': value }) === true;
            }
            if (action === 'remove') {
                return await invoke(current, 'storage.remove', { 'key': key }) === true;
            }
        }
        else if (area === 'secret') {
            if (action === 'isAvailable') {
                return await invoke(current, 'secret.isAvailable') === true;
            }
            if (action === 'get') {
                const res = await invoke(current, 'secret.get', { 'key': key });
                if (res === undefined) {
                    return false;
                }
                return typeof res === 'string' ? res.replace(/\\/g, '/') : null;
            }
            if (action === 'set') {
                return await invoke(current, 'secret.set', { 'key': key, 'value': value }) === true;
            }
            if (action === 'remove') {
                return await invoke(current, 'secret.remove', { 'key': key }) === true;
            }
        }
    }
    catch {
        return false;
    }
    return false;
}

/** --- 读取本地 MCP 服务连接设置 --- */
export async function getMcpInfo(current: lCore.TCurrent): Promise<IMcpInfo | null | false> {
    if (!clickgo.isNative()) {
        return null;
    }
    if (!(await lTask.checkPermission(current, 'root', false))[0]) {
        return false;
    }
    try {
        const info = await invoke(current, 'mcp.info');
        return info ?? null;
    }
    catch {
        return false;
    }
}

/** --- 取得软件自身的 CLI/stdio 入口信息 --- */
export async function getCommandEntry(): Promise<ICommandEntry | null> {
    if (!clickgo.isNative()) {
        return null;
    }
    const bridge = getHostBridge();
    const token = ensureBootToken();
    if (!bridge || !token) {
        return null;
    }
    try {
        const res = await bridge.invoke(token, 'host.commandEntry', {});
        return res ?? null;
    }
    catch {
        return null;
    }
}

/** --- 软件更新动作入口（要求 root 权限，走宿主 update.* 协议） --- */
export async function invokeUpdate(
    current: lCore.TCurrent,
    action: 'check' | 'download' | 'install' | 'state'
): Promise<import('./native/update').IUpdateState | null | false> {
    if (!clickgo.isNative()) {
        return null;
    }
    if (!(await lTask.checkPermission(current, 'root', false))[0]) {
        return false;
    }
    try {
        const res = await invoke(current, `update.${action}`);
        return (res as import('./native/update').IUpdateState | null) ?? null;
    }
    catch (err: any) {
        if (err?.code === 'NOT_FOUND') {
            return null;
        }
        return false;
    }
}
