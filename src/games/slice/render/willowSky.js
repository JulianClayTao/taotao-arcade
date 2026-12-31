import { smooth } from './jadeCast.js';
import { glint } from './motifBurst.js';
import { glow } from './lanternMagic.js';
import { finish } from '../../../utils/canvas.js';

const pearl = '#fffbe4';
const shells = new Map();

// 朝向分布在球面上。让靠近镜头的亮星有更长的留光，远侧的星点先暗下去。
function shell(count) {
    if (shells.has(count)) return shells.get(count);
    const bands = [[], [], []];
    for (let i = 0; i < count; i++) {
        const phase = 15.37 * Math.sin(i * 83.1 + count);
        const depth = (2 * i + 1) / count - 1;
        const angle = i * 2.39996 + 0.073 * Math.cos(phase * 7);
        const r = Math.sqrt(1 - depth * depth) * (1 + 0.093 * Math.sin(phase));
        const band = Math.floor(((depth + 1) * 3) / 2);
        const dy = Math.sin(angle) * r;
        bands[band].push({
            dx: Math.cos(angle) * r,
            dy,
            z: 0.23 * depth,
            delay: 0.034 * (1 + Math.sin(phase)),
            life: 2.27 + 0.14 * depth + 0.39 * Math.cos(phase) - 0.8 * Math.max(0, dy),
            length: 0.93 + 0.32 * Math.sin(phase * 3),
            drag: 2.14 + 0.47 * Math.sin(phase * 17),
            gravity: 0.17 + 0.037 * Math.cos(phase * 5),
            drift: 0.032 * Math.sin(phase * 11),
            phase
        });
    }
    shells.set(count, bands);
    return bands;
}

// 星火离开球心时速度最快，阻力让水平速度衰减，重力把末梢逐渐拉成垂柳。
function point(star, age, radius) {
    const span = 1 - Math.exp(-star.drag * age);
    const scale = radius / (1 - star.z * span);
    const fall = (age * age) / (1 + 0.19 * age);
    return {
        x: scale * (star.dx * span + (star.drift + 0.023) * fall),
        y: scale * (star.dy * span + star.gravity * fall - 0.067 * span)
    };
}

function streamers(ctx, stars, age, radius, tint, strength) {
    // 头、中、尾分开合批，让亮丝从尖端向后渐细、渐暗。
    for (let j = 2; j >= 0; j--) {
        ctx.beginPath();
        for (const star of stars) {
            const burn = age - star.delay;
            if (burn <= 0) continue;
            const length = star.length * Math.min(1, burn);
            const a = Math.max(0, burn - (length * (j + 1) ** 2) / 9);
            const b = Math.min(star.life, burn - (length * j ** 2) / 9);
            if (b <= a) continue;
            const from = point(star, a, radius);
            const mid = point(star, (a + b) / 2, radius);
            const end = point(star, b, radius);
            ctx.moveTo(from.x, from.y);
            ctx.quadraticCurveTo(
                2 * mid.x - (from.x + end.x) / 2,
                2 * mid.y - (from.y + end.y) / 2,
                end.x,
                end.y
            );
        }
        ctx.globalAlpha = strength * (0.125 - j * 0.049);
        finish(ctx, null, tint, 5 - j * 0.8);
        ctx.globalAlpha = strength * (0.9 - j * 0.355);
        finish(ctx, null, tint, 1.47 - j * 0.42);
        if (j === 0) {
            ctx.globalAlpha = 0.79 * strength;
            finish(ctx, null, pearl, 0.67);
        }
    }
}

function glitter(ctx, stars, age, radius, tint, strength, count) {
    ctx.beginPath();
    for (const star of stars) {
        for (let i = 0; i < count; i++) {
            const lag = (i / count) * star.length;
            const t = age - lag - star.delay;
            if (t <= 0) break;
            if (t > star.life) continue;
            const k = star.phase + i * 12.9;
            const glimmer = Math.cos(k * 3.74 + age * 18);
            if (i > 0 && glimmer < lag * 0.8 - 0.67) continue;
            const p = point(star, t, radius);
            const x = p.x + lag * (Math.cos(k) * 6 + 3 * age);
            const y = p.y + lag * (Math.sin(k) * 6 + 16 * lag);
            const s = (1.24 + glimmer) * (1 - 0.53 * lag);
            ctx.moveTo(x, y);
            ctx.lineTo(x + s * star.dx, y + s * (star.dy + t * 0.83));
        }
    }
    if (count < 6) {
        ctx.globalAlpha = strength * 0.26;
        finish(ctx, null, tint, 3.46);
    }
    ctx.globalAlpha = strength;
    finish(ctx, null, pearl, 1.12);
}

function spray(ctx, n, age, size, tint, hasTrails) {
    if (age <= 0 || age >= 3.12) return;
    const opacity = ctx.globalAlpha;
    const fade = opacity * smooth((3.12 - age) / 1.63);
    const bands = shell(n);
    let count = 4;
    if (hasTrails) count = size > 135 ? 11 : 7;
    for (let j = 0; j < bands.length; j++) {
        const stars = bands[j];
        const strength = fade * (0.46 + j * 0.26);
        if (hasTrails) streamers(ctx, stars, age, size, tint, strength);
        glitter(ctx, stars, age, size, tint, strength, count);
    }
    ctx.globalAlpha = opacity;
}

// 大朵在前、彩芯稍后绽开。分叉的碎花沿主花轨迹继续走一小段，再向四周散开。
export function willow(ctx, age, x, y, radius, palette) {
    if (age < 0 || age > 3.25) return;
    const [outer, inner] = palette;
    const large = radius > 135;
    ctx.save();
    ctx.translate(x, y);
    const flash = Math.exp(-age * 8.5);
    const haze = smooth((2.45 - age) / 1.88);
    glow(ctx, 0, 0, radius * 1.46, outer, 0.33 * flash + 0.14 * haze);
    glow(ctx, 0, 0, radius * 0.62, inner, flash + 0.16 * haze);
    glint(ctx, 0, 0, radius * flash, radius * flash * 0.4, pearl);
    const clock = large ? age : age * 1.43;
    spray(ctx, large ? 144 : 57, clock, radius, outer, true);
    if (clock > 0.16) {
        spray(ctx, large ? 74 : 32, (clock - 0.16) * 1.53, radius * 0.57, inner, false);
    }
    if (large && age > 0.57 && age < 2.42) {
        const stars = shell(144)[2];
        for (let i = 0; i < stars.length; i += 4) {
            const star = stars[i];
            const born = 1.02 + 0.43 * Math.cos(star.phase * 7.1);
            const elapsed = age - born;
            if (elapsed <= 0 || elapsed > 1.31) continue;
            const pos = point(star, born + 0.44 * elapsed, radius);
            ctx.save();
            ctx.translate(pos.x, pos.y);
            ctx.rotate(star.phase);
            glow(ctx, 0, 0, 29, inner, 0.53 * Math.exp(-elapsed * 5));
            spray(ctx, 13, elapsed * 2.4, 15 + 7 * Math.cos(star.phase), inner, false);
            ctx.restore();
        }
    }
    ctx.restore();
}
