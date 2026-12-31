import test from 'node:test';
import assert from 'node:assert/strict';

import { assertDecay } from './utils/soundDecay.js';
import { themes } from '../src/games/slice/config/themes.js';
import { createJadeAudio } from '../src/games/slice/utils/jadeAudio.js';

function listen(theme) {
    let created = 0;
    const events = [];
    const audio = createJadeAudio((path) => {
        created++;
        return {
            play(rate, volume) {
                assert.ok(rate >= 0.5 && rate <= 2, path);
                assert.ok(volume > 0 && volume <= 1, path);
                events.push({ path, rate, volume });
            },
            stop() {}
        };
    }, theme);
    const voices = created;
    return {
        play(name, index, kind) {
            events.length = 0;
            audio.play(name, index, kind);
            assert.equal(created, voices, '播放时应复用声道');
            return events.slice();
        },
        advance(dt) {
            events.length = 0;
            audio.advance(dt);
            assert.equal(created, voices);
            return events.slice();
        },
        stop: audio.stop
    };
}

test('果园、工坊、玉境和森林的消除动作分别有独立续声，暂停、换物件或退出不补响', () => {
    const signatures = new Set();
    for (const theme of ['orchard', 'workshop', 'jade', 'meadow']) {
        const { play, advance, stop } = listen(theme);
        for (const kind of themes[theme].items.keys()) {
            play('hit', 1, kind);
            assert.deepEqual(advance(0), []);
            const timeline = [];
            for (let frame = 1; frame <= 14; frame++) {
                for (const { path } of advance(0.04)) timeline.push([frame, path]);
            }
            assert.ok(timeline.length > 0, themes[theme].items[kind]);
            signatures.add(JSON.stringify(timeline));
            assert.deepEqual(advance(1), []);

            const expected = timeline.map(([, path]) => path);
            if (theme === 'meadow') expected.push(play('pop', 0, kind)[0].path);
            play('slam', 2, kind);
            assert.deepEqual(
                advance(0.56).map(({ path }) => path),
                expected
            );
            play('hit', 1, kind);
            play('select', 0, (kind + 1) % 12);
            assert.deepEqual(advance(1), []);
            play('hit', 1, kind);
            stop();
            assert.deepEqual(advance(1), []);
        }
    }
    assert.equal(signatures.size, 48);
});

// 抛开音量、调速和播放次序，仍需能从音源组合辨认同主题的各个物件。
for (const [theme, { name, items }] of Object.entries(themes)) {
    test(name + '的图鉴与实战共用物件拟音，间隔点选逐次升调并自然收尾', (t) => {
        let now = 0;
        t.mock.method(Date, 'now', () => now);
        const { play } = listen(theme);
        const leads = new Set();
        for (const kind of items.keys()) {
            const [preview] = play('pop', 0, kind);
            const prefix = theme === 'lantern' ? 'assets/spring' : 'assets/tap';
            assert.ok(preview.path.startsWith(prefix));
            leads.add(preview.path);
            assertDecay(preview.path, 0.1, 0.075);

            let previous = 0;
            for (const held of [0, 1, 2]) {
                now += 750;
                const [lead, touch] = play('select', held, kind);
                assert.equal(lead.path, preview.path);
                assert.ok(lead.rate > previous);
                assert.ok(lead.volume > touch.volume);
                previous = lead.rate;
            }
            for (const reply of play('land', 0, kind)) {
                assert.notEqual(reply.path, preview.path);
                assert.ok(reply.volume < preview.volume);
            }
        }
        assert.equal(leads.size, items.length);
    });

    test(name + '快速点选三件时，入槽和技能均不抢占点选播放器', () => {
        const players = [];
        const audio = createJadeAudio(
            () => ({
                play() {
                    players.push(this);
                }
            }),
            theme
        );
        for (const kind of items.keys()) {
            players.length = 0;
            for (const held of [0, 1, 2]) audio.play('select', held, kind);
            const selected = new Set(players);
            assert.equal(selected.size, 6);
            const start = players.length;
            audio.play('land', 0, kind);
            audio.play('bump', 1);
            if (theme !== 'lantern') audio.play('hit', 1, kind);
            audio.play(theme + 'Rise', kind % 6, 0);
            audio.play(theme + 'Strike', kind % 6, 0);
            assert.ok(players.length > start);
            for (const player of players.slice(start)) assert.ok(!selected.has(player));
        }
    });

    test(name + '的物件从点选到消除各有不同音色，盲选和弹跳不泄露内容', () => {
        const { play, stop } = listen(theme);
        for (const cue of ['select', 'pop', 'land', 'hit', 'slam']) {
            const sounds = new Set();
            for (const kind of items.keys()) {
                const sources = play(cue, 0, kind).map((event) => event.path);
                assert.ok(new Set(sources).size >= 2, items[kind]);
                sounds.add(sources.sort().join(','));
            }
            assert.equal(sounds.size, items.length, cue);
        }
        for (const cue of ['blind', 'bump']) {
            stop();
            const neutral = play(cue, 1);
            assert.ok(neutral.length > 0);
            for (const kind of items.keys()) {
                stop();
                assert.deepEqual(play(cue, 1, kind), neutral);
            }
        }
    });
}

