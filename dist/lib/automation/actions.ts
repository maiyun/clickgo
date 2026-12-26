import * as lCommand from '../command';
import * as lFormPopup from '../form/popup';
import * as lFormState from '../form/state';
import * as lFormSystem from '../form/system';
import * as lTool from '../tool';
import { getLocale } from './locale';
import * as lOverlay from './overlay';
import {
    collectMenuBarEntries, collectNavEntries, collectPopupMenuEntries, extractSelectOptions,
    getElementRect, getPopupRoot, inspectControlNode, resolveBinding, resolveForm,
} from './snapshot';
import type {
    IActOptions, IActResult, IDangerConfirmRequest, ISnapshotNode, TAction,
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
        case 'text':
        case 'number':
        case 'slider':
        case 'colorist':
        case 'mdeditor': {
            return options.value !== undefined ? 'input' : 'read';
        }
        case 'date': {
            return (options.value !== undefined || options.clear) ? 'input' : 'read';
        }
        case 'select':
        case 'list':
        case 'daterange':
        case 'levelselect': {
            return (options.value !== undefined || options.label !== undefined || options.clear) ? 'select' : 'read';
        }
        case 'page':
        case 'tab':
        case 'nav':
        case 'menu': {
            return (options.value !== undefined || options.label !== undefined) ? 'select' : 'read';
        }
        case 'switch':
        case 'check':
        case 'accordion-item': {
            return 'toggle';
        }
        case 'radio':
        case 'menulist-item': {
            return 'click';
        }
        case 'button':
        case 'link':
        case 'menu-item': {
            return (options.value !== undefined || options.label !== undefined) ? 'select' : 'click';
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
 * --- 将 Greatlist / List 下拉列表平滑滚动至指定行使其落入可视区域 ---
 * @param gl Greatlist 控件实例
 * @param rowIndex 目标行下标
 * @param duration 动画基准时长（毫秒）
 * @param signal 取消信号
 * @returns 无返回值
 */
async function scrollGreatlistToRow(
    gl: Record<string, unknown> | null,
    rowIndex: number,
    duration: number,
    signal?: AbortSignal
): Promise<void> {
    if (!gl || rowIndex < 0) {
        return;
    }
    const glRefs = gl['refs'] as Record<string, Record<string, unknown> | undefined> | undefined;
    const flow = glRefs?.['flow'];
    if (!flow) {
        return;
    }
    const flowEl = (flow['element'] ?? flow['$el']) as HTMLElement | undefined;
    const getPos = typeof flow['getPos'] === 'function'
        ? (idx: number): { 'start': number; 'end': number; } | undefined => (
            (flow['getPos'] as (i: number) => { 'start': number; 'end': number; } | undefined)(idx)
        )
        : (): undefined => undefined;

    // --- 首次打开虚拟列表时允许短暂等待尺寸测量完成 ---
    let pos = getPos(rowIndex);
    for (let retry = 0; !pos && retry < 3 && !signal?.aborted; ++retry) {
        await sleepAbortable(duration > 0 ? 50 : 10, signal);
        pos = getPos(rowIndex);
    }
    if (!pos || signal?.aborted) {
        return;
    }

    const client = Number(gl['client'] ?? 0) || (flowEl?.clientHeight ?? 0);
    const length = Number(gl['length'] ?? 0) || (flowEl?.scrollHeight ?? 0);
    if (client <= 0) {
        return;
    }
    const curOffset = Number(gl['offset'] ?? flowEl?.scrollTop ?? 0);
    if (pos.start >= curOffset + 4 && pos.end <= curOffset + client - 4) {
        return;
    }

    const maxOffset = Math.max(0, length - client);
    const desired = Math.round(pos.start - (client - (pos.end - pos.start)) / 2);
    const targetOffset = Math.max(0, Math.min(maxOffset, desired));
    if (Math.abs(targetOffset - curOffset) <= 1) {
        return;
    }

    if (duration > 0) {
        const scrollDur = Math.min(280, Math.max(140, Math.round(duration * 0.6)));
        const steps = 8;
        const stepMs = Math.max(16, Math.round(scrollDur / steps));
        for (let i = 1; i <= steps; ++i) {
            if (signal?.aborted) {
                return;
            }
            const t = i / steps;
            const eased = 1 - Math.pow(1 - t, 3);
            const next = Math.round(curOffset + (targetOffset - curOffset) * eased);
            gl['offset'] = next;
            if (flowEl) {
                flowEl.scrollTop = next;
            }
            await sleepAbortable(stepMs, signal);
        }
    }
    else {
        gl['offset'] = targetOffset;
        if (flowEl) {
            flowEl.scrollTop = targetOffset;
        }
    }

    // --- 等待虚拟列表 showPos 重排与 DOM 挂载 ---
    await sleepAbortable(duration > 0 ? 45 : 0, signal);
}

/**
 * --- 获取 Greatlist 中指定行下标当前已渲染的 DOM 行元素（兼容普通 Flow 与虚拟 VFlow） ---
 * @param gl Greatlist 控件实例
 * @param rowIndex 目标行下标
 * @returns 行元素或 null
 */
function findGreatlistRowElement(gl: Record<string, unknown> | null, rowIndex: number): HTMLElement | null {
    if (!gl || rowIndex < 0) {
        return null;
    }
    const glRefs = gl['refs'] as Record<string, Record<string, unknown> | undefined> | undefined;
    const flow = glRefs?.['flow'];
    if (!flow) {
        return null;
    }
    const flowEl = (flow['element'] ?? flow['$el']) as HTMLElement | undefined;
    if (!flowEl) {
        return null;
    }
    const isVirtual = typeof gl['propBoolean'] === 'function'
        ? Boolean((gl['propBoolean'] as (k: string) => boolean)('virtual'))
        : Boolean(flow['showPos']);
    if (isVirtual) {
        const showPos = flow['showPos'] as { 'start'?: number; } | undefined;
        const childIdx = 1 + (rowIndex - Number(showPos?.start ?? 0));
        const el = flowEl.children[childIdx];
        return el instanceof HTMLElement ? el : null;
    }
    const el = flowEl.children[rowIndex];
    if (el instanceof HTMLElement && !el.className.includes('selection')) {
        return el;
    }
    return null;
}

/**
 * --- 对 Select 控件执行语义选择（支持展开下拉、平滑滚动定位选项、虚拟指针点击、多选与远程搜索） ---
 * @param ctrl Select 控件实例
 * @param options 动作入参
 * @param visual 虚拟指针动画配置
 * @param signal 取消信号
 * @returns 错误消息或空串
 */
async function performSelect(
    ctrl: Record<string, unknown> | null,
    options: IActOptions,
    visual: { 'showPointer': boolean; 'duration': number; 'taskId': string; },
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

    const refs = ctrl['refs'] as Record<string, Record<string, unknown> | undefined> | undefined;
    const gs = refs?.['gs'];
    const list = refs?.['list'];
    const canAnimatePop = visual.showPointer && typeof gs?.['showPop'] === 'function';
    let popOpened = false;

    const closePop = (): void => {
        if (typeof gs?.['hidePop'] === 'function') {
            (gs['hidePop'] as () => void)();
        }
        popOpened = false;
    };

    try {
        // --- 1. 展开 Select 下拉面板，让用户看见列表弹出与滚动选择过程 ---
        if (canAnimatePop) {
            (gs['showPop'] as () => void)();
            popOpened = true;
            await sleepAbortable(visual.duration > 0 ? 180 : 30, signal);
            if (signal?.aborted) {
                return 'Action was cancelled';
            }
        }

        // --- 2. 远程搜索 Select：若当前列表找不到，自动触发一次远程搜索 ---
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
        if (probe && !findOpt(probe, Boolean(wantedLabel)) && isRemote && isSearch &&
            typeof ctrl['updateSearchValue'] === 'function') {
            const gsRefs = gs?.['refs'] as Record<string, unknown> | undefined;
            const popEl = gsRefs?.['pop'] instanceof HTMLElement ? gsRefs['pop'] : null;
            const searchInput = popEl?.querySelector<HTMLInputElement>('input');
            if (canAnimatePop && searchInput) {
                const sRect = getElementRect(searchInput);
                if (sRect.width > 0 && sRect.height > 0) {
                    lOverlay.setHighlight(sRect, false);
                    lOverlay.setCursorLabel(`${actionDisplayName('input', visual.taskId)} · ${probe}`);
                    await lOverlay.moveCursor(
                        sRect.x + sRect.width / 2,
                        sRect.y + sRect.height / 2,
                        Math.max(160, Math.round(visual.duration * 0.65)),
                        signal
                    );
                    if (signal?.aborted) {
                        return 'Action was cancelled';
                    }
                    lOverlay.pulseClick(false);
                }
            }
            await (ctrl['updateSearchValue'] as (v: string) => Promise<void>)(probe);
            const deadline = Date.now() + 2000;
            while (Number(ctrl['searching'] ?? 0) !== 0 && Date.now() < deadline && !signal?.aborted) {
                await sleepAbortable(60, signal);
            }
            allOptions = extractSelectOptions(ctrl);
        }

        if (signal?.aborted) {
            return 'Action was cancelled';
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

        // --- 3. 逐项滚动下拉列表至目标选项，移动虚拟指针并点击反馈 ---
        if (canAnimatePop && list) {
            const listRefs = list['refs'] as Record<string, Record<string, unknown> | undefined> | undefined;
            const gl = listRefs?.['gl'] ?? null;
            const actText = actionDisplayName('select', visual.taskId);
            const moveDur = Math.max(160, Math.round(visual.duration * 0.7));
            const previewSelected: string[] = [];

            for (let i = 0; i < finalValues.length; ++i) {
                if (signal?.aborted) {
                    return 'Action was cancelled';
                }
                const targetVal = finalValues[i];
                const targetLab = finalLabels[i];
                if (typeof list['findFormat'] === 'function') {
                    (list['findFormat'] as (v: string) => unknown)(targetVal);
                    if (propBoolean('tree')) {
                        await sleepAbortable(visual.duration > 0 ? 40 : 0, signal);
                    }
                }
                let rowIndex = -1;
                if (typeof list['findGl'] === 'function') {
                    const idx = (list['findGl'] as (v: string) => number | undefined)(targetVal);
                    if (typeof idx === 'number') {
                        rowIndex = idx;
                    }
                }
                if (rowIndex < 0 && Array.isArray(list['dataGl'])) {
                    rowIndex = (list['dataGl'] as Array<{ 'value'?: string | number; }>).findIndex(
                        row => String(row.value ?? '') === targetVal
                    );
                }
                if (rowIndex >= 0 && gl) {
                    await scrollGreatlistToRow(gl, rowIndex, visual.duration, signal);
                    if (signal?.aborted) {
                        return 'Action was cancelled';
                    }
                    const itemEl = findGreatlistRowElement(gl, rowIndex);
                    if (itemEl) {
                        const itemRect = getElementRect(itemEl);
                        if (itemRect.width > 0 && itemRect.height > 0) {
                            lOverlay.setHighlight(itemRect, false);
                            lOverlay.setCursorLabel(`${actText} · ${targetLab}`);
                            await lOverlay.moveCursor(
                                itemRect.x + itemRect.width / 2,
                                itemRect.y + itemRect.height / 2,
                                moveDur,
                                signal
                            );
                            if (signal?.aborted) {
                                return 'Action was cancelled';
                            }
                            lOverlay.pulseClick(false);
                        }
                    }
                }
                previewSelected.push(targetVal);
                ctrl['listValue'] = lTool.clone(previewSelected);
                if (multi && i < finalValues.length - 1) {
                    await sleepAbortable(visual.duration > 0 ? 110 : 0, signal);
                }
            }
        }

        if (signal?.aborted) {
            return 'Action was cancelled';
        }

        const before = Array.isArray(ctrl['value']) ? lTool.clone(ctrl['value']) as string[] : [];

        // --- 4. 遵循 Select 自身可取消 change 事件契约提交选择 ---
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
        if (popOpened && visual.duration > 0) {
            await sleepAbortable(140, signal);
        }
        return '';
    }
    finally {
        closePop();
    }
}

/**
 * --- 解析 Tab 目标页签的标题 DOM 元素，用于将虚拟指针精准移至对应页签 ---
 * @param el Tab 根元素
 * @param ctrl Tab 控件实例
 * @param options 动作入参
 * @returns 目标页签元素或 null
 */
function resolveTabHeaderElement(
    el: HTMLElement,
    ctrl: Record<string, unknown> | null,
    options: IActOptions
): HTMLElement | null {
    const tabs = Array.isArray(ctrl?.['tabsComp']) ? ctrl['tabsComp'] as Array<Record<string, unknown>> : [];
    const wanted = typeof options.value === 'string'
        ? options.value
        : (typeof options.label === 'string' ? options.label : '');
    if (!wanted) {
        return null;
    }
    const idx = tabs.findIndex(t => String(t['value']) === wanted || String(t['label']) === wanted);
    if (idx < 0) {
        return null;
    }
    const tabRefs = ctrl?.['refs'] as Record<string, unknown> | undefined;
    const tabsWrap = tabRefs?.['tabs'] instanceof HTMLElement ? tabRefs['tabs'] : null;
    if (tabsWrap && tabsWrap.children[idx] instanceof HTMLElement) {
        return tabsWrap.children[idx];
    }
    const tabItems = el.querySelectorAll<HTMLElement>('[data-cg-tab-item], .tab-item');
    return tabItems[idx] ?? null;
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
 * --- 统一高危操作确认流程（优先交由内联确认处理器，未承接时回退 #cg-confirm 系统确认框） ---
 * @param params 目标节点、动作信息、确认钩子与取消信号
 * @returns 用户批准返回 true，取消或中断返回 false
 */
async function requestDangerConfirm(params: {
    'sysId': string;
    'taskId': string;
    'formId': string;
    'node': ISnapshotNode;
    'visualEl': HTMLElement;
    'action': TAction;
    'actText': string;
    'reason'?: string;
    'value'?: IDangerConfirmRequest['value'];
    'signal'?: AbortSignal;
    'pauseIdle'?: () => void;
    'touchActivity'?: () => void;
    'confirmDanger'?: TDangerConfirmHandler;
}): Promise<boolean> {
    lOverlay.setHighlight(getElementRect(params.visualEl), true);
    const loc = getLocale(params.taskId);
    const warnMsg = (params.node.dangerMessage && params.node.dangerMessage.length > 0)
        ? params.node.dangerMessage
        : loc.dangerDefault;
    const confirmReq: IDangerConfirmRequest = {
        'taskId': params.taskId,
        'formId': params.formId,
        'node': params.node,
        'action': params.action,
        'actionLabel': params.actText,
        'title': loc.dangerTitle,
        'message': warnMsg,
        ...(params.reason ? { 'reason': params.reason } : {}),
        ...(params.value !== undefined ? { 'value': params.value } : {}),
        'okText': loc.confirm,
        'cancelText': loc.cancel,
        ...(params.signal ? { 'signal': params.signal } : {}),
    };
    params.pauseIdle?.();
    let decision: boolean | null | undefined;
    try {
        if (params.confirmDanger) {
            try {
                decision = await params.confirmDanger(confirmReq);
            }
            catch {
                // --- 外部确认处理器异常按安全默认拒绝执行 ---
                decision = false;
            }
        }
        if (decision === null || decision === undefined) {
            const metaRows = [
                `<div>${lTool.escapeHTML(loc.dangerTarget)}: ${lTool.escapeHTML(params.node.name)}</div>`,
                `<div>${lTool.escapeHTML(loc.dangerAction)}: ${lTool.escapeHTML(params.actText)}</div>`,
            ];
            if (params.reason) {
                metaRows.push(`<div>${lTool.escapeHTML(params.reason)}</div>`);
            }
            const html = `<div class="cg-confirm-msg">${lTool.escapeHTML(warnMsg)}</div>` +
                `<div class="cg-confirm-meta">${metaRows.join('')}</div>`;
            decision = await lFormSystem.superConfirm(params.sysId, html, {
                'title': loc.dangerTitle,
                'okText': loc.confirm,
                'cancelText': loc.cancel,
                'danger': true,
                'signal': params.signal,
            });
        }
    }
    finally {
        params.touchActivity?.();
    }
    return Boolean(decision && !params.signal?.aborted);
}

/**
 * --- 打开 link / button 的弹出菜单，按需逐层展开嵌套子菜单并点击目标菜单项（含高危确认） ---
 * @param triggerEl 触发器 DOM 根元素
 * @param triggerRec 触发器控件实例
 * @param node 触发器快照节点
 * @param options 动作配置
 * @param visual 指针动画与宿主上下文
 * @param hooks 确认与活动回调
 * @param signal 取消信号
 * @returns 执行结果或失败原因
 */
async function performPopupMenuSelect(
    triggerEl: HTMLElement,
    triggerRec: Record<string, unknown> | null,
    node: ISnapshotNode,
    options: IActOptions,
    visual: { 'showPointer': boolean; 'duration': number; 'taskId': string; 'formId': string; },
    hooks: {
        'sysId': string;
        'touchActivity'?: () => void;
        'pauseIdle'?: () => void;
        'confirmDanger'?: TDangerConfirmHandler;
    },
    signal?: AbortSignal
): Promise<{
    'ok': true;
    'value': string;
    'label': string;
    'confirmed': boolean;
} | {
    'ok': false;
    'code': 'action-failed' | 'disabled' | 'user-cancelled' | 'user-aborted';
    'message': string;
}> {
    const rawWanted = options.value !== undefined
        ? String(options.value).trim()
        : (options.label ?? '').trim();
    if (!rawWanted) {
        return { 'ok': false, 'code': 'action-failed', 'message': 'Menu item value or label is required' };
    }
    const cleanedWanted = rawWanted.replace(/\s+\[danger\]$/i, '').trim();
    const entries = node.control === 'menu'
        ? collectMenuBarEntries(triggerEl)
        : collectPopupMenuEntries(triggerRec);
    if (!entries.length) {
        return { 'ok': false, 'code': 'action-failed', 'message': `Control "${node.name}" has no popup menu items` };
    }

    const matchEntry = (candidate: string) => {
        const lower = candidate.toLowerCase();
        return entries.find(e => e.value === candidate) ??
            entries.find(e => e.fullPath === candidate) ??
            entries.find(e => e.label === candidate) ??
            entries.find(e => (
                e.value.toLowerCase() === lower ||
                e.fullPath.toLowerCase() === lower ||
                e.label.toLowerCase() === lower
            ));
    };
    const target = matchEntry(rawWanted) ?? matchEntry(cleanedWanted);
    if (!target) {
        return { 'ok': false, 'code': 'action-failed', 'message': `Menu item "${rawWanted}" was not found` };
    }
    if (target.disabled) {
        return { 'ok': false, 'code': 'disabled', 'message': `Menu item "${target.label}" is disabled` };
    }

    const popEl = target.menuTrigger?.popEl ?? getPopupRoot(triggerRec);
    if (!popEl) {
        return { 'ok': false, 'code': 'action-failed', 'message': `Popup container for "${node.name}" is unavailable` };
    }

    const actText = actionDisplayName('click', visual.taskId);
    const props = (triggerRec?.['props'] as Record<string, unknown> | undefined) ?? {};
    const refs = (triggerRec?.['refs'] as Record<string, unknown> | undefined) ?? {};
    const buttonArea = node.control === 'button' && typeof props['area'] === 'string' ? props['area'] : 'all';
    const anchorEl = target.menuTrigger?.element ??
        ((node.control === 'button' && (buttonArea === 'split' || buttonArea === 'mark') &&
            refs['arrow'] instanceof HTMLElement)
            ? refs['arrow']
            : triggerEl);
    const triggerLabel = target.menuTrigger?.label ?? node.name;

    // --- 1. 虚拟指针移动到触发控件（如“更多”/下拉按钮/顶栏菜单项）并打开弹出菜单 ---
    ensureInView(anchorEl);
    if (visual.showPointer) {
        const trigRect = getElementRect(anchorEl);
        lOverlay.setHighlight(trigRect, false);
        lOverlay.setCursorLabel(`${actText} · ${triggerLabel}`);
        await lOverlay.moveCursor(
            trigRect.x + trigRect.width / 2,
            trigRect.y + trigRect.height / 2,
            visual.duration,
            signal
        );
        if (signal?.aborted) {
            return { 'ok': false, 'code': 'user-aborted', 'message': 'Automation session was aborted by user' };
        }
        lOverlay.pulseClick(false);
    }

    if (node.control === 'link' && typeof triggerRec?.['down'] === 'function') {
        (triggerRec['down'] as () => void)();
    }
    else if (node.control === 'menu' || node.control === 'menu-item') {
        lFormPopup.showPop(anchorEl, popEl, 'v', { 'null': true });
    }
    else {
        const dir = (node.control === 'button' && buttonArea === 'mark') ? 'h' : 'v';
        lFormPopup.showPop(anchorEl, popEl, dir, {
            'autoScroll': true,
            ...(node.control === 'button' ? { 'way': 'click' } : {}),
        });
    }
    await sleepAbortable(visual.showPointer && visual.duration > 0 ? 220 : 40, signal);
    if (signal?.aborted) {
        lFormPopup.hidePop();
        return { 'ok': false, 'code': 'user-aborted', 'message': 'Automation session was aborted by user' };
    }

    // --- 2. 若目标位于子菜单中，逐层移动虚拟指针并展开子菜单 ---
    for (const anc of target.ancestors) {
        ensureInView(anc.element);
        if (visual.showPointer) {
            const ancRect = getElementRect(anc.element);
            lOverlay.setHighlight(ancRect, false);
            lOverlay.setCursorLabel(`${actText} · ${anc.label}`);
            await lOverlay.moveCursor(
                ancRect.x + ancRect.width / 2,
                ancRect.y + ancRect.height / 2,
                visual.duration,
                signal
            );
            if (signal?.aborted) {
                lFormPopup.hidePop();
                return { 'ok': false, 'code': 'user-aborted', 'message': 'Automation session was aborted by user' };
            }
        }
        lFormPopup.showPop(anc.element, anc.popEl, 'h');
        await sleepAbortable(visual.showPointer && visual.duration > 0 ? 220 : 40, signal);
        if (signal?.aborted) {
            lFormPopup.hidePop();
            return { 'ok': false, 'code': 'user-aborted', 'message': 'Automation session was aborted by user' };
        }
    }

    // --- 3. 移动虚拟指针至目标菜单项；若该项或触发器标有 ai-danger，先红框高亮并人工确认 ---
    const isDanger = target.danger || node.danger;
    ensureInView(target.element);
    if (visual.showPointer) {
        const itemRect = getElementRect(target.element);
        lOverlay.setHighlight(itemRect, isDanger);
        lOverlay.setCursorLabel(`${actText} · ${target.label}`);
        await lOverlay.moveCursor(
            itemRect.x + itemRect.width / 2,
            itemRect.y + itemRect.height / 2,
            visual.duration,
            signal
        );
        if (signal?.aborted) {
            lFormPopup.hidePop();
            return { 'ok': false, 'code': 'user-aborted', 'message': 'Automation session was aborted by user' };
        }
    }

    let confirmed = false;
    if (isDanger) {
        const dangerNode: ISnapshotNode = {
            ...node,
            'control': 'menulist-item',
            'name': `${node.name} / ${target.label}`,
            'label': target.fullPath,
            'danger': true,
            ...(target.dangerMessage || node.dangerMessage
                ? { 'dangerMessage': target.dangerMessage || node.dangerMessage }
                : {}),
        };
        const approved = await requestDangerConfirm({
            'sysId': hooks.sysId,
            'taskId': visual.taskId,
            'formId': visual.formId,
            'node': dangerNode,
            'visualEl': target.element,
            'action': 'click',
            'actText': actText,
            'reason': options.reason,
            'value': target.value,
            'signal': signal,
            'pauseIdle': hooks.pauseIdle,
            'touchActivity': hooks.touchActivity,
            'confirmDanger': hooks.confirmDanger,
        });
        if (!approved) {
            lFormPopup.hidePop();
            return {
                'ok': false,
                'code': signal?.aborted ? 'user-aborted' : 'user-cancelled',
                'message': `High-risk action "${actText}" on "${dangerNode.name}" was cancelled by user`,
            };
        }
        confirmed = true;
    }

    if (visual.showPointer) {
        lOverlay.pulseClick(isDanger);
    }
    const clickTarget = (target.element.firstElementChild as HTMLElement | null) ?? target.element;
    triggerElementClick(clickTarget);
    return {
        'ok': true,
        'value': target.value,
        'label': target.fullPath,
        'confirmed': confirmed,
    };
}

/**
 * --- 解析日期字符串或时间戳为毫秒时间戳（无显式时区时按控件时区 tzHours 折算） ---
 * @param raw 原始字符串或数字
 * @param tzHours 控件时区偏移（小时）
 * @param endOfDay 仅传日期（无时分秒）时是否归一到当日 23:59:59.999
 * @returns 毫秒时间戳，无法解析时返回 null
 */
function parseDateValue(raw: string | number, tzHours: number, endOfDay = false): number | null {
    if (typeof raw === 'number' && Number.isFinite(raw)) {
        return raw < 1e11 ? Math.trunc(raw * 1000) : Math.trunc(raw);
    }
    const text = String(raw).trim();
    if (!text) {
        return null;
    }
    if (/^-?\d+$/.test(text)) {
        const n = Number(text);
        if (!Number.isFinite(n)) {
            return null;
        }
        return Math.abs(n) < 1e11 ? Math.trunc(n * 1000) : Math.trunc(n);
    }
    // --- 年月 YYYY-MM ---
    const ym = /^(\d{4})-(\d{1,2})$/.exec(text);
    if (ym) {
        const y = Number(ym[1]);
        const m = Number(ym[2]);
        const utcMs = endOfDay
            ? Date.UTC(y, m, 0, 23, 59, 59, 999)
            : Date.UTC(y, m - 1, 1, 0, 0, 0, 0);
        return utcMs - tzHours * 3_600_000;
    }
    // --- 纯日期 YYYY-MM-DD ---
    const ymd = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(text);
    if (ymd) {
        const y = Number(ymd[1]);
        const m = Number(ymd[2]);
        const d = Number(ymd[3]);
        const utcMs = endOfDay
            ? Date.UTC(y, m - 1, d, 23, 59, 59, 999)
            : Date.UTC(y, m - 1, d, 0, 0, 0, 0);
        return utcMs - tzHours * 3_600_000;
    }
    // --- 无时区后缀的日期时间 YYYY-MM-DD HH:mm[:ss] ---
    const ymdHms = /^(\d{4})-(\d{1,2})-(\d{1,2})[ T](\d{1,2}):(\d{1,2})(?::(\d{1,2}))?$/.exec(text);
    if (ymdHms) {
        const utcMs = Date.UTC(
            Number(ymdHms[1]),
            Number(ymdHms[2]) - 1,
            Number(ymdHms[3]),
            Number(ymdHms[4]),
            Number(ymdHms[5]),
            Number(ymdHms[6] ?? 0),
            0
        );
        return utcMs - tzHours * 3_600_000;
    }
    const parsed = Date.parse(text);
    return Number.isFinite(parsed) ? parsed : null;
}

/**
 * --- 对 Slider 滑块执行数值设置（校验边界并按 step 对齐） ---
 * @param el 滑块根元素
 * @param ctrl 滑块控件实例
 * @param options 动作选项
 * @returns 错误消息或空串
 */
function performSliderInput(
    el: HTMLElement,
    ctrl: Record<string, unknown> | null,
    options: IActOptions
): string {
    const raw = Number(options.value);
    if (!Number.isFinite(raw)) {
        return 'Slider value must be a finite number';
    }
    const props = (ctrl?.['props'] as Record<string, unknown> | undefined) ?? {};
    const min = Number(ctrl?.['minComp'] ?? props['min'] ?? 0);
    const max = Number(ctrl?.['maxComp'] ?? props['max'] ?? 100);
    const step = Number(ctrl?.['stepComp'] ?? props['step'] ?? 1);
    const clamped = Math.min(max, Math.max(min, raw));
    const stepped = step > 0 ? min + Math.round((clamped - min) / step) * step : clamped;
    const finalVal = Math.min(max, Math.max(min, Number(stepped.toPrecision(12))));
    const rangeInput = el.querySelector<HTMLInputElement>('input[type="range"]');
    if (rangeInput) {
        rangeInput.value = String(finalVal);
    }
    if (ctrl && typeof ctrl['emit'] === 'function') {
        const emit = ctrl['emit'] as (e: string, v?: unknown) => void;
        emit('update:modelValue', finalVal);
        emit('input', finalVal);
        emit('change', finalVal);
    }
    return '';
}

/**
 * --- 对 Date 控件执行日期/时间设置或清空 ---
 * @param ctrl Date 控件实例
 * @param options 动作选项
 * @returns 错误消息或空串
 */
function performDateInput(ctrl: Record<string, unknown> | null, options: IActOptions): string {
    if (!ctrl) {
        return 'Date control instance is not available';
    }
    const emit = typeof ctrl['emit'] === 'function'
        ? (ev: string, val?: unknown): void => {
            (ctrl['emit'] as (e: string, v?: unknown) => void)(ev, val);
        }
        : (): void => {};
    if (options.clear || options.value === '') {
        if (typeof ctrl['clear'] === 'function') {
            (ctrl['clear'] as () => void)();
        }
        else {
            const before = ctrl['timestamp'];
            ctrl['timestamp'] = undefined;
            emit('update:modelValue', undefined);
            emit('changed', { 'detail': { 'before': before, 'value': undefined } });
        }
        return '';
    }
    if (typeof options.value !== 'string' && typeof options.value !== 'number') {
        return 'Date value must be a date string or timestamp';
    }
    const tzHours = Number.isFinite(Number(ctrl['tzData'])) ? Number(ctrl['tzData']) : 0;
    const ts = parseDateValue(options.value, tzHours, false);
    if (ts === null) {
        return `Invalid date value "${String(options.value)}"`;
    }
    const before = ctrl['timestamp'];
    ctrl['timestamp'] = ts;
    const wall = new Date(ts + tzHours * 3_600_000);
    ctrl['dateObj'] = wall;
    ctrl['dateStr'] = `${wall.getUTCFullYear()}-${String(wall.getUTCMonth() + 1).padStart(2, '0')}-${String(wall.getUTCDate()).padStart(2, '0')}`;
    ctrl['timeStr'] = `${String(wall.getUTCHours()).padStart(2, '0')}:${String(wall.getUTCMinutes()).padStart(2, '0')}:${String(wall.getUTCSeconds()).padStart(2, '0')}`;
    emit('update:modelValue', ts);
    emit('changed', { 'detail': { 'before': before, 'value': ts } });
    return '';
}

/** --- DateRange 内置快捷项白名单 --- */
const DATERANGE_SHORTCUTS = new Set([
    'today', 'last3days', 'last7days', 'thismonth', 'last1month', 'last3months', 'last6months',
]);

/**
 * --- 对 DateRange 控件执行快捷区间选择（支持展开面板并点击对应快捷按钮）、自定义起止范围设置或清空 ---
 * @param ctrl DateRange 控件实例
 * @param options 动作选项
 * @param visual 虚拟指针动画配置
 * @param signal 取消信号
 * @returns 错误消息或空串
 */
async function performDateRangeSelect(
    ctrl: Record<string, unknown> | null,
    options: IActOptions,
    visual: { 'showPointer': boolean; 'duration': number; 'taskId': string; },
    signal?: AbortSignal
): Promise<string> {
    if (!ctrl) {
        return 'DateRange control instance is not available';
    }
    const commit = (range: number[]): void => {
        if (typeof ctrl['commitRange'] === 'function') {
            (ctrl['commitRange'] as (v: number[]) => void)(range);
        }
        else if (typeof ctrl['emit'] === 'function') {
            ctrl['value'] = range;
            const emit = ctrl['emit'] as (e: string, v?: unknown) => void;
            emit('update:modelValue', [...range]);
            emit('changed');
        }
    };
    if (options.clear) {
        commit([]);
        return '';
    }
    const rawStr = typeof options.value === 'string'
        ? options.value.trim()
        : (typeof options.label === 'string' ? options.label.trim() : '');
    const shortcutKey = rawStr.toLowerCase();
    if (shortcutKey && DATERANGE_SHORTCUTS.has(shortcutKey)) {
        if (typeof ctrl['selectShortcut'] !== 'function') {
            return 'DateRange shortcut handler is unavailable';
        }
        const drRefs = ctrl['refs'] as Record<string, unknown> | undefined;
        const firstEl = drRefs?.['first'] instanceof HTMLElement ? drRefs['first'] : undefined;
        const canAnimatePop = visual.showPointer && typeof ctrl['click'] === 'function';
        let popOpened = false;
        try {
            if (canAnimatePop) {
                if (firstEl?.dataset.cgPopOpen === undefined) {
                    await (ctrl['click'] as (type: 'first') => Promise<void>)('first');
                    popOpened = true;
                }
                await sleepAbortable(visual.duration > 0 ? 200 : 30, signal);
                if (signal?.aborted) {
                    return 'Action was cancelled';
                }
                const firstPop = drRefs?.['firstpop'] instanceof HTMLElement ? drRefs['firstpop'] : null;
                const shortcuts = Array.isArray(ctrl['shortcuts'])
                    ? ctrl['shortcuts'] as Array<{ 'id'?: string; }>
                    : [];
                const idx = shortcuts.findIndex(item => item.id === shortcutKey);
                const container = firstPop?.querySelector<HTMLElement>('[class$="_shortcuts"], .shortcuts');
                const btnEl = idx >= 0 && container?.children[idx] instanceof HTMLElement
                    ? container.children[idx]
                    : null;
                if (btnEl) {
                    ensureInView(btnEl);
                    const bRect = getElementRect(btnEl);
                    if (bRect.width > 0 && bRect.height > 0) {
                        const btnLabel = btnEl.textContent?.trim() ?? shortcutKey;
                        lOverlay.setHighlight(bRect, false);
                        lOverlay.setCursorLabel(`${actionDisplayName('select', visual.taskId)} · ${btnLabel}`);
                        await lOverlay.moveCursor(
                            bRect.x + bRect.width / 2,
                            bRect.y + bRect.height / 2,
                            Math.max(160, Math.round(visual.duration * 0.7)),
                            signal
                        );
                        if (signal?.aborted) {
                            return 'Action was cancelled';
                        }
                        lOverlay.pulseClick(false);
                        await sleepAbortable(visual.duration > 0 ? 100 : 0, signal);
                    }
                }
            }
            if (signal?.aborted) {
                return 'Action was cancelled';
            }
            (ctrl['selectShortcut'] as (id: string) => void)(shortcutKey);
            return '';
        }
        finally {
            if (popOpened && firstEl?.dataset.cgPopOpen !== undefined) {
                lFormPopup.hidePop(firstEl);
            }
        }
    }
    const tzHours = Number.isFinite(Number(ctrl['tzData'])) ? Number(ctrl['tzData']) : 0;
    let parts: Array<string | number> = [];
    if (Array.isArray(options.value) && options.value.length === 2) {
        parts = options.value;
    }
    else if (rawStr) {
        const split = rawStr.split(/\s*(?:~|to|,)\s*/i).filter(Boolean);
        if (split.length === 2) {
            parts = split;
        }
    }
    if (parts.length !== 2) {
        return 'DateRange requires a shortcut (e.g. "last7days") or two dates (e.g. "2026-12-01 ~ 2026-12-26")';
    }
    const startTs = parseDateValue(parts[0], tzHours, false);
    const endTs = parseDateValue(parts[1], tzHours, true);
    if (startTs === null || endTs === null || startTs > endTs) {
        return `Invalid date range "${rawStr || parts.join(' ~ ')}"`;
    }
    commit([startTs, endTs]);
    return '';
}

/**
 * --- 对 Page 分页控件执行翻页或每页条数切换 ---
 * @param ctrl Page 控件实例
 * @param options 动作选项
 * @returns 错误消息或空串
 */
function performPageSelect(ctrl: Record<string, unknown> | null, options: IActOptions): string {
    if (!ctrl) {
        return 'Page control instance is not available';
    }
    const raw = (options.value !== undefined ? String(options.value) : (options.label ?? '')).trim();
    if (!raw) {
        return 'Page action requires a page number, "next", "prev", "first", "last", or "count:<N>"';
    }
    const lower = raw.toLowerCase();
    if (lower.startsWith('count:')) {
        const nextCount = Number(lower.slice(6).trim());
        if (!Number.isInteger(nextCount) || nextCount <= 0) {
            return `Invalid page size "${raw}"`;
        }
        const countSel = Array.isArray(ctrl['countSelect']) ? ctrl['countSelect'] as string[] : [];
        countSel[0] = String(nextCount);
        ctrl['countSelect'] = countSel;
        if (typeof ctrl['changed'] === 'function') {
            (ctrl['changed'] as () => void)();
        }
        else if (typeof ctrl['emit'] === 'function') {
            const emit = ctrl['emit'] as (e: string, v?: unknown) => void;
            emit('update:count', nextCount);
            emit('countchanged', nextCount);
        }
        return '';
    }
    const curPage = Number(ctrl['page'] ?? 1);
    const maxPage = Math.max(1, Number(ctrl['maxPage'] ?? 1));
    let nextPage = curPage;
    if (lower === 'next') {
        nextPage = Math.min(maxPage, curPage + 1);
    }
    else if (lower === 'prev' || lower === 'previous') {
        nextPage = Math.max(1, curPage - 1);
    }
    else if (lower === 'first') {
        nextPage = 1;
    }
    else if (lower === 'last') {
        nextPage = maxPage;
    }
    else {
        const parsed = Number(raw);
        if (!Number.isInteger(parsed) || parsed < 1 || parsed > maxPage) {
            return `Page "${raw}" is out of range (1..${maxPage})`;
        }
        nextPage = parsed;
    }
    if (nextPage !== curPage) {
        ctrl['page'] = nextPage;
        if (typeof ctrl['emit'] === 'function') {
            const emit = ctrl['emit'] as (e: string, v?: unknown) => void;
            emit('update:modelValue', nextPage);
            emit('change', nextPage);
        }
        if (typeof ctrl['refresh'] === 'function') {
            (ctrl['refresh'] as () => void)();
        }
    }
    return '';
}

/**
 * --- 对 Colorist 取色器执行颜色设置 ---
 * @param ctrl Colorist 控件实例
 * @param options 动作选项
 * @returns 错误消息或空串
 */
function performColoristInput(ctrl: Record<string, unknown> | null, options: IActOptions): string {
    const val = typeof options.value === 'string' ? options.value.trim() : '';
    if (!val) {
        return 'Color value is required';
    }
    if (!ctrl) {
        return 'Colorist control instance is not available';
    }
    ctrl['color'] = val;
    const pc = ctrl['paletteChanged'] as { 'detail'?: Record<string, unknown>; } | undefined;
    if (pc?.detail) {
        pc.detail['value'] = val;
    }
    if (typeof ctrl['ok'] === 'function') {
        (ctrl['ok'] as () => void)();
    }
    else if (typeof ctrl['emit'] === 'function') {
        ctrl['value'] = val;
        const emit = ctrl['emit'] as (e: string, v?: unknown) => void;
        emit('update:modelValue', val);
        emit('changed', { 'detail': { 'value': val } });
    }
    return '';
}

/**
 * --- 对 MDEditor 执行 Markdown 文本写入 ---
 * @param ctrl MDEditor 控件实例
 * @param text 目标 Markdown 正文
 * @returns 错误消息或空串
 */
function performMdeditorInput(ctrl: Record<string, unknown> | null, text: string): string {
    if (!ctrl) {
        return 'MDEditor control instance is not available';
    }
    const access = ctrl['access'] as { 'instance'?: { 'setValue'?: (v: string) => void; }; } | undefined;
    if (typeof access?.instance?.setValue === 'function') {
        access.instance.setValue(text);
    }
    if (typeof ctrl['emit'] === 'function') {
        (ctrl['emit'] as (e: string, v?: unknown) => void)('update:modelValue', text);
    }
    return '';
}

/**
 * --- 对 LevelSelect 级联选择器执行层级值选择（支持逐层展开、滚动与指针点击）或清空 ---
 * @param ctrl LevelSelect 控件实例
 * @param options 动作选项
 * @param visual 虚拟指针动画配置
 * @param signal 取消信号
 * @returns 错误消息或空串
 */
async function performLevelSelect(
    ctrl: Record<string, unknown> | null,
    options: IActOptions,
    visual: { 'showPointer': boolean; 'duration': number; 'taskId': string; },
    signal?: AbortSignal
): Promise<string> {
    if (!ctrl || typeof ctrl['selectLevelValue'] !== 'function') {
        return 'LevelSelect control instance is not available';
    }
    if (options.clear) {
        await (ctrl['selectLevelValue'] as (list: string[]) => Promise<void>)([]);
        return '';
    }
    let path: string[] = [];
    if (Array.isArray(options.value)) {
        path = options.value.map(v => String(v).trim()).filter(Boolean);
    }
    else if (typeof options.value === 'string' && options.value.trim()) {
        path = options.value.split(/\s*(?:\/|,|>)\s*/).map(v => v.trim()).filter(Boolean);
    }
    if (!path.length) {
        return 'LevelSelect requires a path array or slash-separated values (e.g. "cn/bj")';
    }

    const refs = ctrl['refs'] as Record<string, Record<string, unknown> | undefined> | undefined;
    const gs = refs?.['gs'];
    const list = refs?.['list'];
    if (!visual.showPointer || typeof gs?.['showPop'] !== 'function' ||
        typeof ctrl['listItemClicked'] !== 'function' || !list) {
        await (ctrl['selectLevelValue'] as (list: string[]) => Promise<void>)(path);
        return '';
    }

    const closePop = (): void => {
        if (typeof gs['hidePop'] === 'function') {
            (gs['hidePop'] as () => void)();
        }
    };

    try {
        // --- 若当前不在顶层，先复位到顶层再逐级点选 ---
        if (Number(ctrl['level'] ?? 0) > 0) {
            await (ctrl['selectLevelValue'] as (list: string[]) => Promise<void>)([]);
        }
        (gs['showPop'] as () => void)();
        await sleepAbortable(visual.duration > 0 ? 180 : 30, signal);

        const listRefs = list['refs'] as Record<string, Record<string, unknown> | undefined> | undefined;
        const gl = listRefs?.['gl'] ?? null;
        const actText = actionDisplayName('select', visual.taskId);
        const moveDur = Math.max(160, Math.round(visual.duration * 0.7));

        for (let segIdx = 0; segIdx < path.length; ++segIdx) {
            const seg = path[segIdx];
            if (signal?.aborted) {
                return 'Action was cancelled';
            }
            // --- 等待异步层级加载完成并同步列表项 ---
            const preDeadline = Date.now() + 5000;
            while (Boolean(ctrl['loading']) && Date.now() < preDeadline && !signal?.aborted) {
                await sleepAbortable(60, signal);
            }
            const rawList = Array.isArray(list['dataGl']) && list['dataGl'].length
                ? list['dataGl']
                : (Array.isArray(ctrl['nowlist']) ? ctrl['nowlist'] : []);
            const dataGl = rawList as Array<{ 'value'?: string | number; 'label'?: string | number; }>;
            const lower = seg.toLowerCase();
            let rowIndex = dataGl.findIndex(r => {
                const v = String(r.value ?? '');
                const l = String(r.label ?? '');
                return v === seg || l === seg || v.toLowerCase() === lower || l.toLowerCase() === lower;
            });
            if (rowIndex < 0) {
                // --- 兼容简称匹配（如 "四川" 匹配 "四川省"、"成都" 匹配 "成都市"） ---
                rowIndex = dataGl.findIndex(r => {
                    const l = String(r.label ?? '').toLowerCase();
                    return l.length > 0 && (l.startsWith(lower) || lower.startsWith(l));
                });
            }
            if (rowIndex < 0) {
                const sample = dataGl.slice(0, 8).map(r => String(r.label ?? r.value ?? '')).filter(Boolean).join(', ');
                return sample
                    ? `LevelSelect option "${seg}" was not found at level ${segIdx} (e.g. ${sample})`
                    : `LevelSelect option "${seg}" was not found at level ${segIdx}`;
            }
            const matchedVal = String(dataGl[rowIndex].value ?? seg);
            const matchedLab = String(dataGl[rowIndex].label ?? matchedVal);
            if (gl) {
                await scrollGreatlistToRow(gl, rowIndex, visual.duration, signal);
                if (signal?.aborted) {
                    return 'Action was cancelled';
                }
                const itemEl = findGreatlistRowElement(gl, rowIndex);
                if (itemEl) {
                    const itemRect = getElementRect(itemEl);
                    if (itemRect.width > 0 && itemRect.height > 0) {
                        lOverlay.setHighlight(itemRect, false);
                        lOverlay.setCursorLabel(`${actText} · ${matchedLab}`);
                        await lOverlay.moveCursor(
                            itemRect.x + itemRect.width / 2,
                            itemRect.y + itemRect.height / 2,
                            moveDur,
                            signal
                        );
                        if (signal?.aborted) {
                            return 'Action was cancelled';
                        }
                        lOverlay.pulseClick(false);
                    }
                }
            }
            // --- levelselect.listItemClicked() 从 listValue / listLabel 读取当前选中项 ---
            ctrl['listValue'] = [matchedVal];
            ctrl['listLabel'] = [matchedLab];
            await (ctrl['listItemClicked'] as () => Promise<void>)();
            const deadline = Date.now() + 5000;
            while (Boolean(ctrl['loading']) && Date.now() < deadline && !signal?.aborted) {
                await sleepAbortable(60, signal);
            }
            await sleepAbortable(visual.duration > 0 ? 150 : 30, signal);
        }

        return signal?.aborted ? 'Action was cancelled' : '';
    }
    finally {
        closePop();
    }
}

/**
 * --- 执行 <list> 控件的选择/勾选（支持普通列表、multi 多选、tree 树形与 check 勾选模式） ---
 * @param ctrl list 控件实例
 * @param options 动作配置
 * @param visual 可视化指针配置
 * @param signal 可选取消信号
 * @returns 错误文案；空串表示成功
 */
async function performListSelect(
    ctrl: Record<string, unknown> | null,
    options: IActOptions,
    visual: { 'showPointer': boolean; 'duration': number; 'taskId': string; },
    signal?: AbortSignal
): Promise<string> {
    if (!ctrl) {
        return 'List control instance is not available';
    }
    const emit = typeof ctrl['emit'] === 'function'
        ? (ev: string, val?: unknown): void => {
            (ctrl['emit'] as (e: string, v?: unknown) => void)(ev, val);
        }
        : (): void => {};
    const propBool = typeof ctrl['propBoolean'] === 'function'
        ? (k: string): boolean => (ctrl['propBoolean'] as (key: string) => boolean)(k)
        : (k: string): boolean => {
            const p = (ctrl['props'] as Record<string, unknown> | undefined)?.[k];
            return p === true || p === 'true' || p === '';
        };

    const isCheck = propBool('check');
    const isMulti = isCheck || propBool('multi');
    const isTree = propBool('tree');

    if (options.clear && options.value === undefined && options.label === undefined) {
        ctrl['values'] = [];
        emit('update:modelValue', []);
        emit('label', []);
        emit('item', []);
        emit('changed', { 'detail': { 'value': [] } });
        return '';
    }

    interface IListNodeMeta {
        'value': string;
        'label': string;
        'fullLabel': string;
        'disabled': boolean;
        'raw': Record<string, unknown>;
        'parents': Array<Record<string, unknown>>;
        'leafValues': string[];
    }
    const allNodes: IListNodeMeta[] = [];
    const walk = (nodes: unknown[], prefix: string, parents: Array<Record<string, unknown>>): string[] => {
        const leaves: string[] = [];
        for (const entry of nodes) {
            if (!entry || typeof entry !== 'object') {
                continue;
            }
            const item = entry as Record<string, unknown>;
            const rawVal = item['value'];
            const val = typeof rawVal === 'string' || typeof rawVal === 'number' || typeof rawVal === 'boolean'
                ? String(rawVal)
                : '';
            const rawLab = item['label'];
            const lab = (typeof rawLab === 'string' || typeof rawLab === 'number' || typeof rawLab === 'boolean'
                ? String(rawLab)
                : val).trim() || val;
            const fullLab = prefix ? `${prefix} / ${lab}` : lab;
            const disabled = item['disabled'] === true || item['unavailable'] === true;
            const fmt = item['format'] as Record<string, unknown> | undefined;
            const children = Array.isArray(fmt?.['children'])
                ? fmt['children'] as unknown[]
                : (Array.isArray(item['children']) ? item['children'] as unknown[] : []);
            const childLeaves = isTree && children.length
                ? walk(children, fullLab, [...parents, item])
                : [];
            const nodeLeaves = children.length ? childLeaves : (val && !disabled ? [val] : []);
            if (val) {
                allNodes.push({
                    'value': val,
                    'label': lab,
                    'fullLabel': fullLab,
                    'disabled': disabled,
                    'raw': item,
                    'parents': parents,
                    'leafValues': nodeLeaves,
                });
            }
            leaves.push(...nodeLeaves);
        }
        return leaves;
    };
    const srcNodes = Array.isArray(ctrl['dataFormat'])
        ? ctrl['dataFormat'] as unknown[]
        : (Array.isArray(ctrl['dataGl']) ? ctrl['dataGl'] as unknown[] : []);
    walk(srcNodes, '', []);

    const wantedTokens: string[] = [];
    if (Array.isArray(options.value)) {
        for (const v of options.value) {
            const s = String(v).trim();
            if (s) {
                wantedTokens.push(s);
            }
        }
    }
    else if (typeof options.value === 'string' && options.value.trim()) {
        for (const part of options.value.split(/\s*[,|]\s*/)) {
            if (part.trim()) {
                wantedTokens.push(part.trim());
            }
        }
    }
    else if (typeof options.label === 'string' && options.label.trim()) {
        for (const part of options.label.split(/\s*[,|]\s*/)) {
            if (part.trim()) {
                wantedTokens.push(part.trim());
            }
        }
    }

    if (!wantedTokens.length) {
        return 'No list item value or label provided';
    }

    const matchNode = (token: string): IListNodeMeta | undefined => {
        const lower = token.toLowerCase();
        return allNodes.find(n => n.value === token)
            ?? allNodes.find(n => n.fullLabel === token || n.label === token)
            ?? allNodes.find(n => (
                n.value.toLowerCase() === lower
                || n.fullLabel.toLowerCase() === lower
                || n.label.toLowerCase() === lower
            ));
    };

    const nextValues: string[] = [];
    const matchedNodes: IListNodeMeta[] = [];
    for (const token of wantedTokens) {
        const hit = matchNode(token);
        if (!hit) {
            return `List option "${token}" was not found`;
        }
        if (hit.disabled) {
            return `List option "${token}" is disabled`;
        }
        matchedNodes.push(hit);
        const expandVals = isTree && isCheck && hit.leafValues.length ? hit.leafValues : [hit.value];
        for (const v of expandVals) {
            if (!nextValues.includes(v)) {
                nextValues.push(v);
            }
        }
    }

    const finalValues = isMulti ? nextValues : [nextValues[0]];
    const finalLabels = finalValues.map(v => allNodes.find(n => n.value === v)?.label ?? v);
    const finalItems = finalValues.map(v => allNodes.find(n => n.value === v)?.raw).filter(Boolean);

    // --- 展开命中项及其树父节点并滚动高亮首项，保持可视化动画反馈 ---
    const firstHit = matchedNodes[0];
    if (isTree) {
        for (const hit of matchedNodes) {
            for (const parent of hit.parents) {
                const fmt = parent['format'] as Record<string, unknown> | undefined;
                if (fmt?.['tree'] === 0) {
                    fmt['tree'] = 1;
                }
            }
            const selfFmt = hit.raw['format'] as Record<string, unknown> | undefined;
            if (selfFmt?.['tree'] === 0) {
                selfFmt['tree'] = 1;
            }
        }
    }
    const refs = ctrl['refs'] as Record<string, Record<string, unknown> | undefined> | undefined;
    const gl = refs?.['gl'] ?? null;
    if (visual.showPointer && gl && firstHit && !signal?.aborted) {
        const dataGl = Array.isArray(ctrl['dataGl']) ? ctrl['dataGl'] as Array<{ 'value'?: string; }> : [];
        const rowIndex = dataGl.findIndex(r => String(r?.value ?? '') === firstHit.value);
        if (rowIndex >= 0) {
            await scrollGreatlistToRow(gl, rowIndex, visual.duration, signal);
            if (signal?.aborted) {
                return 'Action was cancelled';
            }
            const rowEl = findGreatlistRowElement(gl, rowIndex);
            if (rowEl) {
                const rowRect = getElementRect(rowEl);
                if (rowRect.width > 0 && rowRect.height > 0) {
                    const actText = actionDisplayName('select', visual.taskId);
                    lOverlay.setHighlight(rowRect, false);
                    lOverlay.setCursorLabel(`${actText} · ${firstHit.label}`);
                    await lOverlay.moveCursor(
                        rowRect.x + rowRect.width / 2,
                        rowRect.y + rowRect.height / 2,
                        Math.max(160, Math.round(visual.duration * 0.7)),
                        signal
                    );
                    if (signal?.aborted) {
                        return 'Action was cancelled';
                    }
                    lOverlay.pulseClick(false);
                }
            }
        }
    }

    ctrl['values'] = [...finalValues];
    emit('update:modelValue', [...finalValues]);
    emit('label', finalLabels);
    emit('item', finalItems);
    emit('changed', { 'detail': { 'value': [...finalValues] } });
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

/** --- 判断目标窗体当前是否处于全局 loading 遮罩态 --- */
export function isFormLoading(target: TTarget): boolean {
    const resolved = resolveForm(target);
    if (!resolved) {
        return false;
    }
    if (resolved.vroot['loading'] === true) {
        return true;
    }
    return Boolean(resolved.rootEl.querySelector('.form_loading.form_show'));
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
        if (signal?.aborted) {
            return false;
        }
        if (Date.now() >= deadline) {
            return false;
        }
        touchActivity?.();
        await sleepAbortable(80, signal);
    }
    // --- loading 结束后留出短暂渲染帧，让控件的 :disabled="loading" 绑定完成更新 ---
    await sleepAbortable(60, signal);
    return !signal?.aborted;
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

    if (options.action !== 'read' && isFormLoading(target)) {
        await waitForFormIdle(target, 5000, signal, hooks.touchActivity);
        if (signal?.aborted) {
            return lCommand.failure('user-aborted', 'Automation session was aborted by user');
        }
    }

    let boundRes = resolveBinding(target, options.ref, options.name);
    if (!boundRes.ok) {
        return boundRes;
    }
    let binding = boundRes.data;
    let action = inferAction(binding.node.control, options);

    // --- 兼容局部异步加载导致控件短暂 disabled（未开启整窗 loading 遮罩）：给予 1.5s 宽限等待 ---
    if (action !== 'read' && binding.node.disabled) {
        const disabledDeadline = Date.now() + 1500;
        while (binding.node.disabled && Date.now() < disabledDeadline) {
            if (signal?.aborted) {
                return lCommand.failure('user-aborted', 'Automation session was aborted by user');
            }
            hooks.touchActivity?.();
            await sleepAbortable(80, signal);
            if (signal?.aborted) {
                return lCommand.failure('user-aborted', 'Automation session was aborted by user');
            }
            boundRes = resolveBinding(target, options.ref, options.name);
            if (!boundRes.ok) {
                return boundRes;
            }
            binding = boundRes.data;
            action = inferAction(binding.node.control, options);
        }
    }

    const { element, control, node, resolved } = binding;

    if (action !== 'read' && node.disabled) {
        return lCommand.failure('disabled', `Control "${node.name}" is disabled`);
    }
    if ((action === 'input' || action === 'select' || action === 'toggle') && node.readonly) {
        return lCommand.failure('readonly', `Control "${node.name}" is read-only`);
    }

    hooks.touchActivity?.();
    const controlRec = control as unknown as Record<string, unknown> | null;
    const visualEl = node.control === 'nav-item'
        ? ((element.firstElementChild as HTMLElement | null) ?? element)
        : (node.control === 'tab' && action === 'select'
            ? (resolveTabHeaderElement(element, controlRec, options) ?? element)
            : element);
    const isNavSelect = node.control === 'nav' && action === 'select';
    const isPopupMenuSelect = (
        node.control === 'link' ||
        node.control === 'button' ||
        node.control === 'menu-item' ||
        node.control === 'menu'
    ) && action === 'select';
    const handledExternally = isNavSelect || isPopupMenuSelect;
    if (!handledExternally) {
        ensureInView(visualEl);
    }

    const rect = getElementRect(visualEl);
    const showPointer = options.showPointer !== false;
    const duration = typeof options.duration === 'number' ? Math.max(0, options.duration) : 420;
    const actText = actionDisplayName(action, resolved.taskId);

    if (showPointer && !handledExternally) {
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

    // --- 高危硬拦截：弹出菜单项的高危确认延后至打开菜单并高亮具体菜单项时执行 ---
    let confirmed = false;
    if (node.danger && action !== 'read' && !isPopupMenuSelect) {
        const approved = await requestDangerConfirm({
            'sysId': hooks.sysId,
            'taskId': resolved.taskId,
            'formId': resolved.formId,
            'node': node,
            'visualEl': visualEl,
            'action': action,
            'actText': actText,
            'reason': options.reason,
            'value': options.value,
            'signal': signal,
            'pauseIdle': hooks.pauseIdle,
            'touchActivity': hooks.touchActivity,
            'confirmDanger': hooks.confirmDanger,
        });
        if (!approved) {
            return lCommand.failure(
                signal?.aborted ? 'user-aborted' : 'user-cancelled',
                `High-risk action "${actText}" on "${node.name}" was cancelled by user`
            );
        }
        confirmed = true;
    }

    if (showPointer && action !== 'read' && !handledExternally) {
        lOverlay.pulseClick(node.danger);
    }

    const rec = control as unknown as Record<string, unknown> | null;
    const startNoticeSeq = lFormState.getFormNoticeSeq();
    let errMsg = '';
    let popupResult: { 'value': string; 'label': string; } | null = null;

    switch (action) {
        case 'read': {
            break;
        }
        case 'click': {
            if ((node.control === 'switch' || node.control === 'check' || node.control === 'radio' ||
                node.control === 'nav-item') && typeof rec?.['click'] === 'function') {
                await (rec['click'] as () => void | Promise<void>)();
            }
            else if (node.control === 'menulist-item') {
                const clickTarget = (element.firstElementChild as HTMLElement | null) ?? element;
                triggerElementClick(clickTarget);
            }
            else {
                triggerElementClick(visualEl);
            }
            break;
        }
        case 'input': {
            const text = options.value === undefined ? '' : String(options.value);
            if (node.control === 'slider') {
                errMsg = performSliderInput(element, rec, options);
            }
            else if (node.control === 'date') {
                errMsg = performDateInput(rec, options);
            }
            else if (node.control === 'colorist') {
                errMsg = performColoristInput(rec, options);
            }
            else if (node.control === 'mdeditor') {
                errMsg = performMdeditorInput(rec, text);
            }
            else {
                errMsg = await performTextInput(element, rec, text, showPointer && duration > 0, signal);
                if (!errMsg && node.control === 'number') {
                    if (typeof rec?.['checkNumber'] === 'function') {
                        (rec['checkNumber'] as () => void)();
                    }
                    element.querySelector<HTMLInputElement>('input')?.blur();
                }
            }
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
            else if (node.control === 'daterange') {
                errMsg = await performDateRangeSelect(rec, options, {
                    'showPointer': showPointer,
                    'duration': duration,
                    'taskId': resolved.taskId,
                }, signal);
            }
            else if (node.control === 'page') {
                errMsg = performPageSelect(rec, options);
            }
            else if (node.control === 'levelselect') {
                errMsg = await performLevelSelect(rec, options, {
                    'showPointer': showPointer,
                    'duration': duration,
                    'taskId': resolved.taskId,
                }, signal);
            }
            else if (node.control === 'list') {
                errMsg = await performListSelect(rec, options, {
                    'showPointer': showPointer,
                    'duration': duration,
                    'taskId': resolved.taskId,
                }, signal);
            }
            else if (isPopupMenuSelect) {
                const res = await performPopupMenuSelect(element, rec, node, options, {
                    'showPointer': showPointer,
                    'duration': duration,
                    'taskId': resolved.taskId,
                    'formId': resolved.formId,
                }, hooks, signal);
                if (!res.ok) {
                    return lCommand.failure(res.code, res.message);
                }
                confirmed = res.confirmed;
                popupResult = { 'value': res.value, 'label': res.label };
            }
            else {
                errMsg = await performSelect(rec, options, {
                    'showPointer': showPointer,
                    'duration': duration,
                    'taskId': resolved.taskId,
                }, signal);
            }
            break;
        }
        case 'toggle': {
            const curChecked = Boolean(node.checked);
            const wanted = typeof options.value === 'boolean' ? options.value : !curChecked;
            if (wanted !== curChecked) {
                if (node.control === 'accordion-item' && typeof rec?.['toggle'] === 'function') {
                    (rec['toggle'] as () => void)();
                }
                else if (typeof rec?.['click'] === 'function') {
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

    // --- 留出短暂渲染帧以同步 Vue 响应状态；若动作触发了窗体 loading（如异步提交），等待其完成以捕获后端报错 ---
    await sleepAbortable(showPointer && duration > 0 ? 120 : 0, signal);
    if (action !== 'read' && isFormLoading(target)) {
        await waitForFormIdle(target, 5000, signal, hooks.touchActivity);
        if (signal?.aborted) {
            return lCommand.failure('user-aborted', 'Automation session was aborted by user');
        }
    }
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
    if (popupResult) {
        result.value = popupResult.value;
        result.label = popupResult.label;
    }
    else {
        if (updated.value !== undefined) {
            result.value = updated.value;
        }
        if (updated.checked !== undefined) {
            result.checked = updated.checked;
        }
        if (updated.label !== undefined) {
            result.label = updated.label;
        }
    }
    if (confirmed) {
        result.confirmed = true;
    }
    const newNotices = lFormState.getFormNoticesSince(startNoticeSeq, resolved.taskId).map(n => ({
        'kind': n.kind,
        ...(n.type ? { 'type': n.type } : {}),
        'message': n.message,
    }));
    if (newNotices.length) {
        result.notices = newNotices;
    }
    return { 'ok': true, 'data': result };
}
