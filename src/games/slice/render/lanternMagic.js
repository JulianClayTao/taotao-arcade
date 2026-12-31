import { center } from './layout.js';
import { tau, clamp, smooth } from './jadeCast.js';
import { drawProduce } from './fruitBook.js';
import { drawSpirit } from './jadeWings.js';
import { drawRam } from './lanternRam.js';
import { glint } from './motifBurst.js';
import { box, line, oval, label, finish, gradient } from '../../../utils/canvas.js';

const pearl = '#fffbe2';
const amber = '#ffae26';
const scarlet = '#f13514';
const red = '#971a15';
const sea = '#5ef4dc';
const gold = '#ffe278';
const sides = [-1, 1];

export function glow(ctx, x, y, r, tint, strength = 1) {
    if (!strength || r < 0.2) return;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, pearl);
    g.addColorStop(0.17, tint + 'ee');
    g.addColorStop(0.51, tint + '6d');
    g.addColorStop(1, tint + '00');
    ctx.save();
    ctx.globalAlpha *= strength;
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
    ctx.restore();
}

export function sparks(ctx, x, y, q, r, count, tint, seed = 0) {
    if (q <= 0 || q >= 1) return;
    const u = q * (2 - q);
    ctx.save();
    ctx.globalAlpha *= 1 - q * q;
    for (let i = 0; i < count; i++) {
        const a = 2.4 * i + seed;
        const d = r * u * (0.79 + 0.28 * Math.cos(i * 4.53));
        const dx = Math.cos(a),
            dy = Math.sin(a);
        const px = x + d * dx,
            py = y + d * dy + r * q * q * 0.51;
        const size = (1 - q) * r * 0.15;
        if (i % 3 === 0) glint(ctx, px, py, 1 + size * 0.18, 1 + size * 0.42, pearl);
        else
            line(
                ctx,
                [px, py, px - size * dx, py - size * dy],
                i % 2 ? tint : gold,
                0.8 + 1.3 * (1 - q)
            );
    }
    ctx.restore();
}

// 同一条二次曲线驱动灯火和光丝末端。尾迹不依赖帧率或上一帧缓存的位置。
function arc(from, to, q, bend, lift) {
    const k = q * (1 - q) * 4;
    return {
        x: from.x + (to.x - from.x) * q + k * bend,
        y: from.y + (to.y - from.y) * q - k * lift
    };
}

function filament(ctx, from, to, q, bend, lift, color) {
    const p = arc(from, to, q, bend, lift);
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.quadraticCurveTo(
        from.x + ((to.x - from.x) * 0.5 + 2 * bend) * q,
        from.y + ((to.y - from.y) * 0.5 - 2 * lift) * q,
        p.x,
        p.y
    );
    finish(ctx, null, color + '35', 8);
    finish(ctx, null, color + 'b6', 3.8);
    finish(ctx, null, pearl, 1.35);
    return p;
}

function mark(ctx, p, age, color) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(age * 2);
    for (let i = 0; i < 3; i++) {
        ctx.rotate(tau / 3);
        ctx.beginPath();
        ctx.arc(0, 0, 28, -0.83, 0.86);
        finish(ctx, null, '#662107a5', 4);
        finish(ctx, null, color, 2.2);
        glint(ctx, 28, 0, 3, 6, pearl);
    }
    ctx.restore();
}

export function lamp(ctx, x, y, size, sway) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size, size);
    ctx.rotate(sway);
    glow(ctx, 0, 17, 50, scarlet, 0.72);
    oval(ctx, 0, 16, 20, 16, red, gold, 1.7);
    const panel = gradient(ctx, 1, 32, '#ae0c0d', '#b21202');
    panel.addColorStop(0.27, '#ff4d19');
    panel.addColorStop(0.54, '#ff9f39');
    for (const width of [16, 10, 4]) oval(ctx, 0, 16, width, 16, panel, amber, 1);
    for (const offset of [0, 30]) box(ctx, -9, offset, 18, 4, 1, amber, red, 1);
    line(ctx, [0, 34, 0, 42], gold, 1.7);
    oval(ctx, 0, 40, 2.2, 2.5, amber);
    ctx.beginPath();
    ctx.moveTo(0, 43);
    ctx.quadraticCurveTo(0, 48, -5, 55);
    ctx.lineTo(5, 55);
    ctx.closePath();
    finish(ctx, scarlet, amber, 0.6);
    glint(ctx, 0, 16, 7, 10, pearl);
    ctx.restore();
}

