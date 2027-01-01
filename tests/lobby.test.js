import test from 'node:test';
import assert from 'node:assert/strict';

import { openSlice } from './utils/sliceHost.js';
import { lobbyAt, nextTheme, themeDirection } from '../src/games/slice/render/lobby.js';
import { recordRun, readRecords } from '../src/games/slice/utils/records.js';

const order = ['orchard', 'jade', 'workshop', 'lantern', 'meadow'];

test('大厅只保留齿轮热区，原分享和适龄位置不再响应点击', () => {
    for (const h of [670, 734, 888]) {
        for (const x of [172, 220, 234, 274, 300, 326]) {
            assert.equal(lobbyAt(x, 34, h), null);
        }
        assert.equal(lobbyAt(358, 34, h), 'settings');
        assert.equal(lobbyAt(336, 34, h), 'settings');
        assert.equal(lobbyAt(358, 56, h), 'settings');
        assert.equal(lobbyAt(358, 62, h), null);
    }
});

test('跨零点时大厅保持可操作，标题和日期不触发额外场景', async (t) => {
    const { game, frame, advance } = await openSlice(t);
    const midnight = new Date(2027, 0, 1).getTime();
    let now = midnight - 5000;
    t.mock.method(Date, 'now', () => now);
    advance(1500);
    assert.ok(frame.labels.some((text) => text.startsWith('今日挑战')));
    for (const x of [130, 163, 261]) assert.equal(game.hit(x, 88), false);
    now = midnight;
    advance(5500);
    assert.ok(game.clubButton);
    assert.ok(game.hit(195, 552));
    assert.equal(frame.saved, null);
});

test('旧活动存档只显示常规成就，下次保存保留战绩和设置', async (t) => {
    const fruitStats = readRecords({ best: 5, wins: 2, seen: [1, 4, 7] });
    const saved = {
        newYear2027: { badges: order, witness: true },
        fruitStats,
        muted: true,
        musicMuted: false
    };
    const { game, frame, tap } = await openSlice(t, null, { saved });
    assert.ok(frame.labels.includes('云游客'));
    tap(327, 638);
    assert.ok(frame.labels.includes('我的成就'));
    assert.ok(frame.labels.includes('清盘高手'));
    assert.equal(game.hit(195, 551), false);
    assert.deepEqual(frame.saved.newYear2027, saved.newYear2027);
    tap(332, 165);
    tap(121, 456);
    assert.equal(frame.saved.newYear2027, undefined);
    assert.deepEqual(frame.saved.fruitStats, fruitStats);
    assert.equal(frame.saved.muted, true);
    assert.equal(frame.saved.musicMuted, false);
    assert.equal(frame.saved.theme, 'jade');
});

for (const theme of ['workshop', 'jade']) {
    test(theme + ' 远景中按下悬浮物件仍能命中，取消后恢复原状', async (t) => {
        const { game, frame, advance } = await openSlice(t, null, { openLobby: theme });
        const center = () => frame.items.find((item) => item.tile.id === 27);
        const size = center().size;
        // 390 × 693 下本帧中央悬浮物的屏幕位置，包含大厅缩放和纵向偏移。
        game.input({ type: 'down', x: 195, y: 177 });
        advance(70);
        assert.ok(center().glow > 0);
        assert.ok(center().size < size);
        game.input({ type: 'cancel' });
        advance(240);
        assert.equal(center().size, size);
        assert.equal(frame.saved, null);
    });
}

test('展台、两端箭头和滑动走同一顺序，长短屏下方的四个入口互不遮挡', () => {
    for (const h of [670, 693, 793, 888]) {
        for (const [i, theme] of order.entries()) {
            const next = order[(i + 1) % 5];
            assert.equal(nextTheme(theme, 1), next);
            assert.equal(nextTheme(next, -1), theme);
            assert.equal(themeDirection(theme, next), 1);
            assert.equal(themeDirection(next, theme), -1);
            assert.equal(lobbyAt(47 + 74 * i, h * 0.66, h), theme);
            assert.equal(lobbyAt(47 + 74 * i, h * 0.715, h), theme);
        }
        assert.equal(lobbyAt(25, h * 0.38, h), 'prev');
        assert.equal(lobbyAt(365, h * 0.38, h), 'next');
        assert.equal(lobbyAt(195, h * 0.8, h), 'start');
        const tools = [63, 151, 239, 327].map((x) => lobbyAt(x, h * 0.92, h));
        assert.deepEqual(tools, ['book', 'skills', 'stats', 'achieve']);
    }
});

