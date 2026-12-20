import * as clickgo from 'clickgo';

export default class extends clickgo.control.AbstractControl {

    public props: {
        /** --- 滚动方向 --- */
        'direction': 'left' | 'right' | 'top' | 'bottom';

        'speed': number | string;
    } = {
            'direction': 'left',

            'speed': 1
        };

    public padding = '';

    public client = 0;

    public length = 0;

    public timer = 0;

    public ani = false;

    /** --- 非响应式逐帧位移与暂停时间戳，避免 60fps 触发 Vue 重渲染与重复定时器 --- */
    public access = {
        'left': 0,
        'top': 0,
        'pauseUntil': 0,
        'aniUntil': 0
    };

    public get left(): number {
        return this.access.left;
    }

    public get top(): number {
        return this.access.top;
    }

    public get opMargin(): string {
        return this.padding.replace(/(\w+)/g, '-$1');
    }

    public get speedPx(): number {
        return this.propInt('speed') * 0.8;
    }

    /** --- 直接写入合成层 transform，避免逐帧走 Vue 响应式更新 --- */
    private _applyTransform(): void {
        const inner = this.refs.inner as HTMLElement | undefined;
        if (inner) {
            inner.style.transform = `translate3d(${this.access.left}px, ${this.access.top}px, 0)`;
        }
    }

    public refresh(): void {
        this.ani = false;
        this.access.pauseUntil = 0;
        this.access.aniUntil = 0;
        if (this.length === 0 || this.client === 0) {
            return;
        }
        if (this.length > this.client) {
            // --- 超出，得滚动 ---
            if (this.timer > 0) {
                return;
            }
            switch (this.props.direction) {
                case 'left': {
                    this.access.left = 0;
                    this.access.top = 0;
                    break;
                }
                case 'right': {
                    this.access.left = -(this.length - this.client);
                    this.access.top = 0;
                    break;
                }
                case 'top': {
                    this.access.left = 0;
                    this.access.top = 0;
                    break;
                }
                case 'bottom': {
                    this.access.left = 0;
                    this.access.top = -(this.length - this.client);
                    break;
                }
            }
            this._applyTransform();
        }
        else {
            // --- 未超出、无需滚动 ---
            if (this.timer === 0) {
                this.access.left = 0;
                this.access.top = 0;
                this._applyTransform();
                return;
            }
            clickgo.task.offFrame(this, this.timer);
            this.timer = 0;
            this.access.left = 0;
            this.access.top = 0;
            this._applyTransform();
            return;
        }
        clickgo.task.sleep(this, () => {
            if (this.length <= this.client) {
                return;
            }
            if (this.timer > 0) {
                return;
            }
            // --- 没创建的 timer 的现在创建 timer ---
            this.timer = clickgo.task.onFrame(this, () => {
                if (!clickgo.dom.inPage(this.element)) {
                    clickgo.task.offFrame(this, this.timer);
                    this.timer = 0;
                    return;
                }
                // --- 页面或元素不可见时暂停逐帧计算 ---
                if (document.hidden || (this.element.offsetWidth === 0 && this.element.offsetHeight === 0)) {
                    return;
                }
                const now = Date.now();
                if (this.ani && this.access.aniUntil > 0 && now >= this.access.aniUntil) {
                    this.ani = false;
                    this.access.aniUntil = 0;
                }
                if (now < this.access.pauseUntil) {
                    return;
                }
                // --- 超出才滚动 ---
                const xv = this.length - this.client;
                switch (this.props.direction) {
                    case 'left': {
                        if (this.access.left === -xv) {
                            this.access.left = 0;
                            this.access.aniUntil = now + 150;
                            this.access.pauseUntil = now + 1000;
                        }
                        else {
                            this.access.left -= this.speedPx;
                            if (this.access.left < -xv) {
                                this.access.left = -xv;
                                this.ani = true;
                                this.access.aniUntil = 0;
                                this.access.pauseUntil = now + 1000;
                            }
                        }
                        break;
                    }
                    case 'right': {
                        if (this.access.left === 0) {
                            this.access.left = -xv;
                            this.access.aniUntil = now + 150;
                            this.access.pauseUntil = now + 1000;
                        }
                        else {
                            this.access.left += this.speedPx;
                            if (this.access.left > 0) {
                                this.access.left = 0;
                                this.ani = true;
                                this.access.aniUntil = 0;
                                this.access.pauseUntil = now + 1000;
                            }
                        }
                        break;
                    }
                    case 'top': {
                        if (this.access.top === -xv) {
                            this.access.top = 0;
                            this.access.aniUntil = now + 150;
                            this.access.pauseUntil = now + 1000;
                        }
                        else {
                            this.access.top -= this.speedPx;
                            if (this.access.top < -xv) {
                                this.access.top = -xv;
                                this.ani = true;
                                this.access.aniUntil = 0;
                                this.access.pauseUntil = now + 1000;
                            }
                        }
                        break;
                    }
                    case 'bottom': {
                        if (this.access.top === 0) {
                            this.access.top = -xv;
                            this.access.aniUntil = now + 150;
                            this.access.pauseUntil = now + 1000;
                        }
                        else {
                            this.access.top += this.speedPx;
                            if (this.access.top > 0) {
                                this.access.top = 0;
                                this.ani = true;
                                this.access.aniUntil = 0;
                                this.access.pauseUntil = now + 1000;
                            }
                        }
                        break;
                    }
                }
                this._applyTransform();
            }, {
                'formId': this.formId
            });
        }, 1000);
    }

    public onMounted(): void | Promise<void> {
        this._applyTransform();
        this.watch('direction', (n, o): void => {
            if (this.timer === 0) {
                return;
            }
            const ndir = (n === 'left' || n === 'right') ? 'h' : 'v';
            const odir = (o === 'left' || o === 'right') ? 'h' : 'v';
            if (ndir === odir) {
                return;
            }
            if (ndir === 'v') {
                this.access.left = 0;
            }
            else {
                this.access.top = 0;
            }
            this._applyTransform();
        });

        clickgo.dom.watchStyle(this.element, 'padding', (n, v) => {
            this.padding = v;
        }, true);
        // --- 外部包裹的改变 ---
        clickgo.dom.watchSize(this, this.element, () => {
            const client = (this.props.direction === 'left' || this.props.direction === 'right') ? this.element.offsetWidth : this.element.offsetHeight;
            if (client === this.client) {
                return;
            }
            this.client = client;
            this.refresh();
        }, true);

        // --- 内部内容的改变 ---
        clickgo.dom.watchSize(this, this.refs.inner, () => {
            const length = (this.props.direction === 'left' || this.props.direction === 'right') ? this.refs.inner.offsetWidth : this.refs.inner.offsetHeight;
            if (length === this.length) {
                return;
            }
            this.length = length;
            this.refresh();
        }, true);
    }

    /** --- 卸载前注销帧监听，避免组件销毁后定时器泄漏 --- */
    public onBeforeUnmount(): void {
        if (this.timer > 0) {
            clickgo.task.offFrame(this, this.timer);
            this.timer = 0;
        }
        this.access.pauseUntil = 0;
        this.access.aniUntil = 0;
    }

}
