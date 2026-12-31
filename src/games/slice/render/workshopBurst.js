import { clamp, smooth } from './jadeCast.js';
import { drawProduce } from './fruitBook.js';
import { timing } from '../config/itemTiming.js';
import { box, line, oval, finish, gradient } from '../../../utils/canvas.js';

const turn = Math.PI * 2;
const steel = '#dff8ff';
const ink = '#162938';

// 插画沿各自的机械轴心移动，火星和电弧留在接触点。
function part(ctx, produce, kind, x, y, size, angle) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    drawProduce(ctx, produce, kind, 0, 0, size);
    ctx.restore();
}

function sparks(ctx, u, count = 14) {
    if (u <= 0 || u >= 1) return;
    ctx.save();
    ctx.globalAlpha *= 1 - u;
    for (let i = 0; i < count; i++) {
        ctx.rotate(turn / count);
        const r = 14 + (74 + 25 * Math.sin(i * 15)) * u;
        const tip = [r * 0.6, 4, r, 0];
        line(ctx, tip, '#fa5b01', 5);
        line(ctx, tip, '#fff6a9', 2.6);
    }
    ctx.restore();
}

function nut(ctx, x, y, r, angle) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
        ctx.rotate(turn / 6);
        ctx.lineTo(r, 0);
    }
    ctx.closePath();
    finish(ctx, gradient(ctx, -r, r, steel, '#436083'), ink, 3);
    finish(ctx, null, steel, 1);
    oval(ctx, 0, 0, r * 0.5, r * 0.5, ink, '#a1c3d2', 2);
    ctx.restore();
}

function gear(ctx, t, spread, { kind }, produce) {
    const gap = 43 + Math.max(0, t - 0.45) ** 2 * 190;
    const angle = 5.6 * spread;
    for (const side of [-1, 1]) {
        const x = side * gap;
        ctx.save();
        ctx.translate(x * 0.63, 0);
        sparks(ctx, t * 2.6 - 0.5 - side * 0.21, 7);
        ctx.restore();
        part(ctx, produce, kind, x, 0, 43, -angle * 1.5 + 0.42);
    }
    part(ctx, produce, kind, 0, 0, 69, angle);
}

// 汽流沿喷口方向扩散。按动画时间计算位置，停帧时不抖动。
export function steam(ctx, x, y, angle, phase, strength) {
    if (strength <= 0) return;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.globalAlpha *= strength;
    for (let i = 0; i < 12; i++) {
        const u = (phase + i / 12) % 1;
        const radius = 3 + 15 * u;
        const dx = Math.sin(i * 13.2 + phase * 2) * u * 21;
        ctx.save();
        ctx.globalAlpha *= 1 - u;
        oval(ctx, dx, -92 * u, radius, radius * 1.19, '#e7faffb8', '#ffffffb0', 1.5);
        ctx.restore();
    }
    ctx.restore();
}

function piston(ctx, t, spread, { age, kind }, produce) {
    const { pistonReturn, pistonStrike } = timing;
    const pull = smooth(age / pistonReturn);
    const push = smooth((age - pistonReturn) / (pistonStrike - pistonReturn));
    const ease = smooth((age - pistonStrike) / 0.15);
    const exhaust = clamp((age - pistonReturn) / 0.18);
    ctx.rotate(-0.42);
    for (const side of [-1, 1]) {
        box(ctx, side * 29 - 4, -37, 8, 77, 2, ink, steel, 2);
        steam(ctx, side * 29, -26, side * 1.13, exhaust, Math.sin(Math.PI * exhaust) * 0.6);
    }
    const y = -16 + 36 * (pull - push) + 12 * ease;
    part(ctx, produce, kind, 0, y, 78, -0.65);
    ctx.translate(0, -45);
    sparks(ctx, age / 0.13, 7);
    sparks(ctx, (age - pistonStrike) / 0.17, 9);
}

