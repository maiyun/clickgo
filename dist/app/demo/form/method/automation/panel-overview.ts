import * as clickgo from 'clickgo';

export default class extends clickgo.form.AbstractPanel {

    public goSettings(): void {
        this.rootForm.switchPanel('settings');
    }

}
