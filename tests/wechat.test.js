import test from 'node:test';
import assert from 'node:assert/strict';

import { start } from '../src/runtime/start.js';
import { createHost } from '../src/platforms/wechat.js';
import { createGame as createPengju } from '../src/games/slice/index.js';
import { createGame as createMarket } from '../src/games/market/index.js';
import { createGame } from '../src/games/rabbit/index.js';
import { hint, setup, exposed, resolve } from '../src/games/slice/utils/board.js';
import { tileAt, measure, positions, platePoint } from '../src/games/slice/render/layout.js';
import { createJadeAudio } from '../src/games/slice/utils/jadeAudio.js';

// 用确定的帧时钟模拟微信事件，单独验证没有 DOM 的运行环境。
function simulator(t, initial, factory = createGame, overrides = {}, rewarded = null) {
    const events = new Map();
    const frames = new Map();
    const text = [];
    const images = [];
    const records = new Map([['taotao-arcade:rabbit:v1', initial]]);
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
    if (rewarded) host.rewarded = rewarded;
    const stop = start(host, factory, 'rabbit');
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

    return { tap, draw, touch, events, frames, records, canvas, images, stop };
}

function assertUntimed(text) {
    assert.ok(!text.some((value) => /^\d+:\d{2}$/.test(value)));
    assert.ok(!text.includes('时 间 到'));
}

// 只比对盘中与槽内的牌心，不受背景动画和提示光效影响。
function checkPositions(game, board, layout) {
    const ctx = game.canvas.getContext('2d');
    const centers = [];
    ctx.translate = (x, y) => centers.push([x, y]);
    game.draw(1);
    delete ctx.translate;
    for (const [id, p] of positions(board, layout)) {
        assert.ok(
            centers.some(([x, y]) => x === p.x && y === p.y),
            `玉牌 ${id} 未出现在预期位置`
        );
    }
}

// 相邻堆叠可能遮住牌心，仅对确认能点中的目标模拟直接点牌。
function reachableTops(board, layout) {
    const poses = positions(board, layout);
    return exposed(board).filter((tile) => {
        const { x, y } = poses.get(tile.id);
        return tileAt(board, layout, x, y, poses) === tile;
    });
}

// 挑一张牌心被同摞暗牌盖住的明牌，在周围找出实际露出的部分。
function findOverlap(board, layout) {
    const poses = positions(board, layout);
    for (const center of poses.values()) {
        const lower = center.tile;
        if (lower.hidden) continue;
        const upper = tileAt(board, layout, center.x, center.y, poses);
        if (upper?.hidden !== 2 || upper.z <= lower.z) continue;
        if (upper.x !== lower.x || upper.y !== lower.y) continue;
        for (let x = center.x - 24; x <= center.x + 24; x += 6) {
            for (let y = center.y - 24; y <= center.y + 24; y += 6) {
                if (tileAt(board, layout, x, y, poses) === lower) {
                    return { lower, upper, center, edge: { x, y } };
                }
            }
        }
    }
    assert.fail('挑战关开局没有找到露角的下层明牌');
}

function assertChallengeReset({ draw, tap, records }, reason) {
    const failed = draw(2);
    assert.ok(failed.includes(reason));
    assert.ok(failed.includes('第 2 关  ·  挑战'));
    assert.ok(failed.includes('从第一关重来'));
    assert.ok(!failed.some((line) => line.includes('视频复活')));
    const progress = () => JSON.parse(records.get('taotao-arcade:rabbit:v1')).concealed;
    assert.deepEqual(progress(), { level: 0, unlocked: 0 });

    // 失败画面保留本局信息，进入选关和返回都不能解锁挑战关。
    assert.ok(tap(195, 370, 1).includes('通过第一关后解锁'));
    assert.ok(tap(195, 336, 1).includes('通过第一关后解锁'));
    assert.ok(tap(195, 449, 1).includes(reason));
    const restarted = tap(195, 324, 40);
    assert.ok(restarted.includes('剩 27 张'));
    assert.ok(restarted.includes('先收两张竹子'));
    assertUntimed(restarted);

    assert.ok(tap(358, 19, 1).includes('已暂停'));
    assert.ok(tap(195, 384, 1).includes('通过第一关后解锁'));
    assert.ok(tap(195, 336, 1).includes('通过第一关后解锁'));
    assert.deepEqual(progress(), { level: 0, unlocked: 0 });
}

