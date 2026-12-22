import * as clickgo from 'clickgo';

export default class extends clickgo.form.AbstractForm {

    public list: any[] = [];

    public onLauncherFolderNameChanged(id: string, name: string): void {
        const date = new Date();
        this.list.unshift({
            'time': date.getHours().toString() + ':' + date.getMinutes().toString() + ':' + date.getSeconds().toString(),
            'name': 'launcherFolderNameChanged',
            'content': JSON.stringify({
                'id': id,
                'name': name
            })
        });
    }

    public onHashChanged(hash: string): void {
        const date = new Date();
        this.list.unshift({
            'time': date.getHours().toString() + ':' + date.getMinutes().toString() + ':' + date.getSeconds().toString(),
            'name': 'hashChanged',
            'content': hash
        });
    }

    public onKeydown(e: KeyboardEvent): void {
        const date = new Date();
        this.list.unshift({
            'time': date.getHours().toString() + ':' + date.getMinutes().toString() + ':' + date.getSeconds().toString(),
            'name': 'keydown',
            'content': e.key
        });
    }

    public onOpenFiles(paths: string[], info: clickgo.host.IOpenFilesInfo): void {
        const date = new Date();
        this.list.unshift({
            'time': date.getHours().toString() + ':' + date.getMinutes().toString() + ':' + date.getSeconds().toString(),
            'name': 'openFiles',
            'content': JSON.stringify({
                'paths': paths,
                'info': info
            })
        });
    }

    public onKeyup(e: KeyboardEvent): void {
        const date = new Date();
        this.list.unshift({
            'time': date.getHours().toString() + ':' + date.getMinutes().toString() + ':' + date.getSeconds().toString(),
            'name': 'keyup',
            'content': e.key
        });
    }

}
