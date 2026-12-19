import * as clickgo from 'clickgo';

export default class extends clickgo.control.AbstractControl {

    public props: {
        'mode': 'default' | 'tip' | 'mtip' | 'date' | 'important' | 'click' | 'primary' | 'info' | 'warning' | 'danger' | 'cg';
        'content': string;
        'size': 'xs' | 's' | 'm' | 'l' | 'xl';
        'align'?: 'left' | 'start' | 'center' | 'right' | 'end';

        'nowrap': boolean | string;
        'copy': boolean | string;
        'thru': boolean | string;
        'time': boolean | string;
        'date': boolean | string;
        'zone': boolean | string;
        /** --- 小时，如 8 --- */
        'tz'?: number | string;
    } = {
            'mode': 'default',
            'content': '',
            'size': 's',
            'align': undefined,

            'nowrap': false,
            'copy': false,
            'thru': false,
            'time': true,
            'date': true,
            'zone': false,
            'tz': undefined
        };

    /** --- 语言包 --- */
    public localeData = {
        'en': {
            'copy': 'Copy',
            'copied': 'Copied'
        },
        'sc': {
            'copy': '复制',
            'copied': '已复制'
        },
        'tc': {
            'copy': '複製',
            'copied': '已複製'
        },
        'ja': {
            'copy': 'コピー',
            'copied': 'コピーしました'
        },
        'ko': {
            'copy': '복사',
            'copied': '복사됨'
        },
        'th': {
            'copy': 'คัดลอก',
            'copied': 'คัดลอกแล้ว'
        },
        'es': {
            'copy': 'Copiar',
            'copied': 'Copiado'
        },
        'de': {
            'copy': 'Kopieren',
            'copied': 'Kopiert'
        },
        'fr': {
            'copy': 'Copier',
            'copied': 'Copié'
        },
        'pt': {
            'copy': 'Copiar',
            'copied': 'Copiado'
        },
        'ru': {
            'copy': 'Копировать',
            'copied': 'Скопировано'
        },
        'vi': {
            'copy': 'Sao chép',
            'copied': 'Đã sao chép'
        },
        'ar': {
            'copy': 'نسخ',
            'copied': 'تم النسخ'
        },
        'id': {
            'copy': 'Salin',
            'copied': 'Disalin'
        },
        'it': {
            'copy': 'Copia',
            'copied': 'Copiato'
        },
        'tr': {
            'copy': 'Kopyala',
            'copied': 'Kopyalandı'
        }
    };

    /** --- 获取 align 的 css 属性模式 --- */
    public get alignComp(): string | undefined {
        if (this.props.align === undefined) {
            return undefined;
        }
        switch (this.props.align) {
            case 'center': {
                return 'center';
            }
            case 'left':
            case 'start': {
                return 'flex-start';
            }
            default: {
                return 'flex-end';
            }
        }
    }

    /** --- 替换 slot 数据 --- */
    public get contentComp(): string {
        if (this.props.mode !== 'date') {
            return this.props.content;
        }
        if (this.propNumber('content') === 0) {
            return '';
        }
        const rtn: string[] = [];
        const contentNum = this.propNumber('content');
        const content = (contentNum > 9999999999 || contentNum < -9999999999) ? contentNum : contentNum * 1_000;
        const res = clickgo.tool.formatTime(content, (this.props.tz === undefined || this.props.tz === '') ? undefined : this.propNumber('tz'));
        if (this.propBoolean('date')) {
            rtn.push(res.date);
        }
        if (this.propBoolean('time')) {
            rtn.push(res.time);
        }
        if (this.propBoolean('zone')) {
            rtn.push(res.zone);
        }
        return rtn.join(' ');
    }

    /** --- label 点击 --- */
    public async click(): Promise<void> {
        if (!this.propBoolean('copy')) {
            return;
        }
        if (!navigator.clipboard) {
            return;
        }
        await navigator.clipboard.writeText(this.props.content ? this.contentComp : this.element.innerText);
        clickgo.form.alert(this.l('copied'));
    }

    /** --- wrap 的 down --- */
    public down(e: PointerEvent): void {
        if (!this.propBoolean('copy')) {
            return;
        }
        // --- 点击复制（若当前已局部划选或双击选中内容，则保留选区不误触整段复制） ---
        clickgo.modules.pointer.click(e, async (): Promise<void> => {
            if (!navigator.clipboard) {
                return;
            }
            const selection = window.getSelection();
            if (selection && !selection.isCollapsed && this.element.contains(selection.anchorNode)) {
                return;
            }
            await navigator.clipboard.writeText(this.props.content ? this.contentComp : this.element.innerText);
            clickgo.form.alert(this.l('copied'));
        });
        if (!navigator.clipboard) {
            return;
        }
        clickgo.modules.pointer.menu(e, () => {
            clickgo.form.showPop(this.element, this.refs.pop, e);
        });
        // --- 若正在显示菜单则隐藏 ---
        if (this.element.dataset.cgPopOpen === undefined) {
            return;
        }
        clickgo.form.hidePop();
    }

    /** --- 执行复制 --- */
    public execCmd(ac: string): void {
        clickgo.tool.execCommand(ac);
    }

}
