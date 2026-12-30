import { field, descend, maxBalls, fallDistance } from './board.js';

export const stepMs = 1000 / 120;
const { left, right, top, drum, radius } = field;
const startY = drum - radius;
const contact = radius + 1;
const energyMax = 28;

export function meter(round) {
    if (round.fever > 0) return round.fever / round.duration;
    return Math.min(1, round.energy / energyMax);
}

export function drumWidth(round) {
    return round.width + (round.fever > 0 ? 30 : 0);
}

export function steer(round, x) {
    const edge = left + drumWidth(round) / 2;
    round.x = Math.max(edge, Math.min(400 - edge, x));
}

export function aim(round, x, y) {
    round.aim = Math.atan2(x - round.x, Math.max(110, startY - y));
}

function addBall(round, x, y, angle, charged) {
    if (round.balls.length >= maxBalls) return;
    round.balls.push({
        x,
        y,
        dx: Math.sin(angle),
        dy: -Math.cos(angle),
        charged,
        rebounds: 0,
        pierce: charged && round.powers.includes('pierce') ? 2 : 0
    });
}

function emit(round, type, x, y, kind) {
    round.events.push({ type, x, y, kind });
}

export function serve(round) {
    if (round.phase !== 'ready') return;
    round.phase = 'live';
    const extra = round.powers.includes('surge') ? 2 : 0;
    for (let n = -extra; n <= extra; n++) {
        addBall(round, round.x, startY, round.aim + n * 0.13, true);
    }
    round.bounce = round.time;
    emit(round, 'drum', round.x, drum);
}

function speed(round, time = round.time) {
    if (round.mode === 'endless') return Math.min(570, 366 + time * 2);
    return 370 + round.index * 16;
}

function bossX(time) {
    return 200 + Math.sin(time * 1.6) * 31;
}

// 准星和碰撞使用相同的半径；只画到第一只铃，借墙角度与实际反射一致。
export function guide(round) {
    let x = round.x;
    let y = startY;
    let dx = Math.sin(round.aim);
    const dy = -Math.cos(round.aim);
    const dots = [];
    const interval = Math.round(10000 / (speed(round) * stepMs));
    let time = round.time;
    let offset = 0;
    for (let i = 1; i <= 360; i++) {
        time += stepMs / 1000;
        const distance = (speed(round, time) * stepMs) / 1000;
        x += dx * distance;
        y += dy * distance;
        if (x < left + radius || x > right - radius) {
            const wall = dx < 0 ? left + radius : right - radius;
            x = wall;
            dx = -dx;
        }
        if (y <= top + radius) break;
        if (round.mode === 'endless') offset += fallDistance(time);
        const bossPosition = round.boss ? bossX(time) : 0;
        const target = round.bells.find((item) => {
            const targetX = item === round.boss ? bossPosition : item.x;
            return (targetX - x) ** 2 + (item.y + offset - y) ** 2 <= (item.size + radius) ** 2;
        });
        if (target) return { dots, target };
        if (i % interval === 0) dots.push({ x, y });
    }
    return { dots };
}

function hitDrum(round, ball) {
    if (round.energy >= energyMax && round.fever <= 0) {
        round.duration = round.powers.includes('echo') ? 6 : 4;
        round.fever = round.duration;
        round.energy = 0;
        emit(round, 'fever', ball.x, drum);
    }
    const offset = Math.max(-1, Math.min(1, (ball.x - round.x) / (drumWidth(round) * 0.5)));
    let angle = offset * 1.09;
    const perfect = Math.abs(offset) < 0.2;
    // 残局正中接球可以辅助瞄准，避免沿空通道无限往返。
    if (perfect && round.bells.length <= 9) {
        let closest = Infinity;
        for (const item of round.bells) {
            const candidate = Math.atan2(item.x - ball.x, startY - item.y);
            if (Math.abs(candidate) < closest) {
                angle = candidate;
                closest = Math.abs(candidate);
            }
        }
    } else if (perfect && round.time - round.lastHit > 3.4) {
        angle = ball.x < 200 ? 0.32 : -0.32;
    }
    ball.dx = Math.sin(angle);
    ball.dy = -Math.cos(angle);
    ball.y = startY;
    ball.rebounds = 0;
    ball.charged = true;
    ball.pierce = round.powers.includes('pierce') ? 2 : 0;
    round.bounce = round.time;
    emit(round, 'drum', ball.x, drum, perfect ? 'perfect' : null);
    if (perfect && round.time - round.lastSplit > 0.18) {
        round.lastSplit = round.time;
        round.energy = Math.min(energyMax, round.energy + 2);
        if (round.powers.includes('split')) addBall(round, ball.x, ball.y, angle + 0.28, true);
    }
}

