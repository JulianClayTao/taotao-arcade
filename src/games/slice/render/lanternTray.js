import { band, alloy, pulse } from './vessel.js';
import { glint } from './motifBurst.js';
import { box, line, oval, finish } from '../../../utils/canvas.js';

const pi = Math.PI;
const step = pi / 6;
const ivory = '#ffffd1';
const ember = '#ffd078';
const bark = '#2b0e0b';
const clamp = (n) => Math.max(0, Math.min(1, n));

// 灯盘保留俯视厚度。物件的投影仍在转场末尾回到命中位置，不能随盘沿再压缩一次。
export function lanternView(layout, t) {
    const r = 184 + 4 * t;
    const y = layout.height * 0.45 * (1 - t) + layout.cy * t;
    const angle = 0.29 + (pi / 2 - 0.29) * t;
    const top = Math.sin(angle);
    const side = Math.cos(angle);
    const depth = Math.min(72, layout.height * 0.105);
    const foot = y + depth * side + 27 * t;
    return {
        y,
        r,
        top,
        side,
        depth,
        foot,
        t,
        trayTop: top * (1 - t + (t * layout.ry) / r),
        solid: true,
        lip: r - 14
    };
}

function lacquer(ctx, r) {
    const wood = ctx.createLinearGradient(-r, -4, r, 4);
    const colors = [
        '#340e0e',
        '#672019',
        '#aa4935',
        '#5d190f',
        '#401413',
        '#7e2a19',
        '#4a120c',
        '#af5838',
        '#66190d',
        '#8b2c1b',
        '#300a09'
    ];
    colors.forEach((c, i) => wood.addColorStop(i / (colors.length - 1), c));
    return wood;
}

// 实际丝绢图案固定在木框内，暖光随灯芯左右移动。图案加载前保留镂空框和发光绢布。
function panel(ctx, image, phase, strength) {
    const screen = ctx.createRadialGradient(50 + 21 * Math.sin(phase), 24, 2, 50, 24, 55);
    screen.addColorStop(0, '#fff7bc');
    screen.addColorStop(0.43, '#ffd781');
    screen.addColorStop(0.85, '#ec7f21');
    screen.addColorStop(1, '#8b2f0a');
    box(ctx, 2, 2, 96, 40, 3, bark, '#d78a38', 1);
    if (image?.width) ctx.drawImage(image, 0, 0, 100, 44);
    ctx.save();
    if (image?.width) ctx.globalAlpha *= 0.04 + strength * 0.23;
    box(ctx, 5.6, 5, 88.8, 34, 4, screen);
    ctx.restore();
    ctx.globalAlpha *= 0.3 * (1 - strength);
    finish(ctx, '#571607');
}

