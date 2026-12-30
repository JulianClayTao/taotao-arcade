import test from 'node:test';
import assert from 'node:assert/strict';

import {
    draft,
    field,
    maxBalls,
    nextWave,
    waveCount,
    createRound
} from '../src/games/market/utils/board.js';
import {
    aim,
    step,
    guide,
    meter,
    serve,
    steer,
    stepMs,
    drumWidth
} from '../src/games/market/utils/rules.js';
import { levels, skills } from '../src/games/market/config/levels.js';

const drumLine = field.drum - field.radius;

function tick(round, count = 1) {
    for (let i = 0; i < count; i++) {
        step(round);
        round.events.length = 0;
    }
}

// 只用发射和移鼓两种真实输入。优先救最靠下的球，借偏心反弹朝金钟打。
function play(round) {
    for (let ms = 0; ms < 90000; ms += stepMs) {
        if (round.phase === 'ready') serve(round);
        if (round.phase !== 'live') break;
        let next;
        for (const ball of round.balls) {
            if (ball.dy <= 0 || ball.y >= drumLine) continue;
            if (!next || ball.y > next.y) next = ball;
        }
        if (next) {
            const gold = round.bells.find((item) => item.kind === 'gold');
            const angle = gold ? Math.atan2(gold.x - next.x, drumLine - gold.y) : 0.12;
            steer(round, next.x - angle * drumWidth(round) * 0.45);
        }
        tick(round);
        assert.ok(round.balls.length <= maxBalls);
    }
    assert.equal(round.phase, 'won', round.name);
    assert.equal(round.progress, round.target);
    assert.ok(round.score > 0 && round.peak > 0);
}

for (const [index, level] of levels.entries()) {
    test(`闯关「${level.name}」可用实际物理碰撞通关`, () => {
        const round = createRound('story', index);
        for (const item of round.bells) assert.ok(item.kind);
        play(round);
        assert.equal(nextWave(round), false);
        const time = round.time;
        tick(round);
        assert.equal(round.time, time);
    });
}

test('肉鸽随机抽阵和三选一，保留累计分与强化，通关后停止抽取', () => {
    const round = createRound('rogue', 0, () => 0);
    const other = createRound('rogue', 0, () => 0.99);
    assert.notDeepEqual(round.sequence, other.sequence);
    assert.notDeepEqual(round.choices, other.choices);
    assert.equal(new Set(round.sequence).size, waveCount);
    const powers = [];
    for (let i = 0; i < waveCount; i++) {
        assert.equal(round.phase, 'draft');
        assert.equal(round.choices.length, 3);
        assert.equal(new Set(round.choices).size, 3);
        for (const name of round.choices) {
            assert.ok(skills[name]);
            assert.ok(!powers.includes(name));
        }
        const score = round.score;
        const choice = round.choices[0];
        powers.push(choice);
        assert.equal(draft(round, 'unknown'), false);
        assert.ok(draft(round, choice));
        assert.equal(draft(round, choice), false);
        assert.deepEqual(round.powers, powers);
        assert.equal(round.score, score);
        assert.equal(round.time, 0);
        assert.equal(round.progress, 0);
        assert.equal(round.pattern, round.sequence[i]);
        assert.equal(nextWave(round), false);
        play(round);
        assert.equal(nextWave(round), i < waveCount - 1);
    }
    assert.deepEqual(other.powers, []);
});

test('无尽等待发球时静止，清屏自动补行，越过警戒线立即结束', () => {
    const round = createRound('endless', 0, () => 0);
    const row = round.row;
    const first = round.bells[0];
    const y = first.y;
    tick(round, 60);
    assert.equal(first.y, y);
    serve(round);
    tick(round);
    assert.ok(first.y > y);
    round.bells.length = 0;
    tick(round);
    assert.ok(round.row > row);
    const item = round.bells[0];
    item.y = field.danger - item.size;
    tick(round);
    assert.equal(round.phase, 'lost');
    assert.match(round.reason, /警戒线/);
});

test('肉鸽长风、回春、沸金分别强化鼓宽、补发和初始弹珠', () => {
    const baseline = createRound('story');
    for (const name of ['broad', 'ward', 'surge']) {
        const index = Object.keys(skills).indexOf(name);
        const round = createRound('rogue', 0, () => (index + 0.5) / Object.keys(skills).length);
        assert.ok(draft(round, name));
        if (name === 'broad') assert.ok(drumWidth(round) > drumWidth(baseline));
        if (name === 'ward') assert.equal(round.spares, baseline.spares + 1);
        serve(round);
        assert.equal(round.balls.length, name === 'surge' ? 5 : 1);
    }
});

test('漏接全部铜珠才消耗一次补发，补发耗尽后不能再开球', () => {
    const round = createRound('story');
    for (let count = round.spares; count >= 0; count--) {
        serve(round);
        serve(round);
        assert.equal(round.balls.length, 1);
        Object.assign(round.balls[0], { x: field.left + 12, y: drumLine - 1, dy: 1 });
        tick(round, 30);
        assert.equal(round.phase, count ? 'ready' : 'lost');
        assert.equal(round.spares, Math.max(0, count - 1));
    }
    serve(round);
    assert.equal(round.balls.length, 0);
});

