import test from 'node:test';
import assert from 'node:assert/strict';

import { recordRun, seenItems, updateBest, readRecords } from '../src/games/slice/utils/records.js';

test('旧版图鉴和成就归入果园，切换后各主题保留自己的进度', () => {
    const legacy = { seen: [1, 1, 2, 4, -1, 12, '5'], best: 3, wins: 1 };
    const stats = readRecords(legacy);
    assert.deepEqual(seenItems(stats, 'orchard'), [1, 2, 4]);
    assert.deepEqual(stats.collections.orchard, { best: 3, wins: 1 });
    assert.deepEqual(stats.collections.jade, { seen: [], best: 0, wins: 0 });

    seenItems(stats, 'jade').push(4);
    seenItems(stats, 'workshop').push(6);
    updateBest(stats, 'jade', 4);
    updateBest(stats, 'jade', 1);
    const saved = readRecords(JSON.parse(JSON.stringify(stats)));
    assert.equal(saved.best, 4);
    assert.equal(saved.collections.orchard.best, 3);
    assert.equal(saved.collections.jade.best, 4);
    assert.equal(saved.collections.workshop.best, 0);
    assert.deepEqual(saved.seen, [1, 2, 4]);
    assert.deepEqual(seenItems(saved, 'jade'), [4]);
    assert.deepEqual(seenItems(saved, 'workshop'), [6]);
});

test('四主题存档升级后森林单独起步，原有图鉴和组合技不串档', () => {
    const previous = {
        seen: [1, 4],
        collections: {
            orchard: { best: 2, wins: 0 },
            jade: { best: 3, wins: 1, seen: [0, 2, 5] },
            workshop: { best: 1, wins: 0, seen: [7] },
            lantern: { best: 2, wins: 0, seen: [0, 4, 10] }
        },
        recipes: { lantern: [{ id: 127, form: 3 }] }
    };
    const stats = readRecords(previous);
    assert.deepEqual(stats.collections.meadow, { best: 0, wins: 0, seen: [] });
    assert.deepEqual(stats.recipes.meadow, []);
    seenItems(stats, 'meadow').push(0, 5, 11);
    updateBest(stats, 'meadow', 2);
    const saved = readRecords(JSON.parse(JSON.stringify(stats)));
    assert.deepEqual(saved.collections.meadow, { best: 2, wins: 0, seen: [0, 5, 11] });
    for (const [key, value] of Object.entries(previous.collections)) {
        assert.deepEqual(saved.collections[key], value);
    }
    assert.deepEqual(saved.seen, previous.seen);
    assert.deepEqual(saved.recipes.lantern, previous.recipes.lantern);
});

test('挑战结束只为当前主题记录通关，在同一本机榜展示新旧战绩', () => {
    const old = { date: '6/1', percent: 60, score: 500, best: 2 };
    const stats = readRecords({ runs: [old] });
    const state = {
        stats,
        theme: 'workshop',
        board: { level: 1, tiles: [], tray: [] },
        best: 3,
        score: 1400,
        started: true
    };
    recordRun(state);
    recordRun(state);
    const saved = readRecords(stats);
    assert.equal(saved.wins, 1);
    assert.equal(saved.collections.workshop.wins, 1);
    assert.equal(saved.collections.orchard.wins, 0);
    assert.equal(saved.collections.jade.wins, 0);
    assert.equal(saved.runs[0].theme, 'workshop');
    assert.deepEqual(saved.runs[1], old);
});
