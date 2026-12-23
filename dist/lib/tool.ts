import * as lToolHelper from './tool/helper.js';
export { decodeText, encodeText } from './tool/encoding.js';
export type { TTextEncoding, ITextEncoding, IDecodedText } from './tool/encoding.js';
export { createDraft } from './tool/draft.js';
export type { IDraft, IDraftOptions } from './tool/draft.js';
export { parseVersion, compareVersion, isNewerVersion, parseUpdateFeed } from './tool/version.js';
export type { IParsedVersion, IUpdateFeed, IUpdateFeedCga, IUpdateFeedPlatform } from './tool/version.js';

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

/**
 * --- 运行 iife 代码 ---
 * @param code iife 代码
 * @returns 模块对象
 */
export function runIife(code: string): any {
    return lToolHelper.runIife(code);
}

/** --- 图片压缩参数，未指定大小上限时仅使用第一档质量 --- */
export interface ICompressorOptions {
    /** --- 最大宽度，默认无限 --- */
    'maxWidth'?: number;
    /** --- 最高高度，默认无限 --- */
    'maxHeight'?: number;
    /** --- 编码质量，取值 0 至 1，默认 0.8；数组按顺序尝试，仅 JPEG/WebP 支持调节质量 --- */
    'quality'?: number | readonly number[];
    /** --- 输出格式，默认 auto 保留压缩器的自动选择；JPEG 的透明区域填白 --- */
    'mimeType'?: 'auto' | 'image/jpeg' | 'image/png' | 'image/webp';
    /** --- 文件大小上限，单位字节，须为正有限数；各档都超限时返回 false，不再额外缩小尺寸或降质 --- */
    'maxSize'?: number;
}

/**
 * --- 压缩图片，质量降档复用同一画布，保留方向校正及等比缩放 ---
 * @param file 图片文件或 Blob；File 输入返回 File，转换格式时同步扩展名和 MIME 类型
 * @param options 压缩参数
 * @returns 压缩后的图片；参数无效、加载或编码失败、指定格式不受支持或无法满足大小上限时返回 false
 * @example
 * const image = await clickgo.tool.compressor(file, {
 *     'mimeType': 'image/jpeg',
 *     'maxWidth': 2000,
 *     'quality': [0.9, 0.6, 0.5],
 *     'maxSize': 2 * 1024 * 1024,
 * });
 */
export function compressor<T extends File | Blob>(file: T, options: ICompressorOptions = {}): Promise<T | false> {
    return lToolHelper.compressor(file, options);
}

/** --- 类原型信息 --- */
export interface IClassPrototype {
    /** --- 方法列表，key 为方法名，value 为函数体，例如：{'method1': function() { ... }} --- */
    'method': Record<string, any>;
    /** --- 访问器列表，key 为属性名，value 为包含 get 和 set 的对象，例如：{'prop1': { 'get': function() { ... }, 'set': function(v) { ... } }} --- */
    'access': Record<string, {
        'get': any;
        'set': any;
    }>;
}

/**
 * --- 获取 class 的所有 method 和 get/set ---
 * @param obj 实例化 class 对象
 * @param over 不传入此参数
 * @param level 不传入此参数
 */
export function getClassPrototype(obj: object, over: string[] = [], level: number = 0): IClassPrototype {
    return lToolHelper.getClassPrototype(obj, over, level);
}

/**
 * --- 将 blob 对象转换为 ArrayBuffer ---
 * @param blob 对象
 */
export function blob2ArrayBuffer(blob: Blob): Promise<ArrayBuffer> {
    return lToolHelper.blob2ArrayBuffer(blob);
}

/**
 * --- 将文件大小格式化为带单位的字符串 ---
 * @param size 文件大小
 * @param spliter 分隔符
 */
export function sizeFormat(size: number, spliter: string = ' '): string {
    return lToolHelper.sizeFormat(size, spliter);
}

/**
 * --- 将毫克重量格式化为带单位的字符串 ---
 * @param weight 毫克重量
 * @param spliter 分隔符
 */
