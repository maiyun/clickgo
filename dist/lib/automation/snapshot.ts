import * as lCommand from '../command';
import * as lControl from '../control';
import * as lForm from '../form';
import * as lFormWindow from '../form/window';
import * as lFormSystem from '../form/system';
import * as lTask from '../task';
import type {
    IOptionSummary, IRect, ISnapshotNode, ISnapshotPanel, ISnapshotResult,
    TAutomationResult, TTarget,
} from './types';

/** --- 框架保留 UI 命令前缀，不纳入业务命令提示列表 --- */
export const UI_COMMAND_PREFIX = 'clickgo.ui.';

/** --- 单次快照中 Select/Tab 选项最大保留数量 --- */
const MAX_OPTIONS = 50;

/** --- 单次快照中 Nav 导航菜单最大保留数量 --- */
const MAX_NAV_OPTIONS = 100;

/** --- 导航树中的单个菜单节点元数据（同时覆盖叶子项与分组项） --- */
export interface INavEntry {
    'element': HTMLElement;
    'control': lControl.AbstractControl | null;
    'value': string;
    'label': string;
    'fullPath': string;
    'isGroup': boolean;
    'expanded': boolean;
    'leafCount': number;
    'visible': boolean;
    'ancestors': Array<{
        'element': HTMLElement;
        'control': lControl.AbstractControl | null;
    }>;
}

/** --- 快照中表格摘要最大读取行数 --- */
const MAX_TABLE_ROWS = 5;

/** --- 内部已解析的目标窗体上下文 --- */
export interface IResolvedForm {
    'taskId': string;
    'formId': string;
    'rootEl': HTMLElement;
    'vroot': Record<string, unknown>;
}

/** --- 快照缓存中的单个引用绑定 --- */
export interface IRefBinding {
    'element': HTMLElement;
    'control': lControl.AbstractControl | null;
    'node': ISnapshotNode;
    'rootEl': HTMLElement;
}

/** --- 按 formId 保存的最新快照引用表，用于确定性 ref 解析与陈旧检测 --- */
const snapshotCache = new Map<string, {
    'version': number;
    'refs': Map<string, IRefBinding>;
}>();

/** --- 安全将未知标量转为字符串，避免对象误 stringify 为 [object Object] --- */
function toScalarText(val: unknown, fallback = ''): string {
    if (typeof val === 'string') {
        return val;
    }
    if (typeof val === 'number' || typeof val === 'boolean') {
        return String(val);
    }
    return fallback;
}

/** --- 全局递增快照版本号 --- */
let globalVersion = 0;

/**
 * --- 将任意 ClickGo 目标（Form / Panel / Control / formId / taskId）解析为目标窗体上下文 ---
 * @param target 目标实例或标识
 * @returns 解析结果；目标已关闭或不存在时返回 null
 */
export function resolveForm(target: TTarget): IResolvedForm | null {
    let taskId = '';
    let formId = '';

    if (typeof target === 'string') {
        // --- 优先按 formId 纯映射查找，避免把 formId 误传给 lTask.getOrigin 触发 task.get retry 告警 ---
        const ownerTaskId = lForm.getTaskId(target);
        if (ownerTaskId) {
            taskId = ownerTaskId;
            formId = target;
        }
        else if (lTask.getList().some(item => item.id === target)) {
            const directTask = lTask.getOrigin(target);
            if (directTask && !directTask.ending) {
                taskId = target;
            }
        }
    }
    else if (target && typeof target === 'object') {
        taskId = target.taskId;
        if ('formId' in target && typeof target.formId === 'string') {
            formId = target.formId;
        }
    }

    if (!taskId) {
        return null;
    }
    const task = lTask.getOrigin(taskId);
    if (!task || task.ending) {
        return null;
    }

    if (!formId) {
        const focused = lForm.getFocus();
        if (focused && task.forms[focused] && !task.forms[focused].closed) {
            formId = focused;
        }
        else {
            let bestId = '';
            let bestZ = -Infinity;
            for (const fid in task.forms) {
                const item = task.forms[fid];
                if (!item || item.closed) {
                    continue;
                }
                const el = item.vapp?._container as HTMLElement | undefined;
                if (el?.style.display === 'none') {
                    continue;
                }
                const z = el ? (parseInt(el.style.zIndex, 10) || 0) : 0;
                if (z >= bestZ) {
                    bestZ = z;
                    bestId = fid;
                }
            }
            formId = bestId;
        }
    }

    if (!formId) {
        return null;
    }
    const formOrigin = task.forms[formId];
    if (!formOrigin || formOrigin.closed) {
        return null;
    }
    const rootEl = (formOrigin.vapp?._container ?? formOrigin.vroot?.$el) as HTMLElement | undefined;
    if (!rootEl) {
        return null;
    }
    return {
        'taskId': taskId,
        'formId': formId,
        'rootEl': rootEl,
        'vroot': formOrigin.vroot as unknown as Record<string, unknown>,
    };
}

