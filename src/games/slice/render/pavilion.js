import { toolX, center } from './layout.js';
import { drawStage, drawAtmosphere } from './themeScene.js';
import { line, oval, finish, gradient } from '../../../utils/canvas.js';

const turn = Math.PI * 2;

function chain(ctx, x, y, endX, endY, width = 1) {
    const dx = endX - x;
    const dy = endY - y;
    const length = Math.hypot(dx, dy);
    const count = Math.max(1, Math.round(length / (7 * width)));
    const step = length / count;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-Math.atan2(dx, dy));
    ctx.scale(width, 1);
    line(ctx, [0, 0, 0, length], '#573113', 2);
    const gold = ctx.createLinearGradient(-2, 0, 2, 0);
    gold.addColorStop(0, '#ffcd6e');
    gold.addColorStop(0.32, '#fff2c5');
    gold.addColorStop(0.7, '#a85e14');
    gold.addColorStop(1, '#fbbc36');
    for (let i = 0; i < count; i++) {
        const cy = (i + 0.5) * step;
        const rx = i % 2 ? 1 : 2.1;
        oval(ctx, 0, cy, rx, step * 0.69, null, '#62301f', 2.1);
        oval(ctx, 0, cy - 0.2, rx, step * 0.69, null, gold, 1.38);
    }
    ctx.restore();
}

function metal(ctx, reverse = false) {
    const k = reverse ? -1 : 1;
    const reflection = ctx.createLinearGradient(-182 * k, -63, 183 * k, 59);
    const stops = [
        '#fee69d',
        '#b46821',
        '#ffe9a7',
        '#fffcd9',
        '#e7a04c',
        '#914916',
        '#e3a34b',
        '#fff3b1',
        '#ffdb80',
        '#9c5326',
        '#ffe197',
        '#b57031',
        '#fff4bd'
    ];
    stops.forEach((color, i) => reflection.addColorStop(i / (stops.length - 1), color));
    return reflection;
}

// 卷草纹沿盘沿展开，底层暗金压边，表层只提亮朝光的一侧。
function scrollwork(ctx) {
    ctx.beginPath();
    for (let i = 0; i < 32; i++) {
        ctx.rotate(turn / 32);
        ctx.moveTo(-17, -180);
        ctx.bezierCurveTo(-8, -176, -5, -185, 2, -185);
        ctx.bezierCurveTo(13, -185, 11, -176, 5, -178);
        ctx.bezierCurveTo(1, -179, 4, -183, 6, -181);
        ctx.moveTo(17, -180);
        ctx.quadraticCurveTo(13, -183, 10, -182);
        ctx.moveTo(-7, -178);
        ctx.quadraticCurveTo(-3, -182, 0, -181);
    }
    finish(ctx, null, '#451f11', 2.4);
    finish(ctx, null, '#d89a49', 1.52);
    finish(ctx, null, '#ffefad', 0.54);
}

function jewel(ctx, x, y, scale) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    const highlight = gradient(ctx, -10, 10, '#fff7c4', '#ae5c16');
    ctx.beginPath();
    ctx.moveTo(0, -12);
    for (let i = 0; i < 4; i++) {
        ctx.bezierCurveTo(5, -12, 5, -7, 7, -7);
        ctx.bezierCurveTo(7, -5, 12, -5, 12, 0);
        ctx.rotate(Math.PI / 2);
    }
    finish(ctx, highlight, '#613409', 1.3);
    oval(ctx, 0, 0, 8, 8, '#6c3611', '#ffed98', 0.85);
    const jade = ctx.createRadialGradient(-2, -3, 0, -0.8, -0.7, 7);
    jade.addColorStop(0, '#ecfff0');
    jade.addColorStop(0.18, '#78edc9');
    jade.addColorStop(0.56, '#087368');
    jade.addColorStop(0.8, '#003c38');
    jade.addColorStop(1, '#65c6a4');
    oval(ctx, 0, 0, 6, 6, jade, highlight, 1);
    ctx.restore();
}

