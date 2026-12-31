import test from 'node:test';
import assert from 'node:assert/strict';

import { distance, blastArea } from '../src/games/slice/utils/pile.js';
import { animate, createTurn, drawFlights, launchFlight } from '../src/games/slice/render/turn.js';
import {
    hint,
    setup,
    exposed,
    resolve,
    shuffle,
    freeSlots,
    previewBlast
} from '../src/games/slice/utils/board.js';
import { levels, maxStack, kindCount } from '../src/games/slice/config/levels.js';
import { measure, positions, trayPoint, platePoint } from '../src/games/slice/render/layout.js';
import { fruitItem, createProduce } from '../src/games/slice/render/produce.js';
import { drawOrchard } from '../src/games/slice/render/fruitScene.js';

const view = { width: 390, height: 844, left: 0, right: 0, top: 0, bottom: 0 };

// 无离屏画布时，绘制排序和点选都走游戏的实物路径。
function drawPile(t, board, layout, poses = positions(board, layout)) {
    const gradient = () => ({ addColorStop() {} });
    const ctx = new Proxy(
        { createLinearGradient: gradient, createRadialGradient: gradient },
        { get: (target, key) => target[key] ?? (() => {}) }
    );
    const { theme } = layout;
    const { tools, time } = levels[board.level];
    const state = { theme, board, uses: tools, left: time, pouring: 1.13 };
    const art = { theme, energy: {}, resonance: { draw() {}, trails() {} } };
    const renderer = createProduce(() => null, art);
    t.after(renderer.dispose);
    drawOrchard(ctx, state, layout, art, renderer, poses, 1, null, null, 0);
    return (x, y) => renderer.pick(board, x, y)?.tile ?? null;
}

function seeded(seed = 83) {
    return () => {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        return seed / 4294967296;
    };
}

function tile(id, kind, x = 0, y = 0, z = 0, hidden = 0) {
    return { id, kind, x, y, z, hidden };
}

function verify(board) {
    const items = board.tiles.concat(board.tray);
    assert.equal(new Set(items.map((item) => item.id)).size, items.length);
    const counts = Array(kindCount).fill(0);
    for (const item of items) {
        assert.ok(Number.isInteger(item.kind) && item.kind >= 0 && item.kind < kindCount);
        assert.ok([0, 1, 2].includes(item.hidden));
        counts[item.kind]++;
    }
    assert.ok(counts.every((n) => n % 3 === 0));
    const columns = new Map();
    for (const { x, y, z } of board.tiles) {
        assert.ok(Number.isInteger(x) && Number.isInteger(y) && Number.isInteger(z));
        assert.ok(x * x + y * y <= 11 && z >= 0 && z < maxStack);
        const key = x + 7 * y;
        if (!columns.has(key)) columns.set(key, []);
        columns.get(key).push(z);
    }
    for (const heights of columns.values()) {
        assert.ok(heights.sort().every((height, i) => height === i));
    }
    const tops = exposed(board);
    assert.equal(tops.length, columns.size);
    for (const { x, y, z } of tops) assert.equal(z, columns.get(x + y * 7).length - 1);
}

test('未满七槽时腾槽不改变盘面，满槽时只退末三件且不保留旧位移', (t) => {
    let board = setup(1, seeded());
    for (let i = 0; i < 7; i++) {
        assert.equal(freeSlots(board), board);
        const held = new Set(board.tray.map((item) => item.kind));
        const pick = exposed(board).find((item) => item.z > 0 && !held.has(item.kind));
        const result = resolve(board, pick);
        assert.equal(result.status, i < 6 ? 'play' : 'lost');
        board = result.board;
    }
    const oldTop = exposed(board)[0];
    oldTop.landedLast = true;
    Object.assign(board.tray[5], { shiftX: 0.39, shiftY: -0.24, twist: 2 });
    const saved = structuredClone(board);
    const next = freeSlots(board);
    assert.deepEqual(board, saved);
    assert.deepEqual(next.tray, board.tray.slice(0, 4));
    assert.equal(next.tiles.length, board.tiles.length + 3);
    assert.equal(next.blastSeed, board.blastSeed);
    const returned = next.tiles.slice(-3);
    assert.deepEqual(
        next.tiles.filter((item) => item.landedLast),
        returned
    );
    for (const [index, item] of returned.entries()) {
        const original = board.tray[index + 4];
        assert.equal(item.id, original.id);
        assert.equal(item.kind, original.kind);
        assert.equal(item.hidden, 0);
        assert.ok(!('shiftX' in item || 'shiftY' in item || 'twist' in item));
        assert.ok(exposed(next).includes(item));
        assert.ok(item.z > 0);
        for (const other of returned.slice(0, index)) {
            assert.ok(Math.hypot(item.x - other.x, item.y - other.y) >= 2);
        }
        assert.ok(resolve(next, item.id));
    }
    for (const spin of [0, 1, 2, 3, 4, 5]) {
        const layout = measure(view, spin, next.level, 'jade');
        const pick = drawPile(t, next, layout);
        for (const item of returned) {
            const p = platePoint(item, layout);
            assert.equal(pick(p.x, p.y), item);
        }
    }
    assert.equal(freeSlots(next), next);
    verify(next);
});

