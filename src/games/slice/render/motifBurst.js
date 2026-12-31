import { fruitBursts } from './themeBurst.js';
import { workshopBursts } from './workshopBurst.js';
import { line, oval, finish, gradient } from '../../../utils/canvas.js';

const turn = Math.PI * 2;
const ivory = '#fffad1';

export const motifLife = 0.56;

export function glint(ctx, x, y, w, h, color) {
    const edge = Math.min(w, h) * Math.min(0.14, 0.047 + 0.9 / w);
    ctx.beginPath();
    ctx.moveTo(x - w, y);
    ctx.lineTo(x - edge, y - edge);
    ctx.lineTo(x, y - h);
    ctx.lineTo(x + edge, y - edge);
    ctx.lineTo(x + w, y);
    ctx.lineTo(x + edge, y + edge);
    ctx.lineTo(x, y + h);
    ctx.lineTo(x - edge, y + edge);
    finish(ctx, color);
}

// 双鱼追逐，尾鳍只在局部摆动，水痕留在鱼身后方。
export function koi(ctx, t, spread) {
    const radius = 17 + spread * 40;
    ctx.rotate(-1.2 + 3.7 * t);
    for (let i = 0; i < 2; i++) {
        ctx.rotate(Math.PI);
        ctx.beginPath();
        ctx.arc(0, 0, radius, -1.54, -0.42);
        finish(ctx, null, '#a5f6ff7a', 5);
        finish(ctx, null, ivory, 1.2);
        ctx.save();
        ctx.translate(radius, 0);
        ctx.rotate(Math.sin(t * 12) * 0.14);
        const red = i ? '#ff4736' : '#fff2cc';
        const patch = i ? '#fff2cc' : '#f2261c';
        ctx.beginPath();
        ctx.moveTo(-3, -8);
        const tail = Math.sin(21 * t) * 6;
        ctx.quadraticCurveTo(-4, -19, -11 + tail, -25);
        ctx.lineTo(tail, -22);
        ctx.lineTo(10 + tail, -26);
        ctx.quadraticCurveTo(3, -16, 3, -8);
        finish(ctx, '#f94329', ivory, 1);
        for (const side of [-1, 1]) oval(ctx, 8 * side, 0, 3, 7, '#ffac61', ivory, 1, side * 0.78);
        oval(ctx, 0, 1, 7, 16, red, '#93210c', 1);
        oval(ctx, -1, 8, 5, 6, patch);
        oval(ctx, 2, -4, 4, 5, patch);
        for (const side of [-1, 1]) oval(ctx, side * 4.4, 12, 1.2, 1.5, '#541f0b', ivory, 0.7);
        ctx.restore();
    }
}

function fish(ctx, t, spread) {
    for (let i = 0; i < 3; i++) {
        const u = t - i * 0.18;
        if (u <= 0) continue;
        const radius = 18 + 90 * u;
        oval(ctx, 0, 6, radius, radius * 0.72, null, '#20b7cf', 4);
        oval(ctx, 0, 6, radius, radius * 0.72, null, '#efffff', 2);
    }
    for (let i = 0; i < 13; i++) {
        const a = i * 2.4;
        const r = (60 + i * 3) * spread;
        oval(ctx, r * Math.sin(a), r * Math.cos(a) + 44 * t * t, 3, 5, '#86f5ff', ivory, 1, -a);
    }
    ctx.scale(1.24, 1.24);
    koi(ctx, t, spread);
}

function bamboo(ctx, t, spread) {
    for (const side of [-1, 0, 1]) {
        ctx.save();
        ctx.translate(side * 13, 45);
        ctx.rotate(side * 0.43 + 0.1);
        for (let i = 0; i < 4; i++) {
            const y = -i * 33;
            const h = 33 * Math.min(1, (t - 0.1 * (i + Math.abs(side))) * 9);
            if (h <= 0) break;
            line(ctx, [0, y, 0, y - h], '#0a6b34', 13);
            line(ctx, [-2, y, -2, y - h], '#99da34', 5);
            line(ctx, [-7, y - h, 7, y - h], '#e9ffa4', 3);
        }
        ctx.restore();
    }
    ctx.rotate(t * 1.9);
    for (let i = 0; i < 10; i++) {
        ctx.rotate(turn / 10);
        ctx.save();
        ctx.translate((i % 2 ? 52 : 34) * spread, 0);
        ctx.rotate(0.52 + Math.sin(t * 8 + i) * 0.48);
        ctx.beginPath();
        ctx.moveTo(-8, 0);
        ctx.quadraticCurveTo(12, -17, 36, -6);
        ctx.quadraticCurveTo(5, 10, -8, 0);
        finish(ctx, i % 2 ? '#42e394' : '#a8e743', '#104c25', 1.5);
        ctx.beginPath();
        ctx.moveTo(-14, 0);
        ctx.quadraticCurveTo(10, -6, 30, -6);
        finish(ctx, null, '#f1ffbd', 1.4);
        ctx.restore();
    }
}

