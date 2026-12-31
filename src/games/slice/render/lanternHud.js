import { tools, toolX, center, trayPoint } from './layout.js';
import { gild } from './summon.js';
import { alloy } from './vessel.js';
import { capacity } from '../utils/board.js';
import { themes } from '../config/themes.js';
import { box, line, oval, label, finish, gradient } from '../../../utils/canvas.js';
import { drawLogo } from '../services/themeImages.js';

export const lanternMeterY = 58;
const gold = '#ffd77a';
const pearl = '#fff6c2';
const shadow = '#351509';

// 主题名、开局按钮两端共用同一对如意云头。
export function cloudTrim(ctx, distance, y, scaleX = 1) {
    for (const sign of [-1, 1]) {
        ctx.save();
        ctx.translate(center + sign * distance, y);
        ctx.scale(sign * scaleX, 1);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(5, 0, 7, -3);
        ctx.bezierCurveTo(11, -8, 17, -1, 11, -1);
        ctx.bezierCurveTo(15, -1, 21, -6, 23, -2);
        ctx.quadraticCurveTo(26, 2, 16, 2);
        ctx.lineTo(34, 2);
        finish(ctx, null, shadow, 2);
        finish(ctx, null, gold, 1.1);
        oval(ctx, 37.6, 2, 1.2, 1.2, pearl);
        ctx.restore();
    }
}

export function goldButton(ctx, x, y, radius) {
    const edge = gradient(ctx, y - radius, y + radius, pearl, '#fff2b1');
    edge.addColorStop(0.37, '#ee9138');
    edge.addColorStop(0.73, '#a64b11');
    const enamel = ctx.createRadialGradient(x - radius * 0.36, y - radius * 0.6, 1, x, y, radius);
    enamel.addColorStop(0, '#46605a');
    enamel.addColorStop(0.6, '#132d2f');
    enamel.addColorStop(1, '#07141c');
    oval(ctx, x, y + 2.4, radius + 1, radius + 1, '#13080ac9');
    oval(ctx, x, y, radius, radius, edge, '#7b320d', 1);
    oval(ctx, x, y, radius - 2.3, radius - 2.3, enamel, '#ffe3a1', 0.75);
    oval(ctx, x, y, radius - 4.5, radius - 4.5, null, '#e296415d', 0.8);
}

function header(ctx, state, logo) {
    drawLogo(ctx, logo, 57, 21, 100);
    if (!state.practice) {
        cloudTrim(ctx, 48, 19, 0.76);
        gild(ctx, themes.lantern.name, 20, 21, shadow);
    }
    goldButton(ctx, 366, 21, 16.5);
    if (state.practice) {
        for (const sign of [-1, 1]) line(ctx, [361, 21 - 5 * sign, 371, 21 + 5 * sign], gold, 2.6);
        return;
    }
    const shine = gradient(ctx, 13, 28, pearl, '#f7ac3d');
    for (const x of [360.2, 367.4]) box(ctx, x, 14.5, 4.2, 13, 1.6, shine, shadow, 0.4);
    const board = state.turn?.board || state.board;
    const count = board.tiles.length + board.tray.length;
    gild(ctx, '第' + (board.level + 1) + '关', 13, 14.5, shadow, 312);
    label(ctx, '剩 ' + count + ' 件', 312, 31, 12, pearl, 700);
}

function clock(ctx, { left }) {
    const seconds = Math.max(0, Math.ceil(left));
    const urgent = left !== null && seconds <= 10;
    ctx.save();
    ctx.translate(center, lanternMeterY);
    const fill = urgent ? '#9b1914' : '#0c1728ee';
    box(ctx, -48, -13, 96, 26, 13, fill, gold, 1.35);
    if (left === null) {
        gild(ctx, '清空灯盘', 0, 16, shadow, 0);
    } else {
        const min = String(Math.floor(seconds / 60)).padStart(2, '0');
        const sec = String(seconds % 60).padStart(2, '0');
        label(ctx, min + ':' + sec, 10, -0.1, 18.5, pearl, 800);
        oval(ctx, -28.5, 0, 8, 8, null, gold, 1.8);
        line(ctx, [-28.5, -4.7, -28.5, 0, -24.7, 2.1], pearl, 1.55);
    }
    ctx.restore();
}

function slots(ctx, y) {
    const first = trayPoint(0).x;
    const step = trayPoint(1).x - first;
    const width = step * capacity + 18;
    ctx.save();
    ctx.translate(center, y);
    const edge = alloy(ctx, width / 2, 'gold');
    box(ctx, -width / 2 - 1, -26, width + 2, 61, 15, '#15090dce');
    box(ctx, -width / 2, -30, width, 60, 14, '#63311a', edge, 2.4);
    box(ctx, 2 - width / 2, -28, width - 4, 56, 12, '#1e0d0b', '#ffcc72', 0.87);
    for (const sign of [-1, 1]) {
        ctx.save();
        ctx.scale(sign, 1);
        ctx.translate(width / 2 - 1, 0);
        ctx.beginPath();
        ctx.moveTo(0, -17);
        ctx.bezierCurveTo(13, -19, 16, -10, 14, -7);
        ctx.bezierCurveTo(27, 0, 14, 7, 14, 7);
        ctx.bezierCurveTo(16, 13, 10, 19, 0, 17);
        ctx.closePath();
        finish(ctx, '#733111', gold, 1.1);
        for (const dy of [-1, 1]) {
            ctx.save();
            ctx.scale(1, dy);
            ctx.beginPath();
            ctx.moveTo(2, -13);
            ctx.bezierCurveTo(17, -13, 13, -2, 6, -4);
            ctx.bezierCurveTo(3, -7, 7, -10, 8, -7);
            finish(ctx, null, gold, 1.4);
            ctx.restore();
        }
        oval(ctx, 14, 0, 3, 3, '#b31b0d', pearl, 0.95);
        ctx.restore();
    }
    const surface = gradient(ctx, -24, 24, '#0e0a0a', '#3e2a1c');
    surface.addColorStop(0.45, '#281d17');
    const bevel = gradient(ctx, -24, 24, '#ffe1a6', '#ee9336');
    bevel.addColorStop(0.6, '#895129');
    for (let i = 0; i < capacity; i++) {
        const left = first + step * (i - 0.5) - center + 1.4;
        box(ctx, left, -24, step - 2.8, 48, 9.3, surface, bevel, 1.3);
        box(ctx, left + 1.8, -22, step - 6.4, 44, 7.6, null, '#ffc26932', 0.87);
    }
    ctx.restore();
}

export function drawLanternHud(ctx, state, layout, logo, icons, names) {
    header(ctx, state, logo);
    clock(ctx, state);
    slots(ctx, layout.trayY);
    if (state.practice) return;
    for (const [i, name] of tools.entries()) {
        const y = layout.toolY;
        const x = toolX(i);
        const count = state.uses[name];
        goldButton(ctx, x, y, 24.4);
        ctx.save();
        ctx.translate(x, y);
        if (!count) ctx.globalAlpha *= 0.48;
        ctx.scale(0.87, 0.87);
        icons[i](ctx, gradient(ctx, -12, 13, pearl, '#ffb434'), shadow);
        ctx.restore();
        oval(ctx, x + 19, y - 17, 8.8, 8.8, count ? '#9e190f' : '#442f2c', gold, 1.1);
        label(ctx, count, x + 19, y - 17, 12, pearl, 900);
        gild(ctx, names[i], y + 35, 16.5, shadow, x);
    }
}
