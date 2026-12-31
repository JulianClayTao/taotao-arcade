import { tools, toolX, center, trayPoint } from './layout.js';
import { drawLanternHud } from './lanternHud.js';
import { capacity } from '../utils/board.js';
import { box, line, oval, label, finish, gradient } from '../../../utils/canvas.js';
import { themeStyles } from '../config/themeStyles.js';
import { drawLogo } from '../services/themeImages.js';

const ivory = '#fff1cd';
const names = ['撤回', '提示', '洗牌'];

// 先投下贴近桌面的阴影，再画侧壁与顶面的两道圆角高光。
function button(ctx, x, y, w, h, radius, style) {
    const left = x - w / 2;
    const top = y - h / 2;
    const bottom = top + h;
    ctx.save();
    ctx.shadowColor = '#612204a3';
    ctx.shadowBlur = 6;
    ctx.shadowOffsetY = 3.6;
    ctx.shadowOffsetX = 0.8;
    box(ctx, left, top + 0.8, w, h, radius, style.shadow);
    ctx.restore();
    box(ctx, left, top, w, h, radius, gradient(ctx, top, bottom, '#fffefa', style.trim));
    const fill = ctx.createLinearGradient(left + 3, top, left + w * 0.48, bottom);
    fill.addColorStop(0, style.paper);
    fill.addColorStop(0.38, style.shade);
    fill.addColorStop(1, style.shade);
    const edge = gradient(ctx, top, bottom, '#fffef8', style.shade);
    box(ctx, left + 0.85, top + 0.8, w - 1.7, h - 2.7, radius - 1.1, fill, edge, 1.15);
}

function raisedLabel(ctx, text, x, y, size, color) {
    ctx.save();
    ctx.shadowColor = color === ivory ? '#321a0db3' : '#fff9e2';
    ctx.shadowOffsetY = 1.3;
    ctx.shadowBlur = 0.7;
    label(ctx, text, x, y, size, color, 900);
    ctx.restore();
}

function header(ctx, board, logo, style, practice) {
    if (logo) drawLogo(ctx, logo, 10, 0, 94, 47);
    else {
        ctx.save();
        ctx.translate(55, 25);
        ctx.rotate(-0.075);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = '900 33px "Microsoft YaHei", "PingFang SC", sans-serif';
        ctx.lineWidth = 6;
        ctx.strokeStyle = '#053d38';
        ctx.strokeText('碰局', 0, 3);
        ctx.strokeStyle = '#fff5c3';
        ctx.strokeText('碰局', 0, -1);
        ctx.fillStyle = gradient(ctx, -17, 13, '#ffb30d', '#dd3d00');
        ctx.fillText('碰局', 0, -1);
        ctx.restore();
    }
    const remaining = board.tiles.length + board.tray.length;
    button(ctx, center, 20.5, 87, 28.5, 14.25, style);
    raisedLabel(ctx, '第 ' + (board.level + 1) + ' 关', center, 20, 18.2, style.ink);
    button(ctx, 301, 20.5, 74, 28.5, 14.25, style);
    raisedLabel(ctx, '剩 ' + remaining + ' 个', 301, 20.5, 13.6, style.ink);
    button(ctx, 366, 20, 30, 30, 15, style);
    if (practice) {
        for (const sign of [-1, 1])
            line(ctx, [361, 20 - 5 * sign, 371, 20 + 5 * sign], style.ink, 2.5);
        return;
    }
    for (const x of [360, 368]) {
        box(ctx, x, 12.9, 4.6, 14.3, 2.3, '#fff7dd');
        box(ctx, x, 12, 4.6, 14.3, 2.3, gradient(ctx, 12, 26, style.rim, style.ink));
    }
}