test('残局腾槽优先放到不同的空位，不覆盖已经露出的物件', () => {
    const board = {
        level: 1,
        tray: [0, 0, 1, 1, 2, 2, 3].map((kind, i) => tile(i + 1, kind)),
        tiles: [tile(8, 0), tile(9, 1, -1), tile(10, 2, 1), tile(11, 3, 0, 1), tile(12, 3, 0, -1)]
    };
    const next = freeSlots(board);
    assert.equal(exposed(next).length, next.tiles.length);
    assert.equal(next.tiles.length, 8);
    assert.equal(resolve(next, 8).steps[0].pair.length, 2);
    verify(next);
});

test('云海首关收两节竹子、两尾锦鲤和三朵梅花，在第七格引爆三次，连续消掉九件', () => {
    let board = setup(0, seeded());
    assert.equal(board.tiles.length, 27);
    assert.equal(exposed(board).length, 21);
    const pattern = [1, 1, 0, 0, 4, 4, 4];
    for (const [i, id] of levels[0].opening.entries()) {
        assert.equal(hint(board), id);
        const result = resolve(board, id);
        const { steps } = result;
        assert.equal(steps[0].tile.kind, pattern[i]);
        assert.equal(steps[0].tile.hidden, 0);
        if (i < 6) {
            assert.equal(steps.length, 1);
            assert.equal(steps[0].pair.length, 0);
            assert.equal(result.board.tray.length, i + 1);
        } else {
            const backs = exposed(board).filter((tile) => tile.hidden === 2);
            assert.ok(backs.filter((tile) => steps[0].flipped.includes(tile.id)).length >= 2);
            assert.deepEqual(
                steps.map((step) => step.tile.kind),
                [4, 1, 0]
            );
            assert.deepEqual(
                steps.map((step) => step.board.tray.length),
                [4, 2, 0]
            );
            assert.ok(steps.every((step) => step.pair.length === 2));
            assert.equal(result.board.tiles.length, 18);
            assert.equal(result.status, 'play');
        }
        board = result.board;
    }
});

test('挑战关每局重排，十二种物件都按三件成组，三个道具各一次', () => {
    const left = setup(1, seeded(425));
    const right = setup(1, seeded(933));
    const kinds = (board) => board.tiles.map((item) => item.kind);
    assert.notDeepEqual(kinds(left), kinds(right));
    for (const board of [left, right]) {
        verify(board);
        assert.equal(new Set(kinds(board)).size, kindCount);
        assert.deepEqual(levels[board.level].tools, { undo: 1, hint: 1, shuffle: 1 });
    }
});

test('挑战关起手有四组可消，六个包裹分散在堆顶，深层只留一个包裹', () => {
    for (let seed = 1; seed <= 100; seed++) {
        const board = setup(1, seeded(seed));
        const surface = new Set(exposed(board));
        const open = Array(kindCount).fill(0);
        for (const t of surface) {
            if (!t.hidden) open[t.kind]++;
        }
        assert.deepEqual(open.sort(), [2, 2, 2, 2, 2, 2, 2, 2, 3, 4, 4, 4]);
        const sealed = board.tiles.filter((tile) => tile.hidden);
        const shown = sealed.filter((tile) => surface.has(tile));
        assert.equal(sealed.length, 7);
        assert.equal(shown.length, 6);
        assert.ok(shown.every((tile) => tile.z >= 3));
        for (const tile of shown) {
            assert.ok(shown.every((other) => tile === other || distance(tile, other) >= 2));
        }
        verify(board);
    }
});

