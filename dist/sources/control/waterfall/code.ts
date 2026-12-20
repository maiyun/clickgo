import * as clickgo from 'clickgo';

export default class extends clickgo.control.AbstractControl {

    public emits = {
        /** --- 滚动条滚动事件 --- */
        'scroll': null
    };

    public props: {
        /** --- 瀑布流的数据源。为了通用性使用 any 数组 --- */
        'data': any[];
        /** --- 列间距和行间距 --- */
        'gap': number | string;
        /** --- 显示列数 --- */
        'columns': number | string;
        /** --- 每个列表项高度的映射对象，key 可以是 id 或索引，value 为对应像素高度 --- */
        'sizes': Record<string, number | undefined>;
    } = {
            'data': [],
            'gap': 10,
            'columns': 2,
            'sizes': {}
        };

    /** --- 非响应式布局缓存，避免大量定位对象被 Vue 代理 --- */
    public access: {
        'itemPositions': Array<{ 'left': number; 'top': number; 'width': number; 'height': number; }>;
        'columnItems': number[][];
    } = {
            'itemPositions': [],
            'columnItems': []
        };

    /** --- 布局版本号，用于在不代理 itemPositions 的前提下通知模板刷新样式 --- */
    public layoutVersion: number = 0;

    /** --- 内部记录各列的高度 --- */
    public columnHeights: number[] = [];

    /** --- 内部记录每个元素的计算位置信息 --- */
    public get itemPositions(): Array<{ 'left': number; 'top': number; 'width': number; 'height': number; }> {
        void this.layoutVersion;
        return this.access.itemPositions;
    }

    /** --- 内容的真实滚动 Top --- */
    public scrollTopData: number = 0;

    /** --- 视口的有效高度 --- */
    public clientHeight: number = 0;

    /** --- 视口的总宽度 --- */
    public clientWidth: number = 0;

    /** --- 内部容纳所有被定位元素所需的总高度 --- */
    public totalHeight: number = 0;

    /**
     * --- 要显示的项目起、终下标 ---
     */
    public renderList: number[] = [];

    /** --- 内部 DOM 的 padding --- */
    public padding = {
        'top': 0,
        'right': 0,
        'bottom': 0,
        'left': 0
    };

    /**
     * --- 处理滚动事件并更新虚拟渲染列表 ---
     * @param e 滚动事件对象
     */
    public onScroll(e: Event): void {
        const target = e.target as HTMLElement;
        this.scrollTopData = target.scrollTop;
        this.updateRenderList();
        this.emit('scroll', e);
    }

    /**
     * --- 根据当前滚动区域计算需要渲染的下标列表 ---
     * @returns 无返回值
     */
    public updateRenderList(): void {
        const topView = this.scrollTopData;
        const bottomView = topView + this.clientHeight;
        const buffer = this.clientHeight * 0.5;
        const minTop = topView - buffer;
        const maxBottom = bottomView + buffer;

        const positions = this.access.itemPositions;
        const columnItems = this.access.columnItems;
        const newRenderList: number[] = [];

        for (const col of columnItems) {
            if (!col.length) {
                continue;
            }
            // --- 单列内元素的 top 与 bottom 均严格递增，二分定位首个进入缓冲区的元素 ---
            let lo = 0;
            let hi = col.length;
            while (lo < hi) {
                const mid = (lo + hi) >>> 1;
                const pos = positions[col[mid]];
                if (pos.top + pos.height <= minTop) {
                    lo = mid + 1;
                }
                else {
                    hi = mid;
                }
            }
            for (let k = lo; k < col.length; ++k) {
                const idx = col[k];
                const pos = positions[idx];
                if (pos.top >= maxBottom) {
                    break;
                }
                newRenderList.push(idx);
            }
        }
        if (columnItems.length > 1) {
            newRenderList.sort((a, b) => a - b);
        }

        if (newRenderList.length === this.renderList.length) {
            let same = true;
            for (let i = 0; i < newRenderList.length; ++i) {
                if (newRenderList[i] !== this.renderList[i]) {
                    same = false;
                    break;
                }
            }
            if (same) {
                return;
            }
        }
        this.renderList = newRenderList;
    }

