import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import { JSDOM } from 'jsdom';
import ts from 'typescript';

function compileCommonJS(source) {
    return ts.transpileModule(source, {
        compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
    }).outputText;
}

function createAudioHarness(initialState = 'running') {
    const oscillators = [];
    const filters = [];
    const gains = [];
    const contexts = [];
    let resumeHandler = (ctx) => {
        ctx.state = 'running';
        return Promise.resolve();
    };

    class FakeAudioParam {
        constructor(initial = 0) {
            this.value = initial;
            this.calls = [];
        }
        setValueAtTime(value, time) {
            this.value = value;
            this.calls.push(['setValueAtTime', value, time]);
        }
        linearRampToValueAtTime(value, time) {
            this.value = value;
            this.calls.push(['linearRampToValueAtTime', value, time]);
        }
        exponentialRampToValueAtTime(value, time) {
            assert.ok(value > 0, 'exponentialRampToValueAtTime requires positive target');
            this.value = value;
            this.calls.push(['exponentialRampToValueAtTime', value, time]);
        }
        setTargetAtTime(value, time, constant) {
            this.value = value;
            this.calls.push(['setTargetAtTime', value, time, constant]);
        }
        cancelScheduledValues(time) {
            this.calls.push(['cancelScheduledValues', time]);
        }
    }

    class FakeAudioContext {
        constructor() {
            this.state = initialState;
            this.currentTime = 1;
            this.destination = { kind: 'destination' };
            this.resumeCalls = 0;
            contexts.push(this);
        }
        createGain() {
            const node = {
                gain: new FakeAudioParam(1),
                connected: [],
                disconnected: false,
                connect(target) {
                    this.connected.push(target);
                },
                disconnect() {
                    this.disconnected = true;
                },
            };
            gains.push(node);
            return node;
        }
        createBiquadFilter() {
            const node = {
                type: 'lowpass',
                frequency: new FakeAudioParam(2000),
                Q: new FakeAudioParam(1),
                connected: [],
                disconnected: false,
                connect(target) {
                    this.connected.push(target);
                },
                disconnect() {
                    this.disconnected = true;
                },
            };
            filters.push(node);
            return node;
        }
        createOscillator() {
            const node = {
                type: 'sine',
                frequency: new FakeAudioParam(440),
                detune: new FakeAudioParam(0),
                startedAt: null,
                stoppedAt: null,
                disconnected: false,
                onended: null,
                connect() {},
                disconnect() {
                    this.disconnected = true;
                },
                start(time) {
                    this.startedAt = time;
                },
                stop(time) {
                    this.stoppedAt = time;
                },
            };
            oscillators.push(node);
            return node;
        }
        resume() {
            ++this.resumeCalls;
            return resumeHandler(this);
        }
    }

    return {
        FakeAudioContext,
        oscillators,
        filters,
        gains,
        contexts,
        setResumeHandler(fn) {
            resumeHandler = fn;
        },
    };
}

const soundSource = await readFile(new URL('../../lib/sound.ts', import.meta.url), 'utf8');
const soundCompiled = compileCommonJS(soundSource);

function loadSound({ audioCtor, webkitAudioCtor, config, nowRef } = {}) {
    const listeners = new Map();
    const win = {
        addEventListener(type, fn) {
            listeners.set(type, fn);
        },
        removeEventListener(type, fn) {
            if (listeners.get(type) === fn) {
                listeners.delete(type);
            }
        },
    };
    if (audioCtor) {
        win.AudioContext = audioCtor;
    }
    if (webkitAudioCtor) {
        win.webkitAudioContext = webkitAudioCtor;
    }
    const core = { config: config ?? { 'sound.volume': 1 } };
    const exports = {};
    const FakeDate = {
        now() {
            return nowRef ? nowRef.value : Date.now();
        },
    };
    vm.runInNewContext(soundCompiled, {
        exports,
        require: (name) => {
            assert.equal(name, './core');
            return core;
        },
        window: win,
        Date: FakeDate,
    });
    return { sound: exports, core, listeners };
}

