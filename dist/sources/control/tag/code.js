import * as clickgo from 'clickgo';
export default class extends clickgo.control.AbstractControl {
    emits = {
        'close': null,
        'drop': null,
    };
    props = {
        'type': 'default',
        'plain': false,
        'size': 's',
        'sizeh': false,
        'rsize': 'l',
        'close': false,
        'drag': false,
        'inline': false,
    };
    /** --- 拖动提出 --- */
    down(oe) {
        clickgo.modules.pointer.drag(oe, this.element, {
            'data': {
                'index': clickgo.dom.index(this.element),
                'tag': 'cg-tag',
            }
        });
    }
    /** --- 落入 --- */
    drop(e) {
        if (typeof e.detail.value !== 'object') {
            return;
        }
        if (e.detail.value.tag !== 'cg-tag') {
            return;
        }
        const event = {
            'detail': {
                'before': e.detail.value.index,
                'after': clickgo.dom.index(this.element),
            }
        };
        this.emit('drop', event);
    }
}
