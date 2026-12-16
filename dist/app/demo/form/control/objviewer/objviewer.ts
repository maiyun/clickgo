import * as clickgo from 'clickgo';

interface IDemoNode {
    'id': string;
    'group': string;
    'label': string;
    'description': string;
    'icon': string;
    'status': clickgo.control.TObjviewerStatus;
    'variant': 'card' | 'hub';
    'tags': string[];
}

export default class extends clickgo.form.AbstractForm {

    public fullscreen = false;

    public status = ['All states'];

    public toolbarTrigger = ['selected'];

    public grouped = true;

    public fiveRegions = false;

    public focusDim = true;

    public controls = true;

    public selected = '';

    public hovered = '';

    public contextNotice = '';

    public pulse = true;

    public animation = ['dots'];

    public direction = ['forward'];

    public duration = '3';

    public dotCount = '3';

    public narrow = false;

    public deviceAdded = false;

    public outage = false;

    public collapsedGroups: Record<string, boolean> = {};

    public nodes: IDemoNode[] = [
        { 'id': 'gateway', 'group': '', 'label': 'Global Gateway', 'description': 'Control plane', 'icon': 'cpu', 'status': 'online', 'variant': 'hub', 'tags': [] },
        { 'id': 'ap-api', 'group': 'region:ap', 'label': 'AP API 01', 'description': '10.10.1.12 · Tokyo', 'icon': '', 'status': 'online', 'variant': 'card', 'tags': ['edge', 'api'] },
        { 'id': 'ap-db', 'group': 'region:ap', 'label': 'AP Primary DB', 'description': '10.10.1.24 · PostgreSQL', 'icon': '', 'status': 'online', 'variant': 'card', 'tags': ['pgsql'] },
        { 'id': 'ap-cache', 'group': 'region:ap', 'label': 'AP Redis', 'description': '10.10.1.31 · Cluster', 'icon': '', 'status': 'online', 'variant': 'card', 'tags': ['redis'] },
        { 'id': 'eu-storage', 'group': 'region:eu', 'label': 'EU Storage', 'description': '10.20.4.18 · 82% capacity', 'icon': '', 'status': 'warning', 'variant': 'card', 'tags': ['s3', 'warn'] },
        { 'id': 'eu-worker', 'group': 'region:eu', 'label': 'EU Worker', 'description': '10.20.4.29 · Queue runner', 'icon': '', 'status': 'offline', 'variant': 'card', 'tags': ['worker'] },
        { 'id': 'us-edge', 'group': 'region:us', 'label': 'US Edge', 'description': '10.30.2.10 · Oregon', 'icon': '', 'status': 'online', 'variant': 'card', 'tags': ['edge'] },
        { 'id': 'us-replica', 'group': 'region:us', 'label': 'US Replica DB', 'description': '10.30.2.21 · Read replica', 'icon': '', 'status': 'online', 'variant': 'card', 'tags': ['pgsql'] }
    ];

    public extraNodes: IDemoNode[] = [
        { 'id': 'sg-proxy', 'group': 'region:sg', 'label': 'SG Proxy 01', 'description': '10.40.1.10 · Singapore', 'icon': '', 'status': 'online', 'variant': 'card', 'tags': ['proxy'] },
        { 'id': 'sg-db', 'group': 'region:sg', 'label': 'SG Analytics', 'description': '10.40.1.18 · ClickHouse', 'icon': '', 'status': 'online', 'variant': 'card', 'tags': ['olap'] },
        { 'id': 'hk-gateway', 'group': 'region:hk', 'label': 'HK Relay', 'description': '10.50.3.14 · Hong Kong', 'icon': '', 'status': 'online', 'variant': 'card', 'tags': ['relay'] }
    ];

