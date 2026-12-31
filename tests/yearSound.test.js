import test from 'node:test';
import assert from 'node:assert/strict';

import { themes } from '../src/games/slice/config/themes.js';
import { createJadeAudio } from '../src/games/slice/utils/jadeAudio.js';
import { knockYear, yearSound } from '../src/games/slice/utils/yearSound.js';

function listen(theme) {
    let at;
    const events = [];
    const audio = createJadeAudio(
        (path) => ({
            play(rate, volume) {
                assert.ok(rate >= 0.5 && rate <= 2, path);
                assert.ok(volume > 0 && volume <= 1, path);
                events.push({ at, path, rate, volume });
            }
        }),
        theme
    );

    function play(name, beat) {
        at = beat[0];
        const before = events.length;
        audio.play(name, beat);
        assert.equal(events.length, before + 1, theme + ' 应能播放 ' + beat[1]);
    }

    return { events, play };
}

test('两个咔用本主题材质逐次升调，五种演出各有独立的声响组合', () => {
    const knocks = new Set();
    const shows = new Set();
    for (const theme of Object.keys(themes)) {
        const { play, events } = listen(theme);
        knockYear(play, theme, 1);
        const [first] = events.splice(0);
        knockYear(play, theme, 2);
        const [second] = events.splice(0);
        assert.equal(first.path, second.path);
        assert.ok(second.rate > first.rate);
        knocks.add(first.path);

        yearSound(play, theme, false, -1, 8);
        shows.add(JSON.stringify(events.map((event) => event.path)));
        for (const at of [0, 1.55, 2.45, 3.15, 4.05, 5.18, 6.25]) {
            assert.ok(events.some((event) => event.at === at));
        }
    }
    assert.equal(knocks.size, 5);
    assert.equal(shows.size, 5);
});

test('零点三次报时和主爆随演出时钟前进，跨帧、暂停或结束不重复触发', () => {
    for (const theme of Object.keys(themes)) {
        const reference = listen(theme);
        yearSound(reference.play, theme, true, -1, 8);
        const { play, events } = listen(theme);
        let last = -1;
        for (const to of [0, 0, 1.8, 2.18, 2.18, 3.46, 4.44, 5.18, 5.18, 7, 8, 9]) {
            yearSound(play, theme, true, last, to);
            last = to;
        }
        assert.deepEqual(events, reference.events);
        const knocks = events.filter((event) => event.path === 'assets/bodyKnock.wav');
        assert.deepEqual(
            knocks.map((event) => event.at),
            [0, 2.18, 3.18, 4.18, 5.18]
        );
    }
});
