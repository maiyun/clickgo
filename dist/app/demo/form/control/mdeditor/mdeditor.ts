import * as clickgo from 'clickgo';
import imgFrm from '../arteditor/img';

export default class extends clickgo.form.AbstractForm {

    public theme = ['auto'];

    public themes = ['auto', 'light', 'dark'];

    public mode: 'edit' | 'split' | 'preview' = 'split';

    public disabled = false;

    public readonly = false;

    public scrollSync = true;

    public selectable = true;

    public simpleToolbar = false;

    public get toolbarConfig(): string[][] | undefined {
        if (!this.simpleToolbar) {
            return undefined;
        }
        return [
            ['heading', 'bold', 'italic'],
            ['ul', 'ol', 'link', 'image']
        ];
    }

    public fillLongText(): void {
        const sections: string[] = ['# Long Document for Scroll Sync', ''];
        for (let i = 1; i <= 20; ++i) {
            sections.push(`## Section ${i}`, '', `Paragraph ${i} with **bold**, *italic*, and \`inline code\` to test bidirectional scroll sync.`, '', `- Item ${i}.1`, `- Item ${i}.2`, '');
        }
        this.text = sections.join('\n');
    }

    public text = [
        '# ClickGo Markdown Editor',
        '',
        'Built with native **Toolbar**, **Monaco**, and **Marked**.',
        '',
        '## Features',
        '',
        '- Switch between **Edit**, **Split**, and **Preview** modes',
        '- Bidirectional scroll sync in split mode',
        '- Custom toolbar groups and image callbacks',
        '',
        '> Theme colors and dark mode follow ClickGo automatically.',
        '',
        '```ts',
        'const mode: \'edit\' | \'split\' | \'preview\' = \'split\';',
        '```',
        '',
        '| Mode | Editor | Preview |',
        '| --- | --- | --- |',
        '| Edit | Yes | No |',
        '| Split | Yes | Yes |',
        '| Preview | No | Yes |'
    ].join('\n');

    public html = '';

    public async imgselect(cb: (url: string, opt?: clickgo.control.IMdeditorImageOptions) => void): Promise<void> {
        const frm = await clickgo.form.create(this, imgFrm);
        const path = await frm.showDialog();
        if (!path) {
            return;
        }
        cb('https://cdn.jsdelivr.net/npm/clickgo@3.7.0/dist/app/demo/' + path, {
            'alt': path
        });
    }

    public imgupload(e: clickgo.control.IMdeditorImguploadEvent): void {
        const reader = new FileReader();
        reader.onload = () => {
            if (typeof reader.result === 'string') {
                Promise.resolve(e.detail.callback(reader.result, { 'alt': 'pasted-image' })).catch(() => {});
            }
        };
        reader.readAsDataURL(e.detail.file);
    }

}