export function weightFormat(weight: number, spliter: string = ' '): string {
    return lToolHelper.weightFormat(weight, spliter);
}

/**
 * --- 完整的克隆一份数组/对象 ---
 * @param obj 要克隆的对象
 * @returns 克隆后的对象
 */
export function clone<T>(obj: T): T {
    return lToolHelper.clone(obj);
}

/**
 * --- 等待毫秒 ---
 * @param ms 等待的毫秒，默认 0，最大 30 秒
 */
export function sleep(ms: number = 0): Promise<boolean> {
    return lToolHelper.sleep(ms);
}

/**
 * --- 等待浏览器帧 ---
 */
export function nextFrame(): Promise<void> {
    return lToolHelper.nextFrame();
}

/**
 * --- 等待浏览器帧 ---
 * @param count 等待帧数最高 10 帧
 */
export function sleepFrame(count: number): Promise<void> {
    return lToolHelper.sleepFrame(count);
}

/**
 * --- 去除 html 的空白符、换行以及注释 ---
 * @param text 要纯净的字符串
 */
export function purify(text: string): string {
    return lToolHelper.purify(text);
}

/**
 * --- 传入正则进行匹配 str 是否有一项满足 ---
 * @param str 要检测的字符串
 * @param regs 正则列表
 */
export function match(str: string, regs: RegExp[]): boolean {
    return lToolHelper.match(str, regs);
}

/**
 * --- 将 style 中的 url 转换成 base64 data url ---
 * @param path 路径基准或以文件的路径为基准，以 / 结尾
 * @param style 样式表
 * @param files 在此文件列表或读取器中查找
 */
export function styleUrl2DataUrl(
    path: string,
    style: string,
    files: Record<string, Blob | string> | ((path: string) => Promise<Blob | string | null>)
): Promise<string> {
    return lToolHelper.styleUrl2DataUrl(path, style, files);
}

/**
 * --- 给标签增加 tag-tagname 的 class，同时给标签增加 cg- 前导（仅字符串，不是操作真实 dom） ---
 * @param layout layout
 * @param retagname 是否更改 tagname 为 cg-tagname
 */
export function layoutAddTagClassAndReTagName(layout: string, retagname: boolean): string {
    return lToolHelper.layoutAddTagClassAndReTagName(layout, retagname);
}

/**
 * --- 给标签追加 attr，即使 attr 存在也会追加上一个新的（非真实 DOM 操作，仅仅是对字符串进行处理） ---
 * @param layout 被追加
 * @param insert 要追加
 * @param opt 选项, ignore 忽略的标签，include 包含的标签
 */
export function layoutInsertAttr(layout: string, insert: string, opt: { 'ignore'?: RegExp[]; 'include'?: RegExp[]; } = {}): string {
    return lToolHelper.layoutInsertAttr(layout, insert, opt);
}

/**
 * --- 给 class 增加 scope 的随机前缀，给 id 新增前缀 ---
 * @param layout layout
 * @param preps 前置标识符列表，特殊字符串 scope 会被替换为随机前缀
 */
export function layoutClassPrepend(layout: string, preps: string[]): string {
    return lToolHelper.layoutClassPrepend(layout, preps);
}

/**
 * --- 对 layout 的 events 事件进行包裹 ---
 * @param layout 要包裹的 layout
 */
export function eventsAttrWrap(layout: string): string {
    return lToolHelper.eventsAttrWrap(layout);
}

/**
 * --- 对 layout 的 teleport 做转义处理为 vue 识别的内容 ---
 * @param layout 要处理的窗体或控件的 layout
 * @param formId 指定静态 formId；留空时生成读取当前实例 formId 的动态绑定
 */
export function teleportGlue(layout: string, formId?: string): string {
    return lToolHelper.teleportGlue(layout, formId);
}

/**
 * --- 给 class 前部增加唯一标识符 ---
 * @param style 样式内容
 * @param prep 给 class、font 等增加前置
 */
