import * as clickgo from 'clickgo';

export default class extends clickgo.control.AbstractControl {

    public emits = {
        'load': null
    };

    public props: {
        'gutter': number | string;
        'direction': string;
        /** --- 加载状态：idle 空闲可加载、loading 加载中、complete 已加载完毕 --- */
        'state': 'idle' | 'loading' | 'complete';
        'autoBottom': boolean | string;
    } = {
            'gutter': '',
            'direction': '',
            'state': 'idle',
            'autoBottom': false,
        };

    /** --- 总长度 --- */
    public length: number = 0;

    /** --- 可见长度 --- */
    public client: number = 0;

    /** --- 滚动偏移量 --- */
    public offset: number = 0;

    /** --- 横向总宽度 --- */
    public lengthh: number = 0;

    /** --- 横向可见宽度 --- */
    public clienth: number = 0;

    /** --- 横向滚动偏移量 --- */
    public offseth: number = 0;

    /** --- autoBottom 开启时当前是否处于自动贴底状态 --- */
    private _stickBottom = false;

    /** --- 当前是否正在执行平滑滚底动画 --- */
    private _smoothToBottom = false;

    /** --- 程序自动滚底写入的目标 scrollTop，用于区分用户主动滚动 --- */
    private _autoScrollTarget: number | null = null;

    /** --- 上一次观测到的纵向滚动位置 --- */
    private _lastScrollTop = 0;

    /**
     * --- 判断容器当前是否处于底部容差范围内 ---
     * 允许 2px 误差，避免高 DPI 缩放或亚像素高度导致误判脱离底部。
     * @returns 当前是否处于底部
     */
    private _isAtBottom(): boolean {
        const el = this.refs.left;
        if (!el || this.props.direction === 'h') {
            return false;
        }
        const max = Math.max(0, el.scrollHeight - el.clientHeight);
        return (max - el.scrollTop) <= 2;
    }

    /**
     * --- 瞬时滚动到底部并同步滚动条偏移量 ---
     * 用于自动贴底和瞬时 toBottom，避免内容高频追加时平滑动画造成卡顿。
     * @returns 无返回值
     */
    private _scrollToBottomInstant(): void {
        const el = this.refs.left;
        if (!el || this.props.direction === 'h') {
            return;
        }
        const max = Math.max(0, el.scrollHeight - el.clientHeight);
        this._smoothToBottom = false;
        if (Math.abs(el.scrollTop - max) > 0.5) {
            this._autoScrollTarget = max;
            el.scrollTop = max;
            this._autoScrollTarget = el.scrollTop;
        }
        this._lastScrollTop = el.scrollTop;
        this.offset = el.scrollTop;
    }

    /**
     * --- 供外部调用，滚动到底部 ---
     * 开启 autoBottom 时会同时恢复自动贴底状态。
     * @param smooth 是否平滑滚动，默认 true
     * @returns 无返回值
     */
    public toBottom(smooth: boolean = true): void {
        const el = this.refs.left;
        if (!el || this.props.direction === 'h') {
            return;
        }
        if (this.propBoolean('autoBottom')) {
            this._stickBottom = true;
        }
        if (smooth && typeof el.scrollTo === 'function') {
            this._smoothToBottom = true;
            this._lastScrollTop = el.scrollTop;
            el.scrollTo({
                'top': el.scrollHeight,
                'behavior': 'smooth',
            });
            return;
        }
        this._scrollToBottomInstant();
    }

    /** --- 检查是否触底，若满足条件则触发 load 事件 --- */
    public checkLoad(): void {
        if (this.props.direction === 'h') {
            return;
        }
        if (this.props.state !== 'idle') {
            return;
        }
        const el = this.refs.left;
        if (el.scrollTop + el.clientHeight >= el.scrollHeight - 50) {
            this.emit('load');
        }
    }

