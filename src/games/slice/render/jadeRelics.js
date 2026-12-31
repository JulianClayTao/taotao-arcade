import { tau, clamp, smooth } from './jadeCast.js';
import { drawProduce } from './fruitBook.js';
import { line, oval, finish, gradient } from '../../../utils/canvas.js';

const silk = '#fff9da';
const gold = '#f5bc4e';

// 云头顺着流向逐层舒展，云尾留出一条金边。
function mist(ctx, x, y, size, direction) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size * direction, size);
    ctx.beginPath();
    ctx.moveTo(-65, 9);
    ctx.bezierCurveTo(-36, 3, -28, -21, -6, -9);
    ctx.bezierCurveTo(10, -41, 45, -32, 44, -9);
    ctx.bezierCurveTo(72, -13, 77, 14, 50, 16);
    ctx.quadraticCurveTo(0, 13, -65, 9);
    finish(ctx, gradient(ctx, -27, 16, '#fffdeb', '#ab79e0'), silk, 1.9);
    ctx.beginPath();
    ctx.moveTo(-56, 10);
    ctx.quadraticCurveTo(-12, 9, 3, -8);
    ctx.bezierCurveTo(35, -48, 56, 11, 21, 6);
    ctx.bezierCurveTo(6, 4, 21, -16, 26, -6);
    finish(ctx, null, '#995693', 3.1);
    finish(ctx, null, '#ffdd82', 1.75);
    ctx.restore();
}

export function ridges(ctx, t) {
    const rise = smooth(t * 2.45);
    const y = 35 - 86 * rise;
    oval(ctx, 24, y, 17, 17, gold, silk, 2);
    for (const side of [0, -1, 1]) {
        const x = side * 41;
        const base = 41 - 8 * side;
        const height = (side ? 72 : 111) * smooth((t - Math.abs(side) * 0.12) * 2.8);
        if (height < 1) continue;
        ctx.beginPath();
        ctx.moveTo(x - 52, base);
        ctx.quadraticCurveTo(x - 33, base - height * 0.24, x - 6, base - height);
        ctx.quadraticCurveTo(x, base - height - 12, x + 8, base - height);
        ctx.quadraticCurveTo(x + 38, base - height * 0.22, x + 49, base);
        ctx.closePath();
        const fill = gradient(ctx, base - height, base, '#d8ffec', '#094855');
        fill.addColorStop(0.38, side ? '#32b189' : '#22747b');
        finish(ctx, fill, '#fff1bb', 2);
        const summit = base - height;
        ctx.beginPath();
        ctx.moveTo(x, summit - 2);
        ctx.bezierCurveTo(x - 9, summit + 6, x - 10, base - height * 0.38, x - 37, base - 5);
        ctx.lineTo(x + 13, base - 4);
        ctx.quadraticCurveTo(x + 16, base - height * 0.42, x, summit - 2);
        finish(ctx, gradient(ctx, summit, base, '#fafff47d', '#082f4d65'));
        line(
            ctx,
            [
                x - 15,
                base - height * 0.63,
                x - 6,
                base - height * 0.83,
                x,
                base - height,
                x + 6,
                base - height * 0.79,
                x + 12,
                base - height * 0.86
            ],
            silk,
            1.7
        );
        for (let i = 0; i < 3; i++) {
            const foot = x - 33 + i * 11;
            const edge = base - height * (0.32 + 0.13 * i);
            ctx.beginPath();
            ctx.moveTo(foot, base - 5);
            ctx.quadraticCurveTo(foot + 13, edge + 13, x - 9 + i * 4, edge);
            finish(ctx, null, '#ffe3a677', 1.4);
        }
    }
    for (const side of [-1, 1]) mist(ctx, side * (6 + t * 51), 27 + side * 14, 0.65, side);
}

