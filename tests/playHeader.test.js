import test from 'node:test';
import assert from 'node:assert/strict';

import { themes } from '../src/games/slice/config/themes.js';
import { measure, fillSurface, drawBackdrop } from '../src/games/slice/render/layout.js';
import { fruitMenuAt } from '../src/games/slice/render/fruitMenu.js';
import { meterHit, drawCharge } from '../src/games/slice/render/skillBook.js';

const phone = { width: 390, height: 867, top: 74, left: 0, right: 0, bottom: 0 };

test('转场底图和弹窗遮罩覆盖安全区，前景与触点仍在胶囊下方', () => {
    for (const view of [
        phone,
        { ...phone, width: 375, height: 667, top: 62, bottom: 20 },
        { ...phone, height: 1020, left: 6, right: 8, bottom: 34 },
        { ...phone, height: 693, top: 0 }
    ]) {
        const layout = measure(view);
        const { top, left, scale, clockY, meterY } = layout;
        function covers(x, y, width, height) {
            assert.ok(left + x * scale <= 0 && top + y * scale <= 0);
            assert.ok(left + (x + width) * scale >= view.width);
            assert.ok(top + (y + height) * scale >= view.height);
        }
        const ctx = { drawImage: (_, ...rect) => covers(...rect), fillRect: covers };
        drawBackdrop(ctx, layout, {});
        drawBackdrop(ctx, layout, {}, 1.14);
        drawBackdrop(ctx, layout, {}, 1.17, 0.93);
        fillSurface(ctx, layout);
        assert.ok(top + (clockY - 16) * scale >= view.top);
        assert.ok(clockY + 16 < meterY - 14);
        assert.ok(meterY + 14 < layout.cy - layout.ry);
        assert.equal(fruitMenuAt({}, layout, 366, -1), null);
        assert.equal(fruitMenuAt({}, layout, 366, 22), 'pause');
        assert.equal(meterHit(layout, 70, meterY), true);
        assert.equal(fruitMenuAt({}, layout, 70, meterY), null);
        assert.equal(meterHit(layout, 70, 47), false);
        assert.equal(meterHit(layout, 70, 48), true);
        assert.equal(meterHit(layout, 70, clockY), false);
    }
});

test('微信长屏下的对局信息避开截图中距屏顶约 152 的调试浮层', () => {
    const layout = measure(phone, 0, 1);
    assert.ok(layout.top + (layout.meterY + 14) * layout.scale < 152);
});

test('组合技就绪和清盘进度切换时，剩余数仍计入槽内的物件', () => {
    for (const theme of Object.keys(themes)) {
        const labels = [];
        const ctx = new Proxy(
            { fillText: (text) => labels.push(text) },
            { get: (o, k) => o[k] ?? (() => {}) }
        );
        const layout = measure(phone, 0, 1, theme);
        const board = { level: 1, tiles: Array(124), tray: Array(2) };
        const fusion = { count: 0, pending: [1] };
        const state = { theme, board, fusion };
        const remaining = theme === 'lantern' ? '剩 126 件' : '剩 126 个';
        drawCharge(ctx, state, layout, {});
        assert.ok(labels.includes(remaining));
        assert.ok(labels.includes('清盘 2%'));
        labels.length = 0;
        fusion.pending.push(2);
        drawCharge(ctx, state, layout, {});
        assert.ok(labels.includes(remaining));
        assert.ok(labels.includes('再消一种触发'));
    }
});