function magnet(ctx, t, spread, { kind }, produce) {
    ctx.rotate(-0.8);
    for (const side of [-1, 1]) {
        ctx.save();
        ctx.scale(side, 1);
        for (let i = 0; i < 3; i++) {
            const r = 55 + i * 20 + Math.sin(t * 11) * 9;
            ctx.beginPath();
            ctx.moveTo(17, 20);
            ctx.bezierCurveTo(r, r, r, -r, 17, -24);
            finish(ctx, null, '#327fff', 4);
            finish(ctx, null, steel, 2);
        }
        for (let i = 0; i < 12; i++) {
            const u = Math.max(0, 1 - t * 1.7 + i * 0.047);
            const x = 19 + u * (53 + 25 * Math.sin(i * 11));
            const y = 28 + u * (i * 12 - 87);
            line(ctx, [x, y, x + 6, y + 5 * Math.cos(i * 9)], ink, 5);
            line(ctx, [x, y, x + 6, y + 5 * Math.cos(i * 9)], steel, 2.6);
        }
        ctx.restore();
    }
    part(ctx, produce, kind, 0, 0, 69, -0.04);
}

function screw(ctx, t, spread, { age, kind }, produce) {
    const u = smooth(age / timing.boltLock);
    const y = -58 + u * 56;
    const thread = u * 3;
    ctx.rotate(0.37);
    ctx.save();
    ctx.scale(0.93 + 0.07 * Math.cos(thread * turn), 1);
    part(ctx, produce, kind, 0, y, 78, -0.68);
    ctx.restore();
    for (let i = 0; i < 3; i++) {
        const level = y + 2 + ((thread + i) % 3) * 8;
        oval(ctx, 0, level, 16, 3.8, null, steel, 1.3, -0.2);
    }
    nut(ctx, 0, 25, 23, -thread * 2);
    ctx.translate(0, 18);
    sparks(ctx, (age - timing.boltLock) / 0.18, 10);
}

function bulb(ctx, t, spread, { kind, glaze: [, main, light] }, produce) {
    const power = clamp((t - 0.17) * 7);
    const radius = 30 + power * 60;
    const halo = ctx.createRadialGradient(0, 0, 0, 0, 0, radius);
    halo.addColorStop(0, '#fffff0');
    halo.addColorStop(0.47, '#ffcc2cac');
    halo.addColorStop(1, '#ffa80000');
    oval(ctx, 0, 0, radius, radius, halo);
    part(ctx, produce, kind, 0, 0, 79, -0.39);
    ctx.globalAlpha *= power;
    oval(ctx, 0, -9, 17, 17, light);
    ctx.rotate(t);
    for (let i = 0; i < 12; i++) {
        ctx.rotate(turn / 12);
        const r = power * (i % 2 ? 72 : 97);
        if (r <= 40) continue;
        line(ctx, [41, 0, r, 0], main, 7);
        line(ctx, [41, 0, r, 0], light, 4);
    }
}

function gauge(ctx, t) {
    const u = Math.min(1, t * 2.5);
    const angle = -2 + 4 * u + 0.16 * Math.sin(43 * t);
    oval(ctx, 0, 0, 45, 45, gradient(ctx, -45, 45, '#fffbe5', '#efce95'), '#7d2810', 7);
    oval(ctx, 0, 0, 45, 45, null, '#ff9121', 4);
    ctx.save();
    for (let i = -8; i <= 8; i++) {
        ctx.rotate(i * 0.25);
        line(ctx, [0, i % 2 ? -32 : -27, 0, -38], i >= 5 ? '#ee2613' : ink, 3);
        ctx.rotate(-i * 0.25);
    }
    ctx.restore();
    ctx.rotate(angle);
    line(ctx, [0, 8, 0, -35], '#db210c', 5);
    oval(ctx, 0, 0, 7, 7, ink, steel, 2);
    ctx.translate(0, -39);
    sparks(ctx, (t - 0.39) * 2.6, 9);
}