export function stylePrepend(style: string, prep: string = ''): { 'style': string; 'prep': string; } {
    return lToolHelper.stylePrepend(style, prep);
}

/**
 * --- 根据后缀、文件名或路径获取 mime 类型（简单版，完整版请使用 @litert/mime.js） ---
 * @param path 后缀、文件名或路径
 */
export function getMimeByPath(path: string): { 'mime': string; 'ext': string; } {
    return lToolHelper.getMimeByPath(path);
}

/**
 * --- 生成范围内的随机数 ---
 * @param min >= 最小值
 * @param max <= 最大值
 * @param prec 保留几位小数
 */
export function rand(min: number, max: number, prec: number = 0): number {
    return lToolHelper.rand(min, max, prec);
}

export const RANDOM_N = '0123456789';
export const RANDOM_U = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
export const RANDOM_L = 'abcdefghijklmnopqrstuvwxyz';

export const RANDOM_UN = RANDOM_U + RANDOM_N;
export const RANDOM_LN = RANDOM_L + RANDOM_N;
export const RANDOM_LU = RANDOM_L + RANDOM_U;
export const RANDOM_LUN = RANDOM_L + RANDOM_U + RANDOM_N;
export const RANDOM_V = 'ACEFGHJKLMNPRSTWXY34567';
export const RANDOM_LUNS = RANDOM_LUN + '()`~!@#$%^&*-+=_|{}[]:;\'<>,.?/]"';

/**
 * --- 生成随机字符串 ---
 * @param length 长度
 * @param source 字符源
 * @param block 剔除字符
 * @returns 随机字符串
 */
export function random(length: number = 8, source: string = RANDOM_LN, block: string = ''): string {
    return lToolHelper.random(length, source, block);
}

/**
 * --- 根据参数获取最终的布尔值 ---
 * @param param 参数
 */
export function getBoolean(param: boolean | string | number | undefined): boolean {
    return lToolHelper.getBoolean(param);
}

/**
 * --- 根据参数获取最终的数字型 ---
 * @param param 参数
 */
export function getNumber(param: string | number): number {
    return lToolHelper.getNumber(param);
}

/**
 * --- 根据参数获取最终的数组型，可传入类似 [1,2,3] 或 1,2,3 ---
 * @param param 参数
 */
export function getArray(param: string | any[]): any[] {
    return lToolHelper.getArray(param);
}

/**
 * --- 转义 HTML ---
 * @param html HTML 字符
 */
export function escapeHTML(html: string): string {
    return lToolHelper.escapeHTML(html);
}

/**
 * --- 还原转义后的 HTML ---
 * @param html 已转义的 HTML 字符
 */
export function unescapeHTML(html: string): string {
    return lToolHelper.unescapeHTML(html);
}

/**
 * --- 将 rgb 或 hsl 等颜色转换为数字数组 ---
 * @param color 颜色字符串
 */
export function formatColor(color: string): number[] {
    return lToolHelper.formatColor(color);
}

/**
 * --- 将 r, g, b 转换为 hex 字符串，不含 # ---
 * @param r r 或 rgb 用 , 分隔的字符串
 * @param g 可留空，g
 * @param b 可留空，b
 */
export function rgb2hex(r: string | number, g?: string | number, b?: string | number, a: string | number = 1): string {
    return lToolHelper.rgb2hex(r, g, b, a);
}

/**
 * --- hex 转换为 rgba，#27ae60ff, 27ae60 #fff
 * @param hex hex 字符串，无所谓带不带 #
 */
export function hex2rgb(hex: string): {
    'r': number;
    'g': number;
    'b': number;
    'a': number;
    'rgb': string;
} {
    return lToolHelper.hex2rgb(hex);
}

/**
 * --- rgb 字符串转 hsl 数组 ---
 * @param r r 值或 rgb(x, x, x) 或直接 x,x,x
 * @param g g 值
 * @param b b 值
 * @param a a 值
 * @param decimal 是否保留小数
 */
