import * as clickgo from 'clickgo';
import {
    insertMarkdownLink,
    parseInlineMarkdown,
    sanitizeHref,
    toggleInlineFormat,
    type IInlineToken
} from './lib/markdown';

interface ISelectionState {
    'index': number;
    'start': number;
    'end': number;
}

interface ITextControlHandle {
    'getSelection': () => { 'start': number; 'end': number; 'text': string; };
    'setSelection': (start: number, end?: number, focus?: boolean) => void;
    'focus': () => void;
}

export default class extends clickgo.control.AbstractControl {

    public emits = {
        'imgselect': null,

        'update:modelValue': null,
        'update:preview': null
    };

    public props: {
        'disabled': boolean | string;
        'readonly': boolean | string;
        'preview': boolean | string;
        /** --- img 图像前缀 --- */
        'pre': string;

        'modelValue': clickgo.control.IArteditorItem[] | string;
    } = {
            'disabled': false,
            'readonly': false,
            'preview': false,
            'pre': '',

            'modelValue': []
        };

    public value: clickgo.control.IArteditorItem[] = [];

    /** --- 当前是否是预览模式 --- */
    public previewData: boolean = false;

    /** --- 当前处于焦点的行 --- */
    public focusIndex: number = -1;

    /** --- 最近一次段落文本框选区，防止点击工具栏后选区丢失 --- */
    public selection: ISelectionState = {
        'index': -1,
        'start': 0,
        'end': 0
    };

    /** --- 插入链接浮层表单状态 --- */
    public linkText: string = '';

    public linkUrl: string = '';

    public linkNewTab: boolean = true;

    public linkError: boolean = false;

    /** --- 弹出插入菜单时的目标行索引 --- */
    public insertIndex: number = -1;

    /** --- 各段落对应的 cg-text 控件实例 --- */
    private readonly _paragraphRefs = new Map<number, ITextControlHandle>();

