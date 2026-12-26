import * as clickgo from 'clickgo';
export default class extends clickgo.control.AbstractControl {
    emits = {
        'durationchange': null,
        'canplay': null,
        'canplaythrough': null,
        'emptied': null,
        'ended': null,
        'error': null,
        'loadeddata': null,
        'loadedmetadata': null,
        'loadstart': null,
        'playing': null,
        'progress': null,
        'ratechange': null,
        'readystatechange': null,
        'seeked': null,
        'seeking': null,
        'stalled': null,
        'suspend': null,
        'waiting': null,
        'update:current': null,
        'update:play': null
    };
    props = {
        'src': '',
        'controls': false,
        'loop': false,
        'muted': false,
        'volume': 50,
        'play': false,
        'current': 0
    };
    srcData = '';
    /** --- 当前是否加载的 blob 模式文件 --- */
    isBlob = false;
    /** --- watch: src 变更次数 --- */
    count = 0;
    /** --- 媒介长度，秒数 --- */
    duration = 0;
    /** --- 当前鼠标是否在进度条内 --- */
    inBar = false;
    /** --- 将在多久后隐藏 (controls) --- */
    hideTimer = 0;
    /** --- 是否在显示 (controls) --- */
    isShow = false;
    /** --- 媒介长度改变时 video 会触发 --- */
    onDurationchange() {
        if (!this.refs.video) {
            return;
        }
        this.duration = this.refs.video.duration;
        this.emit('durationchange', this.duration);
    }
    get durations() {
        return clickgo.tool.formatSecond(this.duration);
    }
    /** --- 当前播放秒数 --- */
    currentData = 0;
    /** --- 用于 current 更新的 timer --- */
    _currentTimer = 0;
    /** --- 与全局音量同步的媒体绑定句柄 --- */
    _volumeBinding;
    currentUpdateStart() {
        if (this._currentTimer) {
            return;
        }
        this._currentTimer = clickgo.task.onFrame(this, () => {
            if (this.currentData === this.refs.video.currentTime) {
                return;
            }
            this.currentData = this.refs.video.currentTime;
            this.emit('update:current', this.currentData);
        }, {
            'formId': this.formId
        });
    }
    currentUpdateEnd() {
        if (!this._currentTimer) {
            return;
        }
        clickgo.task.offFrame(this, this._currentTimer);
        this._currentTimer = 0;
    }
    get currents() {
        return clickgo.tool.formatSecond(this.currentData);
    }
    // --- 播放状态相关事件 ---
    playData = false;
    onPlay() {
        if (this.playData) {
            return;
        }
        this.currentUpdateStart();
        this.playData = true;
        this.emit('update:play', this.playData);
    }
    onPause() {
        if (!this.playData) {
            return;
        }
        this.currentUpdateEnd();
        this.playData = false;
        this.emit('update:play', this.playData);
    }
    playClick() {
        if (this.playData) {
            this.refs.video.pause();
            this.currentUpdateEnd();
        }
        else {
            this.refs.video.play();
            this.currentUpdateStart();
        }
        this.playData = !this.playData;
        this.emit('update:play', this.playData);
    }
    async fullClick() {
        if (clickgo.dom.is.full) {
            await clickgo.dom.exitFullscreen();
            return;
        }
        await this.element.requestFullscreen();
    }
    /** --- 当前是否是全屏 --- */
    get isFull() {
        return clickgo.dom.is.full;
    }
    // --- 进入时保持 controls 常亮 ---
    onDown(e) {
        if (!this.propBoolean('controls')) {
            return;
        }
        clickgo.modules.pointer.hover(e, {
            enter: () => {
                this.isShow = true;
                if (this.hideTimer) {
                    clickgo.task.removeTimer(this, this.hideTimer);
                    this.hideTimer = 0;
                }
            },
            leave: () => {
                this.hideTimer = clickgo.task.sleep(this, () => {
                    this.isShow = false;
                }, 800);
            }
        });
    }
    // --- 鼠标和 bar 相关 ---
    bcurrent = 0;
    get bcurrents() {
        return clickgo.tool.formatSecond(this.bcurrent);
    }
    onBDown(oe) {
        clickgo.modules.pointer.down(oe, {
            up: () => {
                this.currentData = this.bcurrent;
                this.refs.video.currentTime = this.currentData;
                this.emit('update:current', this.currentData);
            }
        });
        this.onBEnter(oe);
    }
    onBEnter(oe) {
        clickgo.modules.pointer.hover(oe, {
            enter: e => {
                this.inBar = true;
                const bcr = this.refs.top.getBoundingClientRect();
                const x = e.clientX - bcr.left;
                this.bcurrent = x / bcr.width * this.duration;
            },
            move: e => {
                const bcr = this.refs.top.getBoundingClientRect();
                const x = e.clientX - bcr.left;
                this.bcurrent = x / bcr.width * this.duration;
            },
            leave: () => {
                this.inBar = false;
            },
        });
    }
    // --- 当视频可以播放之时要处理的事件 ---
    onCanplay() {
        this.playData = this.propBoolean('play');
        if (this.playData && !this._currentTimer) {
            this.refs.video.play();
            this.currentUpdateStart();
        }
        this.emit('canplay');
    }
    onMounted() {
        this.watch('src', async () => {
            const count = ++this.count;
            if (typeof this.props.src !== 'string' || this.props.src === '') {
                if (this.isBlob) {
                    this.isBlob = false;
                    URL.revokeObjectURL(this.srcData);
                }
                this.srcData = '';
                return;
            }
            const pre = this.props.src.slice(0, 6).toLowerCase();
            if (pre === 'file:/') {
                if (this.isBlob) {
                    this.isBlob = false;
                    URL.revokeObjectURL(this.srcData);
                }
                this.srcData = '';
                return;
            }
            if (pre === 'http:/' || pre === 'https:' || pre.startsWith('data:')) {
                if (this.isBlob) {
                    this.isBlob = false;
                    URL.revokeObjectURL(this.srcData);
                }
                this.srcData = this.props.src;
                return;
            }
            // --- 本 app 包或 blob 模式的文件 ---
            const path = clickgo.tool.urlResolve('/package' + this.path + '/', this.props.src);
            const blob = await clickgo.fs.getContent(this, path);
            if ((count !== this.count) || !blob || typeof blob === 'string') {
                return;
            }
            if (this.isBlob) {
                URL.revokeObjectURL(this.srcData);
            }
            const t = URL.createObjectURL(blob);
            this.srcData = t;
        }, {
            'immediate': true
        });
        // --- 设置音量并联动全局 sound.volume ---
        if (this.refs.video instanceof HTMLMediaElement) {
            this._volumeBinding = clickgo.sound.bindMedia(this.refs.video, this.propInt('volume') / 100);
        }
        this.watch('volume', () => {
            this._volumeBinding?.setVolume(this.propInt('volume') / 100);
        });
        // --- 监听控件显示/隐藏状态 ---
        this.watch('controls', () => {
            if (this.propBoolean('controls')) {
                this.isShow = true;
                this.hideTimer = clickgo.task.sleep(this, () => {
                    this.isShow = false;
                }, 800);
            }
            else {
                if (this.hideTimer) {
                    clickgo.task.removeTimer(this, this.hideTimer);
                    this.hideTimer = 0;
                }
            }
        }, {
            'immediate': true
        });
        // --- 检测播放状态 ---
        this.watch('play', () => {
            if (this.playData === this.propBoolean('play')) {
                return;
            }
            this.playData = this.propBoolean('play');
            if (this.playData) {
                this.refs.video.play();
                this.currentUpdateStart();
            }
            else {
                this.refs.video.pause();
                this.currentUpdateEnd();
            }
        });
    }
    onUnmounted() {
        this._volumeBinding?.unbind();
        this._volumeBinding = undefined;
        if (this.isBlob) {
            URL.revokeObjectURL(this.srcData);
        }
    }
}