function wave(ctx, t, spread) {
    const surge = Math.max(0, t - 0.29);
    const radius = 28 + 62 * spread - 57 * surge * surge;
    ctx.rotate(-2.2 * t);
    ctx.scale(radius, radius);
    for (let i = 0; i < 3; i++) {
        ctx.rotate(turn / 3);
        ctx.beginPath();
        ctx.moveTo(-0.64, 0.29);
        ctx.bezierCurveTo(-0.6, -0.93, 0.44, -1.14, 0.41, -0.64);
        ctx.bezierCurveTo(0.4, -0.47, 0.12, -0.47, 0.16, -0.66);
        ctx.bezierCurveTo(0.2, -0.84, -0.39, -0.59, -0.64, 0.29);
        finish(ctx, gradient(ctx, -0.96, 0.1, '#6ef3ff', '#1359c38c'), '#efffff', 0.025);
        ctx.beginPath();
        ctx.arc(0.24, -0.67, 0.115, -1.68, 1.42);
        finish(ctx, null, '#ecffff', 0.045);
        for (let k = 0; k < 5; k++) {
            const x = -0.14 + k * 0.13 + surge * (k - 2) * 0.34;
            const y = -1 + Math.sin(k * 3 + t * 4) * 0.06 - surge + surge * surge * 2.2;
            oval(ctx, x, y, 0.027, 0.052, '#cefaff', null, 0, 0.81);
        }
    }
}

function ginkgo(ctx, t, spread) {
    ctx.translate(17 * Math.sin(6 * t), 64 * t * t - 26 * spread);
    ctx.rotate(2.8 * spread);
    for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.arc(0, 0, 14 + (37 + 10 * i) * spread, 2 * i - 1.8, 2 * i);
        finish(ctx, null, '#f08c05a1', 5);
        finish(ctx, null, ivory, 2);
    }
    for (let i = 0; i < 7; i++) {
        ctx.rotate(turn / 7);
        ctx.save();
        ctx.translate(12 + (i % 2 ? 43 : 61) * spread, 0);
        ctx.rotate(1.9 + Math.cos(i * 2) * t * 4);
        ctx.scale(0.82 + 0.18 * Math.cos(9 * t + i), 1);
        ctx.beginPath();
        ctx.moveTo(0, 7);
        ctx.quadraticCurveTo(-4, 0, -15, -6);
        ctx.quadraticCurveTo(-12, -15, -2, -15);
        ctx.lineTo(0, -10);
        ctx.lineTo(2, -15);
        ctx.quadraticCurveTo(13, -14, 15, -6);
        ctx.quadraticCurveTo(5, 0, 0, 7);
        finish(ctx, gradient(ctx, -15, 7, '#ffe65c', '#e57900'), '#9f4e0c', 1.4);
        for (const x of [-11, -5, 5, 11])
            line(ctx, [0, 6, x, -16 + Math.abs(x) * 0.63], '#fff8ac', 1);
        line(ctx, [0, 7, 2, 15], '#ffdb66', 1.8);
        ctx.restore();
    }
}

