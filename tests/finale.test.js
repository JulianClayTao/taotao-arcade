import test from 'node:test';
import assert from 'node:assert/strict';

import { openSlice } from './utils/sliceHost.js';
import { recipe } from '../src/games/slice/utils/fusion.js';

// 固定发牌和朝向后记录能直接点中中心的路线。编号只用于查找本帧的触摸坐标，
// 连消带走的物件不在后续录制步骤中。全程不调整关卡、槽位和计时状态。
const intro = [
    23, 25, 2, 20, 5, 17, 27, 26, 7, 10, 16, 13, 6, 22, 4, 19, 9, 18, 3, 1, 12, 14, 21, 8
];
// 果园组合技会弹开堆顶、退回单件或补对，按结算后的实际落点继续点选。
const challenge = [
    123, 105, 104, 35, 117, 118, 98, 1, 109, 75, 78, 74, 67, 68, 102, 106, 41, 101, 120, 100, 114,
    44, 84, 110, 46, 79, 119, 64, 69, 107, 65, 93, 116, 94, 3, 43, 72, 129, 90, 92, 122, 48, 52, 89,
    87, 32, 95, 66, 62, 26, 60, 29, 20, 55, 91, 31, 13, 22, 86, 49, 73, 9, 76, 112, 16, 128, 5, 12,
    83, 80, 8, 42, 54, 6, 28, 99, 115, 63, 71, 37, 38, 15, 33, 47, 45, 11, 81, 127, 88, 51, 50, 7,
    125, 21, 111, 113, 97, 14, 59, 61, 57, 58, 39, 23, 85, 124, 70, 4, 53, 17, 30, 36, 10, 24, 82,
    18, 56, 19
];

test('逐次触摸打通两关，挑战关出现组合技，通关只结算一次', async (t) => {
    const savePoster = t.mock.fn(() => true);
    const { view, frame, game, tap, advance } = await openSlice(t, savePoster);

    function replay(route) {
        const labels = new Set();
        for (const id of route) {
            const target = frame.items.find((p) => p.tile.id === id);
            assert.ok(target && target.y < 500, '盘中应有物件 ' + id);
            tap(target.x, target.y);

            // 盲选和连爆锁定操作，等待盘中下一个物件可选，普通飞入不用等整段特效。
            for (let elapsed = 0; ; elapsed += 50) {
                assert.ok(elapsed < 9000, '选择后未恢复操作或结算，物件 ' + id);
                advance(50);
                for (const label of frame.labels) labels.add(label);
                const top = frame.items.findLast((p) => p.y < 500);
                if (top && game.hit(top.x, top.y)) break;
                if (frame.saved.fruitStats.wins) break;
            }
        }
        return [...labels];
    }

    tap(195, 530);
    advance(1700);
    replay(intro);
    advance(1400);
    assert.equal(frame.items.length, 129);
    assert.ok(frame.labels.includes('05:00'));

    // 先拿一个物件启动倒计时，再从局内入口试看。返回时不补扣停留时间。
    replay(challenge.slice(0, 1));
    advance(1400);
    assert.ok(frame.labels.includes('04:59'));
    tap(52, 69);
    assert.ok(frame.labels.includes('组合技图谱'));
    tap(95, 246);
    advance(2350);
    assert.ok(frame.labels.some((s) => /组合技\s+\d+/.test(s)));
    advance(4600);
    assert.ok(frame.labels.includes('试招 · 果汁飞溅'));
    tap(104, 641);
    assert.ok(frame.labels.includes('组合技图谱'));
    tap(12, 30);
    assert.ok(frame.labels.includes('04:59'));
    advance(1000);
    assert.ok(frame.labels.includes('04:58'));

    const shown = replay(challenge.slice(1));
    const stats = frame.saved.fruitStats;
    assert.equal(stats.runs.length, 1);
    assert.equal(stats.wins, 1);
    const [run] = stats.runs;
    assert.equal(run.percent, 100);
    assert.equal(run.best, 3);
    assert.equal(run.theme, 'orchard');
    assert.equal(new Set(run.skill?.kinds).size, 3);
    const best = recipe(run.theme, run.skill.kinds);
    assert.equal(run.skill.id, best.id);
    assert.equal(run.skill.name, best.name);
    assert.equal(run.skill.rank, best.rank);

    // 只有触发演出才会显示配方编号，常驻的组合技按钮不能代替这次反馈。
    const code = String(best.id).padStart(3, '0');
    assert.ok(
        shown.some((s) => s.includes('组合技') && s.endsWith(code)),
        code
    );
    assert.ok(shown.includes(best.name), best.name);

    advance(4000);
    for (const title of ['双关通关', best.name, '返回大厅', '再来一局', '保存战绩海报']) {
        assert.ok(frame.labels.includes(title), title);
    }
    assert.equal(savePoster.mock.callCount(), 0);
    tap(195, view.height - 93);
    assert.equal(savePoster.mock.callCount(), 1);
    const [poster, name] = savePoster.mock.calls[0].arguments;
    assert.ok(poster.height > poster.width && poster.width > view.width);
    assert.ok(name.includes(best.name) && name.endsWith('.png'));

    tap(105, view.height - 38);
    assert.ok(frame.labels.includes('开始挑战'));
    assert.equal(frame.saved.fruitStats.wins, 1);
    assert.equal(frame.saved.fruitStats.runs.length, 1);
});

test('图谱预览与重播不计胜场，也不能保存通关海报', async (t) => {
    const savePoster = t.mock.fn(() => true);
    const { view, frame, tap, advance } = await openSlice(t, savePoster);
    tap(195, 583);
    assert.ok(frame.labels.includes('组合技图谱'));
    tap(195, 570);
    advance(3750);
    assert.ok(frame.labels.includes('通关演出预览'));
    assert.ok(!frame.labels.includes('保存战绩海报'));
    tap(280, view.height - 38);
    advance(3750);
    assert.ok(frame.labels.includes('预览不计入战绩'));
    tap(105, view.height - 38);
    assert.ok(frame.labels.includes('组合技图谱'));
    tap(12, 30);
    tap(195, 530);
    advance(1700);
    assert.equal(frame.saved.fruitStats.wins, 0);
    assert.deepEqual(frame.saved.fruitStats.runs, []);
    assert.equal(savePoster.mock.callCount(), 0);
});
