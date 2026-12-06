import * as clickgo from 'clickgo';

export default class extends clickgo.control.AbstractControl {

    public emits = {
        'focus': null,
        'blur': null,
        'changed': null,
        'complete': null,

        'update:modelValue': null,
    };

    public props: {
        /** --- 是否禁用 --- */
        'disabled': boolean | string;
        /** --- 是否只读 --- */
        'readonly': boolean | string;
        /** --- 是否朴素模式 --- */
        'plain': boolean | string;
        /** --- 是否必填 --- */
        'require': boolean | string;
        /** --- 格子数量，默认 6 --- */
        'length': number | string;
        /** --- 允许输入的字符类型 --- */
        'type': 'number' | 'alphanumeric' | 'text';
        /** --- 是否隐藏输入内容（掩码显示） --- */
        'mask': boolean | string;
        /** --- 分组分隔步长，0 为不分隔 --- */
        'separator': number | string;
        /** --- 尺寸大小 --- */
        'size': 's' | 'm' | 'l';
        /** --- 挂载后是否自动聚焦 --- */
        'autofocus': boolean | string;
        /** --- 占位字符 --- */
        'placeholder': string;
        /** --- 双向绑定的验证码值 --- */
        'modelValue': string;
    } = {
            'disabled': false,
            'readonly': false,
            'plain': false,
            'require': false,
            'length': 6,
            'type': 'number',
            'mask': false,
            'separator': 0,
            'size': 'm',
            'autofocus': false,
            'placeholder': '',
            'modelValue': '',
        };

    /** --- 当前每个格子的字符数组 --- */
    public cells: string[] = [];

    /** --- 控件整体是否处于聚焦状态 --- */
    public isFocus = false;

    /** --- 当前聚焦的格子下标，未聚焦时为 -1 --- */
    public activeIndex = -1;

    /** --- 是否正在使用输入法组合输入 --- */
    public isComposing = false;

    /** --- 校验失败时显示的红色边框状态 --- */
    public dangerBorder = false;

    /** --- 上一次同步或提交的值，用于不依赖外部 v-model 的变化判定 --- */
    private _lastValue = '';

    /** --- 触发右键菜单的格子下标，供粘贴操作定位起点 --- */
    private _menuIndex = 0;

    /** --- 语言包 --- */
    public localeData = {
        'en': {
            'copy': 'Copy',
            'cut': 'Cut',
            'paste': 'Paste'
        },
        'sc': {
            'copy': '复制',
            'cut': '剪下',
            'paste': '粘上'
        },
        'tc': {
            'copy': '複製',
            'cut': '剪貼',
            'paste': '貼上'
        },
        'ja': {
            'copy': 'コピー',
            'cut': '切り取り',
            'paste': '貼り付け'
        },
        'ko': {
            'copy': '복사',
            'cut': '잘라내기',
            'paste': '붙여넣기'
        },
        'th': {
            'copy': 'คัดลอก',
            'cut': 'ตัด',
            'paste': 'วาง'
        },
        'es': {
            'copy': 'Copiar',
            'cut': 'Cortar',
            'paste': 'Pegar'
        },
        'de': {
            'copy': 'Kopieren',
            'cut': 'Ausschneiden',
            'paste': 'Einfügen'
        },
        'fr': {
            'copy': 'Copier',
            'cut': 'Couper',
            'paste': 'Coller'
        },
        'pt': {
            'copy': 'Copiar',
            'cut': 'Recortar',
            'paste': 'Colar'
        },
        'ru': {
            'copy': 'Копировать',
            'cut': 'Вырезать',
            'paste': 'Вставить'
        },
        'vi': {
            'copy': 'Sao chép',
            'cut': 'Cắt',
            'paste': 'Dán'
        },
        'ar': {
            'copy': 'نسخ',
            'cut': 'قص',
            'paste': 'لصق'
        },
        'id': {
            'copy': 'Salin',
            'cut': 'Potong',
            'paste': 'Tempel'
        },
        'it': {
            'copy': 'Copia',
            'cut': 'Taglia',
            'paste': 'Incolla'
        },
        'tr': {
            'copy': 'Kopyala',
            'cut': 'Kes',
            'paste': 'Yapıştır'
        }
    };

