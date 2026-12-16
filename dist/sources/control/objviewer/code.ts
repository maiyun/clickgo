import * as clickgo from 'clickgo';
import type Item from '../objviewer-item/code';
import { arrange, type IEdge, type IGroup, type INode, type IScene } from './lib/layout';

/** --- 悬浮工具条的投影位置与目标上下文 --- */
interface IToolbarState {
    'id': string;
    'kind': 'node' | 'group';
    'label': string;
    'status': clickgo.control.TObjviewerStatus;
    'group': string;
    'x': number;
    'y': number;
    'placement': 'top' | 'bottom';
}

export default class extends clickgo.control.AbstractControl {

    public emits = { 'update:modelValue': null, 'select': null, 'hover': null, 'contextmenu': null };

    public props: {
        'edges': clickgo.control.IObjviewerEdge[];
        'groups': clickgo.control.IObjviewerGroup[];
        'root': string;
        'gap': number | string;
        'bg': 'none' | 'dot' | 'grid';
        'modelValue': string;
        'toolbarTrigger': 'selected' | 'hover' | 'none';
        'focusDim': boolean | string;
        'controls': boolean | string;
        'disabled': boolean | string;
        'label': string;
    } = {
            'edges': [], 'groups': [], 'root': '', 'gap': 48, 'bg': 'none',
            'modelValue': '', 'toolbarTrigger': 'selected', 'focusDim': true, 'controls': true, 'disabled': false, 'label': ''
        };

    /** --- 所有节点、分区及连接共用的内容坐标 --- */
    public scene: IScene = { 'nodes': [], 'groups': [], 'edges': [], 'width': 0, 'height': 0 };

    public selected = '';

    public hoveredId = '';

    public toolbarId = '';

    public width = 0;

    public height = 0;

    public viewZoom = 1;

    public viewX = 0;

    public viewY = 0;

    /** --- 下一轮 DOM 稳定后统一测量，子项实例与定时器不参与响应式深克隆 --- */
    public access = {
        'items': null as Map<HTMLElement, Item> | null,
        'resize': null as (() => void) | null,
        'enterTimer': null as ReturnType<typeof setTimeout> | null,
        'leaveTimer': null as ReturnType<typeof setTimeout> | null,
        'canvasPointer': null as { 'id': number; 'x': number; 'y': number; 'moved': boolean; } | null,
        'toolbarHovered': false,
        'groupSpace': '',
        'pending': false, 'alive': true, 'signature': ''
    };

    /** --- 窄容器使用纵排节点，避免只缩小整张图导致文字无法识别 --- */
    public get compact(): boolean {
        return this.width > 0 && this.width < 600;
    }

    /** --- 选中聚焦模式下保持高亮的节点与分区 ID 集合，空值表示全量常亮 --- */
    public get activeIds(): Set<string> | null {
        if (!this.propBoolean('focusDim') || !this.selected) {
            return null;
        }
        const selected = this.selected;
        const active = new Set<string>([selected]);
        const nodeGroup = new Map<string, string>();
        for (const node of this.scene.nodes) {
            if (node.group) {
                nodeGroup.set(node.id, node.group);
            }
        }
        const selectedGroup = this.scene.groups.find((group) => group.id === selected);
        const memberSet = new Set<string>(selectedGroup ? selectedGroup.nodeIds : []);
        if (selectedGroup) {
            for (const memberId of selectedGroup.nodeIds) {
                active.add(memberId);
            }
        }
        else {
            const owner = nodeGroup.get(selected);
            if (owner) {
                active.add(owner);
            }
        }
        for (const edge of this.scene.edges) {
            const hitSource = edge.resolvedSource === selected || edge.source === selected ||
                memberSet.has(edge.source);
            const hitTarget = edge.resolvedTarget === selected || edge.target === selected ||
                memberSet.has(edge.target);
            if (!hitSource && !hitTarget) {
                continue;
            }
            for (const endId of [edge.source, edge.target, edge.resolvedSource, edge.resolvedTarget]) {
                active.add(endId);
                const owner = nodeGroup.get(endId);
                if (owner) {
                    active.add(owner);
                }
            }
        }
        return active;
    }

