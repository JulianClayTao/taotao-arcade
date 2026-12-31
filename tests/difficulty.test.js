import test from 'node:test';
import assert from 'node:assert/strict';

import { landingRandom } from '../src/games/slice/utils/pile.js';
import { hint, setup, exposed, resolve, capacity } from '../src/games/slice/utils/board.js';
import { newFusion } from '../src/games/slice/utils/fusion.js';
import { themes } from '../src/games/slice/config/themes.js';

// 先拿堆顶能直接凑成三件的明牌，遇到挡路的堆再走提示路线，保证测试能覆盖残局。
function nextPick(board) {
    const open = exposed(board).filter((tile) => !tile.hidden);
    for (const tile of open) {
        const held = board.tray.filter((item) => item.kind === tile.kind).length;
        const need = 3 - held;
        if (board.tray.length + need > capacity) continue;
        if (open.filter((item) => item.kind === tile.kind).length >= need) return tile.id;
    }
    return hint(board);
}

for (const [theme, { name }] of Object.entries(themes)) {
    test(name + '前三爆只开不封，包裹逐步增多，最后十组回落', () => {
        const stages = [150, 110, 70, 30, 0].map((end) => ({ end, sum: 0, count: 0 }));
        for (const seed of [1, 2, 3]) {
            let board = setup(1, landingRandom(623, seed));
            let fusion = newFusion(theme);
            let blasts = 0;
            for (let i = 0; i < 210 && board.tiles.length; i++) {
                const id = nextPick(board);
                assert.ok(id, '应有下一步可选');
                const result = resolve(board, id, fusion);
                for (const step of result.steps) {
                    if (step.fusion) fusion = step.fusion;
                    if (!step.pair.length) continue;
                    blasts++;
                    const left = step.board.tiles.length + step.board.tray.length;
                    assert.equal(left, 180 - blasts * 3);
                    if (blasts <= 3) assert.deepEqual(step.covered, []);
                    assert.ok(step.covered.length <= (left >= 150 ? 2 : 4));
                    if (!left) continue;
                    const top = exposed(step.board);
                    const stage = stages.find((item) => left > item.end);
                    stage.count++;
                    stage.sum += top.filter((tile) => tile.hidden).length / top.length;
                }
                board = result.board;
            }
            assert.equal(blasts, 60);
        }

        // 连爆和组合技破封会降低单盘占比，检查多盘趋势，不强制每次爆破都把包裹补足。
        const [start, early, middle, peak, end] = stages.map((stage) => stage.sum / stage.count);
        assert.ok(start < 0.16 && early > start && early < 0.3);
        assert.ok(middle > early && peak > middle && peak < 0.56);
        assert.ok(end < peak && end < 0.36);
    });
}
