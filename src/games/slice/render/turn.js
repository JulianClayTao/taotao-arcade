import { release, scatter } from './debris.js';
import { trayStep, positions, trayPoint, platePoint, groupedTray } from './layout.js';
import { glimpse, flipGroup } from './reveal.js';
import { clamp, smooth } from './jadeCast.js';
import { capacity } from '../utils/board.js';
import { themes } from '../config/themes.js';

const landing = 0.76;
// 碰撞定格用真实秒数。碎片、翻面、落堆按同一条物理时间轴推进。
const contactTime = 0.08;
const settleTime = 0.57;
const blastRate = 0.74;

// 按松手时到目标槽的实际距离定时。连点可以同时起飞，后点的近物件不抢先落槽。
export function launchFlight(flights, tile, tray, layout) {
    const start = platePoint(tile, layout);
    const ordered = groupedTray(tray);
    const mate = ordered.findIndex((other) => other.kind === tile.kind);
    const slot = mate < 0 ? tray.length : mate + 1;
    const end = trayPoint(slot);
    const distance = Math.hypot(end.x - start.x, layout.trayY - start.y);
    const duration = 0.42 + 0.1 * clamp((distance - 120) / 380);
    const previous = flights[flights.length - 1];
    const remaining = previous ? previous.duration - previous.age : 0;
    flights.push({
        tile,
        age: 0,
        mate: ordered[mate]?.id,
        shifted: ordered.slice(slot).map((item) => item.id),
        duration: Math.max(duration, remaining)
    });
}

export function createTurn(board, result, flights) {
    let delay = 0;
    for (const flight of flights) {
        delay = Math.max(delay, flight.duration - flight.age);
    }
    const clutch = board.level === 1 && board.tray.length === capacity - 1;
    return {
        board,
        result,
        clutch,
        index: 0,
        age: -delay,
        impact: 0.42,
        contacted: false,
        bodies: null
    };
}

// 同一材质内用原有落槽音高区分轻重。未拆封时不读取内部种类。
export function pressItem(p, layout, age, aiming) {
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

    // 保留离堆时的上抛，减小最后几帧的下坠速度，触底再短促回弹。
    const fall = drop * drop * (1.6 - 0.6 * drop);
    p.x = start.x + (p.x - start.x) * travel + direction * touch.arc * arc;
    p.y = start.y + (layout.trayY - start.y) * fall;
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
    const pulseStart = 2 * landing - 1;
    if (!mate || mate.z !== 10 || t < pulseStart) return;
    const pulse = Math.sin((Math.PI * (t - pulseStart)) / (1 - pulseStart));
    mate.pulse = pulse;
    mate.y -= pulse * (3 + touch.bounce * 0.5);
    mate.scale *= 1 + 0.18 * pulse;
    mate.rz += 0.1 * pulse;
    mate.light = 0.93 * pulse;
    p.light += 0.35 * pulse;
}

// 入槽声、配对高亮和回弹共用每一件的飞行进度，跨过触底帧也只响一次。
export function drawFlights(flights, poses, layout, dt, emit) {
    // 先让出新槽，再计算飞行终点。连续配对时叠加位移，仍在飞行中的物件也能平滑改道。
    for (const flight of flights) {
        if (!flight.shifted?.length) continue;
        const progress = (flight.age + dt) / (flight.duration * 0.62);
        const offset = trayStep * (1 - smooth(progress));
        for (const id of flight.shifted) {
            const p = poses.get(id);
            if (p) p.x -= offset;
        }
    }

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
        const contact = flight.duration * landing;
        if (before < contact && flight.age >= contact) emit('land', end);
        const t = clamp(flight.age / flight.duration);
        if (t === 1) {
            flights.splice(i, 1);
            i--;
            continue;
        }
        const start = platePoint(flight.tile, layout);
        end.z = 325 + i * 25;
        flyItem(end, start, flight, poses, layout, t);
        if (dt) emit('trail', end);
    }
}

