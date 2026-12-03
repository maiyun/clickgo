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
import * as lZip from '../zip.js';
import * as lTool from '../tool.js';
import type { IAppPackage, IAppPackageEntry, IAppPackageStats } from '../core.js';

// ================
// --- 公开类型 ---
// ================

/** --- CGA 读取器所需的框架能力 --- */
export interface IPackageIO {
    /** --- 打开已解密的 ZIP 内容块，供读取器访问文件；失败返回 null --- */
    'getZip': typeof lZip.get;
    /** --- 将包内图标 Blob 转为可展示的 data URL --- */
    'blob2DataUrl': typeof lTool.blob2DataUrl;
    /** --- 按包内路径识别 MIME 类型，用于构造二进制文件 Blob --- */
    'getMimeByPath': typeof lTool.getMimeByPath;
}

interface ICgaFile {
    'b': string;
    'e': string;
    's': number;
    't': 0 | 1;
}

interface ICgaBlock {
    'l': number;
    'n': string;
    'o': number;
}

interface ICgaManifest {
    'b': Record<string, ICgaBlock>;
    'f': Record<string, ICgaFile>;
}

// ================
// --- 内部常量 ---
// ================

/** --- CGA 文件魔数 --- */
const CGA_MAGIC = '-CGA-';

/** --- CGA 容器格式版本号 --- */
const CGA_VERSION = 1;

/** --- CGA 固定头部字节数 --- */
const CGA_HEADER_LENGTH = 106;

/** --- CGA 密钥派生上下文 --- */
const CGA_KEY_CONTEXT = new TextEncoder().encode('ClickGo/Application/Package');

// ================
// --- 公开 API ---
// ================

/**
 * --- 校验 CGA 应用包并创建按需读取器，统一接入框架的 ZIP、图标和文件类型能力 ---
 * @param blob CGA 应用包的二进制内容
 * @param io 可选框架能力覆盖（默认使用内置 lZip / lTool）
 * @returns 图标 data URL 和包读取器；包格式、认证或图标读取失败返回 false
 */
export function createPackage(blob: Blob, io?: IPackageIO): Promise<false | {
    /** --- 无内嵌图标时为空字符串 --- */
    'icon': string;
    /** --- 按需读取文件，读取失败按 IAppPackage 契约返回 null --- */
    'package': IAppPackage;
}> {
    return AppPackage.create(blob, io ?? {
        'getZip': lZip.get,
        'blob2DataUrl': lTool.blob2DataUrl,
        'getMimeByPath': lTool.getMimeByPath,
    });
}

// ================
// --- 内部辅助 ---
// ================

/** --- CGA 加密应用包按需解密读取器 --- */
class AppPackage implements IAppPackage {

    /** --- 已解密分块的 Promise 缓存 --- */
    private readonly _blockCache = new Map<string, Promise<lZip.Zip | null>>();

    private constructor(
        private readonly _blob: Blob,
        private readonly _dataOffset: number,
        private readonly _key: CryptoKey,
        private readonly _packageId: Uint8Array<ArrayBuffer>,
        private readonly _manifest: ICgaManifest,
        private readonly _io: IPackageIO
    ) { }

