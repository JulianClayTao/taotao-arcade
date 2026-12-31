import { center, platePoint } from './layout.js';
import { position } from '../utils/pile.js';
import { exposed } from '../utils/board.js';

// 物理时间轴末段留给两次逐渐变小的回弹。
const lastLanding = 0.436;
const fruitBounce = 0.124;

// 用原始飞行时长决定先后，避免高处滑下来的物件一起撞上最晚触地时间。
function staggerLandings(flying, glimpse) {
    if (flying.length < 2) return;
    flying.sort((a, b) => {
        const tracked = Number(a.target.tile.id === glimpse) - Number(b.target.tile.id === glimpse);
        return tracked || a.arrival - b.arrival;
    });

    for (let i = 0; i < flying.length; i++) {
        // 同一落点先垫底再叠上层。只交换这两件的时刻，不改盘面和绘制次序。
        const slot = position(flying[i].target.tile);
        for (let j = i + 1; j < flying.length; j++) {
            const next = flying[j].target.tile;
            if (position(next) === slot && next.z < flying[i].target.tile.z) {
                [flying[i], flying[j]] = [flying[j], flying[i]];
            }
        }
        const p = flying[i];
        const order = i / (flying.length - 1);
        p.impact = 0.25 + (lastLanding - 0.25) * order;
        // 后排稍迟失去支撑，前排留够沿坡滑行的时间。
        p.delay = Math.min(p.impact * 0.32, p.delay + order * 0.036);
        p.flight = p.impact - p.delay;
    }
}

// 先根据新落点计算出射方向和腾空时间。留在原地的牌只被震起，不会跟着远处的牌一起飞。
export function release(board, step, layout, force) {
    const origin = platePoint(step.tile, layout);
    const previous = new Map(exposed(board).map((tile) => [tile.id, tile]));
    for (const tile of board.tiles) {
        if (tile.x === step.tile.x && tile.y === step.tile.y && tile.z > step.tile.z) {
            previous.set(tile.id, tile);
        }
    }
    const bodies = [];
    const bumps = { next: 0, count: 0 };
    const moving = [];
    const flying = [];
    for (const tile of step.board.tiles) {
        const before = previous.get(tile.id);
        if (!before) continue;
        // 下层被抽走时，同一列也要逐层落下，远处没动的底层物件不参与碰撞。
        const drop = before.z - tile.z;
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
        const track = tile.id === step.glimpse;
        const slide = drop >= 2 && !track && !step.area.inner.has(tile.id);
        const sink = drop > 0 && before.x === tile.x && before.y === tile.y;
        let delay = Math.min(0.064, radius * 0.00046);
        if (slide) delay += 0.078 + 0.024 * twist;
        if (sink) delay += 0.014 * drop + 0.012 * tile.z;
        // 弹起高度跟随冲力，不受同批物件数量影响。
        const baseFlight = moved
            ? 0.238 + 0.00085 * travel + twist * 0.038 + 0.041 * Math.min(1.5, push)
            : 0.085 + 0.167 * push;
        const maxFlight = lastLanding - delay;
        let flight = track ? maxFlight : Math.min(maxFlight, baseFlight);
        if (sink && !track) flight = 0.135;
        const weight = Math.min(1.5, Math.max(0.65, start.scale / 1.16));
        const kick = ((slide ? 0.48 : 1) * push) / weight;
        const angle = target.rz - start.rz;
        const spin = Math.atan2(Math.sin(angle), Math.cos(angle));
        // 保持游戏已经算出的堆叠落点，爆心方向只影响抛物线中段和离地高度。
        const body = {
            start,
            target,
            spin,
            slide,
            twist,
            delay,
            flight,
            impact: delay + flight,
            bendX: ((dx - dy * twist) / radius) * kick * 33,
            bendY: ((dy + dx * twist) / radius) * kick * 33,
            x: start.x,
            y: start.y,
            lift: 0,
            progress: 0,
            hitX: 0,
            hitY: 0
        };
        body.fruit = {
            radius: 18.5 * start.scale,
            mass: weight ** 2,
            peak: flight ** 2 * (slide ? 310 : 458 + 78 * kick),
            roll: track ? 0 : Math.min(2.15, travel / 55 + push * 0.68) * Math.sign(twist),
            rotation: 0,
            squash: 0,
            hitTime: -1,
            velocityX: 0,
            velocityY: 0,
            bumps
        };
        bodies.push(body);
        if (!moved) continue;
        moving.push(body);
        if (!sink) {
            body.arrival = delay + baseFlight;
            flying.push(body);
        }
    }
    staggerLandings(flying, step.glimpse);
    // 同一批落牌只保留第一声和相距足够远的尾声。
    moving.sort((a, b) => a.impact - b.impact);
    const first = moving[0];
    const last = moving[moving.length - 1];
    if (first) first.sound = true;
    if (last && bodies.length >= 5) last.collapse = true;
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
    // 先滑出支撑面，触地前收住水平速度，最后一小段由回弹带向落点。
    const reach = p.slide ? t * (0.32 + t * (1.95 - 1.27 * t)) : t * (1.52 - 0.52 * t);
    p.progress = 0.9 * reach + 0.1 * bounce * (2 - bounce);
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
    advanceFruit(p, age, dt, t, arc);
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
    if (Math.abs(vertical) > 30) return;
    const dx = q.x - p.x;
    const dy = q.y - p.y;
    const length = Math.hypot(dx, dy);
    if (length < 0.001) return;
    const reach = p.fruit.radius + q.fruit.radius;
    if (length * length + vertical * vertical >= reach * reach) return;
    const nx = dx / length;
    const ny = dy / length;
    const approach = (p.dx - q.dx) * nx + (p.dy - q.dy) * ny;
    if (approach <= 0) return;
    if (age - Math.max(p.fruit.hitTime, q.fruit.hitTime) < 0.03) return;
    const speed = approach / dt;
    const impulse = Math.min(440, speed * 0.88);
    const sum = p.fruit.mass + q.fruit.mass;
    const recoil = (2 * impulse * q.fruit.mass) / sum;
    const transfer = (2 * impulse * p.fruit.mass) / sum;
    p.fruit.velocityX -= nx * recoil;
    p.fruit.velocityY -= ny * recoil;
    q.fruit.velocityX += nx * transfer;
    q.fruit.velocityY += ny * transfer;
    if (speed < 118 || Math.min(p.lift, q.lift) < 8) return;
    p.fruit.hitTime = q.fruit.hitTime = age;
    const bumps = p.fruit.bumps;
    if (age < bumps.next || bumps.count >= 2) return;
    bumps.next = age + 0.094;
    bumps.count++;
    return Math.min(1, speed / 405);
}

