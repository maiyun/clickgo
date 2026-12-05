import * as clickgo from 'clickgo';
export default class extends clickgo.control.AbstractControl {
    emits = {
        'select': null,
    };
    props = {
        'label': '',
        'separator': '/',
        'disabled': false,
    };
    /** --- 可用宽度不足时只显示当前位置 --- */
    compact = false;
    /** --- 子项实例只在当前控件生命周期内保留，不参与响应式深克隆 --- */
    access = {
        'items': null,
    };
    /**
     * --- 按实际 DOM 顺序更新索引和当前位置，支持条件渲染及重排 ---
     * @returns 子项状态更新完成
     */
    refreshItems() {
        if (!this.access.items || !this.refs.list) {
            return;
        }
        const items = [];
        for (const element of this.refs.list.children) {
            const item = this.access.items.get(element);
            if (item) {
                items.push(item);
            }
        }
        for (const [index, item] of items.entries()) {
            item.index = index;
            item.isCurrent = index === items.length - 1;
        }
    }
    /**
     * --- 路径超出当前宽度时收起历史层级 ---
     * @returns 显示状态更新完成
     */
    refreshOverflow() {
        const list = this.refs.list;
        if (!list || !this.access.items) {
            return;
        }
        // --- 收起的层级仍保留测量宽度，腾出空间时即可恢复整条路径 ---
        let width = 0;
        for (const element of this.access.items.keys()) {
            width += element.getBoundingClientRect().width;
        }
        // --- 忽略缩放换算产生的浮点误差 ---
        this.compact = width - list.getBoundingClientRect().width > 0.01;
    }
    /**
     * --- 注册已挂载的直属面包屑项 ---
     * @param item 子项实例
     * @returns 注册完成
     */
    register(item) {
        this.access.items?.set(item.element, item);
        this.refreshItems();
        clickgo.dom.watchSizeMulti(this, item.element, this.refreshOverflow, true);
    }
    /**
     * --- 移除即将卸载的子项并修正当前位置 ---
     * @param item 子项实例
     * @returns 移除完成
     */
    unregister(item) {
        clickgo.dom.unwatchSizeMulti(this, item.element, this.refreshOverflow);
        this.access.items?.delete(item.element);
        this.refreshItems();
        this.refreshOverflow();
    }
    /**
     * --- 逐实例初始化子项表 ---
     * @returns 初始化完成
     */
    onCreated() {
        this.access.items = new Map();
    }
    /**
     * --- 子项完成首次挂载后统一确定当前位置 ---
     * @returns 初始化完成
     */
    onMounted() {
        this.refreshItems();
        clickgo.dom.watchSizeMulti(this, this.refs.list, this.refreshOverflow, true);
    }
    /**
     * --- 插槽增删或重排后同步子项顺序 ---
     * @returns 更新完成
     */
    onUpdated() {
        this.refreshItems();
    }
    /**
     * --- 停止监听路径宽度并释放子项引用 ---
     * @returns 清理完成
     */
    onBeforeUnmount() {
        clickgo.dom.unwatchSizeMulti(this, this.refs.list, this.refreshOverflow);
        this.access.items = null;
    }
}
