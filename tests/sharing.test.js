import test from 'node:test';
import assert from 'node:assert/strict';

import { openSlice } from './utils/sliceHost.js';
import { createSharing } from '../src/platforms/wechatShare.js';
import { shareCard } from '../src/games/slice/services/shareCard.js';

test('微信菜单与大厅共用当前主题，松手才调起选择会话，不携带存档和身份', async (t) => {
    const menu = t.mock.fn();
    const send = t.mock.fn();
    let friend;
    let timeline;
    globalThis.wx = {
        getLaunchOptionsSync: () => ({ query: { kkTheme: 'jade', score: '9999999' } }),
        shareAppMessage: send,
        showShareMenu: menu,
        onShareAppMessage: (fn) => (friend = fn),
        onShareTimeline: (fn) => (timeline = fn),
        offShareAppMessage: t.mock.fn(),
        offShareTimeline: t.mock.fn()
    };
    const api = globalThis.wx;
    t.after(() => delete globalThis.wx);

    const sharing = createSharing();
    const saved = { concealed: { level: 0, unlocked: 0 } };
    const { frame, game, tap, advance } = await openSlice(t, null, {
        openLobby: false,
        saved,
        sharing
    });
    assert.deepEqual(menu.mock.calls[0].arguments[0].menus, ['shareAppMessage', 'shareTimeline']);
    assert.equal(friend().query, 'kkTheme=jade');
    tap(195, 645);
    assert.ok(frame.labels.includes('分享'));
    const expected = {
        title: '《咔咔连环嘭》云海玉境，按住第三件玉雕，挑个爆点试试！',
        query: 'kkTheme=jade',
        toCurrentGroup: false,
        imageUrl: 'assets/jadeShare.jpg'
    };
    assert.deepEqual(friend(), expected);
    assert.equal(timeline().query, expected.query);
    assert.equal(timeline().imagePreviewUrl, expected.imageUrl);

    game.input({ type: 'down', x: 220, y: 34 });
    game.input({ type: 'move', x: 40, y: 34 });
    game.input({ type: 'up', x: 220, y: 34 });
    assert.equal(send.mock.callCount(), 0);
    const before = structuredClone(frame.saved);
    tap(220, 34);
    assert.deepEqual(send.mock.calls[0].arguments, [expected]);
    assert.deepEqual(frame.saved, before);

    game.receiveTheme('__proto__');
    assert.deepEqual(friend(), expected);
    game.receiveTheme('workshop');
    await new Promise(setImmediate);
    advance(200);
    assert.equal(timeline().imageUrl, 'assets/workshopShare.jpg');
    tap(195, 530);
    advance(1750);
    game.receiveTheme('lantern');
    assert.equal(friend().query, 'kkTheme=workshop');
    assert.equal(send.mock.callCount(), 1);
    game.dispose();
    assert.deepEqual(api.offShareAppMessage.mock.calls[0].arguments, [friend]);
    assert.deepEqual(api.offShareTimeline.mock.calls[0].arguments, [timeline]);
});

test('普通邀请、挑战失败和真实通关分享互相隔离，零进度不虚构成绩', () => {
    const state = {
        theme: 'lantern',
        screen: 'lost',
        board: { level: 1, tiles: Array(59), tray: Array(7) }
    };
    const invite = shareCard(state, false);
    assert.match(invite.title, /宫灯/);
    assert.match(shareCard(state, true).title, /第2关清掉了 48%/);
    state.screen = 'timeout';
    state.board.tiles.length = 122;
    assert.deepEqual(shareCard(state, true), invite);
});

test('微信已审核的转发图片成对传递，老版本没有接口时不展示分享按钮', async (t) => {
    globalThis.wx = {};
    t.after(() => delete globalThis.wx);
    const sharing = createSharing();
    const { frame } = await openSlice(t, null, { sharing });
    assert.ok(!frame.labels.includes('分享'));
    const send = t.mock.fn();
    globalThis.wx.shareAppMessage = send;
    const url = 'https://example.com/card.jpg';
    const approved = createSharing({ orchard: { id: 'test', url } });
    approved.open(shareCard({ theme: 'orchard' }, false));
    const [data] = send.mock.calls[0].arguments;
    assert.equal(data.imageUrl, url);
    assert.equal(data.imageUrlId, 'test');
    approved.open(shareCard({ theme: 'lantern' }, false));
    assert.equal(send.mock.calls[1].arguments[0].imageUrl, 'assets/lanternShare.jpg');
});

test('菜单注册或分享面板不可用不影响游戏，下一次点击仍可重试', async (t) => {
    t.mock.method(console, 'warn', () => {});
    const unavailable = () => {
        throw new Error('当前环境暂不支持');
    };
    const open = t.mock.fn();
    open.mock.mockImplementationOnce(unavailable);
    globalThis.wx = {
        shareAppMessage: open,
        getLaunchOptionsSync: unavailable,
        onShareAppMessage: unavailable,
        offShareAppMessage() {},
        showToast: unavailable
    };
    t.after(() => delete globalThis.wx);
    const { tap, frame, advance } = await openSlice(t, null, { sharing: createSharing() });
    tap(220, 34);
    assert.ok(frame.labels.includes('开始挑战'));
    tap(220, 34);
    assert.equal(open.mock.callCount(), 2);
    assert.equal(open.mock.calls[1].arguments[0].query, 'kkTheme=orchard');
    tap(195, 530);
    advance(1800);
    assert.ok(frame.labels.includes('先收两个西瓜'));
});

test('客户端拒绝朋友圈时保留好友菜单，退出后的迟到回调不再调用微信', (t) => {
    const menu = t.mock.fn();
    globalThis.wx = {
        showShareMenu: menu,
        onShareAppMessage() {},
        offShareAppMessage() {},
        onShareTimeline() {},
        offShareTimeline() {}
    };
    t.after(() => delete globalThis.wx);
    const sharing = createSharing();
    const dispose = sharing.subscribe(() => shareCard({ theme: 'orchard' }, false));
    menu.mock.calls[0].arguments[0].fail(new Error('朋友圈不可用'));
    assert.deepEqual(menu.mock.calls[1].arguments[0].menus, ['shareAppMessage']);
    dispose();
    const close = sharing.subscribe(() => shareCard({ theme: 'jade' }, false));
    close();
    menu.mock.calls[2].arguments[0].fail(new Error('已退出'));
    assert.equal(menu.mock.callCount(), 3);
});
