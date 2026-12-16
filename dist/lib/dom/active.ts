/**
 * --- 宿主页面活跃状态监听 ---
 */

/**
 * --- 判断宿主页面当前是否可见且拥有焦点 ---
 * @param page 宿主文档
 * @returns 页面可见且拥有焦点返回 true
 */
export function isHostActive(page: Document): boolean {
    return page.visibilityState === 'visible' && page.hasFocus();
}

/**
 * --- 监听宿主活跃状态，监听器随宿主页面存活；调用方负责只初始化一次 ---
 * @param host 宿主窗口
 * @param page 宿主文档
 * @param callback 状态变化回调；可见且拥有焦点为 true，初始化不调用
 * @returns void
 */
export function watchActive(host: Window, page: Document, callback: (active: boolean) => void): void {
    let active = isHostActive(page);
    const update = (): void => {
        const next = isHostActive(page);
        if (next === active) {
            return;
        }
        active = next;
        callback(active);
    };
    page.addEventListener('visibilitychange', update);
    host.addEventListener('focus', update);
    host.addEventListener('blur', update);
}
