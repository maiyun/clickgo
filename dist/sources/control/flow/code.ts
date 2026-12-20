import * as clickgo from 'clickgo';

export default class extends clickgo.control.AbstractControl {

    public emits = {
        'gesture': null,
        'beforeselect': null,
        'afterselect': null,
        'select': null,
        'clientwidth': null,
        'clientheight': null,
        'scrollwidth': null,
        'scrollheight': null,

        'update:scrollLeft': null,
        'update:scrollTop': null
    };

    public props: {
        'direction': 'h' | 'v';
        'selection': boolean | string;
        'gesture': string[] | string;
        'gutter'?: number | string;

        'scrollLeft': number | string;
        'scrollTop': number | string;

        'stripe': boolean | string;
    } = {
            'direction': 'h',
            'selection': false,
            'gesture': [],
            'gutter': undefined,

            'scrollLeft': 0,
            'scrollTop': 0,

            'stripe': false,
        };

    public access: {
        /** --- 选框开始时的鼠标坐标原点相对于元素本身 --- */
        'selectionOrigin': { 'x': number; 'y': number; };
        /** --- 当前画选框时的指针坐标相对于屏幕 --- */
        'selectionCurrent': { 'x': number; 'y': number; 'quick': boolean; };
        /** --- 选框的 timer --- */
        'selectionTimer': number;
        /** --- 框选期间缓存容器与子项几何位置，避免读写交替触发布局抖动 --- */
        'selectionCache': {
            'rect': DOMRect;
            'scrollWidth': number;
            'scrollHeight': number;
            'isRtl': boolean;
            'positions': Array<{ 'start': number; 'end': number; }>;
        } | null;
    } = {
            'selectionOrigin': { 'x': 0, 'y': 0 },
            'selectionCurrent': { 'x': 0, 'y': 0, 'quick': false },
            'selectionTimer': 0,
            'selectionCache': null
        };

    /** --- 当前框选的部分起终下标 --- */
    public selectPos = {
        'start': 0,
        'end': 0
    };

    /**
     * --- 最大可拖动的 scroll 左侧位置 ---
     */
    public maxScrollLeft(): number {
        return this.element.scrollWidth - this.element.clientWidth;
    }

    /**
     * --- 最大可拖动的 scroll 顶部位置 ---
     */
    public maxScrollTop(): number {
        return this.element.scrollHeight - this.element.clientHeight;
    }

    /**
     * --- wrap 的 scroll 事件 ---
     */
    public onScroll(): void {
        // --- scroll left ---
        let sl = Math.round(clickgo.dom.getScrollInlineOffset(this.element));
        const msl = this.maxScrollLeft();
        if (sl > msl) {
            sl = msl;
        }
        if (this.propInt('scrollLeft') !== sl) {
            this.emit('update:scrollLeft', sl);
        }
        // --- scroll top ---
        let st = Math.round(this.element.scrollTop);
        const mst = this.maxScrollTop();
        if (st > mst) {
            st = mst;
        }
        if (this.propInt('scrollTop') !== st) {
            this.emit('update:scrollTop', st);
        }
        if (!this.access.selectionTimer) {
            return;
        }
        this.refreshSelection(clickgo.dom.is.shift, clickgo.dom.is.ctrl);
    }

    /**
     * --- 电脑的 wheel 事件，横向滚动不能被屏蔽 ---
     */
    public wheel(e: WheelEvent): void {
        clickgo.modules.pointer.gesture(e, (e, dir) => {
            switch (dir) {
                case 'top': {
                    if (this.element.scrollTop > 0) {
                        return -1;
                    }
                    else {
                        if (this.propArray('gesture').includes('top')) {
                            return 1;
                        }
                    }
                    break;
                }
                case 'bottom': {
                    if (Math.round(this.element.scrollTop) < this.maxScrollTop()) {
                        return -1;
                    }
                    else {
                        if (this.propArray('gesture').includes('bottom')) {
                            return 1;
                        }
                    }
                    break;
                }
                case 'left': {
                    if (clickgo.dom.getScrollLeft(this.element) > 0) {
                        return -1;
                    }
                    else {
                        if (this.propArray('gesture').includes('left')) {
                            return 1;
                        }
                    }
                    break;
                }
                default: {
                    if (Math.round(clickgo.dom.getScrollLeft(this.element)) < this.maxScrollLeft()) {
                        return -1;
                    }
                    else {
                        if (this.propArray('gesture').includes('right')) {
                            return 1;
                        }
                    }
                }
            }
            return 0;
        }, (dir) => {
            this.emit('gesture', dir);
        });
    }