test('蓝莓两次落地、拨杆卡位、发条上劲和叶轮起转各自跟随动作，跨帧不漏响', () => {
    const cases = [
        [
            'orchard',
            9,
            [
                [190, 'tapBlueberry'],
                [340, 'tapBlueberry']
            ]
        ],
        ['workshop', 6, [[180, 'toolLatch']]],
        [
            'workshop',
            8,
            [
                [92, 'toolKeys'],
                [213, 'toolKeys'],
                [278, 'keyRelease']
            ]
        ],
        ['workshop', 11, [[63, 'fanSpin']]]
    ];
    for (const [theme, kind, hits] of cases) {
        const { play, advance } = listen(theme);
        play('hit', 1, kind);
        let elapsed = 0;
        const sounds = [];
        for (const [ms, clip] of hits) {
            assert.deepEqual(advance((ms - elapsed - 1) / 1000), []);
            const events = advance(0.002);
            assert.deepEqual(
                events.map((event) => event.path),
                ['assets/' + clip + '.wav']
            );
            sounds.push(...events);
            elapsed = ms + 1;
        }
        assert.deepEqual(advance(1), []);
        if (theme === 'orchard') assert.ok(sounds[1].volume < sounds[0].volume);
        play('slam', 3, kind);
        assert.deepEqual(advance(0.56), sounds);
    }
});

test('果园和工坊新加入的碎裂、转动、排气和接通声均有自然衰减', () => {
    for (const clip of [
        'bananaSlice',
        'fruitShell',
        'kiwiSeeds',
        'toolLatch',
        'winding',
        'keyRelease',
        'boilerSteam',
        'fanSpin',
        'coilArc'
    ])
        assertDecay('assets/' + clip + '.wav', 0.1, 0.075);
});

test('祥云轻触和入槽压低硬碰声，消除只续一层自然收尾的风声', () => {
    const cloud = themes.jade.items.indexOf('祥云');
    const bamboo = themes.jade.items.indexOf('竹子');
    const { play, advance, stop } = listen('jade');
    for (const cue of ['press', 'select', 'land', 'hit', 'slam']) {
        stop();
        const normal = play(cue, 0, bamboo).at(-1);
        stop();
        const soft = play(cue, 0, cloud).at(-1);
        assert.equal(soft.path, normal.path);
        assert.ok(soft.volume < normal.volume * 0.3, cue);
    }
    const [air] = advance(0.1);
    assert.equal(air.path, 'assets/cloudAir.wav');
    assertDecay(air.path, 0.1, 0.075);
    assert.deepEqual(advance(0.6), []);
});

