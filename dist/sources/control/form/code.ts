import * as clickgo from 'clickgo';

export default class extends clickgo.control.AbstractControl {

    public emits = {
        'max': null,
        'min': null,
        'close': null,
        'size': null,

        'update:width': null,
        'update:height': null,
        'update:left': null,
        'update:top': null,
        'update:stateMin': null,
        'update:stateMax': null
    };

    public props: {

        // --- 内部不可变更 ---

        'icon': string;
        'title': string;

        'min': boolean | string;
        'max': boolean | string;
        'close': boolean | string;
        'resize': boolean | string;
        'sizeGrip': 'auto' | 'show' | 'hide';
        'move': boolean | string;
        'viewport': boolean | string;
        'loading': boolean | string;
        'minWidth': number | string;
        'minHeight': number | string;

        'border': 'normal' | 'thin' | 'plain' | 'none';
        'background': string;
        'backgroundSize': string;
        'backgroundRepeat': string;
        'backgroundPosition': string;
        'padding': string;
        'direction': 'h' | 'v';

        // --- 内部可变更 ---

        'stateMin': boolean | string;
        'stateMax': boolean | string;
        'width': number | string;
        'height': number | string;
        'left': number | string;
        'top': number | string;
    } = {
            'icon': '',
            'title': 'title',

            'min': true,
            'max': true,
            'close': true,
            'resize': true,
            'sizeGrip': 'auto',
            'move': true,
            'viewport': false,
            'loading': false,
            'minWidth': 200,
            'minHeight': 100,
            'border': 'normal',
            'background': '',
            'backgroundSize': '',
            'backgroundRepeat': '',
            'backgroundPosition': '',
            'padding': '',
            'direction': 'h',

            'stateMin': false,
            'stateMax': false,
            'width': 300,
            'height': 200,
            'left': -1,
            'top': -1,
        };

    /** --- 独立背景参数覆盖简写；未设置的参数不重置已有 CSS 背景规则 --- */
    public get backgroundStyle(): Record<string, string> {
        return {
            ...(this.props.background ? { 'background': this.props.background } : {}),
            ...(this.props.backgroundSize ? { 'background-size': this.props.backgroundSize } : {}),
            ...(this.props.backgroundRepeat ? { 'background-repeat': this.props.backgroundRepeat } : {}),
            ...(this.props.backgroundPosition ? { 'background-position': this.props.backgroundPosition } : {})
        };
    }

    /** --- 最大化后根据任务栏占用计算的内容安全留白 --- */
    public safePadding = '0';

    /** --- 是否是 native 下无边框的第一个窗体 --- */
    public isNativeNoFrameFirst: boolean = false;

    public stateMinData = false;

    public stateMaxData = false;

    public widthData = 0;

    public heightData = 0;

    public leftData = 0;

    public topData = 0;

    public isShow = false;

    public iconDataUrl = '';

    public zIndex = 0;

    /** --- 隐藏时绘制淡出的层级，再次显示时使用当前 zIndex --- */
    public hideZIndex = 0;

    /** --- 当前的吸附状态 --- */
    public stateAbs: '' | 'l' | 'lt' | 'tr' | 'r' | 'rb' | 'b' | 'bl' = '';

    /** --- 最大化、吸附前的位置 --- */
    public historyLocation = {
        'width': 0,
        'height': 0,
        'left': 0,
        'top': 0
    };

    public flashTimer?: number = undefined;

    /** --- 是否是内联窗体 --- */
    public isInside = false;

    public get isNative(): boolean {
        return clickgo.isNative();
    }

    public get isMin(): boolean {
        return clickgo.tool.getBoolean(this.props.min);
    }

    public get isMax(): boolean {
        return clickgo.tool.getBoolean(this.props.max);
    }

    public get isClose(): boolean {
        return clickgo.tool.getBoolean(this.props.close);
    }

    public get isResize(): boolean {
        return this.isNativeNoFrameFirst ? false : clickgo.tool.getBoolean(this.props.resize);
    }

    /** --- 可缩放的普通窗体允许显示握柄，auto 的实际显示尺寸由主题决定 --- */
    public get isSizeGrip(): boolean {
        return this.isResize && !this.stateMaxData && !this.stateMinData && this.props.sizeGrip !== 'hide';
    }

    /**
     * --- 握柄沿文字方向放在底角，复用窗体的缩放和双向绑定 ---
     * @param e 指针事件
     * @returns 无返回值
     */
    public sizeGripDown(e: PointerEvent): void {
        this.resizeMethod(e, clickgo.dom.isRtl(this.element) ? 'bl' : 'rb');
    }

    public get isMove(): boolean {
        return clickgo.tool.getBoolean(this.props.move);
    }

    public get isLoading(): boolean {
        return this.isInside ? clickgo.tool.getBoolean(this.props.loading) : this.parent.loading;
    }

    public get isStateMax(): boolean {
        return clickgo.tool.getBoolean(this.props.stateMax);
    }

