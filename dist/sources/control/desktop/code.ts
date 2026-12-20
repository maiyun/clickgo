import * as clickgo from 'clickgo';
import { copyPositions, getDragPositions, resolveLayout, samePositions, sameValues, type ILayoutOptions }
    from './lib/layout';

export default class extends clickgo.control.AbstractControl {

    public emits = {
        'update:modelValue': null,
        'update:positions': null,
        'select': null,
        'open': null,
        'layout': null,
        'overflow': null,
        'drop': null
    };

    public props: {
        'data': clickgo.control.IDesktopItem[];
        'modelValue': string[];
        'positions': clickgo.control.TDesktopPositions;
        'disabled': boolean | string;
        'plain': boolean | string;
        'keepActive': boolean | string;
        'background': string;
        'backgroundSize': string;
        'backgroundRepeat': string;
        'backgroundPosition': string;
        'textShadow': boolean | string;
        'multi': boolean | string;
        'ctrl': boolean | string;
        'selection': boolean | string;
        'draggable': boolean | string;
        'autoArrange': boolean | string;
        'snap': boolean | string;
        'direction': 'column' | 'row';
        'size': number | string;
        'cellWidth': number | string;
        'cellHeight': number | string;
        'gap': number | string;
        'padding': number | string;
        'badgePosition': clickgo.control.TIconBadgePosition;
    } = {
            'data': [], 'modelValue': [], 'positions': {},
            'disabled': false, 'plain': false, 'keepActive': false, 'multi': true, 'ctrl': true, 'selection': true,
            'background': '', 'backgroundSize': '', 'backgroundRepeat': '', 'backgroundPosition': '',
            'textShadow': false,
            'draggable': true, 'autoArrange': false, 'snap': true, 'direction': 'column',
            'size': 48, 'cellWidth': 96, 'cellHeight': 96, 'gap': 8, 'padding': 8,
            'badgePosition': 'bottom-start'
        };

    /** --- 独立背景参数覆盖简写；未设置的参数不重置已有 CSS 背景规则 --- */
    public get backgroundStyle(): Record<string, string> {
        return {
            ...(this.props.background ? { 'background': this.props.background } : {}),
            ...(this.props.backgroundSize ? { 'background-size': this.props.backgroundSize } : {}),
            ...(this.props.backgroundRepeat ? { 'background-repeat': this.props.backgroundRepeat } : {}),
            ...(this.props.backgroundPosition ? { 'background-position': this.props.backgroundPosition } : {})
        };
    }

    /** --- 测量后的可用尺寸 --- */
    public width = 0;

    public height = 0;

    /** --- 当前选择和布局；不直接修改 props --- */
    public valueData: string[] = [];

    public positionsData: clickgo.control.TDesktopPositions = {};

    public visible: string[] = [];

    public overflowData: string[] = [];

    public more: clickgo.control.IDesktopPosition | null = null;

    /** --- 当前键盘锚点、范围选择锚点和菜单目标 --- */
    public active = '';

    public anchor = '';

    public contextId = '';

    public contextPosition: clickgo.control.IDesktopPosition = { 'x': 0, 'y': 0 };

    public uid = '';

    public dragging = false;

    /** --- 仅用于显示落点预览，不回写位置或触发布局事件 --- */
    public dropPositions: clickgo.control.TDesktopPositions = {};

    public selectionArea: { 'x': number; 'y': number; 'width': number; 'height': number; } | null = null;

    /** --- 每个实例自己的会话、监听函数和点击记录 --- */
    public access: {
        'positions': clickgo.control.TDesktopPositions;
        'stop': (() => void) | null;
        'resize': (() => void) | null;
        'alive': boolean;
        'click': { 'id': string; 'time': number; } | null;
        'pointMetrics': {
            'left': number;
            'top': number;
            'scaleX': number;
            'scaleY': number;
            'clientLeft': number;
            'clientTop': number;
        } | null;
    } = { 'positions': {}, 'stop': null, 'resize': null, 'alive': false, 'click': null, 'pointMetrics': null };

    /** --- 唯一且非空的图标 ID；重复 ID 只保留第一项 --- */
    public get items(): clickgo.control.IDesktopItem[] {
        const ids = new Set<string>();
        return this.props.data.filter(item => {
            if (!item || (typeof item.id !== 'string') || !item.id || ids.has(item.id)) {
                return false;
            }
            ids.add(item.id);
            return true;
        });
    }

