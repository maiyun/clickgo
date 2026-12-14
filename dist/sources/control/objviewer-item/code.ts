import * as clickgo from 'clickgo';
import type Viewer from '../objviewer/code';

export default class extends clickgo.control.AbstractControl {

    public props: {
        'nodeId': string;
        'group': string;
        'label': string;
        'description': string;
        'icon': string;
        'status': clickgo.control.TObjviewerStatus;
        'statusLabel': string;
        'variant': 'card' | 'hub';
        'pulse': boolean | string;
        'disabled': boolean | string;
    } = {
            'nodeId': '', 'group': '', 'label': '', 'description': '', 'icon': '', 'status': 'default',
            'statusLabel': '', 'variant': 'card', 'pulse': true, 'disabled': false
        };

    public viewer: Viewer | null = null;

    public left = 0;

    public top = 0;

    /** --- 分区网格内由容器下发的同行等高目标高度，0 表示使用自然内容高度 --- */
    public rowHeight = 0;

    public placed = false;

    public spaceDown = false;

    /** --- 保留尺寸回调身份与外框纵向开销（padding + border），卸载时准确移除 --- */
    public access = { 'resize': null as (() => void) | null, 'frameHeight': -1 };

    public localeData = {
        'en': { 'default': 'Unknown', 'online': 'Online', 'warning': 'Warning', 'offline': 'Offline' },
        'sc': { 'default': '未知', 'online': '在线', 'warning': '警告', 'offline': '离线' },
        'tc': { 'default': '未知', 'online': '線上', 'warning': '警告', 'offline': '離線' },
        'ja': { 'default': '不明', 'online': 'オンライン', 'warning': '警告', 'offline': 'オフライン' },
        'ko': { 'default': '알 수 없음', 'online': '온라인', 'warning': '경고', 'offline': '오프라인' },
        'th': { 'default': 'ไม่ทราบ', 'online': 'ออนไลน์', 'warning': 'คำเตือน', 'offline': 'ออฟไลน์' },
        'vi': { 'default': 'Chưa rõ', 'online': 'Trực tuyến', 'warning': 'Cảnh báo', 'offline': 'Ngoại tuyến' },
        'ar': { 'default': 'غير معروف', 'online': 'متصل', 'warning': 'تحذير', 'offline': 'غير متصل' },
        'id': { 'default': 'Tidak diketahui', 'online': 'Daring', 'warning': 'Peringatan', 'offline': 'Luring' },
        'es': { 'default': 'Desconocido', 'online': 'En línea', 'warning': 'Advertencia', 'offline': 'Desconectado' },
        'de': { 'default': 'Unbekannt', 'online': 'Online', 'warning': 'Warnung', 'offline': 'Offline' },
        'fr': { 'default': 'Inconnu', 'online': 'En ligne', 'warning': 'Avertissement', 'offline': 'Hors ligne' },
        'pt': { 'default': 'Desconocido', 'online': 'Online', 'warning': 'Aviso', 'offline': 'Offline' },
        'ru': { 'default': 'Неизвестно', 'online': 'В сети', 'warning': 'Предупреждение', 'offline': 'Не в сети' },
        'it': { 'default': 'Sconosciuto', 'online': 'Online', 'warning': 'Avviso', 'offline': 'Offline' },
        'tr': { 'default': 'Bilinmiyor', 'online': 'Çevrimiçi', 'warning': 'Uyarı', 'offline': 'Çevrimdışı' }
    };

    /** --- 状态映射到框架语义色 --- */
    public get statusType(): string {
        if (this.props.status === 'online') {
            return 'primary';
        }
        if (this.props.status === 'warning') {
            return 'warning';
        }
        return 'default';
    }

    /** --- 节点与整个空间的禁用状态 --- */
    public get isDisabled(): boolean {
        return this.propBoolean('disabled') || (this.viewer?.propBoolean('disabled') ?? false);
    }

    /** --- 选择状态由容器统一维护 --- */
    public get isSelected(): boolean {
        return this.viewer?.selected === this.props.nodeId.trim();
    }

    /** --- 选中聚焦模式下非关联节点适度弱化 --- */
    public get isDimmed(): boolean {
        const id = this.props.nodeId.trim();
        return id ? (this.viewer?.isDimmed(id) ?? false) : false;
    }

    /** --- 自动窄视图优先展示名称和状态，说明仍可由选中 ID 查询 --- */
    public get compact(): boolean {
        return this.viewer?.compact ?? false;
    }

    /**
     * --- 节点单击用于选择，不从卡片启动平移手势 ---
     * @param event 指针事件
     * @returns 焦点及弹层处理完成
     */
    public down(event: PointerEvent): void {
        event.stopPropagation();
        clickgo.form.doFocusAndPopEvent(event).catch(() => {});
    }