    public down(e: PointerEvent): void {
        if ((e.target as HTMLElement).dataset.cgFlowDownCancel !== undefined || clickgo.dom.findParentByData(e.target as HTMLElement, 'cg-flow-down-cancel')) {
            return;
        }
        if (this.propBoolean('selection')) {
            const x: number = e.clientX;
            const y: number = e.clientY;
            // --- 鼠标手指只会响应一个，进行建立选区 ---
            clickgo.modules.pointer.down(e, {
                start: (): void => {
                    this.access.selectionCache = null;
                    const rect = this.element.getBoundingClientRect();
                    this.access.selectionOrigin.x = x - rect.left + clickgo.dom.getScrollLeft(this.element);
                    this.access.selectionOrigin.y = y - rect.top + this.element.scrollTop;
                    this.refs.selection.style.opacity = '1';
                    this.access.selectionCurrent.x = x;
                    this.access.selectionCurrent.y = y;
                    this.access.selectionTimer = clickgo.task.onFrame(this, () => {
                        const rect = this.element.getBoundingClientRect();
                        // --- 横向 ---
                        if (this.access.selectionCurrent.x < rect.left) {
                            // --- 向左滚动 ---
                            const scrollLeft = clickgo.dom.getScrollLeft(this.element);
                            if (scrollLeft > 0) {
                                /** --- 差值 --- */
                                const x = rect.left - this.access.selectionCurrent.x;
                                /** --- 移动的距离 --- */
                                let dist = 0;
                                // --- 判断是否是 quick 模式，将加速滚动 ---
                                if (this.access.selectionCurrent.quick) {
                                    dist = x / 2;
                                    this.access.selectionCurrent.quick = false;
                                }
                                else {
                                    dist = x / 5;
                                }
                                if (scrollLeft - dist < 0) {
                                    dist = scrollLeft;
                                }
                                clickgo.dom.setScrollLeft(this.element, scrollLeft - dist);
                                this.emit('update:scrollLeft', Math.round(clickgo.dom.getScrollInlineOffset(this.element)));
                            }
                        }
                        else if (this.access.selectionCurrent.x > rect.right) {
                            const maxLeft = this.maxScrollLeft();
                            // --- 向右滚动 ---
                            const scrollLeft = clickgo.dom.getScrollLeft(this.element);
                            if (scrollLeft < maxLeft) {
                                /** --- 差值 --- */
                                const x = this.access.selectionCurrent.x - rect.right;
                                /** --- 移动的距离 --- */
                                let dist = 0;
                                // --- 判断是否是 quick 模式，将加速滚动 ---
                                if (this.access.selectionCurrent.quick) {
                                    dist = x / 2;
                                    this.access.selectionCurrent.quick = false;
                                }
                                else {
                                    dist = x / 5;
                                }
                                if (scrollLeft + dist > maxLeft) {
                                    dist = maxLeft - scrollLeft;
                                }
                                clickgo.dom.setScrollLeft(this.element, scrollLeft + dist);
                                this.emit('update:scrollLeft', Math.round(clickgo.dom.getScrollInlineOffset(this.element)));
                            }
                        }
                        // --- 纵向 ---
                        if (this.access.selectionCurrent.y < rect.top) {
                            // --- 向上滚动 ---
                            if (this.element.scrollTop > 0) {
                                /** --- 差值 --- */
                                const y = rect.top - this.access.selectionCurrent.y;
                                /** --- 移动的距离 --- */
                                let dist = 0;
                                // --- 判断是否是 quick 模式，将加速滚动 ---
                                if (this.access.selectionCurrent.quick) {
                                    dist = y / 2;
                                    this.access.selectionCurrent.quick = false;
                                }
                                else {
                                    dist = y / 5;
                                }
                                if (this.element.scrollTop - dist < 0) {
                                    dist = this.element.scrollTop;
                                }
                                this.element.scrollTop -= dist;
                                this.emit('update:scrollTop', Math.round(this.element.scrollTop));
                            }
                        }
                        else if (this.access.selectionCurrent.y > rect.bottom) {
                            const maxTop = this.maxScrollTop();
                            // --- 向下滚动 ---
                            if (this.element.scrollTop < maxTop) {
                                /** --- 差值 --- */
                                const y = this.access.selectionCurrent.y - rect.bottom;
                                /** --- 移动的距离 --- */
                                let dist = 0;
                                // --- 判断是否是 quick 模式，将加速滚动 ---
                                if (this.access.selectionCurrent.quick) {
                                    dist = y / 2;
                                    this.access.selectionCurrent.quick = false;
                                }
                                else {
                                    dist = y / 5;
                                }
                                if (this.element.scrollTop + dist > maxTop) {
                                    dist = maxTop - this.element.scrollTop;
                                }
                                this.element.scrollTop += dist;
                                this.emit('update:scrollTop', Math.round(this.element.scrollTop));
                            }
                        }
                    }, {
                        'formId': this.formId
                    });
                    this.emit('beforeselect');
                },
                move: (ne: MouseEvent | TouchEvent): void => {
                    const nx: number = (ne instanceof MouseEvent) ? ne.clientX : ne.touches[0].clientX;
                    const ny: number = (ne instanceof MouseEvent) ? ne.clientY : ne.touches[0].clientY;
                    // --- 更新自动滚动需要用到的坐标信息 ---
                    this.access.selectionCurrent.x = nx;
                    this.access.selectionCurrent.y = ny;
                    this.access.selectionCurrent.quick = true;
                    // --- 更新 selection 区域 ---
                    this.refreshSelection(ne.shiftKey, ne.ctrlKey);
                },
                end: () => {
                    this.refs.selection.style.opacity = '0';
                    this.refs.selection.style.left = '0px';
                    this.refs.selection.style.top = '0px';
                    this.refs.selection.style.width = '1px';
                    this.refs.selection.style.height = '1px';
                    clickgo.task.offFrame(this, this.access.selectionTimer);
                    this.access.selectionTimer = 0;
                    this.access.selectionCache = null;
                    this.emit('afterselect');
                }
            });
        }
        else {
            clickgo.modules.pointer.gesture(e, (ne, dir) => {
                switch (dir) {
                    case 'top': {
                        if (this.element.scrollTop > 0) {
                            return -1;
                        }
                        else {
                            if (this.propArray('gesture').includes('top')) {
                                return 1;
                            }
                        }
                        break;
                    }
                    case 'bottom': {
                        if (Math.round(this.element.scrollTop) < this.maxScrollTop()) {
                            return -1;
                        }
                        else {
                            if (this.propArray('gesture').includes('bottom')) {
                                return 1;
                            }
                        }
                        break;
                    }
                    case 'left': {
                        if (clickgo.dom.getScrollLeft(this.element) > 0) {
                            return -1;
                        }
                        else {
                            if (this.propArray('gesture').includes('left')) {
                                return 1;
                            }
                        }
                        break;
                    }
                    default: {
                        if (Math.round(clickgo.dom.getScrollLeft(this.element)) < this.maxScrollLeft()) {
                            return -1;
                        }
                        else {
                            if (this.propArray('gesture').includes('right')) {
                                return 1;
                            }
                        }
                    }
                }
                return 0;
            }, (dir) => {
                this.emit('gesture', dir);
            });
        }
    }

