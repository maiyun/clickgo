import * as clickgo from 'clickgo';
const capabilities = [
    'storage',
    'secret',
    'fs.storage',
    'fs.appdata',
    'dialog.open',
    'dialog.save',
    'db',
    'clipboard',
    'notify',
    'openUrl',
    'auth',
    'tray',
    'window.host',
    'update',
    'autostart',
    'mcp',
    'net.raw',
];
export default class extends clickgo.form.AbstractForm {
    mode = 'standalone';
    themePolicy = 'global';
    list = [];
    /**
     * --- 刷新当前宿主的运行形态、主题策略与全部能力开关 ---
     * @returns 无返回值
     */
    refresh() {
        this.mode = clickgo.host.getMode();
        this.themePolicy = clickgo.host.getThemePolicy();
        this.list = capabilities.map((cap) => `${cap}: ${clickgo.host.can(cap) ? 'true' : 'false'}`);
    }
    onMounted() {
        this.refresh();
        this.watch(() => clickgo.task.systemTaskInfo.taskId, () => {
            this.refresh();
        });
    }
}
