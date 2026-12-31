import test from 'node:test';
import assert from 'node:assert/strict';

import { openSlice } from './utils/sliceHost.js';
import { lobbyAt } from '../src/games/slice/render/lobby.js';
import {
    awardYear,
    yearTitle,
    atMidnight,
    yearThemes,
    readNewYear
} from '../src/games/slice/utils/newYear.js';

function knock(tap) {
    tap(130, 88);
    tap(163, 88);
    tap(261, 88);
}

test('三处彩蛋命中跟随标题，短屏和长屏不遮挡顶部原有操作', () => {
    for (const h of [670, 693, 780, 888]) {
        const y = (63 + h * 0.185 - 14) / 2;
        const width = Math.min(247, (h * 0.185 - 77) * 3.2);
        const keys = [0, 1, 2, 3, 4].map((i) => lobbyAt(195 + ((i - 2) * width) / 5, y, h));
        assert.deepEqual(keys, ['knock1', 'knock2', null, null, 'knock3']);
        assert.equal(lobbyAt(358, 34, h), 'settings');
        assert.equal(lobbyAt(195, h * 0.185, h), null);
    }
});

test('大厅轮播敲字顺序，点中后跟随步骤，超时恢复今日进度', async (t) => {
    const { frame, tap, advance } = await openSlice(t);
    const today = () => frame.labels.some((text) => text.startsWith('今日挑战'));
    assert.ok(today());
    advance(1500);
    assert.ok(frame.labels.includes('点标题放烟花'));
    assert.deepEqual(
        frame.labels.filter((s) => s === '咔' || s === '嘭'),
        ['咔', '咔', '嘭']
    );
    assert.equal(today(), false);
    advance(5100);
    tap(130, 88);
    advance(700);
    assert.ok(frame.labels.includes('再点第二个咔'));
    tap(163, 88);
    assert.ok(frame.labels.includes('最后点右边的嘭'));
    advance(3100);
    assert.ok(today());
    assert.equal(frame.saved, null);
    advance(3100);
    assert.ok(frame.labels.includes('点标题放烟花'));
});

test('收过章的主题停止轮播但仍可跟敲，切换未收集主题后重新引导', async (t) => {
    const saved = { newYear2027: { badges: ['orchard'] } };
    const { frame, tap, advance } = await openSlice(t, null, { saved });
    advance(1800);
    assert.ok(!frame.labels.includes('点标题放烟花'));
    tap(130, 88);
    assert.ok(frame.labels.includes('再点第二个咔'));
    tap(121, 456);
    advance(800);
    assert.ok(!frame.labels.includes('再点第二个咔'));
    assert.ok(!frame.labels.includes('点标题放烟花'));
    advance(1300);
    assert.ok(frame.labels.includes('点标题放烟花'));
    assert.deepEqual(frame.saved.newYear2027.badges, ['orchard']);
});

test('限时称号按设备当地跨年时间判定，损坏的收藏不能重复解锁或伪造称号', () => {
    const zero = new Date(2027, 0, 1).getTime();
    assert.equal(atMidnight(zero - 300001), false);
    assert.equal(atMidnight(zero - 300000), true);
    assert.equal(atMidnight(zero + 299999), true);
    assert.equal(atMidnight(zero + 300000), false);
    const data = readNewYear({ badges: ['jade', 'jade', 'unknown', null, 2], witness: 'true' });
    assert.deepEqual(data, { badges: ['jade'], witness: false });
    assert.equal(awardYear(data, 'jade', false), '');
    assert.equal(awardYear(data, 'orchard', true), '跨年见证者');
    assert.equal(awardYear(data, 'lantern', true), '');
    assert.equal(yearTitle(data), '跨年见证者');
    assert.deepEqual(data.badges, ['jade']);
});

test('错序、取消、超时、提前退出不记录，演出中阻止开局与游戏圈穿透', async (t) => {
    const { game, frame, tap, advance } = await openSlice(t);
    tap(163, 88);
    tap(261, 88);
    tap(130, 88);
    advance(3100);
    tap(163, 88);
    tap(261, 88);
    game.input({ type: 'down', x: 130, y: 88 });
    game.input({ type: 'cancel' });
    game.input({ type: 'up', x: 130, y: 88 });
    tap(163, 88);
    tap(261, 88);
    assert.ok(game.clubButton);
    knock(tap);
    assert.equal(game.clubButton, null);
    assert.equal(game.hit(195, 530), false);
    game.input({ type: 'down', x: 195, y: 530 });
    game.input({ type: 'up', x: 195, y: 530 });
    advance(4000);
    tap(357, 35);
    assert.ok(frame.labels.includes('开始挑战'));
    assert.equal(frame.saved, null);
    assert.ok(game.clubButton);
});

