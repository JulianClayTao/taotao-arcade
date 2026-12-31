import { center } from './layout.js';
import { band, alloy } from './vessel.js';
import { tau, clamp, smooth } from './jadeCast.js';
import { drawProduce } from './fruitBook.js';
import { glint } from './motifBurst.js';
import { gear } from './deviceEmblem.js';
import { steam } from './workshopBurst.js';
import { box, line, oval, finish, gradient } from '../../../utils/canvas.js';

const white = '#f3ffff';
const dark = '#041327';
const cyan = '#25eaff';
const hot = '#ff9b24';
const sides = [-1, 1];

function glow(ctx, x, y, r, color, intensity = 1) {
    if (r < 0.3 || intensity <= 0) return;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, white);
    g.addColorStop(0.28, color + 'b4');
    g.addColorStop(1, color + '00');
    ctx.save();
    ctx.globalAlpha *= intensity;
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
    ctx.restore();
}

function lit(ctx, tint, width) {
    finish(ctx, null, tint + '47', width * 3.4);
    finish(ctx, null, tint, width);
    finish(ctx, null, white, width * 0.36);
}

// 桌面四角的螺钉接入母线。冲程前逐格充能，泄压后电流反向涌回桌角。
export function workshopSky(ctx, frame, layout, art) {
    const { fade, t, age, color, flash, awakened } = frame;
    if (!fade) return;
    const { height, cy, ry } = layout;
    const charge = smooth(t / 0.52) - smooth((t - 0.52) / 0.47);
    const recovery = art.energy?.power ?? flash;
    ctx.save();
    ctx.globalAlpha *= fade;
    const shade = awakened ? '#050e28ee' : '#03142fc9';
    const ambient = gradient(ctx, 0, height, shade, '#03142f00');
    ambient.addColorStop((cy + ry + 4) / height, shade);
    ambient.addColorStop(layout.trayY / height, '#03142f22');
    ctx.fillStyle = ambient;
    ctx.fillRect(0, 0, 390, height);
    ctx.lineJoin = 'round';
    for (let i = 0; i < 4; i++) {
        const side = sides[i % 2];
        const dy = i < 2 ? -1 : 1;
        const x = center + side * 181;
        const y = dy < 0 ? 12 : height - 16;
        const end = cy + dy * ry * 0.77;
        const tint = awakened && i % 2 ? hot : color;
        glow(ctx, x, end, 119, tint, 0.52 + flash * 0.44);
        for (let k = 0; k < 3; k++) {
            const px = x - k * side * 8;
            const corner = end + dy * (40 - k * 20);
            const ex = center + side * (51 + k * 11);
            const ey = end - k * dy * 14;
            line(
                ctx,
                [x, y, px, y - dy * (13 + k * 8), px, corner, px - side * 28, ey, ex, ey],
                dark,
                5.2
            );
            finish(ctx, null, tint + '97', 1.8);
            const q = (age * 1.78 + k / 3) % 1;
            const phase = t < 0.52 ? q : 1 - q;
            const py = y + (corner - y) * phase;
            line(ctx, [px, py, px, py + (corner - py) * 0.08], tint, 3.6);
            finish(ctx, null, white, 1.2);
        }
        for (let j = 0; j < 9; j++) {
            const active = j < charge * 9;
            const py = end - dy * (3 + j * 6.6);
            line(ctx, [x - side * 6, py, x + side * 5, py - 2 * dy], active ? tint : '#264169', 4);
            if (active) finish(ctx, null, white, 1);
        }
        glow(ctx, x, y, 35 + 36 * flash + 24 * recovery, tint, 0.6 + 0.4 * charge);
    }
    ctx.restore();
}

