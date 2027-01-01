import test from 'node:test';
import assert from 'node:assert/strict';

import { openSlice } from './utils/sliceHost.js';
import { game as config } from '../src/config/games.js';

async function withMusic(t, options = {}) {
    const events = [];
    const host = await openSlice(t, null, {
        ...options,
        createMusic(path) {
            assert.equal(path, config.music);
            events.push('create');
            return {
                play: (volume) => events.push(volume),
                pause: () => events.push('pause'),
                dispose: () => events.push('dispose')
            };
        }
    });
    return { ...host, events };
}

test('进入后才起播，换主题和切前后台复用同一首曲子，图鉴试听和对局自动压低音乐', async (t) => {
    const saved = { concealed: { level: 0, unlocked: 0 } };
    const { game, tap, events, advance, reload } = await withMusic(t, { saved, openLobby: false });
    advance(800);
    tap(69, 507);
    tap(195, 645);
    assert.deepEqual(events, []);
    tap(195, 645);
    const lobby = events.at(-1);
    assert.ok(lobby > 0 && lobby < 1);
    tap(365, 265);
    advance(650);
    assert.deepEqual(events, ['create', lobby]);
    tap(78, 638);
    const preview = events.at(-1);
    assert.ok(preview > 0 && preview < lobby);
    tap(15, 220);
    game.suspend();
    assert.equal(events.at(-1), 'pause');
    advance(100);
    assert.deepEqual(events, ['create', lobby, preview, lobby, 'pause', lobby]);
    tap(195, 530);
    advance(1900);
    const play = events.at(-1);
    assert.ok(play > 0 && play < lobby);
    tap(366, 20);
    assert.equal(events.at(-1), 'pause');
    tap(195, 319);
    assert.equal(events.at(-1), play);
    await reload();
    assert.equal(events.at(-1), 'dispose');
    assert.equal(events.filter((event) => event === 'create').length, 1);
});

test('旧静音存档默认不下载音乐，分别切换音效和音乐后读档保留两项设置', async (t) => {
    const { frame, events, tap, reload } = await withMusic(t, { saved: { muted: true } });
    tap(358, 34);
    assert.ok(frame.labels.includes('背景音乐'));
    assert.deepEqual(events, []);
    tap(195, 317);
    assert.equal(frame.saved.musicMuted, false);
    assert.equal(frame.saved.muted, true);
    const volume = events.at(-1);
    assert.ok(volume > 0);
    await reload();
    tap(358, 34);
    assert.deepEqual(events, ['create', volume, 'dispose', 'create', volume]);
    tap(195, 264);
    assert.equal(frame.saved.muted, false);
    assert.equal(events.at(-1), volume);
    tap(195, 317);
    assert.equal(frame.saved.musicMuted, true);
    assert.equal(frame.saved.muted, false);
    assert.equal(events.at(-1), 'pause');
    await reload();
    tap(358, 34);
    assert.equal(events.at(-1), 'dispose');
});
