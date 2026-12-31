import { center } from './layout.js';
import { band } from './vessel.js';
import { tau, clamp, smooth } from './jadeCast.js';
import { drawProduce } from './fruitBook.js';
import { glint } from './motifBurst.js';
import { blastPalettes } from './themeBurst.js';
import { line, oval, finish, gradient } from '../../../utils/canvas.js';

const colors = blastPalettes.orchard;
const frost = ['#2769b5', '#64e6ff', '#e1ffff'];
const cream = '#ffffee';
const sides = [-1, 1];

function shine(ctx, p, r, color, alpha = 0.85) {
    if (r < 0.2) return;
    const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
    g.addColorStop(0, cream);
    g.addColorStop(0.23, color[2]);
    g.addColorStop(0.58, color[1] + '9f');
    g.addColorStop(1, color[1] + '00');
    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.fillStyle = g;
    ctx.fillRect(p.x - r, p.y - r, 2 * r, 2 * r);
    ctx.restore();
}

function point(p, a, r, h = r) {
    return { x: p.x + Math.cos(a) * r, y: p.y + Math.sin(a) * h };
}

function drop(ctx, p, r, color, angle = 0, stretch = 1) {
    if (r < 0.2) return;
    const [dark, tint, light] = color;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(angle);
    ctx.scale(stretch, 1);
    oval(ctx, 0, 0, r, r, tint + 'e5', dark + 'aa', 0.75);
    oval(ctx, -r * 0.29, -r * 0.4, r * 0.51, r * 0.25, cream);
    oval(ctx, r * 0.27, r * 0.48, r * 0.38, r * 0.16, light);
    ctx.restore();
}

function burst(ctx, p, t, r, color, n = 16) {
    if (t <= 0 || t >= 1) return;
    for (let i = 0; i < n; i++) {
        const a = i * 2.4;
        const d = r * t * (2 - t) * (0.81 + 0.27 * Math.cos(i * 11));
        const v = point(p, a, d, d * 0.86);
        v.y += t * t * r * 0.51;
        const size = (1 - t * t) * (3.2 + 1.42 * Math.sin(i));
        if (i % 4 === 0) glint(ctx, v.x, v.y, size, size * 2, cream);
        else drop(ctx, v, size, color, a, 2 - t);
    }
}

function fruit(ctx, art, p, kind, size, angle, squash = 0) {
    if (size < 1) return;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(angle);
    ctx.scale(1 + squash, 1 - squash);
    if (size > 37) {
        ctx.shadowColor = '#50102260';
        ctx.shadowBlur = 4;
        ctx.shadowOffsetY = size * 0.068;
    }
    drawProduce(ctx, art.produce, kind, 0, 0, size);
    ctx.restore();
}

function cube(ctx, p, angle, r, color) {
    if (r < 0.65) return;
    const [dark, tone, light] = color;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(angle);
    ctx.scale(r, r);
    ctx.beginPath();
    ctx.moveTo(-1, -0.37);
    ctx.lineTo(0.16, 0.03);
    ctx.lineTo(1, -0.46);
    ctx.lineTo(1, 0.68);
    ctx.lineTo(0.18, 1.21);
    ctx.lineTo(-1, 0.8);
    ctx.closePath();
    finish(ctx, gradient(ctx, 0, 1.24, tone, dark), light, 0.12);
    ctx.beginPath();
    ctx.moveTo(-1, -0.37);
    ctx.lineTo(-0.14, -0.91);
    ctx.lineTo(1, -0.46);
    ctx.lineTo(0.16, 0.03);
    ctx.closePath();
    finish(ctx, gradient(ctx, -0.83, 0, light, tone), cream, 0.12);
    line(ctx, [0.16, 0.03, 0.18, 1.21], light, 0.11);
    ctx.restore();
}

// 落点与物件共用一条曲线，冲击后再按当帧位置修正果汁末端。
function arch(a, b, t, lift, side = 0) {
    const k = 4 * t * (1 - t);
    return { x: a.x + (b.x - a.x) * t + side * k, y: a.y + (b.y - a.y) * t - lift * k };
}