/**
 * --- 读取控件上的语义属性值，同时兼容 ai-* 与 data-cg-ai-* 两种写法 ---
 * @param el 控件根元素
 * @param key 属性短名（如 name、desc、danger、readonly）
 * @returns 属性值或 null
 */
export function getSemanticAttr(el: HTMLElement, key: 'name' | 'desc' | 'danger' | 'readonly'): string | null {
    const direct = el.getAttribute(`ai-${key}`);
    if (direct !== null) {
        return direct;
    }
    return el.getAttribute(`data-cg-ai-${key}`);
}

/**
 * --- 判断布尔型语义属性是否开启（如 ai-danger、ai-danger="确认提示"、ai-danger="false"） ---
 * @param raw 属性原文
 * @returns 开启状态与附带文案
 */
export function parseBoolAttr(raw: string | null): { 'enabled': boolean; 'text': string; } {
    if (raw === null) {
        return { 'enabled': false, 'text': '' };
    }
    const trimmed = raw.trim();
    const lower = trimmed.toLowerCase();
    if (lower === 'false' || lower === '0' || lower === 'no') {
        return { 'enabled': false, 'text': '' };
    }
    if (trimmed === '' || lower === 'true' || lower === '1') {
        return { 'enabled': true, 'text': '' };
    }
    return { 'enabled': true, 'text': trimmed };
}

/**
 * --- 获取元素在视口中的矩形区域 ---
 * @param el 目标 DOM 元素
 * @returns 视口坐标矩形
 */
export function getElementRect(el: HTMLElement): IRect {
    const r = el.getBoundingClientRect();
    return {
        'x': Math.round(r.left),
        'y': Math.round(r.top),
        'width': Math.round(r.width),
        'height': Math.round(r.height),
    };
}

/**
 * --- 判断控件是否在窗体中可见，并自动过滤非活动缓存 Panel 与隐藏分支 ---
 * @param el 待检查元素
 * @param rootEl 所属窗体根节点
 * @param activePanelIds 当前窗体全部活动 Panel ID 集合
 * @param nodeVisibleCache 单次快照内复用的节点自身可见性缓存，避免重复调用 getComputedStyle
 * @returns 是否可见且可交互
 */
export function isElementVisible(
    el: HTMLElement,
    rootEl: HTMLElement,
    activePanelIds?: ReadonlySet<string>,
    nodeVisibleCache?: Map<HTMLElement, boolean>
): boolean {
    if (!el.isConnected) {
        return false;
    }
    let cur: HTMLElement | null = el;
    while (cur) {
        // --- 折叠态 nav-item 的子菜单区（非标题行本身）视为不可见 ---
        if (cur !== el && cur.getAttribute('data-cg-control') === 'nav-item') {
            const navCtrl = lControl.getControlInstance(cur) as unknown as Record<string, unknown> | null;
            if (navCtrl && Boolean(navCtrl['hasChild']) && !Boolean(navCtrl['showData'])) {
                const headerRow = cur.firstElementChild;
                if (!headerRow?.contains(el)) {
                    return false;
                }
            }
        }
        let selfVisible = nodeVisibleCache?.get(cur);
        if (selfVisible === undefined) {
            selfVisible = true;
            if (cur.hasAttribute('hidden') || cur.getAttribute('aria-hidden') === 'true' ||
                cur.style.display === 'none' || cur.style.visibility === 'hidden') {
                selfVisible = false;
            }
            else if (activePanelIds && activePanelIds.size > 0) {
                const pid = cur.getAttribute('data-panel-id');
                if (pid && !activePanelIds.has(pid)) {
                    selfVisible = false;
                }
            }
            if (selfVisible && typeof getComputedStyle === 'function') {
                const cs = getComputedStyle(cur);
                if (cs.display === 'none' || cs.visibility === 'hidden' || cs.opacity === '0') {
                    selfVisible = false;
                }
            }
            nodeVisibleCache?.set(cur, selfVisible);
        }
        if (!selfVisible) {
            return false;
        }
        if (cur === rootEl) {
            break;
        }
        cur = cur.parentElement;
    }
    return true;
}