    /** --- 计算悬浮工具条在视口坐标系中的投影位置（不随画布缩放变形） --- */
    public get toolbarState(): IToolbarState | null {
        const trigger = this.props.toolbarTrigger;
        if (trigger === 'none' || this.propBoolean('disabled') || !this.slots['toolbar']) {
            return null;
        }
        let targetId = '';
        if (trigger === 'selected') {
            targetId = this.selected;
        }
        else if (trigger === 'hover') {
            targetId = this.toolbarId;
        }
        if (!targetId) {
            return null;
        }
        const target = this.resolveTargetBox(targetId);
        if (!target) {
            return null;
        }
        const viewW = this.width;
        const viewH = this.height;
        if (!viewW || !viewH) {
            return null;
        }
        const leftEdge = target.x * this.viewZoom + this.viewX;
        const rightEdge = (target.x + target.width) * this.viewZoom + this.viewX;
        const topEdge = target.y * this.viewZoom + this.viewY;
        const bottomEdge = (target.y + target.height) * this.viewZoom + this.viewY;
        if (rightEdge < 0 || leftEdge > viewW || bottomEdge < 0 || topEdge > viewH) {
            return null;
        }
        const anchorX = (target.x + target.width / 2) * this.viewZoom + this.viewX;
        const placement: 'top' | 'bottom' = topEdge < 56 ? 'bottom' : 'top';
        const y = placement === 'top'
            ? Math.max(8, topEdge - 10)
            : Math.min(viewH - 8, bottomEdge + 10);
        const x = Math.max(16, Math.min(Math.max(16, viewW - 16), anchorX));
        return {
            'id': target.id,
            'kind': target.kind,
            'label': target.label,
            'status': target.status,
            'group': target.group,
            'x': x,
            'y': y,
            'placement': placement,
        };
    }

