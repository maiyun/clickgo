import * as lCommand from '../command';
import * as lOverlay from './overlay';
import { resolveForm } from './snapshot';
import type { ICaptureOptions, ICaptureResult, TAutomationResult, TTarget } from './types';

/** --- HTML 元素序列化快照需要内联的关键计算样式属性，兼顾还原度与性能 --- */
const INLINE_STYLE_PROPS = [
    'display', 'position', 'top', 'right', 'bottom', 'left', 'inset', 'z-index',
    'width', 'height', 'min-width', 'max-width', 'min-height', 'max-height',
    'margin', 'padding', 'box-sizing', 'overflow', 'overflow-x', 'overflow-y',
    'flex-grow', 'flex-shrink', 'flex-basis',
    'flex-direction', 'flex-wrap', 'justify-content', 'align-items', 'align-self', 'align-content',
    'gap', 'row-gap', 'column-gap',
    'grid-template-columns', 'grid-template-rows', 'grid-column', 'grid-row', 'grid-auto-flow',
    'background-color', 'background-image', 'background-size', 'background-position', 'background-repeat',
    'color', 'opacity', 'visibility', 'transform', 'transform-origin', 'appearance',
    'border-top', 'border-right', 'border-bottom', 'border-left', 'border-radius', 'box-shadow', 'outline',
    'font-family', 'font-size', 'font-weight', 'font-style', 'line-height', 'letter-spacing',
    'text-align', 'text-decoration', 'white-space', 'word-break', 'text-overflow', 'vertical-align',
    'border-collapse', 'table-layout',
];

/** --- 根 <svg> 容器额外需要保留的盒模型与定位样式属性（不与 SVG_PAINT_PROPS 重复） --- */
const SVG_ROOT_LAYOUT_PROPS = [
    'position', 'top', 'right', 'bottom', 'left', 'inset', 'z-index',
    'width', 'height', 'min-width', 'max-width', 'min-height', 'max-height',
    'margin', 'padding', 'box-sizing', 'overflow',
    'flex-grow', 'flex-shrink', 'flex-basis', 'align-self', 'vertical-align',
];

/** --- SVG 图形节点（<svg> 与子图形）需要内联的绘制样式属性 --- */
const SVG_PAINT_PROPS = [
    'fill', 'fill-opacity', 'fill-rule',
    'stroke', 'stroke-opacity', 'stroke-width', 'stroke-linecap', 'stroke-linejoin',
    'stroke-dasharray', 'stroke-dashoffset', 'stroke-miterlimit',
    'clip-rule', 'color', 'opacity', 'visibility', 'display', 'transform', 'transform-origin',
    'font-family', 'font-size', 'font-weight', 'text-anchor', 'dominant-baseline',
];

/** --- 非继承且在各标签 UA 样式中均保持默认值的样式属性，命中时可安全省略内联 --- */
const SAFE_DEFAULT_STYLES: Record<string, string> = {
    'top': 'auto',
    'right': 'auto',
    'bottom': 'auto',
    'left': 'auto',
    'inset': 'auto',
    'z-index': 'auto',
    'max-width': 'none',
    'max-height': 'none',
    'flex-grow': '0',
    'flex-shrink': '1',
    'flex-basis': 'auto',
    'row-gap': 'normal',
    'column-gap': 'normal',
    'gap': 'normal',
    'grid-template-columns': 'none',
    'grid-template-rows': 'none',
    'grid-column': 'auto',
    'grid-row': 'auto',
    'grid-auto-flow': 'row',
    'background-image': 'none',
    'background-size': 'auto',
    'background-repeat': 'repeat',
    'opacity': '1',
    'transform': 'none',
    'box-shadow': 'none',
    'font-style': 'normal',
    'text-overflow': 'clip',
};

/** --- SVG 图形子节点可安全省略的默认绘制样式（不省略 fill/stroke 以防继承错乱） --- */
const SVG_SAFE_DEFAULT_STYLES: Record<string, string> = {
    'fill-opacity': '1',
    'stroke-opacity': '1',
    'stroke-dasharray': 'none',
    'stroke-dashoffset': '0px',
    'opacity': '1',
    'visibility': 'visible',
    'display': 'inline',
    'transform': 'none',
};

