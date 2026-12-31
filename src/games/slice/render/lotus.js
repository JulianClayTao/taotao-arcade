import { band, alloy, pulse } from './vessel.js';
import { glint } from './motifBurst.js';
import { line, oval, finish, gradient } from '../../../utils/canvas.js';

const pi = Math.PI;
const count = 16;
const arc = (2 * pi) / count;
const mint = '#c7ffe5';
const gilt = '#ffda7e';
const goldEdge = '#703709';
const juniper = '#023a36';

function stem(ctx, { r, side, top, depth }) {
    const d = side * depth;
    const radius = r * 0.47;
    const gold = alloy(ctx, radius, 'gold');
    const stone = alloy(ctx, radius, 'jade');
    oval(ctx, 0, d + 4, radius + 3, top * radius + 2, '#17291999');
    oval(ctx, 0, d + 1, radius, top * radius, stone, goldEdge, 3);
    band(ctx, 0, d, radius, top * radius, 0, pi, gold, 4);
    band(ctx, 0, d - 3, radius * 0.96, top * radius * 0.96, 0, pi, mint, 1.3);
    const mid = 0.55 * d;
    ctx.beginPath();
    ctx.moveTo(-radius * 0.4, mid);
    ctx.bezierCurveTo(-radius * 0.27, d - 11, -radius * 0.78, d - 11, -radius * 0.94, d);
    ctx.bezierCurveTo(
        -radius * 0.54,
        d + radius * top,
        radius * 0.54,
        d + radius * top,
        radius * 0.94,
        d
    );
    ctx.bezierCurveTo(radius * 0.78, d - 11, radius * 0.27, d - 11, radius * 0.4, mid);
    ctx.closePath();
    finish(ctx, stone, gold, 2);
    ctx.save();
    ctx.clip();
    ctx.fillStyle = gradient(ctx, mid + 5, d, '#011912ea', '#01352700');
    ctx.fillRect(-radius, mid, radius * 2, d - mid);
    for (let i = -5; i <= 5; i++) {
        const a = (i * pi) / 11;
        const x = Math.sin(a) * radius;
        const y = d * 0.91 + radius * 0.62 * top * Math.cos(a);
        const w = 4.3 * Math.cos(a);
        glint(ctx, x * 0.61, y, w, 3.2, '#ffdd8b');
        oval(ctx, x * 0.61, y, w * 0.3, 1.1, '#fffccc');
    }
    ctx.restore();
    for (const [offset, k] of [
        [0.82, 0.5],
        [0.88, 0.55],
        [0.94, 0.7]
    ]) {
        band(ctx, 0, d * offset, radius * k, top * radius * k, 0, pi, gold, 2.6);
        band(ctx, 0, d * offset - 1, radius * k, top * radius * k, 0.77, 1.8, '#fffddd', 0.85);
    }
}

