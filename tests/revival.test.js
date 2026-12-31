import test from 'node:test';
import assert from 'node:assert/strict';

import { position, landingRandom } from '../src/games/slice/utils/pile.js';
import {
    setup,
    exposed,
    resolve,
    capacity,
    freeSlots,
    planRevival
} from '../src/games/slice/utils/board.js';
import { newFusion } from '../src/games/slice/utils/fusion.js';
import { maxStack } from '../src/games/slice/config/levels.js';
import { themes } from '../src/games/slice/config/themes.js';

// 数字代表一件物品，数组代表由下至上的同一摞。
function sample(held, stacks) {
    let id = 0;
    const tray = held.map((kind) => ({ id: ++id, kind, hidden: 0 }));
    const tiles = [];
    let i = 0;
    for (let y = -3; y <= 3; y++) {
        for (let x = -3; x <= 3; x++) {
            if (x * x + y * y > 11 || i >= stacks.length) continue;
            for (const [z, kind] of [stacks[i++]].flat().entries()) {
                tiles.push({ id: ++id, kind, x, y, z, hidden: 0 });
            }
        }
    }
    return { level: 1, blastSeed: 83, tiles, tray, score: 3200 };
}

function verify(before, plan, theme = 'jade') {
    const { board, returned, revealed, match } = plan;
    assert.equal(board.blastSeed, before.blastSeed);
    assert.equal(board.score, before.score);
    assert.deepEqual(board.tray, before.tray.slice(0, before.tray.length - returned));
    const inventory = new Map(before.tiles.concat(before.tray).map((tile) => [tile.id, tile]));
    const stacks = new Set();
    for (const tile of board.tiles) {
        const { x, y, z } = tile;
        assert.ok([x, y, z].every(Number.isInteger));
        assert.ok(x * x + y * y <= 11 && z >= 0 && z < maxStack);
        stacks.add(position(tile) * maxStack + z);
    }
    assert.equal(stacks.size, board.tiles.length);
    for (const tile of board.tiles) {
        if (tile.z > 0) assert.ok(stacks.has(position(tile) * maxStack + tile.z - 1));
    }
    for (const tile of board.tiles.concat(board.tray)) {
        const original = inventory.get(tile.id);
        assert.equal(tile.kind, original.kind);
        assert.equal(tile.hidden, revealed.includes(tile.id) ? 0 : original.hidden);
        inventory.delete(tile.id);
    }
    assert.equal(inventory.size, 0);
    assert.ok(revealed.every((id) => match.includes(id)));

    const visible = exposed(board).filter((tile) => !tile.hidden);
    assert.ok(match.length >= 1 && match.length <= 3);
    assert.ok(match.every((id) => visible.some((tile) => tile.id === id)));
    const fusion = newFusion(theme);
    let current = board;
    for (const [i, id] of match.entries()) {
        const result = resolve(current, id, fusion);
        assert.notEqual(result.status, 'lost');
        assert.equal(result.steps[0].pair.length, i + 1 === match.length ? 2 : 0);
        current = result.board;
    }
}

test('满槽只退末三件，保留原本会被落点遮挡的对子路线，剩余时间至少三十秒', () => {
    const stacks = [0, 1, 1, 2, 2, 3, 3, 4, 4, 5, [5, 6], ...Array(26).fill(6)];
    const board = sample([0, 0, 1, 2, 3, 4, 5], stacks);
    const before = structuredClone(board);
    assert.ok(!exposed(freeSlots(board)).includes(board.tiles[0]));
    for (const left of [0.01, 15, 30, 156.5]) {
        const plan = planRevival(board, left, 'lost');
        assert.equal(plan.left, Math.max(left, 30));
        assert.equal(plan.returned, 3);
        assert.deepEqual(plan.match, [board.tiles[0].id]);
        assert.deepEqual(plan.revealed, []);
        assert.deepEqual(board, before);
        verify(before, plan);
    }
});