// --- 1. 环境检测与音量归一化 ---
{
    const { sound: unsupported } = loadSound();
    assert.equal(unsupported.isSupported(), false);
    assert.equal(unsupported.play('brand'), false);
    assert.equal(unsupported.normalizeVolume(-0.5), 0);
    assert.equal(unsupported.normalizeVolume(1.5), 1);
    assert.equal(unsupported.normalizeVolume(Number.NaN), 1);
    assert.equal(unsupported.normalizeVolume(0.35), 0.35);
    assert.equal(unsupported.DEFAULT_VOLUME, 1);

    // --- 音名解析 ---
    assert.equal(unsupported.noteToFrequency('A4'), 440);
    assert.equal(unsupported.noteToFrequency('C5'), 523.25);
    assert.equal(unsupported.noteToFrequency('F#4'), 369.99);
    assert.equal(unsupported.noteToFrequency('Bb4'), 466.16);
    assert.equal(unsupported.noteToFrequency(440), 440);
    assert.equal(unsupported.noteToFrequency('invalid'), null);
    assert.equal(unsupported.noteToFrequency(10), null);

    const webkitHarness = createAudioHarness();
    const { sound: webkitSound } = loadSound({ webkitAudioCtor: webkitHarness.FakeAudioContext });
    assert.equal(webkitSound.isSupported(), true);
}