test('边缘较稳，高堆和连爆扩大波及范围，预览与首波使用同一片区域', () => {
    const board = setup(1, seeded());
    const top = exposed(board);
    const targets = top.filter((t) => !t.hidden);
    const high = top.find((t) => t.z >= 3 && t.x === 0 && t.y === 0);
    const edge = top.find((t) => t.z === 0 && t.x ** 2 + t.y ** 2 >= 8);
    const core = blastArea(board.tiles, high, 1);
    const rim = blastArea(board.tiles, edge, 1);
    assert.ok(core.high && rim.edge);
    assert.ok(core.outer.size > rim.outer.size);
    assert.ok(blastArea(board.tiles, edge, 2).outer.size > rim.outer.size);
    assert.ok(blastArea(board.tiles, high, 3).outer.size > core.outer.size);
    const target = targets.find((t) => targets.filter((v) => v.kind === t.kind).length === 3);
    let state = board;
    for (const t of targets.filter((t) => t !== target && t.kind === target.kind))
        state = resolve(state, t).board;
    const preview = previewBlast(state, target);
    const { area } = resolve(state, target).steps[0];
    assert.deepEqual(preview.inner, area.inner);
    assert.deepEqual(preview.outer, area.outer);
    assert.equal(preview.focus, area.focus);
});

test('空中短暂露出物件，约半秒后重新密封并可按落点拿回', (t) => {
    const layout = measure(view, 0, 1, 'jade');
    let board = setup(1, () => 0);
    const trio = exposed(board).filter((t) => !t.hidden && t.kind === 0);
    for (const t of trio.slice(0, 2)) board = resolve(board, t).board;
    const result = resolve(board, trio[2]);
    const saved = structuredClone(result);
    const turn = createTurn(board, result, []);
    const id = result.steps[0].glimpse;
    const back = result.board.tiles.find((item) => item.id === id);
    assert.equal(back.hidden, 2);
    let faceTime = 0;
    let cues = 0;
    const onEmit = (type) => {
        if (type === 'glimpse') cues++;
    };
    let frame;
    for (let i = 0; i < 130; i++) {
        frame = animate(turn, layout, 0.016, onEmit);
        const p = frame.poses.get(id);
        if (frame.memory && p.flip === 1) {
            assert.equal(fruitItem(p, layout).index, back.kind);
            faceTime += 0.016;
        }
        if (frame.done) break;
    }
    assert.ok(frame.done);
    assert.ok(faceTime > 0.48 && faceTime < 0.6);
    assert.equal(cues, 1);
    const landing = frame.poses.get(id);
    assert.equal(fruitItem(landing, layout).index, kindCount);
    const pick = drawPile(t, result.board, layout, frame.poses);
    const picked = pick(landing.x, landing.y);
    assert.equal(picked, back);
    assert.equal(resolve(result.board, picked).board.tray[0].kind, back.kind);
    assert.deepEqual(result, saved);
});

test('预览不泄露包裹内容或随机结果，换一个爆点会改变必开目标和接力结果', () => {
    const left = tile(5, 0, -2);
    const right = tile(6, 0, 2);
    const board = {
        level: 1,
        blastSeed: 0,
        tray: [tile(1, 0), tile(2, 0), tile(3, 1), tile(4, 1)],
        tiles: [
            left,
            right,
            tile(7, 1, -2, 1, 0, 2),
            tile(8, 2, 2, 1, 0, 2),
            tile(9, 0, 0, 2, 0, 1),
            tile(10, 0, 0, -2, 0, 2),
            tile(11, 2),
            tile(12, 2, 0, -1),
            tile(13, 3, -2, -1),
            tile(14, 3, -1, 1, 0, 2),
            tile(15, 3, 1, 1, 0, 2)
        ]
    };
    const before = structuredClone(board);
    for (const item of board.tiles.slice(2)) assert.equal(previewBlast(board, item), null);
    const preview = previewBlast(board, left);
    assert.equal(preview.center, left.id);
    assert.deepEqual(preview.pair, [1, 2]);
    assert.equal(preview.focus, 7);
    assert.deepEqual(preview.inner, new Set([7, 13, 14]));
    assert.deepEqual(preview.outer, new Set([11, 12]));
    assert.equal(previewBlast(board, right).focus, 8);

    // 交换两个包裹的内容并改变爆破种子，预览仍只能看见相同的位置。
    const swapped = structuredClone(board);
    swapped.tiles[2].kind = 2;
    swapped.tiles[3].kind = 1;
    swapped.blastSeed = 537;
    assert.deepEqual(previewBlast(swapped, swapped.tiles[0]), preview);
    assert.deepEqual(board, before);
    for (const blastSeed of [0, 12046, 222222]) {
        const state = { ...board, blastSeed };
        const a = resolve(state, left);
        const b = resolve(state, right);
        assert.ok(a.steps[0].flipped.includes(7));
        assert.ok(b.steps[0].flipped.includes(8));
        assert.equal(a.steps[1].tile.id, 7);
        assert.equal(b.steps.length, 1);
        verify(a.board);
        verify(b.board);
    }
});

