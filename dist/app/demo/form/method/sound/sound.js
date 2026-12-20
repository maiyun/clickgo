import * as clickgo from 'clickgo';
export default class extends clickgo.form.AbstractForm {
    /** --- 当前运行环境是否支持 Web Audio 发声 --- */
    get supported() {
        return clickgo.sound.isSupported();
    }
    /** --- 当前全局音量（与 core.config['sound.volume'] 双向绑定） --- */
    get volume() {
        return clickgo.core.config['sound.volume'];
    }
    set volume(v) {
        clickgo.sound.setVolume(v);
    }
    /** --- 播放内置声音预设 --- */
    play(preset) {
        clickgo.sound.play(preset);
    }
    /** --- 播放自定义柔和双音示例 --- */
    playCustom() {
        clickgo.sound.playTone([
            { 'frequency': 587.33, 'delay': 0, 'duration': 0.16, 'gain': 0.45, 'wave': 'sine' },
            { 'frequency': 880, 'delay': 0.1, 'duration': 0.28, 'gain': 0.5, 'wave': 'sine' },
        ], {
            'cutoff': 2600,
            'interrupt': true,
        });
    }
    /** --- 立即柔和停止全部声音 --- */
    stop() {
        clickgo.sound.stop();
    }
    /** --- 快速切换全局音量 --- */
    setVolume(v) {
        clickgo.sound.setVolume(v);
    }
    /** --- 打开模态框用于测试点击外部区域时的禁止操作音 --- */
    async openModal() {
        await clickgo.form.dialog(this, {
            'title': 'Modal sound test',
            'content': 'Click the parent window behind this dialog to hear the blocked sound.',
        });
    }
}