export function rgb2hsl(
    r: string | number, g?: string | number, b?: string | number, a: string | number = 1, decimal: boolean = false
): {
        'h': number;
        's': number;
        'l': number;
        'a': number;
        'hsl': string;
    } {
    return lToolHelper.rgb2hsl(r, g, b, a, decimal);
}

/**
 * --- hsl 字符串转 rgb 数组 ---
 * @param h h 值或 hsl(x, x, x) 或直接 x,x,x
 * @param s s 值
 * @param l l 值
 * @param a a 值
 * @param decimal 是否保留小数
 */
export function hsl2rgb(
    h: string | number, s?: string | number, l?: string | number, a: string | number = 1, decimal: boolean = false
): {
        'r': number;
        'g': number;
        'b': number;
        'a': number;
        'rgb': string;
    } {
    return lToolHelper.hsl2rgb(h, s, l, a, decimal);
}

/**
 * --- 发起一个网络请求，若是返回值是 JSON 则自动解析，否则直接返回字符串 ---
 * @param url 网址
 * @param opt 选项
 */
export function request(url: string, opt: IRequestOptions): Promise<null | any> {
    return lToolHelper.request(url, opt);
}

/**
 * --- 发起 fetch 请求 ---
 * @param url 网址
 * @param init 选项
 * @returns 文本或二进制数据，失败时返回 null
 */
export function fetch(url: string, init?: RequestInit): Promise<string | Blob | null> {
    return lToolHelper.fetch(url, init);
}

/**
 * --- 发起 GET 请求 ---
 * @param url 网址
 * @param init 选项
 * @param opt 选项
 * @returns 文本或二进制数据，失败时返回 null
 */
export function get(url: string, init?: RequestInit, opt: {
    /** --- 重试次数，默认 3 次 --- */
    'retry'?: number;
} = {}): Promise<string | Blob | null> {
    return lToolHelper.get(url, init, opt);
}

/**
 * --- 发起 POST 请求（除 FormData 外都会转换为 JSON 提交） ---
 * @param url 网址
 * @param data 数据
 * @param init 选项
 * @returns 文本或二进制数据，失败时返回 null
 */
export function post(
    url: string, data: Record<string, any> | FormData, init?: RequestInit
): Promise<string | Blob | null> {
    return lToolHelper.post(url, data, init);
}

/**
 * --- 发起 GET 请求并解析 JSON 响应 ---
 * @param url 网址
 * @param init 选项
 * @returns JSON 数据，失败时返回 null
 */
export function getResponseJson(url: string, init?: RequestInit): Promise<any | null> {
    return lToolHelper.getResponseJson(url, init);
}

/** --- 标准 SSE 帧结构（遵循 WHATWG Server-Sent Events 协议） --- */
export interface IEventStreamMessage {
    /** --- 事件名（对应 event: 字段，未声明时默认 'message'） --- */
    'event': string;
    /** --- 拼接后的原始 data 文本（多行 data: 以换行连接） --- */
    'data': string;
    /** --- data 为合法 JSON 时的解析结果，非 JSON 为 undefined --- */
    'json'?: unknown;
    /** --- 事件 ID（对应 id: 字段，用于断线续传） --- */
    'id'?: string;
    /** --- 服务端建议重连毫秒数（对应 retry: 字段） --- */
    'retry'?: number;
}

/** --- SSE 请求失败或返回非流式响应时的错误详情 --- */
export interface IEventStreamError {
    /** --- HTTP 状态码，网络层异常时为 0 --- */
    'status': number;
    /** --- 响应 Content-Type 头部 --- */
    'contentType': string;
    /** --- 响应文本正文（如有） --- */
    'body'?: string;
    /** --- 响应正文为合法 JSON 时的解析结果（如业务鉴权错误对象） --- */
    'json'?: unknown;
    /** --- 原始网络或读取异常（如有） --- */
    'error'?: unknown;
}

