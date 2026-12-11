import * as clickgo from 'clickgo';
export default class extends clickgo.form.AbstractForm {
    accept = 'txt';
    multi = 'false';
    dir = 'false';
    maxFileSize = '0';
    maxTotalSize = '0';
    maxCount = '0';
    allowEmpty = 'false';
    alert = 'true';
    lastReject = '';
    list = [];
    fd = new FormData();
    get acceptList() {
        return this.accept ? [this.accept] : [];
    }
    select() {
        this.refs.file.select();
    }
    change(files) {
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
    onReject(detail) {
        this.lastReject = `[${detail.code}] ${detail.message}`;
    }
}
