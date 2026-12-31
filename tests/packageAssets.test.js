import sharp from 'sharp';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import test from 'node:test';
import { rm, mkdir, mkdtemp, readdir, readFile, realpath, writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';

import { watchTimers } from './utils/watchTimers.js';
import { slicePackages, copySliceAssets, includeSliceAsset } from '../scripts/slicePackage.js';
import { createPackages } from '../src/platforms/wechatPackages.js';
import { themes } from '../src/games/slice/config/themes.js';
import { createJadeAudio } from '../src/games/slice/utils/jadeAudio.js';
import { filesFor } from '../src/games/slice/services/themeImages.js';

test('素材目录仅保留当前主题实际使用的图片及音效', async () => {
    const required = new Set();
    for (const theme of Object.keys(themes)) {
        for (const file of filesFor(theme)) required.add(file);
        const card = theme + 'Share.jpg';
        required.add(card);
        const bytes = await readFile(new URL('../src/games/slice/assets/' + card, import.meta.url));
        const { format, width, height } = await sharp(bytes).metadata();
        assert.deepEqual([format, width, height], ['jpeg', 500, 400]);
        assert.ok(bytes.length < 58000);

        createJadeAudio((path) => {
            required.add(path.slice('assets/'.length));
        }, theme);
    }

    const files = await readdir(new URL('../src/games/slice/assets/', import.meta.url));
    assert.deepEqual(files.sort(), [...required].sort());
    for (const file of files) assert.ok(includeSliceAsset(file), file);
});

test('微信包排除已停用的音效和开发者配置', () => {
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
});

test('浏览器重新构建只清除已停用的音效，保留其他文件和源码', async () => {
    const cwd = process.cwd();
    const temp = await realpath(tmpdir());
    const root = await mkdtemp(join(temp, 'taotao-assets-'));
    try {
        process.chdir(root);
        const dir = join('dist', 'web', 'slice');
        const assets = join(dir, 'assets');
        await mkdir(assets, { recursive: true });
        await mkdir('source');
        await writeFile('source/hit.wav', 'current');
        await writeFile('source/brand.webp', 'image');
        await writeFile(join(assets, 'hit.wav'), 'previous');
        await writeFile(join(assets, 'removed.wav'), 'unused');
        await writeFile(join(assets, 'notes.txt'), 'keep');

        await assert.rejects(copySliceAssets('source', 'source', null), /输出目录/);
        await copySliceAssets('source', dir, null);
        await copySliceAssets('source', dir, null);
        assert.deepEqual((await readdir(assets)).sort(), ['brand.webp', 'hit.wav', 'notes.txt']);
        assert.equal(await readFile(join(assets, 'hit.wav'), 'utf8'), 'current');
        assert.equal(await readFile(join(assets, 'notes.txt'), 'utf8'), 'keep');
        assert.deepEqual((await readdir('source')).sort(), ['brand.webp', 'hit.wav']);
    } finally {
        process.chdir(cwd);
        if (dirname(await realpath(root)) === temp) await rm(root, { recursive: true });
    }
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
