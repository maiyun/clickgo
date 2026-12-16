/**
 * --- 表单与设置页草稿快照工具：深拷贝隔离、深度值比对、一键回退与提交快照 ---
 */
import { clone } from './helper.js';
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
export function createDraft(initial, options = {}) {
    const ignore = options.ignore ? [...options.ignore] : [];
    const draft = {
        'data': clone(initial),
        'snapshot': clone(initial),
        'ignore': ignore,
        'equals': options.equals,
        init: function (value) {
            this.snapshot = clone(value);
            this.data = clone(value);
            return this.data;
        },
        isDirty: function (current) {
            const target = current ?? this.data;
            if (this.equals) {
                return !this.equals(target, this.snapshot);
            }
            return !isEqualValue(target, this.snapshot, this.ignore, true, new WeakMap());
        },
        discard: function () {
            this.data = clone(this.snapshot);
            return this.data;
        },
        commit: function (value) {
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
function isEqualValue(a, b, ignore, isRoot, seen) {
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
    const objA = a;
    const objB = b;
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