function stream(ctx, from, to, t, color, lift, side, width) {
    const end = arch(from, to, t, lift, side);
    if (!t || !width) return end;
    const edge = [],
        reverse = [],
        highlights = [];
    for (let i = 0; i <= 16; i++) {
        const q = i / 16;
        const p = arch(from, to, q * t, lift, side);
        const dx = to.x - from.x + 4 * side * (1 - 2 * q * t);
        const dy = to.y - from.y - 4 * lift * (1 - 2 * q * t);
        const r = width * (0.33 + 0.51 * (1 - q) * (1 - q) + Math.sin(24 * q - 16 * t) * 0.12);
        const k = r / Math.max(1, Math.hypot(dx, dy));
        edge.push(p.x - dy * k, p.y + dx * k);
        reverse.push(p.x + dy * k, p.y - dx * k);
        highlights.push(p.x - 0.59 * dy * k, p.y + 0.59 * dx * k);
    }
    ctx.beginPath();
    for (let i = 0; i < edge.length; i += 2) ctx.lineTo(edge[i], edge[i + 1]);
    for (let i = reverse.length - 2; i >= 0; i -= 2) ctx.lineTo(reverse[i], reverse[i + 1]);
    ctx.closePath();
    const g = ctx.createLinearGradient(from.x, from.y, end.x, end.y);
    g.addColorStop(0, color[2]);
    g.addColorStop(0.22, color[1]);
    g.addColorStop(0.73, color[1] + 'cc');
    g.addColorStop(1, color[2]);
    finish(ctx, g, color[0] + 'a6', 1);
    line(ctx, highlights, cream, width * 0.16);
    return end;
}

// 像水滴落入碗中一样，连续的液膜自下而上卷起，边缘拉开后甩出独立的汁珠。
function crown(ctx, p, t, r, color) {
    if (t <= 0 || t >= 1) return;
    const width = r * (0.32 + 0.68 * t);
    const height = r * (0.32 + 0.31 * Math.sin(t * Math.PI));
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.globalAlpha *= Math.sin(t * Math.PI);
    ctx.beginPath();
    ctx.moveTo(-width * 0.6, 5);
    for (let i = 0; i <= 8; i++) {
        const f = i / 4 - 1;
        const x = f * width;
        const y = -height * (0.61 + 0.27 * Math.sin(i * 13.67 + t * 5) + 0.19 * Math.abs(f));
        ctx.quadraticCurveTo(x - width * 0.14, 9, x, y);
        ctx.quadraticCurveTo(x + width * 0.05, y - 2, x + width * 0.05, y + 2);
    }
    ctx.quadraticCurveTo(width * 0.74, 0, width * 0.6, 5);
    ctx.quadraticCurveTo(0, height * 0.72, -width * 0.6, 5);
    const paint = gradient(ctx, -height, height * 0.3, color[2], color[0] + 'a4');
    paint.addColorStop(0.42, color[1] + 'df');
    paint.addColorStop(0.86, color[2]);
    finish(ctx, paint, cream, 1.3);
    for (let i = 0; i < 16; i++) {
        const u = i / 8 - 1;
        const x = u * width * (1 + 0.36 * t);
        const y = -height * (0.45 + 0.4 * Math.sin(i * 12.92) + 1.21 * t);
        drop(ctx, { x, y }, 3.8 + 1.7 * Math.sin(i), color, Math.atan2(y, x), 1.45);
    }
    ctx.restore();
}

function mintLeaf(ctx, p, size, angle) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.scale(size, size);
    ctx.rotate(angle);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(9, -18, 32, 0);
    ctx.quadraticCurveTo(17, 17, 0, 0);
    finish(ctx, gradient(ctx, -8, 9, '#d5f52d', '#398312'), '#32651b', 1);
    line(ctx, [1, 0, 25, -0.5], '#eeff98', 1.2);
    ctx.restore();
}