/**
 * --- 检测目标窗体是否存在模态遮罩或顶层系统确认框 ---
 * @param resolved 已解析窗体上下文
 * @returns 是否处于模态锁定态
 */
function hasModalLock(resolved: IResolvedForm): boolean {
    if (lFormSystem.elements.confirm?.style?.display === 'flex') {
        return true;
    }
    if (Boolean(resolved.vroot['isMask'])) {
        return true;
    }
    return false;
}

/**
 * --- 从 Select 控件读取最多 MAX_OPTIONS 条选项摘要 ---
 * @param ctrl Select 控件实例
 * @returns 选项摘要列表
 */
export function extractSelectOptions(ctrl: Record<string, unknown>): IOptionSummary[] {
    const props = (ctrl['props'] as Record<string, unknown> | undefined) ?? {};
    const map = (props['map'] as Record<string, string> | undefined) ?? {};
    const valueKey = map['value'] || 'value';
    const labelKey = map['label'] || 'label';
    const source = ctrl['dataComp'] ?? props['data'];
    const result: IOptionSummary[] = [];

    if (Array.isArray(source)) {
        for (const raw of source) {
            if (result.length >= MAX_OPTIONS) {
                break;
            }
            if (raw === null || raw === undefined) {
                continue;
            }
            if (typeof raw === 'object') {
                const item = raw as Record<string, unknown>;
                if (item['control'] === 'split') {
                    continue;
                }
                const val = toScalarText(item[valueKey]);
                const lbl = toScalarText(item[labelKey], val);
                const opt: IOptionSummary = { 'value': val, 'label': lbl };
                if (item['disabled'] === true || item['unavailable'] === true) {
                    opt.disabled = true;
                }
                result.push(opt);
            }
            else {
                const text = String(raw);
                result.push({ 'value': text, 'label': text });
            }
        }
    }
    else if (source && typeof source === 'object') {
        for (const [k, v] of Object.entries(source as Record<string, unknown>)) {
            if (result.length >= MAX_OPTIONS) {
                break;
            }
            result.push({ 'value': k, 'label': toScalarText(v, k) });
        }
    }
    return result;
}

/**
 * --- 遍历 Nav 控件下的全部菜单节点（包含分组与叶子项，含可见性、展开状态与祖先链） ---
 * @param navEl Nav 根元素
 * @returns 导航菜单节点列表
 */
