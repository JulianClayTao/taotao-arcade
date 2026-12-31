import { center } from './layout.js';
import { tau, clamp, smooth } from './jadeCast.js';
import { willow } from './willowSky.js';
import { glint } from './motifBurst.js';
import { glow, sparks } from './lanternMagic.js';
import { finish } from '../../../utils/canvas.js';

const ivory = '#fff8d6';
const gold = '#ffae35';
export const colors = {
    orchard: ['#ff4163', '#ff9324', '#caff56'],
    jade: ['#00eaba', '#52d5ff', '#fff2a8'],
    workshop: ['#398fff', '#54ecff', '#ff9722'],
    lantern: ['#ff3635', '#ffac22', '#ffe58b'],
    meadow: ['#ff58b1', '#b484ff', '#7efff2'],
    midnight: ['#ff5868', '#ffb72e', '#23ffb3', '#429bff', '#ee60ff']
};

// 爆点时间、横坐标、相对高度、半径、升空偏转、跨年时的出场主题。
export const shells = [
    [2.45, 93, 0.2, 84, 29, 'orchard'],
    [3.15, 291, 0.155, 97, -32, 'jade'],
    [4.05, 179, 0.235, 126, -43, 'workshop'],
    [5.18, 195, 0.245, 169, 22, 'midnight'],
    [6.25, 54, 0.155, 98, 18, 'lantern'],
    [6.25, 336, 0.155, 98, -18, 'meadow']
];

export function launch(ctx, baseY, age, x, y, bend, tint) {
    const t = 1 + age / 0.9;
    if (t < 0 || t > 1.42) return;
    const origin = center + (x - center) * 0.36;
    const dx = x - origin;
    const dy = y - baseY;
    const q = clamp(t);
    const tipX = origin + dx * q + bend * 4 * q * (1 - q);
    const tipY = y - dy * (1 - q) ** 2;
    const fade = smooth((1.42 - t) / 0.42);
    ctx.save();
    glow(ctx, origin, y - dy, 72, tint, 0.45 * smooth(1 - t * 3));
    // 核心火线沿抛物线上升。脱离的火星保留初速，尾烟随时间变宽、消散。
    let lastX = tipX;
    let lastY = tipY;
    for (let j = 1; j <= 22; j++) {
        const u = q - j * 0.019;
        if (u < 0) break;
        const px = origin + dx * u + bend * 4 * u * (1 - u);
        const py = y - dy * (1 - u) ** 2;
        const life = (1 - j / 23) * fade;
        ctx.globalAlpha = life * 0.11;
        ctx.beginPath();
        ctx.moveTo(lastX, lastY);
        ctx.lineTo(px, py);
        finish(ctx, null, tint, 2 + j * 0.68);
        ctx.globalAlpha = life;
        finish(ctx, null, j < 6 ? ivory : gold, 2.4 * life + 0.12);
        lastX = px;
        lastY = py;
    }
    ctx.fillStyle = ivory;
    for (let j = 0; j < 61; j++) {
        const u = j / 61;
        const d = t - u;
        if (d < 0 || d > 0.46) continue;
        const px = origin + dx * u + 4 * bend * u * (1 - u) + d * 29 * Math.sin(j * 8);
        const py = y - dy * (1 - u) ** 2 + 58 * d * d - d * 38 * Math.cos(j * 6.91);
        ctx.globalAlpha = 0.85 * (1 - d / 0.46);
        ctx.fillRect(px, py, 1.35, 1.8);
    }
    ctx.globalAlpha = fade;
    glow(ctx, tipX, tipY, 31, tint, 0.66);
    glint(ctx, tipX, tipY, 4, 8, ivory);
    ctx.restore();
}

