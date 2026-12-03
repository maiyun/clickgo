// --- 系统 ---
import { open } from 'node:fs/promises';
import { parseArgs } from 'node:util';
// --- 第三方 ---
import { serveStdio } from '@modelcontextprotocol/server/stdio';
import type { JSONObject } from '@modelcontextprotocol/server';
// --- 库和定义 ---
import * as lClient from './client.js';
import * as lInstance from './instance.js';
import * as lMcp from './mcp.js';
import type { IStartupEntry } from './startup.js';

/** --- 当前软件的命令进程归属、帮助名称及退出信号 --- */
export interface IRunOptions {
    'applicationId': string;
    'command': string;
    /** --- Electron 退出事件可先取消接入操作，再由 launcher 排空输出并退出 --- */
    'signal'?: AbortSignal;
    /** --- 宿主明确授权的 GUI 启动入口；省略时只连接运行实例 --- */
    'startup'?: IStartupEntry;
}

/** --- CLI 参数与 stdin 读取的字节上限，1 MiB --- */
const MAX_ARGS_BYTES = 1024 * 1024;

/**
 * --- 运行当前软件的 CLI 或 stdio 适配器，业务逻辑仍在目标 App 的共享执行器中 ---
 * @param args 进程参数
 * @param options 软件归属、帮助中的可执行文件名称及宿主退出信号
 * @returns 无返回值；stdio 模式持续服务直到客户端关闭 stdin 或进程收到退出信号
 */
export async function run(args: string[], options: IRunOptions): Promise<void> {
    /** --- CLI 结果固定为 JSON；stdio 模式 stdout 专用于 MCP，帮助文本不得混入 --- */
    const commandPrefix = `${options.command} --cli`;
    const mcpPrefix = `${options.command} --mcp`;
    const help = `ClickGo Native command interface

  ${commandPrefix} instances [--json]
  ${commandPrefix} apps [--host <software-id|instance-id>] [--json]
  ${commandPrefix} commands --app <taskId> [--host <id>] [--json]
  ${commandPrefix} execute --app <taskId> --name <command> [--args <json> | --args-file <path|->] [--host <id>] [--json]
  ${mcpPrefix} [--host <software-id|instance-id>]

instances lists this software's running instances; apps discovers ClickGo Apps inside the selected instance.
commands returns descriptions, argument schemas and availability. Only exposed commands can be executed.
All command results are JSON. Errors use a nonzero exit code. MCP uses standard stdio.
This executable only connects to its own software installation.
${options.startup ? 'The software opens automatically when a command needs it.' : 'Open the software before using commands.'}
MCP and local discovery must be enabled. Rediscover App taskIds after restart.
Multiple matching instances require an explicit instance ID from instances.
`;

    let parsed;
    try {
        parsed = parseArgs({
            'args': args, 'allowPositionals': true, 'strict': true,
            'options': {
                'host': { 'type': 'string' }, 'app': { 'type': 'string' }, 'name': { 'type': 'string' },
                'args': { 'type': 'string' }, 'args-file': { 'type': 'string' },
                'json': { 'type': 'boolean' }, 'help': { 'type': 'boolean', 'short': 'h' },
            },
        });
    }
    catch {
        // --- 错误的 stdio 启动参数只写 stderr，不污染协议输出 ---
        process.stderr.write(`Invalid CLI options. Run ${commandPrefix} --help.\n`);
        process.exitCode = 1;
        return;
    }
    const values = parsed.values;
    const command = parsed.positionals[0];
    if (values.help || !command) {
        process.stdout.write(help);
        return;
    }
    const allowed: Record<string, string[]> = {
        'instances': ['json'], 'apps': ['host', 'json'], 'commands': ['host', 'app', 'json'],
        'execute': ['host', 'app', 'name', 'args', 'args-file', 'json'], 'mcp': ['host'],
    };
    if (!Object.hasOwn(allowed, command) || parsed.positionals.length !== 1 ||
        Object.keys(values).some(key => !allowed[command].includes(key))) {
        process.stderr.write(`Invalid command or options. Run ${commandPrefix} --help.\n`);
        process.exitCode = 1;
        return;
    }
    if (command === 'instances') {
        const instances = (await lInstance.list()).filter(
            instance => instance.applicationId === options.applicationId
        );
        output({ 'ok': true, 'data': instances.map(instance => ({
            'id': instance.id, 'instance': instance.instance, 'name': instance.name, 'pid': instance.pid,
        })) });
        return;
    }
    if (command === 'mcp') {
        const server = serveStdio(() => lMcp.createCommandServer(
            (request, signal) => lClient.invoke(values.host, request, signal, options.applicationId, options.startup)
        ), {
            onerror: (): void => { process.stderr.write('The stdio MCP connection reported a protocol error.\n'); },
        });
        /** --- Electron 仍有运行循环，必须等协议关闭后明确结束命令进程 --- */
        let stop: () => void;
        const closed = new Promise<void>(resolve => {
            stop = (): void => { void server.close().then(resolve, resolve); };
            process.once('SIGINT', stop);
            process.once('SIGTERM', stop);
            process.stdin.once('end', stop);
            process.stdin.once('close', stop);
            process.stdin.once('error', stop);
            process.stdout.once('error', stop);
            options.signal?.addEventListener('abort', stop, { 'once': true });
            if (options.signal?.aborted) {
                stop();
            }
        });
        await closed;
        process.removeListener('SIGINT', stop!);
        process.removeListener('SIGTERM', stop!);
        process.stdin.removeListener('end', stop!);
        process.stdin.removeListener('close', stop!);
        process.stdin.removeListener('error', stop!);
        process.stdout.removeListener('error', stop!);
        options.signal?.removeEventListener('abort', stop!);
        return;
    }
    if (command !== 'apps' && !values.app || command === 'execute' &&
        (!values.name || values.args !== undefined && values['args-file'] !== undefined)) {
        output({ 'ok': false, 'error': { 'code': 'invalid-input', 'message': 'Provide --app and --name for execution, and at most one JSON argument source' } });
        return;
    }
    const controller = new AbortController();
    const cancel = (): void => {
        controller.abort();
        if (values['args-file'] === '-') {
            process.stdin.destroy();
        }
    };
    process.once('SIGINT', cancel);
    process.once('SIGTERM', cancel);
    options.signal?.addEventListener('abort', cancel, { 'once': true });
    if (options.signal?.aborted) {
        cancel();
    }
    try {
        const request: lMcp.IMcpRequest = { 'method': 'listTasks' };
        if (command === 'commands') {
            request.method = 'list';
            request.taskId = values.app;
        }
        else if (command === 'execute') {
            const input = await readArguments(values.args, values['args-file']);
            if (input === false) {
                if (controller.signal.aborted) {
                    output({ 'ok': false, 'error': { 'code': 'cancelled', 'message': 'Command was cancelled' } });
                }
                else {
                    output({ 'ok': false, 'error': {
                        'code': 'invalid-input', 'message': 'Command arguments must be a JSON object no larger than 1 MiB',
                    } });
                }
                return;
            }
            request.method = 'execute';
            request.taskId = values.app;
            request.name = values.name;
            request.args = input;
        }
        output(await lClient.invoke(values.host, request, controller.signal, options.applicationId, options.startup));
    }
    finally {
        process.removeListener('SIGINT', cancel);
        process.removeListener('SIGTERM', cancel);
        options.signal?.removeEventListener('abort', cancel);
    }
}