function plum(ctx, t, spread) {
    ctx.rotate(-0.7 + 0.4 * t);
    for (let i = 0; i < 12; i++) {
        ctx.rotate(turn / 12);
        ctx.save();
        if (i % 4) {
            ctx.translate(12 + 70 * spread, 24 * t * t);
        } else {
            const bloom = Math.min(1, Math.max(0, (t - i * 0.04) * 5));
            if (bloom === 0) {
                ctx.restore();
                continue;
            }
            const r = 58 * bloom;
            line(ctx, [0, 0, r * 0.44, -11, r * 0.73, 0, r, 0], '#692a29', 5);
            line(ctx, [r * 0.44, -11, r * 0.5, -24, r * 0.7, -32], '#974535', 3);
            oval(ctx, r * 0.7, -32, 4, 6, '#ed3767', ivory, 1, 0.61);
            ctx.translate(r, 0);
            ctx.scale(bloom * 1.57, bloom * 1.57);
        }
        ctx.rotate(i + t * 5);
        if (i % 4) {
            oval(ctx, 0, 0, 4, 9, '#ff8eb2', '#fff3e7', 1);
        } else {
            for (let j = 0; j < 5; j++) {
                ctx.rotate(turn / 5);
                oval(ctx, 0, -9, 6.3, 8.4, '#ea296a', '#ffeaea', 1.3);
                oval(ctx, 0, -7, 3.6, 5.2, '#ff85a6');
                line(ctx, [0, 0, 0, -6], ivory, 0.8);
            }
            oval(ctx, 0, 0, 3.4, 3.4, '#ffb923', ivory, 1);
        }
        ctx.restore();
    }
}

function moon(ctx, t, spread) {
    ctx.rotate(-0.7 + 1.4 * t);
    const radius = 13 + spread * 34;
    oval(ctx, 0, 0, radius, radius, '#42106bbc', '#cfb3ff', 2);
    const phase = 0.22 + 0.97 * Math.sin(t * 3.5);
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0.56, 4.5);
    ctx.bezierCurveTo(
        -phase * radius,
        -0.1 * radius,
        0,
        phase * radius,
        0.85 * radius,
        0.53 * radius
    );
    finish(ctx, gradient(ctx, -radius, radius, '#fffdf5', '#bb76ff'), '#fffbe3', 1.7);
    oval(ctx, 0, 0, radius * 1.92, radius * 0.41, null, '#ecdeffbb', 1.4, -0.51);
    glint(ctx, radius * 0.34, -radius * 0.38, 11 + 8 * phase, 17 + 15 * phase, '#fffacd');
    for (let i = 0; i < 10; i++) {
        ctx.rotate(turn / 10);
        const size = 5 + Math.cos(i * 4 + 16 * t) * 2.7;
        glint(ctx, radius * (1.16 + (i % 3) * 0.41), 0, size, size * 1.64, '#fbeaff');
    }
}

function butterfly(ctx, t, spread) {
    ctx.rotate(t * 1.78);
    for (let i = 0; i < 5; i++) {
        ctx.rotate(turn / 5);
        ctx.save();
        const reach = 14 + spread * (i % 2 ? 64 : 43);
        for (let j = 1; j < 6; j++) {
            const tail = t * 7 + i - j * 0.58;
            glint(ctx, Math.sin(tail) * 13, -reach + 7 * j, 4 - j * 0.52, 7 - j, ivory);
        }
        ctx.translate(Math.sin(t * 7 + i) * 13, -reach);
        ctx.scale(1.32, 1.32);
        ctx.rotate(Math.sin(t * 9 + i) * 0.42);
        const width = 0.35 + 0.65 * Math.abs(Math.cos(t * 11 + i));
        for (const side of [-1, 1]) {
            ctx.save();
            ctx.scale(width * side, 1);
            ctx.beginPath();
            ctx.moveTo(0, 1);
            ctx.bezierCurveTo(4, -12, 21, -19, 17, -6);
            ctx.quadraticCurveTo(15, 0, 10, 1);
            ctx.bezierCurveTo(21, 9, 4, 22, 0, 1);
            finish(ctx, gradient(ctx, -10, 10, '#94fff4', '#00aa9c'), '#003f46', 1.6);
            oval(ctx, 8, 7, 2.7, 3, '#136278', '#ffea91', 1.2);
            line(ctx, [0, 1, 14, -10], '#ffffce', 1.2);
            ctx.restore();
        }
        line(ctx, [0, -7, 0, 9], '#00333d', 2.5);
        ctx.restore();
    }
}