function arc(ctx, from, to, q, tint, seed, width = 3) {
    if (q <= 0) return;
    const dx = (to.x - from.x) * q;
    const dy = (to.y - from.y) * q;
    const r = Math.max(1, Math.hypot(dx, dy));
    const n = Math.max(4, Math.ceil(r / 11));
    const spread = Math.min(14, r / 3);
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    for (let k = 1; k < n; k++) {
        const s = k / n;
        const jitter = Math.sin(k * 41.3 + seed) * Math.cos(k * 6.73 - seed);
        const j = (jitter * spread * Math.sin(Math.PI * s)) / r;
        ctx.lineTo(from.x + dx * s - dy * j, from.y + dy * s + dx * j);
    }
    ctx.lineTo(from.x + dx, from.y + dy);
    lit(ctx, tint, width);
    glint(ctx, from.x + dx, from.y + dy, width * 2, width * 4, white);
}

function sparks(ctx, p, q, r, tint, count) {
    if (q <= 0 || q >= 1) return;
    ctx.save();
    ctx.globalAlpha *= 1 - q;
    ctx.beginPath();
    for (let i = 0; i < count; i++) {
        const a = i * 2.4 + p.x;
        const radius = r * q * (1.64 - q) * (1 + 0.43 * Math.sin(i * 43));
        const dx = radius * Math.cos(a),
            dy = radius * Math.sin(a);
        const y = p.y + q * q * r * 0.36;
        ctx.moveTo(p.x + dx, y + dy);
        ctx.lineTo(p.x + dx * 0.77, y + dy * 0.77);
    }
    lit(ctx, tint, 2.1);
    ctx.restore();
}

// 电极贴合反应盘的十六个齿冠，旋角与外壳的能量回弹一致。
function contacts(ctx, frame, layout, art) {
    const { ry, cy } = layout;
    const { t, age, form, color, awakened } = frame;
    const angle = Math.atan2(frame.y - cy, frame.x - center);
    const shift = (art.energy?.power ?? frame.fade) * 0.32;
    const charge = smooth((t - 0.13) * 3.1) * smooth((0.92 - t) * 4);
    const kernel = form === 5;
    const spacing = awakened ? 2 : 4;
    const core = awakened ? { x: center, y: cy } : frame;
    for (let i = 0; i < 16; i++) {
        const a = (i * tau) / 16 + shift;
        const delay = Math.acos(Math.cos(a - angle)) * 0.085;
        const light = Math.sin(Math.PI * clamp((t - delay) * 1.5));
        const tint = awakened && i % 2 ? hot : color;
        const x = center + (ry - 5) * Math.cos(a);
        const y = cy + (ry - 5) * Math.sin(a);
        glow(ctx, x, y, 8 + 24 * light, tint, light);
        if (light > 0.15) {
            band(ctx, center, cy, ry - 12, ry - 12, a - 0.12, a + 0.12, tint, 4 * light);
            finish(ctx, null, white, 1.5 * light);
        }
        if (form === 2 && i % 4 === 1 && t < 0.74) {
            steam(ctx, x, y, a + Math.PI / 2, age * 1.7, charge * 0.78);
        }
        if (!kernel || !charge || i % spacing || t > 0.68) continue;
        const origin = t < 0.52 ? { x, y } : core;
        const end = t < 0.52 ? core : { x, y };
        arc(ctx, origin, end, charge, tint, Math.floor(age * 17) + i, 2.9);
    }
}

function flywheel(ctx, radius, theta, tint, steel = false) {
    const material = steel ? 'steel' : 'bronze';
    gear(ctx, 0, 0, radius, steel ? 8 : 12, material, theta);
    const shaft = radius * 0.26;
    oval(ctx, 0, 0, shaft, shaft, alloy(ctx, shaft, material), dark, 1.7);
    oval(ctx, 0, 0, shaft * 0.65, shaft * 0.65, dark, tint, 1.6);
    glow(ctx, 0, 0, shaft * 1.42, tint);
}

