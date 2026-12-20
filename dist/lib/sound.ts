/**
 * Copyright 2007-2025 MAIYUN.NET
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   https://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */
import * as lCore from './core';

// ====================
// --- 公开类型定义 ---
// ====================

/** --- 框架内置声音预设 --- */
export type TSoundPreset = 'warning' | 'blocked' | 'brand';

/** --- Web Audio 波形类型 --- */
export type TSoundWave = 'sine' | 'triangle' | 'square' | 'sawtooth';

/** --- 单个合成音符配置 --- */
export interface ISoundNote {
    /** --- 起始频率（Hz，范围 20 - 20000） --- */
    'frequency': number;
    /** --- 可选结束频率（Hz），用于平滑滑音 --- */
    'frequencyEnd'?: number;
    /** --- 相对本次播放起点的延迟（秒），默认 0 --- */
    'delay'?: number;
    /** --- 持续时间（秒，须大于 0） --- */
    'duration': number;
    /** --- 单音相对增益（0 - 1），默认 0.5 --- */
    'gain'?: number;
    /** --- 波形类型，默认 sine --- */
    'wave'?: TSoundWave;
    /** --- 淡入时长（秒），默认 0.012 --- */
    'attack'?: number;
    /** --- 淡出时长（秒），未指定时按 duration 自动柔化 --- */
    'release'?: number;
}

/** --- 声音播放选项 --- */
export interface ISoundPlayOptions {
    /** --- 单次相对音量倍率（0 - 1），默认 1，最终受全局 sound.volume 约束 --- */
    'volume'?: number;
    /** --- 低通滤波截止频率（Hz），用于柔化高频毛刺 --- */
    'cutoff'?: number;
    /** --- 是否先柔和中止当前正在播放的内置合成音 --- */
    'interrupt'?: boolean;
}

/** --- 兼容旧版 Safari 的 webkitAudioContext 窗口类型 --- */
interface IWebkitAudioWindow {
    'webkitAudioContext'?: typeof AudioContext;
}

/** --- 内置预设定义 --- */
interface ISoundPresetSpec {
    'cutoff': number;
    'cooldownMs': number;
    'interrupt': boolean;
    'notes': readonly ISoundNote[];
}

/** --- 活动发声记录，用于统一停止和释放节点 --- */
interface IActiveVoice {
    'oscillator': OscillatorNode;
    'gain': GainNode;
    'filter': BiquadFilterNode;
}

// ====================
// --- 内部常量状态 ---
// ====================

/** --- 全局声音默认音量 --- */
export const DEFAULT_VOLUME = 0.8;

/** --- 柔和输出总衰减系数，避免满音量时刺耳或削波 --- */
const MASTER_HEADROOM = 0.42;

/** --- 默认低通滤波截止频率（Hz） --- */
const DEFAULT_CUTOFF = 2400;

/** --- 指数包络最小非零增益 --- */
const MIN_GAIN = 0.0001;

/** --- 暂停上下文恢复超时阈值（毫秒），超时说明被自动播放策略拦下，不补播过期声音 --- */
const RESUME_EXPIRE_MS = 150;

