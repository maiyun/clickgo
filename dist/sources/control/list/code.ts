import * as clickgo from 'clickgo';

export default class extends clickgo.control.AbstractControl {

    public emits = {
        'remove': null,
        'add': null,
        'change': null,
        'changed': null,
        'itemclicked': null,
        'itemdblclicked': null,
        'label': null,
        'item': null,
        'load': null,

        'update:modelValue': null
    };

    public props: {
        'disabled': boolean | string;
        'must': boolean | string;
        'multi': boolean | string;
        'ctrl': boolean | string;
        'selection': boolean | string;
        'gesture': string[] | string;
        'scroll': 'auto' | 'hidden' | 'visible';
        /** --- 是否开启虚拟 dom 模式，默认不开启，如果数据量超大的话才需要开启 --- */
        'virtual': boolean | string;
        'plain': boolean | string;

        'tree': boolean | string;
        /** --- -1: 不存在子项, 0: 关闭状态, 1: 存在子项打开状态, 2: 加载状态 --- */
        'treeDefault': number | string;
        'async': boolean | string;
        'icon': boolean | string;
        'iconDefault': string;
        /** --- check 选框模式，设置后选中项以控件勾选为准 --- */
        'check': boolean | string;
        /** --- 映射 label、value、children 的 key --- */
        'map': {
            'label'?: string;
            'value'?: string;
            'children'?: string;
            'title'?: string;

            'disabled'?: string;
            'control'?: string;
            'unavailable'?: string;
            'leftline'?: string;
        };
        /** --- 展现样式 --- */
        'mode': 'default' | 'view' | 'iview';

        'data': any[] | Record<string, string>;
        'disabledList': string[] | string;
        /** --- 不可用的列表（用户不能点击或键盘移动选择，但用代码可以选择） --- */
        'unavailableList': string[] | string;
        'modelValue': string[] | string;
    } = {
            'disabled': false,
            'must': true,
            'multi': false,
            'ctrl': true,
            'selection': false,
            'gesture': [],
            'scroll': 'auto',
            'virtual': false,
            'plain': false,

            'tree': false,
            'treeDefault': 0,
            'async': false,
            'icon': false,
            'iconDefault': '',
            'check': false,
            'map': {},
            'mode': 'default',

            'data': [],
            'disabledList': [],
            'unavailableList': [],
            'modelValue': []
        };

    /** --- 预先格式化用户传入后的数据为 greatlist 可以识别的结构 --- */
    public dataFormat: any[] = [];

    /** --- 传输给 greatlist 的 value --- */
    public get value(): number[] | undefined {
        if (this.propBoolean('check')) {
            return undefined;
        }

        /*
        // --- 以下代码交给 glist 处理，要不然可能 checkValue 不通过，空 data 时没法及时 updateModelValue ---
        if (!this.dataGl.length) {
            return [];
        }
        */

        let change: boolean = false;
        // --- modelValue 的格式类似：[0, 3]，是 value，不是 data ---
        const modelValue = clickgo.tool.clone(this.values);

        // --- 判断不是多选，但是却有多个数值 ---
        if (modelValue.length > 1 && !this.propBoolean('multi')) {
            change = true;
            modelValue.splice(1);
        }

        // --- must 必须存在的但是却为空的，交由 greatlist 处理 ---
        if (!modelValue.length && this.propBoolean('must')) {
            return [];
        }

        // --- 其他情况在这里处理 ---
        const value: number[] = [];
        const label: string[] = [];
        const items: any[] = [];

        if (modelValue.length > 0) {
            // --- 先遍历输入的 value 数组 ---
            for (let i = 0; i < modelValue.length; ++i) {
                const result = this.findFormat(modelValue[i]);
                if (result) {
                    const j = this.findGl(result[modelValue[i]].value)!;
                    value.push(j);
                    label.push(result[modelValue[i]].label);
                    items.push(this.dataGl[j]);
                }
                else {
                    // --- 没找到或被禁用 ---
                    change = true;
                    modelValue.splice(i, 1);
                    --i;
                }
            }
        }

        if (change) {
            this.emit('update:modelValue', modelValue);
        }
        this.emit('label', label);
        this.emit('item', items);

        return value;
    }

    /** --- 传输给 greatlist 的 data --- */
    public get dataGl(): any[] {
        const dg = this.unpack(this.dataFormat);
        return dg;
    }

