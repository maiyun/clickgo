import * as clickgo from 'clickgo';
export default class extends clickgo.control.AbstractControl {
    props = {
        'type': 'default',
        'plain': false,
        'pulse': false,
        'lit': true,
        'sub': false,
        'size': 's',
    };
}