    /** --- 构建并缓存框选所需的容器尺寸与子项逻辑位置，确保所有布局读取集中在一处 --- */
    private _ensureSelectionCache(): NonNullable<typeof this.access.selectionCache> {
        if (this.access.selectionCache) {
            return this.access.selectionCache;
        }
        const rect = this.element.getBoundingClientRect();
        const scrollWidth = this.element.scrollWidth;
        const scrollHeight = this.element.scrollHeight;
        const isRtl = this.props.direction === 'h' && clickgo.dom.isRtl(this.element);
        const positions: Array<{ 'start': number; 'end': number; }> = [];
        const children = this.element.children;
        for (const child of children) {
            const el = child as HTMLDivElement;
            if (el.className.includes('selection')) {
                break;
            }
            if (this.props.direction === 'h') {
                const left = el.offsetLeft;
                const right = left + el.offsetWidth;
                positions.push(isRtl ? {
                    'start': scrollWidth - right,
                    'end': scrollWidth - left
                } : {
                    'start': left,
                    'end': right
                });
            }
            else {
                const top = el.offsetTop;
                positions.push({
                    'start': top,
                    'end': top + el.offsetHeight
                });
            }
        }
        this.access.selectionCache = {
            'rect': rect,
            'scrollWidth': scrollWidth,
            'scrollHeight': scrollHeight,
            'isRtl': isRtl,
            'positions': positions
        };
        return this.access.selectionCache;
    }

