import * as lTask from '../task';
import * as lTool from '../tool';

/** --- 命令执行范围；文件随所属 Panel、Form 或 App 销毁 --- */
export interface IOwner {
    'taskId': string;
    'formId': string;
    'panelId': string;
}

/** --- 发布的是已生成 Blob，不读取路径、不上传或重新生成文件 --- */
export interface IFileOptions {
    'fileName': string;
    /** --- 默认使用 Blob.type；为空时使用 application/octet-stream --- */
    'mimeType'?: string;
}

/** --- 文件快照元数据；时间为 Unix 毫秒，URI 仅在所属页面生命周期内有效 --- */
export interface IFileInfo {
    'fileId': string;
    'fileName': string;
    'mimeType': string;
    'byteLength': number;
    'createdAt': number;
    'expiresAt': number;
    'uri': string;
    'readCommand': string;
    'readChunkSize': number;
}

/** --- offset/length 使用原始字节；逐段解码 Base64，nextOffset 为 null 时结束 --- */
export interface IFileReadOptions {
    'offset'?: number;
    'length'?: number;
    'signal'?: AbortSignal;
}

/** --- 每段携带同一份快照信息，便于客户端校验文件及交付状态 --- */
export interface IFileChunk {
    'file': IFileInfo;
    'offset': number;
    'nextOffset': number | null;
    'encoding': 'base64';
    'data': string;
}

/** --- 内部缓存条目，记录所属范围、到期计时器及公开状态 --- */
interface IFile {
    'owner': IOwner;
    'info': IFileInfo;
    'blob': Blob;
    'timer': number;
    'exposed': boolean;
}

/** --- 文件读取命令由框架保留，网页、WebMCP 和 Native 使用相同入口 --- */
export const READ_COMMAND = 'clickgo.file.read';

/** --- 默认分段大小，单位为原始字节 --- */
export const DEFAULT_CHUNK_BYTES = 49152;

/** --- 单段读取上限，单位为原始字节 --- */
export const MAX_CHUNK_BYTES = 393216;

/** --- 单份文件上限 64 MiB --- */
const MAX_FILE_BYTES = 64 * 1024 * 1024;

/** --- 单个 App 缓存文件总上限 128 MiB --- */
const MAX_TASK_BYTES = 128 * 1024 * 1024;

/** --- 单个 App 最多保留 8 份文件 --- */
const MAX_TASK_FILES = 8;

/** --- 文件缓存有效期 10 分钟（毫秒） --- */
const FILE_LIFETIME = 10 * 60 * 1000;

/** --- 按 App 隔离的临时文件缓存 --- */
const files = new Map<string, Map<string, IFile>>();

/**
 * --- 建立尚未对代理公开的文件快照，由命令成功结果决定是否交付 ---
 * @param owner 已通过命令生命周期检查的所属范围
 * @param blob 应用已生成的文件内容，最多 64 MiB；同一 App 最多保留 8 份、合计 128 MiB
 * @param options 文件名及 MIME
 * @returns 十分钟有效的独立元数据；参数、容量或计时器不可用时返回 false
 */