function sidewall(ctx, v, energy, wood, gold) {
    const { r, trayTop: top, foot, y } = v;
    const ry = top * r;
    const height = foot - y;
    const flare = energy.festival || 0;
    oval(ctx, 0, height + 2, r + 1, ry + 1, '#150809');
    ctx.beginPath();
    ctx.moveTo(-r, 0);
    ctx.lineTo(-r, height);
    ctx.save();
    ctx.translate(0, height);
    ctx.scale(r, ry);
    ctx.arc(0, 0, 1, pi, 0, true);
    ctx.restore();
    ctx.lineTo(r, 0);
    ctx.closePath();
    finish(ctx, wood, bark, 2);
    ctx.save();
    ctx.clip();
    // 每块灯屏随相机倾角透视收窄。两头只露出木框，避开掠视角的过度拉伸。
    const rr = r - 1.6;
    const joins = [-75, -47, -19, 19, 47, 75];
    for (let i = -2; i <= 2; i++) {
        const l = (joins[i + 2] * pi) / 180;
        const b = (joins[i + 3] * pi) / 180;
        const x0 = rr * Math.sin(l);
        const y0 = rr * top * Math.cos(l);
        const x1 = rr * Math.sin(b);
        const y1 = rr * top * Math.cos(b);
        const width = x1 - x0;
        const intensity = pulse(energy, pi / 2 - (l + b) / 2);
        const strength = clamp(0.51 + flare + intensity + Math.cos(energy.time * 1.8 + i) * 0.15);
        const offset = 4 + (i === 0 ? 6.9 : 3.8) * v.t;
        ctx.save();
        ctx.transform(width / 100, (y1 - y0) / 100, 0, (height - 5) / 44, x0, y0 + offset);
        if (i % 2) {
            ctx.translate(100, 0);
            ctx.scale(-1, 1);
        }
        panel(ctx, energy.panel, energy.time * 0.41 + i * 1.74, strength);
        ctx.restore();
        line(ctx, [x0, y0, x0, y0 + height], bark, 3);
        line(ctx, [x0 + 0.6, y0 + 2, x0 + 0.6, y0 + height - 3], gold, 0.95);
        if (i === 2) line(ctx, [x1, y1, x1, y1 + height], bark, 2);
    }
    ctx.restore();
    band(ctx, 0, height - 1, r, ry, 0, pi, bark, 5.7);
    band(ctx, 0, height - 1.8, r, ry, 0, pi, wood, 3.25);
    band(ctx, 0, height - 3.5, r, ry, 0, pi, gold, 0.87);
    band(ctx, 0, height - 1.1, r, ry, 0.54, 2.25, '#ff96576e', 0.8);
}

function cloud(ctx, r) {
    ctx.beginPath();
    ctx.moveTo(-43, -r);
    ctx.quadraticCurveTo(-34, -r - 5, -27, -r - 4);
    ctx.bezierCurveTo(-12, -r - 27, 1, -r - 14, -11, -r - 7);
    ctx.bezierCurveTo(-16, -r - 5, -22, -r - 11, -16, -r - 13);
    ctx.bezierCurveTo(-11, -r - 15, -10, -r - 11, -15, -r - 10);
    ctx.moveTo(-6, -r - 12);
    ctx.bezierCurveTo(-1, -r - 25, 21, -r - 22, 19, -r - 14);
    ctx.bezierCurveTo(16, -r - 5, 2, -r - 13, 11, -r - 15);
    ctx.moveTo(19, -r - 14);
    ctx.bezierCurveTo(21, -r - 19, 36, -r - 13, 32, -r - 6);
    ctx.quadraticCurveTo(30, -r, 47, -r + 6);
    ctx.moveTo(-38, -r - 1);
    ctx.quadraticCurveTo(4, -r + 4, 29, -r - 5);
    finish(ctx, null, '#e6994994', 0.92);
}

function enamel(ctx, v, energy) {
    const { lip, trayTop: top } = v;
    const shade = ctx.createRadialGradient(-39, -53, 2, 0, 0, lip);
    shade.addColorStop(0, '#295553');
    shade.addColorStop(0.46, '#1b3b3d');
    shade.addColorStop(0.8, '#112a2d');
    shade.addColorStop(0.94, '#0c1c21');
    shade.addColorStop(1, '#100e0f');
    ctx.save();
    ctx.scale(1, top);
    oval(ctx, 0, 0, lip, lip, shade);
    oval(ctx, 0, 0, lip - 5, lip - 5, null, '#c7834390', 1.25);
    oval(ctx, 0, 0, lip - 8, lip - 8, null, '#fdba6a60', 0.6);
    for (let i = 0; i < 8; i++) {
        cloud(ctx, lip * 0.72);
        ctx.rotate(pi / 4);
    }
    ctx.rotate(energy.time * 0.034);
    for (let i = 0; i < 6; i++) {
        band(ctx, 0, 0, 86, 86, 0, 0.78, '#e6ab6e4a', 1.05);
        glint(ctx, 81, 0, 9, 4, '#ffbe637c');
        ctx.rotate(pi / 3);
    }
    oval(ctx, 0, 0, 51, 51, null, '#ffae605c', 1.1);
    oval(ctx, 0, 0, 46, 46, null, '#ffcd7469', 0.82);
    ctx.restore();
}

