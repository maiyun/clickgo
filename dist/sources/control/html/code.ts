import * as clickgo from 'clickgo';

/** --- 选区快照，用于在右键菜单点击时兜底恢复或复制 --- */
interface ISelectionSnapshot {
    'text': string;
    'range': Range;
}

/** --- 不承载文本输入的 input 类型，按下 Ctrl/Cmd+A 时仍交由容器全选 --- */
const NON_TEXT_INPUT_TYPES = new Set(['checkbox', 'radio', 'button', 'submit', 'reset', 'range', 'color', 'file', 'image']);

export default class extends clickgo.control.AbstractControl {

    public props: {
        'html': string;
        'css': string;
        'selectable': boolean | string;
    } = {
            'html': '',
            'css': '',
            'selectable': false
        };

    public htmlPrep: string = '';

    /** --- 右键菜单打开时当前控件内是否存在有效选区 --- */
    public hasSelection = false;

    /** --- 右键菜单打开时当前内容区是否存在可选内容 --- */
    public hasContent = false;

    /** --- 设备信息，用于区分 macOS 与其他平台快捷键修饰键 --- */
    public device = clickgo.getDevice();

    /** --- 非响应式私有状态，避免 Vue Proxy 包装原生 Range 对象 --- */
    public access: {
        'selectionSnapshot': ISelectionSnapshot | null;
    } = {
            'selectionSnapshot': null
        };

    /** --- 语言包 --- */
    public localeData = {
        'en': {
            'copy': 'Copy',
            'copyPlain': 'Copy as plain text',
            'selectAll': 'Select all'
        },
        'sc': {
            'copy': '复制',
            'copyPlain': '复制纯文本',
            'selectAll': '全选'
        },
        'tc': {
            'copy': '複製',
            'copyPlain': '複製純文字',
            'selectAll': '全選'
        },
        'ja': {
            'copy': 'コピー',
            'copyPlain': 'プレーンテキストとしてコピー',
            'selectAll': 'すべて選択'
        },
        'ko': {
            'copy': '복사',
            'copyPlain': '일반 텍스트로 복사',
            'selectAll': '모두 선택'
        },
        'th': {
            'copy': 'คัดลอก',
            'copyPlain': 'คัดลอกเป็นข้อความธรรมดา',
            'selectAll': 'เลือกทั้งหมด'
        },
        'es': {
            'copy': 'Copiar',
            'copyPlain': 'Copiar como texto sin formato',
            'selectAll': 'Seleccionar todo'
        },
        'de': {
            'copy': 'Kopieren',
            'copyPlain': 'Als Klartext kopieren',
            'selectAll': 'Alles auswählen'
        },
        'fr': {
            'copy': 'Copier',
            'copyPlain': 'Copier en texte brut',
            'selectAll': 'Tout sélectionner'
        },
        'pt': {
            'copy': 'Copiar',
            'copyPlain': 'Copiar como texto simples',
            'selectAll': 'Selecionar tudo'
        },
        'ru': {
            'copy': 'Копировать',
            'copyPlain': 'Копировать как обычный текст',
            'selectAll': 'Выделить всё'
        },
        'vi': {
            'copy': 'Sao chép',
            'copyPlain': 'Sao chép dạng văn bản thuần',
            'selectAll': 'Chọn tất cả'
        },
        'ar': {
            'copy': 'نسخ',
            'copyPlain': 'نسخ كنص عادي',
            'selectAll': 'تحديد الكل'
        },
        'id': {
            'copy': 'Salin',
            'copyPlain': 'Salin sebagai teks biasa',
            'selectAll': 'Pilih semua'
        },
        'it': {
            'copy': 'Copia',
            'copyPlain': 'Copia come testo normale',
            'selectAll': 'Seleziona tutto'
        },
        'tr': {
            'copy': 'Kopyala',
            'copyPlain': 'Düz metin olarak kopyala',
            'selectAll': 'Tümünü seç'
        }
    };