function lightStreet(ctx, frame, layout, targets) {
    const { x, y, t, age } = frame;
    const base = Math.max(125, layout.cy - layout.ry - 39);
    const rise = smooth(t / 0.36);
    const drift = smooth((t - 0.6) / 0.37);
    const lamps = [];
    for (let i = -2; i <= 2; i++) {
        const a = age * 4 + i;
        const u = x + (center + i * 68 - x) * rise + Math.sin(a) * 6 * rise;
        const v = y + (base - 12 * i * i - y) * rise - Math.sin(t * 6) * 9 - drift * (62 + i * 6);
        lamps.push({ x: u, y: v });
    }
    const rope = [];
    for (const p of lamps) rope.push(p.x, p.y);
    line(ctx, rope, red, 3);
    line(ctx, rope, amber, 1.1);
    for (const [i, p] of targets.entries()) {
        const source = lamps[(2 + 2 * i) % 5];
        const q = smooth((t - 0.1 - 0.035 * i) / 0.26);
        if (!q) continue;
        const point = filament(ctx, source, p, q, 14 * (i - 1), -12, amber);
        glow(ctx, point.x, point.y, 54, amber, q === 1 ? 0.16 : 0.44);
        if (q === 1) mark(ctx, p, age, gold);
    }
    for (const [i, p] of lamps.entries()) {
        const size = 1.32 - Math.abs(i - 2) * 0.2;
        lamp(ctx, p.x, p.y, size * (1 - drift * 0.44), 0.19 * Math.sin(7 * age + i));
    }
}

function portal(ctx, x, y, spread, age) {
    if (!spread) return;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(spread, spread);
    const post = ctx.createLinearGradient(-6, 0, 6, 0);
    post.addColorStop(0, red);
    post.addColorStop(0.5, scarlet);
    post.addColorStop(1, red);
    for (const side of sides) {
        ctx.save();
        ctx.translate(side * 49, 0);
        box(ctx, -6, -60, 12, 83, 4, post, gold, 1.35);
        for (const py of [-55, -35, 13]) box(ctx, -10, py, 20, 6, 2, amber, pearl, 0.9);
        ctx.restore();
        lamp(ctx, side * 66, -42, 0.45, Math.sin(age * 10) * 0.26);
    }
    for (const py of [-58, -48]) {
        ctx.beginPath();
        ctx.moveTo(-80, py - 14);
        ctx.quadraticCurveTo(0, py + 12, 80, py - 14);
        ctx.quadraticCurveTo(72, py, 55, py + 1);
        ctx.quadraticCurveTo(0, py + 8, -55, py + 1);
        ctx.quadraticCurveTo(-70, py, -80, py - 14);
        finish(ctx, py === -48 ? red : '#095758', gold, 1.45);
    }
    oval(ctx, 0, -59, 14, 14, '#971f08', gold, 1.8);
    glint(ctx, 0, -59, 8, 11, pearl);
    ctx.restore();
}

// 对子还在槽里时从两件之间起跳，破封前只用槽内可见的同款判断起跳点。
function koiStart(poses, layout, top, pair) {
    const first = new Map();
    const y = layout.trayY - 9;
    for (const p of poses.values()) {
        if (!pair || p.z !== 10 || p.y !== layout.trayY || !p.tile) continue;
        const kind = p.tile.kind;
        if (top && top.tile.kind !== kind) continue;
        if (first.has(kind)) return { x: (first.get(kind) + p.x) / 2, y };
        first.set(kind, p.x);
    }
    return { x: center, y };
}

