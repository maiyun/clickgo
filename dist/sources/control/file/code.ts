import * as clickgo from 'clickgo';

/** --- 文件校验拒绝原因码 --- */
export type TFileRejectCode = 'ext' | 'empty' | 'file_size' | 'total_size' | 'count';

/** --- 文件校验拒绝事件载荷 --- */
export interface IFileRejectEvent {
    'code': TFileRejectCode;
    'files': File[];
    'limit'?: number | string[];
    'message': string;
}

export default class extends clickgo.control.AbstractControl {

    public emits = {
        'change': null,
        'reject': null
    };

    public props: {
        'accept': string[] | string;
        'multi': boolean | string;
        'dir': boolean | string;
        'maxFileSize': number | string;
        'maxTotalSize': number | string;
        'maxCount': number | string;
        'allowEmpty': boolean | string;
        'alert': boolean | string;
    } = {
            'accept': [],
            'multi': false,
            'dir': false,
            'maxFileSize': 0,
            'maxTotalSize': 0,
            'maxCount': 0,
            'allowEmpty': false,
            'alert': true
        };

    public localeData: Record<string, Record<string, string>> = {
        'en': {
            'invalidType': 'Unsupported file format',
            'emptyFile': 'Empty file is not allowed',
            'fileTooLarge': 'File size cannot exceed ?',
            'totalTooLarge': 'Total file size cannot exceed ?',
            'tooManyFiles': 'Up to ? files can be selected'
        },
        'sc': {
            'invalidType': '不支持的文件格式',
            'emptyFile': '不能选择空文件',
            'fileTooLarge': '单个文件大小不能超过 ?',
            'totalTooLarge': '文件总大小不能超过 ?',
            'tooManyFiles': '最多可选择 ? 个文件'
        },
        'tc': {
            'invalidType': '不支援的檔案格式',
            'emptyFile': '不能選擇空檔案',
            'fileTooLarge': '單個檔案大小不能超過 ?',
            'totalTooLarge': '檔案總大小不能超過 ?',
            'tooManyFiles': '最多可選擇 ? 個檔案'
        },
        'ja': {
            'invalidType': 'サポートされていないファイル形式です',
            'emptyFile': '空のファイルは選択できません',
            'fileTooLarge': 'ファイルサイズは ? 以下にしてください',
            'totalTooLarge': '合計ファイルサイズは ? 以下にしてください',
            'tooManyFiles': '選択できるファイルは最大 ? 個です'
        },
        'ko': {
            'invalidType': '지원하지 않는 파일 형식입니다',
            'emptyFile': '빈 파일은 선택할 수 없습니다',
            'fileTooLarge': '파일 크기는 ? 를 초과할 수 없습니다',
            'totalTooLarge': '전체 파일 크기는 ? 를 초과할 수 없습니다',
            'tooManyFiles': '최대 ? 개의 파일만 선택할 수 있습니다'
        },
        'th': {
            'invalidType': 'ไม่รองรับรูปแบบไฟล์นี้',
            'emptyFile': 'ไม่อนุญาตให้เลือกไฟล์ว่าง',
            'fileTooLarge': 'ขนาดไฟล์ต้องไม่เกิน ?',
            'totalTooLarge': 'ขนาดไฟล์รวมต้องไม่เกิน ?',
            'tooManyFiles': 'เลือกได้สูงสุด ? ไฟล์'
        },
        'vi': {
            'invalidType': 'Định dạng tệp không được hỗ trợ',
            'emptyFile': 'Không được chọn tệp trống',
            'fileTooLarge': 'Kích thước tệp không được vượt quá ?',
            'totalTooLarge': 'Tổng kích thước tệp không được vượt quá ?',
            'tooManyFiles': 'Chỉ có thể chọn tối đa ? tệp'
        },
        'ar': {
            'invalidType': 'تنسيق الملف غير مدعوم',
            'emptyFile': 'لا يُسمح بملف فارغ',
            'fileTooLarge': 'لا يمكن أن يتجاوز حجم الملف ?',
            'totalTooLarge': 'لا يمكن أن يتجاوز الحجم الإجمالي للملفات ?',
            'tooManyFiles': 'يمكن تحديد ما يصل إلى ? ملفات'
        },
        'id': {
            'invalidType': 'Format file tidak didukung',
            'emptyFile': 'File kosong tidak diperbolehkan',
            'fileTooLarge': 'Ukuran file tidak boleh melebihi ?',
            'totalTooLarge': 'Total ukuran file tidak boleh melebihi ?',
            'tooManyFiles': 'Maksimal ? file dapat dipilih'
        },
        'es': {
            'invalidType': 'Formato de archivo no compatible',
            'emptyFile': 'No se permiten archivos vacíos',
            'fileTooLarge': 'El tamaño del archivo no puede superar ?',
            'totalTooLarge': 'El tamaño total de los archivos no puede superar ?',
            'tooManyFiles': 'Se pueden seleccionar hasta ? archivos'
        },
        'de': {
            'invalidType': 'Nicht unterstütztes Dateiformat',
            'emptyFile': 'Leere Dateien sind nicht zulässig',
            'fileTooLarge': 'Die Dateigröße darf ? nicht überschreiten',
            'totalTooLarge': 'Die Gesamtdateigröße darf ? nicht überschreiten',
            'tooManyFiles': 'Es können maximal ? Dateien ausgewählt werden'
        },
        'fr': {
            'invalidType': 'Format de fichier non pris en charge',
            'emptyFile': 'Les fichiers vides ne sont pas autorisés',
            'fileTooLarge': 'La taille du fichier ne peut pas dépasser ?',
            'totalTooLarge': 'La taille totale des fichiers ne peut pas dépasser ?',
            'tooManyFiles': 'Vous pouvez sélectionner jusqu’à ? fichiers'
        },
        'pt': {
            'invalidType': 'Formato de arquivo não suportado',
            'emptyFile': 'Arquivos vazios não são permitidos',
            'fileTooLarge': 'O tamanho do arquivo não pode exceder ?',
            'totalTooLarge': 'O tamanho total dos arquivos não pode exceder ?',
            'tooManyFiles': 'É possível selecionar até ? arquivos'
        },
        'ru': {
            'invalidType': 'Неподдерживаемый формат файла',
            'emptyFile': 'Пустые файлы не допускаются',
            'fileTooLarge': 'Размер файла не может превышать ?',
            'totalTooLarge': 'Общий размер файлов не может превышать ?',
            'tooManyFiles': 'Можно выбрать не более ? файлов'
        },
        'it': {
            'invalidType': 'Formato di file non supportato',
            'emptyFile': 'I file vuoti non sono consentiti',
            'fileTooLarge': 'La dimensione del file non può superare ?',
            'totalTooLarge': 'La dimensione totale dei file non può superare ?',
            'tooManyFiles': 'È possibile selezionare fino a ? file'
        },
        'tr': {
            'invalidType': 'Desteklenmeyen dosya biçimi',
            'emptyFile': 'Boş dosya seçilemez',
            'fileTooLarge': 'Dosya boyutu ? değerini aşamaz',
            'totalTooLarge': 'Toplam dosya boyutu ? değerini aşamaz',
            'tooManyFiles': 'En fazla ? dosya seçilebilir'
        }
    };

