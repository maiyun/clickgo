import * as clickgo from 'clickgo';

export default class extends clickgo.control.AbstractControl {

    public emits = {
        'changed': null,
        'update:modelValue': null,
        'update:width': null,
    };

    public props: {
        'modelValue': boolean | string;
        'title': string;
        'width': number | string;
        /** --- 主内容区是否保留内边距，不影响标题和底部操作区 --- */
        'padding': boolean | string;
        /** --- 展示模式：overlay 遮罩覆盖抽屉（默认）、push 无遮罩右侧伴随分栏（窄容器自动退化为 overlay） --- */
        'mode': 'overlay' | 'push';
        /** --- 是否允许拖拽左侧分隔条调整宽度（push 伴随模式下生效） --- */
        'resizable': boolean | string;
        /** --- 拖拽调宽下限（像素），默认 260 --- */
        'minWidth': number | string;
        /** --- 拖拽调宽上限（像素），0 表示按父容器可用空间自适应 --- */
        'maxWidth': number | string;
        /** --- push 模式下父容器宽度小于该阈值（像素）时自动退化为 overlay 抽屉，默认 760 --- */
        'collapseWidth': number | string;

        'direction': 'h' | 'v';
        'gutter': number | string;
        'alignH': string | undefined;
        'alignV': string | undefined;
        /** --- 点击左侧空白处是否自动关闭，默认 false，true 为关闭 --- */
        'close': boolean | string;
    } = {
            'modelValue': false,
            'title': '',
            'width': '35%',
            'padding': true,
            'mode': 'overlay',
            'resizable': false,
            'minWidth': 260,
            'maxWidth': 0,
            'collapseWidth': 760,

            'direction': 'h',
            'gutter': '',
            'alignH': undefined,
            'alignV': undefined,
            'close': false,
        };

    /** --- 拖拽调整后的像素宽度（null 表示遵循 props.width） --- */
    public draggedWidth: number | null = null;

    /** --- 是否正在拖拽分隔条 --- */
    public resizing: boolean = false;

    /** --- 是否处于显式开关触发的过渡动画窗口（仅 modelValue 变更时短暂开启） --- */
    public animating: boolean = false;

    /** --- 父容器最新测量宽度（用于 push 模式窄屏自动退化与拖拽上限） --- */
    public parentWidth: number = 0;

    /** --- 非响应式父容器引用，卸载时解绑尺寸监听 --- */
    private _watchedParent: HTMLElement | null = null;

    /** --- 拖拽取消句柄，卸载时主动中止拖拽 --- */
    private _resizeCancel: (() => void) | null = null;

    /** --- 过渡动画清理定时器 ID --- */
    private _animTimer: number = 0;

    /** --- 父容器尺寸变化回调引用，卸载时精准移除 --- */
    private _parentResizeCb: (() => void) | null = null;

    /** --- 是否当前以 push 无遮罩伴随分栏形态展示 --- */
    public get isPushActive(): boolean {
        if (this.props.mode !== 'push') {
            return false;
        }
        const threshold = Math.max(0, this.propNumber('collapseWidth') || 760);
        if (threshold > 0 && this.parentWidth > 0 && this.parentWidth < threshold) {
            return false;
        }
        return true;
    }

    /** --- 是否显示左侧拖拽调宽分隔条 --- */
    public get showResizer(): boolean {
        return this.isPushActive && this.propBoolean('resizable') && this.propBoolean('modelValue');
    }

    /** --- 是否显示头部栏 --- */
    public get showHeader(): boolean {
        return Boolean(this.props.title) || Boolean(this.slots['title']) || Boolean(this.slots['header-extra']);
    }

    public get widthComp(): string {
        if (this.draggedWidth !== null) {
            return `${this.draggedWidth}px`;
        }
        if (typeof this.props.width === 'number') {
            return this.props.width.toString() + 'px';
        }
        return this.props.width;
    }

    /** --- push 模式下根节点内联样式 --- */
    public get wrapStyle(): Record<string, string> {
        if (!this.isPushActive) {
            return {};
        }
        return {
            'width': this.propBoolean('modelValue') ? this.widthComp : '0px',
        };
    }

    /** --- 主体容器内联样式 --- */
    public get bodyStyle(): Record<string, string> {
        if (this.isPushActive) {
            return { 'width': '100%' };
        }
        return { 'width': this.widthComp };
    }

    /** --- 计算当前允许的像素宽度上下限 --- */
    private _clampWidth(candidate: number): number {
        const minW = Math.max(160, this.propNumber('minWidth') || 260);
        const configuredMax = this.propNumber('maxWidth') || 0;
        const containerMax = this.parentWidth > 0 ? Math.max(minW, Math.floor(this.parentWidth * 0.8)) : 0;
        let maxW = configuredMax;
        if (containerMax > 0) {
            maxW = maxW > 0 ? Math.min(maxW, containerMax) : containerMax;
        }
        if (maxW > 0 && maxW >= minW) {
            return Math.min(maxW, Math.max(minW, Math.round(candidate)));
        }
        return Math.max(minW, Math.round(candidate));
    }