test('超时只续六十秒，有明牌可补对子时六槽也保持原盘', () => {
    const board = sample([0, 0, 1, 2, 3, 4], [0, 1, 1, 2, 2, 3, 3, 4, 4]);
    const plan = planRevival(board, 0, 'timeout');
    assert.equal(plan.left, 60);
    assert.equal(plan.returned, 0);
    assert.equal(plan.board, board);
    assert.deepEqual(plan.match, [board.tiles[0].id]);
    verify(board, plan);
});

test('超时六槽无对子或对子只能盲选时退两件，不翻无关包裹', () => {
    const singles = sample([0, 1, 2, 3, 4, 5], [0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5]);
    const pair = sample([0, 0, 1, 2, 3, 4], [0, 1, 1, 2, 2, 3, 3, 4, 4]);
    pair.tiles[0].hidden = 2;
    for (const board of [singles, pair]) {
        const plan = planRevival(board, 0, 'timeout');
        assert.equal(plan.returned, 2);
        assert.equal(plan.left, 60);
        assert.deepEqual(plan.revealed, []);
        verify(board, plan);
    }
});

test('没有现成明牌时只翻补齐一组所需的包裹，不移动其它物件', () => {
    const board = sample([], [0, 0, 0, 1, 1, 1]);
    for (const tile of board.tiles.slice(2)) tile.hidden = tile.kind + 1;
    const before = structuredClone(board);
    const plan = planRevival(board, 0, 'timeout');
    assert.deepEqual(plan.revealed, [board.tiles[2].id]);
    assert.deepEqual(plan.board.tiles.slice(3), board.tiles.slice(3));
    assert.deepEqual(board, before);
    verify(before, plan);
});

test('五槽无表层路线时只提起一件下层物品，第七格直接消除', () => {
    const board = sample(
        [0, 1, 2, 3, 4],
        [
            [0, 1],
            [1, 2],
            [2, 3],
            [3, 4],
            [4, 0]
        ]
    );
    const plan = planRevival(board, 0, 'timeout');
    assert.equal(plan.returned, 0);
    assert.equal(plan.match.length, 2);
    assert.equal(plan.board.tiles.filter((tile) => tile.landedLast).length, 1);
    verify(board, plan);
});

test('残局三件压在同一摞也能全部露出，按提示直接通关', () => {
    const board = sample([], [[4, 4, 4]]);
    board.tiles[0].hidden = 2;
    const before = structuredClone(board);
    const plan = planRevival(board, 0, 'timeout');
    assert.equal(exposed(plan.board).length, 3);
    assert.deepEqual(plan.revealed, [board.tiles[0].id]);
    assert.deepEqual(board, before);
    verify(before, plan);
});

test('已清空和缺少整组的异常盘面不凭空补牌', () => {
    for (const board of [sample([], []), sample([3], [0, 3])]) {
        const plan = planRevival(board, 0, 'timeout');
        assert.equal(plan.board, board);
        assert.deepEqual(plan.match, []);
        assert.deepEqual(plan.revealed, []);
        assert.equal(plan.returned, 0);
    }
});

test('各主题随机发牌和爆破后，逐格验证复活路线、库存与堆叠', () => {
    for (const [i, theme] of Object.keys(themes).entries()) {
        for (let seed = 1; seed <= 12; seed++) {
            const random = landingRandom(seed, i + 1);
            let board = setup(1, random);
            for (const id of planRevival(board, 0, 'timeout').match) {
                board = resolve(board, id, newFusion(theme)).board;
            }
            for (let size = 0; size <= capacity; size++) {
                const full = size === capacity;
                const plan = planRevival(board, 0, full ? 'lost' : 'timeout');
                verify(board, plan, theme);
                if (full) break;
                const choices = exposed(board).filter((tile) => {
                    return board.tray.filter((held) => held.kind === tile.kind).length < 2;
                });
                const choice = choices[Math.floor(random() * choices.length)];
                board = resolve(board, choice.id).board;
            }
        }
    }
});
