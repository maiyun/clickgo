import * as clickgo from 'clickgo';

interface IFormDraft {
    'enabled': boolean;
    'name': string;
}

export default class extends clickgo.form.AbstractForm {

    /** --- 浮动条图标语义色 --- */
    public barType: string[] = ['info'];

    /** --- 可选语义色下拉项 --- */
    public types = [
        { 'value': 'info', 'label': 'info' },
        { 'value': 'cg', 'label': 'cg' },
        { 'value': 'warning', 'label': 'warning' },
        { 'value': 'danger', 'label': 'danger' },
        { 'value': 'primary', 'label': 'primary' },
    ];

    /** --- 表单草稿与快照追踪 --- */
    public form = clickgo.tool.createDraft<IFormDraft>({
        'enabled': true,
        'name': 'Production',
    });

    /**
     * --- 放弃改动恢复快照 ---
     * @returns 无返回值
     */
    public discard(): void {
        this.form.discard();
    }

    /**
     * --- 保存当前改动 ---
     * @returns 无返回值
     */
    public save(): void {
        this.form.commit();
        clickgo.form.alert('Changes saved', 'primary');
    }

}