// 两段短跳的落点对应消除续声。第二次落地后玉兔停在云上，月轮跟着亮起。
export function rabbit(ctx, t, spread, event, produce) {
    const first = clamp(t / 0.28);
    const next = clamp((t - 0.28) / 0.28);
    const jump = 4 * (first * (1 - first) + next * (1 - next));
    const x = 44 - first * 39 - next * 36;
    const y = 4 - 12 * first - 9 * next - jump * (31 + 12 * next);
    const moon = 12 + 28 * spread;
    const fill = gradient(ctx, -60, 25, '#fff4b0', '#ed886866');
    oval(ctx, -24, -21, moon, moon, fill, silk, 1.8);
    for (let i = 0; i < 3; i++) {
        const step = smooth((t - i * 0.28 + 0.13) * 6);
        if (!step) continue;
        const cx = 44 - 38 * i + 7 * (t - 0.28 * i);
        const cy = 32 - 10 * i;
        mist(ctx, cx, cy, (i === 2 ? 0.55 : 0.35) * step, 1);
        const impact = clamp((t - 0.28 * i) * 3.6);
        if (impact > 0 && impact < 1) {
            oval(ctx, cx, cy, impact * 42, impact * 10, null, silk, (1 - impact) * 3);
            for (const side of [-1, 1]) {
                oval(
                    ctx,
                    cx + side * impact * 32,
                    cy - 67 * impact * (1 - impact),
                    2,
                    4,
                    gold,
                    silk,
                    1,
                    side * 0.5
                );
            }
        }
    }
    ctx.save();
    ctx.translate(x, y);
    const landing = Math.sin(2 * Math.PI * (first + next));
    ctx.rotate(landing * 0.23);
    ctx.scale(1 - jump * 0.06, 1 + jump * 0.11);
    drawProduce(ctx, produce, 7, 0, 0, 58 + next * 9);
    ctx.restore();
}

// 花瓣从中心逐片向外翻开。露珠落回水面时产生第二圈涟漪。
export function waterlily(ctx, t, spread) {
    for (const start of [0, 0.54]) {
        const u = clamp((t - start) * 2.1);
        if (u <= 0 || u >= 1) continue;
        const radius = 15 + u * 91;
        oval(ctx, 0, 28, radius, radius * 0.38, null, '#69e9ffd0', 6 * (1 - u));
        oval(ctx, 0, 28, radius, radius * 0.38, null, silk, 2 * (1 - u));
    }
    for (let layer = 0; layer < 2; layer++) {
        const n = layer ? 4 : 5;
        const open = smooth((t - layer * 0.13) * 3.9);
        if (!open) continue;
        ctx.save();
        ctx.translate(0, 25 + layer * 5);
        const r = layer ? 53 : 70;
        const petal = gradient(ctx, -r, 0, '#f1ffff', '#075993');
        petal.addColorStop(0.43, layer ? '#2ed1ff' : '#87ecff');
        for (let i = 0; i < n; i++) {
            const side = i - (n - 1) * 0.5;
            ctx.save();
            ctx.rotate(side * (0.1 + open * (layer ? 0.86 : 0.5)));
            ctx.scale(0.38 + open * 0.62, 0.48 + open * 0.52);
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.bezierCurveTo(-23, -12, -20, -r * 0.63, 0, -r);
            ctx.bezierCurveTo(20, -r * 0.63, 23, -12, 0, 0);
            finish(ctx, petal, '#deffff', 1.6);
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.quadraticCurveTo(-11, -r * 0.46, 0, -r * 0.82);
            finish(ctx, null, '#ffec9b', 1.45);
            ctx.restore();
        }
        ctx.restore();
    }
    for (let i = -2; i <= 2; i++) {
        const x = i * 5.7 * spread;
        const y = 17 - (28 - 5 * Math.abs(i)) * spread;
        line(ctx, [0, 25, x, y], gold, 2.4);
        oval(ctx, x, y, 3.5, 4.5, gold, silk, 1.3);
    }
    const fall = clamp(t / 0.54);
    for (let i = -3; i <= 3; i++) {
        const x = i * 24 * fall;
        const y = 26 - 4 * fall * (1 - fall) * (107 - 12 * Math.abs(i));
        const r = 4 * Math.sin(Math.PI * fall);
        if (r < 0.1) continue;
        oval(ctx, x, y, r, 1.36 * r, '#53cdff', silk, 1, -i * 0.29);
        oval(ctx, x - r * 0.3, y - r * 0.5, 0.4 * r, 0.4 * r, silk);
    }
}