function rail(ctx, v, wood, gold, start) {
    const { r, lip, trayTop: top } = v;
    ctx.lineCap = 'butt';

    function stripe(radius, ink, width, offset = 0) {
        band(ctx, 0, offset, radius, radius * top, start, start + pi, ink, width);
    }

    stripe(r - 6, bark, 17, 2);
    stripe(r - 7, wood, 14);
    stripe(r - 1, '#d16441', 1.15);
    stripe(r, gold, 0.72);
    stripe(r - 11, '#ffb68687', 1);
    stripe(lip + 1.35, gold, 1.32);
    stripe(lip, bark, 1.24);
    for (let j = 0; j < 29; j++) {
        const a = start + j * 0.105;
        const d = r - 7 + 4.5 * Math.sin(21.3 * j);
        band(ctx, 0, 0, d, top * d, a, a + 0.165, j % 3 ? '#ff956344' : '#330f13a1', 0.84);
    }
    const rear = start > 0;
    for (let i = rear ? 1 : 0; i <= (rear ? 5 : 6); i++) {
        ctx.save();
        ctx.scale(1, top);
        ctx.rotate(start + pi / 2 + i * step);
        ctx.translate(0, -r + 6.7);
        ctx.beginPath();
        ctx.moveTo(-18, 0);
        ctx.bezierCurveTo(-12, 0, -10, -4, -6, -2);
        ctx.quadraticCurveTo(0, -7, 6, -2);
        ctx.bezierCurveTo(10, -4, 12, 0, 18, 0);
        ctx.quadraticCurveTo(9, -1, 0, 3);
        ctx.quadraticCurveTo(-9, -1, -18, 0);
        finish(ctx, '#5f2017', ember, 0.85);
        glint(ctx, 0, -0.86, 6, 2.4, ivory);
        ctx.restore();
    }
}

function lantern(ctx, image, light, strength, flicker) {
    const glowSize = 25 + 10 * strength;
    const glow = ctx.createRadialGradient(0, 1, 2, 0, 1, glowSize);
    glow.addColorStop(0, '#fff9b0fb');
    glow.addColorStop(0.43, '#ffa51e9c');
    glow.addColorStop(1, '#ff5e0000');
    if (light > 0) {
        ctx.save();
        ctx.scale(1.22, 0.36);
        ctx.globalAlpha *= (0.38 + flicker + 0.19 * strength) * light;
        ctx.fillStyle = glow;
        ctx.fillRect(-glowSize, 1 - glowSize, glowSize * 2, glowSize * 2);
        ctx.restore();
    }
    oval(ctx, 0, 0, 9, 3.8, '#1e0b07b8');
    ctx.translate(0, -13.4);
    if (light > 0) {
        ctx.save();
        ctx.globalAlpha *= clamp((0.83 + flicker) * light + strength * 0.25);
        ctx.fillStyle = glow;
        ctx.fillRect(-glowSize, 1 - glowSize, glowSize * 2, glowSize * 2);
        ctx.restore();
    }
    if (image?.width) {
        // 先画暗色骨架，压住熄灯时从背后透出的场景颜色。
        if (light < 1) {
            oval(ctx, 0, 1.1, 10.7, 9.4, '#301016');
            box(ctx, -5.7, -11.6, 11.4, 25, 2.4, '#3f1b0d');
        }
        ctx.save();
        ctx.globalAlpha *= 0.32 + 0.68 * light;
        ctx.drawImage(image, -11.5, -15.1, 23, 29.9);
        ctx.restore();
    } else {
        const metal = alloy(ctx, 6, 'bronze');
        box(ctx, -6.2, -12.6, 12.4, 25.8, 2, metal, bark, 0.8);
        oval(ctx, 0, 0, 10.5, 10, light > 0.5 ? '#ffcc57' : '#7d4e35', '#65320c', 1.3);
        oval(ctx, 0, 0, 4.6, 10, null, '#a15618', 0.72);
    }
    if (light > 0.1) {
        ctx.save();
        ctx.globalAlpha *= light * (0.27 + flicker * 1.6 + 0.42 * strength);
        oval(ctx, 0, 1.1, 8, 7, glow);
        ctx.restore();
    }
    if (strength > 0.06) {
        ctx.globalAlpha *= strength;
        glint(ctx, -4.6, -5, 11, 19, ivory);
    }
}