    /** --- ID 到数据的映射支持任意字符串 ID --- */
    public get itemMap(): Record<string, clickgo.control.IDesktopItem> {
        return Object.fromEntries(this.items.map(item => [item.id, item]));
    }

    /** --- 本轮使用的尺寸，非法数值恢复默认值 --- */
    public get metrics(): ILayoutOptions {
        const number = (name: 'cellWidth' | 'cellHeight' | 'gap' | 'padding', fallback: number, min: number): number => {
            const value = this.propNumber(name);
            return Number.isFinite(value) ? Math.max(min, value) : fallback;
        };
        return {
            'width': this.width, 'height': this.height,
            'cellWidth': number('cellWidth', 96, 24), 'cellHeight': number('cellHeight', 96, 40),
            'gap': number('gap', 8, 0), 'padding': number('padding', 8, 0),
            'direction': this.props.direction === 'row' ? 'row' : 'column',
            'snap': this.propBoolean('snap'), 'arrange': this.propBoolean('autoArrange'),
            'rtl': this.localeDirection === 'rtl'
        };
    }

    /** --- 图像限制在单个格子的内容区域内 --- */
    public get iconSize(): number {
        const value = this.propNumber('size');
        return Math.max(1, Math.min(Number.isFinite(value) ? Math.max(1, value) : 48,
            this.metrics.cellWidth - 10, this.metrics.cellHeight - 40));
    }

    /**
     * --- 计算单项角标的有效定位，优先取单项覆盖值，非法或缺失时回退到控件默认与 bottom-start ---
     * @param item 当前图标数据项
     * @returns 合法的逻辑角标定位值
     */
    public getBadgePosition(item?: clickgo.control.IDesktopItem): clickgo.control.TIconBadgePosition {
        const valid: clickgo.control.TIconBadgePosition[] = ['bottom-start', 'bottom-end', 'top-start', 'top-end'];
        if (item?.badgePosition && valid.includes(item.badgePosition)) {
            return item.badgePosition;
        }
        if (valid.includes(this.props.badgePosition)) {
            return this.props.badgePosition;
        }
        return 'bottom-start';
    }

    /** --- 当前未放入区域的图标 --- */
    public get overflowItems(): clickgo.control.IDesktopItem[] {
        return this.overflowData.map(id => this.itemMap[id]);
    }

    /**
     * --- 图标位置和尺寸，用物理坐标维持持久化布局 ---
     * @param id 图标 ID；空字符串表示溢出入口
     * @param positions 显示位置，默认使用当前图标布局
     * @returns 内联几何样式
     */
    public itemStyle(
        id: string, positions: clickgo.control.TDesktopPositions = this.positionsData
    ): Record<string, string> {
        const point = id ? positions[id] : this.more;
        return {
            'left': point ? `${point.x}px` : '0', 'top': point ? `${point.y}px` : '0',
            'width': `${this.metrics.cellWidth}px`, 'height': `${this.metrics.cellHeight}px`
        };
    }

    /** --- 只提供仍存在的右键菜单目标 --- */
    public get contextItem(): clickgo.control.IDesktopItem | undefined {
        return Object.hasOwn(this.itemMap, this.contextId) ? this.itemMap[this.contextId] : undefined;
    }

    /**
     * --- 按 ID 同步选择；只在用户完成选择时通知 select ---
     * @param values 候选 ID
     * @param notify 是否为用户操作
     * @returns 无返回值
     */
    public setValue(values: string[], notify = false): void {
        const valid = new Set(this.items.map(item => item.id));
        const next = [...new Set(values)].filter(id => valid.has(id));
        if (!this.propBoolean('multi')) {
            next.splice(1);
        }
        const changed = !sameValues(next, this.valueData);
        this.valueData = next;
        if (!sameValues(next, this.props.modelValue)) {
            this.emit('update:modelValue', [...next]);
        }
        if (notify && changed) {
            const event: clickgo.control.IDesktopSelectEvent = { 'detail': { 'value': [...next] } };
            this.emit('select', event);
        }
    }

