import * as lCommand from '../command';
import * as lFormSystem from '../form/system';
import * as lTool from '../tool';
import { getLocale } from './locale';
import * as lOverlay from './overlay';
import {
    collectNavEntries, extractSelectOptions, getElementRect, inspectControlNode, resolveBinding,
} from './snapshot';
import type {
    IActOptions, IActResult, IDangerConfirmRequest, TAction,
    TAutomationResult, TDangerConfirmHandler, TScrollDirection, TTarget,
} from './types';

/** --- 可取消延时，支持中途接管立即返回 --- */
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

/**
 * --- 按控件类型推断默认语义动作 ---
 * @param control ClickGo 控件名
 * @param options 动作入参
 * @returns 规范化动作类型
 */
function inferAction(control: string, options: IActOptions): TAction {
    if (options.action) {
        return options.action;
    }
    if (options.scrollDirection) {
        return 'scroll';
    }
    switch (control) {
        case 'text': {
            return options.value !== undefined ? 'input' : 'read';
        }
        case 'select': {
            return (options.value !== undefined || options.label !== undefined || options.clear) ? 'select' : 'read';
        }
        case 'switch':
        case 'check': {
            return 'toggle';
        }
        case 'radio':
        case 'button':
        case 'link': {
            return 'click';
        }
        case 'tab':
        case 'nav': {
            return (options.value !== undefined || options.label !== undefined) ? 'select' : 'read';
        }
        case 'nav-item': {
            return 'click';
        }
        default: {
            return 'read';
        }
    }
}

/**
 * --- 将动作类型翻译为当前语种可读标签 ---
 * @param action 动作类型
 * @param taskId 任务 ID
 * @returns 可读文案
 */
function actionDisplayName(action: TAction, taskId?: string): string {
    const loc = getLocale(taskId);
    switch (action) {
        case 'click': {
            return loc.actClick;
        }
        case 'input': {
            return loc.actInput;
        }
        case 'select': {
            return loc.actSelect;
        }
        case 'toggle': {
            return loc.actToggle;
        }
        case 'scroll': {
            return loc.actScroll;
        }
        default: {
            return loc.actRead;
        }
    }
}

/**
 * --- 自动将目标控件滚动到可视区域内，兼容 ClickGo flow/eflow 与原生滚动容器 ---
 * @param el 目标元素
 * @returns 无返回值
 */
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

/**
 * --- 触发 ClickGo 控件的点击交互：同时派发 @litert/pointer 的 tap 事件与原生 click ---
 * ClickGo 模板在打包期将 @click 重写为 @tap，仅调 element.click() 不会触发业务 @click 回调。
 * @param el 目标元素
 * @returns 无返回值
 */
function triggerElementClick(el: HTMLElement): void {
    if (typeof CustomEvent === 'function') {
        const tapEvent = new CustomEvent('tap', {
            'bubbles': true,
            'cancelable': true,
            'detail': {},
        });
        el.dispatchEvent(tapEvent);
    }
    el.click();
}

/**
 * --- 对文本框执行语义输入（触发真实的 beforechange / update:modelValue / changed / input） ---
 * @param el 控件根元素
 * @param ctrl 控件实例
 * @param text 目标字符串
 * @param animate 是否播放简短逐段键入视觉效果
 * @param signal 取消信号
 * @returns 错误消息或空串
 */
async function performTextInput(
    el: HTMLElement,
    ctrl: Record<string, unknown> | null,
    text: string,
    animate: boolean,
    signal?: AbortSignal
): Promise<string> {
    const nativeInput = el.querySelector<HTMLInputElement | HTMLTextAreaElement>('input, textarea');
    if (!nativeInput) {
        if (ctrl && typeof ctrl['emit'] === 'function') {
            ctrl['value'] = text;
            (ctrl['emit'] as (ev: string, val?: unknown) => void)('update:modelValue', text);
            (ctrl['emit'] as (ev: string, val?: unknown) => void)('changed');
            (ctrl['emit'] as (ev: string, val?: unknown) => void)('input');
            return '';
        }
        return 'No editable input element found inside text control';
    }

    nativeInput.focus();
    const applyValue = (val: string): void => {
        nativeInput.value = val;
        const ev = typeof InputEvent === 'function'
            ? new InputEvent('input', { 'bubbles': true, 'data': val })
            : new Event('input', { 'bubbles': true });
        nativeInput.dispatchEvent(ev);
    };

    if (animate && text.length > 0 && text.length <= 48) {
        const stepSize = text.length > 16 ? 2 : 1;
        for (let i = stepSize; i <= text.length; i += stepSize) {
            if (signal?.aborted) {
                return 'Action was cancelled';
            }
            applyValue(text.slice(0, i));
            await sleepAbortable(28, signal);
        }
        if (nativeInput.value !== text) {
            applyValue(text);
        }
    }
    else {
        applyValue(text);
    }
    return '';
}