test('五场演出各点亮一枚纪念章，重播不重复奖励，读档后可在成就页保存海报', async (t) => {
    const poster = t.mock.fn(() => true);
    const { frame, tap, advance, reload } = await openSlice(t, poster);
    for (const [i, key] of yearThemes.entries()) {
        if (i) tap(47 + 74 * i, 456);
        knock(tap);
        advance(7800);
        assert.deepEqual(frame.saved.newYear2027.badges, yearThemes.slice(0, i + 1), key);
        assert.equal(frame.saved.newYear2027.witness, false);
        assert.equal(frame.saved.fruitStats.runs.length, 0);
        if (!i) {
            const before = structuredClone(frame.saved);
            tap(280, 615);
            advance(7700);
            assert.deepEqual(frame.saved, before);
        }
        tap(357, 35);
    }
    await reload();
    assert.ok(frame.labels.includes('烟花收藏家'));
    tap(327, 638);
    assert.ok(frame.labels.includes('纪念章 5 / 5'));
    tap(195, 551);
    assert.ok(frame.labels.includes('纪念海报'));
    tap(78, 615);
    assert.equal(poster.mock.callCount(), 1);
    const [canvas, name] = poster.mock.calls[0].arguments;
    assert.deepEqual([canvas.width, canvas.height], [1170, 2082]);
    assert.ok(name.includes('新年第一嘭'));
});

test('提前退出手动特别场仍有一次零点自动倒数，关闭自动场后可以手动补看', async (t) => {
    const { game, tap, advance, frame } = await openSlice(t);
    const zero = new Date(2027, 0, 1).getTime();
    let now = zero - 4 * 60000;
    t.mock.method(Date, 'now', () => now);
    knock(tap);
    advance(1000);
    tap(357, 35);
    assert.equal(frame.saved, null);

    now = zero - 5181;
    advance(50);
    assert.ok(game.clubButton);
    now = zero - 5180;
    advance(2500);
    assert.ok(frame.labels.includes('3'));
    tap(357, 35);
    now = zero;
    advance(500);
    assert.ok(game.clubButton);
    assert.equal(frame.saved, null);

    knock(tap);
    advance(7800);
    assert.ok(frame.labels.includes('五境同辉'));
    assert.deepEqual(frame.saved.newYear2027, { badges: [], witness: true });
});

test('手动特别场看完已领称号，零点不会再次打断大厅', async (t) => {
    const { tap, advance, frame } = await openSlice(t);
    const zero = new Date(2027, 0, 1).getTime();
    let now = zero - 4 * 60000;
    t.mock.method(Date, 'now', () => now);
    knock(tap);
    advance(7800);
    assert.equal(frame.saved.newYear2027.witness, true);
    tap(357, 35);
    now = zero;
    advance(500);
    assert.ok(frame.labels.includes('开始挑战'));
});

test('正式零点只在空闲大厅自动演出一次，记录见证者，不赠送五个主题章', async (t) => {
    const { game, tap, advance, frame } = await openSlice(t);
    tap(358, 34);
    t.mock.method(Date, 'now', () => new Date(2027, 0, 1).getTime());
    advance(50);
    assert.ok(frame.labels.includes('游戏设置'));
    tap(332, 209);
    advance(7800);
    assert.ok(frame.labels.includes('五境同辉'));
    assert.deepEqual(frame.saved.newYear2027, { badges: [], witness: true });
    tap(357, 35);
    advance(400);
    assert.ok(game.clubButton);
    assert.ok(frame.labels.includes('跨年见证者'));
});

test('预演点击启动、不发正式称号，约三秒进入倒计时，切到主题后可再看零点', async (t) => {
    const { tap, advance, frame, game } = await openSlice(t, null, { yearPreview: 'midnight' });
    assert.ok(frame.labels.includes('点燃零点烟花'));
    tap(195, 615);
    advance(2600);
    assert.ok(frame.labels.includes('3'));
    game.suspend();
    advance(5100);
    assert.ok(frame.labels.includes('五境同辉'));
    assert.equal(frame.saved, null);
    tap(325, 460);
    advance(7700);
    assert.ok(frame.labels.includes('萌爪贺岁'));
    assert.ok(frame.labels.includes('零点预演'));
    tap(110, 615);
    advance(7700);
    assert.ok(frame.labels.includes('五境同辉'));
    assert.equal(frame.saved.newYear2027.witness, false);
});
