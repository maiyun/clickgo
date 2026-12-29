import * as clickgo from 'clickgo';

export default class extends clickgo.control.AbstractControl {

    public emits = {
        'focus': null,
        'blur': null,
        'enter': null,
        'gesture': null,
        'input': null,
        'clientwidth': null,
        'clientheight': null,
        'scrollwidth': null,
        'scrollheight': null,
        'beforechange': null,
        'changed': null,
        'minmaxchange': null,
        'paste-files': null,

        'update:modelValue': null,
        'update:scrollLeft': null,
        'update:scrollTop': null,
        'update:selectionStart': null,
        'update:selectionEnd': null,
    };

    public props: {
        'disabled': boolean | string;
        'readonly': boolean | string;
        'wrap': boolean | string;
        'maxlength': number | string;
        'scroll': boolean | string;
        'autoBottom': boolean | string;
        'autoHeight': boolean | string;
        'gesture': string[] | string;
        'type': 'text' | 'multi' | 'password' | 'number';
        'plain': boolean | string;
        'require': boolean | string;
        'rule': string | RegExp;
        /** --- 0, xs, s, m, l, xl --- */
        'padding': string;
        'keyboard': boolean | string;

        'modelValue': string;
        'placeholder': string;
        'selectionStart': number | string;
        'selectionEnd': number | string;
        'scrollLeft': number | string;
        'scrollTop': number | string;

        'max': number | string | undefined;
        'min': number | string | undefined;
        'step': number | string;
    } = {
            'disabled': false,
            'readonly': false,
            'wrap': true,
            'maxlength': 0,
            'scroll': true,
            'autoBottom': false,
            'autoHeight': false,
            'gesture': [],
            'type': 'text',
            'plain': false,
            'require': false,
            'rule': '',
            'padding': 'm',
            'keyboard': false,

            'modelValue': '',
            'placeholder': '',
            'selectionStart': 0,
            'selectionEnd': 0,
            'scrollLeft': 0,
            'scrollTop': 0,

            'max': undefined,
            'min': undefined,
            'step': 1
        };

    /** --- 当前是否正在显示密码的状态 --- */
    public showPassword = false;

    /** --- autoBottom 开启时当前是否处于自动贴底状态 --- */
    private _stickBottom = false;

    /** --- 当前是否正在执行平滑滚底动画 --- */
    private _smoothToBottom = false;

    /** --- 程序自动滚底写入的目标 scrollTop，用于区分用户主动滚动 --- */
    private _autoScrollTarget: number | null = null;

    /** --- 上一次观测到的纵向滚动位置 --- */
    private _lastScrollTop = 0;

    // --- 其他 ---

    public isFocus = false;

    public value = '';

    /** --- number 模式下的有效步长 --- */
    public get stepComp(): number {
        const step = this.propNumber('step');
        return Number.isFinite(step) && (step > 0) ? step : 1;
    }

    /** --- size，主要是 scroll 用 --- */
    public size = {
        'sw': 0,
        'sh': 0,
        'cw': 0,
        'ch': 0,
        'st': 0,
        'sl': 0
    };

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

    /** --- 可供外部调用，使框获取焦点的事件 --- */
    public focus(): void {
        this.refs.text.focus();
    }

    /**
     * --- 同步读取当前输入框的选区范围与选中文本（number 类型返回空选区） ---
     * @returns 包含起止下标与选中文本的选区快照
     */
    public getSelection(): { 'start': number; 'end': number; 'text': string; } {
        const el = this.refs?.text;
        if (!el || this.props.type === 'number') {
            return { 'start': 0, 'end': 0, 'text': '' };
        }
        const text = typeof el.value === 'string' ? el.value : this.value;
        const rawStart = typeof el.selectionStart === 'number' ? el.selectionStart : 0;
        const rawEnd = typeof el.selectionEnd === 'number' ? el.selectionEnd : rawStart;
        const start = Math.max(0, Math.min(rawStart, text.length));
        const end = Math.max(start, Math.min(rawEnd, text.length));
        return {
            'start': start,
            'end': end,
            'text': text.slice(start, end)
        };
    }

