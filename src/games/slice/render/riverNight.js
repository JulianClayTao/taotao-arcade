import { center, fillSurface } from './layout.js';
import { smooth } from './jadeCast.js';
import { glint } from './motifBurst.js';
import { glow } from './lanternMagic.js';
import { line, oval, finish, gradient } from '../../../utils/canvas.js';

// 演出共用的江岸。远山和临水屋檐留在地平线以下，河面随每轮花火重新着色。
const gold = '#ffbd55';
const light = '#fff3bf';
const sides = [-1, 1];

function hills(ctx, shore, depth) {
    ctx.beginPath();
    ctx.moveTo(-40, shore);
    for (let x = -40; x <= 430; x += 3) {
        const i = x + depth * 127;
        const ridge = 12 * Math.sin(i * 0.051) + 5 * Math.sin(i * 0.2) + 2 * Math.sin(i);
        const height = (32 + 0.28 * Math.abs(x - center) + ridge) * depth;
        ctx.lineTo(x, shore - height);
    }
    ctx.lineTo(430, shore);
    finish(ctx, depth === 1 ? '#362957' : '#1b1c41');
}

function pavilion(ctx, x, shore, scale, levels) {
    ctx.save();
    ctx.translate(x, shore);
    ctx.scale(scale, scale);
    line(ctx, [0, -7, 0, -levels * 12 - 14], '#211738', 2);
    for (let i = 0; i < levels; i++) {
        const w = 26 - 2.25 * i;
        const y = -12 * i;
        ctx.fillStyle = '#150f29';
        ctx.fillRect(-w * 0.64, y - 11, w * 1.28, 13);
        ctx.fillStyle = i % 2 ? '#ff7028' : '#ffe087';
        for (let j = -2; j <= 2; j++) ctx.fillRect((j * w) / 4 - 1.4, y - 8, 2.8, 6);
        ctx.beginPath();
        ctx.moveTo(-w, y - 14);
        ctx.quadraticCurveTo(-w * 0.58, y - 7, 0, y - 21);
        ctx.quadraticCurveTo(w * 0.58, y - 7, w, y - 14);
        ctx.bezierCurveTo(w * 0.8, y - 6, -w * 0.8, y - 6, -w, y - 14);
        finish(ctx, '#110d24', '#ffad56', 0.8);
        for (const side of sides) {
            oval(ctx, side * (w - 3), y - 9, 1.25, 2, '#ff6126');
        }
    }
    glint(ctx, 0, -12 * levels - 14, 2, 4, light);
    ctx.restore();
}

function town(ctx, shore, t) {
    hills(ctx, shore, 1);
    hills(ctx, shore, 0.7);
    for (let i = 0; i < 54; i++) {
        const x = i * 8 - 15;
        const top = shore - 13 - 10 * Math.sin(i * 31.98) - 7 * Math.sin(i * 0.25);
        ctx.fillStyle = '#11112b';
        ctx.fillRect(x, top, 9, shore - top + 2);
        ctx.fillStyle = i % 3 ? '#ff983e' : '#fff2a1';
        ctx.fillRect(x + 2, top + 2, 2.6, 1.9);
        ctx.fillRect(x + 6, top + 2, 1, 2);
    }
    pavilion(ctx, 23, shore, 1.21, 4);
    pavilion(ctx, 78, shore, 0.75, 2);
    pavilion(ctx, 345, shore, 1.08, 6);
    pavilion(ctx, 382, shore, 0.87, 2);
    // 桥身和拱门共用同一条弧上的灯带。
    for (let i = -2; i <= 2; i++) {
        const x = center + i * 47;
        ctx.beginPath();
        ctx.moveTo(x - 25, shore);
        ctx.lineTo(x - 25, shore - 17);
        ctx.lineTo(x + 25, shore - 17);
        ctx.lineTo(x + 25, shore);
        ctx.bezierCurveTo(x + 14, shore - 17, x - 14, shore - 17, x - 22, shore);
        finish(ctx, '#24112b', '#d97754', 0.8);
    }
    for (let i = 0; i < 98; i++) {
        const x = i * 4;
        const bridge = x > 77 && x < 313;
        const y = shore - (bridge ? 19 : 3);
        ctx.fillStyle = i % 3 === 0 ? '#ff9144' : light;
        ctx.fillRect(x, y, 1.7, 1.6);
        if (i % 4 === 0) glow(ctx, x, y, 14, '#ff6522', 0.48 + 0.14 * Math.sin(i + t * 3));
    }
}

