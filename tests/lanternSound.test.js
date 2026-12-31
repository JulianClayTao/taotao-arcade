import { readFileSync } from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';

import { assertDecay } from './utils/soundDecay.js';
import { createShatter } from '../src/games/slice/render/shatter.js';
import { createJadeAudio } from '../src/games/slice/utils/jadeAudio.js';

function listen() {
    const events = [];
    const audio = createJadeAudio(
        (path) => ({
            play(rate, volume) {
                events.push({ path, rate, volume });
            },
            stop() {}
        }),
        'lantern'
    );
    return { audio, events };
}

test('灯市连消按动画时间依次触发九种年货各自的声响，停帧不重复', () => {
    const { audio, events } = listen();
    for (const [kind, expected] of [
        [0, ['tapBlossom', 'tapBlossom']],
        [2, ['tapKoi', 'fruitPop']],
        [3, ['tapMoon', 'tapBlossom', 'tapMoon']],
        [4, ['springCrack', 'springCrack']],
        [5, ['tapBamboo', 'tapBamboo', 'tapBlossom']],
        [6, ['springJiaozi']],
        [7, ['lanternLand', 'springGold', 'tapMoon']],
        [9, ['brush', 'tapBlossom']],
        [10, ['lanternSky']]
    ]) {
        for (const name of ['hit', 'slam']) {
            audio.play(name, 2, kind);
            events.length = 0;
            for (let i = 0; i < 12; i++) {
                audio.advance(0.04);
                const count = events.length;
                audio.advance(0);
                assert.equal(events.length, count);
            }
            assert.deepEqual(
                events.map((e) => e.path),
                expected.map((s) => 'assets/' + s + '.wav')
            );
            for (const e of events) assert.ok(e.volume > 0 && e.volume <= 0.55);
        }
    }
});

test('烟花筒轻点只点引线，试放和实战消除才发射，其他年货仍能直接预览', () => {
    const fx = createShatter('lantern');
    const { audio, events } = listen();
    for (const type of ['listen', 'select']) {
        const event = fx.emit(type, 120, 360, 10);
        assert.equal(event.motif, false);
        assert.equal(typeof event.tap, 'function');
        audio.play(type === 'listen' ? 'pop' : 'select', 0, 10);
        audio.advance(1);
        assert.equal(events[0].path, 'assets/springFire.wav');
        assert.ok(!events.some(({ path }) => /lantern(Rocket|Sky)/.test(path)));
        events.length = 0;
    }
    for (const type of ['hit', 'slam']) {
        const event = fx.emit(type, 120, 360, 10);
        assert.ok(event.motif);
        assert.equal(event.tap, undefined);
    }
    assert.ok(fx.emit('listen', 120, 360, 4).motif);
    assert.ok(createShatter('workshop').emit('listen', 120, 360, 10).motif);
});

test('烟花升空后才炸响，停止、切换主题、改试其他年货都会撤销未响的尾声', () => {
    const { audio, events } = listen();
    audio.play('hit', 1, 10);
    assert.equal(events[0].path, 'assets/lanternRocket.wav');
    events.length = 0;
    audio.advance(0.28);
    assert.equal(events.length, 0);
    audio.advance(0.02);
    assert.equal(events[0].path, 'assets/lanternSky.wav');
    for (const cancel of [
        () => audio.stop(),
        () => audio.play('select', 0, 8),
        () => audio.play('hit', 1, 1),
        () => audio.setTheme('orchard')
    ]) {
        audio.play('hit', 1, 10);
        audio.advance(0.12);
        cancel();
        events.length = 0;
        audio.advance(0.5);
        assert.deepEqual(events, []);
    }
});

test('金羊灯的金饰声和锦鲤灯的气泡声独立于消除声，盲选保留原提示', () => {
    const { audio, events } = listen();
    for (const [kind, tap, impact] of [
        [2, 'springKoi', 'springFlute'],
        [5, 'springLamb', 'springHorn']
    ]) {
        audio.play('select', 0, kind);
        assert.equal(events.at(-2).path, 'assets/' + tap + '.wav');
        for (const cue of ['hit', 'slam']) {
            audio.play(cue, 1, kind);
            assert.equal(events.at(-3).path, 'assets/' + impact + '.wav');
        }
    }
    audio.play('lucky');
    assert.equal(events.at(-1).path, 'assets/springHorn.wav');
});

test('春节年货各有独立的点选和消除声，连爆保留主音与自然尾音', () => {
    const { audio, events } = listen();
    for (const [kind, tap, impact] of [
        [1, 'springCitrus', 'springZest'],
        [6, 'springJiaozi', 'springSteam'],
        [8, 'springLionTap', 'springDanceDrum'],
        [11, 'springFu', 'springStamp']
    ]) {
        audio.play('select', 0, kind);
        assert.equal(events.at(-2).path, 'assets/' + tap + '.wav');
        for (const cue of ['hit', 'slam']) {
            audio.play(cue, 2, kind);
            const lead = events.at(-3);
            assert.equal(lead.path, 'assets/' + impact + '.wav');
            assert.ok(lead.volume > events.at(-1).volume);
        }
        assertDecay(events.at(-3).path, 0.1, 0.075);
    }
});