// 从脚圈向外铺开，每片花瓣沿自己的截面由深到浅过渡。
function flutes(ctx, { r, top, side, depth }) {
    const lip = r - 5;
    const root = r * 0.26;
    const edge = depth * side * 0.65;
    const arcY = lip * top;
    const footY = edge + root * top;
    if (footY < arcY) return;
    const gold = alloy(ctx, r, 'gold');
    ctx.beginPath();
    ctx.moveTo(-lip, 0);
    ctx.bezierCurveTo(-lip, edge * 0.53, -r * 0.52, footY, -root, footY);
    ctx.lineTo(root, footY);
    ctx.bezierCurveTo(r * 0.52, footY, lip, edge * 0.53, lip, 0);
    ctx.closePath();
    finish(ctx, alloy(ctx, r, 'jade'), goldEdge, 2);
    ctx.save();
    ctx.clip();
    for (let i = 0; i <= count / 2; i++) {
        const a = i * arc;
        const x = lip * Math.cos(a),
            y = arcY * Math.sin(a);
        const left = lip * Math.cos(a + arc / 2),
            right = lip * Math.cos(a - arc / 2);
        const tip = root * Math.cos(a);
        const low = edge + root * top * Math.sin(a);
        const paint = ctx.createLinearGradient(x - 26, y, x + 18, y + 26);
        paint.addColorStop(0, '#004b46');
        paint.addColorStop(0.34, '#149581');
        paint.addColorStop(0.45, '#59d6b1');
        paint.addColorStop(0.56, '#14a986');
        paint.addColorStop(0.9, '#00514a');
        paint.addColorStop(1, '#003b3c');
        ctx.beginPath();
        ctx.moveTo(tip, low);
        ctx.bezierCurveTo(tip - 20, low - 2, left, y + 15, left, y - 22);
        ctx.lineTo(right, y - 22);
        ctx.bezierCurveTo(right, y + 15, tip + 20, low - 2, tip, low);
        finish(ctx, paint, gold, 1.6);
        ctx.beginPath();
        ctx.moveTo(x, y + 5);
        ctx.quadraticCurveTo(x * 0.72, low - 6, tip, low - 2);
        finish(ctx, null, '#aaffce99', 1.3);
        if (i === 0 || i === count / 2) continue;
        const offset = (low - y) * 0.43;
        ctx.save();
        ctx.translate(x * 0.8, y + offset);
        ctx.rotate((pi / 2 - a) * 0.74);
        glint(ctx, 0, 0, 7, 11, gilt);
        oval(ctx, 0, 0, 2.1, 3.2, '#fff9cf');
        for (const sign of [-1, 1]) {
            ctx.save();
            ctx.scale(sign, 1);
            ctx.beginPath();
            ctx.moveTo(3, 1);
            ctx.bezierCurveTo(11, -11, 22, -4, 17, 2);
            ctx.bezierCurveTo(13, 6, 10, 0, 14, -1);
            finish(ctx, null, '#ffe5a0', 1.2);
            ctx.restore();
        }
        ctx.restore();
    }
    const shade = gradient(ctx, arcY, footY, '#003c2b00', '#01282183');
    ctx.fillStyle = shade;
    ctx.fillRect(-r, 0, r * 2, footY);
    ctx.restore();
    band(ctx, 0, edge, root, root * top, 0, pi, gold, 5);
    band(ctx, 0, edge - 1.5, root, root * top, 0.4, 2.4, '#fff3a4', 1);
}

function petal(ctx, r, glow) {
    const w = (r - 9) * Math.sin(arc / 2);
    const outer = (r - 9) * Math.cos(arc / 2);
    const paint = ctx.createLinearGradient(-w, -r, w * 0.9, -r + 11);
    paint.addColorStop(0, '#023c32');
    paint.addColorStop(0.26, '#0b9375');
    paint.addColorStop(0.44, glow > 0.22 ? mint : '#46e1ae');
    paint.addColorStop(0.57, '#15b692');
    paint.addColorStop(0.76, '#016653');
    paint.addColorStop(1, '#003c39');
    ctx.beginPath();
    ctx.moveTo(-w, -outer);
    ctx.bezierCurveTo(-w * 0.6, -outer - 1, -w * 0.36, -r - 2, 0, -r - 4);
    ctx.bezierCurveTo(w * 0.36, -r - 2, w * 0.6, -outer - 1, w, -outer);
    ctx.quadraticCurveTo(w * 0.78, -outer + 15, 0, -r + 31);
    ctx.quadraticCurveTo(-w * 0.78, -outer + 15, -w, -outer);
    finish(ctx, paint, goldEdge, 3.4);
    finish(ctx, null, gilt, 2);
    ctx.beginPath();
    ctx.moveTo(-w, -outer);
    ctx.bezierCurveTo(-w * 0.64, -outer, -w * 0.33, -r, 0, -r - 2);
    finish(ctx, null, '#fffbd0', 1.35);
    // 金线回纹落在外圈，给中心的可点击轮廓留出空间。
    for (const sign of [-1, 1]) {
        ctx.save();
        ctx.scale(sign, 1);
        ctx.beginPath();
        ctx.moveTo(2, -r + 11);
        ctx.bezierCurveTo(5, -r, 19, -outer + 4, w, -outer);
        ctx.bezierCurveTo(18, -outer + 3, 17, -outer - 6, 11, -outer - 2);
        ctx.quadraticCurveTo(9, -outer + 1, 13, -outer + 1);
        finish(ctx, null, '#ffe7a5', 1.15);
        ctx.restore();
    }
    glint(ctx, 0, -r + 6, 5, 9, gilt);
    oval(ctx, 0, -r + 6, 2.7, 3.5, juniper, '#ffefaf', 0.8);
    oval(ctx, -0.7, -r + 5, 1.1, 1.25, mint);
    if (glow > 0.04) {
        ctx.save();
        ctx.globalAlpha = glow;
        ctx.shadowColor = '#86ffd8';
        ctx.shadowBlur = 12;
        glint(ctx, 0, -r + 6, 11, 18, '#fffed1');
        ctx.restore();
    }
}

