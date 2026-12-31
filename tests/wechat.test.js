import test from 'node:test';
import assert from 'node:assert/strict';

import { game as config } from '../src/config/games.js';
import { watchTimers } from './utils/watchTimers.js';
import { start } from '../src/runtime/start.js';
import { createHost } from '../src/platforms/wechat.js';
import { createGame } from '../src/games/slice/index.js';
import { hint, setup, exposed, resolve } from '../src/games/slice/utils/board.js';
import { newFusion } from '../src/games/slice/utils/fusion.js';
import { measure, positions, platePoint } from '../src/games/slice/render/layout.js';
import { createJadeAudio } from '../src/games/slice/utils/jadeAudio.js';

const view = { width: 390, height: 730, top: 68, bottom: 24, left: 0, right: 0 };
const storageKey = 'taotao-arcade:' + config.storageId + ':v1';

// 用确定的帧时钟模拟微信事件，单独验证没有 DOM 的运行环境。
function simulator(t, initial, factory = createGame, overrides = {}, rewarded = null) {
    const events = new Map();
    const frames = new Map();
    const text = [];
    const images = [];
    const records = new Map([[storageKey, initial]]);
    const ctx = new Proxy(
        {
            createLinearGradient: () => ({ addColorStop() {} }),
            createRadialGradient: () => ({ addColorStop() {} }),
            measureText: (value) => ({ width: String(value).length * 12 }),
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
            const image = { width: 960, height: 720 };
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
    const host = createHost(null, null, null, null, !!platform.createGameClubButton);
    if (rewarded) host.rewarded = rewarded;
    const stop = start(host, factory, config.storageId);
    t.after(() => {
        stop();
        delete globalThis.wx;
        delete globalThis.requestAnimationFrame;
        delete globalThis.cancelAnimationFrame;
        assert.equal(events.size, 0);
        assert.equal(frames.size, 0);
    });

    function draw(limit = Infinity) {
        for (let i = 0; frames.size && i < limit; i++) {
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

    function tap(x, y, limit = Infinity) {
        touch('TouchStart', x, y);
        touch('TouchEnd', x, y);
        return draw(limit);
    }

    function enterGame() {
        const layout = measure(host.viewport());
        assert.ok(draw(1).includes('健康游戏忠告'));
        const x = layout.left + 195 * layout.scale;
        const y = layout.top + (layout.height - 48) * layout.scale;
        tap(x, y - 68, 1);
    }

    return { tap, draw, touch, events, frames, records, canvas, images, stop, enterGame };
}

// 首次三连同时触发「果汁飞溅」，等技能与最后一波连爆都结算再检查槽位。
function assertFirstChain(draw) {
    const seen = new Set();
    for (let frame = 0; frame < 200; frame++) {
        const labels = draw(1);
        assertUntimed(labels);
        for (const label of labels) seen.add(label);
        if (labels.includes('剩 18 个')) break;
    }
    assert.ok(seen.has('三连爆'));
    assert.ok(seen.has('果汁飞溅'));
    assert.ok(seen.has('剩 18 个'));
}

function assertUntimed(text) {
    assert.ok(!text.some((value) => /^\d+:\d{2}$/.test(value)));
    assert.ok(!text.includes('时间到'));
}

// 只比对盘中与槽内的物件中心，不受背景动画和提示光效影响。
function checkPositions(game, board, layout) {
    const ctx = game.canvas.getContext('2d');
    const centers = [];
    ctx.translate = (x, y) => centers.push([x, y]);
    game.draw(1);
    delete ctx.translate;
    for (const [id, p] of positions(board, layout)) {
        assert.ok(
            centers.some(([x, y]) => x === p.x && y === p.y),
            `物件 ${id} 未出现在预期位置`
        );
    }
}

// 只有解锁记录、没有对局快照时，必须经大厅和难度选择进入第二关。
async function startChallenge(t, rewarded = null) {
    const initial = JSON.stringify({ concealed: { level: 1, unlocked: 1 } });
    const game = simulator(t, initial, createGame, {}, rewarded);
    for (const image of game.images) image.onload();
    await new Promise((resolve) => setImmediate(resolve));
    game.enterGame();
    assert.ok(game.draw(1).includes('开始挑战'));
    assert.ok(game.tap(195, 490, 55).includes('先收两个西瓜'));
    assert.ok(game.tap(358, 19, 1).includes('已暂停'));
    assert.ok(game.tap(195, 384, 1).includes('选择难度'));
    const ready = game.tap(195, 336, 40);
    assert.ok(ready.includes('剩 180 个'));
    assert.ok(ready.includes('05:00'));
    return game;
}

function assertChallengeRetry({ draw, tap, records }, reason) {
    const failed = draw(2);
    assert.ok(failed.includes(reason));
    assert.ok(failed.includes('第 2 关  ·  挑战'));
    assert.ok(failed.includes('重试第二关'));
    assert.ok(!failed.some((line) => line.includes('视频复活')));
    const saved = () => JSON.parse(records.get(storageKey));
    assert.deepEqual(saved().concealed, { level: 1, unlocked: 1 });

    const levels = tap(195, 370, 1);
    assert.ok(levels.includes('选择难度'));
    assert.ok(!levels.includes('通过第一关后解锁'));
    assert.ok(tap(195, 449, 1).includes(reason));
    const restarted = tap(195, 324, 40);
    assert.ok(restarted.includes('第 2 关'));
    assert.ok(restarted.includes('剩 180 个'));
    assert.ok(restarted.includes('05:00'));

    const { challenge } = saved();
    assert.equal(challenge.started, false);
    assert.equal(challenge.left, 300);
    assert.deepEqual(challenge.move.board.tray, []);
    assert.deepEqual(challenge.uses, { undo: 1, hint: 1, shuffle: 1 });
    assert.deepEqual(challenge.history, []);
}

test('首关不限时，长时间停留后仍可连爆、暂停、撤回和重玩', async (t) => {
    t.mock.method(Math, 'random', () => 0);
    let now = 10000;
    t.mock.method(Date, 'now', () => now);
    const { images, touch, events, draw, enterGame } = simulator(t);
    assert.ok(draw(1).includes(config.title));
    assert.ok(images.some((image) => image.src === 'assets/orchardTitle.webp'));
    for (const image of images) image.onload();
    await new Promise((resolve) => setImmediate(resolve));
    enterGame();

    function click(x, y) {
        touch('TouchStart', x, y);
        touch('TouchEnd', x, y);
        return draw(1);
    }

    assertUntimed(draw(40));
    const layout = measure(view);
    let board = setup(0, () => 0);
    for (let i = 0; i < 7; i++) {
        const id = hint(board);
        const p = platePoint(
            board.tiles.find((tile) => tile.id === id),
            layout
        );
        click(layout.left + p.x * layout.scale, p.y * layout.scale);
        board = resolve(board, id).board;
        draw(10);
        if (i === 0) {
            now += 3600000;
            const text = draw(1);
            assertUntimed(text);
            assert.ok(text.includes('再点一个西瓜'));
        }
    }
    now += 4000;
    events.get('Hide')();
    now += 105000;
    events.get('Show')();
    assert.ok(draw().includes('已暂停'));
    assertUntimed(click(195, 292));
    assertFirstChain(draw);
    assert.ok(click(107, 589).includes('已撤回'));
    assert.ok(click(358, 19).includes('已暂停'));
    assertUntimed(click(195, 338));
    assert.ok(draw(2).includes('先收两个西瓜'));
});

test('只预览明面第三件，滑开或取消保留原盘，松手才引爆三连', async (t) => {
    t.mock.method(Math, 'random', () => 0);
    const game = simulator(t);
    for (const image of game.images) image.onload();
    await new Promise((resolve) => setImmediate(resolve));
    game.enterGame();
    game.draw(40);
    const layout = measure(view);
    let board = setup(0, () => 0);

    function point(name, id, offset = 0) {
        const tile = board.tiles.find((item) => item.id === id);
        const p = platePoint(tile, layout);
        game.touch(name, layout.left + p.x * layout.scale + offset, p.y * layout.scale);
    }

    function hasPreview(text) {
        return text.some((line) => line.includes('松手引爆'));
    }

    for (let i = 0; i < 6; i++) {
        const id = hint(board);
        point('TouchStart', id);
        point('TouchEnd', id);
        board = resolve(board, id).board;
        game.draw(12);
    }

    // 六槽中已有三对。两种包裹状态无论是否能配对，按住时都给出相同提示。
    const top = exposed(board);
    const pairs = new Set(board.tray.map((tile) => tile.kind));
    const ordinary = top.find((tile) => !tile.hidden && !pairs.has(tile.kind));
    point('TouchStart', ordinary.id);
    assert.ok(!hasPreview(game.draw(12)));
    point('TouchCancel', ordinary.id);
    for (const hidden of [1, 2]) {
        const group = top.filter((tile) => tile.hidden === hidden);
        const match = group.find((tile) => pairs.has(tile.kind));
        const miss = group.find((tile) => !pairs.has(tile.kind));
        point('TouchStart', miss.id);
        const text = [...game.draw(12)];
        assert.ok(!hasPreview(text));
        point('TouchCancel', miss.id);
        point('TouchStart', match.id);
        assert.deepEqual(game.draw(12), text);
        point('TouchCancel', match.id);
    }

    const berry = hint(board);
    point('TouchStart', berry);
    assert.ok(hasPreview(game.draw(12)));
    point('TouchMove', berry, 220);
    assert.ok(!hasPreview(game.draw(1)));
    point('TouchEnd', berry, 220);
    checkPositions(game, board, layout);

    point('TouchStart', berry);
    assert.ok(hasPreview(game.draw(12)));
    point('TouchCancel', berry);
    assert.ok(!hasPreview(game.draw(1)));
    checkPositions(game, board, layout);

    point('TouchStart', berry);
    assert.ok(hasPreview(game.draw(12)));
    point('TouchEnd', berry);
    assert.ok(!hasPreview(game.draw(1)));
    assertFirstChain(game.draw);
});

test('清盘自动进挑战关并存档，首次收取开始计时，五分钟超时后直接重试第二关', async (t) => {
    t.mock.method(Math, 'random', () => 0);
    let now = 10000;
    t.mock.method(Date, 'now', () => now);
    const game = simulator(t);
    const { images, touch, draw, records } = game;
    for (const image of images) image.onload();
    await new Promise((resolve) => setImmediate(resolve));
    game.enterGame();
    const layout = measure(view);

    function take(p, current) {
        const x = current.left + p.x * current.scale;
        const y = p.y * current.scale;
        touch('TouchStart', x, y);
        touch('TouchEnd', x, y);
    }

    let board = setup(0, () => 0);
    let fusion = newFusion('orchard');
    draw(40);
    while (board.tiles.length) {
        const id = hint(board);
        const tile = board.tiles.find((item) => item.id === id);
        const point = platePoint(tile, layout);
        // 固定盘面第一次连爆后，18 号苹果中心被盖住，上边缘仍能点中。
        if (id === 18) point.y -= 24;
        take(point, layout);
        const result = resolve(board, tile, fusion);
        board = result.board;
        for (const step of result.steps) fusion = step.fusion ?? fusion;
        if (result.status === 'won') assert.ok(!draw(1).includes('剩 180 个'));
        if (!result.steps[0].pair.length) {
            draw(38);
            continue;
        }
        // 连爆中仍展示上一波数量，等最后一件落稳再点。清盘后直接显示下一关数量。
        const left = result.status === 'won' ? 180 : board.tiles.length + board.tray.length;
        const expected = '剩 ' + left + ' 个';
        let frames = 0;
        while (!draw(1).includes(expected)) {
            assert.ok(++frames < 250, '未等到结算，物件 ' + id + '，预期' + expected);
        }
    }

    // 不再派发触摸事件，等待最后一波连爆和下一关入场完成。
    assert.ok(draw(45).includes('剩 180 个'));
    const saved = JSON.parse(records.get(storageKey));
    assert.deepEqual(saved.concealed, { level: 1, unlocked: 1 });
    assert.equal(saved.challenge.move.board.level, 1);

    // 挑战关滑过物件不启动计时，第一次真正收取后才扣时间。
    const challenge = setup(1, () => 0);
    const second = measure(view, 0, 1);
    const first = challenge.tiles.find((tile) => tile.id === 177);
    const p = platePoint(first, second);
    touch('TouchStart', second.left + p.x * second.scale, p.y * second.scale);
    touch('TouchMove', 195, 470);
    touch('TouchEnd', 195, 470);
    now += 310000;
    assert.ok(draw(1).includes('05:00'));
    take(p, second);
    draw(12);
    now += 3000;
    assert.ok(draw(1).includes('04:57'));
    now += 297000;
    assertChallengeRetry(game, '时间到');
});

test('超时复活可重试看视频，完整观看后原盘只续时一次', async (t) => {
    t.mock.method(Math, 'random', () => 0);
    let now = 10000;
    t.mock.method(Date, 'now', () => now);
    const results = ['skipped', 'error', 'completed'];
    const rewarded = {
        show: t.mock.fn(async () => results.shift()),
        dispose: t.mock.fn()
    };
    const game = await startChallenge(t, rewarded);
    const layout = measure(view, 0, 1);
    const primaryY = (layout.height * 0.5 + 5) * layout.scale;
    const board = setup(1, () => 0);
    const first = board.tiles.find((tile) => tile.id === 177);
    const p = platePoint(first, layout);
    game.tap(layout.left + p.x * layout.scale, p.y * layout.scale, 12);
    const collected = resolve(board, first).board;
    checkPositions(game, collected, layout);
    now += 300000;
    const failed = game.draw(2);
    assert.ok(failed.includes('时间到'));
    assert.ok(failed.includes('看视频复活 · 加 60 秒'));
    assert.equal(rewarded.show.mock.callCount(), 0);

    // 跳过和加载失败仍留在失败界面，均不占用本局唯一的复活机会。
    for (const message of ['未看完，仍可重试', '视频暂不可用，请稍后再试']) {
        now += 450;
        game.draw(1);
        game.tap(195, primaryY, 1);
        await new Promise((resolve) => setImmediate(resolve));
        const retry = game.draw(2);
        assert.ok(retry.includes(message));
        assert.ok(retry.includes('看视频复活 · 加 60 秒'));
    }

    // 模拟视频播放时切后台，回到游戏后等玩家主动继续才扣时间。
    now += 450;
    game.draw(1);
    game.tap(195, primaryY, 1);
    game.events.get('Hide')();
    now += 30000;
    await new Promise((resolve) => setImmediate(resolve));
    game.events.get('Show')();
    assert.equal(rewarded.show.mock.callCount(), 3);
    assert.ok(game.draw(2).includes('继续挑战'));
    now += 90000;
    assert.ok(game.tap(195, primaryY, 2).includes('01:00'));
    checkPositions(game, collected, layout);
    now += 59000;
    assert.ok(game.draw(1).includes('00:01'));
    now += 1000;
    assertChallengeRetry(game, '时间到');
    assert.equal(rewarded.show.mock.callCount(), 3);
    game.stop();
    assert.equal(rewarded.dispose.mock.callCount(), 1);
});

test('第二关七槽满后可直接重试第二关', async (t) => {
    t.mock.method(Math, 'random', () => 0);
    const game = await startChallenge(t);
    const layout = measure(view, 0, 1);
    const board = setup(1, () => 0);
    assert.equal(new Set(board.tiles.map((tile) => tile.kind)).size, 12);
    const kinds = new Set();
    for (const id of [177, 180, 176, 174, 175, 145, 159]) {
        const tile = board.tiles.find((item) => item.id === id);
        assert.equal(tile.hidden, 0);
        kinds.add(tile.kind);
        const p = platePoint(tile, layout);
        game.tap(layout.left + p.x * layout.scale, p.y * layout.scale, 18);
        if (kinds.size < 7) {
            const saved = JSON.parse(game.records.get(storageKey));
            assert.equal(saved.challenge.move.board.tray.at(-1).id, id);
        }
    }
    assert.equal(kinds.size, 7);
    assertChallengeRetry(game, '七槽已满');
});

test('点露出的边缘能拿下层水果，撤回后点重叠处只揭晓上层野餐盒', async (t) => {
    t.mock.method(Math, 'random', () => 0);
    const game = await startChallenge(t);
    const layout = measure(view, 0, 1);
    const board = setup(1, () => 0);
    // 150 号露出右上边缘，中心由 167 号野餐盒遮挡。
    const lower = board.tiles.find((tile) => tile.id === 150);
    const upper = board.tiles.find((tile) => tile.id === 167);
    assert.ok(!lower.hidden && upper.hidden && lower.z < upper.z);
    const center = platePoint(lower, layout);
    const x = layout.left + center.x * layout.scale;
    const y = center.y * layout.scale;
    game.tap(x + 3 * layout.scale, y - 8 * layout.scale, 12);
    checkPositions(game, resolve(board, lower).board, layout);
    assert.equal(
        JSON.parse(game.records.get(storageKey)).challenge.move.board.tray[0].id,
        lower.id
    );

    assert.ok(game.tap(107, 589, 1).includes('已撤回'));
    checkPositions(game, board, layout);
    const text = game.tap(x, y, 3);
    assert.ok(text.includes('揭晓神秘水果'));
    game.draw(40);
    checkPositions(game, resolve(board, upper).board, layout);
    assert.equal(
        JSON.parse(game.records.get(storageKey)).challenge.move.board.tray[0].id,
        upper.id
    );
});

test('滑走或滑回都不移动物件、不入槽，原位仍可盲选和撤回', async (t) => {
    t.mock.method(Math, 'random', () => 0);
    const game = simulator(t);
    const { images, touch, draw } = game;
    for (const image of images) image.onload();
    await new Promise((resolve) => setImmediate(resolve));
    game.enterGame();
    draw(40);
    const layout = measure(view);
    const board = setup(0, () => 0);
    const top = exposed(board);
    const secret = top.find((tile) => tile.hidden === 2);
    const other = top.find((tile) => !tile.hidden);

    function point(name, tile) {
        const p = platePoint(tile, layout);
        touch(name, layout.left + p.x * layout.scale, p.y * layout.scale);
    }

    point('TouchStart', secret);
    point('TouchCancel', secret);
    assert.ok(draw(1).includes('先收两个西瓜'));
    for (const end of [other, secret]) {
        point('TouchStart', secret);
        point('TouchMove', other);
        if (end === secret) point('TouchMove', secret);
        point('TouchEnd', end);
        const text = draw(40);
        assertUntimed(text);
        assert.ok(text.includes('先收两个西瓜'));
        checkPositions(game, board, layout);
    }

    touch('TouchStart', 107, 589);
    touch('TouchEnd', 107, 589);
    assert.ok(draw(1).includes('还没有可以撤回的操作'));
    assert.ok(draw(1).includes('2'));
    point('TouchStart', secret);
    point('TouchEnd', secret);
    assert.ok(draw(3).includes('揭晓神秘水果'));
    assert.ok(draw(13).includes('野餐盒打开了'));
    assert.ok(draw(17).some((text) => text.includes('点野餐盒揭晓')));
    touch('TouchStart', 107, 589);
    touch('TouchEnd', 107, 589);
    assert.ok(draw(1).includes('已撤回'));
});

test('窗口宽度暂为零时使用可用的微信系统尺寸', async (t) => {
    const { canvas, images, draw, enterGame } = simulator(t, null, createGame, {
        getWindowInfo: () => ({ windowWidth: 0, windowHeight: 0 }),
        getSystemInfoSync: () => ({ windowWidth: 360, windowHeight: 780, pixelRatio: 2 })
    });
    for (const image of images) image.onload();
    await new Promise((resolve) => setImmediate(resolve));
    enterGame();
    assert.equal(canvas.width, 720);
    assert.ok(draw(40).includes('剩 27 个'));
});

test('图片先于微信窗口就绪时等待有效布局，恢复后可操作', async (t) => {
    let width = 0;
    const { images, events, tap, draw, frames, enterGame } = simulator(t, null, createGame, {
        getWindowInfo: () => ({ windowWidth: width, windowHeight: 730 })
    });
    for (const image of images) image.onload();
    await new Promise((resolve) => setImmediate(resolve));
    assert.deepEqual(draw(), []);
    assert.equal(frames.size, 0);
    assert.deepEqual(tap(358, 19), []);
    width = 390;
    events.get('WindowResize')();
    enterGame();
    assert.ok(draw(40).includes('先收两个西瓜'));
    assert.ok(tap(358, 19, 1).includes('已暂停'));
});

test('图片先就绪而微信未通知窗口变化时自动恢复首绘', async (t) => {
    const timers = watchTimers(t);
    let width = 0;
    const { images, draw, frames, enterGame, canvas } = simulator(t, null, createGame, {
        getWindowInfo: () => ({ windowWidth: width, windowHeight: 730, pixelRatio: 2 })
    });
    for (const image of images) image.onload();
    await new Promise(setImmediate);
    assert.deepEqual(draw(), []);
    assert.equal(timers.size, 1);
    const [first] = timers;
    first.fire();
    assert.equal(frames.size, 0);
    assert.equal(timers.size, 1);
    const [next] = timers;
    assert.ok(next.delay > first.delay);

    width = 390;
    next.fire();
    assert.equal(timers.size, 0);
    assert.equal(canvas.width, 780);
    enterGame();
    assert.ok(draw(40).includes('先收两个西瓜'));
});

test('窗口持续无尺寸时有限重试，恢复后的首次点击只重测不穿透', (t) => {
    const timers = watchTimers(t);
    let width = 0;
    const mapped = [];
    const factory = () => ({
        resize() {},
        draw(ctx) {
            ctx.fillText('已就绪', 10, 10);
        },
        input(event) {
            mapped.push(event.type);
            return true;
        }
    });
    const { frames, draw, tap } = simulator(t, null, factory, {
        getWindowInfo: () => ({ windowWidth: width, windowHeight: 730 })
    });
    let retries = 0;
    while (timers.size) {
        assert.equal(timers.size, 1);
        assert.ok(++retries < 10);
        const [timer] = timers;
        assert.ok(timer.delay > 0);
        timer.fire();
    }
    assert.ok(draw().includes('窗口尚未就绪，点此重试'));
    assert.equal(frames.size, 0);
    width = 390;
    assert.ok(tap(195, 340).includes('已就绪'));
    assert.deepEqual(mapped, []);
    tap(195, 340);
    assert.deepEqual(mapped, ['down', 'up']);
});

test('窗口重测遇到切后台、尺寸恢复或销毁会停止，迟到的回调无效', (t) => {
    const timers = watchTimers(t);
    let width = 0;
    const getWindowInfo = t.mock.fn(() => ({ windowWidth: width, windowHeight: 730 }));
    const { events, frames, stop } = simulator(t, null, () => ({ resize() {} }), { getWindowInfo });
    const [beforeHide] = timers;
    events.get('Hide')();
    events.get('WindowResize')();
    assert.equal(timers.size, 0);
    events.get('Show')();
    assert.equal(timers.size, 1);
    const [afterShow] = timers;
    const calls = getWindowInfo.mock.callCount();
    beforeHide.fire();
    assert.equal(getWindowInfo.mock.callCount(), calls);

    width = 390;
    events.get('WindowResize')();
    // 窗口已就绪，尺寸重测停止，只留下前台补画。
    assert.equal(timers.has(afterShow), false);
    assert.equal(timers.size, 1);
    const [repaint] = timers;
    afterShow.fire();
    assert.equal(getWindowInfo.mock.callCount(), calls + 1);
    width = 0;
    events.get('WindowResize')();
    assert.equal(timers.has(repaint), false);
    assert.equal(timers.size, 1);
    const [beforeStop] = timers;
    stop();
    repaint.fire();
    beforeStop.fire();
    assert.equal(timers.size, 0);
    assert.equal(frames.size, 0);
    assert.equal(getWindowInfo.mock.callCount(), calls + 2);
});

test('第二关解锁后暂停页被清空，无需触摸自动补画，原局保持暂停', async (t) => {
    t.mock.method(Math, 'random', () => 0);
    let now = 10000;
    t.mock.method(Date, 'now', () => now);
    const game = await startChallenge(t);
    const { events, frames, canvas, draw, tap, records } = game;
    const layout = measure(view, 0, 1);
    const first = setup(1, () => 0).tiles.find((tile) => tile.id === 177);
    const p = platePoint(first, layout);
    tap(layout.left + p.x * layout.scale, p.y * layout.scale, 12);
    now += 4000;
    const timers = watchTimers(t);
    events.get('Hide')();
    const saved = records.get(storageKey);
    const { challenge } = JSON.parse(saved);
    assert.equal(challenge.move.board.tray.length, 1);
    assert.equal(challenge.left, 296);

    now += 30000;
    // 无需改变尺寸时，重新设置宽高也会清空画面。
    const reset = t.mock.fn();
    for (const key of ['width', 'height']) {
        const size = canvas[key];
        Object.defineProperty(canvas, key, { get: () => size, set: reset });
    }
    events.get('Show')();
    const surface = draw();
    assert.ok(surface.includes('已暂停'));
    assert.equal(reset.mock.callCount(), 0);

    let elapsed = 0;
    let retries = 0;
    while (timers.size) {
        assert.equal(timers.size, 1);
        assert.ok(++retries <= 6);
        const [timer] = timers;
        // 模拟系统在第一帧以及稍后一次补画后再次丢弃表面。
        surface.length = 0;
        elapsed += timer.delay;
        now += timer.delay;
        timer.fire();
        draw();
        assert.ok(surface.includes('已暂停'));
        assert.ok(surface.includes('04:56'));
        assert.equal(records.get(storageKey), saved);
    }
    assert.ok(elapsed >= 500 && elapsed < 3000);
    assert.equal(frames.size, 0);
    tap(195, 292, 1);
    now += 1000;
    assert.ok(draw(1).includes('04:55'));
});

test('解锁后首帧回调丢失可自行补画，迟到帧不能覆盖新画面', (t) => {
    const timers = watchTimers(t);
    const paint = t.mock.fn(() => false);
    const input = t.mock.fn(() => true);
    const { events, draw, frames, touch, stop } = simulator(t, null, () => ({
        resize() {},
        draw: paint,
        input
    }));
    draw();
    events.get('Hide')();
    events.get('Show')();
    const [lost] = frames.values();
    frames.clear();
    touch('TouchStart', 195, 292);
    assert.equal(timers.size, 1);
    const [first] = timers;
    first.fire();
    draw();
    assert.equal(paint.mock.callCount(), 2);
    assert.equal(paint.mock.calls[1].arguments[1], 0);
    touch('TouchEnd', 195, 292);
    assert.equal(input.mock.callCount(), 0);
    lost(35000);
    assert.equal(paint.mock.callCount(), 2);
    const [stale] = timers;
    events.get('Hide')();
    assert.equal(timers.size, 0);
    stale.fire();
    assert.equal(frames.size, 0);

    events.get('Show')();
    events.get('Show')();
    assert.equal(timers.size, 1);
    const [last] = timers;
    stop();
    last.fire();
    assert.equal(timers.size, 0);
    assert.equal(frames.size, 0);
    assert.equal(paint.mock.callCount(), 2);
});

test('微信画布避开胶囊和底边，取消触摸与其他手指不会误收物件', async (t) => {
    t.mock.method(Math, 'random', () => 0);
    const { canvas, images, draw, events, touch, frames, enterGame } = simulator(t);
    for (const image of images) image.onload();
    await new Promise((resolve) => setImmediate(resolve));
    enterGame();
    assert.equal(canvas.width, 975);
    assert.equal(canvas.height, 1825);
    assert.ok(draw(40).includes('先收两个西瓜'));

    const board = setup(0, () => 0);
    const layout = measure(view);
    const id = hint(board);
    const p = platePoint(
        board.tiles.find((tile) => tile.id === id),
        layout
    );
    const x = layout.left + p.x * layout.scale;
    const y = p.y * layout.scale;
    touch('TouchStart', x, y);
    touch('TouchEnd', x, y, 2);
    touch('TouchCancel', x, y);
    touch('TouchEnd', x, y);
    assert.ok(draw(30).includes('先收两个西瓜'));
    touch('TouchStart', x, y);
    touch('TouchEnd', x, y);
    assert.ok(draw(30).includes('再点一个西瓜'));
    events.get('Hide')();
    assert.equal(frames.size, 0);
    events.get('Show')();
    events.get('WindowResize')();
    assert.ok(draw(1).includes('已暂停'));
});

test('游戏圈仅在大厅出现，避开齿轮和微信胶囊，弹窗、开局和退后台都会收起', async (t) => {
    const buttons = [];
    const shareAppMessage = t.mock.fn();
    const initial = JSON.stringify({ concealed: { level: 0, unlocked: 0 } });
    const app = simulator(t, initial, createGame, {
        shareAppMessage,
        createGameClubButton(options) {
            const button = { options, show: t.mock.fn(), hide: t.mock.fn(), destroy: t.mock.fn() };
            buttons.push(button);
            return button;
        }
    });
    for (const image of app.images) image.onload();
    await new Promise(setImmediate);
    assert.ok(app.draw(1).includes('进入游戏'));
    assert.equal(buttons.length, 0);
    app.enterGame();
    const lobby = app.draw(12);
    assert.ok(lobby.includes('开始挑战'));
    assert.ok(!lobby.includes('分享'));
    assert.equal(buttons.length, 1);
    const first = buttons[0];
    const { text, style } = first.options;
    assert.equal(text, '游戏圈');
    const layout = measure(view);
    assert.ok(style.top > view.top);
    assert.ok(style.left + style.width <= layout.left + 174 * layout.scale);
    assert.equal(first.show.mock.callCount(), 1);
    for (const x of [220, 300]) assert.ok(app.tap(x, 32, 1).includes('开始挑战'));
    assert.equal(shareAppMessage.mock.callCount(), 0);
    assert.equal(first.hide.mock.callCount(), 0);
    assert.ok(app.tap(350, 32, 1).includes('游戏设置'));
    assert.equal(first.hide.mock.callCount(), 1);
    app.tap(195, 40, 1);
    assert.equal(first.show.mock.callCount(), 2);
    app.events.get('Hide')();
    assert.equal(first.hide.mock.callCount(), 2);
    app.events.get('Show')();
    app.draw(2);
    assert.equal(first.destroy.mock.callCount(), 1);
    assert.equal(buttons.length, 2);
    const second = buttons[1];
    assert.equal(second.show.mock.callCount(), 1);
    app.tap(195, 490, 1);
    assert.equal(second.hide.mock.callCount(), 1);
    assert.ok(app.draw(55).includes('先收两个西瓜'));
    app.stop();
    assert.equal(second.destroy.mock.callCount(), 1);
});

test('微信游戏圈未启用、缺少接口或创建失败时，菜单分享和挑战仍可用', async (t) => {
    t.mock.method(console, 'warn', () => {});
    const createGameClubButton = t.mock.fn(() => {
        throw new Error('尚未开通');
    });
    const onShareAppMessage = t.mock.fn();
    const initial = JSON.stringify({ concealed: { level: 0, unlocked: 0 } });
    const app = simulator(t, initial, createGame, {
        onShareAppMessage,
        offShareAppMessage() {},
        createGameClubButton
    });
    assert.equal(createHost().gameClub, null);
    for (const image of app.images) image.onload();
    await new Promise(setImmediate);
    app.enterGame();
    app.draw(20);
    assert.equal(createGameClubButton.mock.callCount(), 1);
    assert.equal(onShareAppMessage.mock.callCount(), 1);
    const [friend] = onShareAppMessage.mock.calls[0].arguments;
    assert.equal(friend().query, 'kkTheme=orchard');
    assert.ok(app.tap(195, 490, 55).includes('先收两个西瓜'));
    delete globalThis.wx.createGameClubButton;
    assert.equal(createHost(null, null, null, null, true).gameClub, null);
});

test('连续触摸只追踪按下的手指，中断后不再触发松手', (t) => {
    const received = [];
    const { events, touch, draw } = simulator(t, null, () => ({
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
    const kitchen = load('./assets/kitchen.webp');
    const produce = load('assets/produce.webp');
    assert.equal(images[0].src, 'assets/kitchen.webp');
    assert.equal(images[1].src, 'assets/produce.webp');
    images[0].onload();
    assert.equal(await kitchen, images[0]);
    images[1].onerror();
    await assert.rejects(produce, /produce\.webp/);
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
        onEnded(listener) {
            this.end = listener;
        },
        offEnded(listener) {
            if (listener === this.end) this.end = null;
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
    const bamboo = audioContext();
    const queue = [pop, bamboo];
    globalThis.wx.createInnerAudioContext = () => queue.shift();
    const first = createSound('./assets/fruitPop.wav');
    const second = createSound('assets/tapBamboo.wav');
    assert.equal(queue.length, 2);
    first.play(1.3);
    first.play();
    second.play();
    assert.equal(pop.src, 'assets/fruitPop.wav');
    assert.equal(bamboo.src, 'assets/tapBamboo.wav');
    assert.equal(pop.obeyMuteSwitch, undefined);
    assert.equal(pop.stops, 1);
    events.get('Hide')();
    assert.ok(pop.paused && bamboo.paused);
    first.play();
    events.get('Show')();
    assert.deepEqual(pop.rates, [1.3, 1]);
    assert.deepEqual(bamboo.rates, [1]);

    first.play(5);
    assert.deepEqual(pop.rates, [1.3, 1, 2]);
    first.stop();
    assert.ok(pop.paused);
    first.dispose();
    stop();
    assert.equal(createSound('assets/fruitPop.wav'), undefined);
    for (const audio of [pop, bamboo]) {
        assert.equal(audio.error, null);
        assert.equal(audio.destroyed, 1);
    }
});

test('缺少音频能力、变速不支持或单个音效出错时，游戏仍能运行', (t) => {
    const { createSound, events } = soundSimulator(t);
    t.mock.method(console, 'warn', () => {});
    assert.equal(createSound('assets/fruitPop.wav'), undefined);
    const broken = audioContext();
    Object.defineProperty(broken, 'src', {
        set() {
            throw new Error('文件不存在');
        }
    });
    const pop = audioContext();
    const retry = audioContext();
    const bamboo = audioContext();
    Object.defineProperty(bamboo, 'playbackRate', { writable: false });
    const queue = [broken, pop, retry, bamboo];
    globalThis.wx.createInnerAudioContext = () => queue.shift();
    const first = createSound('assets/fruitPop.wav');
    first.play();
    assert.equal(broken.destroyed, 1);
    first.play();
    const second = createSound('assets/tapBamboo.wav');
    const onError = pop.error;
    onError(new Error('解码失败'));
    first.play(1.2);
    onError(new Error('迟到的播放错误'));
    assert.equal(pop.destroyed, 1);
    assert.deepEqual(pop.rates, [1]);
    assert.equal(retry.destroyed, 0);
    assert.deepEqual(retry.rates, [1.2]);
    second.play(1.5);
    assert.deepEqual(bamboo.rates, [1]);
    bamboo.stop = () => {
        throw new Error('音频已停止');
    };
    events.get('Hide')();
    assert.equal(bamboo.destroyed, 1);
});

test('微信五主题按需加载，三连与入槽分声部，只回收空闲播放器', (t) => {
    const { createSound, stop } = soundSimulator(t);
    const created = [];
    globalThis.wx.createInnerAudioContext = () => {
        const audio = audioContext();
        created.push(audio);
        return audio;
    };
    const game = createJadeAudio(createSound, 'jade');
    for (const theme of ['jade', 'orchard', 'workshop', 'lantern', 'meadow']) {
        const before = created.length;
        game.setTheme(theme);
        assert.equal(created.length, before);
        for (let held = 0; held < 3; held++) game.play('select', held, 0);
        const taps = created.slice(before);
        assert.equal(taps.length, 6, theme);
        game.play('land', 0, 0);
        for (const tap of taps) {
            assert.equal(tap.stops, 0);
            assert.equal(tap.rates.length, 1);
        }

        // 首组尚在播放，其余物件依次自然结束，释放顺序不能抢占首组。
        for (let kind = 1; kind < 12; kind++) {
            game.play('land', 0, kind);
            game.play('hit', 1, kind);
            for (const audio of created) {
                if (taps.includes(audio) || audio.destroyed || audio.paused) continue;
                audio.paused = true;
                audio.end();
            }
        }
        assert.ok(created.filter((item) => !item.destroyed).length <= 16);
        assert.ok(taps.every((tap) => !tap.destroyed && !tap.stops));
        game.stop();
        const total = created.length;
        game.play('select', 0, 0);
        assert.equal(created.length, total);
        game.stop();
    }
    stop();
    for (const audio of created) {
        assert.equal(audio.destroyed, 1);
        assert.equal(audio.end, null);
        assert.equal(audio.error, null);
    }
});

test('微信快速点选动物时前一声逐渐压低，保留尾音和下一声的音量', (t) => {
    const { createSound } = soundSimulator(t);
    const timers = watchTimers(t);
    const voices = [];
    globalThis.wx.createInnerAudioContext = () => {
        const audio = audioContext();
        voices.push(audio);
        return audio;
    };
    let now = 0;
    t.mock.method(Date, 'now', () => now);
    const game = createJadeAudio(createSound, 'meadow');
    game.play('select', 0, 0);
    const kitten = voices.find((audio) => audio.src === 'assets/tapKitten.wav');
    const start = kitten.volume;
    now += 80;
    game.play('select', 0, 1);
    const puppy = voices.find((audio) => audio.src === 'assets/tapPuppy.wav');
    const next = puppy.volume;
    const target = start * 0.24;
    assert.ok(kitten.volume < start && kitten.volume > target);
    for (let step = 0; step < 5 && timers.size; step++) [...timers][0].fire();
    assert.ok(Math.abs(kitten.volume - target) < 1e-6);
    assert.equal(timers.size, 0);
    assert.equal(kitten.stops, 0);
    assert.equal(puppy.volume, next);
});

test('微信余响渐变在声道重用、自然结束、停止和销毁时取消，迟到回调不改新音量', (t) => {
    const { createSound } = soundSimulator(t);
    const timers = watchTimers(t);
    const audio = audioContext();
    globalThis.wx.createInnerAudioContext = () => audio;
    const sound = createSound('assets/tapKitten.wav');
    sound.play(1, 0.5);
    const start = audio.volume;
    sound.soften(0.24);
    const [old] = timers;
    sound.play();
    assert.equal(audio.volume, start);
    sound.soften(0.3);
    const renewed = audio.volume;
    old.fire();
    assert.equal(audio.volume, renewed);
    assert.equal(timers.size, 1);
    audio.end();
    assert.equal(timers.size, 0);
    sound.soften(0.25);
    assert.equal(timers.size, 0);
    for (const action of ['stop', 'dispose']) {
        sound.play(1, 0.7);
        sound.soften(0.2);
        const [pending] = timers;
        sound[action]();
        assert.equal(timers.size, 0);
        pending.fire();
        assert.equal(timers.size, 0);
    }
});

test('微信上一声的异步失败不打断重播，当前声失败后可重新创建', async (t) => {
    const { createSound } = soundSimulator(t);
    t.mock.method(console, 'warn', () => {});
    const first = audioContext();
    const next = audioContext();
    const queue = [first, next];
    globalThis.wx.createInnerAudioContext = () => queue.shift();
    const sound = createSound('assets/fruitPop.wav');
    const pending = [];
    first.play = () => new Promise((resolve, reject) => pending.push(reject));
    sound.play();
    sound.play();
    pending[0](new Error('上一声已结束'));
    await Promise.resolve();
    assert.equal(first.destroyed, 0);
    pending[1](new Error('当前声解码失败'));
    await Promise.resolve();
    assert.equal(first.destroyed, 1);
    sound.play();
    assert.deepEqual(next.rates, [1]);
});

test('微信按点选和撞击力度短振，缺少能力或调用失败时仍能操作', (t) => {
    let vibrate;
    simulator(t, null, (storage, redraw, loadImage, create, canvas, feedback) => {
        vibrate = feedback;
        return { resize() {} };
    });
    vibrate(9);
    const types = [];
    globalThis.wx.vibrateShort = ({ type, fail }) => {
        types.push(type);
        fail();
    };
    for (const duration of [0, NaN, 6, 16, 32]) vibrate(duration);
    assert.deepEqual(types, ['light', 'medium', 'heavy']);
    globalThis.wx.vibrateShort = () => {
        throw new Error('设备不支持振动');
    };
    vibrate(8);
});
