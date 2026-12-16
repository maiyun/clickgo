import * as clickgo from 'clickgo';

export default class extends clickgo.control.AbstractControl {

    public props: {
        /** --- 项级排布方式：row 左右排布（默认），column 上下排布 --- */
        'layout': 'row' | 'column';
        /** --- 右侧控件区的排列方向，默认 h --- */
        'direction': 'h' | 'v';
        /** --- 控件区子元素间距 --- */
        'gutter': number | string;
        /** --- 控件区水平对齐方式 --- */
        'alignH': string | undefined;
        /** --- 控件区垂直对齐方式，默认 center --- */
        'alignV': string | undefined;
        /** --- 设置项标题 --- */
        'title': string;
        /** --- 设置项描述文本 --- */
        'note': string;
        /** --- 可选语义样式，如 danger --- */
        'type': '' | 'primary' | 'info' | 'warning' | 'danger' | 'cg';
    } = {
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