/**
 * --- 读取 JSON 参数，不把参数内容插入 shell 或执行为脚本 ---
 * @param text 命令行直接传入的 JSON
 * @param path 参数文件路径，- 表示 stdin
 * @returns 参数对象，格式、大小或文件无效时为 false
 */
async function readArguments(text: string | undefined, path: string | undefined): Promise<JSONObject | false> {
    try {
        if (path === '-') {
            const chunks: Buffer[] = [];
            let size = 0;
            for await (const chunk of process.stdin) {
                const buffer = Buffer.from(chunk as Uint8Array);
                size += buffer.length;
                if (size > MAX_ARGS_BYTES) {
                    return false;
                }
                chunks.push(buffer);
            }
            text = Buffer.concat(chunks).toString('utf8');
        }
        else if (path) {
            const file = await open(path, 'r');
            try {
                const stat = await file.stat();
                if (!stat.isFile() || stat.size > MAX_ARGS_BYTES) {
                    return false;
                }
                text = await file.readFile('utf8');
            }
            finally {
                await file.close();
            }
        }
        if (text && Buffer.byteLength(text) > MAX_ARGS_BYTES) {
            return false;
        }
        const value: unknown = JSON.parse(text ?? '{}');
        return value !== null && typeof value === 'object' && !Array.isArray(value) ? value as JSONObject : false;
    }
    catch {
        return false;
    }
}

/**
 * --- 普通命令输出与 MCP stdout 分开；只显示结果，不显示发现记录中的 token ---
 * @param result 操作结果
 * @returns 无返回值；失败结果设置非零退出状态
 */
function output(result: JSONObject): void {
    process.stdout.write(`${JSON.stringify(result)}\n`);
    if (result['ok'] !== true) {
        process.exitCode = 1;
    }
}
