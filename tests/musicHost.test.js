import test from 'node:test';
import assert from 'node:assert/strict';

import { openSlice } from './utils/sliceHost.js';
import { watchTimers } from './utils/watchTimers.js';
import { createHost as web } from '../src/platforms/web.js';
import { createHost as wechat } from '../src/platforms/wechat.js';

function player() {
    return {
        plays: 0,
        paused: true,
        released: 0,
        play() {
            this.plays++;
            this.paused = false;
        },
        pause() {
            this.paused = true;
        }
    };
}

function browserMusic(t) {
    const voices = [];
    globalThis.window = {};
    globalThis.location = { search: '' };
    globalThis.document = { querySelector: () => ({}) };
    globalThis.Audio = function () {
        const audio = {
            ...player(),
            addEventListener(name, listener) {
                this[name] = listener;
            },
            removeEventListener(name, listener) {
                if (this[name] === listener) this[name] = null;
            },
            removeAttribute(name) {
                delete this[name];
            },
            load() {
                this.released++;
            }
        };
        voices.push(audio);
        return audio;
    };
    const music = web().createMusic('assets/breeze.mp3');
    t.after(() => {
        music.dispose();
        for (const key of ['Audio', 'window', 'location', 'document']) delete globalThis[key];
    });
    return { music, voices };
}

function wechatMusic(t) {
    const requests = [];
    const voices = [];
    globalThis.wx = {
        createCanvas: () => ({}),
        loadSubpackage: (request) => requests.push(request),
        createInnerAudioContext() {
            const audio = {
                ...player(),
                onError(listener) {
                    this.error = listener;
                },
                offError(listener) {
                    if (this.error === listener) this.error = null;
                },
                onPlay(listener) {
                    this.started = listener;
                },
                offPlay(listener) {
                    if (this.started === listener) this.started = null;
                },
                destroy() {
                    this.released++;
                }
            };
            voices.push(audio);
            return audio;
        }
    };
    const host = wechat('', { music: ['breeze.mp3'] });
    const music = host.createMusic('assets/breeze.mp3');
    t.after(() => {
        music.dispose();
        delete globalThis.wx;
    });
    return { requests, voices, music };
}

test('浏览器首次手势同步起播，切换音量无重播，暂停保留进度且取消渐变', (t) => {
    const timers = watchTimers(t);
    const { music, voices } = browserMusic(t);
    assert.equal(voices.length, 0);
    music.play(0.4);
    const [audio] = voices;
    assert.equal(audio.src, 'assets/breeze.mp3');
    assert.equal(audio.loop, true);
    assert.equal(audio.volume, 0.4);
    assert.equal(audio.plays, 1);
    audio.currentTime = 18;
    music.play(0.2);
    assert.ok(audio.volume < 0.4 && audio.volume > 0.2);
    const [first] = timers;
    music.play(0.2);
    assert.deepEqual([...timers], [first]);
    for (let i = 0; i < 10 && timers.size; i++) [...timers][0].fire();
    assert.equal(audio.volume, 0.2);
    assert.equal(timers.size, 0);
    assert.equal(audio.plays, 1);

    music.play(0.3);
    const [late] = timers;
    music.pause();
    assert.equal(audio.paused, true);
    assert.equal(timers.size, 0);
    music.play(0.5);
    late.fire();
    assert.equal(audio.currentTime, 18);
    assert.equal(audio.volume, 0.5);
    assert.equal(audio.plays, 2);
    music.dispose();
    music.play(1);
    assert.equal(voices.length, 1);
    assert.equal(audio.paused, true);
    assert.equal(audio.error, null);
    assert.equal(audio.src, undefined);
    assert.equal(audio.released, 1);
});

test('浏览器拒播后可重试，暂停前发出的播放请求迟到失败不影响续播', async (t) => {
    const { music, voices } = browserMusic(t);
    const create = globalThis.Audio;
    globalThis.Audio = function () {
        const audio = new create();
        audio.play = () => Promise.reject(new DOMException('拒播', 'NotAllowedError'));
        return audio;
    };
    await music.play(0.4);
    assert.equal(voices[0].released, 1);
    globalThis.Audio = create;
    await music.play(0.2);
    const audio = voices[1];
    const play = audio.play;
    music.pause();
    audio.play = () => Promise.reject(new Error('已暂停'));
    const pending = music.play(0.3);
    music.pause();
    audio.play = play;
    await music.play(0.2);
    await pending;
    assert.equal(audio.paused, false);
    assert.equal(audio.released, 0);
    assert.equal(audio.volume, 0.2);
});

