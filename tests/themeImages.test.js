import test from 'node:test';
import assert from 'node:assert/strict';

import { openSlice } from './utils/sliceHost.js';

function imagesWithFailure(t, missing) {
    t.mock.method(console, 'warn', () => {});
    const paths = [];
    let failed = true;
    return {
        paths,
        recover() {
            failed = false;
        },
        async loadImage(path) {
            paths.push(path);
            if (failed && path === missing) throw new Error(path);
            return { path, width: 1200, height: 900 };
        }
    };
}

test('其它主题载入失败仍可玩果园，切换失败保留当前主题，点同一按钮重试', async (t) => {
    const source = imagesWithFailure(t, 'assets/town.webp');
    const { frame, game, tap, advance } = await openSlice(t, null, source);
    assert.equal(game.backdrop.path, 'assets/kitchen.webp');
    tap(299, 469);
    assert.equal(game.backdrop.path, 'assets/atelier.webp');
    tap(299, 469);
    await new Promise(setImmediate);
    advance(50);
    assert.equal(game.backdrop.path, 'assets/atelier.webp');
    assert.ok(frame.labels.includes('切换失败，点主题名重试'));
    source.recover();
    tap(299, 469);
    await new Promise(setImmediate);
    advance(50);
    assert.equal(game.backdrop.path, 'assets/town.webp');
    assert.equal(source.paths.filter((p) => p === 'assets/festival.webp').length, 1);
    assert.equal(source.paths.filter((p) => p === 'assets/town.webp').length, 3);
});

test('初次进入直接加载果园，当前主题失败可以点击重试', async (t) => {
    const source = imagesWithFailure(t, 'assets/produce.webp');
    const { frame, game, tap, advance } = await openSlice(t, null, { ...source, openLobby: false });
    assert.equal(source.paths.length, 5);
    assert.ok(frame.labels.includes('载入失败，点此重试'));
    source.recover();
    tap(195, 346);
    await new Promise(setImmediate);
    advance(1000);
    assert.equal(game.backdrop.path, 'assets/kitchen.webp');
    assert.equal(source.paths.length, 6);
    assert.equal(frame.atlas, 'assets/produce.webp');
});
