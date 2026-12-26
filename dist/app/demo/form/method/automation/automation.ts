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
        { 'value': 'us-west', 'label': 'North America West (US-West)' },
        { 'value': 'ca', 'label': 'Canada Central (CA)' },
        { 'value': 'eu', 'label': 'Europe Frankfurt (EU)' },
        { 'value': 'uk', 'label': 'Europe London (UK)' },
        { 'value': 'nl', 'label': 'Europe Amsterdam (NL)' },
        { 'value': 'fr', 'label': 'Europe Paris (FR)' },
        { 'value': 'me', 'label': 'Middle East Dubai (ME)' },
        { 'value': 'in', 'label': 'India Mumbai (IN)' },
        { 'value': 'jp', 'label': 'Japan Tokyo (JP)' },
        { 'value': 'kr', 'label': 'South Korea Seoul (KR)' },
        { 'value': 'sg', 'label': 'Singapore (SG)' },
        { 'value': 'as', 'label': 'Asia-Pacific (AS)' },
        { 'value': 'au', 'label': 'Australia Sydney (AU)' },
    ];

    public autoSync = false;

    public includeArchived = false;

    public maxRows = '50';

    public dateRange: number[] = [];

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

    public applyFilter(): void {
        const regionText = this.regionOptions.find(o => o.value === this.region[0])?.label ?? this.region.join(',');
        const rangeText = this.dateRange.length === 2 ? 'range=SET' : 'range=ANY';
        this.filterSummary = `Applied: "${this.keyword || '*'}" · ${regionText || 'All'} · max=${this.maxRows} · ${rangeText} · sync=${this.autoSync ? 'ON' : 'OFF'} · archived=${this.includeArchived ? 'YES' : 'NO'}`;
        this._log(`Filter applied -> ${this.filterSummary}`);
    }

    public runMenuAction(action: string): void {
        this.filterSummary = `Menu action executed: ${action}`;
        this._log(`Menu action -> ${action}`);
    }

    public resetFilters(): void {
        this.keyword = '';
        this.region = ['cn'];
        this.maxRows = '50';
        this.dateRange = [];
        this.autoSync = false;
        this.includeArchived = false;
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
        this.inspectorText = JSON.stringify(res, null, 2);
        if (res.ok) {
            this._log(`Snapshot v${res.data.version}: ${res.data.nodes.length} semantic nodes, ${res.data.panels.length} active panel(s)`);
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
        this.maxRows = '50';
        this.dateRange = [];
        this.autoSync = false;
        this.includeArchived = false;
        this.filterSummary = 'No filter applied yet';
        this.activePanelKey = 'overview';
        this.logs = [];
        this.screenshotUrl = '';
        this.screenshotMeta = '';
        this.inspectorText = '';
    }

    /** --- 零 AI 依赖的完整脚本演示：演示一次性下发多步顺序指令（含菜单栏、弹出子菜单、切 Panel、wait 与高危确认） --- */
    public async runScriptedDemo(): Promise<void> {
        if (this.running) {
            return;
        }
        this.running = true;
        this.logs = [];
        this._log('Starting zero-AI scripted batch automation session...');

        await clickgo.automation.run(this, async (session) => {
            const snap1 = session.snapshot();
            if (!snap1.ok) {
                this._log(`Snapshot failed: ${snap1.error.message}`);
                return;
            }
            this.inspectorText = JSON.stringify(snap1.data, null, 2);
            const secretNode = snap1.data.nodes.find(n => n.name === 'API Secret Token');
            const secretVal = typeof secretNode?.value === 'string' ? secretNode.value : '';
            this._log(`1. Snapshot v${snap1.data.version}: ${snap1.data.nodes.length} nodes (password masked as "${secretVal}")`);
            this._log('2. Dispatching 15-step sequence (inputs, menus, submenus, panel switch, high-risk menu gate)...');

            const batch = await session.act([
                { 'name': 'Keyword Search', 'action': 'input', 'value': 'edge-gateway' },
                { 'name': 'Region Filter', 'action': 'select', 'label': 'Asia-Pacific (AS)' },
                { 'name': 'Max Rows', 'action': 'input', 'value': '120' },
                { 'name': 'Time Range', 'action': 'select', 'value': 'last7days' },
                { 'name': 'Auto Sync', 'action': 'toggle', 'value': true },
                { 'name': 'Include Archived', 'action': 'toggle', 'value': true },
                { 'name': 'Apply Filter', 'action': 'click' },
                { 'name': 'Filter Result Summary', 'action': 'read' },
                { 'name': 'Demo Menu Bar', 'value': 'File / Export / Export JSON' },
                { 'name': 'Row More Actions', 'value': 'Repair / Pickup Address' },
                { 'name': 'Open Settings Panel', 'action': 'click' },
                { 'name': 'Panel Endpoint', 'action': 'wait', 'timeout': 3000 },
                { 'name': 'Panel Endpoint', 'action': 'input', 'value': 'https://as.internal/v2' },
                { 'name': 'Panel Strict Mode', 'action': 'toggle', 'value': true },
                {
                    'name': 'Row More Actions',
                    'value': 'Delete Row',
                    'reason': 'Scripted batch demo testing high-risk popup menu confirmation',
                },
            ]);

            if (!batch.ok) {
                this._log(`Batch failed: ${batch.error.code} (${batch.error.message})`);
                return;
            }

            this._log(`3. Batch finished: ${batch.data.completed}/${batch.data.total} steps completed (done=${String(batch.data.done)})`);
            if (batch.data.stoppedAt) {
                this._log(`4. Stopped at step #${batch.data.stoppedAt.index + 1}: ${batch.data.stoppedAt.code}`);
            }

            const snap2 = session.snapshot();
            if (snap2.ok) {
                this.inspectorText = JSON.stringify(snap2.data, null, 2);
            }
        }, { 'label': 'Scripted Batch Automation Demo' });

        this._log('Session ended and virtual pointer hidden.');
        this.running = false;
    }

}