    /** --- 当前是否已有至少一位输入 --- */
    public get hasValue(): boolean {
        return this._getValue() !== '';
    }

    /** --- 有效的格子数量，至少为 1 --- */
    public get lengthComp(): number {
        const len = Math.floor(this.propNumber('length'));
        return Number.isFinite(len) && (len >= 1) ? len : 6;
    }

    /** --- 有效的分组分隔步长 --- */
    public get separatorComp(): number {
        const step = Math.floor(this.propNumber('separator'));
        return Number.isFinite(step) && (step > 0) ? step : 0;
    }

    /** --- 当前所有格子是否已全部填满 --- */
    public get isComplete(): boolean {
        const len = this.lengthComp;
        if (this.cells.length < len) {
            return false;
        }
        for (let i = 0; i < len; ++i) {
            if (!this.cells[i]) {
                return false;
            }
        }
        return true;
    }

    /**
     * --- 判断指定格子前是否显示分组分隔符 ---
     * @param index 格子下标
     * @returns 是否显示分隔符
     */
    public hasSeparator(index: number): boolean {
        const step = this.separatorComp;
        return step > 0 && index > 0 && (index % step === 0);
    }

    /**
     * --- 计算指定格子的占位字符 ---
     * @param index 格子下标
     * @returns 该格子的占位符
     */
    public cellPlaceholder(index: number): string {
        const text = this.props.placeholder;
        if (!text) {
            return '';
        }
        if (text.length === 1) {
            return text;
        }
        return text[index] ?? '';
    }

    /**
     * --- 使指定格子获得焦点；省略下标时聚焦首个空格，全部填满时聚焦最后一格 ---
     * @param index 目标格子下标，可省略
     * @returns 无返回值
     */
    public focus(index?: number): void {
        if (this.propBoolean('disabled')) {
            return;
        }
        const inputs = this._getInputs();
        if (!inputs.length) {
            return;
        }
        let targetIndex = index;
        if (targetIndex === undefined) {
            const emptyIndex = this.cells.findIndex((ch) => !ch);
            targetIndex = emptyIndex >= 0 ? emptyIndex : inputs.length - 1;
        }
        targetIndex = Math.max(0, Math.min(inputs.length - 1, targetIndex));
        const input = inputs[targetIndex];
        input.focus();
        input.select();
    }

    /**
     * --- 清空所有格子并通知外部值变化 ---
     * @returns 无返回值
     */
    public clear(): void {
        const before = this._lastValue;
        this.cells = new Array<string>(this.lengthComp).fill('');
        this._lastValue = '';
        this._syncDomInputs();
        if (this.dangerBorder) {
            this.dangerBorder = false;
        }
        if (before !== '') {
            this.emit('update:modelValue', '');
            this.emit('changed', '');
        }
        if (this.isFocus) {
            this.focus(0);
        }
    }

    /**
     * --- 配合 content 控件执行必填校验 ---
     * @returns 是否校验通过
     */
    public check(): boolean {
        if (this.propBoolean('require') && !this.isComplete) {
            this.dangerBorder = true;
            return false;
        }
        this.dangerBorder = false;
        return true;
    }

    /**
     * --- 点击容器空白或分隔符区域时聚焦到合适格子 ---
     * @param event 指针按下事件
     * @returns 无返回值
     */
    public wrapDown(event: PointerEvent): void {
        if (this.element?.dataset?.cgPopOpen !== undefined) {
            clickgo.form.hidePop();
        }
        if (this.propBoolean('disabled')) {
            return;
        }
        const target = event.target as HTMLElement | null;
        if (target?.tagName === 'INPUT') {
            return;
        }
        event.preventDefault();
        this.focus();
    }

