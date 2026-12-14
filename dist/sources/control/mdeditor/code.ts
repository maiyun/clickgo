import * as clickgo from 'clickgo';

/** --- 默认完整工具栏分组 --- */
const DEFAULT_TOOLBAR: string[][] = [
    ['heading', 'bold', 'italic', 'strike'],
    ['quote', 'hr'],
    ['ul', 'ol', 'task'],
    ['code', 'codeblock'],
    ['link', 'image', 'table']
];

/** --- 支持的工具栏按钮白名单 --- */
const SUPPORTED_TOOLS = new Set([
    'heading', 'bold', 'italic', 'strike',
    'quote', 'hr',
    'ul', 'ol', 'task',
    'code', 'codeblock',
    'link', 'image', 'table'
]);

/** --- 编辑器支持的三种显示模式 --- */
type TEditorMode = 'edit' | 'split' | 'preview';

/**
 * --- 根据计算背景色判断当前主题是否为暗色 ---
 * @param color getComputedStyle 返回的 background-color 字符串
 * @returns 是否为暗色背景
 */
function isDarkBackground(color: string): boolean {
    const match = /rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)(?:\s*,\s*([\d.]+))?\s*\)/i.exec(color);
    if (match) {
        const alpha = match[4] === undefined ? 1 : Number(match[4]);
        if (alpha > 0) {
            const luminance = 0.299 * Number(match[1]) + 0.587 * Number(match[2]) + 0.114 * Number(match[3]);
            return luminance < 128;
        }
    }
    const name = clickgo.theme.global?.config.name ?? '';
    return name === 'dark' || name.endsWith('-dark');
}

/**
 * --- 规范化模式参数，无效值回退为分屏 ---
 * @param mode 外部传入的模式值
 * @returns 合法的编辑器模式
 */
function normalizeMode(mode?: string): TEditorMode {
    if (mode === 'edit' || mode === 'split' || mode === 'preview') {
        return mode;
    }
    return 'split';
}

export default class extends clickgo.control.AbstractControl {

    public emits = {
        'imgselect': null,
        'imgupload': null,
        'init': null,
        'html': null,

        'update:modelValue': null,
        'update:mode': null
    };

    public props: {
        'disabled': boolean | string;
        'readonly': boolean | string;
        'modelValue': string;
        'mode': TEditorMode;
        'theme': 'auto' | 'light' | 'dark';
        'toolbar'?: string[][];
        'scrollSync': boolean | string;
        'css': string;
        'selectable': boolean | string;
    } = {
            'disabled': false,
            'readonly': false,
            'modelValue': '',
            'mode': 'split',
            'theme': 'auto',
            'toolbar': undefined,
            'scrollSync': true,
            'css': '',
            'selectable': false
        };

    public currentMode: TEditorMode = 'split';

    public scrollSyncEnabled = true;

    public detectedDark = false;

    public isUnmounting = false;

    public access: {
        // --- Monaco 运行时对象由子控件动态加载，无法使用静态类型 ---
        'monaco': any;
        'instance': any;
        'disposables': Array<{ dispose(): void; }>;
        'syncSource': '' | 'editor' | 'preview';
        'syncTimer': ReturnType<typeof setTimeout> | undefined;
    } = {
            'monaco': undefined,
            'instance': undefined,
            'disposables': [],
            'syncSource': '',
            'syncTimer': undefined
        };

