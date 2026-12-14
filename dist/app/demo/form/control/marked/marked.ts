import * as clickgo from 'clickgo';

export default class extends clickgo.form.AbstractForm {

    public html = '';

    public text = '# Marked Demo\n\nSelect **bold** text, `inline code`, or [a link](https://example.com) and right-click.';

    public size = ['12px'];

    public family = false;

    public selectable = true;

    public async onMounted(): Promise<void> {
        await clickgo.core.getModule('marked');
        this.watch('text', (v: string) => {
            this.html = clickgo.modules.marked.parse(v);
        }, {
            'immediate': true,
        });
    }

}