    /**
     * --- 格子上右键或长按弹出复制、剪切、粘贴菜单 ---
     * @param index 格子下标
     * @param event 指针按下事件
     * @returns 无返回值
     */
    public cellDown(index: number, event: PointerEvent): void {
        if (this.propBoolean('disabled') || !navigator.clipboard) {
            return;
        }
        this._menuIndex = index;
        clickgo.modules.pointer.menu(event, () => {
            clickgo.form.showPop(this.element, this.refs.pop, event);
        });
    }

    /**
     * --- 执行右键菜单中的剪切、复制或粘贴操作 ---
     * @param action 操作类型
     * @returns 操作完成
     */
    public async execCmd(action: 'cut' | 'copy' | 'paste'): Promise<void> {
        if (this.propBoolean('disabled') || !navigator.clipboard) {
            return;
        }
        if (action === 'paste') {
            if (this.propBoolean('readonly')) {
                return;
            }
            const text = await navigator.clipboard.readText().catch(() => '');
            const chars = this._filterChars(text);
            if (!chars.length) {
                return;
            }
            this._applyChars(this._menuIndex, chars);
            return;
        }
        if (this.propBoolean('mask')) {
            return;
        }
        const value = this._getValue();
        if (!value) {
            return;
        }
        await navigator.clipboard.writeText(value).catch(() => {});
        if (action === 'cut' && !this.propBoolean('readonly')) {
            this.clear();
            this.focus(0);
        }
    }

    /**
     * --- 格子获取焦点时同步激活态并在首次进入控件时触发 focus ---
     * @param index 格子下标
     * @param event 焦点事件
     * @returns 无返回值
     */
    public cellFocus(index: number, event: FocusEvent): void {
        const wasFocused = this.isFocus;
        this.isFocus = true;
        this.activeIndex = index;
        if (this.dangerBorder) {
            this.dangerBorder = false;
        }
        const target = event.target as HTMLInputElement | null;
        if (target?.value) {
            target.select();
        }
        if (!wasFocused) {
            this.emit('focus', event);
        }
    }

    /**
     * --- 仅当焦点离开整个控件时重置状态并触发 blur ---
     * @param event 失焦事件
     * @returns 无返回值
     */
    public cellBlur(event: FocusEvent): void {
        const next = event.relatedTarget as Node | null;
        if (next && this.element?.contains(next)) {
            return;
        }
        this.isFocus = false;
        this.activeIndex = -1;
        this.emit('blur', event);
    }

    /**
     * --- 处理单个格子的输入、覆盖以及多字符自动填充 ---
     * @param index 格子下标
     * @param event 输入事件
     * @returns 无返回值
     */
    public cellInput(index: number, event: Event): void {
        const target = event.target as HTMLInputElement;
        if (this.isComposing) {
            return;
        }
        if (this.propBoolean('disabled') || this.propBoolean('readonly')) {
            target.value = this.cells[index] ?? '';
            return;
        }
        this._handleRawInput(index, target, event as InputEvent);
    }

    /**
     * --- 输入法组合结束后再统一过滤并写入格子 ---
     * @param index 格子下标
     * @param event 组合结束事件
     * @returns 无返回值
     */
    public cellCompositionEnd(index: number, event: CompositionEvent): void {
        this.isComposing = false;
        const target = event.target as HTMLInputElement;
        if (this.propBoolean('disabled') || this.propBoolean('readonly')) {
            target.value = this.cells[index] ?? '';
            return;
        }
        this._handleRawInput(index, target);
    }