test('灯市的纸、钱、木和鼓各自发声，未揭晓的碰撞音相同', () => {
    const { audio, events } = listen();
    const materials = new Set();
    let hidden;
    for (let kind = 0; kind < 12; kind++) {
        audio.play('select', 0, kind);
        const path = events.at(-1).path;
        materials.add(path);
        audio.play('land', 0, kind);
        assert.equal(events.at(-2).path, path);
        audio.play('hit', 1, kind);
        assert.equal(events.at(-2).path, path);
        audio.stop();
        audio.play('bump', 0.8, kind);
        hidden ??= events.at(-1);
        assert.deepEqual(events.at(-1), hidden);
    }
    assert.equal(materials.size, 4);
    for (let count = 1; count <= 12; count++) {
        audio.play('light', count);
        assert.equal(events.at(-1).path, 'assets/lanternWick.wav');
        if (count > 1) assert.ok(events.at(-1).rate > events.at(-2).rate);
    }
});

test('灯市六招各有轻提示与拨弦，觉醒保持音高，收尾不补敲', () => {
    const { audio, events } = listen();
    const rises = new Set();
    const strikes = new Set();
    for (let form = 0; form < 6; form++) {
        let previous;
        for (let tier = 0; tier < 4; tier++) {
            events.length = 0;
            audio.play('lanternRise', form, tier);
            const start = events.length;
            assert.equal(start, 1);
            if (!tier) rises.add(events.map((e) => e.path).join(','));
            audio.play('lanternStrike', form, tier);
            const impact = events[start];
            assert.equal(events.length, start + 1);
            if (tier < 3) strikes.add(impact.path);
            if (form === 5 && tier === 3) assert.equal(impact.path, 'assets/springBloom.wav');
            if (previous) {
                assert.equal(previous.rate, impact.rate);
                assert.ok(previous.volume < impact.volume);
            }
            previous = impact;
            const end = events.length;
            audio.play('lanternTail', form, tier);
            assert.equal(events.length, end);
            for (const { rate, volume } of events) {
                assert.ok(rate >= 0.5 && rate <= 2);
                assert.ok(volume > 0 && volume <= 1);
            }
        }
    }
    assert.equal(rises.size, 6);
    assert.equal(strikes.size, 6);
    assert.ok(!strikes.has('assets/springJoy.wav'));
});

test('六招和觉醒的命中音在结束前已经衰减，避免乐句突然断开', () => {
    const { audio, events } = listen();
    for (let form = 0; form < 6; form++) audio.play('lanternStrike', form, 0);
    audio.play('lanternStrike', 5, 3);
    assert.equal(events.length, 7);
    for (const { path } of events) assertDecay(path, 0.2, 0.1);
});

test('灯市消除逐次升调，开场和通关不用旧重撞声，最终由喜乐收尾', () => {
    const { audio, events } = listen();
    audio.play('launch');
    audio.play('pour');
    let previous = 0;
    for (const wave of [1, 2, 3, 4]) {
        audio.play(wave === 1 ? 'hit' : 'slam', wave, 9 - wave);
        const event = events.at(-1);
        assert.equal(event.path, 'assets/springFestive.wav');
        assert.ok(event.rate > previous);
        previous = event.rate;
        audio.play('combo', wave);
    }
    for (const name of ['fusion', 'crown', 'finish']) audio.play(name, 2, 5);
    assert.equal(events.at(-1).path, 'assets/springJoy.wav');
    assert.ok(!events.some(({ path }) => /lantern(Hit|Slam)\.wav$/.test(path)));
});

test('同一簇烟花只响一次，紧接技能的烟花让出音量，暂停后可重新触发', (t) => {
    let now = 0;
    t.mock.method(Date, 'now', () => now);
    const { audio, events } = listen();
    audio.play('lanternRise', 3, 2);
    assert.deepEqual(
        events.map((e) => e.path),
        ['assets/wickRun.wav']
    );
    audio.play('rocket', 2);
    const opening = events.length;
    assert.equal(events.filter((e) => e.path === 'assets/lanternRocket.wav').length, 1);
    audio.play('rocket', 2);
    assert.equal(events.length, opening);
    now += 800;
    audio.play('lanternStrike', 3, 2);
    now += 180;
    const before = events.length;
    audio.play('fireworks', 2);
    audio.play('fireworks', 2);
    assert.equal(events.length, before + 1);
    const ducked = events.at(-1);
    audio.stop();
    audio.play('fireworks', 2);
    assert.ok(ducked.volume < events.at(-1).volume);
    assert.equal(events.at(-1).path, 'assets/lanternSky.wav');
    audio.setTheme('jade');
    events.length = 0;
    for (const name of [
        'lanternRise',
        'lanternStrike',
        'lanternTail',
        'light',
        'rocket',
        'fireworks'
    ]) {
        audio.play(name, 1, 2);
    }
    assert.equal(events.length, 0);
});

test('灯市音频资源可读取，暂停和切换主题会停止并释放专用声道', (t) => {
    const clips = [];
    const audio = createJadeAudio((path) => {
        const data = readFileSync(new URL('../src/games/slice/' + path, import.meta.url));
        assert.equal(data.toString('ascii', 8, 12), 'WAVE');
        const clip = { stop: t.mock.fn(), dispose: t.mock.fn() };
        if (path.startsWith('assets/lantern')) clips.push(clip);
        return clip;
    }, 'lantern');
    assert.ok(clips.length > 0);
    audio.stop();
    audio.setTheme('orchard');
    for (const clip of clips) {
        assert.equal(clip.stop.mock.callCount(), 1);
        assert.equal(clip.dispose.mock.callCount(), 1);
    }
});
