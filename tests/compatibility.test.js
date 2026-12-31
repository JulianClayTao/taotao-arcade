import { parse } from 'acorn';
import { build } from 'esbuild';
import { runInContext, createContext } from 'node:vm';
import test from 'node:test';
import assert from 'node:assert/strict';

import { games } from '../src/config/games.js';
import { slicePackages } from '../scripts/slicePackage.js';
import { setup } from '../src/games/slice/utils/board.js';
import { levels } from '../src/games/slice/config/levels.js';
import { themes } from '../src/games/slice/config/themes.js';
import { measure, platePoint } from '../src/games/slice/render/layout.js';

const view = { width: 390, height: 693, left: 0, top: 0, right: 0, bottom: 0 };
const { storageId } = games.find((game) => game.id === 'slice');
const storageKey = 'taotao-arcade:' + storageId + ':v1';
const packages = slicePackages();

// esbuild 只转换语法，不负责补足旧版微信 JS 引擎缺少的内置方法。
async function wechatEntry() {
    const result = await build({
        stdin: {
            contents: `
                import { start } from './src/runtime/start.js';
                import { createHost } from './src/platforms/wechat.js';
                import { createGame } from './src/games/slice/index.js';
                const host = createHost(undefined, ${JSON.stringify(packages)});
                registerStop(start(host, createGame, '${storageId}'));
            `,
            resolveDir: process.cwd()
        },
        bundle: true,
        write: false,
        format: 'iife',
        platform: 'neutral',
        target: 'es2018',
        minify: true,
        charset: 'utf8'
    });
    const code = result.outputFiles[0].text;
    parse(code, { ecmaVersion: 2018 });
    return code;
}

function canvas(labels) {
    const gradient = () => ({ addColorStop() {} });
    const ctx = {
        createLinearGradient: gradient,
        createRadialGradient: gradient,
        measureText: (value) => ({ width: String(value).length * 12 }),
        fillText: (value) => labels.push(String(value))
    };
    const methods = [
        'arc arcTo beginPath bezierCurveTo clearRect clip closePath drawImage fill fillRect',
        'lineTo moveTo quadraticCurveTo rect restore rotate save scale setTransform',
        'stroke strokeText transform translate'
    ];
    for (const name of methods.join(' ').split(' ')) ctx[name] = () => {};
    return { getContext: () => ctx };
}

