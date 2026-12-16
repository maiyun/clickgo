import * as clickgo from 'clickgo';
export default class extends clickgo.control.AbstractControl {
    props = {
        'layout': 'row',
        'direction': 'h',
        'gutter': '',
        'alignH': undefined,
        'alignV': 'center',
        'title': '',
        'note': '',
        'type': '',
    };
}
