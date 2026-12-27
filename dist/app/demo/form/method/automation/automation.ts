import * as clickgo from 'clickgo';
import overviewPanel from './panel-overview';
import settingsPanel from './panel-settings';

export default class extends clickgo.form.AbstractForm {

    public keyword = '';

    public secretToken = 'sk-demo-super-secret-value';

    public region: string[] = ['cn'];

    public regionOptions = [
        { 'value': 'cn', 'label': 'China Mainland (CN)' },
        { 'value': 'us-east', 'label': 'North America East (US-East)' },
        { 'value': 'eu', 'label': 'Europe Frankfurt (EU)' },
        { 'value': 'jp', 'label': 'Japan Tokyo (JP)' },
        { 'value': 'sg', 'label': 'Singapore (SG)' },
        { 'value': 'as', 'label': 'Asia-Pacific (AS)' },
    ];

    public throttle = 30;

    public autoSync = false;

    public includeArchived = false;

    public customHits = 0;

    public filterSummary = 'No filter applied yet';

    public purgeCount = 0;

    public activePanelKey = 'overview';

    public panelMap: Record<string, new () => clickgo.form.AbstractPanel> = {
        'overview': overviewPanel,
        'settings': settingsPanel,
    };

    public running = false;

    public logs: string[] = [];

    public inspectorText = '';

    public screenshotUrl = '';

    public screenshotMeta = '';

    private _log(msg: string): void {
        const now = new Date();
        const ts = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;
        this.logs.push(`[${ts}] ${msg}`);
    }

    public switchPanel(key: string): void {
        this.activePanelKey = key;
    }

    public triggerCustomHtml(): void {
        ++this.customHits;
        this._log(`Custom plain HTML button clicked (#${this.customHits})`);
    }

    public onContextRowDown(e: PointerEvent): void {
        clickgo.modules.pointer.menu(e, (me) => {
            const row = this.refs.ctxRow as HTMLElement | undefined;
            const pop = this.refs.ctxMenu as HTMLElement | undefined;
            if (row && pop) {
                clickgo.form.showPop(row, pop, me);
            }
        });
    }

    public applyFilter(): void {
        const regionText = this.regionOptions.find(o => o.value === this.region[0])?.label ?? this.region.join(',');
        this.filterSummary = `Applied: "${this.keyword || '*'}" · ${regionText || 'All'} · throttle=${this.throttle}% · sync=${this.autoSync ? 'ON' : 'OFF'} · archived=${this.includeArchived ? 'YES' : 'NO'}`;
        this._log(`Filter applied -> ${this.filterSummary}`);
        clickgo.form.alert('Filter applied', 'primary');
    }

    public runMenuAction(action: string): void {
        this.filterSummary = `Menu action executed: ${action}`;
        this._log(`Menu action -> ${action}`);
    }

    public resetFilters(): void {
        this.keyword = '';
        this.region = ['cn'];
        this.throttle = 30;
        this.autoSync = false;
        this.includeArchived = false;
        this.customHits = 0;
        this.filterSummary = 'Filters reset via menu';
        this._log('Filters reset via menu');
    }

    public purgeCache(): void {
        ++this.purgeCount;
        this.filterSummary = `Cache purged (#${this.purgeCount}) for region ${this.region[0] || 'all'}`;
        this._log(`High-risk Purge Cache executed (#${this.purgeCount})`);
    }

    public inspectSnapshot(): void {
        const res = clickgo.automation.snapshot(this);
        if (res.ok) {
            this.inspectorText = res.data.tree;
            this._log(`Snapshot v${res.data.version}: ${res.data.nodes.length} nodes discovered with zero ai-name`);
        }
    }

    public async captureScreen(): Promise<void> {
        const res = await clickgo.automation.capture(this, { 'includePointer': true, 'format': 'png' });
        if (!res.ok) {
            this._log(`Capture failed: ${res.error.message}`);
            return;
        }
        this.screenshotUrl = res.data.dataUrl;
        this.screenshotMeta = `${res.data.width}×${res.data.height} · ${res.data.mimeType} · ${(res.data.blob.size / 1024).toFixed(1)} KB`;
        this._log(`Captured screenshot (${this.screenshotMeta})`);
    }

