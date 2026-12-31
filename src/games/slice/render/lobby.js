import { gild } from './summon.js';
import { drawBook, drawProduce } from './fruitBook.js';
import { cloudTrim, goldButton } from './lanternHud.js';
import { themes } from '../config/themes.js';
import { recordDay } from '../utils/records.js';
import { box, line, oval, label, gradient } from '../../../utils/canvas.js';
import { themeStyles } from '../config/themeStyles.js';
import { drawLogo } from '../services/themeImages.js';

const tabs = ['book', 'rank', 'achieve'];
const captions = ['图鉴', '排行榜', '成就'];
const lanternBadges = [0, 7, 5];
const themeKeys = Object.keys(themes);
const switchY = 0.677;
const activeWidth = 114;

export function lobbyAt(x, y, h) {
    if (Math.hypot(x - 356, y - 34) < 28) return 'settings';
    const dx = Math.abs(x - 195);
    if (Math.abs(y - h * switchY) < 24 && dx > activeWidth / 2 && dx < 182)
        return x < 195 ? 'prev' : 'next';
    if (Math.abs(y - h * 0.767) < 33 && Math.abs(x - 195) < 142) return 'start';
    if (Math.abs(y - h * 0.841) < 16 && Math.abs(x - 195) < 103) return 'skills';
    for (let i = 0; i < 3; i++) {
        if (Math.abs(x - 195 - (i - 1) * 117) < 48 && Math.abs(y - h * 0.923) < 45) return tabs[i];
    }
    if (y > h * 0.215 && y < h * 0.635) return 'pop';
    return null;
}

export function nextTheme(theme, direction) {
    const index = themeKeys.indexOf(theme);
    return themeKeys[(index + direction + themeKeys.length) % themeKeys.length];
}

// 相邻主题直接显示名称，轻点与左右滑动使用同一套顺序。
function switcher(ctx, theme, y) {
    const { ink, rim, paper, shade } = themeStyles[theme];
    const lantern = theme === 'lantern';
    const sideInk = lantern ? '#ffdf9d' : ink;
    ctx.save();
    ctx.translate(195, y);
    ctx.shadowBlur = 7;
    ctx.shadowOffsetY = 3;
    ctx.shadowColor = '#331a0f77';
    const rail = lantern ? '#121c28f0' : gradient(ctx, -17, 17, paper, shade);
    box(ctx, -174, -17, 348, 34, 17, rail, lantern ? '#cd8b3e' : '#fffdf1', 1.5);
    ctx.shadowColor = 'transparent';
    for (const direction of [-1, 1]) {
        const x = 155 * direction;
        const title = themes[nextTheme(theme, direction)].name;
        line(ctx, [x, -5, x + 5 * direction, 0, x, 5], lantern ? sideInk : rim, 2.8);
        label(ctx, title, 104 * direction, 0.3, 16, sideInk, 800);
    }
    const fill = gradient(ctx, -21, 21, rim, ink);
    box(ctx, -activeWidth / 2, -21, activeWidth, 42, 21, fill, '#fff0b8', 2);
    box(ctx, -54, -18, 108, 36, 18, null, '#ffffff40');
    if (lantern) gild(ctx, themes[theme].name, 0, 21, ink, 0);
    else label(ctx, themes[theme].name, 0, 0, 20, '#fffde8', 900);
    ctx.restore();
}

function button(ctx, y, pulse, style, lantern) {
    ctx.save();
    ctx.translate(195, y);
    ctx.scale(1 + pulse * 0.008, 1 + pulse * 0.013);
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 7;
    ctx.shadowColor = '#8336029e';
    box(ctx, -133, -27, 266, 57, 27, style.shadow);
    ctx.shadowColor = 'transparent';
    const fill = gradient(ctx, -29, 26, style.raised, style.base);
    box(ctx, -133, -29, 266, 55, 27, fill, '#fff4c2', 3.2);
    box(ctx, -129, -25, 258, 47, 23, null, '#fff2b089', 1);
    box(ctx, -123, -25, 246, 21, 12, gradient(ctx, -25, -4, '#fff8cd6a', '#fff8cd00'));
    line(ctx, [-98, -25, -39, -25], '#fff9a8', 1.4);
    ctx.shadowColor = style.shadow;
    ctx.shadowOffsetY = 2;
    ctx.shadowBlur = 2;
    if (lantern) {
        gild(ctx, '开始挑战', 0, 31, style.shadow, 0);
        ctx.translate(-195, -1);
        cloudTrim(ctx, 69, 0);
    } else label(ctx, '开始挑战', 0, 0, 30, '#fffdeb', 900);
    ctx.restore();
}

