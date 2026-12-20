/**
 * --- 保护继承 AbstractThread 的线程类不被混淆，确保独立线程代码可执行 ---
 */
import { parseAst } from 'rollup/parseAst';

/**
 * --- 保留线程类的独立执行能力，其他应用代码继续混淆 ---
 * @param code Terser 压缩后的应用代码
 * @returns 标记线程类后的代码
 */
export function protectThreads(code: string): string {
    if (!code.includes('AbstractThread')) {
        return code;
    }
    const positions: Array<{ 'position': number; 'text': string; }> = [];
    const visit = (value: unknown): void => {
        if (!value || typeof value !== 'object') {
            return;
        }
        if (Array.isArray(value)) {
            for (const item of value) {
                visit(item);
            }
            return;
        }
        const node = value as Record<string, unknown>;
        if (node['type'] === 'ClassDeclaration' || node['type'] === 'ClassExpression') {
            const parent = node['superClass'] as Record<string, unknown> | null;
            const property = parent?.['property'] as Record<string, unknown> | undefined;
            const isMemberThread = parent?.['type'] === 'MemberExpression' &&
                (property?.['name'] === 'AbstractThread' || property?.['value'] === 'AbstractThread');
            const isDirectThread = parent?.['type'] === 'Identifier' && parent['name'] === 'AbstractThread';
            if ((isMemberThread || isDirectThread) &&
                typeof node['start'] === 'number' && typeof node['end'] === 'number') {
                positions.push({ 'position': node['start'], 'text': '/* javascript-obfuscator:disable */' });
                positions.push({ 'position': node['end'], 'text': '/* javascript-obfuscator:enable */' });
            }
        }
        for (const child of Object.values(node)) {
            visit(child);
        }
    };
    visit(parseAst(code));
    if (!positions.length) {
        return code;
    }
    positions.sort((a, b) => a.position - b.position);
    const parts: string[] = [];
    let last = 0;
    for (const item of positions) {
        if (item.position > last) {
            parts.push(code.slice(last, item.position));
        }
        parts.push(item.text);
        last = item.position;
    }
    if (last < code.length) {
        parts.push(code.slice(last));
    }
    return parts.join('');
}
