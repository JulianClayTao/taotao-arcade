import assert from 'node:assert/strict';

import { createGame } from '../../src/games/slice/index.js';

const view = { width: 390, height: 693, left: 0, top: 0, right: 0, bottom: 0 };

// 只替代宿主和网格提交，选取、盲选、连爆与面板命中均走实际入口。
export async function openSlice(t, savePoster, options = {}) {
    let now = 0;
    t.mock.method(Date, 'now', () => now);
    t.mock.method(Math, 'random', () => 0);
    const frame = { items: [], labels: [], atlas: null, cover: null, saved: options.saved ?? null };
    const gradient = () => ({ addColorStop() {} });
    // 全透明的取样让引导点击必须命中中心容差，模拟齿轮内孔与锦鲤弯身。
    const empty = new Uint8ClampedArray(256 * 256 * 4);
    const ctx = new Proxy(
        {
            createLinearGradient: gradient,
            getImageData: () => ({ data: empty }),
            createRadialGradient: gradient,
            measureText: (s) => ({ width: String(s).length * 14 }),
            fillText: (s) => frame.labels.push(String(s))
        },
        { get: (target, key) => target[key] ?? (() => {}) }
    );
    const storage = {
        savePoster,
        load: (suffix) => structuredClone(suffix ? frame.backup : frame.saved),
        save(data, suffix) {
            if (options.writeFailed || (!suffix && options.primaryFailed)) return false;
            frame[suffix ? 'backup' : 'saved'] = JSON.parse(JSON.stringify(data));
            return true;
        }
    };
    const image = options.loadImage ?? (async (path) => ({ path, width: 1200, height: 900 }));

    // 追踪贴图从素材到离屏画布的来源，避免只换文字，仍绘制上一主题的物件。
    function canvas(width, height) {
        const paint = Object.create(ctx);
        const buffer = { width, height, getContext: () => paint };
        paint.drawImage = (asset, ...args) => {
            // 包裹整图绘入，其他物件从图集中裁切，分别记录两张贴图。
            if (asset.path && args.length === 4) buffer.cover = asset.path;
            buffer.source = asset.path || asset.source;
        };
        return buffer;
    }

    function mesh(createCanvas, atlas) {
        return {
            setAtlas(next) {
                atlas = next;
            },

            draw(context, items) {
                frame.items = items;
                frame.atlas = atlas.source;
                frame.cover = atlas.cover;
            },

            dispose() {}
        };
    }

    let game;
    async function reload() {
        game?.dispose();
        await new Promise((ready) => {
            game = createGame(
                storage,
                ready,
                image,
                options.createSound,
                canvas,
                options.vibrate,
                options.rewarded,
                options.openLobby ?? true,
                null,
                mesh
            );
            game.resize(view);
        });
        draw();
        return game;
    }
    await reload();
    t.after(() => game.dispose());

    function draw(ms = 0) {
        now += ms;
        frame.items = [];
        frame.labels.length = 0;
        frame.atlas = null;
        frame.cover = null;
        game.draw(ctx, ms);
    }

    function advance(ms) {
        for (let elapsed = 0; elapsed < ms; elapsed += 50) draw(Math.min(50, ms - elapsed));
    }

    function tap(x, y) {
        assert.ok(game.hit(x, y), '应能点中 ' + [x, y]);
        game.input({ type: 'down', x, y });
        game.input({ type: 'up', x, y });
        draw();
    }

    return { view, frame, game, advance, tap, reload };
}