// 双侧从动轮沿齿线合拢，按齿数比反转，咬合点的切线带动物件飞开。
function mesh(ctx, frame, targets) {
    const { x, y, age, t, color } = frame;
    const spread = smooth((t - 0.52) * 3);
    const close = smooth(t / 0.44);
    const phase = age * 3 + 9 * t * t;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1 - spread * 0.82, 1 - spread * 0.82);
    for (const side of sides) {
        const distance = 60 + 170 * (1 - close);
        ctx.save();
        ctx.translate(side * distance, 0);
        flywheel(ctx, 24, Math.PI / 8 - phase * 1.5, cyan, true);
        ctx.restore();
        sparks(ctx, { x: 36 * side, y: 0 }, (t - 0.4) * 4, 80, hot, 14);
    }
    flywheel(ctx, 36, phase, color);
    ctx.restore();
    if (!spread || spread === 1) return;
    for (let i = 0; i < 7; i++) {
        const a = phase + (i * tau) / 7;
        const r = 40 + spread * 120;
        band(ctx, x, y, r, r * 0.89, a, a + 0.67, color, 7 * (1 - spread));
        finish(ctx, null, white, 1.6);
    }
    for (const p of targets) {
        const a = Math.atan2(p.y - y, p.x - x);
        const d = Math.hypot(p.x - x, p.y - y);
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(a);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.bezierCurveTo(d * 0.35, -37, d * 0.9, -21, d, 0);
        ctx.quadraticCurveTo(d * 0.66, -11, d * 0.15, 2);
        finish(ctx, '#fff1a970', color, 1);
        ctx.restore();
        band(ctx, p.x, p.y, 28, 28, a - 1.3, a + 1.3, white, 3);
        sparks(ctx, p, spread, 53, color, 12);
    }
}

function coil(ctx, x, y, tilt, phase, tint, stroke) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(tilt);
    const steel = alloy(ctx, 14, 'steel');
    const ring = alloy(ctx, 16, 'bronze');
    const lift = 11 * Math.sin(phase) - stroke;
    box(ctx, -8, -32 + lift, 16, 56, 3, steel, dark, 1.6);
    box(ctx, -16, -35 + lift, 32, 9, 2, steel, dark, 2);
    box(ctx, -18, -14, 36, 54, 6, dark, steel, 2.5);
    for (let i = 0; i < 6; i++) {
        const row = -11 + i * 8;
        box(ctx, -16, row, 32, 6, 2.5, ring, '#83401d', 1);
        const active = Math.sin(phase - i * 1.1) > 0;
        if (active) line(ctx, [-13, row + 2, 13, row + 2], tint, 2.3);
    }
    oval(ctx, 0, 39, 13, 5, dark, tint, 1.8);
    ctx.restore();
}

function scan(ctx, frame, targets, art) {
    const { x, y, age, t, color } = frame;
    const height = smooth(t * 6) * (y > 155 ? -1 : 1) * (66 + 12 * Math.cos(t * tau * 3));
    const source = y + height;
    const sweep = Math.sin(age * 11);
    ctx.save();
    ctx.translate(x, y + height * 0.32);
    ctx.rotate(-0.65);
    const kinds = frame.skill.kinds;
    const sensor = [1, 4, 6].find((k) => kinds.includes(k)) ?? kinds[0];
    drawProduce(ctx, art.produce, sensor, 0, 0, 79);
    ctx.restore();
    if (sensor === 1) {
        for (const side of sides)
            steam(ctx, x + side * 18, y + height * 0.57, side * 1.34, age * 2, 0.72);
    }
    glow(ctx, x, source, 38 + 12 * sweep, '#ffe65b', 0.65);
    coil(ctx, x, source, Math.PI * 0.5, age * 14, color, 0);
    for (const [i, p] of targets.entries()) {
        const r = 25 + 6 * Math.sin(t * Math.PI);
        const scanLine = Math.sin(age * 11 + i * 1.8);
        ctx.save();
        ctx.translate(p.x, p.y);
        const end = r * scanLine;
        const ray = gradient(ctx, source - p.y, end, '#ff79270a', '#ffd66374');
        ctx.beginPath();
        ctx.moveTo(x - p.x, source - p.y);
        ctx.lineTo(-r, end);
        ctx.lineTo(r, end);
        finish(ctx, ray);
        line(ctx, [-r, end, r, end], hot, 4);
        finish(ctx, null, white, 1.6);
        for (let k = 0; k < 4; k++) {
            ctx.rotate(tau / 4);
            line(ctx, [-r + 10, -r, -r, -r, -r, -r + 10], color, 4.7);
            finish(ctx, null, white, 1.5);
        }
        ctx.restore();
    }
    glow(ctx, x, source, 53, color);
    oval(ctx, x, source, 19, 19, dark, alloy(ctx, 18, 'steel'), 3);
    oval(ctx, x + sweep * 5, source, 11, 11, color, white, 1);
    glint(ctx, x + sweep * 5, source, 20, 9, white);
    const r = 45 + smooth(t) * 129;
    oval(ctx, x, y, r, r * 0.87, '#ff40100d', color + 'aa', 2);
}

