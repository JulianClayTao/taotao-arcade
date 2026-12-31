import test from 'node:test';
import assert from 'node:assert/strict';

import { setup, resolve } from '../src/games/slice/utils/board.js';
import { advance, progress, newMission } from '../src/games/slice/utils/mission.js';
import { createJadeAudio } from '../src/games/slice/utils/jadeAudio.js';

test('果园按不同花色计数，连爆逐组计入，切换主题与回退不污染原进度', () => {
    const board = setup(1, () => 0);
    const first = resolve(board, 142);
    const second = resolve(first.board, 144);
    const third = resolve(second.board, 145);
    let mission = advance('orchard', newMission(), second);
    assert.equal(progress('orchard', mission), 0);
    mission = advance('orchard', mission, third);
    assert.equal(progress('orchard', mission), 1);
    assert.equal(progress('orchard', advance('orchard', mission, third)), 1);

    const triple = { steps: [0, 1, 2].map((kind) => ({ ...third.steps[0], tile: { kind } })) };
    const after = advance('orchard', mission, triple);
    assert.equal(progress('orchard', after), 3);
    assert.equal(progress('orchard', mission), 1);
    assert.equal(progress('jade', after), 0);
    const switched = advance('jade', after, triple);
    assert.equal(progress('jade', switched), 3);
    assert.equal(progress('orchard', switched), 3);
});

test('工坊只计入实际闪过又反扣的牌，重复选择同一编号不会叠加', () => {
    let board = setup(1, () => 0);
    let mission = newMission();
    for (const id of [149, 179, 177, 163, 145, 144, 142]) {
        const result = resolve(board, id);
        board = result.board;
        mission = advance('workshop', mission, result);
    }
    assert.equal(progress('workshop', mission), 1);
    const next = board.tiles.find((tile) => tile.hidden === 2 && mission.marked.has(tile.id));
    const take = resolve(board, next);
    const complete = advance('workshop', mission, take);
    assert.equal(progress('workshop', complete), 2);
    assert.equal(progress('workshop', advance('workshop', complete, take)), 2);
    const shuffled = { ...mission, marked: new Set() };
    assert.equal(progress('workshop', advance('workshop', shuffled, take)), 1);
});

test('萌爪森林只统计被炸开爪印袋的玩偶，连爆与重复开袋按编号去重', () => {
    const mission = newMission();
    const tile = { id: 16, hidden: 2 };
    const blind = { steps: [{ tile, pair: [], flipped: [] }] };
    const click = advance('meadow', mission, blind);
    assert.equal(progress('meadow', click), 0);

    const burst = {
        steps: [{ tile, pair: [1, 2], glimpse: 9, flipped: [3, 4] }, { flipped: [4, 5, 6] }]
    };
    const collected = advance('meadow', click, burst);
    assert.deepEqual([...collected.picked], [3, 4, 5, 6]);
    assert.equal(progress('meadow', advance('meadow', collected, burst)), 4);
    assert.equal(progress('meadow', click), 0);
});

test('切换主题释放旧音效并按花色调整音高，通用声音保持同一实例', (t) => {
    const clips = new Map();
    const audio = createJadeAudio((path) => {
        const clip = { dispose: t.mock.fn(), play: t.mock.fn() };
        clips.set(path, clip);
        return clip;
    });
    const select = clips.get('assets/select.wav');
    const win = clips.get('assets/win.wav');
    audio.setTheme('orchard');
    assert.equal(select.dispose.mock.callCount(), 1);
    audio.play('hit', 1, 1);
    audio.play('hit', 1, 4);
    const hits = clips.get('assets/orchardHit.wav').play.mock.calls;
    assert.ok(hits[0].arguments[0] < hits[1].arguments[0]);
    audio.setTheme('workshop');
    audio.play('slam', 3, 10);
    assert.equal(clips.get('assets/workshopSlam.wav').play.mock.callCount(), 1);
    assert.equal(clips.get('assets/win.wav'), win);
    assert.equal(win.dispose.mock.callCount(), 0);
});

function orchardSounds() {
    const events = [];
    const audio = createJadeAudio((path) => {
        return {
            play(rate, volume) {
                events.push({ path, rate, volume });
            },
            stop() {}
        };
    }, 'orchard');
    return { audio, events };
}

test('果园开场、飞入与连爆同步叠声，重击逐级增强，接力弹响升高', () => {
    const { audio, events } = orchardSounds();

    function layered(name, value, kind) {
        const before = events.length;
        audio.play(name, value, kind);
        assert.equal(events.length - before, 2, name);
        return events.at(-1);
    }

    layered('pop');
    layered('launch');
    layered('pour');
    layered('select', 0, 1);
    audio.play('land', 0, 1);
    const heavy = events.at(-1);
    audio.play('land', 0, 9);
    const light = events.at(-1);
    assert.equal(heavy.path, 'assets/orchardLand.wav');
    assert.ok(heavy.rate < light.rate);

    const hit = layered('hit', 1, 1);
    const second = layered('slam', 2, 1);
    const accent = layered('combo', 2);
    const third = layered('slam', 3, 1);
    const final = layered('combo', 3);
    assert.ok(hit.volume < second.volume && second.volume < third.volume);
    assert.ok(second.rate > third.rate);
    assert.ok(final.rate > accent.rate);
    assert.ok(events.every(({ volume, rate }) => volume > 0 && volume <= 1 && rate > 0));
});

test('果园密集碰撞限频，爆破后先压低反弹音量，停止时重置', (t) => {
    let now = 10000;
    t.mock.method(Date, 'now', () => now);
    const { audio, events } = orchardSounds();
    audio.play('bump', 0, 1);
    assert.equal(events.length, 0);
    for (let i = 0; i < 50; i++) audio.play('bump', 1, 1);
    assert.equal(events.length, 1);
    const normal = events[0].volume;
    audio.play('hit', 1, 1);
    audio.play('bump', 1, 1);
    assert.equal(events.length, 3);
    now += 130;
    audio.play('bump', 1, 1);
    assert.equal(events.length, 4);
    assert.ok(events.at(-1).volume < normal);
    audio.stop();
    audio.play('bump', 1, 1);
    assert.equal(events.length, 5);
    assert.equal(events.at(-1).volume, normal);
});