    /**
     * --- 点击或键盘选择，Shift 按数据顺序扩展，Ctrl/Command 切换 ---
     * @param id 图标 ID
     * @param shift 范围选择
     * @param ctrl 增减选择
     * @returns 无返回值
     */
    public select(id: string, shift = false, ctrl = false): void {
        if (!this.visible.includes(id)) {
            return;
        }
        this.active = id;
        const multi = this.propBoolean('multi');
        if (multi && shift && this.visible.includes(this.anchor)) {
            const start = this.visible.indexOf(this.anchor);
            const end = this.visible.indexOf(id);
            this.setValue(this.visible.slice(Math.min(start, end), Math.max(start, end) + 1), true);
            return;
        }
        this.anchor = id;
        this.setValue(multi && ctrl ? (this.valueData.includes(id) ? this.valueData.filter(value => value !== id) :
            [...this.valueData, id]) : [id], true);
    }

    /**
     * --- 更新有限区域布局，保留未显示图标的位置 ---
     * @param reason 变更来源
     * @param priority 本次主动移动的图标
     * @returns 无返回值
     */
    public reflow(reason: clickgo.control.TDesktopLayoutReason, priority: string[] = []): void {
        const ids = this.items.map(item => item.id);
        const valid = new Set(ids);
        const metrics = this.metrics;
        const preferred = copyPositions(ids, this.access.positions);
        const result = this.width && this.height ? resolveLayout(ids,
            reason === 'drag' ? this.positionsData : preferred, {
                ...metrics, 'arrange': this.propBoolean('autoArrange') || (reason === 'arrange')
            }, priority) : {
            'positions': copyPositions(ids, this.positionsData),
            'visible': this.visible.filter(id => valid.has(id)),
            'overflow': this.overflowData.filter(id => valid.has(id)),
            'more': this.more
        };
        const changed = !samePositions(this.positionsData, result.positions) ||
            !sameValues(this.visible, result.visible);
        const overflowChanged = !sameValues(this.overflowData, result.overflow);
        const stepX = metrics.cellWidth + metrics.gap;
        const stepY = metrics.cellHeight + metrics.gap;
        const overlaps = (a: clickgo.control.IDesktopPosition, b: clickgo.control.IDesktopPosition): boolean =>
            (a.x < b.x + stepX) &&
            (a.x + stepX > b.x) &&
            (a.y < b.y + stepY) &&
            (a.y + stepY > b.y);
        if ((reason === 'arrange') || this.propBoolean('autoArrange')) {
            Object.assign(preferred, result.positions);
        }
        else {
            if (reason === 'drag') {
                for (const id of priority) {
                    if (Object.hasOwn(result.positions, id)) {
                        preferred[id] = { ...result.positions[id] };
                    }
                }
            }
            // --- 主动占用旧锚点时只更新让位项，不把其他临时压缩位置保存下来 ---
            const prioritySet = new Set(priority);
            const claimed = priority.flatMap(id => Object.hasOwn(preferred, id) ? [preferred[id]] : []);
            if (claimed.length) {
                for (const id of ids) {
                    if (!prioritySet.has(id) && Object.hasOwn(preferred, id) &&
                        claimed.some(point => overlaps(point, preferred[id]))) {
                        delete preferred[id];
                    }
                }
            }
            // --- 使用空间网格桶替代 O(N²) 全量扫描，兼容对齐与自由坐标 ---
            const buckets = new Map<string, clickgo.control.IDesktopPosition[]>();
            const addBucket = (point: clickgo.control.IDesktopPosition): void => {
                const key = `${Math.floor(point.x / stepX)},${Math.floor(point.y / stepY)}`;
                const list = buckets.get(key);
                if (list) {
                    list.push(point);
                }
                else {
                    buckets.set(key, [point]);
                }
            };
            const hasOverlap = (point: clickgo.control.IDesktopPosition): boolean => {
                const bx = Math.floor(point.x / stepX);
                const by = Math.floor(point.y / stepY);
                for (let dx = -1; dx <= 1; ++dx) {
                    for (let dy = -1; dy <= 1; ++dy) {
                        const list = buckets.get(`${bx + dx},${by + dy}`);
                        if (!list) {
                            continue;
                        }
                        for (const existing of list) {
                            if (overlaps(existing, point)) {
                                return true;
                            }
                        }
                    }
                }
                return false;
            };
            for (const id of Object.keys(preferred)) {
                addBucket(preferred[id]);
            }
            for (const id of result.visible) {
                if (!Object.hasOwn(preferred, id) && !hasOverlap(result.positions[id])) {
                    const placed = { ...result.positions[id] };
                    preferred[id] = placed;
                    addBucket(placed);
                }
            }
        }
        const preferredChanged = !samePositions(this.access.positions, preferred);
        this.access.positions = preferred;
        this.positionsData = result.positions;
        this.visible = result.visible;
        this.overflowData = result.overflow;
        this.more = result.more;
        const visibleSet = new Set(this.visible);
        if (!visibleSet.has(this.active)) {
            const valueSet = new Set(this.valueData);
            this.active = this.visible.find(id => valueSet.has(id)) ?? this.visible[0] ?? '';
        }
        if (!samePositions(this.props.positions, preferred)) {
            this.emit('update:positions', copyPositions(ids, preferred));
        }
        if (overflowChanged) {
            const event: clickgo.control.IDesktopOverflowEvent = { 'detail': { 'value': [...result.overflow] } };
            this.emit('overflow', event);
        }
        if (changed || preferredChanged || overflowChanged || (reason === 'drag') || (reason === 'positions')) {
            const event: clickgo.control.IDesktopLayoutEvent = {
                'detail': {
                    'positions': copyPositions(ids, result.positions),
                    'preferredPositions': copyPositions(ids, preferred),
                    'overflow': [...result.overflow], 'reason': reason
                }
            };
            this.emit('layout', event);
        }
    }