    public localeData = {
        'en': { 'fit': 'Fit view', 'in': 'Zoom in', 'out': 'Zoom out', 'empty': 'No nodes', 'online': 'Online', 'warning': 'Warning', 'offline': 'Offline' },
        'sc': { 'fit': '完整显示', 'in': '放大', 'out': '缩小', 'empty': '暂无节点', 'online': '在线', 'warning': '警告', 'offline': '离线' },
        'tc': { 'fit': '完整顯示', 'in': '放大', 'out': '縮小', 'empty': '暫無節點', 'online': '線上', 'warning': '警告', 'offline': '離線' },
        'ja': { 'fit': '全体を表示', 'in': '拡大', 'out': '縮小', 'empty': 'ノードがありません', 'online': 'オンライン', 'warning': '警告', 'offline': 'オフライン' },
        'ko': { 'fit': '전체 보기', 'in': '확대', 'out': '축소', 'empty': '노드 없음', 'online': '온라인', 'warning': '경고', 'offline': '오프라인' },
        'th': { 'fit': 'แสดงทั้งหมด', 'in': 'ขยาย', 'out': 'ย่อ', 'empty': 'ไม่มีโหนด', 'online': 'ออนไลน์', 'warning': 'คำเตือน', 'offline': 'ออฟไลน์' },
        'vi': { 'fit': 'Hiện toàn bộ', 'in': 'Phóng to', 'out': 'Thu nhỏ', 'empty': 'Không có nút', 'online': 'Trực tuyến', 'warning': 'Cảnh báo', 'offline': 'Ngoại tuyến' },
        'ar': { 'fit': 'عرض الكل', 'in': 'تكبير', 'out': 'تصغير', 'empty': 'لا توجد عقد', 'online': 'متصل', 'warning': 'تحذير', 'offline': 'غير متصل' },
        'id': { 'fit': 'Tampilkan semua', 'in': 'Perbesar', 'out': 'Perkecil', 'empty': 'Tidak ada simpul', 'online': 'Daring', 'warning': 'Peringatan', 'offline': 'Luring' },
        'es': { 'fit': 'Ajustar vista', 'in': 'Acercar', 'out': 'Alejar', 'empty': 'Sin nodos', 'online': 'En línea', 'warning': 'Advertencia', 'offline': 'Desconectado' },
        'de': { 'fit': 'Alles anzeigen', 'in': 'Vergrößern', 'out': 'Verkleinern', 'empty': 'Keine Knoten', 'online': 'Online', 'warning': 'Warnung', 'offline': 'Offline' },
        'fr': { 'fit': 'Tout afficher', 'in': 'Agrandir', 'out': 'Réduire', 'empty': 'Aucun nœud', 'online': 'En ligne', 'warning': 'Avertissement', 'offline': 'Hors ligne' },
        'pt': { 'fit': 'Ajustar vista', 'in': 'Ampliar', 'out': 'Reduzir', 'empty': 'Sem nós', 'online': 'Online', 'warning': 'Aviso', 'offline': 'Offline' },
        'ru': { 'fit': 'Показать всё', 'in': 'Увеличить', 'out': 'Уменьшить', 'empty': 'Нет узлов', 'online': 'В сети', 'warning': 'Предупреждение', 'offline': 'Не в сети' },
        'it': { 'fit': 'Mostra tutto', 'in': 'Ingrandisci', 'out': 'Riduci', 'empty': 'Nessun nodo', 'online': 'Online', 'warning': 'Avviso', 'offline': 'Offline' },
        'tr': { 'fit': 'Tümünü göster', 'in': 'Yakınlaştır', 'out': 'Uzaklaştır', 'empty': 'Düğüm yok', 'online': 'Çevrimiçi', 'warning': 'Uyarı', 'offline': 'Çevrimdışı' }
    };

    /**
     * --- 注册稳定 ID 节点 ---
     * @param item 已挂载节点
     * @returns 注册完成
     */
    public register(item: Item): void {
        this.access.items?.set(item.element, item);
        this.schedule();
    }

    /**
     * --- 注销节点，下一轮同步移除悬空连接 ---
     * @param item 待卸载节点
     * @returns 注销完成
     */
    public unregister(item: Item): void {
        this.access.items?.delete(item.element);
        this.schedule();
    }

    /**
     * --- 合并同一轮增删、改名和尺寸通知 ---
     * @returns 测量已排入下一轮 DOM 更新
     */
    public schedule(): void {
        if (this.access.pending || !this.access.alive) {
            return;
        }
        this.access.pending = true;
        this.nextTick().then(() => {
            this.access.pending = false;
            if (this.access.alive) {
                this.refresh();
            }
        }).catch(() => {});
    }