function engraving(ctx) {
    for (const r of [54, 59, 136, 161, 165]) oval(ctx, 0, 0, r, r, null, '#83cea633', 0.93);
    ctx.beginPath();
    for (let i = 0; i < 16; i++) {
        ctx.rotate(turn / 16);
        ctx.moveTo(0, -61);
        ctx.bezierCurveTo(-16, -88, -16, -97, 0, -130);
        ctx.bezierCurveTo(16, -97, 16, -88, 0, -61);
        ctx.moveTo(0, -139);
        ctx.bezierCurveTo(-20, -150, -16, -153, -30, -156);
        ctx.moveTo(0, -139);
        ctx.bezierCurveTo(20, -150, 16, -153, 30, -156);
        ctx.moveTo(0, -143);
        ctx.quadraticCurveTo(-12, -154, 0, -158);
        ctx.quadraticCurveTo(12, -154, 0, -143);
        ctx.moveTo(0, -9);
        ctx.quadraticCurveTo(18, -21, 0, -50);
        ctx.quadraticCurveTo(-19, -21, 0, -9);
    }
    finish(ctx, null, '#052c2c90', 2.5);
    finish(ctx, null, '#8de7c72b', 1);
    oval(ctx, 0, 0, 9, 9, null, '#95deb648', 1.4);
}

function disk(ctx, jade, layout) {
    const { ry, cy } = layout;
    for (const side of [-1, 1]) {
        chain(ctx, center + side * 120, 54, center + side * 120, cy - 0.73 * ry, 1.33);
    }
    ctx.save();
    ctx.translate(center, cy);
    ctx.scale(1, ry / 192);
    ctx.lineCap = 'round';
    const gold = metal(ctx);
    const bevel = metal(ctx, true);
    const depth = (10 * 192) / ry;
    oval(ctx, 0, depth + 4, 192, 193, '#07111b45');
    oval(ctx, 0, depth, 192, 192, '#814621', '#45200f', 1.8);
    oval(ctx, 0, depth - 1, 192, 192, bevel);
    oval(ctx, 0, depth - 3, 192, 192, '#073b32', '#78441a', 1);
    oval(ctx, 0, 2, 192, 192, gold, '#452616', 1);
    oval(ctx, 0, 0, 192, 192, gold, '#fff0b2', 0.9);
    oval(ctx, 0, 0, 189, 189, bevel, '#874518', 1.3);
    oval(ctx, 0, 0, 187, 187, gradient(ctx, -187, 187, '#13615b', '#042628'), '#fff5b8', 0.8);
    scrollwork(ctx);
    oval(ctx, 0, 0, 175, 175, bevel, '#5f351e', 1.6);
    oval(ctx, 0, 0, 174, 174, gold, '#ffe5a4', 0.85);
    oval(ctx, 0, 0, 171, 171, '#032b2b', '#602e11', 1.5);

    // 保留玉槽中的天然石纹，向底部补一层天光，内壁上方压暗。
    ctx.save();
    ctx.clip();
    ctx.drawImage(jade, 605, 1348, 97, 110, -172, -172, 344, 344);
    const glaze = ctx.createRadialGradient(-21, 30, 0, 0, 0, 172);
    glaze.addColorStop(0, '#20776ad4');
    glaze.addColorStop(0.78, '#0a5449ba');
    glaze.addColorStop(0.94, '#043831d6');
    glaze.addColorStop(1, '#001516fa');
    ctx.fillStyle = glaze;
    ctx.fillRect(-172, -172, 344, 344);
    engraving(ctx);
    ctx.restore();

    for (let i = 0; i < 8; i++) {
        if (i !== 1 && i !== 7) jewel(ctx, 0, -181, i % 2 ? 0.63 : 1);
        ctx.rotate(turn / 8);
    }
    for (const side of [-1, 1]) {
        const x = side * 120;
        oval(ctx, x, -145, 8, 14, '#452b1f', gold, 3.7);
        oval(ctx, x, -145, 10, 16, null, '#ffffbf', 0.8);
        chain(ctx, x, -164, x, -150, 1.25);
        jewel(ctx, x, -135.5, 0.94);
    }
    ctx.restore();
}

function header(ctx, jade, level) {
    ctx.save();
    ctx.scale(390 / 941, 390 / 941);
    // 沿梁下缘裁出两端和吊链套环，避开原图中间的另外两根链。
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(941, 0);
    ctx.lineTo(941, 107);
    ctx.lineTo(919, 107);
    ctx.quadraticCurveTo(918, 151, 892, 143);
    ctx.lineTo(781, 138);
    ctx.lineTo(778, 148);
    ctx.lineTo(730, 148);
    ctx.lineTo(735, 138);
    ctx.lineTo(212, 138);
    ctx.lineTo(214, 148);
    ctx.lineTo(159, 148);
    ctx.lineTo(155, 138);
    ctx.lineTo(43, 145);
    ctx.quadraticCurveTo(17, 144, 20, 108);
    ctx.lineTo(0, 108);
    ctx.closePath();
    ctx.clip();
    ctx.drawImage(jade, 0, 0, 941, 148, 0, 0, 941, 148);
    const g = ctx.createLinearGradient(367, 0, 574, 0);
    g.addColorStop(0, '#101e3000');
    g.addColorStop(0.16, '#111d2c');
    g.addColorStop(0.84, '#0c1e2d');
    g.addColorStop(1, '#0c1e2d00');
    ctx.fillStyle = g;
    ctx.fillRect(367, 0, 207, 74);
    ctx.font = 'bold 38px KaiTi, STKaiti, "Songti SC", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = gradient(ctx, 12, 58, '#fffbe7', '#ffd995');
    ctx.fillText('第 ' + (level + 1) + ' 关', 470.5, 43);
    ctx.restore();
}