test('首波同时揭出两件可接力的物件，第二波不会把排队的第三件重新封住', () => {
    const board = {
        level: 1,
        blastSeed: 12046,
        tray: [0, 0, 1, 1, 2, 2].map((kind, i) => tile(i + 1, kind)),
        tiles: [
            tile(7, 0),
            tile(8, 1, 1, 0, 0, 2),
            tile(9, 2, 1, 1, 0, 2),
            tile(10, 3, 2, 0),
            tile(11, 3, 1, 2),
            tile(12, 3, 2, 2)
        ]
    };
    const { steps, board: after } = resolve(board, 7);
    assert.deepEqual(steps[0].flipped, [8, 9]);
    assert.ok(!steps[1].covered.includes(9));
    assert.deepEqual(
        steps.map((step) => step.tile.id),
        [7, 8, 9]
    );
    assert.equal(after.tray.length, 0);
    verify(after);
});

test('交错连点时同类相邻，后面的物件连续让位，收取记录保留原顺序', () => {
    const layout = measure(view, 0, 1);
    const board = { level: 1, tiles: [], tray: [tile(1, 0), tile(2, 1), tile(3, 2)] };
    const flights = [];
    function add(item) {
        launchFlight(flights, item, board.tray, layout);
        board.tray.push(item);
    }

    function frame(dt) {
        const poses = positions(board, layout);
        drawFlights(flights, poses, layout, dt, () => {});
        return poses;
    }

    add(tile(4, 0));
    assert.equal(frame(0).get(2).x, trayPoint(1).x);
    const moving = frame(0.1);
    assert.ok(moving.get(2).x > trayPoint(1).x && moving.get(2).x < trayPoint(2).x);
    add(tile(5, 1));
    assert.ok(Math.abs(frame(0).get(3).x - moving.get(3).x) < 1e-8);
    const settled = frame(0.6);
    for (const [i, id] of [1, 4, 2, 5, 3].entries()) {
        assert.equal(settled.get(id).x, trayPoint(i).x);
    }
    assert.deepEqual(
        board.tray.map((item) => item.id),
        [1, 2, 3, 4, 5]
    );
    board.tray.pop();
    assert.equal(frame(0).get(3).x, trayPoint(3).x);
});

test('远处物件飞行更久，连点不抢先落槽，第三件等回弹结束再聚拢', () => {
    const layout = measure(view, 0, 1, 'orchard');
    const near = tile(1, 0, -1, 3);
    const far = tile(2, 0, -1, -3);
    const single = [];
    launchFlight(single, near, [], layout);
    const flights = [];
    launchFlight(flights, far, [], layout);
    assert.ok(single[0].duration >= 0.42);
    assert.ok(flights[0].duration > single[0].duration + 0.05);
    assert.ok(flights[0].duration <= 0.52);

    const board = { level: 1, tiles: [], tray: [far] };
    const landed = [];
    const draw = (dt) => {
        const poses = positions(board, layout);
        drawFlights(flights, poses, layout, dt, (type, pose) => {
            if (type === 'land') landed.push(pose.tile.id);
        });
    };
    draw(0.025);
    launchFlight(flights, near, board.tray, layout);
    board.tray.push(near);
    assert.equal(flights.length, 2);
    const remaining = flights[0].duration - flights[0].age;
    const turn = createTurn(board, {}, flights);
    assert.equal(turn.age, -remaining);
    draw(0.31);
    assert.deepEqual(landed, []);
    draw(0.09);
    draw(0);
    assert.deepEqual(landed, [far.id, near.id]);
    draw(0.14);
    assert.equal(flights.length, 0);
    assert.equal(landed.length, 2);
});