    // --- 当 scroll 触发或者手动 move 后，需要刷新 selection area 区域 ---
    public refreshSelection(shift: boolean = false, ctrl: boolean = false): void {
        if (!this.access.selectionTimer) {
            return;
        }
        // --- 先完成全部布局读取与命中计算，最后再写入选框样式，避免强制同步布局 ---
        const cache = this._ensureSelectionCache();
        const rect = cache.rect;
        /** --- 相对实际内容的 x 坐标 --- */
        const x = this.access.selectionCurrent.x - rect.left + clickgo.dom.getScrollLeft(this.element);
        /** --- 相对实际内容的 y 坐标 --- */
        const y = this.access.selectionCurrent.y - rect.top + this.element.scrollTop;
        /** --- 要显示的区域 --- */
        const area = {
            'start': 0,
            'end': 0,
            'empty': false,

            'x': 0,
            'y': 0,
            'width': 0,
            'height': 0,
            'shift': shift,
            'ctrl': ctrl
        };
        if (x >= this.access.selectionOrigin.x) {
            // --- 右 ---
            area.x = Math.round(this.access.selectionOrigin.x);
            area.width = Math.round(x - this.access.selectionOrigin.x);
            const maxWidth = cache.scrollWidth - area.x;
            if (area.width > maxWidth) {
                area.width = maxWidth;
            }
        }
        else {
            // --- 左 ---
            area.x = Math.round(x);
            if (area.x < 0) {
                area.x = 0;
            }
            area.width = Math.round(this.access.selectionOrigin.x - area.x);
        }
        // --- y ---
        if (y >= this.access.selectionOrigin.y) {
            // --- 下 ---
            area.y = Math.round(this.access.selectionOrigin.y);
            area.height = Math.round(y - this.access.selectionOrigin.y);
            const maxHeight = cache.scrollHeight - area.y;
            if (area.height > maxHeight) {
                area.height = maxHeight;
            }
        }
        else {
            // --- 上 ---
            area.y = Math.round(y);
            if (area.y < 0) {
                area.y = 0;
            }
            area.height = Math.round(this.access.selectionOrigin.y - area.y);
        }
        // --- 查看选中了哪些子项 ---
        const offset = this.props.direction === 'v' ? area.y : (cache.isRtl ? cache.scrollWidth - area.x - area.width : area.x);
        const length = this.props.direction === 'v' ? area.height : area.width;
        const rtn = this.getNewPos(this.selectPos, {
            'start': offset,
            'end': offset + length
        });
        this.selectPos.start = rtn.start;
        this.selectPos.end = rtn.end;
        area.start = rtn.start;
        area.end = rtn.end;
        area.empty = rtn.empty;
        // --- 全部读取完毕后再统一写入选框样式 ---
        this.refs.selection.style.left = area.x.toString() + 'px';
        this.refs.selection.style.top = area.y.toString() + 'px';
        this.refs.selection.style.width = area.width.toString() + 'px';
        this.refs.selection.style.height = area.height.toString() + 'px';
        // --- 响应 select 事件 ---
        this.emit('select', area);
    }

