import { gild } from './summon.js';
import { drawAgeNotice } from './ageNotice.js';
import { drawBook, drawProduce } from './fruitBook.js';
import { miniature } from './miniature.js';
import { titleAt, drawYearHint, drawYearTitle } from './yearTitle.js';
import { cloudTrim, goldButton } from './lanternHud.js';
import { glint } from './motifBurst.js';
import { themes } from '../config/themes.js';
import { yearTitle, yearThemes as themeKeys } from '../utils/newYear.js';
import { recordDay } from '../utils/records.js';
import { box, line, oval, label, gradient } from '../../../utils/canvas.js';
import { themeStyles } from '../config/themeStyles.js';
import { drawLogo } from '../services/themeImages.js';

const names = ['果园', '玉境', '工坊', '灯火', '森林'];
const tabs = ['book', 'skills', 'stats', 'achieve'];
const captions = ['图鉴', '组合技', '个人战绩', '成就'];
const headerY = 34;
const settingsX = 358;
const stageX = (i) => 195 + (i - 2) * 74;
const tabX = (i) => 195 + (i - 1.5) * 88;

function rows(h) {
    return {
        arrows: h * 0.382,
        title: h * 0.547,
        shelf: h * 0.657,
        start: h * 0.797,
        footer: h * 0.908
    };
}

// 微信原生按钮按屏幕逻辑像素定位，不能再乘画布像素比。
export function clubButtonStyle({ left, top, scale, theme }) {
    const { ink, paper, trim } = themeStyles[theme];
    const lantern = theme === 'lantern';
    const height = Math.round(32 * scale);
    return {
        left: Math.round(left + 108 * scale),
        top: Math.round(top + headerY * scale - height / 2),
        width: Math.round(64 * scale),
        height,
        lineHeight: height,
        borderRadius: height / 2,
        borderWidth: 1,
        borderColor: lantern ? trim : '#fffeed',
        backgroundColor: lantern ? ink : paper,
        color: lantern ? '#ffe29d' : ink,
        fontSize: Math.round(15 * scale),
        textAlign: 'center'
    };
}

export function lobbyAt(x, y, h, parkedTheme) {
    // 齿轮保持小巧，手指可点击的范围比图标多留一圈。
    if (Math.hypot(x - settingsX, y - headerY) <= 25) return 'settings';
    const title = titleAt(x, y, h);
    if (title) return title;
    const { arrows, shelf, start, footer } = rows(h);
    if (!parkedTheme && Math.abs(y - arrows) < 26) {
        if (Math.abs(x - 25) < 23) return 'prev';
        if (Math.abs(x - 365) < 23) return 'next';
    }
    if (y >= shelf - 0.058 * h && y < shelf + 0.07 * h) {
        if (parkedTheme && Math.abs(x - 195) < 162) return 'restore';
        if (!parkedTheme) {
            for (let i = 0; i < themeKeys.length; i++) {
                if (Math.abs(x - stageX(i)) < 37) return themeKeys[i];
            }
        }
    }
    if (Math.abs(y - start) < 35 && Math.abs(x - 195) < 142) return 'start';
    if (y > footer - 30 && y < footer + 44) {
        for (let i = 0; i < tabs.length; i++) {
            if (Math.abs(x - tabX(i)) < 44) return tabs[i];
        }
    }
    if (y > h * 0.205 && y < h * 0.597) return 'pop';
    return null;
}

export function nextTheme(theme, direction) {
    const index = themeKeys.indexOf(theme);
    return themeKeys[(index + direction + themeKeys.length) % themeKeys.length];
}

export function themeDirection(from, to) {
    const distance = themeKeys.indexOf(to) - themeKeys.indexOf(from);
    if (Math.abs(distance) === themeKeys.length - 1) return -Math.sign(distance);
    return Math.sign(distance);
}

function arrow(ctx, x, y, sign, style, lantern, pressed) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(sign, 1);
    if (pressed) ctx.scale(0.9, 0.9);
    ctx.shadowColor = '#33190469';
    ctx.shadowBlur = 4;
    ctx.shadowOffsetY = 2;
    if (lantern) goldButton(ctx, 0, 0, 16);
    else oval(ctx, 0, 0, 16, 16, gradient(ctx, -16, 16, style.paper, style.shade), '#fffbe4', 1.4);
    ctx.shadowColor = 'transparent';
    line(ctx, [-2, -6, 3.5, 0, -2, 6], lantern ? '#ffdd90' : style.ink, 3.8);
    ctx.restore();
}

