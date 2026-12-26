import * as clickgo from 'clickgo';

/** --- 新窗口打开（外链）指示图标（24×24 圆润断线风），通过 mask-image 继承当前链接主题色 --- */
const EXTERNAL_LINK_ICON_URL = 'url("data:image/svg+xml,%3Csvg viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'currentColor\' stroke-width=\'1.5\' stroke-linecap=\'round\' stroke-linejoin=\'round\' xmlns=\'http://www.w3.org/2000/svg\'%3E%3Cpath d=\'M11 3.5H6.5C4.84 3.5 3.5 4.84 3.5 6.5V9.5\'/%3E%3Cpath d=\'M3.5 13V17.5C3.5 19.16 4.84 20.5 6.5 20.5H17.5C19.16 20.5 20.5 19.16 20.5 17.5V13\'/%3E%3Cpath d=\'M11.5 12.5L20.5 3.5\'/%3E%3Cpath d=\'M15 3.5H20.5V9\'/%3E%3C/svg%3E")';

/** --- 基于 ClickGo 主题变量的默认 Markdown 排版样式 --- */
const DEFAULT_MARKDOWN_CSS = [
    'h1,h2,h3,h4,h5,h6{margin:1.1em 0 .55em;font-weight:600;line-height:1.35;color:var(--g-color)}',
    'h1:first-child,h2:first-child,h3:first-child,h4:first-child,p:first-child,ul:first-child,ol:first-child,blockquote:first-child,pre:first-child,table:first-child{margin-top:0}',
    'h1{font-size:1.65em;padding-bottom:.3em;border-bottom:solid 1px var(--g-plain-border-color)}',
    'h2{font-size:1.35em;padding-bottom:.25em;border-bottom:solid 1px var(--g-plain-border-color)}',
    'h3{font-size:1.15em}',
    'h4{font-size:1.02em}',
    'p{margin:.65em 0;line-height:1.7}',
    'a{color:var(--cg);text-decoration:none}',
    'a:hover{color:var(--cg-hover);text-decoration:underline}',
    'a:active{color:var(--cg-active)}',
    `a[target="_blank"]::after{content:"";display:inline-block;width:1em;height:1em;margin-inline-start:.2em;vertical-align:-.14em;background-color:currentColor;-webkit-mask-image:${EXTERNAL_LINK_ICON_URL};mask-image:${EXTERNAL_LINK_ICON_URL};-webkit-mask-size:contain;mask-size:contain;-webkit-mask-repeat:no-repeat;mask-repeat:no-repeat;-webkit-mask-position:center;mask-position:center}`,
    'strong{font-weight:600}',
    'del{opacity:.75}',
    'hr{border:none;border-top:solid 1px var(--g-plain-border-color);margin:1.2em 0}',
    'blockquote{margin:.8em 0;padding:.45em .95em;border-inline-start:solid 3px var(--cg);background:var(--g-block-background);border-radius:0 var(--g-radius) var(--g-radius) 0;opacity:.92}',
    'blockquote p{margin:.3em 0}',
    'ul,ol{margin:.6em 0;padding-inline-start:1.6em;line-height:1.7}',
    'li{margin:.25em 0}',
    'li input[type=checkbox]{margin-inline-end:.45em;vertical-align:middle}',
    'code{font-family:ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace;font-size:.9em;padding:.15em .4em;border-radius:var(--g-radius);background:var(--g-block-background)}',
    'pre{margin:.8em 0;padding:.8em 1em;overflow-x:auto;border-radius:var(--g-radius);background:var(--g-block-background);border:solid .5px var(--g-plain-border-color);line-height:1.55}',
    'pre code{padding:0;background:transparent;font-size:.9em}',
    'table{border-collapse:collapse;margin:.85em 0;width:100%;overflow:auto;display:block}',
    'th,td{border:solid .5px var(--g-plain-border-color);padding:.45em .75em;text-align:start}',
    'th{font-weight:600;background:var(--g-block-background)}',
    'img{max-width:100%;height:auto;border-radius:var(--g-radius)}'
].join('');

/**
 * --- 清洗 Markdown 渲染 HTML 中的危险协议并为外链补充安全属性 ---
 * @param raw 原始 HTML 字符串
 * @returns 安全处理后的 HTML 字符串
 */
function sanitizeMarkdownHtml(raw: string): string {
    if (!raw) {
        return '';
    }
    return raw
        .replace(/(href|src)\s*=\s*(['"])\s*(?:javascript|vbscript|data\s*:\s*text\/html)[^'"]*\2/gi, '$1="#"')
        .replace(/<a\b(?![^>]*\btarget\s*=)(?![^>]*\bhref\s*=\s*['"]#)/gi, '<a target="_blank" rel="noopener noreferrer"');
}

export default class extends clickgo.control.AbstractControl {

    public emits = {
        'init': null,
        'html': null,
    };

    public props: {
        'modelValue': string;
        'css': string;
        'selectable': boolean | string;
    } = {
            'modelValue': '',
            'css': '',
            'selectable': false,
        };

    public notInit = false;

    public isLoading = true;

    public html = '';

    /** --- 合并默认排版样式与用户自定义 CSS --- */
    public get mergedCss(): string {
        return this.props.css ? `${DEFAULT_MARKDOWN_CSS}\n${this.props.css}` : DEFAULT_MARKDOWN_CSS;
    }

    public async onMounted(): Promise<void> {
        const marked = await clickgo.core.getModule('marked');
        if (!marked) {
            // --- 没有成功 ---
            this.isLoading = false;
            this.notInit = true;
            return;
        }
        // --- 监听上面的值的变动 ---
        this.watch('modelValue', (v: string) => {
            if (!marked) {
                return;
            }
            const rendered = clickgo.modules.marked.parse(v || '', {
                'breaks': true,
                'gfm': true,
            });
            this.html = sanitizeMarkdownHtml(typeof rendered === 'string' ? rendered : '');
            this.emit('html', this.html);
        }, {
            'immediate': true,
        });
        // --- 初始化成功 ---
        this.isLoading = false;
        this.emit('init');
    }

}