// --- 2. 预设播放、冷却、音量静音与中途停止 ---
{
    const harness = createAudioHarness('running');
    const nowRef = { value: 1000 };
    const { sound, core } = loadSound({ audioCtor: harness.FakeAudioContext, nowRef });

    assert.equal(sound.getVolume(), 1);
    assert.equal(sound.play('warning'), true);
    assert.equal(harness.oscillators.length, 4, 'warning preset should schedule 4 soft harmonic voices');
    assert.equal(harness.filters[0].type, 'lowpass');
    assert.equal(harness.filters[0].frequency.value, 2400);

    // --- 冷却窗口内重复播放会被跳过 ---
    nowRef.value += 20;
    assert.equal(sound.play('warning'), false);
    assert.equal(harness.oscillators.length, 4);

    // --- 播放 blocked 会柔和打断前序声音并带低通和滑音 ---
    nowRef.value += 200;
    assert.equal(sound.play('blocked'), true);
    assert.equal(harness.oscillators.length, 6);
    const blockedOsc = harness.oscillators[4];
    assert.ok(blockedOsc.frequency.calls.some(call => call[0] === 'exponentialRampToValueAtTime'));
    assert.equal(harness.filters[4].frequency.value, 880);

    // --- 播放气泡音（向上滑音，不打断前序声音） ---
    nowRef.value += 200;
    const prevStoppedAt = blockedOsc.stoppedAt;
    assert.equal(sound.play('bubble'), true);
    assert.equal(harness.oscillators.length, 8);
    const bubbleOsc = harness.oscillators[6];
    const bubbleStartHz = bubbleOsc.frequency.calls[0][1];
    const bubbleEndHz = bubbleOsc.frequency.calls[1][1];
    assert.ok(bubbleEndHz > bubbleStartHz, 'bubble preset should sweep frequency upward');
    assert.equal(blockedOsc.stoppedAt, prevStoppedAt, 'bubble preset should not interrupt ongoing audio');

    // --- 品牌音乐预设（带和弦进行，总时长大于 5 秒） ---
    nowRef.value += 300;
    const beforeBrand = harness.oscillators.length;
    assert.equal(sound.play('brand'), true);
    const brandVoices = harness.oscillators.slice(beforeBrand);
    assert.ok(brandVoices.length >= 25, 'brand preset should layer chord voicings and melody');
    const brandStart = Math.min(...brandVoices.map(v => v.startedAt));
    const brandEnd = Math.max(...brandVoices.map(v => v.stoppedAt));
    assert.ok(brandEnd - brandStart > 5, 'brand jingle should span more than 5 seconds');

    // --- 播放中途设为 0（静音）：仅平滑拉低主增益，不中止当前声部与后续已调度乐句 ---
    const masterGain = harness.gains[0];
    const alreadyStarted = brandVoices[0];
    const futureVoice = brandVoices[brandVoices.length - 1];
    const alreadyStartedStopBeforeMute = alreadyStarted.stoppedAt;
    const futureVoiceStopBeforeMute = futureVoice.stoppedAt;
    harness.contexts[0].currentTime = 2;
    assert.equal(sound.setVolume(0), 0);
    assert.equal(core.config['sound.volume'], 0);
    assert.equal(masterGain.gain.value, 0, 'master gain should mute to 0');
    assert.deepEqual(masterGain.gain.calls.at(-1), ['setTargetAtTime', 0, 2, 0.015]);
    assert.equal(alreadyStarted.stoppedAt, alreadyStartedStopBeforeMute, 'already-playing voice keeps playing while muted');
    assert.equal(futureVoice.disconnected, false, 'future scheduled voice stays connected while muted');
    assert.equal(futureVoice.stoppedAt, futureVoiceStopBeforeMute);
    nowRef.value += 500;
    const countAfterBrand = harness.oscillators.length;
    assert.equal(sound.play('brand'), false);
    assert.equal(harness.oscillators.length, countAfterBrand);

    // --- 恢复音量：主增益平滑回升，原有声部仍未中断；显式调用 stop() 才会淡出并取消未来声部 ---
    harness.contexts[0].currentTime = 2.5;
    assert.equal(sound.setVolume(0.6), 0.6);
    assert.ok(Math.abs(masterGain.gain.value - 0.6 * 0.42) < 1e-6, 'master gain should smoothly restore');
    assert.equal(alreadyStarted.stoppedAt, alreadyStartedStopBeforeMute);
    assert.equal(futureVoice.disconnected, false);

    harness.contexts[0].currentTime = 3;
    sound.stop();
    assert.equal(alreadyStarted.stoppedAt, 3.02, 'stop() fades out already-playing voice smoothly');
    assert.equal(futureVoice.disconnected, true, 'stop() disconnects future scheduled voice immediately');
    assert.equal(futureVoice.stoppedAt, futureVoice.startedAt);

    // --- 测试自定义音符、和弦与非法音符过滤 ---
    assert.equal(sound.playTone({ frequency: 5, duration: 0.1 }), false, 'out-of-range frequency rejected');
    assert.equal(sound.playTone({ frequency: 440, duration: 0 }), false, 'zero duration rejected');
    assert.equal(sound.playTone({ frequency: 440, duration: 0.1 }, { volume: 0 }), false, 'zero local volume skipped');
    const singleIdx = harness.oscillators.length;
    assert.equal(sound.playTone({ frequency: 440, duration: 0.2 }), true);
    assert.equal(harness.oscillators.length, singleIdx + 1);

    // --- 齐奏和弦与扫弦类和弦（含多声部增益均衡与微失谐） ---
    assert.equal(sound.playChord([]), false);
    const chordIdx = harness.oscillators.length;
    assert.equal(sound.playChord(['C5', 'E5', 'G5', 'B5']), true);
    assert.equal(harness.oscillators.length, chordIdx + 4);
    const chordStart = harness.oscillators[chordIdx].startedAt;
    assert.equal(harness.oscillators[chordIdx + 3].startedAt, chordStart, 'block chord voices start simultaneously');
    assert.equal(harness.oscillators[chordIdx].detune.value, -4);
    assert.equal(harness.oscillators[chordIdx + 3].detune.value, 4);

    const strumIdx = harness.oscillators.length;
    assert.equal(sound.playChord(['C5', 'E5', 'G5'], { strum: 0.04, duration: 0.6 }), true);
    assert.equal(harness.oscillators.length, strumIdx + 3);
    assert.ok(Math.abs(harness.oscillators[strumIdx + 1].startedAt - harness.oscillators[strumIdx].startedAt - 0.04) < 1e-6, 'strum offsets each voice');
    assert.ok(Math.abs(harness.oscillators[strumIdx + 2].startedAt - harness.oscillators[strumIdx + 1].startedAt - 0.04) < 1e-6);

    // --- onended 正常释放节点 ---
    harness.oscillators[singleIdx].onended();
    assert.equal(harness.oscillators[singleIdx].disconnected, true);
}

// --- 3. 挂起上下文恢复与过期丢弃（避免自动播放被拦截后很久才补播旧声音） ---
{
    const harness = createAudioHarness('suspended');
    const nowRef = { value: 2000 };
    let resolvePendingResume;
    harness.setResumeHandler((ctx) => new Promise((resolve) => {
        resolvePendingResume = () => {
            ctx.state = 'running';
            resolve();
        };
    }));
    const { sound, listeners } = loadSound({ audioCtor: harness.FakeAudioContext, nowRef });
    sound.init();
    assert.equal(listeners.has('pointerdown'), true);
    assert.equal(listeners.has('keydown'), true);

    assert.equal(sound.play('warning'), true);
    assert.equal(harness.oscillators.length, 0, 'suspended context must not schedule voices before resume');

    // --- 模拟 5 秒后用户才首次点击，过期声音必须被丢弃 ---
    nowRef.value += 5000;
    resolvePendingResume();
    await Promise.resolve();
    assert.equal(harness.oscillators.length, 0, 'expired resume must not replay stale sound');

    // --- 上下文运行后再次点击即可正常发声并移除解锁监听 ---
    listeners.get('pointerdown')();
    assert.equal(listeners.size, 0);
    nowRef.value += 500;
    assert.equal(sound.play('warning'), true);
    assert.equal(harness.oscillators.length, 4);
}