/** --- 内置预设音色表 --- */
const PRESETS: Record<TSoundPreset, ISoundPresetSpec> = {
    // --- 温和清晰的双音下降提示（G5 -> E5），带低八度柔润三角波衬底 ---
    'warning': {
        'cutoff': 2400,
        'cooldownMs': 80,
        'interrupt': true,
        'notes': [
            { 'frequency': 783.99, 'delay': 0, 'duration': 0.2, 'gain': 0.56, 'wave': 'sine', 'attack': 0.01, 'release': 0.16 },
            { 'frequency': 392, 'delay': 0, 'duration': 0.18, 'gain': 0.16, 'wave': 'triangle', 'attack': 0.012, 'release': 0.14 },
            { 'frequency': 659.25, 'delay': 0.12, 'duration': 0.34, 'gain': 0.6, 'wave': 'sine', 'attack': 0.012, 'release': 0.28 },
            { 'frequency': 329.63, 'delay': 0.12, 'duration': 0.28, 'gain': 0.15, 'wave': 'triangle', 'attack': 0.014, 'release': 0.22 },
        ],
    },
    // --- 低沉圆润的短闷击（平滑下滑正弦 + 柔和木质感泛音），不刺耳 ---
    'blocked': {
        'cutoff': 880,
        'cooldownMs': 60,
        'interrupt': true,
        'notes': [
            { 'frequency': 205, 'frequencyEnd': 138, 'delay': 0, 'duration': 0.115, 'gain': 0.72, 'wave': 'sine', 'attack': 0.006, 'release': 0.095 },
            { 'frequency': 308, 'frequencyEnd': 210, 'delay': 0, 'duration': 0.075, 'gain': 0.22, 'wave': 'triangle', 'attack': 0.005, 'release': 0.06 },
        ],
    },
    // --- ClickGo 品牌短乐句：轻快通透的 C5 -> E5 -> G5 -> D6 上行分解，落入柔和 Cmaj9 余韵 ---
    'brand': {
        'cutoff': 3200,
        'cooldownMs': 120,
        'interrupt': true,
        'notes': [
            { 'frequency': 523.25, 'delay': 0, 'duration': 0.26, 'gain': 0.44, 'wave': 'sine', 'attack': 0.01, 'release': 0.22 },
            { 'frequency': 1046.5, 'delay': 0, 'duration': 0.16, 'gain': 0.09, 'wave': 'triangle', 'attack': 0.01, 'release': 0.13 },
            { 'frequency': 659.25, 'delay': 0.105, 'duration': 0.28, 'gain': 0.48, 'wave': 'sine', 'attack': 0.01, 'release': 0.24 },
            { 'frequency': 1318.51, 'delay': 0.105, 'duration': 0.17, 'gain': 0.09, 'wave': 'triangle', 'attack': 0.01, 'release': 0.14 },
            { 'frequency': 783.99, 'delay': 0.21, 'duration': 0.32, 'gain': 0.5, 'wave': 'sine', 'attack': 0.01, 'release': 0.27 },
            { 'frequency': 1567.98, 'delay': 0.21, 'duration': 0.19, 'gain': 0.09, 'wave': 'triangle', 'attack': 0.01, 'release': 0.15 },
            { 'frequency': 1174.66, 'delay': 0.33, 'duration': 0.62, 'gain': 0.42, 'wave': 'sine', 'attack': 0.016, 'release': 0.54 },
            { 'frequency': 987.77, 'delay': 0.34, 'duration': 0.58, 'gain': 0.22, 'wave': 'sine', 'attack': 0.02, 'release': 0.5 },
            { 'frequency': 261.63, 'delay': 0.33, 'duration': 0.6, 'gain': 0.24, 'wave': 'sine', 'attack': 0.02, 'release': 0.52 },
        ],
    },
};

/** --- 共享 AudioContext 实例（延迟创建） --- */
let audioContext: AudioContext | null = null;

/** --- 全局主增益节点，用于实时跟随 sound.volume 变化 --- */
let masterGainNode: GainNode | null = null;

/** --- 当前正在发声的合成节点集合 --- */
const activeVoices = new Set<IActiveVoice>();

/** --- 各预设最近一次触发时间戳（毫秒），用于防高频连点爆音 --- */
const lastPresetPlayAt: Record<string, number> = {};

/** --- 是否已绑定首次用户手势解锁监听 --- */
let unlockBound = false;

/** --- 播放代次，用于取消挂起中的异步恢复播放 --- */
let playbackEpoch = 0;

// ================
// --- 公开 API ---
// ================

/**
 * --- 初始化音频手势解锁监听，由 ClickGo 启动器调用（幂等） ---
 * @returns 无返回值
 */
export function init(): void {
    if (unlockBound || typeof window === 'undefined' || typeof window.addEventListener !== 'function') {
        return;
    }
    unlockBound = true;
    window.addEventListener('pointerdown', handleGestureUnlock, { 'capture': true, 'passive': true });
    window.addEventListener('keydown', handleGestureUnlock, { 'capture': true, 'passive': true });
}

/**
 * --- 检测当前运行环境是否支持 Web Audio 合成发声 ---
 * @returns 支持返回 true，不支持返回 false
 */
export function isSupported(): boolean {
    return getAudioContextConstructor() !== null;
}

