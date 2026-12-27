import * as lCommand from '../command';
import * as lControl from '../control';
import * as lForm from '../form';
import * as lFormPopup from '../form/popup';
import * as lFormState from '../form/state';
import * as lFormSystem from '../form/system';
import * as lTask from '../task';
import type {
    IAutomationNotice, IRect, ISnapshotNode, ISnapshotPanel, ISnapshotResult,
    TAutomationResult, TTarget,
} from './types';

/** --- 框架保留 UI 命令前缀，不纳入业务命令提示列表 --- */
export const UI_COMMAND_PREFIX = 'clickgo.ui.';

/** --- 单次快照最大导出节点数，避免超大表格/列表撑爆上下文 --- */
const MAX_SNAPSHOT_NODES = 300;

/** --- 窗体与当前活动 Panel 解析结果 --- */
export interface IResolvedForm {
    'taskId': string;
    'formId': string;
    'rootEl': HTMLElement;
    'vroot': Record<string, unknown>;
}

/** --- 单个快照引用对应的运行时 DOM 绑定 --- */
export interface IRefBinding {
    'ref': string;
    'element': HTMLElement;
    'node': ISnapshotNode;
    'inPopup': boolean;
}

interface IFormSnapshotCache {
    'version': number;
    'refs': Map<string, IRefBinding>;
}

/** --- 递增快照版本号 --- */
let globalVersion = 0;

/** --- 每个窗体最近一次快照的 ref -> 元素绑定缓存 --- */
const snapshotCache = new Map<string, IFormSnapshotCache>();

/** --- 判断元素或其祖先是否存在 data-cg-automation-ignore 排除标记 --- */
function isAutomationIgnored(el: HTMLElement, stopAt?: HTMLElement | null): boolean {
    let cur: HTMLElement | null = el;
    while (cur) {
        if (cur.hasAttribute('data-cg-automation-ignore')) {
            return true;
        }
        if (cur === stopAt) {
            break;
        }
        cur = cur.parentElement;
    }
    return false;
}

/** --- 读取元素上的可选语义属性（ai-name / ai-danger 及其 data-cg-ai-* 别名） --- */
function getSemanticAttr(el: HTMLElement, key: 'name' | 'danger'): string | null {
    const direct = el.getAttribute(`ai-${key}`);
    if (direct !== null) {
        return direct;
    }
    return el.getAttribute(`data-cg-ai-${key}`);
}

/** --- 解析布尔/文案型属性（如 ai-danger / ai-danger="提示"） --- */
function parseBoolAttr(raw: string | null): { 'enabled': boolean; 'text': string; } {
    if (raw === null) {
        return { 'enabled': false, 'text': '' };
    }
    const trimmed = raw.trim();
    if (trimmed === 'false' || trimmed === '0') {
        return { 'enabled': false, 'text': '' };
    }
    if (trimmed === '' || trimmed === 'true' || trimmed === '1') {
        return { 'enabled': true, 'text': '' };
    }
    return { 'enabled': true, 'text': trimmed };
}

/** --- 沿目标元素向上查找 ai-danger 高危标记（含坐标点击内层子元素场景，确保不可绕过） --- */
export function findDangerInfo(
    el: HTMLElement,
    stopAt?: HTMLElement | null
): { 'enabled': boolean; 'text': string; 'element': HTMLElement | null; } {
    let cur: HTMLElement | null = el;
    while (cur) {
        const info = parseBoolAttr(getSemanticAttr(cur, 'danger'));
        if (info.enabled) {
            return { 'enabled': true, 'text': info.text, 'element': cur };
        }
        if (cur === stopAt) {
            break;
        }
        cur = cur.parentElement;
    }
    return { 'enabled': false, 'text': '', 'element': null };
}

/** --- 获取元素视口矩形坐标 --- */
export function getElementRect(el: HTMLElement): IRect {
    const r = el.getBoundingClientRect();
    return {
        'x': Math.round(r.left),
        'y': Math.round(r.top),
        'width': Math.round(r.width),
        'height': Math.round(r.height),
    };
}

/** --- 清除指定任务或窗体的快照引用缓存 --- */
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

/**
 * --- 将调用方传入的 Form/Panel/Control/formId/taskId 统一解析为可操作窗体 ---
 * 若目标窗体正被同任务内的模态子窗体（如 dialog / confirm / 业务弹窗）遮罩，自动穿透至顶层模态窗。
 * @param target 目标窗体、面板、控件或任务 ID
 * @returns 已解析窗体上下文；无效或已关闭返回 null
 */
