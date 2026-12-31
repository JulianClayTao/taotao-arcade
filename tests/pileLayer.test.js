import test from 'node:test';
import assert from 'node:assert/strict';

import { landingRandom } from '../src/games/slice/utils/pile.js';
import { setup } from '../src/games/slice/utils/board.js';
import { measure, positions } from '../src/games/slice/render/layout.js';
import { fruitItem, createProduce } from '../src/games/slice/render/produce.js';

const view = { width: 390, height: 844, left: 0, top: 0, right: 0, bottom: 0 };
const layout = measure(view, 0, 1);
const art = { theme: 'orchard', produce: { width: 768, height: 576 }, cover: {} };

function frame() {
    const board = setup(1, landingRandom(8, 7));
    const items = Array.from(positions(board, layout).values(), (p) => fruitItem(p, layout));
    items.sort((a, b) => a.z - b.z);
    return { board, items };
}

function canvas(width, height) {
    const surface = { width, height, getContext: () => ctx };
    const ctx = {
        canvas: surface,
        draws: 0,
        drawImage() {
            this.draws++;
        },
        save() {},
        restore() {},
        translate() {},
        rotate() {},
        scale() {},
        clearRect() {},
        setTransform() {}
    };
    return surface;
}

test('静止挑战盘只合成一次，换盘后点选使用本帧物件，连消和翻面当帧实时画', () => {
    const renderer = createProduce(canvas, art);
    const ctx = canvas(780, 1688).getContext();
    const draw = (items, settled = true) => {
        ctx.draws = 0;
        renderer.draw(ctx, items, layout.height, null, settled ? layout : null);
        return ctx.draws;
    };
    const { items } = frame();
    assert.equal(draw(items), 180);
    assert.equal(draw(frame().items), 1);
    const current = frame();
    assert.equal(draw(current.items), 1);
    const top = current.items.at(-1);
    assert.equal(renderer.pick(current.board, top.x, top.y), top);
    assert.equal(draw(items, false), 180);
    assert.equal(draw(frame().items), 1);
    const flipped = frame().items;
    flipped.at(-1).index = (top.index + 1) % 13;
    assert.equal(draw(flipped), 180);
    assert.equal(draw(items.slice(0, 27)), 27);
    assert.equal(draw(items.slice(0, 27)), 27);
    renderer.dispose();
});

test('实例层静止后不再提交，姿态、前后遮挡、主题和窗口变化都会刷新', () => {
    let submissions = 0;
    const mesh = {
        draw() {
            submissions++;
        },
        setAtlas() {},
        dispose() {}
    };
    const renderer = createProduce(canvas, art, () => mesh);
    const ctx = canvas(780, 1688).getContext();
    const { items } = frame();
    function draw(current, size = layout) {
        const before = submissions;
        renderer.draw(ctx, current, size.height, null, size);
        return submissions - before;
    }

    assert.equal(draw(items), 1);
    assert.equal(draw(items), 1);
    assert.equal(draw(items), 0);
    for (const key of ['x', 'y', 'size', 'rx', 'ry', 'rz', 'squash', 'roll', 'glow']) {
        const changed = items.slice();
        changed[0] = { ...items[0], [key]: items[0][key] + 0.1 };
        assert.equal(draw(changed), 1, key);
        assert.equal(draw(items), 1);
        assert.equal(draw(items), 1);
        assert.equal(draw(items), 0);
    }
    const reversed = items.slice().reverse();
    assert.equal(draw(reversed), 1);
    assert.equal(draw(reversed), 1);
    assert.equal(draw(reversed), 0);
    const smaller = measure({ ...view, height: 700 }, 0, 1);
    assert.equal(draw(reversed, smaller), 1);
    assert.equal(draw(reversed, smaller), 0);
    renderer.setAtlas({ ...art, theme: 'jade' });
    assert.equal(draw(reversed, smaller), 1);
    renderer.dispose();
});

test('无法分配大画布时保留图集实时绘制，同一布局不重复申请', () => {
    let attempts = 0;
    const renderer = createProduce((width, height) => {
        if (width <= 768) return canvas(width, height);
        attempts++;
        return null;
    }, art);
    const ctx = canvas(780, 1688).getContext();
    for (let i = 0; i < 4; i++) {
        renderer.draw(ctx, frame().items, layout.height, null, layout);
    }
    assert.equal(attempts, 1);
    assert.equal(ctx.draws, 180 * 4);
    renderer.dispose();
});

test('静态盘面和图集先后合成失败时当帧改画原图，后续帧不反复失败', (t) => {
    t.mock.method(console, 'warn', () => {});
    // 全透明掩码只命中中心，确保合成失败时不会丢失已读出的点选轮廓。
    const renderer = createProduce((width, height) => {
        const layer = canvas(width, height);
        layer.getContext().getImageData = () => ({
            data: new Uint8ClampedArray(width * height * 4)
        });
        return layer;
    }, art);
    const ctx = canvas(780, 1688).getContext();
    const { board, items } = frame();
    renderer.draw(ctx, items, layout.height, null, layout);
    const rejected = [];
    const drawn = [];
    let depth = 0;
    ctx.save = () => depth++;
    ctx.restore = () => depth--;
    ctx.drawImage = (source) => {
        if (source.getContext) {
            rejected.push(source.width);
            throw new Error('无法合成离屏画布');
        }
        drawn.push(source);
    };
    for (let i = 0; i < 3; i++) {
        drawn.length = 0;
        renderer.draw(ctx, items, layout.height, null, layout);
        assert.equal(depth, 0);
        assert.deepEqual(
            drawn,
            items.map((item) => (item.tile.hidden ? art.cover : art.produce))
        );
        const top = items.at(-1);
        assert.equal(renderer.pick(board, top.x, top.y), top);
        assert.notEqual(renderer.pick(board, top.x + top.size * 0.2, top.y), top);
    }
    assert.equal(rejected.length, 2);
    assert.ok(rejected[0] > rejected[1]);
    renderer.dispose();
});

test('转场旧图集在中途失败只补画当前及剩余物件，新图集和点选不受影响', (t) => {
    t.mock.method(console, 'warn', () => {});
    const renderer = createProduce(canvas, art);
    const next = { theme: 'jade', produce: { width: 768, height: 576 }, cover: {} };
    const ctx = canvas(780, 1688).getContext();
    const { board, items } = frame();
    const top = items.at(-1);
    const drawn = [];
    ctx.drawImage = (source) => drawn.push(source);
    renderer.draw(ctx, [top], layout.height);
    const oldSheet = drawn.pop();
    renderer.setAtlas(next);
    renderer.draw(ctx, [top], layout.height);
    const newSheet = drawn.pop();
    assert.notEqual(oldSheet, newSheet);
    let attempts = 0;
    ctx.drawImage = (source) => {
        if (source === oldSheet) {
            attempts++;
            if (attempts > 1) throw new Error('旧图集失效');
        }
        drawn.push(source);
    };
    const oldItems = [items[0], { ...items[1], index: 12 }, { ...items[2], index: 0 }];
    renderer.draw(ctx, oldItems, layout.height, art);
    assert.deepEqual(drawn, [oldSheet, art.cover, art.produce]);
    assert.equal(renderer.pick(board, top.x, top.y), top);
    renderer.draw(ctx, [top], layout.height);
    assert.equal(drawn.at(-1), newSheet);
    renderer.setAtlas(art);
    renderer.draw(ctx, oldItems, layout.height);
    assert.equal(attempts, 2);
    assert.equal(drawn.at(-1), art.produce);
    renderer.dispose();
});