    /** --- 按 value 索引 dataFormat 节点及其祖先链，供 O(1) 查找与自动展开 --- */
    public get formatMap(): Map<string, { 'item': any; 'parents': any[]; }> {
        const map = new Map<string, { 'item': any; 'parents': any[]; }>();
        const walk = (nodes: any[], parents: any[]): void => {
            for (const item of nodes) {
                if (!map.has(item.value)) {
                    map.set(item.value, { 'item': item, 'parents': parents });
                }
                if (item.children?.length) {
                    walk(item.children, [...parents, item]);
                }
            }
        };
        walk(this.dataFormat, []);
        return map;
    }

    /** --- 按 value 索引 dataGl 下标，供 O(1) 查找 --- */
    public get glIndexMap(): Map<string, number> {
        const map = new Map<string, number>();
        const list = this.dataGl;
        for (let i = 0; i < list.length; ++i) {
            const key = list[i].value;
            if (!map.has(key)) {
                map.set(key, i);
            }
        }
        return map;
    }

    /** --- 初始化后的 map 对象 --- */
    public get mapComp(): {
        'label': string;
        'value': string;
        'children': string;
        'title': string;

        'disabled': string;
        'control': string;
        'unavailable': string;
        'leftline': string;
    } {
        return {
            'children': this.props.map.children ?? 'children',
            'label': this.props.map.label ?? 'label',
            'value': this.props.map.value ?? 'value',
            'title': this.props.map.title ?? 'title',

            'disabled': this.props.map.disabled ?? 'disabled',
            'control': this.props.map.control ?? 'control',
            'unavailable': this.props.map.unavailable ?? 'unavailable',
            'leftline': this.props.map.leftline ?? 'leftline'
        };
    }

    // --- method ---

    /**
     * --- 根据 index 选中项目 ---
     */
    public select(index: number): void {
        this.refs.gl.select(index);
    }

    /** --- 更新定位，可用于 display：none 显示出来时调用 --- */
    public refreshOffset(): void {
        this.refs.gl.refreshOffset();
    }

    /**
     * --- 在 dataFormat 找 .value 值等于 value 的 item，包含子项，如果是 tree 没展开的将自动展开，用户可调用 ---
     */
    public findFormat(
        value: string | number | Array<string | number>,
        autoOpen: boolean = true,
        data?: any[],
        level?: number
    ): Record<string, any> | null {
        if (!data) {
            const values = Array.isArray(value) ? value : [value];
            const rtn: Record<string, any> = {};
            let found = 0;
            const map = this.formatMap;
            for (const item of values) {
                const key = typeof item === 'string' ? item : item.toString();
                const entry = map.get(key);
                if (!entry) {
                    continue;
                }
                rtn[entry.item.value] = entry.item;
                ++found;
                if (autoOpen) {
                    for (const parent of entry.parents) {
                        if (parent.tree === 0) {
                            parent.tree = 1;
                        }
                    }
                }
            }
            return found ? rtn : null;
        }
        const targetSet = new Set<string>();
        const values = Array.isArray(value) ? value : [value];
        for (const item of values) {
            targetSet.add(typeof item === 'string' ? item : item.toString());
        }
        const rtn: Record<string, any> = {};
        let found = 0;
        const walk = (nodes: any[]): boolean => {
            let matchedHere = false;
            for (const item of nodes) {
                if (targetSet.has(item.value)) {
                    if (rtn[item.value] === undefined) {
                        ++found;
                    }
                    rtn[item.value] = item;
                    matchedHere = true;
                    if (found === targetSet.size) {
                        return true;
                    }
                }
                if (item.children?.length && walk(item.children)) {
                    if (autoOpen && (item.tree === 0)) {
                        item.tree = 1;
                    }
                    matchedHere = true;
                    if (found === targetSet.size) {
                        return true;
                    }
                }
            }
            return matchedHere;
        };
        walk(data);
        return (level ?? 0) ? rtn : (found ? rtn : null);
    }

    public arrowUp(): void {
        this.refs.gl.arrowUp();
    }

    public arrowDown(): void {
        this.refs.gl.arrowDown();
    }

    // --- 内部方法 ---

