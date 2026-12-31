import test from 'node:test';
import assert from 'node:assert/strict';

import { fruitMenuAt, menuButtons, drawFruitMenu } from '../src/games/slice/render/fruitMenu.js';

const layout = { height: 700 };
const middle = layout.height / 2;
const challenge = {
    board: { level: 1, tiles: Array(2), tray: Array(7) },
    theme: 'lantern',
    unlocked: 1,
    restartLevel: 1
};

function labels(state) {
    const text = [];
    const ctx = new Proxy(
        {
            createLinearGradient: () => ({ addColorStop() {} }),
            fillText: (value) => text.push(value)
        },
        { get: (target, key) => target[key] ?? (() => {}) }
    );
    drawFruitMenu(ctx, state, layout);
    return text;
}

test('五字标题全宽可暂停，右侧空白、翻面和连消时不响应标题点击', () => {
    for (const theme of ['orchard', 'jade', 'lantern', 'workshop', 'meadow']) {
        const state = { ...challenge, theme };
        assert.equal(fruitMenuAt(state, layout, 6, 0), 'pause');
        assert.equal(fruitMenuAt(state, layout, 131, 47), 'pause');
        assert.equal(fruitMenuAt(state, layout, 132, 20), null);
        assert.equal(fruitMenuAt(state, layout, 100, 48), null);
        assert.equal(fruitMenuAt({ ...state, turn: {} }, layout, 120, 20), null);
        assert.equal(fruitMenuAt({ ...state, reveal: {} }, layout, 120, 20), null);
        assert.equal(fruitMenuAt(state, layout, 366, 20), 'pause');
    }
});

test('第二关暂停不能选关，第一关暂停按存档解锁进度开放挑战关', () => {
    const state = { ...challenge, screen: 'paused' };
    const buttons = menuButtons(state, layout);
    assert.ok(!buttons.some((item) => item.id === 'levels'));
    assert.equal(buttons.find((item) => item.id === 'restart').text, '从第一关重来');
    assert.equal(fruitMenuAt(state, layout, 195, middle + 116), 'home');

    const first = { ...state, board: { level: 0 }, restartLevel: 0, unlocked: 0 };
    assert.equal(fruitMenuAt(first, layout, 195, middle + 68), 'levels');
    const menu = { ...first, screen: 'levels' };
    assert.equal(fruitMenuAt(menu, layout, 195, middle + 18), null);
    assert.equal(fruitMenuAt({ ...menu, unlocked: 1 }, layout, 195, middle + 18), 1);
});

test('确认重开或回大厅时，连点原按钮不会直接放弃，主按钮保留本局', () => {
    for (const screen of ['confirmRestart', 'confirmHome']) {
        const state = { ...challenge, screen };
        const [cancel, confirm] = menuButtons(state, layout);
        assert.ok(cancel.primary && !confirm.primary);
        assert.equal(fruitMenuAt(state, layout, 195, middle + 20), 'cancelRestart');
        assert.equal(fruitMenuAt(state, layout, 195, middle + 68), screen);
        const original = screen === 'confirmHome' ? 116 : 20;
        for (const dy of [-21, 0, 21]) {
            assert.notEqual(fruitMenuAt(state, layout, 195, middle + original + dy), screen);
        }
        const text = labels(state);
        assert.ok(text.includes('放弃当前挑战？'));
        assert.ok(text.some((s) => s.includes('第一关')));
        assert.ok(text.includes(screen === 'confirmHome' ? '放弃并返回大厅' : '从第一关重来'));
    }
});

test('满槽和超时都计算槽内物件，免费重开、视频复活与失败反馈保留原位置', () => {
    for (const screen of ['lost', 'timeout']) {
        for (const [theme, unit] of [
            ['orchard', '个水果'],
            ['jade', '个玉雕'],
            ['workshop', '个零件'],
            ['lantern', '个年货'],
            ['meadow', '个玩偶']
        ]) {
            const state = { ...challenge, theme, screen };
            const ad = { ...state, canRevive: true, adMessage: '未看完，仍可重试' };
            const summary = '清盘进度 93%  ·  还剩 9 ' + unit + '  ·  只差 3 组';
            const text = labels(state);
            assert.ok(text.includes(summary));
            assert.ok(text.includes('重试第二关'));
            assert.ok(!text.some((s) => s.includes('视频复活')));
            assert.equal(fruitMenuAt(state, layout, 195, middle + 5), 'restart');
            assert.equal(fruitMenuAt(state, layout, 195, middle + 53), 'levels');
            assert.equal(fruitMenuAt(state, layout, 195, middle + 101), 'home');

            const retry = labels(ad);
            assert.ok(retry.includes(summary));
            assert.ok(retry.includes('重试第二关'));
            assert.ok(retry.includes(ad.adMessage));
            assert.equal(fruitMenuAt(ad, layout, 195, middle + 5), 'revive');
            assert.equal(fruitMenuAt(ad, layout, 195, middle + 53), 'restart');
            assert.equal(fruitMenuAt(ad, layout, 195, middle + 149), 'home');
        }
    }
});
