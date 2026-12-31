import test from 'node:test';
import assert from 'node:assert/strict';

import { openSlice, introRoute } from './utils/sliceHost.js';
import { kindCount } from '../src/games/slice/config/levels.js';
import { itemSounds } from '../src/games/slice/config/itemSound.js';

const voices = itemSounds.meadow.taps.map(([clip]) => 'assets/' + clip + '.wav');

async function forest(t) {
    const calls = [];
    const host = await openSlice(t, null, {
        openLobby: 'meadow',
        createSound: (path) => ({
            play(rate) {
                if (voices.includes(path)) calls.push({ path, rate });
            },
            stop() {}
        })
    });
    host.tap(195, 530);
    host.advance(1700);
    return { ...host, calls };
}

test('盲袋按下、取消和翻面前不泄露叫声，揭晓后读档不重复播放', async (t) => {
    const { frame, game, tap, advance, replay, reload, calls } = await forest(t);
    replay(introRoute);
    advance(1500);
    calls.length = 0;
    const { tile, x, y } = frame.items.findLast((p) => p.tile.hidden);
    const current = () => frame.items.find((p) => p.tile.id === tile.id);
    game.input({ type: 'down', x, y });
    advance(250);
    game.input({ type: 'cancel', x, y });
    advance(500);
    assert.equal(current().index, kindCount);
    assert.equal(calls.length, 0);

    tap(x, y);
    advance(370);
    assert.equal(current().index, kindCount);
    assert.equal(calls.length, 0);
    advance(180);
    assert.equal(current().index, tile.kind);
    assert.equal(calls.length, 1);
    assert.equal(calls[0].path, voices[tile.kind]);
    assert.equal(frame.saved.challenge.pending, tile.id);

    await reload();
    tap(195, 319);
    advance(1400);
    assert.equal(frame.saved.challenge.move.board.tray[0].id, tile.id);
    assert.equal(calls.length, 1);
});

test('盲选凑齐第三只玩偶时延续升调，爆炸翻开的其他玩偶不跟着叫', async (t) => {
    const { frame, tap, advance, replay, calls } = await forest(t);
    // 固定开局的两只明面狗狗和同款盲袋，三消后会翻开附近的其他盲袋。
    replay([23, 25]);
    advance(800);
    const bag = frame.items.find((p) => p.tile.id === 24);
    assert.equal(bag.index, kindCount);
    const sealed = frame.items.filter((p) => p.tile.hidden).map((p) => p.tile.id);
    tap(bag.x, bag.y);
    advance(750);
    assert.equal(calls.length, 3);
    assert.ok(calls[2].rate > calls[1].rate);

    // 三消和爆炸翻牌都不应重复触发玩偶叫声。
    advance(1800);
    assert.ok(frame.items.some((p) => sealed.includes(p.tile.id) && !p.tile.hidden));
    assert.equal(calls.length, 3);
    assert.ok(calls.every((call) => call.path === voices[bag.tile.kind]));
});