    /** --- greatlist 的更新 modelValue 的事件 --- */
    public updateModelValue(value: number[]): void {
        if (this.propBoolean('check')) {
            return;
        }
        const modelValue = [];
        const label = [];
        const items: any[] = [];
        for (const item of value) {
            if (!this.dataGl[item]) {
                continue;
            }
            modelValue.push(this.dataGl[item].value);
            label.push(this.dataGl[item].label);
            items.push(this.dataGl[item]);
        }
        this.values = modelValue;
        this.emit('update:modelValue', clickgo.tool.clone(modelValue));
        this.emit('label', label);
        this.emit('item', items);
    }

    /**
     * --- 格式化用户的数据为本控件所用的统一格式化数据 ---
     * @param nowData 当前层用户数据
     * @param oldData 老数据对比层，主要用来判断 tree 是否是打开状态
     */
    public formatData(
        nowData: Array<Record<string, any> | string> | Record<string, string | Record<string, any>>
        , oldData: any[]
    ): any[] {
        if (!Array.isArray(nowData)) {
            const newArray: Array<Record<string, string>> = [];
            for (const k in nowData) {
                const item = nowData[k];
                if (typeof item == 'string') {
                    newArray.push({
                        'value': k, 'label': item
                    });
                    continue;
                }
                item.value = k;
                newArray.push(item);
            }
            nowData = newArray;
        }
        /** --- 最终的返回数据 --- */
        const data: any[] = [];
        // --- oldData 是 format 后的数据，用 Map 索引当层旧项避免 O(N^2) indexOf ---
        const oldMap = new Map<string, any>();
        for (const item of oldData) {
            if (!oldMap.has(item.value)) {
                oldMap.set(item.value, item);
            }
        }
        // --- 遍历新数据 ---
        for (let k = 0; k < nowData.length; ++k) {
            /** --- 用户单对象 --- */
            const item = nowData[k];
            /** --- 序列化后的单对象 --- */
            const over: Record<string, any> = {
                'label': '',
                'value': '',
                'title': false,
                'disabled': false,
                'color': undefined,
                'control': 'item',
                'tree': this.propInt('treeDefault'),
                'children': [],
                'data': item
            };
            /** --- 单对象的值 --- */
            let value = typeof item === 'object' ? (item[this.mapComp.value] ?? item[this.mapComp.label] ?? k) : item;
            if (typeof value === 'number') {
                value = value.toString();
            }
            /** --- 值是否在原来的 oldData 里能找到 --- */
            const oldItem = oldMap.get(value);
            if (typeof item === 'object') {
                over.label = item[this.mapComp.label] ?? item[this.mapComp.value] ?? k;
                over.value = value;
                over.title = item[this.mapComp.title] !== undefined ? item[this.mapComp.title] : false;
                over.disabled = item[this.mapComp.disabled] !== undefined ?
                    item[this.mapComp.disabled] : (over.title ? true : false);
                over.control = item[this.mapComp.control];
                over.unavailable = item[this.mapComp.unavailable];
                over.leftline = item[this.mapComp.leftline];
                over.color = item.color ? (item.color === 'tip' ? 'var(--g-color-disabled)' : item.color) : undefined;
                over.control = item.control ?? 'item';
                if (item.icon) {
                    over.icon = item.icon;
                }
                if (item.openicon) {
                    over.openicon = item.openicon;
                }
                if (item.tree !== undefined) {
                    over.tree = item.tree;
                }
                if (item[this.mapComp.children]?.length > 0) {
                    over.children = this.formatData(
                        item[this.mapComp.children], oldItem ? oldItem.children : []
                    );
                }
            }
            else {
                over.label = value;
                over.value = value;
            }
            if (oldItem) {
                over.tree = oldItem.tree;
            }
            // --- 是不是加载的结果出来了 ---
            if (over.tree === 2) {
                // --- 之前是加载中的 ---
                if (over.children.length === 0) {
                    over.tree = -1;
                }
                else {
                    over.tree = 1;
                }
            }
            else if (over.tree === 1) {
                // --- 之前可能是开启或关闭，但如果是开启，并且没有 children，children 可能是异步加载的，所以默认关起 ---
                if (over.children.length === 0) {
                    over.tree = 0;
                }
            }
            data.push(over);
        }
        return data;
    }