    public get isStateMin(): boolean {
        return clickgo.tool.getBoolean(this.props.stateMin);
    }

    public get taskPosition(): string {
        return !clickgo.task.systemTaskInfo.taskId ? 'bottom' : clickgo.core.config['task.position'];
    }

    /**
     * --- 是否在本窗体上显示遮罩层 ---
     */
    public get isMask(): boolean {
        if (this.isInside) {
            return false;
        }
        return this.rootForm.isMask;
    }

    /**
     * --- 由 viewport 参数决定当前窗体的布局边界 ---
     * @returns 布局区域及原始视口尺寸
     */
    public getArea(): clickgo.core.IAvailArea {
        const area = clickgo.core.getAvailArea();
        return this.propBoolean('viewport') ? {
            ...area, 'left': 0, 'top': 0, 'width': area.owidth, 'height': area.oheight
        } : area;
    }

    /** --- 普通 padding 保留原有格式，safe 仅在外部窗体最大化时避开任务栏 --- */
    public get contentPadding(): string | undefined {
        return this.props.padding === 'safe' ? (this.stateMaxData && !this.isInside ? this.safePadding : undefined) :
            (this.props.padding ? this.props.padding.replace(/([0-9]+)($| )/g, '$1px$2') : undefined);
    }

    /**
     * --- 首次最大化、视口变化和参数切换共用同一套几何规则 ---
     * @returns 无返回值
     */
    public refreshMaxPosition(): void {
        if (this.isInside || !this.stateMaxData) {
            return;
        }
        const area = this.getArea();
        this.setPropData('left', area.left);
        this.setPropData('top', area.top);
        this.widthData = area.width;
        this.heightData = area.height;
        // --- 自动尺寸不能被最大化的输出改成固定尺寸，否则还原会丢失 auto 语义 ---
        if (this.propInt('width') > 0) {
            this.emit('update:width', this.widthData);
        }
        if (this.propInt('height') > 0) {
            this.emit('update:height', this.heightData);
        }
        const available = clickgo.core.getAvailArea();
        const top = Math.min(area.height, Math.max(0, available.top - area.top));
        const left = Math.min(area.width, Math.max(0, available.left - area.left));
        const right = Math.min(area.width, Math.max(0, area.left + area.width - available.left - available.width));
        const bottom = Math.min(area.height, Math.max(0, area.top + area.height - available.top - available.height));
        this.safePadding = `${top}px ${right}px ${bottom}px ${left}px`;
    }

    // --- Native 无边框首个窗体用 mousedown 触发原生拖拽与双击最大化，避开 Linux WebKitGTK pointerdown 状态卡死 ---
    public nativeMoveMethod(e: MouseEvent): void {
        if (!this.isNativeNoFrameFirst || !this.isMove || this.isInside || e.button !== 0) {
            return;
        }
        e.preventDefault();
        if (e.detail === 2) {
            if (this.propBoolean('max')) {
                this.maxMethod(e);
            }
            return;
        }
        clickgo.host?.getWindowDriver()?.startDragging(this).catch(() => {});
    }

