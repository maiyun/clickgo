import * as clickgo from 'clickgo';
export default class extends clickgo.form.AbstractForm {
    key = 'demo.secret';
    val = 'top-secret\\value';
    result = '';
    /**
     * --- 检查当前宿主是否支持加密密钥存储 ---
     * @returns 更新结果显示
     */
    async checkAvailable() {
        const available = await clickgo.secret.isAvailable(this);
        this.result = available
            ? 'Secret storage is available in this host.'
            : 'Secret storage is unavailable in this host (no plaintext fallback).';
    }
    /**
     * --- 加密保存敏感字符串 ---
     * @returns 更新结果显示
     */
    async setSecret() {
        this.result = `set("${this.key}") => ${JSON.stringify(await clickgo.secret.set(this, this.key, this.val))}`;
    }
    /**
     * --- 读取加密字符串 ---
     * @returns 更新结果显示
     */
    async getSecret() {
        this.result = `get("${this.key}") => ${JSON.stringify(await clickgo.secret.get(this, this.key))}`;
    }
    /**
     * --- 删除加密记录 ---
     * @returns 更新结果显示
     */
    async removeSecret() {
        this.result = `remove("${this.key}") => ${JSON.stringify(await clickgo.secret.remove(this, this.key))}`;
    }
}