function lever(ctx, t, spread, { age }) {
    const elapsed = age - timing.leverLock;
    const on = elapsed >= 0;
    const kick = Math.sin(clamp(elapsed / 0.08) * Math.PI);
    const tilt = -0.93 + 1.86 * smooth((age - 0.025) / (timing.leverLock - 0.025)) - kick * 0.12;
    const light = on ? '#72ffab' : '#ff7b42';
    ctx.beginPath();
    ctx.arc(0, 15, 65, -2.55, -0.59);
    finish(ctx, null, ink, 9);
    finish(ctx, null, light, 3);
    if (on) {
        const power = smooth(elapsed / 0.15);
        for (const side of [-1, 1]) {
            const x = side * (39 + 47 * power);
            const circuit = [32 * side, 28, x - 13 * side, 28, x, 15, x, 15 - 34 * power];
            line(ctx, circuit, '#056748', 6);
            line(ctx, circuit, light, 2.4);
            oval(ctx, x, 15 - 34 * power, 4, 4, light, steel, 1);
        }
    }
    box(ctx, -39, 10, 78, 36, 7, gradient(ctx, 10, 46, '#bf9155', '#412d23'), ink, 3);
    box(ctx, -29, 17, 58, 10, 4, ink, '#ffde93', 2);
    for (let i = -2; i <= 2; i++) {
        box(ctx, i * 12 - 4, 32, 8, 8, 2, light, ink, 1);
    }
    ctx.translate(0, 20 + kick * 3);
    ctx.rotate(tilt);
    line(ctx, [0, 0, 0, -62], ink, 13);
    line(ctx, [0, 0, 0, -62], '#d79846', 10);
    line(ctx, [-2, 0, -2, -62], '#fff3b8', 3);
    ctx.translate(0, -64);
    if (on) oval(ctx, 0, 0, 23 + kick * 9, 23 + kick * 9, '#4eff9533', light, 2);
    oval(ctx, 0, 0, 19, 19, gradient(ctx, -17, 19, '#ff7242', '#a2070a'), '#5a1315', 2);
    oval(ctx, -5, -8, 7, 4, '#ffe9b8');
}

function induction(ctx, t, spread, { age, kind }, produce) {
    const charge = smooth(age / timing.coilArc);
    const pulse = (age - timing.coilArc) / 0.13;
    ctx.rotate(-0.78);
    drawProduce(ctx, produce, kind, 0, 0, 83);
    ctx.save();
    ctx.globalAlpha *= 1 - smooth(pulse / 1.85);
    for (let i = -2; i <= 2; i++) {
        const r = 26 + 25 * (1 - charge) + 4 * Math.cos(i);
        const y = i * (18 - 9 * charge);
        oval(ctx, 0, y, r, 9, null, '#fd8719', 4);
        oval(ctx, 0, y, r, 9, null, steel, 1.5);
    }
    ctx.restore();
    if (pulse < 0) return;
    const r = 34 + 69 * smooth(pulse / 2);
    if (pulse < 2) oval(ctx, 0, 0, r, r * 0.73, null, '#89f9ff', 4 * (1 - pulse / 2));
    if (pulse >= 1) return;
    ctx.globalAlpha *= 1 - pulse;
    for (const side of [-1, 1]) {
        const arc = [0, -31, 25, -43, 23, -26, 58, -20, 40, 2, 52, 11, 20, 12, 0, 33];
        ctx.scale(-1, 1);
        line(ctx, arc, '#117cff', 10);
        line(ctx, arc, '#78ebff', 6);
        line(ctx, arc, '#f8ffff', 2.6);
    }
}

function key(ctx, t, spread, { age, kind, glaze: [edge, main, light] }, produce) {
    const { keyFirst, keyNext, keyRelease } = timing;
    const step =
        smooth(age / keyFirst) + smooth((age - keyFirst - 0.041) / (keyNext - keyFirst - 0.041));
    const unwind = clamp((age - keyRelease) / 0.26);
    const rotation = unwind * unwind * 10;
    const tension = step * (1 - unwind) * 0.5;

    // 两个小齿轮在上劲时保持静止，松开后由中间的发条反向带动。
    for (const side of [-1, 1]) {
        const x = side * 53;
        const y = side * 28;
        part(ctx, produce, 0, x, y, 61, 0.28 + rotation * 1.42);
        oval(ctx, x, y, 5, 5, main, edge, 1.5);
    }
    oval(ctx, 0, 0, 37, 37, ink, edge, 6);
    oval(ctx, 0, 0, 37, 37, null, light, 1.5);
    ctx.save();
    ctx.rotate(-rotation);
    ctx.beginPath();
    for (let i = 0; i <= 84; i++) {
        const u = i / 84;
        const a = turn * (2.4 + 1.65 * tension) * u;
        const r = 34 - 26 * u;
        ctx.lineTo(r * Math.cos(a), r * Math.sin(a));
    }
    finish(ctx, null, main, 4);
    finish(ctx, null, light, 1.5);
    ctx.restore();
    sparks(ctx, (age - keyFirst) / 0.105, 6);
    sparks(ctx, (age - keyNext) / 0.12, 7);
    ctx.rotate(-1.5 + step * 1.22 - rotation);
    part(ctx, produce, kind, 0, -29, 84, -0.51);
}

