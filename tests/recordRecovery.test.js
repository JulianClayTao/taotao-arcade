import test from 'node:test';
import assert from 'node:assert/strict';

import { openSlice } from './utils/sliceHost.js';
import { setup, resolve, planRevival } from '../src/games/slice/utils/board.js';
import { recipe, newFusion } from '../src/games/slice/utils/fusion.js';
import { themes } from '../src/games/slice/config/themes.js';
import { newMission } from '../src/games/slice/utils/mission.js';
import { recordDay, recordRun, readRecords } from '../src/games/slice/utils/records.js';
import { readChallenge, saveChallenge } from '../src/games/slice/utils/challengeSave.js';

function challenge(theme = 'orchard') {
    return {
        board: setup(1, () => 0),
        theme,
        uses: { hint: 1, undo: 1, shuffle: 1 },
        mission: newMission(),
        fusion: newFusion(theme),
        guide: null,
        best: 0,
        score: 0,
        freeze: 0,
        earned: '',
        left: 280,
        started: true,
        canRevive: true
    };
}

test('工坊换传说材料后，保留收藏格和配方编号，按新配方点亮技能', () => {
    const engine = recipe('workshop', [0, 1, 10]);
    const original = recipe('workshop', [0, 4, 7]);
    const stats = readRecords({
        recipes: {
            workshop: [
                { id: engine.id, form: 0 },
                { id: original.id, form: 5 }
            ]
        },
        collections: { workshop: { seen: [1, 6, 7, 10] } }
    });
    assert.deepEqual(stats.collections.workshop.seen, [1, 6, 7, 10]);
    assert.deepEqual(stats.recipes.workshop, [
        { id: engine.id, form: 5 },
        { id: original.id, form: 0 }
    ]);
    assert.equal(engine.name, '蒸汽引擎');
    assert.equal(recipe('jade', [7, 8, 10]).name, '千山归燕');
});

test('个人战绩在没有第二关记录时仍显示已有的连爆和图鉴进度', async (t) => {
    const fruitStats = { best: 7, seen: [1, 2, 4] };
    const { frame, tap } = await openSlice(t, null, { saved: { fruitStats } });
    assert.ok(frame.labels.includes('个人战绩'));
    tap(239, 635);
    assert.ok(frame.labels.includes('还没有挑战记录'));
    assert.ok(frame.labels.includes('7'));
    assert.ok(frame.labels.includes('3 / 12'));
    tap(332, 133);
    assert.ok(!frame.labels.includes('还没有挑战记录'));
    assert.deepEqual(frame.saved.fruitStats, fruitStats);
});

test('单条坏战绩不影响个人战绩、主题图鉴和下一局结算', async (t) => {
    const legacy = { date: '6/1', percent: 60, score: 500, best: 2 };
    const skill = recipe('jade', [1, 4, 7]);
    const ranked = { ...legacy, theme: 'jade', percent: 90, skill };
    const fruitStats = {
        wins: 12,
        best: 9,
        runs: [
            null,
            { ...legacy, score: -5 },
            { ...legacy, date: {} },
            { ...legacy, percent: 101 },
            legacy,
            ranked
        ],
        recipes: { jade: [null, skill, skill, { id: 230 }] },
        collections: { jade: { wins: '2', best: { toString: null }, seen: [4, 4, 5] } },
        todayBest: 400,
        day: recordDay()
    };
    const stats = readRecords(fruitStats);
    assert.deepEqual(stats.runs, [ranked, legacy]);
    assert.deepEqual(stats.recipes.jade, [{ id: skill.id, form: skill.form }]);
    assert.deepEqual(stats.collections.jade, { best: 0, wins: 2, seen: [4, 5] });
    assert.equal(stats.todayBest, 0);
    const { frame, tap } = await openSlice(t, null, { saved: { fruitStats } });
    tap(239, 635);
    assert.ok(frame.labels.includes('最佳进度'));
    assert.ok(frame.labels.includes('90%'));
    assert.ok(frame.labels.includes('60%'));
    assert.ok(frame.labels.includes('9'));
    assert.ok(frame.labels.includes('12'));
    assert.ok(frame.labels.includes('2 / 12'));
    assert.ok(!frame.labels.includes('排名'));
    assert.ok(frame.labels.includes('往期记录'));
    const state = { ...challenge(), stats };
    recordRun(state);
    recordRun(state);
    assert.equal(stats.runs.length, 3);
});

test('个人战绩展示第二关最佳五局，查看时保留其他记录', async (t) => {
    const runs = [20, 40, 70, 90, 80, 50].map((percent) => ({
        date: '12/31',
        theme: 'lantern',
        score: percent * 100,
        best: 3,
        percent
    }));
    const fruitStats = { best: 3, runs };
    const { frame, tap } = await openSlice(t, null, { saved: { fruitStats } });
    tap(239, 635);
    const scores = frame.labels.filter((text) => /^\d{4}$/.test(text));
    assert.deepEqual(scores, ['9000', '8000', '7000', '5000', '4000']);
    assert.deepEqual(frame.saved.fruitStats.runs, runs);
});

test('跨午夜保留历史战绩，大厅和下一局不再沿用昨日最佳', async (t) => {
    let date = 1;
    t.mock.method(Date.prototype, 'getDate', () => date);
    const saved = { fruitStats: { day: recordDay(), todayBest: 93 } };
    const { frame, advance } = await openSlice(t, null, { saved });
    assert.ok(frame.labels.some((s) => s.includes('93%')));
    date++;
    advance(50);
    assert.ok(frame.labels.some((s) => s.includes('今日挑战')));
    assert.ok(!frame.labels.some((s) => s.includes('93%')));
    const stats = saved.fruitStats;
    const state = { ...challenge(), stats: { ...stats, runs: [] } };
    recordRun(state);
    assert.equal(state.stats.day, recordDay());
    assert.equal(state.stats.todayBest, 0);
});