/**
 * --- 按属性清单拼接计算样式文本，跳过可安全省略的默认值 ---
 * @param cs 源元素的计算样式
 * @param props 需要提取的样式属性清单
 * @param defaults 允许省略的默认值映射
 * @returns 拼接后的内联 style 文本
 */
function buildInlineStyle(
    cs: CSSStyleDeclaration,
    props: readonly string[],
    defaults: Record<string, string>
): string {
    let styleText = '';
    for (const prop of props) {
        const val = cs.getPropertyValue(prop);
        if (val && defaults[prop] !== val) {
            styleText += styleText ? `;${prop}:${val}` : `${prop}:${val}`;
        }
    }
    return styleText;
}

/**
 * --- 判断元素是否为 SVG 命名空间节点 ---
 * @param el 待判断的元素
 * @returns 是否为 SVG 元素
 */
function isSvgElement(el: Element): boolean {
    return el.namespaceURI === 'http://www.w3.org/2000/svg';
}

/**
 * --- 解析非空的像素尺寸数值 ---
 * @param val 计算样式值
 * @returns 有效像素值，非像素或无效时返回 0
 */
function parsePxSize(val: string): number {
    if (!val.endsWith('px')) {
        return 0;
    }
    const num = Number.parseFloat(val);
    return Number.isFinite(num) && num > 0 ? num : 0;
}

/**
 * --- 为根 <svg> 锁定真实渲染尺寸，防止脱离外部样式表后撑满 foreignObject ---
 * @param source 源 <svg> 元素
 * @param target 克隆后的 <svg> 元素
 * @param cs 源元素的计算样式
 * @returns 无返回值
 */
function lockSvgRootSize(source: Element, target: Element, cs: CSSStyleDeclaration): void {
    const rect = source.getBoundingClientRect();
    const cssWidth = parsePxSize(cs.getPropertyValue('width'));
    const cssHeight = parsePxSize(cs.getPropertyValue('height'));
    const width = rect.width > 0 ? rect.width : cssWidth;
    const height = rect.height > 0 ? rect.height : cssHeight;

    let styleText = buildInlineStyle(cs, SVG_ROOT_LAYOUT_PROPS, SAFE_DEFAULT_STYLES);
    const paintText = buildInlineStyle(cs, SVG_PAINT_PROPS, SVG_SAFE_DEFAULT_STYLES);
    if (paintText) {
        styleText = styleText ? `${styleText};${paintText}` : paintText;
    }
    if (width > 0) {
        const w = String(Math.round(width * 100) / 100);
        target.setAttribute('width', w);
        if (!cssWidth) {
            styleText = styleText ? `${styleText};width:${w}px` : `width:${w}px`;
        }
    }
    if (height > 0) {
        const h = String(Math.round(height * 100) / 100);
        target.setAttribute('height', h);
        if (!cssHeight) {
            styleText = styleText ? `${styleText};height:${h}px` : `height:${h}px`;
        }
    }
    if (!target.getAttribute('xmlns')) {
        target.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    }
    target.setAttribute('style', styleText);
}

/**
 * --- 提取元素内联 style 中的 CSS 自定义属性（--*），避免覆写内联样式时丢失变量 ---
 * @param el 源 DOM 元素
 * @returns 拼接后的自定义属性样式片段
 */
function extractCustomProps(el: Element): string {
    const style = (el as HTMLElement | SVGElement).style;
    if (!style || style.length === 0) {
        return '';
    }
    let out = '';
    for (let i = 0; i < style.length; ++i) {
        const prop = style.item(i);
        if (!prop.startsWith('--')) {
            continue;
        }
        const val = style.getPropertyValue(prop).trim();
        if (val) {
            out += out ? `;${prop}:${val}` : `${prop}:${val}`;
        }
    }
    return out;
}

/**
 * --- 收集当前文档中全部可读取的 CSS 规则，用于还原 ::before/::after/slider-thumb 等伪元素 ---
 * @param doc 目标文档对象
 * @returns 合并后的 CSS 源码文本
 */