function clock(ctx, left, layout, style) {
    const cy = (layout.cy - layout.ry + 46) * 0.5;
    const timed = left !== null;
    const seconds = Math.ceil(left);
    const urgent = timed && seconds <= 10;
    ctx.save();
    ctx.translate(center, cy);
    const scale = Math.max(0.8, Math.min(1, (cy - 35) / 18));
    ctx.scale(scale, scale);
    ctx.save();
    ctx.shadowColor = '#703009ba';
    ctx.shadowBlur = 5;
    ctx.shadowOffsetY = 3;
    box(ctx, -55.5, -13, 111, 28.5, 14.25, '#723505');
    ctx.restore();
    box(ctx, -55.5, -14, 111, 28.5, 14.25, gradient(ctx, -14, 14, '#fffce5', '#e9a052'));
    const body = urgent
        ? gradient(ctx, -13, 13, '#d64922', '#8b1c0f')
        : gradient(ctx, -13, 13, style.rim, style.ink);
    box(ctx, -54.3, -12.8, 108.6, 26.1, 13, body, '#fff2d6', 0.8);
    box(ctx, -53, -11.8, 106, 23.6, 11.8, null, '#fff3d320', 1.3);
    if (timed) {
        const min = String(Math.floor(seconds / 60)).padStart(2, '0');
        const sec = String(seconds % 60).padStart(2, '0');
        raisedLabel(ctx, min + ':' + sec, 12.5, -0.5, 19.2, ivory);
        ctx.shadowColor = '#001f1f9e';
        ctx.shadowOffsetY = 1.2;
        ctx.shadowBlur = 1.6;
        line(ctx, [-33, -10, -33, -7], ivory, 3);
        line(ctx, [-35.4, -10.3, -30.6, -10.3], ivory, 2.6);
        oval(ctx, -33, 1.6, 8.6, 8.6, null, ivory, 2.3);
        line(ctx, [-33, -3.2, -33, 2], ivory, 1.9);
        oval(ctx, -33, 1.8, 1.8, 1.8, ivory);
    } else raisedLabel(ctx, style.goal, 0, 0, 16, ivory);
    ctx.restore();
}

function tray(ctx, layout, style) {
    const first = trayPoint(0).x;
    const step = trayPoint(1).x - first;
    const inset = Math.max(13, first - step / 2 - 21);
    const width = (center - inset) * 2;
    const h = Math.min(73, (layout.toolY - layout.trayY - 29) * 2);
    ctx.save();
    ctx.translate(0, layout.trayY - h / 2);
    ctx.save();
    ctx.shadowColor = '#662509bd';
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 5;
    ctx.shadowOffsetX = 1;
    box(ctx, inset, 1.8, width, h, 21, style.ink);
    ctx.restore();
    const enamel = ctx.createLinearGradient(0, 0, 0, h);
    enamel.addColorStop(0, style.shine);
    enamel.addColorStop(0.072, style.rim);
    enamel.addColorStop(0.92, style.ink);
    enamel.addColorStop(1, style.ink);
    box(ctx, inset, 0, width, h, 21, enamel, style.rim, 0.7);
    box(ctx, inset + 3.6, 3.8, width - 7.2, h - 7.1, 17.4, style.shadow);
    const surface = gradient(ctx, 4.7, h - 3, style.paper, style.shade);
    box(ctx, inset + 5, 5, width - 10, h - 10, 16, surface, '#fffdf1', 1.25);
    const slot = step - 3.5;
    const top = 10.8;
    const depth = h - top * 2;
    const fill = ctx.createLinearGradient(0, top, 0, top + depth);
    fill.addColorStop(0, style.shadow);
    fill.addColorStop(0.14, style.trim);
    fill.addColorStop(1, style.shade);
    const edge = gradient(ctx, top, top + depth, style.shade, '#ffffee');
    for (let i = 0; i < capacity; i++) {
        const x = trayPoint(i).x - slot / 2;
        box(ctx, x, top, slot, depth, 11.5, fill, edge, 1.5);
        const shade = ctx.createLinearGradient(x, 0, x + slot, 0);
        shade.addColorStop(0, '#8b410834');
        shade.addColorStop(0.19, '#93420300');
        shade.addColorStop(0.81, '#fff6ca00');
        shade.addColorStop(1, '#c27e2e27');
        box(ctx, x + 1, top + 1, slot - 2, depth - 2, 10.5, shade);
    }
    ctx.restore();
}

function undo(ctx, paint) {
    ctx.beginPath();
    ctx.moveTo(-6, -5);
    ctx.lineTo(5, -5);
    ctx.bezierCurveTo(17, -5, 17, 11, 5, 11);
    ctx.lineTo(0, 11);
    finish(ctx, null, '#003434', 6.4);
    finish(ctx, null, paint, 5.4);
    ctx.beginPath();
    ctx.moveTo(-15, -5);
    ctx.lineTo(-4, -13);
    ctx.lineTo(-4, 3);
    ctx.closePath();
    finish(ctx, paint, paint, 2);
}