/** --- SSE 流结束信息 --- */
export interface IEventStreamEndInfo {
    /** --- 是否由调用方主动调用 AbortController.abort() 中止 --- */
    'aborted': boolean;
    /** --- 流期间收到的最后一条有效事件 ID --- */
    'lastEventId': string;
}

/** --- postResponseEventStream 选项 --- */
export interface IPostEventStreamOptions {
    /** --- 透传给 fetch 的附加选项（如 headers、credentials、signal）；自定义 headers 会与默认 JSON/SSE 头合并 --- */
    'init'?: RequestInit;
    /** --- 连接成功建立且响应为 2xx text/event-stream 时回调 --- */
    onStart?: (res?: Response) => void | Promise<void>;
    /** --- 通用标准 SSE 帧回调（每次收到完整事件帧时触发，自动忽略注释心跳行） --- */
    onEvent?: (ev: IEventStreamMessage) => void | Promise<void>;
    /** --- 非 2xx 或非 text/event-stream 响应、以及网络/读取异常时回调（主动 abort 不触发） --- */
    onError?: (err: IEventStreamError) => void | Promise<void>;
    /** --- 兼容旧协议：初始化回调（data 为含 init 字段的 JSON 时触发） --- */
    onInit?: (data: {
        /** --- chat uid --- */
        'uid': string;
        /** --- chat name --- */
        'name': string;
    }) => void | Promise<void>;
    /** --- 兼容旧协议：文本数据增量回调 --- */
    onData?: (chunk: string) => void | Promise<void>;
    /** --- 结束事件回调，流自然结束、主动中止或异常均会回调 --- */
    onEnd?: (info?: IEventStreamEndInfo) => void | Promise<void>;
    /** --- 连接失败（onStart 前调用，未提供 onError 时非 SSE/非 2xx 也会回退触发） --- */
    onTimeout?: () => void | Promise<void>;
}

/**
 * --- 发起 JSON POST 请求并消费标准 SSE 事件流 ---
 * 正确透传 opts.init（如自定义 X-Session 头、credentials、外部 signal），支持 WHATWG SSE 多行 data、
 * event/id/retry 字段及注释心跳帧；响应非 2xx 或非 text/event-stream 时触发 onError（兼容回退 onTimeout）。
 * @param url 请求地址
 * @param data JSON 请求体对象
 * @param opts 流事件与请求选项
 * @returns 返回可随时中止连接的 AbortController
 */
export function postResponseEventStream(
    url: string,
    data: Record<string, any>,
    opts: IPostEventStreamOptions = {}
): AbortController {
    return lToolHelper.postResponseEventStream(url, data, opts);
}

/**
 * --- 发起 POST 请求并解析 JSON 响应 ---
 * @param url 网址
 * @param data 数据
 * @param init 选项
 * @returns JSON 数据，失败时返回 null
 */
export function postResponseJson(
    url: string, data: Record<string, any> | FormData, init?: RequestInit
): Promise<any | null> {
    return lToolHelper.postResponseJson(url, data, init);
}

/**
 * --- 传输 url 并解析为 IUrl 对象 ---
 * @param url url 字符串
 */
export function parseUrl(url: string): IUrl {
    return lToolHelper.parseUrl(url);
}

/**
 * --- 将相对路径根据基准路径进行转换 ---
 * @param from 基准路径
 * @param to 相对路径
 */
export function urlResolve(from: string, to: string): string {
    return lToolHelper.urlResolve(from, to);
}

/** --- 处理 URL 中的 .. / . 等 --- */
export function urlAtom(url: string): string {
    return lToolHelper.urlAtom(url);
}

/**
 * --- 将 blob 对象转换为 text ---
 * @param blob 对象
 */
export function blob2Text(blob: Blob): Promise<string> {
    return lToolHelper.blob2Text(blob);
}

/**
 * --- 将 blob 对象转换为 base64 url ---
 * @param blob 对象
 * @returns base64 URL
 */
export function blob2DataUrl(blob: Blob): Promise<string> {
    return lToolHelper.blob2DataUrl(blob);
}