    /**
     * --- 按直属节点顺序与分区定义计算场景；相同几何和状态不反复更新 ---
     * @returns 布局更新完成
     */
    public refresh(): void {
        if (!this.refs.nodes || !this.access.items) {
            return;
        }
        const nodes: INode[] = [];
        const items: Item[] = [];
        const ids = new Set<string>();
        for (const element of this.refs.nodes.children) {
            const item = this.access.items.get(element as HTMLElement);
            if (!item) {
                continue;
            }
            const id = item.props.nodeId.trim();
            if (!id || ids.has(id)) {
                item.placed = false;
                continue;
            }
            ids.add(id);
            items.push(item);
            nodes.push({
                'id': id, 'width': item.element.offsetWidth, 'height': item.getNaturalHeight(),
                'x': 0, 'y': 0, 'hub': item.props.variant === 'hub',
                'group': typeof item.props.group === 'string' ? item.props.group.trim() : ''
            });
        }
        const scene = arrange(nodes, this.props.edges, this.compact, this.props.root, this.propNumber('gap'), this.props.groups);
        const signature = JSON.stringify(scene);
        if (signature !== this.access.signature) {
            this.access.signature = signature;
            this.scene = scene;
        }
        const validIds = new Set<string>();
        for (const [index, node] of scene.nodes.entries()) {
            const item = items[index];
            if (node.hidden) {
                item.rowHeight = 0;
                item.placed = false;
                continue;
            }
            item.left = node.x;
            item.top = node.y;
            item.rowHeight = node.rowHeight ?? 0;
            item.placed = true;
            validIds.add(node.id);
        }
        for (const group of scene.groups) {
            validIds.add(group.id);
        }
        if (this.selected && !validIds.has(this.selected)) {
            this.selected = '';
            this.emit('update:modelValue', '');
        }
        if (this.toolbarId && !validIds.has(this.toolbarId)) {
            this.toolbarId = '';
        }
        if (this.hoveredId && !validIds.has(this.hoveredId)) {
            this.hoveredId = '';
            this.emit('hover', { 'detail': { 'nodeId': '', 'label': '', 'kind': '' } });
        }
        this._syncViewState();
    }

    /**
     * --- 判断指定节点或分区是否处于聚焦弱化状态 ---
     * @param id 节点或分区 ID
     * @returns 非关联项返回 true
     */
    public isDimmed(id: string): boolean {
        return Boolean(this.activeIds && !this.activeIds.has(id));
    }

    /**
     * --- 判断指定连线是否与当前选中对象直接关联 ---
     * @param edge 已绘制连线
     * @returns 关联时返回 true
     */
    public isEdgeEmphasis(edge: IEdge): boolean {
        if (!this.selected) {
            return false;
        }
        if (edge.source === this.selected || edge.target === this.selected ||
            edge.resolvedSource === this.selected || edge.resolvedTarget === this.selected) {
            return true;
        }
        const selectedGroup = this.scene.groups.find((group) => group.id === this.selected);
        if (!selectedGroup) {
            return false;
        }
        return selectedGroup.nodeIds.includes(edge.source) || selectedGroup.nodeIds.includes(edge.target);
    }

    /**
     * --- 判断指定连线是否处于聚焦弱化状态 ---
     * @param edge 已绘制连线
     * @returns 聚焦开启且不关联时返回 true
     */
    public isEdgeDimmed(edge: IEdge): boolean {
        return Boolean(this.activeIds && !this.isEdgeEmphasis(edge));
    }

    /**
     * --- 将分区状态映射到 Circle 语义色 ---
     * @param status 分区语义状态
     * @returns Circle 控件类型名
     */
    public groupStatusType(status: clickgo.control.TObjviewerStatus): string {
        if (status === 'online') {
            return 'primary';
        }
        if (status === 'warning') {
            return 'warning';
        }
        return 'default';
    }

    /**
     * --- 获取分区头部右侧状态文案 ---
     * @param group 已计算的分区
     * @returns 状态显示文案，无内容返回空串
     */
    public groupStatusText(group: IGroup): string {
        if (group.statusLabel) {
            return group.statusLabel;
        }
        if (group.status === 'online' || group.status === 'warning' || group.status === 'offline') {
            return this.l(group.status);
        }
        return '';
    }

    /**
     * --- 选择节点，只通知应用，不执行业务跳转 ---
     * @param item 用户激活的节点
     * @returns 选择完成，重复选择和禁用节点不通知
     */
    public select(item: Item): void {
        const id = item.props.nodeId.trim();
        if (this.propBoolean('disabled') || item.propBoolean('disabled') || !item.placed) {
            return;
        }
        if (this.props.toolbarTrigger === 'hover') {
            this._clearHoverTimers();
            this.toolbarId = id;
        }
        if (this.selected === id) {
            return;
        }
        this.selected = id;
        this.emit('update:modelValue', id);
        const event: clickgo.control.IObjviewerSelectEvent = {
            'detail': { 'nodeId': id, 'label': item.props.label || id, 'kind': 'node' }
        };
        this.emit('select', event);
    }

