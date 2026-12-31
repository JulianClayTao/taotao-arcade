import test from 'node:test';
import assert from 'node:assert/strict';

import { openSlice } from './utils/sliceHost.js';
import { assertDecay } from './utils/soundDecay.js';
import { resolve, previewBlast } from '../src/games/slice/utils/board.js';
import { charge, newFusion, recipeById } from '../src/games/slice/utils/fusion.js';
import { skills } from '../src/games/slice/config/skills.js';
import { themes } from '../src/games/slice/config/themes.js';
import { readRecords } from '../src/games/slice/utils/records.js';
import { createJadeAudio } from '../src/games/slice/utils/jadeAudio.js';
import { sampleSkill } from '../src/games/slice/render/skillBook.js';
import { castBeats } from '../src/games/slice/config/castTiming.js';

const required = {
    workshop: { 0: 0, 2: 10, 3: 5, 4: 2 },
    jade: { 1: 8, 2: 5, 3: 1 },
    lantern: { 1: 2, 2: 7, 3: 4, 4: 3 },
    meadow: { 1: 9, 2: 8, 3: 0, 4: 10 }
};

for (const [theme, config] of Object.entries(skills)) {
    const { name, items } = themes[theme];
    const secret = sampleSkill(theme, 'secret');

    test(name + '材料与技能、隐藏配方和旧收藏编号一致', () => {
        const entries = [];
        const hidden = [];
        const audio = createJadeAudio(
            (path) => ({
                play(rate, gain) {
                    assert.ok(rate > 0 && gain > 0 && gain <= 1, path);
                }
            }),
            theme
        );
        for (let id = 1; id <= 220; id++) {
            const skill = recipeById(theme, id);
            const needed = required[theme]?.[skill.form];
            if (needed !== undefined) assert.ok(skill.kinds.includes(needed), skill.name);
            if (skill.secret) hidden.push(skill);
            if (skill.name === '白鹿回春') assert.ok(skill.kinds.includes(9));
            if (skill.name === '活塞探照') assert.ok(skill.kinds.includes(1));
            const beats = castBeats(theme, { skill, targets: [1, 2, 3, 4, 5] }, false);
            for (const beat of beats) assert.ok(audio.play('castBeat', beat), String(beat));
            entries.push({ id, form: skill.form });
        }
        assert.deepEqual(hidden, [secret]);
        const old = entries.map(({ id }) => ({ id, form: (id + 2) % 6 }));
        assert.deepEqual(readRecords({ recipes: { [theme]: old } }).recipes[theme], entries);
    });

    test(name + '隐藏技按实际顺序演出，预览和落地命中同一批目标', () => {
        const [a, b, kind] = secret.kinds;
        const fusion = charge(charge(newFusion(theme), theme, b), theme, a);
        const center = { id: 1, kind, x: 0, y: 0, z: 0, hidden: 0 };
        const tiles = [
            center,
            ...[
                [-1, 0],
                [1, 0],
                [0, -1],
                [0, 1],
                [0, 2],
                [1, 1]
            ].map(([x, y], i) => ({ ...center, x, y, id: i + 2, hidden: 2, kind: 5 }))
        ];
        const tray = [kind, kind, 0, 1, 8, 8].map((held, i) => ({
            ...center,
            kind: held,
            id: 20 + i
        }));
        const board = { level: 1, blastSeed: 51, tiles, tray };
        const { power } = previewBlast(board, center, fusion);
        const [step] = resolve(board, center, fusion).steps;
        assert.deepEqual(power.skill, secret);
        assert.deepEqual(power.materials, [b, a, kind]);
        assert.deepEqual(step.power.targets, power.targets);
        assert.deepEqual(step.power.returning, power.returning);
        const beats = castBeats(theme, power, false);
        assert.deepEqual(
            beats
                .filter(([, k]) => typeof k === 'number')
                .slice(0, 3)
                .map(([, k]) => k),
            power.materials
        );
        if (theme === 'workshop') {
            assert.deepEqual(power.returning, [22, 23]);
            assert.deepEqual(
                step.board.tray.map((t) => t.kind),
                [8, 8]
            );
        } else if (theme === 'orchard') {
            assert.equal(power.targets.length, 4);
        } else {
            assert.equal(power.targets.length, 5);
            for (const id of power.targets)
                assert.equal(step.board.tiles.find((t) => t.id === id).hidden, 0);
        }
    });

    test(name + '图谱能单独试放隐藏技，退出后收藏与进度不变', async (t) => {
        const { tap, advance, frame } = await openSlice(t, null, { openLobby: theme });
        const saved = structuredClone(frame.saved);
        tap(151, 635);
        assert.ok(frame.labels.includes('隐藏试招  ›'));
        tap(102, 573);
        assert.ok(frame.labels.includes('试招 · ' + secret.name));
        const materials = secret.kinds.map((k) => items[k]).join(' + ');
        assert.ok(frame.labels.includes(materials + ' · ' + config.secret.bonus));
        advance(2350);
        assert.ok(frame.labels.includes('秘技 · ' + secret.name));
        advance(3200);
        tap(366, 20);
        assert.ok(frame.labels.includes('隐藏试招  ›'));
        assert.deepEqual(frame.saved, saved);
    });
}

test('新增的十种组合拟音均能自然收尾', () => {
    const clips = [
        'peelBurst',
        'juiceSwirl',
        'iceChips',
        'wingWind',
        'reedSnap',
        'boltSnap',
        'magPull',
        'gearBrake',
        'wickRun',
        'silkLift'
    ];
    for (const clip of clips) assertDecay('assets/' + clip + '.wav', 0.18, 0.075);
});
