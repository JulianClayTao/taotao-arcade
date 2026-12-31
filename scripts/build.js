import { build, context } from 'esbuild';
import { existsSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { cp, mkdir, readFile, writeFile } from 'node:fs/promises';

import { slicePackages, copySliceAssets, reportSliceSize } from './slicePackage.js';
import { game } from '../src/config/games.js';

const [target, selected = game.id] = process.argv.slice(2);

async function prepareWechat(dir, groups) {
    const file = `${dir}/project.config.json`;
    // 开发者工具会在导入时写入测试号和本地设置，重建时保留工程配置。
    let project;
    if (existsSync(file)) {
        const source = await readFile(file, 'utf8');
        project = JSON.parse(source.replace(/^\uFEFF/, ''));
        if (!project || typeof project !== 'object' || Array.isArray(project)) {
            throw new Error(`${file} 格式异常，已停止构建以保留原始配置。`);
        }
    } else {
        project = {
            projectname: `taotao-${game.id}`,
            compileType: 'game',
            setting: { es6: true, minified: true }
        };
    }

    const override = process.env.WX_APP_ID?.trim();
    let appid = 'touristappid';
    if (typeof project.appid === 'string' && project.appid.trim()) appid = project.appid.trim();
    if (override && override !== 'touristappid') appid = override;
    if (appid !== project.appid) {
        await writeFile(file, JSON.stringify({ ...project, appid }, null, 4));
    }
    if (appid === 'touristappid')
        console.log('使用微信游客配置，接入自己的小游戏请设置 WX_APP_ID 后重新构建。');
    const config = {
        deviceOrientation: game.orientation,
        subpackages: Object.keys(groups).map((name) => ({ name, root: name + '/' }))
    };
    await writeFile(`${dir}/game.json`, JSON.stringify(config, null, 4));
}

async function bundle(platform) {
    const dir = `dist/${platform}/${game.id}`;
    const entry = platform === 'web' ? 'web' : 'index';
    const groups = platform === 'wechat' ? slicePackages() : null;
    const adUnitId = process.env.WX_REWARDED_AD_UNIT_ID?.trim();
    const hostArgs = groups ? JSON.stringify(adUnitId || '') + ', ' + JSON.stringify(groups) : '';
    const options = {
        stdin: {
            contents: `
                import { start } from './src/runtime/start.js';
                import { createHost } from './src/platforms/${platform}.js';
                import { createGame } from './src/games/${game.id}/${entry}.js';
                start(createHost(${hostArgs}), createGame, '${game.storageId}');
            `,
            resolveDir: process.cwd(),
            sourcefile: 'entry.js'
        },
        bundle: true,
        format: 'iife',
        platform: 'neutral',
        target: 'es2018',
        minify: Boolean(groups),
        charset: 'utf8',
        outfile: `${dir}/game.js`
    };
    await mkdir(dir, { recursive: true });
    const assets = `src/games/${game.id}/assets`;
    if (groups) await copySliceAssets(assets, dir, groups);
    else await cp(assets, `${dir}/assets`, { recursive: true });

    if (platform === 'web') {
        const template = await readFile('src/platforms/index.html', 'utf8');
        const page = template.replace('{{title}}', game.title);
        await writeFile(`${dir}/index.html`, page);
    } else {
        await prepareWechat(dir, groups);
    }

    if (target === 'watch:wx') {
        const watcher = await context({ ...options, logLevel: 'info' });
        await watcher.watch();
        console.log(`${game.title}  ${dir}  监听微信小游戏脚本，按 Ctrl+C 停止`);
        return;
    }
    if (target === 'dev') {
        const server = await context(options);
        const { port } = await server.serve({
            servedir: dir,
            host: '127.0.0.1',
            port: Number(process.env.PORT || 5174)
        });
        console.log(`${game.title}  http://127.0.0.1:${port}/  修改 JS 后刷新页面即可试玩`);
        return;
    }
    await build(options);
    if (groups) await reportSliceSize(dir, groups);
    console.log(`${game.title}  ${dir}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
    if (selected !== game.id) throw new Error(`当前工程仅支持《${game.title}》（${game.id}）`);
    if (['dev', 'web', 'all'].includes(target)) await bundle('web');
    if (['watch:wx', 'wechat', 'all'].includes(target)) await bundle('wechat');
}