    /** --- 语言包 --- */
    public localeData = {
        'en': {
            'passage': 'Paragraph',
            'image': 'Image',
            'select': 'Select image',
            'write': 'Write',
            'preview': 'Preview',
            'bold': 'Bold (selection)',
            'italic': 'Italic (selection)',
            'paragraphBold': 'Bold paragraph',
            'paragraphItalic': 'Italic paragraph',
            'link': 'Insert link',
            'linkText': 'Link text',
            'linkUrl': 'Link URL',
            'linkNewTab': 'Open in new tab',
            'insert': 'Insert',
            'cancel': 'Cancel',
            'moveUp': 'Move up',
            'moveDown': 'Move down',
            'remove': 'Delete',
            'passagePlaceholder': 'Write paragraph text...',
            'descPlaceholder': 'Image caption',
            'boldPlaceholder': 'bold text',
            'italicPlaceholder': 'italic text',
            'empty': 'No content yet'
        },
        'sc': {
            'passage': '段落',
            'image': '图像',
            'select': '选择图像',
            'write': '撰写',
            'preview': '预览',
            'bold': '加粗（选中文本）',
            'italic': '倾斜（选中文本）',
            'paragraphBold': '整段加粗',
            'paragraphItalic': '整段倾斜',
            'link': '插入链接',
            'linkText': '链接文字',
            'linkUrl': '链接地址',
            'linkNewTab': '新页面打开',
            'insert': '插入',
            'cancel': '取消',
            'moveUp': '上移',
            'moveDown': '下移',
            'remove': '删除',
            'passagePlaceholder': '输入段落内容...',
            'descPlaceholder': '输入图片说明',
            'boldPlaceholder': '加粗文字',
            'italicPlaceholder': '倾斜文字',
            'empty': '暂无内容'
        },
        'tc': {
            'passage': '段落',
            'image': '圖像',
            'select': '選擇圖像',
            'write': '撰寫',
            'preview': '預覽',
            'bold': '粗體（選取文字）',
            'italic': '斜體（選取文字）',
            'paragraphBold': '整段粗體',
            'paragraphItalic': '整段斜體',
            'link': '插入連結',
            'linkText': '連結文字',
            'linkUrl': '連結網址',
            'linkNewTab': '新分頁開啟',
            'insert': '插入',
            'cancel': '取消',
            'moveUp': '上移',
            'moveDown': '下移',
            'remove': '刪除',
            'passagePlaceholder': '輸入段落內容...',
            'descPlaceholder': '輸入圖片說明',
            'boldPlaceholder': '粗體文字',
            'italicPlaceholder': '斜體文字',
            'empty': '尚無內容'
        },
        'ja': {
            'passage': '段落',
            'image': '画像',
            'select': '画像を選択',
            'write': '執筆',
            'preview': 'プレビュー',
            'bold': '太字（選択範囲）',
            'italic': '斜体（選択範囲）',
            'paragraphBold': '段落全体を太字',
            'paragraphItalic': '段落全体を斜体',
            'link': 'リンクを挿入',
            'linkText': 'リンク文字',
            'linkUrl': 'リンクURL',
            'linkNewTab': '新しいタブで開く',
            'insert': '挿入',
            'cancel': 'キャンセル',
            'moveUp': '上へ移動',
            'moveDown': '下へ移動',
            'remove': '削除',
            'passagePlaceholder': '段落を入力...',
            'descPlaceholder': '画像の説明',
            'boldPlaceholder': '太字テキスト',
            'italicPlaceholder': '斜体テキスト',
            'empty': '内容がありません'
        },
        'ko': {
            'passage': '단락',
            'image': '이미지',
            'select': '이미지 선택',
            'write': '쓰기',
            'preview': '미리보기',
            'bold': '굵게 (선택 영역)',
            'italic': '기울임꼴 (선택 영역)',
            'paragraphBold': '단락 전체 굵게',
            'paragraphItalic': '단락 전체 기울임꼴',
            'link': '링크 삽입',
            'linkText': '링크 텍스트',
            'linkUrl': '링크 URL',
            'linkNewTab': '새 탭에서 열기',
            'insert': '삽입',
            'cancel': '취소',
            'moveUp': '위로 이동',
            'moveDown': '아래로 이동',
            'remove': '삭제',
            'passagePlaceholder': '단락 내용을 입력하세요...',
            'descPlaceholder': '이미지 설명',
            'boldPlaceholder': '굵은 텍스트',
            'italicPlaceholder': '기울임 텍스트',
            'empty': '내용이 없습니다'
        },
        'th': {
            'passage': 'ย่อหน้า',
            'image': 'รูปภาพ',
            'select': 'เลือกรูปภาพ',
            'write': 'เขียน',
            'preview': 'ดูตัวอย่าง',
            'bold': 'ตัวหนา (ข้อความที่เลือก)',
            'italic': 'ตัวเอียง (ข้อความที่เลือก)',
            'paragraphBold': 'ตัวหนาทั้งย่อหน้า',
            'paragraphItalic': 'ตัวเอียงทั้งย่อหน้า',
            'link': 'แทรกลิงก์',
            'linkText': 'ข้อความลิงก์',
            'linkUrl': 'URL ลิงก์',
            'linkNewTab': 'เปิดในแท็บใหม่',
            'insert': 'แทรก',
            'cancel': 'ยกเลิก',
            'moveUp': 'เลื่อนขึ้น',
            'moveDown': 'เลื่อนลง',
            'remove': 'ลบ',
            'passagePlaceholder': 'พิมพ์ข้อความย่อหน้า...',
            'descPlaceholder': 'คำอธิบายรูปภาพ',
            'boldPlaceholder': 'ข้อความตัวหนา',
            'italicPlaceholder': 'ข้อความตัวเอียง',
            'empty': 'ยังไม่มีเนื้อหา'
        },
        'es': {
            'passage': 'Párrafo',
            'image': 'Imagen',
            'select': 'Seleccionar imagen',
            'write': 'Escribir',
            'preview': 'Vista previa',
            'bold': 'Negrita (selección)',
            'italic': 'Cursiva (selección)',
            'paragraphBold': 'Párrafo en negrita',
            'paragraphItalic': 'Párrafo en cursiva',
            'link': 'Insertar enlace',
            'linkText': 'Texto del enlace',
            'linkUrl': 'URL del enlace',
            'linkNewTab': 'Abrir en nueva pestaña',
            'insert': 'Insertar',
            'cancel': 'Cancelar',
            'moveUp': 'Subir',
            'moveDown': 'Bajar',
            'remove': 'Eliminar',
            'passagePlaceholder': 'Escribe un párrafo...',
            'descPlaceholder': 'Descripción de la imagen',
            'boldPlaceholder': 'texto en negrita',
            'italicPlaceholder': 'texto en cursiva',
            'empty': 'Sin contenido'
        },
        'de': {
            'passage': 'Absatz',
            'image': 'Bild',
            'select': 'Bild auswählen',
            'write': 'Schreiben',
            'preview': 'Vorschau',
            'bold': 'Fett (Auswahl)',
            'italic': 'Kursiv (Auswahl)',
            'paragraphBold': 'Absatz fett',
            'paragraphItalic': 'Absatz kursiv',
            'link': 'Link einfügen',
            'linkText': 'Linktext',
            'linkUrl': 'Link-URL',
            'linkNewTab': 'In neuem Tab öffnen',
            'insert': 'Einfügen',
            'cancel': 'Abbrechen',
            'moveUp': 'Nach oben',
            'moveDown': 'Nach unten',
            'remove': 'Löschen',
            'passagePlaceholder': 'Absatztext eingeben...',
            'descPlaceholder': 'Bildbeschreibung',
            'boldPlaceholder': 'fetter Text',
            'italicPlaceholder': 'kursiver Text',
            'empty': 'Noch kein Inhalt'
        },
        'fr': {
            'passage': 'Paragraphe',
            'image': 'Image',
            'select': 'Sélectionner une image',
            'write': 'Écrire',
            'preview': 'Aperçu',
            'bold': 'Gras (sélection)',
            'italic': 'Italique (sélection)',
            'paragraphBold': 'Paragraphe en gras',
            'paragraphItalic': 'Paragraphe en italique',
            'link': 'Insérer un lien',
            'linkText': 'Texte du lien',
            'linkUrl': 'URL du lien',
            'linkNewTab': 'Ouvrir dans un nouvel onglet',
            'insert': 'Insérer',
            'cancel': 'Annuler',
            'moveUp': 'Monter',
            'moveDown': 'Descendre',
            'remove': 'Supprimer',
            'passagePlaceholder': 'Saisir le paragraphe...',
            'descPlaceholder': 'Légende de l\'image',
            'boldPlaceholder': 'texte en gras',
            'italicPlaceholder': 'texte en italique',
            'empty': 'Aucun contenu'
        },
        'pt': {
            'passage': 'Parágrafo',
            'image': 'Imagem',
            'select': 'Selecionar imagem',
            'write': 'Escrever',
            'preview': 'Pré-visualização',
            'bold': 'Negrito (seleção)',
            'italic': 'Itálico (seleção)',
            'paragraphBold': 'Parágrafo em negrito',
            'paragraphItalic': 'Parágrafo em itálico',
            'link': 'Inserir link',
            'linkText': 'Texto do link',
            'linkUrl': 'URL do link',
            'linkNewTab': 'Abrir em nova aba',
            'insert': 'Inserir',
            'cancel': 'Cancelar',
            'moveUp': 'Mover para cima',
            'moveDown': 'Mover para baixo',
            'remove': 'Excluir',
            'passagePlaceholder': 'Digite o parágrafo...',
            'descPlaceholder': 'Legenda da imagem',
            'boldPlaceholder': 'texto em negrito',
            'italicPlaceholder': 'texto em itálico',
            'empty': 'Sem conteúdo'
        },
        'ru': {
            'passage': 'Параграф',
            'image': 'Изображение',
            'select': 'Выбрать изображение',
            'write': 'Написать',
            'preview': 'Просмотр',
            'bold': 'Жирный (выделение)',
            'italic': 'Курсив (выделение)',
            'paragraphBold': 'Весь абзац жирным',
            'paragraphItalic': 'Весь абзац курсивом',
            'link': 'Вставить ссылку',
            'linkText': 'Текст ссылки',
            'linkUrl': 'URL ссылки',
            'linkNewTab': 'Открыть в новой вкладке',
            'insert': 'Вставить',
            'cancel': 'Отмена',
            'moveUp': 'Переместить вверх',
            'moveDown': 'Переместить вниз',
            'remove': 'Удалить',
            'passagePlaceholder': 'Введите текст абзаца...',
            'descPlaceholder': 'Подпись к изображению',
            'boldPlaceholder': 'жирный текст',
            'italicPlaceholder': 'курсивный текст',
            'empty': 'Нет содержимого'
        },
        'vi': {
            'passage': 'Đoạn văn',
            'image': 'Hình ảnh',
            'select': 'Chọn hình ảnh',
            'write': 'Viết',
            'preview': 'Xem trước',
            'bold': 'In đậm (vùng chọn)',
            'italic': 'In nghiêng (vùng chọn)',
            'paragraphBold': 'In đậm cả đoạn',
            'paragraphItalic': 'In nghiêng cả đoạn',
            'link': 'Chèn liên kết',
            'linkText': 'Văn bản liên kết',
            'linkUrl': 'URL liên kết',
            'linkNewTab': 'Mở trong tab mới',
            'insert': 'Chèn',
            'cancel': 'Hủy',
            'moveUp': 'Chuyển lên',
            'moveDown': 'Chuyển xuống',
            'remove': 'Xóa',
            'passagePlaceholder': 'Nhập nội dung đoạn văn...',
            'descPlaceholder': 'Chú thích hình ảnh',
            'boldPlaceholder': 'chữ đậm',
            'italicPlaceholder': 'chữ nghiêng',
            'empty': 'Chưa có nội dung'
        },
        'ar': {
            'passage': 'فقرة',
            'image': 'صورة',
            'select': 'اختيار صورة',
            'write': 'كتابة',
            'preview': 'معاينة',
            'bold': 'عريض (التحديد)',
            'italic': 'مائل (التحديد)',
            'paragraphBold': 'فقرة عريضة',
            'paragraphItalic': 'فقرة مائلة',
            'link': 'إدراج رابط',
            'linkText': 'نص الرابط',
            'linkUrl': 'عنوان الرابط',
            'linkNewTab': 'فتح في علامة تبويب جديدة',
            'insert': 'إدراج',
            'cancel': 'إلغاء',
            'moveUp': 'نقل لأعلى',
            'moveDown': 'نقل لأسفل',
            'remove': 'حذف',
            'passagePlaceholder': 'اكتب نص الفقرة...',
            'descPlaceholder': 'وصف الصورة',
            'boldPlaceholder': 'نص عريض',
            'italicPlaceholder': 'نص مائل',
            'empty': 'لا يوجد محتوى بعد'
        },
        'id': {
            'passage': 'Paragraf',
            'image': 'Gambar',
            'select': 'Pilih gambar',
            'write': 'Tulis',
            'preview': 'Pratinjau',
            'bold': 'Tebal (pilihan)',
            'italic': 'Miring (pilihan)',
            'paragraphBold': 'Paragraf tebal',
            'paragraphItalic': 'Paragraf miring',
            'link': 'Sisipkan tautan',
            'linkText': 'Teks tautan',
            'linkUrl': 'URL tautan',
            'linkNewTab': 'Buka di tab baru',
            'insert': 'Sisipkan',
            'cancel': 'Batal',
            'moveUp': 'Pindah ke atas',
            'moveDown': 'Pindah ke bawah',
            'remove': 'Hapus',
            'passagePlaceholder': 'Tulis isi paragraf...',
            'descPlaceholder': 'Keterangan gambar',
            'boldPlaceholder': 'teks tebal',
            'italicPlaceholder': 'teks miring',
            'empty': 'Belum ada konten'
        },
        'it': {
            'passage': 'Paragrafo',
            'image': 'Immagine',
            'select': 'Seleziona immagine',
            'write': 'Scrivi',
            'preview': 'Anteprima',
            'bold': 'Grassetto (selezione)',
            'italic': 'Corsivo (selezione)',
            'paragraphBold': 'Paragrafo in grassetto',
            'paragraphItalic': 'Paragrafo in corsivo',
            'link': 'Inserisci link',
            'linkText': 'Testo del link',
            'linkUrl': 'URL del link',
            'linkNewTab': 'Apri in una nuova scheda',
            'insert': 'Inserisci',
            'cancel': 'Annulla',
            'moveUp': 'Sposta su',
            'moveDown': 'Sposta giù',
            'remove': 'Elimina',
            'passagePlaceholder': 'Scrivi il paragrafo...',
            'descPlaceholder': 'Didascalia immagine',
            'boldPlaceholder': 'testo grassetto',
            'italicPlaceholder': 'testo corsivo',
            'empty': 'Nessun contenuto'
        },
        'tr': {
            'passage': 'Paragraf',
            'image': 'Görsel',
            'select': 'Görsel seç',
            'write': 'Yaz',
            'preview': 'Ön izleme',
            'bold': 'Kalın (seçim)',
            'italic': 'İtalik (seçim)',
            'paragraphBold': 'Paragraf kalın',
            'paragraphItalic': 'Paragraf italik',
            'link': 'Bağlantı ekle',
            'linkText': 'Bağlantı metni',
            'linkUrl': 'Bağlantı URL',
            'linkNewTab': 'Yeni sekmede aç',
            'insert': 'Ekle',
            'cancel': 'İptal',
            'moveUp': 'Yukarı taşı',
            'moveDown': 'Aşağı taşı',
            'remove': 'Sil',
            'passagePlaceholder': 'Paragraf metni yazın...',
            'descPlaceholder': 'Görsel açıklaması',
            'boldPlaceholder': 'kalın metin',
            'italicPlaceholder': 'italik metin',
            'empty': 'Henüz içerik yok'
        }
    };