export function orchardSky(ctx, frame, layout, art) {
    const { t, x, y, age, fade, flash, form, skill, awakened } = frame;
    if (!fade) return;
    const ice = form === 4;
    const { cy, ry, height } = layout;
    const strength = art.energy?.power || 0;
    ctx.save();
    ctx.globalAlpha *= fade;
    // 让木桌的日光和叶影被汁液、霜层染色，保留木纹与原来的采光方向。
    const tint = ice ? frost : colors[skill.kinds[0]];
    const g = ctx.createRadialGradient(x, y, 10, center, cy, height * 0.72);
    g.addColorStop(0, tint[1] + '74');
    g.addColorStop(0.5, ice ? '#126496aa' : '#63311f70');
    g.addColorStop(1, tint[2] + '95');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 390, height);
    ctx.globalAlpha *= 0.086 + 0.25 * flash;
    for (let i = -5; i < 6; i += 2) {
        const dx = i * 64 + Math.sin(age * 4 + i) * 24;
        const band = ctx.createLinearGradient(dx - 30, 0, dx + 30, -40);
        band.addColorStop(0, tint[2] + '00');
        band.addColorStop(0.47, tint[2]);
        band.addColorStop(1, tint[2] + '00');
        line(ctx, [dx, 0, dx + height * 0.67, height], band, 70);
    }
    ctx.restore();
    ctx.save();
    ctx.globalAlpha *= fade;
    const origin = Math.atan2(y - cy, x - center);
    const bowl = { x: center, y: cy };
    for (let i = 0; i < (awakened ? 44 : 24); i++) {
        const q = (t * 1.54 + i * 0.618) % 1;
        const a = origin + 2.4 * i + 0.38 * q;
        const p = point(bowl, a, ry + 4 + (54 + strength * 28) * q * (1 + 0.58 * Math.sin(i * 7)));
        if (p.x < -25 || p.x > 415) continue;
        const k = Math.sin(q * Math.PI);
        if (!ice && i % 4 === 0) mintLeaf(ctx, p, k * (0.56 + 0.35 * strength), i + age * 4);
        else drop(ctx, p, k * 5.8, ice ? frost : colors[skill.kinds[i % 3]], a, 1.4);
    }
    ctx.restore();
}

function rim(ctx, frame, layout) {
    const { cy, ry } = layout;
    const { x, y, t, form, skill } = frame;
    const origin = Math.atan2(y - cy, x - center);
    const ice = form === 4;
    const sweep = smooth((t - 0.27) / 0.51);
    if (!sweep) return;
    for (let i = 0; i < 3; i++) {
        const color = ice ? frost : colors[skill.kinds[i]];
        const r = ry - 3 * i;
        for (const side of sides) {
            const a = origin + side * (sweep * 3.48 + i * 0.062);
            const b = a - side * (0.35 + 1.74 * sweep);
            const lo = Math.min(a, b),
                hi = Math.max(a, b);
            band(ctx, center, cy, r, r, lo, hi, color[1] + '58', 11);
            band(ctx, center, cy, r + 1, r + 1, lo, hi, cream, 1.26);
            const p = point({ x: center, y: cy }, a, r);
            shine(ctx, p, 23, color, 0.6);
            glint(ctx, p.x, p.y, 5, 9, cream);
        }
    }
}

// 果汁喷泉落在包裹边缘，透视窗口内不填色，留出记忆时间。
function juice(ctx, frame, layout, targets, art) {
    const { t, age, skill } = frame;
    const rise = smooth(t * 3);
    const press = smooth((t - 0.25) / 0.27);
    const height = Math.min(99, frame.y - 102);
    for (const [i, kind] of skill.kinds.entries()) {
        const v = {
            x: frame.x + (i - 1) * 58 * rise * (1 - press),
            y: frame.y - height * rise * (1 - press)
        };
        const size = (29 + rise * 25) * (1 - smooth((t - 0.44) / 0.12));
        fruit(ctx, art, v, kind, size, (i - 1) * press, 0.34 * press);
    }
    crown(ctx, frame, t * 1.37, 103, colors[skill.kinds[0]]);
    for (let i = 0; i < 8; i++) {
        const q = clamp(t * 1.41 - i * 0.023);
        if (!q || q === 1) continue;
        const end = point(frame, (i * tau) / 8 + age * 0.23, 118, 68);
        const color = colors[skill.kinds[i % 3]];
        const tip = stream(ctx, frame, end, q, color, 62 + 20 * Math.cos(i), 0, 14 * (1 - q));
        drop(ctx, tip, 7 * (1 - q), color, i);
    }
    for (const [i, p] of targets.entries()) {
        const color = colors[skill.kinds[i % 3]];
        const q = smooth((t - 0.045 * i) / 0.35);
        const a = Math.atan2(frame.y - p.y, frame.x - p.x);
        const end = point(p, a, 29);
        const v = stream(ctx, frame, end, q, color, 45, 12 * (i - 1), 8 * (1 - 0.79 * q));
        drop(ctx, v, 5, color);
        if (q < 1) continue;
        const r = 30 + Math.sin(age * 8 + i) * 1.7;
        oval(ctx, p.x, p.y, r, r, null, color[0], 4);
        oval(ctx, p.x, p.y, r, r, null, color[2], 2.3);
        const light = point(p, age * 4 + i, r);
        glint(ctx, light.x, light.y, 6, 10, cream);
        burst(ctx, p, (t - 0.35 - i * 0.045) * 3.4, 63, color, 10);
    }
    if (t < 0.52) glint(ctx, frame.x, frame.y, 14 * rise, 26 * rise, cream);
}