function breakBell(round, item, charged = false) {
    round.combo++;
    round.broken++;
    round.peak = Math.max(round.combo, round.peak);
    round.lastHit = round.time;
    round.score += (50 + Math.min(80, round.combo) * 5) * (round.fever > 0 ? 2 : 1);
    if (round.fever <= 0) round.energy += round.powers.includes('echo') ? 2 : 1;
    if (round.goal === 'count') round.progress++;
    const { x, y, kind } = item;
    emit(round, 'shatter', x, y, kind);

    let count = 0;
    if (kind === 'purple') count = charged ? 6 : 1;
    if (kind === 'amber' && charged) count = 1;
    if (round.fever > 0) count *= 2;
    for (let i = 0; i < count; i++) {
        const angle = (i / count) * Math.PI * 2 + 0.44 + (round.broken % 5) * 0.14;
        addBall(round, x, y, angle, false);
    }
    // 连锁以波纹向外传播。只让存活的普通铃参与下一跳，金钟必须亲手击回。
    if (kind === 'red' || (round.powers.includes('flame') && round.broken % 8 === 0)) {
        round.pulses.push({ x, y, at: round.time + 0.14, lightning: false });
        emit(round, 'burst', x, y);
    }
    if (round.powers.includes('thunder') && round.broken % 6 === 0) {
        round.pulses.push({ x, y, at: round.time + 0.06, lightning: true });
    }
}

function spread(round, wave) {
    let targets = [];
    for (const item of round.bells) {
        if (!item.hp || item.kind === 'gold') continue;
        const d = (item.x - wave.x) ** 2 + (item.y - wave.y) ** 2;
        const reach = round.powers.includes('flame') ? 66 : 45;
        if (wave.lightning || d < reach ** 2) targets.push({ item, d });
    }
    if (wave.lightning) targets = targets.sort((a, b) => a.d - b.d).slice(0, 3);
    for (const { item } of targets) {
        if (wave.lightning) {
            round.events.push({ type: 'bolt', x: wave.x, y: wave.y, toX: item.x, toY: item.y });
        }
        item.hp = 0;
        breakBell(round, item);
    }
}

function reflect(ball, vx, vy, distance, separation) {
    const nx = vx / distance;
    const ny = vy / distance;
    const approach = ball.dx * nx + ball.dy * ny;
    if (approach >= 0) return;
    ball.dx -= 2 * approach * nx;
    ball.dy -= 2 * approach * ny;
    ball.x += nx * separation;
    ball.y += ny * separation;
    if (Math.abs(ball.dy) < 0.28) {
        ball.dy = ball.dy < 0 ? -0.28 : 0.28;
        ball.dx = Math.sign(ball.dx) * 0.96;
    }
}

function collide(round, ball) {
    for (const item of round.bells) {
        if (!item.hp) continue;
        const limit = item.size + radius;
        const vx = ball.x - item.x;
        if (Math.abs(vx) > limit) continue;
        const vy = ball.y - item.y;
        const d2 = vx * vx + vy * vy;
        if (d2 > limit * limit || !d2) continue;
        const distance = Math.sqrt(d2);
        if (item.kind === 'gold') {
            if (ball.charged && round.time - item.flash > 0.8) {
                item.hp--;
                item.flash = round.time;
                round.progress++;
                round.score += 500;
                ball.charged = false;
                emit(round, 'gold', item.x, item.y);
                if (!item.hp) breakBell(round, item);
            }
        } else {
            item.hp = 0;
            breakBell(round, item, ball.charged);
            if (!ball.charged) ball.rebounds++;
            if (round.fever > 0) return;
            if (ball.pierce) {
                ball.pierce--;
                return;
            }
        }
        reflect(ball, vx, vy, distance, limit - distance);
        return;
    }
}

function travel(round, ball, distance) {
    ball.x += distance * ball.dx;
    const lastY = ball.y;
    ball.y += distance * ball.dy;
    if (ball.x < left + radius || ball.x > right - radius) {
        ball.x = Math.max(left + radius, Math.min(right - radius, ball.x));
        ball.dx = ball.x < 200 ? Math.abs(ball.dx) : -Math.abs(ball.dx);
    }
    if (ball.y < top + radius) {
        ball.y = top + radius;
        ball.dy = Math.abs(ball.dy);
    }
    if (
        lastY < startY &&
        ball.y >= startY &&
        Math.abs(ball.x - round.x) <= drumWidth(round) * 0.5 + contact
    ) {
        hitDrum(round, ball);
    }
    if (ball.y < field.danger + radius) collide(round, ball);
}

export function step(round) {
    if (round.phase !== 'live') return;
    round.time += stepMs / 1000;
    if (round.boss) round.boss.x = bossX(round.time);
    if (round.time - round.lastHit > 2.1) round.combo = 0;
    round.fever = Math.max(0, round.fever - stepMs / 1000);
    if (round.mode === 'endless') {
        descend(round);
        if (round.phase === 'lost') return;
    }
    for (let i = round.pulses.length - 1; i >= 0; i--) {
        if (round.pulses[i].at <= round.time) {
            spread(round, round.pulses.splice(i, 1)[0]);
        }
    }

    // 固定步长时至多移动 4.75 像素。刚释放的珠子从下一步开始运动。
    const distance = (speed(round) * stepMs) / 1000;
    for (let i = round.balls.length - 1; i >= 0; i--) {
        const ball = round.balls[i];
        travel(round, ball, distance);
        if (ball.y > drum + 24 || ball.rebounds >= 2) round.balls.splice(i, 1);
    }
    if (round.events.length) round.bells = round.bells.filter((item) => item.hp);
    if (round.mode !== 'endless' && round.progress >= round.target) {
        round.progress = round.target;
        round.phase = 'won';
        return;
    }
    if (round.balls.length || round.pulses.length) return;
    if (!round.spares) {
        round.phase = 'lost';
        round.reason = '铜珠已用完';
        return;
    }
    round.spares--;
    round.x = 200;
    round.aim = 0;
    round.combo = 0;
    round.phase = 'ready';
}
