import { band, alloy, pulse } from './vessel.js';
import { box, line, oval, finish, gradient } from '../../../utils/canvas.js';

const pi = Math.PI;
const phases = 16;
const arc = (2 * pi) / phases;
const dark = '#091321';
const light = '#bcfaff';
const outline = [
    [-27, 16],
    [-23, 1],
    [-18, -5],
    [18, -5],
    [23, 1],
    [27, 16]
];

function bolt(ctx, x, y, radius) {
    oval(ctx, x, y + 0.7, radius + 0.9, radius + 0.9, '#0a1c2c', '#bfd9e2', 0.6);
    oval(
        ctx,
        x,
        y,
        radius,
        radius,
        gradient(ctx, y - radius, y + radius, '#f4fcff', '#42536c'),
        dark,
        0.55
    );
    line(
        ctx,
        [x - radius * 0.53, y + radius * 0.33, x + radius * 0.53, y - radius * 0.33],
        dark,
        1.45
    );
}

function cylinder(ctx, v, radius, offset, height, coating) {
    const y = offset * v.side;
    const ry = radius * v.top;
    const bottom = y + height * v.side;
    ctx.fillStyle = coating;
    ctx.fillRect(-radius, y, 2 * radius, bottom - y);
    oval(ctx, 0, bottom, radius, ry, coating);
    oval(ctx, 0, y, radius, ry, dark, '#2f4c68', 1);
    band(ctx, 0, bottom, radius, ry, 0, pi, dark, 2);
    band(ctx, 0, bottom - 1.5, radius, ry, 0, pi, '#ffffff91', 1.1);
}

function gate(ctx, heat) {
    box(ctx, -24, -19, 48, 38, 6, '#020b18', '#7891a0', 1.5);
    const glow = gradient(ctx, -15, 15, '#0094eb', '#0069b4');
    glow.addColorStop(0.52, '#75fbff');
    ctx.save();
    ctx.shadowBlur = 4 + 6 * heat;
    ctx.shadowColor = '#05cbff';
    for (let i = -2; i <= 2; i++) {
        const h = 20 + heat * 7 - 2 * Math.abs(i);
        box(ctx, i * 8 - 2.5, -h / 2, 5, h, 2, glow);
        line(ctx, [i * 8, -h * 0.25, i * 8, h * 0.25], light, 1 + heat * 2);
    }
    ctx.restore();
    for (const side of [-1, 1]) line(ctx, [-17, 15 * side, 17, 15 * side], '#446079', 1);
}

function clamp(ctx, bronze) {
    box(ctx, -20, -27, 40, 54, 5, '#0d1422');
    const metal = alloy(ctx, 18, bronze ? 'bronze' : 'steel');
    box(ctx, -17, -27, 34, 54, 5, metal, '#1b252f', 1);
    box(ctx, -12, -24, 24, 48, 4, null, '#fffef090');
    bolt(ctx, 0, 0, 8);
    for (const y of [-18, 18]) line(ctx, [-7, y, 7, y], '#07121e9c', 2.6);
}

function housing(ctx, v, energy) {
    const { r, top, side, depth } = v;
    const shell = r - 24;
    const steel = alloy(ctx, r, 'steel');
    const bronze = alloy(ctx, r, 'bronze');
    cylinder(ctx, v, shell - 3, depth * 0.83, depth * 0.17, steel);
    cylinder(ctx, v, shell + 2, depth * 0.75, depth * 0.13, bronze);
    cylinder(ctx, v, shell, depth * 0.12, depth * 0.65, steel);
    cylinder(ctx, v, shell + 2, depth * 0.22, depth * 0.5, '#142438');
    // 水平切向、竖直轴分别投影，风口绕着壳体转向侧面时自然变窄。
    for (let i = 1; i < phases / 2; i++) {
        const a = i * arc;
        ctx.save();
        ctx.translate(shell * Math.cos(a), top * shell * Math.sin(a) + depth * 0.47 * side);
        ctx.transform(Math.sin(a), -top * Math.cos(a), 0, side, 0, 0);
        if (i % 2) clamp(ctx, i !== 3 && i !== 5);
        else gate(ctx, 0.14 + 0.83 * pulse(energy, a) + 0.14 * Math.sin(energy.time * 3 + i));
        ctx.restore();
    }
    cylinder(ctx, v, r - 11, 0, depth * 0.2, steel);
    band(ctx, 0, depth * 0.18 * side, r - 11, top * (r - 11), 0, pi, dark, 4);
    band(ctx, 0, depth * 0.18 * side, r - 11, top * (r - 11), 0, pi, '#4adaff', 1.8);
}

function tooth(ctx, r, coating, glow) {
    const extent = r + 5;
    const back = r - 16;
    ctx.beginPath();
    ctx.moveTo(outline[0][0], outline[0][1] - r);
    for (let i = 1; i < outline.length; i++) {
        const [x, y] = outline[i];
        ctx.lineTo(x, y - r);
    }
    ctx.closePath();
    finish(ctx, coating, dark, 2);
    line(
        ctx,
        [-25, -back - 1, -21, -extent + 7, -17, -extent + 2, 17, -extent + 2, 21, -extent + 7],
        '#fffde8d6',
        1.3
    );
    line(ctx, [-24, -back - 1, 24, -back - 1], '#0b203b90', 2.6);
    bolt(ctx, 0, -r + 4.5, 4.6);
    for (const side of [-1, 1]) {
        const x = side * 14;
        line(ctx, [x, -r + 7, x - side * 2, -r + 2], '#2d363c99', 3);
    }
    if (glow > 0.05) {
        ctx.save();
        ctx.globalAlpha = glow;
        ctx.shadowColor = '#20ccff';
        ctx.shadowBlur = 10;
        line(ctx, [-18, -back - 2, 18, -back - 2], light, 3);
        ctx.restore();
    }
}

