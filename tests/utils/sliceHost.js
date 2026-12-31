import assert from 'node:assert/strict';

import { createGame } from '../../src/games/slice/index.js';

const view = { width: 390, height: 693, left: 0, top: 0, right: 0, bottom: 0 };

// 固定发牌和朝向后记录能直接点中中心的路线。编号只用于查找本帧的触摸坐标，
// 连消带走的物件不在后续录制步骤中。全程不调整关卡、槽位和计时状态。
export const introRoute = [
    23, 25, 2, 20, 5, 17, 27, 26, 7, 10, 16, 13, 6, 22, 4, 19, 9, 18, 3, 1, 12, 14, 21, 8
];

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
            // 合成静止盘面时，本帧的物件来自上一次画到离屏画布的网格。
            drawImage(source) {
                if (source?.pile) Object.assign(frame, source.pile);
            },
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
        const buffer = { width, height, labels: [], getContext: () => paint };
        paint.canvas = buffer;
        paint.fillText = (value) => buffer.labels.push(String(value));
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
                const pile = { items, atlas: atlas.source, cover: atlas.cover };
                if (context === ctx) Object.assign(frame, pile);
                else context.canvas.pile = pile;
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
                options.sharing,
                options.createMusic,
                mesh,
                options.trial,
                options.yearPreview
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

    function replay(route) {
        const labels = new Set();
        for (const id of route) {
            const target = frame.items.find((p) => p.tile.id === id);
            assert.ok(target && target.y < 500, '盘中应有物件 ' + id);
            tap(target.x, target.y);

            // 盲选和连爆锁定操作，等待盘中下一个物件可选，普通飞入不用等整段特效。
            for (let elapsed = 0; ; elapsed += 50) {
                assert.ok(elapsed < 9000, '选择后未恢复操作或结算，物件 ' + id);
                advance(50);
                for (const label of frame.labels) labels.add(label);
                const top = frame.items.findLast((p) => p.y < 500);
                if (top && game.hit(top.x, top.y)) break;
                if (frame.saved.fruitStats.wins) break;
            }
        }
        return [...labels];
    }

    return { view, frame, game, advance, tap, replay, reload };
}
