// --- 系统 ---
import { randomBytes, timingSafeEqual } from 'node:crypto';
import { createServer } from 'node:http';
// --- 第三方 ---
import {
    createMcpHandler, fromJsonSchema, McpServer, ResourceNotFoundError, ResourceTemplate,
    type CallToolResult, type JSONObject,
} from '@modelcontextprotocol/server';
import { localhostHostValidation, localhostOriginValidation, toNodeHandler } from '@modelcontextprotocol/node';
// --- 库和定义 ---
import * as lInstance from './instance.js';
import { version } from './version.js';

/** --- 本地 MCP 连接信息；token 只用于连接设置，不写日志 --- */
export interface IMcpInfo {
    'transport': 'streamable-http';
    'url': string;
    'token': string;
}

/** --- 只监听本机；端口默认为系统分配，令牌默认为随机生成 --- */
export interface IMcpOptions {
    'port'?: number;
    'token'?: string;
    /** --- 稳定的软件标识，供 CLI / stdio 选择；Native 默认取用户数据目录的摘要 --- */
    'id'?: string;
    /** --- 本机实例发现默认开启；关闭后客户端需自行提供 HTTP 连接设置 --- */
    'discovery'?: boolean;
}

/** --- 主进程发送给当前 ClickGo 页面的一次命令请求 --- */
export interface IMcpRequest {
    'method': 'listTasks' | 'list' | 'execute';
    'taskId'?: string;
    'name'?: string;
    'args'?: JSONObject;
}

/** --- 服务只持有传输资源；命令数据与执行逻辑仍由 App 所属页面管理 --- */
export interface IMcpServer {
    'info': IMcpInfo;
    'close': () => Promise<void>;
}

/** --- 单次分段读取交付文件的字节数（3 的倍数，保证 base64 无填充错位） --- */
const CHUNK_BYTES = 393216;

/** --- 单个导出文件允许读取的最大字节数，64 MiB --- */
const MAX_FILE_BYTES = 64 * 1024 * 1024;

/**
 * --- 创建标准 MCP 服务，将三种操作转发到原有命令接口 ---
 * @param invoke 经过主窗体与生命周期检查的页面调用
 * @param options 本地连接选项
 * @param host 宿主软件标识及名称，不属于业务 App 的 taskId
 * @returns 服务及连接信息，参数无效、发现记录无法保护或监听失败时为 false
 */
export async function start(
    invoke: (request: IMcpRequest, signal: AbortSignal) => Promise<JSONObject>,
    options: IMcpOptions = {},
    host: { 'id': string; 'name': string; 'applicationId'?: string; } = { 'id': 'clickgo-native', 'name': 'ClickGo Native' }
): Promise<IMcpServer | false> {
    const port = options.port ?? 0;
    const token = options.token ?? randomBytes(32).toString('base64url');
    if (!Number.isInteger(port) || port < 0 || port > 65535 || !/^[A-Za-z0-9_-]{32,256}$/.test(token)) {
        return false;
    }
    const handler = createMcpHandler(() => createCommandServer(invoke), { 'maxRequestBodySize': 1024 * 1024 });
    const nodeHandler = toNodeHandler(handler, { 'maxRequestBodySize': 1024 * 1024 });
    const validateHost = localhostHostValidation();
    const validateOrigin = localhostOriginValidation();
    const expected = Buffer.from(`Bearer ${token}`);
    const http = createServer((request, response) => {
        if (request.url?.split('?')[0] !== '/mcp') {
            response.writeHead(404).end();
            return;
        }
        if (!validateHost(request, response) || !validateOrigin(request, response)) {
            return;
        }
        const authorization = Buffer.from(request.headers['authorization'] ?? '');
        if (authorization.length !== expected.length || !timingSafeEqual(authorization, expected)) {
            response.writeHead(401, { 'www-authenticate': 'Bearer realm="ClickGo Native"' }).end();
            return;
        }
        nodeHandler(request, response).catch(() => {
            if (!response.headersSent) {
                response.writeHead(500).end();
            }
        });
    });
    const listening = await new Promise<boolean>(resolve => {
        http.once('error', () => { resolve(false); });
        http.listen(port, '127.0.0.1', () => { resolve(true); });
    });
    if (!listening) {
        await handler.close();
        return false;
    }
    const address = http.address();
    if (!address || typeof address === 'string') {
        http.close();
        await handler.close();
        return false;
    }
    const info: IMcpInfo = { 'transport': 'streamable-http', 'url': `http://127.0.0.1:${address.port}/mcp`, 'token': token };
    const record = options.discovery === false ? null :
        await lInstance.publish(info, options.id ?? host.id, host.name, host.applicationId);
    if (record === false) {
        const stopped = new Promise<void>(resolve => { http.close(() => { resolve(); }); });
        await handler.close();
        http.closeAllConnections();
        await stopped;
        return false;
    }
    let closing: Promise<void> | undefined;
    return {
        'info': info,
        close: (): Promise<void> => {
            if (closing) {
                return closing;
            }
            // --- 先拒绝新连接并取消在途调用，再等待 HTTP 与 SDK 释放资源 ---
            closing = (async (): Promise<void> => {
                await record?.close();
                const stopped = new Promise<void>(resolve => {
                    http.close(() => { resolve(); });
                });
                await handler.close();
                http.closeAllConnections();
                await stopped;
            })();
            return closing;
        },
    };
}