    // --- 拖动 ---
    public moveMethod(e: PointerEvent, custom: boolean = false): void {
        if (!this.isMove && !custom) {
            // --- !this.isMove 代表不能拖动，并且不是用户的指令 custom，那么则禁止拖动 ---
            return;
        }
        if (this.isInside) {
            return;
        }
        // --- 无边框 Native 首个窗体的标题栏拖拽与双击最大化由 nativeMoveMethod(mousedown) 处理 ---
        if (this.isNativeNoFrameFirst) {
            if (custom && e.button === 0) {
                clickgo.host?.getWindowDriver()?.startDragging(this).catch(() => {});
            }
            return;
        }
        // --- 绑定双击事件 ---
        clickgo.modules.pointer.dblClick(e, () => {
            if (this.stateAbs) {
                this.maxVMethod();
            }
            else {
                if (this.propBoolean('max')) {
                    this.maxMethod();
                }
            }
        });
        /** --- 当前所处边框 --- */
        let isBorder: clickgo.dom.TDomBorder = '';
        const aa = this.getArea();
        let moveFrame = 0;
        let pendingMoveLeft = 0;
        let pendingMoveTop = 0;
        let hasPendingMove = false;
        const flushMove = (): void => {
            if (moveFrame) {
                cancelAnimationFrame(moveFrame);
                moveFrame = 0;
            }
            if (!hasPendingMove) {
                return;
            }
            hasPendingMove = false;
            if (this.leftData !== pendingMoveLeft) {
                this.leftData = pendingMoveLeft;
                this.emit('update:left', this.leftData);
            }
            if (this.topData !== pendingMoveTop) {
                this.topData = pendingMoveTop;
                this.emit('update:top', this.topData);
            }
        };
        clickgo.modules.pointer.move(e, {
            'left': aa.left,
            'top': aa.top,
            'right': aa.left + aa.width,
            'bottom': aa.top + aa.height,
            start: (x, y) => {
                hasPendingMove = false;
                if (this.stateMaxData) {
                    // --- 不能用 maxMethod 方法，因为那个获得的形状不能满足拖动还原的形状 ---
                    const event: clickgo.control.IFormMaxEvent = {
                        'detail': {
                            'event': e,
                            'action': 'move',
                            'max': true,
                            'history': {
                                'width': this.historyLocation.width,
                                'height': this.historyLocation.height,
                                'left': this.historyLocation.left,
                                'top': this.historyLocation.top,
                            }
                        }
                    };
                    this.emit('max', event);
                    this.element.removeAttribute('data-cg-max');
                    this.stateMaxData = false;
                    this.emit('update:stateMax', false);
                    // --- 进行位置设定 ---
                    const olx = x - this.leftData;
                    const orx = this.leftData + this.widthData - x;
                    const w2 = this.historyLocation.width / 2;
                    if (olx <= w2) {
                        this.leftData = x - olx;
                    }
                    else if (orx <= w2) {
                        this.leftData = x - (this.historyLocation.width - orx);
                    }
                    else {
                        this.leftData = x - w2;
                    }
                    this.emit('update:left', this.leftData);
                    // --- 高 ---
                    const oty = y - this.topData;
                    const oby = this.topData + this.heightData - y;
                    const h2 = this.historyLocation.height / 2;
                    if (oty <= h2) {
                        this.topData = y - oty;
                    }
                    else if (oby <= h2) {
                        this.topData = y - (this.historyLocation.height - oby);
                    }
                    else {
                        this.topData = y - h2;
                    }
                    this.emit('update:top', this.topData);
                    // --- 还原宽高 ---
                    if (!this.propInt('width')) {
                        this.widthData = 0;
                    }
                    else {
                        this.widthData = this.historyLocation.width;
                        this.emit('update:width', this.historyLocation.width);
                    }
                    if (!this.propInt('height')) {
                        this.heightData = 0;
                    }
                    else {
                        this.heightData = this.historyLocation.height;
                        this.emit('update:height', this.historyLocation.height);
                    }
                }
                else if (this.stateAbs) {
                    // --- 吸附拖动还原 ---
                    this.stateAbs = '';
                    // --- 进行位置设定 ---
                    /** --- 相对于窗体左侧的 x 坐标 --- */
                    const olx = x - this.leftData;
                    /** --- 相对于窗体右侧的 x 坐标 --- */
                    const orx = this.leftData + this.widthData - x;
                    /** --- 原始窗体宽度的一半 --- */
                    const hW2 = this.historyLocation.width / 2;
                    if (olx <= hW2) {
                        // --- 窗体左侧部位拖动 ---
                        this.leftData = x - olx;
                    }
                    else if (orx <= hW2) {
                        this.leftData = x - (this.historyLocation.width - orx);
                    }
                    else {
                        this.leftData = x - hW2;
                    }
                    this.emit('update:left', this.leftData);
                    // --- 顶 ---
                    const oty = y - this.topData;
                    const oby = this.topData + this.heightData - y;
                    const hH2 = this.historyLocation.height / 2;
                    if (oty <= hH2) {
                        this.topData = y - oty;
                    }
                    else if (oby <= hH2) {
                        this.topData = y - (this.historyLocation.height - oby);
                    }
                    else {
                        this.topData = y - hH2;
                    }
                    this.emit('update:top', this.topData);
                    // --- 还原宽高 ---
                    if (!this.propInt('width')) {
                        this.widthData = 0;
                    }
                    else {
                        this.widthData = this.historyLocation.width;
                        this.emit('update:width', this.historyLocation.width);
                    }
                    if (!this.propInt('height')) {
                        this.heightData = 0;
                    }
                    else {
                        this.heightData = this.historyLocation.height;
                        this.emit('update:height', this.historyLocation.height);
                    }
                }
                else if (!this.stateMinData) {
                    this.historyLocation = {
                        'width': this.widthData || this.element.offsetWidth,
                        'height': this.heightData || this.element.offsetHeight,
                        'left': this.leftData,
                        'top': this.topData
                    };
                }
            },
            move: (e, o) => {
                if (!hasPendingMove) {
                    pendingMoveLeft = this.leftData;
                    pendingMoveTop = this.topData;
                }
                pendingMoveLeft += o.ox;
                pendingMoveTop += o.oy;
                hasPendingMove = true;
                if (!moveFrame) {
                    moveFrame = requestAnimationFrame(flushMove);
                }
                if (o.border !== '') {
                    if ((o.border === 't' && this.isMax) || (o.border !== 't' && this.isResize)) {
                        if (isBorder === '') {
                            isBorder = o.border;
                            clickgo.form.showCircular(o.x, o.y);
                            clickgo.form.showRectangle(o.x, o.y,
                                clickgo.form.getRectByBorder(o.border, this.getArea()));
                        }
                        else if (isBorder !== o.border) {
                            isBorder = o.border;
                            clickgo.form.moveRectangle(clickgo.form.getRectByBorder(o.border, this.getArea()));
                        }
                    }
                    else {
                        if (isBorder !== '') {
                            isBorder = '';
                            clickgo.form.hideRectangle();
                        }
                    }
                }
                else {
                    if (isBorder !== '') {
                        isBorder = '';
                        clickgo.form.hideRectangle();
                    }
                }
            },
            end: () => {
                flushMove();
                if (isBorder !== '') {
                    // --- 贴合了边缘，检测贴合了哪里 ---
                    if (isBorder === 't') {
                        // --- 要最大化 ---
                        if (this.isMax) {
                            // --- 不要使用 emit，只是模拟原大小，马上值就又被改变了 ---
                            this.widthData = !this.propInt('width') ? 0 : this.historyLocation.width;
                            this.heightData = !this.propInt('height') ? 0 : this.historyLocation.height;
                            this.leftData = this.historyLocation.left;
                            this.topData = this.historyLocation.top;
                            this.maxMethod();
                        }
                    }
                    else {
                        // --- 要做大小调整 ---
                        if (this.isResize) {
                            /*
                            if (this.stateMinData) {
                                if (!this.minMethod()) {
                                    clickgo.form.hideRectangle();
                                    return;
                                }
                            }
                            */
                            this.stateAbs = isBorder;
                            const pos = clickgo.form.getRectByBorder(isBorder, this.getArea());
                            this.widthData = pos.width;
                            if (this.propInt('width') > 0) {
                                this.emit('update:width', this.widthData);
                            }
                            this.heightData = pos.height;
                            if (this.propInt('height') > 0) {
                                this.emit('update:height', this.heightData);
                            }
                            this.leftData = pos.left;
                            this.emit('update:left', this.leftData);
                            this.topData = pos.top;
                            this.emit('update:top', this.topData);
                        }
                    }
                    clickgo.form.hideRectangle();
                }
            }
        });
    }

