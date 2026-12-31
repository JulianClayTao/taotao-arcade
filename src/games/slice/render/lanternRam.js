import { glint } from './motifBurst.js';
import { line, oval, finish, gradient } from '../../../utils/canvas.js';

const light = '#fffde2';
const rib = '#e68128';
const red = '#be1e0c';
const amber = '#ffc131';
const dark = '#93380e';

function silk(ctx, x, y, r, dim = false) {
    const fill = ctx.createRadialGradient(x, y, 1, x, y, r);
    fill.addColorStop(0, dim ? '#ffd764' : '#fffff1');
    fill.addColorStop(0.51, dim ? '#ffb94a' : '#fff7ab');
    fill.addColorStop(0.82, dim ? '#fc9721' : '#ffd15a');
    fill.addColorStop(1, dim ? '#c1550b' : '#ff920d');
    return fill;
}

// 沿腿骨的法线收细绢面，关节处以重叠的圆头缝合，腿摆时不拉长纸灯。
function shin(ctx, from, to, base, end, dim) {
    const length = Math.hypot(to.x - from.x, to.y - from.y);
    ctx.save();
    ctx.translate(from.x, from.y);
    ctx.rotate(Math.atan2(to.y - from.y, to.x - from.x));
    ctx.beginPath();
    ctx.arc(0, 0, base, Math.PI / 2, Math.PI * 1.5);
    ctx.quadraticCurveTo(length * 0.6, -end, length, -end);
    ctx.arc(length, 0, end, -Math.PI / 2, Math.PI / 2);
    ctx.lineTo(0, base);
    const panel = gradient(ctx, -base, base, dim ? '#ffd955' : light, dim ? '#eb8311' : '#ffc541');
    panel.addColorStop(0.47, dim ? '#ffdf85' : '#ffffd6');
    finish(ctx, panel, dim ? rib : light, 1.15);
    ctx.beginPath();
    ctx.moveTo(0, -base * 0.48);
    ctx.quadraticCurveTo(length * 0.39, -base * 0.7, length, -end * 0.3);
    finish(ctx, null, '#bf571cbe', 0.76);
    ctx.restore();
}

function joint(p, length, angle) {
    return { x: p.x + length * Math.sin(angle), y: p.y + length * Math.cos(angle) };
}

function leg(ctx, front, far, phase, stretch) {
    const origin = { x: front ? 21 : -31, y: front ? 6 : 7 };
    const stride = phase + (front ? 0 : 2.75) + (far ? 1.79 : 0);
    const swing = Math.sin(stride) * (1 - stretch * 0.71);
    const fold = 1 - stretch;
    let knee, hoof;
    if (front) {
        knee = joint(origin, 25, 0.83 + stretch * 0.6 + swing * 0.66);
        hoof = joint(knee, 22, -0.62 + 0.44 * Math.sin(stride - 0.86) * fold - (far ? 0.39 : 0));
    } else {
        knee = joint(origin, 20, -0.35 - stretch * 0.46 + swing * 0.78);
        hoof = joint(
            knee,
            25,
            -0.7 - 0.26 * stretch + 0.38 * Math.cos(stride) * fold - (far ? 0.23 : 0)
        );
    }
    shin(ctx, origin, knee, 7.6, 4.5, far);
    shin(ctx, knee, hoof, 4.4, 3.6, far);
    ctx.save();
    ctx.translate(hoof.x, hoof.y);
    ctx.rotate(Math.atan2(hoof.y - knee.y, hoof.x - knee.x));
    ctx.beginPath();
    ctx.moveTo(-0.5, -3.4);
    ctx.quadraticCurveTo(9, -2, 10, 4);
    ctx.lineTo(-1, 3.5);
    ctx.closePath();
    finish(ctx, gradient(ctx, -4, 4, '#fff484', '#c3630d'), light, 0.9);
    line(ctx, [-2, -3.8, -2, 3.8], rib, 1.7);
    ctx.restore();
}