    /**
     * --- 选择分区容器，与节点共用 modelValue 和 select 事件 ---
     * @param group 用户激活的分区
     * @returns 选择完成
     */
    public selectGroup(group: IGroup): void {
        if (this.propBoolean('disabled') || group.disabled) {
            return;
        }
        if (this.props.toolbarTrigger === 'hover') {
            this._clearHoverTimers();
            this.toolbarId = group.id;
        }
        if (this.selected === group.id) {
            return;
        }
        this.selected = group.id;
        this.emit('update:modelValue', group.id);
        const event: clickgo.control.IObjviewerSelectEvent = {
            'detail': { 'nodeId': group.id, 'label': group.label, 'kind': 'group' }
        };
        this.emit('select', event);
    }

    /**
     * --- 清空当前选中状态并收起悬浮工具条 ---
     * @returns 清空完成
     */
    public clearSelection(): void {
        if (this.propBoolean('disabled')) {
            return;
        }
        this._clearHoverTimers();
        this.toolbarId = '';
        if (!this.selected) {
            return;
        }
        this.selected = '';
        this.emit('update:modelValue', '');
    }

    /**
     * --- 在画布空白处按下时记录起点，用于区分轻点取消与拖拽平移 ---
     * @param event 指针按下事件
     * @returns 记录完成
     */
    public onCanvasDown(event: PointerEvent): void {
        this.access.canvasPointer = null;
        if (this.propBoolean('disabled') || event.button !== 0 ||
            (typeof event.isPrimary === 'boolean' && !event.isPrimary)) {
            return;
        }
        const target = event.target as Element | null;
        if (target?.closest('[data-cg-target]')) {
            return;
        }
        this.access.canvasPointer = {
            'id': event.pointerId ?? 0,
            'x': event.clientX,
            'y': event.clientY,
            'moved': false
        };
    }

    /**
     * --- 在画布空白处轻点（未拖动且位移不超过阈值）时取消当前选中 ---
     * @param event 指针抬起事件
     * @returns 处理完成
     */
    public onCanvasUp(event: PointerEvent): void {
        const start = this.access.canvasPointer;
        this.access.canvasPointer = null;
        if (!start || start.moved || (event.pointerId ?? 0) !== start.id) {
            return;
        }
        if (Math.hypot(event.clientX - start.x, event.clientY - start.y) > 5) {
            return;
        }
        const target = event.target as Element | null;
        if (target?.closest('[data-cg-target]')) {
            return;
        }
        if (this.selected || this.toolbarId) {
            this.clearSelection();
        }
    }

    /** --- 指针中断时取消空白点击判定 --- */
    public onCanvasCancel(): void {
        this.access.canvasPointer = null;
    }

    /**
     * --- 分区标题栏按下时阻止触发画布拖拽并维护焦点 ---
     * @param event 指针事件
     * @returns 处理完成
     */
    public groupDown(event: PointerEvent): void {
        event.stopPropagation();
        clickgo.form.doFocusAndPopEvent(event).catch(() => {});
    }

    /**
     * --- 分区标题栏键盘激活（回车立即选中，空格抬起选中） ---
     * @param group 目标分区
     * @param event 键盘事件
     * @returns 处理完成
     */
    public groupKeydown(group: IGroup, event: KeyboardEvent): void {
        if (!['Enter', ' '].includes(event.key)) {
            return;
        }
        event.preventDefault();
        event.stopPropagation();
        if (event.repeat || event.isComposing || this.propBoolean('disabled') || group.disabled) {
            return;
        }
        if (event.key === 'Enter') {
            this.selectGroup(group);
        }
        else {
            this.access.groupSpace = group.id;
        }
    }