function bounce(ctx, frame, layout, targets, art) {
    const { t, skill } = frame;
    const count = targets.length || 3;
    for (let i = 0; i < count; i++) {
        const kind = skill.kinds[i % 3];
        const color = colors[kind];
        const end = targets[i] || point({ x: center, y: layout.cy }, (tau * i) / count - 0.6, 104);
        const strike = 0.52 + i * 0.046;
        const q = clamp((t - 0.06 * i) / (strike - 0.06 * i));
        const rebound = clamp((t - strike) / 0.33);
        const h = Math.min(163, (frame.y + end.y) * 0.5 - 105);
        const bend = Math.max(
            -63,
            Math.min(63, ((i % 3) - 1) * 49 + (center - (frame.x + end.x) * 0.5) * 0.46)
        );
        const tip = stream(ctx, frame, end, q, color, h, bend, 11 - 8 * q);
        const p = arch(tip, frame, rebound, 61, -bend * 0.5);
        const squash = 0.31 * Math.exp(-Math.abs(t - strike) * 43);
        const size = (30 + 50 * Math.sin(q * Math.PI * 0.81)) * (1 - rebound * rebound);
        shine(ctx, p, size, color);
        for (let j = 0; j < 7; j++) {
            const k = (frame.age * 1.8 + j / 7) % 1;
            const v = arch(frame, end, q * (1 - 0.35 * k), h, bend);
            drop(ctx, point(v, 8 * j, 15), 6 * (1 - k), color);
        }
        fruit(ctx, art, p, kind, size, Math.sin(q * tau) * 0.7, squash);
        burst(ctx, end, rebound, 67, color);
    }
}

function aroma(ctx, frame, layout, targets) {
    const { t, age, skill } = frame;
    for (let i = 0; i < (targets.length || 4); i++) {
        const p = targets[i] || point({ x: center, y: layout.cy }, (i * tau) / 4 - 0.64, 119);
        const color = colors[skill.kinds[i % 3]];
        const q = smooth((t - 0.042 * i) / 0.52);
        const bend = Math.sin(i * 4 + age) * 38;
        const tip = stream(ctx, frame, p, q, color, 55, bend, 5);
        for (let j = 1; j < 6; j++) {
            const u = (q * j) / 6;
            const leaf = arch(frame, p, u, 55, bend);
            mintLeaf(ctx, leaf, 0.61 * Math.sin(u * Math.PI), j * 2.5 + age);
        }
        const a = age * 2 + i;
        const size = 14 * q * (1 - smooth((t - 0.56 - i * 0.04) * 4));
        shine(ctx, tip, size * 4, color);
        for (let j = 0; j < 6; j++) {
            const angle = a + (j * tau) / 6;
            const petal = point(tip, angle, size);
            const g = gradient(ctx, petal.y - size, petal.y + size, cream, color[1]);
            oval(ctx, petal.x, petal.y, size * 1.06, size * 0.51, g, color[2], 1.45, angle);
        }
        drop(ctx, tip, size * 0.62, colors[7]);
        burst(ctx, p, (t - 0.52 - i * 0.042) * 3.2, 83, color);
    }
    const breeze = clamp((t - 0.24) * 1.48);
    for (let i = 0; i < 26; i++) {
        const a = 2.41 * i + age * 0.84;
        const p = point(frame, a, breeze * (154 + 38 * Math.sin(i * 3)), breeze * 131);
        p.y += breeze * breeze * 61;
        const size = Math.sin(breeze * Math.PI) * (5.9 + Math.sin(i));
        const tint = colors[skill.kinds[i % 3]];
        oval(ctx, p.x, p.y, size, size * 0.45, tint[2], tint[1], 0.65, a + age * 5);
    }
}

