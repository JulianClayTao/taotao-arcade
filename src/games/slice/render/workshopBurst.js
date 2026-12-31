import { clamp } from './jadeCast.js';
import { drawProduce } from './fruitBook.js';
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

function wrench(ctx, t, spread, { kind }, produce) {
    const step = clamp(t * 3) + clamp(t * 3 - 1.47);
    const angle = -0.47 + step * 1.46;
    sparks(ctx, (t - 0.33) * 2.6);
    ctx.rotate(angle);
    part(ctx, produce, kind, -28, 27, 103, 0);
    nut(ctx, 0, 0, 16, 0);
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

function screw(ctx, t, spread, { kind }, produce) {
    const u = Math.min(1, t * 2.4);
    const y = -69 + u * 68;
    ctx.rotate(0.37);
    ctx.save();
    ctx.scale(0.88 + 0.12 * Math.sin(u * 31), 1);
    part(ctx, produce, kind, 0, y, 74, -0.68);
    ctx.restore();
    for (let i = 0; i < 3; i++) {
        const level = y + 9 + i * 9;
        oval(ctx, 0, level, 26, 5, null, steel, 1.6, Math.sin(t * 21) * 0.19);
    }
    sparks(ctx, (t - 0.42) * 2);
    nut(ctx, 0, 25, 23, -8 * spread);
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

function robot(ctx, t, spread, { kind, glaze: [edge, main, light] }, produce) {
    part(ctx, produce, kind, 0, -10, 68, 0);
    const y = 118 * spread - 56;
    const w = 37 + 44 * spread;
    for (let i = -5; i <= 5; i++) {
        const x = i * 13;
        const h = y - 9 - 23 * (1 + Math.cos(i * 43 + t * 15));
        box(ctx, x - 4, h, 8, 8, 1, main, light, 1);
    }
    box(ctx, -w, y - 31, w * 2, 31, 2, gradient(ctx, y - 31, y, '#19ffe200', '#0cfdfc99'));
    line(ctx, [-w, y, w, y], edge, 7);
    line(ctx, [-w, y, w, y], light, 3);
}

function battery(ctx, t, spread, { glaze: [edge, main, light] }) {
    box(ctx, -10, -41, 20, 9, 2, steel, ink, 2);
    box(ctx, -23, -33, 46, 70, 6, ink, steel, 3);
    for (let i = 0; i < 5; i++) {
        const active = t > i * 0.093;
        box(ctx, -17, 20 - 12 * i, 34, 9, 2, active ? main : edge, active ? light : edge, 1);
    }
    if (t < 0.38) return;
    for (const side of [-1, 1]) {
        ctx.scale(-1, 1);
        ctx.beginPath();
        ctx.moveTo(18, -19);
        for (let j = 1; j <= 7; j++) {
            const phase = Math.floor(20 * t) + side + j * 2.4;
            ctx.lineTo(18 + j * 11, -16 + j * 3 + Math.sin(phase) * 19);
        }
        finish(ctx, null, '#117cff', 9);
        finish(ctx, null, '#78ebff', 5);
        finish(ctx, null, '#f8ffff', 2.3);
    }
}

function key(ctx, t, spread, { kind, glaze: [edge, main, light] }, produce) {
    const lift = clamp((t - 0.36) * 5);
    ctx.save();
    ctx.translate(-12, -16 - 20 * lift);
    ctx.rotate(-lift * 0.8);
    ctx.beginPath();
    ctx.moveTo(0, 2);
    ctx.arc(13, -14, 13, Math.PI, turn);
    ctx.lineTo(26, 2);
    finish(ctx, null, ink, 12);
    finish(ctx, null, steel, 7);
    ctx.restore();
    box(ctx, -27, -20, 54, 39, 6, gradient(ctx, -20, 19, light, main), edge, 3);
    oval(ctx, 0, 0, 9, 9, ink);
    sparks(ctx, (t - 0.38) * 2.2);
    ctx.rotate(1.9 * lift);
    part(ctx, produce, kind, 0, 27, 75, 2.61);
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

function hammer(ctx, t, spread, { kind }, produce) {
    const swing = Math.min(1, t / 0.29);
    const bounce = Math.sin(Math.PI * clamp((t - 0.29) * 2)) * 0.37;
    const angle = -1.59 + 1.62 * swing * swing - bounce;
    box(ctx, -48, 20, 96, 16, 4, gradient(ctx, 20, 36, steel, ink), ink, 2);
    box(ctx, -29, 36, 58, 13, 2, ink, steel, 1);
    ctx.save();
    ctx.translate(34, -36);
    ctx.rotate(-angle);
    part(ctx, produce, kind, -17, 21, 91, -2.54);
    ctx.restore();
    ctx.translate(-12, 18);
    sparks(ctx, (t - 0.29) * 1.85, 19);
    if (t > 0.29) oval(ctx, 0, 0, 120 * (t - 0.29), 10, null, steel, 3);
}

function fan(ctx, t, spread, { kind, glaze: [, main, light] }, produce) {
    const angle = 17 * t * t;
    ctx.rotate(angle);
    for (let i = 0; i < 3; i++) {
        ctx.rotate(turn / 3);
        for (let j = 0; j < 2; j++) {
            ctx.beginPath();
            ctx.arc(0, 0, 39 + 29 * spread + j * 10, -1.59 * spread, 0.17);
            finish(ctx, null, main, 6 - 3 * j);
            finish(ctx, null, light, 3 - 2 * j);
        }
    }
    drawProduce(ctx, produce, kind, 0, 0, 91);
}

export const workshopBursts = [
    gear,
    wrench,
    magnet,
    screw,
    bulb,
    gauge,
    robot,
    battery,
    key,
    spring,
    hammer,
    fan
];
