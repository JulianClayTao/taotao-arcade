import { gild } from './summon.js';
import { smooth } from './jadeCast.js';
import { miniature } from './miniature.js';
import { starY, drawLastStar } from './friendShow.js';
import { glint } from './motifBurst.js';
import { themes } from '../config/themes.js';
import { yearTitle, yearThemes, letterReady, starAppears } from '../utils/newYear.js';
import { box, line, oval, label, gradient } from '../../../utils/canvas.js';
import { drawLogo, createImageLayer } from '../services/themeImages.js';

const wishes = {
    orchard: ['金橘报喜', '愿你的每一份用心，都有甜甜的收获'],
    jade: ['金龙衔瑞', '愿你乘风破浪，去见更辽阔的山海'],
    workshop: ['时来运转', '愿新一年的每一刻，都转向好事'],
    lantern: ['花火满城', '愿万家灯火里，总有一盏为你而亮'],
    meadow: ['萌爪贺岁', '愿你有人惦记，有毛茸茸的拥抱'],
    midnight: ['五境同辉', '新年快乐，愿你所盼的都如期而至']
};
const paper = '#fff2c9';
const gold = '#ffda7f';
const plum = '#4d1726';
const sealX = (i) => 195 + (i - 2) * 65;

function number(ctx, value, x, y, size) {
    ctx.save();
    ctx.translate(x, y);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '900 ' + size + 'px Georgia, "Times New Roman", serif';
    ctx.lineJoin = 'round';
    ctx.shadowColor = '#ff6000';
    ctx.shadowBlur = 22;
    ctx.strokeStyle = '#341326';
    ctx.lineWidth = 6;
    ctx.strokeText(value, 0, 3);
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#ac4916';
    ctx.fillText(value, 0, 3);
    ctx.strokeStyle = '#fff2a2';
    ctx.lineWidth = 1.7;
    ctx.strokeText(value, 0, 0);
    const foil = gradient(ctx, -size * 0.38, size * 0.31, '#ffc34f', '#ffb826');
    foil.addColorStop(0.27, '#fff9d7');
    foil.addColorStop(0.53, '#ffe386');
    foil.addColorStop(0.55, '#f59816');
    foil.addColorStop(0.9, '#fff3ae');
    ctx.fillStyle = foil;
    ctx.fillText(value, 0, 0);
    ctx.restore();
}

export function drawYearNumber(ctx, h, age, midnight) {
    if (midnight && age >= 2.18 && age < 5.18) {
        const d = age - 2.18;
        const phase = d % 1;
        ctx.save();
        ctx.globalAlpha = smooth((1 - phase) * 6);
        const size = 108 + 33 * (1 - smooth(phase * 4));
        number(ctx, String(3 - Math.floor(d)), 195, h * 0.385, size);
        ctx.restore();
    }
    if (age < 5.18) return;
    const y = h * 0.307;
    const digits = '2027';
    ctx.save();
    for (let i = 0; i < 4; i++) {
        const t = Math.max(0, age - 5.18 - i * 0.07);
        const p = smooth(t * 3.8);
        const rise = Math.sin(Math.PI * p);
        ctx.globalAlpha = p;
        const x = 195 + (i - 1.5) * (64 + 15 * (1 - p));
        number(ctx, digits[i], x, y + 35 * (1 - p) - 7 * rise, 98 + 17 * rise);
        const twinkle = Math.max(0, Math.cos(4 * t - i)) ** 4;
        glint(ctx, x + 14, y - 27, 6 * twinkle, 11 * twinkle, '#fffefa');
    }
    ctx.restore();
}

