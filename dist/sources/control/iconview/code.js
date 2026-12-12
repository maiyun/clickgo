import * as clickgo from 'clickgo';
export default class extends clickgo.control.AbstractControl {
    emits = {
        'beforeselect': null,
        'select': null,
        'afterselect': null,
        'itemclicked': null,
        'open': null,
        'drop': null,
        'client': null,
        'gesture': null,
        'update:modelValue': null
    };
    props = {
        'disabled': false,
        'plain': false,
        'must': false,
        'multi': true,
        'ctrl': true,
        'selection': true,
        'gesture': [],
        'scroll': 'auto',
        'size': 100,
        'name': true,
        'badgePosition': 'bottom-start',
        'data': [],
        'modelValue': []
    };
    rand = '';
    /** --- 公共拖拽取消句柄随实例释放 --- */
    access = { 'drag': null };
    dragging = false;
    /** --- 当前控件是否有焦点 --- */
    focus = false;
    /** --- 可视高度像素 --- */
    client = 0;
    /** --- 总高度 --- */
    length = 0;
    /** --- 滚动位置 --- */
    offset = 0;
    /** --- client 宽度 --- */
    cw = 0;
    /** --- 选中的数据 --- */
    valueData = [];
    /** --- shift 多选框原点 index --- */
    shiftStart = 0;
    /** --- 选中框当前已选中的序列列表 --- */
    selectValues = [];
    /** --- 选择之前的数据列表 --- */
    beforeSelectValues = [];
    /** --- 是否正在框选 --- */
    isSelectStart = false;
    /** --- 右侧的 scroll 是否在显示状态 --- */
    scrollShow = true;
    /** --- 固定格宽只在容器不足一格时收窄，余下空间保留在行尾。 --- */
    get cellWidth() {
        return Math.max(1, Math.min(this.cw, this.propInt('size') + 80));
    }
    /** --- 一行的图标个数，与显示和框选共用同一格宽。 --- */
    get rowCount() {
        return Math.max(1, Math.floor(this.cw / this.cellWidth));
    }
    /** --- 所有图标读取后的结果 --- */
    iconsData = [];
    /** --- data 变更次数 --- */
    dataCount = 0;
    /** --- 判断值是否处于已经被选中的状态 --- */
    get isSelected() {
        return (value) => {
            return this.valueData.includes(value);
        };
    }
    /** --- 将时间戳转换为字符串 --- */
    get timeFormat() {
        return (time) => {
            const d = new Date(time * 1000);
            return (this.propInt('size') >= 128 ? d.getFullYear().toString() + '-' : '') +
                (d.getMonth() + 1).toString().padStart(2, '0') + '-' +
                d.getDate().toString().padStart(2, '0') + ' ' +
                d.getHours().toString().padStart(2, '0') + ':' + d.getMinutes().toString().padStart(2, '0');
        };
    }
    /** --- 宽度改变时触发的事件 --- */
    clientwidth(cw) {
        this.cw = cw;
    }
    /** --- 处理后的 data --- */
    get dataComp() {
        const data = [];
        let rowNow = this.rowCount;
        const propData = clickgo.tool.clone(this.props.data);
        for (const item of propData) {
            ++rowNow;
            if (rowNow === this.rowCount + 1) {
                rowNow = 1;
                data.push([]);
            }
            item.type ??= 1;
            data[data.length - 1].push(item);
        }
        const remain = this.rowCount - rowNow;
        if (remain > 0) {
            for (let i = 0; i < remain; ++i) {
                data[data.length - 1].push({
                    'type': -1
                });
            }
        }
        return data;
    }
    /** --- 获取 icon 最终 data 字符串数据 --- */
    get getIconData() {
        return (path) => {
            const pre = path.slice(0, 6).toLowerCase();
            if (pre === 'file:/') {
                return path;
            }
            if (pre === 'http:/' || pre === 'https:' || pre.startsWith('data:')) {
                return path;
            }
            return this.iconsData[path] ?? '';
        };
    }
    /**
     * --- 计算单项角标的有效定位，优先取单项覆盖值，非法或缺失时回退到控件默认与 bottom-start ---
     * @param item 当前图标数据项
     * @returns 合法的逻辑角标定位值
     */
    getBadgePosition(item) {
        const valid = ['bottom-start', 'bottom-end', 'top-start', 'top-end'];
        if (item?.badgePosition && valid.includes(item.badgePosition)) {
            return item.badgePosition;
        }
        if (valid.includes(this.props.badgePosition)) {
            return this.props.badgePosition;
        }
        return 'bottom-start';
    }
    // --- 外面可调用 ---
    arrowUp() {
        // --- 选项向上移动 ---
        if (this.shiftStart === 0) {
            return;
        }
        /** --- 当前在第几行 --- */
        const row = Math.ceil((this.shiftStart + 1) / this.rowCount) - 1;
        /** --- 当前在第几列 --- */
        const rowNow = this.shiftStart % this.rowCount;
        if (row === 0) {
            return;
        }
        /** --- 不算本行之前的总 item --- */
        const prevRowCount = (row - 1) * this.rowCount;
        /** --- 新 item 位置 index --- */
        this.select(prevRowCount + rowNow);
    }
    arrowDown() {
        // --- 选项向下移动 ---
        if (this.shiftStart === this.props.data.length - 1) {
            return;
        }
        /** --- 当前在第几行(index) --- */
        const row = Math.ceil((this.shiftStart + 1) / this.rowCount) - 1;
        /** --- 当前在第几列 --- */
        const rowNow = this.shiftStart % this.rowCount;
        /** --- 总行数(index) --- */
        const allRow = Math.ceil(this.props.data.length / this.rowCount) - 1;
        if (row === allRow) {
            return;
        }
        /** --- 算本行之前的总 item --- */
        const nowRowCount = (row + 1) * this.rowCount;
        /** --- 新 item 位置 index --- */
        const newRowNow = nowRowCount + rowNow;
        if (!this.props.data[newRowNow]) {
            this.select(this.props.data.length - 1);
            return;
        }
        this.select(newRowNow);
    }
    arrowLeft() {
        if (this.shiftStart === 0) {
            return;
        }
        /** --- 当前在第几列 --- */
        const rowNow = this.shiftStart % this.rowCount;
        if (rowNow > 0) {
            this.select(this.shiftStart - 1);
            return;
        }
        /** --- 当前在第几行 --- */
        const row = Math.ceil((this.shiftStart + 1) / this.rowCount) - 1;
        if (row === 0) {
            return;
        }
        this.select(row * this.rowCount - 1);
    }
    arrowRight() {
        if (this.shiftStart === this.props.data.length - 1) {
            return;
        }
        /** --- 当前在第几列 --- */
        const rowNow = this.shiftStart % this.rowCount;
        if (rowNow < this.rowCount - 1) {
            if (!this.props.data[this.shiftStart + 1]) {
                return;
            }
            this.select(this.shiftStart + 1);
            return;
        }
        /** --- 当前在第几行(index) --- */
        const row = Math.ceil((this.shiftStart + 1) / this.rowCount) - 1;
        /** --- 总行数(index) --- */
        const allRow = Math.ceil(this.props.data.length / this.rowCount) - 1;
        if (row === allRow) {
            return;
        }
        this.select((row + 1) * this.rowCount);
    }
    // --- method ---
    /**
     * --- 检测 value 是否合法 ---
     */
    checkValue() {
        if (!this.props.data.length) {
            return;
        }
        let change = false;
        /** --- 当前数据最大的 index --- */
        const dataMaxIndex = this.props.data.length - 1;
        // --- 检测是否是单项，但却包含了多项值 ---
        if (!this.propBoolean('multi') && (this.valueData.length > 1)) {
            change = true;
            this.valueData.splice(1);
            this.shiftStart = this.valueData[0];
        }
        // --- 检测剔除超出的值 ---
        for (let i = 0; i < this.valueData.length; ++i) {
            if (this.valueData[i] > dataMaxIndex) {
                // --- 超出 ---
                change = true;
                if (this.shiftStart === this.valueData[i]) {
                    this.shiftStart = i > 0 ? (this.valueData[0] ?? 0) : 0;
                }
                this.valueData.splice(i, 1);
                --i;
            }
        }
        // --- 检测是否必须，但却没选择（或在上面被剔除了） ---
        if (this.propBoolean('must') && (this.valueData.length === 0)) {
            change = true;
            this.valueData = [0];
            this.shiftStart = this.valueData[0];
        }
        if (change) {
            this.emit('update:modelValue', this.valueData);
        }
    }
    /**
     * --- 选择一个值 ---
     * @param value 值
     * @param shift 是否 shift
     * @param ctrl 是否 ctrl
     */
    select(value, shift = false, ctrl = false) {
        let change = false;
        if (value < -1) {
            value = -1;
        }
        if (this.propBoolean('must') && value === -1) {
            // --- 必须选择，但是却传入了 -1，则什么也不干 ---
            return;
        }
        const canSelect = (i) => {
            if (!this.props.data[i]) {
                return false;
            }
            return true;
        };
        if (!shift && !ctrl) {
            // --- 单选 ---
            if (value === -1) {
                // --- 清除 ---
                if (this.valueData.length > 0) {
                    change = true;
                    this.valueData = [];
                }
            }
            else {
                // --- 选择 ---
                if (this.valueData.length > 1 || this.valueData.length === 0) {
                    // --- 只选择一个，但现在有多个，则重置为一个 ---
                    if (canSelect(value)) {
                        change = true;
                        this.valueData = [value];
                        this.shiftStart = value;
                    }
                }
                else {
                    // --- 只有一个，看看是不是选择的 ---
                    if (this.valueData[0] !== value) {
                        if (canSelect(value)) {
                            change = true;
                            this.valueData[0] = value;
                            this.shiftStart = value;
                        }
                    }
                }
            }
        }
        else {
            // --- 多选 ---
            if (value === -1) {
                // --- 按住 shift 或 ctrl 时则什么也不处理 ---
            }
            else {
                // --- 选择值了 ---
                if (shift) {
                    // --- 判断要不要改值 ---
                    const valueData = [];
                    if (value > this.shiftStart) {
                        for (let k = this.shiftStart; k <= value; ++k) {
                            if (!canSelect(k)) {
                                continue;
                            }
                            change = true;
                            valueData.push(k);
                        }
                    }
                    else {
                        for (let k = this.shiftStart; k >= value; --k) {
                            if (!canSelect(k)) {
                                continue;
                            }
                            change = true;
                            valueData.push(k);
                        }
                    }
                    if ((valueData.length !== this.valueData.length)
                        || !valueData.every((item) => this.valueData.includes(item))) {
                        change = true;
                        this.valueData = valueData;
                    }
                }
                else {
                    // --- ctrl ---
                    const indexOf = this.valueData.indexOf(value);
                    if (indexOf > -1) {
                        // --- 选择已经存在的值 ---
                        if (!this.propBoolean('must') || (this.valueData.length > 1)) {
                            change = true;
                            this.valueData.splice(indexOf, 1);
                            this.shiftStart = value;
                        }
                    }
                    else {
                        // --- 选择不存在的值 ---
                        if (canSelect(value)) {
                            change = true;
                            this.shiftStart = value;
                            if (this.propBoolean('multi')) {
                                this.valueData.push(value);
                            }
                            else {
                                this.valueData = [value];
                            }
                        }
                    }
                }
            }
        }
        if (change) {
            this.emit('update:modelValue', this.valueData);
        }
    }
    // --- flow 的鼠标或手指 down 事件 ---
    down(e) {
        // --- 若正在显示菜单则隐藏 ---
        if (this.refs.flow.$el.dataset.cgPopOpen !== undefined) {
            clickgo.form.hidePop();
        }
        // --- click 空白处取消选择 ---
        if (!this.propBoolean('must')) {
            if ((e.target.dataset.cgItem === undefined) && !clickgo.dom.findParentByData(e.target, 'cg-item')) {
                // --- 当前点击的是空白处 ---
                clickgo.modules.pointer.click(e, () => {
                    this.select(-1, e.shiftKey, e.ctrlKey);
                });
            }
        }
        // --- 长按触发 contextmenu ---
        clickgo.modules.pointer.menu(e, () => {
            if (!this.propBoolean('must')) {
                if ((e.target.dataset.cgItem === undefined) && !clickgo.dom.findParentByData(e.target, 'cg-item')) {
                    // --- 当前点击的是空白处 ---
                    this.select(-1);
                }
            }
            if (this.valueData.length > 0) {
                clickgo.form.showPop(this.refs.flow.$el, this.refs.itempop, e);
            }
            else {
                clickgo.form.showPop(this.refs.flow.$el, this.refs.pop, e);
            }
        });
    }
    // --- 长按 item 选中自己，和通用事件 ---
    itemDown(e, dindex, value) {
        // --- 弹出菜单事件设定选中 ---
        const v = dindex * this.rowCount + value;
        clickgo.modules.pointer.menu(e, () => {
            if (this.isSelected(v)) {
                return;
            }
            this.select(v, e.shiftKey, (!this.propBoolean('ctrl') && this.propBoolean('multi')) ? true : e.ctrlKey);
        });
        clickgo.modules.pointer.click(e, () => {
            this.select(v, e.shiftKey, (!this.propBoolean('ctrl') && this.propBoolean('multi')) ? true : e.ctrlKey);
            // --- 上报点击事件 ---
            const event = {
                'detail': {
                    'event': e,
                    'value': value
                }
            };
            this.emit('itemclicked', event);
        });
        // --- 拖拽 ---
        this.access.drag?.();
        this.access.drag = clickgo.modules.pointer.drag(e, e.currentTarget, {
            'start': () => {
                if (!this.isSelected(v)) {
                    this.select(v);
                }
                this.dragging = true;
                const list = [];
                for (const v of this.valueData) {
                    list.push({
                        ...this.props.data[v],
                        'index': v,
                        'type': this.props.data[v].type,
                        'path': this.props.data[v].path
                    });
                }
                clickgo.modules.pointer.setDragData({
                    'rand': this.rand,
                    'type': 'fs',
                    'list': list,
                });
                for (const item of this.element.querySelectorAll('[data-cg-item][aria-selected="true"]')) {
                    item.removeAttribute('data-drop');
                }
            },
            'finish': () => {
                this.access.drag = null;
                this.dragging = false;
            }
        });
        // --- 双击 ---
        clickgo.modules.pointer.dblClick(e, () => {
            const event = {
                'detail': {
                    'value': [value]
                }
            };
            this.emit('open', event);
        });
    }
    // --- 整个控件的键盘事件 ---
    keydown(e) {
        if (!['ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight', 'Enter'].includes(e.key)) {
            return;
        }
        e.preventDefault();
        if (e.key === 'ArrowUp') {
            this.arrowUp();
        }
        else if (e.key === 'ArrowDown') {
            this.arrowDown();
        }
        else if (e.key === 'ArrowLeft') {
            if (clickgo.dom.isRtl(this.element)) {
                this.arrowRight();
            }
            else {
                this.arrowLeft();
            }
        }
        else if (e.key === 'ArrowRight') {
            if (clickgo.dom.isRtl(this.element)) {
                this.arrowLeft();
            }
            else {
                this.arrowRight();
            }
        }
        else {
            // --- Enter ---
            if (!this.valueData.length) {
                return;
            }
            const event = {
                'detail': {
                    'value': clickgo.tool.clone(this.valueData)
                }
            };
            this.emit('open', event);
        }
    }
    /** --- 拖拽操作响应 --- */
    drop(e, dindex, index) {
        if (this.propBoolean('disabled') || !e.detail?.value || (typeof e.detail.value !== 'object')) {
            return;
        }
        if ((e.detail.value.type !== 'fs') || !Array.isArray(e.detail.value.list)) {
            return;
        }
        const list = [];
        for (const item of e.detail.value.list) {
            if (!item || (typeof item !== 'object')) {
                continue;
            }
            list.push({
                'index': item.index ?? 0,
                'type': item.type ?? -1,
                'path': item.path ?? ''
            });
        }
        const tov = dindex < 0 ? -1 : dindex * this.rowCount + index;
        if (!list.length || ((e.detail.value.rand === this.rand) && list.some(item => item.index === tov))) {
            return;
        }
        const event = {
            'detail': {
                'event': e.detail.event,
                'self': e.detail.value.rand === this.rand ? true : false,
                'from': list,
                'to': {
                    'index': tov,
                    'type': this.props.data[tov]?.type ?? -1,
                    'path': this.props.data[tov]?.path ?? ''
                }
            }
        };
        this.emit('drop', event);
    }
    // --- 当出现了选区 ---
    onBeforeSelect() {
        this.isSelectStart = true;
        this.selectValues = [];
        this.beforeSelectValues = this.valueData;
        this.emit('beforeselect');
    }
    onSelect(area) {
        // --- 判断同行有哪些可能要被选中的 index ---
        /** --- 列宽度 --- */
        const cellw = this.cellWidth;
        // --- RTL 从右侧起排，空余宽度在左侧，不能继续按整行均分换算。 ---
        const x = clickgo.dom.isRtl(this.element) ? this.cw - area.x - area.width : area.x;
        const empty = Boolean(area.empty) || (x >= this.rowCount * cellw) || (x + area.width < 0);
        const cellStart = Math.min(this.rowCount - 1, Math.max(0, Math.floor(x / cellw)));
        const cellEnd = Math.min(this.rowCount - 1, Math.max(0, Math.floor((x + area.width) / cellw)));
        if (this.propBoolean('multi')) {
            // --- 多行 ---
            if (area.shift || area.ctrl) {
                if (empty) {
                    // --- 本次选中的先取消掉 ---
                    for (const item of this.selectValues) {
                        this.select(item, false, true);
                    }
                    this.selectValues = [];
                }
                else if (area.shift) {
                    // --- 先检查要加的 ---
                    for (let i = area.start; i <= area.end; ++i) {
                        const before = i * this.rowCount;
                        for (let j = cellStart; j <= cellEnd; ++j) {
                            const v = before + j;
                            if (!this.props.data[v]) {
                                continue;
                            }
                            if (this.selectValues.includes(v)) {
                                // --- 已经选中了，不管 ---
                                continue;
                            }
                            if (this.beforeSelectValues.includes(v)) {
                                // --- 本来就选中状态，不管 ---
                                continue;
                            }
                            // --- 需要选中 ---
                            this.selectValues.push(v);
                            this.select(v, false, true);
                        }
                    }
                    // --- 再看有没有要减掉的 ---
                    for (let i = 0; i < this.selectValues.length; ++i) {
                        /** --- 当前在第几行 --- */
                        const row = Math.ceil((this.selectValues[i] + 1) / this.rowCount) - 1;
                        /** --- 当前在第几列 --- */
                        const rowNow = this.selectValues[i] % this.rowCount;
                        if (row >= area.start && row <= area.end) {
                            // --- 在行之中 ---
                            if (rowNow >= cellStart && rowNow <= cellEnd) {
                                // --- 在列之中，OK ---
                                continue;
                            }
                        }
                        // --- 要剔除 ---
                        this.select(this.selectValues[i], false, true);
                        this.selectValues.splice(i, 1);
                        --i;
                    }
                }
                else {
                    // --- ctrl ---
                    // --- 先检查要加的 ---
                    for (let i = area.start; i <= area.end; ++i) {
                        const before = i * this.rowCount;
                        for (let j = cellStart; j <= cellEnd; ++j) {
                            const v = before + j;
                            if (!this.props.data[v]) {
                                continue;
                            }
                            if (this.selectValues.includes(v)) {
                                // --- 已经选中了，不管 ---
                                continue;
                            }
                            if (this.beforeSelectValues.includes(v)) {
                                // --- 本来是选中状态，则变为不选 ---
                                this.selectValues.push(v);
                                this.select(v, false, true);
                                continue;
                            }
                            // --- 需要选中 ---
                            this.selectValues.push(v);
                            this.select(v, false, true);
                        }
                    }
                    // --- 再看有没有要减掉的 ---
                    for (let i = 0; i < this.selectValues.length; ++i) {
                        /** --- 当前在第几行 --- */
                        const row = Math.ceil((this.selectValues[i] + 1) / this.rowCount) - 1;
                        /** --- 当前在第几列 --- */
                        const rowNow = this.selectValues[i] % this.rowCount;
                        if (row >= area.start && row <= area.end) {
                            // --- 在行之中 ---
                            if (rowNow >= cellStart && rowNow <= cellEnd) {
                                // --- 在列之中，OK ---
                                continue;
                            }
                        }
                        // --- 要剔除/还原 ---
                        this.select(this.selectValues[i], false, true);
                        this.selectValues.splice(i, 1);
                        --i;
                    }
                }
            }
            else {
                // --- 没有 ctrl 和 shift ---
                if (!empty) {
                    let change = false;
                    for (let i = area.start; i <= area.end; ++i) {
                        const before = i * this.rowCount;
                        for (let j = cellStart; j <= cellEnd; ++j) {
                            const v = before + j;
                            if (!this.props.data[v]) {
                                continue;
                            }
                            if (this.selectValues.includes(v)) {
                                // --- 已经选中了，不管 ---
                                continue;
                            }
                            // --- 需要选中 ---
                            this.selectValues.push(v);
                            change = true;
                        }
                    }
                    // --- 再看有没有要减掉的 ---
                    for (let i = 0; i < this.selectValues.length; ++i) {
                        /** --- 当前在第几行 --- */
                        const row = Math.ceil((this.selectValues[i] + 1) / this.rowCount) - 1;
                        /** --- 当前在第几列 --- */
                        const rowNow = this.selectValues[i] % this.rowCount;
                        if (row >= area.start && row <= area.end) {
                            // --- 在行之中 ---
                            if (rowNow >= cellStart && rowNow <= cellEnd) {
                                // --- 在列之中，OK ---
                                continue;
                            }
                        }
                        // --- 要剔除 ---
                        if (this.propBoolean('must') && this.selectValues.length === 1) {
                            break;
                        }
                        this.selectValues.splice(i, 1);
                        --i;
                        change = true;
                    }
                    if (change) {
                        this.valueData = this.selectValues;
                        this.emit('update:modelValue', this.valueData);
                    }
                    else {
                        if (!this.propBoolean('must') && this.selectValues.length === 0 && this.valueData.length > 0) {
                            this.valueData = [];
                            this.emit('update:modelValue', this.valueData);
                        }
                    }
                }
                else {
                    // --- 清空 ---
                    this.select(-1);
                    this.selectValues.length = 0;
                }
            }
        }
        else {
            // --- 单行 ---
            if (!empty) {
                this.select(area.start * this.rowCount + cellStart, area.shift, area.ctrl);
            }
        }
        const event = {
            'detail': {
                'area': {
                    'x': area.x,
                    'y': area.y,
                    'width': area.width,
                    'height': area.height,
                    'shift': area.shift,
                    'ctrl': area.ctrl,
                    'start': area.start,
                    'end': area.end,
                    'empty': empty
                }
            }
        };
        this.emit('select', event);
    }
    onAfterSelect() {
        this.isSelectStart = false;
        this.emit('afterselect');
    }
    /** --- 更新 icon data --- */
    async refreshIconsData() {
        const needIcon = [];
        for (const item of this.props.data) {
            const paths = [item.icon, item.badge && item.badge !== 'link' ? item.badge : ''];
            for (const src of paths) {
                if (!src) {
                    continue;
                }
                const pre = src.slice(0, 6).toLowerCase();
                if (pre === 'file:/' || pre === 'http:/' || pre === 'https:' || pre.startsWith('data:')) {
                    continue;
                }
                if (!needIcon.includes(src)) {
                    needIcon.push(src);
                }
            }
        }
        // --- 剔除不存在的 ---
        for (const path in this.iconsData) {
            if (needIcon.includes(path)) {
                continue;
            }
            delete this.iconsData[path];
        }
        // --- 补充存在的 ---
        for (const path of needIcon) {
            if (this.iconsData[path] !== undefined) {
                continue;
            }
            this.iconsData[path] = '';
        }
        // --- 读取 icon ---
        const count = ++this.dataCount;
        for (const path in this.iconsData) {
            if (this.iconsData[path]) {
                continue;
            }
            // --- 本 app 包 ---
            const apath = clickgo.tool.urlResolve('/package' + this.path + '/', path);
            const blob = await clickgo.fs.getContent(this, apath);
            if (count !== this.dataCount) {
                return;
            }
            if (!blob || typeof blob === 'string') {
                this.iconsData[path] = '';
                continue;
            }
            const t = await clickgo.tool.blob2DataUrl(blob);
            if (count !== this.dataCount) {
                return;
            }
            if (t) {
                this.iconsData[path] = t;
                continue;
            }
            this.iconsData[path] = '';
        }
    }
    onMounted() {
        this.watch('disabled', () => this.access.drag?.());
        this.watch('must', () => {
            // --- 检测是否必须，但却没选择 ---
            if (this.propBoolean('must') && (this.valueData.length === 0)) {
                // --- 要默认选择一下，先判断 shiftStart 能不能被选择，若能的话，优先选择 ---
                if (this.props.data[this.shiftStart]) {
                    this.valueData = [this.shiftStart];
                }
                else {
                    this.valueData = [0];
                    this.shiftStart = this.valueData[0];
                }
                this.emit('update:modelValue', this.valueData);
            }
        });
        this.watch('multi', () => {
            // --- 检测是否是单项，但却包含了多项值 ---
            if (!this.propBoolean('multi') && (this.valueData.length > 1)) {
                this.valueData.splice(1);
                this.shiftStart = this.valueData[0];
                this.emit('update:modelValue', this.valueData);
            }
        });
        // --- shift 原点变了，要监听并移动 scroll ---
        this.watch('shiftStart', () => {
            const cb = (count = 0) => {
                if (this.isSelectStart) {
                    // --- 框选过程中变了，不管 ---
                    return;
                }
                /** --- 当前在第几行(index) --- */
                const row = Math.ceil((this.shiftStart + 1) / this.rowCount) - 1;
                const pos = this.refs.flow.getPos(row);
                if (!pos) {
                    if (count === 0) {
                        clickgo.task.sleep(this, () => {
                            cb(count + 1);
                        }, 50);
                    }
                    return;
                }
                if (pos.start < this.offset) {
                    this.offset = pos.start;
                    return;
                }
                if (pos.end > this.offset + this.client) {
                    this.offset = pos.end - this.client;
                }
            };
            cb();
            // --- 有可能 shiftStart 是正常的，但是 data 数据还没有响应到 vflow 导致获取不到 pos，所以用了 timer 再尝试一次 ---
        });
        // --- 监听 data 变动 ---
        this.watch('data', async () => {
            this.access.drag?.();
            this.checkValue();
            await this.refreshIconsData();
        }, {
            'deep': true
        });
        // --- 监听用户设定的值的变更事件 ---
        this.watch('modelValue', () => {
            if ((this.valueData.length === this.props.modelValue.length)
                && this.valueData.every((item) => this.props.modelValue.includes(item))) {
                return;
            }
            this.valueData = this.props.modelValue;
            if (this.valueData[0] !== undefined) {
                this.shiftStart = this.valueData[0];
            }
            this.checkValue();
        });
        // --- 设置相关值 ---
        this.valueData = this.props.modelValue;
        if (this.valueData[0]) {
            this.shiftStart = this.valueData[0];
        }
        this.checkValue();
        this.refreshIconsData();
        this.rand = clickgo.tool.random(16);
    }
    /**
     * --- 销毁控件时取消拖拽，不能向其他窗体投递迟到的 drop ---
     * @returns 无返回值
     */
    onBeforeUnmount() {
        this.access.drag?.();
        this.access.drag = null;
    }
}
