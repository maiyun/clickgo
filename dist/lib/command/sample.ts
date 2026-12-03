import type { ISchema, TJson } from './types';

/** --- 单条校验规则，对象为 schema，布尔值为全允许或全拒绝 --- */
type TRule = ISchema | boolean;

/** --- 示例字符串最大长度，防止正则或 minLength 构造过大文本 --- */
const MAX_STRING = 2048;

/** --- 示例数组最大元素数，限制生成体积 --- */
const MAX_ITEMS = 128;

/** --- 正则字符类采样候选字符表 --- */
const PATTERN_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_- .@/';

/**
 * --- 根据命令输入 schema 构造一个可通过校验的示例 JSON 值 ---
 * @param root 根 schema
 * @param resolve 本地 `$ref` 解析器
 * @param matches 单条规则校验函数
 * @returns 通过全部约束的示例值；超出预算或无法构造时返回 undefined
 */
export function buildSample(
    root: ISchema,
    resolve: (ref: string) => TRule | null,
    matches: (value: TJson, rule: TRule) => boolean
): TJson | undefined {
    let budget = 4096;

    function generate(
        rules: TRule[],
        variant: number,
        depth: number,
        ancestors: ISchema[],
        optional = false,
        used?: Set<string>
    ): TJson | undefined {
        if (depth > 16 || --budget <= 0) {
            return;
        }

        // 先展开引用与合取（allOf），再逐分支尝试析取（anyOf/oneOf），使同级约束共同生效
        function expand(pending: TRule[], constraints: ISchema[], branches: number): TJson | undefined {
            if (branches > 32) {
                return;
            }
            while (pending.length) {
                if (--budget <= 0) {
                    return;
                }
                const node = pending.pop()!;
                if (node === false) {
                    return;
                }
                if (node === true || constraints.includes(node)) {
                    continue;
                }
                if (optional && ancestors.includes(node)) {
                    return;
                }
                constraints.push(node);
                if (node.$ref) {
                    pending.push(resolve(node.$ref) ?? false);
                }
                if (node.allOf) {
                    if (node.allOf.length > budget) {
                        return;
                    }
                    for (const child of node.allOf) {
                        pending.push(child);
                    }
                }
                if (node.anyOf || node.oneOf) {
                    for (const any of node.anyOf ?? [true]) {
                        for (const one of node.oneOf ?? [true]) {
                            if (--budget <= 0) {
                                return;
                            }
                            const value = expand([...pending, any, one], [...constraints], branches + 1);
                            if (value !== undefined) {
                                return value;
                            }
                        }
                    }
                    return;
                }
            }
            const accepts = (value: TJson): boolean => --budget > 0 &&
                !used?.has(JSON.stringify(value)) && constraints.every(rule => matches(value, rule));
            for (const rule of constraints) {
                const pools = [
                    rule.examples,
                    Object.hasOwn(rule, 'default') ? [rule.default!] : undefined,
                    Object.hasOwn(rule, 'const') ? [rule.const!] : undefined,
                    rule.enum,
                ];
                for (const values of pools) {
                    if (!values) {
                        continue;
                    }
                    for (let i = 0; i < values.length && budget > 0; ++i) {
                        const candidate = values[(i + variant) % values.length];
                        if (accepts(candidate)) {
                            return candidate;
                        }
                    }
                }
            }
            let type = constraints.find(s => s.type === 'integer')?.type ?? constraints.find(s => s.type)?.type;
            if (!type) {
                if (constraints.some(s => (s.properties ?? s.required) !== undefined)) {
                    type = 'object';
                }
                else if (constraints.some(s => s.items !== undefined || s.minItems !== undefined)) {
                    type = 'array';
                }
                else if (constraints.some(s => s.minimum !== undefined || s.maximum !== undefined ||
                    s.exclusiveMinimum !== undefined || s.exclusiveMaximum !== undefined)) {
                    type = 'number';
                }
                else {
                    type = 'string';
                }
            }

            if (type === 'object') {
                const required = new Set(constraints.flatMap(s => s.required ?? []));
                const keys = new Set([...required, ...constraints.flatMap(s => Object.keys(s.properties ?? {}))]);
                const object = Object.create(null) as Record<string, TJson>;
                const path = [...ancestors, ...constraints];
                for (const key of keys) {
                    if (budget <= 0) {
                        return;
                    }
                    const child = constraints.map(s => s.properties && Object.hasOwn(s.properties, key)
                        ? s.properties[key] : s.additionalProperties ?? true);
                    const value = generate(child, variant, depth + 1, path, !required.has(key));
                    if (value !== undefined) {
                        object[key] = value;
                    }
                    else if (required.has(key)) {
                        return;
                    }
                }
                if (accepts(object)) {
                    return object;
                }
                for (const key of keys) {
                    if (!required.has(key)) {
                        delete object[key];
                    }
                }
                if (accepts(object)) {
                    return object;
                }
                return;
            }
            if (type === 'array') {
                const min = Math.max(0, ...constraints.map(s => s.minItems ?? 0));
                const max = Math.min(MAX_ITEMS, ...constraints.map(s => s.maxItems ?? MAX_ITEMS));
                if (min > max) {
                    return;
                }
                const length = Math.max(min, max ? 1 : 0);
                const items = constraints.map(s => s.items ?? true);
                const seen = constraints.some(s => s.uniqueItems) ? new Set<string>() : undefined;
                const path = [...ancestors, ...constraints];
                const array: TJson[] = [];
                for (let i = 0; i < length; ++i) {
                    const item = generate(items, variant + i, depth + 1, path, i >= min, seen);
                    if (item === undefined) {
                        break;
                    }
                    if (seen) {
                        seen.add(JSON.stringify(item));
                    }
                    array.push(item);
                }
                if (accepts(array)) {
                    return array;
                }
                if (!min && accepts([])) {
                    return [];
                }
                return;
            }
            let candidates: TJson[] = [];
            if (type === 'integer' || type === 'number') {
                const low = Math.max(
                    -Infinity,
                    ...constraints.map(s => Math.max(s.minimum ?? -Infinity, s.exclusiveMinimum ?? -Infinity))
                );
                const high = Math.min(
                    Infinity,
                    ...constraints.map(s => Math.min(s.maximum ?? Infinity, s.exclusiveMaximum ?? Infinity))
                );
                candidates = [
                    Math.max(low, Math.min(high, variant + 1)),
                    low + variant,
                    high - variant,
                    Math.ceil(low) + 1 + variant,
                    Math.floor(high) - 1 - variant,
                    Math.ceil(low),
                    Math.floor(high),
                    low / 2 + high / 2,
                    low + Math.max(Number.MIN_VALUE, Math.abs(low) * Number.EPSILON),
                    high - Math.max(Number.MIN_VALUE, Math.abs(high) * Number.EPSILON),
                    0,
                    -1,
                ].filter(Number.isFinite);
            }
            else if (type === 'string') {
                const min = Math.max(0, ...constraints.map(s => s.minLength ?? 0));
                const max = Math.min(MAX_STRING, ...constraints.map(s => s.maxLength ?? MAX_STRING));
                if (min > max) {
                    return;
                }
                for (const rule of constraints) {
                    if (!rule.pattern) {
                        continue;
                    }
                    const value = patternSample(rule.pattern, min, variant);
                    if (value !== undefined) {
                        candidates.push(value);
                    }
                }
                const letter = String.fromCharCode(97 + variant % 26);
                for (const text of [variant ? `example${variant}` : 'example', letter, String(variant), '']) {
                    candidates.push(text.slice(0, max).padEnd(min, letter));
                }
            }
            else if (type === 'boolean') {
                candidates = [variant % 2 === 0, variant % 2 !== 0];
            }
            else {
                candidates = [null];
            }
            if (!constraints.some(s => s.type)) {
                candidates.push(variant, true, false, null, {}, []);
            }
            return candidates.find(accepts);
        }
        return expand([...rules], [], 0);
    }

    for (let variant = 0; variant < 4 && budget > 0; ++variant) {
        const value = generate([root], variant, 0, []);
        if (value !== undefined) {
            return value;
        }
    }
    return undefined;
}

