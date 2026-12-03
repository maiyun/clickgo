import * as clickgo from 'clickgo';

/** --- 分组高度调整所需的控件状态；高度包含标题和内容，单位为像素 --- */
export interface IDockGroupSizing extends clickgo.control.AbstractControl {
    'props': { 'resizable': boolean | string; };
    'dock': object | null;
    'groups': IDockGroupSizing[];
    'heightData': number;
    'isExpanded': boolean;
    'isCollapsed': boolean;
    'canGrow': boolean;
    'canResize': boolean;
    'minimumHeight': number;
    'nextGroup': IDockGroupSizing | null;
    'access': {
        'cancelResize': (() => void) | null;
        /** --- 等待 v-model 在本次渲染中回写的高度，单位为像素 --- */
        'emittedHeight': number | null;
    };
}

/** --- 相邻分组拖动或键盘调整开始时的高度快照 --- */
interface IResizeSnapshot {
    'next': IDockGroupSizing;
    'first': number;
    'second': number;
    'minFirst': number;
    'minSecond': number;
    'extra': number;
    'otherGrowers': Array<{
        'group': IDockGroupSizing;
        'height': number;
    }>;
}

/** --- 按所属 Dock 实例索引已挂载的分组集合 --- */
const owners = new WeakMap<object, Set<IDockGroupSizing>>();

/**
 * --- 注册分组到所属 Dock 并刷新同组排序 ---
 * @param group 待注册的分组实例
 * @returns 无返回值
 */
export function register(group: IDockGroupSizing): void {
    if (!group.dock) {
        return;
    }
    let groups = owners.get(group.dock);
    if (!groups) {
        groups = new Set();
        owners.set(group.dock, groups);
    }
    groups.add(group);
    refresh(group);
}

/**
 * --- 按 DOM 顺序重排同属一个 Dock 的分组列表，顺序变化时取消进行中的拖动 ---
 * @param group 任一属于目标 Dock 的分组实例
 * @returns 无返回值
 */
export function refresh(group: IDockGroupSizing): void {
    if (!group.dock) {
        return;
    }
    const groups = [...(owners.get(group.dock) ?? [])].sort(
        (a, b) => clickgo.dom.index(a.element) - clickgo.dom.index(b.element)
    );
    for (const current of groups) {
        const changed = current.groups.length !== groups.length ||
            current.groups.some((item, i) => item !== groups[i]);
        if (changed) {
            current.access.cancelResize?.();
            current.groups = groups;
        }
    }
}

/**
 * --- 注销分组、取消其拖动状态并同步刷新剩余分组 ---
 * @param group 待注销的分组实例
 * @returns 无返回值
 */
export function unregister(group: IDockGroupSizing): void {
    group.access.cancelResize?.();
    if (!group.dock) {
        return;
    }
    const groups = owners.get(group.dock);
    groups?.delete(group);
    refresh(group);
    if (!groups?.size) {
        owners.delete(group.dock);
    }
    group.groups = [];
}

/**
 * --- 响应分隔条指针按下，启动与下一分组的高度拖动 ---
 * @param group 当前分组实例
 * @param event 指针按下事件
 * @returns 无返回值
 */
export function resizeDown(group: IDockGroupSizing, event: PointerEvent): void {
    if (event.button !== 0) {
        return;
    }
    if (group.groups.some((current) => current.access.cancelResize)) {
        return;
    }
    const snapshot = capturePair(group);
    if (!snapshot) {
        return;
    }
    const resized = [group, snapshot.next, ...snapshot.otherGrowers.map((other) => other.group)];
    const previous = resized.map((current) => current.heightData);
    const restore = (): void => {
        for (const [index, current] of resized.entries()) {
            current.heightData = previous[index];
        }
    };
    const start = event.clientY;
    let moved = false;
    event.preventDefault();
    event.stopPropagation();
    const result = clickgo.modules.pointer.move(event, {
        'cursor': 'row-resize',
        move: (e) => {
            if (!group.canResize || group.nextGroup !== snapshot.next ||
                !group.element.isConnected || !snapshot.next.element.isConnected) {
                group.access.cancelResize?.();
                return;
            }
            const changed = applyDelta(group, snapshot, e.clientY - start);
            if (!changed && moved) {
                restore();
            }
            moved = changed;
        },
        finish: (_event, detail) => {
            for (const current of resized) {
                current.access.cancelResize = null;
            }
            if (detail.cancelled || !group.canResize || group.nextGroup !== snapshot.next) {
                restore();
            }
            else if (moved) {
                emitHeight(group);
                emitHeight(snapshot.next);
            }
        },
    });
    for (const current of resized) {
        current.access.cancelResize = result.cancel;
    }
}

