/**
 * Copyright 2007-2025 MAIYUN.NET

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
import * as clickgo from '../clickgo';
import * as lCore from './core';
import * as lZip from './zip';
import * as lTool from './tool';
import * as lTask from './task';
import * as lDom from './dom';
import * as lForm from './form';
import * as lFs from './fs';

/** --- 系统级 ID --- */
let sysId = '';

/** --- task -> path 的控件组件定义缓存，跨窗体复用并保留 Vue 模板编译缓存 --- */
const componentCache = new Map<string, Map<string, Record<string, any>>>();

/** --- 控件根 DOM 到当前活跃 AbstractControl 实例的弱引用索引，供自动化与诊断按元素反查 --- */
const controlInstances = new WeakMap<Element, AbstractControl>();

/** --- 窗体或高危/语义标注控件首次挂载时的框架级通知钩子 --- */
let semanticMountHandler: ((taskId: string) => void) | null = null;

/**
 * --- 按控件根 DOM 获取对应的活跃 AbstractControl 实例 ---
 * @param el 控件根元素
 * @returns 控件实例或 null
 */
export function getControlInstance(el: HTMLElement): AbstractControl | null {
    return controlInstances.get(el) ?? null;
}

/** --- 记录已挂载控件实例并触发自动化命令挂载通知；任意窗体或标注元素挂载即暴露 clickgo.ui.* --- */
function trackMountedControl(vue: lCore.IVue): void {
    const element = vue.element;
    if (!(element instanceof Element)) {
        return;
    }
    controlInstances.set(element, vue as unknown as AbstractControl);
    if (semanticMountHandler && (
        element.getAttribute('data-cg-control') === 'form'
        || element.hasAttribute('ai-name')
        || element.hasAttribute('data-cg-ai-name')
        || element.hasAttribute('ai-danger')
        || element.hasAttribute('data-cg-ai-danger')
    )) {
        semanticMountHandler(vue.taskId);
    }
}

/**
 * --- 注册语义控件挂载通知回调（供 automation 自动挂接保留命令使用） ---
 * @internal
 * @param handler 回调或 null
 * @returns 无返回值
 */
export function setSemanticMountHandler(handler: ((taskId: string) => void) | null): void {
    semanticMountHandler = handler;
}

/**
 * --- 初始化系统级 ID，仅能设置一次 ---
 * @param id 系统级 ID
 */
export function initSysId(id: string): void {
    if (sysId) {
        return;
    }
    sysId = id;
}

/**
 * --- 清理任务的控件组件定义缓存 ---
 * @param taskId 任务 ID
 */
export function clearComponents(taskId: string): void {
    componentCache.delete(taskId);
}

/**
 * --- 递归判断插槽 VNode 列表是否包含可渲染内容（非空白文本、元素、组件或非空片段），忽略注释与空文本 ---
 * @param nodes 插槽返回的 VNode 列表
 * @returns 是否存在至少一个可见节点
 */
export function hasRenderableSlotNodes(nodes: unknown[]): boolean {
    if (!Array.isArray(nodes)) {
        return false;
    }
    const vue = clickgo.modules.vue;
    for (const node of nodes) {
        if (node === null || node === undefined || typeof node === 'boolean') {
            continue;
        }
        if (typeof node === 'string') {
            if (node.trim() !== '') {
                return true;
            }
            continue;
        }
        if (typeof node === 'number') {
            return true;
        }
        if (typeof node !== 'object') {
            continue;
        }
        const vnode = node as { 'type'?: unknown; 'children'?: unknown; };
        const type = vnode.type;
        if (type === vue?.Comment || (typeof type === 'symbol' && type.description === 'v-cmt')) {
            continue;
        }
        if (type === vue?.Text || (typeof type === 'symbol' && type.description === 'v-txt')) {
            if (typeof vnode.children === 'string' && vnode.children.trim() !== '') {
                return true;
            }
            continue;
        }
        if (type === vue?.Fragment || (typeof type === 'symbol' && type.description === 'v-fgt')) {
            if (Array.isArray(vnode.children) && hasRenderableSlotNodes(vnode.children)) {
                return true;
            }
            continue;
        }
        if (type === vue?.Static || (typeof type === 'symbol' && type.description === 'v-stc')) {
            if (typeof vnode.children === 'string' && vnode.children.trim() !== '') {
                return true;
            }
            continue;
        }
        if (type !== undefined && type !== null) {
            return true;
        }
    }
    return false;
}

/** --- 控件的抽象类 --- */
export abstract class AbstractControl {

    /** --- 当前文件在包内的路径 --- */
    public get filename(): string {
        // --- pack 时系统自动在继承类中重写本函数 ---
        return '';
    }

    // --- init 中以下参数记得设置 ---

    /** --- 当前的窗体创建的位数 --- */
    public get findex(): number {
        // --- 窗体创建时继承时重写本函数 ---
        return 0;
    }

    /** --- 当前的控件名称 --- */
    public get controlName(): string {
        // --- init 中系统自动去重写本函数 ---
        return '';
    }

    /** --- 当前组件所在的任务 ID --- */
    public get taskId(): string {
        // ---  init 中系统自动重写本函数 ---
        return '';
    }

    /** --- 当前组件所在的窗体 ID --- */
    public get formId(): string {
        // --- buildComponents 时会重写本函数 ---
        return '';
    }

    /** --- 当前控件所在运行窗体的包内路径不以 / 结尾 --- */
    public get path(): string {
        // --- buildComponents 时会重写本函数 ---
        return '';
    }

    /** --- 样式独占前缀 --- */
    public get prep(): string {
        // --- init 时会重写本函数 ---
        return '';
    }

    /** --- 获取当前的 HTML DOM --- */
    public get element(): HTMLElement {
        // --- Vue 内部属性 ---
        return (this as any).$el;
    }

    // --- init 止 ---

    /** --- root form --- */
    private _rootForm: (lForm.AbstractForm & Record<string, any>) | null = null;

    /** --- 当前控件所在窗体的窗体对象 --- */
    public get rootForm(): lForm.AbstractForm & Record<string, any> {
        if (!this._rootForm) {
            // --- 获取根组件 ---
            this._rootForm = this.parentByName('root') as any;
            if (!this._rootForm) {
                lForm.notify({
                    'title': 'Error',
                    'content': `The "rootForm" is not ready yet.\nFile: "${this.controlName}".`,
                    'type': 'danger'
                });
            }
        }
        return this._rootForm!;
    }

    /** --- 当前组件是否是别的组件的子组件，仅仅是包裹在组件的 layout 初始化中的才算 --- */
    private readonly _rootControl: (AbstractControl & Record<string, any>) | null = null;

    /** --- 当前组件如果在开发控件层面被包裹了，则可以获取到包裹他的组件对象 --- */
    public get rootControl(): (AbstractControl & Record<string, any>) | null {
        return this._rootControl;
    }

    /**
     * --- 当前窗体是否有焦点 ---
     */
    public get formFocus(): boolean {
        return this.rootForm?.formFocus ?? false;
    }

    /** --- 获取当前语言名 --- */
    public get locale(): string {
        const task = lTask.getOrigin(this.taskId);
        return lTool.logicalOr(task?.locale.lang ?? '', lCore.config.locale);
    }

    /** --- 当前语言的标准 HTML lang 标签 --- */
    public get localeTag(): string {
        return lTool.lang.getTag(this.locale);
    }

    /** --- 当前语言的书写方向 --- */
    public get localeDirection(): 'ltr' | 'rtl' {
        return lTool.lang.getDirection(this.locale);
    }

    /**
     * --- 获取语言内容 ---
     */
    public get l(): (key: string, data?: string[]) => string {
        return (key: string, data?: string[]): string => {
            const localeData = (this as any).localeData;
            const loc = localeData?.[this.locale]?.[key] ?? localeData?.['en']?.[key] ?? '[LocaleError]' + key;
            if (!data) {
                return loc;
            }
            let i: number = -1;
            return loc.replace(/\?/g, function() {
                ++i;
                if (!data[i]) {
                    return '';
                }
                return data[i];
            });
        };
    }

    /**
     * --- 获取窗体语言内容 ---
     */
    public get fl(): (key: string, data?: string[]) => string {
        return (key: string, data?: string[]): string => {
            if (!key.startsWith('l:')) {
                return key;
            }
            return this.rootForm.l(key.slice(2), data, true);
        };
    }