export function collectNavEntries(navEl: HTMLElement): INavEntry[] {
    const items = navEl.querySelectorAll<HTMLElement>('[data-cg-control="nav-item"]');
    const entries: INavEntry[] = [];
    const entryByEl = new Map<HTMLElement, INavEntry>();
    const metaByEl = new Map<HTMLElement, {
        'entry'?: INavEntry;
        'control': lControl.AbstractControl | null;
        'label': string;
        'explicitName': string;
        'showData': boolean;
        'hasRec': boolean;
        'ancestors': Array<{ 'element': HTMLElement; 'control': lControl.AbstractControl | null; }>;
        'pathParts': string[];
        'visible': boolean;
    }>();

    for (const itemEl of items) {
        // --- querySelectorAll 按文档顺序返回，只需上寻最近父级 nav-item 并复用其已计算的祖先链与路径 ---
        let parentEl: HTMLElement | null = null;
        let cur: HTMLElement | null = itemEl.parentElement;
        while (cur && cur !== navEl) {
            if (cur.getAttribute('data-cg-control') === 'nav-item') {
                parentEl = cur;
                break;
            }
            cur = cur.parentElement;
        }

        const parentMeta = parentEl ? metaByEl.get(parentEl) : undefined;
        if (parentMeta?.entry && !parentMeta.entry.isGroup) {
            parentMeta.entry.isGroup = true;
            parentMeta.entry.expanded = parentMeta.showData;
            if (!parentMeta.explicitName) {
                parentMeta.entry.value = parentMeta.entry.fullPath || parentMeta.entry.label;
            }
        }

        const ctrl = lControl.getControlInstance(itemEl);
        const rec = ctrl as unknown as Record<string, unknown> | null;
        const props = (rec?.['props'] as Record<string, unknown> | undefined) ?? {};
        const label = toScalarText(props['label']).trim() ||
            (itemEl.firstElementChild?.textContent?.trim() ?? '');
        const hasRec = Boolean(rec);
        const showData = Boolean(rec?.['showData']);

        const ancestors = parentMeta
            ? [...parentMeta.ancestors, { 'element': parentEl!, 'control': parentMeta.control }]
            : [];
        const pathParts = parentMeta
            ? (parentMeta.label ? [...parentMeta.pathParts, parentMeta.label] : [...parentMeta.pathParts])
            : [];
        const visible = parentMeta
            ? (parentMeta.visible && (!parentMeta.hasRec || parentMeta.showData))
            : true;
        const explicitName = toScalarText(rec?.['overName'], toScalarText(props['name'])).trim();

        const meta: {
            'entry'?: INavEntry;
            'control': lControl.AbstractControl | null;
            'label': string;
            'explicitName': string;
            'showData': boolean;
            'hasRec': boolean;
            'ancestors': Array<{ 'element': HTMLElement; 'control': lControl.AbstractControl | null; }>;
            'pathParts': string[];
            'visible': boolean;
        } = {
            'control': ctrl,
            'label': label,
            'explicitName': explicitName,
            'showData': showData,
            'hasRec': hasRec,
            'ancestors': ancestors,
            'pathParts': pathParts,
            'visible': visible,
        };
        metaByEl.set(itemEl, meta);

        if (itemEl.hasAttribute('hidden') || itemEl.style.display === 'none') {
            continue;
        }

        const isGroup = Boolean(rec?.['hasChild']);
        const expanded = isGroup ? showData : false;
        const fullPath = (label ? [...pathParts, label] : pathParts).join(' / ') || label;
        const value = explicitName || (isGroup ? fullPath : label);
        if (!value && !label) {
            continue;
        }

        const entry: INavEntry = {
            'element': itemEl,
            'control': ctrl,
            'value': value || label,
            'label': label || value,
            'fullPath': fullPath || value,
            'isGroup': isGroup,
            'expanded': expanded,
            'leafCount': 0,
            'visible': visible,
            'ancestors': ancestors,
        };
        meta.entry = entry;
        entries.push(entry);
        entryByEl.set(itemEl, entry);
    }

    // --- 统计每个分组下的叶子菜单总数，供超大菜单按层展示时给出体量提示 ---
    for (const entry of entries) {
        if (entry.isGroup) {
            continue;
        }
        for (const anc of entry.ancestors) {
            const parentEntry = entryByEl.get(anc.element);
            if (parentEntry) {
                parentEntry.leafCount += 1;
            }
        }
    }
    return entries;
}

/**
 * --- 读取表格控件的紧凑表头与前若干行摘要 ---
 * @param el Table 根元素
 * @returns 可读文本摘要
 */
function extractTableSummary(el: HTMLElement): string {
    const headers = [...el.querySelectorAll('th')].map(th => (th.textContent ?? '').trim()).filter(Boolean);
    const rows = [...el.querySelectorAll('tbody tr')];
    const preview: string[] = [];
    if (headers.length) {
        preview.push(`Columns: ${headers.join(' | ')}`);
    }
    const count = Math.min(rows.length, MAX_TABLE_ROWS);
    for (let i = 0; i < count; ++i) {
        const cells = [...rows[i].querySelectorAll('td')].map(td => (td.textContent ?? '').trim());
        preview.push(cells.join(' | '));
    }
    if (rows.length > MAX_TABLE_ROWS) {
        preview.push(`... (${rows.length} rows total)`);
    }
    return preview.join('\n');
}

