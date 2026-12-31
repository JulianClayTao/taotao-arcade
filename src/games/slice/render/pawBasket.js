import { band, pulse } from './vessel.js';
import { line, oval, finish, gradient } from '../../../utils/canvas.js';

const pi = Math.PI;
const dark = '#652c10';
const silk = '#fff0b7';

function reed(ctx, radius) {
    const wicker = ctx.createLinearGradient(-radius, 0, radius, 0);
    for (const [offset, color] of [
        [0, '#703212'],
        [0.09, '#c67924'],
        [0.31, '#ffdd88'],
        [0.58, '#eaa64c'],
        [0.87, '#bc651a'],
        [1, '#793414']
    ])
        wicker.addColorStop(offset, color);
    return wicker;
}

// 毛毡内衬和缝线共用篮口的投影，镜头转到俯视时不会露出下方的桌面。
export function drawBasket(ctx, v) {
    const { r, top, lip } = v;
    const shade = ctx.createRadialGradient(-22, -27, 8, 0, 0, lip + 4);
    shade.addColorStop(0, '#398669');
    shade.addColorStop(0.75, '#145c50');
    shade.addColorStop(1, '#06392f');
    ctx.save();
    ctx.scale(1, top);
    oval(ctx, 0, 0, r, r, dark);
    oval(ctx, 0, 0, lip, lip, shade);
    oval(ctx, 0, 0, lip - 4, lip - 4, null, '#fff6bd36', 1);
    for (let i = 0; i < 60; i++) {
        ctx.rotate(pi / 30);
        line(ctx, [-4, lip - 8, 4, lip - 8], '#d7efac75', 1.4);
    }
    ctx.restore();
    band(ctx, 0, 0, r - 10, (r - 10) * top, pi, 2 * pi, reed(ctx, r), 18);
}

function badge(ctx, x, y, size) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size, size);
    oval(ctx, 0, 2, 20, 20, '#6d300d');
    oval(ctx, 0, 0, 20, 20, gradient(ctx, -20, 20, '#fff8bc', '#eca735'), dark, 1);
    oval(ctx, 0, 0, 16.6, 16.6, gradient(ctx, -17, 17, '#ff9464', '#b53323'), silk, 1.3);
    const pad = gradient(ctx, -9, 11, '#fffef2', '#ffe189');
    oval(ctx, 0, 5, 8, 6.2, pad);
    for (const side of [-1, 1]) {
        oval(ctx, side * 3.8, -6.6, 2.9, 4, pad, null, 0, side * 0.2);
        oval(ctx, side * 9.5, -2.2, 2.3, 3.6, pad, null, 0, side * 0.5);
    }
    ctx.restore();
}

