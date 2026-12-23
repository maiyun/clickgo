import type { IDbDriver, IHostContext } from './types';

// ================
// --- 内部常量 ---
// ================

/** --- 浏览器端按需懒加载的官方 SQLite WASM 版本（走 OPFS SAHPool VFS，无需 COOP/COEP 响应头） --- */
export const SQLITE_WASM_VERSION = '3.55.0-build1';

const DB_NAME_RE = /^[a-zA-Z0-9._-]{1,64}$/;

interface IWorkerRpcResponse {
    'id': number;
    'ok': boolean;
    'data'?: any;
    'error'?: string;
}

interface IPendingRpc {
    resolve: (value: any) => void;
    reject: (reason: Error) => void;
}

export interface IWebDbDriver extends IDbDriver {
    releaseTask(taskId: string): Promise<void>;
}

export interface IWebDbDriverOptions {
    getCdn?: () => string;
    createWorker?: () => Worker;
}

// ================
// --- 公开 API ---
// ================

/**
 * --- 判断当前浏览器环境是否支持懒加载 OPFS SQLite WASM（需 Web Worker 与 OPFS） ---
 * @returns 是否支持
 */
export function isWebDbSupported(): boolean {
    return typeof Worker !== 'undefined'
        && typeof Blob !== 'undefined'
        && typeof URL !== 'undefined'
        && typeof URL.createObjectURL === 'function'
        && typeof navigator !== 'undefined'
        && typeof navigator.storage?.getDirectory === 'function';
}

/**
 * --- 创建浏览器端懒加载 SQLite WASM 数据库驱动（首次 openApp 时才拉取 WASM，零首屏开销） ---
 * @param options 可选 CDN 获取函数或测试用 Worker 工厂
 * @returns 支持按任务自动释放句柄的数据库驱动
 */
