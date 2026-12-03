import type { IAgentInfo } from './types';

/**
 * --- 只介绍接入入口，实时 App ID 和命令参数由代理通过接口发现 ---
 * @param info 当前环境的接入信息
 * @returns 可复制的简短英文 Markdown，不嵌入运行实例快照
 */
export function format(info: IAgentInfo): string {
    let webMcp = 'WebMCP tools register automatically when supported.';
    if (info.webMcp.status === 'unsupported') {
        webMcp = 'WebMCP is not supported by this browser.';
    }
    else if (info.webMcp.registrationStatus === 'failed') {
        webMcp = 'WebMCP tool registration failed; use the JavaScript API.';
    }
    const lines = [
        `Browser: use \`${info.browser.api}\` on this page. ${webMcp}`,
        'Call `listTasks()`, choose an App id, inspect `list(taskId)`, ' +
            'then `await execute(taskId, name, args)` per inputSchema. Rediscover IDs after restart.',
        'Export `files`: use the Native resource URI or `readCommand`/`readChunkSize` for the same bytes. ' +
            'Missed downloads are not export failures.',
    ];
    if (info.browser.url !== null && info.native === null) {
        lines.unshift(`Page: ${JSON.stringify(info.browser.url)}`);
    }
    const native = info.native;
    if (native !== null) {
        lines.push(
            '',
            'Local MCP (stdio):',
            json({ 'command': native.command, 'args': [...native.args, '--mcp'] }),
            'Discover tools with `tools/list`; use them to list Apps, inspect commands and execute.',
            'CLI: use the same executable and initial arguments, replacing `--mcp` with `--cli --help`.',
            native.startup === 'auto'
                ? 'CLI/stdio automatically open the software when needed.'
                : 'Open the software with MCP and local discovery enabled before using CLI/stdio.'
        );
        if (native.startup === 'auto' && (!native.mcp.enabled || !native.mcp.discovery)) {
            lines.push('MCP and local discovery must be enabled by the software for automatic startup to work.');
        }
    }
    if (info.http !== null) {
        lines.push(
            '',
            'HTTP MCP (temporary authorized connection):',
            json({ 'url': info.http.url, 'headers': { 'Authorization': `Bearer ${info.http.token}` } }),
            'Keep this credential private and obtain fresh settings after restart. Discover tools with `tools/list`.'
        );
    }
    else if (native !== null) {
        lines.push(
            'HTTP MCP: obtain the current URL and Authorization header from the software\'s connection settings.'
        );
    }
    return lines.join('\n');
}

/**
 * --- 将配置对象序列化为带围栏的 JSON 代码块并转义反引号 ---
 * @param value 待序列化对象
 * @returns Markdown JSON 代码块
 */
function json(value: unknown): string {
    return `\`\`\`json\n${JSON.stringify(value, null, 2).replaceAll('`', '\\u0060')}\n\`\`\``;
}
