import * as clickgo from 'clickgo';

export default class extends clickgo.form.AbstractForm {

    public key = 'test';

    public val = 'val';

    public list: string[] = [];

    public ppath: string = '';

    public async get(): Promise<void> {
        const value = await clickgo.storage.get(this, this.key);
        const text = value === null ? 'null' : (typeof value === 'string' ? value : JSON.stringify(value));
        await clickgo.form.dialog(this, text);
    }

    public async set(): Promise<void> {
        await clickgo.storage.set(this, this.key, this.val);
        await clickgo.form.dialog(this, 'done');
    }

    public async remove(): Promise<void> {
        await clickgo.form.dialog(this, await clickgo.storage.remove(this, this.key) ? 'true' : 'false');
    }

    public async getkeys(): Promise<void> {
        this.list.length = 0;
        const arr = await clickgo.storage.keys(this);
        for (const key of arr) {
            this.list.push(key);
        }
    }

    public async getlist(): Promise<void> {
        this.list.length = 0;
        const obj = await clickgo.storage.list(this);
        for (const key in obj) {
            this.list.push(key + ': ' + obj[key].toString() + ' Bytes');
        }
    }

    public async all(): Promise<void> {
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

    public async clear(): Promise<void> {
        await clickgo.form.dialog(this, 'Removed ' + (await clickgo.storage.clear(this.ppath)).toString() + ' items.');
    }

}