function lamps(ctx, v, energy, front) {
    const { r, side, t, trayTop: top } = v;
    const festival = energy.festival || 0;
    const progress = clamp(energy.progress || 0);
    const count = Math.max(Math.floor(12 * progress), 12 * clamp((0.94 - t) / 0.6));
    for (let i = 0; i < 12; i++) {
        const a = (i + 0.5) * step;
        const near = Math.sin(a) > 0;
        if (front !== near) continue;
        const x = (r - 6) * Math.cos(a);
        const y = (r - 6) * top * Math.sin(a);
        const hit = pulse(energy, a);
        const flare = clamp(festival * (0.74 + 0.26 * Math.cos(a * 3 - energy.time * 8)) + hit);
        const flicker = 0.11 * Math.cos(energy.time * 3 + i * 2.67);
        // 以隔五点一的顺序点亮，开头的几盏分布在不同方向，避免全被堆叠物挡住。
        const order = (5 * i + 2) % 12;
        // 未点亮的灯保留一丝烛芯余光，刻度与碰撞高光互不覆盖。
        const wick = 0.15 + 0.065 * Math.sin(energy.time * 2 + step * i);
        const brightness = Math.max(wick, clamp(count - order), flare);
        const size = (1.04 - 0.11 * t + 0.1 * flare) * (1 + (near ? 0.06 : -0.11) * side);
        ctx.save();
        ctx.translate(x, y + 3.5 * t);
        ctx.scale(size, size);
        ctx.rotate(flicker * 0.15 + hit * 0.09 * Math.sin(i * 3));
        lantern(ctx, energy.lamp, brightness, flare, flicker);
        ctx.restore();
    }
}

export function drawLanternTray(ctx, v, energy) {
    const wood = lacquer(ctx, v.r);
    const gold = alloy(ctx, v.r, 'gold');
    sidewall(ctx, v, energy, wood, gold);
    oval(ctx, 0, 0, v.r, v.r * v.trayTop, wood, '#340e09', 1.8);
    enamel(ctx, v, energy);
    band(ctx, 0, 0, v.lip - 3, v.trayTop * v.lip - 4, pi, 2 * pi, '#260f09', 9);
    band(ctx, 0, 0, v.lip - 4, v.trayTop * v.lip - 8, pi, 2 * pi, '#ab591e89', 1.8);
    rail(ctx, v, wood, gold, pi);
    lamps(ctx, v, energy, false);
}

export function lanternRim(ctx, v, energy) {
    ctx.lineJoin = 'round';
    rail(ctx, v, lacquer(ctx, v.r), alloy(ctx, v.r, 'gold'), 0);
    if (energy.power > 0.01) {
        const delta = (1 - energy.power) * pi;
        ctx.save();
        ctx.globalAlpha *= energy.power;
        for (const a of [energy.angle + delta, energy.angle - delta]) {
            band(ctx, 0, 0, v.lip, v.lip * v.trayTop, a - 0.36, a + 0.36, '#ef6f17a8', 6);
            band(ctx, 0, 0, v.lip, v.lip * v.trayTop, a - 0.26, a + 0.26, ivory, 2.4);
        }
        ctx.restore();
    }
    lamps(ctx, v, energy, true);
}