    /**
     * --- 校验包头、解密清单并创建包读取器实例 ---
     * @param blob CGA 二进制数据
     * @param io 注入的 ZIP/图标/MIME 能力
     * @returns 图标 data URL 与包读取器；失败返回 false
     */
    public static async create(blob: Blob, io: IPackageIO): Promise<false | {
        'icon': string;
        'package': AppPackage;
    }> {
        if (blob.size < CGA_HEADER_LENGTH) {
            return false;
        }
        try {
            const header = new Uint8Array(await blob.slice(0, CGA_HEADER_LENGTH).arrayBuffer());
            if (new TextDecoder().decode(header.slice(0, 5)) !== CGA_MAGIC) {
                return false;
            }
            const view = new DataView(header.buffer, header.byteOffset, header.byteLength);
            if (view.getUint8(5) !== CGA_VERSION) {
                return false;
            }
            const iconLength = view.getUint32(6);
            const manifestLength = view.getUint32(10);
            const manifestOffset = CGA_HEADER_LENGTH + iconLength;
            const dataOffset = manifestOffset + manifestLength;
            if (manifestOffset > blob.size || dataOffset > blob.size) {
                return false;
            }
            const packageId = header.slice(14, 30);
            const salt = header.slice(30, 62);
            const maskedSeed = header.slice(62, 94);
            const manifestNonce = header.slice(94, 106);
            const seed = unmaskCgaSeed(maskedSeed, salt, packageId);
            const key = await deriveCgaKey(seed, salt, packageId);
            const encryptedManifest = await blob.slice(manifestOffset, dataOffset).arrayBuffer();
            const manifestBuffer = await decryptCga(
                encryptedManifest,
                key,
                manifestNonce,
                getCgaAad(packageId, 'manifest')
            );
            const manifest = JSON.parse(new TextDecoder().decode(manifestBuffer)) as ICgaManifest;
            if (!manifest.b || !manifest.f) {
                return false;
            }
            const icon = iconLength ? await io.blob2DataUrl(blob.slice(CGA_HEADER_LENGTH, CGA_HEADER_LENGTH + iconLength)) : '';
            return {
                'icon': icon,
                'package': new AppPackage(blob, dataOffset, key, packageId, manifest, io),
            };
        }
        catch {
            return false;
        }
    }

    /**
     * --- 读取包内指定路径的文件内容 ---
     * @param path 包内路径
     * @returns 文本字符串、二进制 Blob 或 null
     */
    public async getContent(path: string): Promise<Blob | string | null> {
        path = normalizeCgaPath(path);
        const file = this._manifest.f[path];
        if (!file) {
            return null;
        }
        const block = await this._getBlock(file.b);
        if (!block) {
            return null;
        }
        if (file.t) {
            const content = await block.getContent(file.e, 'string');
            return content?.replace(/^\ufeff/, '') ?? null;
        }
        const content = await block.getContent(file.e, 'arraybuffer');
        if (!content) {
            return null;
        }
        return new Blob([content], {
            'type': this._io.getMimeByPath(path).mime,
        });
    }

    /**
     * --- 获取包内路径的文件或目录元信息 ---
     * @param path 包内路径
     * @returns 元信息或 null
     */
    public stats(path: string): IAppPackageStats | null {
        path = normalizeCgaPath(path);
        const file = this._manifest.f[path];
        if (file) {
            return {
                'isDirectory': false,
                'isFile': true,
                'size': file.s,
            };
        }
        const dir = path.endsWith('/') ? path : `${path}/`;
        for (const filePath in this._manifest.f) {
            if (filePath.startsWith(dir)) {
                return {
                    'isDirectory': true,
                    'isFile': false,
                    'size': 0,
                };
            }
        }
        return null;
    }

    /**
     * --- 列出包内指定目录下的直属条目 ---
     * @param path 目录路径
     * @returns 按名称排序的条目列表
     */
    public readDir(path: string): IAppPackageEntry[] {
        path = normalizeCgaPath(path);
        if (!path.endsWith('/')) {
            path += '/';
        }
        const entries = new Map<string, IAppPackageEntry>();
        for (const filePath in this._manifest.f) {
            if (!filePath.startsWith(path)) {
                continue;
            }
            const relative = filePath.slice(path.length);
            const split = relative.indexOf('/');
            const name = split === -1 ? relative : relative.slice(0, split);
            if (!name || entries.has(name)) {
                continue;
            }
            entries.set(name, {
                'isDirectory': split !== -1,
                'isFile': split === -1,
                'name': name,
            });
        }
        return [...entries.values()].sort((a, b) => a.name.localeCompare(b.name));
    }

    /** --- 清空已解密分块缓存 --- */
    public clear(): void {
        this._blockCache.clear();
    }

    /**
     * --- 按需解密并缓存单个内容分块 ---
     * @param id 分块编号
     * @returns ZIP 读取器或 null
     */
    private _getBlock(id: string): Promise<lZip.Zip | null> {
        const cached = this._blockCache.get(id);
        if (cached) {
            return cached;
        }
        const preparing = (async (): Promise<lZip.Zip | null> => {
            const block = this._manifest.b[id];
            if (!block || block.o < 0 || block.l <= 16) {
                return null;
            }
            const start = this._dataOffset + block.o;
            const end = start + block.l;
            if (start < this._dataOffset || end > this._blob.size) {
                return null;
            }
            try {
                const data = await this._blob.slice(start, end).arrayBuffer();
                const decrypted = await decryptCga(
                    data, this._key, base64ToBytes(block.n), getCgaAad(this._packageId, id)
                );
                return await this._io.getZip(new Blob([decrypted]));
            }
            catch {
                return null;
            }
        })();
        this._blockCache.set(id, preparing);
        return preparing;
    }

}

