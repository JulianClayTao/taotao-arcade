import test from 'node:test';
import assert from 'node:assert/strict';

import { fruitMenuAt, drawFruitMenu } from '../src/games/slice/render/fruitMenu.js';
import { actionAt, drawMenu, menuButtons } from '../src/games/slice/render/interface.js';

const layout = { height: 700 };
const middle = layout.height / 2;
const challenge = {
    board: { level: 1, tiles: Array(2), tray: Array(7) },
    theme: 'lantern',
    unlocked: 1,
    restartLevel: 1
};

function labels(draw, state) {
    const text = [];
    const ctx = new Proxy(
        {
            createLinearGradient: () => ({ addColorStop() {} }),
            fillText: (value) => text.push(value)
        },
        { get: (target, key) => target[key] ?? (() => {}) }
    );
    draw(ctx, state, layout);
    return text;
}

test('第二关暂停不能选关，第一关暂停按存档解锁进度开放挑战关', () => {
    const state = { ...challenge, screen: 'paused' };
    const buttons = menuButtons(state, layout);
    assert.ok(!buttons.some((item) => item.id === 'levels'));
    assert.equal(buttons.find((item) => item.id === 'restart').text, '从第一关重来');
    assert.equal(fruitMenuAt(state, layout, 195, middle + 116), 'home');

    const first = { ...state, board: { level: 0 }, restartLevel: 0, unlocked: 0 };
    for (const hit of [actionAt, fruitMenuAt]) {
        assert.equal(hit(first, layout, 195, middle + 68), 'levels');
        const menu = { ...first, screen: 'levels' };
        assert.equal(hit(menu, layout, 195, middle + 18), null);
        assert.equal(hit({ ...menu, unlocked: 1 }, layout, 195, middle + 18), 1);
    }
});

test('确认重开或回大厅时，连点原按钮不会直接放弃，主按钮保留本局', () => {
    for (const screen of ['confirmRestart', 'confirmHome']) {
        const state = { ...challenge, screen };
        const [cancel, confirm] = menuButtons(state, layout);
        assert.ok(cancel.primary && !confirm.primary);
        for (const hit of [actionAt, fruitMenuAt]) {
            assert.equal(hit(state, layout, 195, middle + 20), 'cancelRestart');
            assert.equal(hit(state, layout, 195, middle + 68), screen);
            const original = screen === 'confirmHome' ? 116 : 20;
            for (const dy of [-21, 0, 21]) {
                assert.notEqual(hit(state, layout, 195, middle + original + dy), screen);
            }
        }
        for (const draw of [drawMenu, drawFruitMenu]) {
            const text = labels(draw, state);
            assert.ok(text.includes('放弃当前挑战？'));
            assert.ok(text.some((s) => s.includes('第一关')));
            assert.ok(text.includes(screen === 'confirmHome' ? '放弃并返回大厅' : '从第一关重来'));
        }
    }
});

test('满槽和超时都计算槽内物件，免费重开、视频复活与失败反馈保留原位置', () => {
    for (const screen of ['lost', 'timeout']) {
        const state = { ...challenge, screen, unlocked: 0, restartLevel: 0 };
        const ad = { ...state, canRevive: true, adMessage: '未看完，仍可重试' };
        for (const [draw, hit, unit] of [
            [drawMenu, actionAt, '张牌'],
            [drawFruitMenu, fruitMenuAt, '个年货']
        ]) {
            const summary = '清盘进度 93%  ·  还剩 9 ' + unit + '  ·  只差 3 组';
            const text = labels(draw, state);
            assert.ok(text.includes(summary));
            assert.ok(!text.some((s) => s.includes('视频复活')));
            assert.equal(hit(state, layout, 195, middle + 5), 'restart');
            assert.equal(hit(state, layout, 195, middle + 53), 'levels');

            const retry = labels(draw, ad);
            assert.ok(retry.includes(summary));
            assert.ok(retry.includes(ad.adMessage));
            assert.equal(hit(ad, layout, 195, middle + 5), 'revive');
            assert.equal(hit(ad, layout, 195, middle + 53), 'restart');
        }
    }
});