    /** --- 根据筛选生成真实挂载节点，连接和分区按 ID 自动匹配 --- */
    public get visibleNodes(): IDemoNode[] {
        const nodes = this.fiveRegions ? [...this.nodes, ...this.extraNodes] : [...this.nodes];
        if (this.deviceAdded) {
            nodes.push({
                'id': 'device', 'group': 'region:us', 'label': 'US Branch Node',
                'description': '10.30.2.45 · Newly connected', 'icon': 'surveillance',
                'status': 'online', 'variant': 'card', 'tags': ['new']
            });
        }
        const visible = nodes.filter((node) => node.id === 'gateway' || this.status[0] === 'All states' || node.status === this.status[0].toLowerCase());
        if (!this.deviceAdded && visible.some((node) => node.id === 'us-edge')) {
            visible.push({
                'id': 'device', 'group': this.grouped ? 'region:us' : '', 'label': 'Add node',
                'description': '', 'icon': 'plus', 'status': 'default', 'variant': 'hub', 'tags': []
            });
        }
        return visible;
    }

    /** --- 分区定义：启用分组时按区域自动统计健康状态并支持折叠 --- */
    public get groups(): clickgo.control.IObjviewerGroup[] {
        if (!this.grouped) {
            return [];
        }
        const defs = [
            { 'id': 'region:ap', 'label': 'Asia Pacific', 'columns': 2 },
            { 'id': 'region:eu', 'label': 'Europe', 'columns': 2 },
            { 'id': 'region:us', 'label': 'US West', 'columns': 2 },
            { 'id': 'region:sg', 'label': 'Singapore', 'columns': 2 },
            { 'id': 'region:hk', 'label': 'Hong Kong', 'columns': 1 }
        ];
        const result: clickgo.control.IObjviewerGroup[] = [];
        for (const def of defs) {
            const members = this.visibleNodes.filter((node) => node.group === def.id);
            if (!members.length) {
                continue;
            }
            const warnings = members.filter((node) => node.status === 'warning').length;
            const offline = members.filter((node) => node.status === 'offline').length;
            let status: clickgo.control.TObjviewerStatus = 'online';
            let statusLabel = 'All healthy';
            if (warnings > 0) {
                status = 'warning';
                statusLabel = `${warnings} warning`;
            }
            else if (offline === members.length) {
                status = 'offline';
                statusLabel = 'Offline';
            }
            else if (offline > 0) {
                status = 'warning';
                statusLabel = `${offline} offline`;
            }
            result.push({
                'id': def.id,
                'label': def.label,
                'description': `${members.length} nodes`,
                'status': status,
                'statusLabel': statusLabel,
                'columns': def.columns,
                'collapsed': Boolean(this.collapsedGroups[def.id])
            });
        }
        return result;
    }

    /** --- 连接描述网关到分区（或节点）的关系及跨区同步链路 --- */
    public get edges(): clickgo.control.IObjviewerEdge[] {
        const anim = this.animation[0] as clickgo.control.IObjviewerEdge['animation'];
        const dir = this.direction[0] as clickgo.control.IObjviewerEdge['direction'];
        const duration = Number(this.duration) || 3;
        const dotCount = Number(this.dotCount) || 3;
        const result: clickgo.control.IObjviewerEdge[] = [];
        if (this.grouped) {
            for (const group of this.groups) {
                result.push({
                    'source': 'gateway',
                    'target': group.id,
                    'status': group.status,
                    'animation': group.status === 'online' ? anim : 'none',
                    'direction': dir,
                    'duration': duration,
                    'dotCount': dotCount
                });
            }
            if (this.visibleNodes.some((n) => n.id === 'ap-db') && this.visibleNodes.some((n) => n.id === 'eu-storage')) {
                result.push({
                    'source': 'ap-db',
                    'target': 'eu-storage',
                    'label': 'Replication',
                    'status': 'online',
                    'animation': anim,
                    'direction': dir,
                    'duration': duration,
                    'dotCount': dotCount
                });
            }
            return result;
        }
        const nodes = this.visibleNodes;
        for (const node of nodes) {
            if (node.id === 'gateway') {
                continue;
            }
            const source = node.id === 'device' ? 'us-edge' : 'gateway';
            if (!nodes.some((item) => item.id === source)) {
                continue;
            }
            result.push({
                'source': source,
                'target': node.id,
                'status': node.status,
                'animation': node.status === 'online' ? anim : 'none',
                'direction': dir,
                'duration': duration,
                'dotCount': dotCount
            });
        }
        return result;
    }

