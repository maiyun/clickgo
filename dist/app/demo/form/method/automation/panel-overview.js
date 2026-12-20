import * as clickgo from 'clickgo';
export default class extends clickgo.form.AbstractPanel {
    goSettings() {
        this.rootForm.switchPanel('settings');
    }
}