test('金羊灯快速三连仍有完整的敲击反馈，第二、三下不会变成微弱的轻触', (t) => {
    let now = 0;
    t.mock.method(Date, 'now', () => now);
    const { play } = listen('lantern');
    const [first, body] = play('select', 0, 5);
    assert.equal(body.path, 'assets/lanternSelect.wav');
    let rate = first.rate;
    for (const held of [1, 2]) {
        now += 140;
        const [lead] = play('select', held, 5);
        assert.equal(lead.path, first.path);
        assert.ok(lead.volume >= first.volume * 0.85);
        assert.ok(lead.rate > rate);
        rate = lead.rate;
    }
});

for (const theme of ['orchard', 'workshop', 'meadow']) {
    test(themes[theme].name + '的六组技能按动画起势、命中、收尾，仅响应本主题', () => {
        const { play } = listen(theme);
        const impacts = new Set();
        for (let form = 0; form < 6; form++) {
            let previous;
            for (const tier of [0, 1, 2, 3]) {
                assert.ok(play(theme + 'Rise', form, tier).length);
                const strike = play(theme + 'Strike', form, tier);
                impacts.add(strike[0].path);
                if (previous) {
                    assert.ok(previous.rate > strike[0].rate);
                    assert.ok(previous.volume < strike[0].volume);
                }
                previous = strike[0];
                assert.ok(play(theme + 'Tail', form, tier).length);
            }
        }
        assert.equal(impacts.size, 6);
        for (const other of Object.keys(themes)) {
            if (theme === other) continue;
            for (const phase of ['Rise', 'Strike', 'Tail']) {
                assert.deepEqual(play(other + phase, 0, 2), []);
            }
        }
    });
}

test('森林按下和盲选只响材质，三消不重复叫，自动连消轻声回应', () => {
    const clips = new Set();
    createJadeAudio((path) => clips.add(path), 'meadow');
    for (const path of clips) {
        if (path.startsWith('assets/meadow')) assertDecay(path, 0.1, 0.075);
    }
    const { play, advance, stop } = listen('meadow');
    const calls = {
        猫猫: 'tapKitten',
        狗狗: 'tapPuppy',
        熊猫: 'tapPanda',
        牛牛: 'tapCalf',
        老虎: 'tapCub',
        狐狸: 'tapFox',
        白兔: 'tapBunny',
        小黄鸭: 'tapDuck',
        企鹅: 'tapPenguin',
        松鼠: 'tapSquirrel',
        小象: 'tapElephant',
        猫头鹰: 'tapOwl'
    };
    for (const kind of themes.meadow.items.keys()) {
        stop();
        for (const cue of ['press', 'blind', 'bump', 'flip']) {
            const tags = play(cue, 1, kind);
            assert.ok(tags.length > 0);
            assert.ok(tags.every(({ path }) => path.startsWith('assets/meadow')));
        }
        const name = themes.meadow.items[kind];
        const [voice, contact] = play('select', 0, kind);
        assert.equal(voice.path, 'assets/' + calls[name] + '.wav', name);
        assert.ok(contact.volume < voice.volume * 0.1);
        const [second] = play('select', 1, kind);
        const [third] = play('select', 2, kind);
        assert.ok(third.rate / second.rate > second.rate / voice.rate);

        const impact = play('hit', 1, kind);
        assert.deepEqual(advance(0.05), []);
        const echoes = advance(0.12);
        assert.equal(echoes.length, 1);
        assert.ok([...impact, ...echoes].every(({ path }) => path.startsWith('assets/meadow')));
        const chain = play('slam', 2, kind);
        const onset = [...chain, ...advance(0.17)];
        assert.ok(onset.every(({ path }) => path.startsWith('assets/meadow')));
        const [reply] = advance(0.02);
        assert.equal(reply.path, voice.path);
        assert.ok(reply.volume < voice.volume);
        assert.deepEqual(advance(1), []);

        play('slam', 2, kind);
        advance(0.17);
        play('select', 0, (kind + 1) % themes.meadow.items.length);
        assert.deepEqual(advance(1), []);
    }
});