function switcher(ctx, state, art, h, time, press, arrival) {
    const { theme, parkedTheme, stats } = state;
    const { arrows, title, shelf } = rows(h);
    const style = themeStyles[theme];
    const lantern = theme === 'lantern';
    const text = lantern ? '#fff0bd' : style.ink;
    const record = stats.collections[theme];
    const best = record.wins ? 100 : (record.peak ?? 0);
    ctx.save();
    ctx.shadowColor = lantern ? '#240c11' : style.paper;
    ctx.shadowBlur = 5;
    if (lantern) gild(ctx, themes[theme].name, title, 26, '#32100b');
    else label(ctx, themes[theme].name, 195, title, 26, text, 900);
    label(ctx, '最佳进度 ' + best + '%', 195, title + 0.035 * h, 14, text, 800);
    ctx.restore();
    if (parkedTheme) {
        box(ctx, 33, shelf - 22, 324, 44, 22, style.paper, style.trim, 1.5);
        label(ctx, '继续' + themes[parkedTheme].name + ' · 第二关', 195, shelf, 17, style.ink, 800);
        line(ctx, [331, shelf - 5, 336, shelf, 331, shelf + 5], style.rim, 2.8);
        return;
    }
    arrow(ctx, 25, arrows, -1, style, lantern, press === 'prev');
    arrow(ctx, 365, arrows, 1, style, lantern, press === 'next');
    const caption = shelf + 0.058 * h;
    const scale = Math.min(1, h / 754);
    const pulse = Math.sin(time * 2.6);
    for (const [i, key] of themeKeys.entries()) {
        const x = stageX(i);
        const active = key === theme;
        const down = key === press;
        const lift = active ? 1.5 + pulse * 1.4 + arrival * 5 : 0;
        const size = (active ? 84 : 73) * scale * (down ? 0.9 : 1);
        const base = shelf + 30 * scale;
        ctx.save();
        ctx.shadowColor = '#32160888';
        ctx.shadowBlur = 7;
        oval(ctx, x, base, 26 * scale, 4, '#1e140e58');
        if (active) {
            ctx.shadowColor = '#ffad02';
            ctx.shadowBlur = 10 + 2 * pulse;
            oval(ctx, x, base - 2, 33 * scale, 6, '#ffbf32cb', '#fff6a6', 1.8);
            box(
                ctx,
                x - 26,
                caption - 10.5,
                52,
                21,
                10.5,
                gradient(ctx, caption - 10, caption + 10, style.rim, style.ink),
                '#ffe79a',
                1.3
            );
        }
        ctx.shadowColor = 'transparent';
        miniature(ctx, art.brand, i, x, base - size * 0.43 - lift, size);
        if (active) {
            const shine = Math.max(0, Math.cos(time * 3.6)) ** 5 * 4 + arrival * 6;
            if (shine > 0.1) {
                ctx.shadowColor = '#ffd345';
                ctx.shadowBlur = 5;
                glint(
                    ctx,
                    x + size * 0.27,
                    base - size * 0.64 - lift,
                    shine,
                    shine * 1.35,
                    '#fffce3'
                );
            }
        }
        ctx.shadowBlur = 4;
        ctx.shadowColor = lantern || active ? '#210c09' : style.paper;
        label(ctx, names[i], x, caption, 15.2, active ? '#fffce4' : text, 900);
        ctx.restore();
    }
}

function toolbar(ctx, state, art, h, press) {
    const style = themeStyles[state.theme];
    const lantern = state.theme === 'lantern';
    const text = lantern ? '#ffedb6' : style.ink;
    const { footer } = rows(h);
    const size = Math.min(47, h * 0.064);
    for (const [i, id] of tabs.entries()) {
        const x = tabX(i);
        ctx.save();
        ctx.shadowColor = '#40210658';
        ctx.shadowOffsetY = 2;
        ctx.shadowBlur = 3;
        miniature(ctx, art.brand, i + 5, x, footer, size * (id === press ? 0.88 : 1));
        if (i === 0 && state.theme !== 'orchard') {
            oval(ctx, x + 6, footer - 2, 9, 9, style.paper, style.trim, 1);
            drawProduce(ctx, art.produce, themes[state.theme].samples[1], x + 6, footer - 2, 18);
        }
        ctx.shadowColor = lantern ? '#120814' : style.paper;
        ctx.shadowOffsetY = 0;
        label(ctx, captions[i], x, footer + h * 0.043, 15, text, 800);
        ctx.restore();
    }
}