    /** --- layout 中 :class 的转义 --- */
    public get classPrepend(): (cla: any) => string {
        return (cla: any): string => {
            if (typeof cla !== 'string') {
                return cla;
            }
            // --- 控件没有样式表，则除了主题样式外，class 将不进行设置 ---
            if (cla.startsWith('fa-')) {
                return `${cla}`;
            }
            return `cg-theme-task${this.taskId}-${this.controlName}_${cla}${this.prep ? (' ' + this.prep + cla) : ''}`;
        };
    }

    /** --- 获取 alignH 的 css 属性模式，请确保 props.alignH 存在 --- */
    public get alignHComp(): string | undefined {
        if (!(this.props as any).alignH) {
            return undefined;
        }
        switch ((this.props as any).alignH) {
            case 'center': {
                return 'center';
            }
            case 'start': {
                return 'flex-start';
            }
            case 'left': {
                return this.localeDirection === 'rtl' ? 'flex-end' : 'flex-start';
            }
            case 'right': {
                return this.localeDirection === 'rtl' ? 'flex-start' : 'flex-end';
            }
        }
        return 'flex-end';
    }

    /** --- 获取 alignH 的 css 属性模式，请确保 props.alignH 存在 --- */
    public get alignVComp(): string | undefined {
        if (!(this.props as any).alignV) {
            return undefined;
        }
        switch ((this.props as any).alignV) {
            case 'center': {
                return 'center';
            }
            case 'top':
            case 'start': {
                return 'flex-start';
            }
        }
        return 'flex-end';
    }

    /**
     * --- 监视变动 ---
     * @param name 监视的属性或 prop 值
     * @param cb 回调
     * @param opt 参数
     */
    public watch<T extends this & this['props'], TK extends keyof T, TR>(
        name: TK | (() => TR),
        cb: (val: T[TK] & TR, old: T[TK] & TR) => void | Promise<void>,
        opt: {
            'immediate'?: boolean;
            'deep'?: boolean;
        } = {}
    ): () => void {
        return (this as any).$watch(name, cb, opt);
    }

    /**
     * --- 获取 refs 情况 ---
     */
    public get refs(): Record<string, HTMLElement & AbstractControl & Record<string, any>> {
        return (this as any).$refs;
    }

    /**
     * --- 等待渲染 ---
     */
    public get nextTick(): () => Promise<void> {
        return (this as any).$nextTick;
    }

    /**
     * --- 判断当前事件可否执行 ---
     * @param e 鼠标、触摸、键盘事件
     */
    public allowEvent(e: PointerEvent | KeyboardEvent): boolean {
        const r = clickgo.modules.pointer.allowEvent(e);
        return r;
    }

    /**
     * --- 触发系统方法 ---
     * @param name 方法名
     * @param param1 参数1
     * @param param2 参数2
     */
    public async trigger(name: lCore.TGlobalEvent, param1: boolean | Error | string = '', param2: string = ''): Promise<void> {
        if (!['formTitleChanged', 'formIconChanged', 'formStateMinChanged', 'formStateMaxChanged', 'formShowChanged'].includes(name)) {
            return;
        }
        await lCore.trigger(name, this.taskId, this.formId, param1, param2);
    }

    // --- 以下为 control 有，但窗体没有 ---

    /** --- 组件内部文件，由系统重写 --- */
    public readonly packageFiles: Record<string, Blob | string> = {};

    /** --- 组件参数，由用户定义重写 --- */
    public readonly props = {};

    /** --- 组件参数，由用户定义重写 --- */
    public readonly emits: Record<string, null | ((payload: any) => boolean)> = {};

    /** --- 组件的子插槽 --- */
    public readonly slots: Record<string, () => any[]> = {};

    /** --- 获取某插槽所有子类 --- */
    public get slotsAll() {
        return (name: string): any[] => {
            if (!this.slots[name]) {
                return [];
            }
            const ls = this.slots[name]();
            const rtn: any[] = [];
            for (const slot of ls) {
                if (!slot.props) {
                    if ((typeof slot.children !== 'string') && slot.children.length) {
                        for (const item of slot.children) {
                            rtn.push(item);
                        }
                    }
                    continue;
                }
                rtn.push(slot);
            }
            return rtn;
        };
    }

    /**
     * --- 判断指定插槽是否存在可渲染内容（非空白文本、元素、组件或非空片段），忽略注释与空文本 ---
     * @returns 按插槽名判断是否存在可见内容的函数
     */
    public get hasSlot() {
        return (name: string = 'default'): boolean => {
            if (!this.slots[name]) {
                return false;
            }
            return hasRenderableSlotNodes(this.slots[name]());
        };
    }

    /** --- 获取 props 中的 boolean 类型的值 --- */
    public get propBoolean() {
        return (name: keyof this['props']): boolean => {
            return lTool.getBoolean((this.props as any)[name]);
        };
    }

    /** --- 获取 props 中的 number 类型的值 --- */
    public get propNumber() {
        return (name: keyof this['props']): number => {
            return lTool.getNumber((this.props as any)[name]);
        };
    }

    /** --- 获取 props 中的 int 类型的值 --- */
    public get propInt() {
        return (name: keyof this['props']): number => {
            return Math.round(this.propNumber(name));
        };
    }

    /** --- 获取 props 中的 array 类型的值 --- */
    public get propArray() {
        return (name: keyof this['props']): any[] => {
            return lTool.getArray((this.props as any)[name]);
        };
    }

    /**
     * --- 向上反应事件 ---
     * @param name 事件名
     * @param v 事件值
     */
    public emit(name: string, ...v: string | any): void {
        (this as any).$emit(name, ...v);
    }

    /**
     * --- 获取上层控件 ---
     */
    public get parent(): AbstractControl & lForm.AbstractForm & Record<string, any> {
        return (this as any).$parent;
    }

    /**
    * --- 根据 control name 查询上层控件 ---
    */
    public get parentByName() {
        return (controlName: string): (AbstractControl & Record<string, any>) | null => {
            let parent = (this as any).$parent;
            while (true) {
                if (!parent) {
                    return null;
                }
                if (parent.controlName === controlName) {
                    return parent;
                }
                parent = parent.$parent;
            }
        };
    }

    /**
    * --- 根据 control access 查询上层控件 ---
    */
    public get parentByAccess() {
        return (name: string, val: string): (AbstractControl & Record<string, any>) | null => {
            let parent = (this as any).$parent;
            while (true) {
                if (!parent) {
                    return null;
                }
                if (!parent.access) {
                    parent = parent.$parent;
                    continue;
                }
                if (parent.access[name] === val) {
                    return parent;
                }
                parent = parent.$parent;
            }
        };
    }

    // --- 控件响应事件，都可由用户重写 ---

    public onBeforeCreate(): void | Promise<void> {
        return;
    }

    public onCreated(): void | Promise<void> {
        return;
    }

    public onBeforeMount(): void | Promise<void> {
        return;
    }

    /** --- 控件挂载好后触发 --- */
    public onMounted(): void | Promise<void> {
        return;
    }

    public onBeforeUpdate(): void | Promise<void> {
        return;
    }

    public onUpdated(): void | Promise<void> {
        return;
    }

    public onBeforeUnmount(): void | Promise<void> {
        return;
    }

    public onUnmounted():  void | Promise<void> {
        return;
    }

}

/**
 * --- 将 cgc 文件 blob 转换为 control 对象 ---
 * @param blob 文件 blob
 */
export async function read(blob: Blob): Promise<false | TControlPackage> {
    const z = await lZip.get(blob);
    if (!z) {
        return false;
    }
    /** --- 要返回的 control pkg 对象 --- */
    const controlPkg: TControlPackage = {};

    // --- 读取包 ---
    const list = z.readDir('/');
    for (const sub of list) {
        if (sub.isFile) {
            continue;
        }
        const configContent = await z.getContent('/' + sub.name + '/config.json');
        if (!configContent) {
            lForm.notify({
                'title': 'Error',
                'content': `Control file not found.\nFile: "${'/' + sub.name + '/config.json'}".`,
                'type': 'danger'
            });
            continue;
        }
        // --- 读取本条控件内容 ---
        const config: IControlConfig = JSON.parse(configContent);
        controlPkg[config.name] = {
            'type': 'control',
            'config': config,
            'files': {}
        };
        // --- 读取控件包文件 ---
        const list = z.readDir('/' + sub.name + '/', {
            'hasChildren': true
        });
        for (const file of list) {
            const pre = file.path.slice(config.name.length + 1);
            const mime = lTool.getMimeByPath(file.name);
            if (['txt', 'json', 'js', 'css', 'xml', 'html'].includes(mime.ext)) {
                const fab = await z.getContent(file.path + file.name, 'string');
                if (!fab) {
                    continue;
                }
                controlPkg[config.name].files[pre + file.name] = fab.replace(/^\ufeff/, '');
            }
            else {
                const fab = await z.getContent(file.path + file.name, 'arraybuffer');
                if (!fab) {
                    continue;
                }
                controlPkg[config.name].files[pre + file.name] = new Blob([fab], {
                    'type': mime.mime
                });
            }
        }
    }
    return controlPkg;
}