function converge(poses, step, t, emit, dt, layout) {
    const target = poses.get(step.tile.id);
    const touch = themes[layout.theme ?? 'orchard'].touch;
    const draw = clamp((t - 0.12) / 0.82);
    const lift = Math.sin(draw * Math.PI);
    const u = draw * draw * (1.72 - 0.72 * draw);
    const windup = Math.sin(Math.PI * clamp(t / 0.29));
    const press = smooth((t - 0.88) / 0.12);
    target.cover = 0;
    target.scale += 0.23 * draw - windup * touch.press - press * 0.15;
    target.z = 256;
    target.rz *= 1 - draw;
    target.squash = 0.26 * press + windup * 0.13;
    target.light = 0.32 * lift + 0.9 * press;

    for (const [i, tile] of step.pair.entries()) {
        const p = poses.get(tile.id);
        const dir = i === 0 ? -1 : 1;
        p.x += (target.x - p.x + dir * 27) * u + dir * lift * 58;
        p.y += (target.y + 8 - p.y) * u - lift * 38;
        p.z = 211 + 26 * i;
        p.rz = dir * (lift * 0.55 + draw * 0.14);
        p.ry = lift * dir * 0.88;
        p.scale = 1 + 0.18 * lift;
        p.x += dir * (lift * touch.arc + windup * 6 - press * 9);
        p.y += 4 * windup - lift * 0.53 * touch.lift - press * 6;
        p.roll = dir * 2.7 * lift;
        p.squash = 0.24 * press + 0.18 * windup;
        p.light = 0.4 * windup + 0.8 * press;
        if (dt) emit('trail', p);
    }
}

function compressTray(poses, before, step, age, layout) {
    const t = clamp(age / (step.power?.returning.length ? 0.21 : 0.18));
    if (t === 1) return;
    const old = positions(before, layout);
    // 回收技能把单件从原卡槽带回堆顶，沿抛物线落下。未退回的槽位同时平移补齐。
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

// 保留起爆和回弹的速度，中段平滑放慢，青圈完整露面仍约半秒。
function motionTime(since, slow, clutch) {
    const lift = clutch ? 0.1 * smooth(since / 0.28) : 0;
    const duration = slow ? 1.4 : 1.13;
    const t = clamp((since - lift) / duration);
    return settleTime * t + (duration * blastRate - settleTime) * (t - smooth(t));
}

export function animate(turn, layout, dt, emit) {
    turn.age += dt;
    const { result, index, board, age, impact } = turn;
    const step = result.steps[index];
    const center = platePoint(step.tile, layout);
    const since = age - impact - contactTime;
    const clutch = turn.clutch && !index;
    // 先把三件压紧，触发一次短击。定格期间不启动飞散、技能或奖励。
    if (age >= impact && !turn.contacted) {
        turn.contacted = true;
        emit('contact', center, index + 1);
    }
    if (since < 0) {
        const poses = positions(board, layout);
        poses.get(step.tile.id).cover = 0;
        if (age >= 0) {
            const cue = impact - (index ? 0.22 : 0.29);
            if (age - dt < cue && age >= cue) emit(index ? 'counter' : 'sweep', center);
            converge(poses, step, clamp(age / impact), emit, turn.contacted ? 0 : dt, layout);
        }
        return { poses, center, charge: clamp(age / impact), contact: turn.contacted };
    }

    if (!turn.bodies) {
        turn.bodies = release(board, step, layout, 1 + index * 0.27 + (step.power ? 0.62 : 0));
        // 组合技的材质声由演出时钟驱动，避免与普通三消重复触发。
        const encore = index === 2 && turn.power?.skill.form === 5;
        const skillSound = Boolean(step.power) || encore;
        emit('impact', center, index + 1, skillSound);
    }
    // 接力音给爆裂的起音让位，按每一波单独触发。
    if (index && since - dt < 0.15 && since >= 0.15) emit('reward', center, index + 1);
    const slow = board.level === 1 && step.glimpse;
    const motion = motionTime(since, slow, clutch);
    const delta = motion - motionTime(since - dt, slow, clutch);
    const poses = positions(step.board, layout);
    scatter(turn.bodies, layout, poses, motion, delta, emit);
    flipGroup(board, step, poses, motion, delta, emit);
    const memory = glimpse(step, poses, motion, delta, emit);
    compressTray(poses, board, step, motion, layout);
    const burstTime = 0.076;
    if (motion < burstTime) {
        const t = motion / burstTime;
        const flare = Math.sin(t * Math.PI);
        for (const [i, tile] of [...step.pair, step.tile].entries()) {
            const dir = [-1, 1, 0][i];
            poses.set(tile.id, {
                tile,
                x: center.x + dir * (18 + t * 23),
                y: center.y + (Math.abs(dir) * 2 - 1) * t * 20,
                z: 262 + 27 * i,
                cover: 0,
                scale: (1.08 + flare * 0.18) * (1 - t * t),
                squash: 0.24 * (1 - t),
                light: 1 - t,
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
        turn.impact = 0.35;
        turn.contacted = false;
        turn.board = step.board;
        turn.index++;
        turn.bodies = null;
    }
    return { poses, center, since, focus, relay, memory, done: last && motion >= settleTime };
}