    /**
     * --- 处理退格、删除及方向键在格子间的移动 ---
     * @param index 格子下标
     * @param event 键盘按下事件
     * @returns 无返回值
     */
    public cellKeydown(index: number, event: KeyboardEvent): void {
        if (this.propBoolean('disabled')) {
            return;
        }
        if (event.key === 'ArrowLeft') {
            event.preventDefault();
            if (index > 0) {
                this.focus(index - 1);
            }
            return;
        }
        if (event.key === 'ArrowRight') {
            event.preventDefault();
            if (index < this.lengthComp - 1) {
                this.focus(index + 1);
            }
            return;
        }
        if (event.key === 'Home') {
            event.preventDefault();
            this.focus(0);
            return;
        }
        if (event.key === 'End') {
            event.preventDefault();
            this.focus(this.lengthComp - 1);
            return;
        }
        if (this.propBoolean('readonly')) {
            return;
        }
        if (event.key === 'Backspace') {
            event.preventDefault();
            if (this.cells[index]) {
                this.cells[index] = '';
                this._syncDomInputs();
                this._commitChange();
            }
            else if (index > 0) {
                this.cells[index - 1] = '';
                this._syncDomInputs();
                this._commitChange();
                this.focus(index - 1);
            }
            return;
        }
        if (event.key === 'Delete') {
            event.preventDefault();
            if (this.cells[index]) {
                this.cells[index] = '';
                this._syncDomInputs();
                this._commitChange();
            }
        }
    }

    /**
     * --- 处理粘贴事件，将有效字符均摊填充到各个格子 ---
     * @param index 当前粘贴发生的格子下标
     * @param event 粘贴事件
     * @returns 无返回值
     */
    public cellPaste(index: number, event: ClipboardEvent): void {
        if (this.propBoolean('disabled') || this.propBoolean('readonly')) {
            event.preventDefault();
            return;
        }
        const text = event.clipboardData?.getData('text') ?? '';
        const chars = this._filterChars(text);
        event.preventDefault();
        if (!chars.length) {
            return;
        }
        this._applyChars(index, chars);
    }

    /**
     * --- 挂载时初始化格子状态、同步外部绑定并接入 content 校验 ---
     * @returns 无返回值
     */
    public onMounted(): void {
        this._syncFromModel(this.props.modelValue, true);
        this.watch('modelValue', (): void => {
            this._syncFromModel(this.props.modelValue, false);
        });
        this.watch('length', (): void => {
            this._syncFromModel(this.props.modelValue, true);
        });
        this.watch('type', (): void => {
            this._syncFromModel(this.props.modelValue, true);
        });
        const content = this.parentByName('content');
        if (content) {
            this.watch('require', (): void => {
                if (this.propBoolean('require')) {
                    content.controls.push(this);
                }
                else {
                    content.remove(this);
                }
            }, {
                'immediate': true
            });
        }
        if (this.propBoolean('autofocus') && !this.propBoolean('disabled') && !this.propBoolean('readonly')) {
            this.focus();
        }
    }

    /**
     * --- 卸载时从父级 content 校验列表中移除自身 ---
     * @returns 无返回值
     */
    public onUnmounted(): void {
        if (this.propBoolean('require')) {
            const content = this.parentByName('content');
            if (content) {
                content.remove(this);
            }
        }
    }

    /**
     * --- 读取所有格子对应的 input 元素 ---
     * @returns 按顺序排列的输入框列表
     */
    private _getInputs(): HTMLInputElement[] {
        const list = this.element?.querySelectorAll('input');
        return list ? Array.from(list) : [];
    }

    /**
     * --- 拼接当前所有格子的字符作为整体值 ---
     * @returns 当前验证码字符串
     */
    private _getValue(): string {
        return this.cells.slice(0, this.lengthComp).join('');
    }

    /**
     * --- 按 type 过滤出允许写入格子的字符数组 ---
     * @param raw 原始输入字符串
     * @returns 过滤后的单字符数组
     */
    private _filterChars(raw: string): string[] {
        const str = String(raw ?? '');
        if (!str) {
            return [];
        }
        if (this.props.type === 'number') {
            return str.match(/\d/g) ?? [];
        }
        if (this.props.type === 'alphanumeric') {
            return str.match(/[0-9a-zA-Z]/g) ?? [];
        }
        const chars: string[] = [];
        for (const ch of str) {
            if (!/\s/.test(ch)) {
                chars.push(ch);
            }
        }
        return chars;
    }

