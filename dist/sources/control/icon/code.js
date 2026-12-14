import * as clickgo from 'clickgo';
export default class extends clickgo.control.AbstractControl {
    props = {
        'name': '',
        'size': 's'
    };
    /** --- 内置 SVG 图标注册表，统一使用 24×24 圆润断线描边规范 --- */
    opt = {
        'question': true,
        'info': true,
        'cut': true,
        'copy': true,
        'paste': true,
        'sun': true,
        'moon': true,
        'drag': true,
        'close': true,
        'keyboard': true,
        'eye': true,
        'eye-slash': true,
        'refresh': true,
        'trash': true,
        'plus': true,
        'speaker': true,
        'cpu': true,
        'key': true,
        'surveillance': true,
        'record': true
    };
}