/**
 * --- 将音量值归一化到 0 - 1 区间；非有限数字回退为默认音量 ---
 * @param volume 待归一化音量
 * @returns 限制在 0 - 1 范围内的有效音量
 */
export function normalizeVolume(volume: unknown): number {
    if (typeof volume !== 'number' || !Number.isFinite(volume)) {
        return DEFAULT_VOLUME;
    }
    if (volume <= 0) {
        return 0;
    }
    if (volume >= 1) {
        return 1;
    }
    return Math.round(volume * 1000) / 1000;
}

/**
 * --- 读取当前生效的全局声音音量（0 表示静音关闭） ---
 * @returns 0 - 1 之间的音量值
 */
export function getVolume(): number {
    if (!lCore.config) {
        return DEFAULT_VOLUME;
    }
    return normalizeVolume(lCore.config['sound.volume']);
}

/**
 * --- 设置全局声音音量并写入 core.config['sound.volume']；设为 0 即静音并中止当前声音 ---
 * @param volume 目标音量（0 - 1）
 * @returns 归一化后的实际音量
 */
export function setVolume(volume: number): number {
    const normalized = normalizeVolume(volume);
    if (lCore.config) {
        lCore.config['sound.volume'] = normalized;
    }
    syncVolume(normalized);
    return normalized;
}

/**
 * --- 同步全局音量到当前主增益节点；音量为 0 时立即柔和中止全部发声 ---
 * @param volume 新的全局音量（0 - 1）
 * @returns 无返回值
 */
export function syncVolume(volume: number): void {
    const normalized = normalizeVolume(volume);
    if (normalized <= 0) {
        stop();
        return;
    }
    if (!audioContext || !masterGainNode) {
        return;
    }
    try {
        const now = audioContext.currentTime;
        masterGainNode.gain.cancelScheduledValues(now);
        masterGainNode.gain.setTargetAtTime(normalized * MASTER_HEADROOM, now, 0.015);
    }
    catch {
        return;
    }
}

/**
 * --- 播放框架内置声音预设 ---
 * @param preset 预设名：warning（系统级警告）、blocked（禁止操作）、brand（ClickGo 品牌音乐）
 * @param options 可选相对音量、滤波和打断配置
 * @returns 已受理并尝试播放返回 true；静音、冷却中、预设无效或环境不支持返回 false
 */
export function play(preset: TSoundPreset, options: ISoundPlayOptions = {}): boolean {
    const spec = PRESETS[preset];
    if (!spec) {
        return false;
    }
    const now = Date.now();
    const last = lastPresetPlayAt[preset] ?? 0;
    if (now - last < spec.cooldownMs) {
        return false;
    }
    lastPresetPlayAt[preset] = now;
    return playTone(spec.notes, {
        'volume': options.volume,
        'cutoff': options.cutoff ?? spec.cutoff,
        'interrupt': options.interrupt ?? spec.interrupt,
    });
}

/**
 * --- 播放自定义柔和音符或音符序列，受全局 sound.volume 约束 ---
 * @param notes 单个音符或音符数组
 * @param options 可选相对音量、低通截止频率与打断配置
 * @returns 已受理并尝试播放返回 true；静音、音符无效或环境不支持返回 false
 */
export function playTone(notes: ISoundNote | readonly ISoundNote[], options: ISoundPlayOptions = {}): boolean {
    const globalVolume = getVolume();
    if (globalVolume <= 0) {
        return false;
    }
    const noteScale = options.volume === undefined ? 1 : normalizeVolume(options.volume);
    if (noteScale <= 0) {
        return false;
    }
    const list = Array.isArray(notes) ? notes : [notes];
    const validNotes = list.filter(isValidNote);
    if (!validNotes.length) {
        return false;
    }
    const ctx = ensureContext();
    if (!ctx) {
        return false;
    }
    const cutoff = clampNumber(options.cutoff ?? DEFAULT_CUTOFF, 120, 12000);
    const interrupt = Boolean(options.interrupt);
    if (ctx.state === 'running') {
        schedulePlayback(ctx, validNotes, globalVolume, noteScale, cutoff, interrupt);
        return true;
    }
    // --- 挂起时尝试立即恢复，仅在本次交互内短时恢复成功才播放，避免过期积压 ---
    const requestTime = Date.now();
    const epoch = ++playbackEpoch;
    try {
        ctx.resume().then(() => {
            if (epoch !== playbackEpoch || Date.now() - requestTime > RESUME_EXPIRE_MS) {
                return;
            }
            const latestVolume = getVolume();
            if (latestVolume <= 0 || ctx.state !== 'running') {
                return;
            }
            schedulePlayback(ctx, validNotes, latestVolume, noteScale, cutoff, interrupt);
        }).catch(() => {});
    }
    catch {
        return false;
    }
    return true;
}