    public localeData = {
        'en': {
            'heading': 'Heading',
            'h1': 'Heading 1',
            'h2': 'Heading 2',
            'h3': 'Heading 3',
            'h4': 'Heading 4',
            'h5': 'Heading 5',
            'h6': 'Heading 6',
            'bold': 'Bold',
            'italic': 'Italic',
            'strike': 'Strikethrough',
            'quote': 'Blockquote',
            'hr': 'Horizontal rule',
            'ul': 'Bullet list',
            'ol': 'Ordered list',
            'task': 'Task list',
            'code': 'Inline code',
            'codeblock': 'Code block',
            'link': 'Link',
            'image': 'Image',
            'table': 'Table',
            'edit': 'Edit',
            'split': 'Split',
            'preview': 'Preview',
            'scrollSync': 'Sync scroll'
        },
        'sc': {
            'heading': '标题',
            'h1': '一级标题',
            'h2': '二级标题',
            'h3': '三级标题',
            'h4': '四级标题',
            'h5': '五级标题',
            'h6': '六级标题',
            'bold': '加粗',
            'italic': '斜体',
            'strike': '删除线',
            'quote': '引用',
            'hr': '分隔线',
            'ul': '无序列表',
            'ol': '有序列表',
            'task': '任务列表',
            'code': '行内代码',
            'codeblock': '代码块',
            'link': '链接',
            'image': '图片',
            'table': '表格',
            'edit': '编辑',
            'split': '分屏',
            'preview': '预览',
            'scrollSync': '同步滚动'
        },
        'tc': {
            'heading': '標題',
            'h1': '一級標題',
            'h2': '二級標題',
            'h3': '三級標題',
            'h4': '四級標題',
            'h5': '五級標題',
            'h6': '六級標題',
            'bold': '粗體',
            'italic': '斜體',
            'strike': '刪除線',
            'quote': '引用',
            'hr': '分隔線',
            'ul': '無序清單',
            'ol': '有序清單',
            'task': '任務清單',
            'code': '行內程式碼',
            'codeblock': '程式碼區塊',
            'link': '連結',
            'image': '圖片',
            'table': '表格',
            'edit': '編輯',
            'split': '分割',
            'preview': '預覽',
            'scrollSync': '同步捲動'
        },
        'ja': {
            'heading': '見出し',
            'h1': '見出し 1',
            'h2': '見出し 2',
            'h3': '見出し 3',
            'h4': '見出し 4',
            'h5': '見出し 5',
            'h6': '見出し 6',
            'bold': '太字',
            'italic': '斜体',
            'strike': '取り消し線',
            'quote': '引用',
            'hr': '水平線',
            'ul': '箇条書き',
            'ol': '番号付きリスト',
            'task': 'タスクリスト',
            'code': 'インラインコード',
            'codeblock': 'コードブロック',
            'link': 'リンク',
            'image': '画像',
            'table': '表',
            'edit': '編集',
            'split': '分割',
            'preview': 'プレビュー',
            'scrollSync': 'スクロール同期'
        },
        'ko': {
            'heading': '제목',
            'h1': '제목 1',
            'h2': '제목 2',
            'h3': '제목 3',
            'h4': '제목 4',
            'h5': '제목 5',
            'h6': '제목 6',
            'bold': '굵게',
            'italic': '기울임꼴',
            'strike': '취소선',
            'quote': '인용',
            'hr': '구분선',
            'ul': '글머리 기호',
            'ol': '번호 매기기',
            'task': '작업 목록',
            'code': '인라인 코드',
            'codeblock': '코드 블록',
            'link': '링크',
            'image': '이미지',
            'table': '표',
            'edit': '편집',
            'split': '분할',
            'preview': '미리보기',
            'scrollSync': '스크롤 동기화'
        },
        'th': {
            'heading': 'หัวข้อ',
            'h1': 'หัวข้อ 1',
            'h2': 'หัวข้อ 2',
            'h3': 'หัวข้อ 3',
            'h4': 'หัวข้อ 4',
            'h5': 'หัวข้อ 5',
            'h6': 'หัวข้อ 6',
            'bold': 'ตัวหนา',
            'italic': 'ตัวเอียง',
            'strike': 'ขีดฆ่า',
            'quote': 'อ้างอิง',
            'hr': 'เส้นคั่น',
            'ul': 'รายการแบบจุด',
            'ol': 'รายการแบบเลข',
            'task': 'รายการงาน',
            'code': 'โค้ดในบรรทัด',
            'codeblock': 'บล็อกโค้ด',
            'link': 'ลิงก์',
            'image': 'รูปภาพ',
            'table': 'ตาราง',
            'edit': 'แก้ไข',
            'split': 'แบ่งหน้าจอ',
            'preview': 'ตัวอย่าง',
            'scrollSync': 'เลื่อนพร้อมกัน'
        },
        'es': {
            'heading': 'Encabezado',
            'h1': 'Encabezado 1',
            'h2': 'Encabezado 2',
            'h3': 'Encabezado 3',
            'h4': 'Encabezado 4',
            'h5': 'Encabezado 5',
            'h6': 'Encabezado 6',
            'bold': 'Negrita',
            'italic': 'Cursiva',
            'strike': 'Tachado',
            'quote': 'Cita',
            'hr': 'Línea horizontal',
            'ul': 'Lista con viñetas',
            'ol': 'Lista numerada',
            'task': 'Lista de tareas',
            'code': 'Código en línea',
            'codeblock': 'Bloque de código',
            'link': 'Enlace',
            'image': 'Imagen',
            'table': 'Tabla',
            'edit': 'Editar',
            'split': 'Dividido',
            'preview': 'Vista previa',
            'scrollSync': 'Sincronizar desplazamiento'
        },
        'de': {
            'heading': 'Überschrift',
            'h1': 'Überschrift 1',
            'h2': 'Überschrift 2',
            'h3': 'Überschrift 3',
            'h4': 'Überschrift 4',
            'h5': 'Überschrift 5',
            'h6': 'Überschrift 6',
            'bold': 'Fett',
            'italic': 'Kursiv',
            'strike': 'Durchgestrichen',
            'quote': 'Zitat',
            'hr': 'Trennlinie',
            'ul': 'Aufzählung',
            'ol': 'Nummerierte Liste',
            'task': 'Aufgabenliste',
            'code': 'Inline-Code',
            'codeblock': 'Codeblock',
            'link': 'Link',
            'image': 'Bild',
            'table': 'Tabelle',
            'edit': 'Bearbeiten',
            'split': 'Geteilt',
            'preview': 'Vorschau',
            'scrollSync': 'Scrollen synchronisieren'
        },
        'fr': {
            'heading': 'Titre',
            'h1': 'Titre 1',
            'h2': 'Titre 2',
            'h3': 'Titre 3',
            'h4': 'Titre 4',
            'h5': 'Titre 5',
            'h6': 'Titre 6',
            'bold': 'Gras',
            'italic': 'Italique',
            'strike': 'Barré',
            'quote': 'Citation',
            'hr': 'Ligne horizontale',
            'ul': 'Liste à puces',
            'ol': 'Liste numérotée',
            'task': 'Liste de tâches',
            'code': 'Code en ligne',
            'codeblock': 'Bloc de code',
            'link': 'Lien',
            'image': 'Image',
            'table': 'Tableau',
            'edit': 'Éditer',
            'split': 'Partagé',
            'preview': 'Aperçu',
            'scrollSync': 'Synchroniser le défilement'
        },
        'pt': {
            'heading': 'Título',
            'h1': 'Título 1',
            'h2': 'Título 2',
            'h3': 'Título 3',
            'h4': 'Título 4',
            'h5': 'Título 5',
            'h6': 'Título 6',
            'bold': 'Negrito',
            'italic': 'Itálico',
            'strike': 'Tachado',
            'quote': 'Citação',
            'hr': 'Linha horizontal',
            'ul': 'Lista com marcadores',
            'ol': 'Lista numerada',
            'task': 'Lista de tarefas',
            'code': 'Código em linha',
            'codeblock': 'Bloco de código',
            'link': 'Link',
            'image': 'Imagem',
            'table': 'Tabela',
            'edit': 'Editar',
            'split': 'Dividido',
            'preview': 'Visualizar',
            'scrollSync': 'Sincronizar rolagem'
        },
        'ru': {
            'heading': 'Заголовок',
            'h1': 'Заголовок 1',
            'h2': 'Заголовок 2',
            'h3': 'Заголовок 3',
            'h4': 'Заголовок 4',
            'h5': 'Заголовок 5',
            'h6': 'Заголовок 6',
            'bold': 'Жирный',
            'italic': 'Курсив',
            'strike': 'Зачёркнутый',
            'quote': 'Цитата',
            'hr': 'Разделитель',
            'ul': 'Маркированный список',
            'ol': 'Нумерованный список',
            'task': 'Список задач',
            'code': 'Встроенный код',
            'codeblock': 'Блок кода',
            'link': 'Ссылка',
            'image': 'Изображение',
            'table': 'Таблица',
            'edit': 'Редактор',
            'split': 'Раздельно',
            'preview': 'Просмотр',
            'scrollSync': 'Синхронизация прокрутки'
        },
        'vi': {
            'heading': 'Tiêu đề',
            'h1': 'Tiêu đề 1',
            'h2': 'Tiêu đề 2',
            'h3': 'Tiêu đề 3',
            'h4': 'Tiêu đề 4',
            'h5': 'Tiêu đề 5',
            'h6': 'Tiêu đề 6',
            'bold': 'In đậm',
            'italic': 'In nghiêng',
            'strike': 'Gạch ngang',
            'quote': 'Trích dẫn',
            'hr': 'Đường kẻ ngang',
            'ul': 'Danh sách dấu chấm',
            'ol': 'Danh sách đánh số',
            'task': 'Danh sách công việc',
            'code': 'Mã nội tuyến',
            'codeblock': 'Khối mã',
            'link': 'Liên kết',
            'image': 'Hình ảnh',
            'table': 'Bảng',
            'edit': 'Chỉnh sửa',
            'split': 'Chia đôi',
            'preview': 'Xem trước',
            'scrollSync': 'Đồng bộ cuộn'
        },
        'ar': {
            'heading': 'عنوان',
            'h1': 'عنوان 1',
            'h2': 'عنوان 2',
            'h3': 'عنوان 3',
            'h4': 'عنوان 4',
            'h5': 'عنوان 5',
            'h6': 'عنوان 6',
            'bold': 'عريض',
            'italic': 'مائل',
            'strike': 'يتوسطه خط',
            'quote': 'اقتباس',
            'hr': 'خط أفقي',
            'ul': 'قائمة نقطية',
            'ol': 'قائمة مرقمة',
            'task': 'قائمة مهام',
            'code': 'شفرة مضمنة',
            'codeblock': 'كتلة شفرة',
            'link': 'رابط',
            'image': 'صورة',
            'table': 'جدول',
            'edit': 'تحرير',
            'split': 'منقسم',
            'preview': 'معاينة',
            'scrollSync': 'مزامنة التمرير'
        },
        'id': {
            'heading': 'Judul',
            'h1': 'Judul 1',
            'h2': 'Judul 2',
            'h3': 'Judul 3',
            'h4': 'Judul 4',
            'h5': 'Judul 5',
            'h6': 'Judul 6',
            'bold': 'Tebal',
            'italic': 'Miring',
            'strike': 'Coret',
            'quote': 'Kutipan',
            'hr': 'Garis horizontal',
            'ul': 'Daftar poin',
            'ol': 'Daftar bernomor',
            'task': 'Daftar tugas',
            'code': 'Kode sebaris',
            'codeblock': 'Blok kode',
            'link': 'Tautan',
            'image': 'Gambar',
            'table': 'Tabel',
            'edit': 'Edit',
            'split': 'Bagi',
            'preview': 'Pratinjau',
            'scrollSync': 'Sinkronkan gulir'
        },
        'it': {
            'heading': 'Intestazione',
            'h1': 'Intestazione 1',
            'h2': 'Intestazione 2',
            'h3': 'Intestazione 3',
            'h4': 'Intestazione 4',
            'h5': 'Intestazione 5',
            'h6': 'Intestazione 6',
            'bold': 'Grassetto',
            'italic': 'Corsivo',
            'strike': 'Barrato',
            'quote': 'Citazione',
            'hr': 'Linea orizzontale',
            'ul': 'Elenco puntato',
            'ol': 'Elenco numerato',
            'task': 'Elenco attività',
            'code': 'Codice in linea',
            'codeblock': 'Blocco di codice',
            'link': 'Collegamento',
            'image': 'Immagine',
            'table': 'Tabella',
            'edit': 'Modifica',
            'split': 'Diviso',
            'preview': 'Anteprima',
            'scrollSync': 'Sincronizza scorrimento'
        },
        'tr': {
            'heading': 'Başlık',
            'h1': 'Başlık 1',
            'h2': 'Başlık 2',
            'h3': 'Başlık 3',
            'h4': 'Başlık 4',
            'h5': 'Başlık 5',
            'h6': 'Başlık 6',
            'bold': 'Kalın',
            'italic': 'İtalik',
            'strike': 'Üstü çizili',
            'quote': 'Alıntı',
            'hr': 'Yatay çizgi',
            'ul': 'Madde işaretli liste',
            'ol': 'Numaralı liste',
            'task': 'Görev listesi',
            'code': 'Satır içi kod',
            'codeblock': 'Kod bloğu',
            'link': 'Bağlantı',
            'image': 'Görsel',
            'table': 'Tablo',
            'edit': 'Düzenle',
            'split': 'Bölünmüş',
            'preview': 'Önizleme',
            'scrollSync': 'Kaydırmayı eşitle'
        }
    };