    /**
     * --- 分区标题栏空格释放时触发选中 ---
     * @param group 目标分区
     * @param event 键盘事件
     * @returns 处理完成
     */
    public groupKeyup(group: IGroup, event: KeyboardEvent): void {
        if (event.key === ' ' && this.access.groupSpace === group.id) {
            event.preventDefault();
            this.access.groupSpace = '';
            this.selectGroup(group);
        }
    }

    /** --- 分区标题栏失焦时清除未提交的空格状态 --- */
    public groupBlur(): void {
        this.access.groupSpace = '';
    }

    /**
     * --- 指针进入节点或分区时发出 hover 事件，并在 hover 模式下延迟弹出工具条 ---
     * @param id 节点或分区 ID
     * @param label 展示名称
     * @param kind 目标类型
     * @returns 处理完成
     */
    public enterTarget(id: string, label: string, kind: 'node' | 'group'): void {
        if (this.propBoolean('disabled')) {
            return;
        }
        this._clearHoverTimers();
        if (this.hoveredId !== id) {
            this.hoveredId = id;
            const event: clickgo.control.IObjviewerHoverEvent = {
                'detail': { 'nodeId': id, 'label': label, 'kind': kind }
            };
            this.emit('hover', event);
        }
        if (this.props.toolbarTrigger === 'hover' && this.slots['toolbar']) {
            if (this.toolbarId) {
                this.toolbarId = id;
            }
            else {
                this.access.enterTimer = setTimeout(() => {
                    this.access.enterTimer = null;
                    if (this.access.alive && this.hoveredId === id) {
                        this.toolbarId = id;
                    }
                }, 100);
            }
        }
    }

    /**
     * --- 指针离开节点或分区时发出离开通知，并保留跨缝延迟便于移入悬浮工具条 ---
     * @param id 离开的节点或分区 ID
     * @param immediate 是否立即关闭（用于节点卸载）
     * @returns 处理完成
     */
    public leaveTarget(id: string, immediate = false): void {
        if (this.hoveredId === id) {
            this.hoveredId = '';
            const event: clickgo.control.IObjviewerHoverEvent = {
                'detail': { 'nodeId': '', 'label': '', 'kind': '' }
            };
            this.emit('hover', event);
        }
        if (this.access.enterTimer) {
            clearTimeout(this.access.enterTimer);
            this.access.enterTimer = null;
        }
        if (this.props.toolbarTrigger !== 'hover') {
            return;
        }
        if (immediate) {
            if (this.toolbarId === id) {
                this.toolbarId = '';
            }
            return;
        }
        if (this.toolbarId === id) {
            this._scheduleToolbarHide();
        }
    }

    /** --- 鼠标移入悬浮工具条时取消关闭计时，防止跨缝闪烁 --- */
    public enterToolbar(): void {
        this.access.toolbarHovered = true;
        if (this.access.leaveTimer) {
            clearTimeout(this.access.leaveTimer);
            this.access.leaveTimer = null;
        }
    }

    /** --- 鼠标移出悬浮工具条时在 hover 模式下延迟收起 --- */
    public leaveToolbar(): void {
        this.access.toolbarHovered = false;
        if (this.props.toolbarTrigger === 'hover' && !this.hoveredId) {
            this._scheduleToolbarHide();
        }
    }

    /**
     * --- 节点或分区右键菜单转发，统一携带位置与目标信息 ---
     * @param id 目标 ID
     * @param label 目标名称
     * @param kind 目标类型
     * @param event 原始鼠标事件
     * @returns 转发完成
     */
    public openContextMenu(id: string, label: string, kind: 'node' | 'group', event: MouseEvent): void {
        if (this.propBoolean('disabled')) {
            return;
        }
        const payload: clickgo.control.IObjviewerContextMenuEvent = {
            'detail': {
                'nodeId': id,
                'label': label,
                'kind': kind,
                'clientX': event.clientX,
                'clientY': event.clientY,
                'event': event
            }
        };
        this.emit('contextmenu', payload);
    }