function spiral(ctx, frame, layout, targets) {
    const { x, y, t, age, skill } = frame;
    const r = smooth(t / 0.4) * (1 - 0.54 * smooth((t - 0.61) / 0.32));
    for (let i = 0; i < 3; i++) {
        const color = colors[skill.kinds[i]];
        const a = (tau * i) / 3 - age * 5.7;
        ctx.beginPath();
        for (let n = 0; n <= 50; n++) {
            const q = n / 50;
            const p = point(frame, a + q * 5, r * q * 116, r * q * 64);
            ctx.lineTo(p.x, p.y - q * 42);
        }
        finish(ctx, null, color[0] + '5d', 22);
        finish(ctx, null, color[1] + 'd4', 15);
        finish(ctx, null, color[2] + 'd8', 5);
        finish(ctx, null, cream, 1.65);
        for (let j = 0; j < 12; j++) {
            const q = (j * 0.618 + age * 0.53) % 1;
            const p = point({ x, y: y - q * 42 }, a + q * 5, r * q * 116, r * q * 64);
            if (j % 3 === 0) cube(ctx, p, j + age * 4, 11 * r * Math.sin(q * Math.PI), color);
            else drop(ctx, p, 3 + q * 3, color, j);
        }
    }
    for (const [i, p] of targets.entries()) {
        const q = smooth((t - 0.26 - i * 0.053) * 2.4);
        const color = colors[skill.kinds[i % 3]];
        // 细绳跟随正在回盘的单件，不能把槽位中心当成固定终点。
        const tip = stream(ctx, frame, p, q, color, 24, sides[i % 2] * 51, 6);
        glint(ctx, tip.x, tip.y, 7, 13, cream);
        if (q === 1) oval(ctx, p.x, p.y, 28, 28, null, color[2], 3);
    }
}

function crystal(ctx, p, size, angle) {
    if (size < 1) return;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(angle);
    ctx.scale(size, size);
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
        const a = (i * tau) / 6;
        ctx.lineTo(Math.cos(a), Math.sin(a));
    }
    ctx.closePath();
    finish(ctx, gradient(ctx, -1, 1, '#ecffffeb', '#38c4ff99'), cream, 0.11);
    for (let i = 0; i < 6; i++) {
        ctx.rotate(tau / 6);
        line(ctx, [0, 0, 0.94, 0], '#238cc1bb', 0.09);
        line(ctx, [0.64, -0.21, 0.43, 0, 0.64, 0.21], cream, 0.105);
    }
    ctx.restore();
}

function sorbet(ctx, frame, layout, targets) {
    const { age, t, x, y } = frame;
    const clock = { x: center, y: (layout.cy - layout.ry + 46) * 0.5 };
    const reach = smooth(t / 0.52);
    crown(ctx, frame, t * 1.36, 72, frost);
    // 首关不计时，冰沙改为跟随待开的包裹，避免引导玩家盯住无关的计时器。
    const ends = frame.power.seconds ? [clock] : targets;
    for (const [i, p] of ends.entries()) {
        const tip = stream(
            ctx,
            frame,
            p,
            reach,
            frost,
            25,
            sides[i % 2] * 49,
            9 * (1 - 0.77 * reach)
        );
        crystal(ctx, tip, 21 * (1 - reach), age * 4);
        if (reach < 1) continue;
        burst(ctx, p, (t - 0.52) * 3.25, 76, frost);
        for (const side of sides) {
            const dx = p === clock ? 53 : 26;
            crystal(ctx, { x: p.x + side * dx, y: p.y }, 12, side * age * 2);
        }
    }
    const wave = smooth((t - 0.22) * 2);
    for (let i = 0; i < 23; i++) {
        const a = i * 2.4;
        const end = point({ x: center, y: layout.cy }, a, layout.ry - 8);
        const tip = arch(frame, end, wave, 18, 27 * Math.cos(i));
        const size = (10 + 5 * Math.sin(i * 4)) * Math.sin(t * Math.PI);
        if (i % 3 === 0) cube(ctx, tip, a + age * 2, size * 0.94, frost);
        else crystal(ctx, tip, size, a + age * 2);
    }
    glint(ctx, x, y, 10, 25, cream);
}