// 先求轮廓的方向，随后用同一组初速度推导亮点、弧形曳尾和脱落碎星的位置。
function spread(form, angle, i) {
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    const noise = Math.sin(i * 48.13 + 3);
    let radius = 0.95 + 0.05 * noise;
    let spin = 0;
    let drop = 0.146;
    if (form === 'orchard') {
        radius *= 0.78 + 0.25 * Math.cos(angle * 6);
    } else if (form === 'jade') {
        radius = 0.88 + 0.14 * Math.sin(angle * 3);
        spin = 1.72;
    } else if (form === 'workshop') {
        radius = Math.sin(10 * angle) > 0 ? 1 : 0.78;
        spin = -0.44;
        drop = 0.082;
    } else if (form === 'meadow') {
        const dy = 13 * c - 5 * Math.cos(2 * angle) - 2 * Math.cos(3 * angle) - Math.cos(4 * angle);
        return { x: s ** 3, y: -dy / 16 - 0.16, spin, drop: 0.085 };
    } else if (form === 'lantern') {
        radius += 0.11 * noise;
        drop = 0.31 + 0.1 * noise;
    } else if (form === 'core') {
        radius = 0.46 + 0.23 * noise;
        spin = -0.59;
    }
    return { x: c * radius, y: s * radius, spin, drop };
}

const shapes = new Map();

// 按颜色分组，整组尾迹共用路径。首次生成后，各轮演出只读。
function shape(form) {
    if (shapes.has(form)) return shapes.get(form);
    const count = form === 'core' ? 44 : 100;
    const bands = form === 'midnight' ? 5 : 2;
    const rows = Array.from({ length: bands }, () => []);
    for (let i = 0; i < count; i++) {
        const angle = ((i + 0.26 * Math.cos(i * 73)) * tau) / count;
        const row = form === 'midnight' ? Math.floor(i / 10) % 5 : i % 2;
        rows[row].push({
            ...spread(form, angle, i),
            phase: i * 3.83,
            drift: Math.sin(i * 33.83),
            speed: 1 + 0.145 * Math.sin(i * 6.87)
        });
    }
    shapes.set(form, rows);
    return rows;
}

function streaks(ctx, age, size, form, palette) {
    const rows = shape(form);
    const trailing = form === 'lantern';
    const inner = form === 'core';
    const life = trailing ? 2.2 : 1.66;
    const opacity = ctx.globalAlpha;
    const fade = smooth((life - age) / 0.95) * opacity;
    if (!fade) return;
    const span = trailing ? 0.43 : 0.3;
    const flecks = [];
    for (let j = 0; j < rows.length; j++) {
        const tint = inner ? palette[palette.length - 1] : palette[j];
        ctx.beginPath();
        for (const { x, y, speed, spin, drop, phase, drift } of rows[j]) {
            const gravity = size * drop * speed * speed;
            const reach = 1 - Math.exp(-age * 3.55 * speed);
            const tail = Math.max(age * 0.14, age - span * (1 + 0.35 * drift));
            const from = 1 - Math.exp(-tail * 3.55 * speed);
            const front = reach * (1 - reach);
            const back = from * (1 - from);
            const sx = size * (x * from - y * spin * back);
            const sy = size * (y * from + x * spin * back) + gravity * tail * tail;
            const px = size * (x * reach - y * spin * front) + age * 3 * drift;
            const py = size * (y * reach + x * spin * front) + gravity * age * age;
            const curl = 0.5 * size * spin * (reach - from) ** 2;
            ctx.moveTo(sx, sy);
            ctx.quadraticCurveTo(
                (px + sx) / 2 - curl * y,
                (py + sy) / 2 + curl * x - gravity * (age - tail) * age * 0.28,
                px,
                py
            );
            if (Math.sin(phase + age * 17 * speed) > -0.37) flecks.push(px, py);
            const u = 0.5 * (1 + drift);
            flecks.push(px + (sx - px) * u, py + (sy - py) * u + age * 4 * Math.cos(phase));
            if (inner || age < 0.18) continue;
            // 余烬失速后从主轨迹上脱离，到达最高点后独立坠落。
            const distance = (0.87 + 0.26 * drift) * size * reach;
            const fall = gravity * age * age;
            flecks.push(distance * x + drift * 6 * age, distance * y + fall * (1.4 + drift));
        }
        ctx.globalAlpha = fade * 0.13;
        finish(ctx, null, tint, 6.5);
        ctx.globalAlpha = fade * (0.78 - 0.42 * clamp(age));
        finish(ctx, null, tint, inner ? 0.92 : 1.5);
    }
    ctx.beginPath();
    for (let i = 0; i < flecks.length; i += 2) {
        const x = flecks[i];
        const y = flecks[i + 1];
        ctx.moveTo(x, y);
        ctx.lineTo(x + 0.22, y + 0.32);
    }
    ctx.globalAlpha = fade * 0.16;
    finish(ctx, null, palette[1], 4.6);
    ctx.globalAlpha = fade * 0.87;
    finish(ctx, null, ivory, inner ? 0.94 : 1.47);
    ctx.globalAlpha = opacity;
}

