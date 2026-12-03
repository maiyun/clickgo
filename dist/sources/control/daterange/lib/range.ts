/** --- 内置快捷范围；天数含今天，月份从回退自然月的次日起算 --- */
export type Shortcut =
    | 'today'
    | 'last3days'
    | 'last7days'
    | 'thismonth'
    | 'last1month'
    | 'last3months'
    | 'last6months';

/** --- 一小时对应的毫秒数 --- */
const hourMs = 3_600_000;

/** --- 各按月快捷选项对应的回退自然月数 --- */
const monthSteps: Record<'last1month' | 'last3months' | 'last6months', number> = {
    'last1month': 1,
    'last3months': 3,
    'last6months': 6,
};

/**
 * --- 按指定时区计算完整日期范围，精度与日期面板一致为秒 ---
 * @param shortcut 快捷范围
 * @param now 当前毫秒时间戳
 * @param tz 固定时区偏移小时
 * @returns 开始日 00:00:00 至今天 23:59:59 的毫秒时间戳
 */
export function getRange(shortcut: Shortcut, now: number, tz: number): [number, number] {
    const offset = tz * hourMs;
    const first = new Date(now + offset);
    first.setUTCHours(0, 0, 0, 0);
    const last = new Date(first);
    last.setUTCHours(23, 59, 59, 0);
    if (shortcut === 'last3days' || shortcut === 'last7days') {
        first.setUTCDate(first.getUTCDate() - (shortcut === 'last3days' ? 2 : 6));
    }
    else if (shortcut === 'thismonth') {
        first.setUTCDate(1);
    }
    else if (shortcut !== 'today') {
        const months = monthSteps[shortcut];
        const day = first.getUTCDate();
        first.setUTCDate(1);
        first.setUTCMonth(first.getUTCMonth() - months);
        const daysInMonth = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
        first.setUTCDate(Math.min(day, daysInMonth) + 1);
    }
    return [first.getTime() - offset, last.getTime() - offset];
}

/**
 * --- 将范围裁到允许的起止时间，沿用日期面板的秒/毫秒边界参数 ---
 * @param value 毫秒范围
 * @param start 可选下界，省略时使用日期面板默认的 1900 年 UTC 起点
 * @param end 可选上界，省略时不裁剪结束值
 * @returns 有效交集；无交集或无效值返回 null
 */
export function restrictRange(
    value: [number, number], start?: number | string, end?: number | string
): [number, number] | null {
    const lower = start === undefined ? Date.UTC(1900, 0, 1) : toTimestampMs(start);
    const upper = end === undefined ? Infinity : toTimestampMs(end);
    const first = Math.max(value[0], lower);
    const last = Math.min(value[1], upper);
    if (!Number.isFinite(first) || !Number.isFinite(last) || first > last) {
        return null;
    }
    return [first, last];
}

/**
 * --- 保留指定时区的日期并设置时分秒 ---
 * @param value 毫秒时间戳
 * @param tz 时区偏移小时
 * @param time 六位时分秒，如 091500
 * @returns 设置时间后的毫秒时间戳
 */
export function withTime(value: number, tz: number, time: string): number {
    const offset = tz * hourMs;
    const date = new Date(value + offset);
    date.setUTCHours(Number(time.slice(0, 2)), Number(time.slice(2, 4)), Number(time.slice(4)), 0);
    return date.getTime() - offset;
}

/**
 * --- 将秒级或毫秒级边界值归一化为毫秒时间戳 ---
 * @param value 边界参数
 * @returns 毫秒时间戳
 */
function toTimestampMs(value: number | string): number {
    const num = Number(value);
    return num.toString().length < 13 ? num * 1000 : num;
}