function bulb(ctx) {
    for (let i = -2; i <= 2; i++) {
        ctx.save();
        ctx.translate(0, -3.5);
        ctx.rotate(i * 0.78);
        line(ctx, [0, -14, 0, -16.5], '#ec8200', 2.5);
        line(ctx, [0, -14.3, 0, -16.8], '#ffc81e', 1.5);
        ctx.restore();
    }
    ctx.beginPath();
    ctx.moveTo(-5, 9);
    ctx.bezierCurveTo(-5, 5, -10.6, 4.5, -10.6, -3.2);
    ctx.bezierCurveTo(-10.6, -17.4, 10.6, -17.4, 10.6, -3.2);
    ctx.bezierCurveTo(10.6, 4.5, 5, 5, 5, 9);
    ctx.closePath();
    const glass = ctx.createRadialGradient(-5, -8, 1, 0, 0, 13);
    glass.addColorStop(0, '#fff38e');
    glass.addColorStop(0.34, '#ffda13');
    glass.addColorStop(1, '#f89802');
    finish(ctx, glass, '#e78906', 1);
    oval(ctx, -5, -8, 1.1, 3.6, '#fffcca', null, 0, 0.73);
    box(ctx, -5.3, 10, 10.6, 3.2, 1.5, '#d56800');
    box(ctx, -3.6, 14, 7.2, 2.4, 1.2, '#e58604');
}

function shuffle(ctx, paint, outline = ivory) {
    for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(-13, 7 * side);
        ctx.bezierCurveTo(0, 8 * side, -3, -8 * side, 12, -7 * side);
        finish(ctx, null, outline, 6.4);
        finish(ctx, null, paint, 4.5);
        line(ctx, [8.5, -11 * side, 13, -7 * side, 8.5, -3 * side], paint, 4.3);
    }
}

const icons = [undo, bulb, shuffle];

function action(ctx, x, y, index, count, scale, style) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale((1 + scale) / 2, scale);
    button(ctx, 0, 0, 57, 44, 16, style);
    ctx.save();
    if (!count) ctx.globalAlpha = 0.42;
    ctx.shadowColor = '#aa560733';
    ctx.shadowBlur = 2;
    ctx.shadowOffsetY = 1.2;
    icons[index](ctx, gradient(ctx, -12, 14, style.rim, style.ink));
    ctx.restore();
    const badge = gradient(ctx, -27, -8, '#ff9a0a', '#f15600');
    ctx.save();
    ctx.shadowColor = '#974100b0';
    ctx.shadowOffsetY = 1.7;
    ctx.shadowBlur = 3;
    oval(ctx, 21, -18, 9.4, 9.4, count ? badge : '#987855', '#fff9d7', 1.6);
    ctx.restore();
    raisedLabel(ctx, count, 21, -18, 13.5, ivory);
    raisedLabel(ctx, names[index], 0, 34.5, 15, style.ink);
    ctx.restore();
}

export function drawFruitHud(ctx, state, layout, logo) {
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    if (state.theme === 'lantern') {
        drawLanternHud(ctx, state, layout, logo, icons, names);
        ctx.restore();
        return;
    }
    const board = state.turn?.board || state.board;
    const style = themeStyles[state.theme];
    header(ctx, board, logo, style, state.practice);
    clock(ctx, state.left, layout, style);
    if (state.freeze > 0) {
        const y = (layout.cy - layout.ry + 46) / 2;
        box(ctx, 140, y - 14, 110, 28, 14, '#072e61', '#a7ffff', 1.6);
        label(ctx, '❄ 停表 ' + Math.ceil(state.freeze) + ' 秒', 195, y, 15, '#c5ffff', 900);
    }
    tray(ctx, layout, style);
    if (state.practice) {
        ctx.restore();
        return;
    }
    const scale = Math.min(1, (layout.height - layout.toolY - 1) / 43);
    for (const [i, name] of tools.entries()) {
        action(ctx, toolX(i), layout.toolY, i, state.uses[name], scale, style);
    }
    ctx.restore();
}
