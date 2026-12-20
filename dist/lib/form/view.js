/**
 * Copyright 2007-2025 MAIYUN.NET
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   https://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */
import * as lControl from '../control';
import * as lDom from '../dom';
import * as lTool from '../tool';
import { AbstractComponent } from './abstract-component';
import { notify } from './notification';
/** --- 单个任务最多保留的隔离视图缓存条数，防止动态弹窗文案无限累积 --- */
const PREPARED_VIEW_CACHE_LIMIT = 200;
/** --- 按任务、路径、布局与样式源码缓存隔离后的视图结果（LRU 有界） --- */
const preparedViewCache = new WeakMap();
/**
 * --- 隔离视图布局与样式，按任务和源码复用结果 ---
 * @param task 所属任务
 * @param path 资源基准路径
 * @param layout 布局源码
 * @param style 样式源码
 * @returns 隔离后的布局、样式和前缀；处理失败时拒绝
 */
export function prepareView(task, path, layout, style) {
    let taskCache = preparedViewCache.get(task);
    if (!taskCache) {
        taskCache = new Map();
        preparedViewCache.set(task, taskCache);
    }
    const cacheKey = `${path}\0${layout}\0${style}`;
    const cached = taskCache.get(cacheKey);
    if (cached) {
        taskCache.delete(cacheKey);
        taskCache.set(cacheKey, cached);
        return cached;
    }
    const preparing = (async () => {
        let prep = '';
        let scopedStyle = style;
        if (scopedStyle) {
            const prepResult = lTool.stylePrepend(scopedStyle);
            prep = prepResult.prep;
            scopedStyle = await lTool.styleUrl2DataUrl(`${path}/`, prepResult.style, (filePath) => task.app.package.getContent(filePath));
        }
        let scopedLayout = lTool.purify(layout);
        scopedLayout = lTool.layoutAddTagClassAndReTagName(scopedLayout, true);
        const prepList = [`cg-task${task.id}_`];
        if (prep) {
            prepList.push(prep);
        }
        scopedLayout = lTool.layoutClassPrepend(scopedLayout, prepList);
        scopedLayout = lTool.eventsAttrWrap(scopedLayout);
        if (scopedLayout.includes('@click="')) {
            scopedLayout = scopedLayout.replaceAll('@click="', '@tap="');
        }
        return {
            'layout': scopedLayout,
            'style': scopedStyle,
            'prep': prep,
        };
    })();
    if (taskCache.size >= PREPARED_VIEW_CACHE_LIMIT) {
        const oldestKey = taskCache.keys().next().value;
        if (oldestKey !== undefined) {
            taskCache.delete(oldestKey);
        }
    }
    taskCache.set(cacheKey, preparing);
    return preparing.catch((err) => {
        if (taskCache.get(cacheKey) === preparing) {
            taskCache.delete(cacheKey);
        }
        return Promise.reject(err instanceof Error ? err : new Error(String(err)));
    });
}
/**
 * --- 构建窗体或面板的局部组件定义 ---
 * @param task 所属任务
 * @param formId 所属窗体 ID
 * @param findex 窗体创建序号
 * @param componentClasses 要注册的组件类
 * @param panelId 所属面板 ID
 * @param chain 当前递归构建链
 * @returns 组件定义；源码无效或构建失败时拒绝
 */