/**
 * --- 任务创建过程中，需要对 control 进行先行初始化，并将样式表插入到实际的任务 DOM 中 ---
 * @param taskId 要处理的任务 ID
 */
export async function init(taskId: string, opt: {
    /**
     * --- 控件加载进度 ---
     * @param loaded 已加载
     * @param total 总数
     * @param path 已加载的控件路径
     */
    progress?: (loaded: number, total: number, path: string) => void | Promise<void>;
} = {}): Promise<number> {
    const task = lTask.getOrigin(taskId);
    if (!task) {
        return -1;
    }
    /**
     * --- 处理控件包加载失败 ---
     * @param path 控件包路径
     * @returns 控件初始化错误码
     */
    const failLoad = async (path: string): Promise<number> => {
        const info = `Control package failed to load.\nTask id: ${task.id}\nPath: ${path}\nReason: The package is missing, invalid, or corrupted.`;
        const error = new Error(info);
        lForm.notify({
            'title': 'Error',
            'content': info,
            'type': 'danger'
        });
        await lCore.trigger('error', task.id, '', error, info);
        return -5;
    };
    clearComponents(taskId);
    let loaded = 0;
    const queued = new Set<string>();
    const packages: Array<{ 'path': string; 'file': Promise<Blob | string | null>; }> = [];
    /** --- 规范化控件包路径，支持绝对路径与相对当前控件包的路径 --- */
    const normalizePath = (rawPath: string, base: string): string => {
        let p = rawPath.trim();
        if (!p.endsWith('.cgc')) {
            p += '.cgc';
        }
        return lTool.urlResolve(base, p);
    };
    /** --- 按序入队并去重，同时立即触发并行读取 --- */
    const enqueue = (rawPath: string, base: string, insertAt?: number): boolean => {
        const trimmed = rawPath.trim();
        if (!trimmed) {
            return false;
        }
        const normalized = normalizePath(trimmed, base);
        if (queued.has(normalized)) {
            return false;
        }
        queued.add(normalized);
        const entry = {
            'path': normalized,
            'file': lFs.getContent(taskId, normalized).catch(() => null),
        };
        if (insertAt === undefined) {
            packages.push(entry);
        }
        else {
            packages.splice(insertAt, 0, entry);
        }
        return true;
    };
    // --- 包读取可并行，注册仍按配置顺序，保留同名控件和样式的覆盖顺序 ---
    for (const rawPath of task.app.config.controls) {
        enqueue(rawPath, '/');
    }
    for (let pkgIndex = 0; pkgIndex < packages.length; ++pkgIndex) {
        const pkg = packages[pkgIndex];
        const path = pkg.path;
        const file = await pkg.file;
        if (file && typeof file !== 'string') {
            const c = await read(file);
            if (c) {
                let insertAt = pkgIndex + 1;
                for (const name in c) {
                    /** --- 控件组件中的单项 --- */
                    const item = c[name];
                    // --- 控件自身声明的依赖包插在当前包之后，既避免重复打包，又不覆盖应用后续显式配置的同名控件 ---
                    if (item.config.controls?.length) {
                        for (const dep of item.config.controls) {
                            if (enqueue(dep, path, insertAt)) {
                                ++insertAt;
                            }
                        }
                    }
                    /** --- 样式唯一前缀 --- */
                    let prep: string = '';
                    // --- 组装预加载 control 对象 ---
                    task.controls[name] = {
                        'layout': '',

                        'files': item.files,
                        'config': item.config,

                        'props': {},
                        'emits': {},
                        'data': {},
                        'access': {},
                        'methods': {},
                        'computed': {},
                    };
                    // --- 要创建的控件的 layout ---
                    task.controls[name].layout = item.files[item.config.layout + '.html'] as string;
                    if (task.controls[name].layout === undefined) {
                        // --- 控件没有 layout 那肯定不能用 ---
                        return -2;
                    }
                    // --- 给 layout 增加 data-cg-control-xxx ---
                    task.controls[name].layout = task.controls[name].layout.replace(/^(<[a-zA-Z0-9-]+)( |>)/, '$1 data-cg-control="' + name + '"$2');
                    /** --- 样式表 --- */
                    const style = item.files[item.config.style + '.css'] as string;
                    if (style) {
                        // --- 有样式表，给样式表内的项增加唯一前缀（scope） ---
                        const r = lTool.stylePrepend(style);
                        prep = r.prep;
                        lDom.pushStyle(task.id, await lTool.styleUrl2DataUrl(item.config.style, r.style, item.files), 'control', name);
                    }
                    // --- 给控件的 layout 的 class 增加前置 ---
                    const prepList = [
                        'cg-theme-task' + task.id.toString() + '-' + name + '_'
                    ];
                    if (prep !== '') {
                        prepList.push(prep);
                    }
                    // --- 增加 class 为 tag-xxx ---
                    task.controls[name].layout = lTool.layoutAddTagClassAndReTagName(task.controls[name].layout, false);
                    // --- 给 layout 的 class 增加前置 ---
                    task.controls[name].layout = lTool.layoutClassPrepend(task.controls[name].layout, prepList);
                    // --- 给 cg 对象增加 :form-focus 传递 ---
                    if (task.controls[name].layout.includes('<cg-')) {
                        task.controls[name].layout = lTool.layoutInsertAttr(task.controls[name].layout, ':form-focus=\'formFocus\'', {
                            'include': [/^cg-.+/]
                        });
                    }
                    // --- 给 event 增加包裹 ---
                    task.controls[name].layout = lTool.eventsAttrWrap(task.controls[name].layout);
                    // --- 给 teleport 做处理（动态绑定 formId 以跨窗体复用模板编译缓存） ---
                    if (task.controls[name].layout.includes('<teleport')) {
                        task.controls[name].layout = lTool.teleportGlue(task.controls[name].layout);
                    }
                    // --- @click 在所有窗体中转换结果相同，只需在控件初始化时处理一次 ---
                    if (task.controls[name].layout.includes('@click="')) {
                        task.controls[name].layout = task.controls[name].layout.replaceAll('@click="', '@tap="');
                    }
                    // --- 添加父子组件的映射关系 ---
                    task.controls[name].access['cgPCMap'] = lTool.random(8, lTool.RANDOM_LUNS, '"<>$');
                    task.controls[name].layout = task.controls[name].layout.replace(/(<cg-[a-zA-Z0-9-_]+)/g, `$1 data-cg-rootcontrol="${task.controls[name].access['cgPCMap']}"`);
                    // --- 检测是否有 js ---
                    let cls: any;
                    if (item.files[item.config.code + '.js']) {
                        const code = item.files[item.config.code + '.js'];
                        if (typeof code !== 'string') {
                            return -3;
                        }
                        // --- 仅代码包含 eval 字样时才执行词法状态机校验，避免启动期无谓全量分词 ---
                        let goOn = true;
                        if (code.includes('eval')) {
                            lTool.stateMachine(code, 0, (event) => {
                                if (event.state !== lTool.ESTATE.WORD) {
                                    return true;
                                }
                                if (event.word !== 'eval') {
                                    return true;
                                }
                                lForm.notify({
                                    'title': 'Error',
                                    'content': `The "${event.word}" is prohibited.\nFile: "${path}".`,
                                    'type': 'danger'
                                });
                                goOn = false;
                                return false;
                            });
                        }
                        if (!goOn) {
                            return -6;
                        }
                        // --- 加载库 ---
                        if (item.config.modules?.length) {
                            for (const m of item.config.modules) {
                                if (clickgo.modules[m]) {
                                    continue;
                                }
                                // --- 要加载库 ---
                                if (!lCore.checkModule(m)) {
                                    // --- 没模块，不加载 ---
                                    continue;
                                }
                                if (!(await lCore.loadModule(m))) {
                                    // --- 加载失败 ---
                                    return -4;
                                }
                            }
                        }
                        // --- 判断结束 ---
                        const expo = lTool.runIife(code);
                        if (!expo) {
                            const msg = '"default" not found on "' + item.config.code + '" of "' + name + '" control.';
                            await lCore.trigger('error', taskId, '', new Error(msg), msg);
                            return -7;
                        }
                        cls = new expo();
                        //*/
                    }
                    else {
                        // --- 没有 js 文件 ---
                        cls = new (class extends AbstractControl {
                            public get filename(): string {
                                return item.config.layout + '.js';
                            }
                        })();
                    }
                    if (cls.props) {
                        for (const key in cls.props) {
                            task.controls[name].props[key] = {
                                'default': cls.props[key]
                            };
                        }
                    }
                    if (cls.emits) {
                        for (const key in cls.emits) {
                            task.controls[name].emits[key] = cls.emits[key];
                        }
                    }
                    // --- DATA ---
                    const cdata = Object.entries(cls);
                    for (const item of cdata) {
                        if (item[0] === 'files') {
                            continue;
                        }
                        if (item[0] === 'access') {
                            // --- access 属性不放在 data 当中 ---
                            task.controls[name].access = item[1] as any;
                            continue;
                        }
                        task.controls[name].data[item[0]] = item[1];
                    }
                    const prot = lTool.getClassPrototype(cls);
                    task.controls[name].methods = prot.method;
                    // --- COMPUTED ---
                    Object.assign(task.controls[name].computed, prot.access);
                    task.controls[name].computed.controlName = {
                        get: function() {
                            return name;
                        },
                        set: function() {
                            lForm.notify({
                                'title': 'Error',
                                'content': `The software tries to modify the system variable "controlName".\nControl: ${name}`,
                                'type': 'danger'
                            });
                            return;
                        }
                    };
                    task.controls[name].computed.taskId = {
                        get: function() {
                            return taskId;
                        },
                        set: function() {
                            lForm.notify({
                                'title': 'Error',
                                'content': `The software tries to modify the system variable "taskId".\nControl: ${name}`,
                                'type': 'danger'
                            });
                            return;
                        }
                    };
                    task.controls[name].computed.prep = {
                        get: function() {
                            return prep;
                        },
                        set: function() {
                            lForm.notify({
                                'title': 'Error',
                                'content': `The software tries to modify the system variable "prep".\nControl: ${name}`,
                                'type': 'danger'
                            });
                            return;
                        }
                    };
                }
            }
            else {
                return failLoad(path);
            }
        }
        else {
            return failLoad(path);
        }
        // --- 不能等待他，影响加载效率 ---
        opt.progress?.(++loaded, packages.length, path) as unknown;
    }
    return 1;
}