export function create(owner: IOwner, blob: Blob, options: IFileOptions): IFileInfo | false {
    if (!(blob instanceof Blob) || blob.size > MAX_FILE_BYTES || !options ||
        typeof options.fileName !== 'string' || !options.fileName.trim() || options.fileName.length > 255 ||
        /[\\/:*?"<>|\x00-\x1f]/.test(options.fileName)) {
        return false;
    }
    const mimeType = options.mimeType ?? (blob.type || 'application/octet-stream');
    if (typeof mimeType !== 'string' || mimeType.length > 255 || /[\x00-\x1f\x7f]/.test(mimeType)) {
        return false;
    }
    if (!/^[a-zA-Z0-9!#$&^_.+-]+\/[a-zA-Z0-9!#$&^_.+-]+$/.test(mimeType.split(';')[0].trim())) {
        return false;
    }
    const current = files.get(owner.taskId) ?? new Map<string, IFile>();
    let bytes = 0;
    for (const file of current.values()) {
        if (file.info.expiresAt <= Date.now()) {
            remove(owner.taskId, file.info.fileId);
        }
        else {
            bytes += file.info.byteLength;
        }
    }
    if (current.size >= MAX_TASK_FILES || bytes + blob.size > MAX_TASK_BYTES) {
        return false;
    }
    const fileId = crypto.randomUUID();
    const createdAt = Date.now();
    const info: IFileInfo = {
        'fileId': fileId,
        'fileName': options.fileName,
        'mimeType': mimeType,
        'byteLength': blob.size,
        'createdAt': createdAt,
        'expiresAt': createdAt + FILE_LIFETIME,
        'uri': `clickgo-file:///task/${encodeURIComponent(owner.taskId)}/${fileId}`,
        'readCommand': READ_COMMAND,
        'readChunkSize': MAX_CHUNK_BYTES,
    };
    const timer = lTask.createTimer(owner.taskId, () => {
        remove(owner.taskId, fileId);
    }, FILE_LIFETIME, { 'formId': owner.formId || undefined, 'count': 1 });
    if (!timer) {
        return false;
    }
    current.set(fileId, {
        'owner': { ...owner },
        'info': info,
        'blob': blob.slice(0, blob.size, mimeType),
        'timer': timer,
        'exposed': false,
    });
    files.set(owner.taskId, current);
    return { ...info };
}

/**
 * --- 按内部快照校验所有文件，再一次性标记命令交付，拒绝伪造或跨 App 句柄 ---
 * @param taskId 当前命令所属 App
 * @param requested 业务结果声明的文件
 * @param exposed 当前命令是否允许代理调用
 * @returns 可信的独立元数据；任一文件已失效或不属于本 App 时返回 false
 */
export function commit(taskId: string, requested: IFileInfo[], exposed: boolean): IFileInfo[] | false {
    const selected: IFile[] = [];
    for (const info of requested) {
        const file = files.get(taskId)?.get(info.fileId);
        if (!file || file.info.expiresAt <= Date.now() || selected.includes(file)) {
            return false;
        }
        selected.push(file);
    }
    for (const file of selected) {
        file.exposed ||= exposed;
    }
    return selected.map(file => ({ ...file.info }));
}

/**
 * --- 只读取已由公开命令交付的文件；异步读取后再次核对取消、到期及销毁 ---
 * @param taskId 所属 App
 * @param fileId 文件标识
 * @param options 分段范围及取消信号
 * @returns 不可变文件的 Base64 字节段；不可用或范围错误返回 false
 */
export async function read(
    taskId: string,
    fileId: string,
    options: IFileReadOptions = {}
): Promise<IFileChunk | false> {
    const file = files.get(taskId)?.get(fileId);
    const offset = options.offset ?? 0;
    const length = options.length ?? DEFAULT_CHUNK_BYTES;
    if (!file?.exposed || file.info.expiresAt <= Date.now() || options.signal?.aborted ||
        !Number.isSafeInteger(offset) || offset < 0 || offset > file.blob.size ||
        !Number.isSafeInteger(length) || length < 1 || length > MAX_CHUNK_BYTES) {
        return false;
    }
    const end = Math.min(file.blob.size, offset + length);
    const encoded = await lTool.blob2DataUrl(file.blob.slice(offset, end)).catch((): false => false);
    if (encoded === false || options.signal?.aborted || file.info.expiresAt <= Date.now() ||
        files.get(taskId)?.get(fileId) !== file) {
        return false;
    }
    return {
        'file': { ...file.info },
        'offset': offset,
        'nextOffset': end < file.blob.size ? end : null,
        'encoding': 'base64',
        'data': encoded.slice(encoded.indexOf(',') + 1),
    };
}

/**
 * --- 释放一个文件及其到期计时器 ---
 * @param taskId 所属 App
 * @param fileId 文件标识
 * @returns 无返回值
 */
export function remove(taskId: string, fileId: string): void {
    const current = files.get(taskId);
    const file = current?.get(fileId);
    if (!file) {
        return;
    }
    lTask.removeTimer(taskId, file.timer);
    current!.delete(fileId);
    if (!current!.size) {
        files.delete(taskId);
    }
}

/**
 * --- 应用主动释放自己所属范围的旧文件，不影响其他 Form 或 Panel ---
 * @param owner 调用者所属范围，App 级对象可管理整个 App
 * @param fileId 要释放的缓存句柄，不是文件路径
 * @returns 是否找到并释放文件，已释放或范围不符为 false
 */
export function release(owner: IOwner, fileId: string): boolean {
    const file = files.get(owner.taskId)?.get(fileId);
    if (!file || owner.formId && file.owner.formId !== owner.formId ||
        owner.panelId && file.owner.panelId !== owner.panelId) {
        return false;
    }
    remove(owner.taskId, fileId);
    return true;
}

/**
 * --- 随命令所属范围销毁文件，Panel 不影响同 Form 的其他文件 ---
 * @param owner 要清理的任务、Form 或 Panel
 * @returns 无返回值
 */
export function clear(owner: IOwner): void {
    for (const file of files.get(owner.taskId)?.values() ?? []) {
        if ((!owner.formId || file.owner.formId === owner.formId) &&
            (!owner.panelId || file.owner.panelId === owner.panelId)) {
            remove(owner.taskId, file.info.fileId);
        }
    }
}
