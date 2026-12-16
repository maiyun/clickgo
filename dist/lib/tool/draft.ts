/**
 * --- 表单与设置页草稿快照工具：深拷贝隔离、深度值比对、一键回退与提交快照 ---
 */

import { clone } from './helper.js';

// ================
// --- 公开类型 ---
// ================

/** --- 草稿比对选项 --- */
export interface IDraftOptions<T> {
    /** --- 顶层对象中不计入脏状态的字段名（如界面临时筛选/展开状态） --- */
    'ignore'?: ReadonlyArray<keyof T & string>;
    /** --- 自定义相等判定，返回 true 表示与快照一致（未改动） --- */
    'equals'?: (current: T, snapshot: T) => boolean;
}

/** --- 草稿对象（所有可变状态位于自身属性，兼容 ClickGo 窗体 clone 与 Vue 响应式） --- */
export interface IDraft<T> {
    /** --- 当前可编辑数据，可直接绑定到控件 v-model --- */
    'data': T;
    /** --- 最近一次初始化或保存后的基准快照 --- */
    'snapshot': T;
    /** --- 顶层忽略比对的键列表 --- */
    'ignore': string[];
    /** --- 可选自定义相等判定函数 --- */
    'equals'?: (current: T, snapshot: T) => boolean;
    /** --- 用指定数据重置当前值与基准快照（常用于接口加载完成后回填） --- */
    'init': (this: IDraft<T>, value: T) => T;
    /** --- 判断当前值（或传入值）相对基准快照是否存在未保存改动 --- */
    'isDirty': (this: IDraft<T>, current?: T) => boolean;
    /** --- 一键放弃未保存改动，将 data 恢复为基准快照的独立副本 --- */
    'discard': (this: IDraft<T>) => T;
    /** --- 提交保存成功后同步基准快照（省略参数时以当前 data 为准） --- */
    'commit': (this: IDraft<T>, value?: T) => T;
}

// ================
// --- 公开 API ---
// ================

/**
 * --- 创建一份带快照对比和一键回退的草稿状态 ---
 * 直接挂在 ClickGo Form/Panel 属性上即可随窗体 clone 隔离并参与响应式追踪，
 * 搭配 `<floatbar :show="form.isDirty()">` 可自动实现“改动浮出、改回自动收起”。
 * @param initial 初始数据（内部自动深拷贝，后续修改入参不影响快照）
 * @param options 可选配置（忽略键列表或自定义相等判定）
 * @returns 可直接绑定与操作的草稿对象
 */
export function createDraft<T>(initial: T, options: IDraftOptions<T> = {}): IDraft<T> {
    const ignore = options.ignore ? [...options.ignore] : [];
    const draft: IDraft<T> = {
        'data': clone(initial),
        'snapshot': clone(initial),
        'ignore': ignore,
        'equals': options.equals,
        init: function(this: IDraft<T>, value: T): T {
            this.snapshot = clone(value);
            this.data = clone(value);
            return this.data;
        },
        isDirty: function(this: IDraft<T>, current?: T): boolean {
            const target = current ?? this.data;
            if (this.equals) {
                return !this.equals(target, this.snapshot);
            }
            return !isEqualValue(target, this.snapshot, this.ignore, true, new WeakMap());
        },
        discard: function(this: IDraft<T>): T {
            this.data = clone(this.snapshot);
            return this.data;
        },
        commit: function(this: IDraft<T>, value?: T): T {
            if (value !== undefined) {
                this.data = clone(value);
                this.snapshot = clone(value);
            }
            else {
                this.snapshot = clone(this.data);
            }
            return this.snapshot;
        },
    };
    return draft;
}

// ====================
// --- 内部辅助函数 ---
// ====================

/**
 * --- 递归深度比较两个值是否语义相等（不依赖对象键顺序） ---
 * @param a 当前值
 * @param b 基准快照值
 * @param ignore 顶层忽略的字段名列表
 * @param isRoot 当前是否处于顶层对象
 * @param seen 循环引用记录表
 * @returns 是否相等
 */
function isEqualValue(
    a: unknown,
    b: unknown,
    ignore: readonly string[],
    isRoot: boolean,
    seen: WeakMap<object, WeakSet<object>>
): boolean {
    if (Object.is(a, b)) {
        return true;
    }
    if (a === null || b === null || typeof a !== 'object' || typeof b !== 'object') {
        return false;
    }
    if (a instanceof Date || b instanceof Date) {
        if (!(a instanceof Date) || !(b instanceof Date)) {
            return false;
        }
        return Object.is(a.getTime(), b.getTime());
    }
    // --- 防止循环引用导致无限递归 ---
    let visited = seen.get(a);
    if (visited?.has(b)) {
        return true;
    }
    if (!visited) {
        visited = new WeakSet();
        seen.set(a, visited);
    }
    visited.add(b);
    if (Array.isArray(a) || Array.isArray(b)) {
        if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) {
            return false;
        }
        for (let i = 0; i < a.length; ++i) {
            if (!isEqualValue(a[i], b[i], ignore, false, seen)) {
                return false;
            }
        }
        return true;
    }
    if (a instanceof Set || b instanceof Set) {
        if (!(a instanceof Set) || !(b instanceof Set) || a.size !== b.size) {
            return false;
        }
        for (const item of a) {
            if (!b.has(item)) {
                return false;
            }
        }
        return true;
    }
    if (a instanceof Map || b instanceof Map) {
        if (!(a instanceof Map) || !(b instanceof Map) || a.size !== b.size) {
            return false;
        }
        for (const [key, val] of a) {
            if (!b.has(key) || !isEqualValue(val, b.get(key), ignore, false, seen)) {
                return false;
            }
        }
        return true;
    }
    const objA = a as Record<string, unknown>;
    const objB = b as Record<string, unknown>;
    const ignoreSet = isRoot && ignore.length ? new Set(ignore) : null;
    const keysA = Object.keys(objA).filter((key) => !ignoreSet?.has(key));
    const keysB = Object.keys(objB).filter((key) => !ignoreSet?.has(key));
    if (keysA.length !== keysB.length) {
        return false;
    }
    for (const key of keysA) {
        if (!Object.prototype.hasOwnProperty.call(objB, key)) {
            return false;
        }
        if (!isEqualValue(objA[key], objB[key], ignore, false, seen)) {
            return false;
        }
    }
    return true;
}