    // --- 编译后的布局标签列 ---
    public get layout(): string {
        let layout = this.props.html;
        if (!layout) {
            return '';
        }
        layout = layout.replace(/ on(\w+=)/gi, ' data-on$1');
        layout = layout.replace(/<style>[\s\S]*?<\/style>/gi, '');
        layout = layout.replace(/<script>[\s\S]*?<\/script>/gi, '');
        layout = clickgo.tool.layoutAddTagClassAndReTagName(layout, false);
        layout = clickgo.tool.layoutClassPrepend(layout, [this.htmlPrep + '_']);
        return layout;
    }

    /** --- html 内部的 style 标签的 style --- */
    public get innerStyle(): string {
        const layout = this.props.html;
        if (!layout) {
            return '';
        }
        const styles: string[] = [];
        layout.replace(/<style>([\s\S]*?)<\/style>/gi, function(t: string, t1: string) {
            styles.push(t1);
            return '';
        });
        return styles.join('');
    }

    // --- 编译后的样式表 ---
    public get style(): string {
        /** --- 加入尾随 --- */
        const after = (list: string[], after: string): string => {
            const rtn: string[] = [];
            for (const item of list) {
                rtn.push(item + after);
            }
            return rtn.join(',');
        };
        /** --- 预设 css --- */
        const pre: string[] = [];

        /** --- 按钮类 --- */
        const buttons = ['input[type=submit]', 'input[type=button]', 'button'];
        pre.push(buttons.join(',') + '{border:solid .5px var(--g-border-color);background:var(--g-background);color:inherit;font:inherit;padding:var(--g-padding);border-radius:var(--g-radius);outline:dotted .5px transparent;outline-offset:-4px;line-height:inherit;}');
        pre.push(after(buttons, ':hover') + '{border:solid .5px var(--g-border-color-hover);background:var(--g-background-hover);color:var(--g-color-hover)}');
        pre.push(after(buttons, ':active') + '{border:solid .5px var(--g-border-color-active);background:var(--g-background-active);color:var(--g-color-active)}');
        pre.push(after(buttons, ':focus:not(:active):not(:hover)') + '{border:solid .5px var(--g-border-color-focus);background:var(--g-background-focus);color:var(--g-color-focus)}');
        pre.push(after(buttons, ':focus') + '{outline-color:var(--g-focusbox-border-color)}');
        pre.push(after(buttons, ':disabled') + '{border:solid .5px var(--g-border-color-disabled);background:var(--g-background-disabled);color:var(--g-color-disabled)}');

        /** --- 输入框类 --- */
        const texts = ['input:not([type])', 'input[type=text]', 'input[type=password]', 'input[type=email]', 'input[type=url]', 'input[type=tel]', 'input[type=search]', 'input[type=color]', 'input[type=number]'];
        pre.push(texts.join(',') + '{border:solid .5px var(--g-plain-border-color);background:var(--g-plain-background);color:inherit;font:inherit;padding:var(--g-padding);border-radius:var(--g-radius);outline:none;line-height:inherit}');
        pre.push(after(texts, ':hover') + '{border:solid .5px var(--g-plain-border-color-hover)}');
        pre.push(after(texts, ':active') + '{border:solid .5px var(--g-plain-border-color-active)}');
        pre.push(after(texts, ':focus:not(:active):not(:hover)') + '{border:solid .5px var(--g-plain-border-color-focus)}');
        pre.push(after(texts, ':disabled') + '{border:solid .5px var(--g-plain-border-color-disabled);background:var(--g-plain-background-disabled);color:var(--g-plain-color-disabled)}');

        // --- 可选中模式下恢复链接和非文本元素的指针样式，避免被文本光标覆盖 ---
        if (this.propBoolean('selectable')) {
            pre.push('a{cursor:pointer}');
            pre.push('img,hr,input[type=checkbox],input[type=radio],input[type=button],input[type=submit],button{cursor:default}');
        }

        return clickgo.tool.stylePrepend(pre.join('') + (this.props.css ? this.props.css : '') + this.innerStyle, this.htmlPrep + '_').style;
    }