function bloom(ctx, age, x, y, size, form) {
    if (form === 'lantern' && size > 135) {
        willow(ctx, age, x, y, size, ['#ffac32', '#ff404a']);
        return;
    }
    if (age < 0 || age > 2.2) return;
    const palette = colors[form];
    const flash = Math.exp(-6 * age);
    ctx.save();
    ctx.translate(x + age * age * 2, y);
    glow(ctx, 0, 0, size * 1.8, palette[0], 0.38 * flash + 0.16 * smooth(1.75 - age));
    glow(ctx, 0, 0, size * 0.64, gold, flash);
    glint(ctx, 0, 0, size * flash, size * flash * 0.41, ivory);
    if (size > 68 && age > 0.094) {
        streaks(ctx, (age - 0.094) * 1.3, size, 'core', palette);
    }
    streaks(ctx, age, size, form, palette);
    if (size > 120) {
        for (let i = 0; i < 9; i++) {
            const a = (tau * i) / 9;
            const t = (age - 0.41 - 0.12 * Math.cos(13 * a)) / 0.92;
            const dx = Math.cos(a) * size * 0.79;
            const dy = Math.sin(a) * size * 0.79;
            const tint = palette[i % palette.length];
            if (t > 0 && t < 1) glow(ctx, dx, dy, 46, tint, (1 - t) * 0.29);
            sparks(ctx, dx, dy, t, size * 0.23, 13, tint, i);
        }
    }
    ctx.restore();
}

function meteorShower(ctx, t, h, palette) {
    const intensity = smooth((t - 5.3) * 1.6) * smooth((10.3 - t) * 0.55);
    if (!intensity) return;
    ctx.save();
    for (let i = 0; i < 83; i++) {
        const speed = 0.296 + 0.015 * (i % 13);
        const phase = i * 4.135;
        const u = (t * speed + i * 0.71) % 1;
        const x = center + Math.sin(phase) * 183 + 11 * Math.sin(phase + 3 * u);
        const y = h * (0.04 + 0.46 * u ** 1.6);
        const shine = Math.sin(phase + u * 19);
        const light = Math.sin(u * Math.PI) * intensity * (0.58 + 0.41 * shine);
        ctx.globalAlpha = light;
        const length = 1 + 18 * u * speed;
        ctx.beginPath();
        ctx.moveTo(x + u * Math.cos(phase), y - length);
        ctx.lineTo(x, y);
        finish(ctx, null, palette[i % palette.length], 1.4);
        if (i % 4 === 0) glint(ctx, x, y, 1 + light * 2, 1 + light * 5, ivory);
        else {
            ctx.fillStyle = ivory;
            ctx.fillRect(x - 0.8, y - 0.8, 1.6, 1.6);
        }
    }
    ctx.restore();
}