// 在碗的上空抛出三种配方水果，飞到最高点后分别沿抛物线落向实际受影响的位置。
function feast(ctx, frame, layout, targets, art) {
    const { t, skill, age, awakened } = frame;
    const hub = { x: center, y: layout.cy };
    const count = awakened ? 12 : 6;
    crown(ctx, frame, t * 1.42, awakened ? 126 : 94, colors[skill.kinds[2]]);
    for (let i = 0; i < count; i++) {
        const a = (tau * i) / count + age * 0.63;
        const p = point(hub, a, layout.ry * 0.92, layout.ry * 0.82);
        const kind = skill.kinds[i % 3];
        const q = smooth((t - 0.03 * (i % 3)) / 0.46);
        const lift = 45 + 19 * Math.sin(i);
        const bend = Math.sin(a) * 28;
        const tip = stream(ctx, frame, p, q, colors[kind], lift, bend, 7 - 5 * q);
        mintLeaf(ctx, tip, q * 0.85, a + 0.6);
        burst(ctx, p, (t - 0.52 - (i % 3) * 0.061) * 2.6, 78, colors[kind], 12);
    }
    for (const [i, p] of targets.entries()) {
        const q = smooth((t - 0.5 - 0.024 * i) * 4.4);
        if (!q) continue;
        const color = colors[skill.kinds[i % 3]];
        const v = arch(frame, p, q, 36, 0);
        drop(ctx, v, 9 * (1 - q), color);
        if (q === 1) oval(ctx, p.x, p.y, 29, 29, null, color[2], 3);
    }
    // 二段时再由碗缘向上喷出一层水果弧，逆向旋转，避免遮住中心。
    if (awakened) {
        for (let i = 0; i < 18; i++) {
            const angle = (i * tau) / 18 - age * 1.4;
            const r = layout.ry * (0.74 + 0.3 * smooth(t * 2));
            const p = point(hub, angle, r, r * 0.79);
            const size = (25 + 11 * Math.cos(i)) * Math.sin(t * Math.PI);
            fruit(ctx, art, p, skill.kinds[i % 3], size, angle);
        }
    }
    for (let i = 0; i < 3; i++) {
        const kind = skill.kinds[i];
        const color = colors[kind];
        const q = smooth((t - 0.025 * i) * 2.55);
        const py = Math.max(124, layout.cy - layout.ry * 0.73);
        const top = {
            x: center + (i - 1) * 97,
            y: py + (i === 1 ? -26 : 17) + Math.sin(6 * age + i) * 7
        };
        const down = smooth((t - 0.52 - 0.04 * i) * 2.97);
        const destination = targets[i] || point(hub, (i * tau) / 3, 87);
        const apex = arch(frame, top, q, 22, (i - 1) * 23);
        const p = arch(apex, destination, down, 26, 27 * Math.sin(i));
        const size = (awakened ? 98 : 79) * (0.16 + 0.84 * q) * (1 - down * 0.73);
        stream(ctx, frame, p, 1, color, 17, (i - 1) * 38, 19 * (1 - down));
        shine(ctx, p, size * 0.93, color);
        for (let j = 0; j < 9; j++) {
            const a = age * 5 + (j * tau) / 9;
            const v = point(p, a, size * 0.64, size * 0.55);
            drop(ctx, v, 4 + 2 * Math.sin(j + age), color, a, 1.48);
        }
        fruit(ctx, art, p, kind, size, Math.sin(age * 4 + i) * 0.33, 0.073 * Math.sin(age * 6));
        glint(ctx, p.x - size * 0.23, p.y - size * 0.27, 6, 12, cream);
    }
    shine(ctx, frame, 56 + 36 * frame.flash, colors[8]);
    glint(ctx, frame.x, frame.y, 21, 33, cream);
}

const actions = [juice, bounce, aroma, spiral, sorbet, feast];

export function orchardMagic(ctx, frame, layout, poses, art) {
    const { form, t, fade, power, skill } = frame;
    if (!fade) return;
    const ids = power.returning?.length ? power.returning : power.targets;
    const targets = ids.map((id) => poses.get(id)).filter(Boolean);
    const assist = poses.get(power.assist);
    if (assist && !targets.includes(assist)) targets.unshift(assist);
    ctx.save();
    ctx.globalAlpha *= fade;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;
    const color = form === 4 ? frost : colors[skill.kinds[2]];
    const shade = ctx.createRadialGradient(frame.x, frame.y, 21, center, layout.cy, layout.ry);
    shade.addColorStop(0, '#24102049');
    shade.addColorStop(1, '#26122b6b');
    oval(ctx, center, layout.cy, layout.ry - 4, layout.ry - 4, shade);
    shine(ctx, frame, 54 + frame.flash * 60, color, 0.76);
    rim(ctx, frame, layout);
    actions[form](ctx, frame, layout, targets, art);
    const q = (t - 0.52) * 3.29;
    if (q > 0 && q < 1) {
        burst(ctx, frame, q, 144, color, 32);
        const r = q * (2 - q) * 122;
        ctx.globalAlpha *= 1 - q;
        oval(ctx, frame.x, frame.y, r, r * 0.82, null, color[1], 10 * (1 - q));
        oval(ctx, frame.x, frame.y, r + 3, r * 0.82 + 3, null, cream, 2);
    }
    ctx.restore();
}