export function execCommand(ac: string): void {
    lToolHelper.execCommand(ac);
}

/**
 * ---- 对比老值和新值，看看新值中哪些移除了，哪些新增了 ---
 * @param before 老值
 * @param after 新值
 */
export function compar(before: Array<string | number>, after: Array<string | number>): {
    'remove': Record<string, number>;
    'add': Record<string, number>;
    'length': {
        'remove': number;
        'add': number;
    };
} {
    return lToolHelper.compar(before, after);
}

/** --- 将秒数格式化为 0:0:0 的字符串 --- */
export function formatSecond(second: number): string {
    return lToolHelper.formatSecond(second);
}

/**
 * --- 将日期对象或毫秒级时间戳转换为字符串 ---
 * @param ts 时间戳或日期对象
 * @param tz 传入要显示的时区，小时，如 8，默认以当前客户端时区为准
 */
export function formatTime(ts: number | Date, tz?: number): {
    'date': string;
    'time': string;
    'zone': string;
} {
    return lToolHelper.formatTime(ts, tz);
}

/**
 * --- 是否是毫秒 ---
 * @param time 要判断的时间戳
 */
export function isMs(time: number): boolean {
    return lToolHelper.isMs(time);
}

/**
 * --- 将对象转换为 query string ---
 * @param query 要转换的对象
 * @param encode 是否转义
 */
export function queryStringify(query: Record<string, any>, encode: boolean = true): string {
    return lToolHelper.queryStringify(query, encode);
}

/**
 * --- 将 query string 转换为对象 ---
 * @param query 要转换的字符串
 */
export function queryParse(query: string): Record<string, string | string[]> {
    return lToolHelper.queryParse(query);
}

/**
 * --- 转义字符检查 ---
 * 检查指定位置的字符是否被转义
 * @param str 字符串
 * @param pos 检查位置
 * @returns 是否被转义
 */
export function isEscaped(str: string, pos: number): boolean {
    return lToolHelper.isEscaped(str, pos);
}

/**
 * --- 数组字符串解析器 ---
 * 解析数组字符串为各元素组成的字符串数组
 * @param arrayStr 数组字符串
 * @returns 解析后的字符串数组
 */
export function parseArrayString(arrayStr: string): string[] {
    return lToolHelper.parseArrayString(arrayStr);
}

/**
 * --- 判断字符是否是转义字符 ---
 * @param code 字符串
 * @param index 字符在字符串中的位置
 * @returns 是否是转义字符
 */
export function isEscapeChar(code: string, index: number): boolean {
    return lToolHelper.isEscapeChar(code, index);
}

/** --- 状态机状态 --- */
export enum ESTATE {
    /** --- 普通 --- */
    'NORMAL',
    /** --- 单词 --- */
    'WORD',
    /** --- 字符串 --- */
    'STRING',
    /** --- 正则 --- */
    'REG',
    /** --- 注释 --- */
    'COMMENT',
}

/**
 * --- 源码分段状态机，单词按 ASCII 字母、数字、_ 和 $ 识别 ---
 * @param code 待扫描源码，CRLF 和 CR 统一为 LF
 * @param start 归一化后的起始 UTF-16 索引
 * @param process 片段回调，true 继续、false 停止；位置含首尾，bracket 是共享计数对象
 * @returns 无返回值
 */
export function stateMachine(
    code: string, start: number,
    process: (
        event: {
            'state': ESTATE;
            'start': number;
            'end': number;
            'word': string;
            'pre': {
                'state': ESTATE;
                'word': string;
                'nonnull': string;
            };
            'bracket': {
                's': number;
                'm': number;
                'l': number;
            };
        }
    ) => boolean
): void {
    lToolHelper.stateMachine(code, start, process, ESTATE);
}

/**
 * --- 加载脚本 ---
 * @param url 脚本网址
 * @param ordered 是否按插入顺序执行，下载仍并行，默认 false
 * @returns 加载是否成功
 */