/**
 * --- 初始化获取控件 component 定义（按 taskId 与 path 缓存，init 后执行） ---
 * @param taskId 任务 id
 * @param path 窗体或局部组件路径基准（包内路径），不以 / 结尾
 */
export function buildComponents(
    taskId: string,
    path: string
): false | Record<string, any> {
    const task = lTask.getOrigin(taskId);
    if (!task) {
        return false;
    }
    let taskCache = componentCache.get(taskId);
    if (!taskCache) {
        taskCache = new Map();
        componentCache.set(taskId, taskCache);
    }
    const cached = taskCache.get(path);
    if (cached) {
        return cached;
    }
    /** --- 要返回的控件列表 --- */
    const components: Record<string, any> = {};
    for (const name in task.controls) {
        const control = task.controls[name];
        const hasBeforeCreate = control.methods.onBeforeCreate !== AbstractControl.prototype.onBeforeCreate;
        const hasCreated = control.methods.onCreated !== AbstractControl.prototype.onCreated;
        const hasBeforeMount = control.methods.onBeforeMount !== AbstractControl.prototype.onBeforeMount;
        const hasMounted = control.methods.onMounted !== AbstractControl.prototype.onMounted;
        const hasBeforeUpdate = control.methods.onBeforeUpdate !== AbstractControl.prototype.onBeforeUpdate;
        const hasUpdated = control.methods.onUpdated !== AbstractControl.prototype.onUpdated;
        const hasBeforeUnmount = control.methods.onBeforeUnmount !== AbstractControl.prototype.onBeforeUnmount;
        const hasUnmounted = control.methods.onUnmounted !== AbstractControl.prototype.onUnmounted;
        // --- 准备相关变量（formId / findex 从所属 Form/Panel 注入读取，避免按窗体重复构建与击穿模板编译缓存） ---
        const computed: Record<string, any> = Object.assign({}, control.computed);
        computed.findex = {
            get: function(this: any): string {
                const fid = this.__cgControlScope?.formId ?? this.$root?.formId ?? '';
                return task.forms[fid]?.vroot?.findex ?? '';
            },
            set: function(): void {
                lForm.notify({
                    'title': 'Error',
                    'content': `The control tries to modify the system variable "findex".\nControl: ${name}`,
                    'type': 'danger'
                });
            }
        };
        computed.formId = {
            get: function(this: any): string {
                return this.__cgControlScope?.formId ?? this.$root?.formId ?? '';
            },
            set: function(): void {
                lForm.notify({
                    'title': 'Error',
                    'content': `The control tries to modify the system variable "formId".\nControl: ${name}`,
                    'type': 'danger'
                });
            }
        };
        computed.path = {
            get: function(): string {
                return path;
            },
            set: function(): void {
                lForm.notify({
                    'title': 'Error',
                    'content': `The control tries to modify the system variable "path".\nControl: ${name}`,
                    'type': 'danger'
                });
            }
        };
        components['cg-' + name] = {
            'template': control.layout,
            'inject': {
                '__cgControlScope': {
                    'default': null
                }
            },
            // --- Tip 用插槽和 Teleport 组成片段，不能向不存在的根节点自动继承属性。 ---
            'inheritAttrs': name !== 'tip',
            'props': control.props,
            'emits': control.emits,

            'data': function() {
                const data = lTool.clone(control.data);
                if (data.props) {
                    delete data.props;
                }
                if (data.emits) {
                    delete data.emits;
                }
                return data;
            },
            'methods': control.methods,
            'computed': computed,

            beforeCreate: hasBeforeCreate ? control.methods.onBeforeCreate : undefined,
            created: function() {
                this.props = this.$props;
                this.slots = this.$slots;
                this.access = lTool.clone(control.access);
                // --- 包资源为只读数据，同一 task 的同类控件实例直接共享，避免逐实例复制 ---
                this.packageFiles = control.files;
                if (hasCreated) {
                    this.onCreated();
                }
            },
            beforeMount: hasBeforeMount ? control.methods.onBeforeMount : undefined,
            mounted: hasMounted ? async function(this: lCore.IVue) {
                trackMountedControl(this);
                const element = this.element;
                if (element?.dataset?.cgRootcontrol !== undefined) {
                    const rc = this.parentByAccess('cgPCMap', element.dataset.cgRootcontrol);
                    if (rc) {
                        this._rootControl = rc;
                    }
                }
                await this.$nextTick();
                await this.onMounted();
            } : function(this: lCore.IVue) {
                trackMountedControl(this);
                const element = this.element;
                if (element?.dataset?.cgRootcontrol === undefined) {
                    return;
                }
                const rc = this.parentByAccess('cgPCMap', element.dataset.cgRootcontrol);
                if (rc) {
                    this._rootControl = rc;
                }
            },
            beforeUpdate: hasBeforeUpdate ? control.methods.onBeforeUpdate : undefined,
            updated: hasUpdated ? async function(this: lCore.IVue) {
                await this.$nextTick();
                this.onUpdated();
            } : undefined,
            beforeUnmount: function(this: lCore.IVue) {
                if (this.element instanceof Element) {
                    controlInstances.delete(this.element);
                }
                if (hasBeforeUnmount) {
                    return control.methods.onBeforeUnmount.call(this);
                }
                return undefined;
            },
            unmounted: hasUnmounted ? async function(this: lCore.IVue) {
                await this.$nextTick();
                this.onUnmounted();
            } : undefined
        };
    }
    taskCache.set(path, components);
    return components;
}

// --- 类型 ---

/** --- 控件文件包的 config --- */
export interface IControlConfig {
    'name': string;
    'ver': number;
    'version': string;
    'author': string;

    /** --- 不带扩展名，系统会在末尾添加 .js --- */
    'code': string;
    /** --- 不带扩展名，系统会在末尾添加 .html --- */
    'layout': string;
    /** --- 不带扩展名，系统会在末尾添加 .css --- */
    'style': string;

    /** --- 要提前加载的库名 --- */
    'modules'?: string[];
    /** --- 依赖的其他控件包路径（自动去重加载，支持绝对路径或相对当前控件包路径） --- */
    'controls'?: string[];
}