// 每层藤条略向篮底收束，上下行错开半格。正面绸带只在篮身可见时绘制。
function weave(ctx, v) {
    const { r, top, side, depth } = v;
    const drop = depth * side;
    const rows = 7;
    const step = pi / 17;
    const rowHeight = drop / rows;
    const fill = reed(ctx, r);
    const base = r * 0.77;
    // 篮壁朝下倾斜时，底圈会投影到篮口以内。裁掉背面的藤条，避免转场遮住玩偶。
    ctx.save();
    ctx.beginPath();
    ctx.save();
    ctx.scale(v.lip, top * v.lip);
    ctx.arc(0, 0, 1, 0, pi);
    ctx.restore();
    ctx.lineTo(-r - 5, 0);
    ctx.lineTo(-r - 5, r + drop);
    ctx.lineTo(r + 5, r + drop);
    ctx.lineTo(r + 5, 0);
    ctx.closePath();
    ctx.clip();
    ctx.beginPath();
    ctx.moveTo(-r, 0);
    ctx.lineTo(-base, drop);
    ctx.quadraticCurveTo(0, drop + base * top * 2, base, drop);
    ctx.lineTo(r, 0);
    ctx.quadraticCurveTo(0, 2 * r * top, -r, 0);
    finish(ctx, dark);
    oval(ctx, 0, drop, base, base * top, dark, '#54280c', 2);
    for (let row = rows - 1; row >= 0; row--) {
        const radius = r * (1 - ((row + 0.5) * 0.23) / rows);
        const y = rowHeight * (row + 0.5);
        const ry = radius * top;
        band(ctx, 0, y, radius, ry, 0, pi, dark, rowHeight + 3);
        band(ctx, 0, y, radius, ry, 0, pi, fill, rowHeight);
        band(ctx, 0, y - rowHeight * 0.3, radius, ry, 0, pi, '#ffde948a', 1.6);
        // 藤条在相邻经线上下交替。最外侧的弯折随透视缩短。
        for (let i = 0; i < 17; i++) {
            const a = step * (i + (row % 2) / 2);
            const b = Math.min(pi, a + step);
            const x0 = Math.cos(a) * radius;
            const x1 = Math.cos(b) * radius;
            const y0 = y + Math.sin(a) * ry;
            const y1 = y + Math.sin(b) * ry;
            const height = rowHeight * 0.68;
            const middle = (x0 + x1) / 2;
            const cy = (y0 + y1) / 2;
            ctx.beginPath();
            ctx.moveTo(x0, y0 + height * 0.25);
            ctx.quadraticCurveTo(middle, cy - height * 1.45, x1, y1 - height * 0.25);
            ctx.quadraticCurveTo(middle, cy + height * 1.43, x0, y0 + height * 0.25);
            finish(ctx, '#ffdf89b8', '#6c2d0a95', 1.2);
            ctx.beginPath();
            ctx.moveTo(x0, y0 + height * 0.25);
            ctx.quadraticCurveTo(middle, cy - height * 1.1, x1, y1 - height * 0.25);
            finish(ctx, null, '#fff8cc94', 1.35);
        }
    }
    const collar = r - 6;
    band(ctx, 0, rowHeight, collar, collar * top, 0, pi, '#05473c', rowHeight * 2);
    band(ctx, 0, rowHeight, collar, collar * top, 0, pi, '#279678', rowHeight * 1.5);
    for (let i = 0; i < 31; i++) {
        const a = (i * pi) / 31;
        band(ctx, 0, rowHeight, collar, collar * top, a, a + 0.05, '#fff7c862', rowHeight * 1.42);
    }
    band(ctx, 0, rowHeight * 1.8, collar, collar * top, 0, pi, silk, 1.8);
    badge(ctx, 0, collar * top + drop * 0.32, Math.min(1.22, drop / 75));
    ctx.restore();
}

function daisy(ctx, x, y, size) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size, size);
    for (let i = 0; i < 8; i++) {
        ctx.rotate(pi / 4);
        oval(ctx, 0, -6, 3, 5.4, '#fffef1', '#efcf82', 0.7);
    }
    oval(ctx, 0, 0, 4.8, 4.8, '#ffbc34', '#cc7819', 1);
    oval(ctx, -1, -1.8, 2, 1.5, '#fff39d');
    ctx.restore();
}

export function basketRim(ctx, v, energy) {
    const { r, side, top, lip, t } = v;
    if (side > 0.03) weave(ctx, v);
    const radius = r - 10;
    const ry = top * radius;
    const start = t < 0.57 ? 0 : -pi;
    band(ctx, 0, 0, radius, ry, start, pi, dark, 19);
    band(ctx, 0, 0, radius, ry, start, pi, reed(ctx, r), 16);
    band(ctx, 0, -2, radius, ry, start, pi, '#ffeaa582', 5);
    const step = pi / 36;
    for (let i = t < 0.57 ? 0 : -36; i < 36; i++) {
        const a = i * step;
        const b = a + step * 0.65;
        const x = Math.cos(a) * (r - 3);
        const y = Math.sin(a) * (r - 3) * top;
        const dx = Math.cos(b) * (lip + 3);
        const dy = Math.sin(b) * (lip + 3) * top;
        const strength = pulse(energy, a);
        line(ctx, [x, y, dx, dy], '#7a310d95', 2);
        line(
            ctx,
            [x + 1, y - 1, dx + 1, dy - 1],
            strength > 0.2 ? '#ffffff' : '#ffe293c2',
            1.3 + 3 * strength
        );
    }
    band(ctx, 0, 0, lip, top * lip, start, pi, '#fff0b7', 1.7);
    for (const a of [0.72, pi - 0.72, pi + 0.72, -0.72]) {
        if (t < 0.57 && (a >= pi || a < 0)) continue;
        const bloom = pulse(energy, a);
        daisy(ctx, Math.cos(a) * radius, Math.sin(a) * ry, 1.05 + 0.5 * bloom);
    }
}
