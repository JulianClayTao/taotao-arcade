import test from 'node:test';
import assert from 'node:assert/strict';

import { openSlice } from './utils/sliceHost.js';
import { newFusion } from '../src/games/slice/utils/fusion.js';
import { levels } from '../src/games/slice/config/levels.js';
import { newMission } from '../src/games/slice/utils/mission.js';
import { saveChallenge } from '../src/games/slice/utils/challengeSave.js';

async function openWithSharing(t, options) {
    const cards = [];
    let current;
    const sharing = {
        open(card) {
            cards.push(card);
        },
        subscribe(getCard) {
            current = getCard;
        }
    };
    const host = await openSlice(t, null, { ...options, sharing });
    return { ...host, cards, current };
}

// 盘中与槽内一起按三件成组，使用正式存档恢复残局，再通过触摸或倒计时触发结算。
function endgame(left, pile = [0], held = [0, 0]) {
    const tiles = pile.map((kind, i) => ({
        id: i + 1,
        kind,
        x: i - Math.floor(pile.length / 2),
        y: 0,
        z: 0,
        hidden: 0
    }));
    const tray = held.map((kind, i) => ({ id: tiles.length + i + 1, kind, hidden: 0 }));
    const state = {
        theme: 'orchard',
        board: { level: 1, blastSeed: 42, tiles, tray },
        started: true,
        left,
        uses: levels[1].tools,
        canRevive: true,
        mission: newMission(),
        fusion: newFusion('orchard'),
        freeze: 0,
        best: 2,
        score: 5100
    };
    return { challenge: saveChallenge(state, 0, []) };
}

function slideOut(game, x, y) {
    game.input({ type: 'down', x, y });
    game.input({ type: 'move', x: 12, y });
    game.input({ type: 'up', x, y });
}

test('真实通关后可分享战绩，滑出取消，返回大厅后菜单恢复邀请卡', async (t) => {
    const { game, view, frame, tap, advance, cards, current } = await openWithSharing(t, {
        saved: endgame(46)
    });
    const invite = current();
    tap(195, 319);
    const last = frame.items.find((item) => item.tile.id === 1);
    tap(last.x, last.y);
    advance(5000);
    assert.match(current().title, /双关通关/);
    assert.ok(frame.labels.includes('分享战绩'));
    slideOut(game, 195, view.height - 93);
    assert.equal(cards.length, 0);
    const before = structuredClone(frame.saved);
    tap(195, view.height - 93);
    assert.deepEqual(cards, [current()]);
    assert.deepEqual(frame.saved, before);
    tap(105, view.height - 38);
    assert.deepEqual(current(), invite);
    assert.equal(game.hit(234, 34), false);
    assert.equal(cards.length, 1);
});

test('从分享卡切回图谱演出，不切换主题或把预览当作真实战绩', async (t) => {
    const { game, frame, tap, advance, view, current } = await openWithSharing(t);
    const invite = current();
    tap(151, 635);
    tap(195, 570);
    advance(3750);
    assert.ok(frame.labels.includes('通关演出预览'));
    game.receiveTheme('lantern');
    await new Promise(setImmediate);
    advance(50);
    assert.ok(frame.labels.includes('通关演出预览'));
    assert.equal(game.hit(195, view.height - 93), false);
    assert.deepEqual(current(), invite);
});

for (const reason of ['七槽已满', '时间到']) {
    test(reason + '时分享实际清盘进度，不触发复活或重复结算', async (t) => {
        const show = t.mock.fn();
        const timeout = reason === '时间到';
        const rewarded = timeout ? { show } : null;
        const saved = timeout ? endgame(1) : endgame(60, [3, 0, 1, 2, 3, 3], [0, 0, 1, 1, 2, 2]);
        const { game, frame, tap, advance, cards, current } = await openWithSharing(t, {
            saved,
            rewarded
        });
        tap(195, 319);
        if (!timeout) {
            const seventh = frame.items.find((item) => item.tile.id === 1);
            tap(seventh.x, seventh.y);
        }
        advance(1600);
        assert.ok(frame.labels.includes(reason));
        assert.ok(frame.labels.includes('分享挑战'));
        assert.equal(
            frame.labels.some((s) => s.includes('看视频')),
            !!rewarded
        );
        const before = structuredClone(frame.saved);
        const y = rewarded ? 496 : 448;
        slideOut(game, 257, y);
        assert.equal(cards.length, 0);
        tap(257, y);
        assert.deepEqual(cards, [current()]);
        const percent = timeout ? 97 : 90;
        assert.ok(cards[0].title.includes('晴日果园第2关清掉了 ' + percent + '%'));
        assert.equal(show.mock.callCount(), 0);
        assert.deepEqual(frame.saved, before);
        tap(133, y);
        assert.ok(frame.labels.includes('开始挑战'));
        assert.equal(frame.saved.fruitStats.runs.length, 1);
        assert.equal(cards.length, 1);
    });
}
