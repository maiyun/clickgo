import * as lCommand from '../command';
import * as lFormState from '../form/state';
import * as lFormSystem from '../form/system';
import * as lTool from '../tool';
import { getLocale } from './locale';
import * as lOverlay from './overlay';
import {
    findDangerInfo, getElementRect, isFormLoading, readElementLiveState,
    resolveBinding, resolveElementAtPoint, resolveForm,
} from './snapshot';
import type {
    IActOptions, IActResult, IDangerConfirmRequest, IRect, ISnapshotNode, TAction,
    TAutomationResult, TDangerConfirmHandler, TScrollDirection, TTarget,
} from './types';

/** --- 可取消延时，支持中途 Esc 接管立即返回 --- */
function sleepAbortable(ms: number, signal?: AbortSignal): Promise<void> {
    if (ms <= 0 || signal?.aborted) {
        return Promise.resolve();
    }
    return new Promise((resolve) => {
        let timer: ReturnType<typeof setTimeout> | undefined;
        const onAbort = (): void => {
            if (timer !== undefined) {
                clearTimeout(timer);
            }
            resolve();
        };
        timer = setTimeout(() => {
            signal?.removeEventListener('abort', onAbort);
            resolve();
        }, ms);
        signal?.addEventListener('abort', onAbort, { 'once': true });
    });
}

/** --- 等待目标窗体全局 loading 遮罩结束（超时或取消即止） --- */
export async function waitForFormIdle(
    target: TTarget,
    timeoutMs: number = 5000,
    signal?: AbortSignal,
    touchActivity?: () => void
): Promise<boolean> {
    if (!isFormLoading(target)) {
        return true;
    }
    const deadline = Date.now() + Math.max(0, timeoutMs);
    while (isFormLoading(target)) {
        if (signal?.aborted || Date.now() >= deadline) {
            return false;
        }
        touchActivity?.();
        await sleepAbortable(80, signal);
    }
    await sleepAbortable(60, signal);
    return !signal?.aborted;
}

/** --- 按调用参数推断默认原子动作 --- */
function inferAction(options: IActOptions): TAction {
    if (options.action) {
        return options.action;
    }
    if (options.text !== undefined) {
        return 'type';
    }
    if (options.key !== undefined) {
        return 'press';
    }
    if (options.toRef !== undefined || options.toName !== undefined ||
        options.toX !== undefined || options.toY !== undefined ||
        options.dx !== undefined || options.dy !== undefined) {
        return 'drag';
    }
    if (options.direction !== undefined) {
        return 'scroll';
    }
    return 'click';
}

/** --- 将动作类型翻译为当前任务语言用于指针状态标签 --- */
function actionDisplayName(action: TAction, taskId?: string): string {
    const loc = getLocale(taskId);
    switch (action) {
        case 'click': return loc.actClick;
        case 'dblclick': return loc.actDblClick;
        case 'rightclick': return loc.actRightClick;
        case 'hover': return loc.actHover;
        case 'type': return loc.actType;
        case 'press': return loc.actPress;
        case 'drag': return loc.actDrag;
        case 'scroll': return loc.actScroll;
        default: return loc.actClick;
    }
}

/** --- 自动将目标元素滚动进可视区域（兼容 ClickGo flow/eflow 与原生滚动容器） --- */
function ensureInView(el: HTMLElement): void {
    if (typeof el.scrollIntoView === 'function') {
        try {
            el.scrollIntoView({ 'block': 'nearest', 'inline': 'nearest' });
        }
        catch {
            el.scrollIntoView();
        }
    }
}

/** --- 构造真实 PointerEvent（降级兼容无 PointerEvent 的 JSDOM 环境） --- */
function makePointerEvent(
    type: string,
    x: number,
    y: number,
    button: number,
    buttons: number
): Event {
    const init: PointerEventInit = {
        'bubbles': true,
        'cancelable': true,
        'composed': true,
        'pointerId': 1,
        'pointerType': 'mouse',
        'isPrimary': true,
        'clientX': x,
        'clientY': y,
        'button': button,
        'buttons': buttons,
    };
    if (typeof PointerEvent !== 'undefined') {
        return new PointerEvent(type, init);
    }
    return new MouseEvent(type, {
        'bubbles': true,
        'cancelable': true,
        'composed': true,
        'clientX': x,
        'clientY': y,
        'button': button,
        'buttons': buttons,
    });
}