    /** --- 过滤后的工具栏分组 --- */
    public get toolbarGroups(): string[][] {
        const raw = Array.isArray(this.props.toolbar) ? this.props.toolbar : DEFAULT_TOOLBAR;
        const groups: string[][] = [];
        for (const group of raw) {
            if (!Array.isArray(group)) {
                continue;
            }
            const filtered = group.filter((item) => typeof item === 'string' && SUPPORTED_TOOLS.has(item));
            if (filtered.length > 0) {
                groups.push(filtered);
            }
        }
        return groups;
    }

    /** --- Monaco 编辑器主题名 --- */
    public get monacoTheme(): string {
        if (this.props.theme === 'dark') {
            return 'vs-dark';
        }
        if (this.props.theme === 'light') {
            return 'vs';
        }
        return this.detectedDark ? 'vs-dark' : 'vs';
    }

    /** --- 面向 Markdown 写作的 Monaco 选项 --- */
    public get monacoOptions(): Record<string, unknown> {
        return {
            'wordWrap': 'on',
            'minimap': { 'enabled': false },
            'scrollBeyondLastLine': false,
            'lineNumbers': 'off',
            'glyphMargin': false,
            'folding': false,
            'lineDecorationsWidth': 12,
            'renderLineHighlight': 'none',
            'overviewRulerBorder': false,
            'overviewRulerLanes': 0,
            'hideCursorInOverviewRuler': true,
            'padding': { 'top': 12, 'bottom': 12 }
        };
    }