    /**
     * --- 主动整理图标，双向绑定输出整理后的位置 ---
     * @returns 无返回值
     */
    public arrange(): void {
        this.access.stop?.();
        this.reflow('arrange');
    }

    /**
     * --- 请求打开图标，包括溢出入口中的图标 ---
     * @param values 要打开的图标 ID
     * @returns 无返回值
     */
    public open(values: string[]): void {
        if (this.propBoolean('disabled')) {
            return;
        }
        const valid = new Set(this.items.map(item => item.id));
        const value = [...new Set(values)].filter(id => valid.has(id));
        if (value.length) {
            const event: clickgo.control.IDesktopOpenEvent = { 'detail': { 'value': value } };
            this.emit('open', event);
        }
    }

    /**
     * --- 槽内的交互控件自行处理输入 ---
     * @param target 事件目标
     * @returns 是否来自交互子元素
     */
    public isInteractive(target: EventTarget | null): boolean {
        if (!(target instanceof Element)) {
            return false;
        }
        if (target.closest('[data-desktop-more]')) {
            return true;
        }
        const item = target.closest('input,textarea,select,button,a,[contenteditable="true"],[role="button"],[role="textbox"]');
        return !!item && (item !== this.element);
    }

    /**
     * --- 菜单通过框架挂载到所属 Form 的系统弹层 ---
     * @param event 指针、鼠标或键盘事件
     * @param id 图标 ID，空字符串表示空白区
     * @returns 菜单就绪后结束
     */
    public async context(event: PointerEvent | MouseEvent | KeyboardEvent, id = ''): Promise<void> {
        if (!this.access.alive || this.propBoolean('disabled') || this.isInteractive(event.target)) {
            return;
        }
        this.access.stop?.();
        if (id && !this.valueData.includes(id)) {
            this.select(id);
        }
        this.contextId = id;
        if ('clientX' in event) {
            this.contextPosition = this.point(event);
        }
        const name = id ? 'itempop' : 'pop';
        await this.nextTick();
        if (!this.access.alive || (this.contextId !== id) || !this.refs[name]) {
            return;
        }
        const target = id ? [...this.element.querySelectorAll<HTMLElement>('[data-desktop-id]')]
            .find(item => item.dataset.desktopId === id) ?? this.element : this.element;
        clickgo.form.showPop(target, this.refs[name], 'clientX' in event ? { 'x': event.clientX, 'y': event.clientY } : 'v');
    }

