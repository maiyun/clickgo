import * as clickgo from 'clickgo';
export default class extends clickgo.form.AbstractForm {
    async getVersion() {
        await clickgo.form.dialog(this, 'Version: ' + clickgo.getVersion());
    }
    async isNative() {
        await clickgo.form.dialog(this, 'Native: ' + (clickgo.isNative() ? 'true' : 'false'));
    }
    get global() {
        return JSON.stringify(clickgo.global, null, 4);
    }
    async getCdn() {
        await clickgo.form.dialog(this, 'Cdn: ' + clickgo.getCdn());
    }
    async getPlatform() {
        await clickgo.form.dialog(this, 'Platform: ' + clickgo.getPlatform());
    }
    async getDevice() {
        await clickgo.form.dialog(this, 'Device: ' + JSON.stringify(clickgo.getDevice()));
    }
    async hasFrame() {
        await clickgo.form.dialog(this, 'hasFrame: ' + (clickgo.hasFrame() ? 'true' : 'false'));
    }
    clipText = 'Hello from clickgo.system';
    targetUrl = 'https://maiyun.net';
    async ls() {
        await clickgo.form.dialog(this, 'typeof localStorage: ' + typeof localStorage);
    }
    async map() {
        await clickgo.form.dialog(this, 'typeof Map: ' + typeof Map);
    }
    /**
     * --- 写入跨宿主剪贴板 ---
     * @returns 弹窗显示结果
     */
    async writeClipboard() {
        const ok = await clickgo.system.clipboard.writeText(this, this.clipText);
        await clickgo.form.dialog(this, `clipboard.writeText => ${ok ? 'true' : 'false'}`);
    }
    /**
     * --- 读取跨宿主剪贴板 ---
     * @returns 弹窗显示内容
     */
    async readClipboard() {
        const text = await clickgo.system.clipboard.readText(this);
        await clickgo.form.dialog(this, clickgo.tool.escapeHTML(`clipboard.readText => ${JSON.stringify(text)}`));
    }
    /**
     * --- 发送跨宿主通知 ---
     * @returns 通知投递完成
     */
    async sendNotify() {
        await clickgo.system.notify(this, 'ClickGo System', this.clipText || 'Notification sent.');
    }
    /**
     * --- 打开外部链接 ---
     * @returns 弹窗显示是否打开成功
     */
    async openExternalUrl() {
        const ok = await clickgo.system.openUrl(this, this.targetUrl);
        await clickgo.form.dialog(this, `openUrl => ${ok ? 'true' : 'false'}`);
    }
}
