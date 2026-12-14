import type * as clickgo from 'clickgo';

// ================
// --- 公开类型 ---
// ================

/** --- 测量后的节点 --- */
export interface INode {
    'id': string;
    'width': number;
    'height': number;
    'x': number;
    'y': number;
    'hub': boolean;
    /** --- 归属的分区 ID，空或未命中已声明分区时作为顶层独立节点 --- */
    'group'?: string;
    /** --- 分区网格中用于同行普通卡片等高对齐的目标高度，单位 CSS 像素 --- */
    'rowHeight'?: number;
    /** --- 所属分区折叠时为 true，控件隐藏该节点 DOM --- */
    'hidden'?: boolean;
}

/** --- 已计算几何边界的分区容器 --- */
export interface IGroup {
    'id': string;
    'label': string;
    'description': string;
    'status': clickgo.control.TObjviewerStatus;
    'statusLabel': string;
    'collapsed': boolean;
    'disabled': boolean;
    'count': number;
    'nodeIds': string[];
    'x': number;
    'y': number;
    'width': number;
    'height': number;
}

/** --- 带绘制坐标的连接 --- */
export interface IEdge extends clickgo.control.IObjviewerEdge {
    'animation': 'none' | 'dash' | 'dots';
    'direction': 'forward' | 'reverse' | 'both';
    'duration': number;
    'dotCount': number;
    'path': string;
    'x': number;
    'y': number;
    /** --- 实际起止绘制端点 ID（折叠分区内的节点映射到所属分区） --- */
    'resolvedSource': string;
    'resolvedTarget': string;
}

/** --- 已留出边距的场景，节点、分区及连线共用同一坐标系 --- */
export interface IScene {
    'nodes': INode[];
    'groups': IGroup[];
    'edges': IEdge[];
    'width': number;
    'height': number;
}

// ================
// --- 内部类型 ---
// ================

/** --- 场景内部使用的二维坐标点 --- */
interface IPoint {
    'x': number;
    'y': number;
}

/** --- 参与顶层自动布局与连线锚点计算的统一实体（自由节点或分区容器） --- */
interface IBox {
    'id': string;
    'x': number;
    'y': number;
    'width': number;
    'height': number;
    'hub': boolean;
    'isGroup': boolean;
}

/** --- 分区内部节点的相对偏移 --- */
interface IGroupMemberOffset {
    'node': INode;
    'relX': number;
    'relY': number;
}

/** --- 归一化后的分区配置 --- */
interface INormalizedGroup {
    'id': string;
    'label': string;
    'description': string;
    'status': clickgo.control.TObjviewerStatus;
    'statusLabel': string;
    'columns': number | undefined;
    'collapsed': boolean;
    'disabled': boolean;
}

/** --- 同父多行折行网格的路由通道元数据，确保后排连线沿外侧干道走线不穿框 --- */
interface IWrapRoute {
    'parentId': string;
    'row': number;
    'rowBusY': number;
    'topBusY': number;
    'leftLaneX': number;
    'rightLaneX': number;
    'midX': number;
}

// ================
// --- 内部常量 ---
// ================

/** --- 中心节点圆心到顶边的固定锚点偏移，单位 CSS 像素 --- */
const hubAnchorY = 36;

/** --- 场景四周预留的固定边距，单位 CSS 像素 --- */
const scenePadding = 48;

/** --- 分区容器内边距、最小宽度与标题区间距，单位 CSS 像素 --- */
const groupPadding = 18;
const groupMinWidth = 224;
const groupBodyGap = 18;
const groupBorder = 1;

/** --- 单行子分支超过该宽度时自动折行，保持画布健康比例 --- */
const wrapRowMaxWidth = 1160;

/** --- 多行折行网格两侧干道与外缘的间距，单位 CSS 像素 --- */
const wrapLaneOffset = 26;

/** --- 直角折线拐角圆角半径上限，单位 CSS 像素 --- */
const cornerRadius = 10;

// ================
// --- 公开 API ---
// ================

/**
 * --- 统一自动排版并生成圆角直角折线场景，不访问 DOM 或启动持续布局循环 ---
 * 宽容器采用子树对齐分层布局（大扇出叶子/分区自动折行），窄容器自动切紧凑纵排。
 * @param input 已去重的节点，顺序为插槽的实际顺序
 * @param edges 声明式连接，缺少端点时忽略
 * @param compact 是否为窄容器紧凑模式
 * @param root 优先根节点或分区 ID，空值自动选择
 * @param spacing 自动布局的最小间隔，单位 CSS 像素
 * @param groupInput 可选分区容器列表
 * @returns 归一化后的场景，无节点且无分区时返回零尺寸
 */