    /**
     * --- 只关闭本实例的菜单，包括默认溢出菜单 ---
     * @returns 是否关闭了已打开的菜单
     */
    public hideMenus(): boolean {
        let hidden = false;
        for (const pop of [this.refs.pop, this.refs.itempop, this.refs.moreButton?.refs?.pop]) {
            if (!pop?.hasAttribute('data-cg-level')) {
                continue;
            }
            hidden = true;
            clickgo.form.hidePop(pop);
        }
        return hidden;
    }

    /**
     * --- 菜单内部或其触发器按 Esc 时关闭菜单并恢复桌面焦点 ---
     * @param event 键盘事件
     * @returns 是否已处理
     */
    public popKeydown(event: KeyboardEvent): boolean {
        if ((event.key !== 'Escape') || !this.hideMenus()) {
            return false;
        }
        event.preventDefault();
        event.stopPropagation();
        this.element.focus({ 'preventScroll': true });
        return true;
    }

    /** --- 采集容器位置与缩放比，供拖动与框选会话复用 --- */
    private _capturePointMetrics(): {
        'left': number;
        'top': number;
        'scaleX': number;
        'scaleY': number;
        'clientLeft': number;
        'clientTop': number;
    } {
        const rect = this.element.getBoundingClientRect();
        return {
            'left': rect.left,
            'top': rect.top,
            'scaleX': this.element.offsetWidth / (rect.width || 1),
            'scaleY': this.element.offsetHeight / (rect.height || 1),
            'clientLeft': this.element.clientLeft,
            'clientTop': this.element.clientTop
        };
    }

    /**
     * --- 相对控件内边缘的物理坐标，兼容祖先缩放 ---
     * @param event 当前指针或鼠标
     * @returns 区域内坐标
     */
    public point(event: MouseEvent): clickgo.control.IDesktopPosition {
        const m = this.access.pointMetrics ?? this._capturePointMetrics();
        return {
            'x': (event.clientX - m.left) * m.scaleX - m.clientLeft,
            'y': (event.clientY - m.top) * m.scaleY - m.clientTop
        };
    }

    /**
     * --- 图标使用公共拖拽协议，本桌面空白落点提交位置，其他落点交给业务 ---
     * @param event 起始指针
     * @param id 图标 ID
     * @param selected 按下前是否已选中
     * @param toggle 点击是否切换选择
     * @returns 无返回值
     */
    public dragItem(event: PointerEvent, id: string, selected: boolean, toggle: boolean): void {
        const target = [...this.element.querySelectorAll<HTMLElement>('[data-desktop-id]')]
            .find(item => item.dataset.desktopId === id);
        if (!target) {
            return;
        }
        this.access.pointMetrics = this._capturePointMetrics();
        const start = this.point(event);
        const original = copyPositions(this.visible, this.positionsData);
        const visibleSet = new Set(this.visible);
        const itemMap = this.itemMap;
        const moving = this.valueData.filter(value => visibleSet.has(value) && !itemMap[value].locked);
        const movingSet = new Set(moving);
        const allIds = this.items.map(item => item.id);
        let cancelMenu = (): void => {};
        this.access.stop = clickgo.modules.pointer.drag(event, target, {
            'start': () => {
                cancelMenu();
                this.access.click = null;
                if (!this.propBoolean('draggable') || this.itemMap[id].locked || !moving.length) {
                    return false;
                }
                this.dragging = true;
                const idToIndex = new Map<string, number>();
                for (let i = 0; i < allIds.length; ++i) {
                    idToIndex.set(allIds[i], i);
                }
                const currentMap = this.itemMap;
                clickgo.modules.pointer.setDragData({
                    'rand': this.uid, 'type': 'fs',
                    'list': moving.map(value => ({
                        ...currentMap[value], 'index': idToIndex.get(value) ?? -1,
                        'type': currentMap[value].type ?? 1, 'path': currentMap[value].path ?? ''
                    }))
                });
                // --- 同一拖动组中的文件夹不能成为自己的接收区；无需等待模板刷新 ---
                for (const item of this.element.querySelectorAll<HTMLElement>('[data-desktop-id]')) {
                    if (movingSet.has(item.dataset.desktopId ?? '')) {
                        item.removeAttribute('data-drop');
                    }
                }
            },
            'move': (e) => {
                // --- data-hover 由 Pointer.js 命中检测维护，不另行穿透或搜索落点 ---
                if (this.propBoolean('autoArrange') || !this.element.hasAttribute('data-hover')) {
                    this.dropPositions = {};
                    return;
                }
                const metrics = this.metrics;
                const positions = getDragPositions(moving, original, start, this.point(e), metrics);
                const result = resolveLayout(allIds,
                    { ...this.positionsData, ...positions }, metrics, moving);
                const resultVisible = new Set(result.visible);
                this.dropPositions = copyPositions(
                    moving.filter(value => resultVisible.has(value)), result.positions);
            },
            'finish': (e, detail) => {
                cancelMenu();
                this.dropPositions = {};
                this.access.stop = null;
                this.dragging = false;
                if (!detail.cancelled) {
                    if (detail.started && e && (detail.target === this.element) && !this.propBoolean('autoArrange')) {
                        // --- 原图标在整个拖动过程中保持原位，仅松手到本桌面空白区时计算并提交位置 ---
                        const positions = getDragPositions(moving, original, start, this.point(e), this.metrics);
                        this.positionsData = { ...this.positionsData, ...positions };
                        this.reflow('drag', moving);
                    }
                    else if (!detail.started) {
                        if (selected && !event.shiftKey) {
                            this.select(id, false, toggle);
                        }
                        const now = Date.now();
                        if ((this.access.click?.id === id) && (now - this.access.click.time < 300)) {
                            this.access.click = null;
                            this.open([id]);
                        }
                        else {
                            this.access.click = { 'id': id, 'time': now };
                        }
                    }
                }
                else {
                    this.access.click = null;
                }
                this.access.pointMetrics = null;
            }
        });
        if (clickgo.modules.pointer.isTouch(event)) {
            cancelMenu = clickgo.modules.pointer.menu(event, () => this.context(event, id));
        }
    }