    /** --- 格式化按钮是否禁用 --- */
    public get formatDisabled(): boolean {
        return this.propBoolean('disabled') || this.propBoolean('readonly') || this.currentMode === 'preview';
    }

    /**
     * --- 切换编辑、分屏或预览模式 ---
     * @param mode 目标显示模式
     */
    public setMode(mode: TEditorMode): void {
        if (this.propBoolean('disabled')) {
            return;
        }
        const next = normalizeMode(mode);
        if (this.currentMode === next) {
            return;
        }
        this.currentMode = next;
        this.emit('update:mode', next);
    }

    /**
     * --- 切换分屏滚动同步开关 ---
     */
    public toggleScrollSync(): void {
        if (this.propBoolean('disabled')) {
            return;
        }
        this.scrollSyncEnabled = !this.scrollSyncEnabled;
    }

    /**
     * --- 转发 Monaco 源码变更 ---
     * @param value 最新 Markdown 源码
     */
    public onEditorValue(value: string): void {
        this.emit('update:modelValue', value);
    }

    /**
     * --- 转发 Marked 渲染结果 ---
     * @param html 解析后的安全 HTML
     */
    public onPreviewHtml(html: string): void {
        this.emit('html', html);
    }

    /**
     * --- 绑定 Monaco 实例并注册分屏滚动同步监听 ---
     * @param info Monaco init 事件载荷
     */
    public onEditorInit(info: { 'monaco': any; 'instance': any; }): void {
        if (this.isUnmounting) {
            return;
        }
        this.access.monaco = info.monaco;
        this.access.instance = info.instance;
        const disposable = info.instance?.onDidScrollChange?.(() => {
            this._syncFromEditor();
        });
        if (disposable) {
            this.access.disposables.push(disposable);
        }
        this.emit('init', info);
    }