    // --- 最小化 ---
    public minMethod(e?: MouseEvent): boolean {
        if (this.isInside) {
            return true;
        }
        // --- 如果当前是最大化状态，要先还原 ---
        // --- 不应该还原，直接最小化，然后点击后返回来还是最大化状态 ---
        /*
        if (this.stateMaxData) {
            if (this.maxMethod() === false) {
                return false;
            }
        }
        */
        // --- 当前是吸附状态 ---
        // --- 吸附状态也不应该还原，直接最小化，然后点击后返回来还是吸附状态 ---
        /*
        if (this.stateAbs) {
            this.stateAbs = false;
            this.widthData = this.width === 'auto' ? undefined : this.historyLocation.width;
            this.heightData = this.height === 'auto' ? undefined : this.historyLocation.height;
            this.leftData = this.historyLocation.left;
            this.$emit('update:left', this.leftData);
            this.topData = this.historyLocation.top;
            this.$emit('update:top', this.topData);
        }
        */
        if (!this.stateMinData) {
            // --- 当前是正常/最大化状态，需要变成最小化 ---
            const event: clickgo.control.IFormMinEvent = {
                'detail': {
                    'event': e ?? null,
                    'action': e ? 'click' : 'method',
                    'min': false,
                    'history': null
                }
            };
            this.emit('min', event);
            // --- 宿主窗口级别的最小化 ---
            if (this.isNativeNoFrameFirst) {
                clickgo.host?.getWindowDriver()?.min(this).catch(() => {});
            }
            else {
                this.element.dataset.cgMin = '';
                this.stateMinData = true;
                this.emit('update:stateMin', true);
            }
        }
        else {
            // --- 需要变正常 ---
            const event: clickgo.control.IFormMinEvent = {
                'detail': {
                    'event': e ?? null,
                    'action': e ? 'click' : 'method',
                    'min': true,
                    'history': {
                        'width': this.historyLocation.width,
                        'height': this.historyLocation.height,
                        'left': this.historyLocation.left,
                        'top': this.historyLocation.top
                    }
                }
            };
            this.emit('min', event);
            this.element.removeAttribute('data-cg-min');
            this.stateMinData = false;
            this.emit('update:stateMin', false);
        }
        const minimized = this.stateMinData;
        this.trigger('formStateMinChanged', minimized).finally(() => {
            // --- 先通知最小化，监听器可能已还原窗体或把焦点交给其他窗体 ---
            if (minimized && this.stateMinData && this.formFocus && !this.isNativeNoFrameFirst) {
                return clickgo.form.changeFocusMaxZIndex();
            }
        }).catch(() => {});
        return true;
    }

