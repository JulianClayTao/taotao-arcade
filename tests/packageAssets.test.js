import sharp from 'sharp';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import test from 'node:test';
import { rm, mkdir, mkdtemp, readdir, readFile, realpath, writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';

import { game } from '../src/config/games.js';
import { watchTimers } from './utils/watchTimers.js';
import {
    slicePackages,
    copySliceAssets,
    writeWechatImage,
    includeSliceAsset
} from '../scripts/slicePackage.js';
import { createPackages } from '../src/platforms/wechatPackages.js';
import { themes } from '../src/games/slice/config/themes.js';
import { createJadeAudio } from '../src/games/slice/utils/jadeAudio.js';
import { yearSound, friendSound } from '../src/games/slice/utils/yearSound.js';
import { filesFor } from '../src/games/slice/services/themeImages.js';

test('素材目录仅保留实际使用的图片、背景音乐及音效', async () => {
    const music = game.music.slice('assets/'.length);
    assert.deepEqual(slicePackages().music, [music]);
    const required = new Set([music]);
    for (const theme of Object.keys(themes)) {
        for (const file of filesFor(theme)) required.add(file);
        const card = theme + 'Share.jpg';
        required.add(card);
        const bytes = await readFile(new URL('../src/games/slice/assets/' + card, import.meta.url));
        const { format, width, height } = await sharp(bytes).metadata();
        assert.deepEqual([format, width, height], ['jpeg', 500, 400]);
        assert.ok(bytes.length < 58000);

        const sound = createJadeAudio((path) => {
            required.add(path.slice('assets/'.length));
        }, theme);
        sound.play('prepareFinale');
    }

    const files = await readdir(new URL('../src/games/slice/assets/', import.meta.url));
    assert.deepEqual(files.sort(), [...required].sort());
    for (const file of files) assert.ok(includeSliceAsset(file), file);
});

test('森林图片及玩偶拟音随森林分包下载，不影响首次打开果园', () => {
    const groups = slicePackages();
    const forest = new Set(groups.meadow);
    for (const file of ['pals.webp', 'pawBag.webp', 'grove.webp', 'picnic.webp']) {
        assert.ok(forest.has(file), file);
    }
    const calls = new Set();
    createJadeAudio((path) => {
        if (path.startsWith('assets/tap')) calls.add(path.slice('assets/'.length));
    }, 'meadow');
    assert.equal(calls.size, themes.meadow.items.length);
    for (const file of calls) assert.ok(forest.has(file), file);
    for (const file of filesFor('orchard')) assert.ok(!forest.has(file), file);
});

test('玉境与工坊独有音效随主题加载，共用拟音及跨年借用的声道留在主包', () => {
    const groups = slicePackages();
    const packs = createPackages(groups);
    for (const [theme, file] of [
        ['jade', 'jadeRoar.wav'],
        ['jade', 'tapLotus.wav'],
        ['workshop', 'tapPiston.wav'],
        ['workshop', 'workshopSlam.wav']
    ]) {
        assert.equal(packs.resolvePath('assets/' + file), theme + '/' + file);
    }
    for (const file of ['tapBamboo.wav', 'jadeThunder.wav', 'jadeFrost.wav', 'toolMotor.wav']) {
        assert.equal(packs.resolvePath('assets/' + file), 'assets/' + file);
    }
    const files = Object.values(groups).flat();
    assert.equal(new Set(files).size, files.length);

    for (const theme of Object.keys(themes)) {
        const sound = createJadeAudio((path) => {
            const root = packs.resolvePath(path).split('/')[0];
            assert.ok(root === 'assets' || root === theme, theme + ' 不能跨包读取 ' + path);
        }, theme);
        yearSound(sound.play, theme, true, -1, 9);
        friendSound(sound.play, -1, 16);
    }
});

test('微信物件图集只清除全透明像素的颜色，保留半透明边缘和点选轮廓', async () => {
    const root = await mkdtemp(join(tmpdir(), 'taotao-atlas-'));
    try {
        const output = join(root, 'produce.png');
        const pixels = Buffer.from([
            45, 72, 96, 0, 46, 73, 97, 1, 47, 74, 98, 128, 48, 75, 99, 255
        ]);
        const input = await sharp(pixels, { raw: { width: 2, height: 2, channels: 4 } })
            .png()
            .toBuffer();
        await writeWechatImage(input, output);
        const { data, info } = await sharp(output).raw().toBuffer({ resolveWithObject: true });
        assert.deepEqual([info.width, info.height, info.channels], [2, 2, 4]);
        assert.deepEqual(data.subarray(0, 4), Buffer.alloc(4));
        assert.deepEqual(data.subarray(4), pixels.subarray(4));
    } finally {
        await rm(root, { recursive: true, force: true });
    }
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