/**
 * --- HTTP 和 stdio 使用相同的工具定义，只替换到共享执行层的调用入口 ---
 * @param invoke 已校验的命令请求及取消信号
 * @returns 声明三种通用命令操作的 MCP 服务
 */
export function createCommandServer(
    invoke: (request: IMcpRequest, signal: AbortSignal) => Promise<JSONObject>
): McpServer {
    const server = new McpServer({ 'name': 'clickgo-native', 'version': version }, {
        'instructions': `This server controls App instances inside the running desktop software; taskId is an App instance ID, not an AI task ID.
Use clickgo_list_apps to choose the intended App; ask if ambiguous. Copy that id unchanged into the taskId parameter.
Use clickgo_list_commands to discover enabled commands and their inputSchema, then clickgo_execute_command with matching args.
Export commands may return files and resource_link content. Read the provided resource URI to retrieve the exact application-generated file; do not regenerate it because a browser download event was missed.
Rediscover IDs after restart or a stale ID error. Never invent IDs or automatically retry commands that change data.`,
    });
    registerFileResources(server, invoke);
    /**
     * --- 将共享命令结果转换为 MCP 工具结果，保留结构化错误 ---
     * @param request 目标操作
     * @param signal 客户端取消信号
     * @returns MCP 结果
     */
    const call = async (request: IMcpRequest, signal: AbortSignal): Promise<CallToolResult> => {
        const result = await invoke(request, signal);
        return resultContent(result, request.taskId);
    };
    server.registerTool('clickgo_list_apps', {
        'title': 'List running applications inside this software',
        'description': `List running App instances in this software as {ok, data: [{id, name}]}. Use the chosen id as taskId for command tools. Ask if the target is ambiguous; rediscover IDs after restart.`,
        'inputSchema': fromJsonSchema<Record<string, never>>({ 'type': 'object', 'additionalProperties': false }),
        'outputSchema': fromJsonSchema<JSONObject>({
            'type': 'object', 'required': ['ok'],
            'properties': {
                'ok': { 'type': 'boolean' },
                'data': {
                    'type': 'array', 'description': 'Currently running App instances inside this software.',
                    'items': {
                        'type': 'object', 'required': ['id', 'name'],
                        'properties': {
                            'id': { 'type': 'string', 'description': 'Opaque running App instance ID. Copy unchanged into the taskId argument of subsequent tools; rediscover after restart.' },
                            'name': { 'type': 'string', 'description': 'Application name to help select the target requested by the user; names need not be unique.' },
                        },
                    },
                },
                'error': { 'type': 'object', 'description': 'Failure details when ok is false.' },
            },
        }),
        'annotations': { 'readOnlyHint': true, 'idempotentHint': true, 'openWorldHint': false },
    }, async (_args, context) => call({ 'method': 'listTasks' }, context.mcpReq.signal));
    server.registerTool('clickgo_list_commands', {
        'title': 'Discover commands in the selected application',
        'description': `List the selected App's exposed commands, inputSchema and availability. Inspect enabled and disabledReason before calling clickgo_execute_command.`,
        'inputSchema': fromJsonSchema<{ 'taskId': string; }>({
            'type': 'object', 'properties': { 'taskId': {
                'type': 'string', 'minLength': 1,
                'description': 'Running App instance ID: copy the id field of the chosen item from clickgo_list_apps. This is not a software ID or an AI task ID.',
            } },
            'required': ['taskId'], 'additionalProperties': false,
        }),
        'annotations': { 'readOnlyHint': true, 'idempotentHint': true, 'openWorldHint': false },
    }, async (args, context) => call({ 'method': 'list', 'taskId': args.taskId }, context.mcpReq.signal));
    server.registerTool('clickgo_execute_command', {
        'title': 'Execute a command in the selected application',
        'description': `Execute an enabled, exposed command from clickgo_list_commands in the same App. Follow its inputSchema; do not automatically retry commands that change data.`,
        'inputSchema': fromJsonSchema<{ 'taskId': string; 'name': string; 'args'?: JSONObject; }>({
            'type': 'object',
            'properties': {
                'taskId': {
                    'type': 'string', 'minLength': 1,
                    'description': 'Running App instance ID: copy the id field of the chosen item from clickgo_list_apps. This is not a software ID or an AI task ID.',
                },
                'name': {
                    'type': 'string', 'minLength': 1,
                    'description': 'Exact command name returned by clickgo_list_commands for this taskId.',
                },
                'args': {
                    'type': 'object',
                    'description': 'Command arguments matching that command\'s inputSchema from clickgo_list_commands. Use {} for a command with no arguments.',
                },
            },
            'required': ['taskId', 'name'], 'additionalProperties': false,
        }),
        // --- 通用执行工具可产生修改；具体行为说明由目标命令元数据提供 ---
        'annotations': { 'readOnlyHint': false, 'destructiveHint': true, 'openWorldHint': true },
    }, async (args, context) => call({
        'method': 'execute', 'taskId': args.taskId, 'name': args.name, 'args': args.args ?? {},
    }, context.mcpReq.signal));
    return server;
}