export async function buildLocalComponents(task, formId, findex, componentClasses, panelId, chain = []) {
    const names = Object.keys(componentClasses);
    if (!names.length) {
        return {};
    }
    // --- 先做同步合法性与环引用检查，再并行读取各局部组件资源 ---
    const preparedList = [];
    for (const name of names) {
        if (!/^[a-z][a-z0-9]*(?:-[a-z0-9]+)+$/.test(name)) {
            return Promise.reject(new Error(`The component name must be lowercase kebab-case and contain "-".\nName: ${name}`));
        }
        const cls = componentClasses[name];
        if (chain.includes(cls)) {
            return Promise.reject(new Error(`Circular local component registration.\nName: ${name}`));
        }
        Object.defineProperty(cls.prototype, 'taskId', {
            get: () => task.id,
            'configurable': true,
        });
        const component = new cls();
        const filename = component.filename;
        if (!filename) {
            return Promise.reject(new Error(`The component filename is empty.\nName: ${name}`));
        }
        preparedList.push({
            'name': name,
            'cls': cls,
            'component': component,
            'filename': filename,
            'path': filename.slice(0, filename.lastIndexOf('/')),
        });
    }
    const builtEntries = await Promise.all(preparedList.map(async (entry) => {
        const { name, cls, component, filename, path } = entry;
        const [layoutSource, styleSource] = await Promise.all([
            task.app.package.getContent(`${filename.slice(0, -2)}xml`),
            task.app.package.getContent(`${filename.slice(0, -2)}css`),
        ]);
        if (typeof layoutSource !== 'string') {
            return Promise.reject(new Error(`The component layout was not found.\nFile: ${filename.slice(0, -2)}xml`));
        }
        const prepared = await prepareView(task, path, layoutSource, typeof styleSource === 'string' ? styleSource : '');
        let layout = prepared.layout;
        if (layout.includes('<teleport')) {
            layout = lTool.teleportGlue(layout);
            if (panelId) {
                layout = layout.replaceAll(' data-cg-pop data-cg-pop-none', ` data-cg-panel-owner="${panelId}" data-cg-pop data-cg-pop-none`);
            }
        }
        if (prepared.style) {
            lDom.pushStyle(task.id, prepared.style, 'form', formId, panelId);
        }
        const baseControls = lControl.buildComponents(task.id, path);
        if (!baseControls) {
            return Promise.reject(new Error(`Build controls failed.\nComponent: ${name}`));
        }
        const childComponents = await buildLocalComponents(task, formId, findex, component.components, panelId, [...chain, cls]);
        const childNames = Object.keys(childComponents);
        let controls = baseControls;
        if (childNames.length) {
            controls = { ...baseControls };
            for (const childName of childNames) {
                if (controls[childName]) {
                    return Promise.reject(new Error(`The component name conflicts with a control.\nName: ${childName.slice(3)}`));
                }
                controls[childName] = childComponents[childName];
            }
        }
        const props = {};
        for (const key in component.props) {
            const val = component.props[key];
            props[key] = {
                'default': val !== null && typeof val === 'object' ? () => lTool.clone(val) : val,
            };
        }
        const idata = {};
        let access = null;
        for (const item of Object.entries(component)) {
            if (['components', 'emits', 'packageFiles', 'props', 'slots'].includes(item[0])) {
                continue;
            }
            if (item[0] === 'access') {
                access = item[1];
                continue;
            }
            idata[item[0]] = item[1];
        }
        const prot = lTool.getClassPrototype(component);
        const methods = prot.method;
        const computed = prot.access;
        computed.controlName = createReadonlyComputed(name, 'controlName', name);
        computed.taskId = createReadonlyComputed(task.id, 'taskId', name);
        computed.formId = createReadonlyComputed(formId, 'formId', name);
        computed.findex = createReadonlyComputed(findex, 'findex', name);
        computed.path = createReadonlyComputed(path, 'path', name);
        computed.prep = createReadonlyComputed(prepared.prep, 'prep', name);
        const hasBeforeCreate = methods.onBeforeCreate !== AbstractComponent.prototype.onBeforeCreate;
        const hasCreated = methods.onCreated !== AbstractComponent.prototype.onCreated;
        const hasBeforeMount = methods.onBeforeMount !== AbstractComponent.prototype.onBeforeMount;
        const hasMounted = methods.onMounted !== AbstractComponent.prototype.onMounted;
        const hasBeforeUpdate = methods.onBeforeUpdate !== AbstractComponent.prototype.onBeforeUpdate;
        const hasUpdated = methods.onUpdated !== AbstractComponent.prototype.onUpdated;
        const hasBeforeUnmount = methods.onBeforeUnmount !== AbstractComponent.prototype.onBeforeUnmount;
        const hasUnmounted = methods.onUnmounted !== AbstractComponent.prototype.onUnmounted;
        return {
            'key': `cg-${name}`,
            'definition': {
                'template': layout,
                'components': controls,
                'props': props,
                'emits': component.emits,
                data: function () {
                    return lTool.clone(idata);
                },
                'methods': methods,
                'computed': computed,
                'beforeCreate': hasBeforeCreate ? methods.onBeforeCreate : undefined,
                created: function () {
                    this.props = this.$props;
                    this.slots = this.$slots;
                    if (access) {
                        this.access = lTool.clone(access);
                    }
                    if (hasCreated) {
                        this.onCreated();
                    }
                },
                'beforeMount': hasBeforeMount ? methods.onBeforeMount : undefined,
                'mounted': hasMounted ? async function () {
                    await this.$nextTick();
                    await this.onMounted();
                } : undefined,
                'beforeUpdate': hasBeforeUpdate ? methods.onBeforeUpdate : undefined,
                'updated': hasUpdated ? async function () {
                    await this.$nextTick();
                    await this.onUpdated();
                } : undefined,
                'beforeUnmount': hasBeforeUnmount ? methods.onBeforeUnmount : undefined,
                'unmounted': hasUnmounted ? async function () {
                    await this.$nextTick();
                    await this.onUnmounted();
                } : undefined,
            },
        };
    }));
    const rtn = {};
    for (const item of builtEntries) {
        rtn[item.key] = item.definition;
    }
    return rtn;
}
/**
 * --- 构造局部组件的只读系统计算属性，禁止业务代码改写 ---
 * @param value 固定返回值
 * @param field 系统属性名
 * @param componentName 所属局部组件名
 * @returns Vue 计算属性定义
 */
function createReadonlyComputed(value, field, componentName) {
    return {
        get: function () {
            return value;
        },
        set: function () {
            notify({
                'title': 'Error',
                'content': `The software tries to modify the system variable "${field}".\nComponent: ${componentName}`,
                'type': 'danger',
            });
        },
    };
}