test('短拖、取消与纵滑不切主题，快速来回滑动可跨过首尾，弹窗内不翻页', async (t) => {
    const { game, frame, advance, tap } = await openSlice(t);
    function drag(dx, dy = 0, end = 'up') {
        game.input({ type: 'down', x: 195, y: 260 });
        game.input({ type: 'move', x: 195 + dx, y: 260 + dy });
        advance(60);
        game.input({ type: end, x: 195 + dx, y: 260 + dy });
        advance(50);
    }
    drag(20);
    drag(-125, 0, 'cancel');
    drag(48, 90);
    advance(250);
    assert.equal(frame.saved, null);
    drag(140);
    assert.equal(frame.saved.theme, 'meadow');
    drag(-140);
    assert.equal(frame.saved.theme, 'orchard');
    drag(-35);
    advance(600);
    assert.equal(frame.saved.theme, 'jade');
    assert.equal(frame.atlas, 'assets/carvings.webp');
    tap(63, 630);
    drag(-112);
    assert.equal(frame.saved.theme, 'jade');
});

test('五个主题转场各有滑入声、经过声和落定声，快速改选与静音撤销后续声音', async (t) => {
    const events = [];
    const { game, tap, advance } = await openSlice(t, null, {
        createSound: (path) => ({
            play() {
                events.push(path.replace('assets/', '').replace('.wav', ''));
            },
            stop() {}
        })
    });
    const sounds = [
        ['sweep', 'fruitDrops', 'fruitPop'],
        ['cloudAir', 'tapLotus', 'select'],
        ['boilerSteam', 'toolRatchet', 'toolLock'],
        ['lanternPaper', 'springString', 'springSpark'],
        ['meadowLeaf', 'meadowPaw', 'meadowBounce']
    ];
    for (const i of [1, 2, 3, 4, 0]) {
        events.length = 0;
        tap(47 + 74 * i, 456);
        advance(120);
        assert.deepEqual(events, sounds[i].slice(0, 1));
        advance(200);
        assert.deepEqual(events, sounds[i].slice(0, 2));
        advance(300);
        assert.deepEqual(events, sounds[i]);
    }
    events.length = 0;
    tap(121, 456);
    advance(100);
    tap(195, 456);
    advance(620);
    assert.deepEqual(events, ['cloudAir', ...sounds[2]]);
    tap(269, 456);
    game.input({ type: 'key', key: 'm' });
    events.length = 0;
    advance(700);
    tap(343, 456);
    advance(800);
    assert.deepEqual(events, []);
});

test('主题最佳进度按已结算的第二关记录恢复，掉出总榜后仍单独保留', () => {
    const entry = { date: '1/1', best: 3, score: 52, percent: 62, theme: 'jade' };
    const stats = readRecords({ runs: [entry, { ...entry, percent: 75, theme: undefined }] });
    assert.equal(stats.collections.jade.peak, 62);
    assert.equal(stats.collections.orchard.peak, undefined);
    stats.runs = Array.from({ length: 10 }, () => ({ ...entry, percent: 93, theme: 'orchard' }));
    recordRun({
        started: true,
        theme: 'meadow',
        stats,
        best: 2,
        score: 20,
        board: { level: 1, tiles: Array(60), tray: [] }
    });
    assert.ok(stats.runs.every((run) => run.theme === 'orchard'));
    const restored = readRecords(stats);
    assert.equal(restored.collections.meadow.peak, 53);
    assert.equal(restored.collections.jade.peak, 62);
});
