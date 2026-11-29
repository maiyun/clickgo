/**
 * --- 为两种地图创建同样的标记布局，标题位于图钉上方 ---
 * @param doc 地图 iframe 的文档
 * @param image 图钉资源地址
 * @param title 标记标题，可省略
 * @param resolveIcon 将自定义图标地址解析为浏览器可用的图片地址
 * @returns 标记元素、标题元素及图标更新方法
 */
export function createMarkerContent(doc, image, title, resolveIcon) {
    const element = doc.createElement('div');
    element.className = 'cg-map-marker';
    const label = doc.createElement('div');
    label.className = 'cg-map-marker-title';
    label.textContent = title ?? '';
    const icon = doc.createElement('img');
    const applySrc = (src) => {
        if (icon.getAttribute('src') !== src) {
            icon.src = src;
        }
    };
    applySrc(image);
    icon.width = 36;
    icon.height = 36;
    icon.alt = '';
    icon.addEventListener('error', () => {
        applySrc(image);
    });
    element.append(label, icon);
    let iconRequest = 0;
    return {
        'element': element,
        'label': label,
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
            }).catch(() => { });
        }
    };
}
