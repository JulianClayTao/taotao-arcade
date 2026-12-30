import test from 'node:test';
import assert from 'node:assert/strict';

import { start } from '../src/runtime/start.js';
import { createHost } from '../src/platforms/wechat.js';
import { createGame as createMarket } from '../src/games/market/index.js';
import { createGame } from '../src/games/rabbit/index.js';

// 用确定的帧时钟模拟微信事件，单独验证没有 DOM 的运行环境。
function simulator(t, initial, factory = createGame, overrides = {}) {
    const events = new Map();
    const frames = new Map();
    const text = [];
    const images = [];
    const records = new Map([['taotao-arcade:rabbit:v1', initial]]);
    const ctx = new Proxy(
        {
            createLinearGradient: () => ({ addColorStop() {} }),
            fillText: (value) => text.push(value)
        },
        {
            get: (target, key) => target[key] ?? (() => {})
        }
    );
    const canvas = { getContext: () => ctx };
    let id = 0;
    let time = 0;
    const platform = {
        createCanvas: () => canvas,
        createImage() {
            const image = {};
            images.push(image);
            return image;
        },
        getWindowInfo: () => ({
            windowWidth: 390,
            windowHeight: 730,
            pixelRatio: 3,
            safeArea: { top: 34, left: 0, right: 390, bottom: 706 }
        }),
        getMenuButtonBoundingClientRect: () => ({ bottom: 68 }),
        getStorageSync: (key) => records.get(key),
        setStorageSync: (key, value) => records.set(key, value),
        ...overrides
    };
    const names = [
        'TouchStart',
        'TouchMove',
        'TouchEnd',
        'TouchCancel',
        'WindowResize',
        'Hide',
        'Show'
    ];
    for (const name of names) {
        platform[`on${name}`] = (listener) => events.set(name, listener);
        platform[`off${name}`] = (listener) => {
            assert.equal(events.get(name), listener);
            events.delete(name);
        };
    }
    globalThis.wx = platform;
    globalThis.requestAnimationFrame = (callback) => {
        frames.set(++id, callback);
        return id;
    };
    globalThis.cancelAnimationFrame = (handle) => frames.delete(handle);
    const host = createHost();
    const stop = start(host, factory, 'rabbit');
    t.after(() => {
        stop();
        delete globalThis.wx;
        delete globalThis.requestAnimationFrame;
        delete globalThis.cancelAnimationFrame;
        assert.equal(events.size, 0);
        assert.equal(frames.size, 0);
    });

    function draw() {
        for (let i = 0; frames.size; i++) {
            assert.ok(i < 180, '静止后应停止绘制');
            assert.equal(frames.size, 1);
            const [handle, callback] = frames.entries().next().value;
            frames.delete(handle);
            text.length = 0;
            callback(time);
            time += 32;
        }
        return text;
    }

    function touch(name, x, y, identifier = 1) {
        events.get(name)({ changedTouches: [{ identifier, clientX: x, clientY: y + 68 }] });
    }

    function tap(x, y) {
        touch('TouchStart', x, y);
        touch('TouchEnd', x, y);
        return draw();
    }

    return { tap, draw, touch, events, frames, records, canvas, images, stop };
}

test('窗口宽度暂为零时使用可用的微信系统尺寸', (t) => {
    const { canvas, draw } = simulator(t, null, createGame, {
        getWindowInfo: () => ({ windowWidth: 0, windowHeight: 0 }),
        getSystemInfoSync: () => ({ windowWidth: 360, windowHeight: 780, pixelRatio: 2 })
    });
    assert.equal(canvas.width, 720);
    assert.ok(draw().includes('剩 16 步'));
});