/**
 * --- 响应分隔条方向键调整与下一分组的高度 ---
 * @param group 当前分组实例
 * @param event 键盘事件
 * @returns 无返回值
 */
export function resizeKeydown(group: IDockGroupSizing, event: KeyboardEvent): void {
    if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') {
        return;
    }
    const snapshot = capturePair(group);
    if (!snapshot) {
        return;
    }
    event.preventDefault();
    event.stopPropagation();
    if (group.groups.some((current) => current.access.cancelResize)) {
        return;
    }
    const step = (event.key === 'ArrowUp' ? -1 : 1) * (event.shiftKey ? 1 : 10);
    if (applyDelta(group, snapshot, step)) {
        emitHeight(group);
        emitHeight(snapshot.next);
    }
}

/**
 * --- 采集当前分组与下一分组的高度、下限及可用剩余空间 ---
 * @param group 当前分组实例
 * @returns 高度快照；不可调整或缺少下一分组时返回 null
 */
function capturePair(group: IDockGroupSizing): IResizeSnapshot | null {
    const next = group.nextGroup;
    if (!group.canResize || !next) {
        return null;
    }
    const first = group.element.getBoundingClientRect().height;
    const second = next.element.getBoundingClientRect().height;
    // --- 空间偏紧时按当前高度收紧下限，避免刚触碰分隔条就突然撑大 ---
    const minFirst = Math.min(first, group.minimumHeight);
    const minSecond = Math.min(second, next.minimumHeight);
    const area = group.element.parentElement;
    let extra = 0;
    if (area) {
        const style = getComputedStyle(area);
        const borderBottom = parseFloat(style.borderBottomWidth) || 0;
        const paddingBottom = parseFloat(style.paddingBottom) || 0;
        const bottom = area.getBoundingClientRect().bottom - borderBottom - paddingBottom;
        let occupiedBottom = next.element.getBoundingClientRect().bottom;
        for (const child of area.children) {
            const rect = child.getBoundingClientRect();
            if (rect.height > 0) {
                occupiedBottom = Math.max(occupiedBottom, rect.bottom);
            }
        }
        extra = Math.max(0, bottom - occupiedBottom);
    }
    // --- 锁定其余可伸展分组的当前高度，避免成对交换空间时牵连其他面板 ---
    const otherGrowers: IResizeSnapshot['otherGrowers'] = [];
    if (group.canGrow || next.canGrow) {
        for (const current of group.groups) {
            if (current !== group && current !== next &&
                current.isExpanded && !current.isCollapsed && current.canGrow) {
                otherGrowers.push({
                    'group': current,
                    'height': current.element.getBoundingClientRect().height,
                });
            }
        }
    }
    return {
        'next': next,
        'first': first,
        'second': second,
        'minFirst': minFirst,
        'minSecond': minSecond,
        'extra': extra,
        'otherGrowers': otherGrowers,
    };
}

/**
 * --- 按位移增量更新一对相邻分组的高度 ---
 * @param group 当前分组实例
 * @param snapshot 调整开始时的快照
 * @param delta 纵向位移，单位为像素
 * @returns 是否产生了实际高度变化
 */
function applyDelta(group: IDockGroupSizing, snapshot: IResizeSnapshot, delta: number): boolean {
    const change = Math.max(
        snapshot.minFirst - snapshot.first,
        Math.min(snapshot.extra + snapshot.second - snapshot.minSecond, delta)
    );
    if (!change) {
        return false;
    }
    for (const other of snapshot.otherGrowers) {
        other.group.heightData = other.height;
    }
    group.heightData = snapshot.first + change;
    snapshot.next.heightData = snapshot.second - change + Math.max(0, Math.min(change, snapshot.extra));
    return true;
}

/**
 * --- 发出高度更新事件并在下一渲染周期清理回写标记 ---
 * @param group 目标分组实例
 * @returns 无返回值
 */
function emitHeight(group: IDockGroupSizing): void {
    const height = group.heightData;
    group.access.emittedHeight = height;
    group.emit('update:height', height);
    group.nextTick().then(() => {
        if (group.access.emittedHeight === height) {
            group.access.emittedHeight = null;
        }
    }).catch(() => {});
}