/**
 * --- 柔和中止当前全部正在播放的内置合成音，并使待恢复播放失效 ---
 * @returns 无返回值
 */
export function stop(): void {
    ++playbackEpoch;
    stopActiveVoices();
}

// ====================
// --- 内部辅助函数 ---
// ====================

/**
 * --- 获取当前环境的 AudioContext 构造函数 ---
 * @returns 构造函数，不支持时返回 null
 */
function getAudioContextConstructor(): (typeof AudioContext) | null {
    if (typeof window === 'undefined') {
        return null;
    }
    if (typeof window.AudioContext === 'function') {
        return window.AudioContext;
    }
    const webkitWin = window as unknown as IWebkitAudioWindow;
    return typeof webkitWin.webkitAudioContext === 'function' ? webkitWin.webkitAudioContext : null;
}

/**
 * --- 延迟创建或返回共享 AudioContext 与主增益节点 ---
 * @returns 可用的 AudioContext，创建失败返回 null
 */
function ensureContext(): AudioContext | null {
    if (audioContext && audioContext.state !== 'closed') {
        return audioContext;
    }
    const audioCtor = getAudioContextConstructor();
    if (!audioCtor) {
        return null;
    }
    try {
        const ctx = new audioCtor();
        const master = ctx.createGain();
        master.gain.setValueAtTime(getVolume() * MASTER_HEADROOM, ctx.currentTime);
        master.connect(ctx.destination);
        audioContext = ctx;
        masterGainNode = master;
        return ctx;
    }
    catch {
        return null;
    }
}

/**
 * --- 首次用户交互时解锁挂起的 AudioContext，并在运行后移除监听 ---
 * @returns 无返回值
 */
function handleGestureUnlock(): void {
    if (!audioContext || audioContext.state === 'closed') {
        return;
    }
    if (audioContext.state === 'running') {
        removeUnlockListeners();
        return;
    }
    try {
        audioContext.resume().then(() => {
            if (audioContext?.state === 'running') {
                removeUnlockListeners();
            }
        }).catch(() => {});
    }
    catch {
        return;
    }
}

/**
 * --- 移除全局用户交互解锁监听 ---
 * @returns 无返回值
 */
function removeUnlockListeners(): void {
    if (!unlockBound || typeof window === 'undefined' || typeof window.removeEventListener !== 'function') {
        return;
    }
    unlockBound = false;
    window.removeEventListener('pointerdown', handleGestureUnlock, true);
    window.removeEventListener('keydown', handleGestureUnlock, true);
}

/**
 * --- 校验单条音符定义是否具备有效频率与时长 ---
 * @param note 音符对象
 * @returns 有效返回 true
 */
function isValidNote(note: ISoundNote): boolean {
    if (!note || typeof note !== 'object') {
        return false;
    }
    if (typeof note.frequency !== 'number' || !Number.isFinite(note.frequency) || note.frequency < 20 || note.frequency > 20000) {
        return false;
    }
    if (typeof note.duration !== 'number' || !Number.isFinite(note.duration) || note.duration <= 0) {
        return false;
    }
    return true;
}

/**
 * --- 将数值限制在给定闭区间内 ---
 * @param value 原始数值
 * @param min 下界
 * @param max 上界
 * @returns 限制后的数值
 */
function clampNumber(value: number, min: number, max: number): number {
    if (!Number.isFinite(value)) {
        return min;
    }
    if (value < min) {
        return min;
    }
    if (value > max) {
        return max;
    }
    return value;
}

