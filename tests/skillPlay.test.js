import test from 'node:test';
import assert from 'node:assert/strict';

import { openSlice } from './utils/sliceHost.js';
import { exposed, resolve, previewBlast } from '../src/games/slice/utils/board.js';
import { charge, newFusion } from '../src/games/slice/utils/fusion.js';
import { skills } from '../src/games/slice/config/skills.js';
import { themes } from '../src/games/slice/config/themes.js';
import { sampleSkill } from '../src/games/slice/render/skillBook.js';

// 主题图谱的格位不同，按透视、吹散、停表、破封、回收、补对的顺序核对。
const forms = {
    orchard: [0, 1, 4, 2, 3, 5],
    workshop: [1, 0, 3, 2, 4, 5],
    meadow: [0, 1, 2, 3, 4, 5]
};

function sealed(id, x, y, z = 0, kind = 11) {
    return { id, x, y, z, hidden: 2, kind };
}

// 四摞都在普通爆区外，槽内有一对和一个单件，补对的第三件压在最底下。
function cast(theme, action, level = 1) {
    const form = forms[theme][action];
    const skill = sampleSkill(theme, form);
    const [a, b, kind] = skill.kinds;
    // 爆点材料可能是弹簧或锅炉，另选不同的对子和单件，保持测试盘合法。
    const pair = kind === 9 ? 8 : 9;
    const single = kind === 10 ? 6 : 10;
    const fusion = charge(charge(newFusion(theme), theme, a), theme, b);
    const center = { id: 1, x: 0, y: 0, z: 0, hidden: 0, kind };
    const tiles = [
        center,
        sealed(2, -2, 0, 0, pair),
        sealed(3, -2, 0, 1),
        sealed(4, 2, 0),
        sealed(5, 0, 2),
        sealed(6, 0, -2)
    ];
    const tray = [kind, kind, pair, pair, single].map((kind, i) => ({
        ...center,
        kind,
        id: 101 + i
    }));
    const board = { level, blastSeed: 0, tiles, tray };
    const { power } = previewBlast(board, center, fusion);
    assert.equal(power.theme, theme);
    assert.equal(power.action, action);
    assert.deepEqual(power.skill, skill);
    assert.equal(power.assist, undefined);

    const [step, assist] = resolve(board, center, fusion).steps;
    assert.deepEqual(step.fusion, power.next);
    assert.deepEqual(step.fusion.pending, []);
    assert.equal(step.fusion.count, 1);
    assert.deepEqual(step.power.targets, power.targets);
    assert.deepEqual(step.power.returning, power.returning);
    assert.equal(step.power.seconds, power.seconds);
    assert.deepEqual(step.pair, tray.slice(0, 2));
    assert.equal(step.board.tiles.length + step.board.tray.length, tiles.length + tray.length - 3);
    return { power, landed: step.board, assist, tiles: tiles.slice(1), pair, single };
}

for (const [theme, order] of Object.entries(forms)) {
    const title = themes[theme].name;

    test(title + '三消后消耗组合槽，按选定目标结算六种能力', () => {
        const sight = cast(theme, 0);
        assert.equal(sight.power.targets.length, 3);
        assert.deepEqual(sight.landed.tiles, sight.tiles);

        const wind = cast(theme, 1);
        assert.ok(wind.power.targets.includes(3));
        assert.ok(exposed(wind.landed).some((tile) => tile.id === 2));

        assert.equal(cast(theme, 2).power.seconds, 5);
        const intro = cast(theme, 2, 0);
        assert.equal(intro.power.seconds, 0);
        assert.equal(intro.power.targets.length, 2);
        const burst = cast(theme, 3);
        assert.equal(burst.power.targets.length, 4);
        for (const { landed, power } of [intro, burst]) {
            for (const tile of landed.tiles)
                assert.equal(!tile.hidden, power.targets.includes(tile.id));
        }

        const recall = cast(theme, 4);
        assert.deepEqual(
            recall.landed.tray.map((t) => t.kind),
            [recall.pair, recall.pair]
        );
        assert.ok(exposed(recall.landed).some((t) => t.id === 105 && !t.hidden));

        const { landed, assist, single } = cast(theme, 5);
        assert.ok(landed.tiles.every((tile) => !tile.hidden));
        assert.equal(assist.tile.id, 2);
        assert.equal(assist.aided, true);
        assert.equal(assist.fusion, undefined);
        assert.deepEqual(
            assist.board.tray.map((t) => t.kind),
            [single]
        );
    });

    test(title + '图谱六招可手选爆点，停表后恢复倒计时，传说能触发三连觉醒', async (t) => {
        const { tap, advance, frame } = await openSlice(t, null, { openLobby: theme });
        const saved = structuredClone(frame.saved);
        tap(151, 635);
        for (const [action, form] of order.entries()) {
            const { name, kinds } = sampleSkill(theme, form);
            assert.ok(frame.labels.includes(name));
            tap(95 + (form % 3) * 100, 246 + Math.floor(form / 3) * 148);
            assert.ok(frame.labels.includes('试招 · ' + name));
            const before = frame.items;
            const center = before.find(
                ({ tile, y }) => tile.kind === kinds[2] && tile.x === 0 && tile.y === 0 && y < 500
            );
            assert.ok(center, name + '应能选中中间爆点');
            tap(center.x, center.y);
            advance(1150);
            if (action === 0) {
                // 透视时封口标志仍在，实际提交给绘制器的已是正面。
                const lit = frame.items.filter((p) => p.tile.hidden && p.index === p.tile.kind);
                assert.ok(lit.length >= 3);
            }
            advance(3650);
            if (action === 2) {
                assert.ok(frame.labels.includes('01:00'));
                assert.ok(frame.labels.some((s) => s.startsWith('❄ 停表')));
                advance(6000);
                assert.ok(frame.labels.some((s) => s.startsWith('00:')));
            }
            if (action === 5) {
                advance(5100);
                assert.ok(frame.labels.includes('三连爆 · ' + skills[theme].awakening));
            }
            assert.equal(before.length - frame.items.length, action === 5 ? 9 : 3);
            assert.ok(!frame.items.some((p) => p.tile.id === center.tile.id));
            tap(366, 20);
        }
        tap(339, 118);
        assert.deepEqual(frame.saved, saved);
    });
}