    /**
     * --- 设置当前输入框的选区范围并可选聚焦，自动钳制越界值 ---
     * @param start 选区起始下标
     * @param end 选区结束下标，缺省时与 start 相同
     * @param focus 是否同时聚焦输入框，默认 false
     * @returns 无返回值
     */
    public setSelection(start: number, end?: number, focus: boolean = false): void {
        const el = this.refs?.text;
        if (!el || this.props.type === 'number') {
            return;
        }
        const len = (typeof el.value === 'string' ? el.value : this.value).length;
        const safeStart = Number.isFinite(start) ? Math.max(0, Math.min(Math.trunc(start), len)) : 0;
        const rawEnd = end ?? safeStart;
        const safeEnd = Number.isFinite(rawEnd) ? Math.max(safeStart, Math.min(Math.trunc(rawEnd), len)) : safeStart;
        if (focus) {
            el.focus();
        }
        this._applySelectionRange(safeStart, safeEnd);
        this.emit('update:selectionStart', safeStart);
        this.emit('update:selectionEnd', safeEnd);
    }

    // --- 最大可拖动的 scroll 左侧位置 ---
    public maxScrollLeft(): number {
        return this.refs.text.scrollWidth - this.refs.text.clientWidth;
    }

    /**
     * --- 最大可拖动的 scroll 顶部位置 ---
     */
    public maxScrollTop(): number {
        return this.refs.text.scrollHeight - this.refs.text.clientHeight;
    }

    /**
     * --- 向原生输入框安全写入选区范围，优先使用 setSelectionRange ---
     * @param start 合法起始下标
     * @param end 合法结束下标
     * @returns 无返回值
     */
    private _applySelectionRange(start: number, end: number): void {
        const el = this.refs?.text;
        if (!el) {
            return;
        }
        if (typeof el.setSelectionRange === 'function') {
            el.setSelectionRange(start, end);
            return;
        }
        el.selectionStart = start;
        el.selectionEnd = end;
    }

    /**
     * --- 判断多行文本框当前是否处于底部容差范围内 ---
     * 允许 2px 误差，避免高 DPI 缩放或亚像素行高导致误判脱离底部。
     * @returns 当前是否处于底部
     */
    private _isAtBottom(): boolean {
        const el = this.refs.text;
        if (!el || this.props.type !== 'multi') {
            return false;
        }
        const max = Math.max(0, el.scrollHeight - el.clientHeight);
        return (max - el.scrollTop) <= 2;
    }

    /**
     * --- 多行模式下瞬时滚动到底部并同步滚动状态 ---
     * 用于自动贴底和瞬时 toBottom，避免高频追加时平滑动画造成卡顿。
     * @returns 无返回值
     */
    private _scrollToBottomInstant(): void {
        const el = this.refs.text;
        if (!el || this.props.type !== 'multi') {
            return;
        }
        const max = Math.max(0, el.scrollHeight - el.clientHeight);
        this._smoothToBottom = false;
        if (Math.abs(el.scrollTop - max) > 0.5) {
            this._autoScrollTarget = max;
            el.scrollTop = max;
            this._autoScrollTarget = el.scrollTop;
        }
        this._lastScrollTop = el.scrollTop;
        const st = Math.round(el.scrollTop);
        this.size.st = st;
        if (this.propInt('scrollTop') !== st) {
            this.emit('update:scrollTop', st);
        }
    }

    /**
     * --- 供外部调用，多行模式下滚动到底部 ---
     * 开启 autoBottom 时会同时恢复自动贴底状态。
     * @param smooth 是否平滑滚动，默认 false（瞬时滚底）
     * @returns 无返回值
     */
    public toBottom(smooth: boolean = false): void {
        const el = this.refs.text;
        if (!el || this.props.type !== 'multi') {
            return;
        }
        if (this.propBoolean('autoBottom')) {
            this._stickBottom = true;
        }
        if (smooth && typeof el.scrollTo === 'function') {
            this._smoothToBottom = true;
            this._lastScrollTop = el.scrollTop;
            el.scrollTo({
                'top': Math.max(0, el.scrollHeight - el.clientHeight),
                'behavior': 'smooth'
            });
            return;
        }
        this._scrollToBottomInstant();
    }

    /** --- wrap 的 down --- */
    public down(): void {
        // --- 若正在显示菜单则隐藏 ---
        if (this.element.dataset.cgPopOpen === undefined) {
            return;
        }
        clickgo.form.hidePop();
    }

    /** --- 为 true 的话会显示红色边框 --- */
    public dangerBorder = false;