test('连爆分开撞击、奖励和开封的时机，暂停不重复触发，落稳后才接下一波', () => {
    const layout = measure(view, 0, 0, 'jade');
    let board = setup(0, seeded());
    for (let i = 0; i < 6; i++) board = resolve(board, hint(board)).board;
    const result = resolve(board, hint(board));
    const turn = createTurn(board, result, []);
    const events = [];
    let time = 0;
    const emit = (type) => {
        if (type !== 'trail') events.push({ type, time });
    };
    let done = false;
    while (!done && time < 5) {
        time += 0.016;
        done = animate(turn, layout, 0.016, emit).done;
        if (!done) {
            const count = events.length;
            animate(turn, layout, 0, emit);
            assert.equal(events.length, count);
        }
    }
    // 0.42 秒首次聚拢、两次 0.35 秒接力，另含三次定格与散落。
    assert.ok(done && time >= 4.75 && time < 4.8);
    const times = (name) =>
        events.filter((event) => event.type === name).map((event) => event.time);
    const contacts = times('contact');
    const impacts = times('impact');
    assert.equal(contacts.length, 3);
    assert.ok(contacts[0] >= 0.42 && contacts[0] < 0.437);
    for (const [i, at] of contacts.entries()) {
        assert.ok(Math.abs(impacts[i] - at - 0.08) < 0.017);
        if (i > 0) assert.ok(Math.abs(at - contacts[i - 1] - 1.56) < 0.017);
    }
    const rewards = times('reward');
    assert.equal(impacts.length, 3);
    assert.equal(rewards.length, 2);
    for (const [i, reward] of rewards.entries()) {
        const delay = reward - impacts[i + 1];
        assert.ok(delay > 0.12 && delay < 0.18);
    }
    assert.ok(times('flip')[0] > impacts[0] + 0.2);
    assert.ok(times('drop')[0] > times('flip')[0]);
});

test('连爆后可以点到露出的物件，重叠处取上层，撤回重放落点一致', (t) => {
    let board = setup(0, () => 0);
    const opening = levels[0].opening;
    for (const id of opening.slice(0, -1)) board = resolve(board, id).board;
    const saved = structuredClone(board);
    const id = opening.at(-1);
    const result = resolve(board, id);
    const after = result.board;
    verify(after);
    const landed = after.tiles.filter((t) => t.shiftX !== undefined);
    assert.ok(landed.length > 8);
    assert.ok(landed.every((t) => [t.shiftX, t.shiftY, t.twist].every(Number.isFinite)));
    const above = exposed(after).find((top) =>
        landed.some((t) => t.z === top.z - 1 && t.x === top.x && t.y === top.y)
    );
    assert.ok(above);
    const under = landed.find((t) => t.z === above.z - 1 && t.x === above.x && t.y === above.y);
    const layout = measure(view, 0, 0, 'jade');
    const hit = drawPile(t, after, layout);
    const p = platePoint(above, layout);
    assert.equal(hit(p.x, p.y), above);
    const lower = platePoint(under, layout);
    assert.equal(hit(lower.x, lower.y), above);
    const pick = hit(lower.x, lower.y + 20);
    assert.equal(pick, under);
    const removed = resolve(after, pick).board;
    verify(removed);
    assert.equal(removed.tray[0].id, under.id);
    assert.deepEqual(
        removed.tiles.find((t) => t.id === above.id),
        { ...above, z: above.z - 1 }
    );
    assert.equal(resolve(removed, pick), null);
    assert.equal(resolve(after, under.id), null);
    const next = resolve(after, above.id).board;
    assert.ok(exposed(next).includes(under));
    assert.equal(next.tray.length, 1);
    assert.equal(next.tray[0].id, above.id);
    verify(next);
    assert.deepEqual(board, saved);
    assert.deepEqual(resolve(board, id), result);
    const other = resolve({ ...board, blastSeed: 54321 }, id);
    const places = (b) => b.tiles.map(({ x, y, z }) => [x, y, z]);
    assert.notDeepEqual(places(other.board), places(after));
});

test('无离屏画布时完全遮挡不会穿透，上层轮廓外能点到错开的下层', (t) => {
    const under = tile(1, 3);
    const above = tile(2, 2, 0, 0, 1);
    const board = { level: 1, tiles: [above, under], tray: [] };
    const layout = measure(view, 0, board.level, 'jade');
    const pose = { x: 150, y: 300, scale: 1, rz: 0 };
    const poses = new Map([
        [under.id, { ...pose, tile: under, z: 0 }],
        [above.id, { ...pose, tile: above, z: 30 }]
    ]);
    const covered = drawPile(t, board, layout, poses);
    assert.equal(covered(150, 300), above);
    assert.equal(covered(169, 280), null);
    poses.get(under.id).x += 10;
    const offset = drawPile(t, board, layout, poses);
    assert.equal(offset(169, 280), under);
    assert.equal(offset(168, 300), above);
    assert.equal(offset(175, 300), under);
});

