import test from 'node:test';
import assert from 'node:assert/strict';

import { openSlice, introRoute } from './utils/sliceHost.js';
import { setup, resolve } from '../src/games/slice/utils/board.js';
import { newFusion } from '../src/games/slice/utils/fusion.js';
import { themes } from '../src/games/slice/config/themes.js';
import { newMission } from '../src/games/slice/utils/mission.js';
import { clearPercent } from '../src/games/slice/utils/records.js';
import { readChallenge, saveChallenge } from '../src/games/slice/utils/challengeSave.js';

function startChallenge(options = {}) {
    const state = {
        theme: 'orchard',
        board: setup(1, () => 0),
        canRevive: true,
        uses: { undo: 1, hint: 1, shuffle: 1 },
        mission: newMission(),
        freeze: 0,
        guide: null,
        fusion: newFusion('orchard'),
        best: 0,
        score: 0,
        started: true,
        left: 280,
        earned: '',
        ...options
    };
    return { challenge: saveChallenge(state, 0, []) };
}

async function challenge(t, rewarded = { demo: true }, saved = startChallenge()) {
    const host = await openSlice(t, null, { saved, rewarded });
    assert.ok(host.frame.labels.includes('已暂停'));
    host.tap(195, 319);
    return host;
}

function choose(host, id) {
    const item = host.frame.items.find((p) => p.tile.id === id);
    host.tap(item.x, item.y);
}

function fill(host) {
    const kinds = new Set();
    for (const p of host.frame.items.toReversed()) {
        if (p.tile.hidden || kinds.has(p.tile.kind)) continue;
        if (
            host.frame.items.some(
                (item) => item.z > p.z && Math.hypot(item.x - p.x, item.y - p.y) < item.size * 0.12
            )
        )
            continue;
        kinds.add(p.tile.kind);
        choose(host, p.tile.id);
        if (kinds.size === 7) break;
        host.advance(350);
    }
    assert.equal(kinds.size, 7);
}

test('同类靠拢后读档保持相邻，撤回按最后一次点击退回物件', async (t) => {
    const host = await challenge(t);
    const { frame, tap, advance } = host;
    const order = () =>
        frame.items
            .filter((item) => item.y > 500)
            .sort((a, b) => a.x - b.x)
            .map((item) => item.tile.id);

    // 葡萄、西瓜、葡萄。两颗葡萄在左，最后收取的葡萄在中间。
    for (const id of [177, 176, 179]) {
        choose(host, id);
        advance(80);
    }
    advance(550);
    assert.deepEqual(order(), [177, 179, 176]);
    assert.deepEqual(
        frame.saved.challenge.move.board.tray.map((item) => item.id),
        [177, 176, 179]
    );
    await host.reload();
    tap(195, 319);
    assert.deepEqual(order(), [177, 179, 176]);
    tap(103, 641);
    assert.deepEqual(order(), [177, 176]);
    assert.ok(frame.items.some((item) => item.tile.id === 179 && item.y < 500));
});

test('暂停重开或回大厅须确认，取消不丢盘面，放弃只登记一次并锁定第二关', async (t) => {
    const host = await challenge(t);
    const { frame, tap, advance } = host;
    choose(host, 123);
    advance(1600);
    tap(366, 20);
    assert.ok(!frame.labels.includes('选择难度'));
    tap(195, 367);
    assert.ok(frame.labels.includes('放弃当前挑战？'));
    tap(195, 367);
    assert.ok(frame.labels.includes('已暂停'));
    const before = frame.saved.challenge;
    await host.reload();
    tap(195, 319);
    assert.deepEqual(frame.saved.challenge.move.board, before.move.board);
    assert.equal(frame.saved.challenge.left, before.left);
    tap(366, 20);
    tap(195, 463);
    assert.ok(frame.labels.includes('放弃并返回大厅'));
    tap(195, 367);
    tap(195, 367);
    tap(195, 415);
    advance(1400);
    assert.ok(frame.labels.includes('第 1 关'));
    assert.equal(frame.saved.fruitStats.runs.length, 1);
    assert.equal(frame.saved.challenge, undefined);
    assert.deepEqual(frame.saved.concealed, { level: 0, unlocked: 0 });
    await host.reload();
    assert.equal(frame.saved.fruitStats.runs.length, 1);
});