function tray(ctx, jade, layout) {
    ctx.save();
    ctx.translate(center, layout.trayY);
    oval(ctx, 0, 22, 167, 15, '#10212153');
    // 图集仅有三个完整空格，重复中间格并单独裁切两端云纹。
    for (let i = -3; i <= 3; i++) {
        ctx.drawImage(jade, 594, 1322, 124, 176, i * 45 - 22.8, -33, 45.6, 66);
    }
    ctx.drawImage(jade, 85, 1322, 755, 11, -158, -33, 316, 4.1);
    ctx.drawImage(jade, 85, 1486, 755, 12, -158, 28.5, 316, 4.5);
    for (const side of [-1, 1]) {
        ctx.save();
        ctx.scale(side, 1);
        ctx.beginPath();
        ctx.moveTo(157, -33);
        ctx.quadraticCurveTo(173, -33, 175.5, -23);
        ctx.bezierCurveTo(191, -19, 191, 10, 177, 16);
        ctx.quadraticCurveTo(174, 33, 157, 33);
        ctx.closePath();
        ctx.clip();
        ctx.drawImage(jade, 841, 1322, 84, 176, 157, -33, 31, 66);
        ctx.restore();
    }
    ctx.restore();
}

function buttons(ctx, jade, layout) {
    ctx.save();
    for (const [i, cx] of [249, 469, 688].entries()) {
        const x = toolX(i);
        const y = layout.toolY;
        ctx.save();
        oval(ctx, x, y + 2, 24, 24, '#06141bb0', '#885829', 1);
        oval(ctx, x, y, 24, 24, null);
        ctx.clip();
        ctx.drawImage(jade, cx - 58, 1529, 116, 116, x - 24, y - 24, 48, 48);
        ctx.restore();
    }
    ctx.restore();
}

// 静态层只绑定布局和关卡，牌堆与撤回操作不会触发玉盘重绘。
export function createPavilion(createCanvas, art, theme = 'jade') {
    let layer;
    let lastLayout;
    let lastLevel;

    function paint(ctx, level, layout) {
        if (theme === 'jade') {
            disk(ctx, art.jade, layout);
            header(ctx, art.jade, level);
            tray(ctx, art.jade, layout);
        } else drawStage(ctx, level, layout, theme);
        buttons(ctx, art.jade, layout);
    }

    return function draw(ctx, board, layout, time) {
        const h = layout.height;
        if (theme === 'jade') {
            const drift = Math.sin(time * 0.075) * 6;
            ctx.drawImage(art.clouds, -7 + drift, -6 + Math.cos(time * 0.095) * 4, 404, h + 12);
            ctx.save();
            for (let i = 0; i < 38; i++) {
                const y = h - ((time * (6 + (i % 6)) + i * 57) % h);
                const x = ((i * 103) % 390) + Math.sin(i + time * 0.72) * 12;
                ctx.globalAlpha = 0.45 + 0.32 * Math.cos(time * 1.56 + i);
                oval(ctx, x, y, 0.5 + (i % 3) * 0.27, 0.5 + (i % 3) * 0.27, '#fff6af');
            }
            ctx.restore();
        }
        if (layout !== lastLayout || board.level !== lastLevel) {
            if (!layer) layer = createCanvas?.(780, Math.ceil(h * 2));
            if (layer) {
                layer.height = Math.ceil(h * 2);
                const local = layer.getContext('2d');
                local.setTransform(2, 0, 0, 2, 0, 0);
                paint(local, board.level, layout);
            }
            lastLayout = layout;
            lastLevel = board.level;
        }
        if (layer) ctx.drawImage(layer, 0, 0, 390, h);
        else paint(ctx, board.level, layout);
        if (theme !== 'jade') drawAtmosphere(ctx, layout, theme, time);
    };
}