    /** --- 当前是否处于可编辑状态 --- */
    public get canEdit(): boolean {
        return !this.propBoolean('disabled') && !this.propBoolean('readonly') && !this.previewData;
    }

    /** --- 当前焦点的段落项，非段落或无焦点时返回 null --- */
    public get activeParagraph(): clickgo.control.IArteditorParagraphItem | null {
        const item = this.value[this.focusIndex];
        if (item?.type !== 'p') {
            return null;
        }
        return item;
    }

    /** --- 获取最终图像地址 --- */
    public get getImgUrl() {
        return (url: string): string => {
            if (!url) {
                return '';
            }
            if (!this.props.pre) {
                return url;
            }
            return clickgo.tool.urlResolve(this.props.pre, url);
        };
    }

    /**
     * --- 将段落文本解析为预览用的安全行内片段 ---
     * @param text 段落原文
     * @returns 行内片段数组
     */
    public parseTokens(text: string): IInlineToken[] {
        return parseInlineMarkdown(text);
    }

    /**
     * --- 绑定或清理段落对应的 cg-text 控件实例引用 ---
     * @param index 段落下标
     * @param instance 控件实例或 null
     * @returns 无返回值
     */
    public setParagraphRef(index: number, instance: unknown): void {
        if (instance && typeof (instance as ITextControlHandle).getSelection === 'function') {
            this._paragraphRefs.set(index, instance as ITextControlHandle);
        }
        else {
            this._paragraphRefs.delete(index);
        }
    }

