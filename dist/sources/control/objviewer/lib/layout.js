/** --- 中心节点圆心到顶边的固定锚点偏移，单位 CSS 像素 --- */
const hubAnchorY = 36;
/** --- 场景四周预留的固定边距，单位 CSS 像素 --- */
const scenePadding = 48;
/**
 * --- 计算有限场景及含标签的轮廓端点，不访问 DOM 或启动持续布局循环 ---
 * @param input 已去重的节点，顺序为插槽的实际顺序
 * @param edges 声明式连接，缺少端点时忽略
 * @param mode radial 环形、tree 分层、compact 紧凑纵排、manual 手动坐标
 * @param root 优先根节点 ID，空值自动选择
 * @param spacing 自动布局的最小间隔，单位 CSS 像素
 * @returns 归一化后的场景，空节点返回零尺寸
 */
export function arrange(input, edges, mode, root, spacing) {
    const nodes = input.map((node) => ({
        ...node,
        'width': Number.isFinite(node.width) ? Math.max(1, node.width) : 184,
        'height': Number.isFinite(node.height) ? Math.max(1, node.height) : 80,
        'x': Number.isFinite(node.x) ? node.x : 0,
        'y': Number.isFinite(node.y) ? node.y : 0,
    }));
    if (!nodes.length) {
        return {
            'nodes': nodes,
            'edges': [],
            'width': 0,
            'height': 0,
        };
    }
    const gap = Number.isFinite(spacing) ? Math.max(24, Math.min(400, spacing)) : 72;
    const byId = new Map(nodes.map((node) => [node.id, node]));
    const adjacent = new Map(nodes.map((node) => [node.id, new Set()]));
    const incoming = new Set();
    for (const edge of edges) {
        if (!byId.has(edge.source) || !byId.has(edge.target) || edge.source === edge.target) {
            continue;
        }
        adjacent.get(edge.source).add(edge.target);
        adjacent.get(edge.target).add(edge.source);
        incoming.add(edge.target);
    }
    if (mode !== 'manual') {
        layoutComponents(nodes, byId, adjacent, incoming, mode, root, gap);
    }
    // --- 将所有节点平移到正坐标系并留出外边距 ---
    const left = Math.min(...nodes.map((node) => node.x));
    const top = Math.min(...nodes.map((node) => node.y));
    for (const node of nodes) {
        node.x += scenePadding - left;
        node.y += scenePadding - top;
    }
    const width = Math.max(...nodes.map((node) => node.x + node.width)) + scenePadding;
    const height = Math.max(...nodes.map((node) => node.y + node.height)) + scenePadding;
    const paths = buildEdges(edges, byId, mode);
    return {
        'nodes': nodes,
        'edges': paths,
        'width': width,
        'height': height,
    };
}
/**
 * --- 按连通分量执行自动布局并将各分量横向错开 ---
 * @param nodes 节点列表，就地更新坐标
 * @param byId 节点 ID 索引
 * @param adjacent 无向邻接表
 * @param incoming 有入边的节点集合
 * @param mode 自动布局模式
 * @param root 优先根节点 ID
 * @param gap 最小间隔，单位 CSS 像素
 * @returns 无返回值
 */
function layoutComponents(nodes, byId, adjacent, incoming, mode, root, gap) {
    const pending = new Set(nodes.map((node) => node.id));
    let offset = 0;
    while (pending.size) {
        const candidates = nodes.filter((node) => pending.has(node.id));
        const startNode = candidates.find((node) => !incoming.has(node.id)) ??
            candidates.reduce((a, b) => adjacent.get(a.id).size >= adjacent.get(b.id).size ? a : b);
        const start = pending.has(root) ? root : startNode.id;
        const levels = [[byId.get(start)]];
        pending.delete(start);
        for (const level of levels) {
            const next = [];
            for (const node of level) {
                for (const id of adjacent.get(node.id)) {
                    if (!pending.delete(id)) {
                        continue;
                    }
                    next.push(byId.get(id));
                }
            }
            if (next.length) {
                levels.push(next);
            }
        }
        const component = levels.flat();
        if (mode === 'compact') {
            let y = 0;
            const maxWidth = Math.max(...component.map((node) => node.width));
            for (const [index, node] of component.entries()) {
                node.x = index ? 32 : 32 + (maxWidth - node.width) / 2;
                node.y = y;
                y += node.height + 24;
            }
        }
        else if (mode === 'tree') {
            let y = 0;
            for (const level of levels) {
                const levelWidth = level.reduce((sum, node) => sum + node.width, 0) + gap * (level.length - 1);
                let x = -levelWidth / 2;
                for (const node of level) {
                    node.x = x;
                    node.y = y;
                    x += node.width + gap;
                }
                y += Math.max(...level.map((node) => node.height)) + gap;
            }
        }
        else {
            let radius = 0;
            let previousSize = getNodeExtent(levels[0][0]);
            levels[0][0].x = -levels[0][0].width / 2;
            levels[0][0].y = -getAnchorY(levels[0][0]);
            for (const level of levels.slice(1)) {
                const size = Math.max(...level.map(getNodeExtent));
                const ringRadius = level.length > 1
                    ? (2 * size + gap) / (2 * Math.sin(Math.PI / level.length))
                    : 0;
                radius = Math.max(radius + previousSize + size + gap, ringRadius);
                for (const [index, node] of level.entries()) {
                    const angle = -Math.PI / 2 + index * Math.PI * 2 / level.length;
                    node.x = Math.cos(angle) * radius - node.width / 2;
                    node.y = Math.sin(angle) * radius - getAnchorY(node);
                }
                previousSize = size;
            }
        }
        const compLeft = Math.min(...component.map((node) => node.x));
        const compRight = Math.max(...component.map((node) => node.x + node.width));
        for (const node of component) {
            node.x += offset - compLeft;
        }
        offset += compRight - compLeft + gap * 2;
    }
}
/**
 * --- 根据已定位的节点生成连线 SVG 路径和标签坐标 ---
 * @param edges 声明式连接
 * @param byId 节点 ID 索引
 * @param mode 布局模式
 * @returns 可绘制的连线列表
 */