    /**
     * --- 处理内容区指针按下：关闭已打开的菜单并按需绑定右键菜单 ---
     * 触屏设备保留系统原生选区与菜单，非 HTTPS 缺省 clipboard 时不弹出右键菜单。
     * @param e 指针事件
     */
    public down(e: PointerEvent): void {
        if (!this.propBoolean('selectable')) {
            return;
        }
        if (this.element.dataset.cgPopOpen !== undefined) {
            clickgo.form.hidePop();
        }
        if (!navigator.clipboard || e.pointerType === 'touch') {
            return;
        }
        clickgo.modules.pointer.menu(e, (me) => {
            this._refreshMenuState();
            if (this.element.dataset.cgPopOpen !== undefined) {
                clickgo.form.hidePop();
            }
            clickgo.form.showPop(this.element, this.refs.pop, me);
        });
    }

    /**
     * --- 可选中模式下拦截 Ctrl/Cmd+A，将全选范围限制在当前控件内容区内 ---
     * 若焦点位于内部文本输入框或可编辑区域，放行浏览器默认行为。
     * @param e 键盘事件
     */
    public keydown(e: KeyboardEvent): void {
        if (!this.propBoolean('selectable') || e.isComposing || e.altKey || e.shiftKey) {
            return;
        }
        const isPrimary = this.device.os === 'macos'
            ? (e.metaKey && !e.ctrlKey)
            : (e.ctrlKey && !e.metaKey);
        if (!isPrimary || e.key.toLowerCase() !== 'a') {
            return;
        }
        const target = e.target as HTMLElement | null;
        if (target && this._isEditableTarget(target)) {
            return;
        }
        e.preventDefault();
        e.stopPropagation();
        this._selectAll();
    }

    /**
     * --- 执行右键菜单命令：默认复制保留富文本格式，复制纯文本仅写纯文本，全选限定在当前内容区 ---
     * @param ac 命令类型
     */
    public async execCmd(ac: 'copy' | 'copyPlain' | 'selectAll'): Promise<void> {
        if (!this.propBoolean('selectable')) {
            return;
        }
        if (ac === 'selectAll') {
            this._selectAll();
            return;
        }
        if (ac === 'copyPlain') {
            if (!navigator.clipboard) {
                return;
            }
            const text = this._getScopedSelection()?.text ?? this.access.selectionSnapshot?.text ?? '';
            if (!text) {
                return;
            }
            try {
                await navigator.clipboard.writeText(text);
            }
            catch {
                // --- 剪贴板权限受限时静默中止，不抛未捕获异常 ---
            }
            return;
        }
        const live = this._getScopedSelection();
        if (!live && !this._restoreSelectionSnapshot()) {
            return;
        }
        clickgo.tool.execCommand('copy');
    }

    /**
     * --- 判断按键目标是否属于内部文本可编辑元素 ---
     * @param target 键盘事件目标节点
     * @returns 是否应交由元素自身处理全选
     */
    private _isEditableTarget(target: HTMLElement): boolean {
        if (target.isContentEditable || target.tagName === 'TEXTAREA') {
            return true;
        }
        if (target.tagName === 'INPUT') {
            const type = ((target as HTMLInputElement).type || 'text').toLowerCase();
            return !NON_TEXT_INPUT_TYPES.has(type);
        }
        return false;
    }

    /**
     * --- 判断内容区内是否存在可供全选的文本或媒体元素 ---
     * @returns 内容区是否非空
     */
    private _hasSelectableContent(): boolean {
        const content = this.refs.content as HTMLElement | undefined;
        if (!content) {
            return false;
        }
        if ((content.textContent ?? '').length > 0) {
            return true;
        }
        return Boolean(content.querySelector('img, svg, table'));
    }

