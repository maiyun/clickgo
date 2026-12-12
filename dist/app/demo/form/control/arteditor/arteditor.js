import * as clickgo from 'clickgo';
import imgFrm from './img';
export default class extends clickgo.form.AbstractForm {
    readonly = false;
    disabled = false;
    preview = false;
    size = ['14px'];
    family = false;
    value = [
        {
            'type': 'p',
            'value': 'Article Heading (Whole Paragraph Bold)',
            'b': true
        },
        {
            'type': 'p',
            'value': 'This paragraph demonstrates **inline bold**, *inline italic*, ***bold italic***, a [same-tab link](/docs/guide), and a [new-tab link](https://example.com "_blank").'
        },
        {
            'type': 'img',
            'value': 'res/img.jpg',
            'desc': 'Sample figure caption'
        },
        {
            'type': 'p',
            'value': 'Whole paragraph italic style can be used for a quote or summary note.',
            'i': true
        }
    ];
    /**
     * --- 打开示例选图窗体并回填图片地址 ---
     * @param cb 图片地址回调
     * @returns 窗体关闭后结束
     */
    async imgselect(cb) {
        const frm = await clickgo.form.create(this, imgFrm);
        const path = await frm.showDialog();
        if (!path) {
            return;
        }
        cb(path);
    }
}
