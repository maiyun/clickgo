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

// ================
// --- 公开类型 ---
// ================

/** --- 解析后的语义版本号 --- */
export interface IParsedVersion {
    'major': number;
    'minor': number;
    'patch': number;
    'prerelease': string;
}

/** --- 标准 latest.json 中单平台安装包条目 --- */
export interface IUpdateFeedPlatform {
    'url': string;
    'sha256': string;
}

/** --- 标准 latest.json 中 .cga 热更新条目 --- */
export interface IUpdateFeedCga {
    'version': string;
    'url': string;
    'sha256': string;
    'notes'?: string;
}

/** --- 标准 ClickGo 更新清单 latest.json（独立网页、Native 与 WebOS 共用） --- */
export interface IUpdateFeed {
    'version'?: string;
    'notes'?: string;
    'platforms'?: Record<string, IUpdateFeedPlatform>;
    'cga'?: IUpdateFeedCga;
}

// ================
// --- 内部常量 ---
// ================

/** --- 标准三段语义版本格式（支持可选前导 v 与预发布标签，拒绝前导零） --- */
const SEMVER_PATTERN = /^v?(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-([0-9A-Za-z.-]+))?$/;

// ================
// --- 公开 API ---
// ================

/**
 * --- 解析标准语义版本号（X.Y.Z，支持可选前导 v 与 -prerelease），拒绝前导零与不安全整数 ---
 * @param raw 原始版本字符串
 * @returns 解析结果；格式无效返回 null
 */
export function parseVersion(raw: string): IParsedVersion | null {
    if (typeof raw !== 'string') {
        return null;
    }
    const match = SEMVER_PATTERN.exec(raw.trim());
    if (!match) {
        return null;
    }
    const major = Number(match[1]);
    const minor = Number(match[2]);
    const patch = Number(match[3]);
    if (!Number.isSafeInteger(major) || !Number.isSafeInteger(minor) || !Number.isSafeInteger(patch)) {
        return null;
    }
    return {
        'major': major,
        'minor': minor,
        'patch': patch,
        'prerelease': match[4] ?? '',
    };
}

/**
 * --- 比较两个语义版本号（与 ClickGo Native 更新器规则一致） ---
 * @param a 版本 A
 * @param b 版本 B
 * @returns A > B 返回 1，A < B 返回 -1，相等返回 0；任一格式无效返回 null
 */
export function compareVersion(a: string, b: string): -1 | 0 | 1 | null {
    const va = parseVersion(a);
    const vb = parseVersion(b);
    if (!va || !vb) {
        return null;
    }
    if (va.major !== vb.major) {
        return va.major > vb.major ? 1 : -1;
    }
    if (va.minor !== vb.minor) {
        return va.minor > vb.minor ? 1 : -1;
    }
    if (va.patch !== vb.patch) {
        return va.patch > vb.patch ? 1 : -1;
    }
    if (!va.prerelease && !vb.prerelease) {
        return 0;
    }
    if (!va.prerelease) {
        return 1;
    }
    if (!vb.prerelease) {
        return -1;
    }
    return comparePrerelease(va.prerelease, vb.prerelease);
}

/**
 * --- 判断候选版本是否高于当前版本 ---
 * @param current 当前应用版本
 * @param candidate 更新清单中的候选版本
 * @returns 候选版本更高返回 true，相等或更旧返回 false；任一格式无效返回 null
 */
export function isNewerVersion(current: string, candidate: string): boolean | null {
    const cmp = compareVersion(candidate, current);
    return cmp === null ? null : cmp > 0;
}

/**
 * --- 校验并规范化标准 ClickGo 更新清单 latest.json ---
 * @param json 解析后的 JSON 值
 * @returns 规范化后的更新清单；既无合法 cga.version 也无合法顶层 version 时返回 null
 */
export function parseUpdateFeed(json: unknown): IUpdateFeed | null {
    if (!json || typeof json !== 'object' || Array.isArray(json)) {
        return null;
    }
    const raw = json as Record<string, unknown>;
    const topVersion = normalizeVersionString(raw['version']);
    const cgaRaw = raw['cga'];
    let cga: IUpdateFeedCga | undefined = undefined;
    if (cgaRaw && typeof cgaRaw === 'object' && !Array.isArray(cgaRaw)) {
        const cgaObj = cgaRaw as Record<string, unknown>;
        const cgaVer = normalizeVersionString(cgaObj['version']);
        if (cgaVer) {
            cga = {
                'version': cgaVer,
                'url': typeof cgaObj['url'] === 'string' ? cgaObj['url'].trim() : '',
                'sha256': typeof cgaObj['sha256'] === 'string' ? cgaObj['sha256'].trim() : '',
                ...(typeof cgaObj['notes'] === 'string' ? { 'notes': cgaObj['notes'] } : {}),
            };
        }
    }
    if (!topVersion && !cga) {
        return null;
    }
    let platforms: Record<string, IUpdateFeedPlatform> | undefined = undefined;
    const platformsRaw = raw['platforms'];
    if (platformsRaw && typeof platformsRaw === 'object' && !Array.isArray(platformsRaw)) {
        const mapped: Record<string, IUpdateFeedPlatform> = {};
        for (const [key, entry] of Object.entries(platformsRaw as Record<string, unknown>)) {
            if (!entry || typeof entry !== 'object' || Array.isArray(entry)) {
                continue;
            }
            const item = entry as Record<string, unknown>;
            if (typeof item['url'] === 'string' && typeof item['sha256'] === 'string') {
                mapped[key] = {
                    'url': item['url'].trim(),
                    'sha256': item['sha256'].trim(),
                };
            }
        }
        platforms = mapped;
    }
    return {
        ...(topVersion ? { 'version': topVersion } : {}),
        ...(typeof raw['notes'] === 'string' ? { 'notes': raw['notes'] } : {}),
        ...(platforms ? { 'platforms': platforms } : {}),
        ...(cga ? { 'cga': cga } : {}),
    };
}

// ================
// --- 内部辅助函数 ---
// ================

function normalizeVersionString(value: unknown): string | null {
    if (typeof value !== 'string') {
        return null;
    }
    const trimmed = value.trim();
    if (!trimmed || !parseVersion(trimmed)) {
        return null;
    }
    return trimmed.replace(/^v/i, '');
}

function comparePrerelease(a: string, b: string): -1 | 0 | 1 {
    const aParts = a.split('.');
    const bParts = b.split('.');
    const len = Math.max(aParts.length, bParts.length);
    for (let i = 0; i < len; ++i) {
        const ap = aParts[i];
        const bp = bParts[i];
        if (ap === undefined) {
            return -1;
        }
        if (bp === undefined) {
            return 1;
        }
        const aNum = /^\d+$/.test(ap) ? Number(ap) : null;
        const bNum = /^\d+$/.test(bp) ? Number(bp) : null;
        if (aNum !== null && bNum !== null) {
            if (aNum !== bNum) {
                return aNum > bNum ? 1 : -1;
            }
            continue;
        }
        if (aNum !== null) {
            return -1;
        }
        if (bNum !== null) {
            return 1;
        }
        if (ap !== bp) {
            return ap > bp ? 1 : -1;
        }
    }
    return 0;
}
