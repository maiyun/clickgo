import * as clickgo from 'clickgo';
export default class extends clickgo.control.AbstractControl {
    emits = {
        'changed': null,
        'update:modelValue': null,
        'update:width': null,
    };
    props = {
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
    draggedWidth = null;
    /** --- 是否正在拖拽分隔条 --- */
    resizing = false;
    /** --- 是否处于显式开关触发的过渡动画窗口（仅 modelValue 变更时短暂开启） --- */
    animating = false;
    /** --- 父容器最新测量宽度（用于 push 模式窄屏自动退化与拖拽上限） --- */
    parentWidth = 0;
    /** --- 非响应式父容器引用，卸载时解绑尺寸监听 --- */
    _watchedParent = null;
    /** --- 拖拽取消句柄，卸载时主动中止拖拽 --- */
    _resizeCancel = null;
    /** --- 过渡动画清理定时器 ID --- */
    _animTimer = 0;
    /** --- 父容器尺寸变化回调引用，卸载时精准移除 --- */
    _parentResizeCb = null;
    /** --- 是否当前以 push 无遮罩伴随分栏形态展示 --- */
    get isPushActive() {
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
    get showResizer() {
        return this.isPushActive && this.propBoolean('resizable') && this.propBoolean('modelValue');
    }
    /** --- 是否显示头部栏 --- */
    get showHeader() {
        return Boolean(this.props.title) || Boolean(this.slots['title']) || Boolean(this.slots['header-extra']);
    }
    get widthComp() {
        if (this.draggedWidth !== null) {
            return `${this.draggedWidth}px`;
        }
        if (typeof this.props.width === 'number') {
            return this.props.width.toString() + 'px';
        }
        return this.props.width;
    }
    /** --- push 模式下根节点内联样式 --- */
    get wrapStyle() {
        if (!this.isPushActive) {
            return {};
        }
        return {
            'width': this.propBoolean('modelValue') ? this.widthComp : '0px',
        };
    }
    /** --- 主体容器内联样式 --- */
    get bodyStyle() {
        if (this.isPushActive) {
            return { 'width': '100%' };
        }
        return { 'width': this.widthComp };
    }
    /** --- 计算当前允许的像素宽度上下限 --- */
    _clampWidth(candidate) {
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
    _getCurrentPixelWidth() {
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
    _stopAnim() {
        if (this._animTimer) {
            clickgo.task.removeTimer(this, this._animTimer);
            this._animTimer = 0;
        }
        this.animating = false;
    }
    /** --- 拖拽分隔条调整宽度 --- */
    startResize(e) {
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
            move: (ev) => {
                // --- LTR 下向左拖变宽、向右拖变窄；RTL 方向相反 ---
                const moved = ev.clientX - startX;
                const delta = isRtl ? moved : -moved;
                latest = this._clampWidth(startWidth + delta);
                this.draggedWidth = latest;
            },
            finish: (_ev, detail) => {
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
    onResizerKeydown(e) {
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
    closeClick() {
        this.emit('update:modelValue', false);
        this.emit('changed');
    }
    /** --- wrap 点击事件（遮罩关闭在 overlay 或窄屏自动退化态生效） --- */
    click(e) {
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
    onMounted() {
        this.watch('width', () => {
            if (!this.resizing) {
                this.draggedWidth = null;
            }
        });
        this.watch('modelValue', () => {
            if (this.props.mode !== 'push') {
                return;
            }
            this._stopAnim();
            this.animating = true;
            this._animTimer = clickgo.task.createTimer(this, () => {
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
            this._parentResizeCb = () => {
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
    onBeforeUnmount() {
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