function koiLeap(ctx, frame, layout, poses, targets) {
    const { age, t, x, y, power } = frame;
    const top = poses.get(power.assist);
    const start = koiStart(poses, layout, top, power.pair || top);
    const side = x > center ? -1 : 1;
    const end = top || targets[0] || { x: center + side * 130, y: layout.cy - 100 };
    const approach = t < 0.51;
    const u = approach ? t / 0.51 : (t - 0.51) / 0.49;
    const from = approach ? start : frame;
    const to = approach ? frame : end;
    const inlet = Math.max(-83, Math.min(83, center - (start.x + x) / 2 - side * 34));
    const bend = approach ? inlet : side * 37;
    const lift = approach ? 22 : Math.min(121, (end.y + y) * 0.5 - 87);
    const q = smooth(u);
    if (!approach) filament(ctx, start, frame, 1, inlet, 22, sea);
    const p = filament(ctx, from, to, q, bend, lift, sea);
    const prev = arc(from, to, q - 0.025, bend, lift);
    portal(ctx, x, y, smooth(t * 4) * (1 - smooth((t - 0.58) / 0.32)), age);
    if (t > 0.62 && (top || targets[0])) mark(ctx, end, age, sea);
    for (let i = 0; i < 16; i++) {
        const step = (i * 0.618 + age * 2) % 1;
        const r = 17 + 11 * step;
        const a = age * 5 + i * 4;
        oval(
            ctx,
            p.x + Math.cos(a) * r,
            p.y + Math.sin(a) * r,
            r * 0.15,
            r * 0.12,
            '#beffff3d',
            sea,
            1
        );
    }
    ctx.save();
    ctx.translate(p.x, p.y);
    // 跃门前后用同一段上仰动作衔接两条弧线，避免切向角度骤变。
    const tangent = Math.atan2(p.y - prev.y, p.x - prev.x);
    const turn = smooth(Math.abs(t - 0.51) / 0.14);
    const angle = Math.atan2(Math.sin(tangent) * turn + turn - 1, Math.cos(tangent) * turn);
    ctx.rotate(angle);
    const size = 0.47 + 0.74 * Math.sin(Math.PI * t);
    ctx.scale(size, size);
    glow(ctx, 0, 0, 67, amber, 0.69);
    drawSpirit(ctx, 0, age, 1);
    ctx.restore();
}

export function coin(ctx, x, y, angle, size) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle * 0.3);
    ctx.scale(size * (0.12 + Math.abs(Math.cos(angle)) * 0.88), size);
    oval(ctx, 0, 2, 10, 10, '#ae4e0f', amber, 1);
    oval(ctx, 0, 0, 10, 10, gold, '#fff3a0', 1.1);
    oval(ctx, 0, 0, 8.5, 8.5, amber, '#da7916', 1);
    box(ctx, -3, -3, 6, 6, 0.6, '#ab3a0b', pearl, 1.6);
    glint(ctx, 5, -7, 3, 4, pearl);
    ctx.restore();
}

function mint(ctx, frame, targets, produce) {
    const { age, t, x, y } = frame;
    const rise = smooth(t / 0.25);
    const fall = clamp((t - 0.25) / 0.27);
    const rebound = clamp((t - 0.52) / 0.25);
    const height = Math.min(187, y - 108);
    const py = y - 12 - height * (rise - fall * fall) - Math.sin(rebound * Math.PI) * 33;
    const px = x + (center - x) * 0.46 * (rise - fall);
    const size = (0.26 + rise * 0.74) * (1 - smooth((t - 0.54) * 4));
    const squash = Math.pow(1 - rebound, 4) * fall * 0.25;
    for (let i = 0; i < 36; i++) {
        const q = (t - (i < 15 ? 0.045 : 0.49) - 0.047 * (i % 4)) / 0.58;
        if (q <= 0 || q >= 1) continue;
        const dx = 172 * Math.cos(2.34 * i);
        const h = (i < 15 ? 94 : 165) * (1 + 0.37 * Math.sin(i * 4));
        const u = x + dx * q;
        const v = y + q * 49 - 4 * h * q * (1 - q);
        coin(ctx, u, v, age * 11 + i, (0.85 + 0.32 * Math.cos(i * 13)) * Math.sin(Math.PI * q));
    }
    if (size > 0) {
        ctx.save();
        ctx.translate(px, py);
        ctx.scale(size * (1 + squash), size * (1 - squash));
        ctx.rotate(0.27 * Math.sin(t * 12) * rise * (1 - fall));
        glow(ctx, 0, 0, 103, amber, 0.74);
        drawProduce(ctx, produce, 7, 0, 0, 111);
        glint(ctx, -27, -26, 10, 17, pearl);
        ctx.restore();
    }
    if (t < 0.52) return;
    for (const [i, p] of targets.entries()) {
        const q = clamp((t - 0.52 - i * 0.035) / 0.19);
        const tip = arc(frame, p, q, sides[i % 2] * 25, 42);
        coin(ctx, tip.x, tip.y, age * 18 + i, 1.2 * Math.sin(Math.PI * q));
        if (q > 0.75) mark(ctx, p, age, gold);
    }
}

