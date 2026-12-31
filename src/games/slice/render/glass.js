import { lotusRim, drawLotus } from './lotus.js';
import { band } from './vessel.js';
import { reactorRim, drawReactor } from './reactor.js';
import { basketRim, drawBasket } from './pawBasket.js';
import { lanternRim, lanternView, drawLanternTray } from './lanternTray.js';
import { oval, finish } from '../../../utils/canvas.js';

const resting = { time: 0, power: 0, angle: 0 };

// 碗口、腰线、碗足共用同一个绕水平轴转动的正交相机。
export function glassView(layout, t, theme = 'orchard') {
    if (theme === 'lantern') return lanternView(layout, t);
    const solid = theme !== 'orchard';
    const initial = solid ? 0.2 : 0.145;
    const a = initial + (Math.PI / 2 - initial) * t;
    const h = layout.height;
    const depth = solid ? h * 0.135 : Math.min(191, h * 0.245);
    const y = h * (solid ? 0.45 : 0.365) * (1 - t) + layout.cy * t;
    const r = 180 * (1 - t) + layout.ry * t;
    const side = Math.cos(a);
    const top = Math.sin(a);
    return {
        y,
        r,
        depth,
        side,
        top,
        t,
        solid,
        lip: theme === 'jade' ? r - 18 : r - 20,
        foot: y + depth * side
    };
}

function silhouette(ctx, v) {
    const { r, y, foot, top } = v;
    ctx.beginPath();
    ctx.moveTo(-r, y);
    ctx.bezierCurveTo(-r * 0.91, y + (foot - y) * 0.56, -r * 0.7, foot, -r * 0.47, foot);
    ctx.bezierCurveTo(-r * 0.36, foot + top * 34, r * 0.36, foot + top * 34, r * 0.47, foot);
    ctx.bezierCurveTo(r * 0.7, foot, r * 0.91, y + (foot - y) * 0.56, r, y);
    ctx.closePath();
}

export function drawGlassBase(ctx, v, theme, energy = resting) {
    const { r, y, side, foot } = v;
    const top = v.trayTop ?? v.top;
    const umbra = v.solid ? '#062121' : '#522003';
    ctx.save();
    ctx.translate(195, 0);
    ctx.lineCap = 'round';
    const ground = ctx.createRadialGradient(9, foot + 5, 0, 9, foot + 5, r + 12);
    ground.addColorStop(0, umbra + '99');
    ground.addColorStop(0.76, umbra + '57');
    ground.addColorStop(1, umbra + '00');
    ctx.save();
    ctx.translate(0, foot + 5);
    ctx.scale(1, 0.82 * top + 0.11);
    ctx.translate(0, -foot - 5);
    oval(ctx, 9, foot + 5, r + 12, r + 12, ground);
    ctx.restore();

    if (v.solid) {
        ctx.translate(0, y);
        ctx.lineJoin = 'round';
        if (theme === 'lantern') drawLanternTray(ctx, v, energy);
        else if (theme === 'jade') drawLotus(ctx, v, energy);
        else if (theme === 'meadow') drawBasket(ctx, v);
        else drawReactor(ctx, v, energy);
        ctx.restore();
        return;
    }
    ctx.globalAlpha = 0.28 + 0.72 * side;
    ctx.shadowColor = '#76330ca1';
    ctx.shadowBlur = 9;
    ctx.shadowOffsetY = 4;
    oval(ctx, 0, foot + 2, r * 0.47, top * r * 0.47, '#e5bc8f62', '#975d4f', 3);
    ctx.shadowColor = 'transparent';
    oval(ctx, 0, foot, r * 0.46, top * r * 0.46, '#d29c7199', '#fff9e8', 3);
    band(ctx, 0, foot + 4, r * 0.47, top * r * 0.47, 0.3, 2.84, '#ffffffae', 2);
    if (side > 0.01) {
        ctx.globalAlpha = side * side;
        silhouette(ctx, v);
        finish(ctx, '#e4d4b868');
    }
    ctx.globalAlpha = 1;
    const shade = ctx.createRadialGradient(-31, y - 30, 0, 0, y, r);
    shade.addColorStop(0, '#ffc07630');
    shade.addColorStop(0.66, '#bc753739');
    shade.addColorStop(0.92, '#88502565');
    shade.addColorStop(0.97, '#fff9e890');
    shade.addColorStop(1, '#9d7b5a88');
    oval(ctx, 0, y, r, top * r, shade);
    // 后半圈始终在物件后方，抬升过程中不让碗沿从物件上方扫过去。
    drawRim(ctx, v, -Math.PI, 0);
    ctx.globalAlpha = 0.35 + 0.4 * side;
    for (const k of [0.71, 0.85, 0.96]) {
        const offset = side * (1 - k) * 400;
        oval(ctx, 0, y + offset, r * k, r * k * top, null, '#ffffef77', 2);
        band(ctx, 0, y + offset + 2, r * k, r * k * top, 3.8, 5.4, '#87473285', 2);
    }
    ctx.restore();
}