/**
 * --- 对 Select 控件执行语义选择（支持 value/label 匹配、单选/多选、清空与远程搜索） ---
 * @param ctrl Select 控件实例
 * @param options 动作入参
 * @param signal 取消信号
 * @returns 错误消息或空串
 */
async function performSelect(
    ctrl: Record<string, unknown> | null,
    options: IActOptions,
    signal?: AbortSignal
): Promise<string> {
    if (!ctrl) {
        return 'Select control instance is not available';
    }
    const propBoolean = typeof ctrl['propBoolean'] === 'function'
        ? (k: string): boolean => (ctrl['propBoolean'] as (key: string) => boolean)(k)
        : (): boolean => false;
    const emit = typeof ctrl['emit'] === 'function'
        ? (ev: string, val?: unknown): void => {
            (ctrl['emit'] as (e: string, v?: unknown) => void)(ev, val);
        }
        : (): void => {};

    if (options.clear && typeof ctrl['clear'] === 'function') {
        (ctrl['clear'] as () => void)();
        if (options.value === undefined && options.label === undefined) {
            return '';
        }
    }

    const multi = propBoolean('multi');
    const isRemote = propBoolean('remote');
    const isSearch = propBoolean('search');

    const wantedValues: string[] = [];
    if (Array.isArray(options.value)) {
        for (const v of options.value) {
            wantedValues.push(String(v));
        }
    }
    else if (options.value !== undefined && typeof options.value !== 'boolean') {
        wantedValues.push(String(options.value));
    }
    const wantedLabel = typeof options.label === 'string' ? options.label.trim() : '';

    // --- 远程搜索 Select：若当前列表找不到，自动触发一次远程搜索 ---
    let allOptions = extractSelectOptions(ctrl);
    const findOpt = (
        token: string,
        byLabel: boolean
    ): { 'value': string; 'label': string; 'disabled'?: boolean; } | undefined => {
        if (!byLabel) {
            const byVal = allOptions.find(o => o.value === token);
            if (byVal) {
                return byVal;
            }
        }
        const lower = token.toLowerCase();
        return allOptions.find(o => (
            o.label === token || o.label.toLowerCase() === lower || o.value.toLowerCase() === lower
        ));
    };

    const probe = wantedLabel || wantedValues[0] || '';
    if (probe && !findOpt(probe, Boolean(wantedLabel)) && isRemote && isSearch && typeof ctrl['updateSearchValue'] === 'function') {
        await (ctrl['updateSearchValue'] as (v: string) => Promise<void>)(probe);
        const deadline = Date.now() + 2000;
        while (Number(ctrl['searching'] ?? 0) !== 0 && Date.now() < deadline && !signal?.aborted) {
            await sleepAbortable(60, signal);
        }
        allOptions = extractSelectOptions(ctrl);
    }

    const nextValues: string[] = [];
    const nextLabels: string[] = [];

    if (wantedLabel && wantedValues.length === 0) {
        const hit = findOpt(wantedLabel, true);
        if (!hit) {
            return `Select option "${wantedLabel}" was not found`;
        }
        if (hit.disabled) {
            return `Select option "${wantedLabel}" is disabled`;
        }
        nextValues.push(hit.value);
        nextLabels.push(hit.label);
    }
    else {
        for (const token of wantedValues) {
            const hit = findOpt(token, false);
            if (!hit) {
                if (propBoolean('editable')) {
                    nextValues.push(token);
                    nextLabels.push(token);
                    continue;
                }
                return `Select option "${token}" was not found`;
            }
            if (hit.disabled) {
                return `Select option "${token}" is disabled`;
            }
            if (!nextValues.includes(hit.value)) {
                nextValues.push(hit.value);
                nextLabels.push(hit.label);
            }
        }
    }

    if (!nextValues.length) {
        return 'No select option value or label provided';
    }

    const finalValues = multi ? nextValues : [nextValues[0]];
    const finalLabels = multi ? nextLabels : [nextLabels[0]];
    const before = Array.isArray(ctrl['value']) ? lTool.clone(ctrl['value']) as string[] : [];

    // --- 遵循 Select 自身可取消 change 事件契约 ---
    let allowed = true;
    const changeEvent = {
        'go': true,
        preventDefault: (): void => {
            changeEvent.go = false;
            allowed = false;
        },
        'detail': { 'value': multi ? lTool.clone(finalValues) : finalValues[0] },
    };
    emit('change', changeEvent);
    if (!allowed) {
        return 'Select change was prevented by application handler';
    }

    ctrl['value'] = lTool.clone(finalValues);
    ctrl['label'] = lTool.clone(finalLabels);
    ctrl['listValue'] = lTool.clone(finalValues);
    ctrl['listLabel'] = lTool.clone(finalLabels);
    if (typeof ctrl['updateValue'] === 'function') {
        (ctrl['updateValue'] as (opt?: Record<string, boolean>) => void)({ 'clearInput': true });
    }
    else {
        emit('update:modelValue', lTool.clone(finalValues));
        emit('label', lTool.clone(finalLabels));
    }
    emit('changed', {
        'detail': { 'before': before, 'value': lTool.clone(finalValues) },
    });
    const refs = ctrl['refs'] as Record<string, { 'hidePop'?: () => void; }> | undefined;
    refs?.['gs']?.hidePop?.();
    return '';
}