function settings(ctx, { ink, paper, shade }, lantern) {
    ctx.save();
    ctx.translate(356, 34);
    ctx.shadowColor = '#914a217d';
    ctx.shadowOffsetY = 2;
    ctx.shadowBlur = 4;
    if (lantern) goldButton(ctx, 0, 0, 21);
    else oval(ctx, 0, 0, 21, 21, gradient(ctx, -20, 20, paper, shade), '#fffeed', 1.6);
    ctx.shadowColor = 'transparent';
    const gear = lantern ? '#ffe093' : ink;
    for (let i = 0; i < 8; i++) {
        ctx.rotate(Math.PI / 4);
        box(ctx, -2.5, -12.5, 5, 7, 1.4, gear);
    }
    oval(ctx, 0, 0, 10, 10, gear);
    oval(ctx, 0, 0, 4.3, 4.3, lantern ? '#142228' : shade);
    ctx.restore();
}

export function drawLobby(ctx, state, layout, art, time, alpha = 1) {
    const h = layout.height;
    const lantern = state.theme === 'lantern';
    const style = themeStyles[state.theme];
    const { ink, paper, rim } = style;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    settings(ctx, style, lantern);
    if (lantern) goldButton(ctx, 32, 33, 21);
    else oval(ctx, 32, 33, 19, 19, rim, '#fffcdd', 2);
    drawProduce(ctx, art.produce, themes[state.theme].samples[1], 32, 33, 30);
    ctx.shadowColor = lantern ? '#210b0a' : paper;
    ctx.shadowBlur = 5;
    label(ctx, '云游客', lantern ? 79 : 85, 34, lantern ? 14 : 16, lantern ? '#ffe4ad' : ink, 850);
    const w = lantern ? Math.min(168, h * 0.24) : Math.min(205, h * 0.27);
    drawLogo(ctx, art.logo, 195 - w / 2, h * 0.029, w, w * 0.527);
    const date = new Date();
    const dateTitle = '今日挑战  ·  ' + (date.getMonth() + 1) + '月' + date.getDate() + '日';
    const progress = state.stats.day === recordDay(date) ? state.stats.todayBest : 0;
    const title = progress ? '今日最佳进度  ·  ' + progress + '%' : dateTitle;
    if (lantern) {
        cloudTrim(ctx, 79, h * 0.18);
        gild(ctx, title, h * 0.18, 15, '#160d1a');
    } else label(ctx, title, 195, h * 0.19, 16.5, ink, 900);
    switcher(ctx, state.theme, h * switchY);
    button(ctx, h * 0.767, Math.sin(time * 2.35), style, lantern);
    box(ctx, 102, h * 0.841 - 13, 186, 26, 13, ink + 'ed', '#ffeba7', 1.3);
    label(ctx, '组合技图谱  ·  亲手试招  ›', 195, h * 0.841, 14, '#fff3bd', 900);
    for (let i = 0; i < 3; i++) {
        const x = 195 + (i - 1) * 117;
        if (lantern) {
            const y = h * 0.914;
            goldButton(ctx, x, y, 22.3);
            drawProduce(ctx, art.produce, lanternBadges[i], x, y, 35);
            gild(ctx, captions[i], y + 35, 16, '#190d15', x);
            continue;
        }
        const s = 54;
        ctx.save();
        ctx.shadowColor = 'transparent';
        ctx.drawImage(
            art.brand,
            418 * i,
            766,
            418,
            448,
            x - s / 2,
            h * 0.914 - s * 0.54,
            s,
            s * 1.07
        );
        // 原图鉴封面自带橙子，其他主题在相同位置嵌入各自的徽章。
        if (i === 0 && state.theme !== 'orchard') {
            const badgeX = x + 7;
            const badgeY = h * 0.914 - 3;
            oval(ctx, badgeX, badgeY, 12, 12, paper, '#ffda69', 1.4);
            drawProduce(ctx, art.produce, themes[state.theme].samples[1], badgeX, badgeY, 23);
        }
        ctx.restore();
        label(ctx, captions[i], x, h * 0.914 + 35, 15, ink, 900);
    }
    ctx.restore();
    if (state.panel) drawBook(ctx, state, layout, art);
}
