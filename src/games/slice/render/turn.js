import { release, scatter } from './debris.js';
import { positions, platePoint } from './layout.js';
import { glimpse, flipGroup } from './reveal.js';
import { clamp, smooth } from './jadeCast.js';
import { themes } from '../config/themes.js';

const flightTime = 0.285;
const landing = 0.71;
const blastRate = 0.68;
const contactTime = 0.055;
const settleTime = 0.57;

export function createTurn(board, result, flights) {
    let delay = 0;
    for (const flight of flights) {
        delay = Math.max(delay, flightTime - flight.age);
    }
    return { board, result, index: 0, age: -delay, impact: 0.4, bodies: null };
}

// 同一材质内用原有落槽音高区分轻重。未拆封时不读取内部种类。
export function pressItem(p, layout, age, aiming) {
    if (!layout.fruit) {
        p.scale *= aiming ? 1 + 0.1 * clamp(age / 0.14) : 0.95;
        return;
    }
    const { touch, pitch } = themes[layout.theme];
    const weight = p.tile.hidden ? 1 : 2 - pitch[p.tile.kind];
    const down = 1 - (1 - clamp(age / 0.066)) ** 3;
    const rise = aiming ? smooth((age - 0.05) / 0.095) : 0;
    const load = weight * down * (1 - rise);
    p.y += 3.6 * load - 5 * rise;
    p.scale *= 1 - touch.press * load + rise * 0.11;
    p.squash = 0.125 * load;
    p.rz += touch.spin * 0.12 * load;
    p.light = 0.53 * down;
}

function flyItem(p, start, flight, poses, layout, t) {
    const { touch, pitch } = themes[layout.theme];
    const lightness = pitch[p.tile.kind];
    const direction = Math.sign(195 - start.x);
    const drop = clamp(t / landing);
    const travel = smooth(drop);
    const arc = 4 * drop * (1 - drop);
    const settle = clamp((t - landing) / (1 - landing));
    const bounce = 4 * settle * (1 - settle);
    const spring = Math.sin(Math.PI * clamp(drop / 0.54));
    const contact = Math.max(0, 1 - Math.abs(t - landing) / 0.13);
    const endSize = (p.scale * 56) / 62;

    // 横向越靠近槽位越慢，纵向先弹起再加速落下，触底后原地回弹。
    p.x = start.x + (p.x - start.x) * travel + direction * touch.arc * arc;
    p.y = start.y + (layout.trayY - start.y) * drop ** 2;
    p.y -= (touch.lift * arc + touch.bounce * bounce) * lightness;
    p.rz = start.rz * (1 - travel) + direction * touch.spin * (arc - 0.19 * bounce);
    p.roll = direction * arc * touch.spin * 3.6;
    p.ry = arc * direction * 0.52;
    const launch = start.scale * (1 - touch.press * (1 - clamp(drop * 5)));
    p.scale = launch + (endSize - launch) * travel + spring * 0.22 + bounce * 0.055;
    p.squash = contact * 0.21 - spring * 0.105;
    p.light = 0.4 * spring + 0.64 * contact;
    p.shadow = 12 * arc;

    // 第二件到来时，已入槽的同类先亮起，再跟着弹一下。
    const mate = poses.get(flight.mate);
    if (!mate || mate.z !== 10 || t < 0.49) return;
    const pulse = Math.sin((Math.PI * (t - 0.49)) / 0.51);
    mate.pulse = pulse;
    mate.y -= pulse * (3 + touch.bounce * 0.5);
    mate.scale *= 1 + 0.18 * pulse;
    mate.rz += 0.1 * pulse;
    mate.light = 0.93 * pulse;
    p.light += 0.35 * pulse;
}

// 触底只发一次落槽声。回弹保留在原有飞行时间内，不阻塞后续点击。
export function drawFlights(flights, poses, layout, dt, emit) {
    for (let i = 0; i < flights.length; i++) {
        const flight = flights[i];
        const end = poses.get(flight.tile.id);
        if (!end) {
            flights.splice(i, 1);
            i--;
            continue;
        }
        const before = flight.age;
        flight.age += dt;
        const contact = flightTime * (layout.fruit ? landing : 1);
        if (before < contact && flight.age >= contact) emit('land', end);
        const t = clamp(flight.age / flightTime);
        if (t === 1) {
            flights.splice(i, 1);
            i--;
            continue;
        }
        const start = platePoint(flight.tile, layout);
        end.z = 325 + i * 25;
        if (layout.fruit) {
            flyItem(end, start, flight, poses, layout, t);
        } else {
            const lift = Math.sin(t * Math.PI);
            const u = 1 - (1 - t) ** 2;
            end.x = start.x + (end.x - start.x) * u + lift * 15 * Math.sign(195 - start.x);
            end.y = start.y + (end.y - start.y) * t * t - 32 * lift;
            end.rz = start.rz * (1 - u) + lift * 0.38;
            end.ry = lift * 0.57;
            end.scale = 1 + 0.23 * lift;
        }
        if (dt) emit('trail', end);
    }
}

