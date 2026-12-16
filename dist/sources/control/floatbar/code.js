import * as clickgo from 'clickgo';
export default class extends clickgo.control.AbstractControl {
    props = {
        'show': false,
        'text': '',
        'position': 'sticky',
        'type': 'info',
    };
}