/** --- 构造真实 MouseEvent --- */
function makeMouseEvent(
    type: string,
    x: number,
    y: number,
    button: number,
    buttons: number,
    detail: number = 1
): MouseEvent {
    return new MouseEvent(type, {
        'bubbles': true,
        'cancelable': true,
        'composed': true,
        'clientX': x,
        'clientY': y,
        'button': button,
        'buttons': buttons,
        'detail': detail,
    });
}

/** --- 派发悬停事件流（兼容 @litert/pointer hover 与原生 mouseover/mouseenter） --- */
function dispatchHover(el: HTMLElement, x: number, y: number): void {
    el.dispatchEvent(makePointerEvent('pointerover', x, y, 0, 0));
    el.dispatchEvent(makePointerEvent('pointerenter', x, y, 0, 0));
    el.dispatchEvent(makePointerEvent('pointermove', x, y, 0, 0));
    el.dispatchEvent(makeMouseEvent('mouseover', x, y, 0, 0, 0));
    el.dispatchEvent(makeMouseEvent('mouseenter', x, y, 0, 0, 0));
    el.dispatchEvent(makeMouseEvent('mousemove', x, y, 0, 0, 0));
}

/** --- 派发左键点击事件流（兼容 @litert/pointer tap；按下与抬起间隔 16ms 避免与 focus/hidePop 微任务竞态） --- */
async function dispatchClick(
    el: HTMLElement,
    x: number,
    y: number,
    detail: number = 1,
    signal?: AbortSignal
): Promise<void> {
    el.dispatchEvent(makePointerEvent('pointerover', x, y, 0, 0));
    el.dispatchEvent(makePointerEvent('pointerdown', x, y, 0, 1));
    el.dispatchEvent(makeMouseEvent('mousedown', x, y, 0, 1, detail));
    if (typeof el.focus === 'function' && (el.tabIndex >= 0 || el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT')) {
        try {
            el.focus({ 'preventScroll': true });
        }
        catch {
            el.focus();
        }
    }
    await sleepAbortable(16, signal);
    if (signal?.aborted) {
        return;
    }
    el.dispatchEvent(makePointerEvent('pointerup', x, y, 0, 0));
    el.dispatchEvent(makeMouseEvent('mouseup', x, y, 0, 0, detail));
    el.dispatchEvent(makeMouseEvent('click', x, y, 0, 0, detail));
}

/** --- 派发双击事件流（触发原生 dblclick 与 @litert/pointer dblClick 的 50–300ms 窗口） --- */
async function dispatchDblClick(el: HTMLElement, x: number, y: number, signal?: AbortSignal): Promise<void> {
    await dispatchClick(el, x, y, 1, signal);
    await sleepAbortable(70, signal);
    if (signal?.aborted) {
        return;
    }
    await dispatchClick(el, x, y, 2, signal);
    el.dispatchEvent(makeMouseEvent('dblclick', x, y, 0, 0, 2));
}

/** --- 派发右键菜单事件流（兼容 @litert/pointer menu() 与原生 contextmenu；按下后等待全局 focus/hidePop 完成再触发 contextmenu） --- */
async function dispatchRightClick(el: HTMLElement, x: number, y: number, signal?: AbortSignal): Promise<void> {
    el.dispatchEvent(makePointerEvent('pointerover', x, y, 0, 0));
    el.dispatchEvent(makePointerEvent('pointerdown', x, y, 2, 2));
    el.dispatchEvent(makeMouseEvent('mousedown', x, y, 2, 2, 1));
    await sleepAbortable(20, signal);
    if (signal?.aborted) {
        return;
    }
    el.dispatchEvent(makePointerEvent('pointerup', x, y, 2, 0));
    el.dispatchEvent(makeMouseEvent('mouseup', x, y, 2, 0, 1));
    el.dispatchEvent(makeMouseEvent('contextmenu', x, y, 2, 0, 1));
}

/** --- 根据当前指针坐标计算并更新原生 <input type="range"> 的步进数值（弥补浏览器忽略合成事件移动原生滑块的限制） --- */
function updateNativeRangeByPoint(input: HTMLInputElement, x: number, y: number, emitChange: boolean): void {
    const rect = input.getBoundingClientRect();
    const min = Number.isFinite(Number(input.min)) && input.min !== '' ? Number(input.min) : 0;
    const max = Number.isFinite(Number(input.max)) && input.max !== '' ? Number(input.max) : 100;
    const rawStep = input.step && input.step !== 'any' ? Number(input.step) : 1;
    const step = Number.isFinite(rawStep) && rawStep > 0 ? rawStep : 1;
    if (max <= min) {
        return;
    }
    const isVertical = input.getAttribute('aria-orientation') === 'vertical'
        || (rect.height > rect.width * 1.5 && rect.height > 0);
    let ratio = 0.5;
    if (isVertical && rect.height > 0) {
        ratio = 1 - (y - rect.top) / rect.height;
    }
    else if (rect.width > 0) {
        ratio = (x - rect.left) / rect.width;
    }
    ratio = Math.min(1, Math.max(0, ratio));
    const rawVal = min + ratio * (max - min);
    const stepped = min + Math.round((rawVal - min) / step) * step;
    const clamped = Math.min(max, Math.max(min, Number(stepped.toPrecision(12))));
    const nextStr = String(clamped);
    if (input.value !== nextStr) {
        setNativeInputValue(input, nextStr);
        input.dispatchEvent(new Event('input', { 'bubbles': true, 'composed': true }));
    }
    if (emitChange) {
        input.dispatchEvent(new Event('change', { 'bubbles': true, 'composed': true }));
    }
}

/** --- 计算原生 <input type="range"> 当前滑块拇指所在的视口坐标 --- */
function getNativeRangeThumbPoint(input: HTMLInputElement, rect: IRect): { 'x': number; 'y': number; } {
    const min = Number.isFinite(Number(input.min)) && input.min !== '' ? Number(input.min) : 0;
    const max = Number.isFinite(Number(input.max)) && input.max !== '' ? Number(input.max) : 100;
    const cur = Number.isFinite(Number(input.value)) ? Number(input.value) : min;
    const ratio = max > min ? Math.min(1, Math.max(0, (cur - min) / (max - min))) : 0.5;
    const isVertical = input.getAttribute('aria-orientation') === 'vertical'
        || (rect.height > rect.width * 1.5 && rect.height > 0);
    if (isVertical) {
        return {
            'x': Math.round(rect.x + rect.width / 2),
            'y': Math.round(rect.y + (1 - ratio) * rect.height),
        };
    }
    return {
        'x': Math.round(rect.x + ratio * rect.width),
        'y': Math.round(rect.y + rect.height / 2),
    };
}

/** --- 派发平滑指针拖拽事件流（原生支持 <scroll>、<slider>/<input type="range">、拖拽排序与画布平移） --- */
async function dispatchDrag(
    startEl: HTMLElement,
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    showPointer: boolean,
    duration: number,
    signal?: AbortSignal
): Promise<boolean> {
    const isNativeRange = startEl instanceof HTMLInputElement && startEl.type === 'range';
    // --- 原生滑块将拖拽终点夹紧到轨道包围盒内，避免已在 0%/100% 边界时虚拟指针拖出轨道外 ---
    if (isNativeRange) {
        const r = startEl.getBoundingClientRect();
        if (r.width > 0 || r.height > 0) {
            x2 = Math.round(Math.min(r.right, Math.max(r.left, x2)));
            y2 = Math.round(Math.min(r.bottom, Math.max(r.top, y2)));
        }
    }
    startEl.dispatchEvent(makePointerEvent('pointerover', x1, y1, 0, 0));
    startEl.dispatchEvent(makePointerEvent('pointerdown', x1, y1, 0, 1));
    startEl.dispatchEvent(makeMouseEvent('mousedown', x1, y1, 0, 1, 1));

    const steps = duration > 0 ? Math.max(8, Math.min(24, Math.round(duration / 20))) : 4;
    const stepMs = duration > 0 ? Math.max(12, Math.round(duration / steps)) : 0;
    const moveTarget = typeof window !== 'undefined' ? window : startEl;

    for (let i = 1; i <= steps; ++i) {
        if (signal?.aborted) {
            moveTarget.dispatchEvent(makePointerEvent('pointercancel', x1, y1, 0, 0));
            return false;
        }
        const t = i / steps;
        const cx = Math.round(x1 + (x2 - x1) * t);
        const cy = Math.round(y1 + (y2 - y1) * t);
        if (showPointer) {
            await lOverlay.moveCursor(cx, cy, 0, signal);
        }
        startEl.dispatchEvent(makePointerEvent('pointermove', cx, cy, 0, 1));
        moveTarget.dispatchEvent(makePointerEvent('pointermove', cx, cy, 0, 1));
        startEl.dispatchEvent(makeMouseEvent('mousemove', cx, cy, 0, 1, 0));
        if (isNativeRange) {
            updateNativeRangeByPoint(startEl, cx, cy, false);
        }
        if (stepMs > 0) {
            await sleepAbortable(stepMs, signal);
        }
    }

    if (isNativeRange) {
        updateNativeRangeByPoint(startEl, x2, y2, true);
    }
    const endEl = (typeof document !== 'undefined' && typeof document.elementFromPoint === 'function')
        ? ((document.elementFromPoint(x2, y2) as HTMLElement | null) ?? startEl)
        : startEl;
    endEl.dispatchEvent(makePointerEvent('pointerup', x2, y2, 0, 0));
    moveTarget.dispatchEvent(makePointerEvent('pointerup', x2, y2, 0, 0));
    endEl.dispatchEvent(makeMouseEvent('mouseup', x2, y2, 0, 0, 1));
    return true;
}

/** --- 解析按键字符串（支持 Control+a、Shift+Tab、Enter、Escape 等组合键） --- */
function parseKeyCombo(rawKey: string): {
    'key': string;
    'ctrlKey': boolean;
    'shiftKey': boolean;
    'altKey': boolean;
    'metaKey': boolean;
} {
    const parts = rawKey.split('+').map(p => p.trim()).filter(Boolean);
    let ctrlKey = false;
    let shiftKey = false;
    let altKey = false;
    let metaKey = false;
    let mainKey = rawKey.trim();
    if (parts.length > 1) {
        mainKey = parts[parts.length - 1];
        for (let i = 0; i < parts.length - 1; ++i) {
            const mod = parts[i].toLowerCase();
            if (mod === 'ctrl' || mod === 'control') {
                ctrlKey = true;
            }
            else if (mod === 'shift') {
                shiftKey = true;
            }
            else if (mod === 'alt' || mod === 'option') {
                altKey = true;
            }
            else if (mod === 'meta' || mod === 'cmd' || mod === 'command') {
                metaKey = true;
            }
        }
    }
    return { 'key': mainKey, 'ctrlKey': ctrlKey, 'shiftKey': shiftKey, 'altKey': altKey, 'metaKey': metaKey };
}

/** --- 派发键盘按键事件（keydown + keyup） --- */
function dispatchKeyPress(el: HTMLElement, rawKey: string): void {
    const { key, ctrlKey, shiftKey, altKey, metaKey } = parseKeyCombo(rawKey);
    const init: KeyboardEventInit = {
        'key': key,
        'code': key.length === 1 ? `Key${key.toUpperCase()}` : key,
        'bubbles': true,
        'cancelable': true,
        'composed': true,
        'ctrlKey': ctrlKey,
        'shiftKey': shiftKey,
        'altKey': altKey,
        'metaKey': metaKey,
    };
    const downEvt = new KeyboardEvent('keydown', init);
    const upEvt = new KeyboardEvent('keyup', init);
    Object.defineProperty(downEvt, '__cgSynthetic', { 'value': true });
    Object.defineProperty(upEvt, '__cgSynthetic', { 'value': true });
    el.dispatchEvent(downEvt);
    el.dispatchEvent(upEvt);
}

/** --- 使用原生属性 setter 写入 input / textarea 值以兼容 Vue v-model 与自定义控件 --- */
function setNativeInputValue(input: HTMLInputElement | HTMLTextAreaElement, value: string): void {
    const proto = input.tagName === 'TEXTAREA'
        ? HTMLTextAreaElement.prototype
        : HTMLInputElement.prototype;
    const desc = Object.getOwnPropertyDescriptor(proto, 'value');
    if (desc?.set) {
        desc.set.call(input, value);
    }
    else {
        input.value = value;
    }
}

/** --- 执行真实文本输入（支持原生 input / textarea / contenteditable 及任意包裹它们的控件） --- */
async function performType(
    el: HTMLElement,
    text: string,
    clearFirst: boolean,
    pressEnter: boolean,
    animate: boolean,
    signal?: AbortSignal
): Promise<string> {
    const editable = (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.getAttribute('contenteditable') === 'true')
        ? el
        : el.querySelector<HTMLElement>('input:not([type="hidden"]), textarea, [contenteditable="true"]');
    if (!editable) {
        return 'Target element does not contain an editable input';
    }
    if (typeof editable.focus === 'function') {
        try {
            editable.focus({ 'preventScroll': true });
        }
        catch {
            editable.focus();
        }
    }

    if (editable.tagName === 'INPUT' || editable.tagName === 'TEXTAREA') {
        const input = editable as HTMLInputElement | HTMLTextAreaElement;
        const base = clearFirst ? '' : input.value;
        if (clearFirst && input.value !== '') {
            setNativeInputValue(input, '');
            input.dispatchEvent(new Event('input', { 'bubbles': true, 'composed': true }));
        }
        if (animate && text.length > 0 && text.length <= 64) {
            const perChar = Math.max(12, Math.min(35, Math.round(320 / text.length)));
            let cur = base;
            for (const ch of text) {
                if (signal?.aborted) {
                    return 'Action was cancelled';
                }
                cur += ch;
                setNativeInputValue(input, cur);
                input.dispatchEvent(new Event('input', { 'bubbles': true, 'composed': true }));
                await sleepAbortable(perChar, signal);
            }
        }
        else {
            setNativeInputValue(input, base + text);
            input.dispatchEvent(new Event('input', { 'bubbles': true, 'composed': true }));
        }
        input.dispatchEvent(new Event('change', { 'bubbles': true }));
        if (pressEnter) {
            dispatchKeyPress(input, 'Enter');
        }
        return '';
    }

    // --- contenteditable 富文本容器 ---
    editable.textContent = clearFirst ? text : `${editable.textContent ?? ''}${text}`;
    editable.dispatchEvent(new Event('input', { 'bubbles': true, 'composed': true }));
    if (pressEnter) {
        dispatchKeyPress(editable, 'Enter');
    }
    return '';
}

/** --- 查找目标元素或最近可滚动祖先并执行定向滚动（同时派发 wheel 事件） --- */
function performScroll(
    el: HTMLElement,
    x: number,
    y: number,
    direction: TScrollDirection,
    distance: number
): void {
    const dx = direction === 'left' ? -distance : (direction === 'right' ? distance : 0);
    const dy = direction === 'up' ? -distance : (direction === 'down' ? distance : 0);

    // --- 先尝试向上找最近的可滚动容器（兼容 ClickGo flow/eflow/greatlist 的 [data-cg-scroll]） ---
    let scrollable: HTMLElement | null = el.querySelector<HTMLElement>('[data-cg-scroll]');
    if (!scrollable) {
        let cur: HTMLElement | null = el;
        while (cur) {
            if (cur.hasAttribute('data-cg-scroll')) {
                scrollable = cur;
                break;
            }
            const canY = dy !== 0 && cur.scrollHeight > cur.clientHeight + 1;
            const canX = dx !== 0 && cur.scrollWidth > cur.clientWidth + 1;
            if (canY || canX) {
                scrollable = cur;
                break;
            }
            cur = cur.parentElement;
        }
    }
    const target = scrollable ?? el;
    if (typeof WheelEvent !== 'undefined') {
        target.dispatchEvent(new WheelEvent('wheel', {
            'deltaX': dx,
            'deltaY': dy,
            'clientX': x,
            'clientY': y,
            'bubbles': true,
            'cancelable': true,
            'composed': true,
        }));
    }
    if (typeof target.scrollBy === 'function') {
        target.scrollBy({ 'left': dx, 'top': dy, 'behavior': 'smooth' });
    }
    else {
        target.scrollLeft += dx;
        target.scrollTop += dy;
    }
}

/** --- 触发高危操作程序级硬确认（优先走应用内联确认处理器，返回 null/undefined 自动回退系统确认框 #cg-confirm） --- */
async function requestDangerConfirm(params: {
    'sysId': string;
    'taskId': string;
    'formId': string;
    'node': ISnapshotNode;
    'visualEl': HTMLElement;
    'action': TAction;
    'actText': string;
    'reason'?: string;
    'signal'?: AbortSignal;
    'pauseIdle'?: () => void;
    'touchActivity'?: () => void;
    'confirmDanger'?: TDangerConfirmHandler;
}): Promise<boolean> {
    const loc = getLocale(params.taskId);
    const dangerMsg = params.node.dangerMessage ?? loc.dangerDefault;
    const req: IDangerConfirmRequest = {
        'taskId': params.taskId,
        'formId': params.formId,
        'node': params.node,
        'action': params.action,
        'actionLabel': params.actText,
        'title': loc.dangerTitle,
        'message': dangerMsg,
        ...(params.reason ? { 'reason': params.reason } : {}),
        'okText': loc.confirm,
        'cancelText': loc.cancel,
        'signal': params.signal,
    };

    params.pauseIdle?.();
    lOverlay.setHighlight(getElementRect(params.visualEl), true);
    lOverlay.setCursorLabel(`${loc.dangerTitle} · ${params.node.name}`);

    try {
        if (params.confirmDanger) {
            const custom = await params.confirmDanger(req);
            if (typeof custom === 'boolean') {
                return custom;
            }
        }
        const safeName = lTool.escapeHTML(params.node.name || params.node.role);
        const safeAct = lTool.escapeHTML(params.actText);
        const safeMsg = lTool.escapeHTML(dangerMsg);
        const safeReason = params.reason ? `<p>${lTool.escapeHTML(params.reason)}</p>` : '';
        const html = `<p>${safeMsg}</p>` +
            `<p><strong>${lTool.escapeHTML(loc.dangerTarget)}:</strong> ${safeName} · ` +
            `<strong>${lTool.escapeHTML(loc.dangerAction)}:</strong> ${safeAct}</p>${safeReason}`;
        return await lFormSystem.superConfirm(params.sysId, html, {
            'title': loc.dangerTitle,
            'danger': true,
            'okText': loc.confirm,
            'cancelText': loc.cancel,
            'signal': params.signal,
        });
    }
    finally {
        params.touchActivity?.();
    }
}

/**
 * --- 执行单步通用 UI 自动化原子动作（完全事件驱动，零控件私有方法耦合，保留 ai-danger 硬拦截） ---
 * @param target 目标窗体、面板、控件或任务 ID
 * @param options 动作配置
 * @param hooks 会话取消信号、空闲续期与高危确认处理器
 * @returns 结构化执行结果（含本步期间新产生的 alert/dialog 反馈 notices）
 */
export async function executeAction(
    target: TTarget,
    options: IActOptions,
    hooks: {
        'sysId': string;
        'sessionSignal'?: AbortSignal;
        'touchActivity'?: () => void;
        'pauseIdle'?: () => void;
        'confirmDanger'?: TDangerConfirmHandler;
    }
): Promise<TAutomationResult<IActResult>> {
    const signal = options.signal ?? hooks.sessionSignal;
    if (signal?.aborted) {
        return lCommand.failure('user-aborted', 'Automation session was aborted by user');
    }

    const action = inferAction(options);
    const resolved = resolveForm(target);
    if (!resolved) {
        return lCommand.failure('unavailable', 'Target form is not available or has been closed');
    }

    // --- 动作前若窗体正处于全局 loading 遮罩，自动等待加载结束 ---
    if (action !== 'wait' && isFormLoading(target)) {
        await waitForFormIdle(target, 5000, signal, hooks.touchActivity);
        if (signal?.aborted) {
            return lCommand.failure('user-aborted', 'Automation session was aborted by user');
        }
    }

    const showPointer = options.showPointer !== false;
    const duration = typeof options.duration === 'number' ? Math.max(0, options.duration) : 380;
    const actText = actionDisplayName(action, resolved.taskId);
    const startNoticeSeq = lFormState.getFormNoticeSeq();

    // --- 纯按键动作（未指定 ref/name/坐标时直接作用于当前焦点元素或窗体根） ---
    if (action === 'press' && !options.ref && !options.name && options.x === undefined) {
        const key = (options.key ?? '').trim();
        if (!key) {
            return lCommand.failure('invalid-input', 'action="press" requires a non-empty "key"');
        }
        const activeEl = (typeof document !== 'undefined' && document.activeElement instanceof HTMLElement
            ? document.activeElement
            : resolved.rootEl);
        hooks.touchActivity?.();
        dispatchKeyPress(activeEl, key);
        await sleepAbortable(showPointer && duration > 0 ? 100 : 0, signal);
        const notices = collectNewNotices(startNoticeSeq, resolved.taskId);
        return {
            'ok': true,
            'data': {
                'action': 'press',
                ...(notices.length ? { 'notices': notices } : {}),
            },
        };
    }

    // --- 解析目标元素与坐标（支持 ref / name / (x, y) 三种寻址） ---
    let el: HTMLElement;
    let node: ISnapshotNode | null = null;
    let cx = 0;
    let cy = 0;
    const hasCoords = typeof options.x === 'number' && typeof options.y === 'number';

    if (options.ref || options.name) {
        let boundRes = resolveBinding(target, options.ref, options.name);
        if (!boundRes.ok) {
            return boundRes;
        }
        let binding = boundRes.data;
        // --- 局部异步加载导致控件短暂 disabled 时给予 1.5s 宽限等待 ---
        if (action !== 'hover' && action !== 'scroll' && binding.node.disabled) {
            const deadline = Date.now() + 1500;
            while (binding.node.disabled && Date.now() < deadline && !signal?.aborted) {
                hooks.touchActivity?.();
                await sleepAbortable(80, signal);
                boundRes = resolveBinding(target, options.ref, options.name);
                if (!boundRes.ok) {
                    return boundRes;
                }
                binding = boundRes.data;
            }
        }
        if (signal?.aborted) {
            return lCommand.failure('user-aborted', 'Automation session was aborted by user');
        }
        if (action !== 'hover' && action !== 'scroll' && binding.node.disabled) {
            return lCommand.failure('disabled', `Element "${binding.node.name}" is disabled`);
        }
        if (action === 'type' && binding.node.readonly) {
            return lCommand.failure('readonly', `Element "${binding.node.name}" is read-only`);
        }
        el = binding.element;
        ensureInView(el);
        const rect = getElementRect(el);
        node = { ...binding.node, 'rect': rect };
        if (el instanceof HTMLInputElement && el.type === 'range') {
            const pt = getNativeRangeThumbPoint(el, rect);
            cx = pt.x;
            cy = pt.y;
        }
        else {
            cx = Math.round(rect.x + rect.width / 2);
            cy = Math.round(rect.y + rect.height / 2);
        }
    }
    else if (hasCoords) {
        cx = Math.round(options.x!);
        cy = Math.round(options.y!);
        const hitEl = resolveElementAtPoint(resolved, cx, cy);
        if (!hitEl) {
            return lCommand.failure('not-found', `No interactable element found at (${cx}, ${cy})`);
        }
        el = hitEl;
        const dangerHit = findDangerInfo(el, resolved.rootEl);
        node = {
            'ref': '',
            'role': el.getAttribute('role') ?? el.tagName.toLowerCase(),
            'name': el.getAttribute('ai-name') ?? el.getAttribute('aria-label') ?? (el.textContent?.trim().slice(0, 60) || `(${cx}, ${cy})`),
            'disabled': false,
            'readonly': false,
            'danger': dangerHit.enabled,
            ...(dangerHit.text ? { 'dangerMessage': dangerHit.text } : {}),
            'rect': getElementRect(el),
        };
    }
    else if (action === 'scroll') {
        el = resolved.rootEl;
        const rect = getElementRect(el);
        cx = Math.round(rect.x + rect.width / 2);
        cy = Math.round(rect.y + rect.height / 2);
    }
    else {
        return lCommand.failure('invalid-input', 'Specify "ref", "name", or coordinates ("x", "y")');
    }

    hooks.touchActivity?.();

    // --- 移动虚拟指针并高亮目标元素（动作完成后清理临时高亮与标签，保持持久会话下的指针自然停留） ---
    const dangerInfo = el ? findDangerInfo(el, resolved.rootEl) : { 'enabled': false, 'text': '', 'element': null };
    const isDangerTarget = node?.danger === true || dangerInfo.enabled;
    try {
        if (showPointer) {
            if (el && node) {
                lOverlay.setHighlight(getElementRect(el), isDangerTarget && action !== 'hover');
                lOverlay.setCursorLabel(`${actText} · ${node.name}`);
            }
            else {
                lOverlay.setCursorLabel(actText);
            }
            await lOverlay.moveCursor(cx, cy, duration, signal);
            if (signal?.aborted) {
                return lCommand.failure('user-aborted', 'Automation session was aborted by user');
            }
        }

        // --- 不可绕过的 ai-danger 程序级硬确认（覆盖 click / dblclick / rightclick / drag / type+enter / press Enter） ---
        let confirmed = false;
        const mayMutate = action === 'click' || action === 'dblclick' || action === 'rightclick' || action === 'drag'
            || (action === 'type' && options.enter === true)
            || (action === 'press' && (options.key ?? '').toLowerCase() === 'enter');
        if (isDangerTarget && mayMutate && el && node) {
            const confirmNode: ISnapshotNode = {
                ...node,
                'danger': true,
                ...(dangerInfo.text && !node.dangerMessage ? { 'dangerMessage': dangerInfo.text } : {}),
            };
            const approved = await requestDangerConfirm({
                'sysId': hooks.sysId,
                'taskId': resolved.taskId,
                'formId': resolved.formId,
                'node': confirmNode,
                'visualEl': dangerInfo.element ?? el,
                'action': action,
                'actText': actText,
                'reason': options.reason,
                'signal': signal,
                'pauseIdle': hooks.pauseIdle,
                'touchActivity': hooks.touchActivity,
                'confirmDanger': hooks.confirmDanger,
            });
            if (!approved) {
                return lCommand.failure(
                    signal?.aborted ? 'user-aborted' : 'user-cancelled',
                    `High-risk action "${actText}" on "${confirmNode.name}" was cancelled by user`
                );
            }
            confirmed = true;
        }

        if (showPointer && (action === 'click' || action === 'dblclick' || action === 'rightclick')) {
            lOverlay.pulseClick(isDangerTarget);
        }

        // --- 执行对应通用原子动作 ---
        let errMsg = '';
        switch (action) {
            case 'click': {
                await dispatchClick(el, cx, cy, 1, signal);
                break;
            }
            case 'dblclick': {
                await dispatchDblClick(el, cx, cy, signal);
                break;
            }
            case 'rightclick': {
                await dispatchRightClick(el, cx, cy, signal);
                break;
            }
            case 'hover': {
                dispatchHover(el, cx, cy);
                break;
            }
            case 'type': {
                errMsg = await performType(
                    el,
                    String(options.text ?? ''),
                    options.clear !== false,
                    options.enter === true,
                    showPointer && duration > 0,
                    signal
                );
                break;
            }
            case 'press': {
                const key = (options.key ?? '').trim();
                if (!key) {
                    return lCommand.failure('invalid-input', 'action="press" requires a non-empty "key"');
                }
                if (typeof el.focus === 'function') {
                    try {
                        el.focus({ 'preventScroll': true });
                    }
                    catch {
                        el.focus();
                    }
                }
                dispatchKeyPress(el, key);
                break;
            }
            case 'drag': {
                let tx = cx;
                let ty = cy;
                if (options.toRef || options.toName) {
                    const toRes = resolveBinding(target, options.toRef, options.toName);
                    if (!toRes.ok) {
                        return toRes;
                    }
                    ensureInView(toRes.data.element);
                    const toRect = getElementRect(toRes.data.element);
                    tx = Math.round(toRect.x + toRect.width / 2);
                    ty = Math.round(toRect.y + toRect.height / 2);
                }
                else if (typeof options.toX === 'number' && typeof options.toY === 'number') {
                    tx = Math.round(options.toX);
                    ty = Math.round(options.toY);
                }
                else if (typeof options.dx === 'number' || typeof options.dy === 'number') {
                    tx = cx + Math.round(options.dx ?? 0);
                    ty = cy + Math.round(options.dy ?? 0);
                }
                else {
                    return lCommand.failure('invalid-input', 'action="drag" requires toRef/toName, toX/toY, or dx/dy');
                }
                const dragOk = await dispatchDrag(el, cx, cy, tx, ty, showPointer, duration, signal);
                if (!dragOk) {
                    return lCommand.failure('user-aborted', 'Automation session was aborted by user');
                }
                break;
            }
            case 'scroll': {
                performScroll(el, cx, cy, options.direction ?? 'down', Math.max(20, options.distance ?? 320));
                break;
            }
            case 'wait': {
                break;
            }
        }

        if (signal?.aborted) {
            return lCommand.failure('user-aborted', 'Automation session was aborted by user');
        }
        if (errMsg) {
            return lCommand.failure('action-failed', errMsg);
        }

        // --- 动作后留出渲染帧；若触发了全局 loading（如异步提交/切页加载），等待其完成以捕获后端反馈 ---
        await sleepAbortable(showPointer && duration > 0 ? 120 : 0, signal);
        if (action !== 'hover' && isFormLoading(target)) {
            await waitForFormIdle(target, 5000, signal, hooks.touchActivity);
            if (signal?.aborted) {
                return lCommand.failure('user-aborted', 'Automation session was aborted by user');
            }
        }
        hooks.touchActivity?.();

        const live = el.isConnected ? readElementLiveState(el) : {};
        const notices = collectNewNotices(startNoticeSeq, resolved.taskId);
        const result: IActResult = {
            'action': action,
            ...(node?.ref ? { 'ref': node.ref } : {}),
            ...(node?.role ? { 'role': node.role } : {}),
            ...(node?.name ? { 'name': node.name } : {}),
            'x': cx,
            'y': cy,
            ...live,
            ...(confirmed ? { 'confirmed': true } : {}),
            ...(notices.length ? { 'notices': notices } : {}),
        };
        return { 'ok': true, 'data': result };
    }
    finally {
        if (showPointer) {
            lOverlay.setHighlight(null);
            lOverlay.setCursorLabel('');
        }
    }
}

/** --- 收集自游标序号以来新产生的前端提示与弹窗报错 --- */
function collectNewNotices(sinceSeq: number, taskId: string): Array<{
    'kind': 'alert' | 'dialog';
    'type'?: string;
    'message': string;
}> {
    return lFormState.getFormNoticesSince(sinceSeq, taskId).map(n => ({
        'kind': n.kind,
        ...(n.type ? { 'type': n.type } : {}),
        'message': n.message,
    }));
}