/** --- 控件对象 --- */
export interface IControl {
    'type': 'control';
    /** --- 控件对象配置文件 --- */
    'config': IControlConfig;
    /** --- 所有已加载的文件内容 --- */
    'files': Record<string, Blob | string>;
}

/** --- 控件文件包 --- */
export type TControlPackage = Record<string, IControl>;

// -----------
// --- 控件 ---
// -----------

/** --- Custom Event --- */
export interface ICustomEvent {
    'go': boolean;
    preventDefault: () => void;
}

// --- Check Control ---

export interface ICheckChangeEvent extends ICustomEvent {
    'detail': {
        'name': string;
        'value': boolean;
        'indeterminate': boolean;
    };
}

export interface ICheckChangedEvent {
    'detail': {
        'name': string;
        'value': boolean;
        'indeterminate': boolean;
    };
}

// --- Number Control ---

export interface INumberBeforeChangeEvent extends ICustomEvent {
    'detail': {
        'value': string;
        'change'?: string;
    };
}

export interface INumberMinMaxChangeEvent extends ICustomEvent {
    'detail': {
        'before': string;
        'value': string;
    };
}

// --- Text Control ---

export interface ITextBeforeChangeEvent extends ICustomEvent {
    'detail': {
        'value': string;
        'change'?: string;
    };
}

export interface ITextMinMaxChangeEvent extends ICustomEvent {
    'detail': {
        'before': string;
        'value': string;
    };
}

// --- MenulistItem Control ---

export interface IMenulistItemCheckEvent extends ICustomEvent {
    'detail': {
        /** --- 当前要选中的项 --- */
        'value': string | boolean;
        /** --- radio 模式下，当前项的 label 内容 --- */
        'label'?: string;
    };
}

// --- Date Control ---

export interface IDateChangedEvent {
    'detail': {
        'before'?: number;
        'value'?: number;
    };
}

// --- Calendar Control ---

export interface ICalendarSelectedEvent {
    'detail': {
        'year': string;
        'month': string;
        'date': string;
        'value': string;
        'type': 'default' | 'click';
    };
}

// --- Datepanel Control ---

export interface IDatepanelRangeEvent extends ICustomEvent {
    'detail': {
        'start': number;
        'end': number;
    };
}

export interface IDatepanelChangedEvent {
    'detail': {
        'before'?: number;
        'value'?: number;
    };
}

export interface IDatepanelSelectedEvent {
    'detail': {
        'time': number;
        'date': number;
        'month': number;
        'year': number;
        'day': number;
        'str': string;
    };
}

// --- Form Control ---

export interface IFormCloseEvent extends ICustomEvent {
    'detail': {
        'event': MouseEvent | null;
    };
}

export interface IFormMaxEvent {
    'detail': {
        'event': MouseEvent | TouchEvent | null;
        'action': 'click' | 'move';
        /** --- 当前是否时最大化状态 --- */
        'max': boolean;
        /** --- 最大化之前的窗体位置 --- */
        'history': {
            'width': number;
            'height': number;
            'left': number;
            'top': number;
        } | null;
    };
}

export interface IFormMinEvent {
    'detail': {
        'event': MouseEvent | TouchEvent | null;
        'action': 'click' | 'method';
        /** --- 当前是否时最小化状态 --- */
        'min': boolean;
        /** --- 最小化之前的窗体位置 --- */
        'history': {
            'width': number;
            'height': number;
            'left': number;
            'top': number;
        } | null;
    };
}

// --- Greatlist Control ---

export interface IGreatlistChangeEvent extends ICustomEvent {
    'detail': {
        'value': number[];
    };
}

export interface IGreatlistChangedEvent {
    'detail': {
        'value': number[];
    };
}

export interface IGreatlistRemoveEvent extends ICustomEvent {
    'detail': {
        'index': number;
        'value': number;
    };
}

export interface IGreatlistAddEvent extends ICustomEvent {
    'detail': {
        'index': number;
        'value': number;
    };
}

export interface IGreatlistItemclickedEvent {
    'detail': {
        'event': MouseEvent | TouchEvent;
        'value': number;
        'arrow': boolean;
    };
}

export interface IGreatlistItemdblclickedEvent {
    'detail': {
        'event': MouseEvent | TouchEvent;
        'value': number;
        'arrow': boolean;
    };
}

// --- Greatselect Control ---

export interface IGreatselectChangeEvent extends ICustomEvent {
    'detail': {
        'value': number[];
    };
}

export interface IGreatselectChangedEvent {
    'detail': {
        'value': number[];
    };
}

export interface IGreatselectRemoveEvent extends ICustomEvent {
    'detail': {
        'value': number;
    };
}

export interface IGreatselectAddEvent extends ICustomEvent {
    'detail': {
        'value': number;
    };
}

// --- Captcha Control ---

export interface ICaptchaResultEvent {
    'detail': {
        'result': number;
        'token': string;
    };
}

// --- Panzoom Control ---

/** --- Panzoom 视图状态，偏移单位为视口 CSS 像素 --- */
export interface IPanzoomView {
    'zoom': number;
    'x': number;
    'y': number;
}

/** --- Panzoom 内容坐标，单位为缩放前的内容像素 --- */
export interface IPanzoomPoint {
    'x': number;
    'y': number;
    'inside': boolean;
}

/** --- 编辑事件；editcancel 时 event 可能因主动销毁而不存在 --- */
export interface IPanzoomEditEvent extends IPanzoomPoint {
    'event': Event | undefined;
}

// --- Pdf Control ---

export interface IPdfViewEvent {
    'detail': {
        /** --- 宽度 point --- */
        'width': number;
        /** --- 高度 point --- */
        'height': number;
        /** --- 宽度英寸 --- */
        'inwidth': number;
        /** --- 高度英寸 --- */
        'inheight': number;
        /** --- 宽度像素 --- */
        'pxwidth': number;
        /** --- 高度像素 --- */
        'pxheight': number;
    };
}

// --- Uploader Control ---

export interface IUploaderRemoveEvent extends ICustomEvent {
    'detail': {
        'index': number;
    };
}

// --- Iconview Control ---

/** --- 图标角标定位（逻辑方向，RTL 下自动镜像） --- */
export type TIconBadgePosition = 'bottom-start' | 'bottom-end' | 'top-start' | 'top-end';

export interface IIconviewItem {
    'id'?: string;
    /** --- 0: 文件夹, 1: 文件 --- */
    'type'?: -1 | 0 | 1;
    'name'?: string;
    'time'?: number;
    'icon'?: string;
    'path'?: string;
    /** --- 图标角标：内置 'link'（快捷方式箭头）或图片路径/URL --- */
    'badge'?: string;
    /** --- 单项角标位置，缺省沿用控件 badgePosition --- */
    'badgePosition'?: TIconBadgePosition;
}

export interface IIconviewItemclickedEvent {
    'detail': {
        'event': MouseEvent | TouchEvent;
        'value': number;
    };
}

export interface IIconviewOpenEvent {
    'detail': {
        'value': number[];
    };
}

export interface IIconviewDropEvent {
    'detail': {
        /** --- 原始松手指针事件，可读取 Ctrl/Shift/Alt；Pointer.js 1.8.0 起提供 --- */
        'event'?: PointerEvent;
        'self': boolean;
        'from': Array<{
            'index': number;
            'type': 0 | 1 | -1 | undefined;
            'path': string;
        }>;
        'to': {
            'index': number;
            'type': 0 | 1 | -1 | undefined;
            'path': string;
        };
    };
}

export interface IIconviewSelectEvent {
    'detail': {
        'area': {
            'x': number;
            'y': number;
            'width': number;
            'height': number;
            'shift': boolean;
            'ctrl': boolean;
            'start': number;
            'end': number;
            'empty': boolean;
        };
    };
}

// --- Desktop Control ---

/** --- 桌面图标；位置和选择使用稳定 ID，不依赖数据顺序 --- */
export interface IDesktopItem {
    'id': string;
    'name': string;
    'icon'?: string;
    /** --- 图标角标：内置 'link'（快捷方式箭头）或图片 URL/Data URL --- */
    'badge'?: string;
    /** --- 单项角标位置，缺省沿用控件 badgePosition --- */
    'badgePosition'?: TIconBadgePosition;
    /** --- 通用文件拖拽路径，由应用解释和执行操作 --- */
    'path'?: string;
    /** --- 0: 文件夹，1: 文件 --- */
    'type'?: 0 | 1;
    /** --- 禁止用户拖动；区域变化时仍可自动调整位置 --- */
    'locked'?: boolean;
}