function collectDocumentCss(doc: Document): string {
    const sheets = doc.styleSheets;
    if (!sheets || sheets.length === 0) {
        return '';
    }
    const chunks: string[] = [];
    for (const sheet of Array.from(sheets)) {
        if (sheet.disabled) {
            continue;
        }
        try {
            const rules = sheet.cssRules;
            if (!rules) {
                continue;
            }
            for (const rule of Array.from(rules)) {
                const text = rule.cssText;
                if (text && !text.startsWith('@import')) {
                    chunks.push(text);
                }
            }
        }
        catch {
            // --- 跨域样式表无法读取 cssRules，安全跳过 ---
        }
    }
    return chunks.join('\n');
}

/**
 * --- 转义 XML 属性值中的特殊字符 ---
 * @param val 原始属性值
 * @returns 转义后的安全属性值
 */
function escapeXmlAttr(val: string): string {
    return val
        .replace(/&/g, '&amp;')
        .replace(/"/g, '&quot;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
}

/**
 * --- 为单个祖先节点构建作用域包装标签，保留选择器命中所必需的属性与自定义变量 ---
 * @param el 源祖先元素
 * @param resetStyle 防止祖先自身布局干扰窗体定位的重置样式
 * @param isHtml 是否为根 html 标签
 * @returns 包装开闭标签
 */
function buildScopeTag(
    el: Element,
    resetStyle: string,
    isHtml: boolean
): { 'open': string; 'close': string; } {
    const tag = el.localName.toLowerCase();
    const attrs: string[] = [];
    if (isHtml) {
        attrs.push('xmlns="http://www.w3.org/1999/xhtml"');
    }
    for (const attr of Array.from(el.attributes)) {
        const name = attr.name.toLowerCase();
        if (name === 'id' || name === 'class' || name === 'dir' || name === 'lang' || name.startsWith('data-')) {
            attrs.push(`${attr.name}="${escapeXmlAttr(attr.value)}"`);
        }
    }
    const customProps = extractCustomProps(el);
    const fullStyle = customProps ? `${customProps};${resetStyle}` : resetStyle;
    attrs.push(`style="${escapeXmlAttr(fullStyle)}"`);
    return {
        'open': `<${tag} ${attrs.join(' ')}>`,
        'close': `</${tag}>`,
    };
}

/**
 * --- 用原文档的祖先作用域链和样式表包裹克隆体，确保 :root/主题/任务前缀及伪元素完整命中 ---
 * @param formEl 原始窗体元素
 * @param xhtml 已序列化的窗体 XHTML
 * @param width 截图宽度（px）
 * @param height 截图高度（px）
 * @param css 收集到的文档 CSS 规则
 * @returns 可放入 foreignObject 的完整 XHTML 片段
 */
function wrapWithAncestorScopes(
    formEl: HTMLElement,
    xhtml: string,
    width: number,
    height: number,
    css: string
): string {
    const doc = formEl.ownerDocument;
    const resetStyle = [
        'margin:0!important',
        'padding:0!important',
        'border:0!important',
        'position:static!important',
        'inset:auto!important',
        `width:${width}px!important`,
        `height:${height}px!important`,
        'min-width:0!important',
        'min-height:0!important',
        'max-width:none!important',
        'max-height:none!important',
        'overflow:hidden!important',
        'background:transparent!important',
        'transform:none!important',
        'display:block!important',
    ].join(';');

    // --- 收集 formEl 到 body 之间的祖先壳（不含 html 与 body） ---
    const middleAncestors: Element[] = [];
    let cur = formEl.parentElement;
    while (cur && cur !== doc.body && cur !== doc.documentElement) {
        middleAncestors.push(cur);
        cur = cur.parentElement;
    }
    middleAncestors.reverse();

    let inner = xhtml;
    for (let i = middleAncestors.length - 1; i >= 0; --i) {
        const wrap = buildScopeTag(middleAncestors[i], resetStyle, false);
        inner = `${wrap.open}${inner}${wrap.close}`;
    }

    const safeCss = css ? css.replace(/\]\]>/g, ']]]]><![CDATA[>') : '';
    const styleBlock = safeCss ? `<head><style><![CDATA[\n${safeCss}\n]]></style></head>` : '';
    const bodyWrap = doc.body
        ? buildScopeTag(doc.body, resetStyle, false)
        : { 'open': `<body style="${resetStyle}">`, 'close': '</body>' };
    const htmlWrap = doc.documentElement
        ? buildScopeTag(doc.documentElement, resetStyle, true)
        : { 'open': `<html xmlns="http://www.w3.org/1999/xhtml" style="${resetStyle}">`, 'close': '</html>' };

    return `${htmlWrap.open}${styleBlock}${bodyWrap.open}${inner}${bodyWrap.close}${htmlWrap.close}`;
}