function well(ctx, radius) {
    const cloud = ctx.createRadialGradient(-radius * 0.3, -radius * 0.28, 0, 0, 0, radius);
    cloud.addColorStop(0, '#a8efcc');
    cloud.addColorStop(0.56, '#5dc1a5');
    cloud.addColorStop(0.88, '#22917e');
    cloud.addColorStop(0.98, '#035046');
    cloud.addColorStop(1, juniper);
    oval(ctx, 0, 0, radius, radius, cloud, goldEdge, 4);
    oval(ctx, 0, 0, radius, radius, null, gilt, 2.2);
    oval(ctx, 0, 0, radius - 3, radius - 3, null, '#94fff987', 1.25);
    band(ctx, 0, 0, radius - 6, radius - 6, 3.64, 4.97, '#c6ffe173', 2.3);
    band(ctx, 0, 0, radius - 7, radius - 7, 0.48, 1.08, '#a3ffdae2', 1.1);
    oval(ctx, 0, 0, radius * 0.79, radius * 0.79, null, '#eaffc84a', 1.3);
    for (let i = 0; i < count; i++) {
        ctx.rotate(arc);
        ctx.beginPath();
        ctx.moveTo(0, -radius * 0.26);
        ctx.bezierCurveTo(-26, -radius * 0.39, -36, -radius * 0.6, 0, -radius * 0.76);
        ctx.bezierCurveTo(36, -radius * 0.6, 26, -radius * 0.39, 0, -radius * 0.26);
        finish(ctx, '#fffabb08', '#fff5b958', 1.2);
    }
    oval(ctx, 0, 0, radius * 0.25, radius * 0.25, null, '#fff3ab59', 2);
}

export function drawLotus(ctx, v, energy) {
    const { r, top, side } = v;
    if (side > 0.03) {
        stem(ctx, v);
        flutes(ctx, v);
    }
    const lip = r - 9;
    oval(ctx, 0, 0, lip, lip * top, juniper, alloy(ctx, r, 'gold'), 3);
    ctx.save();
    ctx.scale(1, top);
    for (let i = 0; i < count; i++) {
        petal(ctx, r, pulse(energy, i * arc - pi / 2));
        ctx.rotate(arc);
    }
    well(ctx, v.lip);
    ctx.restore();
}

export function lotusRim(ctx, v, energy) {
    const { r, top, t, lip } = v;
    if (t < 0.78) {
        ctx.globalAlpha = Math.min(1, (0.78 - t) * 5);
        band(ctx, 0, 1, lip, lip * top, 0, pi, goldEdge, 4.5);
        band(ctx, 0, 0, lip, lip * top, 0, pi, alloy(ctx, r, 'gold'), 3.2);
        band(ctx, 0, -1, lip, lip * top, 0.23, 2.91, '#fffde0', 1.2);
        ctx.globalAlpha = 1;
    }
    const phase = energy.time * 0.78;
    for (const a of [1.82, 0.45, 3.77, 5.15]) {
        const k = 0.46 + 0.54 * Math.cos(phase + a * 3.8);
        if (k <= 0) continue;
        const x = (r - 9) * Math.cos(a),
            y = (r - 9) * top * Math.sin(a);
        glint(ctx, x, y, 5 * k, 9 * k, '#fffad3');
        line(ctx, [x - 4 * k, y - 2 * k, x + 4 * k, y + 2 * k], '#fffdd1', 0.6);
    }
}
