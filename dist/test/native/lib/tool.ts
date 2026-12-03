/** --- 当前运行平台 --- */
const platform: NodeJS.Platform = process.platform;

/**
 * --- 等待指定时间 ---
 * @param ms 间隔毫秒
 * @returns 无返回值
 */
export function sleep(ms: number): Promise<void> {
    return new Promise((resolve) => {
        setTimeout(() => {
            resolve();
        }, ms);
    });
}

/**
 * --- 将 ClickGo 路径转换为系统路径 ---
 * @param path Windows 为 /盘符/ 路径；其他系统沿用原值
 * @returns 系统文件路径
 */
export function formatPath(path: string): string {
    if (platform !== 'win32') {
        return path;
    }
    if (path === '/') {
        return path;
    }
    path = path.replace(/\//g, '\\');
    return `${path[1]}:${path.slice(2)}`;
}

/**
 * --- 将系统路径转换为 ClickGo 路径 ---
 * @param path Windows 盘符路径；其他系统沿用原值
 * @returns ClickGo 文件路径，Windows 盘符转为小写
 */
export function parsePath(path: string): string {
    if (platform !== 'win32') {
        return path;
    }
    path = path.replace(/\\/g, '/');
    if (path === '/') {
        return path;
    }
    return `/${path[0].toLowerCase()}${path.slice(2)}`;
}
