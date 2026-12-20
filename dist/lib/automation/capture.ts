import * as lCommand from '../command';
import * as lOverlay from './overlay';
import { resolveForm } from './snapshot';
import type { ICaptureOptions, ICaptureResult, TAutomationResult, TTarget } from './types';

/** --- 序列化快照需要内联的关键计算样式属性，兼顾还原度与性能 --- */
const INLINE_STYLE_PROPS = [
    'display', 'position', 'top', 'right', 'bottom', 'left', 'inset',
    'width', 'height', 'min-width', 'max-width', 'min-height', 'max-height',
    'margin', 'padding', 'box-sizing', 'overflow', 'overflow-x', 'overflow-y',
    'flex', 'flex-direction', 'flex-wrap', 'justify-content', 'align-items', 'align-self', 'gap',
    'grid-template-columns', 'grid-template-rows',
    'background-color', 'background-image', 'color', 'opacity', 'visibility',
    'border-top', 'border-right', 'border-bottom', 'border-left', 'border-radius', 'box-shadow',
    'font-family', 'font-size', 'font-weight', 'line-height', 'letter-spacing', 'text-align',
    'white-space', 'word-break', 'text-overflow', 'vertical-align',
];

/** --- 非继承且在各标签 UA 样式中均保持默认值的样式属性，命中时可安全省略内联 --- */
const SAFE_DEFAULT_STYLES: Record<string, string> = {
    'top': 'auto',
    'right': 'auto',
    'bottom': 'auto',
    'left': 'auto',
    'inset': 'auto',
    'max-width': 'none',
    'max-height': 'none',
    'grid-template-columns': 'none',
    'grid-template-rows': 'none',
    'background-image': 'none',
    'opacity': '1',
    'box-shadow': 'none',
    'text-overflow': 'clip',
};

/**
 * --- 递归克隆 DOM 并内联计算样式，同时脱敏密码输入与转存 Canvas 像素 ---
 * @param source 源 DOM 节点
 * @param target 克隆后的 DOM 节点
 * @returns 无返回值
 */
function copyComputedStyles(source: HTMLElement, target: HTMLElement): void {
    const cs = getComputedStyle(source);
    let styleText = '';
    for (const prop of INLINE_STYLE_PROPS) {
        const val = cs.getPropertyValue(prop);
        if (val && SAFE_DEFAULT_STYLES[prop] !== val) {
            styleText += styleText ? `;${prop}:${val}` : `${prop}:${val}`;
        }
    }
    target.setAttribute('style', styleText);

    if (source instanceof HTMLInputElement && target instanceof HTMLInputElement) {
        const displayVal = source.type === 'password' ? '•'.repeat(source.value.length) : source.value;
        target.setAttribute('value', displayVal);
        if (source.checked) {
            target.setAttribute('checked', 'checked');
        }
    }
    else if (source instanceof HTMLTextAreaElement && target instanceof HTMLTextAreaElement) {
        target.textContent = source.value;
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
        if (sc instanceof HTMLElement && dc instanceof HTMLElement) {
            if (sc.hasAttribute('data-cg-automation-ignore') || sc.tagName === 'SCRIPT') {
                dc.remove();
                continue;
            }
            copyComputedStyles(sc, dc);
        }
    }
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
        // --- 固定克隆体在 SVG 坐标系左上角 ---
        clone.style.position = 'static';
        clone.style.left = '0';
        clone.style.top = '0';
        clone.style.margin = '0';
        clone.style.width = `${width}px`;
        clone.style.height = `${height}px`;
        clone.style.transform = 'none';

        const xhtml = new XMLSerializer().serializeToString(clone);
        const svg = [
            `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">`,
            `<foreignObject x="0" y="0" width="100%" height="100%">`,
            `<div xmlns="http://www.w3.org/1999/xhtml" style="width:${width}px;height:${height}px;overflow:hidden;">`,
            xhtml,
            '</div></foreignObject></svg>',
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