test('千响首页图片先于窗口就绪时等待有效布局，恢复后可选关', async (t) => {
    let width = 0;
    const { images, events, tap, draw, frames } = simulator(t, null, createMarket, {
        getWindowInfo: () => ({ windowWidth: width, windowHeight: 772 })
    });
    for (const image of images) image.onload();
    await new Promise((resolve) => setImmediate(resolve));
    assert.deepEqual(draw(), []);
    assert.equal(frames.size, 0);
    assert.deepEqual(tap(200, 428), []);
    width = 400;
    events.get('WindowResize')();
    assert.ok(draw().includes('闯关模式'));
    assert.ok(tap(200, 428).includes('花火'));
});

test('微信画布避开胶囊和底边，取消触摸、不同手指及切后台不产生误操作', (t) => {
    const { canvas, draw, events, touch, frames } = simulator(t);
    assert.equal(canvas.width, 975);
    assert.ok(draw().includes('剩 16 步'));
    touch('TouchStart', 59, 494);
    touch('TouchEnd', 59, 426, 2);
    touch('TouchCancel', 59, 494);
    touch('TouchEnd', 59, 426);
    assert.equal(frames.size, 0);
    touch('TouchStart', 59, 494);
    touch('TouchMove', 120, 480);
    touch('TouchEnd', 59, 426);
    events.get('Hide')();
    assert.equal(frames.size, 0);
    events.get('Show')();
    events.get('WindowResize')();
    assert.ok(draw().includes('剩 15 步'));
});

test('微信触摸选关、收集、结算、记录最佳步数并解锁下一关', (t) => {
    const { tap, draw, records } = simulator(t);
    draw();
    assert.ok(tap(76, 596).includes('选择关卡'));
    assert.ok(tap(195, 279).includes('选择关卡'));
    tap(195, 431);
    assert.ok(tap(59, 358).includes('1 / 3'));
    assert.ok(tap(195, 222).includes('2 / 3'));
    assert.ok(tap(331, 358).includes('3 / 3'));
    assert.ok(tap(331, 222).includes('小兔到家啦！'));
    assert.deepEqual(JSON.parse(records.get('taotao-arcade:rabbit:v1')), { best: [12] });
    assert.ok(tap(261, 389).includes('第 2 关'));
});

test('恢复连续的有效存档，忽略损坏的记录', (t) => {
    const { draw } = simulator(t, JSON.stringify({ best: [12, '损坏', 9] }));
    assert.ok(draw().includes('第 2 关'));
});

test('连续画线只追踪按下的手指，不额外触发点击或滑动', (t) => {
    const received = [];
    const { events, touch, draw } = simulator(t, null, () => ({
        continuousInput: true,
        resize() {},
        draw() {},
        input(event) {
            received.push(event);
            return true;
        }
    }));
    draw();
    touch('TouchStart', 20, 10);
    touch('TouchStart', 300, 500, 2);
    touch('TouchMove', 301, 501, 2);
    touch('TouchCancel', 301, 501, 2);
    events.get('TouchMove')({ touches: [{ identifier: 1, clientX: 40, clientY: 80 }] });
    touch('TouchMove', 60, 20);
    touch('TouchEnd', 80, 30);
    touch('TouchMove', 90, 40);
    assert.deepEqual(received, [
        { type: 'down', x: 20, y: 78 },
        { type: 'move', x: 40, y: 80 },
        { type: 'move', x: 60, y: 88 },
        { type: 'up', x: 80, y: 98 }
    ]);

    for (const interruption of ['TouchCancel', 'WindowResize', 'Hide']) {
        received.length = 0;
        touch('TouchStart', 20, 10);
        touch('TouchMove', 30, 15);
        events.get(interruption)();
        touch('TouchEnd', 80, 30);
        assert.deepEqual(received, [
            { type: 'down', x: 20, y: 78 },
            { type: 'move', x: 30, y: 83 },
            { type: 'cancel', x: 30, y: 83 }
        ]);
    }
    touch('TouchStart', 20, 10);
    events.get('Show')();
    touch('TouchEnd', 80, 30);
    assert.equal(received.length, 3);
});