/** --- 相对控件内边缘的物理像素坐标，RTL 下也不镜像 --- */
export interface IDesktopPosition {
    'x': number;
    'y': number;
}

/** --- 图标 ID 到位置的映射，可独立保存和恢复 --- */
export type TDesktopPositions = Record<string, IDesktopPosition>;

/** --- 布局变化的来源 --- */
export type TDesktopLayoutReason = 'data' | 'positions' | 'resize' | 'options' | 'arrange' | 'drag';

/** --- 用户选择完成后的通知，属性同步不触发 --- */
export interface IDesktopSelectEvent {
    'detail': {
        'value': string[];
    };
}

/** --- 双击、Enter 或溢出菜单请求打开图标 --- */
export interface IDesktopOpenEvent {
    'detail': {
        'value': string[];
    };
}

/** --- 自动重排或用户拖动完成后的布局快照 --- */
export interface IDesktopLayoutEvent {
    'detail': {
        'positions': TDesktopPositions;
        /** --- 持久化位置，窗口临时缩小时不被覆盖 --- */
        'preferredPositions': TDesktopPositions;
        'overflow': string[];
        'reason': TDesktopLayoutReason;
    };
}

/** --- 未放入区域的图标 ID 发生变化；数据和已有位置仍保留 --- */
export interface IDesktopOverflowEvent {
    'detail': {
        'value': string[];
    };
}

/** --- 文件拖入桌面或目录，文件操作由应用决定 --- */
export interface IDesktopDropEvent {
    'detail': {
        /** --- 原始松手指针事件，可读取 Ctrl/Shift/Alt；Pointer.js 1.8.0 起提供 --- */
        'event'?: PointerEvent;
        'self': boolean;
        'from': Array<{
            'id'?: string;
            'index': number;
            'type': -1 | 0 | 1;
            'path': string;
            'name'?: string;
            'icon'?: string;
        }>;
        'to': IDesktopItem | null;
        'position': IDesktopPosition;
    };
}

// --- Levelselect Control ---

export interface ILevelselectLevelEvent {
    'detail': {
        'list': Array<{
            'label': string;
            'value': string;
        }>;
        'values': string[];
        'labels': string[];
    };
}

// --- Checklist Control ---

export interface IChecklistRemoveEvent extends ICustomEvent {
    'detail': {
        'index': number;
        'value': string;
    };
}

export interface IChecklistAddEvent extends ICustomEvent {
    'detail': {
        'index': number;
        'value': string;
    };
}

export interface IChecklistItemclickedEvent {
    'detail': {
        'event': MouseEvent | TouchEvent;
        'value': string;
        'arrow': boolean;
    };
}

// --- List Control ---

export interface IListChangeEvent extends ICustomEvent {
    'detail': {
        'value': string[];
    };
}

export interface IListChangedEvent {
    'detail': {
        'value': string[];
    };
}

export interface IListRemoveEvent extends ICustomEvent {
    'detail': {
        'index': number;
        'value': string;
    };
}

export interface IListAddEvent extends ICustomEvent {
    'detail': {
        'index': number;
        'value': string;
    };
}

export interface IListItemclickedEvent {
    'detail': {
        'event': MouseEvent | TouchEvent;
        'value': string;
        'arrow': boolean;
    };
}

export interface IListItemdblclickedEvent {
    'detail': {
        'event': MouseEvent | TouchEvent;
        'value': string;
        'arrow': boolean;
    };
}

// --- Breadcrumb ---

/** --- 面包屑历史层级的激活通知，不包含自动跳转行为 --- */
export interface IBreadcrumbSelectEvent {
    'detail': {
        /** --- 层级标识，未设置 name 时为 label --- */
        'name': string;
        /** --- 当前显示顺序中的零起始索引 --- */
        'index': number;
    };
}

// --- Nav Item ---

export interface INavItemSelectEvent extends ICustomEvent {
    'detail': {
        'name': string;
        'selected': string;
    };
}

// --- Panel Item ---

export interface IPanelGoEvent extends ICustomEvent {
    'detail': {
        'from': string;
        'to': string;
    };
}

export interface IPanelWentEvent {
    'detail': {
        'result': boolean;
        'from': string;
        'to': string;
    };
}

// --- Radio Control ---

export interface IRadioChangeEvent extends ICustomEvent {
    'detail': {
        /** --- 设定的值 --- */
        'value': string;
        /** --- 选中的值 --- */
        'selected': string;
    };
}

// --- Palette Control ---

export interface IPaletteChangedEvent {
    'detail': {
        /** --- 颜色值 --- */
        'value': string;
        /** --- 对象 --- */
        'hsl'?: {
            'h': number;
            's': number;
            'l': number;
            'a': number;
        };
        'rgb'?: {
            'r': number;
            'g': number;
            'b': number;
            'a': number;
        };
    };
}

// --- Colorist Control ---

export interface IColoristChangedEvent {
    'detail': {
        /** --- 颜色值 --- */
        'value': string;
        /** --- 对象 --- */
        'hsl'?: {
            'h': number;
            's': number;
            'l': number;
            'a': number;
        };
        'rgb'?: {
            'r': number;
            'g': number;
            'b': number;
            'a': number;
        };
    };
}

// --- Select Control ---

export interface ISelectAddEvent extends ICustomEvent {
    'detail': {
        'index': number;
        'value': string;
    };
}

export interface ISelectRemoveEvent extends ICustomEvent {
    'detail': {
        'index': number;
        'value': string;
        'mode': 'backspace' | 'tag' | 'list';
    };
}

export interface ISelectAddedEvent {
    'detail': {
        'index': number;
        'value': string;
    };
}

export interface ISelectRemovedEvent {
    'detail': {
        'index': number;
        'value': string;
        'mode': 'backspace' | 'tag' | 'list';
    };
}

export interface ISelectChangeEvent extends ICustomEvent {
    'detail': {
        'value': string[];
    };
}

export interface ISelectChangedEvent {
    'detail': {
        'before': string[];
        'value': string[];
    };
}

export interface ISelectTagclickEvent {
    'detail': {
        'index': number;
        'value': string;
    };
}

export interface ISelectRemoteEvent {
    'detail': {
        'value': string;
        /** --- 返回远程结果的一次性回调；过期搜索结果不会覆盖当前结果 --- */
        'callback': (data?: any[] | Record<string, string>) => Promise<void>;
    };
}

export interface ISelectItemclickedEvent {
    'detail': {
        'event': MouseEvent | TouchEvent;
        'value': string;
        'arrow': boolean;
    };
}

// --- Stab Control ---

export interface IStabChangeEvent extends ICustomEvent {
    'detail': {
        'value': number | string;
    };
}

// --- Switch Control ---

export interface ISwitchChangeEvent extends ICustomEvent {
    'detail': {
        'value': boolean;
    };
}

// --- Tab Control ---

export interface ITabChangeEvent extends ICustomEvent {
    'detail': {
        'value': string;
    };
}

export interface ITabChangedEvent {
    'detail': {
        'value': string;
    };
}

export interface ITabCloseEvent extends ICustomEvent {
    'detail': {
        'index': number;
        'value': string;
    };
}

// --- Table Control ---

export interface ITableSortEvent extends ICustomEvent {
    'detail': {
        'index': number;
        'label': string;
        'sort': 'desc' | 'asc';
    };
}

// --- Mdeditor Control ---

export interface IMdeditorImageOptions {
    'alt'?: string;
    'width'?: number;
    'height'?: number;
    'align'?: string;
}

export interface IMdeditorImguploadEvent {
    'detail': {
        'file': Blob;
        'callback': (url: string, opt?: IMdeditorImageOptions) => void | Promise<void>;
    };
}

// --- Tag Control ---

export interface ITagDropEvent {
    'detail': {
        'before': number;
        'after': number;
    };
}

// --- Step Control ---

export interface IStepClickedEvent {
    'detail': {
        'index': number;
        'value': string;
        'label': string;
    };
}

// --- Fabric Control ---

export interface IFabricLayerchangeEvent {
    'detail': {
        /** --- 图层变更前的 name 属性值数组 --- */
        'prev': string[];
        /** --- 图层变更后的 name 属性值数组 --- */
        'next': string[];
    };
}

export interface IFabricLayerlistchangeEvent {
    'detail': {
        /** --- 变更类型：add 新增、remove 移除、rename 重命名、visible 可见性、locked 锁定状态、move 移动位置 --- */
        'type': 'add' | 'remove' | 'rename' | 'visible' | 'locked' | 'move';
        /** --- 涉及的图层/文件夹 name 列表 --- */
        'names': string[];
        /** --- rename 时为新显示名称；visible 时为新可见状态（true 表示可见）；locked 时为新锁定状态 --- */
        'value'?: string | boolean;
    };
}

