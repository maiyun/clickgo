import * as clickgo from 'clickgo';

export default class extends clickgo.control.AbstractControl {

    public props: {
        /** --- 是否显示浮动条（切换时自动缓动滑入/滑出） --- */
        'show': boolean | string;
        /** --- 左侧状态提示文案 --- */
        'text': string;
        /** --- 定位方式：sticky（默认，适合放 flow 内）、absolute（适合放相对定位容器内）、fixed（视口底部） --- */
        'position': 'sticky' | 'absolute' | 'fixed';
        /** --- 左侧提示图标的语义色 --- */
        'type': '' | 'primary' | 'info' | 'warning' | 'danger' | 'cg';
    } = {
            'show': false,
            'text': '',
            'position': 'sticky',
            'type': 'info',
        };

}