export function cracker(ctx, x, y, angle) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    const tube = ctx.createLinearGradient(-7, 0, 7, 0);
    tube.addColorStop(0, red);
    tube.addColorStop(0.5, scarlet);
    tube.addColorStop(0.65, '#ffa356');
    tube.addColorStop(1, red);
    box(ctx, -7, -2, 14, 30, 3, tube, '#e95914', 1);
    for (const py of [3, 23]) box(ctx, -6.5, py, 13, 2, 1, gold);
    oval(ctx, 0, 0, 7, 3, '#65090b', amber, 1.4);
    box(ctx, -3, 10, 6, 6, 1, gold, red, 0.7);
    ctx.restore();
}

function firecrackers(ctx, frame, targets, produce) {
    const { age, t, x, y } = frame;
    const extend = smooth(t * 5);
    const flame = clamp((t - 0.19) / 0.33);
    if (frame.skill.secret && t > 0.34) {
        for (let i = -1; i <= 1; i++) {
            const angle = i * 0.49;
            const start = { x: x + i * 22, y: y - 15 };
            const q = clamp((t - 0.52 - Math.abs(i) * 0.04) / 0.24);
            const end = { x: center + 127 * i, y: 70 + 24 * Math.abs(i) };
            ctx.save();
            ctx.translate(start.x, start.y);
            ctx.rotate(angle);
            const size = 54 * smooth((t - 0.34) * 6) * (1 - q * q);
            if (size > 0) drawProduce(ctx, produce, 10, 0, 0, size);
            ctx.restore();
            if (q > 0 && q < 1) {
                const tip = filament(ctx, start, end, q, i * 21, 31, i ? scarlet : gold);
                glow(ctx, tip.x, tip.y, 33, amber);
                glint(ctx, tip.x, tip.y, 9, 17, pearl);
            }
            sparks(
                ctx,
                end.x,
                end.y,
                (t - 0.76 - Math.abs(i) * 0.04) * 5,
                88,
                27,
                i ? scarlet : gold,
                i + 1
            );
        }
    }
    const strand = (q) => ({
        x: x + Math.sin(12 * age + 6 * q) * 13 * q + (center - x) * 0.38 * q,
        y: y - Math.min(165, y - 67) * q * extend
    });
    const rope = [x, y];
    for (let i = 0; i < 12; i++) {
        const q = (i + 1) / 12;
        const p = strand(q);
        const delay = (1 - q) * 0.33 + 0.19;
        if (t > delay) {
            sparks(ctx, p.x, p.y, (t - delay) * 6, 54, 10, scarlet, i);
            continue;
        }
        rope.push(p.x, p.y);
        const side = sides[i % 2];
        const dx = side * (6 + extend * 12);
        line(ctx, [p.x, p.y, p.x + dx, p.y + 3], gold, 2);
        cracker(ctx, p.x + dx, p.y + 3, -side * (0.62 + 0.32 * Math.sin(i + age * 12)));
    }
    const fuse = strand(1 - flame);
    rope.push(fuse.x, fuse.y);
    line(ctx, rope, red, 4.7);
    line(ctx, rope, gold, 1.7);
    if (t < 0.54) {
        glow(ctx, fuse.x, fuse.y, 52, amber);
        glint(ctx, fuse.x, fuse.y, 11, 24, pearl);
    }
    // 爆竹的火线依次串到实际被拆开的物件上。
    let previous = frame;
    for (const [i, p] of targets.entries()) {
        const delay = t - 0.52 - i * 0.05;
        if (delay <= 0) break;
        const tip = filament(ctx, previous, p, smooth(delay * 20), 0, 26, scarlet);
        glow(ctx, tip.x, tip.y, 26, scarlet);
        sparks(ctx, p.x, p.y, (delay - 0.05) * 4, 60, 15, amber, i);
        previous = p;
    }
    for (let i = 0; i < 44; i++) {
        const q = (t - 0.19 - (i % 12) * 0.03) / 0.48;
        if (q <= 0 || q >= 1) continue;
        const p = strand(1 - (i % 12) / 12);
        const u = p.x + Math.cos(i * 4) * q * 122;
        const v = p.y + q * q * 160 - 74 * q * Math.sin(i);
        ctx.save();
        ctx.translate(u, v);
        ctx.rotate(i + age * 11);
        ctx.globalAlpha *= 1 - q * q;
        ctx.fillStyle = i % 4 ? scarlet : gold;
        ctx.fillRect(-3, -2, 9, 3 + Math.cos(i + age * 12) * 2);
        ctx.restore();
    }
}