export function arrange(
    input: INode[],
    edges: clickgo.control.IObjviewerEdge[],
    compact: boolean,
    root: string,
    spacing: number,
    groupInput: clickgo.control.IObjviewerGroup[] = []
): IScene {
    const nodes: INode[] = input.map((node) => ({
        ...node,
        'width': Number.isFinite(node.width) ? Math.max(1, node.width) : 184,
        'height': Number.isFinite(node.height) ? Math.max(1, node.height) : 80,
        'x': 0,
        'y': 0,
        'group': typeof node.group === 'string' ? node.group.trim() : '',
        'hidden': false,
    }));
    const nodeIds = new Set(nodes.map((node) => node.id));
    const groupDefs = normalizeGroups(groupInput, nodeIds);
    if (!nodes.length && !groupDefs.length) {
        return {
            'nodes': [],
            'groups': [],
            'edges': [],
            'width': 0,
            'height': 0,
        };
    }

    const gap = Number.isFinite(spacing) ? Math.max(24, Math.min(400, spacing)) : 48;
    const membersByGroup = new Map<string, INode[]>();
    for (const group of groupDefs) {
        membersByGroup.set(group.id, []);
    }
    const freeNodes: INode[] = [];
    for (const node of nodes) {
        const bucket = node.group ? membersByGroup.get(node.group) : undefined;
        if (bucket) {
            bucket.push(node);
        }
        else {
            node.group = '';
            freeNodes.push(node);
        }
    }

    // --- 计算每个分区容器的内部网格排布与尺寸 ---
    const groups: IGroup[] = [];
    const groupOffsets = new Map<string, IGroupMemberOffset[]>();
    const groupCount = groupDefs.length;
    for (const def of groupDefs) {
        const members = membersByGroup.get(def.id) ?? [];
        const headerHeight = (def.description ? 58 : 44) + groupBorder;
        if (def.collapsed) {
            for (const member of members) {
                member.hidden = true;
            }
            groups.push({
                'id': def.id,
                'label': def.label,
                'description': def.description,
                'status': def.status,
                'statusLabel': def.statusLabel,
                'collapsed': true,
                'disabled': def.disabled,
                'count': members.length,
                'nodeIds': members.map((item) => item.id),
                'x': 0,
                'y': 0,
                'width': groupMinWidth,
                'height': def.description ? 60 : 46,
            });
            groupOffsets.set(def.id, []);
            continue;
        }
        if (!members.length) {
            groups.push({
                'id': def.id,
                'label': def.label,
                'description': def.description,
                'status': def.status,
                'statusLabel': def.statusLabel,
                'collapsed': false,
                'disabled': def.disabled,
                'count': 0,
                'nodeIds': [],
                'x': 0,
                'y': 0,
                'width': groupMinWidth,
                'height': def.description ? 60 : 46,
            });
            groupOffsets.set(def.id, []);
            continue;
        }
        const layouted = layoutGroupGrid(members, compact, def.columns, gap, headerHeight, groupCount);
        groups.push({
            'id': def.id,
            'label': def.label,
            'description': def.description,
            'status': def.status,
            'statusLabel': def.statusLabel,
            'collapsed': false,
            'disabled': def.disabled,
            'count': members.length,
            'nodeIds': members.map((item) => item.id),
            'x': 0,
            'y': 0,
            'width': layouted.width,
            'height': layouted.height,
        });
        groupOffsets.set(def.id, layouted.offsets);
    }

    // --- 顶层自动布局：将自由节点与分区容器统一视为宏实体排版 ---
    const nodeToTop = new Map<string, string>();
    for (const node of nodes) {
        const groupId = node.group ?? '';
        nodeToTop.set(node.id, groupId.length > 0 ? groupId : node.id);
    }
    const topBoxes: IBox[] = [
        ...freeNodes.map((node) => ({
            'id': node.id,
            'x': 0,
            'y': 0,
            'width': node.width,
            'height': node.height,
            'hub': node.hub,
            'isGroup': false,
        })),
        ...groups.map((group) => ({
            'id': group.id,
            'x': 0,
            'y': 0,
            'width': group.width,
            'height': group.height,
            'hub': false,
            'isGroup': true,
        })),
    ];
    const topById = new Map(topBoxes.map((box) => [box.id, box]));
    const adjacent = new Map(topBoxes.map((box) => [box.id, new Set<string>()]));
    const incoming = new Set<string>();
    for (const edge of edges) {
        const s = nodeToTop.get(edge.source) ?? edge.source;
        const t = nodeToTop.get(edge.target) ?? edge.target;
        if (!topById.has(s) || !topById.has(t) || s === t) {
            continue;
        }
        adjacent.get(s)!.add(t);
        adjacent.get(t)!.add(s);
        incoming.add(t);
    }
    const effectiveRoot = nodeToTop.get(root) ?? root;
    const wrapRoutes = new Map<string, IWrapRoute>();
    layoutComponents(topBoxes, topById, adjacent, incoming, compact, effectiveRoot, gap, groups.length > 0, wrapRoutes);

    for (const node of freeNodes) {
        const box = topById.get(node.id)!;
        node.x = box.x;
        node.y = box.y;
    }
    for (const group of groups) {
        const box = topById.get(group.id)!;
        group.x = box.x;
        group.y = box.y;
        const offsets = groupOffsets.get(group.id) ?? [];
        for (const entry of offsets) {
            entry.node.x = group.x + entry.relX;
            entry.node.y = group.y + entry.relY;
        }
    }

    // --- 将所有可见实体与折行走廊坐标平移到正坐标系并留出外边距 ---
    const visibleNodes = nodes.filter((node) => !node.hidden);
    const boundsBoxes: Array<{ 'x': number; 'y': number; 'width': number; 'height': number; }> = [
        ...visibleNodes,
        ...groups,
    ];
    let left = Math.min(...boundsBoxes.map((item) => item.x));
    let right = Math.max(...boundsBoxes.map((item) => item.x + item.width));
    const top = Math.min(...boundsBoxes.map((item) => item.y));
    const bottom = Math.max(...boundsBoxes.map((item) => item.y + item.height));
    for (const route of wrapRoutes.values()) {
        if (route.row > 0) {
            left = Math.min(left, route.leftLaneX);
            right = Math.max(right, route.rightLaneX);
        }
    }
    const shiftX = scenePadding - left;
    const shiftY = scenePadding - top;
    for (const node of nodes) {
        if (!node.hidden) {
            node.x += shiftX;
            node.y += shiftY;
        }
    }
    for (const group of groups) {
        group.x += shiftX;
        group.y += shiftY;
    }
    for (const route of wrapRoutes.values()) {
        route.leftLaneX += shiftX;
        route.rightLaneX += shiftX;
        route.midX += shiftX;
        route.topBusY += shiftY;
        route.rowBusY += shiftY;
    }
    const width = right - left + scenePadding * 2;
    const height = bottom - top + scenePadding * 2;

    // --- 构建统一实体索引，支持节点与分区之间的任意直角折线连接 ---
    const boxById = new Map<string, IBox>();
    const hiddenToGroup = new Map<string, string>();
    for (const node of nodes) {
        if (node.hidden) {
            if (node.group) {
                hiddenToGroup.set(node.id, node.group);
            }
            continue;
        }
        boxById.set(node.id, {
            'id': node.id,
            'x': node.x,
            'y': node.y,
            'width': node.width,
            'height': node.height,
            'hub': node.hub,
            'isGroup': false,
        });
    }
    for (const group of groups) {
        boxById.set(group.id, {
            'id': group.id,
            'x': group.x,
            'y': group.y,
            'width': group.width,
            'height': group.height,
            'hub': false,
            'isGroup': true,
        });
    }

    const paths = buildEdges(edges, boxById, hiddenToGroup, compact, wrapRoutes);
    return {
        'nodes': nodes,
        'groups': groups,
        'edges': paths,
        'width': width,
        'height': height,
    };
}