/**
 * --- 对 Tab 控件执行页签切换 ---
 * @param el Tab 根元素
 * @param ctrl Tab 控件实例
 * @param options 动作入参
 * @returns 错误消息或空串
 */
function performTabSelect(
    el: HTMLElement,
    ctrl: Record<string, unknown> | null,
    options: IActOptions
): string {
    const tabs = Array.isArray(ctrl?.['tabsComp']) ? ctrl['tabsComp'] as Array<Record<string, unknown>> : [];
    const wanted = typeof options.value === 'string'
        ? options.value
        : (typeof options.label === 'string' ? options.label : '');
    if (!wanted) {
        return 'Tab selection requires "value" or "label"';
    }
    const idx = tabs.findIndex(t => String(t['value']) === wanted || String(t['label']) === wanted);
    if (idx < 0) {
        return `Tab "${wanted}" was not found`;
    }
    if (typeof ctrl?.['changeTab'] === 'function') {
        (ctrl['changeTab'] as (val: string) => void)(String(tabs[idx]['value']));
        return '';
    }
    const tabItems = el.querySelectorAll<HTMLElement>('[data-cg-tab-item], .tab-item');
    if (tabItems[idx]) {
        tabItems[idx].click();
        return '';
    }
    if (ctrl && typeof ctrl['emit'] === 'function') {
        const val = String(tabs[idx]['value']);
        ctrl['value'] = val;
        (ctrl['emit'] as (e: string, v?: unknown) => void)('update:modelValue', val);
        (ctrl['emit'] as (e: string, v?: unknown) => void)('changed', { 'detail': { 'value': val } });
        return '';
    }
    return 'Unable to switch tab';
}

/**
 * --- 对 Nav 导航控件执行菜单选择：支持单值同时匹配路由名/菜单文案/层级路径，并自动逐层展开折叠父分组 ---
 * @param navEl Nav 根元素
 * @param navCtrl Nav 控件实例
 * @param options 动作入参
 * @param visual 虚拟指针动画配置
 * @param signal 取消信号
 * @returns 错误消息或空串
 */
