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
export type TSoundPreset = 'warning' | 'blocked' | 'bubble' | 'brand';

/** --- Web Audio 波形类型 --- */
export type TSoundWave = 'sine' | 'triangle' | 'square' | 'sawtooth';

/** --- 音高表达：可直接传频率（Hz）或标准音名（如 C5、F#4、Bb4） --- */
export type TSoundPitch = number | string;

/** --- 单个合成音符或和弦配置 --- */
export interface ISoundNote {
    /** --- 起始音高：单个频率/音名，或数组（同时发声组成和弦并自动做多声部增益均衡） --- */
    'frequency': TSoundPitch | readonly TSoundPitch[];
    /** --- 可选结束音高，用于平滑滑音（数组时按声部下标一一对应） --- */
    'frequencyEnd'?: TSoundPitch | readonly TSoundPitch[];
    /** --- 相对本次播放起点的延迟（秒），默认 0 --- */
    'delay'?: number;
    /** --- 持续时间（秒，须大于 0） --- */
    'duration': number;
    /** --- 单音或整组和弦的相对增益（0 - 1），默认 0.5 --- */
    'gain'?: number;
    /** --- 波形类型，默认 sine --- */
    'wave'?: TSoundWave;
    /** --- 淡入时长（秒），默认 0.012 --- */
    'attack'?: number;
    /** --- 淡出时长（秒），未指定时按 duration 自动柔化 --- */
    'release'?: number;
    /** --- 和弦各声部依次错开的扫弦/琶音间隔（秒），0 为齐奏，建议 0.015 - 0.05 营造柔和类和弦感 --- */
    'strum'?: number;
    /** --- 和弦声部间的微失谐范围（音分，0 - 25），轻微展宽声场与温暖度 --- */
    'detune'?: number;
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

/** --- 和弦快捷播放选项 --- */
export interface ISoundChordOptions extends ISoundPlayOptions {
    /** --- 和弦持续时间（秒），默认 0.55 --- */
    'duration'?: number;
    /** --- 各音依次错开的扫弦间隔（秒），0 为齐奏和弦，建议 0.015 - 0.05 营造类和弦感，默认 0 --- */
    'strum'?: number;
    /** --- 波形类型，默认 sine --- */
    'wave'?: TSoundWave;
    /** --- 整体相对增益（0 - 1），内部会按声部数自动均衡防削波，默认 0.65 --- */
    'gain'?: number;
    /** --- 淡入时长（秒），默认 0.015 --- */
    'attack'?: number;
    /** --- 淡出时长（秒），未指定时按 duration 自动柔化 --- */
    'release'?: number;
    /** --- 声部间微失谐幅度（音分，0 - 25），默认 4 --- */
    'detune'?: number;
}

/** --- 可绑定到全局音量的媒体目标（兼容 HTMLAudioElement、HTMLVideoElement 及 refs 媒体元素） --- */
export interface ISoundMediaTarget {
    /** --- 媒体元素的实际输出音量（0 - 1） --- */
    'volume': number;
}

/** --- 已绑定到全局音量的媒体元素控制句柄 --- */
export interface ISoundMediaBinding {
    /** --- 更新该媒体自身的相对音量（0 - 1），并按全局 sound.volume 重算实际输出音量 --- */
    'setVolume': (volume: number) => number;
    /** --- 读取该媒体当前记录的相对音量（0 - 1） --- */
    'getVolume': () => number;
    /** --- 解除与全局音量的绑定并释放引用 --- */
    'unbind': () => void;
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

/** --- 展开后的单声部调度项 --- */
interface IResolvedVoice {
    'frequency': number;
    'frequencyEnd'?: number;
    'delay': number;
    'duration': number;
    'gain': number;
    'wave': TSoundWave;
    'attack': number;
    'release': number;
    'detune': number;
}

/** --- 活动发声记录，用于统一停止和释放节点 --- */
interface IActiveVoice {
    'oscillator': OscillatorNode;
    'gain': GainNode;
    'filter': BiquadFilterNode;
    'startTime': number;
}

/** --- 已绑定到全局音量的媒体元素记录 --- */
interface IMediaBindingRecord {
    'media': ISoundMediaTarget;
    'localVolume': number;
}

// ====================
// --- 内部常量状态 ---
// ====================

/** --- 全局声音默认音量 --- */
export const DEFAULT_VOLUME = 1;

/** --- 柔和输出总衰减系数，避免满音量时刺耳或削波 --- */
const MASTER_HEADROOM = 0.42;

/** --- 默认低通滤波截止频率（Hz） --- */
const DEFAULT_CUTOFF = 2400;

/** --- 指数包络最小非零增益 --- */
const MIN_GAIN = 0.0001;

/** --- 暂停上下文恢复超时阈值（毫秒），超时说明被自动播放策略拦下，不补播过期声音 --- */
const RESUME_EXPIRE_MS = 150;

/** --- 十二平均律音名到半音偏移表（以 C 为 0） --- */
const NOTE_SEMITONES: Record<string, number> = {
    'C': 0,
    'D': 2,
    'E': 4,
    'F': 5,
    'G': 7,
    'A': 9,
    'B': 11,
};

/** --- 标准音名匹配正则（如 C5、F#4、Bb3） --- */
const NOTE_NAME_REGEX = /^([A-Ga-g])([#b]?)(-?\d)$/;

/** --- 内置预设音色表 --- */
const PRESETS: Record<TSoundPreset, ISoundPresetSpec> = {
    // --- 温和清晰的双音下降提示（G5 -> E5），带低八度柔润三角波衬底 ---
    'warning': {
        'cutoff': 2400,
        'cooldownMs': 80,
        'interrupt': true,
        'notes': [
            { 'frequency': 'G5', 'delay': 0, 'duration': 0.2, 'gain': 0.56, 'wave': 'sine', 'attack': 0.01, 'release': 0.16 },
            { 'frequency': 'G4', 'delay': 0, 'duration': 0.18, 'gain': 0.16, 'wave': 'triangle', 'attack': 0.012, 'release': 0.14 },
            { 'frequency': 'E5', 'delay': 0.12, 'duration': 0.34, 'gain': 0.6, 'wave': 'sine', 'attack': 0.012, 'release': 0.28 },
            { 'frequency': 'E4', 'delay': 0.12, 'duration': 0.28, 'gain': 0.15, 'wave': 'triangle', 'attack': 0.014, 'release': 0.22 },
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
    // --- 轻盈圆润的气泡音（模拟水泡上扬共振滑音 + 微弱晶莹高音点缀，不打断背景音） ---
    'bubble': {
        'cutoff': 2600,
        'cooldownMs': 70,
        'interrupt': false,
        'notes': [
            { 'frequency': 410, 'frequencyEnd': 880, 'delay': 0, 'duration': 0.095, 'gain': 0.56, 'wave': 'sine', 'attack': 0.006, 'release': 0.075 },
            { 'frequency': 980, 'frequencyEnd': 1360, 'delay': 0.022, 'duration': 0.065, 'gain': 0.16, 'wave': 'sine', 'attack': 0.005, 'release': 0.055 },
        ],
    },
    // --- ClickGo 品牌音乐（约 6 秒，D 大调 Bm7 -> Gmaj9 -> A9sus4 -> Dmaj9 柔和电钢和弦 + 轻快科技感旋律） ---
    'brand': {
        'cutoff': 2800,
        'cooldownMs': 150,
        'interrupt': true,
        'notes': [
            // --- 第一乐句：Bm7 和弦铺底 + 轻盈切分起句 ---
            { 'frequency': ['B2', 'F#3', 'A3', 'D4'], 'delay': 0, 'duration': 1.48, 'gain': 0.42, 'wave': 'sine', 'attack': 0.03, 'release': 1.1, 'strum': 0.028, 'detune': 5 },
            { 'frequency': 'F#5', 'delay': 0.14, 'duration': 0.42, 'gain': 0.38, 'wave': 'sine', 'attack': 0.012, 'release': 0.34 },
            { 'frequency': 'F#6', 'delay': 0.14, 'duration': 0.16, 'gain': 0.07, 'wave': 'triangle', 'attack': 0.01, 'release': 0.13 },
            { 'frequency': 'E5', 'delay': 0.5, 'duration': 0.24, 'gain': 0.34, 'wave': 'sine', 'attack': 0.01, 'release': 0.19 },
            { 'frequency': 'D5', 'delay': 0.7, 'duration': 0.3, 'gain': 0.36, 'wave': 'sine', 'attack': 0.01, 'release': 0.24 },
            { 'frequency': 'A4', 'delay': 0.98, 'duration': 0.44, 'gain': 0.34, 'wave': 'sine', 'attack': 0.012, 'release': 0.36 },
            // --- 展开过渡：Gmaj9 舒展和弦 + 上行舒展高音 ---
            { 'frequency': ['G2', 'D3', 'F#3', 'A3', 'B3'], 'delay': 1.38, 'duration': 1.38, 'gain': 0.46, 'wave': 'sine', 'attack': 0.032, 'release': 1.05, 'strum': 0.028, 'detune': 5 },
            { 'frequency': 'B4', 'delay': 1.54, 'duration': 0.26, 'gain': 0.34, 'wave': 'sine', 'attack': 0.01, 'release': 0.2 },
            { 'frequency': 'D5', 'delay': 1.76, 'duration': 0.26, 'gain': 0.37, 'wave': 'sine', 'attack': 0.01, 'release': 0.2 },
            { 'frequency': 'F#5', 'delay': 1.98, 'duration': 0.68, 'gain': 0.42, 'wave': 'sine', 'attack': 0.014, 'release': 0.56 },
            { 'frequency': ['A5', 'D6'], 'delay': 2.02, 'duration': 0.56, 'gain': 0.14, 'wave': 'triangle', 'attack': 0.018, 'release': 0.48, 'strum': 0.02, 'detune': 4 },
            // --- 扬升回应：A9sus4 悬浮感 + 跃升亮点 ---
            { 'frequency': ['A2', 'E3', 'G3', 'B3', 'D4'], 'delay': 2.64, 'duration': 1.24, 'gain': 0.46, 'wave': 'sine', 'attack': 0.03, 'release': 0.95, 'strum': 0.025, 'detune': 4 },
            { 'frequency': 'E5', 'delay': 2.78, 'duration': 0.24, 'gain': 0.36, 'wave': 'sine', 'attack': 0.01, 'release': 0.19 },
            { 'frequency': 'F#5', 'delay': 2.98, 'duration': 0.24, 'gain': 0.38, 'wave': 'sine', 'attack': 0.01, 'release': 0.19 },
            { 'frequency': 'A5', 'delay': 3.18, 'duration': 0.48, 'gain': 0.42, 'wave': 'sine', 'attack': 0.012, 'release': 0.4 },
            { 'frequency': 'A6', 'delay': 3.18, 'duration': 0.18, 'gain': 0.06, 'wave': 'triangle', 'attack': 0.01, 'release': 0.14 },
            { 'frequency': 'G5', 'delay': 3.56, 'duration': 0.24, 'gain': 0.34, 'wave': 'sine', 'attack': 0.01, 'release': 0.19 },
            // --- 温暖落幕：Dmaj9 丰满主和弦 + 晶莹尾韵 ---
            { 'frequency': ['D3', 'A3', 'C#4', 'E4', 'F#4'], 'delay': 3.78, 'duration': 2.3, 'gain': 0.52, 'wave': 'sine', 'attack': 0.035, 'release': 1.9, 'strum': 0.035, 'detune': 6 },
            { 'frequency': 'F#5', 'delay': 3.82, 'duration': 0.44, 'gain': 0.4, 'wave': 'sine', 'attack': 0.014, 'release': 0.36 },
            { 'frequency': 'E5', 'delay': 4.2, 'duration': 0.36, 'gain': 0.35, 'wave': 'sine', 'attack': 0.012, 'release': 0.29 },
            { 'frequency': ['D5', 'A5', 'F#6'], 'delay': 4.52, 'duration': 1.56, 'gain': 0.44, 'wave': 'sine', 'attack': 0.02, 'release': 1.38, 'strum': 0.045, 'detune': 5 },
        ],
    },
};

/** --- 共享 AudioContext 实例（延迟创建） --- */
let audioContext: AudioContext | null = null;

/** --- 全局主增益节点，用于实时跟随 sound.volume 变化 --- */
let masterGainNode: GainNode | null = null;

/** --- 当前正在发声的合成节点集合 --- */
const activeVoices = new Set<IActiveVoice>();

/** --- 已绑定到全局音量的媒体元素映射 --- */
const boundMedias = new Map<ISoundMediaTarget, IMediaBindingRecord>();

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
 * --- 将频率（Hz）或标准音名（如 C5、F#4、Bb4）解析为有效频率 ---
 * @param pitch 频率数值或标准音名
 * @returns 20 - 20000 Hz 范围内的频率值；无效返回 null
 */
export function noteToFrequency(pitch: TSoundPitch): number | null {
    if (typeof pitch === 'number') {
        if (!Number.isFinite(pitch) || pitch < 20 || pitch > 20000) {
            return null;
        }
        return pitch;
    }
    if (typeof pitch !== 'string') {
        return null;
    }
    const match = NOTE_NAME_REGEX.exec(pitch.trim());
    if (!match) {
        return null;
    }
    const base = NOTE_SEMITONES[match[1].toUpperCase()];
    if (base === undefined) {
        return null;
    }
    const accidental = match[2] === '#' ? 1 : (match[2] === 'b' ? -1 : 0);
    const octave = parseInt(match[3], 10);
    const midi = (octave + 1) * 12 + base + accidental;
    const hz = 440 * Math.pow(2, (midi - 69) / 12);
    if (!Number.isFinite(hz) || hz < 20 || hz > 20000) {
        return null;
    }
    return Math.round(hz * 100) / 100;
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
 * --- 设置全局声音音量并写入 core.config['sound.volume']；设为 0 仅将主增益静音，不中止当前正在播放的声音 ---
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
 * --- 同步全局音量到当前主增益节点及已绑定媒体元素；音量为 0 时平滑降至静音而不中止当前发声 ---
 * @param volume 新的全局音量（0 - 1）
 * @returns 无返回值
 */
export function syncVolume(volume: number): void {
    const normalized = normalizeVolume(volume);
    for (const record of boundMedias.values()) {
        applyMediaVolume(record, normalized);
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
 * --- 将原生音频/视频元素绑定到全局 sound.volume，按“媒体相对音量 × 全局音量”自动同步 ---
 * 同一媒体元素重复绑定时会以最新绑定为准，旧句柄自动失效；组件卸载时请调用返回句柄的 unbind 释放引用。
 * @param media 目标媒体元素（如 audio、video 或 this.refs 媒体节点，须支持 volume 属性）
 * @param volume 该媒体自身的相对音量（0 - 1），默认 1
 * @returns 用于更新相对音量或解除绑定的控制句柄
 */
export function bindMedia(media: ISoundMediaTarget, volume: number = DEFAULT_VOLUME): ISoundMediaBinding {
    const record: IMediaBindingRecord = {
        'media': media,
        'localVolume': normalizeVolume(volume),
    };
    boundMedias.set(media, record);
    applyMediaVolume(record, getVolume());
    return {
        setVolume: (nextVolume: number): number => {
            if (boundMedias.get(media) !== record) {
                return record.localVolume;
            }
            record.localVolume = normalizeVolume(nextVolume);
            applyMediaVolume(record, getVolume());
            return record.localVolume;
        },
        getVolume: (): number => {
            return record.localVolume;
        },
        unbind: (): void => {
            if (boundMedias.get(media) === record) {
                boundMedias.delete(media);
            }
        },
    };
}

/**
 * --- 播放框架内置声音预设 ---
 * @param preset 预设名：warning（系统级警告）、blocked（禁止操作）、bubble（气泡提示）、brand（ClickGo 品牌音乐）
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
 * --- 快捷播放和弦或柔和扫弦类和弦，自动按声部数量均衡增益防削波 ---
 * @param pitches 和弦音高数组（支持 Hz 数值或标准音名，如 ['C5', 'E5', 'G5', 'B5']）
 * @param options 可选时长、扫弦间隔 strum、波形、微失谐与音量选项
 * @returns 已受理并尝试播放返回 true；静音、音高无效或环境不支持返回 false
 */
export function playChord(pitches: readonly TSoundPitch[], options: ISoundChordOptions = {}): boolean {
    if (!Array.isArray(pitches) || !pitches.length) {
        return false;
    }
    return playTone({
        'frequency': pitches,
        'duration': options.duration ?? 0.55,
        'gain': options.gain ?? 0.65,
        'wave': options.wave ?? 'sine',
        'attack': options.attack ?? 0.015,
        'release': options.release,
        'strum': options.strum ?? 0,
        'detune': options.detune ?? 4,
    }, {
        'volume': options.volume,
        'cutoff': options.cutoff ?? 2800,
        'interrupt': options.interrupt,
    });
}

/**
 * --- 播放自定义柔和音符、和弦或音符序列，受全局 sound.volume 约束 ---
 * @param notes 单个音符/和弦对象或其数组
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
    const voices = resolveVoices(list);
    if (!voices.length) {
        return false;
    }
    const ctx = ensureContext();
    if (!ctx) {
        return false;
    }
    const cutoff = clampNumber(options.cutoff ?? DEFAULT_CUTOFF, 120, 12000);
    const interrupt = Boolean(options.interrupt);
    if (ctx.state === 'running') {
        schedulePlayback(ctx, voices, globalVolume, noteScale, cutoff, interrupt);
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
            schedulePlayback(ctx, voices, latestVolume, noteScale, cutoff, interrupt);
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
 * --- 按相对音量与全局音量的乘积更新绑定媒体元素的实际输出音量 ---
 * @param record 媒体绑定记录
 * @param globalVolume 当前全局音量（0 - 1）
 * @returns 无返回值
 */
function applyMediaVolume(record: IMediaBindingRecord, globalVolume: number): void {
    try {
        record.media.volume = normalizeVolume(record.localVolume * globalVolume);
    }
    catch {
        return;
    }
}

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
 * --- 将音符或和弦定义展开为可调度的单声部列表，多声部自动按平方根均衡增益 ---
 * @param notes 音符或和弦数组
 * @returns 已校验并规范化的声部数组
 */
function resolveVoices(notes: readonly ISoundNote[]): IResolvedVoice[] {
    const result: IResolvedVoice[] = [];
    for (const note of notes) {
        if (!note || typeof note !== 'object') {
            continue;
        }
        if (typeof note.duration !== 'number' || !Number.isFinite(note.duration) || note.duration <= 0) {
            continue;
        }
        const rawPitches = Array.isArray(note.frequency) ? note.frequency : [note.frequency];
        const rawEnds = note.frequencyEnd === undefined
            ? []
            : (Array.isArray(note.frequencyEnd) ? note.frequencyEnd : [note.frequencyEnd]);
        const validPairs: Array<{ 'start': number; 'end'?: number; }> = [];
        for (let i = 0; i < rawPitches.length; ++i) {
            const startHz = noteToFrequency(rawPitches[i]);
            if (startHz === null) {
                continue;
            }
            const endRaw = rawEnds.length > 1 ? rawEnds[i] : rawEnds[0];
            const endHz = endRaw !== undefined ? noteToFrequency(endRaw) : null;
            validPairs.push({
                'start': startHz,
                'end': endHz ?? undefined,
            });
        }
        if (!validPairs.length) {
            continue;
        }
        const count = validPairs.length;
        const duration = clampNumber(note.duration, 0.02, 5);
        const attack = clampNumber(note.attack ?? 0.012, 0.003, duration * 0.45);
        const defaultRelease = Math.max(0.03, duration - attack);
        const release = clampNumber(note.release ?? defaultRelease, 0.01, duration - attack + 0.001);
        const baseDelay = Math.max(0, note.delay ?? 0);
        const strum = clampNumber(note.strum ?? 0, 0, 0.5);
        const detuneRange = clampNumber(note.detune ?? 0, 0, 25);
        // --- 多声部和弦按平方根衰减单声部增益，避免叠加响度突增或削波 ---
        const perVoiceGain = clampNumber(note.gain ?? 0.5, 0, 1) / Math.sqrt(count);
        const wave = note.wave ?? 'sine';

        for (let i = 0; i < count; ++i) {
            const detune = count > 1 && detuneRange > 0
                ? ((i / (count - 1)) * 2 - 1) * detuneRange
                : 0;
            result.push({
                'frequency': validPairs[i].start,
                'frequencyEnd': validPairs[i].end,
                'delay': baseDelay + strum * i,
                'duration': duration,
                'gain': perVoiceGain,
                'wave': wave,
                'attack': attack,
                'release': release,
                'detune': detune,
            });
        }
    }
    return result;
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
 * --- 在已运行的 AudioContext 上调度一组声部的柔和包络与低通滤波 ---
 * @param ctx 音频上下文
 * @param voices 已展开声部数组
 * @param globalVolume 当前全局音量（0 - 1）
 * @param noteScale 本次播放相对音量倍率（0 - 1）
 * @param cutoff 低通截止频率（Hz）
 * @param interrupt 是否先中止当前活动音符
 * @returns 无返回值
 */
function schedulePlayback(
    ctx: AudioContext,
    voices: readonly IResolvedVoice[],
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

    for (const item of voices) {
        try {
            const startTime = baseTime + item.delay;
            const endTime = startTime + item.duration;
            const attackEnd = startTime + item.attack;
            const releaseStart = Math.max(attackEnd, endTime - item.release);
            const peak = Math.max(MIN_GAIN, item.gain * noteScale);

            const oscillator = ctx.createOscillator();
            const filter = ctx.createBiquadFilter();
            const gain = ctx.createGain();

            oscillator.type = item.wave;
            oscillator.frequency.setValueAtTime(item.frequency, startTime);
            if (item.detune !== 0 && oscillator.detune) {
                oscillator.detune.setValueAtTime(item.detune, startTime);
            }
            if (item.frequencyEnd !== undefined) {
                oscillator.frequency.exponentialRampToValueAtTime(item.frequencyEnd, endTime);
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
                'startTime': startTime,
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
            if (voice.startTime > now) {
                // --- 尚未起播的未来声部直接断开并取消，兼容各内核避免提前 stop 异常 ---
                voice.oscillator.disconnect();
                voice.filter.disconnect();
                voice.gain.disconnect();
                voice.oscillator.stop(voice.startTime);
                continue;
            }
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