export interface IFabricObjectchangeEvent {
    'detail': {
        /** --- 发生变换的对象 name --- */
        'name': string;
        'left': number;
        'top': number;
        'scaleX': number;
        'scaleY': number;
        'angle': number;
        'width': number;
        'height': number;
    };
}

// --- Objviewer Control ---

/** --- 节点、分区和连接的语义状态，不依赖主题的具体颜色 --- */
export type TObjviewerStatus = 'default' | 'online' | 'warning' | 'offline';

/** --- 分区容器声明，由 objviewer 统一按所属节点计算边界并绘制底板 --- */
export interface IObjviewerGroup {
    /** --- 稳定唯一的分区 ID，与节点 ID 共享选择、聚焦与连线引用空间 --- */
    'id': string;
    /** --- 分区标题，空时显示 id --- */
    'label'?: string;
    /** --- 分区标题旁的简短说明，如节点数或地域 --- */
    'description'?: string;
    /** --- 分区语义状态，默认 default --- */
    'status'?: TObjviewerStatus;
    /** --- 覆盖默认状态文案 --- */
    'statusLabel'?: string;
    /** --- 分区内部自动网格的最大列数，缺省时按子节点数自动计算，限制为 1–8 --- */
    'columns'?: number;
    /** --- 是否折叠，折叠时仅显示分区头摘要并隐藏内部节点 --- */
    'collapsed'?: boolean;
    /** --- 是否禁止选择该分区，默认 false --- */
    'disabled'?: boolean;
}

/** --- 按稳定节点或分区 ID 声明的连接，端点暂不存在时不绘制，不保存 DOM 引用 --- */
export interface IObjviewerEdge {
    'source': string;
    'target': string;
    'label'?: string;
    /** --- 默认 default，连接状态由应用明确提供 --- */
    'status'?: TObjviewerStatus;
    /** --- 默认 none，dash 为流动虚线，dots 为静止底线上的移动圆点 --- */
    'animation'?: 'none' | 'dash' | 'dots';
    /** --- 默认 forward，沿 source 到 target；reverse 反向，both 双向 --- */
    'direction'?: 'forward' | 'reverse' | 'both';
    /** --- 动画周期，单位秒，默认 3，限制为 0.25–60；dots 为走完整条路径的时间 --- */
    'duration'?: number;
    /** --- dots 模式每个方向的圆点数，默认 3，取整并限制为 1–8 --- */
    'dotCount'?: number;
}

/** --- 节点或分区选择事件，仅通知选择，不在控件内执行业务跳转 --- */
export interface IObjviewerSelectEvent {
    'detail': {
        'nodeId': string;
        'label': string;
        'kind': 'node' | 'group';
    };
}

/** --- 节点或分区悬停事件，离开目标时 nodeId 与 kind 为空串 --- */
export interface IObjviewerHoverEvent {
    'detail': {
        'nodeId': string;
        'label': string;
        'kind': 'node' | 'group' | '';
    };
}

/** --- 节点或分区右键菜单事件 --- */
export interface IObjviewerContextMenuEvent {
    'detail': {
        'nodeId': string;
        'label': string;
        'kind': 'node' | 'group';
        'clientX': number;
        'clientY': number;
        'event': MouseEvent;
    };
}

// --- Accordion ---

/** --- 用户切换折叠面板前的可取消事件 --- */
export interface IAccordionBeforeChangeEvent extends ICustomEvent {
    'detail': {
        /** --- 切换后的展开项 --- */
        'value': string[];
        /** --- 被操作项的标识 --- */
        'name': string;
        /** --- 被操作项是否展开 --- */
        'expanded': boolean;
    };
}

/** --- 用户切换折叠面板后的通知 --- */
export interface IAccordionChangedEvent {
    'detail': {
        /** --- 切换后的展开项 --- */
        'value': string[];
        /** --- 被操作项的标识 --- */
        'name': string;
        /** --- 被操作项是否展开 --- */
        'expanded': boolean;
    };
}

// --- Arteditor Control ---

/** --- 文章编辑器段落项；正文支持简单行内 Markdown（加粗、倾斜、链接） --- */
export interface IArteditorParagraphItem {
    'type': 'p';
    'value': string;
    /** --- 整段加粗 --- */
    'b'?: boolean;
    /** --- 整段倾斜 --- */
    'i'?: boolean;
}

/** --- 文章编辑器图片项 --- */
export interface IArteditorImageItem {
    'type': 'img';
    'value': string;
    'desc'?: string;
}

/** --- 文章编辑器内容项 --- */
export type IArteditorItem = IArteditorParagraphItem | IArteditorImageItem;

// --- Chat Control ---

/** --- 聊天发送方信息 --- */
export interface IChatSender {
    /** --- 发送方名称 --- */
    'name'?: string;
    /** --- 头像地址，缺省且展示头像时回退首字头像 --- */
    'avatar'?: string;
    /** --- 角色徽标文案，如 AI、客服 --- */
    'tag'?: string;
    /** --- 角色徽标语义色 --- */
    'tagType'?: 'default' | 'primary' | 'info' | 'warning' | 'danger' | 'cg';
}

/** --- 聊天附件/图片项（发送前预览与发送后展示共用） --- */
export interface IChatAttachment {
    /** --- 唯一标识 --- */
    'id': string;
    /** --- 附件类型：image 图片、file 普通文件 --- */
    'type': 'image' | 'file';
    /** --- 文件或图片展示名称 --- */
    'name': string;
    /** --- 资源地址（图片地址或文件链接） --- */
    'url'?: string;
    /** --- 可选文件字节大小 --- */
    'size'?: number;
    /** --- 可选上传状态 --- */
    'status'?: 'uploading' | 'ready' | 'error';
}

/** --- 聊天 Token 消耗统计 --- */
export interface IChatToken {
    'input'?: number;
    'cache'?: number;
    'output'?: number;
    'reasoning'?: number;
    'total'?: number;
}

/** --- 聊天工具调用配对项（合并提交参数与返回结果） --- */
export interface IChatToolCall {
    /** --- 唯一调用 ID（如 call_id） --- */
    'id': string;
    /** --- 工具名称 --- */
    'name': string;
    /** --- 面向终端用户的简洁展示名（compact 模式优先） --- */
    'display'?: string;
    /** --- 标题栏一行参数摘要（如 locator/list (dc=cn)） --- */
    'summary'?: string;
    /** --- 状态：running 执行中、waiting 等待回传、done 已完成、error 调用失败、incomplete 未返回、builtin 内置工具 --- */
    'status'?: 'running' | 'waiting' | 'done' | 'error' | 'incomplete' | 'builtin';
    /** --- 提交参数原文或 JSON 字符串 --- */
    'input'?: string;
    /** --- 返回结果原文或 JSON 字符串 --- */
    'output'?: string;
    /** --- 是否为无单独返回结果的内置工具 --- */
    'builtin'?: boolean;
    /** --- 可选附着于该工具步前的思考过程 --- */
    'reasoning'?: string;
    /** --- 该工具步的 Token 统计 --- */
    'token'?: IChatToken;
    /** --- 已格式化的成本文本（如 $0.0003） --- */
    'cost'?: string;
}

/** --- 居中系统消息的行内操作按钮（如撤回后“重新编辑”） --- */
export interface IChatSystemAction {
    'key': string;
    'label': string;
}

/** --- 聊天消息流过程步骤项（思考过程、中间过渡说明或工具调用） --- */
export interface IChatProcessStep {
    /** --- 步骤唯一标识 --- */
    'id': string;
    /** --- 步骤类型：reasoning 思考片段、tool 工具调用、text 中间过渡说明 --- */
    'type': 'reasoning' | 'tool' | 'text';
    /** --- reasoning 或 text 类型的文本内容 --- */
    'content'?: string;
    /** --- text 类型是否按 Markdown 渲染 --- */
    'markdown'?: boolean;
    /** --- tool 类型的工具调用列表 --- */
    'tools'?: IChatToolCall[];
    /** --- 可选附着思考过程（兼容 tool 步自带前置思考） --- */
    'reasoning'?: string;
    /** --- 该步 Token 统计 --- */
    'token'?: IChatToken;
    /** --- 可选已格式化的成本文本 --- */
    'cost'?: string;
}