// 足迹沿同一条抛物线推进。组合技改变起点和落点，落蹄仍跟随实际返回目标。
export function leap(ctx, produce, start, end, u, size) {
    const side = end.x >= start.x ? 1 : -1;
    const height = size * 0.74;
    const x = start.x + (end.x - start.x) * u;
    const y = start.y + (end.y - start.y) * u - height * 4 * u * (1 - u);
    ctx.beginPath();
    ctx.moveTo(start.x, start.y);
    ctx.quadraticCurveTo((x + start.x) / 2, (y + start.y) / 2 - 2 * height * u * u, x, y);
    finish(ctx, null, '#ffe08a66', 9);
    finish(ctx, null, silk, 2);
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(side, 1);
    ctx.rotate((u - 0.42) * 0.89);
    drawProduce(ctx, produce, 9, 0, 0, size);
    ctx.restore();
    const touch = smooth((u - 0.76) * 4);
    if (!touch) return;
    oval(ctx, end.x, end.y + size * 0.28, size * 0.64 * touch, size * 0.14 * touch, null, gold, 3);
    for (let i = 0; i < 11; i++) {
        const a = (tau * i) / 11;
        const r = touch * size * 0.68;
        oval(ctx, end.x + Math.sin(a) * r, end.y + Math.cos(a) * r, 2, 5, gold, silk, 1, -a);
    }
}

export function deer(ctx, t, spread, event, produce) {
    const u = clamp(t * 1.6);
    mist(ctx, 30 * spread, 44, 0.66, 1);
    leap(ctx, produce, { x: -49, y: 26 }, { x: 37, y: 19 }, u, 90);
}

export function clouds(ctx, t, spread) {
    for (let i = 0; i < 3; i++) {
        const a = (i * tau) / 3 + 2.4 * t;
        const r = 14 + 46 * spread;
        ctx.beginPath();
        ctx.arc(0, 0, r, a - 1.32, a);
        finish(ctx, null, '#856ac980', 9);
        finish(ctx, null, silk, 2);
        mist(ctx, r * Math.cos(a), r * Math.sin(a), 0.51, Math.cos(i * 2) > 0 ? 1 : -1);
    }
}

export function lotus(ctx, t, spread, event, produce) {
    const open = smooth(t * 3);
    ctx.save();
    ctx.translate(0, 8 * spread);
    ctx.rotate(-0.6 + 0.9 * spread);
    for (let i = 0; i < 9; i++) {
        ctx.rotate(tau / 9);
        const r = 14 + 31 * open;
        oval(ctx, 0, -r, 11, 26, gradient(ctx, -r - 23, -r + 25, '#ff85b4', silk), silk, 1.7, 0.23);
    }
    const kinds = event?.skill?.kinds;
    let kind = 11;
    if (kinds && !kinds.includes(11)) kind = kinds.find((k) => k === 2 || k === 4) ?? kinds[0];
    drawProduce(ctx, produce, kind, 0, 0, 66 - 20 * t);
    ctx.restore();
    for (let i = 0; i < 9; i++) {
        const u = Math.max(0, t - 0.04 * i);
        const a = i * 2.4;
        const r = 10 + 101 * (1 - (1 - u) ** 3);
        const x = r * Math.sin(a);
        const y = r * Math.cos(a) - 66 * u + 117 * u * u;
        oval(ctx, x, y, 5, 7, '#ffca40', '#89610b', 1.4, a + u * 7);
        oval(ctx, x - 1, y - 2, 2, 2, silk);
    }
}