    public get acceptComp(): string | undefined {
        const accept: string[] = [];
        for (const item of this.propArray('accept')) {
            const cleaned = String(item).trim();
            if (!cleaned) {
                continue;
            }
            if (cleaned.includes('/') || cleaned.startsWith('.')) {
                accept.push(cleaned);
            }
            else {
                accept.push('.' + cleaned);
            }
        }
        return accept.join(',');
    }

    /**
     * --- 按当前任务语言取内置校验提示文案 ---
     * @param key 文案键名
     * @param args 占位符替换参数
     * @returns 格式化后的本地化文案
     */
    private _text(key: string, args?: string[]): string {
        const table = this.localeData[this.locale] ?? this.localeData['en'];
        const raw = table[key] ?? this.localeData['en'][key] ?? key;
        if (!args?.length) {
            return raw;
        }
        let idx = 0;
        return raw.replace(/\?/g, () => args[idx++] ?? '');
    }

    /**
     * --- 触发校验拒绝事件，并在启用 alert 时自动提示 ---
     * @param code 拒绝原因码
     * @param files 本次选中的文件列表
     * @param message 提示文案
     * @param limit 触发的限制值
     */
    private _reject(code: TFileRejectCode, files: File[], message: string, limit?: number | string[]): void {
        const detail: IFileRejectEvent = {
            'code': code,
            'files': files,
            'limit': limit,
            'message': message
        };
        if (this.propBoolean('alert')) {
            clickgo.form.alert(message, 'warning');
        }
        this.emit('reject', detail);
    }

    /**
     * --- 校验选中的文件是否满足数量、格式、空文件与体积限制 ---
     * @param files 选中的文件列表
     * @returns 全部通过返回 true，否则触发拒绝并返回 false
     */
    public validateFiles(files: File[]): boolean {
        if (files.length === 0) {
            return true;
        }
        const maxCount = this.propNumber('maxCount');
        if (maxCount > 0 && files.length > maxCount) {
            this._reject('count', files, this._text('tooManyFiles', [String(maxCount)]), maxCount);
            return false;
        }
        const allowedExts = this.propArray('accept')
            .map(item => String(item).trim().toLowerCase().replace(/^\./, ''))
            .filter(item => item.length > 0 && item !== '*' && !item.includes('/'));
        const maxFileSize = this.propNumber('maxFileSize');
        const maxTotalSize = this.propNumber('maxTotalSize');
        const allowEmpty = this.propBoolean('allowEmpty');
        let totalSize = 0;
        for (const file of files) {
            if (allowedExts.length > 0) {
                const dot = file.name.lastIndexOf('.');
                const ext = dot === -1 ? '' : file.name.slice(dot + 1).toLowerCase();
                if (!allowedExts.includes(ext)) {
                    this._reject('ext', files, this._text('invalidType'), allowedExts);
                    return false;
                }
            }
            if (!allowEmpty && file.size <= 0) {
                this._reject('empty', files, this._text('emptyFile'));
                return false;
            }
            if (maxFileSize > 0 && file.size > maxFileSize) {
                this._reject('file_size', files, this._text('fileTooLarge', [clickgo.tool.sizeFormat(maxFileSize)]), maxFileSize);
                return false;
            }
            totalSize += file.size;
        }
        if (maxTotalSize > 0 && totalSize > maxTotalSize) {
            this._reject('total_size', files, this._text('totalTooLarge', [clickgo.tool.sizeFormat(maxTotalSize)]), maxTotalSize);
            return false;
        }
        return true;
    }

    // --- method ---

    public select(): void {
        this.refs.input.click();
    }

    public change(e: InputEvent): void {
        e.stopPropagation();
        const inputEl = this.refs.input as unknown as HTMLInputElement;
        const files: File[] = [];
        if (inputEl.files) {
            for (const file of inputEl.files) {
                files.push(file);
            }
        }
        inputEl.value = '';
        if (files.length === 0) {
            return;
        }
        if (!this.validateFiles(files)) {
            return;
        }
        this.emit('change', files);
    }

}
