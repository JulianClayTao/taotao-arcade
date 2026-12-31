import { join, basename, relative } from 'node:path';
import {
    stat,
    mkdir,
    rename,
    mkdtemp,
    readdir,
    copyFile,
    realpath,
    writeFile
} from 'node:fs/promises';

import { themes } from '../src/games/slice/config/themes.js';
import { createJadeAudio } from '../src/games/slice/utils/jadeAudio.js';
import { filesFor } from '../src/games/slice/services/themeImages.js';

const retired = new Set(['lanternHit.wav', 'lanternSlam.wav', 'lanternCrackle.wav']);
const mainBudget = 4 * 1024 * 1024;

export function includeSliceAsset(file) {
    const name = basename(file);
    return !retired.has(name) && !/^project.*\.json$/i.test(name);
}

// 共用图、首发果园与旧画布能切换到的三个主题音效常驻主包。
export function slicePackages() {
    const groups = {};
    const shared = new Set();
    const owners = new Map();
    for (const theme of Object.keys(themes)) {
        if (theme !== 'orchard') groups[theme] = [];
        const files = new Set(filesFor(theme, true));
        createJadeAudio((path) => {
            const file = basename(path);
            if (theme === 'lantern') files.add(file);
            else shared.add(file);
        }, theme);
        for (const file of files) {
            if (theme === 'orchard' || owners.has(file)) shared.add(file);
            else owners.set(file, theme);
        }
    }
    for (const [file, theme] of owners) {
        if (!shared.has(file)) groups[theme].push(file);
    }
    return groups;
}

// 更新生成目录时，旧的平铺素材和误放在 assets 内的开发者配置都移到包外备份。
// 不动项目根目录的 AppID、私人配置，也不跟随指向项目外的链接。
export async function copySliceAssets(source, dir, groups) {
    const root = await realpath('.');
    const target = join('dist', 'wechat', 'slice');
    if (relative(root, await realpath(dir)) !== target) {
        throw new Error('碰局输出目录指向其他位置，停止更新');
    }
    const files = new Set((await readdir(source)).filter(includeSliceAsset));
    const folders = { assets: files };
    for (const [name, names] of Object.entries(groups)) {
        folders[name] = new Set(names);
        for (const file of names) {
            if (!files.delete(file)) throw new Error('分包素材重复或缺失 ' + file);
        }
    }

    let backup;
    for (const [name, expected] of Object.entries(folders)) {
        const folder = join(dir, name);
        await mkdir(folder, { recursive: true });
        if (relative(root, await realpath(folder)) !== join(target, name)) {
            throw new Error('素材目录指向其他位置，停止更新 ' + folder);
        }
        for (const entry of await readdir(folder, { withFileTypes: true })) {
            const file = entry.name;
            const keep = expected.has(file) || (name !== 'assets' && file === 'game.js');
            if (keep && entry.isFile()) continue;
            backup ??= await mkdtemp(join(root, 'dist', 'slice-backup-'));
            await mkdir(join(backup, name), { recursive: true });
            await rename(join(folder, file), join(backup, name, file));
        }
        for (const file of expected) {
            await copyFile(join(source, file), join(folder, file));
        }
        if (name !== 'assets') await writeFile(join(folder, 'game.js'), ';\n');
    }
    if (backup) console.log('碰局旧素材和附加文件已备份至 ' + backup);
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
    console.log('碰局微信包（字节） ' + parts.join('，') + '，总计 ' + total);
    if (sizes.get('主包') > mainBudget) throw new Error('碰局微信主包超出项目 4 MiB 预算');
}