function discharge(ctx, frame, targets) {
    const { age, t, color } = frame;
    const seed = Math.floor(age * 23);
    let from = frame;
    for (const [i, p] of targets.entries()) {
        const q = clamp((t - 0.43 - i * 0.035) * 8);
        if (!q) continue;
        arc(ctx, from, p, q, color, seed + i, 3.9);
        if (q === 1) {
            glow(ctx, p.x, p.y, 33, color, 0.55);
            sparks(ctx, p, (t - 0.55 - i * 0.035) * 3.5, 48, color, 20);
            band(ctx, p.x, p.y, 27, 27, age * 10, age * 10 + 4.3, color, 2.4);
        }
        from = p;
    }
}

function shackle(ctx, p, scale, open) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.scale(scale, scale);
    ctx.save();
    ctx.translate(10, -17 * open);
    ctx.rotate(open * 0.62);
    ctx.beginPath();
    ctx.moveTo(-20, 0);
    ctx.lineTo(-20, -12);
    ctx.arc(-10, -12, 10, Math.PI, tau);
    ctx.lineTo(0, 0);
    finish(ctx, null, dark, 8);
    finish(ctx, null, alloy(ctx, 12, 'steel'), 5);
    ctx.restore();
    box(ctx, -17, -5, 34, 26, 5, alloy(ctx, 20, 'bronze'), dark, 2);
    box(ctx, -14, -3, 28, 21, 3, '#2e1c09a0', hot, 1.4);
    oval(ctx, 0, 5, 4, 4, white);
    line(ctx, [0, 7, 0, 13], white, 3);
    ctx.restore();
}

function pressure(ctx, frame, targets, art) {
    const { x, y, t, age, color } = frame;
    const fill = smooth(t / 0.5);
    const open = smooth((t - 0.5) / 0.1);
    const fade = 1 - smooth((t - 0.57) / 0.26);
    const boilerY = y - 37 * fill;
    for (const [i, p] of targets.entries()) {
        const q = smooth((t - 0.36 - i * 0.033) / 0.16);
        const lift = clamp((t - 0.52 - i * 0.033) * 4.6);
        const dx = p.x - x,
            dy = p.y - boilerY;
        const end = { x: x + dx * q, y: boilerY + dy * q };
        if (q > 0 && lift < 1) {
            ctx.save();
            ctx.globalAlpha *= 1 - lift;
            const pipe = [x, boilerY, end.x, end.y];
            line(ctx, pipe, '#50c7ff83', 8);
            line(ctx, pipe, white, 2);
            steam(ctx, end.x, end.y, Math.atan2(dy, dx) + Math.PI / 2, age * 3 + i, q * 0.65);
            ctx.restore();
        }
        if (lift < 1)
            shackle(
                ctx,
                { x: p.x, y: p.y - lift * 31 },
                0.72 * fill * (1 - lift * lift),
                smooth(lift * 3)
            );
        sparks(ctx, p, lift, 42, hot, 12);
    }
    glow(ctx, x, boilerY, 65 + frame.flash * 62, color, fade * 0.73);
    for (const side of sides) {
        steam(ctx, x + side * 19, boilerY - 14, side * (0.85 + open), age * 2.5, fill * fade);
    }
    const shake = Math.sin(age * 80) * fill * (1 - open) * 2.1;
    drawProduce(ctx, art.produce, 10, x + shake, boilerY, 94 * fade + 1);
    const gauge = { x: x + shake, y: boilerY - 10 };
    band(ctx, gauge.x, gauge.y, 49, 49, Math.PI * 0.77, Math.PI * (0.77 + 1.46 * fill), hot, 4);
    if (fade > 0) shackle(ctx, { x, y: y + 15 - 7 * open }, 1.32 * fade, open);
}

