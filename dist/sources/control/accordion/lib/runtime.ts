import type Accordion from '../code';
import type AccordionItem from '../../accordion-item/code';

/** --- 当前页面内手风琴实例 ID 的自增序号 --- */
let sequence = 0;

/** --- 当前页面内手风琴标题与面板 ID 的随机前缀 --- */
const prefix = `cg-accordion-${Math.random().toString(36).slice(2)}`;

/**
 * --- 创建实例唯一的标题和面板标识 ---
 * @returns 唯一标识
 */
export function createId(): string {
    return `${prefix}-${++sequence}`;
}

/**
 * --- 去重并按模式限制展开项，保留未渲染的标识 ---
 * @param value 外部或内部展开项
 * @param multiple 是否允许多项
 * @returns 按输入顺序整理的展开项
 */
export function normalize(value: string[], multiple: boolean): string[] {
    const result = [...new Set(value.filter((item) => typeof item === 'string' && item.length > 0))];
    return multiple ? result : result.slice(0, 1);
}

/**
 * --- 处理用户切换及可取消事件 ---
 * @param parent 所属面板
 * @param item 直属子项
 * @returns 处理完成，取消或状态改变时不提交
 */
export function toggle(parent: Accordion, item: AccordionItem): void {
    if (!item.props.name || item.isDisabled || !parent.access.items?.has(item.element)) {
        return;
    }
    const multiple = parent.propBoolean('multiple');
    const value = normalize(parent.value, multiple);
    const model = [...parent.props.modelValue];
    const name = item.props.name;
    const expanded = !value.includes(name);
    let next: string[];
    if (expanded) {
        next = multiple ? [...value, name] : [name];
    }
    else {
        next = value.filter((entry) => entry !== name);
    }
    const detail = {
        'value': [...next],
        'name': name,
        'expanded': expanded,
    };
    const event = {
        'go': true,
        'detail': detail,
        preventDefault: function(): void {
            this.go = false;
        },
    };
    parent.emit('beforechange', event);
    // --- beforechange 期间若被取消、子项卸载或外部已改写状态，则放弃本次提交 ---
    const modelChanged = model.length !== parent.props.modelValue.length ||
        model.some((v, i) => v !== parent.props.modelValue[i]);
    const valueChanged = value.length !== parent.value.length ||
        value.some((v, i) => v !== parent.value[i]);
    if (!event.go || item.isDisabled || !parent.access.items?.has(item.element) ||
        item.props.name !== name || multiple !== parent.propBoolean('multiple') ||
        modelChanged || valueChanged) {
        return;
    }
    for (const child of parent.access.items.values()) {
        if (!next.includes(child.props.name)) {
            child.restoreFocus();
        }
    }
    parent.value = [...next];
    parent.emit('update:modelValue', [...next]);
    if (!parent.access.items?.has(item.element)) {
        return;
    }
    parent.emit('changed', {
        'detail': {
            'value': [...next],
            'name': item.props.name,
            'expanded': expanded,
        },
    });
}

/**
 * --- 按直属子项的 DOM 顺序移动焦点 ---
 * @param parent 所属面板
 * @param item 当前子项
 * @param key 方向或边界按键
 * @returns 处理完成
 */
export function move(parent: Accordion, item: AccordionItem, key: string): void {
    if (!parent.formFocus || !parent.access.items || !parent.refs.list) {
        return;
    }
    const items = Array.from(parent.refs.list.children)
        .map((element) => parent.access.items?.get(element as HTMLElement))
        .filter((entry): entry is AccordionItem => !!entry && !entry.isDisabled && !!entry.props.name);
    const index = items.indexOf(item);
    if (index < 0 || !items.length) {
        return;
    }
    let target = index;
    if (key === 'ArrowDown') {
        target = (index + 1) % items.length;
    }
    else if (key === 'ArrowUp') {
        target = (index + items.length - 1) % items.length;
    }
    else if (key === 'Home') {
        target = 0;
    }
    else if (key === 'End') {
        target = items.length - 1;
    }
    else {
        return;
    }
    items[target].refs.trigger?.focus();
}
