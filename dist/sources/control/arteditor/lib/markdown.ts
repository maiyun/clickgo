/** --- 预览行内片段 --- */
export interface IInlineToken {
    'type': 'text' | 'link';
    'text': string;
    'bold'?: boolean;
    'italic'?: boolean;
    'href'?: string;
    'target'?: '_self' | '_blank';
}

/** --- 行内编辑操作结果 --- */
export interface ITextEditResult {
    'value': string;
    'selectionStart': number;
    'selectionEnd': number;
}

const SAFE_HREF_RE = /^(?:https?:\/\/|mailto:|tel:|\/|\.\/|\.\.\/|#)/i;

const INLINE_TOKEN_RE = /\[([^\]\n[]+)\]\(([^)\n]+)\)|\*\*\*([\s\S]+?)\*\*\*|\*\*([\s\S]+?)\*\*|\*([^*\n]+)\*/g;

const BLANK_DEST_RE = /^(\S+)\s+["']_blank["']$/;

/**
 * --- 校验并清洗链接地址，拒绝脚本等不安全协议 ---
 * @param raw 原始链接地址
 * @returns 安全的链接地址，非法时返回空字符串
 */
export function sanitizeHref(raw: string): string {
    const href = raw.trim();
    return href && SAFE_HREF_RE.test(href) ? href : '';
}

/**
 * --- 解析段落内的简单行内 Markdown（加粗、倾斜、链接）为安全渲染片段 ---
 * @param source 段落原文
 * @returns 行内片段数组
 */
export function parseInlineMarkdown(source: string): IInlineToken[] {
    const out: IInlineToken[] = [];
    if (source) {
        parseTokens(source, false, false, out);
    }
    return out;
}

/**
 * --- 在指定选区切换行内加粗或倾斜标记，无选区时插入占位文本并选中 ---
 * @param text 原段落文本
 * @param start 选区起始下标
 * @param end 选区结束下标
 * @param marker 行内标记（'**' 或 '*'）
 * @param placeholder 无选区时插入的占位文本
 * @returns 更新后的文本与新选区范围
 */
export function toggleInlineFormat(
    text: string,
    start: number,
    end: number,
    marker: '**' | '*',
    placeholder: string
): ITextEditResult {
    const s = Math.max(0, Math.min(start, text.length));
    const e = Math.max(s, Math.min(end, text.length));
    const len = marker.length;

    if (s === e) {
        const value = `${text.slice(0, s)}${marker}${placeholder}${marker}${text.slice(e)}`;
        return { 'value': value, 'selectionStart': s + len, 'selectionEnd': s + len + placeholder.length };
    }

    const before = text.slice(0, s);
    const selected = text.slice(s, e);
    const after = text.slice(e);
    const isSingleStar = marker === '*';

    // --- 选区外侧紧邻目标标记时剥离外侧 ---
    const outerMatch = before.endsWith(marker) && after.startsWith(marker)
        && (!isSingleStar || !(before.endsWith('**') && !before.endsWith('***') && after.startsWith('**') && !after.startsWith('***')));
    if (outerMatch) {
        return {
            'value': before.slice(0, -len) + selected + after.slice(len),
            'selectionStart': s - len,
            'selectionEnd': e - len
        };
    }

    // --- 选区内部首尾已带目标标记时剥离内侧 ---
    const innerMatch = selected.length > len * 2 && selected.startsWith(marker) && selected.endsWith(marker)
        && (!isSingleStar || !(selected.startsWith('**') && !selected.startsWith('***') && selected.endsWith('**') && !selected.endsWith('***')));
    if (innerMatch) {
        const inner = selected.slice(len, -len);
        return { 'value': before + inner + after, 'selectionStart': s, 'selectionEnd': s + inner.length };
    }

    return { 'value': `${before}${marker}${selected}${marker}${after}`, 'selectionStart': s + len, 'selectionEnd': e + len };
}

/**
 * --- 在指定选区插入简单 Markdown 链接 ---
 * @param text 原段落文本
 * @param start 选区起始下标
 * @param end 选区结束下标
 * @param label 链接显示文字，空值回退为链接地址
 * @param url 链接地址
 * @param newTab 是否在新页面打开
 * @returns 更新后的文本与新选区范围；地址不合法时原样返回
 */
export function insertMarkdownLink(
    text: string,
    start: number,
    end: number,
    label: string,
    url: string,
    newTab: boolean
): ITextEditResult {
    const s = Math.max(0, Math.min(start, text.length));
    const e = Math.max(s, Math.min(end, text.length));
    const cleanUrl = sanitizeHref(url);
    if (!cleanUrl) {
        return { 'value': text, 'selectionStart': s, 'selectionEnd': e };
    }
    const cleanLabel = (label.trim() || cleanUrl).replace(/[\[\]]/g, '');
    const md = newTab ? `[${cleanLabel}](${cleanUrl} "_blank")` : `[${cleanLabel}](${cleanUrl})`;
    const caret = s + md.length;
    return { 'value': `${text.slice(0, s)}${md}${text.slice(e)}`, 'selectionStart': caret, 'selectionEnd': caret };
}

/**
 * --- 按正则扫描并递归解析行内标记 ---
 * @param input 待解析片段
 * @param bold 加粗上下文
 * @param italic 倾斜上下文
 * @param out 输出片段列表
 */
function parseTokens(input: string, bold: boolean, italic: boolean, out: IInlineToken[]): void {
    const re = new RegExp(INLINE_TOKEN_RE.source, 'g');
    let lastIndex = 0;
    let match: RegExpExecArray | null;

    while ((match = re.exec(input)) !== null) {
        if (match.index > lastIndex) {
            pushText(out, input.slice(lastIndex, match.index), bold, italic);
        }
        if (match[1] !== undefined && match[2] !== undefined) {
            const dest = match[2].trim();
            const blank = BLANK_DEST_RE.exec(dest);
            const href = sanitizeHref(blank ? blank[1] : dest);
            if (href) {
                out.push({
                    'type': 'link',
                    'text': match[1],
                    'href': href,
                    'target': blank ? '_blank' : '_self',
                    ...(bold ? { 'bold': true } : {}),
                    ...(italic ? { 'italic': true } : {})
                });
            }
            else {
                pushText(out, match[0], bold, italic);
            }
        }
        else if (match[3] !== undefined) {
            parseTokens(match[3], true, true, out);
        }
        else if (match[4] !== undefined) {
            parseTokens(match[4], true, italic, out);
        }
        else if (match[5] !== undefined) {
            parseTokens(match[5], bold, true, out);
        }
        lastIndex = re.lastIndex;
    }

    if (lastIndex < input.length) {
        pushText(out, input.slice(lastIndex), bold, italic);
    }
}

/**
 * --- 追加纯文本片段，自动合并相邻同样式纯文本 ---
 * @param out 输出列表
 * @param text 文本内容
 * @param bold 是否加粗
 * @param italic 是否倾斜
 */
function pushText(out: IInlineToken[], text: string, bold: boolean, italic: boolean): void {
    if (!text) {
        return;
    }
    const prev = out[out.length - 1];
    if (prev?.type === 'text' && Boolean(prev.bold) === bold && Boolean(prev.italic) === italic) {
        prev.text += text;
        return;
    }
    out.push({
        'type': 'text',
        'text': text,
        ...(bold ? { 'bold': true } : {}),
        ...(italic ? { 'italic': true } : {})
    });
}