// --- 4. 系统级 superConfirm 弹出播 warning、点击遮罩播 blocked 并闪烁 ---
{
    const systemSource = await readFile(new URL('../../lib/form/system.ts', import.meta.url), 'utf8');
    const dom = new JSDOM('<body></body>');
    const played = [];
    const config = { locale: 'en', 'launcher.list': [] };
    const modules = {
        '../../clickgo': { modules: { vue: { createApp: () => ({ mount() {} }) } } },
        '../core': { config },
        '../dom': {},
        '../sound': { play: (preset) => { played.push(preset); return true; } },
        '../task': {},
        '../tool': { lang: { getTag: v => v, getDirection: () => 'ltr' } },
        './notification': { refreshNotifyPosition() {} },
        './state': { info: { locale: { en: { ok: 'OK', cancel: 'Cancel' } } }, state: { sysId: 'sys' } },
        './window': { changeFocus: async () => {}, changeFocusMaxZIndex: async () => {} },
    };
    const scope = {
        exports: {},
        require: (name) => modules[name],
        document: dom.window.document,
        window: dom.window,
        clearTimeout: dom.window.clearTimeout.bind(dom.window),
        setTimeout: dom.window.setTimeout.bind(dom.window),
    };
    vm.runInNewContext(compileCommonJS(systemSource), scope);
    scope.exports.init();

    const confirmEl = dom.window.document.getElementById('cg-confirm');
    const boxEl = confirmEl.querySelector('.cg-confirm-box');
    const pending = scope.exports.superConfirm('sys', 'Confirm action');
    assert.deepEqual(played, ['warning']);

    // --- 点击弹窗内部不触发禁止音 ---
    boxEl.dispatchEvent(new dom.window.Event('pointerdown', { bubbles: true }));
    assert.deepEqual(played, ['warning']);
    assert.equal(boxEl.classList.contains('cg-flash'), false);

    // --- 点击外部遮罩触发 blocked 声音与闪烁样式 ---
    confirmEl.dispatchEvent(new dom.window.Event('pointerdown', { bubbles: true }));
    assert.deepEqual(played, ['warning', 'blocked']);
    assert.equal(boxEl.classList.contains('cg-flash'), true);

    dom.window.document.getElementById('cg-confirm-ok').click();
    assert.equal(await pending, true);
    assert.equal(boxEl.classList.contains('cg-flash'), false);
    dom.window.close();
}

// --- 5. 模态阻塞点击非操作窗体播 blocked，普通 flash() 不播 ---
{
    const windowSource = await readFile(new URL('../../lib/form/window.ts', import.meta.url), 'utf8');
    const stateSource = await readFile(new URL('../../lib/form/state.ts', import.meta.url), 'utf8');
    const dom = new JSDOM('<div id="forms"></div>');
    const stateScope = { exports: {} };
    vm.runInNewContext(compileCommonJS(stateSource), stateScope);
    const played = [];
    const tasks = {};
    const runtimes = {};
    const elements = { list: dom.window.document.getElementById('forms') };
    const state = { sysId: 'sys', index: 0, focusId: null };
    function addForm(taskId, id) {
        const task = tasks[taskId] ??= { id: taskId, forms: {} };
        runtimes[taskId] ??= { dialogFormIds: [] };
        const wrap = dom.window.document.createElement('div');
        wrap.className = 'cg-form-wrap';
        wrap.dataset.taskId = taskId;
        wrap.dataset.formId = id;
        elements.list.append(wrap);
        const control = { isShow: true, stateMinData: false, zIndex: 0, flashTimer: undefined };
        control.$data = control;
        const form = {
            id,
            closed: false,
            vapp: { _container: wrap },
            vroot: { _formFocus: false, _topMost: false, _bottomMost: false, $refs: { form: control } },
        };
        task.forms[id] = form;
        return form;
    }
    const deps = {
        '../core': { trigger: async () => {} },
        '../sound': { play: (preset) => { played.push(preset); return true; } },
        '../task': { getOrigin: id => tasks[id], getRuntime: (_sys, id) => runtimes[id], setFocus() {}, systemTaskInfo: {} },
        '../dom': {},
        './remove': { remove: () => true },
        './system': { elements },
        './state': { ...stateScope.exports, state },
    };
    const scope = { exports: {}, require: (name) => deps[name], setTimeout: () => 1, clearTimeout() {} };
    vm.runInNewContext(compileCommonJS(windowSource), scope);

    addForm('t1', 'main');
    addForm('t1', 'modal');
    runtimes.t1.dialogFormIds.push('modal');

    // --- 主动激活被模态阻塞的父窗体：触发 blocked + flash ---
    await scope.exports.changeFocus('main', 'activate');
    assert.deepEqual(played, ['blocked']);

    // --- 直接调用 flash() 或 restore 模式不播 blocked ---
    await scope.exports.flash('t1', 'modal');
    await scope.exports.changeFocus('main', 'restore');
    assert.deepEqual(played, ['blocked']);
    dom.window.close();
}