function project(p, pose, layout) {
    const { start, target, progress, lift } = p;
    const dx = p.x - center;
    const dy = p.y - layout.cy;
    const r = Math.max(1, Math.hypot(dx / 158, dy / (layout.ry - 24)));
    pose.x = center + dx / r;
    pose.y = layout.cy + dy / r;
    pose.z = start.z + (target.z - start.z) * progress + lift * 3.2;
    pose.rz = start.rz + p.spin * progress + p.twist * lift * 0.012;
    pose.ry = start.ry + (target.ry - start.ry) * progress + p.twist * lift * 0.013;
    pose.rx = start.rx + (target.rx - start.rx) * progress + lift * 0.014;
    pose.scale = start.scale + (target.scale - start.scale) * progress + lift * 0.0026;
    // 果子可高出盘沿，但不越过顶部操作区。
    const rise = Math.min(lift * 0.67, Math.max(0, pose.y - 86));
    pose.y -= rise;
    pose.shadow = start.shadow + (target.shadow - start.shadow) * progress + rise;
    pose.squash = p.fruit.squash;
    pose.roll = p.fruit.rotation;
}

export function scatter(bodies, layout, poses, age, dt, emit) {
    const steps = Math.ceil(dt * 120);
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
        if (age < p.impact + fruitBounce) project(p, pose, layout);
        if (age - dt >= p.impact || age < p.impact) continue;
        if (p.collapse) emit?.('collapse', pose, p.fruit.mass);
        if (p.sound) emit?.('drop', pose, Math.max(0.15, Math.min(1, (p.flight - 0.21) * 4.4)));
    }
    if (bump) {
        const a = poses.get(bump.p.target.tile.id);
        const b = poses.get(bump.q.target.tile.id);
        emit?.('bump', { tile: a.tile, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, bump.intensity);
    }
}