/**
 * --- 在已运行的 AudioContext 上调度一组音符的柔和包络与低通滤波 ---
 * @param ctx 音频上下文
 * @param notes 已校验音符数组
 * @param globalVolume 当前全局音量（0 - 1）
 * @param noteScale 本次播放相对音量倍率（0 - 1）
 * @param cutoff 低通截止频率（Hz）
 * @param interrupt 是否先中止当前活动音符
 * @returns 无返回值
 */
function schedulePlayback(
    ctx: AudioContext,
    notes: readonly ISoundNote[],
    globalVolume: number,
    noteScale: number,
    cutoff: number,
    interrupt: boolean
): void {
    if (!masterGainNode) {
        return;
    }
    if (interrupt) {
        stopActiveVoices();
    }
    const baseTime = ctx.currentTime + 0.005;
    try {
        masterGainNode.gain.setValueAtTime(globalVolume * MASTER_HEADROOM, ctx.currentTime);
    }
    catch {
        // --- 保持已有增益 ---
    }

    for (const note of notes) {
        try {
            const delay = Math.max(0, note.delay ?? 0);
            const duration = clampNumber(note.duration, 0.02, 5);
            const startTime = baseTime + delay;
            const endTime = startTime + duration;
            const attack = clampNumber(note.attack ?? 0.012, 0.003, duration * 0.45);
            const defaultRelease = Math.max(0.03, duration - attack);
            const release = clampNumber(note.release ?? defaultRelease, 0.01, duration - attack + 0.001);
            const attackEnd = startTime + attack;
            const releaseStart = Math.max(attackEnd, endTime - release);
            const peak = Math.max(MIN_GAIN, clampNumber(note.gain ?? 0.5, 0, 1) * noteScale);

            const oscillator = ctx.createOscillator();
            const filter = ctx.createBiquadFilter();
            const gain = ctx.createGain();

            oscillator.type = note.wave ?? 'sine';
            oscillator.frequency.setValueAtTime(note.frequency, startTime);
            if (typeof note.frequencyEnd === 'number' && Number.isFinite(note.frequencyEnd) && note.frequencyEnd >= 20 && note.frequencyEnd <= 20000) {
                oscillator.frequency.exponentialRampToValueAtTime(note.frequencyEnd, endTime);
            }

            filter.type = 'lowpass';
            filter.frequency.setValueAtTime(cutoff, startTime);
            filter.Q.setValueAtTime(0.7, startTime);

            gain.gain.setValueAtTime(MIN_GAIN, startTime);
            gain.gain.linearRampToValueAtTime(peak, attackEnd);
            if (releaseStart > attackEnd) {
                gain.gain.setValueAtTime(peak, releaseStart);
            }
            gain.gain.exponentialRampToValueAtTime(MIN_GAIN, endTime);

            oscillator.connect(filter);
            filter.connect(gain);
            gain.connect(masterGainNode);

            const voice: IActiveVoice = {
                'oscillator': oscillator,
                'gain': gain,
                'filter': filter,
            };
            activeVoices.add(voice);
            oscillator.onended = (): void => {
                activeVoices.delete(voice);
                try {
                    oscillator.disconnect();
                    filter.disconnect();
                    gain.disconnect();
                }
                catch {
                    return;
                }
            };

            oscillator.start(startTime);
            oscillator.stop(endTime + 0.02);
        }
        catch {
            continue;
        }
    }
}

/**
 * --- 柔和衰减并停止所有正在发声的节点，避免突然截断产生咔嗒爆音 ---
 * @returns 无返回值
 */
function stopActiveVoices(): void {
    if (!activeVoices.size) {
        return;
    }
    const now = audioContext?.currentTime ?? 0;
    const voices = [...activeVoices];
    activeVoices.clear();
    for (const voice of voices) {
        try {
            voice.gain.gain.cancelScheduledValues(now);
            voice.gain.gain.setValueAtTime(Math.max(MIN_GAIN, voice.gain.gain.value), now);
            voice.gain.gain.linearRampToValueAtTime(MIN_GAIN, now + 0.015);
            voice.oscillator.stop(now + 0.02);
        }
        catch {
            try {
                voice.oscillator.disconnect();
                voice.filter.disconnect();
                voice.gain.disconnect();
            }
            catch {
                continue;
            }
        }
    }
}
