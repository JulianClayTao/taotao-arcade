import { center, platePoint } from './layout.js';
import { exposed } from '../utils/board.js';

const bounceTime = 0.094;
// 最晚 0.436 秒触地，留出两次逐渐变小的回弹，在 0.57 秒连消衔接前稳定。
const fruitBounce = 0.124;

// 先根据新落点计算出射方向和腾空时间。留在原地的牌只被震起，不会跟着远处的牌一起飞。
export function release(board, step, layout, force) {
    const origin = platePoint(step.tile, layout);
    const previous = new Map(exposed(board).map((tile) => [tile.id, tile]));
    const bodies = [];
    const bumps = { next: 0, count: 0 };
    let first;
    let last;
    for (const tile of step.board.tiles) {
        const before = previous.get(tile.id);
        if (!before) continue;
        const start = platePoint(before, layout);
        const dx = start.x - origin.x;
        const dy = start.y - origin.y;
        const radius = Math.max(1, Math.hypot(dx, dy));
        const moved = before.x !== tile.x || before.y !== tile.y || before.z !== tile.z;
        if (!moved && radius > 132) continue;

        const target = platePoint(tile, layout);
        const travel = Math.hypot(target.x - start.x, target.y - start.y);
        const push = Math.max(0, 1 - radius / 132) * force;
        const twist = Math.sin(tile.id * 13 + force);
        const delay = Math.min(0.064, radius * 0.00046);
        let flight = moved
            ? Math.min(0.436 - delay, 0.293 + 0.0006 * travel + twist * 0.032 + 0.024 * push)
            : 0.085 + 0.146 * push;
        if (layout.fruit) flight = Math.min(0.436 - delay, flight + push * 0.05);
        const track = tile.id === step.glimpse;
        if (track) flight = 0.436 - delay;
        const angle = target.rz - start.rz;
        let spin = Math.atan2(Math.sin(angle), Math.cos(angle));
        if (!track && moved && Math.abs(twist) > 0.68)
            spin -= Math.sign(spin || twist) * 2 * Math.PI;
        const body = {
            start,
            target,
            spin,
            twist,
            delay,
            flight,
            impact: delay + flight,
            bendX: ((dx - dy * twist) / radius) * push * 10,
            bendY: ((dy + dx * twist) / radius) * push * 10,
            x: start.x,
            y: start.y,
            lift: 0,
            progress: 0,
            hitX: 0,
            hitY: 0
        };
        if (layout.fruit) {
            // 保持游戏已经算出的堆叠落点，爆心方向只影响抛物线中段和离地高度。
            body.bendX *= 2.45;
            body.bendY *= 2.45;
            body.fruit = {
                radius: 18.5 * start.scale,
                peak: flight ** 2 * (459 + 35 * push),
                roll: track ? 0 : Math.min(3.4, travel / 42 + push * 0.9) * Math.sign(twist),
                rotation: 0,
                squash: 0,
                hitTime: -1,
                velocityX: 0,
                velocityY: 0,
                bumps
            };
        }
        bodies.push(body);
        if (!moved) continue;
        if (!first || body.impact < first.impact) first = body;
        if (!last || body.impact > last.impact) last = body;
    }
    // 同一批落牌只保留第一声和相距足够远的尾声。
    if (first) first.sound = true;
    if (last && last.impact - first.impact > 0.064) last.sound = true;
    return bodies;
}

function advanceFruit(p, age, dt, t, arc) {
    const fruit = p.fruit;
    const elapsed = age - p.impact;
    const bounce = Math.max(0, Math.min(1, elapsed / fruitBounce));
    const first = Math.min(1, bounce / 0.71);
    const second = Math.max(0, (bounce - 0.71) / 0.29);
    const rebound = 0.16 * first * (1 - first) * 4 + 0.022 * second * (1 - second) * 4;
    p.progress = 0.9 * t * (1.52 - 0.52 * t) + 0.1 * bounce * (2 - bounce);
    p.lift = fruit.peak * (arc + rebound);
    // landedLast 只是遮挡顺序，不是物理高度。
    const z = p.start.tile.z + (p.target.tile.z - p.start.tile.z) * p.progress;
    p.height = p.lift + z * 11;
    fruit.rotation = fruit.roll * arc + Math.sign(fruit.roll) * rebound * 2.4;
    const contact = Math.max(0, 1 - Math.abs(elapsed) / 0.022);
    const tap = Math.max(0, 1 - Math.abs(elapsed - fruitBounce * 0.71) / 0.015);
    const bump = Math.max(0, 1 - (age - fruit.hitTime) / 0.033);
    fruit.squash =
        Math.min(1, fruit.peak / 47) * Math.min(0.18, 0.17 * contact + 0.07 * tap + 0.09 * bump);

    // 碰撞法向速度单独衰减，空中偏移量在两端归零，撤回重放不会改变落点。
    const loss = Math.exp(-dt * 12);
    fruit.velocityX *= loss;
    fruit.velocityY *= loss;
    p.hitX += fruit.velocityX * dt;
    p.hitY += fruit.velocityY * dt;
    const limit = Math.max(1, Math.hypot(p.hitX, p.hitY) / 24);
    p.hitX /= limit;
    p.hitY /= limit;
}