    /**
     * --- 接收通用 fs 数据；目录与外部空白落点由应用处理 ---
     * @param event 公共拖拽事件
     * @param id 目录 ID，空字符串为桌面空白
     * @returns 无返回值
     */
    public drop(event: CustomEvent<{ 'value': unknown; 'event'?: PointerEvent; }>, id = ''): void {
        const data = event.detail?.value;
        if (this.propBoolean('disabled') || !data || (typeof data !== 'object') ||
            !('type' in data) || (data.type !== 'fs') || !('list' in data) || !Array.isArray(data.list)) {
            return;
        }
        const self = ('rand' in data) && (data.rand === this.uid);
        if ((self && !id) || (id && (!Object.hasOwn(this.itemMap, id) || (this.itemMap[id].type !== 0)))) {
            return;
        }
        const from: clickgo.control.IDesktopDropEvent['detail']['from'] = [];
        for (const value of data.list as unknown[]) {
            if (!value || (typeof value !== 'object')) {
                continue;
            }
            const item = value as Record<string, unknown>;
            from.push({
                'id': typeof item.id === 'string' ? item.id : undefined,
                'index': typeof item.index === 'number' ? item.index : 0,
                'type': (item.type === 0) || (item.type === 1) ? item.type : -1,
                'path': typeof item.path === 'string' ? item.path : '',
                'name': typeof item.name === 'string' ? item.name : undefined,
                'icon': typeof item.icon === 'string' ? item.icon : undefined
            });
        }
        if (!from.length || (self && from.some(item => item.id === id))) {
            return;
        }
        const dropEvent: clickgo.control.IDesktopDropEvent = {
            'detail': {
                'event': event.detail.event, 'self': self, 'from': from, 'to': id ? this.itemMap[id] : null,
                'position': event.detail.event ? this.point(event.detail.event) : { ...this.contextPosition }
            }
        };
        this.emit('drop', dropEvent);
    }

