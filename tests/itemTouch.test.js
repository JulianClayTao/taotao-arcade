import test from 'node:test';
import assert from 'node:assert/strict';

import { openSlice } from './utils/sliceHost.js';
import { levels } from '../src/games/slice/config/levels.js';
import { themes } from '../src/games/slice/config/themes.js';
import { createJadeAudio } from '../src/games/slice/utils/jadeAudio.js';

for (const [theme, { name }] of Object.entries(themes)) {
    test(name + '按下有反馈，滑开不收取，第二件触底时同类回弹', async (t) => {
        const events = [];
        const pulses = [];
        const { game, frame, tap, advance } = await openSlice(t, null, {
            openLobby: theme,
            vibrate: (duration) => pulses.push(duration),
            createSound: (path) => ({
                play(rate, volume) {
                    events.push({ path, rate, volume });
                },
                stop() {}
            })
        });
        assert.ok(frame.labels.includes(name));
        tap(195, 530);
        advance(1700);
        const [first, second] = levels[0].opening;
        const item = (id) => frame.items.find((p) => p.tile.id === id);
        const { x, y, size } = item(first);
        events.length = 0;
        pulses.length = 0;
        game.input({ type: 'down', x, y });
        advance(68);
        assert.ok(item(first).size < size);
        assert.ok(item(first).y > y);
        assert.equal(events.length, 1);
        assert.ok(events[0].volume < 0.18);
        game.input({ type: 'move', x: x + 30, y });
        game.input({ type: 'up', x: x + 30, y });
        advance(40);
        assert.equal(item(first).size, size);
        assert.equal(item(first).y, y);
        assert.equal(events.length, 1);
        assert.deepEqual(pulses, []);

        tap(x, y);
        advance(530);
        const slot = item(first);
        tap(item(second).x, item(second).y);
        const land = theme === 'jade' ? 'land.wav' : theme + 'Land.wav';
        const landCount = () => events.filter((event) => event.path === 'assets/' + land).length;
        advance(310);
        assert.equal(landCount(), 1);
        assert.ok(item(second).y < slot.y);
        for (let elapsed = 310; elapsed < 400 && landCount() === 1; elapsed += 10) advance(10);
        assert.equal(landCount(), 2);
        assert.ok(item(first).size > slot.size);
        assert.ok(item(first).y < slot.y);
        advance(130);
        assert.equal(landCount(), 2);
        assert.equal(item(first).y, slot.y);
        assert.equal(item(second).y, slot.y);
        assert.deepEqual(pulses, [5, 9]);
    });

    test(name + '密集点选只压低前一声，间隔拉开恢复原音量', (t) => {
        let now = 0;
        t.mock.method(Date, 'now', () => now);
        const events = [];
        const audio = createJadeAudio(
            (path) => ({
                play(rate, volume) {
                    this.voice = { path, rate, volume, factor: 1 };
                    events.push(this.voice);
                },
                soften(factor) {
                    this.voice.factor = factor;
                },
                stop() {}
            }),
            theme
        );

        for (const time of [0, 90, 510, 950]) {
            now = time;
            audio.play('select', 0, 3);
        }
        const leads = events.filter((event) => event.path === events[0].path);
        assert.equal(leads.length, 4);
        assert.ok(leads[0].factor > 0 && leads[0].factor < 1);
        assert.equal(leads[1].factor, 1);
        assert.ok(leads[1].volume < leads[0].volume);
        assert.equal(new Set(leads.map((e) => e.rate)).size, 3);
        assert.equal(leads[0].volume, leads[3].volume);
        audio.stop();
        now += 20;
        audio.play('select', 0, 3);
        assert.equal(leads[3].factor, 1);
        assert.equal(events.at(-2).volume, leads[0].volume);
    });
}
