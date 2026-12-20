import * as clickgo from 'clickgo';
export default class extends clickgo.form.AbstractPanel {
    endpoint = '';
    strictMode = false;
    goOverview() {
        this.rootForm.switchPanel('overview');
    }
}