function converge(poses, step, t, emit, dt, layout) {
    const target = poses.get(step.tile.id);
    const { fruit } = layout;
    const touch = themes[layout.theme ?? 'orchard'].touch;
    const draw = fruit ? clamp((t - 0.09) / 0.77) : t;
    const lift = Math.sin(draw * Math.PI);
    const u = draw * draw * (2 - draw);
    const windup = fruit ? Math.sin(Math.PI * clamp(t / 0.24)) : 0;
    const press = smooth((t - 0.79) / 0.19);
    target.cover = 0;
    target.scale += 0.23 * draw - windup * touch.press - press * 0.15;
    target.z = 256;
    target.rz *= 1 - draw;
    if (fruit) {
        target.squash = 0.18 * press + windup * 0.13;
        target.light = 0.32 * lift + 0.9 * press;
    }

    for (const [i, tile] of step.pair.entries()) {
        const p = poses.get(tile.id);
        const dir = i === 0 ? -1 : 1;
        p.x += (target.x - p.x + dir * 27) * u + dir * lift * 58;
        p.y += (target.y + 8 - p.y) * u - lift * 38;
        p.z = 211 + 26 * i;
        p.rz = dir * (lift * 0.55 + draw * 0.14);
        p.ry = lift * dir * 0.88;
        p.scale = 1 + 0.18 * lift;
        if (fruit) {
            p.x += dir * (lift * touch.arc + windup * 6 - press * 9);
            p.y += 4 * windup - lift * 0.53 * touch.lift - press * 6;
            p.roll = dir * 2.7 * lift;
            p.squash = 0.18 * (press + windup);
            p.light = 0.4 * windup + 0.8 * press;
        }
        if (dt) emit('trail', p);
    }
}

function compressTray(poses, before, step, age, layout) {
    const t = clamp(age / (step.power?.returning.length ? 0.41 : 0.18));
    if (t === 1) return;
    const old = positions(before, layout);
    // 凤凰把单件从原卡槽带回堆顶，沿抛物线落下。未退回的槽位同时平移补齐。
    for (const id of step.power?.returning ?? []) {
        const p = poses.get(id);
        const from = old.get(id);
        const lift = Math.sin(Math.PI * t);
        p.x = from.x + (p.x - from.x) * t + 16 * lift;
        p.y = from.y + (p.y - from.y) * t - 54 * lift;
        p.z += 350 * lift;
        p.rz += 2.6 * lift;
        p.scale += 0.24 * lift;
    }
    for (const tile of step.board.tray) {
        const p = poses.get(tile.id);
        p.x += (old.get(tile.id).x - p.x) * (1 - t) ** 2;
    }
}

// 只在挑战关的亮面区间放慢整批飞牌，让落点轨迹连续，落定后不额外等待。
function motionTime(since, slow) {
    const elapsed = Math.max(0, since - contactTime) * blastRate;
    if (!slow) return elapsed;
    const extra = 0.31 * blastRate;
    return elapsed - extra * clamp((elapsed - 0.16) / (0.15 + extra));
}

export function animate(turn, layout, dt, emit) {
    turn.age += dt;
    const { result, index, board, age, impact } = turn;
    const step = result.steps[index];
    const center = platePoint(step.tile, layout);
    const since = age - impact;
    if (since < 0) {
        const poses = positions(board, layout);
        poses.get(step.tile.id).cover = 0;
        if (age >= 0) {
            const cue = impact - (index ? 0.26 : 0.33);
            if (age - dt < cue && age >= cue) emit(index ? 'counter' : 'sweep', center);
            converge(poses, step, age / impact, emit, dt, layout);
        }
        return { poses, center, charge: clamp(age / impact) };
    }

    if (!turn.bodies) {
        turn.bodies = release(board, step, layout, 1 + index * 0.27 + (step.power ? 0.62 : 0));
        // 灯市的技能和二次觉醒自带起奏，不与普通三消乐句叠在同一拍。
        const encore = index === 2 && turn.power?.skill.form === 5;
        const skillSound = layout.lantern === true && (Boolean(step.power) || encore);
        emit('impact', center, index + 1, skillSound);
    }
    // 撞上的一刻短暂停留。飞散、翻面、落堆共用慢放时钟，音效跟随实际碰撞。
    if (index && since - dt < 0.15 && since >= 0.15) emit('reward', center, index + 1);
    const slow = board.level === 1 && step.glimpse;
    const motion = motionTime(since, slow);
    const delta = motion - motionTime(since - dt, slow);
    const poses = positions(step.board, layout);
    scatter(turn.bodies, layout, poses, motion, delta, emit);
    flipGroup(board, step, poses, motion, delta, emit);
    const memory = glimpse(step, poses, motion, delta, emit);
    compressTray(poses, board, step, motion, layout);
    const burstTime = layout.fruit ? 0.048 : 0.09;
    if (motion < burstTime) {
        const t = motion / burstTime;
        for (const [i, tile] of [...step.pair, step.tile].entries()) {
            const dir = [-1, 1, 0][i];
            poses.set(tile.id, {
                tile,
                x: center.x + dir * ((layout.fruit ? 19 : 26) + t * 14),
                y: center.y + (Math.abs(dir) * 2 - 1) * t * 20,
                z: 262 + 27 * i,
                cover: 0,
                scale: 1.12 * (1 - t),
                rz: dir * (0.11 + t * 0.47),
                ry: t * 0.8
            });
        }
    }
    const last = index === result.steps.length - 1;
    // 翻面期间跟住预览中的金标，飞到别处也能认出这张牌。
    const focus = motion < 0.5 ? poses.get(step.area.focus) : null;
    // 第三张翻到正面后再连接对应的槽牌，避免提前泄露暗牌或连消结果。
    let relay;
    const lead = 0.16;
    if (!last && motion >= settleTime - lead) {
        relay = {
            step: result.steps[index + 1],
            progress: clamp((motion - settleTime + lead) / lead)
        };
    }
    if (motion >= settleTime && !last) {
        turn.age = 0;
        turn.impact = 0.345;
        turn.board = step.board;
        turn.index++;
        turn.bodies = null;
    }
    return { poses, center, since, focus, relay, memory, done: last && motion >= settleTime };
}
