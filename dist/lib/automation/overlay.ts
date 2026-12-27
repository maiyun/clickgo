import * as lFormSystem from '../form/system';
import { getLocale } from './locale';
import type { IRect } from './types';

/** --- 顶层自动化可视化覆盖层（虚拟指针、点击波纹、目标高亮与状态条） --- */
interface IOverlayDom {
    'root': HTMLDivElement;
    'highlight': HTMLDivElement;
    'cursor': HTMLDivElement;
    'cursorLabel': HTMLDivElement;
    'ripple': HTMLDivElement;
    'status': HTMLDivElement;
    'statusText': HTMLSpanElement;
    'statusHint': HTMLSpanElement;
    'stopBtn': HTMLButtonElement;
}

/** --- 全局单例覆盖层状态，仅在启动会话时按需挂载 --- */
let dom: IOverlayDom | null = null;
let cursorX = 80;
let cursorY = 80;
let visible = false;
let animFrameId = 0;
let rippleTimer: ReturnType<typeof setTimeout> | undefined;
let onStopHandler: (() => void) | null = null;
let keydownBound = false;

/** --- 虚拟指针矢量图标（白色外描边 + 主题主色填充） --- */
const CURSOR_SVG = [
    '<svg viewBox="0 0 24 24" width="24" height="24" xmlns="http://www.w3.org/2000/svg">',
    '<path d="M4.5 2.5L19.5 11.2L12.6 13.1L9.7 20.2L4.5 2.5Z" fill="var(--cg, #2563eb)" stroke="#ffffff" stroke-width="1.8" stroke-linejoin="round"/>',
    '</svg>',
].join('');

/**
 * --- 按需创建并挂载顶层视觉覆盖层，确保高于所有窗体、抽屉与浮层 ---
 * @returns 覆盖层 DOM 句柄；非浏览器环境返回 null
 */
function ensureOverlay(): IOverlayDom | null {
    if (typeof document === 'undefined' || !document.body) {
        return null;
    }
    if (dom?.root.isConnected) {
        return dom;
    }
    const root = document.createElement('div');
    root.id = 'cg-automation-layer';
    root.setAttribute('data-cg-automation-ignore', '');

    const highlight = document.createElement('div');
    highlight.className = 'cg-automation-highlight';

    const ripple = document.createElement('div');
    ripple.className = 'cg-automation-ripple';

    const cursor = document.createElement('div');
    cursor.className = 'cg-automation-cursor';
    cursor.innerHTML = CURSOR_SVG;

    const cursorLabel = document.createElement('div');
    cursorLabel.className = 'cg-automation-cursor-label';
    cursor.appendChild(cursorLabel);

    const status = document.createElement('div');
    status.className = 'cg-automation-status';

    const dot = document.createElement('span');
    dot.className = 'cg-automation-dot';

    const statusText = document.createElement('span');
    statusText.className = 'cg-automation-status-text';

    const statusHint = document.createElement('span');
    statusHint.className = 'cg-automation-status-hint';

    const stopBtn = document.createElement('button');
    stopBtn.type = 'button';
    stopBtn.className = 'cg-automation-stop';
    stopBtn.addEventListener('click', () => {
        onStopHandler?.();
    });

    status.appendChild(dot);
    status.appendChild(statusText);
    status.appendChild(statusHint);
    status.appendChild(stopBtn);

    root.appendChild(highlight);
    root.appendChild(ripple);
    root.appendChild(cursor);
    root.appendChild(status);

    const host = lFormSystem.elements.wrap?.isConnected ? lFormSystem.elements.wrap : document.body;
    host.appendChild(root);

    dom = {
        'root': root,
        'highlight': highlight,
        'cursor': cursor,
        'cursorLabel': cursorLabel,
        'ripple': ripple,
        'status': status,
        'statusText': statusText,
        'statusHint': statusHint,
        'stopBtn': stopBtn,
    };
    return dom;
}

/** --- 全局 Esc 一键接管中断监听（忽略自动化自身派发的合成 Escape 键） --- */
function handleGlobalKeydown(e: KeyboardEvent): void {
    if (e.key !== 'Escape' || (e as unknown as Record<string, unknown>).__cgSynthetic === true) {
        return;
    }
    if (visible && onStopHandler) {
        e.preventDefault();
        e.stopPropagation();
        onStopHandler();
    }
}

/**
 * --- 启动视觉覆盖层：显示虚拟指针、状态条并绑定 Esc 接管 ---
 * @param opt 展示配置与中止回调
 * @returns 无返回值
 */
