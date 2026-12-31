import test from 'node:test';
import assert from 'node:assert/strict';

import { position, landingRandom } from '../src/games/slice/utils/pile.js';
import { hint, setup, exposed, resolve, previewBlast } from '../src/games/slice/utils/board.js';
import { charge, newFusion } from '../src/games/slice/utils/fusion.js';
import { measure, positions, platePoint } from '../src/games/slice/render/layout.js';
import { jadeAim, aimStart, choosePoint } from '../src/games/slice/render/jadeAim.js';
import { moveJade } from '../src/games/slice/render/jadeCast.js';
import { planJade } from '../src/games/slice/utils/jadePower.js';
import { sampleSkill } from '../src/games/slice/render/skillBook.js';

const view = { width: 390, height: 693, left: 0, right: 0, top: 0, bottom: 0 };
const layout = measure(view, 0, true, 1);

function tile(id, kind, x = 0, y = 0, z = 0, hidden = 0) {
    return { id, kind, x, y, z, hidden };
}

function sealed() {
    return [
        tile(2, 6, -1, 0, 0, 2),
        tile(3, 6, 0, -1, 0, 2),
        tile(4, 6, 1, 0, 0, 2),
        tile(5, 7, 0, 1, 0, 2),
        tile(6, 7, 0, 2, 0, 1),
        tile(7, 7, 0, 3, 0, 2)
    ];
}

// 按图谱的示例牌组蓄好两格，第三种已有一对，留最后一件供玩家选爆点。
function ready(form, tiles = sealed(), extra = []) {
    const [a, b, kind] = sampleSkill('jade', form).kinds;
    const fusion = charge(charge(newFusion(), 'jade', a), 'jade', b);
    const tray = [kind, kind, ...extra].map((held, i) => tile(101 + i, held));
    const center = tile(1, kind);
    const board = { level: 1, blastSeed: 0, tray, tiles: [center, ...tiles] };
    return { board, center, fusion };
}

test('六种图谱配方均可触发，预览不读取暗面和落地随机数，撤回重放保持一致', () => {
    for (let form = 0; form < 6; form++) {
        const { board, center, fusion } = ready(form);
        const snapshot = structuredClone({ board, fusion });
        const other = structuredClone(board);
        for (const t of other.tiles) {
            if (t.hidden) Object.defineProperty(t, 'kind', { get: () => assert.fail('偷看暗面') });
        }
        Object.defineProperty(other, 'blastSeed', { get: () => assert.fail('预读落地随机数') });
        const preview = previewBlast(board, center, fusion);
        assert.deepEqual(previewBlast(other, other.tiles[0], fusion), preview);
        assert.equal(previewBlast(board, board.tiles[1], fusion), null);
        assert.equal(previewBlast(board, center, newFusion()).power, null);
        assert.equal(preview.power.skill.form, form);

        const result = resolve(board, center, fusion);
        const first = result.steps[0];
        assert.deepEqual(first.fusion, preview.power.next);
        assert.deepEqual(first.power.targets, preview.power.targets);
        assert.equal(first.fusion.count, 1);
        assert.deepEqual(first.fusion.pending, []);
        assert.deepEqual({ board, fusion }, snapshot);
        assert.deepEqual(resolve(snapshot.board, center.id, snapshot.fusion), result);
    }
});

test('锦鲤透视只在演出窗口翻亮指定玉匣，不改写普通落地朝向', () => {
    const { board, center, fusion } = ready(0);
    const { power, board: landed } = resolve(board, center, fusion).steps[0];
    assert.deepEqual(landed, resolve(board, center).board);
    assert.deepEqual(power.targets, [2, 3, 4]);
    const back = landed.tiles.find((t) => t.hidden && power.targets.includes(t.id));
    assert.ok(back);
    const origin = platePoint(center, layout);
    for (const t of [0.1, 0.62, 0.99]) {
        const poses = positions(landed, layout);
        moveJade(poses, { ...origin, t, form: 0, power, fade: 1 }, layout);
        assert.equal(poses.get(back.id).flip, t === 0.62 ? 1 : undefined);
        assert.equal(poses.get(7).flip, undefined);
    }
    assert.ok(back.hidden);
});

