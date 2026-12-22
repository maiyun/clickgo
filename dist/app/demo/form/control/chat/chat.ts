import * as clickgo from 'clickgo';

export default class extends clickgo.form.AbstractForm {

    public input = '';

    public showAvatar = true;

    public showName = true;

    public flatPeer = true;

    public toolMode: Array<'full' | 'compact' | 'hidden'> = ['full'];

    public pending = false;

    public thinking = false;

    public collapseProcess = true;

    public activeInteraction: clickgo.control.IChatInteraction | null = null;

    public pendingAttachments: clickgo.control.IChatAttachment[] = [];

    public messages: clickgo.control.IChatMessage[] = [
        {
            'id': 'm_sys_1',
            'side': 'center',
            'type': 'system',
            'content': 'Today 10:00',
        },
        {
            'id': 'm_u_1',
            'side': 'self',
            'type': 'text',
            'sender': { 'name': 'Alex' },
            'content': 'Check active locator devices across CN and AS data centers.',
            'time': '10:01',
            'attachments': [
                { 'id': 'a1', 'type': 'file', 'name': 'device-filter.json', 'size': 2048 },
            ],
        },
        {
            'id': 'm_tool_1',
            'side': 'peer',
            'type': 'tool',
            'tools': [
                {
                    'id': 'call_demo_1',
                    'name': 'api_call',
                    'display': 'Query locator list',
                    'summary': 'locator/list (dc=cn)',
                    'status': 'done',
                    'reasoning': 'Need to query the locator endpoint for CN first.',
                    'input': '{"endpoint":"locator/list","params":"{\\"dc\\":\\"cn\\",\\"page\\":1}"}',
                    'output': '{"ok":true,"data":{"total":5,"list":[{"uid":"loc_1","name":"Tracker-01"}]}}',
                    'token': { 'input': 920, 'cache': 0, 'output': 120, 'reasoning': 42, 'total': 1040 },
                    'cost': '$0.0002',
                },
            ],
        },
        {
            'id': 'm_ai_1',
            'side': 'peer',
            'type': 'markdown',
            'sender': { 'name': 'Assistant', 'tag': 'AI', 'tagType': 'info' },
            'reasoning': 'Both CN and AS returned 5 devices. Summarize clearly with an in-app link.',
            'content': 'Found **5 active locators**.\n\nOpen [Locator List](#locatorlist) for details.',
            'time': '10:01',
            'token': { 'input': 1200, 'cache': 800, 'output': 90, 'reasoning': 28, 'total': 1290 },
            'cost': '$0.0003',
            'requestId': 'resp_demo_001',
        },
    ];

    public addAttachment(): void {
        const idx = this.pendingAttachments.length + 1;
        this.pendingAttachments = [
            ...this.pendingAttachments,
            { 'id': `att_${Date.now()}_${idx}`, 'type': 'file', 'name': `report-${idx}.log`, 'size': 4096 * idx },
        ];
    }

    public simulateDangerConfirm(): void {
        this.activeInteraction = {
            'id': `confirm_${Date.now()}`,
            'kind': 'confirm',
            'danger': true,
            'title': 'Confirm high-risk action',
            'description': 'The assistant requests permission to click the highlighted high-risk control.',
            'meta': [
                { 'label': 'Target', 'value': 'Delete Device (ai-danger)' },
                { 'label': 'Action', 'value': 'Click' },
            ],
            'confirmText': 'Approve',
            'cancelText': 'Reject',
        };
    }

    public simulateAskForm(): void {
        this.activeInteraction = {
            'id': `ask_${Date.now()}`,
            'kind': 'form',
            'title': 'Clarify deployment options',
            'description': 'Answer the steps below to continue.',
            'fields': [
                {
                    'key': 'region',
                    'label': 'Target region',
                    'type': 'radio',
                    'required': true,
                    'allowCustom': true,
                    'options': [
                        { 'value': 'cn', 'label': 'CN', 'desc': 'Mainland China' },
                        { 'value': 'as', 'label': 'AS', 'desc': 'Asia-Pacific' },
                        { 'value': 'eu', 'label': 'EU', 'desc': 'Europe West' },
                    ],
                },
                {
                    'key': 'checks',
                    'label': 'Pre-flight checks',
                    'type': 'checkbox',
                    'allowCustom': true,
                    'defaultValue': ['lint'],
                    'options': [
                        { 'value': 'lint', 'label': 'ESLint' },
                        { 'value': 'test', 'label': 'Unit tests' },
                        { 'value': 'archive', 'label': 'Archive check' },
                        { 'value': 'doc', 'label': 'Rebuild docs' },
                    ],
                },
                {
                    'key': 'note',
                    'label': 'Release note (optional)',
                    'type': 'text',
                    'placeholder': 'Short summary for this deployment',
                },
            ],
        };
    }

