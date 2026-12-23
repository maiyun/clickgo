import * as clickgo from 'clickgo';

const capabilities: clickgo.host.THostCapability[] = [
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

    public mode: clickgo.host.THostMode = 'standalone';

    public themePolicy: clickgo.host.TThemePolicy = 'global';

    public list: string[] = [];

    /**
     * --- 刷新当前宿主的运行形态、主题策略与全部能力开关 ---
     * @returns 无返回值
     */
    public refresh(): void {
        this.mode = clickgo.host.getMode();
        this.themePolicy = clickgo.host.getThemePolicy();
        this.list = capabilities.map((cap) => `${cap}: ${clickgo.host.can(cap) ? 'true' : 'false'}`);
    }

    public onMounted(): void {
        this.refresh();
        this.watch(() => clickgo.task.systemTaskInfo.taskId, () => {
            this.refresh();
        });
    }

}