/**
 * --- 递归克隆 DOM 并内联计算样式（含 SVGElement），同时脱敏密码输入与转存 Canvas 像素 ---
 * @param source 源 DOM 元素
 * @param target 克隆后的 DOM 元素
 * @returns 无返回值
 */
function copyComputedStyles(source: Element, target: Element): void {
    const cs = getComputedStyle(source);
    const customProps = extractCustomProps(source);
    if (isSvgElement(source)) {
        if (source.localName === 'svg') {
            lockSvgRootSize(source, target, cs);
            if (customProps) {
                const prev = target.getAttribute('style') ?? '';
                target.setAttribute('style', prev ? `${customProps};${prev}` : customProps);
            }
        }
        else {
            const paintText = buildInlineStyle(cs, SVG_PAINT_PROPS, SVG_SAFE_DEFAULT_STYLES);
            const combined = customProps && paintText ? `${customProps};${paintText}` : (customProps || paintText);
            if (combined) {
                target.setAttribute('style', combined);
            }
        }
    }
    else {
        const inlineText = buildInlineStyle(cs, INLINE_STYLE_PROPS, SAFE_DEFAULT_STYLES);
        const combined = customProps && inlineText ? `${customProps};${inlineText}` : (customProps || inlineText);
        target.setAttribute('style', combined);
    }

    if (source instanceof HTMLInputElement && target instanceof HTMLInputElement) {
        const displayVal = source.type === 'password' ? '•'.repeat(source.value.length) : source.value;
        target.setAttribute('value', displayVal);
        if (source.checked) {
            target.setAttribute('checked', 'checked');
        }
        else {
            target.removeAttribute('checked');
        }
    }
    else if (source instanceof HTMLTextAreaElement && target instanceof HTMLTextAreaElement) {
        target.textContent = source.value;
    }
    else if (source instanceof HTMLSelectElement && target instanceof HTMLSelectElement) {
        const srcOpts = source.options;
        const dstOpts = target.options;
        const optCount = Math.min(srcOpts.length, dstOpts.length);
        for (let i = 0; i < optCount; ++i) {
            if (srcOpts[i].selected) {
                dstOpts[i].setAttribute('selected', 'selected');
            }
            else {
                dstOpts[i].removeAttribute('selected');
            }
        }
    }
    else if (source instanceof HTMLCanvasElement && target instanceof HTMLCanvasElement) {
        try {
            const img = source.ownerDocument.createElement('img');
            img.src = source.toDataURL('image/png');
            img.setAttribute('style', target.getAttribute('style') ?? '');
            target.replaceWith(img);
            return;
        }
        catch {
            // --- 跨域污染 Canvas 保持空白占位 ---
        }
    }
    else if (source instanceof HTMLImageElement && target instanceof HTMLImageElement) {
        const src = source.currentSrc || source.src;
        if (src && !src.startsWith('data:') && !src.startsWith('blob:') &&
            typeof location !== 'undefined' && !src.startsWith(location.origin)) {
            // --- 避免跨域图片触发 Canvas 安全污染导致整张截图失败 ---
            target.removeAttribute('src');
        }
    }

    const srcChildren = source.children;
    const dstChildren = target.children;
    const count = Math.min(srcChildren.length, dstChildren.length);
    for (let i = count - 1; i >= 0; --i) {
        const sc = srcChildren[i];
        const dc = dstChildren[i];
        if (sc.tagName.toUpperCase() === 'SCRIPT') {
            dc.remove();
            continue;
        }
        if (sc.hasAttribute('data-cg-automation-ignore')) {
            replaceIgnoredElement(sc, dc);
            continue;
        }
        copyComputedStyles(sc, dc);
    }
}