test('飞燕把普通爆区以外的三摞高堆吹开，露出下层物件', () => {
    const stacks = [];
    for (let z = 0; z < 3; z++) {
        stacks.push(tile(2 + z, 6, -3, 0, z), tile(5 + z, 7, 3, 0, z), tile(8 + z, 10, 0, 3, z));
    }
    const { board, center, fusion } = ready(1, stacks);
    const normal = resolve(board, center);
    assert.deepEqual(normal.board.tiles, stacks);
    const { power, board: landed } = resolve(board, center, fusion).steps[0];
    assert.deepEqual(power.targets, [4, 7, 10]);
    // 连爆中已排队的堆顶会被保留，不能重复计作吹散目标。
    assert.deepEqual(planJade(board, center, fusion, 2, [4]).targets, [7, 10]);
    for (const id of power.targets) {
        const from = board.tiles.find((t) => t.id === id);
        const to = landed.tiles.find((t) => t.id === id);
        assert.notEqual(position(from), position(to));
        assert.ok(exposed(landed).some((t) => t.id === id - 1));
    }
});

test('弯月在挑战关提供五秒停表，初试不限时改为破封', () => {
    const { board, center, fusion } = ready(2);
    const { power, board: landed } = resolve(board, center, fusion).steps[0];
    assert.equal(power.seconds, 5);
    assert.deepEqual(power.targets, []);
    assert.deepEqual(landed, resolve(board, center).board);

    const intro = resolve({ ...board, level: 0 }, center, fusion).steps[0];
    assert.equal(intro.power.seconds, 0);
    assert.equal(intro.power.targets.length, 2);
    for (const id of intro.power.targets) {
        assert.equal(intro.board.tiles.find((t) => t.id === id).hidden, 0);
    }
});

test('竹节引雷按住换爆点会换目标，松手后按预览编号破封，滑开取消', () => {
    const { board, center: left, fusion } = ready(3, []);
    left.x = -2;
    const right = tile(2, left.kind, 2);
    board.tiles.push(right, tile(3, 6, -3, 0, 0, 2), tile(4, 7, 3, 0, 0, 2));
    const options = [left, right];
    const press = aimStart(board, left, platePoint(left, layout), fusion, options);
    assert.equal(choosePoint(press, layout, press.start), left);
    assert.equal(choosePoint(press, layout, { x: 15, y: 15 }), null);
    const selected = choosePoint(press, layout, platePoint(right, layout));
    assert.equal(selected, right);
    assert.deepEqual(press.preview.power.targets, [3]);
    const switched = jadeAim(board, selected, fusion, press.ids);
    assert.deepEqual(switched.power.targets, [4]);
    const result = resolve(board, selected, fusion).steps[0];
    assert.deepEqual(result.power.targets, switched.power.targets);
    assert.equal(result.board.tiles.find((t) => t.id === 4).hidden, 0);
    assert.equal(result.board.tiles.find((t) => t.id === 3).hidden, 2);

    const crowded = ready(3);
    const full = resolve(crowded.board, crowded.center, crowded.fusion).steps[0];
    assert.equal(full.power.targets.length, 4);
    assert.ok(full.power.targets.every((id) => full.flipped.includes(id) && id !== full.glimpse));
});