    /** --- 文本框的 focus 事件 --- */
    public tfocus(e: FocusEvent): void {
        this.isFocus = true;
        this.emit('focus', e);
        if (this.dangerBorder) {
            this.dangerBorder = false;
        }
    }

    /** --- 文本框的 blur 事件 --- */
    public tblur(e: FocusEvent): void {
        // --- 如果是 number 则要判断数字是否符合 min max，不能在 input 判断，因为会导致用户无法正常输入数字，比如最小值是 10，他在输入 1 的时候就自动重置成 10 了 ---
        const target = e.target as HTMLInputElement | HTMLTextAreaElement;
        if (this.checkNumber(target)) {
            const mxEvent: clickgo.control.ITextMinMaxChangeEvent = {
                'go': true,
                preventDefault: function() {
                    this.go = false;
                },
                'detail': {
                    'before': this.value,
                    'value': target.value,
                }
            };
            this.emit('minmaxchange', mxEvent);
            if (mxEvent.go) {
                const event: clickgo.control.ITextBeforeChangeEvent = {
                    'go': true,
                    preventDefault: function() {
                        this.go = false;
                    },
                    'detail': {
                        'value': target.value,
                        'change': undefined
                    }
                };
                this.emit('beforechange', event);
                if (event.go) {
                    // --- 允许 ---
                    if (event.detail.change !== undefined) {
                        target.value = event.detail.change;
                    }
                    this.value = target.value;
                    this.emit('update:modelValue', this.value);
                    // --- changed ---
                    this.emit('changed');
                }
                else {
                    // --- 禁止 ---
                    target.value = this.value;
                }
            }
            else {
                // --- 禁止 ---
                target.value = this.value;
            }
        }
        this.isFocus = false;
        this.emit('blur', e);
        // --- 判断是否显示红色边框 ---
        this.check();
    }

    /** --- 文本框的 input 事件 --- */
    public input(e: InputEvent): void {
        const target = e.target as HTMLInputElement | HTMLTextAreaElement;
        const event: clickgo.control.ITextBeforeChangeEvent = {
            'go': true,
            preventDefault: function() {
                this.go = false;
            },
            'detail': {
                'value': target.value,
                'change': undefined
            }
        };
        this.emit('beforechange', event);
        if (!event.go) {
            target.value = this.value;
            this.emit('input');
            return;
        }
        if (event.detail.change !== undefined) {
            target.value = event.detail.change;
        }
        this.value = target.value;
        if (this.props.type === 'multi') {
            this.size.sh = target.scrollHeight;
            this.size.ch = target.clientHeight;
        }
        this.emit('update:modelValue', this.value);
        // --- changed ---
        this.emit('changed');
        this.emit('input');
    }

    /** --- 检测 value 值是否符合 max 和 min --- */
    public checkNumber(target?: HTMLInputElement | HTMLTextAreaElement): boolean {
        target ??= this.refs.text as unknown as HTMLInputElement | HTMLTextAreaElement;
        if (this.props.type !== 'number') {
            return false;
        }
        let change = false;
        if (!target.value && this.value) {
            change = true;
        }
        if (target.value) {
            const val = parseFloat(target.value);
            if (this.props.max !== undefined && this.props.max !== 'undefined' && val > this.propNumber('max')) {
                target.value = this.propNumber('max').toString();
                change = true;
            }
            if (this.props.min !== undefined && this.props.min !== 'undefined' && val < this.propNumber('min')) {
                target.value = this.propNumber('min').toString();
                change = true;
            }
        }
        return change;
    }