function spring(ctx, t, spread, { glaze: [edge, main, light] }) {
    const release = Math.max(0, t - 0.27);
    // 压缩、弹起后逐步减小振幅，保持每圈之间都有间距。
    const compression = 7 * clamp(t / 0.27);
    const rebound = 10 * clamp(release * 9) + 13 * Math.sin(release * 16) * Math.exp(-4 * release);
    const step = 11 - compression + rebound;
    const top = 33 - 5 * step;
    ctx.rotate(-0.25);
    for (let i = 0; i <= 5; i++) {
        const y = 33 - i * step;
        oval(ctx, 0, y, 23, 8, null, edge, 8, -0.19);
        oval(ctx, 0, y, 23, 8, null, main, 5, -0.19);
        oval(ctx, 0, y - 1, 23, 8, null, light, 1.8, -0.19);
    }
    box(ctx, -30, top - 12, 60, 8, 3, steel, ink, 2);
    if (release > 0) {
        for (const x of [-35, 35]) line(ctx, [x, top + 42, x, top - 12], light, 3);
    }
}

function boiler(ctx, t, spread, { age, kind }, produce) {
    const pressure = smooth(age / timing.valveLeft);
    const y = 13 - 6 * pressure + 5 * smooth((age - timing.valveLeft) / 0.22);
    for (const side of [-1, 1]) {
        const start = side < 0 ? timing.valveLeft : timing.valveRight;
        const u = clamp((age - start) / 0.31);
        if (u <= 0 || u >= 1) continue;
        const strength = smooth(u * 6) * (1 - smooth((u - 0.3) / 0.7));
        steam(ctx, side * 29, y - 14, side * 0.87, 1.63 * u, strength);
        ctx.save();
        ctx.translate(side * (25 + 57 * u), y - 12 - 52 * u);
        ctx.rotate(side * 0.87);
        oval(ctx, 0, 0, 9 + 21 * u, 5 + 9 * u, null, steel, 2.5 * (1 - u));
        ctx.restore();
    }
    drawProduce(ctx, produce, kind, 0, y, 85 + 6 * pressure);
}

function fan(ctx, t, spread, { age, kind, glaze: [, main, light] }, produce) {
    // 速度按半个周期升降，风痕跟着转速拉长，滑停时收回。
    const u = clamp((age - timing.fanStart) / 0.44);
    const speed = Math.sin(Math.PI * u) ** 2;
    const angle = turn * (2 * u + 0.21 * spread) - 2 * Math.sin(turn * u);
    ctx.rotate(angle);
    if (speed > 0) {
        ctx.save();
        ctx.globalAlpha *= Math.sqrt(speed);
        for (let i = 0; i < 4; i++) {
            ctx.rotate(turn / 4);
            for (let j = 0; j < 3; j++) {
                const r = 42 + speed * 12 + j * 11;
                const start = -0.35 - (1.09 - j * 0.24) * speed;
                ctx.beginPath();
                ctx.arc(0, 0, r, start, 0.06);
                finish(ctx, null, main, 6 - 2 * j);
                finish(ctx, null, light, 3 - j);
            }
        }
        ctx.restore();
    }
    drawProduce(ctx, produce, kind, 0, 0, 94);
}

export const workshopBursts = [
    gear,
    piston,
    magnet,
    screw,
    bulb,
    gauge,
    lever,
    induction,
    key,
    spring,
    boiler,
    fan
];