    /**
     * --- 根据 modelValue 同步内部格子数组 ---
     * @param value 外部绑定值
     * @param force 是否忽略当前拼接值直接重建数组
     * @returns 无返回值
     */
    private _syncFromModel(value: string, force: boolean): void {
        const len = this.lengthComp;
        const chars = this._filterChars(value).slice(0, len);
        const normalized = chars.join('');
        if (!force && this.cells.length === len && this._getValue() === normalized) {
            return;
        }
        const next = new Array<string>(len).fill('');
        for (let i = 0; i < chars.length; ++i) {
            next[i] = chars[i];
        }
        this.cells = next;
        this._lastValue = normalized;
        this._syncDomInputs();
    }

    /**
     * --- 把内部 cells 同步回 DOM 输入框，防止非法字符残留在视图中 ---
     * @returns 无返回值
     */
    private _syncDomInputs(): void {
        const inputs = this._getInputs();
        for (let i = 0; i < inputs.length; ++i) {
            const expected = this.cells[i] ?? '';
            if (inputs[i].value !== expected) {
                inputs[i].value = expected;
            }
        }
    }

    /**
     * --- 解析单个格子上的原始输入，区分清空、单字覆盖和多字符自动填充 ---
     * @param index 格子下标
     * @param target 触发事件的输入框
     * @param event 可选的原生输入事件
     * @returns 无返回值
     */
    private _handleRawInput(index: number, target: HTMLInputElement, event?: InputEvent): void {
        const raw = target.value;
        if (!raw) {
            this.cells[index] = '';
            this._commitChange();
            return;
        }
        const chars = this._filterChars(raw);
        if (!chars.length) {
            target.value = this.cells[index] ?? '';
            return;
        }
        if (chars.length === 1) {
            this.cells[index] = chars[0];
            target.value = chars[0];
            this._commitChange();
            if (index < this.lengthComp - 1) {
                this.focus(index + 1);
            }
            return;
        }
        // --- 已有字符的格子未全选时再键入单个字符，取本次新输入的字符覆盖当前格 ---
        const inserted = event?.inputType === 'insertText' ? this._filterChars(event.data ?? '') : [];
        if (inserted.length === 1) {
            this.cells[index] = inserted[0];
            target.value = inserted[0];
            this._commitChange();
            if (index < this.lengthComp - 1) {
                this.focus(index + 1);
            }
            return;
        }
        this._applyChars(index, chars);
    }

    /**
     * --- 将多字符序列均摊填入格子并更新焦点与事件 ---
     * @param index 触发粘贴或填充的格子下标
     * @param chars 已过滤的有效字符数组
     * @returns 无返回值
     */
    private _applyChars(index: number, chars: string[]): void {
        const len = this.lengthComp;
        // --- 粘贴完整长度验证码时直接从首格开始覆盖，部分粘贴从当前格开始 ---
        const start = chars.length >= len ? 0 : index;
        let lastFilled = start;
        for (let offset = 0; offset < chars.length && (start + offset) < len; ++offset) {
            lastFilled = start + offset;
            this.cells[lastFilled] = chars[offset];
        }
        this._syncDomInputs();
        this._commitChange();
        const nextFocus = lastFilled < len - 1 ? lastFilled + 1 : len - 1;
        this.focus(nextFocus);
    }

    /**
     * --- 向外发射值更新事件，并在全部填满且值有变化时发射 complete ---
     * @returns 无返回值
     */
    private _commitChange(): void {
        const next = this._getValue();
        const changed = next !== this._lastValue;
        this._lastValue = next;
        this.emit('update:modelValue', next);
        if (changed) {
            this.emit('changed', next);
            if (this.isComplete) {
                this.emit('complete', next);
            }
        }
    }

}
