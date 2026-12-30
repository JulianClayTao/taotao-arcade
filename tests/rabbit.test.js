import test from 'node:test';
import assert from 'node:assert/strict';

import { step, undo, route, adjacent, createRound } from '../src/games/rabbit/utils/rules.js';
import { pick, layout, tileSize } from '../src/games/rabbit/utils/layout.js';
import { levels } from '../src/games/rabbit/config/levels.js';

// 只在测试里枚举收集顺序，逐步执行实际点击寻路，用于发现地图或步数配置错误。
function canFinish(round) {
    if (round.result) return round.result === 'win';
    const targets = round.remaining.size ? round.remaining : [round.map.indexOf('H')];
    for (const target of targets) {
        const path = route(round, target);
        if (!path.length) continue;
        const trial = structuredClone(round);
        for (const cell of path) {
            if (trial.result) break;
            assert.equal(step(trial, cell), true);
        }
        if (canFinish(trial)) return true;
    }
    return false;
}

for (const [index, level] of levels.entries()) {
    test(`第 ${index + 1} 关可以点选萝卜并在限定步数内到家`, () => {
        assert.equal(level.rows.length, 5);
        for (const row of level.rows) assert.match(row, /^[.CSH~#]{5}$/);
        const round = createRound(index);
        assert.equal(round.map.match(/S/g)?.length, 1);
        assert.equal(round.map.match(/H/g)?.length, 1);
        assert.ok(round.remaining.size);
        assert.ok(canFinish(round));
    });
}

test('禁止穿越水面、花丛和地图边界，未集齐时不能进入小屋', () => {
    const round = createRound(0);
    for (const cell of [-1, 4, 6, 8, 25]) assert.deepEqual(route(round, cell), []);
    assert.equal(adjacent(round, 5, -1, 0), -1);
    assert.equal(step(round, 10), false);
    assert.equal(step(round, 19), false);
    assert.equal(round.history.length, 0);
});

test('撤回仅恢复该步吃到的萝卜，步数耗尽后还能反悔', () => {
    const round = createRound(0);
    round.limit = 4;
    for (const cell of [15, 10, 15, 10]) assert.ok(step(round, cell));
    assert.equal(round.result, 'lost');
    assert.equal(step(round, 5), false);
    undo(round);
    assert.equal(round.result, null);
    assert.equal(round.remaining.has(10), false);
    undo(round);
    undo(round);
    assert.equal(round.at, 15);
    assert.equal(round.remaining.has(10), true);
});

test('最后一步到家也能获胜', () => {
    const round = createRound(0);
    round.limit = 12;
    for (const target of [10, 2, 14, 4]) {
        for (const cell of route(round, target)) assert.ok(step(round, cell));
    }
    assert.equal(round.result, 'win');
    assert.equal(round.history.length, 12);
});

test('横竖屏和安全区缩放后，点击与实际格子保持对齐', () => {
    for (const [width, height] of [
        [320, 568],
        [390, 844],
        [850, 390],
        [1920, 1080]
    ]) {
        const scene = layout({ width, height, left: 14, right: 4, top: 68, bottom: 30 });
        for (let i = 0; i < 25; i++) {
            const x = scene.left + (scene.boardX + ((i % 5) + 0.5) * tileSize) * scene.scale;
            const y =
                scene.top + (scene.boardY + (Math.floor(i / 5) + 0.5) * tileSize) * scene.scale;
            assert.ok(x >= 14 && x < width - 4);
            assert.ok(y >= 68 && y < height - 30);
            assert.equal(pick(scene, null, { x, y }).cell, i);
        }
    }
});