/**
 * --- 校验命令返回的文件描述，确保 URI 和读取命令归属当前 App ---
 * @param value 待校验的文件描述
 * @param taskId 当前 App 实例 ID
 * @returns 通过校验的文件描述对象，无效时为 false
 */
function fileInfo(value: unknown, taskId: string): JSONObject | false {
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
        return false;
    }
    const file = value as JSONObject;
    if (typeof file['fileId'] !== 'string' || !/^[0-9a-f-]{36}$/.test(file['fileId']) ||
        typeof file['fileName'] !== 'string' || !file['fileName'] ||
        typeof file['mimeType'] !== 'string' ||
        typeof file['byteLength'] !== 'number' || !Number.isSafeInteger(file['byteLength']) ||
        file['byteLength'] < 0 || file['byteLength'] > MAX_FILE_BYTES ||
        file['uri'] !== `clickgo-file:///task/${encodeURIComponent(taskId)}/${file['fileId']}` ||
        file['readCommand'] !== 'clickgo.file.read') {
        return false;
    }
    return file;
}

/**
 * --- 将已校验的框架文件描述转成标准资源链接，同时保留原有结构化结果 ---
 * @param result 页面统一执行器的 JSON 结果
 * @param taskId 本次调用所属 App，链接不得指向其他 App
 * @returns MCP 文本、结构化数据及文件资源链接
 */