    /**
     * --- 背景框选或图标拖动，取消和卸载均释放会话 ---
     * @param event 起始指针
     * @param id 图标 ID，空字符串表示背景
     * @returns 无返回值
     */
    public down(event: PointerEvent, id = ''): void {
        if (this.propBoolean('disabled') || this.isInteractive(event.target)) {
            return;
        }
        event.stopPropagation();
        clickgo.form.doFocusAndPopEvent(event).then(async () => {
            await this.nextTick();
            if (this.access.alive) {
                this.element.focus({ 'preventScroll': true });
            }
        }).catch(() => {});
        if (this.access.stop && !event.isPrimary) {
            this.access.stop();
            return;
        }
        if (event.button !== 0) {
            return;
        }
        this.access.stop?.();
        const ctrl = event.ctrlKey || event.metaKey;
        const toggle = ctrl || (this.propBoolean('multi') && !this.propBoolean('ctrl'));
        const selected = this.valueData.includes(id);
        if (id && (!selected || event.shiftKey)) {
            this.select(id, event.shiftKey, toggle);
        }
        if (id) {
            this.dragItem(event, id, selected, toggle);
            return;
        }
        this.access.pointMetrics = this._capturePointMetrics();
        const start = this.point(event);
        const before = [...this.valueData];
        const beforeSet = new Set(before);
        let cancelMenu = (): void => {};
        const stop = clickgo.modules.pointer.down(event, {
            'threshold': 5,
            'single': true,
            'escape': true,
            'start': () => {
                cancelMenu();
                this.access.click = null;
            },
            'move': (e) => {
                const current = this.point(e);
                if (this.propBoolean('selection')) {
                    const x = Math.min(this.width, Math.max(0, current.x));
                    const y = Math.min(this.height, Math.max(0, current.y));
                    this.selectionArea = {
                        'x': Math.min(start.x, x), 'y': Math.min(start.y, y),
                        'width': Math.abs(start.x - x), 'height': Math.abs(start.y - y)
                    };
                    const area = this.selectionArea;
                    const metrics = this.metrics;
                    const cellWidth = metrics.cellWidth;
                    const cellHeight = metrics.cellHeight;
                    const hits: string[] = [];
                    const hitSet = new Set<string>();
                    for (const value of this.visible) {
                        const point = this.positionsData[value];
                        if ((point.x < area.x + area.width) &&
                            (point.x + cellWidth > area.x) &&
                            (point.y < area.y + area.height) && (point.y + cellHeight > area.y)) {
                            hits.push(value);
                            hitSet.add(value);
                        }
                    }
                    this.valueData = ctrl ? [
                        ...before.filter(value => !hitSet.has(value)),
                        ...hits.filter(value => !beforeSet.has(value))
                    ] : event.shiftKey ? [...new Set([...before, ...hits])] : hits;
                    if (!this.propBoolean('multi')) {
                        this.valueData.splice(1);
                    }
                }
            },
            'finish': (_e, detail) => {
                cancelMenu();
                this.access.stop = null;
                this.access.pointMetrics = null;
                if (!detail.cancelled) {
                    if (this.selectionArea) {
                        const values = this.valueData;
                        this.valueData = before;
                        this.setValue(values, true);
                    }
                    else if (!detail.started) {
                        if (!ctrl && !event.shiftKey) {
                            this.setValue([], true);
                            this.access.click = null;
                        }
                    }
                }
                else {
                    this.valueData = before;
                    this.access.click = null;
                }
                this.selectionArea = null;
            }
        });
        this.access.stop = stop;
        // --- 长按与框选一同取消，计时与菜单监听由 Pointer.js 管理 ---
        if (clickgo.modules.pointer.isTouch(event)) {
            cancelMenu = clickgo.modules.pointer.menu(event, () => this.context(event, id));
        }
    }

