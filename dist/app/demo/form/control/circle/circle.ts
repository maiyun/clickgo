import * as clickgo from 'clickgo';

export default class extends clickgo.form.AbstractForm {

    /** --- 控制示例圆点亮灯或熄灯 --- */
    public lit = true;

    /** --- 演示同色扩散光圈，可随时关闭 --- */
    public pulse = true;

    /** --- 快闪指示灯当前亮灭状态 --- */
    public fastBlink = true;

    /** --- 慢闪指示灯当前亮灭状态 --- */
    public slowBlink = true;

    /** --- 长闪指示灯当前亮灭状态（长亮短灭） --- */
    public longBlink = true;

    /** --- 指示灯节拍计数（每拍 250ms） --- */
    private _blinkTick = 0;

    /**
     * --- 挂载后启动指示灯闪烁节拍（绑定当前窗体生命周期自动清理） ---
     * @returns 无返回值
     */
    public onMounted(): void {
        clickgo.task.createTimer(this, () => {
            this._blinkTick += 1;
            this.fastBlink = this._blinkTick % 2 === 0;
            this.slowBlink = Math.floor(this._blinkTick / 3) % 2 === 0;
            this.longBlink = this._blinkTick % 7 < 5;
        }, 250, { 'formId': this.formId });
    }

}