    /**
     * --- 记录当前聚焦的段落及其选区 ---
     * @param index 段落下标
     * @returns 无返回值
     */
    public onParagraphFocus(index: number): void {
        this.focusIndex = index;
        const ctrl = this._paragraphRefs.get(index);
        if (ctrl) {
            const sel = ctrl.getSelection();
            this.selection = {
                'index': index,
                'start': sel.start,
                'end': sel.end
            };
        }
        else {
            const len = this.value[index]?.value.length ?? 0;
            this.selection = { 'index': index, 'start': len, 'end': len };
        }
    }

    /**
     * --- 同步段落文本框的选区边界 ---
     * @param index 段落下标
     * @param start 选区起点（可选）
     * @param end 选区终点（可选）
     * @returns 无返回值
     */
    public onSelectionChange(index: number, start?: number, end?: number): void {
        const prev = this.selection.index === index ? this.selection : { 'index': index, 'start': 0, 'end': 0 };
        this.selection = {
            'index': index,
            'start': start ?? prev.start,
            'end': end ?? prev.end
        };
    }

    /**
     * --- 在指定位置后插入段落或图像，未指定时插在当前焦点之后或末尾 ---
     * @param type 插入项类型
     * @param afterIndex 目标位置下标（-1 表示最前，undefined 表示焦点之后或末尾）
     * @returns 无返回值
     */
    public add(type: 'passage' | 'image', afterIndex?: number): void {
        if (!this.canEdit) {
            return;
        }
        let target: number;
        if (afterIndex !== undefined) {
            target = Math.max(0, Math.min(afterIndex + 1, this.value.length));
        }
        else if (this.focusIndex >= 0 && this.focusIndex < this.value.length) {
            target = this.focusIndex + 1;
        }
        else {
            target = this.value.length;
        }

        if (type === 'passage') {
            this.value.splice(target, 0, {
                'type': 'p',
                'value': '',
                'b': false,
                'i': false
            });
            this.focusIndex = target;
            this.selection = { 'index': target, 'start': 0, 'end': 0 };
            this._emitValue();
            this._focusParagraph(target, 0, 0);
            return;
        }

        this.value.splice(target, 0, {
            'type': 'img',
            'value': '',
            'desc': ''
        });
        this.focusIndex = target;
        this._emitValue();
    }