function reflection(ctx, t, x, y, size, intensity, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, 0.52);
    glow(ctx, 0, 18, 59 * size, color, 0.26 * intensity);
    ctx.restore();
    ctx.fillStyle = color;
    for (let i = 0; i < 31; i++) {
        const u = i / 31;
        const phase = x + i * 2.67 + Math.cos(i * x);
        const offset = (3 + 13 * u) * Math.sin(phase + t * 1.8);
        const width = (0.65 + 0.31 * Math.cos(phase - 3 * t)) * size * (8 + u * 19);
        ctx.globalAlpha = intensity * (1 - u) ** 2 * (0.71 + 0.27 * Math.sin(t * 4 + i));
        const py = y + 2 + 166 * u ** 1.56 + 1.4 * Math.sin(phase + t);
        ctx.fillRect(x + offset - width / 2, py, width, 0.7 + u * 1.75);
        ctx.fillRect(x - 2.4 * offset, py + 1.8, width * 0.45, 0.9);
    }
    ctx.globalAlpha = 1;
}

// 最后一轮从桥心向两端依次点燃。火束飞到顶点后散成碎金，倒影跟随桥上的亮度。
function bridgeFans(ctx, shore, age) {
    if (age < 0 || age > 1.91) return;
    for (let i = -2; i <= 2; i++) {
        const t = age - Math.abs(i) * 0.17;
        if (t <= 0 || t >= 1.56) continue;
        const x = center + i * 47;
        const y = shore - 19;
        const fade = smooth((1.56 - t) / 0.89);
        const lightUp = fade * (0.39 + 0.61 * Math.exp(-t * 6));
        glow(ctx, x, y, 42, gold, lightUp);
        reflection(ctx, t, x, shore, 1.45, lightUp, gold);
        const height = (0.274 - Math.abs(i) * 0.053) * shore;
        ctx.beginPath();
        for (let j = -3; j <= 3; j++) {
            const vx = i * 19 + j * 17;
            const peak = height * (1 - j * j * 0.036);
            for (let k = 0; k < 17; k++) {
                const u = t - k * 0.024;
                if (u <= 0) break;
                const phase = k * 53 + j * 23 + i * 5;
                const spread = 11 * u * u;
                const px = x + vx * u + spread * Math.cos(phase);
                const py = y - peak * u * (2.62 - 1.72 * u) + spread * Math.sin(phase);
                if (py > y) continue;
                const tail = 0.023 * Math.max(0, 1 - u);
                ctx.moveTo(px, py);
                ctx.lineTo(px - vx * tail, py + 0.76 + tail * peak * (2.62 - 3.44 * u));
            }
        }
        ctx.globalAlpha = 0.18 * fade;
        finish(ctx, null, '#ff801c', 4);
        ctx.globalAlpha = 0.91 * fade;
        finish(ctx, null, gold, 1.4);
        ctx.globalAlpha = 1;
    }
}

function paperLights(ctx, h, t) {
    for (let i = 0; i < 17; i++) {
        const a = i * 6.73;
        const u = (i * 0.47 + t * (0.031 + 0.004 * (i % 6))) % 1;
        const dx = 166 + 28 * Math.sin(a + u * 1.3);
        const x = center + (i % 2 ? dx : -dx);
        const y = h * (0.74 - 0.81 * u);
        const r = (1.3 + 0.75 * (i % 4)) * (1 - u * 0.45);
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(0.2 * Math.cos(t + i));
        ctx.globalAlpha = smooth(u * 8) * smooth(6 - u * 6) * 0.87;
        glow(ctx, 0, 0, 5.8 * r, '#ff701a', 0.66);
        ctx.fillStyle = '#ff7929';
        ctx.fillRect(-r, -r * 1.4, r * 2, r * 2.5);
        ctx.fillStyle = light;
        ctx.fillRect(-0.7 * r, -0.27 * r, r * 1.4, r);
        ctx.restore();
    }
}

