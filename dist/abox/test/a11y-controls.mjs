import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const controlsDir = path.resolve(__dirname, '../../sources/control');

/** --- 无需 ARIA 语义的画布/三方内核/纯布局滚动/防自动化验证码控件白名单 --- */
const ENGINE_OR_CONTAINER_CONTROLS = new Set([
    'arteditor',
    'box',
    'captcha',
    'desc-row',
    'dialog',
    'eflow',
    'flow',
    'html',
    'imgviewer',
    'label',
    'map',
    'mdeditor',
    'menulist',
    'monaco',
    'mpegts',
    'panzoom',
    'task',
    'tip',
    'video',
    'xterm',
]);

/** --- 原生 HTML 交互标签或已内置标准 WAI-ARIA 的 ClickGo 子控件标签 --- */
const SEMANTIC_TAGS = new Set([
    'button', 'input', 'textarea', 'select', 'a',
    'cg-button', 'cg-link', 'cg-select', 'cg-check', 'cg-switch', 'cg-radio',
    'cg-text', 'cg-number', 'cg-slider', 'cg-menulist-item', 'cg-menu-item',
    'cg-nav-item', 'cg-date', 'cg-daterange', 'cg-levelselect', 'cg-list',
    'cg-greatlist', 'cg-greatselect', 'cg-colorist', 'cg-stab-item',
]);

/** --- 允许不标 role 的纯冒泡代理/遮罩背景/内层文字容器（按 control:class 显式备案，防止漏网） --- */
const NON_BUTTON_CLICK_ALLOWLIST = new Set([
    'button:inner',
    'chat:msg-surface',
    'chat:process-note',
    'chat:attach-img-card',
    'chat:attach-file-card',
    'drawer:wrap',
    'menulist-item:hover',
    'nav:menuwrap',
]);

/** --- 安全匹配带引号属性（兼容属性表达式中出现 `>=`、`>`）的开始标签 --- */
const TAG_RE = /<([a-zA-Z0-9-]+)((?:"[^"]*"|'[^']*'|[^>"'])*)>/g;

const dirs = (await readdir(controlsDir, { withFileTypes: true }))
    .filter(d => d.isDirectory())
    .map(d => d.name)
    .sort();

const audited = [];
const missingAriaControls = [];
const unannotatedClicks = [];
const iconOnlyWithoutLabel = [];

for (const name of dirs) {
    const layoutPath = path.join(controlsDir, name, 'layout.html');
    let html = '';
    try {
        html = await readFile(layoutPath, 'utf8');
    }
    catch {
        continue;
    }

    let interactiveTags = 0;
    let semanticTags = 0;

    for (const match of html.matchAll(TAG_RE)) {
        const tag = match[1].toLowerCase();
        const attrs = match[2];
        const hasClick = /@click\b/.test(attrs);
        const hasPointerDown = /@pointerdown\b/.test(attrs);
        if (!hasClick && !hasPointerDown) {
            continue;
        }
        ++interactiveTags;
        const isSemantic = SEMANTIC_TAGS.has(tag) || /(?:^|\s):?role=/.test(attrs);
        if (isSemantic) {
            ++semanticTags;
            if (!ENGINE_OR_CONTAINER_CONTROLS.has(name) &&
                /(?:^|\s)role="button"/.test(attrs) &&
                !/(?:^|\s):?aria-label=/.test(attrs)) {
                const startIdx = (match.index ?? 0) + match[0].length;
                const rest = html.slice(startIdx, startIdx + 240);
                const closeIdx = rest.indexOf(`</${tag}>`);
                const inner = closeIdx >= 0 ? rest.slice(0, closeIdx) : rest;
                if (inner.includes('<slot')) {
                    continue;
                }
                const stripped = inner
                    .replace(/<svg[\s\S]*?<\/svg>/gi, '')
                    .replace(/<cg-icon[\s\S]*?<\/cg-icon>/gi, '')
                    .replace(/<[^>]+>/g, '')
                    .trim();
                if (!stripped) {
                    iconOnlyWithoutLabel.push(`${name}: <${tag}${attrs.slice(0, 80)}>`);
                }
            }
            continue;
        }
        // 对非白名单 UI 控件上的所有裸 @click 元素做严格告警
        if (hasClick && !ENGINE_OR_CONTAINER_CONTROLS.has(name)) {
            const clsMatch = attrs.match(/(?:^|\s)class="([^"]+)"/);
            const firstCls = clsMatch ? clsMatch[1].trim().split(/\s+/)[0] : '';
            if (!NON_BUTTON_CLICK_ALLOWLIST.has(`${name}:${firstCls}`)) {
                unannotatedClicks.push(`${name}: <${tag}${attrs.slice(0, 90)}>`);
            }
        }
    }

    if (interactiveTags === 0) {
        continue;
    }

    const isEngine = ENGINE_OR_CONTAINER_CONTROLS.has(name);
    audited.push({ name, interactiveTags, semanticTags, isEngine });
    if (!isEngine && semanticTags === 0) {
        missingAriaControls.push(name);
    }
}

assert.deepEqual(missingAriaControls, [], `Standard UI controls with zero WAI-ARIA: ${missingAriaControls.join(', ')}`);
assert.deepEqual(unannotatedClicks, [], `Standard UI controls with unannotated @click:\n${unannotatedClicks.join('\n')}`);
assert.deepEqual(iconOnlyWithoutLabel, [], `Icon-only role="button" missing aria-label:\n${iconOnlyWithoutLabel.join('\n')}`);

const uiCount = audited.filter(c => !c.isEngine).length;
const engineCount = audited.filter(c => c.isEngine).length;
console.log(`A11y control audit passed: ${uiCount}/${uiCount} standard UI controls verified (${engineCount} engine/container controls excluded), 0 unannotated @click, 0 unlabelled icon buttons.`);