function buildEdges(edges, byId, mode) {
    const paths = [];
    for (const inputEdge of edges) {
        const seconds = typeof inputEdge.duration === 'number' && Number.isFinite(inputEdge.duration)
            ? inputEdge.duration
            : 3;
        const count = typeof inputEdge.dotCount === 'number' && Number.isFinite(inputEdge.dotCount)
            ? inputEdge.dotCount
            : 3;
        const animation = inputEdge.animation === 'dash' || inputEdge.animation === 'dots'
            ? inputEdge.animation
            : 'none';
        const direction = inputEdge.direction === 'reverse' || inputEdge.direction === 'both'
            ? inputEdge.direction
            : 'forward';
        const duration = Math.max(0.25, Math.min(60, seconds));
        const dotCount = Math.max(1, Math.min(8, Math.round(count)));
        const source = byId.get(inputEdge.source);
        const target = byId.get(inputEdge.target);
        if (!source || !target) {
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
            });
            continue;
        }
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        if (!dx && !dy) {
            continue;
        }
        if (mode === 'compact') {
            const lane = Math.min(source.x, target.x) - 24;
            const sx = source.hub ? a.x - hubAnchorY : source.x;
            const tx = target.hub ? b.x - hubAnchorY : target.x;
            paths.push({
                ...inputEdge,
                'animation': animation,
                'direction': direction,
                'duration': duration,
                'dotCount': dotCount,
                'path': `M ${sx} ${a.y} H ${lane} V ${b.y} H ${tx}`,
                'x': lane,
                'y': (a.y + b.y) / 2,
            });
        }
        else {
            const start = getEndpoint(source, dx, dy);
            const end = getEndpoint(target, -dx, -dy);
            paths.push({
                ...inputEdge,
                'animation': animation,
                'direction': direction,
                'duration': duration,
                'dotCount': dotCount,
                'path': `M ${start.x} ${start.y} L ${end.x} ${end.y}`,
                'x': (start.x + end.x) / 2,
                'y': (start.y + end.y) / 2,
            });
        }
    }
    return paths;
}
/**
 * --- 计算节点连线锚点的纵向偏移 ---
 * @param node 节点
 * @returns 锚点距顶边距离，单位 CSS 像素
 */
function getAnchorY(node) {
    return node.hub ? hubAnchorY : node.height / 2;
}
/**
 * --- 计算节点外接半径，用于环形布局防重叠 ---
 * @param node 节点
 * @returns 外接半径，单位 CSS 像素
 */
function getNodeExtent(node) {
    const anchor = getAnchorY(node);
    return Math.hypot(node.width / 2, Math.max(anchor, node.height - anchor));
}
/**
 * --- 计算节点连线中心点 ---
 * @param node 节点
 * @returns 中心坐标
 */
function getCenter(node) {
    return {
        'x': node.x + node.width / 2,
        'y': node.y + getAnchorY(node),
    };
}
/**
 * --- 计算射线离开节点轮廓（含中心节点下方说明）的端点坐标 ---
 * @param node 节点
 * @param dx 射线 X 方向分量
 * @param dy 射线 Y 方向分量
 * @returns 轮廓交点坐标
 */
function getEndpoint(node, dx, dy) {
    const center = getCenter(node);
    let ratio;
    if (node.hub) {
        ratio = Math.max(hubAnchorY / Math.hypot(dx, dy), getCaptionExit(node, dx, dy));
    }
    else {
        const rx = dx ? node.width / 2 / Math.abs(dx) : Infinity;
        const ry = dy ? node.height / 2 / Math.abs(dy) : Infinity;
        ratio = Math.min(rx, ry);
    }
    return {
        'x': center.x + dx * ratio,
        'y': center.y + dy * ratio,
    };
}
/**
 * --- 计算射线穿过中心节点下方说明框时的出射比例 ---
 * @param node 中心节点
 * @param dx 射线 X 方向分量
 * @param dy 射线 Y 方向分量
 * @returns 出射比例；不穿过说明框时返回 0
 */
function getCaptionExit(node, dx, dy) {
    if (node.height <= 84) {
        return 0;
    }
    const caption = node.captionWidth;
    const width = typeof caption === 'number' && Number.isFinite(caption) && caption > 0
        ? Math.min(node.width, caption)
        : node.width;
    let low = 0;
    let high = Infinity;
    const slabs = [
        [dx, -width / 2 - 6, width / 2 + 6],
        [dy, 44, node.height - hubAnchorY + 6],
    ];
    for (const [delta, min, max] of slabs) {
        if (!delta) {
            if (min > 0 || max < 0) {
                return 0;
            }
            continue;
        }
        const a = min / delta;
        const b = max / delta;
        low = Math.max(low, Math.min(a, b));
        high = Math.min(high, Math.max(a, b));
        if (low > high) {
            return 0;
        }
    }
    return Number.isFinite(high) ? high : 0;
}
