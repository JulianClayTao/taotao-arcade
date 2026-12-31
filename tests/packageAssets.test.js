import test from 'node:test';
import assert from 'node:assert/strict';

import { watchTimers } from './utils/watchTimers.js';
import { slicePackages, includeSliceAsset } from '../scripts/slicePackage.js';
import { createPackages } from '../src/platforms/wechatPackages.js';
import { themes } from '../src/games/slice/config/themes.js';
import { createJadeAudio } from '../src/games/slice/utils/jadeAudio.js';

test('碰局微信素材排除旧音效和开发者配置，保留四主题实际加载的音效', () => {
    for (const name of [
        'lanternHit.wav',
        'lanternSlam.wav',
        'lanternCrackle.wav',
        'project.config.json',
        'project.private.config.json',
        'local/Project.backup.JSON'
    ]) {
        assert.equal(includeSliceAsset('assets/' + name), false, name);
    }
    for (const theme of Object.keys(themes)) {
        createJadeAudio((path) => {
            assert.ok(includeSliceAsset(path), theme + ' 需要 ' + path);
        }, theme);
    }
    assert.ok(includeSliceAsset('assets/lanternTitle.webp'));
});

test('分包超时后可重试，过期回调无效，卸载释放所有等待和定时器', async (t) => {
    const timers = watchTimers(t);
    const calls = [];
    globalThis.wx = { loadSubpackage: (options) => calls.push(options) };
    t.after(() => delete globalThis.wx);
    const packs = createPackages(slicePackages());
    assert.equal(await packs.prepareImage('assets/brand.webp'), 'assets/brand.webp');
    assert.equal(calls.length, 0);

    const first = packs.prepareImage('assets/town.webp');
    const second = packs.prepareImage('assets/festival.webp');
    assert.equal(calls.length, 1);
    const [timer] = timers;
    assert.ok(timer.delay < 10000);
    timer.fire();
    await Promise.all([assert.rejects(first, /超时/), assert.rejects(second, /超时/)]);
    assert.equal(timers.size, 0);

    const next = packs.prepareImage('assets/town.webp');
    calls[0].success();
    calls[1].fail({ errMsg: '网络不通' });
    await assert.rejects(next, /网络不通/);
    const retry = packs.prepareImage('assets/town.webp');
    calls[2].success();
    assert.equal(await retry, 'lantern/town.webp');
    assert.equal(await packs.prepareImage('assets/festival.webp'), 'lantern/festival.webp');
    assert.equal(calls.length, 3);

    const pending = packs.prepareImage('assets/parts.webp');
    packs.dispose();
    calls[3].success();
    await assert.rejects(pending, /已停止/);
    await assert.rejects(packs.prepareImage('assets/brand.webp'), /退出/);
    assert.equal(timers.size, 0);
});