// ================
// --- 内部辅助 ---
// ================

/**
 * --- 规范化分区定义，去重并排除与节点冲突的 ID ---
 * @param input 原始分区列表
 * @param nodeIds 有效节点 ID 集合
 * @returns 归一化后的分区配置列表
 */
function normalizeGroups(
    input: clickgo.control.IObjviewerGroup[],
    nodeIds: Set<string>
): INormalizedGroup[] {
    const result: INormalizedGroup[] = [];
    const seen = new Set<string>();
    for (const raw of input) {
        if (!raw || typeof raw.id !== 'string') {
            continue;
        }
        const id = raw.id.trim();
        if (!id || seen.has(id) || nodeIds.has(id)) {
            continue;
        }
        seen.add(id);
        const status: clickgo.control.TObjviewerStatus =
            raw.status === 'online' || raw.status === 'warning' || raw.status === 'offline'
                ? raw.status
                : 'default';
        const columns = typeof raw.columns === 'number' && Number.isFinite(raw.columns) && raw.columns > 0
            ? Math.max(1, Math.min(8, Math.round(raw.columns)))
            : undefined;
        result.push({
            'id': id,
            'label': typeof raw.label === 'string' && raw.label.trim() ? raw.label.trim() : id,
            'description': typeof raw.description === 'string' ? raw.description.trim() : '',
            'status': status,
            'statusLabel': typeof raw.statusLabel === 'string' ? raw.statusLabel.trim() : '',
            'columns': columns,
            'collapsed': Boolean(raw.collapsed),
            'disabled': Boolean(raw.disabled),
        });
    }
    return result;
}

/**
 * --- 在分区内部按对齐网格排布子节点，同行普通卡片拉伸等高，返回容器总尺寸及各节点相对偏移 ---
 * @param members 归属本分区的节点列表
 * @param compact 是否为窄视口紧凑模式
 * @param requestedCols 显式列数上限
 * @param gap 外层间距参考
 * @param headerHeight 分区头部高度（含上边框）
 * @param groupCount 场景总分区数，用于决定 3 节点单分区是否单行展示
 * @returns 分区尺寸及相对偏移列表
 */
