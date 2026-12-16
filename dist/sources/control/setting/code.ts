import * as clickgo from 'clickgo';

export default class extends clickgo.control.AbstractControl {

    public props: {
        /** --- 分区标题（显示在列表框上方外部） --- */
        'title': string;
        /** --- 分区说明文本（显示在标题下方） --- */
        'note': string;
        /** --- 语义样式，如 danger 用于危险区域 --- */
        'type': '' | 'primary' | 'info' | 'warning' | 'danger' | 'cg';
    } = {
            'title': '',
            'note': '',
            'type': '',
        };

}
