import * as lHost from './host';
// ================
// --- 公开 API ---
// ================
/** --- 跨宿主剪贴板读写（Native 走系统剪贴板，Web 走 Clipboard API，WebOS 可自定义） --- */
export const clipboard = {
    readText: async (current) => {
        const ctx = lHost.resolveContext(current);
        if (!ctx) {
            return null;
        }
        return lHost.getClipboardDriver().readText(ctx);
    },
    writeText: async (current, text) => {
        const ctx = lHost.resolveContext(current);
        if (!ctx) {
            return false;
        }
        return lHost.getClipboardDriver().writeText(ctx, text);
    },
};
/**
 * --- 发送跨宿主通知（Native 走系统通知，WebOS 走通知中心，独立网页回退页内通知） ---
 * @param current 当前任务或窗体
 * @param title 通知标题
 * @param body 通知正文
 * @returns 是否发送成功
 */
export async function notify(current, title, body) {
    const ctx = lHost.resolveContext(current);
    if (!ctx) {
        return false;
    }
    return lHost.getNotifyDriver().send(ctx, title, body);
}
/**
 * --- 打开外部链接（Native 走默认浏览器，独立网页走新标签，WebOS 可接管路由） ---
 * @param current 当前任务或窗体
 * @param url 目标 URL
 * @returns 是否打开成功
 */
export async function openUrl(current, url) {
    const ctx = lHost.resolveContext(current);
    if (!ctx) {
        return false;
    }
    return lHost.getOpenUrlDriver()(ctx, url);
}
