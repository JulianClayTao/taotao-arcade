import test from 'node:test';
import assert from 'node:assert/strict';

import { landingRandom } from '../src/games/slice/utils/pile.js';
import { setup, exposed, resolve, shuffle, previewBlast } from '../src/games/slice/utils/board.js';
import { recordRun, readRecords } from '../src/games/slice/utils/records.js';
import { fruitItem, createProduce } from '../src/games/slice/render/produce.js';

const layout = { trayY: 568 };

function item(tile, options = {}) {
    return fruitItem({ tile, x: 100, y: 200, scale: 1, rz: 0.6, ...options }, layout);
}

test('同主题下两种密封状态和所有花色均使用同一不透明包裹，记忆结束后重新密封', () => {
    for (let kind = 0; kind < 12; kind++) {
        for (const hidden of [1, 2]) {
            const tile = { kind, hidden };
            const closed = item(tile);
            assert.equal(closed.index, 12);
            assert.ok(closed.rz > 0 && closed.rz < Math.PI / 6);
            assert.ok(Math.abs(item(tile, { rz: 3.8 }).rz) < Math.PI / 6);
            assert.equal(item(tile, { flip: 1 }).rz, 0.6);
            assert.equal(item(tile, { flip: 0.35 }).index, 12);
            assert.equal(item(tile, { flip: 1 }).index, kind);
            assert.deepEqual(item(tile, { flip: 0 }), closed);
            assert.equal(item({ ...tile, hidden: 0 }, { cover: hidden, flip: 0 }).index, 12);
        }
    }
});

test('机巧箱旋转后能点到凸出的护角，凹口留给下层零件', () => {
    // 在缩略图集最后一行模拟一处护角。相邻的凹口即便在旧球面内也必须放行。
    const pixels = new Uint8ClampedArray(256 * 256 * 4);
    pixels[((192 + 50) * 256 + 50) * 4 + 3] = 255;
    const paint = {
        getImageData: () => ({ data: pixels }),
        save() {},
        restore() {},
        translate() {},
        rotate() {},
        scale() {},
        drawImage() {},
        clearRect() {}
    };
    const canvas = (width, height) => ({ width, height, getContext: () => paint });
    const renderer = createProduce(canvas, { theme: 'workshop', cover: {} });
    const top = item({ hidden: 2, kind: 1 }, { rz: 0 });
    top.size = 64;
    top.rz = Math.PI / 2;
    const lower = item({ hidden: 0, kind: 2 }, { x: 84, y: 216 });
    const board = { tiles: [lower.tile, top.tile] };
    renderer.draw(paint, [lower, top], 693);
    assert.equal(renderer.pick(board, 81.5, 218.5), top);
    assert.equal(renderer.pick(board, 84, 216), lower);
    renderer.dispose();
});

test('水果挑战保留两组明果起手，洗牌、爆炸和撤回不泄露包裹内容', () => {
    for (let n = 1; n <= 100; n++) {
        const random = landingRandom(n, 7);
        let board = setup(1, random, true);
        const top = exposed(board);
        const visible = top.filter((t) => !t.hidden);
        const groups = Array.from({ length: 12 }, (_, i) => visible.filter((t) => t.kind === i));
        assert.equal(groups.filter((g) => g.length === 3).length, 2);
        assert.equal(top.length - visible.length, 12);
        const [a, b, c] = groups.find((g) => g.length === 3);
        board = resolve(resolve(board, a).board, b).board;
        const prior = board.tiles.filter((t) => t.hidden);
        const result = resolve(board, c);
        assert.ok(prior.length);
        for (const snapshot of [board, result.board, shuffle(result.board, random), board]) {
            for (const t of snapshot.tiles.filter((t) => t.hidden)) {
                assert.equal(item(t).index, 12);
                assert.equal(previewBlast(snapshot, t), null);
            }
        }
    }
});

test('复活后完成的挑战只入榜一次，保留已收集的水果', () => {
    const stats = readRecords({ seen: [1, 2, 3] });
    const state = {
        stats,
        started: true,
        board: { level: 1, tiles: [], tray: [] },
        best: 3,
        score: 1400
    };
    recordRun(state);
    recordRun(state);
    assert.equal(stats.runs.length, 1);
    assert.equal(stats.wins, 1);
    assert.equal(stats.todayBest, 100);
    assert.deepEqual(stats.seen, [1, 2, 3]);
});
