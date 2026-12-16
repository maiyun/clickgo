import * as clickgo from 'clickgo';

export default class extends clickgo.form.AbstractForm {

    /** --- 当前高亮的分区 --- */
    public active = 'overview';

    /** --- 目录项定义 --- */
    public items = [
        { 'id': 'overview', 'label': 'Overview' },
        { 'id': 'variables', 'label': 'Variables' },
        { 'id': 'runtime', 'label': 'Runtime' },
        { 'id': 'danger', 'label': 'Danger Zone', 'danger': true },
    ];

    /**
     * --- 通过方法跳转到指定分区 ---
     * @param id 目标分区标识
     * @returns 无返回值
     */
    public jumpTo(id: string): void {
        const toc = this.refs.toc as { 'scrollTo'?: (target: string) => void; } | undefined;
        toc?.scrollTo?.(id);
    }

}
