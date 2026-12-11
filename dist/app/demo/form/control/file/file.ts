import * as clickgo from 'clickgo';

export default class extends clickgo.form.AbstractForm {

    public accept = 'txt';

    public multi = 'false';

    public dir = 'false';

    public maxFileSize = '0';

    public maxTotalSize = '0';

    public maxCount = '0';

    public allowEmpty = 'false';

    public alert = 'true';

    public lastReject = '';

    public list: string[] = [];

    public fd = new FormData();

    public get acceptList(): string[] {
        return this.accept ? [this.accept] : [];
    }

    public select(): void {
        this.refs.file.select();
    }

    public change(files: File[] | null): void {
        this.lastReject = '';
        this.list = [];
        this.fd = new FormData();
        if (!files) {
            return;
        }
        for (const file of files) {
            this.list.push(`${file.webkitRelativePath || file.name} (${clickgo.tool.sizeFormat(file.size)})`);
            this.fd.append('file', file, file.name);
        }
    }

    public onReject(detail: { 'code': string; 'message': string; }): void {
        this.lastReject = `[${detail.code}] ${detail.message}`;
    }

}