    /**
     * --- 将 format 数据解压为平整层，以传入给 greatlist 使用 ---
     * @param data format 数据
     * @param level 当前层级
     */
    public unpack(
        data: any[],
        level: number = 0,
        result: any[] = [],
        disabledSet?: Set<string>,
        unavailableSet?: Set<string>
    ): any[] {
        const disabled = disabledSet ?? new Set<string>(this.propArray('disabledList'));
        const unavailable = unavailableSet ?? new Set<string>(this.propArray('unavailableList'));
        const isAsync = this.propBoolean('async');
        const isTree = this.propBoolean('tree');
        const iconDefault = this.props.iconDefault;
        for (const item of data) {
            /** --- -1: 不存在子项, 0: 关闭状态, 1: 存在子项打开状态, 2: 加载状态, */
            let tree = item.tree;
            if ((item.children.length === 0) && !isAsync) {
                // --- 没有子项，也不是异步加载，则直接 -1 ---
                tree = -1;
            }
            result.push({
                'label': item.label,
                'value': item.value,
                'title': item.title,
                'disabled': disabled.has(item.value) ? true : item.disabled,
                'unavailable': unavailable.has(item.value) ? true : item.unavailable,
                'leftline': item.leftline,
                'color': item.color,
                'control': item.control,
                'tree': tree,
                'icon': item.icon ?? iconDefault,
                'openicon': item.openicon ?? item.icon ?? iconDefault,
                'level': level,
                'format': item,
                'data': item.data,
            });
            if (!isTree || (tree === 1)) {
                this.unpack(item.children, level + 1, result, disabled, unavailable);
            }
        }
        return result;
    }

    /**
     * --- 在 gl 数据中查找并获得 index ---
     * @param value 要查找的值
     */
    public findGl(value: string): number | null {
        return this.glIndexMap.get(value) ?? null;
    }

    /** --- tree 标志点击事件 --- */
    public treeClick(e: MouseEvent, item: Record<string, any>): void {
        if (item.format.tree > -1) {
            e.stopPropagation();
        }
        // --- -1: 不存在子项, 0: 关闭状态, 1: 存在子项打开状态, 2: 加载状态 ---
        if (item.format.tree === 0) {
            // --- 关闭状态 ---
            if (this.propBoolean('async') && !item.format.children.length) {
                // --- 要异步加载子项 ---
                item.format.tree = 2;
                this.emit('load', item.value, (children?: any[]) => {
                    if (!children?.length) {
                        item.format.children = [];
                        item.format.tree = -1;
                        return;
                    }
                    item.format.children = this.formatData(children, []);
                    item.format.tree = 1;
                });
            }
            else {
                // --- 直接展开 ---
                item.format.tree = 1;
            }
        }
        else if (item.format.tree === 1) {
            // --- 在打开状态，直接变成关闭状态 ---
            item.format.tree = 0;
            if (!this.propBoolean('check')) {
                // --- 如果当前选择值在这个 child 之内，则收不上来，所以要检测是否在 child 之内，在的话就把值改成自己 ---
                for (const vitem of this.props.modelValue) {
                    if (!this.findFormat(vitem, false, item.format.children)) {
                        continue;
                    }
                    this.emit('update:modelValue', [item.value]);
                    this.emit('label', [item.label]);
                    this.emit('item', [item]);
                    const event: clickgo.control.IListItemclickedEvent = {
                        'detail': {
                            'event': e,
                            'value': item.value,
                            'arrow': false
                        }
                    };
                    this.emit('itemclicked', event);
                    break;
                }
            }
        }
        // --- 其他不存在和加载状态不处理 ---
    }

    public onAdd(e: clickgo.control.IGreatlistAddEvent): void {
        const event: clickgo.control.IListAddEvent = {
            'go': true,
            preventDefault: function() {
                this.go = false;
            },
            'detail': {
                'index': e.detail.index,
                'value': this.dataGl[e.detail.value].value
            }
        };
        this.emit('add', event);
        if (!event.go) {
            e.preventDefault();
        }
    }

    public onRemove(e: clickgo.control.IGreatlistRemoveEvent): void {
        const event: clickgo.control.IListRemoveEvent = {
            'go': true,
            preventDefault: function() {
                this.go = false;
            },
            'detail': {
                'index': e.detail.index,
                'value': this.dataGl[e.detail.value].value
            }
        };
        this.emit('remove', event);
        if (!event.go) {
            e.preventDefault();
        }
    }