    /** --- input 的 scroll 事件 --- */
    public scrollEvent(): void {
        // --- scroll left ---
        let sl = Math.round(clickgo.dom.getScrollInlineOffset(this.refs.text));
        const msl = this.maxScrollLeft();
        if (sl > msl) {
            sl = msl;
        }
        this.size.sl = sl;
        if (this.propInt('scrollLeft') !== sl) {
            this.emit('update:scrollLeft', sl);
        }
        // --- scroll top ---
        const rawTop = this.refs.text.scrollTop;
        let st = Math.round(rawTop);
        const mst = this.maxScrollTop();
        if (st > mst) {
            st = mst;
        }
        this.size.st = st;
        if (this.propInt('scrollTop') !== st) {
            this.emit('update:scrollTop', st);
        }
        if (this.props.type === 'multi') {
            const isAutoScroll = this._autoScrollTarget !== null
                && Math.abs(rawTop - this._autoScrollTarget) <= 1;
            this._autoScrollTarget = null;
            if (!isAutoScroll) {
                if (this._smoothToBottom) {
                    if (this._isAtBottom()) {
                        this._smoothToBottom = false;
                        if (this.propBoolean('autoBottom')) {
                            this._stickBottom = true;
                        }
                    }
                    else if (rawTop < this._lastScrollTop) {
                        // --- 平滑滚底期间用户向上滚动，立即取消贴底 ---
                        this._smoothToBottom = false;
                        this._stickBottom = false;
                    }
                }
                else if (this.propBoolean('autoBottom')) {
                    this._stickBottom = this._isAtBottom();
                }
            }
            this._lastScrollTop = rawTop;
        }
    }

    private _gesture(e: WheelEvent | PointerEvent): void {
        clickgo.modules.pointer.gesture(e, (e, dir) => {
            switch (dir) {
                case 'top': {
                    if (this.refs.text.scrollTop > 0) {
                        return -1;
                    }
                    else {
                        if (this.propArray('gesture').includes('top')) {
                            return 1;
                        }
                    }
                    break;
                }
                case 'bottom': {
                    if (Math.round(this.refs.text.scrollTop) < this.maxScrollTop()) {
                        return -1;
                    }
                    else {
                        if (this.propArray('gesture').includes('bottom')) {
                            return 1;
                        }
                    }
                    break;
                }
                case 'left': {
                    if (clickgo.dom.getScrollLeft(this.refs.text) > 0) {
                        return -1;
                    }
                    else {
                        if (this.propArray('gesture').includes('left')) {
                            return 1;
                        }
                    }
                    break;
                }
                default: {
                    if (Math.round(clickgo.dom.getScrollLeft(this.refs.text)) < this.maxScrollLeft()) {
                        return -1;
                    }
                    else {
                        if (this.propArray('gesture').includes('right')) {
                            return 1;
                        }
                    }
                }
            }
            return 0;
        }, (dir) => {
            this.emit('gesture', dir);
        });
    }

    /**
     * --- 电脑的 wheel 事件，横向滚动不能被屏蔽 ---
     */
    public wheel(e: WheelEvent): void {
        this._gesture(e);
    }

    /** --- input 的 contextmenu 以及 gesture --- */
    public inputDown(e: PointerEvent): void {
        this._gesture(e);
        // --- 长按触发 contextmenu ---
        if (!navigator.clipboard) {
            return;
        }
        clickgo.modules.pointer.menu(e, (e) => {
            clickgo.form.showPop(this.element, this.refs.pop, e);
        });
    }

    public select(e: InputEvent): void {
        e.stopPropagation();
    }

    /** --- up/down 按钮点击时，阻止默认事件 --- */
    public udDown(e: PointerEvent): void {
        e.preventDefault();
        if (this.isFocus) {
            return;
        }
        this.refs.text.focus();
    }

    /**
     * --- 按原生 number 规则计算步进后的值 ---
     * @param stepCount 步进次数，正数增加、负数减少
     * @returns 步进后的数值字符串
     */
    private _getSteppedValue(stepCount: number): string {
        if (stepCount === 0) {
            return this.value;
        }
        const target = this.refs.text as unknown as HTMLInputElement;
        const value = target.value;
        target.value = this.value;
        if (stepCount > 0) {
            target.stepUp(stepCount);
        }
        else {
            target.stepDown(-stepCount);
        }
        const stepped = target.value;
        target.value = value;
        return stepped;
    }

    /**
     * --- number 模式下，点击右侧的控制按钮 ---
     * @param stepCount 步进次数，正数增加、负数减少
     */
    public numberClick(stepCount: number): void {
        const n = this._getSteppedValue(stepCount);
        if (n === this.value) {
            return;
        }
        const event: clickgo.control.ITextBeforeChangeEvent = {
            'go': true,
            preventDefault: function() {
                this.go = false;
            },
            'detail': {
                'value': n,
                'change': undefined
            }
        };
        this.emit('beforechange', event);
        if (!event.go) {
            return;
        }
        this.value = event.detail.change ?? n;
        this.emit('update:modelValue', this.value);
        // --- changed ---
        this.emit('changed');
        this.emit('input');
    }