// 桌边两股火花由同一声爆响驱动。高处散开后，较重的火星先落回桌面。
function fountains(ctx, h, t, palette) {
    if (t < 1.9 || t > 7.65) return;
    ctx.save();
    for (const [index, [at, , , radius]] of shells.entries()) {
        const elapsed = t - at;
        if (elapsed < -0.32 || elapsed > 1.3) continue;
        const side = index % 2 ? 1 : -1;
        const size = radius / 169;
        const x = center + side * 173;
        const y = h * 0.855;
        const tint = palette[index % palette.length];
        const flare = Math.exp(-5 * Math.abs(elapsed));
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(1.75, 0.47);
        glow(ctx, 0, 0, 89, tint, 0.63 * flare);
        ctx.restore();
        for (let i = 0; i < 42; i++) {
            const u = elapsed + 0.31 - i * 0.01;
            if (u <= 0 || u >= 1.1) continue;
            const speed = 0.42 + size * 0.33 + 0.28 * Math.cos(i * 7.22);
            const vx = -side * (19 + 97 * Math.sin(i * 2.41));
            const vy = speed * h * 1.31;
            const px = x + vx * u;
            const py = y - vy * u * (1 - u);
            const tail = 0.025 * (1 - u * 0.79);
            ctx.globalAlpha = (1 - smooth((u - 0.27) / 0.78)) * smooth(u * 16);
            ctx.beginPath();
            ctx.moveTo(px, py);
            ctx.lineTo(px - vx * tail, py + vy * (1 - 2 * u) * tail);
            finish(ctx, null, i % 3 ? gold : tint, i % 4 ? 1.2 : 2.1);
            ctx.fillStyle = ivory;
            ctx.fillRect(px - 0.8, py - 1, 1.6, 2);
        }
        ctx.globalAlpha = 1;
    }
    ctx.restore();
}

function confetti(ctx, h, t, palette) {
    if (t < 5.18 || t > 9.7) return;
    for (let i = 0; i < 82; i++) {
        const angle = i * 2.4;
        const u = (t - 5.18 - (i % 8) * 0.13) / (2.87 + 0.56 * Math.cos(i));
        if (u <= 0 || u >= 1) continue;
        const across = 167 * Math.sin(angle) * (1 - Math.exp(-11 * u));
        const x = center + across + 17 * Math.sin(10 * u + angle);
        const y = h * (0.28 + u * (0.8 + 0.29 * Math.cos(angle)) - 0.29 * Math.sin(Math.PI * u));
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(angle + t * Math.sin(i));
        const edge = Math.abs(Math.cos(19 * u + angle));
        ctx.globalAlpha = smooth(u * 8) * smooth((1 - u) * 4) * (0.42 + 0.57 * edge);
        ctx.fillStyle = i % 3 ? '#ffda60' : palette[i % palette.length];
        ctx.fillRect(-3 * edge, -4, 6 * edge, 8);
        ctx.fillStyle = ivory;
        ctx.fillRect(-3 * edge, -4, 6 * edge, 1.2);
        ctx.restore();
    }
}

export function drawYearSky(ctx, h, t, theme, midnight, live = true) {
    if (t < 1.55) return;
    ctx.save();
    const palette = midnight ? colors.midnight : colors[theme];
    if (live) confetti(ctx, h, t, palette);
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    if (live) fountains(ctx, h, t, palette);
    meteorShower(ctx, t, h, palette);
    for (const [at, x, height, size, bend, key] of shells) {
        const age = t - at;
        if (age < -0.9 || age > 3.25) continue;
        const form = midnight ? key : theme;
        launch(ctx, h * 0.43, age, x, h * height, bend, colors[form][0]);
        bloom(ctx, age, x, h * height, size, form);
    }
    // 演出后只在高处交替开小花，余光不遮挡下半屏的结算按钮。
    if (t > 7.4) {
        const age = t - 7.4;
        const serial = Math.floor(age / 1.58);
        const x = serial % 2 ? 311 : 79;
        const form = midnight ? shells[serial % shells.length][5] : theme;
        ctx.globalAlpha = 0.58;
        bloom(ctx, age % 1.58, x, h * 0.119, 49, form);
    }
    ctx.restore();
}
