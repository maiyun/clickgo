import * as clickgo from 'clickgo';

interface ISettingsState {
    'publicSite': boolean;
    'region': string[];
    'siteTitle': string;
    'workersLogs': boolean;
    'invocationLogs': boolean;
    'persistDashboard': boolean;
    'workersTraces': boolean;
    'samplingRate': string;
    'announcement': string;
}

const DEFAULT_STATE: ISettingsState = {
    'publicSite': true,
    'region': ['ap-east'],
    'siteTitle': 'ClickGo Workspace',
    'workersLogs': true,
    'invocationLogs': true,
    'persistDashboard': true,
    'workersTraces': false,
    'samplingRate': '100',
    'announcement': 'Scheduled maintenance window: Sunday 02:00 UTC.',
};

export default class extends clickgo.form.AbstractForm {

    /** --- 当前锚点高亮分区 --- */
    public activeSection = 'general';

    /** --- 右侧目录分区定义 --- */
    public sections = [
        { 'id': 'general', 'label': 'General' },
        { 'id': 'observability', 'label': 'Observability' },
        { 'id': 'content', 'label': 'Announcement' },
        { 'id': 'danger', 'label': 'Danger Zone', 'danger': true },
    ];

    /** --- 区域下拉选项 --- */
    public regions = [
        { 'value': 'ap-east', 'label': 'Asia Pacific' },
        { 'value': 'us-west', 'label': 'US West' },
        { 'value': 'eu-central', 'label': 'EU Central' },
    ];

    /** --- 表单草稿与快照追踪（支持自动脏比对与一键回退） --- */
    public form = clickgo.tool.createDraft(DEFAULT_STATE);

    /**
     * --- 恢复站点标题默认值 ---
     * @returns 无返回值
     */
    public resetTitle(): void {
        this.form.data.siteTitle = DEFAULT_STATE.siteTitle;
    }

    /**
     * --- 演示分区头右侧动作 ---
     * @returns 无返回值
     */
    public addDestination(): void {
        clickgo.form.alert('Destination editor opened', 'info');
    }

    /**
     * --- 放弃当前未保存改动并恢复快照 ---
     * @returns 无返回值
     */
    public discard(): void {
        this.form.discard();
    }

    /**
     * --- 保存当前草稿为最新快照 ---
     * @returns 无返回值
     */
    public save(): void {
        this.form.commit();
        clickgo.form.alert('Settings saved', 'primary');
    }

    /**
     * --- 危险区重置全部设置到初始默认 ---
     * @returns 无返回值
     */
    public resetAll(): void {
        this.form.init(DEFAULT_STATE);
        clickgo.form.alert('Workspace settings restored to defaults', 'warning');
    }

}
