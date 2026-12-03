/**
 * --- 测量容器内容区与浏览器视窗交集的宽度 ---
 * @param element Dock 元素
 * @param form 所属 Form 元素，作为祖先遍历的终点
 * @returns 交集宽度，单位为像素
 */
export function measureWidth(element: HTMLElement, form: HTMLElement): number {
    let left = 0;
    let right = document.documentElement.clientWidth;
    let owner = element.parentElement;
    while (owner) {
        const rect = owner.getBoundingClientRect();
        const style = getComputedStyle(owner);
        const borderLeft = parseFloat(style.borderLeftWidth) || 0;
        const paddingLeft = parseFloat(style.paddingLeft) || 0;
        const borderRight = parseFloat(style.borderRightWidth) || 0;
        const paddingRight = parseFloat(style.paddingRight) || 0;
        left = Math.max(left, rect.left + borderLeft + paddingLeft);
        right = Math.min(right, rect.right - borderRight - paddingRight);
        if (owner === form) {
            break;
        }
        owner = owner.parentElement;
    }
    return Math.max(0, right - left);
}
