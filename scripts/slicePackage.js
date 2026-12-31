import sharp from 'sharp';
import { join, basename, relative } from 'node:path';
import {
    stat,
    mkdir,
    rename,
    unlink,
    mkdtemp,
    readdir,
    copyFile,
    realpath,
    writeFile
} from 'node:fs/promises';

import { game } from '../src/config/games.js';
import { themes } from '../src/games/slice/config/themes.js';
import { createJadeAudio } from '../src/games/slice/utils/jadeAudio.js';
import { yearSound, friendSound } from '../src/games/slice/utils/yearSound.js';
import { filesFor } from '../src/games/slice/services/themeImages.js';

const retired = new Set(['lanternHit.wav', 'lanternSlam.wav', 'lanternCrackle.wav']);
const mainBudget = 4 * 1024 * 1024;
// 本地文件总和不含微信工具的额外开销。按实测差值约 778 KiB 再留一些余量。
const debugReserve = 896 * 1024;

export function includeSliceAsset(file) {
    const name = basename(file);
    return !retired.has(name) && !/^project.*\.json$/i.test(name);
}

// 果园和跨主题资源留在主包，其余图片和声音只随所属主题下载。
export function slicePackages() {
    const groups = {};
    const shared = new Set();
    const owners = new Map();
    for (const theme of Object.keys(themes)) {
        if (theme !== 'orchard') groups[theme] = [];
        const files = new Set(filesFor(theme));
        const sound = createJadeAudio((path) => {
            files.add(basename(path));
        }, theme);
        // 只登记路径，不创建播放器。演出会按需借用其他主题的声道，须计入依赖。
        yearSound(sound.play, theme, true, -1, Infinity);
        friendSound(sound.play, -1, Infinity);

        for (const file of files) {
            if (theme === 'orchard' || owners.has(file)) shared.add(file);
            else owners.set(file, theme);
        }
    }
    for (const [file, theme] of owners) {
        if (!shared.has(file)) groups[theme].push(file);
    }
    // 背景音乐跨主题共用，单独按需加载，不阻塞首屏和首次操作。
    groups.music = [basename(game.music)];
    return groups;
}

// 只在微信构建时转码。按实际透明通道选格式，保留原图尺寸和分包归属。
export async function wechatImages(source, groups) {
    const images = {};
    const files = new Set(Object.keys(themes).flatMap(filesFor));
    for (const file of files) {
        const { hasAlpha } = await sharp(join(source, file)).metadata();
        const folder = Object.keys(groups).find((name) => groups[name].includes(file)) ?? 'assets';
        const name = file.replace(/\.webp$/, hasAlpha ? '.png' : '.jpg');
        images['assets/' + file] = folder + '/' + name;
    }
    return images;
}

export async function writeWechatImage(input, output) {
    let image = sharp(input);
    if (output.endsWith('.jpg')) {
        await image.jpeg({ quality: 93 }).toFile(output);
        return;
    }
    // 点选依赖物件轮廓，物件、包裹和适龄标识无损保存。装饰图用调色板控制包体。
    const palette = /^(?:brand|jadeSpirits|\w+Skills|\w+Title)\.png$/.test(basename(output));
    if (!palette) {
        // WebP 全透明区域也可能保留大量底色。统一为透明黑以利 PNG 压缩，半透明像素不变。
        const { data, info } = await image
            .ensureAlpha()
            .raw()
            .toBuffer({ resolveWithObject: true });
        for (let i = 0; i < data.length; i += 4) {
            if (data[i + 3] === 0) data.fill(0, i, i + 3);
        }
        image = sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } });
    }
    await image
        .png({ palette, dither: 0.4, compressionLevel: 9, adaptiveFiltering: true })
        .toFile(output);
}

// 浏览器共用微信的素材清单和路径校验。微信分包以外的旧素材仍移到包外。
export async function copySliceAssets(source, dir, groups) {
    const root = await realpath('.');
    const target = join('dist', groups ? 'wechat' : 'web', game.id);
    if (relative(root, await realpath(dir)) !== target) {
        throw new Error(game.title + '输出目录指向其他位置，停止更新');
    }
    const files = new Set((await readdir(source)).filter(includeSliceAsset));
    const folders = { assets: files };
    for (const [name, names] of Object.entries(groups ?? {})) {
        folders[name] = new Set(names);
        for (const file of names) {
            if (!files.delete(file)) throw new Error('分包素材重复或缺失 ' + file);
        }
    }

    const images = groups ? await wechatImages(source, groups) : {};
    let backup;
    for (const [name, entries] of Object.entries(folders)) {
        const expected = new Map();
        for (const file of entries) {
            const output = images['assets/' + file];
            const filename = output ? basename(output) : file;
            if (expected.has(filename)) throw new Error('素材输出同名 ' + filename);
            expected.set(filename, file);
        }
        const folder = join(dir, name);
        await mkdir(folder, { recursive: true });
        if (relative(root, await realpath(folder)) !== join(target, name)) {
            throw new Error('素材目录指向其他位置，停止更新 ' + folder);
        }
        for (const entry of await readdir(folder, { withFileTypes: true })) {
            const file = entry.name;
            const keep = expected.has(file) || (name !== 'assets' && file === 'game.js');
            if (keep && entry.isFile()) continue;
            // 浏览器反复构建只淘汰已从源目录移除的音效，不动额外文件和子目录。
            if (!groups && !keep) {
                if (entry.isFile() && file.endsWith('.wav')) await unlink(join(folder, file));
                continue;
            }
            backup ??= await mkdtemp(join(root, 'dist', 'slice-backup-'));
            await mkdir(join(backup, name), { recursive: true });
            await rename(join(folder, file), join(backup, name, file));
        }
        for (const [filename, file] of expected) {
            const input = join(source, file);
            const output = join(folder, filename);
            if (filename !== file) await writeWechatImage(input, output);
            else await copyFile(input, output);
        }
        if (name !== 'assets') await writeFile(join(folder, 'game.js'), ';\n');
    }
    if (backup) console.log(game.title + '旧素材和附加文件已备份至 ' + backup);
    return images;
}

export async function reportSliceSize(dir, groups) {
    const sizes = new Map([['主包', 0]]);
    for (const name of Object.keys(groups)) sizes.set(name, 0);

    async function count(folder, group) {
        for (const entry of await readdir(folder, { withFileTypes: true })) {
            if (folder === dir && /^project(?:\.private)?\.config\.json$/i.test(entry.name))
                continue;
            const file = join(folder, entry.name);
            if (entry.isDirectory()) {
                const pack = folder === dir && sizes.has(entry.name) ? entry.name : group;
                await count(file, pack);
            } else if (entry.isFile()) {
                sizes.set(group, sizes.get(group) + (await stat(file)).size);
            } else throw new Error('请检查微信包内的特殊文件 ' + file);
        }
    }
    await count(dir, '主包');
    const total = [...sizes.values()].reduce((sum, size) => sum + size, 0);
    const parts = [...sizes].map(([name, bytes]) => name + ' ' + bytes);
    console.log(game.title + '微信包（字节） ' + parts.join('，') + '，总计 ' + total);
    const remaining = mainBudget - sizes.get('主包');
    if (remaining < 0) throw new Error(game.title + '微信主包超出项目 4 MiB 预算');
    console.log(
        '主包本地余量 ' + Math.floor(remaining / 1024) + ' KiB，真机调试以微信工具统计为准'
    );
    if (remaining < debugReserve) {
        console.warn('主包余量低于建议的 ' + debugReserve / 1024 + ' KiB，真机调试可能超限');
    }
}