function layoutGroupGrid(
    members: INode[],
    compact: boolean,
    requestedCols: number | undefined,
    gap: number,
    headerHeight: number,
    groupCount: number
): { 'width': number; 'height': number; 'offsets': IGroupMemberOffset[]; } {
    const count = members.length;
    let cols = 1;
    if (!compact) {
        if (requestedCols) {
            cols = Math.min(count, requestedCols);
        }
        else if (count <= 1) {
            cols = 1;
        }
        else if (count === 2) {
            cols = 2;
        }
        else if (count === 3) {
            cols = groupCount <= 1 ? 3 : 2;
        }
        else if (count === 4) {
            cols = 2;
        }
        else if (count <= 9) {
            cols = 3;
        }
        else {
            cols = Math.min(4, Math.ceil(Math.sqrt(count)));
        }
    }
    const rows = Math.ceil(count / cols);
    const innerGap = compact ? 14 : Math.min(24, Math.max(16, Math.round(gap * 0.42)));
    const colWidths = new Array<number>(cols).fill(0);
    const rowHeights = new Array<number>(rows).fill(0);
    const rowCardHeights = new Array<number>(rows).fill(0);
    for (const [index, node] of members.entries()) {
        const col = index % cols;
        const row = Math.floor(index / cols);
        colWidths[col] = Math.max(colWidths[col], node.width);
        rowHeights[row] = Math.max(rowHeights[row], node.height);
        if (!node.hub) {
            rowCardHeights[row] = Math.max(rowCardHeights[row], node.height);
        }
    }

    const colX: number[] = [];
    let cursorX = groupPadding + groupBorder;
    for (let c = 0; c < cols; ++c) {
        colX.push(cursorX);
        cursorX += colWidths[c] + (c < cols - 1 ? innerGap : 0);
    }
    const gridWidth = cursorX - (groupPadding + groupBorder);
    const width = Math.max(groupMinWidth, gridWidth + (groupPadding + groupBorder) * 2);
    const extraX = Math.max(0, (width - (groupPadding + groupBorder) * 2 - gridWidth) / 2);

    const rowY: number[] = [];
    let cursorY = headerHeight + groupBodyGap;
    for (let r = 0; r < rows; ++r) {
        rowY.push(cursorY);
        cursorY += rowHeights[r] + (r < rows - 1 ? innerGap : 0);
    }
    const height = cursorY + groupPadding + groupBorder;

    const offsets: IGroupMemberOffset[] = members.map((node, index) => {
        const col = index % cols;
        const row = Math.floor(index / cols);
        if (!node.hub && rowCardHeights[row] > 0) {
            node.rowHeight = rowCardHeights[row];
            node.height = rowCardHeights[row];
        }
        return {
            'node': node,
            'relX': colX[col] + extraX + (colWidths[col] - node.width) / 2,
            'relY': rowY[row],
        };
    });
    return {
        'width': width,
        'height': height,
        'offsets': offsets,
    };
}

/**
 * --- 按连通分量执行自动布局并将各分量横向错开 ---
 * @param boxes 顶层实体列表，就地更新坐标
 * @param byId 顶层实体索引
 * @param adjacent 无向邻接表
 * @param incoming 有入边的实体集合
 * @param compact 是否为窄容器紧凑纵排
 * @param root 优先根节点 ID
 * @param gap 最小间隔，单位 CSS 像素
 * @param hasGroups 场景中是否包含分区容器
 * @param wrapRoutes 折行子网格路由元数据输出表
 * @returns 无返回值
 */
function layoutComponents(
    boxes: IBox[],
    byId: Map<string, IBox>,
    adjacent: Map<string, Set<string>>,
    incoming: Set<string>,
    compact: boolean,
    root: string,
    gap: number,
    hasGroups: boolean,
    wrapRoutes: Map<string, IWrapRoute>
): void {
    const pending = new Set(boxes.map((box) => box.id));
    let offset = 0;
    while (pending.size) {
        const candidates = boxes.filter((box) => pending.has(box.id));
        const startBox = candidates.find((box) => !incoming.has(box.id)) ??
            candidates.reduce((a, b) => adjacent.get(a.id)!.size >= adjacent.get(b.id)!.size ? a : b);
        const start = pending.has(root) ? root : startBox.id;
        const levels: IBox[][] = [[byId.get(start)!]];
        const treeChildren = new Map<string, IBox[]>();
        pending.delete(start);
        for (const level of levels) {
            const next: IBox[] = [];
            for (const box of level) {
                const kids: IBox[] = [];
                for (const id of adjacent.get(box.id)!) {
                    if (!pending.delete(id)) {
                        continue;
                    }
                    const child = byId.get(id)!;
                    kids.push(child);
                    next.push(child);
                }
                treeChildren.set(box.id, kids);
            }
            if (next.length) {
                levels.push(next);
            }
        }
        const component = levels.flat();
        const componentRoutes: IWrapRoute[] = [];
        if (compact) {
            let y = 0;
            const maxWidth = Math.max(...component.map((box) => box.width));
            for (const [index, box] of component.entries()) {
                box.x = index ? 32 : 32 + (maxWidth - box.width) / 2;
                box.y = y;
                y += box.height + 24;
            }
        }
        else {
            layoutTreeComponent(byId.get(start)!, treeChildren, gap, hasGroups, wrapRoutes, componentRoutes);
        }
        let compLeft = Math.min(...component.map((box) => box.x));
        let compRight = Math.max(...component.map((box) => box.x + box.width));
        for (const route of componentRoutes) {
            if (route.row > 0) {
                compLeft = Math.min(compLeft, route.leftLaneX);
                compRight = Math.max(compRight, route.rightLaneX);
            }
        }
        const deltaX = offset - compLeft;
        for (const box of component) {
            box.x += deltaX;
        }
        for (const route of componentRoutes) {
            route.leftLaneX += deltaX;
            route.rightLaneX += deltaX;
            route.midX += deltaX;
        }
        offset += compRight - compLeft + gap * 2;
    }
}