export function showOverlay(opt: {
    'taskId'?: string;
    'label'?: string;
    'showStatus'?: boolean;
    'onStop'?: () => void;
    'initialX'?: number;
    'initialY'?: number;
}): void {
    const ui = ensureOverlay();
    if (!ui) {
        return;
    }
    const loc = getLocale(opt.taskId);
    onStopHandler = opt.onStop ?? null;
    if (typeof opt.initialX === 'number' && Number.isFinite(opt.initialX)) {
        cursorX = opt.initialX;
    }
    if (typeof opt.initialY === 'number' && Number.isFinite(opt.initialY)) {
        cursorY = opt.initialY;
    }

    ui.statusText.textContent = (opt.label && opt.label.length > 0) ? opt.label : loc.running;
    ui.statusHint.textContent = loc.escHint;
    ui.stopBtn.textContent = loc.stop;
    ui.status.style.display = opt.showStatus === false ? 'none' : 'flex';
    ui.cursor.style.transform = `translate3d(${cursorX}px, ${cursorY}px, 0)`;
    ui.cursorLabel.textContent = '';
    ui.cursorLabel.style.display = 'none';
    ui.highlight.style.opacity = '0';
    ui.root.classList.add('cg-show');
    visible = true;

    if (!keydownBound && typeof window !== 'undefined') {
        window.addEventListener('keydown', handleGlobalKeydown, true);
        keydownBound = true;
    }
}

/**
 * --- 退出并隐藏视觉覆盖层，释放动画帧与键盘监听 ---
 * @returns 无返回值
 */
export function hideOverlay(): void {
    visible = false;
    onStopHandler = null;
    if (animFrameId && typeof cancelAnimationFrame === 'function') {
        cancelAnimationFrame(animFrameId);
        animFrameId = 0;
    }
    if (rippleTimer !== undefined) {
        clearTimeout(rippleTimer);
        rippleTimer = undefined;
    }
    if (keydownBound && typeof window !== 'undefined') {
        window.removeEventListener('keydown', handleGlobalKeydown, true);
        keydownBound = false;
    }
    if (dom) {
        dom.root.classList.remove('cg-show');
        dom.highlight.style.opacity = '0';
        dom.highlight.classList.remove('cg-danger');
        dom.cursorLabel.textContent = '';
        dom.cursorLabel.style.display = 'none';
    }
}

/**
 * --- 更新覆盖层中正在展示的目标高亮边框 ---
 * @param rect 目标视口边界框，传 null 隐藏高亮
 * @param danger 是否以高危警示色高亮
 * @returns 无返回值
 */
export function setHighlight(rect: IRect | null, danger = false): void {
    const ui = ensureOverlay();
    if (!ui) {
        return;
    }
    if (!rect || rect.width <= 0 && rect.height <= 0) {
        ui.highlight.style.opacity = '0';
        return;
    }
    const pad = 4;
    ui.highlight.style.left = `${Math.max(0, rect.x - pad)}px`;
    ui.highlight.style.top = `${Math.max(0, rect.y - pad)}px`;
    ui.highlight.style.width = `${rect.width + pad * 2}px`;
    ui.highlight.style.height = `${rect.height + pad * 2}px`;
    ui.highlight.classList.toggle('cg-danger', danger);
    ui.highlight.style.opacity = '1';
}

/**
 * --- 更新虚拟指针旁的动作小标签 ---
 * @param text 标签内容，空串隐藏
 * @returns 无返回值
 */
export function setCursorLabel(text: string): void {
    const ui = ensureOverlay();
    if (!ui) {
        return;
    }
    ui.cursorLabel.textContent = text;
    ui.cursorLabel.style.display = text ? 'block' : 'none';
}

/**
 * --- 平滑移动虚拟指针到目标视口坐标（支持中途取消与 0ms 瞬移） ---
 * @param targetX 目标横坐标
 * @param targetY 目标纵坐标
 * @param duration 动画时长（毫秒）
 * @param signal 可选取消信号
 * @returns 动画结束时 resolve
 */