test('碰局首关不限时，长时间停留后仍可连爆、暂停、撤回和重玩', async (t) => {
    t.mock.method(Math, 'random', () => 0);
    let now = 10000;
    t.mock.method(Date, 'now', () => now);
    const { images, touch, events, draw } = simulator(t, null, createPengju);
    for (const image of images) image.onload();
    await new Promise((resolve) => setImmediate(resolve));

    function click(x, y) {
        touch('TouchStart', x, y);
        touch('TouchEnd', x, y);
        return draw(1);
    }

    assertUntimed(draw(40));
    const layout = measure({ width: 390, height: 730, top: 68, bottom: 24, left: 0, right: 0 });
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
            assert.ok(text.includes('再收一张竹子'));
        }
    }
    now += 4000;
    events.get('Hide')();
    now += 105000;
    events.get('Show')();
    assert.ok(draw().includes('已暂停'));
    assertUntimed(click(195, 292));
    assertUntimed(draw(79));
    assert.ok(draw(46).some((text) => text.includes('消除 9 张')));
    assert.ok(click(107, 604).includes('已撤回'));
    assert.ok(click(358, 19).includes('已暂停'));
    assertUntimed(click(195, 338));
    assert.ok(draw(2).includes('先收两张竹子'));
});

test('碰局只预览明牌第三张，滑开或取消保留原盘，松手才引爆三连', async (t) => {
    t.mock.method(Math, 'random', () => 0);
    const game = simulator(t, null, createPengju);
    for (const image of game.images) image.onload();
    await new Promise((resolve) => setImmediate(resolve));
    game.draw(40);
    const layout = measure({ width: 390, height: 730, top: 68, bottom: 24, left: 0, right: 0 });
    let board = setup(0, () => 0);

    function point(name, id, offset = 0) {
        const tile = board.tiles.find((item) => item.id === id);
        const p = platePoint(tile, layout);
        game.touch(name, layout.left + p.x * layout.scale + offset, p.y * layout.scale);
    }

    function hasPreview(text) {
        // 常驻教学文案也提到松手引爆，只有预览主提示以这四字开头。
        return text.some((line) => line.startsWith('松手引爆'));
    }

    for (let i = 0; i < 6; i++) {
        const id = hint(board);
        point('TouchStart', id);
        point('TouchEnd', id);
        board = resolve(board, id).board;
        game.draw(12);
    }

    // 六槽中已有三对。半遮牌和全暗牌无论是否能配对，按住时都给出相同提示。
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

    const flower = hint(board);
    point('TouchStart', flower);
    assert.ok(hasPreview(game.draw(12)));
    point('TouchMove', flower, 36);
    assert.ok(!hasPreview(game.draw(1)));
    point('TouchEnd', flower);
    checkPositions(game, board, layout);

    point('TouchStart', flower);
    assert.ok(hasPreview(game.draw(12)));
    point('TouchCancel', flower);
    assert.ok(!hasPreview(game.draw(1)));
    checkPositions(game, board, layout);

    point('TouchStart', flower);
    assert.ok(hasPreview(game.draw(12)));
    point('TouchEnd', flower);
    assert.ok(!hasPreview(game.draw(1)));
    const result = game.draw(136);
    assert.ok(result.includes('剩 18 张'));
    assert.ok(result.some((line) => line.includes('消除 9 张')));
});