async function performNavSelect(
    navEl: HTMLElement,
    navCtrl: Record<string, unknown> | null,
    options: IActOptions,
    visual: { 'showPointer': boolean; 'duration': number; 'taskId': string; },
    signal?: AbortSignal
): Promise<string> {
    const rawWanted = typeof options.value === 'string'
        ? options.value.trim()
        : (typeof options.label === 'string' ? options.label.trim() : '');
    if (!rawWanted) {
        return 'Nav selection requires "value" (route name or menu label)';
    }

    const entries = collectNavEntries(navEl);
    const cleanedWanted = rawWanted.replace(/\s+\((?:expanded|collapsed,\s*\d+\s+items?)\)$/i, '').trim();
    const matchFrom = (pool: typeof entries, candidate: string): (typeof entries)[number] | undefined => {
        if (!candidate) {
            return undefined;
        }
        const lower = candidate.toLowerCase();
        return pool.find(e => e.value === candidate) ??
            pool.find(e => e.fullPath === candidate) ??
            pool.find(e => e.label === candidate) ??
            pool.find(e => (
                e.value.toLowerCase() === lower ||
                e.label.toLowerCase() === lower ||
                e.fullPath.toLowerCase() === lower
            ));
    };
    const leaves = entries.filter(e => !e.isGroup);
    const groups = entries.filter(e => e.isGroup);
    const target = matchFrom(leaves, rawWanted) ??
        matchFrom(leaves, cleanedWanted) ??
        matchFrom(groups, rawWanted) ??
        matchFrom(groups, cleanedWanted);
    if (!target) {
        return `Nav menu item "${rawWanted}" was not found`;
    }

    // --- 小屏抽屉模式下若侧栏收起，先展开侧栏 ---
    if (navCtrl && Boolean(navCtrl['layer']) && !Boolean(navCtrl['showData'])) {
        navCtrl['showData'] = true;
        if (typeof navCtrl['emit'] === 'function') {
            (navCtrl['emit'] as (ev: string, val: boolean) => void)('update:show', true);
        }
        await sleepAbortable(visual.showPointer && visual.duration > 0 ? 220 : 0, signal);
    }

    const actText = actionDisplayName('click', visual.taskId);

    // --- 逐层展开处于折叠状态的父级分组 ---
    for (const anc of target.ancestors) {
        if (signal?.aborted) {
            return 'Action was cancelled';
        }
        const ancRec = anc.control as unknown as Record<string, unknown> | null;
        if (ancRec && Boolean(ancRec['showData'])) {
            continue;
        }
        const headerEl = (anc.element.firstElementChild as HTMLElement | null) ?? anc.element;
        ensureInView(headerEl);
        if (visual.showPointer) {
            const ancRect = getElementRect(headerEl);
            const ancProps = (ancRec?.['props'] as Record<string, unknown> | undefined) ?? {};
            const ancTitle = typeof ancProps['label'] === 'string' && ancProps['label']
                ? ancProps['label']
                : (headerEl.textContent?.trim() ?? '');
            lOverlay.setHighlight(ancRect, false);
            lOverlay.setCursorLabel(`${actText} · ${ancTitle}`);
            await lOverlay.moveCursor(
                ancRect.x + ancRect.width / 2,
                ancRect.y + ancRect.height / 2,
                visual.duration,
                signal
            );
            if (signal?.aborted) {
                return 'Action was cancelled';
            }
            lOverlay.pulseClick(false);
        }
        if (typeof ancRec?.['click'] === 'function') {
            (ancRec['click'] as () => void)();
        }
        else {
            triggerElementClick(headerEl);
        }
        await sleepAbortable(visual.showPointer && visual.duration > 0 ? 300 : 0, signal);
    }

    if (signal?.aborted) {
        return 'Action was cancelled';
    }

    // --- 移动虚拟指针至目标菜单标题行并点击（叶子项触发导航选中，分组项切换展开/折叠） ---
    const targetHeader = (target.element.firstElementChild as HTMLElement | null) ?? target.element;
    ensureInView(targetHeader);
    if (visual.showPointer) {
        const targetRect = getElementRect(targetHeader);
        lOverlay.setHighlight(targetRect, false);
        lOverlay.setCursorLabel(`${actText} · ${target.label}`);
        await lOverlay.moveCursor(
            targetRect.x + targetRect.width / 2,
            targetRect.y + targetRect.height / 2,
            visual.duration,
            signal
        );
        if (signal?.aborted) {
            return 'Action was cancelled';
        }
        lOverlay.pulseClick(false);
    }

    const targetRec = target.control as unknown as Record<string, unknown> | null;
    if (typeof targetRec?.['click'] === 'function') {
        (targetRec['click'] as () => void)();
    }
    else {
        triggerElementClick(targetHeader);
    }
    if (target.isGroup) {
        await sleepAbortable(visual.showPointer && visual.duration > 0 ? 220 : 0, signal);
    }
    return '';
}