export function moveCursor(
    targetX: number,
    targetY: number,
    duration = 420,
    signal?: AbortSignal
): Promise<void> {
    const ui = ensureOverlay();
    if (!ui || signal?.aborted) {
        cursorX = targetX;
        cursorY = targetY;
        return Promise.resolve();
    }
    if (animFrameId && typeof cancelAnimationFrame === 'function') {
        cancelAnimationFrame(animFrameId);
        animFrameId = 0;
    }
    if (duration <= 0 || typeof requestAnimationFrame !== 'function' || typeof performance === 'undefined') {
        cursorX = targetX;
        cursorY = targetY;
        ui.cursor.style.transform = `translate3d(${cursorX}px, ${cursorY}px, 0)`;
        return Promise.resolve();
    }

    const startX = cursorX;
    const startY = cursorY;
    const dx = targetX - startX;
    const dy = targetY - startY;
    const dist = Math.hypot(dx, dy);
    if (dist < 1) {
        cursorX = targetX;
        cursorY = targetY;
        ui.cursor.style.transform = `translate3d(${cursorX}px, ${cursorY}px, 0)`;
        return Promise.resolve();
    }
    // --- 按移动距离自适应时长，短距利落、长距顺滑，直线 ease-in-out 避免多余绕弯 ---
    const actualDuration = Math.max(160, Math.min(duration, Math.round(140 + dist * 0.45)));
    const startTime = performance.now();

    return new Promise((resolve) => {
        let onAbort: () => void = (): void => {};
        const finish = (): void => {
            if (animFrameId) {
                cancelAnimationFrame(animFrameId);
                animFrameId = 0;
            }
            signal?.removeEventListener('abort', onAbort);
            resolve();
        };
        onAbort = (): void => {
            finish();
        };
        signal?.addEventListener('abort', onAbort, { 'once': true });

        const step = (now: number): void => {
            if (signal?.aborted || !visible) {
                finish();
                return;
            }
            const raw = Math.min(1, (now - startTime) / actualDuration);
            // --- cubic ease-in-out：起停平滑且路径笔直利落 ---
            const t = raw < 0.5
                ? 4 * raw * raw * raw
                : 1 - Math.pow(-2 * raw + 2, 3) / 2;
            cursorX = startX + dx * t;
            cursorY = startY + dy * t;
            ui.cursor.style.transform = `translate3d(${cursorX}px, ${cursorY}px, 0)`;
            if (raw >= 1) {
                cursorX = targetX;
                cursorY = targetY;
                ui.cursor.style.transform = `translate3d(${cursorX}px, ${cursorY}px, 0)`;
                finish();
                return;
            }
            animFrameId = requestAnimationFrame(step);
        };
        animFrameId = requestAnimationFrame(step);
    });
}

/**
 * --- 在当前指针位置播放点击涟漪动效 ---
 * @param danger 是否以高危警示色显示波纹
 * @returns 无返回值
 */
export function pulseClick(danger = false): void {
    const ui = ensureOverlay();
    if (!ui) {
        return;
    }
    if (rippleTimer !== undefined) {
        clearTimeout(rippleTimer);
        rippleTimer = undefined;
    }
    ui.ripple.classList.remove('cg-active', 'cg-danger');
    ui.ripple.style.left = `${cursorX}px`;
    ui.ripple.style.top = `${cursorY}px`;
    if (danger) {
        ui.ripple.classList.add('cg-danger');
    }
    // --- 强制重排以重新触发波纹过渡 ---
    void ui.ripple.offsetWidth;
    ui.ripple.classList.add('cg-active');
    rippleTimer = setTimeout(() => {
        rippleTimer = undefined;
        ui.ripple.classList.remove('cg-active');
    }, 360);
}

/**
 * --- 获取当前虚拟指针与高亮的几何信息（供截图按需叠绘） ---
 * @returns 可见状态与几何参数
 */
export function getOverlaySnapshot(): {
    'visible': boolean;
    'cursorX': number;
    'cursorY': number;
    'label': string;
    'highlight': { 'x': number; 'y': number; 'width': number; 'height': number; 'danger': boolean; } | null;
} {
    if (!visible || !dom) {
        return { 'visible': false, 'cursorX': cursorX, 'cursorY': cursorY, 'label': '', 'highlight': null };
    }
    const hlVisible = dom.highlight.style.opacity === '1';
    return {
        'visible': true,
        'cursorX': cursorX,
        'cursorY': cursorY,
        'label': dom.cursorLabel.textContent ?? '',
        'highlight': hlVisible ? {
            'x': parseFloat(dom.highlight.style.left) || 0,
            'y': parseFloat(dom.highlight.style.top) || 0,
            'width': parseFloat(dom.highlight.style.width) || 0,
            'height': parseFloat(dom.highlight.style.height) || 0,
            'danger': dom.highlight.classList.contains('cg-danger'),
        } : null,
    };
}
