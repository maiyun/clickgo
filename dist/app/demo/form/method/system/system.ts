import * as clickgo from 'clickgo';

export default class extends clickgo.form.AbstractForm {

    public async getVersion(): Promise<void> {
        await clickgo.form.dialog(this, 'Version: ' + clickgo.getVersion());
    }

    public async isNative(): Promise<void> {
        await clickgo.form.dialog(this, 'Native: ' + (clickgo.isNative() ? 'true' : 'false'));
    }

    public get global(): string {
        return JSON.stringify(clickgo.global, null, 4);
    }

    public async getCdn(): Promise<void> {
        await clickgo.form.dialog(this, 'Cdn: ' + clickgo.getCdn());
    }

    public async getPlatform(): Promise<void> {
        await clickgo.form.dialog(this, 'Platform: ' + clickgo.getPlatform());
    }

    public async getDevice(): Promise<void> {
        await clickgo.form.dialog(this, 'Device: ' + JSON.stringify(clickgo.getDevice()));
    }

    public async hasFrame(): Promise<void> {
        await clickgo.form.dialog(this, 'hasFrame: ' + (clickgo.hasFrame() ? 'true' : 'false'));
    }

    public clipText = 'Hello from clickgo.system';

    public targetUrl = 'https://maiyun.net';

    public async ls(): Promise<void> {
        await clickgo.form.dialog(this, 'typeof localStorage: ' + typeof localStorage);
    }

    public async map(): Promise<void> {
        await clickgo.form.dialog(this, 'typeof Map: ' + typeof Map);
    }

    /**
     * --- 写入跨宿主剪贴板 ---
     * @returns 弹窗显示结果
     */
    public async writeClipboard(): Promise<void> {
        const ok = await clickgo.system.clipboard.writeText(this, this.clipText);
        await clickgo.form.dialog(this, `clipboard.writeText => ${ok ? 'true' : 'false'}`);
    }

    /**
     * --- 读取跨宿主剪贴板 ---
     * @returns 弹窗显示内容
     */
    public async readClipboard(): Promise<void> {
        const text = await clickgo.system.clipboard.readText(this);
        await clickgo.form.dialog(this, clickgo.tool.escapeHTML(`clipboard.readText => ${JSON.stringify(text)}`));
    }

    /**
     * --- 发送跨宿主通知 ---
     * @returns 通知投递完成
     */
    public async sendNotify(): Promise<void> {
        await clickgo.system.notify(this, 'ClickGo System', this.clipText || 'Notification sent.');
    }

    /**
     * --- 打开外部链接 ---
     * @returns 弹窗显示是否打开成功
     */
    public async openExternalUrl(): Promise<void> {
        const ok = await clickgo.system.openUrl(this, this.targetUrl);
        await clickgo.form.dialog(this, `openUrl => ${ok ? 'true' : 'false'}`);
    }

}
