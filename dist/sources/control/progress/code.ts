import * as clickgo from 'clickgo';

export default class extends clickgo.control.AbstractControl {

    public emits = {
        'update:modelValue': null,
    };

    public props: {
        'modelValue': number | string;
        'type': 'default' | 'primary' | 'info' | 'warning' | 'danger' | 'cg';
    } = {
            'modelValue': 0,
            'type': 'default',
        };

    /** --- 规范化进度值，严格钳位至 0～100（支持小数，非法或负数回退 0，超出 100 按 100 展示） --- */
    public get percent(): number {
        const raw = this.props.modelValue;
        if (typeof raw === 'string' && raw.trim() === '') {
            return 0;
        }
        const num = Number(raw);
        if (num === Infinity || num >= 100) {
            return 100;
        }
        if (!Number.isFinite(num) || num <= 0) {
            return 0;
        }
        return num;
    }

}