export function resolveForm(target: TTarget): IResolvedForm | null {
    let taskId = '';
    let formId = '';

    if (typeof target === 'string') {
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
    let formOrigin = task.forms[formId];
    if (!formOrigin || formOrigin.closed) {
        return null;
    }
    // --- 当目标窗体被同任务内的模态子窗体遮罩时，自动穿透至顶层可见模态窗 ---
    if (Boolean((formOrigin.vroot as Record<string, unknown> | undefined)?.['isMask'])) {
        let topModalId = '';
        let topModalZ = -Infinity;
        for (const fid in task.forms) {
            if (fid === formId) {
                continue;
            }
            const candidate = task.forms[fid];
            if (!candidate || candidate.closed) {
                continue;
            }
            const el = candidate.vapp?._container as HTMLElement | undefined;
            if (el?.style.display === 'none') {
                continue;
            }
            const z = el ? (parseInt(el.style.zIndex, 10) || 0) : 0;
            if (z >= topModalZ) {
                topModalZ = z;
                topModalId = fid;
            }
        }
        if (topModalId && task.forms[topModalId]) {
            formId = topModalId;
            formOrigin = task.forms[topModalId];
        }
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

/** --- 检测目标窗体是否处于模态锁定态 --- */
function hasModalLock(resolved: IResolvedForm): boolean {
    if (lFormSystem.elements.confirm?.style?.display === 'flex') {
        return true;
    }
    return Boolean(resolved.vroot['isMask']);
}

/** --- 检测目标窗体是否处于全局 loading / aria-busy 遮罩态 --- */
export function isFormLoading(target: TTarget): boolean {
    const resolved = resolveForm(target);
    if (!resolved) {
        return false;
    }
    if (resolved.vroot['loading'] === true) {
        return true;
    }
    return Boolean(resolved.rootEl.querySelector('[aria-busy="true"]'));
}

/** --- 采集当前窗体中所有处于激活状态的嵌套 Panel --- */
function collectActivePanels(resolved: IResolvedForm): {
    'panels': ISnapshotPanel[];
    'activeIds': Set<string>;
    'byElement': Map<HTMLElement, { 'panelId': string; 'panelPath': string; }>;
} {
    const panels: ISnapshotPanel[] = [];
    const activeIds = new Set<string>();
    const byElement = new Map<HTMLElement, { 'panelId': string; 'panelPath': string; }>();
    const panelHosts = resolved.rootEl.querySelectorAll<HTMLElement>('[data-cg-control="panel"]');
    for (const host of panelHosts) {
        const ctrl = lControl.getControlInstance(host) as unknown as Record<string, unknown> | null;
        if (!ctrl) {
            continue;
        }
        const activeId = typeof ctrl['now'] === 'string' ? ctrl['now'] : '';
        if (!activeId) {
            continue;
        }
        activeIds.add(activeId);
        const list = ctrl['list'] as Record<string, {
            'path'?: string;
            'qs'?: Record<string, string>;
            'el'?: HTMLElement;
        }> | undefined;
        const item = list?.[activeId];
        const path = item?.path ?? '';
        const qs: Record<string, string> = {};
        if (item?.qs && typeof item.qs === 'object') {
            for (const [k, v] of Object.entries(item.qs)) {
                qs[k] = String(v ?? '');
            }
        }
        panels.push({ 'panelId': activeId, 'path': path, 'qs': qs });
        const slotEl = item?.el ?? host.querySelector<HTMLElement>(`[data-cg-panel-id="${activeId}"]`);
        if (slotEl) {
            byElement.set(slotEl, { 'panelId': activeId, 'panelPath': path });
        }
    }
    return { 'panels': panels, 'activeIds': activeIds, 'byElement': byElement };
}

/** --- 规范化可见文案（折叠空白并截断过长文本） --- */
function normalizeText(raw: string | null | undefined, maxLen = 96): string {
    if (!raw) {
        return '';
    }
    const clean = raw.replace(/\s+/g, ' ').trim();
    if (!clean) {
        return '';
    }
    return clean.length > maxLen ? `${clean.slice(0, maxLen)}...` : clean;
}

/** --- 判断元素在 DOM 中是否可见（兼容无真实布局引擎的 JSDOM 单测环境） --- */
export function isElementVisible(
    el: HTMLElement,
    stopAt: HTMLElement,
    activePanelIds?: ReadonlySet<string>,
    hasLayout: boolean = true
): boolean {
    if (!el.isConnected) {
        return false;
    }
    let cur: HTMLElement | null = el;
    while (cur) {
        if (cur.hasAttribute('data-cg-automation-ignore') || cur.getAttribute('aria-hidden') === 'true') {
            return false;
        }
        if (cur.hasAttribute('hidden')) {
            return false;
        }
        if (activePanelIds) {
            const pid = cur.getAttribute('data-cg-panel-id');
            if (pid && !activePanelIds.has(pid)) {
                return false;
            }
        }
        if (cur.style.display === 'none' || cur.style.visibility === 'hidden') {
            return false;
        }
        if (typeof window !== 'undefined' && typeof window.getComputedStyle === 'function') {
            const cs = window.getComputedStyle(cur);
            if (cs.display === 'none' || cs.visibility === 'hidden') {
                return false;
            }
        }
        if (cur === stopAt) {
            break;
        }
        cur = cur.parentElement;
    }
    if (hasLayout) {
        const r = el.getBoundingClientRect();
        if (r.width <= 0 && r.height <= 0) {
            return false;
        }
    }
    return true;
}

/** --- 标准交互后代选择器（用于判定容器是否内部已包含具体可交互元素） --- */
const INTERACTIVE_CHILD_SELECTOR = [
    'input:not([type="hidden"])',
    'textarea',
    'select',
    'button',
    'a[href]',
    '[contenteditable="true"]',
    '[role="button"]',
    '[role="link"]',
    '[role="textbox"]',
    '[role="searchbox"]',
    '[role="combobox"]',
    '[role="checkbox"]',
    '[role="switch"]',
    '[role="radio"]',
    '[role="option"]',
    '[role="menuitem"]',
    '[role="tab"]',
    '[role="treeitem"]',
    '[role="slider"]',
    '[role="scrollbar"]',
].join(', ');

/** --- 独立表单字段选择器（排除清除图标等附属按钮，避免复合控件内的清除按钮打断标签向上查找） --- */
const FIELD_CONTROL_SELECTOR = [
    'input:not([type="hidden"]):not([type="button"]):not([type="submit"]):not([type="reset"])',
    'textarea',
    'select',
    '[contenteditable="true"]',
    '[role="textbox"]',
    '[role="searchbox"]',
    '[role="combobox"]',
    '[role="checkbox"]',
    '[role="switch"]',
    '[role="radio"]',
    '[role="slider"]',
].join(', ');

/** --- 统计容器内独立表单字段数量（排除复合 combobox 内嵌的辅助 input/textarea） --- */
function countLogicalFieldControls(container: HTMLElement): number {
    let count = 0;
    for (const node of Array.from(container.querySelectorAll<HTMLElement>(FIELD_CONTROL_SELECTOR))) {
        if (node.tagName === 'INPUT' || node.tagName === 'TEXTAREA') {
            const ownerCombobox = node.parentElement?.closest<HTMLElement>('[role="combobox"]');
            if (ownerCombobox && container.contains(ownerCombobox)) {
                continue;
            }
        }
        ++count;
    }
    return count;
}

/** --- 不应被单控件标签向上继承的语义地标与布局容器 --- */
const LABEL_HOST_STOP_TAGS = new Set([
    'FORM', 'SECTION', 'NAV', 'MAIN', 'DIALOG', 'ARTICLE', 'ASIDE', 'HEADER', 'FOOTER', 'FIELDSET', 'TABLE', 'UL', 'OL',
]);
const LABEL_HOST_STOP_CG = new Set(['form', 'panel', 'group', 'block', 'layout', 'content', 'flow', 'eflow', 'table']);

/** --- 读取单控件宿主包装层上透传的显式无障碍标签（兼容自定义控件根挂载 aria-label / ai-name） --- */
function findHostControlLabel(el: HTMLElement, stopAt: HTMLElement): string {
    let cur: HTMLElement | null = el.parentElement;
    for (let depth = 0; depth < 3 && cur && cur !== stopAt; ++depth) {
        if (LABEL_HOST_STOP_TAGS.has(cur.tagName)) {
            break;
        }
        const cg = cur.getAttribute('data-cg-control');
        if (cg && LABEL_HOST_STOP_CG.has(cg)) {
            break;
        }
        if (cur.classList.contains('app-form-field') || countLogicalFieldControls(cur) > 1) {
            break;
        }
        const explicit = getSemanticAttr(cur, 'name');
        if (explicit?.trim()) {
            return normalizeText(explicit, 80);
        }
        const ariaLabel = cur.getAttribute('aria-label');
        if (ariaLabel?.trim()) {
            return normalizeText(ariaLabel, 80);
        }
        const labelledBy = cur.getAttribute('aria-labelledby');
        if (labelledBy?.trim()) {
            const parts = labelledBy.trim().split(/\s+/)
                .map(id => stopAt.querySelector<HTMLElement>(`#${CSS.escape(id)}`)?.textContent ?? '')
                .filter(Boolean);
            if (parts.length) {
                return normalizeText(parts.join(' '), 80);
            }
        }
        cur = cur.parentElement;
    }
    return '';
}

/** --- 从相邻的 label / cg-label 中推导字段名与必填状态 --- */
function findSiblingFieldLabel(el: HTMLElement, stopAt: HTMLElement): { 'label': string; 'required': boolean; } {
    let cur: HTMLElement | null = el;
    for (let depth = 0; depth < 4 && cur && cur !== stopAt; ++depth) {
        const parent: HTMLElement | null = cur.parentElement;
        if (!parent || parent === stopAt) {
            break;
        }
        const parentCg = parent.getAttribute('data-cg-control');
        if (parentCg === 'form' || parentCg === 'panel' || parentCg === 'group') {
            break;
        }
        // --- 查找当前字段容器内的直接前置标签（兼容 ClickGo <label> 与原生 <label>） ---
        for (const child of Array.from(parent.children)) {
            if (child === cur || !(child instanceof HTMLElement)) {
                break;
            }
            const tag = child.tagName;
            const cg = child.getAttribute('data-cg-control');
            if (tag === 'LABEL' || tag === 'CG-LABEL' || cg === 'label') {
                const text = normalizeText(child.textContent, 80).replace(/[:：]\s*$/, '');
                if (text) {
                    const required = child.classList.contains('must') || text.startsWith('*');
                    return { 'label': text.replace(/^\*\s*/, ''), 'required': required };
                }
            }
            // --- 兼容 <layout><label class="must">标题</label><label mode="tip">0/100</label></layout> ---
            const innerLabel = child.querySelector<HTMLElement>('cg-label, label, [data-cg-control="label"]');
            const hasNonLabelChild = Boolean(child.querySelector(
                `${INTERACTIVE_CHILD_SELECTOR}, [data-cg-control="tag"]`
            ));
            if (innerLabel && !hasNonLabelChild) {
                const text = normalizeText(innerLabel.textContent, 80).replace(/[:：]\s*$/, '');
                if (text) {
                    const required = innerLabel.classList.contains('must') || text.startsWith('*');
                    return { 'label': text.replace(/^\*\s*/, ''), 'required': required };
                }
            }
        }
        // --- 遇到字段容器或包含多个独立表单字段的布局容器即止，避免串到无关区域 ---
        if (parent.classList.contains('app-form-field') || parentCg === 'block') {
            break;
        }
        if (countLogicalFieldControls(parent) > 1) {
            break;
        }
        cur = parent;
    }
    return { 'label': '', 'required': false };
}

/** --- 推导任意元素的无障碍可读名称（遵循标准 ARIA / HTML 优先级） --- */
function deriveName(
    el: HTMLElement,
    stopAt: HTMLElement,
    fallbackText: string = '',
    preferSiblingBeforeText: boolean = false
): { 'name': string; 'siblingRequired': boolean; } {
    const explicit = getSemanticAttr(el, 'name');
    if (explicit?.trim()) {
        const sib = findSiblingFieldLabel(el, stopAt);
        return { 'name': normalizeText(explicit, 80), 'siblingRequired': sib.required };
    }
    const ariaLabel = el.getAttribute('aria-label');
    if (ariaLabel?.trim()) {
        const sib = findSiblingFieldLabel(el, stopAt);
        return { 'name': normalizeText(ariaLabel, 80), 'siblingRequired': sib.required };
    }
    const labelledBy = el.getAttribute('aria-labelledby');
    if (labelledBy?.trim()) {
        const parts = labelledBy.trim().split(/\s+/)
            .map(id => stopAt.querySelector<HTMLElement>(`#${CSS.escape(id)}`)?.textContent ?? '')
            .filter(Boolean);
        if (parts.length) {
            return { 'name': normalizeText(parts.join(' '), 80), 'siblingRequired': false };
        }
    }
    const id = el.getAttribute('id');
    if (id) {
        const forLabel = stopAt.querySelector<HTMLElement>(`label[for="${CSS.escape(id)}"]`);
        if (forLabel?.textContent?.trim()) {
            return {
                'name': normalizeText(forLabel.textContent, 80).replace(/[:：]\s*$/, ''),
                'siblingRequired': forLabel.classList.contains('must'),
            };
        }
    }
    const hostLabel = findHostControlLabel(el, stopAt);
    if (hostLabel) {
        const sib = findSiblingFieldLabel(el, stopAt);
        return { 'name': hostLabel, 'siblingRequired': sib.required };
    }
    if (!preferSiblingBeforeText && fallbackText) {
        return { 'name': normalizeText(fallbackText, 80), 'siblingRequired': false };
    }
    const sib = findSiblingFieldLabel(el, stopAt);
    if (sib.label) {
        return { 'name': sib.label, 'siblingRequired': sib.required };
    }
    if (fallbackText) {
        return { 'name': normalizeText(fallbackText, 80), 'siblingRequired': false };
    }
    const placeholder = el.getAttribute('placeholder');
    if (placeholder?.trim()) {
        return { 'name': normalizeText(placeholder, 80), 'siblingRequired': false };
    }
    const title = el.getAttribute('title');
    if (title?.trim()) {
        return { 'name': normalizeText(title, 80), 'siblingRequired': false };
    }
    return { 'name': normalizeText(el.textContent, 80), 'siblingRequired': false };
}

/** --- 检测元素是否禁用（纯标准属性与祖先禁用态） --- */
function isElementDisabled(el: HTMLElement, stopAt?: HTMLElement): boolean {
    let cur: HTMLElement | null = el;
    for (let depth = 0; depth < 3 && cur; ++depth) {
        if (cur.hasAttribute('disabled') || cur.hasAttribute('data-cg-disabled') ||
            cur.getAttribute('aria-disabled') === 'true') {
            return true;
        }
        if (cur === stopAt) {
            break;
        }
        cur = cur.parentElement;
    }
    return false;
}

/** --- 检测元素是否只读（纯标准 HTML/ARIA 属性） --- */
function isElementReadonly(el: HTMLElement): boolean {
    return el.hasAttribute('readonly') || el.getAttribute('aria-readonly') === 'true';
}

/** --- 检测元素是否必填（纯标准 HTML/ARIA 与相邻必填标签） --- */
function isElementRequired(el: HTMLElement, siblingRequired: boolean): boolean {
    return siblingRequired
        || el.hasAttribute('required')
        || el.hasAttribute('require')
        || el.getAttribute('aria-required') === 'true';
}

/** --- 识别通用 Web 标准可交互元素并返回规范化快照描述符 --- */
interface IClassifiedElement {
    'role': string;
    'targetEl': HTMLElement;
    'tag': string;
    'name': string;
    'value'?: string;
    'placeholder'?: string;
    'checked'?: boolean;
    'selected'?: boolean;
    'expanded'?: boolean;
    'maxlength'?: number;
    'siblingRequired': boolean;
    /** --- 若为 true，不再继续向下递归该元素内部（避免重复输出纯展示子包装节点） --- */
    'skipChildren': boolean;
}

const IGNORED_TAGS = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEMPLATE', 'LINK', 'META', 'BR', 'HR']);

/** --- 判断普通 HTML 元素是否具备用户交互特征 --- */
function hasPointerCursor(el: HTMLElement): boolean {
    if (typeof window === 'undefined' || typeof window.getComputedStyle !== 'function') {
        return false;
    }
    return window.getComputedStyle(el).cursor === 'pointer';
}

/** --- 判断元素是否具有打开浮层状态（标准 aria-expanded 或浮层触发标记） --- */
function readExpandedState(el: HTMLElement, defaultCollapsed: boolean = false): boolean | undefined {
    const aria = el.getAttribute('aria-expanded');
    if (aria === 'true') {
        return true;
    }
    if (aria === 'false') {
        return false;
    }
    if (el.dataset.cgPopOpen !== undefined || Boolean(el.closest('[data-cg-pop-open]'))) {
        return true;
    }
    return defaultCollapsed ? false : undefined;
}

/** --- 纯 Web 标准 DOM/WAI-ARIA 节点分类器（零控件私有特判与类名耦合） --- */
function classifyElement(
    el: HTMLElement,
    stopAt: HTMLElement,
    inPopup: boolean
): IClassifiedElement | null {
    const tag = el.tagName;
    if (IGNORED_TAGS.has(tag)) {
        return null;
    }
    const ariaRole = (el.getAttribute('role') ?? '').trim().toLowerCase();

    // --- 1. 原生表单与编辑元素（input / textarea / select / contenteditable） ---
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.getAttribute('contenteditable') === 'true') {
        if (tag === 'INPUT' && (el as HTMLInputElement).type === 'hidden') {
            return null;
        }
        // --- 复合 combobox 内部附带的搜索/输入框已由外层 combobox 统一代理，不重复暴露成无名 textbox ---
        if (tag === 'INPUT' || tag === 'TEXTAREA') {
            const ownerCombobox = el.parentElement?.closest<HTMLElement>('[role="combobox"]');
            if (ownerCombobox && stopAt.contains(ownerCombobox)) {
                return null;
            }
        }
        let role = 'textbox';
        let value: string | undefined;
        let checked: boolean | undefined;
        let placeholder: string | undefined;
        let maxlength: number | undefined;

        if (tag === 'INPUT') {
            const inp = el as HTMLInputElement;
            const inputType = (inp.type || 'text').toLowerCase();
            if (inputType === 'password') {
                role = 'password';
                value = inp.value ? '***' : '';
            }
            else if (inputType === 'checkbox') {
                role = 'checkbox';
                checked = inp.checked;
            }
            else if (inputType === 'radio') {
                role = 'radio';
                checked = inp.checked;
            }
            else if (inputType === 'range') {
                role = 'slider';
                value = inp.value;
            }
            else if (inputType === 'submit' || inputType === 'button' || inputType === 'reset') {
                role = 'button';
            }
            else {
                role = inputType === 'search' ? 'searchbox' : 'textbox';
                value = inp.value;
            }
            if (inp.placeholder) {
                placeholder = inp.placeholder;
            }
            if (inp.maxLength > 0) {
                maxlength = inp.maxLength;
            }
        }
        else if (tag === 'TEXTAREA') {
            const ta = el as HTMLTextAreaElement;
            value = ta.value;
            if (ta.placeholder) {
                placeholder = ta.placeholder;
            }
            if (ta.maxLength > 0) {
                maxlength = ta.maxLength;
            }
        }
        else if (tag === 'SELECT') {
            const sel = el as HTMLSelectElement;
            role = 'combobox';
            value = sel.selectedOptions[0]?.textContent?.trim() ?? sel.value;
        }
        else {
            value = normalizeText(el.textContent, 160);
        }

        const { name, siblingRequired } = deriveName(
            el,
            stopAt,
            role === 'button' ? (el as HTMLInputElement).value : ''
        );
        return {
            'role': role,
            'targetEl': el,
            'tag': tag.toLowerCase(),
            'name': name || (placeholder ?? '') || role,
            ...(value !== undefined ? { 'value': value } : {}),
            ...(placeholder ? { 'placeholder': placeholder } : {}),
            ...(checked !== undefined ? { 'checked': checked } : {}),
            ...(maxlength !== undefined ? { 'maxlength': maxlength } : {}),
            'siblingRequired': siblingRequired,
            'skipChildren': true,
        };
    }

    // --- 2. 原生按钮 / 链接与标准 WAI-ARIA 角色 ---
    if (tag === 'BUTTON' || ariaRole === 'button') {
        const text = normalizeText(el.textContent, 80);
        const { name, siblingRequired } = deriveName(el, stopAt, text);
        const pressed = el.getAttribute('aria-pressed') === 'true';
        const expanded = readExpandedState(el);
        const hasChildInteractive = Boolean(el.querySelector(INTERACTIVE_CHILD_SELECTOR));
        return {
            'role': 'button',
            'targetEl': el,
            'tag': tag.toLowerCase(),
            'name': name || 'Button',
            ...(pressed ? { 'checked': true } : {}),
            ...(expanded !== undefined ? { 'expanded': expanded } : {}),
            'siblingRequired': siblingRequired,
            'skipChildren': !hasChildInteractive,
        };
    }

    if ((tag === 'A' && el.hasAttribute('href')) || ariaRole === 'link') {
        const text = normalizeText(el.textContent, 80);
        const { name, siblingRequired } = deriveName(el, stopAt, text);
        const href = el.getAttribute('href') ?? '';
        const expanded = readExpandedState(el);
        return {
            'role': 'link',
            'targetEl': el,
            'tag': tag.toLowerCase(),
            'name': name || href || 'Link',
            ...(expanded !== undefined ? { 'expanded': expanded } : {}),
            'siblingRequired': siblingRequired,
            'skipChildren': true,
        };
    }

    if (ariaRole === 'combobox') {
        const innerInput = el.querySelector<HTMLInputElement>('input:not([type="hidden"])');
        const innerValue = innerInput ? innerInput.value.trim() : '';
        const rawDisplay = normalizeText(el.getAttribute('aria-valuetext') ?? el.textContent, 120);
        const elPlaceholder = (el.getAttribute('placeholder') ?? '').trim();
        const placeholder = elPlaceholder.length > 0 ? elPlaceholder : (innerInput?.placeholder ?? '');
        const labelVal = rawDisplay && rawDisplay !== placeholder ? rawDisplay : '';
        const value = labelVal && innerValue && !labelVal.includes(innerValue)
            ? `${labelVal} / ${innerValue}`
            : (labelVal || innerValue);
        const { name, siblingRequired } = deriveName(el, stopAt, '', true);
        const expanded = readExpandedState(el, true);
        return {
            'role': 'combobox',
            'targetEl': el,
            'tag': tag.toLowerCase(),
            'name': name || placeholder || 'Combobox',
            'value': value,
            ...(placeholder ? { 'placeholder': placeholder } : {}),
            ...(expanded !== undefined ? { 'expanded': expanded } : {}),
            'siblingRequired': siblingRequired,
            'skipChildren': false,
        };
    }

    if (ariaRole === 'switch' || ariaRole === 'checkbox' || ariaRole === 'radio') {
        const text = normalizeText(el.textContent, 80);
        const { name, siblingRequired } = deriveName(el, stopAt, text, ariaRole === 'switch');
        const ariaChecked = el.getAttribute('aria-checked');
        return {
            'role': ariaRole,
            'targetEl': el,
            'tag': tag.toLowerCase(),
            'name': name || ariaRole,
            'checked': ariaChecked === 'true',
            'siblingRequired': siblingRequired,
            'skipChildren': true,
        };
    }

    if (ariaRole === 'option' || ariaRole === 'row' || ariaRole === 'menuitem' ||
        ariaRole === 'tab' || ariaRole === 'treeitem') {
        const text = normalizeText(el.textContent, 120);
        const { name, siblingRequired } = deriveName(el, stopAt, text);
        const hasChildInteractive = Boolean(el.querySelector(INTERACTIVE_CHILD_SELECTOR));
        const selected = el.getAttribute('aria-selected') === 'true';
        const expanded = readExpandedState(el);
        const checkedAttr = el.getAttribute('aria-checked');
        const effectiveRole = (ariaRole === 'option' && !inPopup && hasChildInteractive) ? 'row' : ariaRole;
        return {
            'role': effectiveRole,
            'targetEl': el,
            'tag': tag.toLowerCase(),
            'name': name || effectiveRole,
            ...(checkedAttr !== null ? { 'checked': checkedAttr === 'true' } : {}),
            ...(selected ? { 'selected': true } : {}),
            ...(expanded !== undefined ? { 'expanded': expanded } : {}),
            'siblingRequired': siblingRequired,
            'skipChildren': !hasChildInteractive,
        };
    }

    if (ariaRole === 'slider' || ariaRole === 'scrollbar') {
        const { name, siblingRequired } = deriveName(el, stopAt, '', true);
        const val = el.getAttribute('aria-valuenow') ?? undefined;
        return {
            'role': ariaRole,
            'targetEl': el,
            'tag': tag.toLowerCase(),
            'name': name || (ariaRole === 'scrollbar' ? 'Scrollbar' : 'Slider'),
            ...(val !== undefined ? { 'value': val } : {}),
            'siblingRequired': siblingRequired,
            'skipChildren': true,
        };
    }

    // --- 3. 通用兜底：显式 ai-name / ai-danger、或不含嵌套交互元素的可聚焦/可点自定义元素 ---
    const hasExplicitAttr = getSemanticAttr(el, 'name') !== null || getSemanticAttr(el, 'danger') !== null;
    const hasChildInteractive = Boolean(el.querySelector(INTERACTIVE_CHILD_SELECTOR));
    const hasTabIndex = el.getAttribute('tabindex') === '0' && !hasChildInteractive;
    const hasOnClick = el.hasAttribute('onclick') && !hasChildInteractive;
    const isClickableLeaf = !hasExplicitAttr && !hasTabIndex && !hasOnClick
        && !hasChildInteractive
        && hasPointerCursor(el)
        && el.children.length <= 2;

    if (hasExplicitAttr || hasTabIndex || hasOnClick || isClickableLeaf) {
        const text = normalizeText(el.textContent, 80);
        const { name, siblingRequired } = deriveName(el, stopAt, text);
        if (name) {
            const isExplicitReadonlyStatus = hasExplicitAttr
                && getSemanticAttr(el, 'danger') === null
                && !hasTabIndex
                && !hasOnClick
                && !hasPointerCursor(el);
            return {
                'role': isExplicitReadonlyStatus ? 'status' : 'button',
                'targetEl': el,
                'tag': tag.toLowerCase(),
                'name': name,
                ...(isExplicitReadonlyStatus ? { 'value': normalizeText(el.textContent, 240) } : {}),
                'siblingRequired': siblingRequired,
                'skipChildren': !hasChildInteractive,
            };
        }
    }

    return null;
}

/** --- 将节点列表格式化为极简、低 token 的可读交互树文本 --- */
function formatSnapshotTree(
    title: string,
    hash: string,
    nodes: ISnapshotNode[],
    notices: IAutomationNotice[]
): string {
    const lines: string[] = [];
    lines.push(`form "${title}"${hash ? ` (#${hash})` : ''}`);
    let emittedPopupHeader = false;
    for (const n of nodes) {
        if (n.inPopup && !emittedPopupHeader) {
            emittedPopupHeader = true;
            lines.push('--- open popup ---');
        }
        const parts: string[] = [`[${n.ref}]`, n.role];
        if (n.name) {
            parts.push(JSON.stringify(n.name));
        }
        if (n.required) {
            parts.push('required');
        }
        if (n.disabled) {
            parts.push('disabled');
        }
        if (n.readonly) {
            parts.push('readonly');
        }
        if (n.value !== undefined && n.value !== '') {
            parts.push(`value=${JSON.stringify(n.value)}`);
        }
        else if (n.role === 'textbox' || n.role === 'searchbox' || n.role === 'password' || n.role === 'combobox') {
            parts.push('value=""');
        }
        if (n.placeholder && n.placeholder !== n.name && !n.value) {
            parts.push(`placeholder=${JSON.stringify(n.placeholder)}`);
        }
        if (n.checked !== undefined) {
            parts.push(`checked=${String(n.checked)}`);
        }
        if (n.selected) {
            parts.push('selected');
        }
        if (n.expanded !== undefined) {
            parts.push(n.expanded ? 'expanded' : 'collapsed');
        }
        if (n.danger) {
            parts.push(n.dangerMessage ? `[danger: ${n.dangerMessage}]` : '[danger]');
        }
        lines.push(`  ${parts.join(' ')}`);
    }
    if (notices.length) {
        lines.push('--- notices ---');
        for (const notice of notices) {
            lines.push(`  [${notice.kind}${notice.type ? `:${notice.type}` : ''}] ${notice.message}`);
        }
    }
    return lines.join('\n');
}

/** --- 从任意节点构建完整 ISnapshotNode --- */
function buildNodeFromElement(
    ref: string,
    classified: IClassifiedElement,
    stopAt: HTMLElement,
    inPopup: boolean,
    panelInfo?: { 'panelId': string; 'panelPath': string; }
): ISnapshotNode {
    const dangerInfo = findDangerInfo(classified.targetEl, stopAt);
    const desc = classified.targetEl.getAttribute('aria-description')
        ?? classified.targetEl.getAttribute('title');
    const disabled = isElementDisabled(classified.targetEl, stopAt);
    const readonly = isElementReadonly(classified.targetEl);
    const required = isElementRequired(classified.targetEl, classified.siblingRequired);

    const node: ISnapshotNode = {
        'ref': ref,
        'role': classified.role,
        'name': classified.name,
        'tag': classified.tag,
        'disabled': disabled,
        'readonly': readonly,
        'danger': dangerInfo.enabled,
        'rect': getElementRect(classified.targetEl),
    };
    if (desc?.trim() && desc.trim() !== classified.name) {
        node.desc = normalizeText(desc, 120);
    }
    if (panelInfo) {
        node.panelId = panelInfo.panelId;
        node.panelPath = panelInfo.panelPath;
    }
    if (classified.value !== undefined) {
        node.value = classified.value;
    }
    if (classified.placeholder) {
        node.placeholder = classified.placeholder;
    }
    if (classified.checked !== undefined) {
        node.checked = classified.checked;
    }
    if (classified.selected !== undefined) {
        node.selected = classified.selected;
    }
    if (classified.expanded !== undefined) {
        node.expanded = classified.expanded;
    }
    if (required) {
        node.required = true;
    }
    if (classified.maxlength !== undefined) {
        node.maxlength = classified.maxlength;
    }
    if (dangerInfo.enabled && dangerInfo.text) {
        node.dangerMessage = dangerInfo.text;
    }
    if (inPopup) {
        node.inPopup = true;
    }
    return node;
}

/**
 * --- 采集目标窗体（及活动 Panel、Shadow DOM 与当前打开的浮层）的通用交互快照 ---
 * 无需业务逐个手写 ai-name，自动发现所有可见可交互元素，密码自动脱敏，保留 ai-danger 与排除区。
 * @param target 目标窗体、面板、控件或任务 ID
 * @param options 可选配置（是否包含业务命令列表）
 * @returns 通用交互快照结果
 */
export function collectSnapshot(
    target: TTarget,
    options: { 'includeCommands'?: boolean; } = {}
): TAutomationResult<ISnapshotResult> {
    const resolved = resolveForm(target);
    if (!resolved) {
        return lCommand.failure('unavailable', 'Target form is not available or has been closed');
    }

    const { panels, activeIds, byElement } = collectActivePanels(resolved);
    const rootRect = resolved.rootEl.getBoundingClientRect();
    const hasLayout = rootRect.width > 0 || rootRect.height > 0;

    const nodes: ISnapshotNode[] = [];
    const refs = new Map<string, IRefBinding>();
    const visited = new WeakSet<HTMLElement>();
    let seq = 0;

    const walk = (
        root: HTMLElement | ShadowRoot,
        stopAt: HTMLElement,
        inPopup: boolean,
        curPanel?: { 'panelId': string; 'panelPath': string; }
    ): void => {
        if (nodes.length >= MAX_SNAPSHOT_NODES) {
            return;
        }
        const children = Array.from(root.children);
        for (const child of children) {
            if (nodes.length >= MAX_SNAPSHOT_NODES) {
                return;
            }
            const isInteractiveSvg = child.tagName.toLowerCase() === 'svg' && child.hasAttribute('role');
            if ((!(child instanceof HTMLElement) && !isInteractiveSvg) || visited.has(child as HTMLElement)) {
                continue;
            }
            const htmlChild = child as HTMLElement;
            if (htmlChild.hasAttribute('data-cg-automation-ignore') || htmlChild.getAttribute('aria-hidden') === 'true') {
                continue;
            }
            if (htmlChild.hasAttribute('hidden') || htmlChild.style?.display === 'none' || htmlChild.style?.visibility === 'hidden') {
                continue;
            }
            const pid = htmlChild.getAttribute('data-cg-panel-id');
            if (pid && !activeIds.has(pid)) {
                continue;
            }
            if (typeof window !== 'undefined' && typeof window.getComputedStyle === 'function') {
                const cs = window.getComputedStyle(htmlChild);
                if (cs.display === 'none' || cs.visibility === 'hidden') {
                    continue;
                }
            }
            const nextPanel = byElement.get(htmlChild) ?? curPanel;
            const classified = classifyElement(htmlChild, stopAt, inPopup);
            if (classified && !visited.has(classified.targetEl)) {
                if (isElementVisible(classified.targetEl, stopAt, inPopup ? undefined : activeIds, hasLayout)) {
                    visited.add(classified.targetEl);
                    const ref = `e${++seq}`;
                    const node = buildNodeFromElement(ref, classified, stopAt, inPopup, nextPanel);
                    nodes.push(node);
                    refs.set(ref, {
                        'ref': ref,
                        'element': classified.targetEl,
                        'node': node,
                        'inPopup': inPopup,
                    });
                }
                if (classified.skipChildren) {
                    continue;
                }
            }
            if (!isInteractiveSvg) {
                if (htmlChild.shadowRoot) {
                    walk(htmlChild.shadowRoot, stopAt, inPopup, nextPanel);
                }
                walk(htmlChild, stopAt, inPopup, nextPanel);
            }
        }
    };

    // --- 1. 扫描目标窗体主内容区（自动穿透活动 Panel 与 Shadow DOM） ---
    walk(resolved.rootEl, resolved.rootEl, false);

    // --- 2. 扫描当前所有处于打开状态的系统浮层（下拉菜单、右键菜单、子菜单、日期面板等） ---
    const openPops = typeof lFormPopup.getOpenPops === 'function' ? lFormPopup.getOpenPops() : [];
    for (const pop of openPops) {
        if (!pop.isConnected || isAutomationIgnored(pop)) {
            continue;
        }
        walk(pop, pop, true);
    }

    const version = ++globalVersion;
    snapshotCache.set(resolved.formId, { 'version': version, 'refs': refs });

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
        const rawTitle = formCtrlProps['title'];
        formTitle = typeof rawTitle === 'string' && rawTitle
            ? rawTitle
            : (resolved.rootEl.querySelector<HTMLElement>('.cg-form-title')?.textContent?.trim() ?? '');
    }
    const formHash = typeof resolved.vroot['formHash'] === 'string' ? resolved.vroot['formHash'] : '';
    const recentNotices: IAutomationNotice[] = lFormState.getRecentFormNotices(8000, resolved.taskId).map(n => ({
        'kind': n.kind,
        ...(n.type ? { 'type': n.type } : {}),
        'message': n.message,
    }));
    const viewport = {
        'width': typeof window !== 'undefined' ? window.innerWidth : 0,
        'height': typeof window !== 'undefined' ? window.innerHeight : 0,
    };

    return {
        'ok': true,
        'data': {
            'version': version,
            'taskId': resolved.taskId,
            'formId': resolved.formId,
            'title': formTitle,
            'hash': formHash,
            'modal': hasModalLock(resolved),
            'loading': isFormLoading(resolved.formId),
            'viewport': viewport,
            'panels': panels,
            'commands': commands,
            'nodes': nodes,
            'tree': formatSnapshotTree(formTitle, formHash, nodes, recentNotices),
            ...(recentNotices.length ? { 'notices': recentNotices } : {}),
        },
    };
}

/**
 * --- 按 ref 或可读名称解析目标元素绑定（优先从最近快照命中，按 name 自动刷新快照） ---
 * @param target 目标窗体、面板或任务
 * @param ref 快照分配的引用（优先）
 * @param name 元素可读名称（次选）
 * @returns 成功返回绑定信息与所属窗体，失效返回 stale-ref 或 not-found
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

    if (ref) {
        const cached = snapshotCache.get(resolved.formId);
        const binding = cached?.refs.get(ref);
        if (!binding) {
            return lCommand.failure('stale-ref', `Reference "${ref}" was not found. Call snapshot() first.`);
        }
        if (!binding.element.isConnected) {
            return lCommand.failure('stale-ref', `Reference "${ref}" is no longer connected. Call snapshot() to refresh.`);
        }
        const freshNode: ISnapshotNode = {
            ...binding.node,
            'disabled': isElementDisabled(binding.element, binding.inPopup ? binding.element : resolved.rootEl),
            'readonly': isElementReadonly(binding.element),
            'rect': getElementRect(binding.element),
        };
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
        return lCommand.failure('invalid-input', 'Either "ref", "name", or coordinates ("x", "y") must be specified');
    }

    const snap = collectSnapshot(resolved.formId, { 'includeCommands': false });
    if (!snap.ok) {
        return snap;
    }
    const cached = snapshotCache.get(resolved.formId);
    if (!cached) {
        return lCommand.failure('not-found', `Element "${wanted}" was not found`);
    }

    // --- 优先匹配打开浮层中的条目（如刚弹出的下拉选项、右键菜单项），再匹配主窗体 ---
    const bindings = Array.from(cached.refs.values());
    const ordered = [
        ...bindings.filter(b => b.inPopup),
        ...bindings.filter(b => !b.inPopup),
    ];
    const lower = wanted.toLowerCase();
    const found = ordered.find(b => b.node.name === wanted)
        ?? ordered.find(b => b.node.name.toLowerCase() === lower)
        ?? ordered.find(b => b.node.placeholder?.toLowerCase() === lower)
        ?? ordered.find(b => b.node.name.toLowerCase().includes(lower))
        ?? ordered.find(b => b.node.placeholder?.toLowerCase().includes(lower));
    if (!found) {
        return lCommand.failure('not-found', `Element "${wanted}" was not found in the active view`);
    }
    return {
        'ok': true,
        'data': {
            ...found,
            'resolved': resolved,
        },
    };
}

/** --- 按视口坐标查找真实可交互目标元素（自动穿透自动化指针覆盖层 #cg-automation-layer） --- */
export function resolveElementAtPoint(
    resolved: IResolvedForm,
    x: number,
    y: number
): HTMLElement | null {
    if (typeof document === 'undefined') {
        return null;
    }
    const list = typeof document.elementsFromPoint === 'function'
        ? document.elementsFromPoint(x, y)
        : (typeof document.elementFromPoint === 'function' ? [document.elementFromPoint(x, y)].filter(Boolean) : []);
    for (const raw of list) {
        if (!(raw instanceof HTMLElement)) {
            continue;
        }
        if (raw.id === 'cg-automation-layer' || raw.closest('#cg-automation-layer')) {
            continue;
        }
        if (isAutomationIgnored(raw)) {
            continue;
        }
        return raw;
    }
    return resolved.rootEl;
}

/** --- 刷新单个元素的实时值与状态快照（纯标准 HTML / WAI-ARIA 读取） --- */
export function readElementLiveState(el: HTMLElement): {
    'value'?: string;
    'checked'?: boolean;
    'selected'?: boolean;
} {
    if (el.tagName === 'INPUT') {
        const inp = el as HTMLInputElement;
        const t = (inp.type || 'text').toLowerCase();
        if (t === 'password') {
            return { 'value': inp.value ? '***' : '' };
        }
        if (t === 'checkbox' || t === 'radio') {
            return { 'checked': inp.checked };
        }
        return { 'value': inp.value };
    }
    if (el.tagName === 'TEXTAREA') {
        return { 'value': (el as HTMLTextAreaElement).value };
    }
    if (el.tagName === 'SELECT') {
        const sel = el as HTMLSelectElement;
        return { 'value': sel.selectedOptions[0]?.textContent?.trim() ?? sel.value };
    }
    const ariaChecked = el.getAttribute('aria-checked');
    if (ariaChecked !== null) {
        return { 'checked': ariaChecked === 'true' };
    }
    const ariaPressed = el.getAttribute('aria-pressed');
    if (ariaPressed !== null) {
        return { 'checked': ariaPressed === 'true' };
    }
    const ariaSelected = el.getAttribute('aria-selected');
    if (ariaSelected === 'true') {
        return { 'selected': true };
    }
    const ariaVal = el.getAttribute('aria-valuenow');
    if (ariaVal !== null) {
        return { 'value': ariaVal };
    }
    const txt = normalizeText(el.textContent, 160);
    return txt ? { 'value': txt } : {};
}