    /**
     * --- 按下 Escape 时取消当前选中并关闭悬浮工具条 ---
     * @param event 键盘事件
     * @returns 处理完成
     */
    public onKeydown(event: KeyboardEvent): void {
        if (event.key !== 'Escape') {
            return;
        }
        if (this.selected || this.toolbarId) {
            this.clearSelection();
            event.stopPropagation();
        }
    }

    /**
     * --- 同步 panzoom 视口变换，驱动悬浮工具条实时投影，同时标记本次按压已发生平移/缩放 ---
     * @param view panzoom 视口状态
     * @returns 同步完成
     */
    public onViewChange(view: clickgo.control.IPanzoomView): void {
        const changed = view.zoom !== this.viewZoom || view.x !== this.viewX || view.y !== this.viewY;
        if (this.access.canvasPointer && changed) {
            this.access.canvasPointer.moved = true;
        }
        this.viewZoom = view.zoom;
        this.viewX = view.x;
        this.viewY = view.y;
    }

    /**
     * --- 恢复完整显示并随视口尺寸适应 ---
     * @returns 适应完成
     */
    public fit(): void {
        this.refs.view?.zoomFit();
    }

    /**
     * --- 围绕视口中心缩放 ---
     * @param factor 相对比例
     * @returns 缩放完成
     */
    public zoom(factor: number): void {
        if (!this.propBoolean('disabled')) {
            this.refs.view?.zoomTo(this.refs.view.zoomData * factor);
        }
    }

    /**
     * --- 将指定节点或分区居中定位到视口中心，折叠分区内节点回退定位所属分区 ---
     * @param id 目标节点或分区 ID
     * @param zoom 可选绝对缩放比例，未传时按目标尺寸自动选择可读比例
     * @returns 是否找到并完成定位
     */
    public focusNode(id: string, zoom?: number): boolean {
        const key = id.trim();
        if (!key || this.propBoolean('disabled')) {
            return false;
        }
        let target = this.resolveTargetBox(key);
        if (!target) {
            const hidden = this.scene.nodes.find((node) => node.id === key && node.hidden && node.group);
            if (hidden?.group) {
                target = this.resolveTargetBox(hidden.group);
            }
        }
        if (!target || !this.refs.view) {
            return false;
        }
        const view = this.refs.view;
        const vw = view.width > 0 ? view.width : this.width;
        const vh = view.height > 0 ? view.height : this.height;
        if (!vw || !vh) {
            return false;
        }
        const fitScale = Math.min((vw - 96) / Math.max(1, target.width), (vh - 96) / Math.max(1, target.height));
        const rawZoom = typeof zoom === 'number' && Number.isFinite(zoom) && zoom > 0
            ? zoom
            : Math.min(1.1, Math.max(0.5, fitScale));
        const clamped = typeof view.clamp === 'function' ? view.clamp(rawZoom) : rawZoom;
        const x = vw / 2 - (target.x + target.width / 2) * clamped;
        const y = vh / 2 - (target.y + target.height / 2) * clamped;
        if (view.access) {
            view.access.fitted = false;
        }
        if (typeof view.setView === 'function') {
            view.setView(clamped, x, y);
        }
        this.viewZoom = clamped;
        this.viewX = x;
        this.viewY = y;
        return true;
    }