export function envelope(ctx, x, y, size, tilt, open) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(tilt);
    ctx.scale(size, size);
    box(ctx, -24, -32, 48, 65, 4, gradient(ctx, -32, 30, scarlet, '#c3100d'), gold, 1.4);
    const fold = 26 - 43 * open;
    ctx.beginPath();
    ctx.moveTo(-24, -30);
    ctx.quadraticCurveTo(0, -30 + fold, 24, -30);
    finish(ctx, red, amber, 1.6);
    if (open) {
        box(ctx, -20, -26 - 20 * open, 40, 41, 3, gradient(ctx, -40, 10, pearl, amber), gold, 2);
        box(ctx, -23, -19, 46, 47, 2, '#d81b0c');
    }
    oval(ctx, 0, 4, 16, 16, '#ad1d0d', gold, 1.2);
    label(ctx, '福', 0, 5, 23, gold, 900);
    line(ctx, [-16, 25, 16, 25], amber, 1.5);
    ctx.restore();
}

function hongbao(ctx, frame, layout, targets) {
    const { x, y, t, age } = frame;
    for (let i = 0; i < 7; i++) {
        const q = (t - 0.063 * i) / 0.68;
        if (q < 0 || q > 1) continue;
        const u = 28 + ((i * 139) % 341) + 22 * Math.sin(i + q * 8);
        const v = 54 + q * (layout.trayY - 105);
        const angle = Math.cos(i + q * 7);
        const size = (0.38 + 0.15 * Math.sin(2 * i)) * Math.sin(q * Math.PI);
        envelope(ctx, u, v, size, angle * 0.76, 0);
    }
    const fall = smooth(t / 0.35);
    const source = {
        x: center + (x - center) * fall + Math.sin(t * 12) * 26 * (1 - fall),
        y: 72 + (y - 72) * fall
    };
    const collect = smooth((t - 0.32) / 0.2);
    const open = smooth((t - 0.39) / 0.13);
    for (const [i, p] of (targets.length ? targets : [frame]).entries()) {
        const side = sides[i % 2];
        const destination = { x: Math.min(360, Math.max(30, p.x + side * 27)), y: p.y - 41 };
        const tip = arc(source, destination, collect, side * 33, 15);
        const size = (1.32 - collect * 0.54) * (1 - smooth((t - 0.69) / 0.23));
        if (size > 0) {
            glow(ctx, tip.x, tip.y, 76 * size, scarlet, 0.56);
            envelope(ctx, tip.x, tip.y, size, 0.24 * Math.sin(age * 6), open);
            glint(ctx, tip.x, tip.y - size * (23 + 15 * open), 9, 15, pearl);
        }
        if (t > 0.41) {
            const q = smooth((t - 0.41) / 0.11);
            filament(ctx, tip, p, q, side * 12, 17, amber);
            if (q === 1) mark(ctx, p, age, gold);
            if (t > 0.52) {
                const v = arc(p, frame, smooth((t - 0.52) / 0.41), -side * 58, 48);
                coin(ctx, v.x, v.y, age * 13, 0.83);
            }
        }
    }
}

function silkTrail(ctx, frame, hoof, side, index) {
    const bend = -side * (55 - index * 8);
    const lift = 19 + index * 10;
    filament(ctx, frame, hoof, 1, bend, lift, amber);
    for (let i = 0; i < 35; i++) {
        const q = (i * 0.618 + frame.age * 0.86) % 1;
        const p = arc(frame, hoof, q, bend, lift);
        const spread = (1 - q) * (14 + (i % 7) * 5);
        const a = frame.age * 5 + i * 13;
        const px = p.x + Math.cos(a) * spread;
        const py = p.y + Math.sin(a) * spread;
        const r = 1.9 + 1.25 * Math.sin(frame.age * 9 + i);
        if (i % 4 === 0) glint(ctx, px, py, r, r * 2, pearl);
        else oval(ctx, px, py, r * 0.55, r * 0.55, i % 2 ? gold : amber);
    }
}