test('微信音乐分包按需加载，离线失败后可重试，使用最新音量且不改静音策略', async (t) => {
    t.mock.method(console, 'warn', () => {});
    const { requests, voices, music } = wechatMusic(t);
    assert.equal(requests.length, 0);
    const offline = music.play(0.4);
    assert.equal(requests[0].name, 'music');
    requests[0].fail({ errMsg: '网络不通' });
    await offline;
    assert.equal(voices.length, 0);
    const retry = music.play(0.4);
    music.play(0.2);
    assert.equal(requests.length, 2);
    requests[1].success();
    await retry;
    const [audio] = voices;
    assert.equal(audio.src, 'music/breeze.mp3');
    assert.equal(audio.volume, 0.2);
    assert.equal(audio.loop, true);
    assert.equal(audio.obeyMuteSwitch, undefined);
    assert.equal(audio.plays, 1);
    music.pause();
    assert.equal(audio.paused, true);
    audio.paused = false;
    audio.started();
    assert.equal(audio.paused, true);
    await music.play(0.2);
    assert.equal(audio.plays, 2);
    const fail = audio.error;
    fail(new Error('解码失败'));
    await music.play(0.3);
    fail(new Error('迟到的错误'));
    assert.equal(requests.length, 2);
    assert.equal(audio.released, 1);
    assert.equal(audio.error, null);
    assert.equal(audio.started, null);
    assert.equal(voices[1].released, 0);
    music.dispose();
    assert.equal(voices[1].released, 1);
});

test('加载微信音乐分包期间暂停或退出，迟到的成功回调不会起播', async (t) => {
    for (const action of ['pause', 'dispose']) {
        const { requests, voices, music } = wechatMusic(t);
        const pending = music.play(0.4);
        music[action]();
        requests[0].success();
        await pending;
        assert.equal(voices.length, 0);
        await music.play(0.3);
        assert.equal(voices.length, action === 'pause' ? 1 : 0);
        assert.equal(requests.length, 1);
    }
});

test('前台音乐被打断后下一次点击立即续播，分包失败仍限制重试频率', async (t) => {
    t.mock.method(console, 'warn', () => {});
    const { requests, voices, music } = wechatMusic(t);
    const { tap, advance } = await openSlice(t, null, { createMusic: () => music });
    tap(358, 34);
    requests[0].fail({ errMsg: '离线' });
    await new Promise(setImmediate);
    tap(332, 209);
    assert.equal(requests.length, 1);
    advance(10100);
    tap(358, 34);
    requests[1].success();
    await new Promise(setImmediate);
    const [audio] = voices;
    assert.equal(audio.plays, 1);
    audio.currentTime = 21;
    audio.paused = true;
    advance(200);
    assert.equal(audio.plays, 1);
    tap(332, 209);
    assert.equal(audio.plays, 2);
    assert.equal(audio.paused, false);
    assert.equal(audio.currentTime, 21);
    assert.equal(requests.length, 2);
    assert.equal(voices.length, 1);

    await new Promise(setImmediate);
    Object.defineProperty(audio, 'paused', {
        get() {
            throw new Error('播放器已被系统释放');
        }
    });
    tap(358, 34);
    await new Promise(setImmediate);
    assert.equal(voices[1].plays, 1);
    assert.equal(audio.released, 1);
    assert.equal(requests.length, 2);
});

test('微信尚未起播时不重复请求，已被系统打断时改音量也可续播，主动暂停不误响', async (t) => {
    const { requests, voices, music } = wechatMusic(t);
    const pending = music.play(0.3);
    requests[0].success();
    await pending;
    const [audio] = voices;
    audio.paused = true;
    audio.play = () => audio.plays++;
    await music.play(0.1);
    assert.equal(audio.volume, 0.1);
    assert.equal(audio.plays, 2);
    await music.play(0.1);
    assert.equal(audio.plays, 2);
    audio.paused = false;
    audio.started();
    audio.paused = true;
    assert.ok(music.interrupted());
    music.pause();
    assert.equal(music.interrupted(), false);
    audio.paused = false;
    audio.started();
    assert.equal(audio.paused, true);
    assert.equal(audio.plays, 2);
});

test('浏览器原播放器被系统暂停后恢复原进度，取消前一次音量渐变', async (t) => {
    const timers = watchTimers(t);
    const { music, voices } = browserMusic(t);
    await music.play(0.4);
    const [audio] = voices;
    audio.currentTime = 23;
    await music.play(0.1);
    const [late] = timers;
    audio.paused = true;
    await music.play(0.25);
    late.fire();
    assert.equal(timers.size, 0);
    assert.equal(audio.plays, 2);
    assert.equal(audio.volume, 0.25);
    assert.equal(audio.currentTime, 23);
    assert.equal(audio.paused, false);
});