/**
 * --- 处理 data-cg-automation-ignore 节点：脱离文档流的浮层直接移除，文档流内节点清空内容并保留等尺寸透明占位，避免其余元素坐标偏移 ---
 * @param source 源 DOM 元素
 * @param target 克隆后的 DOM 元素
 * @returns 无返回值
 */
function replaceIgnoredElement(source: Element, target: Element): void {
    const cs = getComputedStyle(source);
    if (cs.position === 'fixed' || cs.position === 'absolute' || cs.display === 'none') {
        target.remove();
        return;
    }

    const rect = source.getBoundingClientRect();
    const width = rect.width > 0 ? rect.width : parsePxSize(cs.getPropertyValue('width'));
    const height = rect.height > 0 ? rect.height : parsePxSize(cs.getPropertyValue('height'));
    target.replaceChildren();

    const styles: string[] = [
        'visibility:hidden!important',
        'opacity:0!important',
        'overflow:hidden!important',
        'pointer-events:none!important',
        'box-sizing:border-box!important',
        'flex:0 0 auto!important',
        'background:transparent!important',
        'border-color:transparent!important',
        'box-shadow:none!important',
    ];
    if (cs.display) {
        styles.push(`display:${cs.display}`);
    }
    if (cs.margin) {
        styles.push(`margin:${cs.margin}`);
    }
    if (cs.alignSelf && cs.alignSelf !== 'auto') {
        styles.push(`align-self:${cs.alignSelf}`);
    }
    if (width > 0) {
        const w = String(Math.round(width * 100) / 100);
        styles.push(`width:${w}px!important`, `min-width:${w}px!important`);
        if (isSvgElement(source) && source.localName === 'svg') {
            target.setAttribute('width', w);
        }
    }
    if (height > 0) {
        const h = String(Math.round(height * 100) / 100);
        styles.push(`height:${h}px!important`, `min-height:${h}px!important`);
        if (isSvgElement(source) && source.localName === 'svg') {
            target.setAttribute('height', h);
        }
    }
    target.setAttribute('style', styles.join(';'));
}

/**
 * --- 将 SVG Data URL 加载为图片对象 ---
 * @param svgUrl 编码后的 SVG Data URL
 * @returns 已加载的图片对象
 */
function loadImage(svgUrl: string): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = (): void => {
            resolve(img);
        };
        img.onerror = (): void => {
            reject(new Error('Failed to render form snapshot image'));
        };
        img.src = svgUrl;
    });
}

/**
 * --- 按需将当前虚拟指针与高亮边框叠绘到截屏 Canvas 上 ---
 * @param ctx 2D 绘图上下文
 * @param formRect 窗体视口矩形
 * @returns 无返回值
 */
function drawOverlayOntoCanvas(ctx: CanvasRenderingContext2D, formRect: DOMRect): void {
    const snap = lOverlay.getOverlaySnapshot();
    if (!snap.visible) {
        return;
    }
    if (snap.highlight) {
        const hx = snap.highlight.x - formRect.left;
        const hy = snap.highlight.y - formRect.top;
        ctx.save();
        ctx.strokeStyle = snap.highlight.danger ? '#ef4444' : '#2563eb';
        ctx.lineWidth = 2;
        ctx.fillStyle = snap.highlight.danger ? 'rgba(239, 68, 68, 0.12)' : 'rgba(37, 99, 235, 0.10)';
        ctx.beginPath();
        ctx.rect(hx, hy, snap.highlight.width, snap.highlight.height);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
    }
    const cx = snap.cursorX - formRect.left;
    const cy = snap.cursorY - formRect.top;
    if (cx >= -20 && cy >= -20 && cx <= formRect.width + 20 && cy <= formRect.height + 20) {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(15, 8.7);
        ctx.lineTo(8.1, 10.6);
        ctx.lineTo(5.2, 17.7);
        ctx.closePath();
        ctx.fillStyle = '#2563eb';
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.8;
        ctx.fill();
        ctx.stroke();
        ctx.restore();
    }
}

