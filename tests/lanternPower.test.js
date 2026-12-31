import test from 'node:test';
import assert from 'node:assert/strict';

import { exposed, resolve, previewBlast } from '../src/games/slice/utils/board.js';
import { charge, newFusion } from '../src/games/slice/utils/fusion.js';
import { measure, positions, platePoint } from '../src/games/slice/render/layout.js';
import { moveJade } from '../src/games/slice/render/jadeCast.js';
import { sampleSkill } from '../src/games/slice/render/skillBook.js';

function parcel(id, x, y = 0, z = 0, kind = 11) {
    return { id, kind, x, y, z, hidden: 2 };
}

// 锦囊放在普通爆破翻面范围外，单独检验技能带来的变化。
function cast(form, extra = [], tiles = [parcel(2, -2), parcel(3, 2), parcel(4, 0, 2)]) {
    const skill = sampleSkill('lantern', form);
    const [a, b, kind] = skill.kinds;
    const fusion = charge(charge(newFusion('lantern'), 'lantern', b), 'lantern', a);
    const center = { id: 1, kind, x: 0, y: 0, z: 0, hidden: 0 };
    const tray = [kind, kind, ...extra].map((held, i) => ({ ...center, id: 101 + i, kind: held }));
    const board = { level: 1, blastSeed: 0, tray, tiles: [center, ...tiles] };

    const blind = structuredClone(board);
    for (const tile of blind.tiles) {
        if (!tile.hidden) continue;
        Object.defineProperty(tile, 'kind', { get: () => assert.fail('预览偷看锦囊') });
    }
    const { power } = previewBlast(blind, blind.tiles[0], fusion);
    assert.equal(power.theme, 'lantern');
    assert.equal(power.skill.form, form);
    assert.deepEqual(power.skill, skill);
    const { steps } = resolve(board, center, fusion);
    const [first] = steps;
    assert.deepEqual(first.fusion, power.next);
    assert.deepEqual(first.power.targets, power.targets);
    assert.deepEqual(first.power.returning, power.returning);
    return { power, first, steps, board, center };
}

test('灯映长街只在演出时透视三只锦囊，落地后仍保持原朝向', () => {
    const { first, power, board, center } = cast(0);
    assert.equal(power.targets.length, 3);
    assert.deepEqual(first.board, resolve(board, center).board);
    const layout = measure(
        { width: 390, height: 693, left: 0, right: 0, top: 0, bottom: 0 },
        0,
        true,
        1
    );
    for (const t of [0.6, 1]) {
        const poses = positions(first.board, layout);
        moveJade(poses, { ...platePoint(center, layout), t, power, fade: 1 }, layout);
        for (const id of power.targets) assert.equal(poses.get(id).flip, t === 1 ? undefined : 1);
    }
});

test('锦鲤跃门无对子时改开两只锦囊，爆竹迎春可同时打开四只', () => {
    const fish = cast(1, [9]);
    assert.equal(fish.power.pair, false);
    assert.equal(fish.steps.length, 1);
    const crackers = cast(3, [], [parcel(2, -2), parcel(3, 2), parcel(4, 0, 2), parcel(5, 0, -2)]);
    assert.equal(fish.power.targets.length, 2);
    assert.equal(crackers.power.targets.length, 4);
    for (const { power, first } of [fish, crackers]) {
        for (const tile of first.board.tiles) {
            assert.equal(!tile.hidden, power.targets.includes(tile.id));
        }
    }
});

test('锦鲤只补对，三阳开泰同时破封。补出的第三件可以在堆底且不重复蓄能', () => {
    for (const form of [1, 5]) {
        const buried = parcel(2, -2, 0, 0, 9);
        const top = parcel(3, -2, 0, 1);
        const { power, first, steps } = cast(form, [9, 9], [buried, top, parcel(4, 2)]);
        assert.equal(power.pair, true);
        assert.equal(power.assist, undefined);
        assert.equal(power.targets.length, form === 1 ? 0 : 2);
        assert.equal(first.power.assist, buried.id);
        const hidden = first.board.tiles.filter((tile) => tile.hidden);
        assert.equal(hidden.length, form === 1 ? 2 : 0);
        assert.equal(steps.length, 2);
        const second = steps[1];
        assert.equal(second.tile.id, buried.id);
        assert.equal(second.aided, true);
        assert.equal(second.fusion, undefined);
        assert.equal(second.board.tray.length, 0);
    }
});

test('金玉满堂拨开远处堆顶，露出下层物件，不触发玉境的停表', () => {
    const base = parcel(2, 3);
    const top = parcel(3, 3, 0, 1);
    const { board, center, power, first } = cast(2, [], [base, top]);
    assert.equal(power.seconds, 0);
    assert.deepEqual(power.targets, [top.id]);
    assert.deepEqual(resolve(board, center).board.tiles, [base, top]);
    assert.ok(exposed(first.board).some((tile) => tile.id === base.id));
    assert.equal(first.board.tiles.length, 2);
});

test('福从天降只退回最后一件单品，保留槽内对子', () => {
    const { first, power, board } = cast(4, [6, 9, 10, 9]);
    const single = board.tray.find((tile) => tile.kind === 10);
    assert.deepEqual(power.returning, [single.id]);
    assert.deepEqual(
        first.board.tray.map((tile) => tile.kind),
        [6, 9, 9]
    );
    assert.ok(exposed(first.board).some((tile) => tile.id === single.id && !tile.hidden));
});