test('微信图片从包内相对路径读取，完成或失败后释放回调', async (t) => {
    let load;
    const { images } = simulator(t, null, (storage, redraw, loadImage) => {
        load = loadImage;
        return { resize() {} };
    });
    const street = load('./assets/street.jpg');
    const people = load('assets/people.png');
    assert.equal(images[0].src, 'assets/street.jpg');
    assert.equal(images[1].src, 'assets/people.png');
    images[0].onload();
    assert.equal(await street, images[0]);
    images[1].onerror();
    await assert.rejects(people, /people\.png/);
    for (const image of images) {
        assert.equal(image.onload, null);
        assert.equal(image.onerror, null);
    }
});

function soundSimulator(t) {
    let createSound;
    const { events, stop } = simulator(t, null, (storage, redraw, loadImage, create) => {
        createSound = create;
        return { resize() {} };
    });
    return { createSound, events, stop };
}

function audioContext() {
    return {
        paused: true,
        playbackRate: 1,
        rates: [],
        stops: 0,
        destroyed: 0,
        onError(listener) {
            this.error = listener;
        },
        offError(listener) {
            if (listener === this.error) this.error = null;
        },
        play() {
            this.rates.push(this.playbackRate);
            this.paused = false;
        },
        stop() {
            this.stops++;
            this.paused = true;
        },
        destroy() {
            this.destroyed++;
        }
    };
}

test('微信音效从头播放，连击可变速，切后台停播，退出时只释放一次', (t) => {
    const { createSound, events, stop } = soundSimulator(t);
    const pop = audioContext();
    const meow = audioContext();
    const queue = [pop, meow];
    globalThis.wx.createInnerAudioContext = () => queue.shift();
    const first = createSound('./assets/pop.wav');
    const second = createSound('assets/meow.wav');
    assert.equal(pop.src, 'assets/pop.wav');
    assert.equal(meow.src, 'assets/meow.wav');
    assert.equal(pop.obeyMuteSwitch, undefined);
    first.play(1.3);
    first.play();
    second.play();
    assert.equal(pop.stops, 1);
    events.get('Hide')();
    assert.ok(pop.paused && meow.paused);
    first.play();
    events.get('Show')();
    assert.deepEqual(pop.rates, [1.3, 1]);
    assert.deepEqual(meow.rates, [1]);

    first.play(5);
    assert.deepEqual(pop.rates, [1.3, 1, 2]);
    first.stop();
    assert.ok(pop.paused);
    first.dispose();
    stop();
    assert.equal(createSound('assets/pop.wav'), undefined);
    for (const audio of [pop, meow]) {
        assert.equal(audio.error, null);
        assert.equal(audio.destroyed, 1);
    }
});

test('缺少音频能力、变速不支持或单个音效出错时，游戏仍能运行', (t) => {
    const { createSound, events } = soundSimulator(t);
    t.mock.method(console, 'warn', () => {});
    assert.equal(createSound('assets/pop.wav'), undefined);
    const broken = audioContext();
    Object.defineProperty(broken, 'src', {
        set() {
            throw new Error('文件不存在');
        }
    });
    const pop = audioContext();
    const meow = audioContext();
    Object.defineProperty(meow, 'playbackRate', { writable: false });
    const queue = [broken, pop, meow];
    globalThis.wx.createInnerAudioContext = () => queue.shift();
    assert.equal(createSound('missing.wav'), undefined);
    assert.equal(broken.destroyed, 1);
    const first = createSound('assets/pop.wav');
    const second = createSound('assets/meow.wav');
    const onError = pop.error;
    onError(new Error('解码失败'));
    first.play();
    onError(new Error('迟到的播放错误'));
    assert.equal(pop.destroyed, 1);
    assert.deepEqual(pop.rates, []);
    second.play(1.5);
    assert.deepEqual(meow.rates, [1]);
    meow.stop = () => {
        throw new Error('音频已停止');
    };
    events.get('Hide')();
    assert.equal(meow.destroyed, 1);
});
