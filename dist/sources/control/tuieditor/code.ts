import * as clickgo from 'clickgo';

/** --- 默认完整工具栏分组；'image' 由 ClickGo 自定义插图按钮承接 --- */
const DEFAULT_TOOLBAR: string[][] = [
    ['heading', 'bold', 'italic', 'strike'],
    ['hr', 'quote'],
    ['ul', 'ol', 'task', 'indent', 'outdent'],
    ['table', 'image', 'link'],
    ['code', 'codeblock'],
    ['scrollSync']
];

export default class extends clickgo.control.AbstractControl {

    public emits = {
        'imgselect': null,
        'imgupload': null,
        'init': null,
        'html': null,

        'update:modelValue': null
    };

    public props: {
        'disabled': boolean | string;

        'modelValue': string;
        'visual': boolean | string;
        'theme': 'dark' | 'light';
        'toolbar'?: string[][];
    } = {
            'disabled': false,

            'modelValue': '',
            'visual': false,
            'theme': 'light',
            'toolbar': undefined
        };

    public notInit = false;

    public isLoading = true;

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

    public access: {
        /** --- 终端控件对象 --- */
        'tuieditor': any;
    } = {
            'tuieditor': undefined
        };

    public async execCmd(ac: string): Promise<void> {
        switch (ac) {
            case 'copy': {
                clickgo.tool.execCommand(ac);
                break;
            }
            case 'cut': {
                clickgo.tool.execCommand('copy');
                this.access.tuieditor.insertText('');
                break;
            }
            case 'paste': {
                try {
                    const ls = await navigator.clipboard.read();
                    for (const item of ls) {
                        if (!item.types.length) {
                            continue;
                        }
                        if (item.types.length === 1) {
                            if (item.types[0].includes('text')) {
                                const data = await item.getType(item.types[0]);
                                this.access.tuieditor.insertText(await data.text());
                                continue;
                            }
                            // --- 图片文件 ---
                            const e: clickgo.control.ITuieditorImguploadEvent = {
                                'detail': {
                                    'file': await item.getType(item.types[0]),
                                    callback: (url: string, opt?: {
                                        'alt'?: string;
                                        'width'?: number;
                                        'height'?: number;
                                        'align'?: string;
                                    }) => {
                                        if (opt && (opt.width ?? opt.height)) {
                                            if (this.access.tuieditor.isMarkdownMode()) {
                                                this.access.tuieditor.replaceSelection(`<div${opt.align ? ' align="center"' : ''}><img src="${url}"${opt.alt ? ` alt="${opt.alt}"` : ''}${opt.width ? ` width="${opt.width}"` : ''}${opt.height ? ` height="${opt.height}"` : ''}></div>`);
                                                return;
                                            }
                                        }
                                        this.access.tuieditor.exec('addImage', {
                                            'imageUrl': url,
                                            'altText': opt?.alt ?? ''
                                        });
                                    }
                                }
                            };
                            this.emit('imgupload', e);
                            continue;
                        }
                        // --- 可能是 HTML ---
                        const blob = await item.getType(item.types[1]);
                        let html = await blob.text();
                        html = html.replace(/<img.+?src=['"](.+?)['"].+?>/gi, '\n\n![image]($1)\n\n').replace(/<\/img>/ig, '').replace(/<[^>]*>/g, '');
                        this.access.tuieditor.insertText(html);
                    }
                }
                catch {
                    break;
                }
                break;
            }
        }
    }

    /**
     * --- 获得初始化时使用的 Toast UI 语言 ---
     * @returns 支持的语言名，其它语言回退英文
     */
    public getLanguage(): string {
        // --- 仅请求下列支持的语言，阿语及其它语言安全回退英文 ---
        const supported: Record<string, string> = {
            'de': 'de-DE',
            'en': 'en',
            'es': 'es-ES',
            'fr': 'fr-FR',
            'ja': 'ja-JP',
            'ko': 'ko-KR',
            'pt': 'pt-BR',
            'ru': 'ru-RU',
            'sc': 'zh-CN',
            'tc': 'zh-TW'
        };
        return supported[this.locale.toLowerCase()] ?? 'en';
    }

    /** --- 编辑正文跟随阿语方向，工具栏语言可独立回退英文 --- */
    private _refreshDirection(): void {
        const rtl = this.locale === 'ar';
        this.refs.content.dir = rtl ? 'rtl' : 'ltr';
        const proseMirror = this.refs.content.querySelector<HTMLElement>('.ProseMirror');
        if (proseMirror) {
            proseMirror.dir = rtl ? 'rtl' : 'ltr';
        }
    }

    public async onMounted(): Promise<void> {
        const tuieditor = await clickgo.core.getModule('@toast-ui/editor');
        if (!tuieditor) {
            // --- 没有成功 ---
            this.isLoading = false;
            this.notInit = true;
            return;
        }
        let language = this.getLanguage();
        if ((await tuieditor.loadLanguage(language)) === false) {
            // --- 失败不影响正文编辑，也不阻止下次初始化重试 ---
            language = 'en';
        }
        if (!this.element.isConnected) {
            return;
        }
        // --- 解析自定义工具栏分组，分离 'image' 位置由 ClickGo 自定义按钮插入 ---
        const rawGroups = Array.isArray(this.props.toolbar) ? this.props.toolbar : DEFAULT_TOOLBAR;
        const toolbarItems: string[][] = [];
        const imageSlots: Array<{ 'groupIndex': number; 'itemIndex': number; }> = [];
        for (const group of rawGroups) {
            if (!Array.isArray(group) || group.length === 0) {
                continue;
            }
            const filtered: string[] = [];
            const groupIndex = toolbarItems.length;
            let hasImage = false;
            for (const item of group) {
                if (item === 'image') {
                    imageSlots.push({ 'groupIndex': groupIndex, 'itemIndex': filtered.length });
                    hasImage = true;
                }
                else if (typeof item === 'string' && item) {
                    filtered.push(item);
                }
            }
            if (filtered.length > 0 || hasImage) {
                toolbarItems.push(filtered);
            }
        }
        this.access.tuieditor = new tuieditor.Editor({
            'el': this.refs.content,
            'height': 'initial',
            'previewStyle': 'vertical',
            'initialEditType': this.propBoolean('visual') ? 'wysiwyg' : 'markdown',
            'hideModeSwitch': true,
            'theme': this.props.theme,
            'initialValue': this.props.modelValue,
            'language': language,
            'autofocus': false,
            'usageStatistics': false,
            'hooks': {
                'addImageBlobHook': (file: File) => {
                    const e: clickgo.control.ITuieditorImguploadEvent = {
                        'detail': {
                            'file': file,
                            callback: (url: string, opt?: {
                                'alt'?: string;
                                'width'?: number;
                                'height'?: number;
                                'align'?: string;
                            }) => {
                                if (opt && (opt.width ?? opt.height)) {
                                    if (this.access.tuieditor.isMarkdownMode()) {
                                        this.access.tuieditor.replaceSelection(`<div${opt.align ? ' align="center"' : ''}><img src="${url}"${opt.alt ? ` alt="${opt.alt}"` : ''}${opt.width ? ` width="${opt.width}"` : ''}${opt.height ? ` height="${opt.height}"` : ''}></div>`);
                                        return;
                                    }
                                }
                                this.access.tuieditor.exec('addImage', {
                                    'imageUrl': url,
                                    'altText': opt?.alt ?? ''
                                });
                            }
                        }
                    };
                    this.emit('imgupload', e);
                }
            },
            'events': {
                // --- 用户输入事件 ---
                change: () => {
                    this.emit('update:modelValue', this.access.tuieditor.getMarkdown());
                    this.emit('html', this.access.tuieditor.getHTML());
                }
            },
            'toolbarItems': toolbarItems
        });
        this._refreshDirection();
        if (imageSlots.length > 0) {
            for (const slot of imageSlots) {
                const cgimage = clickgo.dom.createElement('button');
                cgimage.className = 'image toastui-editor-toolbar-icons';
                cgimage.style.margin = '0';
                cgimage.addEventListener('click', () => {
                    this.emit('imgselect', (url: string, opt?: {
                        'alt'?: string;
                        'width'?: number;
                        'height'?: number;
                        'align'?: string;
                    }) => {
                        if (opt && (opt.width ?? opt.height)) {
                            if (this.access.tuieditor.isMarkdownMode()) {
                                this.access.tuieditor.replaceSelection(`<div${opt.align ? ' align="center"' : ''}><img src="${url}"${opt.alt ? ` alt="${opt.alt}"` : ''}${opt.width ? ` width="${opt.width}"` : ''}${opt.height ? ` height="${opt.height}"` : ''}></div>`);
                                return;
                            }
                        }
                        this.access.tuieditor.exec('addImage', {
                            'imageUrl': url,
                            'altText': opt?.alt ?? ''
                        });
                    });
                });
                this.access.tuieditor.insertToolbarItem(slot, {
                    'name': 'image',
                    'el': cgimage,
                    'tooltip': this.access.tuieditor.i18n.get('Insert image')
                });
            }
        }
        // --- 绑定 paste ---
        this.element.addEventListener('paste', (e: ClipboardEvent) => {
            if (!e.clipboardData) {
                return;
            }
            if (this.propBoolean('visual')) {
                return;
            }
            for (const item of e.clipboardData.items) {
                if (item.kind === 'file') {
                    continue;
                }
                e.preventDefault();
                item.getAsString((html) => {
                    html = html.replace(/<img.+?src=['"](.+?)['"].+?>/gi, '\n\n![image]($1)\n\n').replace(/<\/img>/ig, '').replace(/<[^>]*>/g, '');
                    this.access.tuieditor.insertText(html);
                });
            }
        });
        // --- 绑定 down 事件 ---
        const down = (e: PointerEvent): void => {
            if (this.element.dataset.cgPopOpen !== undefined) {
                clickgo.form.hidePop(this.element);
            }
            const target = e.target as HTMLElement;
            if (!target.classList.contains('ProseMirror') && !clickgo.dom.findParentByClass(target, 'ProseMirror')) {
                return;
            }
            if (target.tagName.toLowerCase() === 'table' || clickgo.dom.findParentByTag(target, 'table')) {
                return;
            }
            // --- 弹出菜单 ---
            clickgo.modules.pointer.menu(e, () => {
                clickgo.form.showPop(this.element, this.refs.pop, e);
            });
        };
        this.element.addEventListener('pointerdown', down, {
            'passive': true
        });
        // --- 监听语言变动 ---
        this.watch('locale', () => {
            if (!this.access.tuieditor) {
                return;
            }
            this._refreshDirection();
            // --- Toast UI 3.2.2 无公开的实例级语言切换接口，工具栏保持初始化语言 ---
        });
        // --- 监听 prop 变动 ---
        this.watch('visual', (): void => {
            if (!this.access.tuieditor) {
                return;
            }
            this.access.tuieditor.changeMode(this.propBoolean('visual') ? 'wysiwyg' : 'markdown');
        });
        this.watch('theme', (): void => {
            if (!this.access.tuieditor) {
                return;
            }
            const el = this.refs.content.children[0];
            if (this.props.theme === 'dark') {
                if (!el.classList.contains('toastui-editor-dark')) {
                    el.classList.add('toastui-editor-dark');
                }
            }
            else {
                if (el.classList.contains('toastui-editor-dark')) {
                    el.classList.remove('toastui-editor-dark');
                }
            }
        }, {
            'immediate': true
        });
        // --- 监听上面的值的变动 ---
        this.watch('modelValue', (v: string) => {
            if (!this.access.tuieditor) {
                return;
            }
            if (v === this.access.tuieditor.getMarkdown()) {
                return;
            }
            this.access.tuieditor.setMarkdown(v);
        });
        // --- 监听 font 相关信息 ---
        clickgo.dom.watchStyle(this.element, ['font-size', 'font-family'], (n, v) => {
            if (!this.access.tuieditor) {
                return;
            }
            const pm: HTMLElement | null = this.refs.content.querySelector('.ProseMirror');
            if (!pm) {
                return;
            }
            switch (n) {
                case 'font-size': {
                    pm.style.fontSize = v;
                    break;
                }
                case 'font-family': {
                    pm.style.fontFamily = v;
                    break;
                }
            }
        }, true);
        // --- 初始化成功 ---
        this.isLoading = false;
        this.emit('init', this.access.tuieditor);
        if (this.props.modelValue) {
            this.emit('html', this.access.tuieditor.getHTML());
        }
    }

}