export function loadScript(url: string, ordered: boolean = false): Promise<boolean> {
    return lToolHelper.loadScript(url, ordered);
}

/**
 * --- 批量加载 js 文件 ---
 * @param urls js 文件列表
 * @param opt 选项
 */
export function loadScripts(urls: string[], opt: {
    loaded?: (url: string, state: number) => void;
    /** --- 并行下载并按列表顺序执行，默认 false --- */
    'ordered'?: boolean;
} = {}): Promise<void> {
    return lToolHelper.loadScripts(urls, opt);
}

/**
 * --- 加载 css 文件 ---
 * @param url css 文件网址
 * @returns 加载是否成功
 */
export function loadLink(url: string, pos: 'before' | 'after' = 'after'): Promise<boolean> {
    return lToolHelper.loadLink(url, pos);
}

/**
 * --- 批量加载 css 文件 ---
 * @param urls css 文件列表
 * @param opt 选项
 */
export function loadLinks(urls: string[], opt: {
    loaded?: (url: string, state: number) => void;
} = {}): Promise<void> {
    return lToolHelper.loadLinks(urls, opt);
}

/**
 * --- 批量并行加载 JS 和 CSS；JS 按列表顺序执行，CSS 按列表顺序插入 ---
 * @param urls 资源网址，忽略查询参数和哈希后以 .css 结尾的按 CSS 加载，其余按 JS 加载
 * @param opt loaded 为单个资源加载完成回调，state 为 1-成功、0-失败
 * @returns 全部资源成功返回 true，任一资源失败返回 false；空列表返回 true
 */
export function loadAssets(urls: string[], opt: {
    loaded?: (url: string, state: number) => void;
} = {}): Promise<boolean> {
    return lToolHelper.loadAssets(urls, opt);
}

/**
 * --- 加载 css 字符串 ---
 * @param style css 字符串
 */
export function loadStyle(style: string): void {
    lToolHelper.loadStyle(style);
}

/**
 * --- 判断 JS 值是否符合 JSON 数据约束；字符串按数据值接受，不解析其内容 ---
 * @param value 待检查值；仅接受 null、布尔值、有限数、字符串、连续且无额外属性的数组和普通对象
 * @returns 符合约束返回 true；循环、访问器、Symbol/非枚举属性或深度超过 64（根为 0）返回 false
 */
export function isJson(value: unknown): value is TJson {
    return lToolHelper.isJson(value);
}

/**
 * --- 判断一个值是否是虚假的（为 null/undefined/空字符串/false/0） ---
 * @param val 要判断的值
 */
export function isFalsy(val: any): val is TFalsy {
    return lToolHelper.isFalsy(val);
}

/**
 * --- 判断一个值是否是真实的（不为 null/undefined/空字符串/false/0） ---
 * @param val 要判断的值
 */
export function isTruthy(val: any): val is Exclude<typeof val, TFalsy> {
    return lToolHelper.isTruthy(val);
}

/**
 * --- 类似 || 运算符的效果 ---
 * @param v1 比对值
 * @param v2 比对值
 */
export function logicalOr<T, T2>(v1: T, v2: T2): [T] extends [TFalsy] ? T2 : T {
    return lToolHelper.logicalOr(v1, v2);
}