    /**
     * --- 接收 Monaco 粘贴的图片文件并触发上传回调 ---
     * @param event 图片粘贴事件
     */
    public onEditorPasteImage(event: { 'detail': { 'file': File; }; }): void {
        const file = event?.detail?.file;
        if (!file || this.formatDisabled) {
            return;
        }
        this._emitImageUpload(file);
    }

    /**
     * --- 处理拖拽图片到编辑区域 ---
     * @param e 浏览器拖放事件
     */
    public onDropFile(e: DragEvent): void {
        if (this.formatDisabled) {
            return;
        }
        const files = e.dataTransfer?.files;
        if (!files?.length) {
            return;
        }
        for (const file of files) {
            if (file.type.startsWith('image/')) {
                e.preventDefault();
                this._emitImageUpload(file);
            }
        }
    }

    /**
     * --- 预览区滚动时反向同步 Monaco 滚动位置 ---
     */
    public onPreviewScroll(): void {
        if (this.isUnmounting || this.currentMode !== 'split' || !this.scrollSyncEnabled) {
            return;
        }
        if (this.access.syncSource === 'editor') {
            return;
        }
        const editor = this.access.instance;
        const previewEl = this.refs.previewPane as HTMLElement | undefined;
        if (!editor || !previewEl) {
            return;
        }
        const maxPreview = previewEl.scrollHeight - previewEl.clientHeight;
        const maxEditor = editor.getScrollHeight() - editor.getLayoutInfo().height;
        if (maxPreview <= 0 || maxEditor <= 0) {
            return;
        }
        const ratio = Math.min(1, Math.max(0, previewEl.scrollTop / maxPreview));
        this._lockScrollSync('preview');
        editor.setScrollTop(Math.round(ratio * maxEditor));
    }