/**
 * --- 执行滚动容器的定向滚动 ---
 * @param el 目标容器元素
 * @param direction 滚动方向
 * @param distance 滚动像素距离
 * @returns 无返回值
 */
function performScroll(el: HTMLElement, direction: TScrollDirection, distance: number): void {
    const scrollable = el.querySelector<HTMLElement>('[data-cg-scroll]') ?? el;
    const dx = direction === 'left' ? -distance : (direction === 'right' ? distance : 0);
    const dy = direction === 'up' ? -distance : (direction === 'down' ? distance : 0);
    if (typeof scrollable.scrollBy === 'function') {
        scrollable.scrollBy({ 'left': dx, 'top': dy, 'behavior': 'smooth' });
    }
    else {
        scrollable.scrollLeft += dx;
        scrollable.scrollTop += dy;
    }
}

/**
 * --- 执行单次语义控件操作（含虚拟指针动画、高亮框、高危程序级硬确认与事件回放） ---
 * @param target 目标窗体、面板或任务
 * @param options 动作配置
 * @param hooks 可选会话取消信号与空闲续期回调
 * @returns 结构化执行结果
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

    const boundRes = resolveBinding(target, options.ref, options.name);
    if (!boundRes.ok) {
        return boundRes;
    }
    const binding = boundRes.data;
    const { element, control, node, resolved } = binding;
    const action = inferAction(node.control, options);

    if (action !== 'read' && node.disabled) {
        return lCommand.failure('disabled', `Control "${node.name}" is disabled`);
    }
    if ((action === 'input' || action === 'select' || action === 'toggle') && node.readonly) {
        return lCommand.failure('readonly', `Control "${node.name}" is read-only`);
    }

    hooks.touchActivity?.();
    const visualEl = node.control === 'nav-item'
        ? ((element.firstElementChild as HTMLElement | null) ?? element)
        : element;
    const isNavSelect = node.control === 'nav' && action === 'select';
    if (!isNavSelect) {
        ensureInView(visualEl);
    }

    const rect = getElementRect(visualEl);
    const showPointer = options.showPointer !== false;
    const duration = typeof options.duration === 'number' ? Math.max(0, options.duration) : 420;
    const actText = actionDisplayName(action, resolved.taskId);

    if (showPointer && !isNavSelect) {
        lOverlay.setHighlight(rect, node.danger && action !== 'read');
        lOverlay.setCursorLabel(`${actText} · ${node.name}`);
        await lOverlay.moveCursor(
            rect.x + rect.width / 2,
            rect.y + rect.height / 2,
            duration,
            signal
        );
        if (signal?.aborted) {
            return lCommand.failure('user-aborted', 'Automation session was aborted by user');
        }
    }

    // --- 高危硬拦截：优先交由已注册的内联确认处理器（如 <chat> 底部卡片），未承接时回退框架默认确认框 ---
    let confirmed = false;
    if (node.danger && action !== 'read') {
        lOverlay.setHighlight(getElementRect(visualEl), true);
        const loc = getLocale(resolved.taskId);
        const warnMsg = (node.dangerMessage && node.dangerMessage.length > 0)
            ? node.dangerMessage
            : loc.dangerDefault;
        const confirmReq: IDangerConfirmRequest = {
            'taskId': resolved.taskId,
            'formId': resolved.formId,
            'node': node,
            'action': action,
            'actionLabel': actText,
            'title': loc.dangerTitle,
            'message': warnMsg,
            ...(options.reason ? { 'reason': options.reason } : {}),
            ...(options.value !== undefined ? { 'value': options.value } : {}),
            'okText': loc.confirm,
            'cancelText': loc.cancel,
            ...(signal ? { 'signal': signal } : {}),
        };
        hooks.pauseIdle?.();
        let decision: boolean | null | undefined;
        try {
            if (hooks.confirmDanger) {
                try {
                    decision = await hooks.confirmDanger(confirmReq);
                }
                catch {
                    // --- 外部确认处理器异常按安全默认拒绝执行 ---
                    decision = false;
                }
            }
            if (decision === null || decision === undefined) {
                const metaRows = [
                    `<div>${lTool.escapeHTML(loc.dangerTarget)}: ${lTool.escapeHTML(node.name)}</div>`,
                    `<div>${lTool.escapeHTML(loc.dangerAction)}: ${lTool.escapeHTML(actText)}</div>`,
                ];
                if (options.reason) {
                    metaRows.push(`<div>${lTool.escapeHTML(options.reason)}</div>`);
                }
                const html = `<div class="cg-confirm-msg">${lTool.escapeHTML(warnMsg)}</div>` +
                    `<div class="cg-confirm-meta">${metaRows.join('')}</div>`;
                decision = await lFormSystem.superConfirm(hooks.sysId, html, {
                    'title': loc.dangerTitle,
                    'okText': loc.confirm,
                    'cancelText': loc.cancel,
                    'danger': true,
                    'signal': signal,
                });
            }
        }
        finally {
            hooks.touchActivity?.();
        }
        if (!decision || signal?.aborted) {
            return lCommand.failure(
                signal?.aborted ? 'user-aborted' : 'user-cancelled',
                `High-risk action "${actText}" on "${node.name}" was cancelled by user`
            );
        }
        confirmed = true;
    }

    if (showPointer && action !== 'read' && !isNavSelect) {
        lOverlay.pulseClick(node.danger);
    }

    const rec = control as unknown as Record<string, unknown> | null;
    let errMsg = '';

    switch (action) {
        case 'read': {
            break;
        }
        case 'click': {
            if ((node.control === 'switch' || node.control === 'check' || node.control === 'radio' ||
                node.control === 'nav-item') && typeof rec?.['click'] === 'function') {
                await (rec['click'] as () => void | Promise<void>)();
            }
            else {
                triggerElementClick(visualEl);
            }
            break;
        }
        case 'input': {
            const text = options.value === undefined ? '' : String(options.value);
            errMsg = await performTextInput(element, rec, text, showPointer && duration > 0, signal);
            break;
        }
        case 'select': {
            if (node.control === 'tab') {
                errMsg = performTabSelect(element, rec, options);
            }
            else if (node.control === 'nav') {
                errMsg = await performNavSelect(element, rec, options, {
                    'showPointer': showPointer,
                    'duration': duration,
                    'taskId': resolved.taskId,
                }, signal);
            }
            else {
                errMsg = await performSelect(rec, options, signal);
            }
            break;
        }
        case 'toggle': {
            const curChecked = Boolean(node.checked);
            const wanted = typeof options.value === 'boolean' ? options.value : !curChecked;
            if (wanted !== curChecked) {
                if (typeof rec?.['click'] === 'function') {
                    await (rec['click'] as () => void | Promise<void>)();
                }
                else {
                    triggerElementClick(visualEl);
                }
            }
            break;
        }
        case 'scroll': {
            performScroll(element, options.scrollDirection ?? 'down', options.scrollDistance ?? 240);
            break;
        }
    }

    if (signal?.aborted) {
        return lCommand.failure('user-aborted', 'Automation session was aborted by user');
    }
    if (errMsg) {
        return lCommand.failure('action-failed', errMsg);
    }

    // --- 留出短暂渲染帧以同步 Vue 响应状态 ---
    await sleepAbortable(showPointer && duration > 0 ? 120 : 0, signal);
    hooks.touchActivity?.();

    const updated = inspectControlNode(
        element,
        control,
        node.ref,
        node.panelId ? { 'panelId': node.panelId, 'panelPath': node.panelPath ?? '' } : undefined
    );
    const result: IActResult = {
        'ref': updated.ref,
        'name': updated.name,
        'control': updated.control,
        'action': action,
    };
    if (updated.value !== undefined) {
        result.value = updated.value;
    }
    if (updated.checked !== undefined) {
        result.checked = updated.checked;
    }
    if (updated.label !== undefined) {
        result.label = updated.label;
    }
    if (confirmed) {
        result.confirmed = true;
    }
    return { 'ok': true, 'data': result };
}