    // --- 竖版扩大 ---
    public maxVMethod(): void {
        if (this.isInside) {
            return;
        }
        if (this.stateAbs) {
            // --- 从吸附状态变为非吸附状态 ---
            this.stateAbs = '';
            this.topData = this.historyLocation.top;
            this.emit('update:top', this.topData);
            if (!this.propInt('height')) {
                this.heightData = 0;
            }
            else {
                this.heightData = this.historyLocation.height;
                this.emit('update:height', this.heightData);
            }
            // --- 恢复左侧位置 ---
            /*
            this.leftData = this.historyLocation.left;
            this.emit('update:left', this.leftData);
            if (!this.widthComp) {
                this.widthData = 0;
            }
            else {
                this.widthData = this.historyLocation.width;
                this.emit('update:width', this.widthData);
            }
            */
        }
        else {
            this.stateAbs = 'l';
            this.historyLocation = {
                'width': this.widthData || this.element.offsetWidth,
                'height': this.heightData || this.element.offsetHeight,
                'left': this.leftData,
                'top': this.topData
            };
            const area = this.getArea();
            this.topData = area.top;
            this.emit('update:top', this.topData);
            this.heightData = area.height;
            if (this.propInt('height')) {
                this.emit('update:height', this.heightData);
            }
        }
    }

    // --- 最大化 ---
    public maxMethod(e?: MouseEvent): boolean {
        if (this.isInside) {
            return true;
        }
        if (this.stateMinData) {
            if (!this.minMethod()) {
                return false;
            }
        }
        if (!this.stateMaxData) {
            // --- 当前是正常状态，需要变成最大化 ---
            const event: clickgo.control.IFormMaxEvent = {
                'detail': {
                    'event': e ?? null,
                    'action': e ? 'click' : 'move',
                    'max': false,
                    'history': null
                }
            };
            this.emit('max', event);
            if (this.stateAbs) {
                this.stateAbs = '';
            }
            else {
                this.historyLocation = {
                    'width': this.widthData || this.element.offsetWidth,
                    'height': this.heightData || this.element.offsetHeight,
                    'left': this.leftData,
                    'top': this.topData
                };
            }
            this.element.dataset.cgMax = '';
            this.stateMaxData = true;
            this.emit('update:stateMax', true);
            if (this.isNativeNoFrameFirst) {
                // --- 由外部宿主窗口代理时，同步最大化实体窗口 ---
                clickgo.host?.getWindowDriver()?.max(this).catch(() => {});
            }
            else {
                // --- 如果不改实体窗口，那么就要播放动画 ---
                this.element.style.transition = 'all .3s var(--g-cubic)';
                this.element.style.transitionProperty = 'left,top,width,height';
                clickgo.tool.sleep(150).then(() => {
                    this.element.style.transition = '';
                }).catch(() => {});
            }
            this.refreshMaxPosition();
        }
        else {
            // --- 需要变正常 ---
            const event: clickgo.control.IFormMaxEvent = {
                'detail': {
                    'event': e ?? null,
                    'action': e ? 'click' : 'move',
                    'max': true,
                    'history': {
                        'height': this.historyLocation.height,
                        'left': this.historyLocation.left,
                        'top': this.historyLocation.top,
                        'width': this.historyLocation.width
                    }
                }
            };
            this.emit('max', event);
            // --- 变窗体样子 ---
            this.element.removeAttribute('data-cg-max');
            this.stateMaxData = false;
            this.emit('update:stateMax', false);
            if (this.isNativeNoFrameFirst) {
                // --- 由外部宿主窗口代理时，调用实体窗口取消最大化 ---
                clickgo.host?.getWindowDriver()?.unmaximize(this).catch(() => {});
            }
            else {
                // --- 动画效果 ---
                this.element.style.transition = 'all .3s var(--g-cubic)';
                this.element.style.transitionProperty = 'left,top,width,height';
            }
            if (!this.propInt('width')) {
                this.widthData = 0;
            }
            else {
                this.widthData = this.historyLocation.width;
                this.emit('update:width', this.historyLocation.width);
            }
            if (!this.propInt('height')) {
                this.heightData = 0;
            }
            else {
                this.heightData = this.historyLocation.height;
                this.emit('update:height', this.historyLocation.height);
            }
            // --- 还原到缩小后的视窗时，保留窗体大小设置并修正屏幕外的历史位置 ---
            const maxLeft = window.innerWidth - Math.min(this.historyLocation.width, window.innerWidth);
            const maxTop = window.innerHeight - Math.min(this.historyLocation.height, window.innerHeight);
            this.leftData = this.isNative ? this.historyLocation.left :
                Math.max(0, Math.min(this.historyLocation.left, maxLeft));
            this.emit('update:left', this.leftData);
            this.topData = this.isNative ? this.historyLocation.top :
                Math.max(0, Math.min(this.historyLocation.top, maxTop));
            this.emit('update:top', this.topData);
            // --- 网页模式播放还原动画；Native 无边框窗体由系统管理尺寸 ---
            if (!this.isNativeNoFrameFirst) {
                clickgo.tool.sleep(150).then(() => {
                    this.element.style.transition = '';
                }).catch(() => {});
            }
        }
        // --- 触发 formRemoved 事件 ---
        this.trigger('formStateMaxChanged', this.stateMaxData).catch(() => {});
        return true;
    }

