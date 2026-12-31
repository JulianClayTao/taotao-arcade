import { center } from './layout.js';
import { launch } from './yearSky.js';
import { tau, clamp, smooth } from './jadeCast.js';
import { willow } from './willowSky.js';
import { glint } from './motifBurst.js';
import { riverNight } from './riverNight.js';
import { glow, sparks } from './lanternMagic.js';
import { mergeAt, willowAt, starHoldMs, starAppears, volleyTimes } from '../utils/newYear.js';
import { label, finish, gradient } from '../../../utils/canvas.js';

const ivory = '#fff5d8';
const honey = '#ffcf70';
const amber = '#ff8929';
const copper = ['#ff932a', '#ffc55e'];
const peony = ['#ff3566', '#ffad65'];
const opal = ['#22dfef', '#6e8bff'];
const finaleShells = [
    [volleyTimes[0], center, 0.283, 198, 0, copper],
    [volleyTimes[1], 67, 0.491, 90, 17, opal],
    [volleyTimes[2], 325, 0.465, 104, -22, peony],
    [volleyTimes[3], 50, 0.14, 76, -29, peony],
    [volleyTimes[3], 340, 0.14, 76, 29, opal]
];
const sides = [-1, 1];
export const starY = (h) => h * 0.125;

function star(ctx, x, y, r) {
    ctx.save();
    ctx.translate(x, y);
    glow(ctx, 0, 0, r * 3.1, amber, 0.58);
    glint(ctx, 0, 0, r * 1.6, r * 1.7, '#ffe57e99');
    ctx.rotate(tau / 8);
    glint(ctx, 0, 0, r * 0.85, r * 0.85, honey);
    ctx.rotate(-tau / 8);
    ctx.beginPath();
    for (let i = 0; i <= 8; i++) {
        const a = (tau * i) / 8;
        const d = i % 2 ? r * 0.35 : r;
        ctx.lineTo(d * Math.cos(a), d * Math.sin(a));
    }
    finish(ctx, gradient(ctx, -r, r, '#ffffd1', '#ff9c0e'), '#fff9c7', 1.3);
    glint(ctx, 0, 0, r * 0.68, r * 0.68, 'white');
    ctx.restore();
}

export function drawLastStar(ctx, h, show) {
    const age = show.age - starAppears;
    const holding = show.held === 'star';
    const q = holding ? clamp((Date.now() - show.pressedAt) / starHoldMs) : 0;
    const y = starY(h);
    ctx.save();
    ctx.globalAlpha = smooth(age * 2.6);
    for (let i = 0; i < 12; i++) {
        const a = i * 2.4 + age * 0.61 + 2 * q;
        const d = (27 + 12 * Math.cos(i * 5.32 + age)) * (1 - q * 0.72);
        glint(ctx, center + Math.cos(a) * d, y + Math.sin(a) * d, 1.35, 2.4, honey);
    }
    star(ctx, center, y, 14 + Math.sin(age * 3) * 1.7 + q * 5);
    if (holding) {
        const a = -tau / 4;
        ctx.beginPath();
        ctx.arc(center, y, 30, a, a + tau * q);
        finish(ctx, null, honey, 2.2);
        glow(ctx, center + 30 * Math.cos(a + tau * q), y + 30 * Math.sin(a + tau * q), 7, amber);
    }
    if (holding || show.preview === 'friends') {
        let hint = '按住金星两秒，亮起后松手';
        if (holding) hint = show.lit ? '松手，点亮夜空' : '再按一会儿…';
        ctx.shadowColor = '#09081f';
        ctx.shadowBlur = 5;
        label(ctx, hint, center, y + 47, 13, ivory);
    }
    ctx.restore();
}

function lightX(q, side) {
    return center + side * (1 - q) * (146 + 43 * Math.sin(q * tau));
}

function lightY(q, h) {
    return h * (0.725 - 0.31 * q - 0.23 * Math.sin(q * Math.PI));
}