test('坏历史只丢弃不连续的部分，非法当前盘面不进入续玩', () => {
    const state = challenge();
    state.earned = '撤回';
    state.uses.undo = 2;
    const older = { ...state };
    state.board = resolve(state.board, state.board.tiles[0]).board;
    const previous = { ...state };
    state.board = resolve(state.board, state.board.tiles[0]).board;
    const data = saveChallenge(state, 0, [older, previous]);
    data.history[0] = null;
    const run = readChallenge(data);
    assert.deepEqual(run.state.board, state.board);
    assert.deepEqual(
        run.history.map((item) => item.board),
        [previous.board]
    );
    data.history = [data.history[1], null];
    assert.deepEqual(readChallenge(data).history, []);
    data.move.board.tiles[0].shiftX = 1e100;
    assert.equal(readChallenge(data), null);
    data.move.board.tiles = [];
    assert.equal(readChallenge(data), null);
});

for (const [theme, { name }] of Object.entries(themes)) {
    test(name + '缺少组合技记录的残局也能通关并只结算一次', async (t) => {
        const state = challenge(theme);
        const tile = { id: 1, kind: 0, x: 0, y: 0, z: 0, hidden: 0 };
        state.board.tiles = [tile];
        state.board.tray = [
            { ...tile, id: 2 },
            { ...tile, id: 3 }
        ];
        const saved = { challenge: saveChallenge(state, 0, []) };
        const savePoster = t.mock.fn(() => true);
        const { view, tap, frame, advance, reload } = await openSlice(t, savePoster, { saved });

        tap(195, 319);
        const target = frame.items.find((item) => item.tile.id === 1);
        tap(target.x, target.y);
        advance(5000);
        assert.ok(frame.labels.includes('双关通关'));
        assert.ok(frame.labels.includes('清盘进度 100%'));
        assert.ok(frame.labels.includes('0 次'));
        assert.ok(!frame.labels.some((s) => s.includes('No.')));
        assert.equal(frame.saved.challenge, undefined);
        assert.deepEqual(frame.saved, frame.backup);
        const { fruitStats } = frame.saved;
        assert.equal(fruitStats.runs[0].percent, 100);
        assert.equal(fruitStats.runs[0].skill, undefined);
        assert.deepEqual(fruitStats.recipes[theme], []);
        tap(195, view.height - 93);
        const [poster, filename] = savePoster.mock.calls[0].arguments;
        assert.equal(filename, '咔咔连环嘭-' + name + '-双关通关.png');
        assert.ok(poster.labels.includes('双关通关'));
        assert.ok(!poster.labels.some((s) => s.includes('No.')));

        tap(105, view.height - 38);
        await reload();
        assert.ok(frame.labels.includes('开始挑战'));
        assert.equal(frame.saved.fruitStats.wins, 1);
        assert.equal(frame.saved.fruitStats.runs.length, 1);
    });
}

test('果园第五种三消中断不提前发奖励，继续后可以连续撤回两次', async (t) => {
    const state = challenge();
    const kind = state.board.tiles.find((tile) => tile.id === 149).kind;
    const others = [0, 1, 2, 3, 4].filter((item) => item !== kind);
    state.mission.kinds = new Set(others.slice(0, 4));
    const saved = { challenge: saveChallenge(state, 0, []) };
    const { tap, advance, frame, reload } = await openSlice(t, null, { saved });
    tap(195, 319);
    for (const id of [149, 179, 177]) {
        const item = frame.items.find((p) => p.tile.id === id);
        tap(item.x, item.y);
        advance(400);
    }
    assert.equal(frame.saved.challenge.pending, 177);
    assert.equal(frame.saved.challenge.uses.undo, 1);
    await reload();
    tap(195, 319);
    advance(5000);
    assert.equal(frame.saved.challenge.uses.undo, 2);
    assert.equal(frame.saved.challenge.earned, '撤回');
    tap(103, 641);
    assert.equal(frame.saved.challenge.move.board.tray.length, 2);
    tap(103, 641);
    assert.equal(frame.saved.challenge.move.board.tray.length, 1);
    assert.equal(frame.saved.challenge.uses.undo, 0);
});

test('复活后仅恢复一到三个有效明牌目标，首次引导与路径一致且不再授予复活', () => {
    const state = challenge();
    const plan = planRevival(state.board, 0, 'timeout');
    const revived = { ...state, board: plan.board, revivePath: plan.match, screen: 'revived' };
    const data = saveChallenge(revived, 0, [state]);
    const restored = readChallenge(data);
    assert.equal(plan.match.length, 3);
    assert.deepEqual(restored.state.revivePath, plan.match);
    assert.equal(restored.state.guide, plan.match[0]);
    assert.equal(restored.state.canRevive, false);
    assert.deepEqual(restored.history, []);
    const [id] = plan.match;
    const hidden = plan.board.tiles.find((tile) => tile.hidden);
    for (const path of [null, 2, [], [id], [id, id], [hidden.id], [130], [1, 2, 3, 4]]) {
        data.move.revivePath = path;
        assert.deepEqual(readChallenge(data).state.revivePath, []);
    }
    delete data.move.revivePath;
    assert.equal(readChallenge(data).state.guide, id);
});