async function launch(t, code, theme, options = {}) {
    const labels = [];
    const handlers = new Map();
    const records = new Map();
    const drawn = new Map();
    const main = canvas(labels);
    const requests = [];
    const ready = new Set(['assets']);
    const resources = new Set();
    const invalid = [];

    // 图片和音效须在分包就绪后读取。记录异常路径，避免被游戏本身的容错逻辑吞掉。
    function access(path) {
        const file = path.split('/').pop();
        const owner = Object.keys(packages).find((key) => packages[key].includes(file));
        const root = owner || 'assets';
        if (!ready.has(root) || path !== root + '/' + file) invalid.push(path);
        resources.add(path);
    }

    t.after(() => assert.deepEqual(invalid, []));
    main.getContext().drawImage = (asset, ...args) => {
        if (asset.path) drawn.set(asset.path, args);
    };
    if (theme) {
        const saved = { theme, fruitStats: {} };
        if (options.lobby) saved.concealed = { level: 0, unlocked: 0 };
        records.set(storageKey, JSON.stringify(saved));
    }
    const wx = {
        createCanvas: () => main,
        createImage: () => ({
            width: 1200,
            height: 900,
            set src(path) {
                access(path);
                this.path = path;
                queueMicrotask(() => this.onload());
            }
        }),
        createInnerAudioContext: () => ({
            onError() {},
            play() {
                access(this.src);
            },
            stop() {},
            destroy() {}
        }),
        getSystemInfoSync: () => ({ windowWidth: view.width, windowHeight: view.height }),
        getStorageSync: (key) => records.get(key),
        setStorageSync: (key, value) => records.set(key, value)
    };
    if (theme) wx.createOffscreenCanvas = options.offscreen ?? (() => canvas([]));
    if (!options.noPackages) {
        wx.loadSubpackage = ({ name, success, fail }) => {
            requests.push(name);
            queueMicrotask(() => {
                if (!packages[name] || options.offline) return fail();
                ready.add(name);
                success();
            });
        };
    }
    const names = [
        'TouchStart',
        'TouchMove',
        'TouchEnd',
        'TouchCancel',
        'WindowResize',
        'Hide',
        'Show'
    ];
    for (const name of names) {
        wx['on' + name] = (fn) => handlers.set(name, fn);
        wx['off' + name] = () => handlers.delete(name);
    }

    let frame;
    let time = 0;
    const context = createContext({
        wx,
        console,
        setTimeout,
        clearTimeout,
        registerStop: (stop) => t.after(stop),
        requestAnimationFrame(callback) {
            frame = callback;
            return 1;
        },
        cancelAnimationFrame() {
            frame = null;
        }
    });
    runInContext(
        `
        Math.random = () => 0;
        delete Object.fromEntries;
        delete Object.hasOwn;
        for (const method of ['at', 'flat', 'flatMap', 'findLast', 'findLastIndex',
            'toSorted', 'toSpliced', 'toReversed', 'with']) delete Array.prototype[method];
        delete Promise.allSettled;
        delete Promise.any;
        delete String.prototype.at;
        delete String.prototype.replaceAll;
        delete String.prototype.matchAll;
        delete globalThis.globalThis;
    `,
        context
    );
    runInContext(code, context);
    await new Promise((resolve) => setImmediate(resolve));

    function draw(count) {
        for (let i = 0; i < count; i++) {
            const callback = frame;
            assert.ok(callback, '应可继续绘制，上一帧显示 ' + labels.join(' '));
            frame = null;
            labels.length = 0;
            callback(time);
            time += 50;
        }
    }

    function tap({ x, y }) {
        const changedTouches = [{ identifier: 1, clientX: x, clientY: y }];
        handlers.get('TouchStart')({ changedTouches });
        handlers.get('TouchEnd')({ changedTouches });
    }

    draw(26);
    return { labels, records, drawn, requests, resources, draw, tap };
}

test('微信 ES2018 入口能加载旧画布与四主题，按引导点选后飞入、三连并存档', async (t) => {
    const code = await wechatEntry();
    const legacy = await launch(t, code);
    assert.ok(legacy.labels.includes('先收两张竹子'));
    const unsupported = await launch(t, code, 'lantern', { noPackages: true });
    assert.ok(unsupported.labels.includes('先收两张竹子'));
    assert.ok(unsupported.resources.has('assets/jade.jpg'));
    assert.ok(unsupported.resources.has('assets/clouds.jpg'));

    const board = setup(0, () => 0, true);
    const sounds = {
        jade: 'assets/tapBamboo.wav',
        orchard: 'assets/tapMelon.wav',
        workshop: 'assets/tapWrench.wav',
        lantern: 'lantern/springCitrus.wav'
    };
    for (const theme of Object.keys(themes)) {
        const { labels, records, requests, resources, draw, tap } = await launch(t, code, theme);
        const root = theme === 'orchard' ? 'assets' : theme;
        assert.deepEqual(requests, theme === 'orchard' ? [] : [theme]);
        assert.ok(resources.has(root + '/' + themes[theme].atlas + '.webp'));
        const layout = measure(view, 0, true, 0, theme);
        for (const id of levels[0].opening) {
            const tile = board.tiles.find((item) => item.id === id);
            assert.ok(
                labels.some((label) => label.includes(themes[theme].items[tile.kind])),
                theme
            );
            tap(platePoint(tile, layout));
            draw(7);
        }
        draw(110);
        assert.ok(resources.has(sounds[theme]), sounds[theme]);
        const saved = JSON.parse(records.get(storageKey));
        assert.equal(saved.fruitStats.collections[theme].best, 3, theme);
    }
});