test('没有可用广告时超时立即入榜，重开和刷新不重复计分', async (t) => {
    // 回归原有漏记场景，清掉 15 个、得分 1900，超时应立即记下 8% 的进度。
    let board = setup(1, () => 0);
    for (let kind = 0; kind < 5; kind++) {
        for (let i = 0; i < 3; i++) {
            const tile = board.tiles.find((item) => item.kind === kind);
            board = resolve(board, tile).board;
        }
    }
    const host = await challenge(t, null, startChallenge({ board, score: 1900, best: 3, left: 2 }));
    const { frame, tap, advance } = host;
    advance(2100);
    assert.ok(frame.labels.includes('时间到'));
    assert.equal(frame.saved.fruitStats.todayBest, 8);
    const [run] = frame.saved.fruitStats.runs;
    assert.equal(run.percent, 8);
    assert.equal(run.score, 1900);
    assert.equal(run.best, 3);
    assert.equal(frame.saved.fruitStats.runs.length, 1);
    assert.equal(frame.saved.challenge, undefined);
    tap(195, 352);
    await host.reload();
    assert.equal(frame.saved.fruitStats.runs.length, 1);
});

test('待复活时直接重试第二关，旧局只结算一次，新局读档保留完整时间和复活机会', async (t) => {
    const host = await challenge(t, { demo: true }, startChallenge({ left: 2 }));
    const { frame, tap, advance } = host;
    advance(2100);
    assert.ok(frame.labels.includes('时间到'));
    assert.ok(frame.labels.includes('重试第二关'));
    assert.equal(frame.saved.fruitStats.runs.length, 0);
    tap(195, 400);
    advance(1800);
    assert.ok(frame.labels.includes('第 2 关'));
    assert.equal(frame.saved.fruitStats.runs.length, 1);
    const fresh = frame.saved.challenge;
    assert.equal(fresh.started, false);
    assert.equal(fresh.left, 300);
    assert.equal(fresh.canRevive, true);
    await host.reload();
    assert.ok(frame.labels.includes('已暂停'));
    assert.equal(frame.saved.fruitStats.runs.length, 1);
    assert.deepEqual(frame.saved.challenge.move.board, fresh.move.board);
});

test('第七件入槽时切后台立即失败，刷新保留领奖选择，复活只腾三格且不能再次复活', async (t) => {
    const host = await challenge(t, { demo: true }, startChallenge({ left: 15 }));
    const { frame, tap, game, advance } = host;
    fill(host);
    game.suspend();
    advance(50);
    assert.ok(frame.labels.includes('七槽已满'));
    assert.equal(frame.saved.fruitStats.runs.length, 0);
    const before = frame.saved.challenge;
    assert.equal(before.move.board.tray.length, 7);
    await host.reload();
    assert.ok(frame.labels.includes('七槽已满'));
    advance(450);
    tap(195, 352);
    advance(3150);
    assert.ok(frame.labels.includes('继续挑战'));
    const revived = frame.saved.challenge;
    assert.deepEqual(revived.move.board.tray, before.move.board.tray.slice(0, 4));
    assert.equal(revived.canRevive, false);
    assert.ok(before.left < 30);
    assert.equal(revived.left, 30);
    assert.equal(revived.history.length, 0);
    await host.reload();
    assert.ok(frame.labels.includes('继续挑战'));
    tap(195, 352);
    assert.deepEqual(frame.saved.challenge.move.board, revived.move.board);
    host.advance(31000);
    assert.ok(frame.labels.includes('时间到'));
    assert.ok(!frame.labels.some((s) => s.includes('视频复活')));
    assert.equal(frame.saved.fruitStats.runs.length, 1);
});