    /**
     * --- 上移或下移内容块，同步更新当前焦点与选区下标 ---
     * @param index 目标项下标
     * @param delta 偏移量（-1 上移，1 下移）
     * @returns 无返回值
     */
    public move(index: number, delta: -1 | 1): void {
        if (!this.canEdit) {
            return;
        }
        const next = index + delta;
        if (index < 0 || index >= this.value.length || next < 0 || next >= this.value.length) {
            return;
        }
        const current = this.value[index];
        this.value[index] = this.value[next];
        this.value[next] = current;
        if (this.focusIndex === index) {
            this.focusIndex = next;
        }
        else if (this.focusIndex === next) {
            this.focusIndex = index;
        }
        if (this.selection.index === index) {
            this.selection.index = next;
        }
        else if (this.selection.index === next) {
            this.selection.index = index;
        }
        this._emitValue();
    }

    /**
     * --- 删除指定内容块并修正焦点下标 ---
     * @param index 待删除下标
     * @returns 无返回值
     */
    public remove(index: number): void {
        if (!this.canEdit || index < 0 || index >= this.value.length) {
            return;
        }
        this.value.splice(index, 1);
        if (this.value.length === 0) {
            this.focusIndex = -1;
            this.selection = { 'index': -1, 'start': 0, 'end': 0 };
        }
        else if (this.focusIndex === index) {
            this.focusIndex = Math.min(index, this.value.length - 1);
            this.selection = { 'index': this.focusIndex, 'start': 0, 'end': 0 };
        }
        else if (this.focusIndex > index) {
            this.focusIndex -= 1;
            if (this.selection.index > index) {
                this.selection.index -= 1;
            }
        }
        this._emitValue();
    }