function lantern(ctx, t, spread) {
    for (let i = -2; i <= 2; i++) {
        ctx.save();
        const u = Math.max(0, t - 0.115 * Math.abs(i));
        ctx.translate(i * spread * 38, 24 - (i % 2 ? 60 : 37) * spread - 88 * u * u);
        for (let j = 0; j < 4; j++) {
            const a = u * 13 + j * 2;
            glint(ctx, 14 * Math.cos(a), 32 + j * 14 - 29 * u, 3, 6, ivory);
        }
        const glow = Math.min(1, 5 * u);
        oval(ctx, 0, 0, 19 + 7 * glow, 17 + 5 * glow, '#ffb31d69');
        ctx.scale(0.6 + glow * 0.6, 0.6 + glow * 0.6);
        ctx.rotate(Math.sin(t * 8 + i * 2) * 0.26);
        line(ctx, [0, 8, 0, 23], '#ffca45', 2.4);
        oval(ctx, 0, 0, 15, 12, gradient(ctx, -10, 11, '#ffcd37', '#ee1900'), '#931c00', 1.5);
        for (const r of [5, 11]) oval(ctx, 0, 0, r, 11, null, '#ffe599', 1.1);
        for (const y of [-12, 12]) line(ctx, [-6, y, 6, y], '#ffdd5b', 3);
        glint(ctx, -4, -4, 5, 8, '#fff3be');
        ctx.restore();
    }
}

function swallow(ctx, t, spread) {
    for (let i = 0; i < 3; i++) {
        ctx.rotate(turn / 3);
        ctx.save();
        const x = 68 * t * t - 15;
        const y = -18 - (i ? 50 : 70) * spread;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(-54, y, x, y);
        finish(ctx, null, '#2c5198a5', 6);
        finish(ctx, null, '#ecfcff', 2);
        ctx.translate(x, y);
        ctx.rotate(1.95 * t);
        const wing = -8 + 10 * Math.sin(t * 11 + i);
        for (const side of [-1, 1]) {
            ctx.scale(side, 1);
            ctx.beginPath();
            ctx.moveTo(0, -13);
            ctx.lineTo(5, -7);
            ctx.quadraticCurveTo(13, wing - 3, 25, wing);
            ctx.quadraticCurveTo(12, wing + 6, 4, 6);
            ctx.lineTo(10, 20);
            ctx.lineTo(0, 12);
            finish(ctx, '#17264a', '#cfedff', 1.4);
            line(ctx, [9, 14, 12, 25, 11, 41], '#e0f2ffba', 1.3);
        }
        oval(ctx, 0, -1, 2.6, 6.9, '#fef3e6');
        oval(ctx, 0, -6, 3, 2, '#fb422b');
        ctx.restore();
    }
}

function peach(ctx, t, spread) {
    ctx.translate(0, 20 - 59 * t);
    for (let i = -3; i <= 3; i++) {
        const x = i * 24 * spread;
        const y = 54 + 11 * Math.sin(i * 3 + t * 7);
        const r = 14 + (3 - Math.abs(i)) * 4;
        oval(ctx, x, y, r, r * 0.7, gradient(ctx, y - 16, y + 13, ivory, '#ff91af'), ivory, 2);
        ctx.beginPath();
        ctx.arc(x, y, r * 0.39, -0.43, 4.5);
        finish(ctx, null, '#f36887', 2);
    }
    ctx.rotate(0.37 * t);
    for (let i = 0; i < 5; i++) {
        ctx.rotate(turn / 5);
        ctx.save();
        ctx.translate(12 + 48 * spread, 0);
        ctx.rotate(1.5 - t * 2);
        oval(ctx, 4, -13, 4, 9, '#99d83d', '#32690f', 1.1, 1.1);
        ctx.beginPath();
        ctx.moveTo(0, -8);
        ctx.bezierCurveTo(-12, -17, -26, 6, 0, 16);
        ctx.bezierCurveTo(25, 7, 14, -17, 0, -8);
        finish(ctx, gradient(ctx, -10, 16, '#fff1ae', '#ff406c'), '#c82a55', 1.3);
        ctx.beginPath();
        ctx.moveTo(0, -8);
        ctx.quadraticCurveTo(5, 0, 0, 14);
        finish(ctx, null, '#ef4164', 1);
        oval(ctx, -8, -3, 2, 4, '#fff8d7', null, 0, 0.6);
        ctx.restore();
        oval(ctx, 48 * spread, 27 * spread, 5.6, 3.8, '#ff8e92', '#ffeed3', 1, 0.5);
    }
}