test('视频中断只恢复到待复活页，续时和已用道具在重载时保持，离线期间不扣时', async (t) => {
    const host = await challenge(t, { demo: true }, startChallenge({ left: 5 }));
    const { frame, tap, advance } = host;
    tap(195, 641);
    advance(5500);
    const before = frame.saved.challenge;
    assert.equal(before.uses.hint, 0);
    tap(195, 352);
    advance(500);
    await host.reload();
    assert.ok(frame.labels.includes('时间到'));
    assert.equal(frame.saved.fruitStats.runs.length, 0);
    advance(450);
    tap(195, 352);
    advance(3100);
    assert.equal(frame.saved.challenge.left, 60);
    assert.deepEqual(frame.saved.challenge.move.board, before.move.board);
    assert.equal(frame.saved.challenge.uses.hint, 0);
    await host.reload();
    tap(195, 352);
    advance(10500);
    const active = await host.reload();
    advance(10000);
    assert.ok(frame.labels.includes('已暂停'));
    tap(195, 319);
    assert.ok(frame.labels.includes('00:50'));
    active.suspend();
    await host.reload();
    tap(195, 319);
    advance(51000);
    assert.equal(frame.saved.challenge, undefined);
    assert.equal(frame.saved.fruitStats.runs.length, 1);
});

test('三消冲击中退出重进只结算一次，支持继续撤回', async (t) => {
    const host = await challenge(t);
    const { frame, tap, advance } = host;
    for (const id of [149, 179, 177]) {
        choose(host, id);
        advance(400);
    }
    assert.equal(frame.saved.challenge.pending, 177);
    await host.reload();
    tap(195, 319);
    advance(5000);
    const done = frame.saved.challenge;
    assert.equal(done.move.board.tiles.length, 177);
    assert.equal(done.move.score, 100);
    assert.equal(done.move.mission.kinds.length, 1);
    await host.reload();
    tap(195, 319);
    tap(103, 641);
    assert.equal(frame.saved.challenge.move.board.tray.length, 2);
    assert.equal(frame.saved.challenge.move.score, 0);
    assert.equal(frame.saved.challenge.uses.undo, 0);
});

test('萌爪森林开袋过程中重进只奖励一次撤回，撤回后重放不重复发奖', async (t) => {
    const theme = 'meadow';
    const mission = newMission();
    mission.picked = new Set([1, 2, 3, 4]);
    const saved = startChallenge({ theme, mission, fusion: newFusion(theme) });
    const host = await challenge(t, null, saved);
    const { frame, tap, advance } = host;
    for (const id of [149, 179, 177]) {
        choose(host, id);
        advance(400);
    }
    assert.equal(frame.saved.challenge.pending, 177);
    assert.equal(frame.saved.challenge.uses.undo, 1);
    await host.reload();
    tap(195, 319);
    advance(5000);
    const restored = frame.saved.challenge;
    assert.equal(restored.theme, theme);
    assert.equal(restored.move.mission.picked.length, 6);
    assert.equal(restored.earned, '撤回');
    assert.equal(restored.uses.undo, 2);
    tap(103, 641);
    assert.equal(frame.saved.challenge.move.mission.picked.length, 4);
    choose(host, 177);
    advance(5000);
    assert.equal(frame.saved.challenge.uses.undo, 1);
});

test('待复活页重进静默显示，放弃直接回大厅只记一次', async (t) => {
    const effects = [];
    const { frame, tap, reload } = await openSlice(t, null, {
        saved: startChallenge({ left: 0 }),
        rewarded: { demo: true },
        createSound: (path) => ({ play: () => effects.push(path), stop() {} }),
        vibrate: (ms) => effects.push(ms)
    });
    assert.ok(frame.labels.includes('时间到'));
    assert.deepEqual(effects, []);
    tap(195, 496);
    assert.equal(frame.saved.fruitStats.runs.length, 1);
    assert.equal(frame.saved.challenge, undefined);
    await reload();
    assert.ok(frame.labels.includes('开始挑战'));
    assert.equal(frame.saved.fruitStats.runs.length, 1);
});

test('损坏的盘面、历史和无效任务数据不会覆盖旧的本机战绩', () => {
    const data = startChallenge().challenge;
    assert.ok(readChallenge(data));
    assert.deepEqual(readChallenge({ ...data, history: [null] }).history, []);
    assert.equal(readChallenge({ ...data, move: { ...data.move, mission: {} } }), null);
    data.move.board.tiles[1].id = data.move.board.tiles[0].id;
    assert.equal(readChallenge(data), null);
});