    /**
     * --- 更新指定内容块的文本字段 ---
     * @param field 字段名
     * @param val 新值
     * @param index 内容块下标
     * @returns 无返回值
     */
    public updateField(field: 'value' | 'desc', val: string, index: number): void {
        if (!this.canEdit) {
            return;
        }
        const item = this.value[index];
        if (!item) {
            return;
        }
        if (field === 'value') {
            item.value = val;
        }
        else if (item.type === 'img') {
            item.desc = val;
        }
        this._emitValue();
    }

    /**
     * --- 切换当前焦点段落的整段加粗或整段倾斜 ---
     * @param prop 样式键（'b' 或 'i'）
     * @returns 无返回值
     */
    public toggleParagraphStyle(prop: 'b' | 'i'): void {
        if (!this.canEdit) {
            return;
        }
        const item = this.activeParagraph;
        if (!item) {
            return;
        }
        item[prop] = !item[prop];
        this._emitValue();
    }

    /**
     * --- 对当前焦点段落的选中文本切换行内加粗或倾斜 ---
     * @param marker 行内标记（'**' 或 '*'）
     * @returns 无返回值
     */
    public applyInline(marker: '**' | '*'): void {
        if (!this.canEdit) {
            return;
        }
        const item = this.activeParagraph;
        if (!item) {
            return;
        }
        const { start, end } = this._readActiveSelection(this.focusIndex, item.value.length);
        const placeholder = marker === '**' ? this.l('boldPlaceholder') : this.l('italicPlaceholder');
        const result = toggleInlineFormat(item.value, start, end, marker, placeholder);
        item.value = result.value;
        this.selection = {
            'index': this.focusIndex,
            'start': result.selectionStart,
            'end': result.selectionEnd
        };
        this._emitValue();
        this._focusParagraph(this.focusIndex, result.selectionStart, result.selectionEnd);
    }