export function createWebDbDriver(options: IWebDbDriverOptions = {}): IWebDbDriver {
    let worker: Worker | null = null;
    let workerUrl: string | null = null;
    let rpcSeq = 0;
    const pending = new Map<number, IPendingRpc>();
    const handleOwners = new Map<string, string>();

    const resetWorker = (reason: string): void => {
        if (worker) {
            try {
                worker.terminate();
            }
            catch {}
            worker = null;
        }
        if (workerUrl && typeof URL !== 'undefined' && typeof URL.revokeObjectURL === 'function') {
            try {
                URL.revokeObjectURL(workerUrl);
            }
            catch {}
            workerUrl = null;
        }
        handleOwners.clear();
        const err = new Error(reason);
        for (const item of pending.values()) {
            item.reject(err);
        }
        pending.clear();
    };

    const ensureWorker = (): Worker | null => {
        if (worker) {
            return worker;
        }
        if (options.createWorker) {
            worker = options.createWorker();
        }
        else {
            if (!isWebDbSupported()) {
                return null;
            }
            const cdn = (options.getCdn?.() ?? 'https://cdn.jsdelivr.net').replace(/\/+$/, '');
            const baseUrl = `${cdn}/npm/@sqlite.org/sqlite-wasm@${SQLITE_WASM_VERSION}/dist`;
            const code = buildSqliteWorkerScript(baseUrl);
            const blob = new Blob([code], { 'type': 'text/javascript' });
            workerUrl = URL.createObjectURL(blob);
            worker = new Worker(workerUrl, { 'type': 'module' });
        }
        worker.onmessage = (event: MessageEvent<IWorkerRpcResponse>): void => {
            const msg = event.data;
            if (!msg || typeof msg.id !== 'number') {
                return;
            }
            const entry = pending.get(msg.id);
            if (!entry) {
                return;
            }
            pending.delete(msg.id);
            if (msg.ok) {
                entry.resolve(msg.data);
            }
            else {
                entry.reject(new Error(msg.error ?? 'Web SQLite command failed'));
            }
        };
        worker.onerror = (event: ErrorEvent): void => {
            resetWorker(event?.message || 'Web SQLite worker error');
        };
        return worker;
    };

    const callWorker = (action: string, payload: Record<string, any>): Promise<any> => {
        const w = ensureWorker();
        if (!w) {
            return Promise.reject(new Error('Web SQLite is not supported in this environment'));
        }
        const id = ++rpcSeq;
        return new Promise((resolve, reject) => {
            pending.set(id, { resolve, reject });
            try {
                w.postMessage({ 'id': id, 'action': action, 'payload': payload });
            }
            catch (err: any) {
                pending.delete(id);
                reject(err instanceof Error ? err : new Error(String(err)));
            }
        });
    };

    return {
        openApp: async (ctx: IHostContext, name: string = 'default'): Promise<{ 'handleId': string; } | null> => {
            if (!DB_NAME_RE.test(name)) {
                return null;
            }
            try {
                const res = await callWorker('openApp', {
                    'taskId': ctx.taskId,
                    'appDir': encodeSafeSegment(ctx.appId),
                    'name': name,
                });
                if (!res || typeof res.handleId !== 'string') {
                    return null;
                }
                handleOwners.set(res.handleId, ctx.taskId);
                return { 'handleId': res.handleId };
            }
            catch {
                return null;
            }
        },
        execute: async (
            ctx: IHostContext, handleId: string, sql: string, params: any[] = []
        ): Promise<Record<string, any> | null> => {
            if (handleOwners.get(handleId) !== ctx.taskId) {
                return null;
            }
            try {
                const res = await callWorker('execute', {
                    'taskId': ctx.taskId,
                    'handleId': handleId,
                    'sql': sql,
                    'params': params,
                });
                return res && typeof res === 'object' ? res as Record<string, any> : null;
            }
            catch {
                return null;
            }
        },
        query: async (
            ctx: IHostContext, handleId: string, sql: string, params: any[] = []
        ): Promise<Record<string, any> | null> => {
            if (handleOwners.get(handleId) !== ctx.taskId) {
                return null;
            }
            try {
                const res = await callWorker('query', {
                    'taskId': ctx.taskId,
                    'handleId': handleId,
                    'sql': sql,
                    'params': params,
                });
                return res && typeof res === 'object' ? res as Record<string, any> : null;
            }
            catch {
                return null;
            }
        },
        close: async (ctx: IHostContext, handleId: string): Promise<boolean> => {
            if (handleOwners.get(handleId) !== ctx.taskId) {
                return false;
            }
            handleOwners.delete(handleId);
            try {
                return await callWorker('close', {
                    'taskId': ctx.taskId,
                    'handleId': handleId,
                }) === true;
            }
            catch {
                return false;
            }
        },
        releaseTask: async (taskId: string): Promise<void> => {
            let owned = false;
            for (const [hid, owner] of handleOwners) {
                if (owner === taskId) {
                    handleOwners.delete(hid);
                    owned = true;
                }
            }
            if (!owned || !worker) {
                return;
            }
            try {
                await callWorker('closeTask', { 'taskId': taskId });
            }
            catch {}
        },
    };
}

// ================
// --- 内部辅助函数 ---
// ================

function encodeSafeSegment(raw: string): string {
    const cleaned = raw.replace(/[^a-zA-Z0-9._-]/g, '_').replace(/^\.+/, '_');
    if (cleaned && cleaned === raw && cleaned.length <= 96) {
        return cleaned;
    }
    let hash = 2166136261;
    for (let i = 0; i < raw.length; ++i) {
        hash ^= raw.charCodeAt(i);
        hash = Math.imul(hash, 16777619);
    }
    const prefix = (cleaned || 'app').slice(0, 48);
    return `${prefix}_${(hash >>> 0).toString(16)}`;
}