function ramProcession(ctx, frame, layout, targets) {
    const { x, t, age } = frame;
    const side = x > center ? -1 : 1;
    // 踏空后，金色星芒从真实爆点向已确定的目标依次散开。
    for (const [i, p] of targets.entries()) {
        const q = clamp((t - 0.52 - i * 0.021) * 4.4);
        if (q === 0 || q === 1) continue;
        const k = smooth(q);
        const tip = arc(frame, p, k, 14 * sides[i % 2], 23);
        glow(ctx, tip.x, tip.y, 22, amber, Math.sin(Math.PI * q));
        glint(ctx, tip.x, tip.y, 4, 9, pearl);
        sparks(ctx, p.x, p.y, (q - 0.74) / 0.26, 29, 8, gold, i);
    }
    // 起跳点跟随玩家选择。三盏羊灯在空中展开，靠边起跳也不会飞出屏外。
    for (let i = 2; i >= 0; i--) {
        const rise = smooth((t - 0.02 - 0.06 * i) / (0.24 + 0.07 * i));
        if (!rise) continue;
        const departure = smooth((t - 0.67) / 0.33);
        const phase = age * 9 + i * 1.59;
        const destination = {
            x: center + side * ([65, -44, -119][i] + (t - 0.48) * 90),
            y: Math.max(133, layout.height * 0.172) + i * 27 + 6 * Math.sin(phase) - departure * 54
        };
        const p = arc(frame, destination, rise, -29 * side, 11);
        const size = [0.95, 0.58, 0.39][i] * (0.18 + 0.82 * rise) * (1 - departure * 0.5);
        const hoof = { x: p.x - 46 * size * side, y: p.y + 37 * size };
        silkTrail(ctx, frame, hoof, side, i);
        glow(ctx, p.x, p.y, 107 * size, amber, 0.64);
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.scale(size * side, size);
        ctx.rotate((rise - 1) * 0.61 - 0.14 * departure);
        drawRam(ctx, phase, 0.5 + 0.46 * Math.cos(phase));
        ctx.restore();
    }
    const pulse = Math.sin(clamp((t - 0.11) / 0.8) * Math.PI);
    glow(ctx, frame.x, frame.y, 43 * pulse, amber, 0.82);
    glint(ctx, frame.x, frame.y, 24 * pulse, 13 * pulse, pearl);
}

function impact(ctx, frame) {
    const { x, y, t, form, flash } = frame;
    const q = clamp((t - 0.52) * 3.2);
    const color = [amber, sea, gold, scarlet, scarlet, amber][form];
    if (flash > 0.02) glow(ctx, x, y, 119, color, flash * 0.8);
    if (q === 0 || q === 1) return;
    const r = 141 * q * (2 - q);
    ctx.save();
    ctx.globalAlpha *= (1 - q) * (1 - q);
    oval(ctx, x, y, r, r * 0.83, null, color, 10);
    oval(ctx, x, y, r + 6, r * 0.83 + 6, null, pearl, 2);
    ctx.restore();
    sparks(ctx, x, y, q, 136, 40, color);
}

export function lanternMagic(ctx, frame, layout, poses, art) {
    const { fade, form, power } = frame;
    if (!fade) return;
    const ids = power.returning?.length ? power.returning : power.targets;
    const targets = ids.map((id) => poses.get(id)).filter(Boolean);
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;
    ctx.globalAlpha *= fade;
    if (form === 0) lightStreet(ctx, frame, layout, targets);
    if (form === 1) koiLeap(ctx, frame, layout, poses, targets);
    if (form === 2) mint(ctx, frame, targets, art.produce);
    if (form === 3) firecrackers(ctx, frame, targets, art.produce);
    if (form === 4) hongbao(ctx, frame, layout, targets);
    if (form === 5) ramProcession(ctx, frame, layout, targets);
    impact(ctx, frame);
    ctx.restore();
}
