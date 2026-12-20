import * as clickgo from 'clickgo';

export interface IAnchorItem {
    /** --- 目标分区标识，对应目标元素上的 data-anchor 或 id 属性 --- */
    'id': string;
    /** --- 目录展示文案 --- */
    'label': string;
    /** --- 是否以危险色高亮（如“危险区域”） --- */
    'danger'?: boolean;
    /** --- 是否禁用点击与激活 --- */
    'disabled'?: boolean;
}

export default class extends clickgo.control.AbstractControl {

    public emits = {
        'update:modelValue': null,
        'change': null,
        'select': null,
    };

    public props: {
        /** --- 当前激活的分区标识（支持 v-model） --- */
        'modelValue': string;
        /** --- 目录项列表 --- */
        'items': IAnchorItem[];
        /** --- 滚动容器选择器或 DOM 元素；留空时自动查找最近的滚动容器 --- */
        'container': string | HTMLElement | null;
        /** --- 定位与高亮判定时的顶部偏移量（像素），默认 16 --- */
        'offset': number | string;
        /** --- 导航区域无障碍名称 --- */
        'label': string;
    } = {
            'modelValue': '',
            'items': [],
            'container': '',
            'offset': 16,
            'label': '',
        };

    /** --- 当前高亮的分区标识 --- */
    public active = '';

    /** --- 内部运行时句柄，不参与响应式克隆 --- */
    public access = {
        'scroller': null as HTMLElement | null,
        'onScroll': null as (() => void) | null,
        'lockTimer': 0,
        'locked': false,
        'pendingFrame': false,
        'boundContainer': undefined as string | HTMLElement | null | undefined,
        'targetCache': undefined as Map<string, HTMLElement | null> | undefined,
    };

    /**
     * --- 计算生效的顶部偏移像素 ---
     * @returns 非负像素值
     */
    private _getOffset(): number {
        const val = this.propNumber('offset');
        return val > 0 ? val : 0;
    }

    /**
     * --- 获取当前面板或窗体的查询作用域根节点，避免多窗体同名冲突 ---
     * @returns 作用域根元素
     */
    private _getScopeRoot(): HTMLElement | null {
        const panel = this.element?.closest<HTMLElement>('[data-panel-id]');
        if (panel) {
            return panel;
        }
        return this.rootForm?.element ?? this.element?.parentElement ?? null;
    }

    /**
     * --- 解析并定位关联的滚动容器 ---
     * @returns 滚动容器元素，未找到时返回 null
     */
    private _resolveScroller(): HTMLElement | null {
        const target = this.props.container;
        if (target && typeof target !== 'string') {
            return target;
        }
        const scope = this._getScopeRoot();
        if (typeof target === 'string' && target.trim()) {
            const selector = target.trim();
            const found = scope?.querySelector<HTMLElement>(selector);
            if (found) {
                return found;
            }
            return document.querySelector<HTMLElement>(selector);
        }
        // --- 先向上找最近的滚动祖先（如自身在 flow 内） ---
        let cur: HTMLElement | null = this.element?.parentElement ?? null;
        while (cur && cur !== scope?.parentElement) {
            if (cur.hasAttribute('data-cg-scroll')) {
                return cur;
            }
            const overflowY = window.getComputedStyle(cur).overflowY;
            if (overflowY === 'auto' || overflowY === 'scroll') {
                return cur;
            }
            cur = cur.parentElement;
        }
        // --- 否则在当前面板/窗体内查找主滚动容器（如锚点与 flow 并列） ---
        return scope?.querySelector<HTMLElement>('[data-cg-scroll]') ?? null;
    }

    /**
     * --- 在作用域内按分区标识查找目标区块元素（缓存已连接节点避免滚动帧重复 querySelector） ---
     * @param id 分区标识
     * @returns 目标元素，未找到返回 null
     */
    private _findTarget(id: string): HTMLElement | null {
        if (!id) {
            return null;
        }
        const cache = this.access.targetCache ??= new Map<string, HTMLElement | null>();
        if (cache.has(id)) {
            const cached = cache.get(id) ?? null;
            if (cached?.isConnected) {
                return cached;
            }
            cache.delete(id);
        }
        const escaped = id.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
        const root = this.access.scroller ?? this._getScopeRoot();
        if (!root) {
            return null;
        }
        const el = root.querySelector<HTMLElement>(`[data-anchor="${escaped}"]`)
            ?? root.querySelector<HTMLElement>(`[id="${escaped}"]`);
        if (el) {
            cache.set(id, el);
        }
        return el;
    }

    /**
     * --- 更新当前激活项并同步外部双向绑定与变更事件 ---
     * @param id 目标分区标识
     * @param notify 是否向外派发 change 事件
     * @returns 无返回值
     */
    private _setActive(id: string, notify: boolean): void {
        if (this.active === id) {
            return;
        }
        this.active = id;
        this.emit('update:modelValue', id);
        if (notify) {
            this.emit('change', { 'id': id });
        }
    }

