import * as clickgo from 'clickgo';
export default class extends clickgo.form.AbstractForm {
    key = 'test';
    val = 'val';
    list = [];
    ppath = '';
    async get() {
        const value = await clickgo.storage.get(this, this.key);
        const text = value === null ? 'null' : (typeof value === 'string' ? value : JSON.stringify(value));
        await clickgo.form.dialog(this, text);
    }
    async set() {
        await clickgo.storage.set(this, this.key, this.val);
        await clickgo.form.dialog(this, 'done');
    }
    async remove() {
        await clickgo.form.dialog(this, await clickgo.storage.remove(this, this.key) ? 'true' : 'false');
    }
    async getkeys() {
        this.list.length = 0;
        const arr = await clickgo.storage.keys(this);
        for (const key of arr) {
            this.list.push(key);
        }
    }
    async getlist() {
        this.list.length = 0;
        const obj = await clickgo.storage.list(this);
        for (const key in obj) {
            this.list.push(key + ': ' + obj[key].toString() + ' Bytes');
        }
    }
    async all() {
        this.list.length = 0;
        this.ppath = '';
        const obj = await clickgo.storage.all();
        for (const key in obj) {
            if (!this.ppath) {
                this.ppath = key;
            }
            this.list.push(key + ': ' + obj[key].toString() + ' Bytes');
        }
    }
    async clear() {
        await clickgo.form.dialog(this, 'Removed ' + (await clickgo.storage.clear(this.ppath)).toString() + ' items.');
    }
}