/**
 * --- 读取单个语义控件的当前状态、值与展示文本 ---
 * @param el 控件 DOM 根元素
 * @param ctrl 控件实例（可能为 null）
 * @param ref 本轮快照引用编号
 * @param panelInfo 所属活动 Panel 信息（若位于 Panel 内）
 * @returns 标准化语义节点
 */
export function inspectControlNode(
    el: HTMLElement,
    ctrl: lControl.AbstractControl | null,
    ref: string,
    panelInfo?: { 'panelId': string; 'panelPath': string; }
): ISnapshotNode {
    const rawControl = el.getAttribute('data-cg-control');
    let controlName = 'element';
    if (rawControl !== null && rawControl !== '') {
        controlName = rawControl;
    }
    else if (ctrl?.controlName) {
        controlName = ctrl.controlName;
    }
    const name = (getSemanticAttr(el, 'name') ?? '').trim();
    const desc = (getSemanticAttr(el, 'desc') ?? '').trim();
    const dangerInfo = parseBoolAttr(getSemanticAttr(el, 'danger'));
    const readonlyAttr = parseBoolAttr(getSemanticAttr(el, 'readonly')).enabled;
    const rec = ctrl as unknown as Record<string, unknown> | null;
    const props = (rec?.['props'] as Record<string, unknown> | undefined) ?? {};

    let disabled = el.hasAttribute('disabled') || el.getAttribute('aria-disabled') === 'true';
    let readonly = readonlyAttr || el.hasAttribute('readonly');
    let value: string | string[] | undefined;
    let checked: boolean | undefined;
    let label: string | undefined;
    let options: IOptionSummary[] | undefined;

    const propBool = rec && typeof rec['propBoolean'] === 'function'
        ? (key: string): boolean => (rec['propBoolean'] as (k: string) => boolean)(key)
        : null;
    if (propBool) {
        if ('disabled' in props && propBool('disabled')) {
            disabled = true;
        }
        if ('readonly' in props && propBool('readonly')) {
            readonly = true;
        }
    }

    switch (controlName) {
        case 'text': {
            const inputType = toScalarText(props['type'], 'text');
            const nativeInput = el.querySelector<HTMLInputElement | HTMLTextAreaElement>('input, textarea');
            const rawVal = typeof rec?.['value'] === 'string'
                ? rec['value']
                : (nativeInput?.value ?? toScalarText(props['modelValue']));
            // --- 密码输入框强制脱敏，禁止向快照或 AI 泄露明文 ---
            value = inputType === 'password' ? (rawVal ? '***' : '') : rawVal;
            const placeholder = toScalarText(props['placeholder'], nativeInput?.placeholder ?? '').trim();
            if (placeholder) {
                label = placeholder;
            }
            break;
        }
        case 'select': {
            const rawValues = Array.isArray(rec?.['value'])
                ? (rec['value'] as unknown[]).map(v => toScalarText(v))
                : (Array.isArray(props['modelValue']) ? (props['modelValue'] as unknown[]).map(v => toScalarText(v)) : []);
            const rawLabels = Array.isArray(rec?.['label'])
                ? (rec['label'] as unknown[]).map(v => toScalarText(v))
                : [];
            value = rawValues;
            if (rawLabels.length) {
                label = rawLabels.join(', ');
            }
            if (rec) {
                const opts = extractSelectOptions(rec);
                if (opts.length) {
                    options = opts;
                }
            }
            break;
        }
        case 'switch': {
            const mapComp = (rec?.['mapComp'] as { 'true'?: unknown; 'false'?: unknown; } | undefined) ?? { 'true': true, 'false': false };
            const curVal = rec?.['value'] ?? props['modelValue'];
            checked = curVal === mapComp.true;
            value = toScalarText(curVal);
            break;
        }
        case 'check': {
            checked = Boolean(rec?.['value'] ?? props['modelValue']);
            const txt = (el.textContent ?? '').trim();
            if (txt) {
                label = txt;
            }
            break;
        }
        case 'radio': {
            const optVal = toScalarText(props['value']);
            checked = props['modelValue'] === props['value'];
            value = optVal;
            const txt = (el.textContent ?? '').trim();
            if (txt) {
                label = txt;
            }
            break;
        }
        case 'tab': {
            value = toScalarText(rec?.['value'] ?? props['modelValue']);
            const tabs = Array.isArray(rec?.['tabsComp']) ? rec['tabsComp'] as Array<Record<string, unknown>> : [];
            if (tabs.length) {
                options = tabs.slice(0, MAX_OPTIONS).map((t) => {
                    const tv = toScalarText(t['value']);
                    return {
                        'value': tv,
                        'label': toScalarText(t['label'], tv),
                    };
                });
            }
            break;
        }
        case 'button': {
            if (typeof rec?.['isDisabled'] === 'boolean') {
                disabled = rec['isDisabled'];
            }
            label = (el.textContent ?? '').trim();
            break;
        }
        case 'table': {
            readonly = true;
            label = extractTableSummary(el);
            break;
        }
        case 'panel': {
            readonly = true;
            const activeId = toScalarText(rec?.['activeId']);
            const mapSelected = toScalarText(rec?.['mapSelected']);
            value = mapSelected || activeId;
            const panelMap = props['map'] as Record<string, unknown> | null | undefined;
            if (panelMap && typeof panelMap === 'object') {
                options = Object.keys(panelMap).slice(0, MAX_OPTIONS).map(k => ({ 'value': k, 'label': k }));
            }
            break;
        }
        case 'nav': {
            value = toScalarText(rec?.['selected'] ?? props['modelValue']);
            const allEntries = collectNavEntries(el);
            const leafEntries = allEntries.filter(entry => !entry.isGroup);
            if (leafEntries.length <= MAX_NAV_OPTIONS) {
                if (leafEntries.length) {
                    options = leafEntries.map(entry => ({
                        'value': entry.value,
                        'label': entry.fullPath,
                    }));
                }
            }
            else {
                // --- 超过 100 个叶子项时自动降级为按层渐进展开：仅导出当前可见层（含可展开/折叠的分组） ---
                const visibleEntries = allEntries.filter(entry => entry.visible);
                options = visibleEntries.slice(0, MAX_NAV_OPTIONS).map((entry) => {
                    if (entry.isGroup) {
                        const stateTag = entry.expanded
                            ? 'expanded'
                            : `collapsed, ${entry.leafCount} items`;
                        return {
                            'value': entry.value,
                            'label': `${entry.fullPath} (${stateTag})`,
                        };
                    }
                    return {
                        'value': entry.value,
                        'label': entry.fullPath,
                    };
                });
                label = `Progressive tree (${visibleEntries.length} visible / ${leafEntries.length} total items; pass a group value to expand or collapse)`;
            }
            break;
        }
        case 'nav-item': {
            const itemLabel = toScalarText(props['label']).trim() ||
                (el.firstElementChild?.textContent?.trim() ?? '');
            value = toScalarText(rec?.['overName'], toScalarText(props['name'], itemLabel));
            label = itemLabel;
            checked = Boolean(rec?.['hasChild']) ? Boolean(rec?.['showData']) : Boolean(rec?.['isSelected']);
            break;
        }
        default: {
            const txt = (el.textContent ?? '').trim();
            if (txt) {
                label = txt.length > 240 ? `${txt.slice(0, 240)}...` : txt;
            }
            break;
        }
    }

    const rectEl = controlName === 'nav-item'
        ? ((el.firstElementChild as HTMLElement | null) ?? el)
        : el;
    const node: ISnapshotNode = {
        'ref': ref,
        'control': controlName,
        'name': name,
        'disabled': disabled,
        'readonly': readonly,
        'danger': dangerInfo.enabled,
        'rect': getElementRect(rectEl),
    };
    if (desc) {
        node.desc = desc;
    }
    if (panelInfo) {
        node.panelId = panelInfo.panelId;
        node.panelPath = panelInfo.panelPath;
    }
    if (value !== undefined) {
        node.value = value;
    }
    if (checked !== undefined) {
        node.checked = checked;
    }
    if (label !== undefined && label !== '') {
        node.label = label;
    }
    if (options && options.length > 0) {
        node.options = options;
    }
    if (dangerInfo.enabled && dangerInfo.text) {
        node.dangerMessage = dangerInfo.text;
    }
    return node;
}