    /**
     * --- prepend 区域在 number 模式下左右拖拽改变数值，类似 PS 的数值拖拽效果 ---
     * @param e 指针事件
     */
    public prependDrag(e: PointerEvent): void {
        if (this.props.type !== 'number') {
            return;
        }
        e.preventDefault();
        const el = e.currentTarget as HTMLElement;
        el.setPointerCapture(e.pointerId);
        let lastX = e.clientX;
        /** --- 累计未达到阈值的像素偏移量 --- */
        let accumulate = 0;

        const onMove = (me: PointerEvent): void => {
            accumulate += me.clientX - lastX;
            lastX = me.clientX;
            // --- 每 5px 变化 1 个步长 ---
            const steps = Math.trunc(accumulate / 5);
            if (steps === 0) {
                return;
            }
            accumulate -= steps * 5;
            const n = this._getSteppedValue(steps);
            if (n === this.value) {
                return;
            }
            const event: clickgo.control.ITextBeforeChangeEvent = {
                'go': true,
                preventDefault: function() {
                    this.go = false;
                },
                'detail': {
                    'value': n,
                    'change': undefined
                }
            };
            this.emit('beforechange', event);
            if (!event.go) {
                return;
            }
            this.value = event.detail.change ?? n;
            this.emit('update:modelValue', this.value);
            this.emit('changed');
            this.emit('input');
        };

        const onEnd = (): void => {
            el.removeEventListener('pointermove', onMove);
            el.removeEventListener('pointerup', onEnd);
            el.removeEventListener('pointercancel', onEnd);
        };

        el.addEventListener('pointermove', onMove);
        el.addEventListener('pointerup', onEnd);
        el.addEventListener('pointercancel', onEnd);
    }

    /** --- 执行复制粘贴剪切等操作 --- */
    public async execCmd(ac: string): Promise<void> {
        this.refs.text.focus();
        if (ac === 'paste') {
            // --- 粘贴（同时兼容剪贴板图片与纯文本） ---
            if (this.propBoolean('readonly')) {
                return;
            }
            const pasted = await this._readClipboardForPaste();
            if (pasted.files.length > 0) {
                this.emit('paste-files', {
                    'detail': { 'files': pasted.files, 'source': 'paste' },
                });
            }
            if (!pasted.text) {
                return;
            }
            const str = pasted.text;
            const start = this.getSelection().start;
            const value = this.value.slice(0, start)
            + str
            + this.value.slice(this.getSelection().end);
            const event: clickgo.control.ITextBeforeChangeEvent = {
                'go': true,
                preventDefault: function() {
                    this.go = false;
                },
                'detail': {
                    'value': value,
                    'change': undefined
                }
            };
            this.emit('beforechange', event);
            if (!event.go) {
                return;
            }
            this.value = event.detail.change ?? value;
            this.emit('update:modelValue', this.value);
            // --- changed ---
            this.emit('changed');
            this.emit('input');
            const caret = start + str.length;
            await this.nextTick();
            this.setSelection(caret, caret);
        }
        else {
            // --- 复制、剪切 ---
            clickgo.tool.execCommand(ac);
        }
    }

    /**
     * --- 从系统剪贴板读取文件与纯文本（供右键菜单“粘上”兼容图片、文件及文本粘贴） ---
     * @returns 剪贴板中的文件列表与文本内容
     */
    private async _readClipboardForPaste(): Promise<{ 'text': string; 'files': File[]; }> {
        const files: File[] = [];
        let text = '';
        if (typeof navigator.clipboard?.read === 'function') {
            try {
                const items = await navigator.clipboard.read();
                let fileIdx = 0;
                for (const item of items) {
                    const fileType = item.types.find(type => !type.startsWith('text/') && !type.startsWith('web '));
                    if (fileType) {
                        const blob = await item.getType(fileType);
                        const slash = fileType.indexOf('/');
                        const subtype = slash >= 0 ? fileType.slice(slash + 1) : '';
                        const rawExt = subtype.split('+')[0].toLowerCase().replace(/[^a-z0-9]/g, '');
                        const ext = rawExt === 'jpeg' ? 'jpg' : (rawExt || 'bin');
                        const prefix = fileType.startsWith('image/') ? 'pasted-image' : 'pasted-file';
                        files.push(new File([blob], `${prefix}-${++fileIdx}.${ext}`, { 'type': blob.type || fileType }));
                    }
                    else if (!text && item.types.includes('text/plain')) {
                        const textBlob = await item.getType('text/plain');
                        text = await textBlob.text();
                    }
                }
                if (files.length > 0 || text) {
                    return { 'text': text, 'files': files };
                }
            }
            catch {
                // --- 浏览器不支持或拒绝 clipboard.read 时降级到纯文本读取 ---
            }
        }
        if (typeof navigator.clipboard?.readText === 'function') {
            try {
                text = await navigator.clipboard.readText();
            }
            catch {
                text = '';
            }
        }
        return { 'text': text, 'files': files };
    }

