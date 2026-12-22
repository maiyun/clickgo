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
import * as lCore from './core';
import * as lForm from './form';
import * as lHost from './host';
import * as lTool from './tool';

// ================
// --- 公开类型 ---
// ================

/** --- KV 持久存储允许保存的可序列化 JSON 值 --- */
export type TStorageValue = lTool.TJson | Record<string, any> | any[];

// ================
// --- 内部常量与状态 ---
// ================

/** --- 系统级 ID --- */
let sysId = '';

const MAX_KEY_LENGTH = 128;

/** --- storage lib 用到的语言包 --- */
const localeData: Record<string, {
    // eslint-disable-next-line @typescript-eslint/naming-convention
    'sure-clear': string;
}> = {
    'en': {
        'sure-clear': 'Are you sure you want to clear all temporary storage for the app "?"?'
    },
    'sc': {
        'sure-clear': '确定清除应用“?”的所有临时存储吗？'
    },
    'tc': {
        'sure-clear': '確定清除應用程式「?」的所有臨時儲存嗎？'
    },
    'ja': {
        'sure-clear': 'アプリ「?」の一時的な保存データをすべて削除しますか？'
    },
    'ko': {
        'sure-clear': '"?" 앱의 모든 임시 저장소를 지우시겠습니까?'
    },
    'th': {
        'sure-clear': 'คุณแน่ใจหรือไม่ที่ต้องการล้างพื้นที่จัดเก็บชั่วคราวของแอป "?" ทั้งหมดหรือไม่?'
    },
    'es': {
        'sure-clear': '¿Estás seguro de que quieres borrar todo el almacenamiento temporal de la aplicación "?"?'
    },
    'de': {
        'sure-clear': 'Möchten Sie wirklich alle temporären Speicher für die App "?" löschen?'
    },
    'fr': {
        'sure-clear': 'Êtes-vous sûr de vouloir effacer tous les stockages temporaires de l\'application "?" ?'
    },
    'pt': {
        'sure-clear': 'Tem a certeza de que pretende limpar todo o armazenamento temporário da aplicação "?"?'
    },
    'ru': {
        'sure-clear': 'Вы уверены, что хотите очистить все временные хранилища для приложения "?"?'
    },
    'vi': {
        'sure-clear': 'Bạn có chắc chắn muốn xóa tất cả lưu trữ tạm thời cho ứng dụng "?" không?'
    },
    'ar': {
        'sure-clear': 'هل أنت متأكد من رغبتك في مسح كل التخزين المؤقت للتطبيق "?"؟'
    },
    'id': {
        'sure-clear': 'Yakin ingin menghapus semua penyimpanan sementara aplikasi "?"?'
    },
    'it': {
        'sure-clear': 'Sei sicuro di voler cancellare tutto lo spazio di archiviazione temporaneo dell\'app "?"?'
    },
    'tr': {
        'sure-clear': '"?" uygulamasının tüm geçici depolama alanını temizlemek istediğinizden emin misiniz?'
    }
};

// ================
// --- 公开 API ---
// ================

/**
 * --- 初始化系统级 ID，仅能设置一次 ---
 * @param id 系统级 ID
 * @returns 无返回值
 */
export function initSysId(id: string): void {
    if (sysId) {
        return;
    }
    sysId = id;
}

/**
 * --- 读取当前应用的持久 KV 数据；按 config.id 隔离（无 id 时回退任务路径），自动路由到当前宿主存储驱动 ---
 * @param current 当前任务或窗体
 * @param key 非空存储键，最多 128 个 UTF-16 码元
 * @returns 已保存的 JSON 值；未找到或读取失败返回 null
 */
export async function get<T extends TStorageValue = TStorageValue>(
    current: lCore.TCurrent,
    key: string
): Promise<T | null> {
    if (!isValidKey(key)) {
        return null;
    }
    const ctx = lHost.resolveContext(current);
    if (!ctx) {
        return null;
    }
    const res = await lHost.getStorageDriver().get(ctx, key);
    if (res === null || res === false) {
        return null;
    }
    return res.value as T;
}

/**
 * --- 保存当前应用的持久 KV 数据；Web 默认落 localStorage，Native 落本机 JSON，桌面宿主可映射到云端 ---
 * @param current 当前任务或窗体
 * @param key 非空存储键，最多 128 个 UTF-16 码元
 * @param val 要保存的 JSON 值（不可为 undefined）
 * @returns 是否保存成功
 */
export async function set(
    current: lCore.TCurrent,
    key: string,
    val: TStorageValue
): Promise<boolean> {
    if (!isValidKey(key) || val === undefined) {
        return false;
    }
    const ctx = lHost.resolveContext(current);
    if (!ctx) {
        return false;
    }
    return lHost.getStorageDriver().set(ctx, key, val);
}

/**
 * --- 移除当前应用的某个持久 KV 键 ---
 * @param current 当前任务或窗体
 * @param key 要移除的键
 * @returns 是否移除成功
 */
export async function remove(current: lCore.TCurrent, key: string): Promise<boolean> {
    if (!isValidKey(key)) {
        return false;
    }
    const ctx = lHost.resolveContext(current);
    if (!ctx) {
        return false;
    }
    return lHost.getStorageDriver().remove(ctx, key);
}

/**
 * --- 获取当前应用已保存的所有键名列表 ---
 * @param current 当前任务或窗体
 * @returns 键名数组
 */
export async function keys(current: lCore.TCurrent): Promise<string[]> {
    const ctx = lHost.resolveContext(current);
    if (!ctx) {
        return [];
    }
    const driver = lHost.getStorageDriver();
    if (driver.keys) {
        return driver.keys(ctx);
    }
    if (driver.list) {
        return Object.keys(await driver.list(ctx));
    }
    return [];
}

/**
 * --- 获取当前应用各键占用的字节数映射；宿主驱动未统计体积时以 0 填充 ---
 * @param current 当前任务或窗体
 * @returns key 到字节数的映射
 */
export async function list(current: lCore.TCurrent): Promise<Record<string, number>> {
    const ctx = lHost.resolveContext(current);
    if (!ctx) {
        return {};
    }
    const driver = lHost.getStorageDriver();
    if (driver.list) {
        return driver.list(ctx);
    }
    if (driver.keys) {
        const keyList = await driver.keys(ctx);
        const rtn: Record<string, number> = {};
        for (const k of keyList) {
            rtn[k] = 0;
        }
        return rtn;
    }
    return {};
}

/**
 * --- 获取当前宿主中所有应用占用的存储体积映射（appId -> bytes） ---
 * @returns 应用标识到总字节数的映射
 */
export async function all(): Promise<Record<string, number>> {
    const driver = lHost.getStorageDriver();
    return driver.all ? driver.all() : {};
}

/**
 * --- 经高危确认后清空指定应用的全部 KV 存储 ---
 * @param appId 应用标识（config.id 或任务路径）
 * @returns 已删除的条目数量
 */
export async function clear(appId: string): Promise<number> {
    if (!appId) {
        return 0;
    }
    const driver = lHost.getStorageDriver();
    if (!driver.clear) {
        return 0;
    }
    const loc = localeData[lCore.config.locale]?.['sure-clear'] ?? localeData['en']['sure-clear'];
    if (!await lForm.superConfirm(sysId, loc.replace('?', lTool.escapeHTML(appId)), { 'danger': true })) {
        return 0;
    }
    return driver.clear(appId);
}

// ================
// --- 内部辅助函数 ---
// ================

function isValidKey(key: string): boolean {
    return typeof key === 'string' && key.length > 0 && key.length <= MAX_KEY_LENGTH;
}