    public onChange(e: clickgo.control.IGreatlistChangeEvent): void {
        const event: clickgo.control.IListChangeEvent = {
            'go': true,
            preventDefault: function() {
                this.go = false;
            },
            'detail': {
                'value': e.detail.value[0] === undefined ? [] : [this.dataGl[e.detail.value[0]].value]
            }
        };
        this.emit('change', event);
        if (!event.go) {
            e.preventDefault();
        }
    }

    public onChanged(e: clickgo.control.IGreatlistChangedEvent): void {
        const event: clickgo.control.IListChangedEvent = {
            'detail': {
                'value': e.detail.value[0] === undefined ? [] : [this.dataGl[e.detail.value[0]].value]
            }
        };
        this.emit('changed', event);
    }

    public onItemclicked(e: clickgo.control.IGreatlistItemclickedEvent): void {
        const event: clickgo.control.IListItemclickedEvent = {
            'detail': {
                'event': e.detail.event,
                'value': this.dataGl[e.detail.value].value,
                'arrow': e.detail.arrow
            }
        };
        this.emit('itemclicked', event);
    }

    public onItemdblclicked(e: clickgo.control.IGreatlistItemdblclickedEvent): void {
        const event: clickgo.control.IListItemdblclickedEvent = {
            'detail': {
                'event': e.detail.event,
                'value': this.dataGl[e.detail.value].value,
                'arrow': e.detail.arrow
            }
        };
        this.emit('itemdblclicked', event);
    }

    // --- 下面是 check 模式 ---

    /** --- 选中的项 --- */
    public values: string[] = [];

    /** --- 当前选中值集合，用于 O(1) 勾选判断 --- */
    public get valuesSet(): Set<string> {
        return new Set<string>(this.values);
    }

    /** --- 每个树节点的子树叶子总数与已勾选数缓存 --- */
    public get checkCountMap(): Map<any, { 'total': number; 'check': number; }> {
        const map = new Map<any, { 'total': number; 'check': number; }>();
        const selected = this.valuesSet;
        const walk = (nodes: any[]): { 'total': number; 'check': number; } => {
            let total = 0;
            let check = 0;
            for (const item of nodes) {
                if (item.children?.length) {
                    const sub = walk(item.children);
                    map.set(item, sub);
                    total += sub.total;
                    check += sub.check;
                }
                else {
                    ++total;
                    if (selected.has(item.value)) {
                        ++check;
                    }
                }
            }
            return { 'total': total, 'check': check };
        };
        walk(this.dataFormat);
        return map;
    }

    public onCheckChange(e: clickgo.control.ICheckChangeEvent, row: any): void {
        e.preventDefault();
        if (row.format.children.length) {
            // --- 有下级 ---
            const r = this.childrenTotal(row, {
                'check': e.detail.value ? (e.detail.indeterminate ? true : false) : true
            });
            if (r.change) {
                this.emit('update:modelValue', clickgo.tool.clone(this.values));
            }
            return;
        }
        // --- 无下级 ---
        const io = this.values.indexOf(row.value);
        if (io === -1) {
            // --- 没找到 ---
            this.values.push(row.value);
        }
        else {
            // --- 找到了 ---
            this.values.splice(io, 1);
        }
        this.emit('update:modelValue', clickgo.tool.clone(this.values));
    }

    /** --- 是否选中 --- */
    public get isChecked() {
        return (data: any): boolean => {
            if (data.format.children.length) {
                // --- 有下级 ---
                const r = this.checkCountMap.get(data.format);
                return r ? r.check > 0 : false;
            }
            // --- 无下级 ---
            return this.valuesSet.has(data.value);
        };
    }

    /** --- 是否是半选 --- */
    public get isIndeterminate() {
        return (data: any): boolean => {
            if (data.format.children.length) {
                // --- 有下级 ---
                const r = this.checkCountMap.get(data.format);
                if (!r || r.check === 0) {
                    return false;
                }
                return r.check < r.total;
            }
            // --- 无下级 ---
            return false;
        };
    }