    /**
     * --- 激活节点，插槽内独立交互控件自行处理 ---
     * @param event 鼠标或键盘事件
     * @returns 选择处理完成
     */
    public activate(event: Event): void {
        if (this.isDisabled) {
            return;
        }
        const target = event.target as HTMLElement;
        const interactive = target.closest('button, input, select, textarea, a, [role="button"], [role="checkbox"], [role="combobox"], [contenteditable="true"], [data-cg-control="button"], [data-cg-control="check"], [data-cg-control="select"], [data-cg-control="switch"]');
        if (interactive && interactive !== this.element) {
            return;
        }
        this.viewer?.select(this);
    }

    /**
     * --- 指针进入节点时通知空间更新悬停状态与浮层工具条 ---
     * @returns 通知完成
     */
    public enter(): void {
        const id = this.props.nodeId.trim();
        if (!id || !this.placed || this.isDisabled) {
            return;
        }
        this.viewer?.enterTarget(id, this.props.label || id, 'node');
    }

    /**
     * --- 指针离开节点时通知空间清理悬停状态 ---
     * @returns 通知完成
     */
    public leave(): void {
        const id = this.props.nodeId.trim();
        if (!id) {
            return;
        }
        this.viewer?.leaveTarget(id);
    }

    /**
     * --- 右键节点时转发给空间发出统一 contextmenu 事件 ---
     * @param event 鼠标右键事件
     * @returns 转发完成
     */
    public contextmenu(event: MouseEvent): void {
        const id = this.props.nodeId.trim();
        if (!id || !this.placed || this.isDisabled) {
            return;
        }
        this.viewer?.openContextMenu(id, this.props.label || id, 'node', event);
    }

    /**
     * --- 回车立即选择，空格按下等待释放 ---
     * @param event 键盘事件
     * @returns 按键处理完成
     */
    public keydown(event: KeyboardEvent): void {
        if (event.target !== this.element || !['Enter', ' '].includes(event.key)) {
            return;
        }
        event.preventDefault();
        event.stopPropagation();
        if (event.repeat || event.isComposing || this.isDisabled) {
            return;
        }
        if (event.key === 'Enter') {
            this.activate(event);
        }
        else {
            this.spaceDown = true;
        }
    }

    /**
     * --- 空格释放时选择，失焦或禁用时不会提交 ---
     * @param event 键盘事件
     * @returns 按键处理完成
     */
    public keyup(event: KeyboardEvent): void {
        if (event.key === ' ' && this.spaceDown) {
            event.preventDefault();
            this.spaceDown = false;
            this.activate(event);
        }
    }

    /**
     * --- 测量节点的真实自然高度，避免网格等高拉伸后引发回缩失效或尺寸观察循环 ---
     * @returns 自然高度，单位 CSS 像素
     */
    public getNaturalHeight(): number {
        const inner = this.refs.inner as HTMLElement | undefined;
        const innerHeight = inner?.offsetHeight ?? 0;
        if (innerHeight <= 0) {
            return this.element.offsetHeight;
        }
        if (this.rowHeight <= 0) {
            const diff = this.element.offsetHeight - innerHeight;
            if (diff >= 0) {
                this.access.frameHeight = diff;
            }
            return this.element.offsetHeight;
        }
        if (this.access.frameHeight >= 0) {
            return innerHeight + this.access.frameHeight;
        }
        const style = window.getComputedStyle(this.element);
        const frame = (parseFloat(style.paddingTop) || 0) + (parseFloat(style.paddingBottom) || 0) +
            (parseFloat(style.borderTopWidth) || 0) + (parseFloat(style.borderBottomWidth) || 0);
        this.access.frameHeight = Math.round(frame);
        return innerHeight + this.access.frameHeight;
    }

    /** --- 注册节点及尺寸监听，监听内层内容容器避免外框等高拉伸触发循环 --- */
    public onMounted(): void {
        this.viewer = this.parentByName('objviewer') as Viewer | null;
        this.access.resize = () => { this.viewer?.schedule(); };
        this.viewer?.register(this);
        const target = (this.refs.inner as HTMLElement | undefined) ?? this.element;
        clickgo.dom.watchSizeMulti(this, target, this.access.resize);
        this.watch(() => [this.props.nodeId, this.props.group, this.props.variant], () => {
            this.access.frameHeight = -1;
            this.viewer?.schedule();
        });
        this.watch(() => this.isDisabled, () => { this.spaceDown = false; });
    }

    /** --- 解除自身监听与父级引用 --- */
    public onBeforeUnmount(): void {
        if (this.access.resize) {
            const target = (this.refs.inner as HTMLElement | undefined) ?? this.element;
            clickgo.dom.unwatchSizeMulti(this, target, this.access.resize);
        }
        const id = this.props.nodeId.trim();
        if (id) {
            this.viewer?.leaveTarget(id, true);
        }
        this.viewer?.unregister(this);
        this.viewer = null;
        this.access.resize = null;
    }

}