test('无法读取像素时，野餐盒倾斜后仍能点到上沿露出的菠萝', (t) => {
    const pineapple = tile(1, 7);
    const picnic = tile(2, 3, 0, 0, 1, 2);
    const board = { level: 1, tiles: [picnic, pineapple], tray: [] };
    const layout = measure(view, 0, board.level);
    const pose = { x: 150, y: 300, scale: 1, rz: 0 };
    const poses = new Map([
        [pineapple.id, { ...pose, tile: pineapple, z: 0 }],
        [picnic.id, { ...pose, tile: picnic, z: 30, rz: Math.PI / 2 }]
    ]);
    const pick = drawPile(t, board, layout, poses);
    assert.equal(pick(150, 300), picnic);
    assert.equal(pick(169, 300), picnic);
    assert.equal(pick(158, 286), pineapple);
});

test('抽出下层银杏引爆时，已经可见的竹子不会参与连消', () => {
    const leaf = tile(5, 3);
    const bamboo = { ...tile(6, 1, 0, 0, 1), shiftX: 0.5, shiftY: 0 };
    const board = {
        level: 1,
        blastSeed: 0,
        tray: [tile(1, 1), tile(2, 1), tile(3, 3), tile(4, 3)],
        tiles: [leaf, bamboo]
    };
    const saved = structuredClone(board);
    const result = resolve(board, leaf);
    assert.equal(result.steps.length, 1);
    assert.equal(result.board.tiles[0].id, bamboo.id);
    assert.deepEqual(result.board.tray, board.tray.slice(0, 2));
    verify(result.board);
    assert.deepEqual(board, saved);
});

test('普通点选露出第三件同类不会自动消除', () => {
    const board = {
        level: 0,
        tray: [tile(1, 1), tile(2, 1)],
        tiles: [tile(3, 1), tile(4, 2, 0, 0, 1)]
    };
    assert.equal(resolve(board, 3), null);
    assert.equal(resolve(board, 99), null);
    const result = resolve(board, 4);
    assert.equal(result.steps.length, 1);
    assert.equal(result.board.tray.length, 3);
    assert.equal(exposed(result.board)[0].id, 3);
    assert.equal(resolve(result.board, 3).steps[0].pair.length, 2);
});

test('爆破把相邻堆顶推远，只连消新露出的物件，已可见的对子保持原样', () => {
    const board = {
        level: 0,
        tray: [4, 4, 1, 1, 2, 2].map((kind, i) => tile(i + 1, kind)),
        tiles: [tile(7, 4), tile(8, 1, 1), tile(9, 5, 1, 0, 1), tile(10, 2, -2)]
    };
    const before = structuredClone(board);
    const result = resolve(board, 7);
    assert.deepEqual(
        result.steps.map((step) => step.tile.id),
        [7, 8]
    );
    assert.deepEqual(
        result.board.tray.map((item) => item.kind),
        [2, 2]
    );
    const moved = result.board.tiles.find((item) => item.id === 9);
    assert.ok(moved.x > 1 && moved.z === 0);
    assert.ok(result.board.tiles.some((item) => item.id === 10));
    assert.ok(result.steps[0].board.tiles.some((item) => item.id === 8));
    assert.deepEqual(board, before);
});

test('第七格先判三消，未凑成三件才失败，撤回后原盘不变', () => {
    const board = setup(0, seeded());
    let state = board;
    for (let kind = 0; kind < 6; kind++) {
        const item = exposed(state).find((entry) => entry.kind === kind);
        state = resolve(state, item.id).board;
    }
    const saved = structuredClone(state);
    const result = resolve(state, exposed(state)[0].id);
    assert.equal(result.status, 'lost');
    assert.equal(result.board.tray.length, 7);
    assert.equal(hint(result.board), null);
    assert.equal(resolve(result.board, exposed(result.board)[0].id), null);
    assert.deepEqual(state, saved);
    assert.deepEqual(board, setup(0, seeded()));
});

test('洗牌只换图案，不动槽中物件、位置、层高或可见范围', () => {
    const start = setup(1, seeded());
    const board = resolve(start, hint(start)).board;
    const saved = structuredClone(board);
    const mixed = shuffle(board, () => 0.999);
    const kinds = (state) => state.tiles.map((item) => item.kind).sort();
    const positions = (state) =>
        state.tiles.map(({ id, x, y, z, hidden }) => [id, x, y, z, hidden]);
    assert.notDeepEqual(mixed.tiles, board.tiles);
    assert.deepEqual(positions(mixed), positions(board));
    assert.deepEqual(kinds(mixed), kinds(board));
    assert.deepEqual(mixed.tray, board.tray);
    assert.deepEqual(board, saved);
});