test('六个不同单件超时后退两件，各主题均可按金圈连续点击，刷新后还能接着消', async (t) => {
    for (const theme of Object.keys(themes)) {
        let board = setup(1, () => 0);
        for (const id of [177, 180, 176, 174, 175, 145]) {
            const tile = board.tiles.find((t) => t.id === id);
            board = resolve(board, tile).board;
        }
        const saved = startChallenge({ board, left: 0, theme, fusion: newFusion(theme) });
        const host = await openSlice(t, null, { saved, rewarded: { demo: true } });
        const { tap, frame, advance } = host;
        assert.ok(frame.labels.some((v) => v.includes('腾两格')));
        advance(450);
        tap(195, 352);
        advance(3050);
        const revived = frame.saved.challenge;
        assert.equal(revived.left, 60);
        assert.equal(revived.move.board.tray.length, 4);
        const path = revived.move.revivePath;
        assert.ok(path.length >= 1);
        tap(195, 352);
        tap(195, 641);
        assert.equal(frame.saved.challenge.uses.hint, 1);
        for (const [i, id] of path.entries()) {
            if (i === 1) {
                await host.reload();
                tap(195, 319);
            }
            advance(100);
            assert.equal(frame.saved.challenge.move.guide, id);
            choose(host, id);
            advance(420);
        }
        advance(6000);
        assert.ok(frame.saved.challenge.move.score >= 100, theme);
        assert.equal(frame.saved.challenge.move.revivePath.length, 0);
        assert.equal(frame.saved.challenge.canRevive, false);
    }
});

test('触屏广告在面板稳定后、同一按钮内按下抬起才请求，不误触、不连播、允许取消', async (t) => {
    const calls = [];
    const rewarded = {
        show: () => new Promise((resolve) => calls.push(resolve)),
        cancel: () => calls.at(-1)('cancelled')
    };
    const music = { play: t.mock.fn(), pause: t.mock.fn(), dispose() {} };
    const { game, tap, frame, advance } = await openSlice(t, null, {
        saved: startChallenge({ left: 1 }),
        rewarded,
        createMusic: () => music
    });
    tap(195, 319);
    assert.equal(music.play.mock.callCount(), 1);
    const press = (type, x = 195, y = 352) => game.input({ type, x, y });
    advance(1000);
    assert.ok(!game.hit(195, 352));
    press('down');
    advance(410);
    press('up');
    assert.equal(calls.length, 0);
    press('down');
    press('move', 330);
    press('up');
    press('down');
    press('cancel');
    press('up');
    assert.equal(calls.length, 0);
    press('down');
    assert.equal(calls.length, 0);
    press('up');
    press('down');
    press('up');
    assert.equal(calls.length, 1);
    assert.equal(music.pause.mock.callCount(), 1);
    tap(195, 451);
    await new Promise(setImmediate);
    advance(500);
    assert.equal(music.play.mock.callCount(), 2);
    assert.ok(frame.labels.includes('已取消，复活机会保留'));
    assert.equal(frame.saved.challenge.canRevive, true);
    tap(195, 352);
    assert.equal(calls.length, 2);
    calls[1]('completed');
    await new Promise(setImmediate);
    advance(50);
    assert.ok(frame.labels.includes('复活成功'));
    assert.equal(frame.saved.challenge.left, 60);
    assert.equal(frame.saved.challenge.canRevive, false);
});

test('复活主档写入失败时取较新的备用档，结算后不会回到旧的待复活页面', async (t) => {
    const options = { saved: startChallenge({ left: 0 }), rewarded: { demo: true } };
    const { tap, advance, frame, reload } = await openSlice(t, null, options);
    advance(460);
    tap(195, 352);
    options.primaryFailed = true;
    advance(3100);
    assert.equal(frame.saved.challenge.canRevive, true);
    assert.equal(frame.backup.challenge.canRevive, false);
    options.primaryFailed = false;
    await reload();
    assert.ok(frame.labels.includes('复活成功'));
    tap(195, 352);
    advance(61000);
    assert.equal(frame.saved.fruitStats.runs.length, 1);
    assert.equal(frame.backup.challenge, undefined);
    frame.saved = null;
    await reload();
    assert.ok(frame.labels.includes('开始挑战'));
    assert.equal(frame.backup.fruitStats.runs.length, 1);
});