    // --- 关闭窗体 ---
    public closeMethod(e: MouseEvent | null = null): void {
        if (this.isInside) {
            return;
        }
        const event: clickgo.control.IFormCloseEvent = {
            'go': true,
            preventDefault: function() {
                this.go = false;
            },
            'detail': {
                'event': e
            },
        };
        this.emit('close', event);
        if (event.go) {
            if (this.isNativeNoFrameFirst) {
                // --- 直接退出应用 ---
                clickgo.task.end(this).catch(() => {});
                return;
            }
            clickgo.form.close(this.formId);
        }
    }

    // --- 改变窗体大小 ---
    public resizeMethod(e: PointerEvent, border: clickgo.dom.TDomBorder): void {
        if (this.stateMaxData) {
            return;
        }
        /** --- 拖动过程中贴入的边边 --- */
        let isBorder: clickgo.dom.TDomBorder = '';
        const top = this.topData;
        const left = this.leftData;
        /** --- 真实窗体高度 --- */
        const height = this.heightData || this.element.offsetHeight;
        /** --- 真实窗体宽度 --- */
        const width = this.widthData || this.element.offsetWidth;
        /** --- 恢复吸附标记 --- */
        // let changeStateAbs = false;
        if (this.stateAbs) {
            /*
            switch (this.stateAbs) {
                case 'l':
                case 'r': {
                    // --- 左右、竖版吸附 ---
                    if (border === 'l' || border === 'r') {
                        // --- 仅左右调整，无需改变吸附状态 ---
                        break;
                    }
                    changeStateAbs = true;
                    // --- 以下必定涉及上下变动，则要改变吸附状态 ---
                    if (border === 'bl' || border === 'b' || border === 'rb') {
                        // --- 左下、下、右下 ---
                        top = height - this.historyLocation.height;
                    }
                    height = this.historyLocation.height;
                    break;
                }
                case 'b': {
                    // --- 底部半屏吸附 ---
                    if (border === 't' || border === 'b') {
                        // --- 仅上下调整，无需改变吸附状态 ---
                        break;
                    }
                    changeStateAbs = true;
                    // --- 调整宽度 ---
                    if (border === 'tr' || border === 'r' || border === 'rb') {
                        // --- 右上、右、右下 ---
                        left = width - this.historyLocation.width;
                    }
                    width = this.historyLocation.width;
                    break;
                }
                default: {
                    break;
                }
            }
            */
        }
        else {
            this.historyLocation = {
                'width': width,
                'height': height,
                'left': this.leftData,
                'top': this.topData
            };
        }
        // --- 根据可用区域限制最大缩放尺寸，防止拖动超出 avail area ---
        // --- +1 是为了补偿 pointer.js clampToBorder 内部的 max-1 边界判断，确保能精确到 maxWidth/maxHeight ---
        const area = this.getArea();
        let maxWidth: number | undefined;
        let maxHeight: number | undefined;
        if (border === 'tr' || border === 'r' || border === 'rb') {
            maxWidth = area.left + area.width - left + 1;
        }
        else if (border === 'bl' || border === 'l' || border === 'lt') {
            maxWidth = left + width - area.left + 1;
        }
        if (border === 'rb' || border === 'b' || border === 'bl') {
            maxHeight = area.top + area.height - top + 1;
        }
        else if (border === 'lt' || border === 't' || border === 'tr') {
            maxHeight = top + height - area.top + 1;
        }
        let resizeFrame = 0;
        let pendingResize: { 'left': number; 'top': number; 'width': number; 'height': number; } | null = null;
        const flushResize = (): void => {
            if (resizeFrame) {
                cancelAnimationFrame(resizeFrame);
                resizeFrame = 0;
            }
            if (!pendingResize) {
                return;
            }
            const next = pendingResize;
            pendingResize = null;
            if (this.leftData !== next.left) {
                this.leftData = next.left;
                this.emit('update:left', next.left);
            }
            if (this.topData !== next.top) {
                this.topData = next.top;
                this.emit('update:top', next.top);
            }
            if (this.widthData !== next.width) {
                this.widthData = next.width;
                this.emit('update:width', next.width);
            }
            if (this.heightData !== next.height) {
                this.heightData = next.height;
                this.emit('update:height', next.height);
            }
        };
        clickgo.modules.pointer.resize(e, {
            'objectLeft': left,
            'objectTop': top,
            'objectWidth': width,
            'objectHeight': height,
            'minWidth': this.propInt('minWidth'),
            'minHeight': this.propInt('minHeight'),
            'maxWidth': maxWidth,
            'maxHeight': maxHeight,
            'border': border,
            start: () => {
                pendingResize = null;
            },
            move: (left, top, width, height, x, y, nborder) => {
                // --- 内联窗体不会执行这个；按动画帧合并高频缩放更新 ---
                pendingResize = {
                    'left': left,
                    'top': top,
                    'width': width,
                    'height': height,
                };
                if (!resizeFrame) {
                    resizeFrame = requestAnimationFrame(flushResize);
                }
                if (nborder !== '') {
                    if (
                        ((border === 'lt' || border === 't' || border === 'tr') && (nborder === 'lt' || nborder === 't' || nborder === 'tr')) ||
                        ((border === 'bl' || border === 'b' || border === 'rb') && (nborder === 'bl' || nborder === 'b' || nborder === 'rb'))
                    ) {
                        if (isBorder === '') {
                            isBorder = nborder;
                            if (!this.stateAbs) {
                                clickgo.form.showCircular(x, y);
                                clickgo.form.showRectangle(x, y, {
                                    'left': left,
                                    'width': width,
                                    'top': area.top,
                                    'height': area.height
                                });
                            }
                        }
                        else {
                            isBorder = nborder;
                            if (!this.stateAbs) {
                                clickgo.form.moveRectangle({
                                    'left': left,
                                    'width': width,
                                    'top': area.top,
                                    'height': area.height
                                });
                            }
                        }
                    }
                    else {
                        if (isBorder !== '') {
                            isBorder = '';
                            clickgo.form.hideRectangle();
                        }
                    }
                }
                else {
                    if (isBorder !== '') {
                        isBorder = '';
                        clickgo.form.hideRectangle();
                    }
                }
            },
            end: () => {
                flushResize();
                if (!isBorder) {
                    return;
                }
                if (this.stateAbs) {
                    return;
                }
                if (isBorder === 'l' || isBorder === 'r') {
                    // --- 左右拖动不会产生任何吸附效果 ---
                    return;
                }
                // --- 当前不是吸附状态，判断是否要吸附 ---
                const area = this.getArea();
                this.stateAbs = 'l';
                this.heightData = area.height;
                this.emit('update:height', this.heightData);
                this.topData = area.top;
                this.emit('update:top', this.topData);
                clickgo.form.hideRectangle();
            },
        });
        // --- 绑定双击事件 ---
        if (border === 't' || border === 'b') {
            clickgo.modules.pointer.dblClick(e, () => {
                this.maxVMethod();
            });
        }
    }

