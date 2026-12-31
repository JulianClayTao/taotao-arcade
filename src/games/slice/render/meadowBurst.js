import { tau, clamp } from './jadeCast.js';
import { drawProduce } from './fruitBook.js';
import { line, oval, finish, gradient } from '../../../utils/canvas.js';

const ivory = '#fff9df';
const mint = '#a9ed77';

// 小图案共用 20 像素的局部坐标，在消除、场景回响和技能轨迹中保持相同的比例。
export function paw(ctx, color) {
    ctx.beginPath();
    ctx.moveTo(0, 7.7);
    ctx.bezierCurveTo(-13, 12, -5, -2.5, 0, -1.4);
    ctx.bezierCurveTo(5, -2.5, 13, 12, 0, 7.7);
    finish(ctx, color, ivory, 1.2);
    for (const sign of [-1, 1]) {
        oval(ctx, sign * 3.1, -6, 2.25, 3.1, color, ivory, 1, sign * 0.18);
        oval(ctx, sign * 8.2, -2, 2, 2.8, color, ivory, 1, sign * 0.44);
    }
}

export function daisy(ctx, color) {
    for (let i = 0; i < 5; i++) {
        ctx.rotate(tau / 5);
        oval(ctx, 0, -5, 3.7, 5.2, color, ivory, 1.1);
    }
    oval(ctx, 0, 0, 3.9, 3.9, '#ffad30', '#fffbae', 1.2);
}

export function pineCone(ctx) {
    oval(ctx, 0, 1, 7.2, 9.2, '#97431f', '#fff3ac', 1.2);
    for (let j = 0; j < 3; j++) {
        const y = 6 - 5 * j;
        const w = 5 + j * 0.82;
        ctx.beginPath();
        ctx.moveTo(-w, y - 2);
        ctx.quadraticCurveTo(-w * 0.4, y + 4.9, 0, y);
        ctx.quadraticCurveTo(w * 0.4, y + 4.9, w, y - 2);
        finish(ctx, '#f9b65a', '#ffc56e', 0.84);
    }
    line(ctx, [0, -7, 1, -10], '#864922', 2.2);
    oval(ctx, 4, -7, 5, 2.3, mint, '#367137', 1.1, -0.48);
}

export function snow(ctx) {
    for (let i = 0; i < 6; i++) {
        ctx.rotate(tau / 6);
        line(ctx, [0, 0, 0, -9.8], '#b0faff', 2.1);
        line(ctx, [-2.4, -7.7, 0, -4.8, 2.4, -7.7], '#ffffff', 1.25);
    }
}

export function star(ctx, color) {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
        const r = i % 2 ? 5.7 : 10;
        const a = (tau * i) / 10;
        ctx.lineTo(Math.sin(a) * r, -Math.cos(a) * r);
    }
    ctx.closePath();
    finish(ctx, color, ivory, 1.2);
    oval(ctx, -2, -2, 2, 1.2, ivory, null, 0, -0.74);
}

function tiger(ctx, color) {
    paw(ctx, color);
    for (const sign of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(5 * sign, 2);
        ctx.lineTo(1 * sign, 3.4);
        ctx.lineTo(6 * sign, 4.5);
        finish(ctx, '#4b2512');
    }
}

function bone(ctx) {
    ctx.rotate(0.53);
    ctx.beginPath();
    ctx.moveTo(-5, -2.7);
    ctx.lineTo(5, -2.7);
    ctx.bezierCurveTo(7, -11, 15, -4, 10, 0);
    ctx.bezierCurveTo(15, 4, 7, 11, 5, 2.7);
    ctx.lineTo(-5, 2.7);
    ctx.bezierCurveTo(-7, 11, -15, 4, -10, 0);
    ctx.bezierCurveTo(-15, -4, -7, -11, -5, -2.7);
    finish(ctx, gradient(ctx, -6, 6, '#ffffff', '#ffd27e'), '#b76524', 1.1);
}

function bamboo(ctx) {
    line(ctx, [-4, 9, 1, -6], '#68962a', 2.5);
    oval(ctx, 5, -4.3, 2.5, 7.3, mint, ivory, 0.85, 0.71);
    oval(ctx, -4, -4, 2.1, 6.8, '#51c657', ivory, 0.85, -0.45);
}

function milk(ctx, color) {
    oval(ctx, 0, 0, 7.5, 7.5, '#fffdf1', color, 1.4);
    oval(ctx, -2.9, -2.6, 3.6, 2.4, '#844622', null, 0, -0.54);
    oval(ctx, 3, 2, 2.2, 3.1, '#ad663b', null, 0, 0.28);
    oval(ctx, 7, -7, 2.7, 2.7, '#fffdf1', color, 0.85);
}

function feather(ctx, color) {
    oval(ctx, 0, 0, 5, 10, color, ivory, 1.2, 0.55);
    line(ctx, [-6, 10, 1, -2, -3, -1], '#fffdf1', 1.3);
    line(ctx, [-2, 3, 4, 1], '#fffdf1', 1.3);
}

function splash(ctx) {
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.bezierCurveTo(-21, 15, 21, 15, 0, -10);
    finish(ctx, '#56d8ff', '#e6ffff', 1.4);
    oval(ctx, -2.3, 1, 1.3, 2.8, '#eeffff', null, 0, 0.28);
}

function maple(ctx) {
    ctx.beginPath();
    for (const [x, y] of [
        [-1, 7],
        [-10, -1],
        [-5, -1],
        [-6, -7],
        [-2, -4],
        [0, -10],
        [3, -4],
        [7, -7],
        [6, -1],
        [10, -1],
        [1, 7]
    ]) {
        ctx.lineTo(x, y);
    }
    finish(ctx, '#ff6d32', '#ffe08d', 1.1);
    line(ctx, [0, 10, 0, -4], '#ffed9b', 1.3);
}

const charms = [
    paw,
    bone,
    bamboo,
    milk,
    tiger,
    maple,
    daisy,
    feather,
    snow,
    pineCone,
    splash,
    star
];

// 绒偶压扁、弹起后收进光圈。散开的只有各自的标志物，不切碎动物。
export function meadowBurst(ctx, t, spread, event, produce) {
    const { kind, glaze } = event;
    const charm = charms[kind];
    if (!charm) return;
    const color = glaze[1];
    const hop = clamp((t - 0.13) * 1.88);
    const lift = Math.sin(Math.PI * hop);
    const radius = 17 + 56 * spread;
    for (let i = 0; i < 7; i++) {
        const angle = (i * tau) / 7 + t * (kind % 2 ? -0.68 : 0.68);
        const r = radius * (1 + 0.17 * Math.cos(i * 7.4));
        const size = (0.5 + 0.72 * Math.sin(Math.PI * t)) * (i % 2 ? 0.66 : 1);
        ctx.save();
        ctx.translate(Math.cos(angle) * r, Math.sin(angle) * r * 0.87 + 63 * t * t - 26 * t);
        ctx.rotate(0.37 * Math.sin(i + t * 7));
        ctx.scale(size, size);
        charm(ctx, color);
        ctx.restore();
    }
    if (hop >= 1) return;
    const squash = 0.21 * Math.cos(hop * Math.PI * 2);
    const size = (64 + 14 * lift) * (1 - hop ** 4);
    ctx.translate(0, 8 - 42 * lift);
    ctx.rotate(0.18 * Math.sin(t * 12));
    ctx.scale(1 + squash, 1 - squash);
    drawProduce(ctx, produce, kind, 0, 0, size);
}