test('复活双写失败提示重试，支持自动补写、主动重试和切后台补写', async (t) => {
    for (const retry of ['auto', 'manual', 'hide']) {
        const options = { saved: startChallenge({ left: 0 }), rewarded: { demo: true } };
        const { tap, advance, game, frame, reload } = await openSlice(t, null, options);
        advance(500);
        tap(195, 352);
        options.writeFailed = true;
        advance(3050);
        assert.ok(frame.labels.includes('点此重试'));
        options.writeFailed = false;
        if (retry === 'manual') tap(290, 111);
        if (retry === 'auto') advance(1100);
        if (retry === 'hide') game.suspend();
        assert.equal(frame.saved.challenge.canRevive, false);
        assert.equal(frame.saved.challenge.left, 60);
        await reload();
        assert.ok(frame.labels.includes('复活成功'));
    }
});

test('两个槽都拒写时暂不请求视频，保留免费重开，恢复写入后再由玩家主动选择', async (t) => {
    const options = {
        saved: startChallenge({ left: 0 }),
        rewarded: { demo: true },
        writeFailed: true
    };
    const { game, advance, tap, frame } = await openSlice(t, null, options);
    advance(550);
    assert.equal(game.hit(195, 352), false);
    assert.ok(game.hit(195, 400));
    assert.ok(frame.labels.includes('请先重试存档，以免丢失复活奖励'));
    options.writeFailed = false;
    tap(290, 111);
    advance(500);
    assert.ok(game.hit(195, 352));
    assert.ok(frame.labels.includes('时间到'));
    assert.ok(!frame.labels.includes('浏览器模拟视频'));
});

test('同批次主档盘面损坏能用备份续玩，后续完结不回滚到先前的复活记录', async (t) => {
    const { frame, advance, tap, reload } = await openSlice(t, null, {
        saved: startChallenge({ left: 0 }),
        rewarded: { demo: true }
    });
    advance(500);
    tap(195, 352);
    advance(3150);
    const board = frame.backup.challenge.move.board;
    frame.saved.challenge.move.board.tiles = [];
    await reload();
    assert.ok(frame.labels.includes('复活成功'));
    tap(195, 352);
    assert.deepEqual(frame.saved.challenge.move.board, board);
    const old = frame.backup;
    advance(61000);
    frame.backup = old;
    await reload();
    assert.ok(frame.labels.includes('开始挑战'));
    assert.equal(frame.saved.fruitStats.runs.length, 1);
});

test('微信第二关分包断网保留原局，网络恢复后重试不回大厅或扣时', async (t) => {
    t.mock.method(console, 'warn', () => {});
    const theme = 'lantern';
    const saved = startChallenge({ theme, fusion: newFusion(theme) });
    const files = [];
    let offline = true;
    async function loadImage(path) {
        files.push(path);
        if (offline) throw new Error('断网');
        return { path, width: 1200, height: 900 };
    }

    loadImage.onDemand = true;
    const host = await openSlice(t, null, { saved, loadImage, openLobby: false });
    host.advance(12000);
    assert.ok(host.frame.labels.includes('重试原局'));
    assert.deepEqual(host.frame.saved, saved);
    assert.ok(!files.includes('assets/kitchen.webp'));

    offline = false;
    host.tap(195, 346);
    await new Promise((resolve) => setImmediate(resolve));
    host.advance(100);
    assert.ok(host.frame.labels.includes('健康游戏忠告'));
    host.tap(69, 507);
    host.advance(5000);
    host.game.suspend();
    host.tap(195, host.view.height - 48);
    assert.ok(host.frame.labels.includes('进入游戏'));
    host.tap(195, host.view.height - 48);
    assert.ok(host.frame.labels.includes('已暂停'));
    assert.ok(host.frame.labels.includes('04:40'));
    assert.ok(files.includes('assets/town.webp'));
});