test('碰局清盘自动进挑战关并存档，首次点牌开始计时，五分钟超时后从首关重来', async (t) => {
    t.mock.method(Math, 'random', () => 0);
    let now = 10000;
    t.mock.method(Date, 'now', () => now);
    const game = simulator(t, null, createPengju);
    const { images, touch, draw, records } = game;
    for (const image of images) image.onload();
    await new Promise((resolve) => setImmediate(resolve));
    const layout = measure({ width: 390, height: 730, top: 68, bottom: 24, left: 0, right: 0 });

    function take(tile) {
        const p = platePoint(tile, layout);
        const x = layout.left + p.x * layout.scale;
        const y = p.y * layout.scale;
        touch('TouchStart', x, y);
        touch('TouchEnd', x, y);
    }

    let board = setup(0, () => 0);
    draw(40);
    while (board.tiles.length) {
        const id = hint(board);
        const tile = board.tiles.find((item) => item.id === id);
        take(tile);
        const result = resolve(board, id);
        board = result.board;
        if (result.status === 'won') assert.ok(!draw(1).includes('剩 129 张'));
        draw(result.steps[0].pair.length ? 44 * result.steps.length + 32 : 38);
    }

    // 不再派发触摸事件，等待最后一波连爆和下一关发牌完成。
    assert.ok(draw(45).includes('剩 129 张'));
    const saved = JSON.parse(records.get('taotao-arcade:rabbit:v1'));
    assert.deepEqual(saved.concealed, { level: 1, unlocked: 1 });

    // 挑战关滑过牌堆不启动计时，第一次真正收牌后才扣时间。
    const challenge = setup(1, () => 0);
    const first = reachableTops(challenge, layout).find((tile) => !tile.hidden);
    assert.ok(first, '挑战关开局应有可以直接收取的明牌');
    const p = platePoint(first, layout);
    touch('TouchStart', layout.left + p.x * layout.scale, p.y * layout.scale);
    touch('TouchMove', 195, 470);
    touch('TouchEnd', 195, 470);
    now += 310000;
    assert.ok(draw(1).includes('05:00'));
    take(first);
    draw(12);
    now += 3000;
    assert.ok(draw(1).includes('04:57'));
    now += 297000;
    assertChallengeReset(game, '时 间 到');
});

test('碰局超时复活可重试看视频，完整观看后原盘只续时一次', async (t) => {
    t.mock.method(Math, 'random', () => 0);
    let now = 10000;
    t.mock.method(Date, 'now', () => now);
    const results = ['skipped', 'error', 'completed'];
    const rewarded = {
        show: t.mock.fn(async () => results.shift()),
        dispose: t.mock.fn()
    };
    const initial = JSON.stringify({ concealed: { level: 1, unlocked: 1 } });
    const game = simulator(t, initial, createPengju, {}, rewarded);
    for (const image of game.images) image.onload();
    await new Promise((resolve) => setImmediate(resolve));
    assert.ok(game.draw(40).includes('05:00'));

    const layout = measure({ width: 390, height: 730, top: 68, bottom: 24, left: 0, right: 0 });
    const primaryY = (layout.height * 0.5 + 5) * layout.scale;
    const board = setup(1, () => 0);
    const first = reachableTops(board, layout).find((tile) => !tile.hidden);
    const p = platePoint(first, layout);
    game.tap(layout.left + p.x * layout.scale, p.y * layout.scale, 12);
    const collected = resolve(board, first).board;
    checkPositions(game, collected, layout);
    now += 300000;
    const failed = game.draw(2);
    assert.ok(failed.includes('时 间 到'));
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
    assertChallengeReset(game, '时 间 到');
    assert.equal(rewarded.show.mock.callCount(), 3);
    game.stop();
    assert.equal(rewarded.dispose.mock.callCount(), 1);
});

test('碰局第二关七槽满后重置存档，只能从第一关重来', async (t) => {
    t.mock.method(Math, 'random', () => 0);
    const initial = JSON.stringify({ concealed: { level: 1, unlocked: 1 } });
    const game = simulator(t, initial, createPengju);
    for (const image of game.images) image.onload();
    await new Promise((resolve) => setImmediate(resolve));
    assert.ok(game.draw(40).includes('剩 129 张'));
    const layout = measure({ width: 390, height: 730, top: 68, bottom: 24, left: 0, right: 0 });
    const board = setup(1, () => 0);
    assert.equal(new Set(board.tiles.map((tile) => tile.kind)).size, 12);
    const kinds = new Set();
    for (const tile of reachableTops(board, layout)) {
        if (kinds.has(tile.kind)) continue;
        kinds.add(tile.kind);
        const p = platePoint(tile, layout);
        game.tap(layout.left + p.x * layout.scale, p.y * layout.scale, 40);
        if (kinds.size === 7) break;
    }
    assert.equal(kinds.size, 7);
    assertChallengeReset(game, '七 槽 已 满');
});