/**
 * --- 判断同父的一组叶子/分区是否应折成多行网格，避免画布被撑成极扁长条 ---
 * @param kids 同父的直接子节点
 * @param treeChildren 生成树子节点映射
 * @param gap 水平间距
 * @returns 需要折行时返回每行列数，否则返回 0
 */
function getWrapColumns(kids: IBox[], treeChildren: Map<string, IBox[]>, gap: number): number {
    if (kids.length < 4) {
        return 0;
    }
    if (!kids.every((child) => (treeChildren.get(child.id)?.length ?? 0) === 0)) {
        return 0;
    }
    const singleRowWidth = kids.reduce((sum, child) => sum + child.width, 0) + gap * (kids.length - 1);
    if (singleRowWidth <= wrapRowMaxWidth) {
        return 0;
    }
    const hasLargeBoxes = kids.some((child) => child.isGroup || child.width >= 240);
    if (hasLargeBoxes) {
        return kids.length === 4 ? 2 : 3;
    }
    return Math.min(4, Math.ceil(Math.sqrt(kids.length)));
}

/**
 * --- 子树宽度驱动的分层树布局，大扇出叶子/分区自动折行并记录外侧干道坐标 ---
 * @param rootBox 连通分量根节点
 * @param treeChildren 生成树子节点映射
 * @param gap 同级最小水平间距
 * @param hasGroups 是否包含分区容器
 * @param wrapRoutes 全局折行路由表
 * @param componentRoutes 当前分量内的折行路由列表（用于分量水平平移）
 * @returns 无返回值
 */
