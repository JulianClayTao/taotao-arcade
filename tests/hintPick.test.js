import test from 'node:test';
import assert from 'node:assert/strict';

import { openSlice } from './utils/sliceHost.js';
import { landingRandom } from '../src/games/slice/utils/pile.js';
import { hint, setup, resolve } from '../src/games/slice/utils/board.js';
import { levels, kindCount } from '../src/games/slice/config/levels.js';
import { themes } from '../src/games/slice/config/themes.js';
import { measure, positions } from '../src/games/slice/render/layout.js';
import { createProduce } from '../src/games/slice/render/produce.js';
import { drawOrchard } from '../src/games/slice/render/fruitScene.js';

const view = { width: 390, height: 693, left: 0, top: 0, right: 0, bottom: 0 };

// 全透明时仅命中物件中心，全不透明时模拟大面积重叠。排序和点选走游戏实现。
function scene(theme, alpha = 255) {
    const pixels = new Uint8ClampedArray(256 * 256 * 4).fill(alpha);
    const gradient = () => ({ addColorStop() {} });
    const ctx = new Proxy(
        {
            getImageData: () => ({ data: pixels }),
            createLinearGradient: gradient,
            createRadialGradient: gradient
        },
        { get: (target, key) => target[key] ?? (() => {}) }
    );
    const art = { theme, energy: {}, resonance: { draw() {}, trails() {} } };
    const canvas = (width, height) => ({ width, height, getContext: () => ctx });
    const produce = createProduce(canvas, art);
    return {
        pick(board, layout, target, guide, preview) {
            const { tools, time } = levels[board.level];
            const state = { theme, board, guide, pouring: 1.13, uses: tools, left: time };
            const poses = positions(board, layout);
            drawOrchard(ctx, state, layout, art, produce, poses, 1, preview, null, 0);
            const p = poses.get(target);
            return produce.pick(board, p.x, p.y);
        },
        dispose: produce.dispose
    };
}

test('灯市提示的倒福字与锦囊重叠时只在提示期间浮起，按住其他爆点时让位', () => {
    const random = landingRandom(1234, 183);
    const initial = setup(1, random, true);
    const layout = measure(view, random() * Math.PI * 2, true, 1, 'lantern');
    const board = resolve(initial, 122).board;
    const guide = hint(board);
    assert.equal(guide, 15);
    const renderer = scene('lantern', 0);
    const front = renderer.pick(board, layout, guide);
    assert.equal(front.tile.id, 105);
    assert.equal(front.index, kindCount);
    const chosen = renderer.pick(board, layout, guide, guide);
    assert.equal(chosen.tile.id, guide);
    assert.equal(chosen.glow, 0.78);
    const preview = renderer.pick(board, layout, guide, guide, { center: 106 });
    assert.equal(preview.tile, front.tile);
    assert.equal(renderer.pick(board, layout, guide).tile, front.tile);
    renderer.dispose();
});

test('四主题挑战关提示圈中心命中推荐物件，密封提示不透露内容', () => {
    for (const theme of Object.keys(themes)) {
        const renderer = scene(theme);
        for (let seed = 1; seed <= 40; seed++) {
            const random = landingRandom(1234, seed);
            let board = setup(1, random, true);
            const layout = measure(view, random() * Math.PI * 2, true, 1, theme);
            for (let step = 0; step < 4; step++) {
                const guide = hint(board);
                assert.ok(guide);
                const item = renderer.pick(board, layout, guide, guide);
                assert.equal(item.tile.id, guide, theme + ' 种子 ' + seed + ' 第 ' + step + ' 步');
                assert.equal(item.index, item.tile.hidden ? kindCount : item.tile.kind);
                board = resolve(board, item.tile).board;
            }
        }
        renderer.dispose();
    }
});

test('第一关洗牌撤回后恢复金圈，点选后提示移到下一个物件', async (t) => {
    const { frame, tap, advance } = await openSlice(t);
    tap(195, 530);
    advance(1700);
    const guide = () => frame.items.find((p) => p.glow === 0.78);
    const [first, second] = levels[0].opening;
    assert.equal(guide().tile.id, first);
    tap(287, 641);
    advance(700);
    assert.equal(guide(), undefined);
    tap(103, 641);
    const restored = guide();
    assert.equal(restored.tile.id, first);
    tap(restored.x, restored.y);
    assert.equal(guide().tile.id, second);
});