test('果园大厅不预取其它分包，来回切换主题只下载各自分包一次', async (t) => {
    const code = await wechatEntry();
    const app = await launch(t, code, 'orchard', { lobby: true });
    assert.ok(app.labels.includes('开始挑战'));
    assert.ok(app.resources.has('assets/brand.webp'));
    assert.deepEqual(app.requests, []);

    const expected = [];
    for (const theme of ['workshop', 'lantern', 'jade', 'orchard', 'workshop', 'lantern']) {
        app.tap({ x: 299, y: 469 });
        await new Promise((resolve) => setImmediate(resolve));
        app.draw(1);
        if (theme !== 'orchard' && !expected.includes(theme)) expected.push(theme);
        assert.deepEqual(app.requests, expected);
        assert.equal(JSON.parse(app.records.get(storageKey)).theme, theme);
    }
    assert.ok(app.resources.has('lantern/springString.wav'));
});

test('弱网重进大厅先用主包果园，保留上次选择，网络恢复可重新切换', async (t) => {
    t.mock.method(console, 'warn', () => {});
    const options = { lobby: true, offline: true };
    const app = await launch(t, await wechatEntry(), 'workshop', options);
    assert.deepEqual(app.requests, ['workshop']);
    assert.ok(app.resources.has('assets/kitchen.webp'));
    assert.ok(app.labels.includes('主题暂不可用，先玩果园'));
    assert.equal(JSON.parse(app.records.get(storageKey)).theme, 'workshop');

    options.offline = false;
    app.tap({ x: 299, y: 469 });
    await new Promise((resolve) => setImmediate(resolve));
    app.draw(1);
    assert.deepEqual(app.requests, ['workshop', 'workshop']);
    assert.ok(app.labels.includes('机巧工坊'));
});

test('微信离屏画布不可分配时仍按原图裁切标题、物件和包裹，允许切换主题', async (t) => {
    const code = await wechatEntry();
    t.mock.method(console, 'warn', () => {});
    const unsupported = () => {
        throw new Error('离屏画布不可用');
    };
    for (const factory of [() => null, unsupported, () => ({ getContext: () => null })]) {
        const { drawn, labels, draw, tap } = await launch(t, code, 'orchard', {
            offscreen: factory
        });
        assert.ok(labels.includes('先收两个西瓜'));
        assert.deepEqual(drawn.get('assets/brand.webp').slice(0, 4), [36, 30, 1168, 700]);
        assert.ok(drawn.has('assets/produce.webp'));
        assert.ok(drawn.has('assets/basket.webp'));
        tap({ x: 366, y: 20 });
        draw(1);
        tap({ x: 195, y: 510 });
        await new Promise((resolve) => setImmediate(resolve));
        draw(1);
        assert.ok(labels.includes('开始挑战'));
        tap({ x: 299, y: 469 });
        await new Promise((resolve) => setImmediate(resolve));
        draw(1);
        assert.ok(labels.includes('机巧工坊'));
        assert.ok(drawn.has('workshop/parts.webp'));
    }
});

test('微信允许离屏绘图但拒绝读像素时继续使用图集和圆形命中区', async (t) => {
    const code = await wechatEntry();
    const deny = t.mock.fn(() => {
        throw new Error('无法读取像素');
    });
    t.mock.method(console, 'warn', () => {});
    function offscreen() {
        const layer = canvas([]);
        layer.getContext().getImageData = deny;
        return layer;
    }

    const { drawn, labels, tap, draw } = await launch(t, code, 'orchard', { offscreen });
    assert.equal(deny.mock.callCount(), 1);
    assert.ok(!drawn.has('assets/produce.webp'));
    const layout = measure(view, 0, true, 0, 'orchard');
    const board = setup(0, () => 0, true);
    const first = board.tiles.find((tile) => tile.id === levels[0].opening[0]);
    const point = platePoint(first, layout);
    tap({ x: point.x + 18, y: point.y });
    draw(7);
    assert.ok(labels.includes('再点一个西瓜'));
});
