import * as clickgo from 'clickgo';
export default class extends clickgo.control.AbstractControl {
    emits = {
        'sort': null,
        'select': null,
        'itemclicked': null,
        'gesture': null,
        'update:modelValue': null
    };
    props = {
        'disabled': false,
        'must': true,
        'multi': false,
        'ctrl': true,
        'selection': false,
        'gesture': [],
        'scroll': 'auto',
        'sort': false,
        'split': false,
        'virtual': false,
        'fixed': undefined,
        'map': {},
        'data': [],
        'sizes': {},
        'modelValue': [],
        'mode': 'default'
    };
    /** --- 列头信息 --- */
    items = [];
    /** --- 计算属性，获取 items 的总数 --- */
    get itemsLength() {
        return this.items.length;
    }
    /** --- 方向变化版本，用于重新计算固定列的 DOM 下标 --- */
    fixedIndexVersion = 0;
    /** --- 物理左侧固定列的 DOM 下标；RTL 下首列位于物理右侧 --- */
    get fixedLeftIndex() {
        void this.fixedIndexVersion;
        return this.localeDirection === 'rtl' ? this.itemsLength - 1 : 0;
    }
    /** --- 物理右侧固定列的 DOM 下标；RTL 下首列位于物理右侧 --- */
    get fixedRightIndex() {
        void this.fixedIndexVersion;
        return this.localeDirection === 'rtl' ? 0 : this.itemsLength - 1;
    }
    /** --- item width 的映射 --- */
    widthMap = [];
    /** --- item min width 的映射 --- */
    minWidthMap = [];
    /** --- 当前的滚动位置 --- */
    scrollLeft = 0;
    /** --- 当前总宽度 --- */
    scrollWidth = 0;
    /** --- 当前可视宽度 --- */
    clientWidth = 0;
    /** --- 当前是否排序中，-1 为没有排序中 --- */
    nowSort = {
        'index': -1,
        'sort': 'desc'
    };
    /**
     * --- 最大可拖动的 scroll 左侧位置 ---
     */
    get maxScrollLeft() {
        return this.scrollWidth - this.clientWidth;
    }
    // --- 外部 ---
    arrowUp() {
        this.refs.gl.arrowUp();
    }
    arrowDown() {
        this.refs.gl.arrowDown();
    }
    // --- 子组件 ---
    /** --- 修改 header 的 label --- */
    setHeaderLabel(index, n) {
        const item = this.items[index];
        if (!item) {
            return;
        }
        item.label = n;
    }
    /** --- 修改 header 的宽度 --- */
    setHeaderWidth(index, width) {
        const item = this.items[index];
        if (item) {
            item.width = width;
        }
        this.widthMap[index] = width;
    }
    /** --- 修改 header 的最小宽度 --- */
    setHeaderMinWidth(index, minWidth) {
        this.minWidthMap[index] = minWidth;
    }
    /** --- 修改 header 的 sort --- */
    setHeaderSort(index, sort) {
        const item = this.items[index];
        if (!item) {
            return;
        }
        item.sort = sort;
    }
    // --- 内部 ---
    updateScrollLeft(sl) {
        if (!this.refs.header) {
            return;
        }
        clickgo.dom.setScrollInlineOffset(this.refs.header, sl);
        // --- 固定列仍使用公开的物理 left/right 语义判断阴影 ---
        this.scrollLeft = clickgo.dom.getScrollLeft(this.refs.header);
    }
    /** --- 是否已安排合并刷新表头 --- */
    _refreshHeaderPending = false;
    /** --- 是否已卸载 --- */
    _unmounted = false;
    /** --- 合并同一批次内的多次表头刷新请求 --- */
    scheduleRefreshHeader() {
        if (this._refreshHeaderPending || this._unmounted) {
            return;
        }
        this._refreshHeaderPending = true;
        this.nextTick().then(() => {
            this._refreshHeaderPending = false;
            if (this._unmounted) {
                return;
            }
            this.refreshHeader();
        }).catch(() => {
            this._refreshHeaderPending = false;
        });
    }
    /** --- 从行插槽更新列定义，保留相同列的手动宽度 --- */
    refreshHeader() {
        const items = [];
        const minWidths = [];
        for (const slot of this.slotsAll('default')) {
            const width = slot.props.width ? parseInt(slot.props.width) : 0;
            items.push({
                'key': slot.key ?? null,
                'label': slot.props.label ?? '',
                'width': width,
                'sort': slot.props.sort !== undefined ? clickgo.tool.getBoolean(slot.props.sort) : slot.props.sort
            });
            const minWidth = slot.props.minWidth ?? slot.props['min-width'];
            minWidths.push(minWidth ? parseInt(minWidth) : 50);
        }
        // --- 虚拟滚动挂载新行时也会刷新表头，只有列定义变化才重置宽度 ---
        const sameColumns = items.length === this.items.length && items.every((item, index) => {
            const previous = this.items[index];
            return item.key === previous.key && item.width === previous.width
                && (item.key !== null || item.label === previous.label);
        });
        this.items = items;
        this.minWidthMap = minWidths;
        if (!sameColumns) {
            this.widthMap = items.map(item => item.width);
        }
        this.checkNowSort();
    }
    /** --- 检测当前列已经不能 sort 了，但是目前还在 nowSort 当中 --- */
    checkNowSort() {
        if (this.nowSort.index === -1) {
            return;
        }
        for (let i = 0; i < this.items.length; ++i) {
            if (i !== this.nowSort.index) {
                continue;
            }
            const item = this.items[i];
            const sort = item.sort ?? this.propBoolean('sort');
            if (sort) {
                return;
            }
            break;
        }
        // --- 找到了但不是 sort 和没找到，都要重置 ---
        this.nowSort.index = -1;
        const event = {
            'go': true,
            preventDefault: function () {
                this.go = false;
            },
            'detail': {
                'index': -1,
                'label': '',
                'sort': 'desc'
            }
        };
        this.emit('sort', event);
    }
    // --- 头部项点击事件 ---
    headerClick(e, i) {
        clickgo.modules.pointer.click(e, () => {
            const item = this.items[i];
            const sort = item.sort ?? this.propBoolean('sort');
            if (!sort) {
                return;
            }
            const event = {
                'go': true,
                preventDefault: function () {
                    this.go = false;
                },
                'detail': {
                    'index': i,
                    'label': item.label,
                    'sort': 'desc'
                }
            };
            if (this.nowSort.index !== i) {
                this.emit('sort', event);
                if (!event.go) {
                    return;
                }
                this.nowSort.index = i;
                this.nowSort.sort = 'desc';
                return;
            }
            if (this.nowSort.sort === 'desc') {
                event.detail.sort = 'asc';
                this.emit('sort', event);
                if (!event.go) {
                    return;
                }
                this.nowSort.index = i;
                this.nowSort.sort = 'asc';
                return;
            }
            event.detail.index = -1;
            event.detail.label = '';
            this.emit('sort', event);
            if (!event.go) {
                return;
            }
            this.nowSort.index = -1;
        });
    }
    /** --- 拖动时按当前显示宽度固定各列，再调整拖住的列 --- */
    bindResize(e, i) {
        const el = e.currentTarget.parentNode;
        const header = el.parentElement;
        const widths = this.widthMap;
        const originalWidth = el.getBoundingClientRect().width;
        let started = false;
        clickgo.modules.pointer.resize(e, {
            'object': el,
            'border': this.localeDirection === 'rtl' ? 'l' : 'r',
            'minWidth': this.minWidthMap[i],
            'move': (left, top, width) => {
                if (this.widthMap !== widths || !el.isConnected) {
                    return;
                }
                if (!started) {
                    if (width === originalWidth) {
                        return;
                    }
                    // --- 先读取全部列宽，防止弹性列在拖动时重新分配空间 ---
                    const renderedWidths = Array.from(header.children, column => column.getBoundingClientRect().width);
                    widths.splice(0, widths.length, ...renderedWidths);
                    started = true;
                }
                widths[i] = width;
            },
        });
    }
    /** --- 当前列是否是固定模式，是的话当前列是固定在左侧还是右侧 --- */
    isFixed = {
        'left': undefined,
        'right': undefined,
    };
    onMounted() {
        this.watch('locale', async () => {
            // --- 固定列阴影判断使用物理 left，方向切换后重新读取 header 位置 ---
            await this.nextTick();
            ++this.fixedIndexVersion;
            if (!this.refs.header) {
                return;
            }
            this.scrollLeft = clickgo.dom.getScrollLeft(this.refs.header);
        });
        this.watch('sort', () => {
            this.checkNowSort();
        });
        // --- 重置 isFixed 数据 ---
        this.watch(() => {
            return (this.props.fixed ?? '') + '|' + this.itemsLength;
        }, () => {
            if (this.props.fixed === undefined) {
                this.isFixed.left = undefined;
                this.isFixed.right = undefined;
                return;
            }
            if (this.props.fixed === 'both') {
                this.isFixed.left = 'left';
                this.isFixed.right = 'right';
                return;
            }
            if (this.props.fixed === 'left') {
                this.isFixed.left = 'left';
                this.isFixed.right = undefined;
                return;
            }
            this.isFixed.left = undefined;
            this.isFixed.right = 'right';
        }, {
            'immediate': true
        });
        this.watch(() => this.propBoolean('split'), (split) => {
            if (!split) {
                this.widthMap = this.items.map(item => item.width);
            }
        });
    }
    onBeforeUnmount() {
        this._unmounted = true;
        this._refreshHeaderPending = false;
    }
}