export function riverNight(ctx, layout, t, shells, fade) {
    const h = layout.height;
    const shore = h * 0.771;
    ctx.save();
    ctx.globalAlpha = fade;
    const sky = gradient(ctx, 0, shore, '#030821', '#ee8061');
    sky.addColorStop(0.39, '#091338');
    sky.addColorStop(0.74, '#251e58');
    sky.addColorStop(0.9, '#9b496b');
    ctx.fillStyle = sky;
    fillSurface(ctx, layout);
    ctx.fillStyle = gradient(ctx, shore, h, '#302246', '#06091b');
    ctx.fillRect(layout.surface.x, shore, layout.surface.width, layout.surface.height);
    ctx.save();
    ctx.translate(178, h * 0.34);
    ctx.rotate(-0.65);
    ctx.scale(1, 0.47);
    ctx.globalCompositeOperation = 'lighter';
    for (let i = -4; i <= 4; i++) {
        const y = 46 * Math.sin(i * 2.37 + t * 0.09);
        glow(ctx, i * 64, y, 93 + 40 * Math.cos(i * 4), '#485af5', 0.095);
    }
    ctx.restore();
    for (let i = 1; i < 148; i++) {
        const x = (i * 137.51) % 390;
        const y = 0.69 * h * Math.abs(Math.sin(i * 28.71)) ** 1.6;
        const k = 0.53 + 0.46 * Math.sin(i * 8.73 + t * (1 + (i % 4)));
        ctx.globalAlpha = fade * k;
        ctx.fillStyle = i % 4 ? '#ffedcf' : '#8de6ff';
        ctx.fillRect(x, y, 0.62 + k, 0.62 + k);
        if (i % 14 === 0) glint(ctx, x, y, 2.6, 4, light);
    }
    ctx.globalAlpha = fade;
    town(ctx, shore, t);
    ctx.globalCompositeOperation = 'lighter';
    for (const side of sides) {
        reflection(ctx, t, center + side * 155, shore, 1.2, fade, '#ff942b');
        reflection(ctx, t, center + side * 103, shore, 0.76, fade * 0.83, '#ffd278');
        reflection(ctx, t, center + side * 51, shore, 0.8, fade * 0.6, '#ff7748');
    }
    reflection(ctx, t, center, shore, 1.3, fade * 0.57, gold);
    // 每一轮的余光沿爆点在水面展开，先照亮岸线，再散成向近处扩散的波纹。
    for (const [at, x, , radius, , [tint]] of shells) {
        const age = t - at;
        if (age < 0 || age > 2.72) continue;
        const power = Math.exp(-age * 4.6) + 0.48 * smooth((2.72 - age) / 2.45);
        const width = 2.1 + radius / 53 + age;
        glow(ctx, x, shore - 44, radius * 1.74, tint, 0.29 * power);
        reflection(ctx, t, x, shore, width, power * 0.71, tint);
        for (let j = 0; j < 67; j++) {
            const u = j / 67;
            const dx = Math.sin(j * 37 + age * 1.51) * width * (3 + 13 * u);
            const y = shore + 1 + 0.23 * h * u ** 1.57;
            ctx.globalAlpha = power * (0.18 + 0.41 * Math.cos(t * 5 + j) ** 2) * (1 - u);
            ctx.fillStyle = j % 4 ? tint : light;
            ctx.fillRect(x + dx, y, 3 + u * 16, 1.15);
        }
        ctx.globalAlpha = 1;
    }
    bridgeFans(ctx, shore, t - shells[shells.length - 1][0]);
    if (t > 1) paperLights(ctx, h, t - 1);
    ctx.restore();
}
