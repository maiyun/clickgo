import * as clickgo from 'clickgo';
export default class extends clickgo.form.AbstractForm {
    html = '';
    text = '# Marked Demo\n\nSelect **bold** text, `inline code`, or [a link](https://example.com) and right-click.';
    size = ['12px'];
    family = false;
    selectable = true;
    async onMounted() {
        await clickgo.core.getModule('marked');
        this.watch('text', (v) => {
            this.html = clickgo.modules.marked.parse(v);
        }, {
            'immediate': true,
        });
    }
}
