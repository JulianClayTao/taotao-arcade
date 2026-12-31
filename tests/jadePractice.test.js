import test from 'node:test';
import assert from 'node:assert/strict';

import { openSlice } from './utils/sliceHost.js';

test('在图谱里练习换点、取消和双龙觉醒，退出后原局与收集记录不变', async (t) => {
    const { game, frame, tap, advance } = await openSlice(t);
    tap(91, 469);
    tap(195, 530);
    advance(1700);
    const target = frame.items.find((p) => p.tile.id === 23);
    tap(target.x, target.y);
    advance(530);
    const before = frame.items.map((p) => [p.tile.id, p.x, p.y, p.index]);
    const record = structuredClone(frame.saved);
    tap(52, 69);
    tap(195, 395);
    tap(286, 641);
    advance(1400);
    assert.ok(frame.labels.includes('试招 · 白鹿回春'));
    const options = frame.items
        .filter((p) => p.tile.kind === 9 && p.y < 500)
        .sort((a, b) => a.x - b.x);
    assert.equal(options.length, 3);
    const [left, , right] = options;
    game.input({ type: 'down', x: left.x, y: left.y });
    game.input({ type: 'move', x: 355, y: 503 });
    game.input({ type: 'up', x: 355, y: 503 });
    advance(1000);
    assert.equal(frame.items.filter((p) => p.y > 500).length, 5);
    game.input({ type: 'down', x: left.x, y: left.y });
    game.input({ type: 'move', x: right.x, y: right.y });
    advance(120);
    assert.ok(frame.labels.includes('退回 1 个单件'));
    game.input({ type: 'up', x: right.x, y: right.y });
    advance(5900);
    assert.ok(frame.items.some((p) => p.tile.id === left.tile.id));
    assert.ok(!frame.items.some((p) => p.tile.id === right.tile.id));
    // 右边的爆点会顺便揭开祥云，保留的对子继续接力，莲蓬则由白鹿放回盘面。
    assert.ok(frame.items.some((p) => p.tile.id === 55 && p.y < 500));
    assert.ok(frame.items.every((p) => p.y < 500));
    assert.ok(frame.labels.includes('剩 29 个'));
    tap(366, 20);
    tap(295, 395);
    advance(9300);
    assert.ok(frame.labels.includes('三连爆 · 双龙觉醒'));
    tap(110, 641);
    tap(339, 118);
    advance(100);
    assert.deepEqual(
        frame.items.map((p) => [p.tile.id, p.x, p.y, p.index]),
        before
    );
    assert.deepEqual(frame.saved, record);
});
