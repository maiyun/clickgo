import * as clickgo from 'clickgo';
import numFrm from './num';

export default class extends clickgo.form.AbstractForm {

    public value = '';

    public nvalue = '0.25';

    public step = 0.05;

    public isFocus = false;

    public nisFocus = false;

    // --- 属性 ---

    public selectionStart = 0;

    public selectionEnd = 0;

    public scrollLeft = 0;

    public scrollTop = 0;

    public clientHeight = 0;

    public clientWidth = 0;

    public scrollHeight = 0;

    public scrollWidth = 0;

    // --- 操作 ---

    public type = ['text'];

    public disabled = false;

    public placeholder = 'placeholder';

    public readonly = false;

    public scroll = true;

    public autoBottom = false;

    public autoHeight = false;

    public autoAppendTimer = 0;

    private _appendCount = 0;

    public wrap = true;

    public menu = false;

    public gesture = false;

    public long = false;

    // --- 样式 ---

    public lineHeight = 1;

    public fontSize = 12;

    public maxlength = 0;

    public keyboard = false;

    public prepend = false;

    public append = false;

    public before = false;

    public after = false;

    public border = 'solid';

    public background = undefined;

    public phcolor = undefined;

    public max = undefined;

    public min = undefined;

    public plain = false;

    public require = false;

    public padding = ['m'];

    public get textBorder(): any {
        switch (this.border) {
            case 'underline': {
                return '0 0 .5px 0';
            }
            case 'none': {
                return '0';
            }
        }
        return undefined;
    }

    public longClick(): void {
        this.value = this.long ? 'short\nshort\nshort\nshort\nshort\nshort\nshort\nshort\nshort' : 'long\nlong\nlong\nlong\nlong\nlong\nlong\nlong\nlong\nlong\nlong\nlong\nlong\nlong\nlong\nlong\nlong\nlong\nlong\nlong\nlong\nlong\nlong\nlong\nlong\nlong\nlong\n\n\nlong\nlong\n' + `long


long`;
        this.long = !this.long;
        this.scrollTop = 0;
    }

    public async onGesture(dir: string): Promise<void> {
        await clickgo.form.dialog(this, 'onGesture: ' + dir);
    }

    /** --- 是否开启修改拦截 --- */
    public beforechange = false;

    public onBeforechange(e: clickgo.control.ITextBeforeChangeEvent): void {
        if (!this.beforechange) {
            return;
        }
        if (e.detail.value === '1345') {
            e.preventDefault();
            return;
        }
        if (e.detail.value === '1346') {
            e.detail.change = '000000';
        }
    }

    public onMinMaxChange(e: clickgo.control.ITextMinMaxChangeEvent): void {
        console.log('onMinMaxChange', e);
    }

    public async newForm(): Promise<void> {
        const f = await clickgo.form.create(this, numFrm, {
            'value': 2017,
        });
        await f.show();
    }

    /**
     * --- 追加一行示例文本，配合 autoBottom 演示贴底跟随 ---
     * @returns 无返回值
     */
    public appendLogLine(): void {
        this._appendCount += 1;
        const line = `Log line #${this._appendCount}`;
        this.value = this.value ? `${this.value}\n${line}` : line;
    }

    /**
     * --- 启停定时追加文本，用于演示滚走脱离与回底恢复 ---
     * @returns 无返回值
     */
    public toggleAutoAppend(): void {
        if (this.autoAppendTimer) {
            clearInterval(this.autoAppendTimer);
            this.autoAppendTimer = 0;
            return;
        }
        this.appendLogLine();
        this.autoAppendTimer = window.setInterval(() => {
            this.appendLogLine();
        }, 500);
    }

    public onUnmounted(): void {
        if (this.autoAppendTimer) {
            clearInterval(this.autoAppendTimer);
            this.autoAppendTimer = 0;
        }
    }

}