    /**
     * --- 获取子集所有的数量和已选中的数量 ---
     * @param data 对象
     * @param opt check: 设置旗下的选项为选中模式, checkValues: 设置后将检测 checkValues 的值是否正常
     */
    public get childrenTotal() {
        return (data: any, opt: {
            'check'?: boolean;
            'checkValues'?: {
                'wait': string[];
                'result': string[];
            };
        } = {}): {
            'total': number;
            'check': number;
            'change': boolean;
        } => {
            if (opt.check === undefined && !opt.checkValues && !Array.isArray(data)) {
                const node = data.format ?? data;
                const cached = this.checkCountMap.get(node);
                if (cached) {
                    return {
                        'total': cached.total,
                        'check': cached.check,
                        'change': false
                    };
                }
            }
            const waitSet = opt.checkValues ? new Set<string>(opt.checkValues.wait) : null;
            const currentSet = opt.check !== undefined ? new Set<string>(this.values) : this.valuesSet;
            const removeSet = opt.check === false ? new Set<string>() : null;
            const rtn = {
                'total': 0,
                'check': 0,
                'change': false
            };
            const visit = (node: any): void => {
                if (Array.isArray(node)) {
                    for (const item of node) {
                        visit(item);
                    }
                    return;
                }
                if (node.format) {
                    node = node.format;
                }
                if (!node.children?.length) {
                    if (waitSet?.has(node.value)) {
                        opt.checkValues!.result.push(node.value);
                    }
                    return;
                }
                for (const item of node.children) {
                    if (item.children?.length) {
                        visit(item);
                        continue;
                    }
                    if (waitSet?.has(item.value)) {
                        opt.checkValues!.result.push(item.value);
                    }
                    ++rtn.total;
                    if (opt.check !== undefined) {
                        if (opt.check) {
                            if (!currentSet.has(item.value)) {
                                currentSet.add(item.value);
                                this.values.push(item.value);
                                rtn.change = true;
                            }
                            ++rtn.check;
                        }
                        else if (currentSet.has(item.value)) {
                            currentSet.delete(item.value);
                            removeSet!.add(item.value);
                            rtn.change = true;
                        }
                        continue;
                    }
                    if (currentSet.has(item.value)) {
                        ++rtn.check;
                    }
                }
            };
            visit(data);
            if (removeSet && removeSet.size > 0) {
                this.values = this.values.filter(item => !removeSet.has(item));
            }
            return rtn;
        };
    }

    /** --- 在 check 模式下检测 values 是否正常 --- */
    public refreshCheckValues(): void {
        const waitingCheck = clickgo.tool.clone(this.values);
        const result: string[] = [];
        this.childrenTotal(this.dataFormat, {
            'checkValues': {
                'wait': waitingCheck,
                'result': result
            }
        });
        const r = clickgo.tool.compar(this.values, result);
        if (r.length.add || r.length.remove) {
            this.values = result;
            this.emit('update:modelValue', this.values);
        }
    }

    public onMounted(): void {
        this.watch('check', () => {
            if (!this.propBoolean('check')) {
                // --- check 变 普通 ---
                return;
            }
            // --- 普通 变 check ---
            this.refreshCheckValues();
        });
        // --- 监听 data 变动，避免 JSON.stringify 深度序列化 ---
        this.watch(() => this.props.data, (): void => {
            this.dataFormat =
                (Array.isArray(this.props.data) ? this.props.data.length : Object.keys(this.props.data).length) ?
                    this.formatData(this.props.data, this.dataFormat) : [];
            if (this.propBoolean('check')) {
                this.refreshCheckValues();
            }
        }, {
            'deep': true
        });
        this.watch('map', (): void => {
            this.dataFormat = this.formatData(this.props.data, this.dataFormat);
            if (this.propBoolean('check')) {
                this.refreshCheckValues();
            }
        }, {
            'deep': true
        });
        this.watch('modelValue', () => {
            const propValues = this.propArray('modelValue');
            const propSet = new Set<string>(propValues);
            if (
                (this.values.length === propValues.length)
                && this.values.every((item: string) => propSet.has(item))
            ) {
                return;
            }
            this.values = clickgo.tool.clone(propValues);
            if (this.propBoolean('check')) {
                this.refreshCheckValues();
            }
        }, {
            'deep': true
        });
        this.dataFormat = this.formatData(this.props.data, this.dataFormat);
        this.values = clickgo.tool.clone(this.propArray('modelValue'));
        if (this.propBoolean('check')) {
            this.refreshCheckValues();
        }
    }

}