// 机械秒表在撞击帧咬死棘爪，剩余电量送进计时器；首关无倒计时，电量转向破封。
function escapement(ctx, frame, layout, targets) {
    const { x, y, t, age, power, color } = frame;
    const phase = (1 - (1 - clamp(t / 0.52)) ** 1.64) * tau * 2;
    const size = 0.56 + 0.44 * smooth(t * 4) - 0.53 * smooth((t - 0.6) * 4);
    const clock = { x: center, y: (layout.cy - layout.ry + 46) * 0.5 };
    if (power.seconds && t > 0.52) {
        const q = smooth((t - 0.52) * 6);
        arc(ctx, frame, clock, q, cyan, Math.floor(age * 15));
        if (q === 1) {
            box(ctx, clock.x - 57, clock.y - 16, 114, 32, 16, '#55edff37', cyan, 2);
            glint(ctx, clock.x + 45, clock.y - 11, 16, 11, white);
        }
    } else if (!power.seconds) discharge(ctx, frame, targets);
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size, size);
    for (const side of sides) coil(ctx, side * 54, -12, side * 0.27, phase * 2 + side, color, 0);
    flywheel(ctx, 48, phase * 0.35, color);
    oval(ctx, 0, 0, 34, 34, '#0b2941', cyan, 1.2);
    ctx.save();
    for (let i = 0; i < 24; i++) {
        ctx.rotate(tau / 24);
        line(ctx, [0, -31, 0, i % 2 ? -28 : -24], i % 2 ? cyan : white, 2.2);
    }
    ctx.restore();
    ctx.rotate(phase);
    line(ctx, [0, 6, 0, -24], white, 3.5);
    oval(ctx, 0, 0, 4.5, 4.5, hot, white, 1.4);
    ctx.restore();
}

function magnet(ctx, frame, targets, art) {
    const { x, y, t, age, skill } = frame;
    const reach = smooth((t - 0.11) / 0.41);
    const pulse = smooth((t - 0.44) * 10);
    const hub = { x, y: y - 24 * reach };
    for (const [i, p] of targets.entries()) {
        const d = Math.hypot(p.x - hub.x, p.y - hub.y) * reach;
        ctx.save();
        ctx.translate(hub.x, hub.y);
        ctx.rotate(Math.atan2(p.y - hub.y, p.x - hub.x));
        // 磁力线先从双极闭合，再沿原轨迹吸回，始终锚定被退回的那一件。
        for (const side of sides) {
            const tint = side === 1 ? '#ff5c39' : cyan;
            const k = side * (17 + Math.min(44, d * 0.19)) * (1 - 0.39 * pulse);
            ctx.beginPath();
            ctx.moveTo(0, side * 11);
            ctx.quadraticCurveTo(d * 0.53, k * 2, d, 0);
            finish(ctx, null, tint + '55', 7);
            finish(ctx, null, tint, 2);
            for (let j = 0; j < 6; j++) {
                const phase = (age * 1.48 + j / 6) % 1;
                const u = t < 0.52 ? phase : 1 - phase;
                const v = side * 11 * (1 - u) ** 2 + 4 * k * u * (1 - u);
                oval(ctx, d * u, v, 3.5, 1.4, white, tint, 1);
            }
        }
        ctx.restore();
        if (pulse) {
            const angle = age * 7 + i * Math.PI;
            band(ctx, p.x, p.y, 26, 26, angle, angle + Math.PI * pulse, cyan, 3);
            band(
                ctx,
                p.x,
                p.y,
                26,
                26,
                angle + Math.PI,
                angle + Math.PI * (1 + pulse),
                '#ff6738',
                3
            );
        }
    }
    ctx.save();
    ctx.translate(hub.x, hub.y);
    if (skill.secret) {
        ctx.rotate(-age * 6);
        drawProduce(ctx, art.produce, 11, 0, 0, 138 * reach);
        for (const side of sides) {
            arc(ctx, { x: 0, y: 0 }, { x: side * 81, y: 0 }, reach, cyan, Math.floor(age * 17), 3);
            drawProduce(ctx, art.produce, 7, side * 78 * reach, 0, 0.01 + 43 * reach);
        }
        ctx.rotate(age * 6);
    }
    glow(ctx, 0, 0, 64 + frame.flash * 37, cyan, 0.51);
    ctx.rotate(0.53 + 0.13 * Math.sin(age * 8));
    drawProduce(ctx, art.produce, 2, 0, 0, 56 + reach * 31 + frame.flash * 18);
    ctx.restore();
}

