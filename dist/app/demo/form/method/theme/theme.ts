import * as clickgo from 'clickgo';

export default class extends clickgo.form.AbstractForm {

    public async get(name: 'dark' | 'light' | 'cyber-dark' | 'admin-light' | 'dashboard-light' | 'cloud-light' | 'cloud-dark' | 'modern-dark' | 'modern-light' | 'software-dark' | 'software-light' | 'classic-light'): Promise<clickgo.theme.ITheme | null> {
        const f = await clickgo.fs.getContent(this, '/clickgo/theme/' + name + '.cgt');
        if (!f) {
            return null;
        }
        if (typeof f === 'string') {
            return null;
        }
        const t = await clickgo.theme.read(f);
        if (!t) {
            return null;
        }
        return t;
    }

    public async load(): Promise<void> {
        const n = clickgo.form.notify({
            'title': 'Info',
            'content': 'Theme loading...',
            'type': 'info'
        });
        const t = await this.get('dark');
        if (!t) {
            clickgo.form.hideNotify(n);
            return;
        }
        clickgo.form.hideNotify(n);
        const r = await clickgo.theme.load(this, t);
        await clickgo.form.dialog(this, 'Result: ' + (r ? 'true' : 'false'));
    }

    public remove(): void {
        clickgo.theme.remove(this, 'dark').catch((e) => { throw e; });
    }

    public clear(): void {
        clickgo.theme.clear(this).catch((e) => { throw e; });
    }

    public async setGlobal(name: 'dark' | 'light' | 'cyber-dark' | 'admin-light' | 'dashboard-light' | 'cloud-light' | 'cloud-dark' | 'modern-dark' | 'modern-light' | 'software-dark' | 'software-light' | 'classic-light'): Promise<void> {
        const n = clickgo.form.notify({
            'title': 'Info',
            'content': 'Theme loading...',
            'type': 'info'
        });
        const t = await this.get(name);
        if (!t) {
            clickgo.form.hideNotify(n);
            return;
        }
        clickgo.form.hideNotify(n);
        await clickgo.theme.setGlobal(t, this);
        await clickgo.form.dialog(this, 'Done.');
    }

    public async setGlobalFromFile(path: string): Promise<void> {
        const n = clickgo.form.notify({
            'title': 'Info',
            'content': 'Theme loading...',
            'type': 'info'
        });
        await clickgo.theme.setGlobal(path, this);
        clickgo.form.hideNotify(n);
        await clickgo.form.dialog(this, 'Done.');
    }

    public async clearGlobal(): Promise<void> {
        await clickgo.theme.clearGlobal(this);
    }

    public setMain(color?: string, hue?: number): void {
        clickgo.theme.setMain(color, hue, this);
    }

    /**
     * --- 演示跨宿主自适应主题模式应用（system / light / dark） ---
     * @param mode 目标主题模式
     * @returns 应用完成
     */
    public async applyMode(mode: clickgo.theme.TThemeMode): Promise<void> {
        await clickgo.theme.applyMode(this, mode, {
            'light': '/clickgo/theme/software-light',
            'dark': '/clickgo/theme/software-dark',
        });
    }

}
