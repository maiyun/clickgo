import * as clickgo from 'clickgo';
import type BreadcrumbItem from '../breadcrumb-item/code';

export default class extends clickgo.control.AbstractControl {

    public emits = {
        'select': null,
    };

    public props: {
        /** --- 导航区域的无障碍名称，由应用提供本地化文案 --- */
        'label': string;
        /** --- 相邻层级间的分隔文本 --- */
        'separator': string;
        /** --- 禁用所有历史层级的操作 --- */
        'disabled': boolean | string;
    } = {
            'label': '',
            'separator': '/',
            'disabled': false,
        };

    /** --- 可用宽度不足时只显示当前位置 --- */
    public compact = false;

    /** --- 子项实例只在当前控件生命周期内保留，不参与响应式深克隆 --- */
    public access = {
        'items': null as Map<HTMLElement, BreadcrumbItem> | null,
    };

    /**
     * --- 按实际 DOM 顺序更新索引和当前位置，支持条件渲染及重排 ---
     * @returns 子项状态更新完成
     */
    public refreshItems(): void {
        if (!this.access.items || !this.refs.list) {
            return;
        }
        const items: BreadcrumbItem[] = [];
        for (const element of this.refs.list.children) {
            const item = this.access.items.get(element as HTMLElement);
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
    public refreshOverflow(): void {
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
    public register(item: BreadcrumbItem): void {
        this.access.items?.set(item.element, item);
        this.refreshItems();
        clickgo.dom.watchSizeMulti(this, item.element, this.refreshOverflow, true);
    }

    /**
     * --- 移除即将卸载的子项并修正当前位置 ---
     * @param item 子项实例
     * @returns 移除完成
     */
    public unregister(item: BreadcrumbItem): void {
        clickgo.dom.unwatchSizeMulti(this, item.element, this.refreshOverflow);
        this.access.items?.delete(item.element);
        this.refreshItems();
        this.refreshOverflow();
    }

    /**
     * --- 逐实例初始化子项表 ---
     * @returns 初始化完成
     */
    public onCreated(): void {
        this.access.items = new Map();
    }

    /**
     * --- 子项完成首次挂载后统一确定当前位置 ---
     * @returns 初始化完成
     */
    public onMounted(): void {
        this.refreshItems();
        clickgo.dom.watchSizeMulti(this, this.refs.list, this.refreshOverflow, true);
    }

    /**
     * --- 插槽增删或重排后同步子项顺序 ---
     * @returns 更新完成
     */
    public onUpdated(): void {
        this.refreshItems();
    }

    /**
     * --- 停止监听路径宽度并释放子项引用 ---
     * @returns 清理完成
     */
    public onBeforeUnmount(): void {
        clickgo.dom.unwatchSizeMulti(this, this.refs.list, this.refreshOverflow);
        this.access.items = null;
    }

}
