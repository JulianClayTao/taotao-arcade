import test from 'node:test';
import assert from 'node:assert/strict';

import { openSlice } from './utils/sliceHost.js';
import { setup, resolve, planRevival } from '../src/games/slice/utils/board.js';
import { recipe, newFusion } from '../src/games/slice/utils/fusion.js';
import { newMission } from '../src/games/slice/utils/mission.js';
import { recordDay, recordRun, readRecords } from '../src/games/slice/utils/records.js';
import { readChallenge, saveChallenge } from '../src/games/slice/utils/challengeSave.js';

function challenge() {
    return {
        board: setup(1, () => 0, true),
        theme: 'orchard',
        uses: { hint: 1, undo: 1, shuffle: 1 },
        mission: newMission(),
        fusion: newFusion('orchard'),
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

test('单条坏战绩不影响旧榜单、主题图鉴和下一局结算', async (t) => {
    const legacy = { date: '6/1', percent: 60, score: 500, best: 2 };
    const skill = recipe('jade', [1, 4, 7]);
    const ranked = { ...legacy, theme: 'jade', percent: 90, skill };
    const fruitStats = {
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
    tap(195, 640);
    assert.ok(frame.labels.includes('90%'));
    assert.ok(frame.labels.includes('往期记录'));
    const state = { ...challenge(), stats };
    recordRun(state);
    recordRun(state);
    assert.equal(stats.runs.length, 3);
});

test('跨午夜保留历史榜单，大厅和下一局不再沿用昨日最佳', async (t) => {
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
    const run = readChallenge(data, true);
    assert.deepEqual(run.state.board, state.board);
    assert.deepEqual(
        run.history.map((item) => item.board),
        [previous.board]
    );
    data.history = [data.history[1], null];
    assert.deepEqual(readChallenge(data, true).history, []);
    data.move.board.tiles[0].shiftX = 1e100;
    assert.equal(readChallenge(data, true), null);
    data.move.board.tiles = [];
    assert.equal(readChallenge(data, true), null);
});

test('果园第五种三消中断不提前发奖励，继续后可以连续撤回两次', async (t) => {
    const state = challenge();
    const kind = state.board.tiles.find((tile) => tile.id === 78).kind;
    const others = [0, 1, 2, 3, 4].filter((item) => item !== kind);
    state.mission.kinds = new Set(others.slice(0, 4));
    const saved = { challenge: saveChallenge(state, 0, []) };
    const { tap, advance, frame, reload } = await openSlice(t, null, { saved });
    tap(195, 319);
    for (const id of [78, 106, 124]) {
        const item = frame.items.find((p) => p.tile.id === id);
        tap(item.x, item.y);
        advance(400);
    }
    assert.equal(frame.saved.challenge.pending, 124);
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
    const restored = readChallenge(data, true);
    assert.equal(plan.match.length, 3);
    assert.deepEqual(restored.state.revivePath, plan.match);
    assert.equal(restored.state.guide, plan.match[0]);
    assert.equal(restored.state.canRevive, false);
    assert.deepEqual(restored.history, []);
    const [id] = plan.match;
    const hidden = plan.board.tiles.find((tile) => tile.hidden);
    for (const path of [null, 2, [], [id], [id, id], [hidden.id], [130], [1, 2, 3, 4]]) {
        data.move.revivePath = path;
        assert.deepEqual(readChallenge(data, true).state.revivePath, []);
    }
    delete data.move.revivePath;
    assert.equal(readChallenge(data, true).state.guide, id);
});
