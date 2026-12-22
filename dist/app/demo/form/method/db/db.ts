import * as clickgo from 'clickgo';

export default class extends clickgo.form.AbstractForm {

    public dbName = 'demo';

    public noteText = 'Hello ClickGo DB';

    public result = '';

    /**
     * --- 检查当前宿主是否提供数据库能力 ---
     * @returns 更新结果显示
     */
    public checkAvailable(): void {
        this.result = `clickgo.db.isAvailable() => ${clickgo.db.isAvailable() ? 'true' : 'false'}`;
    }

    /**
     * --- 打开应用专属数据库，执行建表、写入、查询并关闭句柄 ---
     * @returns 更新结果显示
     */
    public async runAppDbDemo(): Promise<void> {
        const opened = await clickgo.db.openApp(this, this.dbName || 'demo');
        if (!opened) {
            this.result = 'openApp() returned null (database unavailable in this host).';
            return;
        }
        try {
            await clickgo.db.execute(
                this,
                opened.handleId,
                'CREATE TABLE IF NOT EXISTS notes (id INTEGER PRIMARY KEY AUTOINCREMENT, body TEXT NOT NULL)'
            );
            await clickgo.db.execute(
                this,
                opened.handleId,
                'INSERT INTO notes (body) VALUES (?)',
                [this.noteText || 'empty']
            );
            const rows = await clickgo.db.query(
                this,
                opened.handleId,
                'SELECT id, body FROM notes ORDER BY id DESC LIMIT 5'
            );
            this.result = JSON.stringify(rows, null, 2);
        }
        finally {
            await clickgo.db.close(this, opened.handleId);
        }
    }

    /**
     * --- 通过标准 VFS 文件框选择 SQLite 文件并读取表清单 ---
     * @returns 更新结果显示
     */
    public async openDbFile(): Promise<void> {
        const paths = await clickgo.fs.openDialog(this, {
            'title': 'Choose a SQLite database',
            'filters': [
                { 'name': 'SQLite DB', 'accept': ['db', 'sqlite', 'sqlite3'] },
                { 'name': 'All Files', 'accept': ['*'] },
            ],
        });
        if (!paths?.length) {
            this.result = 'openDialog() cancelled.';
            return;
        }
        const opened = await clickgo.db.openFile(this, paths[0]);
        if (!opened) {
            this.result = `openFile("${paths[0]}") returned null.`;
            return;
        }
        try {
            const tables = await clickgo.db.query(
                this,
                opened.handleId,
                'SELECT name, type FROM sqlite_master WHERE type = \'table\' ORDER BY name'
            );
            this.result = `Path: ${paths[0]}\n${JSON.stringify(tables, null, 2)}`;
        }
        finally {
            await clickgo.db.close(this, opened.handleId);
        }
    }

}