/**
 * --- 采集目标窗体及其所有当前活动 Panel 的语义快照，更新 ref 绑定表 ---
 * @param target 目标窗体、面板或任务
 * @param options 可选采集开关（如仅解析控件时跳过命令枚举）
 * @returns 结构化快照结果
 */
export function collectSnapshot(
    target: TTarget,
    options: { 'includeCommands'?: boolean; } = {}
): TAutomationResult<ISnapshotResult> {
    const resolved = resolveForm(target);
    if (!resolved) {
        return lCommand.failure('unavailable', 'Target form is not available or has been closed');
    }

    // --- 收集当前窗体全部处于激活状态的 Panel 映射（自动排除被缓存隐藏的历史 Panel） ---
    const activePanelIds = new Set(lForm.getActivePanel(resolved.formId));
    const panelRoots = lFormWindow.getActivePanelRoots(resolved.formId);
    const panelRootMap = new Map<string, { 'panelId': string; 'path': string; 'qs': Record<string, string>; }>();
    const panels: ISnapshotPanel[] = [];

    for (const root of panelRoots) {
        const rec = root as unknown as Record<string, unknown>;
        const pid = toScalarText(rec['panelId']);
        if (!pid) {
            continue;
        }
        const path = toScalarText(rec['path'], toScalarText(rec['filename']));
        const rawQs = (rec['qs'] && typeof rec['qs'] === 'object') ? rec['qs'] as Record<string, unknown> : {};
        const qs: Record<string, string> = {};
        for (const [k, v] of Object.entries(rawQs)) {
            if (v !== undefined && v !== null) {
                qs[k] = toScalarText(v);
            }
        }
        const info: ISnapshotPanel = { 'panelId': pid, 'path': path, 'qs': qs };
        panelRootMap.set(pid, info);
        panels.push(info);
    }

    // --- 递归查找元素所属的最近活动 Panel ---
    const findPanelInfo = (el: HTMLElement): { 'panelId': string; 'panelPath': string; } | undefined => {
        let cur: HTMLElement | null = el.parentElement;
        while (cur && cur !== resolved.rootEl) {
            const pid = cur.getAttribute('data-panel-id');
            if (pid) {
                const info = panelRootMap.get(pid);
                return {
                    'panelId': pid,
                    'panelPath': info?.path ?? '',
                };
            }
            cur = cur.parentElement;
        }
        return undefined;
    };

    const candidates = resolved.rootEl.querySelectorAll<HTMLElement>('[ai-name], [data-cg-ai-name]');
    const nodes: ISnapshotNode[] = [];
    const refs = new Map<string, IRefBinding>();
    const nodeVisibleCache = new Map<HTMLElement, boolean>();
    let seq = 0;

    for (const el of candidates) {
        if (el.closest('[data-cg-automation-ignore]')) {
            continue;
        }
        const name = (getSemanticAttr(el, 'name') ?? '').trim();
        if (!name) {
            continue;
        }
        if (!isElementVisible(el, resolved.rootEl, activePanelIds, nodeVisibleCache)) {
            continue;
        }
        const ref = `e${++seq}`;
        const ctrl = lControl.getControlInstance(el);
        const panelInfo = findPanelInfo(el);
        const node = inspectControlNode(el, ctrl, ref, panelInfo);
        nodes.push(node);
        refs.set(ref, {
            'element': el,
            'control': ctrl,
            'node': node,
            'rootEl': resolved.rootEl,
        });
    }

    const version = ++globalVersion;
    snapshotCache.set(resolved.formId, { 'version': version, 'refs': refs });

    // --- 收集当前 App 已暴露的业务命令名（不含 clickgo.ui.* 保留命令） ---
    const commands = options.includeCommands === false
        ? []
        : lCommand.list(resolved.taskId)
            .filter(info => info.exposed && info.enabled && !info.name.startsWith(UI_COMMAND_PREFIX))
            .map(info => info.name);

    const formCtrlEl = resolved.rootEl.querySelector<HTMLElement>('[data-cg-control="form"]');
    const rawFormCtrl = formCtrlEl ? lControl.getControlInstance(formCtrlEl) : null;
    const formCtrl = rawFormCtrl as unknown as Record<string, unknown> | null;
    const formCtrlProps = (formCtrl?.['props'] as Record<string, unknown> | undefined) ?? {};
    let formTitle = '';
    if (typeof resolved.vroot['title'] === 'string' && resolved.vroot['title']) {
        formTitle = resolved.vroot['title'];
    }
    else {
        const ctrlTitle = toScalarText(formCtrlProps['title']);
        formTitle = ctrlTitle !== ''
            ? ctrlTitle
            : (resolved.rootEl.querySelector<HTMLElement>('.cg-form-title')?.textContent?.trim() ?? '');
    }
    const formHash = typeof resolved.vroot['formHash'] === 'string' ? resolved.vroot['formHash'] : '';

    return {
        'ok': true,
        'data': {
            'version': version,
            'taskId': resolved.taskId,
            'formId': resolved.formId,
            'title': formTitle,
            'hash': formHash,
            'modal': hasModalLock(resolved),
            'panels': panels,
            'commands': commands,
            'nodes': nodes,
        },
    };
}