    /**
     * --- 读取位于当前内容区内的有效选区快照 ---
     * 选区为空、折叠或超出当前内容区边界时返回 null，避免误复制其他控件的选区。
     * @returns 选区文本与克隆范围；无有效选区时返回 null
     */
    private _getScopedSelection(): ISelectionSnapshot | null {
        const content = this.refs.content as HTMLElement | undefined;
        if (!content) {
            return null;
        }
        const selection = window.getSelection();
        if (!selection || selection.rangeCount === 0 || selection.isCollapsed) {
            return null;
        }
        const range = selection.getRangeAt(0);
        if (!content.contains(range.startContainer) || !content.contains(range.endContainer)) {
            return null;
        }
        const text = selection.toString();
        if (!text) {
            return null;
        }
        return {
            'text': text,
            'range': range.cloneRange()
        };
    }

    /**
     * --- 当点击菜单导致选区折叠时，尝试恢复打开菜单前记录的选区范围 ---
     * @returns 是否成功恢复到当前内容区的有效选区
     */
    private _restoreSelectionSnapshot(): boolean {
        const content = this.refs.content as HTMLElement | undefined;
        const snapshot = this.access.selectionSnapshot;
        if (!content || !snapshot) {
            return false;
        }
        if (!content.contains(snapshot.range.startContainer) || !content.contains(snapshot.range.endContainer)) {
            return false;
        }
        const selection = window.getSelection();
        if (!selection) {
            return false;
        }
        selection.removeAllRanges();
        selection.addRange(snapshot.range.cloneRange());
        return !selection.isCollapsed;
    }

    /**
     * --- 在弹出右键菜单前同步各菜单项可用状态并缓存选区快照 ---
     */
    private _refreshMenuState(): void {
        const scoped = this._getScopedSelection();
        this.access.selectionSnapshot = scoped;
        this.hasSelection = scoped !== null;
        this.hasContent = this._hasSelectableContent();
    }

    /**
     * --- 将选区全选为当前内容区，并把焦点切回当前控件以便继续使用快捷键 ---
     */
    private _selectAll(): void {
        const content = this.refs.content as HTMLElement | undefined;
        if (!content || !this._hasSelectableContent()) {
            return;
        }
        const selection = window.getSelection();
        if (!selection) {
            return;
        }
        // --- 先聚焦当前控件再写入选区，避免聚焦操作把刚建立的选区重置 ---
        this.element.focus({ 'preventScroll': true });
        const range = document.createRange();
        range.selectNodeContents(content);
        selection.removeAllRanges();
        selection.addRange(range);
    }

    /**
     * --- 清理落在当前内容区内的选区及缓存快照，不影响页面其他控件的选区 ---
     */
    private _clearScopedSelection(): void {
        this.access.selectionSnapshot = null;
        this.hasSelection = false;
        const content = this.refs.content as HTMLElement | undefined;
        const selection = window.getSelection();
        if (!content || !selection || selection.rangeCount === 0) {
            return;
        }
        const range = selection.getRangeAt(0);
        if (content.contains(range.startContainer) || content.contains(range.endContainer)) {
            selection.removeAllRanges();
        }
    }

    public onMounted(): void | Promise<void> {
        this.htmlPrep = 'cg-hscope' + Math.round(Math.random() * 1000000000000000).toString();
        this.watch('selectable', (): void => {
            if (this.propBoolean('selectable')) {
                return;
            }
            this._clearScopedSelection();
            if (this.element.dataset.cgPopOpen !== undefined) {
                clickgo.form.hidePop();
            }
        });
        this.watch('html', (): void => {
            this.access.selectionSnapshot = null;
            this.hasSelection = false;
            if (this.element.dataset.cgPopOpen !== undefined) {
                clickgo.form.hidePop();
            }
        });
    }

    public onBeforeUnmount(): void {
        this.access.selectionSnapshot = null;
        if (this.element.dataset.cgPopOpen !== undefined) {
            clickgo.form.hidePop();
        }
    }

}
