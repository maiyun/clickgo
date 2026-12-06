import * as clickgo from 'clickgo';

export default class extends clickgo.form.AbstractForm {

    /** --- 当前验证码绑定值 --- */
    public value = '';

    /** --- 最近一次触发 complete 事件的值 --- */
    public lastComplete = '';

    /** --- complete 事件触发次数 --- */
    public completeCount = 0;

    /** --- 当前聚焦状态 --- */
    public isFocus = false;

    /** --- 格子数量选项 --- */
    public length: Array<'4' | '6' | '8'> = ['6'];

    /** --- 字符类型选项 --- */
    public type: Array<'number' | 'alphanumeric' | 'text'> = ['number'];

    /** --- 分组分隔步长选项 --- */
    public separator: Array<'0' | '3' | '4'> = ['3'];

    /** --- 尺寸选项 --- */
    public size: Array<'s' | 'm' | 'l'> = ['m'];

    /** --- 占位字符 --- */
    public placeholder = '○';

    public mask = false;

    public disabled = false;

    public readonly = false;

    public plain = false;

    public require = false;

    /**
     * --- 全部输入完成时记录结果并提示进入下一步 ---
     * @param code 完整验证码
     * @returns 无返回值
     */
    public onComplete(code: string): void {
        this.lastComplete = code;
        ++this.completeCount;
        clickgo.form.alert(`Verified code: ${code}`, 'primary');
    }

    /**
     * --- 模拟粘贴完整验证码以演示自动均摊和 complete 触发 ---
     * @returns 无返回值
     */
    public copySample(): void {
        const sample = this.type[0] === 'number' ? '482-916' : 'A7K-92P';
        if (navigator.clipboard?.writeText) {
            navigator.clipboard.writeText(sample).then(() => {
                clickgo.form.alert(`Copied "${sample}" — paste into any cell`, 'info');
            }).catch(() => {
                clickgo.form.alert(`Sample: ${sample}`, 'info');
            });
            return;
        }
        clickgo.form.alert(`Sample: ${sample}`, 'info');
    }

    /**
     * --- 清空验证码并重置演示状态 ---
     * @returns 无返回值
     */
    public clearOtp(): void {
        this.refs.otp?.clear();
        this.lastComplete = '';
    }

    /**
     * --- 聚焦到首个未填格子 ---
     * @returns 无返回值
     */
    public focusOtp(): void {
        this.refs.otp?.focus();
    }

}