function medal(ctx, art, i, x, y, lit, active, time, preview = false) {
    const light = lit || active || preview;
    ctx.save();
    ctx.translate(x, y);
    if (active) ctx.translate(0, -3 + 2 * Math.sin(time * 3));
    ctx.shadowColor = light ? '#ff9500' : '#160d29';
    ctx.shadowBlur = active ? 18 : 5;
    oval(ctx, 0, 0, 26, 26, light ? '#702d18' : '#151127', light ? gold : '#9586a1', 2);
    ctx.shadowBlur = 0;
    oval(
        ctx,
        0,
        0,
        23,
        23,
        gradient(ctx, -20, 24, light ? '#ffad31' : '#433155', '#321728'),
        '#fbc7756b'
    );
    if (!light) ctx.globalAlpha *= 0.38;
    miniature(ctx, art.brand, i, 0, -2, 52);
    if (lit) {
        oval(ctx, 17, 18, 8, 8, gold, '#612d19', 1);
        line(ctx, [13, 18, 16, 21, 21, 15], '#803804', 2.1);
    }
    if (active) glint(ctx, 19, -17, 5, 9, '#fffedd');
    ctx.restore();
}

function headline(ctx, h, name, wish, lift) {
    ctx.save();
    ctx.translate(0, 10 * (1 - lift));
    ctx.globalAlpha *= lift;
    const y = h * 0.405;
    for (const side of [-1, 1]) {
        line(ctx, [195 + 91 * side, y, 195 + 145 * side, y], gold, 1);
        glint(ctx, 195 + 95 * side, y, 8, 4, gold);
    }
    gild(ctx, name, y, 32, plum);
    ctx.shadowColor = '#150917';
    ctx.shadowBlur = 6;
    label(ctx, wish, 195, y + 41, 15, paper, 800);
    ctx.restore();
}

function actions(show, h) {
    if (show.poster) return [];
    if (show.finale != null) {
        const options = [{ id: 'back', x: 357, y: 35, w: 46 }];
        if (show.finale >= letterReady) {
            options.push(
                { id: 'back', text: '返回烟花秀', x: 111, y: h * 0.91, w: 148 },
                { id: 'encore', text: '再看一次', x: 279, y: h * 0.91, w: 148 }
            );
        }
        return options;
    }
    const result = [{ id: 'home', x: 357, y: 35, w: 46 }];
    if (show.age < 7.4 && !show.invite) return result;
    const choices = [];
    if (show.invite) {
        choices.push(['play', show.midnight ? '点燃零点烟花' : '点燃主题烟花']);
    } else if (show.full) choices.push(['poster', '纪念海报']);
    if (show.preview && !show.midnight) choices.push(['midnight', '零点预演']);
    else if (!show.invite) choices.push(['home', '回到大厅']);
    if (!show.invite) choices.push(['play', '再看一次']);
    const w = choices.length === 1 ? 229 : Math.min(161, Math.floor(327 / choices.length));
    for (const [i, [id, text]] of choices.entries()) {
        result.push({
            id,
            text,
            w,
            x: 195 + (i - (choices.length - 1) / 2) * (w + 8),
            y: h * 0.888
        });
    }
    return result;
}

export function yearAt(show, h, x, y) {
    if (show.poster) return 'back';
    if (show.finale != null) return actionAt(show, h, x, y);
    if (!show.invite && show.age >= starAppears && Math.hypot(x - 195, y - starY(h)) <= 34) {
        return 'star';
    }
    if (show.preview && (show.invite || show.age >= 7.4) && Math.abs(y - h * 0.665) < 38) {
        const i = yearThemes.findIndex((key, i) => Math.abs(x - sealX(i)) < 31);
        if (i !== -1) return yearThemes[i];
    }
    return actionAt(show, h, x, y);
}

function actionAt(show, h, x, y) {
    return actions(show, h).find((a) => Math.abs(x - a.x) < a.w / 2 && Math.abs(y - a.y) < 23)?.id;
}

export function drawYearButtons(ctx, show, h) {
    for (const { id, text, x, y, w } of actions(show, h)) {
        ctx.save();
        ctx.translate(x, y);
        if (show.held === id) ctx.scale(0.95, 0.95);
        if (!text) {
            oval(ctx, 0, 0, 16, 16, '#110a1f8c', '#fff0cb8c');
            line(ctx, [-5, -5, 5, 5], paper, 2);
            line(ctx, [5, -5, -5, 5], paper, 2);
        } else {
            const primary = id === 'play' || id === 'poster' || id === 'encore';
            const fill = primary ? gradient(ctx, -22, 22, '#ffecaa', '#ffac39') : '#251930b0';
            box(ctx, -w / 2, -22, w, 44, 22, fill, gold, 1.5);
            label(ctx, text, 0, 0, 17, primary ? plum : paper, 900);
        }
        ctx.restore();
    }
}

