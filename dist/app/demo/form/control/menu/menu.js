import * as clickgo from 'clickgo';
export default class extends clickgo.form.AbstractForm {
    radio = 'radio1';
    check1 = true;
    check2 = false;
    check3 = true;
    /** --- 长菜单中最后点击的菜单项 --- */
    selectedItem = '';
    onCheck(event) {
        event.preventDefault();
    }
    async onRadio(event, o, n) {
        if (o !== 'radio2') {
            return;
        }
        event.preventDefault();
        await clickgo.form.dialog(this, 'When the value is set to "radio2," this option cannot be selected. Now is: ' + n);
    }
    async dialogClick() {
        await clickgo.form.dialog(this, 'Dialog from menu item clicked.');
    }
    onHoverAction(action) {
        this.selectedItem = `Hover action: ${action}`;
    }
}