/** --- 聊天聚合过程块（将同一回合正文前的思考与多步工具调用折叠为一个可展开区块） --- */
export interface IChatProcess {
    /** --- 可选标题覆写 --- */
    'title'?: string;
    /** --- 运行状态：running 进行中（默认展开）、done 已完成（默认折叠）、error 异常 --- */
    'status'?: 'running' | 'done' | 'error';
    /** --- 可选耗时展示文案（如 3.2s） --- */
    'duration'?: string;
    /** --- 按时序排列的思考与工具步骤 --- */
    'steps': IChatProcessStep[];
}

/** --- 聊天底部内联交互卡片的候选选项 --- */
export interface IChatInteractionOption {
    /** --- 选项提交值 --- */
    'value': string;
    /** --- 选项展示文本 --- */
    'label': string;
    /** --- 可选辅助说明 --- */
    'desc'?: string;
    /** --- 是否禁用 --- */
    'disabled'?: boolean;
}

/** --- 聊天底部内联交互卡片的单个输入或选择字段 --- */
export interface IChatInteractionField {
    /** --- 字段提交键 --- */
    'key': string;
    /** --- 问题或字段标题 --- */
    'label': string;
    /** --- 控件形态：radio 单选、checkbox 多选、text 单行文本、textarea 多行文本 --- */
    'type': 'radio' | 'checkbox' | 'text' | 'textarea';
    /** --- 可选辅助说明 --- */
    'desc'?: string;
    /** --- 单选或多选候选列表 --- */
    'options'?: IChatInteractionOption[];
    /** --- 单选或多选是否附带“其他”自定义文本输入 --- */
    'allowCustom'?: boolean;
    /** --- 输入框或自定义项占位提示 --- */
    'placeholder'?: string;
    /** --- 是否必填，默认 false --- */
    'required'?: boolean;
    /** --- 默认值（单选/文本为 string，多选为 string[]） --- */
    'defaultValue'?: string | string[];
}

/** --- 聊天底部内联交互卡片（用于 ai-danger 确认、业务审批及 AI 单选/多选/输入提问，紧贴输入框上方不遮挡主界面） --- */
export interface IChatInteraction {
    /** --- 唯一交互 ID，变更时重置内部表单草稿 --- */
    'id': string;
    /** --- 交互形态：confirm 确认/审批、form 提问/选择/输入 --- */
    'kind': 'confirm' | 'form';
    /** --- 多字段展示模式：step 分步上一题/下一题（默认，仅 1 题时自动直显）、all 全部平铺展开 --- */
    'layout'?: 'step' | 'all';
    /** --- 卡片标题 --- */
    'title': string;
    /** --- 可选说明或风险提示文案 --- */
    'description'?: string;
    /** --- 是否标记为高危确认（使用危险语义色边框与按钮） --- */
    'danger'?: boolean;
    /** --- 可选只读元信息摘要行（如目标控件、动作、关键参数） --- */
    'meta'?: Array<{ 'label': string; 'value': string; }>;
    /** --- kind='form' 时的交互字段列表 --- */
    'fields'?: IChatInteractionField[];
    /** --- 确认或提交按钮文案，缺省使用内置多语言文案 --- */
    'confirmText'?: string;
    /** --- 取消或拒绝按钮文案，缺省使用内置多语言文案 --- */
    'cancelText'?: string;
    /** --- 是否允许取消或拒绝，默认 true --- */
    'cancellable'?: boolean;
    /** --- 是否提交中（禁用操作按钮防重） --- */
    'submitting'?: boolean;
    /** --- 透传给事件的自定义业务数据 --- */
    'data'?: Record<string, unknown>;
}

/** --- 通用聊天消息项（覆盖人-人 IM、AI 对话与 AI 转人工混排） --- */
export interface IChatMessage {
    /** --- 稳定唯一消息 ID --- */
    'id': string;
    /** --- 排列侧：self 右侧本人、peer 左侧对方/AI、center 居中系统提示 --- */
    'side': 'self' | 'peer' | 'center';
    /** --- 内容类型：text 纯文本、markdown 富文本、system 系统消息、tool 工具调用块、reasoning 独立思考块、process 聚合过程块、error 错误诊断、custom 业务自定义插槽 --- */
    'type'?: 'text' | 'markdown' | 'system' | 'tool' | 'reasoning' | 'process' | 'error' | 'custom';
    /** --- 单条展示形态覆写：bubble 气泡、flat 无气泡宽幅 --- */
    'variant'?: 'bubble' | 'flat';
    /** --- 消息正文或 Markdown --- */
    'content'?: string;
    /** --- 是否正在流式输出中（开启后自动节流 Markdown 渲染并显示流式光标） --- */
    'streaming'?: boolean;
    /** --- 发送方信息 --- */
    'sender'?: IChatSender;
    /** --- 单条覆写是否显示头像 --- */
    'showAvatar'?: boolean;
    /** --- 单条覆写是否显示昵称 --- */
    'showName'?: boolean;
    /** --- 发送时间（Unix 秒时间戳或已格式化字符串） --- */
    'time'?: number | string;
    /** --- 消息发送状态：sending 发送中、sent 已发送、failed 发送失败 --- */
    'status'?: 'sending' | 'sent' | 'failed';
    /** --- 附带图片与文件附件列表 --- */
    'attachments'?: IChatAttachment[];
    /** --- 单条覆写是否允许超长自动折叠 --- */
    'collapsible'?: boolean;
    /** --- 附着思考过程文本 --- */
    'reasoning'?: string;
    /** --- 关联工具调用列表 --- */
    'tools'?: IChatToolCall[];
    /** --- 聚合过程块数据（type='process' 时使用） --- */
    'process'?: IChatProcess;
    /** --- 上游非正常结束/截断提示标签 --- */
    'incomplete'?: {
        'label': string;
        'type'?: 'warning' | 'danger' | 'info';
    };
    /** --- 错误或审核拦截诊断详情 --- */
    'error'?: {
        'label'?: string;
        'moderated'?: boolean;
        'status'?: number | string;
        'code'?: string;
        'model'?: string;
        'message': string;
        'requestId'?: string;
    };
    /** --- 居中系统消息的行内动作 --- */
    'actions'?: IChatSystemAction[];
    /** --- Token 统计 --- */
    'token'?: IChatToken;
    /** --- 已格式化的成本文本 --- */
    'cost'?: string;
    /** --- 请求追踪 ID --- */
    'requestId'?: string;
    /** --- 透传给业务插槽或事件的自定义扩展数据 --- */
    'data'?: Record<string, unknown>;
}

/** --- 聊天发送事件 --- */
export interface IChatSendEvent {
    'detail': {
        'text': string;
        'attachments': IChatAttachment[];
    };
}

/** --- 聊天消息交互事件 --- */
export interface IChatMessageEvent {
    'detail': {
        'message': IChatMessage;
    };
}

/** --- 居中系统消息动作点击事件 --- */
export interface IChatSystemActionEvent {
    'detail': {
        'message': IChatMessage;
        'action': string;
    };
}

/** --- 聊天附件点击/移除事件 --- */
export interface IChatAttachmentEvent {
    'detail': {
        'message'?: IChatMessage;
        'attachment': IChatAttachment;
        'index': number;
    };
}

/** --- 聊天消息右键事件 --- */
export interface IChatContextMenuEvent {
    'detail': {
        'message': IChatMessage;
        'event': PointerEvent;
        'clientX': number;
        'clientY': number;
        'selectedText': string;
    };
}

/** --- 聊天正文链接点击事件（可调用 preventDefault 拦截以执行应用内跳转） --- */
export interface IChatLinkClickEvent extends ICustomEvent {
    'detail': {
        'href': string;
        'target': string;
        'message': IChatMessage;
        'event': MouseEvent;
    };
}

/** --- 聊天输入区粘贴/拖入/选择文件事件 --- */
export interface IChatPasteFilesEvent {
    'detail': {
        'files': File[];
        'source'?: 'paste' | 'drop' | 'select';
    };
}

/** --- 聊天底部内联交互卡片提交事件 --- */
export interface IChatInteractionSubmitEvent {
    'detail': {
        'interaction': IChatInteraction;
        /** --- kind='confirm' 确认通过时为 true；kind='form' 提交成功时同样为 true --- */
        'confirmed': boolean;
        /** --- 各字段键到最终提交值的映射（confirm 形态为空对象） --- */
        'values': Record<string, string | string[]>;
    };
}

/** --- 聊天底部内联交互卡片取消/拒绝事件 --- */
export interface IChatInteractionCancelEvent {
    'detail': {
        'interaction': IChatInteraction;
    };
}