export function drawYearPanel(ctx, h, art, record, show) {
    const { age, midnight, invite, preview } = show;
    const key = midnight ? 'midnight' : art.theme;
    const [name, wish] = wishes[key];
    if (invite) {
        drawLogo(ctx, art.logo, 195, h * 0.092, 155);
        ctx.save();
        ctx.translate(195, h * 0.25 + 4 * Math.sin(2.9 * age));
        ctx.rotate(Math.sin(age * 2.6) * 0.057);
        ctx.shadowColor = '#ff9500';
        ctx.shadowBlur = 16;
        miniature(ctx, art.brand, yearThemes.indexOf(art.theme), 0, 0, h * 0.255);
        ctx.restore();
        headline(
            ctx,
            h,
            '新年第一嘭',
            midnight ? '2027   ·   跨年零点特别场' : themes[key].name + ' · ' + name,
            1
        );
    } else if (age > 5.9) headline(ctx, h, name, wish, smooth((age - 5.9) * 2.3));
    if (invite || age > 6.7) {
        ctx.save();
        const fade = invite ? 1 : smooth((age - 6.7) * 1.6);
        ctx.globalAlpha = fade;
        ctx.translate(0, (1 - fade) * 31);
        const y = h * 0.665;
        let message = show.reward
            ? '已获得  ·  ' + show.reward
            : '新年纪念章  ' + record.badges.length + ' / 5';
        if (preview) message = '点选主题，观看专属烟花';
        else if (midnight && record.witness) message = '已获得称号  ·  跨年见证者';
        else if (show.full) message = '烟花收藏家  ·  纪念章 5 / 5';
        label(ctx, message, 195, y - 58, 16, gold, 800);
        for (const [i, theme] of yearThemes.entries()) {
            const lit = record.badges.includes(theme);
            const x = sealX(i);
            medal(ctx, art, i, x, y, lit, !midnight && key === theme, age, preview);
            label(
                ctx,
                themes[theme].name.slice(-2),
                x,
                y + 43,
                13,
                lit || preview ? paper : '#dac9d2'
            );
        }
        let hint = '集齐五枚，解锁金色头像框、消除特效和纪念海报';
        if (show.full) hint = '金色头像框与金色消除特效已启用';
        if (preview) hint = '浏览器预演  ·  不计入正式收藏';
        if (show.notice) hint = show.notice;
        label(ctx, hint, 195, h * 0.798, 13, '#edcfb4', 500);
        ctx.restore();
    }
    if (show.finale == null) {
        if (!invite && age >= starAppears) drawLastStar(ctx, h, show);
        drawYearButtons(ctx, show, h);
    }
}

export function drawYearPoster(ctx, h, art, record) {
    for (const inset of [12, 17])
        box(ctx, inset, inset, 390 - inset * 2, h - inset * 2, 20, null, gold, 1);
    drawLogo(ctx, art.logo, 195, h * 0.12, 173);
    headline(ctx, h, '新年第一嘭', '五境烟花已集齐，愿你新岁常欢喜', 1);
    for (let i = 0; i < 5; i++)
        medal(ctx, art, i, sealX(i), h * 0.604 - 12 * Math.sin((Math.PI * i) / 4), true, false, 0);
    gild(ctx, yearTitle(record), h * 0.735, 34, plum);
    label(ctx, '2027    ✦    五境同辉', 195, h * 0.811, 16, gold);
    label(ctx, '咔咔连环嘭    ·    新年限定纪念', 195, h * 0.91, 13, paper);
}

export function saveYearPoster(createCanvas, storage, paint) {
    if (!storage.savePoster) return false;
    try {
        const layer = createImageLayer(createCanvas, 1170, 2082);
        if (!layer) return false;
        layer.ctx.scale(3, 3);
        paint(layer.ctx, { height: 694, surface: { x: 0, y: 0, width: 390, height: 694 } });
        return storage.savePoster(layer.canvas, '咔咔连环嘭-新年第一嘭.png');
    } catch {
        return false;
    }
}