/** --- 语言相关 --- */
export const lang: {
    /** --- 语言代号 --- */
    'codes': string[];
    /** --- 语言名称 --- */
    'names': string[];
    /** --- 浏览器常用映射为本语言 --- */
    'map': Record<string, string>;
    /** --- 语言代号对应的标准 HTML lang 标签 --- */
    'tags': Record<string, string>;
    /**
     * --- 按 map 顺序匹配浏览器语言字符串，返回首个命中的语言码 ---
     * @param accept 常用字符串，如 zh-cn，或包含 zh-cn 的字符串，默认取浏览器的语言
     */
    getCodeByAccept: (accept?: string) => string;
    /**
     * --- 获取标准 HTML lang 标签 ---
     * @param locale ClickGo 语言代号或浏览器语言字符串
     */
    getTag: (locale: string) => string;
    /**
     * --- 获取语言书写方向 ---
     * @param locale ClickGo 语言代号或浏览器语言字符串
     */
    getDirection: (locale: string) => 'ltr' | 'rtl';
} = {
    'codes': [
        'sc', 'tc', 'ja', 'ko', 'th', 'vi', 'ar', 'id',
        'en', 'es', 'de', 'fr', 'pt', 'ru', 'it', 'tr',
    ],
    'names': [
        '简体中文', '繁體中文', '日本語', '한국어', 'ไทย', 'Tiếng việt', 'العربية', 'Bahasa Indonesia',
        'English', 'Español', 'Deutsch', 'Français', 'Português', 'Русский', 'Italiano', 'Türkçe',
    ],
    'map': {
        'hant': 'tc',
        'hans': 'sc',
        'hk': 'tc',
        'mo': 'tc',
        'tw': 'tc',
        'cn': 'sc',
        'zh': 'sc',
        'ja': 'ja',
        'ko': 'ko',
        'th': 'th',
        'vi': 'vi',
        'ar': 'ar',
        'id': 'id',
        'en': 'en',
        'es': 'es',
        'de': 'de',
        'fr': 'fr',
        'pt': 'pt',
        'ru': 'ru',
        'it': 'it',
        'tr': 'tr',
    },
    'tags': {
        'sc': 'zh-CN',
        'tc': 'zh-TW',
        'ja': 'ja',
        'ko': 'ko',
        'th': 'th',
        'vi': 'vi',
        'ar': 'ar',
        'id': 'id',
        'en': 'en',
        'es': 'es',
        'de': 'de',
        'fr': 'fr',
        'pt': 'pt',
        'ru': 'ru',
        'it': 'it',
        'tr': 'tr',
    },
    getCodeByAccept: (accept?: string): string => {
        accept ??= navigator.language;
        if (accept === '*') {
            return 'sc';
        }
        const ulang = accept.toLowerCase();
        for (const l in lang.map) {
            if (!ulang.includes(l)) {
                continue;
            }
            return lang.map[l];
        }
        return 'en';
    },
    getTag: (locale: string): string => {
        if (lang.tags[locale]) {
            return lang.tags[locale];
        }
        return lang.tags[lang.getCodeByAccept(locale)] ?? (locale || 'en');
    },
    getDirection: (locale: string): 'ltr' | 'rtl' => {
        if (/^ar(?:[-_]|$)/i.test(locale)) {
            return 'rtl';
        }
        return 'ltr';
    },
};

// --- 类型 ---

/** --- 网址对象 --- */
export interface IUrl {
    'auth': string | null;
    'hash': string | null;
    'host': string | null;
    'hostname': string | null;
    'pass': string | null;
    'path': string | null;
    'pathname': string;
    'protocol': string | null;
    'port': string | null;
    'query': string | null;
    'user': string | null;
}

/** --- 请求选项 --- */
export interface IRequestOptions {
    'credentials'?: boolean;
    'method'?: 'GET' | 'POST';
    'body'?: FormData;
    'timeout'?: number;
    'responseType'?: XMLHttpRequestResponseType;
    'headers'?: HeadersInit;

    'uploadStart'?: (total: number) => void | Promise<void>;
    'uploadProgress'?: (loaded: number, total: number) => void | Promise<void>;
    'uploadEnd'?: () => void | Promise<void>;
    'start'?: (total: number) => void | Promise<void>;
    'end'?: () => void | Promise<void>;
    'progress'?: (loaded: number, total: number) => void | Promise<void>;
    'load'?: (res: any) => void | Promise<void>;
    'error'?: () => void | Promise<void>;
}

/** --- JSON 数据值，不包含 undefined、BigInt、函数和非有限数 --- */
export type TJson = null | boolean | number | string | TJson[] | { [key: string]: TJson; };

/** --- 虚假值类型 --- */
export type TFalsy = false | '' | 0 | null | undefined | typeof NaN;