function pendant(ctx, x, y, phase, angle) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle + 0.2 * Math.sin(phase));
    for (let i = 0; i < 5; i++) {
        ctx.rotate(Math.PI * 0.4);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.bezierCurveTo(8, -10, 12, 9, 0, 3);
        finish(ctx, red, '#ffc445', 0.88);
    }
    oval(ctx, 0, 0, 2.9, 2.9, '#ffdc46', dark, 0.65);
    line(ctx, [0, 5, 1.5, 12], red, 1.6);
    oval(ctx, 1.5, 11, 3.3, 3.2, red, amber, 0.86);
    for (let j = -2; j <= 2; j++) {
        const drift = 5.3 * Math.sin(phase - 1.05 + j * 0.22);
        ctx.beginPath();
        ctx.moveTo(1 + j * 0.3, 14);
        ctx.quadraticCurveTo(drift + j * 0.6, 23, 11 + drift + 3.2 * j, 35 - j);
        finish(ctx, null, j % 2 ? '#e93110' : '#b70e09', 2.65);
    }
    ctx.restore();
}

// 角外缘与内缘沿同一条渐缩的螺线铺开，横向金属扎丝连接两条边。
function horn(ctx) {
    ctx.save();
    ctx.translate(-17, -4);
    const edge = [];
    const inside = [];
    for (let i = 0; i <= 37; i++) {
        const p = i / 37;
        const angle = 0.18 - p * 7.72;
        const r = 17 - 13 * p;
        const w = 5.65 - 4.45 * p;
        const dx = Math.cos(angle),
            dy = Math.sin(angle);
        edge.push([(r + w) * dx, (r + w) * dy]);
        inside.push([(r - w) * dx, (r - w) * dy]);
    }
    ctx.beginPath();
    for (const [x, y] of edge) ctx.lineTo(x, y);
    for (let i = inside.length - 1; i >= 0; i--) ctx.lineTo(inside[i][0], inside[i][1]);
    ctx.closePath();
    const metal = gradient(ctx, -20, 14, '#ffba00', '#df6815');
    metal.addColorStop(0.21, light);
    metal.addColorStop(0.56, '#ffcb4e');
    metal.addColorStop(0.77, '#fff288');
    finish(ctx, metal, light, 2.8);
    finish(ctx, null, '#be5f13', 0.9);
    ctx.beginPath();
    for (let i = 1; i < 34; i += 2) {
        ctx.moveTo(edge[i][0], edge[i][1]);
        ctx.lineTo(inside[i][0], inside[i][1]);
    }
    finish(ctx, null, '#cf5d15c4', 0.93);
    glint(ctx, -11, -14, 4, 5, light);
    ctx.restore();
}

function head(ctx, phase) {
    ctx.save();
    ctx.translate(34, -32);
    ctx.rotate(Math.sin(phase - 0.4) * 0.1);
    ctx.beginPath();
    ctx.moveTo(-12, 11);
    ctx.bezierCurveTo(-22, -9, -5, -19, 10, -13);
    ctx.quadraticCurveTo(19, -10, 30, -3);
    ctx.bezierCurveTo(36, 3, 27, 9, 19, 9);
    ctx.quadraticCurveTo(6, 8, 4, 17);
    ctx.lineTo(-11, 14);
    finish(ctx, silk(ctx, 13, -4, 25), light, 1.8);
    ctx.beginPath();
    ctx.moveTo(-1, -2);
    ctx.quadraticCurveTo(9, -8, 27, -2);
    ctx.moveTo(-4, 4);
    ctx.quadraticCurveTo(7, 9, 18, 8);
    ctx.moveTo(22, 3);
    ctx.quadraticCurveTo(26, 5, 31, 2);
    finish(ctx, null, rib, 0.86);
    oval(ctx, 11, -6, 3.1, 1.8, dark, amber, 0.6, -0.26);
    oval(ctx, 12, -6.5, 0.7, 0.7, light);
    oval(ctx, 29, -2, 2.5, 1.3, '#b4581b');
    horn(ctx);
    ctx.beginPath();
    ctx.moveTo(5, -2);
    ctx.bezierCurveTo(-5, -7, -9, -3, -16, 0);
    ctx.quadraticCurveTo(-8, 7, 5, -2);
    finish(ctx, gradient(ctx, -4, 5, light, rib), dark, 1);
    ctx.restore();
}