function sidewall(ctx, v, material, a) {
    const { r, top, depth, side } = v;
    const height = depth * 0.13 * side;
    const cos = Math.cos(a),
        sin = Math.sin(a);
    let prevX, prevY;
    for (const [along, inset] of outline) {
        const x = (r - inset) * cos - along * sin;
        const y = ((r - inset) * sin + along * cos) * top;
        // 轮廓顺时针排列，沿横轴向左的线段才有朝向镜头的侧面。
        if (prevX > x && y > -6) {
            const edge = ctx.createLinearGradient(x, y, prevX, prevY);
            edge.addColorStop(0, material === 'bronze' ? '#72350f' : '#1a2b3f');
            edge.addColorStop(0.28, material === 'bronze' ? '#c97224' : '#6887a8');
            edge.addColorStop(0.64, material === 'bronze' ? '#ffb953' : '#b2c5db');
            edge.addColorStop(1, material === 'bronze' ? '#773816' : '#254160');
            ctx.beginPath();
            ctx.moveTo(prevX, prevY);
            ctx.lineTo(x, y);
            ctx.lineTo(x, y + height);
            ctx.lineTo(prevX, prevY + height);
            ctx.closePath();
            finish(ctx, edge, dark, 1.2);
            if (prevX - x > 6)
                line(ctx, [prevX - 1, prevY + height - 1, x + 1, y + height - 1], '#fffddeb0', 1);
        }
        prevX = x;
        prevY = y;
    }
}

function rotor(ctx, v, energy) {
    const { r, side, top } = v;
    const bronze = alloy(ctx, r, 'bronze');
    const steel = alloy(ctx, r, 'steel');
    const offset = energy.power * 0.32;
    // 外齿侧面挤出后再盖上顶面，低机位下仍然能看见厚度。
    if (side > 0.03) {
        for (let i = -1; i <= phases / 2; i++) {
            const a = i * arc + offset;
            sidewall(ctx, v, i % 2 ? 'bronze' : 'steel', a);
        }
    }
    ctx.save();
    ctx.scale(1, top);
    oval(ctx, 0, 0, r - 9, r - 9, dark, steel, 3);
    ctx.rotate(offset);
    for (let i = 0; i < phases; i++) {
        const a = i * arc + offset - pi / 2;
        const reaction = pulse(energy, a);
        const heat = 0.45 + 0.28 * Math.sin(energy.time * 2 - i) + reaction * 0.6;
        tooth(ctx, r, i % 2 ? bronze : steel, reaction);
        band(ctx, 0, 0, r - 15, r - 15, 0.14 - pi / 2, 0.25 - pi / 2, '#00a0df', 4);
        band(ctx, 0, 0, r - 15, r - 15, 0.15 - pi / 2, 0.24 - pi / 2, light, heat * 2.6);
        ctx.rotate(arc);
    }
    ctx.restore();
}

function chamber(ctx, radius, energy) {
    const inner = ctx.createRadialGradient(0, -26, 0, 0, 0, radius);
    inner.addColorStop(0, '#647d95');
    inner.addColorStop(0.65, '#3f5269');
    inner.addColorStop(0.93, '#233345');
    inner.addColorStop(1, dark);
    oval(ctx, 0, 0, radius, radius, inner, '#081425', 6);
    oval(ctx, 0, 0, radius + 1, radius + 1, null, '#0ebce5', 2.1);
    oval(ctx, 0, 0, radius + 1, radius + 1, null, light, 0.65);
    oval(ctx, 0, 0, radius * 0.72, radius * 0.72, null, '#0f22396e', 1.4);
    oval(ctx, 0, 0, radius * 0.71, radius * 0.71, null, '#a0d8ff66', 0.9);
    for (let i = 0; i < phases; i++) {
        ctx.rotate(arc);
        line(ctx, [0, -radius + 4, 0, -radius * 0.72], '#10203589', 1.35);
        line(ctx, [1.5, -radius + 4, 1.5, -radius * 0.72], '#addbff36', 1);
        band(ctx, 0, 0, radius - 10, radius - 10, 0.04, 0.075, '#70e4ff7a', 2.5);
    }
    ctx.rotate(-0.25 * energy.time);
    for (let i = 0; i < 8; i++) {
        ctx.rotate(pi / 4);
        band(ctx, 0, 0, 43, 43, 0.05, 0.69, '#1b304582', 5);
        band(ctx, 0, 0, 43, 43, 0.08, 0.65, '#93ecffb0', 1.7);
    }
    oval(ctx, 0, 0, 36, 36, null, '#c4e0ed4a', 1.1);
}

export function drawReactor(ctx, v, energy) {
    if (v.side > 0.03) housing(ctx, v, energy);
    rotor(ctx, v, energy);
    ctx.save();
    ctx.scale(1, v.top);
    chamber(ctx, v.lip, energy);
    ctx.restore();
}

export function reactorRim(ctx, { lip, t, top }) {
    if (t < 0.8) {
        ctx.globalAlpha = Math.min(1, (0.8 - t) * 5);
        band(ctx, 0, 0, lip, lip * top, 0, pi, dark, 5);
        band(ctx, 0, 0, lip, lip * top, 0, pi, '#27c4ff', 2.5);
        band(ctx, 0, 0, lip, lip * top, 0, pi, light, 1);
        ctx.globalAlpha = 1;
    }
}
