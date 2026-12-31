import test from 'node:test';
import assert from 'node:assert/strict';

import { charge, recipe, newFusion, recipeById } from '../src/games/slice/utils/fusion.js';
import { skills } from '../src/games/slice/config/skills.js';
import { themes } from '../src/games/slice/config/themes.js';
import { sampleSkill } from '../src/games/slice/render/skillBook.js';

for (const [theme, { name, items }] of Object.entries(themes)) {
    test(name + '的配方编号唯一，顺序不限，图谱里的每种演出都能实战触发', () => {
        const ids = new Set();
        const counts = [0, 0, 0];
        for (let c = 2; c < items.length; c++) {
            for (let b = 1; b < c; b++) {
                for (let a = 0; a < b; a++) {
                    const skill = recipe(theme, [a, b, c]);
                    assert.deepEqual(recipeById(theme, skill.id), skill);
                    assert.deepEqual(recipe(theme, [b, c, a]), skill);
                    assert.deepEqual(recipe(theme, [c, b, a]), skill);
                    assert.ok(skill.id > 0 && skill.id <= 220);
                    ids.add(skill.id);
                    counts[skill.rank]++;
                }
            }
        }
        assert.equal(ids.size, 220);
        assert.deepEqual(counts, [192, 27, 1]);
        const { names, legend } = skills[theme];
        assert.equal(names.length, 6);
        for (const [form, title] of names.entries()) {
            const sample = sampleSkill(theme, form);
            assert.equal(sample.form, form);
            assert.equal(sample.name, title);
            const result = sample.kinds.reduce(
                (state, kind) => charge(state, theme, kind),
                newFusion()
            );
            assert.deepEqual(result.last, sample);
        }
        assert.deepEqual(sampleSkill(theme, 5), recipe(theme, legend));
    });
}

test('重复消除不会多占格，集齐三种后重新累计，并保留撤回快照与最高稀有度', () => {
    const first = charge(newFusion(), 'jade', 5);
    assert.equal(charge(first, 'jade', 5), first);
    const before = charge(first, 'jade', 0);
    const legend = charge(before, 'jade', 2);
    assert.deepEqual(before.pending, [5, 0]);
    assert.equal(before.count, 0);
    assert.equal(before.best, null);
    assert.deepEqual(legend.pending, []);
    assert.equal(legend.count, 1);
    assert.equal(legend.best.rank, 2);
    const next = [1, 3, 4].reduce((state, kind) => charge(state, 'jade', kind), legend);
    assert.equal(next.count, 2);
    assert.equal(next.last.rank, 0);
    assert.deepEqual(next.best, legend.last);
    assert.equal(charge(before, 'jade', 4).last.rank, 1);
});