function offlineImages(t, theme) {
    t.mock.method(console, 'warn', () => {});
    const blocked = new Set(['assets/' + themes[theme].hall + '.webp']);
    async function loadImage(path) {
        if (blocked.has(path)) throw new Error('断网');
        return { path, width: 1200, height: 900 };
    }

    loadImage.onDemand = true;
    return { blocked, loadImage };
}

async function loadAt(host, y) {
    host.tap(195, y);
    await new Promise(setImmediate);
    host.advance(50);
}

for (const theme of Object.keys(themes).filter((key) => key !== 'orchard')) {
    test(themes[theme].name + '断网可以临时玩果园，重试原局不丢盘面、设置和时间', async (t) => {
        const { blocked, loadImage } = offlineImages(t, theme);
        const saved = startChallenge({ theme, fusion: newFusion(theme) });
        const original = JSON.parse(JSON.stringify(saved.challenge));
        saved.concealed = { level: 1, unlocked: 1 };
        saved.theme = theme;
        const host = await openSlice(t, null, { saved, loadImage, openLobby: false });
        const { game, frame, tap, advance } = host;
        assert.ok(frame.labels.includes('原局已保留'));
        assert.equal(game.hit(195, 285), false);
        game.input({ type: 'down', x: 195, y: 399 });
        game.input({ type: 'cancel' });
        game.input({ type: 'up', x: 195, y: 399 });
        advance(100);
        assert.ok(frame.labels.includes('先玩晴日果园'));

        blocked.add('assets/kitchen.webp');
        await loadAt(host, 399);
        assert.ok(frame.labels.includes('重试原局'));
        assert.deepEqual(frame.saved, saved);
        blocked.delete('assets/kitchen.webp');
        await loadAt(host, 399);
        assert.ok(frame.labels.includes('健康游戏忠告'));
        tap(195, 645);
        assert.ok(frame.labels.includes('果园临时挑战'));
        assert.ok(frame.labels.includes('继续' + themes[theme].name + ' · 第二关'));
        game.input({ type: 'down', x: 300, y: 469 });
        game.input({ type: 'up', x: 85, y: 469 });
        assert.equal(game.backdrop.path, 'assets/kitchen.webp');
        await loadAt(host, 469);
        assert.ok(frame.labels.includes('原局暂时无法加载，请稍后重试'));

        tap(195, 532);
        advance(1900);
        choose(host, 23);
        advance(600);
        tap(366, 20);
        tap(133, 463);
        assert.equal(frame.saved.muted, true);
        assert.equal(frame.saved.musicMuted, false);
        tap(257, 463);
        tap(195, 511);
        assert.ok(frame.labels.includes('果园临时挑战'));
        assert.deepEqual(frame.saved.challenge, original);
        assert.deepEqual(frame.saved.concealed, saved.concealed);
        assert.equal(frame.saved.theme, theme);
        assert.equal(frame.saved.muted, true);
        assert.equal(frame.saved.musicMuted, true);

        blocked.clear();
        await loadAt(host, 469);
        assert.equal(game.backdrop.path, 'assets/' + themes[theme].hall + '.webp');
        assert.ok(frame.labels.includes('已暂停'));
        advance(3500);
        assert.ok(frame.labels.includes('04:40'));
        tap(195, 319);
        assert.deepEqual(frame.saved.challenge.move.board, saved.challenge.move.board);
        assert.equal(frame.saved.fruitStats.runs.length, 0);
        assert.equal(frame.saved.muted, true);
        assert.equal(frame.saved.musicMuted, true);
    });
}

test('从同批次备份断网续局，果园写入后重启仍能恢复原来的复活奖励', async (t) => {
    const theme = 'jade';
    const { blocked, loadImage } = offlineImages(t, theme);
    const saved = startChallenge({ theme, fusion: newFusion(theme), screen: 'revived' });
    saved.revision = 5;
    const host = await openSlice(t, null, { saved, loadImage });
    const { frame, reload, tap, advance } = host;
    frame.backup = JSON.parse(JSON.stringify(saved));
    frame.saved.challenge.move.board.tiles = [];
    const game = await reload();
    await loadAt(host, 399);
    tap(195, 532);
    advance(1900);
    game.suspend();
    assert.deepEqual(frame.saved.challenge, frame.backup.challenge);
    assert.ok(frame.saved.revision > 5);
    blocked.clear();
    await reload();
    assert.ok(frame.labels.includes('复活成功'));
    assert.ok(frame.labels.includes('04:40'));
});