function iris(ctx, frame, layout) {
    const { t, age } = frame;
    const rise = smooth(t * 3.8);
    const close = smooth((t - 0.56) * 3.3);
    const size = 0.29 + rise * 0.71 - close * 0.75;
    const turn = age + t * t * 4;
    ctx.save();
    ctx.translate(center, layout.cy);
    ctx.scale(size, size);
    ctx.rotate(-turn);
    const metal = gradient(ctx, 0, -150, '#452308', '#fff9a7');
    metal.addColorStop(0.32, '#ce600e');
    metal.addColorStop(0.68, '#ffce42');
    metal.addColorStop(0.82, '#a84315');
    ctx.globalAlpha *= 1 - close;
    for (let i = 0; i < 16; i++) {
        ctx.rotate(tau / 16);
        ctx.save();
        ctx.translate(0, -73);
        ctx.rotate((1 - rise) * 0.93 + close * 1.72);
        ctx.translate(0, 73);
        ctx.beginPath();
        ctx.moveTo(-4, -67);
        ctx.bezierCurveTo(-18, -96, 14, -132, 55, -148);
        ctx.quadraticCurveTo(24, -125, 35, -104);
        ctx.quadraticCurveTo(5, -95, -4, -67);
        finish(ctx, metal, dark, 1.4);
        ctx.beginPath();
        ctx.moveTo(1, -91);
        ctx.quadraticCurveTo(11, -120, 49, -143);
        finish(ctx, null, '#ffffca', 2);
        oval(ctx, 32, -130, 1.6, 7, white, null, 0, 0.84);
        ctx.restore();
    }
    ctx.restore();
    if (t < 0.51) return;
    const spread = smooth((t - 0.51) * 3.5);
    const r = 35 + 240 * spread;
    for (const side of sides) {
        band(ctx, center, layout.cy, r, r, side * turn, side * turn + 2.62, hot, 9);
        finish(ctx, null, white, 2.8);
    }
}

// 飞轮偏心销带动连杆。活塞沿水平导轨滑动，在冲程末端从锅炉和缸体排汽。
function engine(ctx, art, angle, assemble, age) {
    const gap = 96 * (1 - assemble);
    const px = 39 + gap + 22 * Math.cos(angle);
    const py = 34 + 22 * Math.sin(angle);
    const rod = 76;
    const pistonX = px - Math.sqrt(rod * rod - (py - 34) ** 2) - gap * 2;
    const top = -29 - gap;
    for (const side of sides) {
        const path = [side * 33, top, side * 69, top, side * 69, 32];
        line(ctx, path, dark, 15);
        line(ctx, path, alloy(ctx, 32, 'bronze'), 10);
        line(ctx, path, hot, 2);
        steam(
            ctx,
            side * 69,
            14,
            side * 1.34,
            age * 2.5,
            assemble * Math.max(0, Math.cos(angle * 2))
        );
    }
    steam(ctx, -11, top - 37, 0.21, age * 2.15, assemble);
    drawProduce(ctx, art.produce, 10, 0, top, 109);
    gear(ctx, 39 + gap, 34, 46, 13, 'bronze', angle);
    ctx.save();
    ctx.translate(39 + gap, 34);
    ctx.rotate(angle);
    drawProduce(ctx, art.produce, 0, 0, 0, 63);
    ctx.restore();
    for (const side of sides)
        box(ctx, -93, 34 + side * 26, 78, 6, 2, alloy(ctx, 24, 'steel'), dark, 2);
    const link = [px, py, pistonX, 34];
    line(ctx, link, dark, 14);
    line(ctx, link, alloy(ctx, 34, 'steel'), 9);
    oval(ctx, px, py, 8, 8, hot, dark, 3);
    ctx.save();
    ctx.translate(pistonX - 15, 34);
    ctx.rotate(-2.25);
    drawProduce(ctx, art.produce, 1, 0, 0, 67);
    ctx.restore();
}