    /**
     * --- 打开链接浮层前同步当前段落选区并预填链接文字 ---
     * @returns 无返回值
     */
    public prepareLink(): void {
        if (!this.canEdit) {
            return;
        }
        const item = this.activeParagraph;
        if (!item) {
            return;
        }
        const { start, end } = this._readActiveSelection(this.focusIndex, item.value.length);
        this.selection = { 'index': this.focusIndex, 'start': start, 'end': end };
        this.linkText = item.value.slice(start, end);
        this.linkUrl = '';
        this.linkNewTab = true;
        this.linkError = false;
    }

    /**
     * --- 校验并向当前焦点段落选区插入 Markdown 链接 ---
     * @returns 无返回值
     */
    public confirmLink(): void {
        if (!this.canEdit) {
            return;
        }
        const item = this.activeParagraph;
        if (!item) {
            this.closeLinkPop();
            return;
        }
        const cleanUrl = sanitizeHref(this.linkUrl);
        if (!cleanUrl) {
            this.linkError = true;
            return;
        }
        const { start, end } = this.selection.index === this.focusIndex
            ? this.selection
            : this._readActiveSelection(this.focusIndex, item.value.length);
        const result = insertMarkdownLink(item.value, start, end, this.linkText, cleanUrl, this.linkNewTab);
        item.value = result.value;
        this.selection = {
            'index': this.focusIndex,
            'start': result.selectionStart,
            'end': result.selectionEnd
        };
        this.linkError = false;
        this._emitValue();
        this.closeLinkPop();
        this._focusParagraph(this.focusIndex, result.selectionStart, result.selectionEnd);
    }

    /**
     * --- 关闭插入链接浮层 ---
     * @returns 无返回值
     */
    public closeLinkPop(): void {
        const btn = this.refs?.linkBtn as { 'hidePop'?: () => void; } | undefined;
        btn?.hidePop?.();
    }

    /**
     * --- 切换撰写/预览模式 ---
     * @param mode 目标模式
     * @returns 无返回值
     */
    public changePreview(mode: 'write' | 'preview'): void {
        const next = mode === 'preview';
        if (next === this.previewData) {
            return;
        }
        this.previewData = next;
        this.emit('update:preview', this.previewData);
    }

    /**
     * --- 触发图片选择回调，只读或禁用时忽略 ---
     * @param index 图片块下标
     * @returns 无返回值
     */
    public imgSelect(index: number): void {
        if (!this.canEdit) {
            return;
        }
        this.focusIndex = index;
        this.emit('imgselect', (url: string) => {
            if (!this.canEdit) {
                return;
            }
            this.updateField('value', url, index);
        });
    }

