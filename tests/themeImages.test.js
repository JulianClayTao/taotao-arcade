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

test('启动页和大厅设置共用适龄说明，返回各自的入口且不穿透', async (t) => {
    const saved = { concealed: { level: 0, unlocked: 0 } };
    const { game, frame, tap, advance } = await openSlice(t, null, { saved, openLobby: false });
    assert.ok(frame.labels.includes('健康游戏忠告'));
    assert.ok(frame.labels.includes('合理安排时间，享受健康生活。'));
    assert.equal(game.hit(195, 530), false);
    game.input({ type: 'down', x: 195, y: 645 });
    game.input({ type: 'cancel' });
    game.input({ type: 'up', x: 195, y: 645 });
    advance(300);
    assert.ok(frame.labels.includes('进入游戏'));

    tap(69, 507);
    assert.ok(frame.labels.includes('适合 16 周岁及以上用户'));
    assert.equal(game.hit(195, 530), false);
    tap(195, 645);
    assert.ok(frame.labels.includes('进入游戏'));
    tap(195, 645);
    assert.ok(frame.labels.includes('开始挑战'));
    assert.equal(game.hit(296, 34), false);
    tap(358, 34);
    assert.ok(frame.labels.includes('游戏设置'));
    assert.ok(frame.labels.includes('适龄说明'));
    tap(195, 478);
    assert.ok(frame.labels.includes('适合 16 周岁及以上用户'));
    assert.equal(game.hit(195, 530), false);
    tap(195, 645);
    assert.ok(frame.labels.includes('游戏设置'));
    tap(195, 478);
    game.input({ type: 'key', key: 'Escape' });
    advance(50);
    assert.ok(frame.labels.includes('游戏设置'));
    tap(332, 209);
    assert.ok(!frame.labels.includes('游戏设置'));
    game.suspend();
    advance(100);
    assert.ok(frame.labels.includes('开始挑战'));
    assert.ok(!frame.labels.includes('进入游戏'));
    assert.deepEqual(frame.saved, saved);
});

test('其它主题载入失败仍可玩果园，切换失败保留当前主题，点同一按钮重试', async (t) => {
    const source = imagesWithFailure(t, 'assets/town.webp');
    const { frame, game, tap, advance } = await openSlice(t, null, source);
    assert.equal(game.backdrop.path, 'assets/kitchen.webp');
    tap(195, 456);
    assert.equal(game.backdrop.path, 'assets/atelier.webp');
    tap(269, 456);
    await new Promise(setImmediate);
    advance(50);
    assert.equal(game.backdrop.path, 'assets/atelier.webp');
    assert.ok(frame.labels.includes('切换失败，点主题名重试'));
    source.recover();
    tap(269, 456);
    await new Promise(setImmediate);
    advance(50);
    assert.equal(game.backdrop.path, 'assets/town.webp');
    assert.equal(source.paths.filter((p) => p === 'assets/festival.webp').length, 1);
    assert.equal(source.paths.filter((p) => p === 'assets/town.webp').length, 3);
});

test('初次进入直接加载果园，当前主题失败可以点击重试', async (t) => {
    const source = imagesWithFailure(t, 'assets/produce.webp');
    const { frame, game, tap, advance } = await openSlice(t, null, { ...source, openLobby: false });
    assert.equal(source.paths.length, 9);
    assert.ok(source.paths.includes('assets/age16.webp'));
    assert.ok(source.paths.includes('assets/orchardTitle.webp'));
    assert.ok(source.paths.includes('assets/orchardShelf.webp'));
    assert.ok(source.paths.includes('assets/orchardSkills.webp'));
    assert.ok(frame.labels.includes('载入失败，点此重试'));
    assert.ok(frame.labels.includes('图片读取 · produce'));
    source.recover();
    tap(195, 346);
    await new Promise(setImmediate);
    advance(1000);
    assert.equal(game.backdrop.path, 'assets/kitchen.webp');
    assert.equal(source.paths.length, 10);
    assert.equal(source.paths.filter((path) => path === 'assets/orchardShelf.webp').length, 1);
    assert.equal(source.paths.filter((path) => path === 'assets/orchardSkills.webp').length, 1);
    assert.equal(frame.atlas, 'assets/produce.webp');
});