    // --- 设置 left, width 等 ---
    public setPropData(name: string, val: number, mode: string = ''): void {
        switch (name) {
            case 'left': {
                switch (mode) {
                    case '': {
                        this.leftData = val;
                        break;
                    }
                    case '+': {
                        this.leftData += val;
                        break;
                    }
                    default: {
                        this.leftData -= val;
                    }
                }
                this.emit('update:left', this.leftData);
                break;
            }
            case 'top': {
                switch (mode) {
                    case '': {
                        this.topData = val;
                        break;
                    }
                    case '+': {
                        this.topData += val;
                        break;
                    }
                    default: {
                        this.topData -= val;
                    }
                }
                this.emit('update:top', this.topData);
                break;
            }
            case 'width': {
                if (!val) {
                    this.widthData = 0;
                    this.emit('update:width', 0);
                }
                else {
                    switch (mode) {
                        case '': {
                            this.widthData = val;
                            break;
                        }
                        case '+': {
                            this.widthData += val;
                            break;
                        }
                        default: {
                            this.widthData -= val;
                        }
                    }
                    this.emit('update:width', this.widthData);
                }
                break;
            }
            case 'height': {
                if (!val) {
                    this.heightData = 0;
                    this.emit('update:height', 0);
                }
                else {
                    if (typeof val !== 'number') {
                        break;
                    }
                    switch (mode) {
                        case '': {
                            this.heightData = val;
                            break;
                        }
                        case '+': {
                            this.heightData += val;
                            break;
                        }
                        default: {
                            this.heightData -= val;
                        }
                    }
                    this.emit('update:height', this.heightData);
                }
                break;
            }
        }
    }
    // --- step 相关 ---

    public stepData: any[] = [];

    public stepValue: string = '';

    public stepShowData: boolean = false;

    /** --- 隐藏 step --- */
    public stepHide(): void {
        this.stepShowData = false;
    }

    public stepShow(): void {
        this.refs.step.style.top = (this.refs.content.offsetHeight / 10 * 9 - this.refs.step.offsetHeight).toString() + 'px';
        this.refs.step.style.left = ((this.refs.content.offsetWidth - this.refs.step.offsetWidth) / 2).toString() + 'px';
        this.stepShowData = true;
    }

    public async stepDone(): Promise<void> {
        this.stepValue = '#';
        await clickgo.tool.sleep(500);
        this.stepShowData = false;
    }

    public stepDown(e: PointerEvent): void {
        clickgo.modules.pointer.move(e, {
            'areaObject': this.refs.content,
            'object': this.refs.step,
            move: (e, o): void => {
                this.refs.step.style.left = (parseFloat(this.refs.step.style.left) + o.ox).toString() + 'px';
                this.refs.step.style.top = (parseFloat(this.refs.step.style.top) + o.oy).toString() + 'px';
            }
        });
    }

