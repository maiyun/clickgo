import * as clickgo from 'clickgo';

/** --- 提示框定位锚点矩形（宿主视口坐标） --- */
export interface ITipRect {
    'left': number;
    'top': number;
    'width': number;
    'height': number;
}

export default class extends clickgo.control.AbstractControl {

    public props: {
        'label': string;
        'maxwidth': number;
        'class': string;    // --- 用来解决 vue 的一个警告 ---
        'direction': 'top' | 'right' | 'bottom' | 'left';
        'immediate': boolean | string;

        'type': 'default' | 'primary' | 'info' | 'warning' | 'danger' | 'cg';
        'plain': boolean | string;
    } = {
            'label': '',
            'maxwidth': 400,
            'class': '',
            'direction': 'top',
            'immediate': false,

            'type': 'default',
            'plain': false,
        };

    /** --- 鼠标在本体或 pop 里 --- */
    public inTip = false;

    /** --- 每次进入或离开后递增，旧的隐藏等待不能关闭新一轮提示 --- */
    public hideVersion = 0;

    /** --- 每次显示后递增，旧的定位回调不会覆盖新一轮显示位置 --- */
    public showVersion = 0;

    /** --- 绑定的目标元素 --- */
    public bindEl: HTMLElement | null = null;

    /** --- 进入事件 --- */
    public enterHandler?: (e: PointerEvent) => void;

    /**
     * --- 提取定位目标在视口中的矩形 ---
     * @param target 目标元素或视口坐标矩形
     * @returns 视口坐标矩形
     */
    private _resolveRect(target: HTMLElement | ITipRect): ITipRect {
        if ('getBoundingClientRect' in target) {
            return target.getBoundingClientRect();
        }
        return target;
    }

    /**
     * --- 获取实际展示方向和坐标 ---
     * @param target 目标元素或视口坐标矩形
     * @returns 计算后的坐标与最终方向
     */
    public getPopPosition(target: HTMLElement | ITipRect): {
        'left': number;
        'top': number;
        'direction': 'top' | 'right' | 'bottom' | 'left';
    } {
        const pop = this.refs.pop as HTMLElement;
        const bcr = this._resolveRect(target);
        const width = pop.offsetWidth;
        const height = pop.offsetHeight;
        const gap = 10;
        let direction = this.props.direction;
        let left = 0;
        let top = 0;
        const calcPosition = (): void => {
            switch (direction) {
                case 'right': {
                    left = bcr.left + bcr.width + gap;
                    top = bcr.top + bcr.height / 2 - height / 2;
                    break;
                }
                case 'bottom': {
                    left = bcr.left + bcr.width / 2 - width / 2;
                    top = bcr.top + bcr.height + gap;
                    break;
                }
                case 'left': {
                    left = bcr.left - width - gap;
                    top = bcr.top + bcr.height / 2 - height / 2;
                    break;
                }
                default: {
                    left = bcr.left + bcr.width / 2 - width / 2;
                    top = bcr.top - height - gap;
                }
            }
        };
        // --- 先按当前方向计算一次坐标，用于判断当前方向是否会出界 ---
        calcPosition();
        switch (direction) {
            case 'right': {
                if (left + width > window.innerWidth) {
                    direction = 'left';
                }
                break;
            }
            case 'bottom': {
                if (top + height > window.innerHeight) {
                    direction = 'top';
                }
                break;
            }
            case 'left': {
                if (left < 0) {
                    direction = 'right';
                }
                break;
            }
            default: {
                if (top < 0) {
                    direction = 'bottom';
                }
            }
        }
        // --- 若当前方向空间不足，则翻到对侧方向后重新计算一次最终坐标 ---
        calcPosition();
        if (left < 0) {
            left = 0;
        }
        else if (left + width > window.innerWidth) {
            left = Math.max(window.innerWidth - width, 0);
        }
        if (top < 0) {
            top = 0;
        }
        else if (top + height > window.innerHeight) {
            top = Math.max(window.innerHeight - height, 0);
        }
        return {
            'left': left,
            'top': top,
            'direction': direction,
        };
    }