test('果园临时挑战打到第二关并失败，只记一次战绩，不给广告、不覆写原局', async (t) => {
    const theme = 'workshop';
    const { blocked, loadImage } = offlineImages(t, theme);
    const saved = startChallenge({ theme, fusion: newFusion(theme), left: 73 });
    const original = JSON.parse(JSON.stringify(saved.challenge));
    const host = await openSlice(t, null, { saved, loadImage, rewarded: { demo: true } });
    const { tap, frame, advance, reload } = host;
    await loadAt(host, 399);
    tap(195, 532);
    advance(1800);
    host.replay(introRoute);
    advance(1500);
    assert.ok(frame.labels.includes('05:00'));
    assert.deepEqual(frame.backup.challenge, original);
    fill(host);
    advance(1000);
    assert.ok(frame.labels.includes('七槽已满'));
    assert.ok(!frame.labels.some((text) => text.includes('视频')));
    assert.deepEqual(frame.saved.challenge, original);
    assert.deepEqual(frame.backup.challenge, original);
    assert.equal(frame.saved.fruitStats.runs.length, 1);
    assert.equal(frame.saved.fruitStats.runs[0].theme, 'orchard');
    blocked.clear();
    await reload();
    assert.ok(frame.labels.includes('已暂停'));
    assert.ok(frame.labels.includes('01:13'));
    assert.equal(frame.saved.fruitStats.runs.length, 1);
});

test('旧版无总数的续局沿用 129 件进度，拒绝跨版本快照和异常总数', () => {
    const current = startChallenge().challenge;
    const legacy = structuredClone(current);
    const board = legacy.move.board;
    delete board.total;
    board.tiles = board.tiles
        .slice(0, 114)
        .map((tile, i) => ({ ...tile, kind: Math.floor(i / 3) % 12 }));
    assert.equal(clearPercent(readChallenge(legacy).state.board), 11);
    assert.equal(clearPercent(readChallenge(current).state.board), 0);
    legacy.history = [current.move];
    assert.equal(readChallenge(legacy).history.length, 0);
    current.move.board.total = 181;
    assert.equal(readChallenge(current), null);
});

test('旧版爆破中断后按五层落点重演，不因新增滑落多触发一波连爆', async (t) => {
    // 旧盘剩 27 件，槽里有三对。首发版点 7 后只有 23 接力，27 不会补齐第三对。
    const tray = [0, 0, 1, 1, 2, 2].map((kind, i) => ({ id: i + 1, kind, hidden: 0 }));
    const tiles = [];
    function stack(x, y, ...kinds) {
        for (const [z, kind] of kinds.entries()) {
            const id = tray.length + tiles.length + 1;
            const hidden = [8, 16, 23].includes(id) ? 2 : 0;
            tiles.push({ id, kind, x, y, z, hidden });
        }
    }

    stack(0, 0, 0);
    stack(2, 0, 8, 3, 7, 6, 7);
    stack(-2, 0, 8, 6, 5, 3);
    stack(0, -1, 4);
    stack(0, 1, 5);
    stack(1, 1, 5);
    stack(1, -1, 4);
    stack(-1, 1, 7);
    stack(-1, -1, 6);
    stack(1, 0, 1);
    stack(0, 2, 3);
    stack(0, -2, 8);
    stack(-1, 0, 4);
    stack(2, 1, 2);
    const saved = startChallenge({ board: { level: 1, blastSeed: 456, tiles, tray } });
    saved.challenge.pending = 7;
    const { advance, frame } = await challenge(t, null, saved);
    advance(10000);
    assert.equal(frame.saved.challenge.pending, undefined);
    const { best, board } = frame.saved.challenge.move;
    assert.equal(best, 2);
    assert.deepEqual(
        board.tray.map((tile) => tile.id),
        [5, 6]
    );
    const landed = board.tiles.find((tile) => tile.id === 22);
    assert.deepEqual([landed.x, landed.y, landed.z], [-2, 0, 4]);
    assert.equal(clearPercent(board), 83);
});