function layoutTreeComponent(
    rootBox: IBox,
    treeChildren: Map<string, IBox[]>,
    gap: number,
    hasGroups: boolean,
    wrapRoutes: Map<string, IWrapRoute>,
    componentRoutes: IWrapRoute[]
): void {
    const clusterGap = Math.round(gap * 0.55);
    const levelGap = Math.max(gap, hasGroups ? 72 : 60);
    const rowChannelGap = Math.max(gap, 56);
    const subWidths = new Map<string, number>();
    const wrapColsByParent = new Map<string, number>();

    const measure = (box: IBox): number => {
        const kids = treeChildren.get(box.id) ?? [];
        if (!kids.length) {
            subWidths.set(box.id, box.width);
            return box.width;
        }
        const wrapCols = getWrapColumns(kids, treeChildren, gap);
        if (wrapCols > 0) {
            wrapColsByParent.set(box.id, wrapCols);
            const rows = Math.ceil(kids.length / wrapCols);
            let maxRowWidth = 0;
            for (let r = 0; r < rows; ++r) {
                const slice = kids.slice(r * wrapCols, (r + 1) * wrapCols);
                const rowWidth = slice.reduce((sum, item) => sum + item.width, 0) + gap * (slice.length - 1);
                maxRowWidth = Math.max(maxRowWidth, rowWidth);
            }
            // --- 两侧外走廊留白一并计入子树占位宽度，避免与相邻分支撞线 ---
            const width = Math.max(box.width, maxRowWidth + wrapLaneOffset * 2);
            subWidths.set(box.id, width);
            return width;
        }
        let total = 0;
        for (let i = 0; i < kids.length; ++i) {
            const child = kids[i];
            total += measure(child);
            if (i < kids.length - 1) {
                const next = kids[i + 1];
                const hasBranch = (treeChildren.get(child.id)?.length ?? 0) > 0 ||
                    (treeChildren.get(next.id)?.length ?? 0) > 0;
                total += gap + (hasBranch ? clusterGap : 0);
            }
        }
        const width = Math.max(box.width, total);
        subWidths.set(box.id, width);
        return width;
    };
    measure(rootBox);

    const place = (box: IBox, left: number, topY: number): void => {
        const span = subWidths.get(box.id) ?? box.width;
        box.x = left + (span - box.width) / 2;
        box.y = topY;
        const kids = treeChildren.get(box.id) ?? [];
        if (!kids.length) {
            return;
        }
        const childTopBase = topY + box.height + levelGap;
        const wrapCols = wrapColsByParent.get(box.id) ?? 0;
        if (wrapCols > 0) {
            const rows = Math.ceil(kids.length / wrapCols);
            const rowSlices: IBox[][] = [];
            const rowWidths: number[] = [];
            const rowHeights: number[] = [];
            for (let r = 0; r < rows; ++r) {
                const slice = kids.slice(r * wrapCols, (r + 1) * wrapCols);
                rowSlices.push(slice);
                rowWidths.push(slice.reduce((sum, item) => sum + item.width, 0) + gap * (slice.length - 1));
                rowHeights.push(Math.max(...slice.map((item) => item.height)));
            }
            const gridWidth = Math.max(...rowWidths);
            const gridLeft = left + (span - gridWidth) / 2;
            const gridRight = gridLeft + gridWidth;
            const gridMidX = (gridLeft + gridRight) / 2;
            const parentBottom = getVerticalPort(box, 'bottom').y;
            const topBusY = (parentBottom + childTopBase) / 2;

            let cursorY = childTopBase;
            for (let r = 0; r < rows; ++r) {
                const slice = rowSlices[r];
                let cursorX = gridLeft + (gridWidth - rowWidths[r]) / 2;
                const rowBusY = cursorY - rowChannelGap / 2;
                for (const child of slice) {
                    child.x = cursorX;
                    child.y = cursorY;
                    cursorX += child.width + gap;
                    const route: IWrapRoute = {
                        'parentId': box.id,
                        'row': r,
                        'rowBusY': rowBusY,
                        'topBusY': topBusY,
                        'leftLaneX': gridLeft - wrapLaneOffset,
                        'rightLaneX': gridRight + wrapLaneOffset,
                        'midX': gridMidX,
                    };
                    wrapRoutes.set(child.id, route);
                    componentRoutes.push(route);
                }
                cursorY += rowHeights[r] + rowChannelGap;
            }
            return;
        }

        let childrenTotal = 0;
        for (let i = 0; i < kids.length; ++i) {
            childrenTotal += subWidths.get(kids[i].id) ?? kids[i].width;
            if (i < kids.length - 1) {
                const hasBranch = (treeChildren.get(kids[i].id)?.length ?? 0) > 0 ||
                    (treeChildren.get(kids[i + 1].id)?.length ?? 0) > 0;
                childrenTotal += gap + (hasBranch ? clusterGap : 0);
            }
        }
        let cursor = left + (span - childrenTotal) / 2;
        for (let i = 0; i < kids.length; ++i) {
            const child = kids[i];
            const childSpan = subWidths.get(child.id) ?? child.width;
            place(child, cursor, childTopBase);
            if (i < kids.length - 1) {
                const hasBranch = (treeChildren.get(child.id)?.length ?? 0) > 0 ||
                    (treeChildren.get(kids[i + 1].id)?.length ?? 0) > 0;
                cursor += childSpan + gap + (hasBranch ? clusterGap : 0);
            }
        }
    };
    place(rootBox, 0, 0);
}

/**
 * --- 根据已定位的实体生成统一圆角直角折线路径与标签坐标 ---
 * @param edges 声明式连接
 * @param byId 可绘制实体索引（可见节点与分区容器）
 * @param hiddenToGroup 折叠分区内隐藏节点到所属分区 ID 的映射
 * @param compact 是否为窄容器紧凑模式
 * @param wrapRoutes 折行子网格的外侧干道元数据
 * @returns 可绘制的连线列表
 */