    /**
     * --- 解除旧滚动容器监听并绑定当前容器 ---
     * @returns 无返回值
     */
    private _bindScroller(): void {
        this.access.boundContainer = this.props.container;
        const next = this._resolveScroller();
        if (next === this.access.scroller) {
            return;
        }
        this._unbindScroller();
        this.access.boundContainer = this.props.container;
        if (!next) {
            return;
        }
        const handler = (): void => {
            if (this.access.locked || this.access.pendingFrame) {
                return;
            }
            this.access.pendingFrame = true;
            window.requestAnimationFrame(() => {
                this.access.pendingFrame = false;
                this._syncActiveFromScroll();
            });
        };
        next.addEventListener('scroll', handler, { 'passive': true });
        this.access.scroller = next;
        this.access.onScroll = handler;
    }

    /**
     * --- 解除当前滚动容器的事件监听 ---
     * @returns 无返回值
     */
    private _unbindScroller(): void {
        if (this.access.scroller && this.access.onScroll) {
            this.access.scroller.removeEventListener('scroll', this.access.onScroll);
        }
        this.access.scroller = null;
        this.access.onScroll = null;
        this.access.boundContainer = undefined;
        this.access.targetCache?.clear();
    }

    /**
     * --- 根据滚动容器当前位置计算应高亮的分区 ---
     * @returns 无返回值
     */
    private _syncActiveFromScroll(): void {
        const items = this.props.items ?? [];
        const enabledItems = items.filter((item) => !item.disabled);
        if (!enabledItems.length) {
            return;
        }
        const scroller = this.access.scroller;
        if (!scroller) {
            if (!this.active) {
                this._setActive(enabledItems[0].id, false);
            }
            return;
        }
        // --- 面板尚未可见或未完成布局时跳过测量，避免所有项 top 为 0 误选末项 ---
        if (scroller.clientHeight <= 0) {
            return;
        }
        // --- 滚到底部时直接高亮最后一个可用分区，确保底部短分区可被激活 ---
        const nearBottom = scroller.scrollHeight > scroller.clientHeight + 2
            && scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 2;
        if (nearBottom) {
            this._setActive(enabledItems[enabledItems.length - 1].id, true);
            return;
        }
        const containerTop = scroller.getBoundingClientRect().top;
        const threshold = containerTop + this._getOffset() + 4;
        let currentId = enabledItems[0].id;
        for (const item of enabledItems) {
            const el = this._findTarget(item.id);
            if (!el) {
                continue;
            }
            if (el.getBoundingClientRect().top <= threshold) {
                currentId = item.id;
            }
            else {
                break;
            }
        }
        this._setActive(currentId, true);
    }

    /**
     * --- 点击或外部调用定位到指定分区 ---
     * @param id 分区标识
     * @returns 无返回值
     */
    public scrollTo(id: string): void {
        const item = (this.props.items ?? []).find((entry) => entry.id === id);
        if (!item || item.disabled) {
            return;
        }
        this._bindScroller();
        this._setActive(id, true);
        this.emit('select', { 'id': id });
        const target = this._findTarget(id);
        const scroller = this.access.scroller;
        if (!target || !scroller) {
            return;
        }
        // --- 平滑滚动期间暂锁滚动监听，避免中途经过的分区短暂抢占高亮 ---
        if (this.access.lockTimer) {
            clickgo.task.removeTimer(this, this.access.lockTimer);
            this.access.lockTimer = 0;
        }
        this.access.locked = true;
        const scrollerRect = scroller.getBoundingClientRect();
        const targetRect = target.getBoundingClientRect();
        const nextTop = Math.max(0, scroller.scrollTop + (targetRect.top - scrollerRect.top) - this._getOffset());
        scroller.scrollTo({
            'top': nextTop,
            'behavior': 'smooth',
        });
        this.access.lockTimer = clickgo.task.createTimer(this, () => {
            this.access.locked = false;
            this.access.lockTimer = 0;
        }, 480, {
            'formId': this.formId,
            'count': 1,
        });
    }

    /**
     * --- 重新绑定滚动容器并按当前滚动位置刷新高亮 ---
     * @returns 无返回值
     */
    public refresh(): void {
        this.access.targetCache?.clear();
        this._bindScroller();
        this._syncActiveFromScroll();
    }

    /**
     * --- 挂载后绑定滚动容器并初始化高亮项 ---
     * @returns 无返回值
     */
    public onMounted(): void {
        if (this.props.modelValue) {
            this.active = this.props.modelValue;
        }
        else if (this.props.items?.length) {
            const first = this.props.items.find((item) => !item.disabled);
            if (first) {
                this.active = first.id;
            }
        }
        this.watch('items', () => {
            this.access.targetCache?.clear();
        });
        this.watch('container', () => {
            this.access.targetCache?.clear();
            this._bindScroller();
        });
        this._bindScroller();
        this._syncActiveFromScroll();
    }

    /**
     * --- 外部属性或容器更新后同步高亮与监听 ---
     * @returns 无返回值
     */
    public onUpdated(): void {
        if (this.props.modelValue && this.props.modelValue !== this.active) {
            this.active = this.props.modelValue;
        }
        const scroller = this.access.scroller;
        if (this.props.container !== this.access.boundContainer || !scroller?.isConnected) {
            this._bindScroller();
        }
    }

    /**
     * --- 卸载前移除滚动监听与定时锁 ---
     * @returns 无返回值
     */
    public onBeforeUnmount(): void {
        if (this.access.lockTimer) {
            clickgo.task.removeTimer(this, this.access.lockTimer);
            this.access.lockTimer = 0;
        }
        this._unbindScroller();
        this.access.targetCache = undefined;
    }

}
