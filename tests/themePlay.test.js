import test from 'node:test';
import assert from 'node:assert/strict';

import { openSlice } from './utils/sliceHost.js';
import { levels, kindCount } from '../src/games/slice/config/levels.js';
import { skills } from '../src/games/slice/config/skills.js';
import { themes, introItems } from '../src/games/slice/config/themes.js';

const lobbyOrder = ['orchard', 'jade', 'workshop', 'lantern', 'meadow'];

test('森林大厅主角和开场三连使用同一套玩偶编号', () => {
    const { samples, items } = themes.meadow;
    assert.deepEqual(
        samples.map((kind) => items[kind]),
        ['狗狗', '猫猫', '老虎']
    );
    assert.equal(items[3], '牛牛');
    assert.deepEqual(introItems('meadow'), ['狗狗', '猫猫', '老虎']);
    const first = new Set([...levels[0].patterns.join('')].map((id) => items[Number(id)]));
    for (const animal of ['狗狗', '牛牛', '猫猫', '老虎']) assert.ok(first.has(animal));
});

test('各主题的图谱按配方试招，返回时不写入实战记录', async (t) => {
    const { frame, tap } = await openSlice(t);
    for (const theme of lobbyOrder) {
        if (theme !== 'orchard') tap(365, 265);
        const saved = structuredClone(frame.saved);
        tap(151, 635);
        const { names, effects } = skills[theme];
        for (const [i, name] of names.entries()) {
            assert.ok(frame.labels.includes(name));
            assert.ok(frame.labels.includes(effects[i]));
            // 上排点技能图，下排点材料，均应进入对应的练习。
            tap(95 + (i % 3) * 100, i < 3 ? 220 : 467);
            assert.ok(frame.labels.includes('试招 · ' + name), name);
            tap(366, 20);
            assert.ok(frame.labels.includes('组合技图谱'));
        }
        tap(336, 108);
        assert.ok(frame.labels.includes(themes[theme].name));
        assert.deepEqual(frame.saved, saved);
    }
});

test('各主题均可从大厅入场，沿高亮提示三连爆，返回大厅后仅点亮本主题图鉴', async (t) => {
    const { frame, game, advance, tap } = await openSlice(t);
    const covers = new Set();
    for (const theme of lobbyOrder) {
        const { name, atlas, items, noun, coverAtlas } = themes[theme];
        if (theme !== 'orchard') tap(365, 265);
        assert.ok(frame.labels.includes(name), name);
        assert.equal(frame.atlas, 'assets/' + atlas + '.webp');
        tap(78, 638);
        assert.ok(frame.labels.includes(noun + '图鉴'));
        assert.ok(frame.labels.includes('0 / 12'), name + ' 新图鉴应为空');
        assert.equal(game.hit(278, 546), false);
        const saved = structuredClone(frame.saved);
        // 试听允许未解锁的物件，但不误点下层大厅或写入收集记录。
        const order = themes[theme].shelfOrder ?? [...items.keys()];
        assert.deepEqual(
            [...order].sort((a, b) => a - b),
            [...items.keys()]
        );
        for (const [slot, kind] of order.entries()) {
            const item = items[kind];
            tap(81 + (slot % 4) * 76, 256 + Math.floor(slot / 4) * 104);
            assert.ok(frame.labels.some((label) => label.includes('试听 · ' + item)));
            assert.ok(frame.labels.includes('试放消除'));
            tap(278, 546);
            advance(440);
            assert.ok(frame.labels.includes('0 / 12'));
            assert.deepEqual(frame.saved, saved);
        }
        tap(15, 220);

        tap(195, 530);
        advance(700);
        assert.equal(game.hit(195, 530), false);
        assert.ok(frame.items.length > 0, name + ' 转场中应保持显示立体物件');
        advance(1000);
        assert.equal(frame.items.length, 27);
        assert.equal(frame.atlas, 'assets/' + atlas + '.webp');
        assert.equal(frame.saved.theme, theme);
        assert.equal(frame.cover, 'assets/' + coverAtlas + '.webp');
        assert.ok(!covers.has(frame.cover), name + ' 的包裹应有独立贴图');
        covers.add(frame.cover);
        const covered = frame.items.filter((p) => p.tile.hidden);
        assert.ok(covered.length > 0);
        assert.ok(
            covered.every((p) => p.index === kindCount),
            name + ' 包裹不得展示内容'
        );

        for (const id of levels[0].opening) {
            const target = frame.items.find((p) => p.tile.id === id);
            assert.ok(target?.glow > 0, name + ' 引导应高亮 ' + id);
            const expected = items[target.index];
            assert.ok(
                frame.labels.some((s) => s.includes(expected)),
                '引导应提示' + expected
            );
            tap(target.x, target.y);
            advance(350);
        }
        // 玉境三连最后还会触发锦鲤透视，等演出与落地完成后再读存档。
        for (let elapsed = 0; elapsed < 6500; elapsed += 50) {
            if (frame.saved.fruitStats.collections[theme].best === 3) break;
            advance(50);
        }
        assert.equal(frame.items.length, 18);
        assert.equal(frame.saved.fruitStats.collections[theme].best, 3);
        tap(366, 20);
        assert.ok(frame.labels.includes('返回大厅'));
        tap(195, 510);
        assert.equal(frame.saved.theme, theme);
        assert.ok(frame.labels.includes('开始挑战'));
        tap(78, 638);
        assert.ok(frame.labels.includes('3 / 12'));
        for (const item of introItems(theme)) assert.ok(frame.labels.includes(item), item);
        tap(15, 220);
    }
});