    /**
     * --- 更新提示位置 ---
     * @param target 目标元素或视口坐标矩形
     * @returns 无返回值
     */
    public updatePopPosition(target: HTMLElement | ITipRect): void {
        const pop = this.refs.pop as HTMLElement;
        const position = this.getPopPosition(target);
        pop.dataset.tipDirection = position.direction;
        pop.style.left = `${position.left}px`;
        pop.style.top = `${position.top}px`;
        // --- 弹层靠近视口边缘被平移后，箭头仍指向触发元素 ---
        const rect = this._resolveRect(target);
        const x = Math.max(10, Math.min(pop.offsetWidth - 10, rect.left + rect.width / 2 - position.left));
        const y = Math.max(10, Math.min(pop.offsetHeight - 10, rect.top + rect.height / 2 - position.top));
        // --- 箭头的绝对定位原点在边框内侧，先扣除边框，避免中心向右下偏移。 ---
        pop.style.setProperty('--tip-arrow-x', `${x - pop.clientLeft}px`);
        pop.style.setProperty('--tip-arrow-y', `${y - pop.clientTop}px`);
    }

    /**
     * --- 手动按目标元素或视口坐标矩形显示提示框 ---
     * 供无法直接用 tip 包裹的外部区域（如地图 iframe 标记、画布图元）调用。
     * @param target 目标元素或宿主视口坐标矩形
     * @returns 无返回值
     */
    public show(target: HTMLElement | ITipRect): void {
        const isElement = 'getBoundingClientRect' in target;
        const anchor = isElement ? target : (this.bindEl ?? (this.refs.span as HTMLElement | null));
        if (!anchor) {
            return;
        }
        this.inTip = true;
        ++this.hideVersion;
        const version = ++this.showVersion;
        const direction = isElement ? this.getShowDirection() : { 'x': target.left, 'y': target.top };
        clickgo.form.showPop(anchor, this.refs.pop, direction, {
            'flow': false,
            'overflow': 'visible'
        });
        clickgo.tool.sleep(34).then(() => {
            if (version !== this.showVersion || this.refs.pop.dataset.cgOpen === undefined) {
                return;
            }
            this.updatePopPosition(target);
        }).catch(() => {
            // --- 忽略定位等待中止 ---
        });
    }

    /**
     * --- 隐藏提示框，默认遵循 immediate 参数与 150ms 移出缓冲 ---
     * @param immediate 是否跳过缓冲立即隐藏
     * @returns 无返回值
     */
    public async hide(immediate?: boolean): Promise<void> {
        this.inTip = false;
        const version = ++this.hideVersion;
        if (immediate || this.propBoolean('immediate')) {
            clickgo.form.hidePop(this.refs.pop);
            return;
        }
        await clickgo.tool.sleep(150);
        if (version !== this.hideVersion || this.inTip) {
            return;
        }
        clickgo.form.hidePop(this.refs.pop);
    }

    /** --- 隐藏 tip --- */
    public async hideTip(): Promise<void> {
        await this.hide();
    }

    /** --- 获取初始定位方向 --- */
    public getShowDirection(): 't' | 'h' | 'v' {
        switch (this.props.direction) {
            case 'right':
            case 'left': {
                return 'h';
            }
            case 'bottom': {
                return 'v';
            }
            default: {
                return 't';
            }
        }
    }

    /** --- tip pop 进入事件 --- */
    public popEnter(e: PointerEvent): void {
        clickgo.modules.pointer.hover(e, {
            enter: () => {
                this.inTip = true;
                ++this.hideVersion;
            },
            leave: async () => {
                await this.hideTip();
            },
        });
    }

    /** --- 挂载后绑定前一个控件；未提供默认插槽时作为手动触发模式保留锚点 --- */
    public onMounted(): void | Promise<void> {
        if (this.slots && !this.slots['default']) {
            return;
        }
        // --- 当前框架下直接用 display: contents 包裹 slot 会让相邻 tip 的边界变得不稳定，这里仍使用标记节点精确取当前 tip 的触发体 ---
        const el = this.refs.span.previousElementSibling as HTMLElement | null;
        if (!el) {
            return;
        }
        this.bindEl = el;
        this.refs.span.remove();
        this.enterHandler = (e: PointerEvent): void => {
            clickgo.modules.pointer.hover(e, {
                enter: () => {
                    this.show(el);
                },
                leave: async () => {
                    await this.hide();
                }
            });
        };
        el.addEventListener('pointerenter', this.enterHandler);
        el.addEventListener('pointerdown', this.enterHandler);
    }

    /** --- 卸载时移除事件绑定 --- */
    public onUnmounted(): void | Promise<void> {
        ++this.hideVersion;
        ++this.showVersion;
        if (!this.bindEl || !this.enterHandler) {
            return;
        }
        this.bindEl.removeEventListener('pointerenter', this.enterHandler);
        this.bindEl.removeEventListener('pointerdown', this.enterHandler);
    }

}