    /**
     * ---- 供外部调用的获取某项的 start 和 end 像素 ---
     * @param val 项下标
     */
    public getPos(val: number): { 'start': number; 'end': number; } | undefined {
        const el = this.element.children[val] as HTMLDivElement;
        if (!el) {
            return undefined;
        }
        if (el.className.includes('selection')) {
            return undefined;
        }
        return this.props.direction === 'h' ? {
            'start': el.offsetLeft,
            'end': el.offsetLeft + el.offsetWidth
        } : {
            'start': el.offsetTop,
            'end': el.offsetTop + el.offsetHeight
        };
    }

    /**
     * --- 获取用于框选判断的逻辑 inline 位置；公开 getPos 保持物理 left 语义 ---
     * @param val 项下标
     * @returns 逻辑位置
     */
    public getSelectionPos(val: number): { 'start': number; 'end': number; } | undefined {
        if (this.access.selectionCache) {
            return this.access.selectionCache.positions[val];
        }
        const pos = this.getPos(val);
        if (!pos || this.props.direction !== 'h' || !clickgo.dom.isRtl(this.element)) {
            return pos;
        }
        return {
            'start': this.element.scrollWidth - pos.end,
            'end': this.element.scrollWidth - pos.start
        };
    }

    /**
     * --- 判断一个 item 项是否在一个 area 内 ---
     * @param i 项 index
     * @param area 区域像素
     */
    public inArea(i: number, area: { 'start': number; 'end': number; }): boolean {
        const pos = this.getSelectionPos(i);
        if (!pos) {
            return false;
        }
        if ((pos.end > area.start) && (pos.start < area.end)) {
            return true;
        }
        return false;
    }