function buildSqliteWorkerScript(baseUrl: string): string {
    const baseLiteral = JSON.stringify(baseUrl);
    return [
        `const BASE_URL = ${baseLiteral};`,
        'let poolPromise = null;',
        'let sqliteApi = null;',
        'let handleSeq = 0;',
        'const handles = new Map();',
        '',
        'function bytesToBase64(bytes) {',
        '    let bin = "";',
        '    for (let i = 0; i < bytes.length; ++i) {',
        '        bin += String.fromCharCode(bytes[i]);',
        '    }',
        '    return btoa(bin);',
        '}',
        '',
        'function normalizeValue(val) {',
        '    if (val instanceof Uint8Array) {',
        '        return bytesToBase64(val);',
        '    }',
        '    if (typeof val === "bigint") {',
        '        return Number(val);',
        '    }',
        '    return val === undefined ? null : val;',
        '}',
        '',
        'async function getPool() {',
        '    if (!poolPromise) {',
        '        poolPromise = (async () => {',
        '            const mod = await import(`${BASE_URL}/index.mjs`);',
        '            const init = mod.default || mod;',
        '            const sqlite3 = await init({',
        '                locateFile: (file) => `${BASE_URL}/${file}`,',
        '            });',
        '            sqliteApi = sqlite3;',
        '            return sqlite3.installOpfsSAHPoolVfs({ directory: "/clickgo-db" });',
        '        })().catch((err) => {',
        '            poolPromise = null;',
        '            throw err;',
        '        });',
        '    }',
        '    return poolPromise;',
        '}',
        '',
        'self.onmessage = async (event) => {',
        '    const { id, action, payload } = event.data || {};',
        '    try {',
        '        if (action === "openApp") {',
        '            const pool = await getPool();',
        '            const dbPath = `/${payload.appDir}/${payload.name}.sqlite3`;',
        '            const db = new pool.OpfsSAHPoolDb(dbPath);',
        '            if (sqliteApi?.capi?.sqlite3_limit && sqliteApi.capi.SQLITE_LIMIT_ATTACHED !== undefined) {',
        '                sqliteApi.capi.sqlite3_limit(db.pointer, sqliteApi.capi.SQLITE_LIMIT_ATTACHED, 0);',
        '            }',
        '            db.exec("PRAGMA foreign_keys = ON;");',
        '            const handleId = `wdb_${++handleSeq}`;',
        '            handles.set(handleId, { db, taskId: payload.taskId });',
        '            self.postMessage({ id, ok: true, data: { handleId } });',
        '            return;',
        '        }',
        '        if (action === "execute") {',
        '            const item = handles.get(payload.handleId);',
        '            if (!item || item.taskId !== payload.taskId) {',
        '                throw new Error("Invalid database handle");',
        '            }',
        '            const bind = Array.isArray(payload.params) && payload.params.length > 0 ? payload.params : undefined;',
        '            item.db.exec({ sql: payload.sql, bind });',
        '            const rowsAffected = typeof item.db.changes === "function" ? item.db.changes() : 0;',
        '            const lastRow = item.db.selectValue("SELECT last_insert_rowid()");',
        '            self.postMessage({ id, ok: true, data: { rowsAffected, lastInsertRowid: Number(lastRow ?? 0) } });',
        '            return;',
        '        }',
        '        if (action === "query") {',
        '            const item = handles.get(payload.handleId);',
        '            if (!item || item.taskId !== payload.taskId) {',
        '                throw new Error("Invalid database handle");',
        '            }',
        '            const stmt = item.db.prepare(payload.sql);',
        '            try {',
        '                if (Array.isArray(payload.params) && payload.params.length > 0) {',
        '                    stmt.bind(payload.params);',
        '                }',
        '                const columns = stmt.getColumnNames();',
        '                const rows = [];',
        '                while (stmt.step()) {',
        '                    const obj = {};',
        '                    for (let i = 0; i < columns.length; ++i) {',
        '                        obj[columns[i]] = normalizeValue(stmt.get(i));',
        '                    }',
        '                    rows.push(obj);',
        '                }',
        '                self.postMessage({ id, ok: true, data: { columns, rows } });',
        '            }',
        '            finally {',
        '                stmt.finalize();',
        '            }',
        '            return;',
        '        }',
        '        if (action === "close") {',
        '            const item = handles.get(payload.handleId);',
        '            if (!item || item.taskId !== payload.taskId) {',
        '                self.postMessage({ id, ok: true, data: false });',
        '                return;',
        '            }',
        '            handles.delete(payload.handleId);',
        '            item.db.close();',
        '            self.postMessage({ id, ok: true, data: true });',
        '            return;',
        '        }',
        '        if (action === "closeTask") {',
        '            for (const [hid, item] of Array.from(handles.entries())) {',
        '                if (item.taskId === payload.taskId) {',
        '                    handles.delete(hid);',
        '                    try { item.db.close(); } catch {}',
        '                }',
        '            }',
        '            self.postMessage({ id, ok: true, data: true });',
        '            return;',
        '        }',
        '        throw new Error(`Unknown action: ${action}`);',
        '    }',
        '    catch (err) {',
        '        self.postMessage({ id, ok: false, error: err?.message || String(err) });',
        '    }',
        '};',
    ].join('\n');
}