test('玉雕按场景陈列，换位后仍按原编号点亮、试听和试放', async (t) => {
    const events = [];
    const { frame, tap, advance } = await openSlice(t, null, {
        openLobby: 'jade',
        saved: { fruitStats: { collections: { jade: { seen: [2, 7] } } } },
        createSound: (path) => ({
            play() {
                events.push(path);
            },
            stop() {}
        })
    });
    tap(78, 638);
    assert.ok(frame.labels.includes('2 / 12'));
    for (const [x, y, name, sound] of [
        [157, 289, '蓝莲', 'tapWaterlily'],
        [233, 497, '玉兔', 'tapRabbit']
    ]) {
        assert.ok(frame.labels.includes(name));
        events.length = 0;
        tap(x, y);
        assert.ok(frame.labels.includes('试听 · ' + name));
        assert.ok(events.includes('assets/' + sound + '.wav'));
        tap(278, 546);
        advance(320);
        assert.ok(frame.labels.includes('2 / 12'));
    }
});

test('年货图鉴可以反复试放未解锁物件的消除效果，不写入收集进度', async (t) => {
    const events = [];
    const { frame, game, advance, tap } = await openSlice(t, null, {
        openLobby: 'lantern',
        createSound: (path) => ({
            play() {
                events.push(path);
            },
            stop() {}
        })
    });
    tap(78, 638);
    assert.equal(game.hit(278, 546), false);
    const saved = structuredClone(frame.saved);
    for (const [kind, name, impact] of [
        [1, '年橘', 'springZest'],
        [6, '饺子', 'springSteam'],
        [8, '醒狮头', 'springDanceDrum'],
        [11, '倒福字', 'springStamp']
    ]) {
        tap(81 + (kind % 4) * 76, 256 + Math.floor(kind / 4) * 104);
        assert.ok(frame.labels.includes('试听 · ' + name));
        assert.ok(frame.labels.includes('试放消除'));
        for (let count = 0; count < 2; count++) {
            events.length = 0;
            tap(278, 546);
            assert.ok(events.includes('assets/' + impact + '.wav'));
            advance(550);
            assert.ok(frame.labels.includes('0 / 12'));
            assert.deepEqual(frame.saved, saved);
        }
    }
    tap(15, 220);
    assert.ok(frame.labels.includes('开始挑战'));
});

test('点玉境展台后能盲取玉匣，撤回恢复原位和密封外观', async (t) => {
    const { frame, advance, tap } = await openSlice(t);
    tap(91, 469);
    assert.equal(frame.saved.theme, 'jade');
    tap(195, 530);
    advance(1700);
    const sealed = frame.items.findLast((p) => p.tile.hidden);
    assert.ok(sealed);
    const current = () => frame.items.find((p) => p.tile.id === sealed.tile.id);
    tap(sealed.x, sealed.y);
    advance(180);
    assert.equal(current().index, kindCount);
    advance(380);
    assert.equal(current().index, sealed.tile.kind);
    assert.ok(frame.labels.includes('玉匣打开了'));
    advance(750);
    assert.ok(current().y > 500);
    tap(103, 641);
    assert.equal(current().index, kindCount);
    assert.equal(current().x, sealed.x);
    assert.equal(current().y, sealed.y);
});