function ribbon(ctx, progress, side, h) {
    if (progress <= 0 || progress > 1.48) return;
    const tint = side < 0 ? amber : '#ff7181';
    const fade = smooth((1.48 - progress) / 0.48);
    ctx.save();
    // 火头、发光的轨迹和剥落的星火使用相同的时间参数，慢帧下也不会出现断点。
    ctx.beginPath();
    let x;
    let y;
    for (let j = 30; j >= 0; j--) {
        const q = clamp(progress - j * 0.015);
        x = lightX(q, side);
        y = lightY(q, h);
        ctx.lineTo(x, y);
    }
    ctx.globalAlpha = fade;
    finish(ctx, null, tint + '20', 14);
    finish(ctx, null, tint + 'aa', 4.1);
    finish(ctx, null, ivory, 1.35);
    glow(ctx, x, y, 34, tint, 0.68);
    glint(ctx, x, y, 7, 10, ivory);
    for (let i = 0; i < 130; i++) {
        const q = i / 130;
        const d = progress - q;
        if (d <= 0 || d >= 0.48) continue;
        const px = lightX(q, side);
        const py = lightY(q, h);
        ctx.globalAlpha = fade * (1 - d / 0.48);
        ctx.fillStyle = i % 2 ? honey : ivory;
        ctx.fillRect(
            px + d * 79 * Math.cos(i),
            py + d * (159 * d + 62 * Math.sin(i * 4)),
            1.6,
            2.6
        );
    }
    ctx.restore();
}

function rise(ctx, h, t) {
    const progress = (t - 2.45) / (mergeAt - 2.45);
    for (const side of sides) ribbon(ctx, progress, side, h);
    const age = t - mergeAt;
    const q = (t - 4.93) / (willowAt - 4.93);
    if (age < 0 || q > 1.41) return;

    // 两束星光的终点就是金星的起点。短暂停留后，金星收拢光芒升向主烟花。
    const origin = lightY(1, h);
    const flash = Math.exp(-age * 5);
    glow(ctx, center, origin, 86, amber, flash);
    glint(ctx, center, origin, 84 * flash, 39 * flash, ivory);
    sparks(ctx, center, origin, age / 1.2, 98, 47, honey);
    const radius = 10 + 6 * Math.sin(Math.PI * smooth(age / 0.58));
    const y = origin - h * 0.132 * smooth(q);
    star(ctx, center, y, radius * smooth((1.41 - q) * 3));
    if (q <= 0) return;

    for (let i = 0; i < 54; i++) {
        const step = q - i * 0.0076;
        if (step < 0 || step > 1) continue;
        const x = center + (2 + i * 0.19) * Math.sin(i * 9 + q * 14);
        ctx.fillStyle = i % 2 ? '#ff993caa' : '#fff6c9c0';
        ctx.fillRect(x, origin - h * 0.132 * smooth(step) + i * 0.6, 1.7, 2.8);
    }
}

// 以二次曲线取样手写数字。每颗星都有自己的初速和收束时刻，不需要读取画布像素。
function makeDigits() {
    const two = [
        [-22, -19, -19, -44, 3, -42],
        [3, -42, 26, -42, 22, -19],
        [22, -19, 21, -4, -24, 39],
        [-24, 39, 1, 37, 23, 39]
    ];
    const zero = [
        [0, -42, -24, -42, -24, 0],
        [-24, 0, -24, 40, 0, 40],
        [0, 40, 24, 40, 24, 0],
        [24, 0, 24, -42, 0, -42]
    ];
    const seven = [
        [-25, -39, 0, -40, 24, -39],
        [24, -39, -5, -2, -12, 40]
    ];
    const result = [];
    for (const [i, curves] of [two, zero, two, seven].entries()) {
        const start = result.length;
        for (const [x0, y0, cx, cy, x1, y1] of curves) {
            const count = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 2.35);
            for (let j = 0; j < count; j++) {
                const p = j / count;
                const u = 1 - p;
                const a = result.length * 2.4;
                const r = 25 + 135 * ((a * 0.312 + 1 + Math.cos(a * a)) % 1);
                result.push({
                    first: result.length === start,
                    x: (i - 1.5) * 70 + x0 * u * u + 2 * cx * u * p + x1 * p * p,
                    y: y0 * u * u + 2 * cy * u * p + y1 * p * p,
                    dx: r * Math.cos(a),
                    dy: r * Math.sin(a),
                    a
                });
            }
        }
    }
    return result;
}

let digits;