function bell(kind, x = 200) {
    return { kind, x, y: 300, hp: 1, size: 15, flash: -1 };
}

test('借墙预览与实际碰撞一致', () => {
    const round = createRound('story');
    const target = bell('jade', 167);
    round.bells = [target];
    aim(round, 40, 459);
    assert.equal(guide(round).target, target);
    serve(round);
    tick(round, Math.ceil(1500 / stepMs));
    assert.equal(round.broken, 1);
});

// 缩小为一次正面碰撞，隔离各铃种和技能的联动。
function strike(kind, options = {}) {
    const round = createRound('story');
    Object.assign(round, { bells: [bell(kind)] }, options);
    serve(round);
    round.balls[0].y = round.bells[0].y + round.bells[0].size + field.radius;
    tick(round);
    return round;
}

test('金钟消耗光环，短时间连续碰撞不会重复扣耐久', () => {
    const gold = { ...bell('gold'), hp: 2 };
    const round = strike('gold', { bells: [gold], goal: 'gold', target: 2 });
    assert.equal(round.progress, 1);
    const ball = round.balls[0];
    assert.equal(ball.charged, false);
    Object.assign(ball, { y: gold.y + gold.size + field.radius, charged: true, dy: -1 });
    tick(round);
    assert.equal(round.progress, 1);
    assert.equal(gold.hp, 1);
});

test('琥珀和紫铃发出未蓄力散珠，紫铃更多，鼓心接珠后重新蓄力', () => {
    const amber = strike('amber');
    const purple = strike('purple');
    assert.ok(amber.balls.length > 1);
    assert.ok(purple.balls.length > amber.balls.length);
    assert.ok(purple.balls.slice(1).every((ball) => !ball.charged));
    const ball = purple.balls[1];
    Object.assign(ball, { x: purple.x, y: drumLine - 1, dx: 0, dy: 1 });
    tick(purple);
    assert.ok(ball.charged);
    assert.ok(ball.dy < 0);
});

test('接近同屏上限时仍计入碎铃，只释放剩余容量的散珠', () => {
    const round = createRound('story');
    const purple = bell('purple');
    round.bells = [purple];
    serve(round);
    const first = round.balls[0];
    while (round.balls.length < maxBalls - 1) round.balls.push({ ...first });
    first.y = purple.y + purple.size + field.radius;
    tick(round);
    assert.equal(round.broken, 1);
    assert.equal(round.balls.length, maxBalls);
});

test('震波可继续触发红铃，金钟不受震波和失去光环的铜珠伤害', () => {
    const gold = bell('gold', 160);
    const round = strike('red', {
        bells: [bell('red'), bell('red', 240), bell('white', 280), gold]
    });
    assert.equal(round.broken, 1);
    tick(round, Math.ceil(500 / stepMs));
    assert.equal(round.broken, 3);
    assert.deepEqual(round.bells, [gold]);
    const ball = round.balls[0];
    Object.assign(ball, {
        x: gold.x,
        y: gold.y + gold.size + field.radius,
        charged: false,
        dy: -1
    });
    tick(round);
    assert.equal(gold.hp, 1);
    assert.ok(ball.dy > 0);
});

test('余音加速蓄能，满槽并接珠触发千响，结束后鼓宽恢复', () => {
    const round = strike('jade', { powers: ['echo'] });
    assert.ok(meter(round) > meter(strike('jade')));
    round.energy = 100;
    assert.equal(meter(round), 1);
    const width = drumWidth(round);
    Object.assign(round.balls[0], { x: round.x, y: drumLine - 1, dx: 0, dy: 1 });
    tick(round);
    assert.ok(round.fever > 0);
    assert.ok(drumWidth(round) > width);
    tick(round, Math.ceil((round.duration * 1000) / stepMs) + 1);
    assert.equal(round.fever, 0);
    assert.equal(drumWidth(round), width);
});

test('双生只在鼓心分裂，穿云蓄力珠命中普通铃后仍向上飞', () => {
    const round = strike('white', { powers: ['split', 'pierce'] });
    const ball = round.balls[0];
    assert.ok(ball.dy < 0);
    Object.assign(ball, { y: drumLine - 1, dy: 1, x: round.x + round.width * 0.4 });
    tick(round);
    assert.equal(round.balls.length, 1);
    Object.assign(ball, { y: drumLine - 1, dy: 1, x: round.x, dx: 0 });
    tick(round);
    assert.equal(round.balls.length, 2);
});

test('引雷按距离选取目标，燎原只波及近处的普通铃', () => {
    const bells = () => [
        bell('jade'),
        bell('blue', 242),
        bell('white', 300),
        bell('jade', 333),
        bell('white', 366)
    ];
    const thunder = strike('jade', { powers: ['thunder'], broken: 5, bells: bells() });
    const flame = strike('jade', { powers: ['flame'], broken: 7, bells: bells() });
    tick(thunder, 24);
    tick(flame, 24);
    assert.deepEqual(
        thunder.bells.map((item) => item.x),
        [366]
    );
    assert.deepEqual(
        flame.bells.map((item) => item.x),
        [300, 333, 366]
    );
});
