import * as clickgo from 'clickgo';

export default class extends clickgo.form.AbstractForm {

    /** --- 当前运行环境是否支持 Web Audio 发声 --- */
    public get supported(): boolean {
        return clickgo.sound.isSupported();
    }

    /** --- 当前全局音量（与 core.config['sound.volume'] 双向绑定） --- */
    public get volume(): number {
        return clickgo.core.config['sound.volume'];
    }

    public set volume(v: number) {
        clickgo.sound.setVolume(v);
    }

    /** --- 播放内置声音预设 --- */
    public play(preset: clickgo.sound.TSoundPreset): void {
        clickgo.sound.play(preset);
    }

    /** --- 播放齐奏和弦示例（Cmaj7） --- */
    public playChordSync(): void {
        clickgo.sound.playChord(['C5', 'E5', 'G5', 'B5'], {
            'duration': 0.65,
            'interrupt': true,
        });
    }

    /** --- 播放柔和扫弦类和弦示例（Cmaj9） --- */
    public playChordStrum(): void {
        clickgo.sound.playChord(['C4', 'E5', 'G5', 'B5', 'D6'], {
            'duration': 0.8,
            'strum': 0.035,
            'detune': 5,
            'interrupt': true,
        });
    }

    /** --- 播放自定义柔和双音示例 --- */
    public playCustom(): void {
        clickgo.sound.playTone([
            { 'frequency': 'D5', 'delay': 0, 'duration': 0.16, 'gain': 0.45, 'wave': 'sine' },
            { 'frequency': ['A5', 'D6'], 'delay': 0.1, 'duration': 0.36, 'gain': 0.55, 'wave': 'sine', 'strum': 0.015 },
        ], {
            'cutoff': 2600,
            'interrupt': true,
        });
    }

    /** --- 立即柔和停止全部声音 --- */
    public stop(): void {
        clickgo.sound.stop();
    }

    /** --- 快速切换全局音量 --- */
    public setVolume(v: number): void {
        clickgo.sound.setVolume(v);
    }

    /** --- 弹出底部 alert 测试气泡提示音 --- */
    public showAlert(): void {
        clickgo.form.alert('Alert popped up with bubble sound.', 'info');
    }

    /** --- 打开模态框用于测试点击外部区域时的禁止操作音 --- */
    public async openModal(): Promise<void> {
        await clickgo.form.dialog(this, {
            'title': 'Modal sound test',
            'content': 'Click the parent window behind this dialog to hear the blocked sound.',
        });
    }

}