function steamEngine(ctx, frame, layout, art) {
    const { x, y, age, t, color, awakened } = frame;
    const assemble = smooth(t * 2.65);
    const depart = smooth((t - 0.52) * 3.4);
    const phase = age * 2.7 + t * t * 9;
    const destination = awakened ? { x: center, y: layout.cy } : frame;
    const px = x + (destination.x - x) * assemble;
    const py = y + (destination.y - y) * assemble;
    const size = (0.55 + assemble * 0.45) * (1 - 0.87 * depart) * (awakened ? 1.28 : 1);
    if (awakened) iris(ctx, frame, layout);
    ctx.save();
    ctx.translate(px, py);
    ctx.scale(size, size);
    oval(ctx, 0, 0, 114, 104, '#051326a8', hot, 2);
    engine(ctx, art, phase * 1.7, assemble, age);
    for (let i = 0; i < 9; i++) {
        const a = phase + (tau * i) / 9;
        const r = 103 + 16 * Math.sin(age * 10 + i);
        band(ctx, 0, 0, r, r, a, a + 0.55, i % 2 ? hot : color, 5);
        finish(ctx, null, white, 1.6);
    }
    glow(ctx, 0, 0, 63 + assemble * 39, awakened ? hot : color, 0.13 + frame.flash * 0.5);
    glint(ctx, 13, -40, 10, 16, white);
    ctx.restore();
    if (t < 0.52) return;
    const travel = clamp((t - 0.52) * 2.75);
    const rays = awakened ? 24 : 12;
    const reach = travel * (2 - travel);
    for (let i = 0; i < rays; i++) {
        const a = (i * tau) / rays + phase * 0.17;
        const d = (layout.ry + 14) * reach;
        const end = {
            x: px + (center - px) * reach + Math.cos(a) * d,
            y: py + (layout.cy - py) * reach + Math.sin(a) * d
        };
        const start = { x: px + (end.x - px) * travel, y: py + (end.y - py) * travel };
        arc(ctx, start, end, 1, i % 2 ? hot : cyan, i + Math.floor(age * 18), 2.6);
    }
    sparks(ctx, destination, travel, 278, color, 72);
    if (awakened) sparks(ctx, destination, (t - 0.64) * 3.7, 212, hot, 72);
}

export function workshopMagic(ctx, frame, layout, poses, art) {
    const { fade, form, power, x, y, t, flash, color } = frame;
    if (!fade) return;
    const ids = power.returning?.length ? power.returning : power.targets || [];
    const targets = ids.map((id) => poses.get(id)).filter(Boolean);
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;
    ctx.globalAlpha *= fade;
    contacts(ctx, frame, layout, art);
    if (form === 0) mesh(ctx, frame, targets);
    if (form === 1) scan(ctx, frame, targets, art);
    if (form === 2) pressure(ctx, frame, targets, art);
    if (form === 3) escapement(ctx, frame, layout, targets);
    if (form === 4) magnet(ctx, frame, targets, art);
    if (form === 5) {
        steamEngine(ctx, frame, layout, art);
        const assist = poses.get(power.assist);
        // 真正的第三件在结算后才已知，不在聚能阶段泄露它的位置。
        if (assist && t > 0.52 && !targets.includes(assist)) targets.unshift(assist);
        discharge(ctx, frame, targets);
        if (assist && t > 0.64) {
            for (const p of poses.values()) {
                if (p.y === layout.trayY && p.tile.kind === assist.tile.kind) {
                    arc(ctx, assist, p, smooth((t - 0.64) * 6), hot, Math.floor(frame.age * 19));
                }
            }
        }
    }
    if (flash) glow(ctx, x, y, 142, color, flash * 0.8);
    sparks(ctx, frame, (t - 0.52) * 3, 115, color, 36);
    ctx.restore();
}
