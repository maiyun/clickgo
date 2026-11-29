import * as clickgo from 'clickgo';
import type { IDockGroupSizing } from '../lib/resize';

const owners = new WeakMap<object, Set<IDockGroupSizing>>();

export function register(group: IDockGroupSizing): void {
    if (!group.dock) return;
    let groups = owners.get(group.dock);
    if (!groups) owners.set(group.dock, groups = new Set());
    groups.add(group);
    refresh(group);
}

export function refresh(group: IDockGroupSizing): void {
    if (!group.dock) return;
    const groups = [...(owners.get(group.dock) ?? [])].sort((a, b) =>
        clickgo.dom.index(a.element) - clickgo.dom.index(b.element));
    for (const current of groups) {
        if (current.groups.length !== groups.length || current.groups.some((item, i) => item !== groups[i])) {
            current.access.cancelResize?.();
            current.groups = groups;
        }
    }
}

export function unregister(group: IDockGroupSizing): void {
    group.access.cancelResize?.();
    if (!group.dock) return;
    const groups = owners.get(group.dock);
    groups?.delete(group);
    refresh(group);
    if (!groups?.size) owners.delete(group.dock);
    group.groups = [];
}

function pair(group: IDockGroupSizing) {
    const next = group.nextGroup;
    if (!group.canResize || !next) return null;
    const first = group.element.getBoundingClientRect().height;
    const second = next.element.getBoundingClientRect().height;
    // A cramped Form must not jump larger when a separator is first touched.
    const minFirst = Math.min(first, group.minimumHeight);
    const minSecond = Math.min(second, next.minimumHeight);
    const area = group.element.parentElement;
    let extra = 0;
    if (area) {
        const style = getComputedStyle(area);
        const bottom = area.getBoundingClientRect().bottom -
            (parseFloat(style.borderBottomWidth) || 0) - (parseFloat(style.paddingBottom) || 0);
        let occupiedBottom = next.element.getBoundingClientRect().bottom;
        for (const child of area.children) {
            const rect = child.getBoundingClientRect();
            if (rect.height > 0) {
                occupiedBottom = Math.max(occupiedBottom, rect.bottom);
            }
        }
        extra = Math.max(0, bottom - occupiedBottom);
    }
    // Keep the other growers at their current size while the pair exchanges space.
    const otherGrowers = group.canGrow || next.canGrow ? group.groups
        .filter(current => current !== group && current !== next && current.isExpanded && !current.isCollapsed && current.canGrow)
        .map(current => ({ group: current, height: current.element.getBoundingClientRect().height })) : [];
    return { next, first, second, minFirst, minSecond, extra, otherGrowers };
}

function apply(group: IDockGroupSizing, snapshot: NonNullable<ReturnType<typeof pair>>, delta: number): boolean {
    const change = Math.max(snapshot.minFirst - snapshot.first,
        Math.min(snapshot.extra + snapshot.second - snapshot.minSecond, delta));
    if (!change) return false;
    for (const other of snapshot.otherGrowers) {
        other.group.heightData = other.height;
    }
    group.heightData = snapshot.first + change;
    snapshot.next.heightData = snapshot.second - change + Math.max(0, Math.min(change, snapshot.extra));
    return true;
}

function emit(group: IDockGroupSizing): void {
    const height = group.heightData;
    group.access.emittedHeight = height;
    group.emit('update:height', height);
    group.nextTick().then(() => {
        if (group.access.emittedHeight === height) group.access.emittedHeight = null;
    }).catch(() => {});
}

export function resizeDown(group: IDockGroupSizing, event: PointerEvent): void {
    if (event.button !== 0) return;
    if (group.groups.some(current => current.access.cancelResize)) return;
    const snapshot = pair(group);
    if (!snapshot) return;
    const resized = [group, snapshot.next, ...snapshot.otherGrowers.map(other => other.group)];
    const previous = resized.map(current => current.heightData);
    const restore = () => {
        for (const [index, current] of resized.entries()) {
            current.heightData = previous[index];
        }
    };
    const start = event.clientY;
    let moved = false;
    event.preventDefault();
    event.stopPropagation();
    const result = clickgo.modules.pointer.move(event, {
        cursor: 'row-resize',
        move: e => {
            if (!group.canResize || group.nextGroup !== snapshot.next || !group.element.isConnected ||
                !snapshot.next.element.isConnected) {
                group.access.cancelResize?.();
                return;
            }
            const changed = apply(group, snapshot, e.clientY - start);
            if (!changed && moved) restore();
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
                emit(group);
                emit(snapshot.next);
            }
        }
    });
    for (const current of resized) {
        current.access.cancelResize = result.cancel;
    }
}

export function resizeKeydown(group: IDockGroupSizing, event: KeyboardEvent): void {
    if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
    const snapshot = pair(group);
    if (!snapshot) return;
    event.preventDefault();
    event.stopPropagation();
    if (group.groups.some(current => current.access.cancelResize)) return;
    if (apply(group, snapshot, (event.key === 'ArrowUp' ? -1 : 1) * (event.shiftKey ? 1 : 10))) {
        emit(group);
        emit(snapshot.next);
    }
}