function resultContent(result: JSONObject, taskId?: string): CallToolResult {
    const content: CallToolResult['content'] = [{ 'type': 'text', 'text': JSON.stringify(result) }];
    if (result['ok'] === true && taskId && Array.isArray(result['files'])) {
        for (const value of result['files']) {
            const file = fileInfo(value, taskId);
            if (file === false) {
                continue;
            }
            content.push({
                'type': 'resource_link',
                'uri': file['uri'] as string,
                'name': file['fileName'] as string,
                'mimeType': file['mimeType'] as string,
                'size': file['byteLength'] as number,
                'description': 'File produced by the application export. Read this resource to retrieve the exact bytes before it expires.',
            });
        }
    }
    return { 'content': content, 'structuredContent': result, 'isError': result['ok'] !== true };
}

/**
 * --- 注册 MCP 文件资源模板，按 taskId 分段读取 App 已交付的文件 ---
 * @param server 要添加文件读取功能的 HTTP 或 stdio MCP 服务
 * @param invoke App 命令调用函数；按 taskId 执行 clickgo.file.read，并传递取消信号
 * @returns 无返回值；读取失败时按 MCP SDK 契约抛出 ResourceNotFoundError
 */
function registerFileResources(
    server: McpServer,
    invoke: (request: IMcpRequest, signal: AbortSignal) => Promise<JSONObject>
): void {
    server.registerResource(
        'application-export',
        new ResourceTemplate('clickgo-file:///task/{taskId}/{fileId}', { 'list': undefined }),
        {
            'title': 'Application export',
            'description': 'Read files explicitly delivered by an App command. Handles expire with the App, Form or Panel; no filesystem path is accepted.',
        },
        async (uri, variables, context) => {
            const taskId = variables['taskId'];
            const fileId = variables['fileId'];
            if (typeof taskId !== 'string' || typeof fileId !== 'string') {
                throw new ResourceNotFoundError(uri.href);
            }
            const parts: Buffer[] = [];
            let offset = 0;
            let expected: JSONObject | undefined;
            for (;;) {
                if (context.mcpReq.signal.aborted) {
                    throw new ResourceNotFoundError(uri.href, 'File transfer was cancelled');
                }
                const result = await invoke({
                    'method': 'execute',
                    'taskId': taskId,
                    'name': 'clickgo.file.read',
                    'args': { 'fileId': fileId, 'offset': offset, 'length': CHUNK_BYTES },
                }, context.mcpReq.signal);
                const chunk = result['data'];
                if (result['ok'] !== true || !chunk || typeof chunk !== 'object' || Array.isArray(chunk)) {
                    throw new ResourceNotFoundError(uri.href, 'The exported file is no longer available');
                }
                const file = fileInfo(chunk['file'], taskId);
                if (file === false || file['uri'] !== uri.href || file['fileId'] !== fileId ||
                    chunk['offset'] !== offset || chunk['encoding'] !== 'base64' || typeof chunk['data'] !== 'string' ||
                    chunk['data'].length > CHUNK_BYTES / 3 * 4 ||
                    expected && (file['byteLength'] !== expected['byteLength'] || file['mimeType'] !== expected['mimeType'])) {
                    throw new ResourceNotFoundError(uri.href, 'Invalid exported file response');
                }
                expected ??= file;
                const bytes = Buffer.from(chunk['data'], 'base64');
                if (bytes.toString('base64') !== chunk['data'] || offset + bytes.length > (file['byteLength'] as number)) {
                    throw new ResourceNotFoundError(uri.href, 'Invalid exported file bytes');
                }
                parts.push(bytes);
                offset += bytes.length;
                if (chunk['nextOffset'] === null) {
                    if (offset !== file['byteLength']) {
                        throw new ResourceNotFoundError(uri.href, 'Incomplete exported file');
                    }
                    return {
                        'contents': [{
                            'uri': uri.href,
                            'mimeType': file['mimeType'] as string,
                            'blob': Buffer.concat(parts, offset).toString('base64'),
                        }],
                    };
                }
                if (!bytes.length || chunk['nextOffset'] !== offset) {
                    throw new ResourceNotFoundError(uri.href, 'Invalid file offset');
                }
            }
        }
    );
}
