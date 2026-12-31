import test from 'node:test';
import assert from 'node:assert/strict';

import { openSlice } from './utils/sliceHost.js';
import { mergeAt, willowAt, starHoldMs, yearThemes } from '../src/games/slice/utils/newYear.js';
import { createJadeAudio } from '../src/games/slice/utils/jadeAudio.js';
import { friendSound } from '../src/games/slice/utils/yearSound.js';
import { yearAt } from '../src/games/slice/render/yearPanel.js';
import { starY } from '../src/games/slice/render/friendShow.js';

function press(game, type, x = 195) {
    game.input({ type, x, y: starY(693) });
}

test('金星仅出现在散场后，短屏和长屏都避开纪念章、关闭及海报', () => {
    for (const h of [670, 693, 888]) {
        const show = { age: 7.98, preview: 'theme' };
        const star = () => yearAt(show, h, 195, starY(h));
        assert.equal(star(), undefined);
        show.age = 8.1;
        assert.equal(star(), 'star');
        assert.equal(yearAt(show, h, 195, h * 0.665), 'workshop');
        assert.equal(yearAt(show, h, 357, 35), 'home');
        show.invite = true;
        assert.equal(star(), undefined);
        show.invite = false;
        show.poster = true;
        assert.equal(star(), 'back');
        show.poster = false;
        show.finale = 0;
        assert.equal(star(), undefined);
        assert.equal(yearAt(show, h, 195, h * 0.665), undefined);
        assert.equal(yearAt(show, h, 357, 35), 'back');
    }
});

test('按住未满两秒、滑出再移回、取消、切后台和调整尺寸均不触发', async (t) => {
    const { game, frame, advance, view } = await openSlice(t, null, { yearPreview: 'friends' });
    for (const end of ['short', 'move', 'cancel', 'suspend', 'resize']) {
        press(game, 'down');
        advance(starHoldMs - 1);
        if (end === 'move') {
            press(game, 'move', 145);
            press(game, 'move');
        }
        if (end === 'cancel') press(game, 'cancel');
        if (end === 'suspend') game.suspend();
        if (end === 'resize') game.resize(view);
        if (end !== 'short') advance(100);
        press(game, 'up');
        advance(800);
        assert.ok(frame.labels.includes('按住金星两秒，亮起后松手'), end);
        assert.equal(frame.saved, null);
    }
});

test('大厅暗号进入后松手才触发，回看不会重复解锁，也不穿透原来的奖励按钮', async (t) => {
    const vibrations = [];
    const { game, frame, advance, tap } = await openSlice(t, null, {
        vibrate: (ms) => vibrations.push(ms)
    });
    tap(130, 88);
    tap(163, 88);
    tap(261, 88);
    advance(8900);
    const before = structuredClone(frame.saved);
    assert.deepEqual(before.newYear2027, { badges: ['orchard'], witness: false });
    assert.ok(!frame.labels.includes('按住金星两秒，亮起后松手'));
    vibrations.length = 0;
    press(game, 'down');
    advance(starHoldMs + 300);
    assert.ok(frame.labels.includes('松手，点亮夜空'));
    assert.deepEqual(vibrations, [18]);
    press(game, 'up');
    advance(1400);
    assert.ok(frame.labels.includes('还有一朵烟花，专门留给你。'));
    assert.equal(game.hit(280, 615), false);
    assert.equal(game.clubButton, null);
    advance(13800);
    assert.ok(frame.labels.includes('也有时间去做自己喜欢的事。'));
    assert.ok(frame.labels.includes('2027，新年快乐！'));
    assert.ok(!frame.labels.some((text) => text.includes('老朋友')));
    assert.deepEqual(vibrations, [18, 12, 33]);
    tap(279, 631);
    advance(1300);
    assert.ok(frame.labels.includes('散 场 以 后'));
    tap(357, 35);
    assert.ok(frame.labels.includes('金橘报喜'));
    assert.deepEqual(frame.saved, before);
    tap(357, 35);
    assert.ok(game.clubButton);
});

test('五种主题的星光汇合和金柳声与画面同步，祝福文字出现时不再加音效', () => {
    for (const theme of yearThemes) {
        const loaded = [];
        const events = [];
        const sound = createJadeAudio((path) => {
            loaded.push(path);
            return { play: () => events.push(path) };
        }, theme);
        assert.ok(!loaded.some((path) => path.endsWith('.mp3')));
        let previous = -1;
        for (const t of [0, 2.5, mergeAt, mergeAt, 5.4, willowAt, willowAt, 8, 16, 16]) {
            const count = events.length;
            friendSound(sound.play, previous, t);
            if (t === 0) assert.ok(loaded.includes('assets/willow.mp3'));
            if (t === mergeAt) assert.equal(events.at(-1), 'assets/pileRush.wav');
            if (t === previous || t === 16) assert.equal(events.length, count);
            previous = t;
        }
        assert.deepEqual(
            events.filter((path) => path.endsWith('.mp3')),
            ['assets/comet.mp3', 'assets/comet.mp3', 'assets/willow.mp3', 'assets/willow.mp3']
        );
    }
});

test('零点特别场可进入，尊重玩家静音，返回后保留跨年称号', async (t) => {
    const calls = [];
    const { game, frame, advance, tap } = await openSlice(t, null, {
        saved: { muted: true },
        createSound: (path) => ({ play: () => calls.push(path), stop() {} })
    });
    const clock = Date.now;
    const zero = new Date(2027, 0, 1).getTime();
    t.mock.method(Date, 'now', () => zero + clock());
    advance(9000);
    assert.equal(frame.saved.newYear2027.witness, true);
    press(game, 'down');
    advance(starHoldMs);
    press(game, 'up');
    advance(15300);
    assert.ok(frame.labels.includes('2027，新年快乐！'));
    tap(111, 631);
    assert.ok(frame.labels.includes('五境同辉'));
    assert.deepEqual(frame.saved.newYear2027, { badges: [], witness: true });
    assert.deepEqual(calls, []);
});