function stardust(ctx, h, t) {
    const age = t - willowAt;
    if (age <= 0) return;
    digits ??= makeDigits();
    const lift = smooth((t - 8.9) / 1.37);
    const scale = 1 - lift * 0.12;
    const y = h * (0.283 - lift * 0.151);
    const spread = 1 - Math.exp(-age * 3);
    const gathered = smooth((age - 1.55) / 1.07);
    ctx.save();
    ctx.translate(center, y);
    ctx.scale(scale, scale);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    // 先有散落的星点，等星点接近目标后再连成连续的金线，最后扫过一道亮光。
    if (age > 2.15) {
        ctx.beginPath();
        for (const p of digits) {
            if (p.first) ctx.moveTo(p.x, p.y);
            else ctx.lineTo(p.x, p.y);
        }
        const light = smooth((age - 2.15) / 0.55);
        ctx.globalAlpha = light * 0.09;
        finish(ctx, null, amber, 15);
        ctx.globalAlpha = light * 0.27;
        finish(ctx, null, amber, 6);
        ctx.globalAlpha = light;
        finish(ctx, null, honey, 2.5);
        for (let i = 3; i < digits.length; i += 21) {
            const { x, y } = digits[i];
            const flare = smooth(1 - Math.abs(age - 2.9 - x * 0.0032) * 6);
            if (!flare) continue;
            glow(ctx, x, y, 23, honey, flare * 0.48);
            glint(ctx, x, y, 4 * flare, 10 * flare, ivory);
        }
    }
    for (let j = 0; j < 3; j++) {
        ctx.beginPath();
        for (let i = j; i < digits.length; i += 3) {
            const { x, y, dx, dy, a } = digits[i];
            const q = smooth((age - 0.8 - 0.42 * Math.cos(a)) / 1.58);
            const drift = 1 - q;
            const fall = (21 + 8 * Math.sin(a)) * age * age;
            const px = x * q + dx * spread * drift + 0.68 * Math.sin(7 * t + a);
            const py = y * q + (dy * spread + fall) * drift + 0.71 * Math.cos(a * 5 + t * 3);
            const trail = (1 - q) * (0.024 + 0.079 * Math.exp(-age)) * spread;
            ctx.moveTo(px - trail * dx, py - trail * (dy + 65 * age));
            ctx.lineTo(px + 0.4, py + 0.18);
            if (i % 11 === 0) {
                const flicker = 0.5 + 0.5 * Math.sin(a + t * 4);
                ctx.moveTo(px, py - 4 * flicker);
                ctx.lineTo(px, py + 4 * flicker);
            }
        }
        ctx.globalAlpha = 0.1 + 0.063 * gathered;
        finish(ctx, null, amber, 3 + 2 * gathered);
        ctx.globalAlpha = 0.76 + 0.16 * Math.sin(t * 4 + j * 2);
        finish(ctx, null, j === 1 ? honey : ivory, 1.1 + 1.32 * gathered);
    }
    ctx.restore();
}

const letter = [
    [9.86, 0.24, '能找到这里的，都是自己人。'],
    [10.42, 0.302, '这一年，大家都辛苦了。'],
    [10.96, 0.344, '有些话平时说出来挺矫情的，'],
    [11.36, 0.386, '就偷偷藏在游戏里了。'],
    [11.98, 0.45, '感谢相遇，感谢陪伴。'],
    [12.48, 0.51, '愿新的一年，我们有钱、有闲、有健康，'],
    [13.05, 0.554, '也有时间去做自己喜欢的事。'],
    [13.94, 0.624, '2027，新年快乐！']
];

function note(ctx, h, t) {
    ctx.save();
    ctx.shadowColor = '#0b0624';
    ctx.shadowBlur = 5;
    if (t < 4) {
        ctx.globalAlpha = smooth((t - 0.57) * 1.7) * smooth((3.85 - t) * 1.7);
        label(ctx, '散 场 以 后', center, h * 0.186, 28, honey, 800);
        label(ctx, '还有一朵烟花，专门留给你。', center, h * 0.246, 15, ivory, 500);
    }
    for (const [i, [at, row, text]] of letter.entries()) {
        if (t < at) break;
        const a = smooth((t - at) * 1.92);
        ctx.globalAlpha = a;
        const key = i === 0 || i === 4 || i === 7;
        let size = key ? 19 : 15.5;
        if (i === 7) size = 25;
        label(ctx, text, center, h * row + 7 * (1 - a), size, key ? honey : ivory, key ? 800 : 500);
    }
    ctx.restore();
}

export function drawFriendShow(ctx, layout, t, replaying = false) {
    const h = layout.height;
    riverNight(ctx, layout, t, finaleShells, replaying ? 1 : smooth(t));
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    if (t < 1.27) {
        ctx.globalAlpha = smooth(1.27 - t);
        star(ctx, center, starY(h) - 47 * smooth(t), 18 + 4 * Math.sin(t * 4));
        ctx.globalAlpha = 1;
    }
    rise(ctx, h, t);
    for (const [at, x, altitude, size, bend, palette] of finaleShells) {
        const age = t - at;
        if (age < -0.9 || age > 3.25) continue;
        if (bend) launch(ctx, h * 0.739, age, x, h * altitude, bend, palette[0]);
        willow(ctx, age, x, h * altitude, size, palette);
    }
    stardust(ctx, h, t);
    ctx.restore();
    note(ctx, h, t);
}
