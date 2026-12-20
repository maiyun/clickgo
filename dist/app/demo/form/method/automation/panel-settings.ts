import * as clickgo from 'clickgo';

export default class extends clickgo.form.AbstractPanel {

    public endpoint = '';

    public strictMode = false;

    public goOverview(): void {
        this.rootForm.switchPanel('overview');
    }

}