function advance(p, age, dt) {
    const t = Math.max(0, Math.min(1, (age - p.delay) / p.flight));
    const arc = 4 * t * (1 - t);
    if (p.fruit) advanceFruit(p, age, dt, t, arc);
    else {
        const bounce = Math.max(0, Math.min(1, (age - p.impact) / bounceTime));
        const rebound = 4 * bounce * (1 - bounce);
        p.progress = 0.94 * t * (1.42 - 0.42 * t) + 0.06 * bounce * (2 - bounce);
        p.lift = 374 * p.flight ** 2 * (arc + 0.067 * rebound);
        p.height = p.lift + (p.start.z + (p.target.z - p.start.z) * p.progress) * 0.31;
        const drag = Math.exp(-dt * 7) / Math.max(1, Math.hypot(p.hitX, p.hitY) / 18);
        p.hitX *= drag;
        p.hitY *= drag;
    }
    const travel = p.progress;
    const x = p.start.x + (p.target.x - p.start.x) * travel + (p.bendX + p.hitX) * arc;
    const y = p.start.y + (p.target.y - p.start.y) * travel + (p.bendY + p.hitY) * arc;
    p.dx = x - p.x;
    p.dy = y - p.y;
    p.x = x;
    p.y = y;
}

// 只在空中同高、迎面靠近时交换法向动量，保留切线方向，不推散已经叠好的牌。
function collide(p, q, age, dt) {
    const vertical = p.height - q.height;
    if (Math.abs(vertical) > (p.fruit ? 30 : 16)) return;
    const dx = q.x - p.x;
    const dy = q.y - p.y;
    const length = Math.hypot(dx, dy);
    if (length < 0.001) return;
    if (p.fruit) {
        const reach = p.fruit.radius + q.fruit.radius;
        if (length * length + vertical * vertical >= reach * reach) return;
    } else if (length >= 38) return;
    const nx = dx / length;
    const ny = dy / length;
    const approach = (p.dx - q.dx) * nx + (p.dy - q.dy) * ny;
    if (approach <= 0) return;
    if (p.fruit) {
        if (age - Math.max(p.fruit.hitTime, q.fruit.hitTime) < 0.03) return;
        const speed = approach / dt;
        const impulse = Math.min(440, speed * 0.88);
        p.fruit.velocityX -= nx * impulse;
        p.fruit.velocityY -= ny * impulse;
        q.fruit.velocityX += nx * impulse;
        q.fruit.velocityY += ny * impulse;
        if (speed < 118 || Math.min(p.lift, q.lift) < 8) return;
        p.fruit.hitTime = q.fruit.hitTime = age;
        const bumps = p.fruit.bumps;
        if (age < bumps.next || bumps.count >= 2) return;
        bumps.next = age + 0.094;
        bumps.count++;
        return Math.min(1, speed / 405);
    }
    const impulse = approach * 0.8;
    p.hitX -= nx * impulse;
    p.hitY -= ny * impulse;
    q.hitX += nx * impulse;
    q.hitY += ny * impulse;
}

function project(p, pose, layout) {
    const { start, target, progress, lift } = p;
    const dx = p.x - center;
    const dy = p.y - layout.cy - (p.fruit ? 0 : lift * 0.54);
    const r = Math.max(1, Math.hypot(dx / 158, dy / (layout.ry - 24)));
    pose.x = center + dx / r;
    pose.y = layout.cy + dy / r;
    pose.z = start.z + (target.z - start.z) * progress + lift * 3.2;
    pose.shadow = start.shadow + (target.shadow - start.shadow) * progress + lift * 0.54;
    pose.rz = start.rz + p.spin * progress + p.twist * lift * 0.012;
    pose.ry = start.ry + (target.ry - start.ry) * progress + p.twist * lift * 0.013;
    pose.rx = start.rx + (target.rx - start.rx) * progress + lift * 0.014;
    pose.scale = start.scale + (target.scale - start.scale) * progress + lift * 0.0026;
    if (p.fruit) {
        // 果子可高出盘沿，但不越过顶部操作区。
        const rise = Math.min(lift * 0.67, Math.max(0, pose.y - 86));
        pose.y -= rise;
        pose.shadow = start.shadow + (target.shadow - start.shadow) * progress + rise;
        pose.squash = p.fruit.squash;
        pose.roll = p.fruit.rotation;
    }
}

export function scatter(bodies, layout, poses, age, dt, emit) {
    const steps = Math.ceil(dt * (layout.fruit ? 120 : 90));
    let bump;
    for (let i = 1; i <= steps; i++) {
        const time = age - dt + (i * dt) / steps;
        for (let j = 0; j < bodies.length; j++) {
            const p = bodies[j];
            advance(p, time, dt / steps);
            if (time <= p.delay || time >= p.impact) continue;
            for (let k = 0; k < j; k++) {
                const q = bodies[k];
                if (time <= q.delay || time >= q.impact) continue;
                const intensity = collide(p, q, time, dt / steps);
                if (intensity) bump = { p, q, intensity };
            }
        }
    }
    for (const p of bodies) {
        const pose = poses.get(p.target.tile.id);
        if (age < p.impact + (p.fruit ? fruitBounce : bounceTime)) project(p, pose, layout);
        if (p.sound && age - dt < p.impact && age >= p.impact) {
            emit?.('drop', pose, Math.min(1, (p.flight - 0.21) * 4.4));
        }
    }
    if (bump) {
        const a = poses.get(bump.p.target.tile.id);
        const b = poses.get(bump.q.target.tile.id);
        emit?.('bump', { tile: a.tile, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, bump.intensity);
    }
}