/**
 * --- 为常见的字面量与字符类正则生成候选字符串；复杂正则应通过 examples 提供示例 ---
 * @param pattern 正则表达式文本
 * @param minLength 最小长度要求
 * @param variant 候选变体序号
 * @returns 候选字符串，不支持的语法或超长时返回 undefined
 */
function patternSample(pattern: string, minLength: number, variant: number): string | undefined {
    if (pattern.length > 256) {
        return;
    }
    const source = pattern.replace(/^\^/u, '').replace(/\$$/u, '');
    const token = /(\[(?:\\.|[^\\\]])+\]|\\[dws]|\\[^\w]|\.|[^.?*+(){}[\]\\^$|])(?:\{(\d+)(?:(,)(\d*))?\}|([+*?]))?/uy;
    const segments: Array<{ 'value': string; 'count': number; 'limit': number; }> = [];
    let size = 0;
    while (token.lastIndex < source.length) {
        const match = token.exec(source);
        if (!match) {
            return;
        }
        const [, atom, count, comma, upper, modifier] = match;
        let value = atom;
        if (atom.startsWith('[') || atom.startsWith('\\') || atom === '.') {
            const test = new RegExp(atom, 'u');
            const available = [...PATTERN_ALPHABET, ...atom].filter(char => test.test(char));
            if (!available.length) {
                return;
            }
            value = available[variant % available.length];
        }
        let n = 1;
        if (count !== undefined) {
            n = Number(count);
        }
        else if (modifier === '*' || modifier === '?') {
            n = 0;
        }
        size += n;
        if (size > MAX_STRING) {
            return;
        }
        let limit = n;
        if (comma) {
            limit = Number(upper || MAX_STRING);
        }
        else if (modifier === '+' || modifier === '*') {
            limit = MAX_STRING;
        }
        else if (modifier === '?') {
            limit = 1;
        }
        segments.push({ 'value': value, 'count': n, 'limit': limit });
    }
    for (const segment of segments) {
        const add = Math.min(segment.limit - segment.count, Math.max(0, minLength - size));
        segment.count += add;
        size += add;
    }
    return segments.map(s => s.value.repeat(s.count)).join('');
}