    /**
     * --- 根据一个旧 pos 和新 area，来获得一个新在 area 当中的 pos 段 ---
     * @param pos 旧 pos 的 item index 段
     * @param area 区域的像素段
     * @returns 新 pos 的 item index 段
     */
    public getNewPos(pos: { 'start': number; 'end': number; }, area: { 'start': number; 'end': number; }): { 'start': number; 'end': number; 'empty': boolean; } {
        const rtn = { 'start': -1, 'end': -1, 'empty': false };
        /** --- 起项是否在新 area 区域内 --- */
        const startShow = this.inArea(pos.start, area);
        // --- 检测起始 ---
        if (startShow) {
            rtn.start = pos.start;
            // --- 起项在区域内，则往上找，看看上面还有没有显示 ---
            for (let i = pos.start - 1; i >= 0; --i) {
                if (this.inArea(i, area)) {
                    rtn.start = i;
                    continue;
                }
                // --- 一旦碰到没找到的，意味着到底了 ---
                break;
            }
        }
        else {
            // --- 起项不在区域内 ---
            let start = this.getSelectionPos(pos.start);
            if (!start) {
                // --- 起项不存在 ---
                if (pos.start === 0 || !this.getSelectionPos(0)) {
                    return { 'start': 0, 'end': 0, 'empty': true };
                }
                pos.start = 0;
                rtn.start = 0;
                start = this.getSelectionPos(0)!;
            }
            if (area.start > start.start) {
                // --- 区域顶部大于原起项的顶部 ---
                // --- 向下找 ---
                for (let i = pos.start + 1; i < this.element.children.length - 1; ++i) {
                    if (!this.inArea(i, area)) {
                        continue;
                    }
                    // --- 找到了，直接结束 ---
                    rtn.start = i;
                    break;
                }
                if (rtn.start === -1) {
                    // --- 找到最后都没找到，应该是 area 的区域远远大于目前存在的所有项的位置 ---
                    return { 'start': 0, 'end': 0, 'empty': true };
                }
            }
            else {
                // --- 区域顶部小于等于原起项的顶部 ---
                // --- 向上找 ---
                let found = false;
                for (let i = pos.start - 1; i >= 0; --i) {
                    if (!this.inArea(i, area)) {
                        if (found) {
                            // --- 找到了后又没找到了意味着到底了 ---
                            break;
                        }
                        continue;
                    }
                    // --- 找到了 ---
                    if (!found) {
                        found = true;
                    }
                    rtn.start = i;
                    if (rtn.end === -1) {
                        rtn.end = i;
                    }
                }
            }
        }
        // --- 如果没有找到起项，说明当前区域内没有项 ---
        if (rtn.start === -1) {
            return { 'start': 0, 'end': 0, 'empty': true };
        }
        if (rtn.end > -1) {
            return rtn;
        }
        // --- 要找终项 ---
        if (!this.getSelectionPos(pos.end)) {
            // --- 终项不存在，指定为起项 ---
            pos.end = rtn.start;
        }
        const endShow = this.inArea(pos.end, area);
        if (endShow) {
            rtn.end = pos.end;
            // --- 终项在区域内，则往下找，看看下面还有没有显示 ---
            for (let i = pos.end + 1; i < this.element.children.length - 1; ++i) {
                if (this.inArea(i, area)) {
                    rtn.end = i;
                    continue;
                }
                // --- 一旦碰到没找到的，意味着到底了 ---
                break;
            }
        }
        else {
            // --- 终项不在区域内 ---
            const end = this.getSelectionPos(pos.end)!;
            if (area.end < end.end) {
                // --- 区域底部小于终项的底部 ---
                // --- 向上找 ---
                for (let i = pos.end - 1; i >= 0; --i) {
                    if (!this.inArea(i, area)) {
                        continue;
                    }
                    // --- 找到了，直接结束 ---
                    rtn.end = i;
                    break;
                }
            }
            else {
                // --- 区域底部大于等于终项的底部 ---
                // --- 向下找 ---
                let found = false;
                for (let i = pos.end + 1; i < this.element.children.length - 1; ++i) {
                    if (!this.inArea(i, area)) {
                        if (found) {
                            // --- 找到了后又没找到了意味着到底了 ---
                            break;
                        }
                        continue;
                    }
                    // --- 找到了 ---
                    if (!found) {
                        found = true;
                    }
                    rtn.end = i;
                }
            }
        }
        return rtn;
    }

    public onMounted(): void {
        this.watch('scrollLeft', (): void => {
            const prop = this.propInt('scrollLeft');
            if (prop === Math.round(clickgo.dom.getScrollInlineOffset(this.element))) {
                return;
            }
            clickgo.dom.setScrollInlineOffset(this.element, prop);
            if (Math.round(clickgo.dom.getScrollInlineOffset(this.element)) !== prop) {
                // --- 设置失败，提交 element 实际的 scrollLeft ---
                this.emit('update:scrollLeft', clickgo.dom.getScrollInlineOffset(this.element));
            }
        });
        this.watch('scrollTop', (): void => {
            const prop = this.propInt('scrollTop');
            if (prop === Math.round(this.element.scrollTop)) {
                return;
            }
            this.element.scrollTop = prop;
            if (this.element.scrollTop !== prop) {
                // --- 设置失败，提交 element 实际的 scrollTop ---
                this.emit('update:scrollTop', this.element.scrollTop);
            }
        });

        // --- 大小改变，会影响 scroll offset、client，也会影响 length ---
        clickgo.dom.watchSize(this, this.element, () => {
            this.access.selectionCache = null;
            this.emit('clientwidth', this.element.clientWidth);
            this.emit('clientheight', this.element.clientHeight);
        }, true);

        // --- 内容改变 ---
        clickgo.dom.watchProperty(this.element, ['scrollWidth', 'scrollHeight'], (name, val) => {
            this.access.selectionCache = null;
            this.emit(name.toLowerCase(), val);
        }, true);

        // --- 对 scroll 位置进行归位 ---
        this.element.scrollTop = this.propInt('scrollTop');
        clickgo.dom.setScrollInlineOffset(this.element, this.propInt('scrollLeft'));
    }

}