/**
 * --- 按 ref 或语义 name 解析目标控件绑定，同时执行陈旧引用与可见性校验 ---
 * @param target 目标窗体、面板或任务
 * @param ref 快照分配的引用（优先）
 * @param name 控件语义名称
 * @returns 成功返回绑定信息，失效返回 stale-ref 或 not-found
 */
export function resolveBinding(
    target: TTarget,
    ref?: string,
    name?: string
): TAutomationResult<IRefBinding & { 'resolved': IResolvedForm; }> {
    const resolved = resolveForm(target);
    if (!resolved) {
        return lCommand.failure('unavailable', 'Target form is not available or has been closed');
    }
    const activePanelIds = new Set(lForm.getActivePanel(resolved.formId));

    if (ref) {
        const cached = snapshotCache.get(resolved.formId);
        const binding = cached?.refs.get(ref);
        if (!binding) {
            return lCommand.failure('stale-ref', `Reference "${ref}" was not found. Call snapshot() first.`);
        }
        if (!binding.element.isConnected || !resolved.rootEl.contains(binding.element) ||
            !isElementVisible(binding.element, resolved.rootEl, activePanelIds)) {
            return lCommand.failure('stale-ref', `Reference "${ref}" is no longer visible. Call snapshot() to refresh.`);
        }
        const freshNode = inspectControlNode(
            binding.element,
            binding.control,
            ref,
            binding.node.panelId ? { 'panelId': binding.node.panelId, 'panelPath': binding.node.panelPath ?? '' } : undefined
        );
        return {
            'ok': true,
            'data': {
                ...binding,
                'node': freshNode,
                'resolved': resolved,
            },
        };
    }

    const wanted = (name ?? '').trim();
    if (!wanted) {
        return lCommand.failure('invalid-input', 'Either "ref" or "name" must be specified');
    }

    const snap = collectSnapshot(resolved.formId, { 'includeCommands': false });
    if (!snap.ok) {
        return snap;
    }
    const cached = snapshotCache.get(resolved.formId);
    if (!cached) {
        return lCommand.failure('not-found', `Control "${wanted}" was not found`);
    }
    let found: IRefBinding | undefined;
    for (const binding of cached.refs.values()) {
        if (binding.node.name === wanted) {
            found = binding;
            break;
        }
    }
    if (!found) {
        const lower = wanted.toLowerCase();
        for (const binding of cached.refs.values()) {
            if (binding.node.name.toLowerCase() === lower) {
                found = binding;
                break;
            }
        }
    }
    if (!found) {
        return lCommand.failure('not-found', `Control "${wanted}" was not found in the active view`);
    }
    return {
        'ok': true,
        'data': {
            ...found,
            'resolved': resolved,
        },
    };
}

/**
 * --- 清理已销毁窗体或任务的快照引用缓存 ---
 * @param taskId 任务 ID
 * @param formId 窗体 ID，省略时清理整个任务下所有窗体
 * @returns 无返回值
 */
export function clearSnapshotCache(taskId: string, formId = ''): void {
    if (formId) {
        snapshotCache.delete(formId);
        return;
    }
    const task = lTask.getOrigin(taskId);
    if (!task) {
        return;
    }
    for (const fid in task.forms) {
        snapshotCache.delete(fid);
    }
}