function clouds(ctx, x, y, scale) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.beginPath();
    ctx.moveTo(-20, 2);
    ctx.bezierCurveTo(-4, 9, -8, -17, 7, -8);
    ctx.bezierCurveTo(21, -8, 16, 6, 9, 4);
    ctx.bezierCurveTo(9, 12, -3, 8, -5, 5);
    ctx.quadraticCurveTo(-10, 11, -20, 2);
    finish(ctx, '#ffce4d', dark, 1.12);
    ctx.beginPath();
    ctx.moveTo(-19, 2);
    ctx.bezierCurveTo(-2, 8, -4, -11, 5, -3);
    ctx.bezierCurveTo(10, 4, -4, 6, 2, 0);
    ctx.moveTo(9, -4);
    ctx.quadraticCurveTo(15, -4, 11, 1);
    finish(ctx, null, '#ffffac', 1.56);
    ctx.restore();
}

function body(ctx, phase) {
    ctx.beginPath();
    ctx.moveTo(-47, 6);
    ctx.bezierCurveTo(-53, -24, -28, -21, -6, -16);
    ctx.quadraticCurveTo(14, -10, 23, -36);
    ctx.quadraticCurveTo(35, -28, 42, -26);
    ctx.bezierCurveTo(40, 0, 41, 16, 12, 20);
    ctx.bezierCurveTo(-15, 24, -35, 16, -47, 6);
    finish(ctx, silk(ctx, -3, -8, 57), light, 2.3);
    ctx.save();
    ctx.clip();
    ctx.beginPath();
    for (let n = -4; n <= 4; n++) {
        const x = n * 10;
        ctx.moveTo(x + 6, -24);
        ctx.quadraticCurveTo(x - 5, -2, x + 4, 24);
    }
    for (const y of [-25, -19, -12, -3, 10]) {
        ctx.moveTo(-50, y);
        ctx.bezierCurveTo(-20, y + 7, 28, y + 14, 45, y - 1);
    }
    finish(ctx, null, '#d47720c9', 0.82);
    ctx.restore();

    ctx.save();
    ctx.translate(-42, -8);
    ctx.rotate(Math.sin(phase - 0.93) * 0.22);
    ctx.beginPath();
    ctx.moveTo(6, -3);
    ctx.bezierCurveTo(-11, -17, -13, 2, -27, -15);
    ctx.bezierCurveTo(-29, 4, -8, 13, 6, -3);
    finish(ctx, gradient(ctx, -13, 6, light, rib), light, 1.7);
    ctx.restore();
    clouds(ctx, -36, -2, 1.08);
    clouds(ctx, 13, -10, 0.85);
    ctx.beginPath();
    ctx.moveTo(21, -23);
    ctx.quadraticCurveTo(28, -12, 42, -16);
    ctx.moveTo(-10, 20);
    ctx.lineTo(-10, 24);
    finish(ctx, null, red, 2.4);
    pendant(ctx, -10, 25, phase, 0.83);
    pendant(ctx, 42, -14, phase + 0.56, -0.77);
}

export function drawRam(ctx, phase, stretch) {
    ctx.save();
    ctx.rotate(-0.11 + 0.055 * Math.cos(phase));
    leg(ctx, false, true, phase, stretch);
    leg(ctx, true, true, phase, stretch);
    leg(ctx, false, false, phase, stretch);
    leg(ctx, true, false, phase, stretch);
    body(ctx, phase);
    head(ctx, phase);
    ctx.restore();
}