test('六槽已满且第三件被压住时，洗牌能让手里的对子解围', () => {
    const board = {
        level: 0,
        tray: [0, 0, 1, 2, 3, 4].map((kind, i) => tile(i + 1, kind)),
        tiles: [
            tile(7, 1, -1),
            tile(8, 3, 1),
            tile(9, 0),
            tile(10, 2, 0, 0, 1),
            tile(11, 1, -2),
            tile(12, 2, 2),
            tile(13, 3, 0, -1),
            tile(14, 4, 0, 1),
            tile(15, 4, 1, 1)
        ]
    };
    assert.equal(hint(board), null);
    assert.equal(resolve(board, 9), null);
    const third = board.tiles.find((item) => item.id === 9);
    assert.equal(
        hint(board, (item) => item === third),
        third.id
    );
    assert.equal(resolve(board, third).board.tray.length, 4);
    assert.equal(resolve(board, 10).status, 'lost');
    const mixed = shuffle(board, () => 0.999);
    verify(mixed);
    const result = resolve(mixed, hint(mixed));
    assert.equal(result.status, 'play');
    assert.equal(result.board.tray.length, 4);
});

test('两关均可按提示走完，每步快照只移除成套的三件，不重叠、不悬空', () => {
    assert.equal(levels.length, 2);
    for (const [level, config] of levels.entries()) {
        let board = setup(level, seeded(53 + level));
        const total = board.tiles.length;
        assert.equal(total, level ? 180 : 27);
        assert.equal(config.time, level ? 300 : null);
        assert.equal(new Set(board.tiles.map((tile) => tile.kind)).size, level ? 12 : 6);
        assert.equal(exposed(board).length, level ? 37 : 21);
        const top = exposed(board);
        assert.equal(top.filter((item) => item.hidden === 2).length, level ? 6 : 4);
        assert.equal(top.filter((item) => item.hidden === 1).length, level ? 0 : 3);
        const visible = Array(kindCount).fill(0);
        top.filter((item) => !item.hidden).forEach((item) => visible[item.kind]++);
        assert.ok(visible.filter((n) => n >= 3).length >= (level ? 4 : 1));
        verify(board);
        let status = 'play';
        let chains = 0;
        for (let turn = 0; turn < total && status === 'play'; turn++) {
            const id = hint(board);
            assert.ok(id, `第 ${level + 1} 关第 ${turn + 1} 手无解`);
            const result = resolve(board, id);
            assert.ok(result);
            assert.ok(result.steps.length >= 1 && result.steps.length <= 3);
            if (result.steps.length > 1) chains++;
            for (const step of result.steps) {
                assert.ok(exposed(board).some((item) => item.id === step.tile.id));
                const cleared = step.pair.length > 0;
                if (cleared) {
                    assert.equal(step.pair.length, 2);
                    assert.ok(
                        step.pair.every(
                            (item) => item.kind === step.tile.kind && board.tray.includes(item)
                        )
                    );
                }
                assert.equal(step.board.tiles.length, board.tiles.length - 1);
                assert.equal(step.board.tray.length, board.tray.length + (cleared ? -2 : 1));
                assert.ok(!step.board.tiles.some((item) => item.id === step.tile.id));
                assert.ok(step.board.tray.every((item) => item.hidden === 0));
                for (const flipped of step.flipped) {
                    assert.ok(cleared);
                    assert.ok(board.tiles.find((item) => item.id === flipped).hidden);
                    assert.equal(exposed(step.board).find((item) => item.id === flipped).hidden, 0);
                }
                for (const covered of step.covered) {
                    assert.ok(cleared);
                    const prior = board.tiles.find((item) => item.id === covered);
                    const landed = exposed(step.board).find((item) => item.id === covered);
                    assert.equal(prior.hidden, 0);
                    assert.equal(landed.hidden, 2);
                    assert.equal(landed.kind, prior.kind);
                }
                if (step.covered.length)
                    assert.ok(exposed(step.board).some((item) => !item.hidden));
                if (step !== result.steps[0]) assert.equal(step.tile.hidden, 0);
                verify(step.board);
                board = step.board;
            }
            assert.equal(result.board, board);
            status = result.status;
        }
        assert.ok(chains > 0);
        assert.equal(status, 'won', config.name);
        assert.equal(hint(board), null);
        assert.equal(board.tiles.length + board.tray.length, 0);
    }
});

