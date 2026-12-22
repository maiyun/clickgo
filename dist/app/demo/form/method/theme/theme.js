import * as clickgo from 'clickgo';
export default class extends clickgo.form.AbstractForm {
    async get(name) {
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
    async load() {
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
    remove() {
        clickgo.theme.remove(this, 'dark').catch((e) => { throw e; });
    }
    clear() {
        clickgo.theme.clear(this).catch((e) => { throw e; });
    }
    async setGlobal(name) {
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
    async setGlobalFromFile(path) {
        const n = clickgo.form.notify({
            'title': 'Info',
            'content': 'Theme loading...',
            'type': 'info'
        });
        await clickgo.theme.setGlobal(path, this);
        clickgo.form.hideNotify(n);
        await clickgo.form.dialog(this, 'Done.');
    }
    async clearGlobal() {
        await clickgo.theme.clearGlobal(this);
    }
    setMain(color, hue) {
        clickgo.theme.setMain(color, hue, this);
    }
    /**
     * --- 演示跨宿主自适应主题模式应用（system / light / dark） ---
     * @param mode 目标主题模式
     * @returns 应用完成
     */
    async applyMode(mode) {
        await clickgo.theme.applyMode(this, mode, {
            'light': '/clickgo/theme/software-light',
            'dark': '/clickgo/theme/software-dark',
        });
    }
}
