import test from 'node:test';
import assert from 'node:assert/strict';

import { createJadeAudio } from '../src/games/slice/utils/jadeAudio.js';
import { itemSounds } from '../src/games/slice/config/itemSound.js';

function listen(theme) {
    const events = [];
    const audio = createJadeAudio(
        (path) => ({
            play(rate, volume) {
                events.push({ path, rate, volume });
            },
            stop() {}
        }),
        theme
    );
    return { events, audio };
}

test('玉雕和零件分别使用自己的碰撞与落地音色，三连的冲击更重、接力更亮', () => {
    for (const theme of ['jade', 'workshop']) {
        const { audio, events } = listen(theme);
        const metal = theme === 'workshop';
        const land = metal ? 'assets/workshopLand.wav' : 'assets/land.wav';
        const slam = metal ? 'assets/workshopSlam.wav' : 'assets/slam.wav';

        function layered(name, value) {
            const before = events.length;
            audio.play(name, value, 0);
            assert.equal(events.length - before, 2, name);
            return events.at(-1);
        }

        layered('pop');
        layered('launch');
        assert.equal(layered('pour').path, land);
        const first = layered('hit', 1);
        const second = layered('slam', 2);
        const lift = layered('combo', 2);
        const third = layered('slam', 3);
        const finish = layered('combo', 3);
        assert.equal(third.path, slam);
        assert.ok(first.volume < second.volume && second.volume < third.volume);
        assert.ok(second.rate > third.rate);
        assert.ok(lift.rate < finish.rate);
        assert.ok(events.every(({ volume, rate }) => volume > 0 && volume <= 1 && rate > 0));
    }
});

test('玉雕和零件飞散时碰撞限频，翻面前听不出包裹的物件类型', (t) => {
    let now = 1000;
    t.mock.method(Date, 'now', () => now);
    for (const theme of ['jade', 'workshop']) {
        const { audio, events } = listen(theme);
        audio.play('bump', 1);
        audio.play('bump', 1);
        assert.equal(events.length, 1);
        for (let kind = 0; kind < 12; kind++) {
            audio.stop();
            audio.play('bump', 1, kind);
            assert.deepEqual(events.at(-1), events[0]);
        }
        audio.play('hit', 1, 1);
        const count = events.length;
        now += 50;
        audio.play('bump', 1);
        assert.equal(events.length, count);
        now += 100;
        audio.play('bump', 1);
        assert.equal(events.length, count + 1);
        assert.ok(events.at(-1).volume < events[0].volume);
    }
});

test('玉境六种组合技分三段发声，撞击随稀有度加重，紧接着的弹跳留白', (t) => {
    t.mock.method(Date, 'now', () => 1000);
    const { audio, events } = listen('jade');
    const sources = ['Tide', 'Gale', 'Frost', 'Thunder', 'Blossom', 'Roar'];

    for (const [form, source] of sources.entries()) {
        let previous;
        for (const rank of [0, 1, 2, 3]) {
            events.length = 0;
            audio.play('jadeRise', form, rank);
            const rise = events.length;
            assert.ok(rise > 0);
            audio.play('jadeStrike', form, rank);
            const impact = events[rise];
            assert.ok(impact);
            if (previous) {
                assert.ok(impact.rate < previous.rate);
                assert.ok(impact.volume > previous.volume);
            }
            previous = impact;
            const end = events.length;
            audio.play('bump', 1);
            assert.equal(events.length, end);
            audio.play('jadeTail', form, rank);
            assert.ok(events.length > end);
            assert.ok(events.some((event) => event.path === 'assets/jade' + source + '.wav'));
            for (const { volume, rate } of events) {
                assert.ok(volume > 0 && volume <= 1);
                assert.ok(rate >= 0.5 && rate <= 2);
            }
        }
    }
});

test('二段觉醒的龙吟跟随更短的俯冲时长变调，主撞击仍由动画触发', () => {
    const { events, audio } = listen('jade');
    for (const tier of [2, 3]) audio.play('jadeRise', 5, tier);
    const roars = events.filter(({ path }) => path === 'assets/jadeRoar.wav');
    assert.equal(roars.length, 2);
    assert.ok(roars[1].rate > roars[0].rate);
    assert.ok(!events.some(({ path }) => path === 'assets/jadeThunder.wav'));
});

test('玉境专属声道在试玩和实战中复用，暂停会停止，换主题后释放', (t) => {
    const clips = [];
    const audio = createJadeAudio((path) => {
        const clip = { path, stop: t.mock.fn(), dispose: t.mock.fn(), play: t.mock.fn() };
        if (path.startsWith('assets/jade')) clips.push(clip);
        return clip;
    }, 'orchard');
    assert.equal(clips.length, 0);
    audio.setTheme('jade');
    for (let i = 0; i < 2; i++) {
        for (let form = 0; form < 6; form++) {
            audio.play('jadeRise', form, 2);
            audio.play('jadeStrike', form, 2);
            audio.play('jadeTail', form, 2);
        }
    }
    // 物件回声可复用同一个音频文件。核对全部分配，再单独检查六条技能声道。
    const expected = [];
    for (const [name, cue] of Object.entries(itemSounds.jade.cues)) {
        const source = cue.source || name;
        if (!source.startsWith('jade')) continue;
        for (let i = 0; i < (cue.voices ?? 1); i++) expected.push('assets/' + source + '.wav');
    }
    assert.deepEqual(clips.map((clip) => clip.path).sort(), expected.sort());
    const skills = clips.filter((clip) => clip.play.mock.callCount() > 0);
    assert.equal(skills.length, 6);
    assert.equal(new Set(skills.map((clip) => clip.path)).size, 6);
    for (const clip of skills) assert.ok(clip.play.mock.callCount() >= 2);
    audio.stop();
    audio.setTheme('workshop');
    for (const clip of clips) {
        assert.equal(clip.stop.mock.callCount(), 1);
        assert.equal(clip.dispose.mock.callCount(), 1);
    }
    for (const theme of ['orchard', 'workshop']) {
        const { audio: other, events } = listen(theme);
        for (const cue of ['jadeRise', 'jadeStrike', 'jadeTail']) other.play(cue, 1, 2);
        assert.equal(events.length, 0);
    }
});
