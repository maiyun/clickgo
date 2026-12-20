import * as clickgo from 'clickgo';
export default class extends clickgo.control.AbstractControl {
    emits = {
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
    props = {
        'direction': 'h',
        'selection': false,
        'gesture': [],
        'scrollLeft': 0,
        'scrollTop': 0,
        'data': [],
        'sizes': {},
        'stripe': false,
    };
    /** --- 要显示的项目起、终下标 --- */
    showPos = {
        'start': 0,
        'end': 9
    };
    /** --- 当前框选的部分起终下标 --- */
    selectPos = {
        'start': 0,
        'end': 0
    };
    /** --- 非响应式运行态缓存，避免海量虚拟项坐标被 Vue 深度代理 --- */
    access = {
        'pos': [],
        'hasSizeWatch': false
    };
    /** --- 坐标版本号，pos 变更时递增以通知依赖项重算 --- */
    posVersion = 0;
    /** --- 每项的起终像素 --- */
    get pos() {
        void this.posVersion;
        return this.access.pos;
    }
    /** --- 未定义像素的对象的胖度（计算 dom 得出） --- */
    size = 0;
    /** --- 总胖度 --- */
    length = 0;
    /** --- flow 的 scroll left --- */
    scrollLeftData = 0;
    /** --- flow 的 scroll top --- */
    scrollTopData = 0;
    /** --- flow 的 client width --- */
    clientWidth = 0;
    /** --- flow 的 client height --- */
    clientHeight = 0;
    /** --- watch 的最外层的 padding 的四个距离 --- */
    padding = {
        'top': 0,
        'right': 0,
        'bottom': 0,
        'left': 0
    };
    /**
     * --- 格式化后的 data，主要针对 data 传输的是个 number 的情况 ---
     */
    get dataFormat() {
        if (typeof this.props.data !== 'number') {
            return this.props.data;
        }
        const list = [];
        for (let i = 1; i <= this.props.data; ++i) {
            list.push(i);
        }
        return list;
    }
    /**
     * --- 获取同方向的 scroll 值 ---
     */
    get scrollComp() {
        return this.props.direction === 'v' ? this.scrollTopData : this.scrollLeftData;
    }
    /**
     * --- 获取同方向的 client 值 ---
     */
    get client() {
        return this.props.direction === 'v' ? this.clientHeight : this.clientWidth;
    }
    /** --- 横向虚拟列表是否使用 RTL inline 顺序 --- */
    get isRtl() {
        // --- 首次渲染尚未生成根元素，读取 element 会让 Vue 缓存空的 $el ---
        return this.props.direction === 'h' && this.localeDirection === 'rtl';
    }
    /**
     * --- 获取单虚拟项的 element 的 style 值 ---
     */
    get itemStyle() {
        return (index) => {
            return {
                'left': (this.props.direction === 'v' ?
                    this.padding.left + 'px' :
                    (this.isRtl ? undefined : (this.pos[index] ? this.pos[index].start + 'px' : '0px'))),
                'right': this.isRtl ? (this.pos[index] ? this.pos[index].start + 'px' : '0px') : undefined,
                'top': (this.props.direction === 'v' ?
                    (this.pos[index] ?
                        this.pos[index].start :
                        '0') :
                    this.padding.top) + 'px',
                'min-width': (this.props.direction === 'v' ?
                    `calc(100% - ${this.padding.left + this.padding.right}px)` :
                    undefined),
                'min-height': (this.props.direction === 'v' ?
                    undefined :
                    `calc(100% - ${this.padding.top + this.padding.bottom}px)`),
                'display': this.props.direction === 'v' ? undefined : 'flex'
            };
        };
    }
    // --- method ---
    /**
     * ---- 供外部调用的获取某项的 start 和 end 像素 ---
     * @param val 项下标
     */
    getPos(val) {
        return this.access.pos[val];
    }
    /**
     * --- 判断一个 item 项是否在一个 area 内 ---
     * @param i 项 index
     * @param area 区域像素
     */
    inArea(i, area) {
        const pos = this.access.pos[i];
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
     * @param _pos 旧 pos 的 item index 段
     * @param area 区域的像素段
     * @returns 新 pos 的 item index 段
     */
    getNewPos(_pos, area) {
        const list = this.access.pos;
        if (!list.length) {
            return { 'start': 0, 'end': 9, 'empty': true };
        }
        // --- 二分查找首个 end > area.start 的项 ---
        let lo = 0;
        let hi = list.length;
        while (lo < hi) {
            const mid = (lo + hi) >>> 1;
            if (list[mid].end > area.start) {
                hi = mid;
            }
            else {
                lo = mid + 1;
            }
        }
        if (lo >= list.length || list[lo].start >= area.end) {
            return { 'start': 0, 'end': 9, 'empty': true };
        }
        // --- 二分查找最后一个 start < area.end 的项 ---
        let endLo = lo;
        let endHi = list.length - 1;
        while (endLo < endHi) {
            const mid = (endLo + endHi + 1) >>> 1;
            if (list[mid].start < area.end) {
                endLo = mid;
            }
            else {
                endHi = mid - 1;
            }
        }
        return { 'start': lo, 'end': endLo, 'empty': false };
    }
    /**
     * --- 重新计算单项胖度和总 pos 位置 ---
     */
    refreshSize(force = false) {
        // --- 通用胖度是否发生了变化 ---
        let need = false;
        const el = this.element.querySelector('[data-cg-size="same"]');
        if (el) {
            const size = this.props.direction === 'h' ? el.offsetWidth : el.offsetHeight;
            if (size !== this.size) {
                this.size = size;
                need = true;
            }
        }
        const total = this.dataFormat.length;
        if (!force && !need && (this.access.pos.length === total)) {
            return;
        }
        // --- 重置所有项的 pos ---
        const nextPos = [];
        /** --- 已计算的胖度 --- */
        let length = 0;
        const padding = this.props.direction === 'h' ? (this.isRtl ? this.padding.right : this.padding.left) : this.padding.top;
        for (let i = 0; i < total; ++i) {
            /** --- 当前项的胖度 --- */
            const isize = this.props.sizes[i] ?? this.size;
            nextPos.push({
                'start': length + padding,
                'end': length + isize + padding
            });
            length += isize;
        }
        this.access.pos = nextPos;
        this.length = length;
        ++this.posVersion;
        this.reShow(true);
    }
    /**
     * --- 根据视图情况决定显示哪些隐藏哪些 ---
     */
    reShow(force = false) {
        const rtn = this.getNewPos(this.showPos, {
            'start': this.scrollComp - 20,
            'end': this.scrollComp + this.client + 20
        });
        const changed = (this.showPos.start !== rtn.start) || (this.showPos.end !== rtn.end);
        this.showPos.start = rtn.start;
        this.showPos.end = rtn.end;
        if (!force && !changed && this.access.hasSizeWatch) {
            return;
        }
        this.nextTick().then(() => {
            // --- 获取正在监听中的对象 ---
            let el = this.element.querySelector('[data-cg-roindex]');
            if (el) {
                // --- 存在已绑定监听的 same  ---
                if (el.dataset.cgSize !== 'same') {
                    // --- 移除原监听 ---
                    clickgo.dom.unwatchSize(el);
                    this.access.hasSizeWatch = false;
                }
                else {
                    this.access.hasSizeWatch = true;
                    return;
                }
            }
            // --- 重新创建内部监听 ---
            el = this.element.querySelector('[data-cg-size="same"]');
            if (!el) {
                this.access.hasSizeWatch = false;
                return;
            }
            this.access.hasSizeWatch = true;
            clickgo.dom.watchSize(this, el, () => {
                if (el.dataset.cgSize !== 'same') {
                    // --- 虚拟化后有些 dom 被复用可能已经变了不是 same，此段监听无效 ---
                    return;
                }
                this.refreshSize();
            });
        });
    }
    /**
     * ---- scroll 事件响应 ---
     * @param val 响应值
     * @param pos 响应方向
     */
    updateScrollOffset(val, pos) {
        if (pos === 'left') {
            this.emit('update:scrollLeft', val);
            this.scrollLeftData = val;
            if (this.props.direction === 'h') {
                this.reShow();
            }
        }
        else {
            this.emit('update:scrollTop', val);
            this.scrollTopData = val;
            if (this.props.direction === 'v') {
                this.reShow();
            }
        }
    }
    clientwidth(v) {
        this.clientWidth = v;
        if (this.props.direction === 'h') {
            this.reShow();
        }
        this.emit('clientwidth', v);
    }
    clientheight(v) {
        this.clientHeight = v;
        if (this.props.direction === 'v') {
            this.reShow();
        }
        this.emit('clientheight', v);
    }
    onSelect(area) {
        const offset = this.props.direction === 'v' ? area.y : (this.isRtl ? this.element.scrollWidth - area.x - area.width : area.x);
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
        this.emit('select', area);
    }
    onMounted() {
        this.watch(() => [this.dataFormat, this.dataFormat.length], async () => {
            await this.nextTick();
            this.refreshSize();
        });
        this.watch('direction', async () => {
            await this.nextTick();
            this.refreshSize();
        });
        this.watch('locale', async () => {
            // --- locale 会改变祖先 dir，需重建使用 left/right 的虚拟项内联样式 ---
            await this.nextTick();
            this.refreshSize(true);
        });
        // --- watch props 的 scroll 项 ---
        this.watch('scrollLeft', () => {
            if (this.props.direction === 'h' && this.scrollLeftData !== this.propInt('scrollLeft')) {
                this.scrollLeftData = this.propInt('scrollLeft');
                this.reShow();
            }
        });
        this.watch('scrollTop', () => {
            if (this.props.direction === 'v' && this.scrollTopData !== this.propInt('scrollTop')) {
                this.scrollTopData = this.propInt('scrollTop');
                this.reShow();
            }
        });
        this.watch('sizes', () => {
            this.refreshSize(true);
        });
        // --- 监听 padding ---
        clickgo.dom.watchStyle(this.element, ['padding-top', 'padding-right', 'padding-bottom', 'padding-left', 'font'], (n, v) => {
            switch (n) {
                case 'padding-top': {
                    this.padding.top = parseInt(v);
                    break;
                }
                case 'padding-right': {
                    this.padding.right = parseInt(v);
                    break;
                }
                case 'padding-bottom': {
                    this.padding.bottom = parseInt(v);
                    break;
                }
                case 'padding-left': {
                    this.padding.left = parseInt(v);
                    break;
                }
            }
            this.refreshSize();
        }, true);
    }
}
