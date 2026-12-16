/** --- 标记图标对齐坐标点的锚点方式 --- */
export type TMarkerAnchor = 'bottom' | 'center';

/** --- 地图上的标记点 --- */
export interface IMarker {
    'lat': number;
    'lng': number;
    'title'?: string;
    /** --- 应用包内图片路径或图片 URL，缺省时使用控件图钉 --- */
    'icon'?: string;
    /** --- 图标显示宽度（像素），正有限数，缺省为 36 --- */
    'width'?: number;
    /** --- 图标显示高度（像素），正有限数，缺省为 36 --- */
    'height'?: number;
    /** --- 坐标对齐方式：bottom 底部居中（默认），center 居中 --- */
    'anchor'?: TMarkerAnchor;
    'drag'?: boolean;
}

/** --- 图钉与标题的 DOM，以及原位更新图片与尺寸的方法 --- */
export interface IMarkerContent {
    'element': HTMLDivElement;
    'label': HTMLDivElement;
    'setIcon': (icon?: string) => void;
    'setSize': (width?: number, height?: number) => void;
    'setAnchor': (anchor?: TMarkerAnchor) => void;
}

/** --- 标记在宿主视口中的位置与尺寸 --- */
export interface IMarkerRect {
    'left': number;
    'top': number;
    'width': number;
    'height': number;
}

/** --- 标记图标默认边长（像素） --- */
const defaultMarkerSize = 36;

/**
 * --- 归一化标记图标的单边尺寸，非法或省略时回落默认 36 像素 ---
 * @param value 外部传入的像素值
 * @returns 正有限像素值
 */
export function normalizeMarkerDimension(value: number | undefined): number {
    return typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : defaultMarkerSize;
}

/**
 * --- 归一化标记锚点，仅接受 center 或 bottom（默认） ---
 * @param anchor 外部传入的锚点值
 * @returns 归一化后的锚点
 */
export function normalizeMarkerAnchor(anchor: TMarkerAnchor | undefined): TMarkerAnchor {
    return anchor === 'center' ? 'center' : 'bottom';
}

/**
 * --- 为两种地图创建同样的标记布局，标题位于图标上方 ---
 * @param doc 地图 iframe 的文档
 * @param image 默认图钉资源地址
 * @param title 标记标题，可省略
 * @param resolveIcon 将自定义图标地址解析为浏览器可用的图片地址
 * @returns 标记元素、标题元素及原位更新图标、尺寸和锚点的方法
 */
export function createMarkerContent(
    doc: Document, image: string, title: string | undefined, resolveIcon: (icon: string) => string | Promise<string>
): IMarkerContent {
    const element = doc.createElement('div');
    element.className = 'cg-map-marker';
    const label = doc.createElement('div');
    label.className = 'cg-map-marker-title';
    label.textContent = title ?? '';
    const icon = doc.createElement('img');
    const applySrc = (src: string): void => {
        if (icon.getAttribute('src') !== src) {
            icon.src = src;
        }
    };
    const setSize = (width?: number, height?: number): void => {
        icon.width = normalizeMarkerDimension(width);
        icon.height = normalizeMarkerDimension(height);
    };
    const setAnchor = (anchor?: TMarkerAnchor): void => {
        const normalized = normalizeMarkerAnchor(anchor);
        icon.style.objectPosition = normalized === 'center' ? 'center center' : 'center bottom';
    };
    applySrc(image);
    setSize();
    setAnchor();
    icon.alt = '';
    icon.addEventListener('error', () => {
        applySrc(image);
    });
    element.append(label, icon);
    let iconRequest = 0;
    return {
        'element': element,
        'label': label,
        'setSize': setSize,
        'setAnchor': setAnchor,
        setIcon: (source) => {
            const request = ++iconRequest;
            const trimmed = typeof source === 'string' ? source.trim() : '';
            const resolved = trimmed ? resolveIcon(trimmed) : '';
            if (typeof resolved === 'string') {
                applySrc(resolved || image);
                return;
            }
            applySrc(image);
            resolved.then((src) => {
                if (request === iconRequest && src) {
                    applySrc(src);
                }
            }).catch(() => {});
        }
    };
}