/**
 * --- 解掩码恢复 CGA 密钥种子 ---
 * @param masked 掩码后的种子
 * @param salt 随机盐
 * @param packageId 包 ID
 * @returns 原始种子字节
 */
function unmaskCgaSeed(
    masked: Uint8Array<ArrayBuffer>,
    salt: Uint8Array<ArrayBuffer>,
    packageId: Uint8Array<ArrayBuffer>
): Uint8Array<ArrayBuffer> {
    const seed: Uint8Array<ArrayBuffer> = new Uint8Array(masked.length);
    const shift = packageId[0] % seed.length;
    for (let i = 0; i < seed.length; ++i) {
        seed[(i + shift) % seed.length] = masked[i] ^ salt[i]
            ^ packageId[i % packageId.length] ^ ((i * 29 + 17) & 0xff);
    }
    return seed;
}

/**
 * --- 派生 AES-GCM 解密密钥 ---
 * @param seed 种子
 * @param salt 随机盐
 * @param packageId 包 ID
 * @returns CryptoKey
 */
async function deriveCgaKey(
    seed: Uint8Array<ArrayBuffer>,
    salt: Uint8Array<ArrayBuffer>,
    packageId: Uint8Array<ArrayBuffer>
): Promise<CryptoKey> {
    const material = concatCgaBytes(seed, salt, packageId, CGA_KEY_CONTEXT);
    const digest = await globalThis.crypto.subtle.digest('SHA-256', material);
    return globalThis.crypto.subtle.importKey('raw', digest, {
        'name': 'AES-GCM',
    }, false, ['decrypt']);
}

/**
 * --- 使用 AES-GCM 解密单个密文块 ---
 * @param data 密文
 * @param key 密钥
 * @param nonce 12 字节随机数
 * @param aad 附加认证数据
 * @returns 明文 ArrayBuffer
 */
function decryptCga(
    data: ArrayBuffer,
    key: CryptoKey,
    nonce: Uint8Array<ArrayBuffer>,
    aad: Uint8Array<ArrayBuffer>
): Promise<ArrayBuffer> {
    return globalThis.crypto.subtle.decrypt({
        'name': 'AES-GCM',
        'iv': nonce,
        'additionalData': aad,
        'tagLength': 128,
    }, key, data);
}

/**
 * --- 构造包 ID 与块名绑定的 AAD ---
 * @param packageId 包 ID
 * @param name 块名或 manifest
 * @returns AAD 字节数组
 */
function getCgaAad(packageId: Uint8Array<ArrayBuffer>, name: string): Uint8Array<ArrayBuffer> {
    return concatCgaBytes(packageId, new TextEncoder().encode(name));
}

/**
 * --- 顺序拼接多个 Uint8Array ---
 * @param items 字节数组列表
 * @returns 合并后的新字节数组
 */
function concatCgaBytes(...items: Array<Uint8Array<ArrayBuffer>>): Uint8Array<ArrayBuffer> {
    const length = items.reduce((total, item) => total + item.length, 0);
    const result: Uint8Array<ArrayBuffer> = new Uint8Array(length);
    let offset = 0;
    for (const item of items) {
        result.set(item, offset);
        offset += item.length;
    }
    return result;
}

/**
 * --- 将 Base64 字符串解码为 Uint8Array ---
 * @param value Base64 字符串
 * @returns 解码后的字节数组
 */
function base64ToBytes(value: string): Uint8Array<ArrayBuffer> {
    const text = atob(value);
    const result: Uint8Array<ArrayBuffer> = new Uint8Array(text.length);
    for (let i = 0; i < text.length; ++i) {
        result[i] = text.charCodeAt(i);
    }
    return result;
}

/**
 * --- 规范包内路径为单个前导斜杠 ---
 * @param path 原始路径
 * @returns 规范路径
 */
function normalizeCgaPath(path: string): string {
    return '/' + path.replace(/^\/+/, '');
}
