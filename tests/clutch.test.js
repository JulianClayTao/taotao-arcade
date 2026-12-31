import test from 'node:test';
import assert from 'node:assert/strict';

import { openSlice } from './utils/sliceHost.js';
import { clutchTrial } from '../src/games/slice/web.js';
import { animate, createTurn } from '../src/games/slice/render/turn.js';
import { setup, resolve } from '../src/games/slice/utils/board.js';
import { themes } from '../src/games/slice/config/themes.js';
import { release } from '../src/games/slice/render/debris.js';
import { measure, platePoint } from '../src/games/slice/render/layout.js';

const view = { width: 390, height: 693, left: 0, right: 0, top: 0, bottom: 0 };

test('挑战共八层，每种十五件。五种主题均有明显大小差异，密封后不泄露尺寸', () => {
    const board = setup(1);
    assert.equal(board.total, 180);
    assert.equal(new Set(board.tiles.map((tile) => tile.z)).size, 8);
    for (const [key, theme] of Object.entries(themes)) {
        const layout = measure(view, 0, 1, key);
        const sample = board.tiles[0];
        const sizes = [];
        const covers = new Set();
        for (const [kind] of theme.items.entries()) {
            assert.equal(board.tiles.filter((tile) => tile.kind === kind).length, 15);
            const face = { ...sample, kind, hidden: 0 };
            sizes.push(platePoint(face, layout).scale);
            covers.add(platePoint({ ...face, hidden: 2 }, layout).scale);
        }
        assert.ok(Math.max(...sizes) / Math.min(...sizes) >= 1.45);
        assert.equal(covers.size, 1);
    }
});

test('六格危局由真实三连消解围，高低落差与撤回重演一致', () => {
    const { board, guide } = clutchTrial();
    const result = resolve(board, guide);
    assert.equal(result.steps.length, 3);
    const step = result.steps[0];
    const drops = release(board, step, measure(view, 0, 1), 1);
    assert.ok(drops.some((p) => p.slide && p.delay >= 0.05));
    assert.ok(drops.some((p) => !p.slide && p.delay < 0.05));
    assert.equal(result.board.tray.length, 0);
    assert.deepEqual(resolve(board, guide), result);
});

test('高堆分批回落，同一落点先下后上，低帧率也只触发一次坍塌', () => {
    const { board, guide } = clutchTrial();
    const layout = measure(view, 0, 1, 'orchard');
    const result = resolve(board, guide);
    const step = result.steps[0];
    const moved = release(board, step, layout, 1).filter((p) => {
        const from = p.start.tile;
        const to = p.target.tile;
        return from.x !== to.x || from.y !== to.y;
    });
    assert.ok(moved.length >= 8);
    assert.equal(new Set(moved.map((p) => p.impact)).size, moved.length);
    let stacked = false;
    for (const p of moved) {
        const tile = p.target.tile;
        const lower = moved.find((body) => {
            const other = body.target.tile;
            return other.x === tile.x && other.y === tile.y && other.z < tile.z;
        });
        if (lower) {
            stacked = true;
            assert.ok(lower.impact < p.impact);
        }
    }
    assert.ok(stacked);

    for (const dt of [1 / 60, 1 / 20]) {
        const turn = createTurn(board, result, []);
        const drops = [];
        let collapses = 0;
        for (let time = 0; time < 3 && !turn.index; time += dt) {
            animate(turn, layout, dt, (type) => {
                if (type === 'drop') drops.push(time);
                if (type === 'collapse') collapses++;
            });
        }
        assert.equal(turn.index, 1);
        assert.equal(collapses, 1);
        assert.equal(drops.length, 2);
        assert.ok(drops[1] - drops[0] >= 0.5);
        assert.ok(drops[1] - drops[0] <= 0.7);
    }
});

test('只剩一格时听到心跳，三连消只触发一次翻盘和强震，下一手停止告警', async (t) => {
    const audio = [];
    const vibrations = [];
    const trial = { theme: 'orchard', ...clutchTrial() };
    const { frame, advance, replay, game } = await openSlice(t, null, {
        trial,
        createSound: (path) => ({ play: () => audio.push(path), stop() {} }),
        vibrate: (ms) => vibrations.push(ms)
    });
    advance(1400);
    assert.equal(frame.items.length, 180);
    assert.ok(frame.labels.includes('05:00'));
    const target = frame.items.find((p) => p.tile.id === trial.guide);
    const point = { x: target.x, y: target.y };
    game.input({ ...point, type: 'down' });
    advance(1600);
    game.input({ ...point, type: 'cancel' });
    assert.ok(audio.includes('assets/lastPulse.wav'));
    assert.ok(!audio.includes('assets/breakFree.wav'));
    advance(100);
    audio.length = 0;
    const labels = replay([trial.guide]);
    advance(1800);
    assert.ok(labels.includes('极限翻盘'));
    assert.equal(frame.items.length, 171);
    assert.equal(frame.saved.challenge.move.board.tray.length, 0);
    assert.equal(frame.saved.challenge.move.best, 3);
    assert.equal(audio.filter((path) => path === 'assets/breakFree.wav').length, 1);
    const knock = 'assets/bodyKnock.wav';
    assert.equal(audio.filter((path) => path === knock).length, 3);
    assert.ok(audio.indexOf(knock) < audio.indexOf('assets/breakFree.wav'));
    assert.ok(audio.includes('assets/pileRush.wav'));
    assert.ok(!audio.includes('assets/lastPulse.wav'));
    assert.equal(vibrations.filter((ms) => ms === 42).length, 1);
});