    /**
     * --- 执行工具栏 Markdown 插入或包裹动作 ---
     * @param tool 工具标识
     * @param level 标题级别（1-6）
     */
    public applyTool(tool: string, level?: number): void {
        if (this.formatDisabled) {
            return;
        }
        if (tool === 'image') {
            this.emit('imgselect', (url: string, opt?: clickgo.control.IMdeditorImageOptions) => {
                this._insertImage(url, opt);
            });
            return;
        }
        switch (tool) {
            case 'heading': {
                const headingLevel = Math.min(6, Math.max(1, level ?? 2));
                this._prefixLines(`${'#'.repeat(headingLevel)} `, /^#{1,6}\s+/);
                break;
            }
            case 'bold': {
                this._wrapSelection('**', '**', 'bold');
                break;
            }
            case 'italic': {
                this._wrapSelection('*', '*', 'italic');
                break;
            }
            case 'strike': {
                this._wrapSelection('~~', '~~', 'strikethrough');
                break;
            }
            case 'code': {
                this._wrapSelection('`', '`', 'code');
                break;
            }
            case 'quote': {
                this._prefixLines('> ');
                break;
            }
            case 'ul': {
                this._prefixLines('- ');
                break;
            }
            case 'ol': {
                this._prefixLines('1. ', undefined, true);
                break;
            }
            case 'task': {
                this._prefixLines('- [ ] ');
                break;
            }
            case 'hr': {
                this._insertText('\n\n---\n\n');
                break;
            }
            case 'codeblock': {
                this._insertCodeBlock();
                break;
            }
            case 'link': {
                this._insertLink();
                break;
            }
            case 'table': {
                this._insertText('\n| Column 1 | Column 2 | Column 3 |\n| --- | --- | --- |\n| Cell 1 | Cell 2 | Cell 3 |\n');
                break;
            }
        }
    }

    /** --- 编辑区滚动时按比例同步右侧预览区 --- */
    private _syncFromEditor(): void {
        if (this.isUnmounting || this.currentMode !== 'split' || !this.scrollSyncEnabled) {
            return;
        }
        if (this.access.syncSource === 'preview') {
            return;
        }
        const editor = this.access.instance;
        const previewEl = this.refs.previewPane as HTMLElement | undefined;
        if (!editor || !previewEl) {
            return;
        }
        const maxEditor = editor.getScrollHeight() - editor.getLayoutInfo().height;
        const maxPreview = previewEl.scrollHeight - previewEl.clientHeight;
        if (maxEditor <= 0 || maxPreview <= 0) {
            return;
        }
        const ratio = Math.min(1, Math.max(0, editor.getScrollTop() / maxEditor));
        this._lockScrollSync('editor');
        previewEl.scrollTop = Math.round(ratio * maxPreview);
    }

    /** --- 短暂锁定滚动同步方向，避免左右面板来回抖动 --- */
    private _lockScrollSync(source: 'editor' | 'preview'): void {
        this.access.syncSource = source;
        clearTimeout(this.access.syncTimer);
        this.access.syncTimer = setTimeout(() => {
            this.access.syncSource = '';
            this.access.syncTimer = undefined;
        }, 120);
    }

    /** --- 触发图片上传事件并提供回填回调 --- */
    private _emitImageUpload(file: File): void {
        const e: clickgo.control.IMdeditorImguploadEvent = {
            'detail': {
                'file': file,
                callback: (url: string, opt?: clickgo.control.IMdeditorImageOptions) => {
                    this._insertImage(url, opt);
                }
            }
        };
        this.emit('imgupload', e);
    }

    /** --- 将图片 Markdown 或带尺寸的 HTML 写入当前光标位置 --- */
    private _insertImage(url: string, opt?: clickgo.control.IMdeditorImageOptions): void {
        if (!url) {
            return;
        }
        if (opt && (opt.width ?? opt.height)) {
            const alignAttr = opt.align ? ` align="${opt.align}"` : '';
            const altAttr = opt.alt ? ` alt="${opt.alt}"` : '';
            const widthAttr = opt.width ? ` width="${opt.width}"` : '';
            const heightAttr = opt.height ? ` height="${opt.height}"` : '';
            this._insertText(`<div${alignAttr}><img src="${url}"${altAttr}${widthAttr}${heightAttr}></div>`);
            return;
        }
        this._insertText(`![${opt?.alt ?? ''}](${url})`);
    }

    /** --- 在 Monaco 当前选区执行文本替换，保留撤销历史 --- */
    private _insertText(text: string): void {
        const editor = this.access.instance;
        const model = editor?.getModel?.();
        const selection = editor?.getSelection?.();
        if (!editor || !model || !selection) {
            return;
        }
        editor.focus();
        editor.pushUndoStop();
        editor.executeEdits('clickgo.mdeditor', [{
            'range': selection,
            'text': text,
            'forceMoveMarkers': true
        }]);
        editor.pushUndoStop();
    }

    /** --- 用成对语法标记包裹当前选区，无选区时插入占位文本并选中 --- */
    private _wrapSelection(prefix: string, suffix: string, placeholder: string): void {
        const editor = this.access.instance;
        const model = editor?.getModel?.();
        const selection = editor?.getSelection?.();
        if (!editor || !model || !selection) {
            return;
        }
        const selected = String(model.getValueInRange(selection) ?? '');
        const inner = selected.length > 0 ? selected : placeholder;
        const text = `${prefix}${inner}${suffix}`;
        editor.focus();
        editor.pushUndoStop();
        editor.executeEdits('clickgo.mdeditor', [{
            'range': selection,
            'text': text,
            'forceMoveMarkers': true
        }]);
        editor.pushUndoStop();
        if (!selected) {
            const startCol = selection.startColumn + prefix.length;
            editor.setSelection({
                'startLineNumber': selection.startLineNumber,
                'startColumn': startCol,
                'endLineNumber': selection.startLineNumber,
                'endColumn': startCol + inner.length
            });
        }
    }

    /** --- 为当前选区覆盖的每一行添加行首前缀 --- */
    private _prefixLines(prefix: string, replacePattern?: RegExp, numbered: boolean = false): void {
        const editor = this.access.instance;
        const model = editor?.getModel?.();
        const selection = editor?.getSelection?.();
        if (!editor || !model || !selection) {
            return;
        }
        const startLine = selection.startLineNumber;
        const endLine = selection.endLineNumber;
        const lines: string[] = [];
        for (let line = startLine; line <= endLine; ++line) {
            const raw = model.getLineContent(line);
            const cleaned = replacePattern ? raw.replace(replacePattern, '') : raw;
            const currentPrefix = numbered ? `${line - startLine + 1}. ` : prefix;
            lines.push(`${currentPrefix}${cleaned}`);
        }
        const fullRange = {
            'startLineNumber': startLine,
            'startColumn': 1,
            'endLineNumber': endLine,
            'endColumn': model.getLineMaxColumn(endLine)
        };
        editor.focus();
        editor.pushUndoStop();
        editor.executeEdits('clickgo.mdeditor', [{
            'range': fullRange,
            'text': lines.join('\n'),
            'forceMoveMarkers': true
        }]);
        editor.pushUndoStop();
    }

    /** --- 插入代码块并将光标定位到代码行 --- */
    private _insertCodeBlock(): void {
        const editor = this.access.instance;
        const model = editor?.getModel?.();
        const selection = editor?.getSelection?.();
        if (!editor || !model || !selection) {
            return;
        }
        const selected = model.getValueInRange(selection);
        const text = selected ? `\`\`\`\n${selected}\n\`\`\`` : '```\n\n```';
        editor.focus();
        editor.pushUndoStop();
        editor.executeEdits('clickgo.mdeditor', [{
            'range': selection,
            'text': text,
            'forceMoveMarkers': true
        }]);
        editor.pushUndoStop();
        if (!selected) {
            const targetLine = selection.startLineNumber + 1;
            editor.setPosition({ 'lineNumber': targetLine, 'column': 1 });
        }
    }

    /** --- 插入 Markdown 链接并选中目标地址便于直接覆写 --- */
    private _insertLink(): void {
        const editor = this.access.instance;
        const model = editor?.getModel?.();
        const selection = editor?.getSelection?.();
        if (!editor || !model || !selection) {
            return;
        }
        const rawSelected = String(model.getValueInRange(selection) ?? '');
        const selected = rawSelected.length > 0 ? rawSelected : 'link';
        const url = 'https://';
        const text = `[${selected}](${url})`;
        editor.focus();
        editor.pushUndoStop();
        editor.executeEdits('clickgo.mdeditor', [{
            'range': selection,
            'text': text,
            'forceMoveMarkers': true
        }]);
        editor.pushUndoStop();
        const urlStart = selection.startColumn + selected.length + 3;
        editor.setSelection({
            'startLineNumber': selection.startLineNumber,
            'startColumn': urlStart,
            'endLineNumber': selection.startLineNumber,
            'endColumn': urlStart + url.length
        });
    }

    public onMounted(): void {
        this.currentMode = normalizeMode(this.props.mode);
        this.scrollSyncEnabled = this.propBoolean('scrollSync');
        this.watch('mode', (val: string) => {
            this.currentMode = normalizeMode(val);
        });
        this.watch('scrollSync', () => {
            this.scrollSyncEnabled = this.propBoolean('scrollSync');
        });
        // --- 监听容器背景色变化，自动同步 Monaco 明暗主题 ---
        clickgo.dom.watchStyle(this.element, ['background-color'], (_name, value) => {
            if (this.isUnmounting) {
                return;
            }
            this.detectedDark = isDarkBackground(value);
        }, true);
    }

    public onBeforeUnmount(): void {
        this.isUnmounting = true;
        clearTimeout(this.access.syncTimer);
        this.access.syncTimer = undefined;
        for (const disposable of this.access.disposables.splice(0)) {
            disposable.dispose();
        }
        this.access.instance = undefined;
        this.access.monaco = undefined;
    }

}