    /** --- 当前选中对象说明，兼容节点与分区 --- */
    public get selectionText(): string {
        const group = this.groups.find((item) => item.id === this.selected);
        if (group) {
            const label = group.label ?? group.id;
            const desc = group.description ? ` · ${group.description}` : '';
            const status = group.statusLabel ?? group.status ?? '';
            return `Group: ${label}${desc}${status ? ` (${status})` : ''}`;
        }
        const node = this.visibleNodes.find((item) => item.id === this.selected);
        if (!node) {
            return 'Select a region group or node to inspect and open its floating toolbar.';
        }
        return `Node: ${node.label}${node.description ? ` · ${node.description}` : ''}`;
    }

    /**
     * --- 处理节点或分区选中；激活加号节点时原位转为正式节点 ---
     * @param event 用户激活的节点或分区
     * @returns 处理完成
     */
    public onSelect(event: clickgo.control.IObjviewerSelectEvent): void {
        if (event.detail.kind === 'node' && event.detail.nodeId === 'device' && !this.deviceAdded) {
            this.deviceAdded = true;
        }
    }

    /**
     * --- 监听指针移入/移出事件展示实时悬停目标 ---
     * @param event 悬停事件
     * @returns 更新完成
     */
    public onHover(event: clickgo.control.IObjviewerHoverEvent): void {
        if (!event.detail.nodeId) {
            this.hovered = '';
            return;
        }
        this.hovered = `Hovering ${event.detail.kind}: ${event.detail.label}`;
    }

    /**
     * --- 监听右键菜单事件，演示自定义上下文反馈 ---
     * @param event 右键事件
     * @returns 处理完成
     */
    public onContextMenu(event: clickgo.control.IObjviewerContextMenuEvent): void {
        event.detail.event.preventDefault();
        this.contextNotice = `Context menu on ${event.detail.kind}: ${event.detail.label}`;
    }

    /**
     * --- 切换指定分区的折叠/展开状态 ---
     * @param id 分区 ID
     * @returns 切换完成
     */
    public toggleCollapse(id: string): void {
        this.collapsedGroups = {
            ...this.collapsedGroups,
            [id]: !this.collapsedGroups[id]
        };
    }

    /**
     * --- 通过公开 focusNode() 方法将画布居中定位到指定节点或分区 ---
     * @param id 目标 ID
     * @returns 定位完成
     */
    public focusTarget(id: string): void {
        this.selected = id;
        this.refs.viewer?.focusNode(id);
    }

    /**
     * --- 切换单个节点在线/警告状态，用于演示浮层快捷操作 ---
     * @param id 节点 ID
     * @returns 状态切换完成
     */
    public cycleNodeStatus(id: string): void {
        const node = this.nodes.find((item) => item.id === id) ?? this.extraNodes.find((item) => item.id === id);
        if (!node) {
            return;
        }
        node.status = node.status === 'online' ? 'warning' : (node.status === 'warning' ? 'offline' : 'online');
    }

    /**
     * --- 演示全局状态更新，节点 ID 和当前视图保持稳定 ---
     * @returns 更新完成
     */
    public changeStatus(): void {
        this.outage = !this.outage;
        this.nodes[1].status = this.outage ? 'offline' : 'online';
    }

    /**
     * --- 独立入口可以无边框展示；Demo 内仍为普通窗口 ---
     * @param data 窗口展示方式，主题沿用系统设置
     * @returns 初始化完成
     */
    public onMounted(data: { 'fullscreen'?: boolean; }): void {
        this.fullscreen = data.fullscreen ?? false;
    }

}
