import { isJson, check, validate } from './schema';
import type { IFileInfo } from './file';
import type { IDefinition, IMetadata, ISchema, TJson, TResult } from './types';

/** --- 允许声明的命令行为注解白名单 --- */
const ANNOTATIONS = new Set([
    'readOnlyHint', 'destructiveHint', 'idempotentHint', 'openWorldHint',
    'consequentialHint', 'untrustedContentHint',
]);

/**
 * --- 检查命令定义的字段、支持的 schema 和 JSON 元数据，并保存独立快照 ---
 * @param definition 命令定义；名称为 1–128 位 ASCII 字母、数字、_、.、-，说明不能为空白
 * @returns 元数据快照；字段、回调类型、权限列表、注解或 schema 不合法返回 false；不检查授权或所属实例
 */
export function readMetadata<T extends Record<string, TJson>>(definition: IDefinition<T>): IMetadata | false {
    if (!definition || typeof definition.name !== 'string' || !/^[a-zA-Z0-9_.-]{1,128}$/.test(definition.name) ||
        typeof definition.description !== 'string' || !definition.description.trim() ||
        typeof definition.execute !== 'function') {
        return false;
    }
    if (definition.title !== undefined && typeof definition.title !== 'string' ||
        definition.enabled !== undefined && typeof definition.enabled !== 'function' ||
        definition.exposed !== undefined && typeof definition.exposed !== 'boolean' ||
        definition.concurrent !== undefined && typeof definition.concurrent !== 'boolean') {
        return false;
    }
    if (definition.permissions !== undefined && (!Array.isArray(definition.permissions) ||
        definition.permissions.some(permission => typeof permission !== 'string' || !permission))) {
        return false;
    }
    if (definition.annotations !== undefined && (!isJson(definition.annotations) ||
        typeof definition.annotations !== 'object' || !definition.annotations ||
        Array.isArray(definition.annotations) ||
        Object.entries(definition.annotations).some(([key, value]) =>
            typeof value !== 'boolean' || !ANNOTATIONS.has(key)))) {
        return false;
    }
    if (definition.inputSchema?.type !== 'object' || check(definition.inputSchema) !== null ||
        definition.outputSchema !== undefined && check(definition.outputSchema) !== null) {
        return false;
    }
    if (definition.outputSchema !== undefined &&
        (!definition.outputSchema || typeof definition.outputSchema !== 'object')) {
        return false;
    }
    const metadata: IMetadata = {
        'name': definition.name,
        'description': definition.description,
        'inputSchema': definition.inputSchema,
    };
    if (definition.title !== undefined) {
        metadata.title = definition.title;
    }
    if (definition.outputSchema !== undefined) {
        metadata.outputSchema = definition.outputSchema;
    }
    if (definition.annotations !== undefined) {
        metadata.annotations = definition.annotations;
    }
    return isJson(metadata) ? copy(metadata) : false;
}

/**
 * --- 按命令的输入 schema 校验 JSON 对象，并隔离调用方后续修改 ---
 * @param args 输入数据，不转换类型、不补默认值、不删除额外字段
 * @param schema 注册时已验证的输入 schema
 * @returns 成功时 data 为独立参数；非 JSON 对象或约束不匹配返回 invalid-input
 */
export function readInput(args: unknown, schema: ISchema): TResult<Record<string, TJson>> {
    if (!isJson(args) || !args || typeof args !== 'object' || Array.isArray(args)) {
        return failure('invalid-input', 'Arguments must be a JSON object');
    }
    const input = copy(args);
    const invalid = validate(input, schema);
    return invalid === null ? { 'ok': true, 'data': input } : failure('invalid-input', invalid);
}

/**
 * --- 检查业务结果的 JSON 结构及输出约束，生成可跨入口传输的独立结果 ---
 * @param result 业务回调结果；成功须有 data，失败须有非空错误码和字符串说明
 * @param schema 可选输出 schema，只校验成功结果的 data
 * @returns 合法业务错误保留 code/message；成功数据复制；结构或约束不匹配返回 invalid-output
 */
export function readResult(result: unknown, schema?: ISchema): TResult {
    if (!isJson(result) || typeof result !== 'object' || !result || Array.isArray(result) ||
        typeof result['ok'] !== 'boolean') {
        return failure('invalid-output', 'Command returned an invalid result');
    }
    if (!result['ok']) {
        const error = result['error'];
        if (!error || typeof error !== 'object' || Array.isArray(error) || typeof error['code'] !== 'string' ||
            !error['code'].trim() || typeof error['message'] !== 'string') {
            return failure('invalid-output', 'Command returned an invalid error');
        }
        return failure(error['code'], error['message']);
    }
    if (!Object.hasOwn(result, 'data')) {
        return failure('invalid-output', 'Command returned no data');
    }
    if (schema && validate(result['data'], schema) !== null) {
        return failure('invalid-output', 'Command result does not match its output schema');
    }
    const files = result['files'];
    if (files !== undefined && (!Array.isArray(files) || files.length > 8 || files.some(file =>
        !file || typeof file !== 'object' || Array.isArray(file) || typeof file['fileId'] !== 'string' ||
        !file['fileId']))) {
        return failure('invalid-output', 'Command returned invalid files');
    }
    return files === undefined
        ? { 'ok': true, 'data': copy(result['data']) }
        : { 'ok': true, 'data': copy(result['data']), 'files': copy(files) as unknown as IFileInfo[] };
}

/**
 * --- 递归深拷贝 JSON 值，保持与 JSON.parse(JSON.stringify(...)) 一致的语义 ---
 * @param value 待复制值
 * @returns 独立 JSON 快照；不可序列化标量返回 undefined
 */
function cloneJson(value: unknown): unknown {
    if (value === null) {
        return null;
    }
    const type = typeof value;
    if (type === 'string' || type === 'boolean') {
        return value;
    }
    if (type === 'number') {
        return Number.isFinite(value) ? (value === 0 ? 0 : value) : null;
    }
    if (type !== 'object') {
        return undefined;
    }
    const toJson = (value as { 'toJSON'?: unknown; }).toJSON;
    if (typeof toJson === 'function') {
        return cloneJson((toJson as () => unknown).call(value));
    }
    if (Array.isArray(value)) {
        const len = value.length;
        const out = new Array<unknown>(len);
        for (let i = 0; i < len; ++i) {
            const cloned = cloneJson(value[i]);
            out[i] = cloned === undefined ? null : cloned;
        }
        return out;
    }
    const out: Record<string, unknown> = {};
    const record = value as Record<string, unknown>;
    for (const key of Object.keys(record)) {
        const cloned = cloneJson(record[key]);
        if (cloned === undefined) {
            continue;
        }
        if (key === '__proto__') {
            Object.defineProperty(out, '__proto__', {
                'value': cloned,
                'writable': true,
                'enumerable': true,
                'configurable': true,
            });
        }
        else {
            out[key] = cloned;
        }
    }
    return out;
}

/**
 * --- 复制已验证的 JSON，保持 JSON 往返语义，不与注册表共享对象 ---
 * @param value 已通过 JSON 检查的元数据或业务数据
 * @returns 独立快照
 */
export function copy<T>(value: T): T {
    return cloneJson(value) as T;
}

/**
 * --- 构造标准业务失败结果 ---
 * @param code 错误码
 * @param message 错误说明
 * @returns 失败结果
 */
function failure(code: string, message: string): TResult<never> {
    return { 'ok': false, 'error': { 'code': code, 'message': message } };
}