    /** --- 读取当前面板实际像素宽度 --- */
    private _getCurrentPixelWidth(): number {
        if (this.draggedWidth !== null) {
            return this.draggedWidth;
        }
        const rect = this.element?.getBoundingClientRect?.();
        if (rect && rect.width > 0) {
            return Math.round(rect.width);
        }
        const parsed = Number.parseFloat(String(this.props.width));
        return Number.isFinite(parsed) && parsed > 0 ? Math.round(parsed) : 360;
    }

    /** --- 停止开关过渡动画并清理定时器 --- */
    private _stopAnim(): void {
        if (this._animTimer) {
            clickgo.task.removeTimer(this, this._animTimer);
            this._animTimer = 0;
        }
        this.animating = false;
    }

    /** --- 拖拽分隔条调整宽度 --- */
    public startResize(e: PointerEvent): void {
        if (!this.showResizer) {
            return;
        }
        this._stopAnim();
        e.preventDefault();
        e.stopPropagation();
        const startWidth = this._getCurrentPixelWidth();
        const startX = e.clientX;
        const isRtl = clickgo.dom.isRtl(this.element);
        let latest = startWidth;
        this.resizing = true;
        this._resizeCancel = clickgo.modules.pointer.move(e, {
            'cursor': 'col-resize',
            'single': true,
            'escape': true,
            move: (ev): void => {
                // --- LTR 下向左拖变宽、向右拖变窄；RTL 方向相反 ---
                const moved = ev.clientX - startX;
                const delta = isRtl ? moved : -moved;
                latest = this._clampWidth(startWidth + delta);
                this.draggedWidth = latest;
            },
            finish: (_ev, detail): void => {
                this._resizeCancel = null;
                this.resizing = false;
                if (detail.cancelled) {
                    this.draggedWidth = startWidth;
                    return;
                }
                this.emit('update:width', latest);
            },
        }).cancel;
    }

    /** --- 分隔条键盘微调宽度（左右方向键每次 10px） --- */
    public onResizerKeydown(e: KeyboardEvent): void {
        if (!this.showResizer) {
            return;
        }
        const isRtl = clickgo.dom.isRtl(this.element);
        let step = 0;
        if (e.key === 'ArrowLeft') {
            step = isRtl ? -10 : 10;
        }
        else if (e.key === 'ArrowRight') {
            step = isRtl ? 10 : -10;
        }
        else {
            return;
        }
        e.preventDefault();
        const next = this._clampWidth(this._getCurrentPixelWidth() + step);
        this.draggedWidth = next;
        this.emit('update:width', next);
    }

    /** --- 关闭按钮 --- */
    public closeClick(): void {
        this.emit('update:modelValue', false);
        this.emit('changed');
    }

    /** --- wrap 点击事件（遮罩关闭在 overlay 或窄屏自动退化态生效） --- */
    public click(e: MouseEvent): void {
        if (this.isPushActive) {
            return;
        }
        if (e.target !== this.element) {
            return;
        }
        if (!this.propBoolean('close') && this.props.mode !== 'push') {
            return;
        }
        this.closeClick();
    }

    public onMounted(): void {
        this.watch('width', (): void => {
            if (!this.resizing) {
                this.draggedWidth = null;
            }
        });
        this.watch('modelValue', (): void => {
            if (this.props.mode !== 'push') {
                return;
            }
            this._stopAnim();
            this.animating = true;
            this._animTimer = clickgo.task.createTimer(this, (): void => {
                this._animTimer = 0;
                this.animating = false;
            }, 280, {
                'count': 1,
                'formId': this.formId,
            });
        });
        const parent = this.element?.parentElement ?? null;
        if (parent) {
            this._watchedParent = parent;
            this._parentResizeCb = (): void => {
                const nextWidth = parent.clientWidth || 0;
                if (nextWidth !== this.parentWidth) {
                    this._stopAnim();
                    this.parentWidth = nextWidth;
                }
            };
            this._parentResizeCb();
            clickgo.dom.watchSizeMulti(this, parent, this._parentResizeCb, true);
        }
    }

    public onBeforeUnmount(): void {
        this._stopAnim();
        if (this._resizeCancel) {
            this._resizeCancel();
            this._resizeCancel = null;
        }
        if (this._watchedParent) {
            clickgo.dom.unwatchSizeMulti(this, this._watchedParent, this._parentResizeCb ?? undefined);
            this._watchedParent = null;
            this._parentResizeCb = null;
        }
    }

}