    /**
     * --- 重新计算瀑布流布局 ---
     * @returns 无返回值
     */
    public computeLayout(): void {
        const colsRaw = typeof this.props.columns === 'string' ? parseInt(this.props.columns, 10) : this.props.columns;
        const gapRaw = typeof this.props.gap === 'string' ? parseInt(this.props.gap, 10) : this.props.gap;
        const cols = Number.isFinite(colsRaw) ? Math.floor(colsRaw) : 0;
        const gap = Number.isFinite(gapRaw) ? Math.max(gapRaw, 0) : 0;

        if (cols <= 0) {
            this.columnHeights = [];
            this.access.itemPositions = [];
            this.access.columnItems = [];
            this.totalHeight = this.padding.top + this.padding.bottom;
            ++this.layoutVersion;
            if (this.renderList.length > 0) {
                this.renderList = [];
            }
            return;
        }

        const colHeights = new Array<number>(cols).fill(0);
        const columnItems: number[][] = Array.from({ 'length': cols }, () => []);
        const data = this.props.data;
        const sizes = this.props.sizes;
        const positions: Array<{ 'left': number; 'top': number; 'width': number; 'height': number; }> = new Array(data.length);

        const availableWidth = Math.max(0, this.clientWidth - this.padding.left - this.padding.right);
        const itemWidthRaw = (availableWidth - gap * (cols - 1)) / cols;
        const itemWidth = Math.max(itemWidthRaw, 0);

        for (let i = 0; i < data.length; ++i) {
            const row = data[i];

            let minColIndex = 0;
            let minHeight = colHeights[0];
            for (let j = 1; j < cols; ++j) {
                if (colHeights[j] < minHeight) {
                    minColIndex = j;
                    minHeight = colHeights[j];
                }
            }

            const left = minColIndex * (itemWidth + gap) + this.padding.left;
            const top = colHeights[minColIndex] + this.padding.top;

            /** --- 假设预先从 sizes 传入了高度（或者用固定的 100 垫底） --- */
            const rowKey = typeof row === 'object' && row !== null && typeof row.id !== 'undefined' ? String(row.id) : i.toString();
            const itemHeight = sizes[rowKey];
            const h = typeof itemHeight === 'number' && itemHeight > 0 ? itemHeight : 100;

            positions[i] = {
                'left': left,
                'top': top,
                'width': itemWidth,
                'height': h
            };
            columnItems[minColIndex].push(i);

            colHeights[minColIndex] += h + gap;
        }

        let maxHei = 0;
        for (let j = 0; j < cols; ++j) {
            if (colHeights[j] > maxHei) {
                maxHei = colHeights[j];
            }
        }
        if (data.length > 0) {
            maxHei = Math.max(maxHei - gap, 0);
        }
        this.columnHeights = colHeights;
        this.access.itemPositions = positions;
        this.access.columnItems = columnItems;
        this.totalHeight = maxHei + this.padding.top + this.padding.bottom;
        ++this.layoutVersion;
        this.updateRenderList();
    }

    /**
     * --- 挂载后初始化尺寸监听和属性监听 ---
     * @returns 无返回值
     */
    public onMounted(): void | Promise<void> {
        const style = window.getComputedStyle(this.element);
        this.padding.top = clickgo.tool.getNumber(style.paddingTop);
        this.padding.right = clickgo.tool.getNumber(style.paddingRight);
        this.padding.bottom = clickgo.tool.getNumber(style.paddingBottom);
        this.padding.left = clickgo.tool.getNumber(style.paddingLeft);

        this.clientWidth = this.element.clientWidth;
        this.clientHeight = this.element.clientHeight;
        this.computeLayout();

        clickgo.dom.watchSize(this, this.element, () => {
            this.clientWidth = this.element.clientWidth;
            this.clientHeight = this.element.clientHeight;
            this.computeLayout();
        });

        this.watch('data', () => {
            this.computeLayout();
        });

        this.watch(() => this.props.data.length, () => {
            this.computeLayout();
        });

        this.watch('sizes', () => {
            this.computeLayout();
        }, {
            'deep': true
        });

        this.watch('columns', () => {
            this.computeLayout();
        });

        this.watch('gap', () => {
            this.computeLayout();
        });
    }

}