    /**
     * --- 解析目标节点或分区的几何与展示信息 ---
     * @param id 节点或分区 ID
     * @returns 匹配的目标信息，不存在或被隐藏时返回 null
     */
    public resolveTargetBox(id: string): {
        'id': string;
        'kind': 'node' | 'group';
        'label': string;
        'status': clickgo.control.TObjviewerStatus;
        'group': string;
        'x': number;
        'y': number;
        'width': number;
        'height': number;
    } | null {
        const node = this.scene.nodes.find((item) => item.id === id && !item.hidden);
        if (node) {
            const mounted = this._findMountedItem(id);
            const mountedLabel = mounted?.props.label ?? '';
            return {
                'id': node.id,
                'kind': 'node',
                'label': mountedLabel.length > 0 ? mountedLabel : node.id,
                'status': mounted?.props.status ?? 'default',
                'group': node.group ?? '',
                'x': node.x,
                'y': node.y,
                'width': node.width,
                'height': node.height,
            };
        }
        const group = this.scene.groups.find((item) => item.id === id);
        if (group) {
            return {
                'id': group.id,
                'kind': 'group',
                'label': group.label,
                'status': group.status,
                'group': '',
                'x': group.x,
                'y': group.y,
                'width': group.width,
                'height': group.height,
            };
        }
        return null;
    }

    /** --- 延迟关闭悬浮工具条，保留从目标移向工具条的间隙容错 --- */
    private _scheduleToolbarHide(): void {
        if (this.access.leaveTimer) {
            clearTimeout(this.access.leaveTimer);
        }
        this.access.leaveTimer = setTimeout(() => {
            this.access.leaveTimer = null;
            if (this.access.alive && !this.access.toolbarHovered && !this.hoveredId) {
                this.toolbarId = '';
            }
        }, 180);
    }

    /** --- 清理待执行的悬停进入/离开定时器 --- */
    private _clearHoverTimers(): void {
        if (this.access.enterTimer) {
            clearTimeout(this.access.enterTimer);
            this.access.enterTimer = null;
        }
        if (this.access.leaveTimer) {
            clearTimeout(this.access.leaveTimer);
            this.access.leaveTimer = null;
        }
    }

    /** --- 按 ID 查找当前已挂载的子节点实例 --- */
    private _findMountedItem(id: string): Item | null {
        if (!this.access.items) {
            return null;
        }
        for (const item of this.access.items.values()) {
            if (item.props.nodeId.trim() === id) {
                return item;
            }
        }
        return null;
    }

    /** --- 从 panzoom 同步当前视口变换参数 --- */
    private _syncViewState(): void {
        const view = this.refs.view;
        if (!view) {
            return;
        }
        if (typeof view.zoomData === 'number' && Number.isFinite(view.zoomData)) {
            this.viewZoom = view.zoomData;
        }
        if (typeof view.xData === 'number' && Number.isFinite(view.xData)) {
            this.viewX = view.xData;
        }
        if (typeof view.yData === 'number' && Number.isFinite(view.yData)) {
            this.viewY = view.yData;
        }
    }

    /** --- 初始化子项注册表 --- */
    public onCreated(): void {
        this.access.items = new Map();
    }

    /** --- 监听声明式拓扑、分区与选择输入 --- */
    public onMounted(): void {
        this.selected = this.props.modelValue;
        this.access.resize = () => {
            this.width = this.element.clientWidth;
            this.height = this.element.clientHeight;
            this.schedule();
        };
        clickgo.dom.watchSizeMulti(this, this.element, this.access.resize, true);
        this.watch('modelValue', () => {
            this.selected = this.props.modelValue;
        });
        this.watch(() => [
            this.props.edges, this.props.groups, this.props.root, this.props.gap
        ], () => { this.schedule(); }, { 'deep': true });
        this.watch('toolbarTrigger', () => {
            this._clearHoverTimers();
            this.toolbarId = '';
        });
        this.schedule();
    }

    /** --- 插槽重排后同步节点顺序 --- */
    public onUpdated(): void {
        this.schedule();
    }

    /** --- 阻止待处理测量继续运行，清理定时器并释放节点引用 --- */
    public onBeforeUnmount(): void {
        this.access.alive = false;
        this._clearHoverTimers();
        if (this.access.resize) {
            clickgo.dom.unwatchSizeMulti(this, this.element, this.access.resize);
        }
        this.access.resize = null;
        this.access.items = null;
    }

}