export function clipBowl(ctx, v) {
    // 侧视时只裁去碗壁外部，允许弹起的物件高出碗沿。
    const { y, r, foot, top } = v;
    ctx.beginPath();
    if (v.solid) {
        // 向镜头的一侧由实体外壳挡住；物件上方保持开放。
        ctx.moveTo(195 + v.lip, 0);
        ctx.save();
        ctx.translate(195, y);
        ctx.scale(v.lip, v.lip * (v.trayTop ?? top));
        ctx.arc(0, 0, 1, 0, Math.PI);
        ctx.restore();
        ctx.lineTo(195 - v.lip, 0);
        ctx.closePath();
        ctx.clip();
        return;
    }
    ctx.moveTo(195 - r, 0);
    ctx.lineTo(195 - r, y);
    const bottom = foot + top * r * 0.087;
    ctx.bezierCurveTo(
        195 - r * 0.91,
        y + (bottom - y) * 0.56,
        195 - r * 0.72,
        bottom,
        195 - r * 0.43,
        bottom
    );
    ctx.lineTo(195 + r * 0.43, bottom);
    ctx.bezierCurveTo(195 + r * 0.72, bottom, 195 + r * 0.91, y + (bottom - y) * 0.56, 195 + r, y);
    ctx.lineTo(195 + r, 0);
    ctx.closePath();
    ctx.clip();
}

export function drawGlassFront(ctx, v, theme, energy = resting) {
    const { y, r, foot, top, side } = v;
    ctx.save();
    ctx.translate(195, 0);
    ctx.lineCap = 'round';
    if (v.solid) {
        ctx.translate(0, y);
        if (theme === 'lantern') {
            lanternRim(ctx, v, energy);
            ctx.restore();
            return;
        }
        if (theme === 'meadow') {
            basketRim(ctx, v, energy);
            ctx.restore();
            return;
        }
        if (theme === 'jade') lotusRim(ctx, v, energy);
        else reactorRim(ctx, v);
        if (energy.power > 0.01) {
            const delta = (1 - energy.power) * Math.PI;
            ctx.shadowColor = theme === 'jade' ? '#92ffdb' : '#58e8ff';
            ctx.shadowBlur = 9;
            ctx.globalAlpha = energy.power;
            const glow = theme === 'jade' ? '#fff8bc' : '#efffff';
            for (const a of [energy.angle + delta, energy.angle - delta]) {
                band(ctx, 0, 0, v.lip, v.lip * top, a - 0.35, a + 0.35, glow, 4);
            }
        }
        ctx.restore();
        return;
    }
    if (side > 0.03) {
        ctx.globalAlpha = side ** 2;
        const lens = ctx.createLinearGradient(-r, y, r, y);
        for (const [n, c] of [
            [0, '#ffffffda'],
            [0.028, '#acddff73'],
            [0.08, '#fff3da85'],
            [0.17, '#fffff011'],
            [0.46, '#fff4cd02'],
            [0.8, '#fffef21a'],
            [0.92, '#b5ffff46'],
            [0.975, '#fffff2b2'],
            [1, '#f1feffbd']
        ])
            lens.addColorStop(n, c);
        silhouette(ctx, v);
        finish(ctx, lens);
        for (const sign of [-1, 1]) {
            ctx.save();
            ctx.scale(sign, 1);
            for (const [d, c, w] of [
                [1, '#885b478e', 4],
                [0, '#fffbea', 2],
                [3, '#bffbffe5', 1],
                [7, '#ffffffa0', 2],
                [12, '#ffd279b0', 1.4]
            ]) {
                ctx.beginPath();
                ctx.moveTo(r - d, y);
                ctx.bezierCurveTo(
                    r * 0.91 - d,
                    y + (foot - y) * 0.56,
                    r * 0.7 - d,
                    foot,
                    r * 0.47 - d,
                    foot
                );
                finish(ctx, null, c, w);
            }
            ctx.beginPath();
            ctx.moveTo(r * 0.9, y + 16);
            ctx.bezierCurveTo(r * 0.84, y + 68, r * 0.77, foot - 56, r * 0.54, foot - 12);
            ctx.bezierCurveTo(r * 0.74, foot - 69, r * 0.78, y + 62, r * 0.8, y + 28);
            finish(ctx, '#fffdf333');
            ctx.restore();
        }
        band(ctx, 0, foot - 1, r * 0.47, top * r * 0.45, 0.08, 3.07, '#ffffffb0', 5);
        band(ctx, 0, foot, r * 0.48, top * r * 0.47, 0.1, 3.04, '#7945288c', 1.5);
        ctx.globalAlpha = 1;
    }
    drawRim(ctx, v, 0, Math.PI);
    ctx.restore();
}

function drawRim(ctx, v, start, end) {
    const { r, y, top } = v;
    ctx.save();
    const rim = ctx.createLinearGradient(-r, y, r, y);
    for (const [n, c] of [
        [0, '#fffef5'],
        [0.09, '#b0dae5bc'],
        [0.18, '#fffcea'],
        [0.34, '#ffdab097'],
        [0.57, '#fffde8'],
        [0.84, '#bbd7ddca'],
        [1, '#fffefa']
    ])
        rim.addColorStop(n, c);
    const rad = r * top;
    band(ctx, 0, y, r + 1, rad + 2, start, end, '#83432c8f', 7);
    band(ctx, 0, y, r, rad, start, end, rim, 6);
    band(ctx, 0, y, r - 1, rad - 1, start, end, '#875a448c', 2.2);
    band(ctx, 0, y - 1, r + 1, rad + 1, start, end, '#fffffff0', 1.15);
    band(ctx, 0, y + 1, r - 3, rad - 2, start, end, '#fffbebbc', 1.5);
    for (const a of [0.12, 1.09, 2.17, 2.86, 3.63, 4.73, 5.84]) {
        if (a > Math.PI !== start < 0) continue;
        ctx.shadowColor = '#fff9df';
        ctx.shadowBlur = 6;
        band(ctx, 0, y, r + 0.8, rad, a, a + 0.17, '#fff', 2.25);
        oval(ctx, r * Math.cos(a), y + rad * Math.sin(a), 1.8, 1.8, '#fffef5');
    }
    ctx.restore();
}