test('碰局点露角能拿下层明牌，撤回后点重叠处只盲选上层暗牌', async (t) => {
    t.mock.method(Math, 'random', () => 0);
    const initial = JSON.stringify({ concealed: { level: 1, unlocked: 1 } });
    const game = simulator(t, initial, createPengju);
    for (const image of game.images) image.onload();
    await new Promise((resolve) => setImmediate(resolve));
    game.draw(40);
    const layout = measure({ width: 390, height: 730, top: 68, bottom: 24, left: 0, right: 0 });
    const board = setup(1, () => 0);
    const { lower, upper, center, edge } = findOverlap(board, layout);
    game.tap(layout.left + edge.x * layout.scale, edge.y * layout.scale, 12);
    checkPositions(game, resolve(board, lower).board, layout);

    assert.ok(game.tap(107, 604, 1).includes('已撤回'));
    checkPositions(game, board, layout);
    const text = game.tap(layout.left + center.x * layout.scale, center.y * layout.scale, 3);
    assert.ok(text.includes('盲选揭晓'));
    game.draw(40);
    checkPositions(game, resolve(board, upper).board, layout);
});

test('碰局滑走或滑回都不移牌、不入槽，原位仍可盲选和撤回', async (t) => {
    t.mock.method(Math, 'random', () => 0);
    const game = simulator(t, null, createPengju);
    const { images, touch, draw } = game;
    for (const image of images) image.onload();
    await new Promise((resolve) => setImmediate(resolve));
    draw(40);
    const layout = measure({ width: 390, height: 730, top: 68, bottom: 24, left: 0, right: 0 });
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
    assert.ok(draw(1).includes('先收两张竹子'));
    for (const end of [other, secret]) {
        point('TouchStart', secret);
        point('TouchMove', other);
        if (end === secret) point('TouchMove', secret);
        point('TouchEnd', end);
        const text = draw(40);
        assertUntimed(text);
        assert.ok(text.includes('先收两张竹子'));
        checkPositions(game, board, layout);
    }

    touch('TouchStart', 107, 604);
    touch('TouchEnd', 107, 604);
    assert.ok(draw(1).includes('还没有可以撤回的操作'));
    assert.ok(draw(1).includes('2'));
    point('TouchStart', secret);
    point('TouchEnd', secret);
    assert.ok(draw(3).includes('盲选揭晓'));
    assert.ok(draw(13).includes('翻开入槽'));
    assert.ok(draw(17).some((text) => text.includes('第三张决定爆点')));
    touch('TouchStart', 107, 604);
    touch('TouchEnd', 107, 604);
    assert.ok(draw(1).includes('已撤回'));
});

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
    const meow = audioContext();
    const queue = [pop, meow];
    globalThis.wx.createInnerAudioContext = () => queue.shift();
    const first = createSound('./assets/pop.wav');
    const second = createSound('assets/meow.wav');
    assert.equal(queue.length, 2);
    first.play(1.3);
    first.play();
    second.play();
    assert.equal(pop.src, 'assets/pop.wav');
    assert.equal(meow.src, 'assets/meow.wav');
    assert.equal(pop.obeyMuteSwitch, undefined);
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
    const retry = audioContext();
    const meow = audioContext();
    Object.defineProperty(meow, 'playbackRate', { writable: false });
    const queue = [broken, pop, retry, meow];
    globalThis.wx.createInnerAudioContext = () => queue.shift();
    const first = createSound('assets/pop.wav');
    first.play();
    assert.equal(broken.destroyed, 1);
    first.play();
    const second = createSound('assets/meow.wav');
    const onError = pop.error;
    onError(new Error('解码失败'));
    first.play(1.2);
    onError(new Error('迟到的播放错误'));
    assert.equal(pop.destroyed, 1);
    assert.deepEqual(pop.rates, [1]);
    assert.equal(retry.destroyed, 0);
    assert.deepEqual(retry.rates, [1.2]);
    second.play(1.5);
    assert.deepEqual(meow.rates, [1]);
    meow.stop = () => {
        throw new Error('音频已停止');
    };
    events.get('Hide')();
    assert.equal(meow.destroyed, 1);
});

test('微信四主题按需加载，三连与入槽分声部，只回收空闲播放器', (t) => {
    const { createSound, stop } = soundSimulator(t);
    const created = [];
    globalThis.wx.createInnerAudioContext = () => {
        const audio = audioContext();
        created.push(audio);
        return audio;
    };
    const game = createJadeAudio(createSound, 'jade');
    for (const theme of ['jade', 'orchard', 'workshop', 'lantern']) {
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

test('微信上一声的异步失败不打断重播，当前声失败后可重新创建', async (t) => {
    const { createSound } = soundSimulator(t);
    t.mock.method(console, 'warn', () => {});
    const first = audioContext();
    const next = audioContext();
    const queue = [first, next];
    globalThis.wx.createInnerAudioContext = () => queue.shift();
    const sound = createSound('assets/pop.wav');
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