    public onInteractionSubmit(e: clickgo.control.IChatInteractionSubmitEvent): void {
        const info = e.detail.interaction.kind === 'confirm'
            ? 'Confirmed'
            : JSON.stringify(e.detail.values);
        this.activeInteraction = null;
        clickgo.form.alert(`Interaction submitted: ${info}`, 'primary');
    }

    public onInteractionCancel(): void {
        this.activeInteraction = null;
        clickgo.form.alert('Interaction cancelled', 'warning');
    }

    public simulateHandoff(): void {
        this.messages.push(
            {
                'id': `sys_${Date.now()}`,
                'side': 'center',
                'type': 'system',
                'content': 'Transferred to human support · Jordan joined',
            },
            {
                'id': `human_${Date.now() + 1}`,
                'side': 'peer',
                'type': 'text',
                'variant': 'bubble',
                'sender': { 'name': 'Jordan', 'tag': 'Support', 'tagType': 'primary' },
                'content': 'Hi! I have reviewed the AI history and can help you directly.',
                'time': '10:03',
            }
        );
    }

    public onSend(e: clickgo.control.IChatSendEvent): void {
        this.messages.push({
            'id': `u_${Date.now()}`,
            'side': 'self',
            'type': 'text',
            'sender': { 'name': 'Alex' },
            'content': e.detail.text,
            'attachments': e.detail.attachments,
            'time': 'Now',
        });
        this.input = '';
        this.pendingAttachments = [];
    }

    public recallMessage(msg: clickgo.control.IChatMessage): void {
        const idx = this.messages.findIndex(item => item.id === msg.id);
        if (idx < 0) {
            return;
        }
        const original = msg.content ?? '';
        this.messages.splice(idx, 1, {
            'id': msg.id,
            'side': 'center',
            'type': 'system',
            'content': 'You recalled a message',
            'actions': [{ 'key': 'reedit', 'label': 'Re-edit' }],
            'data': { 'original': original },
        });
    }

    public onSystemAction(e: clickgo.control.IChatSystemActionEvent): void {
        if (e.detail.action === 'reedit') {
            const orig = e.detail.message.data?.['original'];
            this.input = typeof orig === 'string' ? orig : '';
        }
    }

    public copyMessage(msg: clickgo.control.IChatMessage | null): void {
        if (msg?.content && navigator.clipboard) {
            navigator.clipboard.writeText(msg.content).catch(() => undefined);
        }
    }

    public onLinkClick(e: clickgo.control.IChatLinkClickEvent): void {
        if (e.detail.href.startsWith('#')) {
            e.preventDefault();
            clickgo.form.alert(`Intercepted in-app route: ${e.detail.href}`, 'info');
        }
    }

    public onAttachmentClick(e: clickgo.control.IChatAttachmentEvent): void {
        const att = e.detail.attachment;
        clickgo.form.alert(`Clicked ${att.type}: ${att.name} (#${e.detail.index})`, 'info');
    }

    public onPasteFiles(e: clickgo.control.IChatPasteFilesEvent): void {
        const next: clickgo.control.IChatAttachment[] = [];
        for (const file of e.detail.files) {
            const isImage = file.type.startsWith('image/');
            next.push({
                'id': `file_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
                'type': isImage ? 'image' : 'file',
                'name': file.name,
                'size': file.size,
                'url': isImage ? URL.createObjectURL(file) : undefined,
            });
        }
        if (next.length) {
            this.pendingAttachments = [...this.pendingAttachments, ...next];
        }
    }

}