    /**
     * --- 挂载时同步 modelValue 与 preview，并监听后续变化 ---
     * @returns 无返回值
     */
    public onMounted(): void {
        this.watch('modelValue', (): void => {
            this._syncModelValue();
        }, {
            'deep': true,
            'immediate': true
        });
        this.watch('preview', (): void => {
            this.previewData = this.propBoolean('preview');
        }, {
            'immediate': true
        });
    }

    /**
     * --- 派发独立克隆后的内容数组 ---
     * @returns 无返回值
     */
    private _emitValue(): void {
        this.emit('update:modelValue', clickgo.tool.clone(this.value));
    }

    /**
     * --- 将外部传入的 modelValue 规范化同步到本地列表 ---
     * @returns 无返回值
     */
    private _syncModelValue(): void {
        const raw = this.props.modelValue;
        let list: unknown = raw;
        let fromString = false;
        if (typeof raw === 'string') {
            fromString = true;
            if (raw === JSON.stringify(this.value)) {
                return;
            }
            try {
                list = JSON.parse(raw);
            }
            catch {
                this.value = [];
                this.emit('update:modelValue', []);
                return;
            }
        }
        if (!Array.isArray(list)) {
            this.value = [];
            this.emit('update:modelValue', []);
            return;
        }
        const normalized = normalizeItems(list);
        if (JSON.stringify(normalized) === JSON.stringify(this.value)) {
            if (fromString) {
                this.emit('update:modelValue', clickgo.tool.clone(normalized));
            }
            return;
        }
        this.value = normalized;
        if (this.focusIndex >= this.value.length) {
            this.focusIndex = this.value.length - 1;
        }
        if (fromString) {
            this.emit('update:modelValue', clickgo.tool.clone(normalized));
        }
    }

    /**
     * --- 读取目标段落控件的当前选区，优先经 cg-text 公开方法实时读取，失败时回退缓存 ---
     * @param index 段落下标
     * @param fallbackLen 文本长度
     * @returns 选区起止下标
     */
    private _readActiveSelection(index: number, fallbackLen: number): { 'start': number; 'end': number; } {
        const ctrl = this._paragraphRefs.get(index);
        if (ctrl) {
            const sel = ctrl.getSelection();
            return {
                'start': sel.start,
                'end': sel.end
            };
        }
        if (this.selection.index === index) {
            return {
                'start': this.selection.start,
                'end': this.selection.end
            };
        }
        return { 'start': fallbackLen, 'end': fallbackLen };
    }

    /**
     * --- 下一帧经 cg-text 公开方法聚焦并恢复选区 ---
     * @param index 段落下标
     * @param start 选区起点
     * @param end 选区终点
     * @returns 无返回值
     */
    private _focusParagraph(index: number, start: number, end: number): void {
        if (!this.nextTick) {
            return;
        }
        this.nextTick().then(() => {
            const ctrl = this._paragraphRefs.get(index);
            ctrl?.setSelection(start, end, true);
        }).catch(() => {});
    }

}

/**
 * --- 规范化外部数据项，过滤非法结构 ---
 * @param list 原始数组
 * @returns 规范后的内容项列表
 */
function normalizeItems(list: unknown[]): clickgo.control.IArteditorItem[] {
    const out: clickgo.control.IArteditorItem[] = [];
    for (const raw of list) {
        if (!raw || typeof raw !== 'object') {
            continue;
        }
        const record = raw as Record<string, unknown>;
        if (record.type === 'p') {
            out.push({
                'type': 'p',
                'value': typeof record.value === 'string' ? record.value : '',
                'b': Boolean(record.b),
                'i': Boolean(record.i)
            });
        }
        else if (record.type === 'img') {
            out.push({
                'type': 'img',
                'value': typeof record.value === 'string' ? record.value : '',
                'desc': typeof record.desc === 'string' ? record.desc : ''
            });
        }
    }
    return out;
}