function crab(ctx, t, spread) {
    const snap = Math.abs(Math.cos(7.5 * t));
    const cut = Math.max(0, t - 0.21);
    for (let i = -3; i <= 3; i++) {
        const y = -22 + cut * cut * 183 + Math.sin(i * 11) * cut * 54;
        oval(ctx, i * (10 + 16 * cut), y, 5, 5, '#fffde8', '#d09c41', 1.3);
    }
    for (const side of [1, -1]) {
        ctx.save();
        ctx.scale(side, 1);
        ctx.translate(19 + 38 * spread, -12 * spread);
        ctx.rotate(-0.4 + snap * 0.22);
        oval(ctx, 4, 12, 12, 16, '#e83717', '#83200b', 1.7, -0.65);
        for (const dir of [-1, 1]) {
            ctx.save();
            ctx.scale(dir, 1);
            ctx.rotate(0.04 + snap * 0.62);
            ctx.beginPath();
            ctx.moveTo(-1, 6);
            ctx.bezierCurveTo(4, -1, 4, -18, 1, -23);
            ctx.bezierCurveTo(19, -17, 21, 0, 7, 10);
            finish(ctx, gradient(ctx, -21, 7, '#ff9f38', '#ea2b08'), '#ffeaaf', 1.5);
            line(ctx, [10, -12, 12, -6], '#fff4d4', 2);
            ctx.restore();
        }
        glint(ctx, 0, -21, 12 * (1 - snap), 17 * (1 - snap), '#fff9b8');
        for (let i = 0; i < 4; i++)
            oval(ctx, 6 + 6 * i, -22 - 43 * i * t, 2 + i, 2 + i, '#7aeeff3a', ivory, 1.1);
        ctx.restore();
    }
}

function grapes(ctx, t, spread) {
    ctx.translate(0, 94 * t * t - 51 * spread);
    ctx.rotate(t * 2.37);
    for (let i = 0; i < 8; i++) {
        ctx.rotate(turn / 8);
        ctx.save();
        const reach = 10 + (i % 2 ? 54 : 28) * spread;
        if (t < 0.48) {
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.quadraticCurveTo(18, -23, reach, 0);
            finish(ctx, null, '#598414', 3);
        }
        ctx.translate(reach, 0);
        ctx.rotate(3 * t + i);
        if (i % 2) oval(ctx, 5, -15, 5, 11, '#90cf32', '#205a13', 1.2, 0.88);
        for (let j = 0; j < (i % 2 ? 3 : 1); j++) {
            const angle = (j * turn) / 3;
            const x = (8 + Math.max(0, t - 0.44) * 53) * Math.sin(angle);
            const y = (8 + Math.max(0, t - 0.44) * 53) * Math.cos(angle);
            oval(ctx, x, y, 8, 8, gradient(ctx, y - 8, y + 8, '#d491ff', '#6817af'), '#f4d9ff', 1);
            oval(ctx, x - 2, y - 3, 2.7, 1.7, '#fff6fc', null, 0, -0.55);
        }
        ctx.restore();
    }
}

const motifs = [
    fish,
    bamboo,
    wave,
    ginkgo,
    plum,
    moon,
    butterfly,
    lantern,
    swallow,
    peach,
    crab,
    grapes
];

export function drawMotif(ctx, event, theme, produce) {
    let draw = motifs[event.kind];
    if (theme === 'orchard') draw = fruitBursts[event.kind];
    if (theme === 'workshop') draw = workshopBursts[event.kind];
    drawBurst(ctx, event, draw, produce);
}

// 四个主题共享弹出、扩散和淡出的曲线，具体动作使用各自的归一化时间。
export function drawBurst(ctx, event, draw, produce) {
    const t = event.age / event.life;
    if (!draw || t >= 1) return;
    const spread = 1 - (1 - t) ** 2.65;
    const scale = (0.73 + event.power * 0.2) * (0.55 + 0.45 * Math.min(1, t * 4.5));
    ctx.save();
    ctx.globalAlpha = Math.min(1, 9 * t, (1 - t) * 2.5);
    ctx.scale(scale, scale);
    draw(ctx, t, spread, event, produce);
    ctx.restore();
}