test('梅花优先归还末尾单件，已有对子不动，连爆中的史诗技能能归还两件', () => {
    const { board, center, fusion } = ready(4, sealed(), [8, 9, 10, 9]);
    const step = resolve(board, center, fusion).steps[0];
    assert.deepEqual(step.power.returning, [105]);
    assert.deepEqual(
        step.board.tray.map((t) => t.kind),
        [8, 9, 9]
    );
    assert.ok(exposed(step.board).some((t) => t.id === 105 && !t.hidden));
    const first = tile(1, 4);
    const chain = {
        level: 1,
        blastSeed: 0,
        tiles: [
            first,
            tile(2, 5, -1, 0, 0, 2),
            tile(3, 9, -3),
            tile(4, 9, -3, 1),
            tile(5, 10, 3),
            tile(6, 10, 3, 1)
        ],
        tray: [4, 4, 9, 5, 10, 5].map((kind, i) => tile(101 + i, kind))
    };
    const result = resolve(chain, first, charge(newFusion(), 'jade', 0));
    const second = result.steps[1];
    assert.equal(second.power.skill.epic, true);
    assert.equal(second.fusion.best.epic, true);
    assert.deepEqual(second.power.returning, [103, 105]);
    assert.equal(result.board.tray.length, 0);
    for (const id of second.power.returning)
        assert.ok(exposed(result.board).some((t) => t.id === id && !t.hidden));
});

test('化龙预览只告知有对子，结算才破封并抽出底层第三个，补对不再蓄能', () => {
    const buried = tile(2, 8, -3, 0, 0, 2);
    const stack = [buried, tile(3, 6, -3, 0, 1, 2), tile(4, 6, 0, 3, 0, 2), tile(5, 6, 3, 0, 0, 2)];
    const { board, center, fusion } = ready(5, stack, [8, 8]);
    const preview = previewBlast(board, center, fusion).power;
    assert.equal(preview.pair, true);
    assert.equal(preview.assist, undefined);
    assert.ok(!preview.targets.includes(buried.id));
    const swapped = structuredClone(board);
    swapped.tiles[1].kind = 6;
    swapped.tiles[3].kind = 8;
    assert.deepEqual(previewBlast(swapped, swapped.tiles[0], fusion).power, preview);
    const initial = structuredClone({ board, fusion });
    const result = resolve(board, center, fusion);
    assert.equal(result.steps.length, 2);
    const [cast, assist] = result.steps;
    assert.equal(cast.power.assist, buried.id);
    assert.deepEqual(cast.power.targets, preview.targets);
    assert.ok(cast.board.tiles.every((t) => !t.hidden));
    assert.equal(assist.tile.id, buried.id);
    assert.equal(assist.aided, true);
    assert.equal(assist.fusion, undefined);
    assert.equal(assist.power, undefined);
    assert.deepEqual(cast.fusion.pending, []);
    assert.equal(result.board.tray.length, 0);
    assert.ok(result.board.tiles.every((t) => t.z === 0));
    assert.deepEqual({ board, fusion }, initial);
});

test('随机挑战逐手到通关，每波只消除配对的三件，保留余下每件的编号和花色', () => {
    for (const seed of [1, 2, 3, 5, 9, 21]) {
        let board = setup(1, landingRandom(1234, seed), true);
        let fusion = newFusion();
        const stock = new Map(board.tiles.map((t) => [t.id, t.kind]));
        let status = 'play';
        for (let n = 0; n < 150 && status === 'play'; n++) {
            const id = hint(board);
            assert.ok(id, '随机局应有可取物件，种子 ' + seed);
            const result = resolve(board, id, fusion);
            for (const step of result.steps) {
                if (step.fusion) fusion = step.fusion;
                if (step.pair.length) {
                    assert.equal(step.pair.length, 2);
                    for (const t of [...step.pair, step.tile]) {
                        assert.equal(stock.get(t.id), step.tile.kind);
                        stock.delete(t.id);
                    }
                }
                board = step.board;
                const remaining = board.tiles.concat(board.tray);
                assert.equal(remaining.length, stock.size);
                assert.equal(new Set(remaining.map((t) => t.id)).size, stock.size);
                for (const t of remaining) assert.equal(stock.get(t.id), t.kind);
            }
            status = result.status;
        }
        assert.equal(status, 'won');
        assert.equal(stock.size, 0);
        assert.ok(fusion.count > 0);
    }
});