function buildEdges(
    edges: clickgo.control.IObjviewerEdge[],
    byId: Map<string, IBox>,
    hiddenToGroup: Map<string, string>,
    compact: boolean,
    wrapRoutes: Map<string, IWrapRoute>
): IEdge[] {
    const paths: IEdge[] = [];
    for (const inputEdge of edges) {
        const seconds = typeof inputEdge.duration === 'number' && Number.isFinite(inputEdge.duration)
            ? inputEdge.duration
            : 3;
        const count = typeof inputEdge.dotCount === 'number' && Number.isFinite(inputEdge.dotCount)
            ? inputEdge.dotCount
            : 3;
        const animation: IEdge['animation'] = inputEdge.animation === 'dash' || inputEdge.animation === 'dots'
            ? inputEdge.animation
            : 'none';
        const direction: IEdge['direction'] = inputEdge.direction === 'reverse' || inputEdge.direction === 'both'
            ? inputEdge.direction
            : 'forward';
        const duration = Math.max(0.25, Math.min(60, seconds));
        const dotCount = Math.max(1, Math.min(8, Math.round(count)));

        const resolvedSource = byId.has(inputEdge.source)
            ? inputEdge.source
            : (hiddenToGroup.get(inputEdge.source) ?? inputEdge.source);
        const resolvedTarget = byId.has(inputEdge.target)
            ? inputEdge.target
            : (hiddenToGroup.get(inputEdge.target) ?? inputEdge.target);
        const source = byId.get(resolvedSource);
        const target = byId.get(resolvedTarget);
        if (!source || !target) {
            continue;
        }
        if (source === target && inputEdge.source !== inputEdge.target) {
            continue;
        }

        const a = getCenter(source);
        const b = getCenter(target);
        if (source === target) {
            const x = source.x + source.width;
            const y = source.y + source.height / 2;
            paths.push({
                ...inputEdge,
                'animation': animation,
                'direction': direction,
                'duration': duration,
                'dotCount': dotCount,
                'path': `M ${x} ${y - 8} C ${x + 60} ${y - 64}, ${x + 60} ${y + 64}, ${x} ${y + 8}`,
                'x': x + 44,
                'y': y,
                'resolvedSource': resolvedSource,
                'resolvedTarget': resolvedTarget,
            });
            continue;
        }
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        if (!dx && !dy) {
            continue;
        }
        if (compact) {
            const lane = Math.min(source.x, target.x) - 24;
            const sx = source.hub ? a.x - hubAnchorY : source.x;
            const tx = target.hub ? b.x - hubAnchorY : target.x;
            const built = buildRoundedPolyline([
                { 'x': sx, 'y': a.y },
                { 'x': lane, 'y': a.y },
                { 'x': lane, 'y': b.y },
                { 'x': tx, 'y': b.y },
            ]);
            paths.push({
                ...inputEdge,
                'animation': animation,
                'direction': direction,
                'duration': duration,
                'dotCount': dotCount,
                'path': built.path,
                'x': lane,
                'y': (a.y + b.y) / 2,
                'resolvedSource': resolvedSource,
                'resolvedTarget': resolvedTarget,
            });
            continue;
        }

        // --- 多行折行网格中后排子项沿外侧干道与行通道走线，完全避开前排实体 ---
        const wrap = wrapRoutes.get(resolvedTarget);
        if (wrap?.parentId === resolvedSource) {
            const start = getVerticalPort(source, 'bottom');
            const end = getVerticalPort(target, 'top');
            let points: IPoint[];
            if (wrap.row === 0) {
                points = [
                    start,
                    { 'x': start.x, 'y': wrap.topBusY },
                    { 'x': end.x, 'y': wrap.topBusY },
                    end,
                ];
            }
            else {
                const laneX = end.x <= wrap.midX ? wrap.leftLaneX : wrap.rightLaneX;
                points = [
                    start,
                    { 'x': start.x, 'y': wrap.topBusY },
                    { 'x': laneX, 'y': wrap.topBusY },
                    { 'x': laneX, 'y': wrap.rowBusY },
                    { 'x': end.x, 'y': wrap.rowBusY },
                    end,
                ];
            }
            const built = buildRoundedPolyline(points);
            paths.push({
                ...inputEdge,
                'animation': animation,
                'direction': direction,
                'duration': duration,
                'dotCount': dotCount,
                'path': built.path,
                'x': built.x,
                'y': built.y,
                'resolvedSource': resolvedSource,
                'resolvedTarget': resolvedTarget,
            });
            continue;
        }

        const vertical = Math.abs(dy) >= Math.abs(dx) * 0.45;
        const ports = getAnchoredPorts(source, target, dx, dy, vertical);
        const built = buildOrthogonalPath(ports.start, ports.end, vertical);
        paths.push({
            ...inputEdge,
            'animation': animation,
            'direction': direction,
            'duration': duration,
            'dotCount': dotCount,
            'path': built.path,
            'x': built.x,
            'y': built.y,
            'resolvedSource': resolvedSource,
            'resolvedTarget': resolvedTarget,
        });
    }
    return paths;
}

/**
 * --- 计算直角折线使用的起止边中点端口，避开中心节点下方说明 ---
 * @param source 源实体
 * @param target 目标实体
 * @param dx 中心 X 差值
 * @param dy 中心 Y 差值
 * @param vertical 是否按纵向流向连接
 * @returns 起止端口坐标
 */
function getAnchoredPorts(
    source: IBox,
    target: IBox,
    dx: number,
    dy: number,
    vertical: boolean
): { 'start': IPoint; 'end': IPoint; } {
    if (vertical) {
        const down = dy >= 0;
        return {
            'start': getVerticalPort(source, down ? 'bottom' : 'top'),
            'end': getVerticalPort(target, down ? 'top' : 'bottom'),
        };
    }
    const right = dx >= 0;
    return {
        'start': getHorizontalPort(source, right ? 'right' : 'left'),
        'end': getHorizontalPort(target, right ? 'left' : 'right'),
    };
}

/**
 * --- 计算实体顶边或底边中点端口 ---
 * @param box 实体
 * @param side 顶边或底边
 * @returns 端口坐标
 */
function getVerticalPort(box: IBox, side: 'top' | 'bottom'): IPoint {
    const cx = box.x + box.width / 2;
    if (side === 'top') {
        return { 'x': cx, 'y': box.y };
    }
    if (box.hub) {
        const bottomY = box.height > 84 ? box.y + box.height + 6 : box.y + hubAnchorY * 2;
        return { 'x': cx, 'y': bottomY };
    }
    return { 'x': cx, 'y': box.y + box.height };
}

