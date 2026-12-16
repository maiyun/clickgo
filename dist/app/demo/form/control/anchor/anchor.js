import * as clickgo from 'clickgo';
export default class extends clickgo.form.AbstractForm {
    /** --- 当前高亮的分区 --- */
    active = 'overview';
    /** --- 目录项定义 --- */
    items = [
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
    jumpTo(id) {
        const toc = this.refs.toc;
        toc?.scrollTo?.(id);
    }
}