function button(ctx, y, pulse, style, lantern, title, compact = false) {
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
        gild(ctx, title, 0, compact ? 26 : 31, style.shadow, 0);
        ctx.translate(-195, -1);
        cloudTrim(ctx, 69, 0);
    } else label(ctx, title, 0, 0, compact ? 26 : 30, '#fffdeb', 900);
    ctx.restore();
}

function settings(ctx, style, lantern, pressed) {
    const color = lantern ? '#ffebbb' : style.ink;
    ctx.save();
    ctx.translate(settingsX, headerY);
    if (pressed) {
        ctx.rotate(Math.PI / 12);
        ctx.scale(0.9, 0.9);
    }
    // 透出场景底色，齿轮中心留空，浅色天空和深色灯市上都可辨认。
    const fill = lantern ? '#30162080' : style.paper + '8c';
    oval(ctx, 0, 0, 16, 16, fill, '#fffde980', 1);
    ctx.globalAlpha *= 0.82;
    for (let i = 0; i < 8; i++) {
        ctx.rotate(Math.PI / 4);
        box(ctx, -1.9, -10.2, 3.8, 4, 1, color);
    }
    oval(ctx, 0, 0, 5.6, 5.6, null, color, 4.6);
    ctx.restore();
}

export function drawWelcome(ctx, layout, art, time, details) {
    const style = themeStyles[art.theme];
    const h = layout.height;
    drawLogo(ctx, art.logo, 195, h * 0.096, 304);
    drawAgeNotice(ctx, layout, art.rating, style, details);
    const text = details ? '返回' : '进入游戏';
    button(ctx, h - 48, Math.sin(time * 2.35), style, layout.lantern, text, true);
}

export function drawLobby(ctx, state, layout, art, time, alpha = 1, press, arrival = 0) {
    const h = layout.height;
    const lantern = state.theme === 'lantern';
    const style = themeStyles[state.theme];
    const { ink, paper, rim } = style;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    settings(ctx, style, lantern, press === 'settings');
    if (lantern) goldButton(ctx, 32, headerY, 21);
    else oval(ctx, 32, headerY, 19, 19, rim, '#fffcdd', 2);
    drawProduce(ctx, art.produce, themes[state.theme].samples[1], 32, headerY, 30);
    ctx.shadowColor = lantern ? '#210b0a' : paper;
    ctx.shadowBlur = 5;
    const titleTag = yearTitle(state.year);
    const gold = state.year?.badges.length === themeKeys.length;
    if (gold) {
        ctx.save();
        ctx.shadowColor = '#ff9400';
        ctx.shadowBlur = 7;
        oval(ctx, 32, headerY, 21, 21, null, '#b76016', 4);
        oval(ctx, 32, headerY, 21, 21, null, '#ffe189', 2);
        glint(ctx, 47, headerY - 14, 4, 7, '#fff5c2');
        ctx.restore();
    }
    if (titleTag) {
        ctx.save();
        ctx.shadowBlur = 0;
        box(ctx, 50, headerY - 10, 57, 20, 8, '#431c28ed', '#ffdd84', 1);
        label(ctx, titleTag, 78.5, headerY, 10.5, '#ffedb2', 900);
        ctx.restore();
    } else label(ctx, '云游客', 79, headerY, 14, lantern ? '#ffe4ad' : ink, 800);
    drawYearTitle(ctx, art.logo, h, time, state.knock);
    if (!drawYearHint(ctx, state, h, time)) {
        const dateY = h * 0.185;
        const date = new Date();
        const dateTitle = '今日挑战  ·  ' + (date.getMonth() + 1) + '月' + date.getDate() + '日';
        const progress = state.stats.day === recordDay(date) ? state.stats.todayBest : 0;
        const title = progress ? '今日最佳进度  ·  ' + progress + '%' : dateTitle;
        if (lantern) {
            cloudTrim(ctx, 79, dateY);
            gild(ctx, title, dateY, 15, '#160d1a');
        } else label(ctx, title, 195, dateY, 16.5, ink, 900);
    }
    ctx.shadowColor = 'transparent';
    switcher(ctx, state, art, h, time, press, arrival);
    const start = state.parkedTheme ? '果园临时挑战' : '开始挑战';
    const pulse = press === 'start' ? -3 : Math.sin(time * 2.35);
    button(ctx, rows(h).start, pulse, style, lantern, start);
    toolbar(ctx, state, art, h, press);
    ctx.restore();
    if (state.panel) drawBook(ctx, state, layout, art);
}