    /**
     * --- 键盘按实际位置导航，支持选中、打开和上下文菜单 ---
     * @param event 键盘事件
     * @returns 无返回值
     */
    public keydown(event: KeyboardEvent): void {
        if (this.propBoolean('disabled') || event.altKey || this.popKeydown(event) || (event.target !== this.element)) {
            return;
        }
        const ctrl = event.ctrlKey || event.metaKey;
        if ((event.key.toLowerCase() === 'a') && ctrl && this.propBoolean('multi')) {
            this.setValue([...this.visible], true);
        }
        else if (event.key === 'Enter') {
            this.open(this.valueData.filter(id => this.visible.includes(id)));
        }
        else if ((event.key === 'ContextMenu') || ((event.key === 'F10') && event.shiftKey)) {
            this.context(event, this.active).catch(() => {});
        }
        else if (event.key === 'Escape') {
            this.access.stop?.();
            this.setValue([], true);
        }
        else if ((event.key === ' ') && this.active) {
            this.select(this.active, event.shiftKey, ctrl);
        }
        else if (['Home', 'End', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) {
            let id = event.key === 'End' ? this.visible.at(-1) : this.visible[0];
            if (event.key.startsWith('Arrow') && this.active && this.positionsData[this.active]) {
                const point = this.positionsData[this.active];
                let distance = Infinity;
                id = this.active;
                for (const value of this.visible) {
                    const next = this.positionsData[value];
                    const dx = next.x - point.x;
                    const dy = next.y - point.y;
                    const horizontal = (event.key === 'ArrowLeft') || (event.key === 'ArrowRight');
                    const forward = event.key === 'ArrowLeft' ? -dx : event.key === 'ArrowRight' ? dx :
                        event.key === 'ArrowUp' ? -dy : dy;
                    if (forward <= 0) {
                        continue;
                    }
                    const score = forward + Math.abs(horizontal ? dy : dx) * 4;
                    if (score < distance) {
                        id = value;
                        distance = score;
                    }
                }
            }
            if (id) {
                if (ctrl && !event.shiftKey) {
                    this.active = id;
                }
                else {
                    this.select(id, event.shiftKey);
                }
            }
        }
        else {
            return;
        }
        event.preventDefault();
        event.stopPropagation();
    }

    /**
     * --- 挂载独立尺寸监听与 props 同步，不跨 Form 共享状态 ---
     * @returns 无返回值
     */
    public onMounted(): void {
        this.access.alive = true;
        this.uid = clickgo.tool.random(12);
        this.access.positions = copyPositions(this.items.map(item => item.id), this.props.positions);
        this.positionsData = copyPositions(this.items.map(item => item.id), this.access.positions);
        this.setValue(this.props.modelValue);
        this.access.resize = () => {
            this.access.pointMetrics = null;
            const width = this.element.clientWidth;
            const height = this.element.clientHeight;
            // --- 隐藏的 Form 没有可用尺寸，不能因此改写用户保存的位置 ---
            if (!width || !height) {
                this.access.stop?.();
                this.width = 0;
                this.height = 0;
                return;
            }
            if ((width !== this.width) || (height !== this.height)) {
                this.access.stop?.();
                this.width = width;
                this.height = height;
                this.reflow('resize');
            }
        };
        clickgo.dom.watchSizeMulti(this, this.element, this.access.resize, true);
        this.watch('positions', () => {
            const next = copyPositions(this.items.map(item => item.id), this.props.positions);
            if (samePositions(next, this.access.positions)) {
                return;
            }
            this.access.stop?.();
            const priority = Object.keys(next).filter(id => !Object.hasOwn(this.access.positions, id) ||
                (next[id].x !== this.access.positions[id].x) || (next[id].y !== this.access.positions[id].y));
            this.access.positions = next;
            this.reflow('positions', priority);
        }, { 'deep': true });
        this.watch('modelValue', () => {
            if (sameValues(this.props.modelValue, this.valueData)) {
                return;
            }
            this.access.stop?.();
            this.setValue(this.props.modelValue);
        }, { 'deep': true });
        this.watch('data', () => {
            this.access.stop?.();
            this.hideMenus();
            this.setValue(this.valueData);
            this.reflow('data');
        }, { 'deep': true });
        for (const name of ['cellWidth', 'cellHeight', 'gap', 'padding', 'direction', 'snap', 'autoArrange'] as const) {
            this.watch(name, () => {
                this.access.stop?.();
                this.reflow('options');
            });
        }
        this.watch('localeDirection', () => {
            this.access.stop?.();
            this.reflow('options');
        });
        this.watch('multi', () => {
            this.access.stop?.();
            this.setValue(this.valueData);
        });
        for (const name of ['disabled', 'draggable', 'selection'] as const) {
            this.watch(name, () => {
                this.access.stop?.();
                this.hideMenus();
            });
        }
    }

    /**
     * --- 释放指针会话和自身订阅 ---
     * @returns 无返回值
     */
    public onBeforeUnmount(): void {
        this.access.alive = false;
        this.access.stop?.();
        this.hideMenus();
        if (this.access.resize) {
            clickgo.dom.unwatchSizeMulti(this, this.element, this.access.resize);
        }
        this.access.resize = null;
        this.access.click = null;
        this.access.pointMetrics = null;
    }

}