    public inspectCommands(): void {
        const winBridge = (window as unknown as {
            'clickgo'?: { 'command'?: clickgo.command.IPageBridge; };
        }).clickgo?.command;
        const cmds = winBridge
            ? winBridge.list(this.taskId)
            : clickgo.command.list(this.taskId).filter(c => c.exposed);
        this.inspectorText = JSON.stringify(cmds.map(c => ({
            'name': c.name,
            'title': c.title,
            'readOnlyHint': c.annotations?.readOnlyHint ?? false,
            'consequentialHint': c.annotations?.consequentialHint ?? false,
        })), null, 2);
        this._log(`MCP / clickgo.command exposed ${cmds.length} command(s) for task ${this.taskId}`);
    }

    public resetAll(): void {
        this.keyword = '';
        this.region = ['cn'];
        this.throttle = 30;
        this.autoSync = false;
        this.includeArchived = false;
        this.customHits = 0;
        this.filterSummary = 'No filter applied yet';
        this.activePanelKey = 'overview';
        this.logs = [];
        this.screenshotUrl = '';
        this.screenshotMeta = '';
        this.inspectorText = '';
    }

    /** --- 零 AI 通用原语脚本演示：无 ai-name 自动发现、输入、下拉点击、拖拽、右键菜单、自定义 HTML、切 Panel 与 ai-danger 拦截 --- */
    public async runScriptedDemo(): Promise<void> {
        if (this.running) {
            return;
        }
        this.running = true;
        this.logs = [];
        if (this.activePanelKey !== 'overview') {
            this.activePanelKey = 'overview';
            await clickgo.tool.sleep(80);
        }
        this._log('Starting universal pointer/DOM automation demo...');

        await clickgo.automation.run(this, async (session) => {
            const snap1 = session.snapshot();
            if (!snap1.ok) {
                this._log(`Snapshot failed: ${snap1.error.message}`);
                return;
            }
            this.inspectorText = snap1.data.tree;
            const pwdNode = snap1.data.nodes.find(n => n.role === 'password');
            this._log(`1. Snapshot v${snap1.data.version}: ${snap1.data.nodes.length} nodes (password="${pwdNode?.value ?? ''}")`);
            this._log('2. Running universal primitives: type, popup click, drag, rightclick, custom HTML, panel switch, danger gate...');

            const batch = await session.act([
                { 'name': 'Keyword Search', 'action': 'type', 'text': 'edge-gateway' },
                { 'name': 'Region Filter', 'action': 'click' },
                { 'name': 'Asia-Pacific (AS)', 'action': 'wait', 'timeout': 2000 },
                { 'name': 'Asia-Pacific (AS)', 'action': 'click' },
                { 'name': 'Throttle Limit', 'action': 'drag', 'dx': 70, 'dy': 0 },
                { 'name': 'Auto Sync', 'action': 'click' },
                { 'name': 'Include Archived', 'action': 'click' },
                { 'name': 'Custom HTML Action', 'action': 'click' },
                { 'name': 'Right-Click Target Row', 'action': 'rightclick' },
                { 'name': 'Inspect Row', 'action': 'wait', 'timeout': 2000 },
                { 'name': 'Inspect Row', 'action': 'click' },
                { 'name': 'Apply Filter', 'action': 'click' },
                { 'name': 'Switch to Settings Panel', 'action': 'click' },
                { 'name': 'Enter target endpoint URL', 'action': 'wait', 'timeout': 3000 },
                { 'name': 'Enter target endpoint URL', 'action': 'type', 'text': 'https://as.internal/v2' },
                { 'name': 'Strict Mode', 'action': 'click' },
                {
                    'name': 'Purge Cache (High-Risk)',
                    'action': 'click',
                    'reason': 'Universal demo verifying ai-danger hard confirmation gate',
                },
            ]);

            if (!batch.ok) {
                this._log(`Batch failed: ${batch.error.code} (${batch.error.message})`);
                return;
            }

            this._log(`3. Batch finished: ${batch.data.completed}/${batch.data.total} steps (done=${String(batch.data.done)})`);
            if (batch.data.stoppedAt) {
                this._log(`4. Stopped at step #${batch.data.stoppedAt.index + 1}: ${batch.data.stoppedAt.code}`);
            }

            const snap2 = session.snapshot();
            if (snap2.ok) {
                this.inspectorText = snap2.data.tree;
            }
        }, { 'label': 'Universal UI Automation Demo' });

        this._log('Session ended and virtual pointer hidden.');
        this.running = false;
    }

}