/**
 * --- 截取指定 ClickGo 窗体的可视化图像（零外部依赖，纯前端 SVG foreignObject -> Canvas） ---
 * 自动脱敏密码框内容；跨域外链图片自动跳过以防污染 Canvas。
 * @param target 目标窗体、面板或任务
 * @param options 截屏格式、缩放与是否叠绘虚拟指针
 * @returns 含 Blob、dataUrl 与尺寸的结构化结果
 */
export async function captureForm(
    target: TTarget,
    options: ICaptureOptions & { 'includeDataUrl'?: boolean; } = {}
): Promise<TAutomationResult<ICaptureResult>> {
    const resolved = resolveForm(target);
    if (!resolved) {
        return lCommand.failure('unavailable', 'Target form is not available or has been closed');
    }
    if (typeof document === 'undefined' || typeof XMLSerializer === 'undefined') {
        return lCommand.failure('unsupported', 'Form capture requires a browser DOM environment');
    }

    const formEl = resolved.rootEl.querySelector<HTMLElement>('[data-cg-control="form"]') ?? resolved.rootEl;
    const rect = formEl.getBoundingClientRect();
    const width = Math.max(1, Math.round(rect.width || formEl.offsetWidth || 800));
    const height = Math.max(1, Math.round(rect.height || formEl.offsetHeight || 600));
    const scale = Math.min(2, Math.max(0.5, options.scale ?? Math.min(window.devicePixelRatio || 1, 2)));
    const format = options.format ?? 'png';
    const mimeType = format === 'jpeg' ? 'image/jpeg' : (format === 'webp' ? 'image/webp' : 'image/png');
    const quality = typeof options.quality === 'number' ? Math.min(1, Math.max(0.1, options.quality)) : 0.92;

    try {
        const clone = formEl.cloneNode(true) as HTMLElement;
        copyComputedStyles(formEl, clone);
        // --- 固定克隆体在 SVG 坐标系左上角，优先于文档样式表定位规则 ---
        clone.style.setProperty('position', 'static', 'important');
        clone.style.setProperty('left', '0', 'important');
        clone.style.setProperty('top', '0', 'important');
        clone.style.setProperty('margin', '0', 'important');
        clone.style.setProperty('width', `${width}px`, 'important');
        clone.style.setProperty('height', `${height}px`, 'important');
        clone.style.setProperty('transform', 'none', 'important');

        const docCss = collectDocumentCss(formEl.ownerDocument);
        const xhtml = new XMLSerializer().serializeToString(clone);
        const scopedHtml = wrapWithAncestorScopes(formEl, xhtml, width, height, docCss);
        const svg = [
            `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">`,
            `<foreignObject x="0" y="0" width="100%" height="100%">`,
            scopedHtml,
            '</foreignObject></svg>',
        ].join('');

        const svgDataUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(width * scale);
        canvas.height = Math.round(height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
            return lCommand.failure('unsupported', 'Canvas 2D context is not available');
        }
        ctx.scale(scale, scale);

        const img = await loadImage(svgDataUrl);
        ctx.drawImage(img, 0, 0, width, height);
        if (options.includePointer) {
            drawOverlayOntoCanvas(ctx, rect);
        }

        const dataUrl = options.includeDataUrl === false ? '' : canvas.toDataURL(mimeType, quality);
        const blob = await new Promise<Blob | null>((resolve) => {
            canvas.toBlob((b) => {
                resolve(b);
            }, mimeType, quality);
        });
        if (!blob) {
            return lCommand.failure('capture-failed', 'Failed to encode screenshot blob');
        }
        return {
            'ok': true,
            'data': {
                'blob': blob,
                'dataUrl': dataUrl,
                'width': width,
                'height': height,
                'mimeType': mimeType,
            },
        };
    }
    catch (err) {
        const msg = err instanceof Error ? err.message : 'Form capture failed';
        return lCommand.failure('capture-failed', msg);
    }
}