// --- 6. 底部 form.alert 弹出时触发 bubble 气泡音 ---
{
    const notifySource = await readFile(new URL('../../lib/form/notification.ts', import.meta.url), 'utf8');
    const dom = new JSDOM('<!doctype html><div id="alert"></div><div id="notify"></div>');
    const played = [];
    const alertEl = dom.window.document.getElementById('alert');
    const notifyEl = dom.window.document.getElementById('notify');
    const modules = {
        '../core': { config: { locale: 'en' }, getAvailArea: () => ({ left: 0, top: 0, width: 800, height: 600 }) },
        '../sound': { play: (preset) => { played.push(preset); return true; } },
        '../tool': { lang: { getDirection: () => 'ltr' }, escapeHTML: v => v },
        './state': { recordFormNotice() {} },
        './system': { elements: { alert: alertEl, notify: notifyEl } },
    };
    const scope = {
        exports: {},
        require: (name) => modules[name],
        document: dom.window.document,
        window: dom.window,
        requestAnimationFrame() {},
    };
    vm.runInNewContext(compileCommonJS(notifySource), scope);
    const id = scope.exports.alert('Saved successfully', 'primary');
    assert.equal(id, 1);
    assert.deepEqual(played, ['bubble']);
    dom.window.close();
}

// --- 7. bindMedia：原生媒体按“相对音量 × 全局 sound.volume”联动与解绑 ---
{
    // --- 即使未创建 AudioContext，bindMedia 仍应响应全局音量变化 ---
    const { sound } = loadSound({ config: { 'sound.volume': 0.5 } });
    const audio = { volume: 1 };
    const binding = sound.bindMedia(audio, 0.8);
    assert.equal(binding.getVolume(), 0.8);
    assert.equal(audio.volume, 0.4, 'initial bound media volume should be local * global');

    // --- 全局设为 0：媒体静音，但保留其自身相对音量 ---
    assert.equal(sound.setVolume(0), 0);
    assert.equal(audio.volume, 0);
    assert.equal(binding.getVolume(), 0.8);

    // --- 全局恢复：媒体按原相对音量乘以新全局音量恢复 ---
    assert.equal(sound.setVolume(0.75), 0.75);
    assert.equal(audio.volume, 0.6);

    // --- 调整媒体自身相对音量 ---
    assert.equal(binding.setVolume(0.4), 0.4);
    assert.equal(binding.getVolume(), 0.4);
    assert.equal(audio.volume, 0.3);

    // --- 同一元素重复绑定时以新句柄为准，旧句柄的 unbind/setVolume 不影响新绑定 ---
    const replaced = sound.bindMedia(audio, 1);
    assert.equal(audio.volume, 0.75);
    binding.unbind();
    binding.setVolume(0.1);
    assert.equal(audio.volume, 0.75);
    assert.equal(sound.setVolume(0.5), 0.5);
    assert.equal(audio.volume, 0.5);

    // --- 解除绑定后不再跟随全局音量 ---
    replaced.unbind();
    assert.equal(sound.setVolume(1), 1);
    assert.equal(audio.volume, 0.5);
}

console.log('Sound library, presets, volume config, bindMedia, superConfirm, modal block and alert bubble tests passed.');