    public async down(e: PointerEvent): Promise<void> {
        const el = e.target as HTMLElement;
        if (el.dataset.cgEfno !== undefined || el.dataset.cgScroll !== undefined) {
            return;
        }
        if (clickgo.dom.findParentByData(el, 'cg-efno')) {
            return;
        }
        const scroll = clickgo.dom.findParentByData(el, 'cg-scroll');
        if (scroll && (scroll.dataset.cgControl !== this.controlName)) {
            return;
        }
        e.stopPropagation();
        clickgo.modules.pointer.move(e, {
            move: (e, detail): void => {
                if (this.props.direction !== 'h') {
                    this.refs.left.scrollTop -= detail.oy;
                }
                if (this.props.direction !== 'v') {
                    clickgo.dom.setScrollLeft(this.refs.left, clickgo.dom.getScrollLeft(this.refs.left) - detail.ox);
                }
            }
        });
        await clickgo.form.doFocusAndPopEvent(e);
    }

    /** --- 纵向滚动条的滚动事件 --- */
    public roll(): void {
        this.refs.left.scrollTop = this.offset;
    }

    /** --- 横向滚动条的滚动事件 --- */
    public rollh(): void {
        clickgo.dom.setScrollInlineOffset(this.refs.left, this.offseth);
    }

    /** --- 滚动处理 --- */
    public scrollHandler(): void {
        const rawTop = this.refs.left.scrollTop;
        this.offset = rawTop;
        this.offseth = clickgo.dom.getScrollInlineOffset(this.refs.left);
        if (this.props.direction !== 'h') {
            const isAutoScroll = this._autoScrollTarget !== null
                && Math.abs(rawTop - this._autoScrollTarget) <= 1;
            this._autoScrollTarget = null;
            if (!isAutoScroll) {
                if (this._smoothToBottom) {
                    if (this._isAtBottom()) {
                        this._smoothToBottom = false;
                        if (this.propBoolean('autoBottom')) {
                            this._stickBottom = true;
                        }
                    }
                    else if (rawTop < this._lastScrollTop) {
                        // --- 平滑滚底期间用户向上滚动，立即取消贴底 ---
                        this._smoothToBottom = false;
                        this._stickBottom = false;
                    }
                }
                else if (this.propBoolean('autoBottom')) {
                    this._stickBottom = this._isAtBottom();
                }
            }
            this._lastScrollTop = rawTop;
        }
        // --- 触底时触发加载事件 ---
        this.checkLoad();
    }

    public onMounted(): void {
        this._lastScrollTop = this.refs.left.scrollTop;
        this._stickBottom = this.propBoolean('autoBottom') && (this.props.direction !== 'h');
        this.watch('autoBottom', (): void => {
            if (!this.propBoolean('autoBottom') || this.props.direction === 'h') {
                this._stickBottom = false;
                this._smoothToBottom = false;
                return;
            }
            this._stickBottom = this._isAtBottom();
        });
        this.watch('direction', (): void => {
            if (this.props.direction === 'h') {
                this._stickBottom = false;
                this._smoothToBottom = false;
                return;
            }
            if (this.propBoolean('autoBottom')) {
                this._stickBottom = this._isAtBottom();
            }
        });
        this.watch('locale', async (): Promise<void> => {
            // --- 更新自定义横向滚动条的 logical inline 偏移 ---
            await this.nextTick();
            this.scrollHandler();
        });
        // --- 容器大小改变 ---
        clickgo.dom.watchSize(this, this.refs.left, () => {
            this.client = this.refs.left.clientHeight;
            this.clienth = this.refs.left.clientWidth;
            if (this.propBoolean('autoBottom') && this._stickBottom && this.props.direction !== 'h') {
                this._scrollToBottomInstant();
            }
        }, true);

        // --- 内容大小改变 ---
        clickgo.dom.watchSize(this, this.refs.inner, () => {
            this.length = this.refs.inner.offsetHeight;
            this.lengthh = this.refs.inner.offsetWidth;
            if (this.propBoolean('autoBottom') && this._stickBottom && this.props.direction !== 'h') {
                this._scrollToBottomInstant();
            }
            // --- 内容未填满容器时自动触发加载 ---
            this.checkLoad();
        }, true);
    }

}