/**
 * --- 计算实体左边或右边中点端口 ---
 * @param box 实体
 * @param side 左边或右边
 * @returns 端口坐标
 */
function getHorizontalPort(box: IBox, side: 'left' | 'right'): IPoint {
    const cy = box.y + getAnchorY(box);
    if (box.hub) {
        const cx = box.x + box.width / 2;
        return { 'x': side === 'right' ? cx + hubAnchorY : cx - hubAnchorY, 'y': cy };
    }
    return { 'x': side === 'right' ? box.x + box.width : box.x, 'y': cy };
}

/**
 * --- 生成标准三段式圆角直角折线 ---
 * @param start 起点
 * @param end 终点
 * @param vertical 是否为纵向折线
 * @returns SVG 路径和标签坐标
 */
function buildOrthogonalPath(start: IPoint, end: IPoint, vertical: boolean): { 'path': string; 'x': number; 'y': number; } {
    if (vertical) {
        const midY = (start.y + end.y) / 2;
        return buildRoundedPolyline([
            start,
            { 'x': start.x, 'y': midY },
            { 'x': end.x, 'y': midY },
            end,
        ]);
    }
    const midX = (start.x + end.x) / 2;
    return buildRoundedPolyline([
        start,
        { 'x': midX, 'y': start.y },
        { 'x': midX, 'y': end.y },
        end,
    ]);
}

/**
 * --- 将正交折点序列压缩共线点并在每个拐角平滑插入二次贝塞尔圆角 ---
 * @param rawPoints 原始折点序列
 * @returns SVG 路径及中间主段标签坐标
 */
function buildRoundedPolyline(rawPoints: IPoint[]): { 'path': string; 'x': number; 'y': number; } {
    const deduped: IPoint[] = [];
    for (const pt of rawPoints) {
        const prev = deduped[deduped.length - 1];
        if (!prev || Math.hypot(pt.x - prev.x, pt.y - prev.y) >= 0.5) {
            deduped.push(pt);
        }
    }
    const pts: IPoint[] = [];
    for (const pt of deduped) {
        while (pts.length >= 2) {
            const a = pts[pts.length - 2];
            const b = pts[pts.length - 1];
            const collinearX = Math.abs(a.x - b.x) < 0.5 && Math.abs(b.x - pt.x) < 0.5;
            const collinearY = Math.abs(a.y - b.y) < 0.5 && Math.abs(b.y - pt.y) < 0.5;
            if (collinearX || collinearY) {
                pts.pop();
            }
            else {
                break;
            }
        }
        pts.push(pt);
    }
    if (pts.length < 2) {
        const p = pts[0] ?? { 'x': 0, 'y': 0 };
        return { 'path': `M ${p.x} ${p.y}`, 'x': p.x, 'y': p.y };
    }
    if (pts.length === 2) {
        return {
            'path': `M ${pts[0].x} ${pts[0].y} L ${pts[1].x} ${pts[1].y}`,
            'x': (pts[0].x + pts[1].x) / 2,
            'y': (pts[0].y + pts[1].y) / 2,
        };
    }

    const segments: string[] = [`M ${pts[0].x} ${pts[0].y}`];
    for (let i = 1; i < pts.length - 1; ++i) {
        const prev = pts[i - 1];
        const curr = pts[i];
        const next = pts[i + 1];
        const lenIn = Math.hypot(curr.x - prev.x, curr.y - prev.y);
        const lenOut = Math.hypot(next.x - curr.x, next.y - curr.y);
        const r = Math.min(cornerRadius, lenIn / 2, lenOut / 2);
        const pInX = curr.x - ((curr.x - prev.x) / lenIn) * r;
        const pInY = curr.y - ((curr.y - prev.y) / lenIn) * r;
        const pOutX = curr.x + ((next.x - curr.x) / lenOut) * r;
        const pOutY = curr.y + ((next.y - curr.y) / lenOut) * r;
        segments.push(`L ${pInX} ${pInY} Q ${curr.x} ${curr.y} ${pOutX} ${pOutY}`);
    }
    const last = pts[pts.length - 1];
    segments.push(`L ${last.x} ${last.y}`);

    const midIndex = Math.floor((pts.length - 1) / 2);
    const labelA = pts[midIndex];
    const labelB = pts[midIndex + 1];
    return {
        'path': segments.join(' '),
        'x': (labelA.x + labelB.x) / 2,
        'y': (labelA.y + labelB.y) / 2,
    };
}

/**
 * --- 计算实体连线锚点的纵向偏移 ---
 * @param box 实体
 * @returns 锚点距顶边距离，单位 CSS 像素
 */
function getAnchorY(box: IBox): number {
    return box.hub ? hubAnchorY : box.height / 2;
}

/**
 * --- 计算实体连线中心点 ---
 * @param box 实体
 * @returns 中心坐标
 */
function getCenter(box: IBox): IPoint {
    return {
        'x': box.x + box.width / 2,
        'y': box.y + getAnchorY(box),
    };
}