    /** --- ref 的 text 可能经历多次卸载加载，所以需要重新判断是否正常 watch --- */
    public checkWatch(): void {
        if (clickgo.dom.isWatchProperty(this.refs.text)) {
            return;
        }
        clickgo.dom.watchProperty(this.refs.text, [
            'selectionStart',
            'selectionEnd',
            'scrollWidth',
            'scrollHeight'
        ], (n, v): void => {
            if (v === null) {
                v = 0;
            }
            switch (n) {
                // --- 选择改变 ---
                case 'selectionStart':
                case 'selectionEnd': {
                    this.emit('update:' + n, v);
                    break;
                }
                // --- 内容改变 ---
                case 'scrollWidth':
                case 'scrollHeight': {
                    this.emit(n.toLowerCase(), v);
                    if (n === 'scrollWidth') {
                        this.size.sw = parseFloat(v);
                    }
                    else {
                        this.size.sh = parseFloat(v);
                        if (this.propBoolean('autoBottom') && this._stickBottom) {
                            this._scrollToBottomInstant();
                        }
                    }
                    break;
                }
            }
        }, true);
        // --- 大小改变 ---
        clickgo.dom.watchSize(this, this.refs.text, () => {
            this.size.cw = this.refs.text.clientWidth;
            this.emit('clientwidth', this.refs.text.clientWidth);
            this.size.ch = this.refs.text.clientHeight;
            this.emit('clientheight', this.refs.text.clientHeight);
            if (this.propBoolean('autoBottom') && this._stickBottom) {
                this._scrollToBottomInstant();
            }
        }, true);
    }

    /** --- 文本框的键盘事件 --- */
    public keydown(e: KeyboardEvent): void {
        if (e.key === 'Enter') {
            this.emit('enter');
        }
    }

    /** --- 检测 require 和 rule --- */
    public check(): boolean {
        // --- 先检测必填 ---
        if (this.propBoolean('require')) {
            if (!this.value) {
                this.dangerBorder = true;
                return false;
            }
        }
        if (!this.value) {
            return true;
        }
        // --- 再检测是否符合格式 ---
        if (!this.props.rule) {
            return true;
        }
        const reg = this.props.rule instanceof RegExp ? this.props.rule : new RegExp(this.props.rule.slice(1, -1));
        const r = reg.test(this.value);
        if (r) {
            return true;
        }
        this.dangerBorder = true;
        return false;
    }

    /** --- 文本框的键盘图标点下事件 --- */
    public kbdown(e: PointerEvent): void {
        e.preventDefault();
    }

    public showKeyboard(): void {
        if (clickgo.dom.is.keyboard) {
            clickgo.form.hideKeyboard();
            return;
        }
        clickgo.form.showKeyboard();
    }