test('两种包裹都可直接盲选，揭晓后入槽，第三件直接消除', () => {
    const board = {
        level: 0,
        tray: [],
        tiles: [tile(1, 2, 0, 0, 0, 2), tile(2, 2, 1, 0, 0, 1), tile(3, 2, -1, 0, 0, 2)]
    };
    const first = resolve(board, 1);
    assert.equal(first.board.tray[0].hidden, 0);
    assert.deepEqual(first.steps[0].flipped, []);
    assert.equal(board.tiles[0].hidden, 2);
    const next = resolve(first.board, 2);
    assert.ok(next.board.tray.every((item) => !item.hidden));
    const last = resolve(next.board, 3);
    assert.equal(last.status, 'won');
    assert.equal(last.steps[0].pair.length, 2);
});

test('原地的包裹也能被近处爆炸打开并带出连锁，远处包裹保持原样', () => {
    const board = {
        level: 0,
        tray: [tile(1, 1), tile(2, 1), tile(3, 2), tile(4, 2)],
        tiles: [tile(5, 1), tile(6, 2, 1, 0, 0, 2), tile(7, 3, -3, 0, 0, 1)]
    };
    const result = resolve(board, 5);
    assert.deepEqual(result.steps[0].flipped, [6]);
    assert.equal(result.steps[1].tile.id, 6);
    assert.equal(result.steps[1].tile.hidden, 0);
    assert.deepEqual(result.board.tiles, [board.tiles[2]]);
});

test('同一波可开封和再密封，记住物件盲选可继续消除，提示和撤回不重掷', () => {
    const board = {
        level: 1,
        blastSeed: 222222,
        tray: [tile(1, 0), tile(2, 0), tile(3, 1), tile(4, 1)],
        tiles: [
            tile(5, 0, 0, 0, 1),
            tile(6, 1),
            tile(7, 2, 1, 0, 0, 2),
            tile(8, 2, -1),
            tile(9, 2, -3, 0, 0, 2)
        ]
    };
    const before = structuredClone(board);
    const result = resolve(board, 5);
    assert.equal(result.steps.length, 1);
    assert.deepEqual(result.steps[0].flipped, [7]);
    assert.deepEqual(result.steps[0].covered, [6]);
    assert.deepEqual(
        result.board.tiles.find((item) => item.id === 9),
        board.tiles[4]
    );
    verify(result.board);
    const match = resolve(result.board, 6);
    assert.equal(match.steps[0].tile.hidden, 2);
    assert.equal(match.steps[0].pair.length, 2);
    assert.equal(match.board.tray.length, 0);
    hint(board);
    assert.deepEqual(resolve(board, 5), result);
    assert.deepEqual(board, before);
    const other = resolve({ ...board, blastSeed: 0 }, 5);
    assert.equal(other.steps.length, 2);
    assert.equal(other.steps[1].tile.id, 6);
});

test('爆区只剩一件物品时，结算后保持可见', () => {
    for (const hidden of [0, 1, 2]) {
        const board = {
            level: 1,
            tray: [tile(1, 0), tile(2, 0), tile(3, 1), tile(4, 1)],
            tiles: [tile(5, 0), tile(6, 1, 1, 0, 0, hidden)]
        };
        for (const blastSeed of [0, 111111, 222222]) {
            const result = resolve({ ...board, blastSeed }, 5);
            assert.deepEqual(result.steps[0].covered, []);
            assert.equal(result.steps[0].board.tiles[0].hidden, 0);
            if (hidden) assert.equal(result.status, 'won');
        }
    }
});

test('只剩两格时提示优先拿开压住第三件的物件，无法隔层点选', () => {
    const board = {
        level: 1,
        tray: [0, 0, 1, 2, 3].map((kind, i) => tile(i + 1, kind)),
        tiles: [
            tile(6, 1, -1),
            tile(7, 1, -1, 0, 1),
            tile(8, 0),
            tile(9, 4, 0, 0, 1),
            tile(10, 2, 1),
            tile(11, 2, 1, 0, 1),
            tile(12, 3, 2),
            tile(13, 3, 2, 0, 1),
            tile(14, 4, 3),
            tile(15, 4, 3, 0, 1)
        ]
    };
    verify(board);
    assert.equal(hint(board), 9);
    assert.equal(resolve(board, 8), null);
    const next = resolve(board, 9).board;
    assert.equal(hint(next), 8);
    assert.equal(resolve(next, 8).board.tray.length, 4);
});
