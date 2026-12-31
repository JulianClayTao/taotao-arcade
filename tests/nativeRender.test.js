import test from 'node:test';
import assert from 'node:assert/strict';

import { createHost } from '../src/platforms/wechat.js';
import { landingRandom } from '../src/games/slice/utils/pile.js';
import { setup } from '../src/games/slice/utils/board.js';
import { measure, positions } from '../src/games/slice/render/layout.js';
import { fruitItem, createProduce } from '../src/games/slice/render/produce.js';

const art = { theme: 'orchard', produce: { width: 768, height: 576 }, cover: {} };
const layout = measure({ width: 390, height: 844, left: 0, right: 0, top: 0, bottom: 0 }, 0, 1);

function pile() {
    const board = setup(1, landingRandom(8, 7));
    const items = Array.from(positions(board, layout).values(), (p) => fruitItem(p, layout));
    items.sort((a, b) => a.z - b.z);
    return { board, items };
}

// 走微信宿主和正式渲染入口，只替换画布与 GPU 驱动，记录每批数据和资源生命周期。
function scene(t, options = {}) {
    const calls = { draws: [], uploads: [], textures: [], stars: [], divisors: [], contexts: 0 };
    const listeners = new Map();
    const handles = new Set();
    const noop = () => {};
    const gl = {
        TRIANGLES: 4,
        NO_ERROR: 0,
        getError: () => 0,
        getProgramParameter: () => !options.failLink,
        getShaderInfoLog: () => 'test',
        getUniformLocation: (id, name) => name,
        vertexAttribDivisor: (slot, divisor) => calls.divisors.push([slot, divisor]),
        bufferSubData(target, offset, data, start = 0, length = data.length) {
            calls.uploads.push(data.slice(start, start + length));
        },
        drawElementsInstanced(mode, count, type, offset, instances) {
            if (options.failDraw) throw new Error('draw');
            calls.draws.push([count, instances]);
        },
        drawArraysInstanced(mode, start, count, instances) {
            calls.stars.push([count, instances]);
        },
        texImage2D(...args) {
            if (args.length === 6) calls.textures.push(args[5]);
        }
    };
    for (const name of ['Shader', 'Program', 'Buffer', 'Texture', 'VertexArray']) {
        gl['create' + name] = () => {
            const handle = {};
            handles.add(handle);
            return handle;
        };
        gl['delete' + name] = (handle) => {
            assert.ok(handles.delete(handle), '不能重复释放或删除旧上下文的资源');
        };
    }
    const driver = new Proxy(gl, { get: (target, key) => target[key] ?? noop });
    const main = { width: 780, height: 1688 };
    const images = [];
    const screen = new Proxy(
        { canvas: main, drawImage: (asset) => images.push(asset) },
        {
            get: (target, key) => target[key] ?? noop
        }
    );
    function surface() {
        const ctx = new Proxy(
            {
                getImageData(x, y, w, h) {
                    if (w === 1 && !options.blank) return { data: [255, 0, 0, 255] };
                    return { data: new Uint8ClampedArray(w * h * 4) };
                }
            },
            { get: (target, key) => target[key] ?? noop }
        );
        return {
            getContext(type) {
                if (type === '2d') return ctx;
                assert.equal(type, 'webgl2');
                calls.contexts++;
                return options.noGl ? null : driver;
            },
            addEventListener: (name, fn) => listeners.set(name, fn),
            removeEventListener: (name) => listeners.delete(name)
        };
    }
    let first = true;
    globalThis.wx = {
        createCanvas() {
            if (!first) return surface();
            first = false;
            return main;
        }
    };
    t.after(() => {
        delete globalThis.wx;
    });
    const host = createHost();
    const produce = createProduce(host.createCanvas, art);
    function draw(items, settled = false) {
        images.length = 0;
        produce.draw(screen, items, layout.height, null, settled ? layout : null);
        return images.length;
    }
    return { produce, calls, handles, listeners, screen, draw };
}

test('微信主画布保持 2D，180 个物件和包裹按原顺序一次提交，换主题复用 GL 和网格', (t) => {
    const { produce, calls, draw, screen, handles, listeners } = scene(t);
    const { items, board } = pile();
    assert.equal(draw(items), 1);
    assert.deepEqual(calls.draws, [[3456, 180]]);
    assert.deepEqual(calls.divisors, [
        [1, 1],
        [2, 1],
        [3, 1]
    ]);
    assert.equal(calls.uploads[0].length, 1800);
    for (let i = 0; i < items.length; i++) {
        assert.equal(calls.uploads[0][i * 10 + 3], items[i].index);
    }
    const top = items.at(-1);
    assert.equal(produce.pick(board, top.x, top.y), top);
    const count = handles.size;
    produce.setAtlas({ ...art, theme: 'jade' });
    assert.equal(handles.size, count);
    assert.equal(calls.contexts, 1);
    assert.equal(calls.textures.length, 2);
    assert.notEqual(calls.textures[0], calls.textures[1]);
    draw(items.slice(0, 27));
    assert.equal(calls.uploads[1].length, 270);
    const points = Array.from({ length: 40 }, (_, i) => ({ x: i, y: -i, z: 0 }));
    assert.ok(produce.drawDragon(screen, points, 0.3, 0.7, true));
    assert.ok(produce.drawDragon(screen, points, 0.3, 0.7, false));
    assert.deepEqual(calls.stars, [
        [4, 180],
        [4, 180]
    ]);
    draw(items);
    assert.deepEqual(calls.draws.at(-1), [3456, 180]);
    assert.equal(screen.canvas.width, 780);
    assert.equal(screen.canvas.height, 1688);
    produce.dispose();
    assert.equal(handles.size, 0);
    assert.equal(listeners.size, 0);
});

test('静止盘面跳过 GPU 提交，丢失上下文后用 2D，恢复时按新主题重建', (t) => {
    const { produce, calls, draw, handles, listeners } = scene(t);
    const { items } = pile();
    for (let i = 0; i < 6; i++) draw(items, true);
    assert.equal(calls.draws.length, 2);
    const preventDefault = t.mock.fn();
    handles.clear();
    listeners.get('webglcontextlost')({ preventDefault });
    assert.equal(preventDefault.mock.callCount(), 1);
    produce.setAtlas({ ...art, theme: 'workshop' });
    assert.equal(draw(items), 180);
    assert.equal(calls.textures.length, 1);
    listeners.get('webglcontextrestored')();
    assert.equal(draw(items), 1);
    assert.equal(calls.textures.length, 2);
    assert.notEqual(calls.textures[0], calls.textures[1]);
    assert.equal(calls.draws.length, 3);
    produce.dispose();
    assert.equal(handles.size, 0);
});

test('缺少 WebGL、离屏合成空白、链接或首次绘制失败均在当帧回退，保留点选', (t) => {
    t.mock.method(console, 'warn', () => {});
    const { items, board } = pile();
    for (const key of ['noGl', 'blank', 'failLink', 'failDraw']) {
        const { produce, draw, handles, listeners } = scene(t, { [key]: true });
        assert.equal(draw(items), items.length, key);
        const top = items.at(-1);
        assert.equal(produce.pick(board, top.x, top.y), top);
        assert.equal(handles.size, 0);
        assert.equal(listeners.size, 0);
        produce.dispose();
    }
});