    public onMounted(): void {
        // --- prop 修改值 ---
        this.watch('modelValue', async (): Promise<void> => {
            if (this.value === this.props.modelValue) {
                return;
            }
            if (this.dangerBorder) {
                this.dangerBorder = false;
            }
            this.value = this.props.modelValue;
            await this.nextTick();
            this.checkNumber();
            if (this.propNumber('maxlength') && this.refs.text.value.length > this.propNumber('maxlength')) {
                this.refs.text.value = this.refs.text.value.slice(0, this.propNumber('maxlength'));
            }
            // --- 有可能设置后控件实际值和设置的值不同，所以要重新判断一下 ---
            if (this.refs.text.value === this.value) {
                this.check();
                if (this.propBoolean('autoBottom') && this._stickBottom) {
                    this._scrollToBottomInstant();
                }
                return;
            }
            const event: clickgo.control.ITextBeforeChangeEvent = {
                'go': true,
                preventDefault: function() {
                    this.go = false;
                },
                'detail': {
                    'value': this.refs.text.value,
                    'change': undefined
                }
            };
            this.emit('beforechange', event);
            if (!event.go) {
                this.check();
                this.refs.text.value = this.value;
                return;
            }
            this.value = event.detail.change ?? this.refs.text.value;
            this.emit('update:modelValue', this.value);
            // --- changed ---
            this.emit('changed');
            this.check();
            if (this.propBoolean('autoBottom') && this._stickBottom) {
                this._scrollToBottomInstant();
            }
        }, {
            'immediate': true
        });
        // --- 监听 text 相关 ---
        this.watch('type', async (): Promise<void> => {
            await this.nextTick();
            if (this.checkNumber()) {
                const mxEvent: clickgo.control.ITextMinMaxChangeEvent = {
                    'go': true,
                    preventDefault: function() {
                        this.go = false;
                    },
                    'detail': {
                        'before': this.value,
                        'value': this.refs.text.value
                    }
                };
                this.emit('minmaxchange', mxEvent);
                if (mxEvent.go) {
                    const event: clickgo.control.ITextBeforeChangeEvent = {
                        'go': true,
                        preventDefault: function() {
                            this.go = false;
                        },
                        'detail': {
                            'value': this.value,
                            'change': undefined
                        }
                    };
                    this.emit('beforechange', event);
                    if (event.go) {
                        // --- 允许 ---
                        this.value = event.detail.change ?? this.refs.text.value;
                        this.emit('update:modelValue', this.value);
                        // --- changed ---
                        this.emit('changed');
                    }
                    else {
                        // --- 禁止 ---
                        this.refs.text.value = this.value;
                    }
                }
            }
            await this.nextTick();
            this.checkWatch();
            if (this.props.type === 'multi' && this.propBoolean('autoBottom')) {
                this._stickBottom = true;
                this._scrollToBottomInstant();
            }
            else {
                this._stickBottom = false;
                this._smoothToBottom = false;
            }
        });
        this.watch('autoBottom', (): void => {
            if (!this.propBoolean('autoBottom') || this.props.type !== 'multi') {
                this._stickBottom = false;
                this._smoothToBottom = false;
                return;
            }
            this._stickBottom = this._isAtBottom();
        });
        this.watch('max', async () => {
            await this.nextTick();
            if (this.checkNumber()) {
                const mxEvent: clickgo.control.ITextMinMaxChangeEvent = {
                    'go': true,
                    preventDefault: function() {
                        this.go = false;
                    },
                    'detail': {
                        'before': this.value,
                        'value': this.refs.text.value
                    }
                };
                this.emit('minmaxchange', mxEvent);
                if (!mxEvent.go) {
                    this.refs.text.value = this.value;
                    return;
                }
                const event: clickgo.control.ITextBeforeChangeEvent = {
                    'go': true,
                    preventDefault: function() {
                        this.go = false;
                    },
                    'detail': {
                        'value': this.value,
                        'change': undefined
                    }
                };
                this.emit('beforechange', event);
                if (!event.go) {
                    this.refs.text.value = this.value;
                    return;
                }
                this.value = event.detail.change ?? this.refs.text.value;
                this.emit('update:modelValue', this.value);
                // --- changed ---
                this.emit('changed');
            }
        });
        this.watch('min', async () => {
            await this.nextTick();
            if (this.checkNumber()) {
                const mxEvent: clickgo.control.ITextMinMaxChangeEvent = {
                    'go': true,
                    preventDefault: function() {
                        this.go = false;
                    },
                    'detail': {
                        'before': this.value,
                        'value': this.refs.text.value
                    }
                };
                this.emit('minmaxchange', mxEvent);
                if (!mxEvent.go) {
                    this.refs.text.value = this.value;
                    return;
                }
                const event: clickgo.control.ITextBeforeChangeEvent = {
                    'go': true,
                    preventDefault: function() {
                        this.go = false;
                    },
                    'detail': {
                        'value': this.value,
                        'change': undefined
                    }
                };
                this.emit('beforechange', event);
                if (!event.go) {
                    this.refs.text.value = this.value;
                    return;
                }
                this.value = event.detail.change ?? this.refs.text.value;
                this.emit('update:modelValue', this.value);
                // --- changed ---
                this.emit('changed');
            }
        });
        this.watch('maxlength', () => {
            if (!this.propNumber('maxlength')) {
                return;
            }
            if (this.value.length <= this.propNumber('maxlength')) {
                return;
            }
            const value = this.value.slice(0, this.propNumber('maxlength'));
            const event: clickgo.control.ITextBeforeChangeEvent = {
                'go': true,
                preventDefault: function() {
                    this.go = false;
                },
                'detail': {
                    'value': value,
                    'change': undefined
                }
            };
            this.emit('beforechange', event);
            if (!event.go) {
                return;
            }
            this.value = event.detail.change ?? value;
            this.emit('update:modelValue', this.value);
            // --- changed ---
            this.emit('changed');
        });
        this.watch('scrollLeft', (): void => {
            const prop = this.propInt('scrollLeft');
            if (prop === Math.round(clickgo.dom.getScrollInlineOffset(this.refs.text))) {
                return;
            }
            clickgo.dom.setScrollInlineOffset(this.refs.text, prop);
        });
        this.watch('locale', async (): Promise<void> => {
            // --- 祖先 dir 变更后，按公开的逻辑 inline 偏移恢复输入框位置 ---
            await this.nextTick();
            clickgo.dom.setScrollInlineOffset(this.refs.text, this.propInt('scrollLeft'));
        });
        this.watch('scrollTop', (): void => {
            const prop = this.propInt('scrollTop');
            if (prop === Math.round(this.refs.text.scrollTop)) {
                return;
            }
            this._smoothToBottom = false;
            this.refs.text.scrollTop = prop;
            this._lastScrollTop = this.refs.text.scrollTop;
            if (this.propBoolean('autoBottom') && this.props.type === 'multi') {
                this._stickBottom = this._isAtBottom();
            }
        });
        this.watch('selectionStart', (): void => {
            if (this.props.type === 'number' || !this.refs?.text) {
                return;
            }
            const len = (typeof this.refs.text.value === 'string' ? this.refs.text.value : this.value).length;
            const raw = this.propInt('selectionStart');
            const nextStart = Number.isFinite(raw) ? Math.max(0, Math.min(raw, len)) : 0;
            const cur = this.getSelection();
            if (nextStart === cur.start) {
                return;
            }
            this._applySelectionRange(nextStart, Math.max(nextStart, cur.end));
        });
        this.watch('selectionEnd', (): void => {
            if (this.props.type === 'number' || !this.refs?.text) {
                return;
            }
            const len = (typeof this.refs.text.value === 'string' ? this.refs.text.value : this.value).length;
            const raw = this.propInt('selectionEnd');
            const nextEnd = Number.isFinite(raw) ? Math.max(0, Math.min(raw, len)) : 0;
            const cur = this.getSelection();
            if (nextEnd === cur.end) {
                return;
            }
            this._applySelectionRange(Math.min(cur.start, nextEnd), nextEnd);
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

        // --- 对 scroll 位置进行归位 ---
        const initScrollTop = this.propInt('scrollTop');
        this.refs.text.scrollTop = initScrollTop;
        this._lastScrollTop = this.refs.text.scrollTop;
        clickgo.dom.setScrollInlineOffset(this.refs.text, this.propInt('scrollLeft'));
        if (this.props.type !== 'number') {
            const len = (typeof this.refs.text.value === 'string' ? this.refs.text.value : this.value).length;
            const rawStart = this.propInt('selectionStart');
            const rawEnd = this.propInt('selectionEnd');
            const initStart = Number.isFinite(rawStart) ? Math.max(0, Math.min(rawStart, len)) : 0;
            const initEnd = Number.isFinite(rawEnd) ? Math.max(initStart, Math.min(rawEnd, len)) : initStart;
            this._applySelectionRange(initStart, initEnd);
        }
        if (this.props.type === 'multi' && this.propBoolean('autoBottom')) {
            this._stickBottom = (initScrollTop === 0) || this._isAtBottom();
            if (this._stickBottom) {
                this._scrollToBottomInstant();
            }
        }

        this.checkWatch();
    }

    public onUnmounted(): void {
        if (this.propBoolean('require')) {
            const content = this.parentByName('content');
            if (content) {
                content.remove(this);
            }
        }
    }

}