    /**
     * --- 首帧渲染前同步原生首窗标识，避免挂载初期闪现边框与入场位移 ---
     * @returns 无返回值
     */
    public onCreated(): void {
        if (this.parent?.controlName === 'root') {
            this.isNativeNoFrameFirst = Boolean(this.parent.isNativeNoFrameFirst);
        }
    }

    public onMounted(): void {
        this.watch('icon', async () => {
            /*
            let first: boolean = false;
            if (this.iconData === undefined) {
                first = true;
            }
            //*/
            if (this.props.icon === '') {
                this.iconDataUrl = '';
            }
            else {
                const icon = await clickgo.fs.getContent(this, this.props.icon);
                this.iconDataUrl = (icon instanceof Blob) ? await clickgo.tool.blob2DataUrl(icon) : '';
            }
            // --- 触发 formIconChanged 事件 ---
            this.trigger('formIconChanged', this.iconDataUrl).catch(() => {});
            /*
            if (!first) {
                // --- 触发 formIconChanged 事件 ---
                this.trigger('formIconChanged', this.iconData);
            }
            */
        });
        this.watch('title', () => {
            // --- 触发 formTitleChanged 事件 ---
            this.trigger('formTitleChanged', this.props.title).catch(() => {});
        });

        this.watch('viewport', () => {
            this.refreshMaxPosition();
        });

        this.watch('isStateMin', () => {
            if (this.isStateMin === this.stateMinData) {
                return;
            }
            this.minMethod();
        });
        this.watch('isStateMax', () => {
            if (this.isStateMax === this.stateMaxData) {
                return;
            }
            this.maxMethod();
        });
        this.watch('isShow', () => {
            this.trigger('formShowChanged', this.isShow).catch(() => {});
        });
        this.watch('width', () => {
            if (this.propInt('width') === this.widthData) {
                return;
            }
            this.widthData = this.propInt('width');
            if (!this.propInt('width')) {
                return;
            }
            if (this.widthData < this.propInt('minWidth')) {
                this.widthData = this.propInt('minWidth');
                this.emit('update:width', this.widthData);
            }
        }, {
            'immediate': true
        });
        this.watch('height', () => {
            if (this.propInt('height') === this.heightData) {
                return;
            }
            this.heightData = this.propInt('height');
            if (!this.propInt('height')) {
                return;
            }
            if (this.heightData < this.propInt('minHeight')) {
                this.heightData = this.propInt('minHeight');
                this.emit('update:height', this.heightData);
            }
        }, {
            'immediate': true
        });
        this.watch('left', () => {
            this.leftData = this.propInt('left');
        });
        this.watch('top', () => {
            this.topData = this.propInt('top');
        });

        // --- 通知业务层窗体的实际显示尺寸，由业务层自行决定小屏行为 ---
        clickgo.dom.watchSize(this, this.element, () => {
            this.emit('size', {
                'width': this.element.offsetWidth,
                'height': this.element.offsetHeight
            });
        }, true);

        // --- 监听 native 窗体状态变化 ---

        if (this.parent.controlName === 'root') {
            this.isNativeNoFrameFirst = this.parent.isNativeNoFrameFirst;
            const winDriver = this.isNativeNoFrameFirst ? clickgo.host?.getWindowDriver() : null;
            if (winDriver) {
                winDriver.on(this, 'close-request', () => {
                    if (this.isClose) {
                        this.closeMethod();
                    }
                }, this.formId);
                this.watch('minWidth', () => {
                    winDriver.minSize(this, Math.max(0, this.propInt('minWidth')),
                        Math.max(0, this.propInt('minHeight'))).catch(() => {});
                }, { 'immediate': true });
                this.watch('minHeight', () => {
                    winDriver.minSize(this, Math.max(0, this.propInt('minWidth')),
                        Math.max(0, this.propInt('minHeight'))).catch(() => {});
                }, { 'immediate': true });
                winDriver.on(this, 'maximize', () => {
                    this.element.dataset.cgMax = '';
                    this.stateMaxData = true;
                    this.emit('update:stateMax', true);
                }, this.formId);
                winDriver.on(this, 'unmaximize', () => {
                    this.element.removeAttribute('data-cg-max');
                    this.stateMaxData = false;
                    this.emit('update:stateMax', false);
                }, this.formId);
                // --- 同步情况下，需要同步 max 状态到宿主窗口 ---
                this.watch('max', () => {
                    // --- 设置实体窗口是否可以最大化（主要应对的就是双击最大化） ---
                    winDriver.maximizable(this, this.propBoolean('max')).catch(() => {});
                }, {
                    'immediate': true
                });
            }
        }

        // --- 其他 ---

        if (this.parent.controlName !== 'root') {
            this.isInside = true;
            this.isShow = true;
        }
        if (this.isStateMax) {
            const area = this.getArea();
            this.leftData = area.left + (area.width - this.widthData) / 2;
            this.topData = area.top + (area.height - this.heightData) / 2;
            this.maxMethod();
        }
    }

    public onBeforeUnmount(): void {
        if (this.element) {
            clickgo.dom.unwatchSize(this.element);
        }
    }

}
