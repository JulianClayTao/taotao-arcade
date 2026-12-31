import { fillSurface, drawBackdrop } from './layout.js';
import { gild, crest } from './summon.js';
import { drawProduce } from './fruitBook.js';
import { drawRam } from './lanternRam.js';
import { glint } from './motifBurst.js';
import { meadowCrest } from './meadowMagic.js';
import { grades, medals, skills } from '../config/skills.js';
import { themes } from '../config/themes.js';
import { game } from '../../../config/games.js';
import { box, line, oval, label, gradient } from '../../../utils/canvas.js';
import { drawLogo } from '../services/themeImages.js';

const gold = '#ffda7c';
const white = '#fffbdf';
const tau = Math.PI * 2;
const enter = (x) => 1 - (1 - Math.min(1, Math.max(0, x))) ** 3;

export function finaleAt(layout, show, x, y) {
    if (show.age < 1.72) return null;
    if (Math.abs(y - layout.height + 38) < 26 && x > 24 && x < 366) {
        if (x < 191) return show.preview ? 'back' : 'home';
        if (x > 199) return show.preview ? 'replay' : 'again';
    }
    if (Math.abs(y - layout.height + 93) < 23 && Math.abs(x - 195) < 105) {
        if (show.preview) return null;
        if (show.share) return 'share';
        return show.download ? 'poster' : null;
    }
    return null;
}

function sparkfall(ctx, time, h, color) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 110; i++) {
        const t = (time * (0.24 + (i % 6) * 0.05) + i * 0.617) % 1;
        const turn = i * 3.89 + Math.sin(t * 4.5);
        const x = ((i * 61) % 400) + Math.cos(turn) * 15;
        const y = t * h;
        ctx.globalAlpha = Math.sin(Math.PI * t) * 0.7;
        if (i % 6 === 0) glint(ctx, x, y, 3.5, 6, white);
        else oval(ctx, x, y, 1.1, 3.8, i % 2 ? gold : color, null, 0, turn);
    }
    ctx.restore();
}

function fanfare(ctx, time, h, theme, form) {
    const { colors } = skills[theme];
    for (let j = 0; j < 6; j++) {
        const t = (time - 0.11 - j * 0.19) / 1.23;
        if (t <= 0 || t >= 1) continue;
        const x = j % 2 ? 323 : 67;
        const y = h * (0.22 + (j % 3) * 0.19);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = (1 - t) ** 1.6;
        ctx.translate(x, y);
        for (let i = 0; i < 34; i++) {
            ctx.rotate(tau / 34);
            const r = enter(t) * (111 + Math.sin(i * 10) * 37);
            line(ctx, [r * 0.46, 0, r, 0], colors[(form + j) % 6], 1.6);
            glint(ctx, r, 0, 5, 2.8, white);
        }
        ctx.restore();
    }
}

// 三道星轨分别对应本局配方中的三件年货。轨迹分前后两层，在金灯前后穿行。
function procession(ctx, art, skill, time, front) {
    for (const [i, kind] of skill.kinds.entries()) {
        const a = time * 0.71 + (tau * i) / 3;
        if (Math.sin(a) > 0 !== front) continue;
        const z = (Math.sin(a) + 1) * 0.5;
        ctx.save();
        ctx.lineCap = 'round';
        const alpha = ctx.globalAlpha;
        for (let n = 0; n < 12; n++) {
            const p = a - n * 0.081;
            const q = p - 0.082;
            const x = 152 * Math.cos(p);
            const y = 77 * Math.sin(p) + Math.sin(3 * p) * 9;
            ctx.globalAlpha = alpha * (1 - n / 12) ** 2;
            line(
                ctx,
                [x, y, 152 * Math.cos(q), 77 * Math.sin(q) + Math.sin(3 * q) * 9],
                gold,
                3 - n * 0.21
            );
            if (n % 4 === 0) glint(ctx, x, y, 3, 6, white);
        }
        ctx.restore();
        const x = 152 * Math.cos(a);
        const y = 77 * Math.sin(a) + Math.sin(3 * a) * 9;
        const r = 15 + 11 * z;
        oval(ctx, x, y, r, r, '#6e180fe5', gold, 1.8);
        drawProduce(ctx, art.produce, kind, x, y, 1.9 * r);
    }
}

function festivalCrest(ctx, art, skill, y, size, time) {
    ctx.save();
    ctx.translate(195, y);
    const scale = Math.min(1.04, size / 277);
    ctx.scale(scale, scale);
    const glow = ctx.createRadialGradient(0, 0, 5, 0, 0, 164);
    glow.addColorStop(0, '#ffdc77db');
    glow.addColorStop(0.53, '#ff74295c');
    glow.addColorStop(1, '#e1220800');
    ctx.fillStyle = glow;
    ctx.fillRect(-164, -164, 328, 328);
    procession(ctx, art, skill, time, false);
    if (skill.form === 5) {
        const phase = time * 7;
        ctx.save();
        ctx.translate(9, -6 + Math.sin(phase) * 4);
        ctx.scale(1.51, 1.51);
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        drawRam(ctx, phase, 0.56 + 0.39 * Math.cos(phase));
        ctx.restore();
    } else {
        const kind = [0, 2, 7, 4, 3][skill.form];
        ctx.save();
        ctx.rotate(0.13 * Math.sin(time * 2.8));
        drawProduce(ctx, art.produce, kind, 0, -7 + Math.sin(time * 3.5) * 7, 173);
        ctx.restore();
    }
    procession(ctx, art, skill, time, true);
    ctx.restore();
}

// 庆典与海报使用同一份关卡快照，不因重播、导出或切换窗口重算战绩。
export function drawVictory(ctx, art, layout, show, poster = false) {
    const h = layout.height;
    const { skill, age, preview } = show;
    const { theme } = art;
    const festival = theme === 'lantern';
    const { dark, colors, title } = skills[theme];
    const form = skill?.form ?? 0;
    const tint = colors[form];
    const badge = skill ? medals[skill.rank] : gold;
    const top = h * 0.15;
    const cy = h * 0.398;
    const bottom = h * 0.635;
    const reveal = enter((age - 0.68) / 0.86);
    const details = enter((age - 1.1) / 0.74);
    ctx.save();
    ctx.globalAlpha = enter(age / 0.55);
    // 动画沿用谢幕时的烟花与夜景。导出的海报单独定格夜景，不推进演出的时钟。
    if (!festival || poster) drawBackdrop(ctx, layout, art.hall);
    const sky = gradient(ctx, 0, h, festival ? '#160c3119' : '#050d22f5', dark);
    sky.addColorStop(0.41, dark + (festival ? '66' : 'c2'));
    sky.addColorStop(0.66, festival ? '#320922e6' : '#071023f3');
    ctx.fillStyle = sky;
    fillSurface(ctx, layout);
    sparkfall(ctx, age, h, tint);
    fanfare(ctx, festival && poster ? 1.14 : age, h, theme, form);
    const grow = enter((age - 0.13) / 0.76);
    const scale = 1 + 0.21 * Math.exp(-((age - 0.68) ** 2) * 34) + 0.016 * Math.sin(age * 3);
    const size = Math.min(h * 0.363, 278) * scale * grow;
    if (size > 1) {
        const y = cy + 160 * (1 - grow);
        if (!skill) drawProduce(ctx, art.produce, themes[theme].samples[1], 195, y, size * 0.8);
        else if (festival) festivalCrest(ctx, art, skill, y, size, age);
        else if (theme === 'meadow') meadowCrest(ctx, art, skill, 195, y, size, age);
        else crest(ctx, art, skill, 195, y, size, age * 0.49);
    }
    // 让放射光从标题和技能编号背后淡出，避免海报定格在闪电覆盖文字的一帧。
    for (const y of [top + 8, bottom - 4]) {
        const shade = gradient(ctx, y - 37, y + 35, dark + '00', dark + '00');
        shade.addColorStop(0.55, dark + 'bc');
        ctx.fillStyle = shade;
        ctx.fillRect(0, y - 37, 390, 72);
    }
    box(ctx, 11, 11, 368, h - 22, 27, null, gold + 'aa', 1.5);
    box(ctx, 15, 15, 360, h - 30, 24, null, gold + '50', 1);
    for (const y of [40, h - 40]) {
        for (const x of [16, 374]) glint(ctx, x, y, 5, 10, gold);
    }
    ctx.save();
    ctx.globalAlpha = reveal;
    drawLogo(ctx, art.logo, 195, 37, 122);
    const heading = preview ? '通关演出预览' : '双关通关';
    gild(ctx, heading, top - 20 - (1 - reveal) * 26, preview ? 31 : 39, dark);
    label(ctx, themes[theme].name + '   ✦   ' + title, 195, top + 14, 15, gold, 900);
    ctx.restore();
    ctx.save();
    ctx.globalAlpha = reveal;
    const y = bottom - 29;
    gild(ctx, skill?.name ?? '全部清空', y, 34, dark);
    let caption = '清盘进度 100%';
    if (skill) {
        const grade = skill.epic ? '史诗' : grades[skill.rank];
        caption = grade + '组合技   ·   No. ' + String(skill.id).padStart(3, '0');
    }
    label(ctx, caption, 195, y + 29, 14, badge, 800);
    for (const side of [-1, 1])
        line(ctx, [195 + 88 * side, y + 29, 195 + 139 * side, y + 29], badge, 1.2);
    ctx.restore();
    ctx.save();
    ctx.translate(0, (1 - details) * 30);
    ctx.globalAlpha = details;
    const y0 = bottom + 23;
    box(
        ctx,
        36,
        y0,
        318,
        84,
        17,
        gradient(ctx, y0, y0 + 84, '#ffffff21', '#ffffff0d'),
        gold + '93',
        1.25
    );
    if (preview) {
        for (const [i, k] of skill.kinds.entries()) {
            const x = 104 + 91 * i;
            drawProduce(ctx, art.produce, k, x, y0 + 30, 49);
            label(ctx, themes[theme].items[k], x, y0 + 64, 14, white);
        }
    } else {
        const values = [show.score, show.best + ' 连爆', show.count + ' 次'];
        for (let i = 0; i < 3; i++) {
            const x = 96 + 99 * i;
            label(ctx, values[i], x, y0 + 29, 21, white, 900);
            label(ctx, ['挑战得分', '最高连爆', '组合技'][i], x, y0 + 59, 13, gold);
            if (i < 2) line(ctx, [x + 49, y0 + 24, x + 49, y0 + 61], gold + '52', 1);
        }
    }
    if (poster) {
        if (skill) {
            const names = skill.kinds.map((k) => themes[theme].items[k]).join('  ×  ');
            label(ctx, names, 195, h - 107, 16, white, 800);
        }
        label(ctx, '挑战剩余 ' + show.left + ' 秒  ·  ' + show.date, 195, h - 75, 14, gold, 800);
        label(ctx, game.title + '   ✦   ' + themes[theme].name, 195, h - 41, 15, white);
    } else if (age >= 1.72) {
        if (preview || (!show.download && !show.share)) {
            label(
                ctx,
                preview ? '预览不计入战绩' : '截图留念  ·  余 ' + show.left + ' 秒',
                195,
                h - 89,
                14,
                white
            );
        } else {
            box(ctx, 92, h - 111, 206, 37, 18, gold, white, 1.4);
            const caption = show.share ? '分享战绩' : show.notice || '保存战绩海报';
            label(ctx, caption, 195, h - 92, 16, dark, 900);
        }
        for (const side of [-1, 1]) {
            const x = 195 + side * 85;
            box(ctx, x - 77, h - 58, 154, 37, 18, festival ? '#841f16ea' : '#091c33cc', badge, 1.4);
            const captions = preview ? ['返回图谱', '重播演出'] : ['返回大厅', '再来一局'];
            label(ctx, captions[side < 0 ? 0 : 1], x, h - 39, 16, white, 900);
        }
    }
    ctx.restore();
    ctx.restore();
}

export function posterCanvas(createCanvas, art, show) {
    const canvas = createCanvas(1170, 2082);
    const ctx = canvas.getContext('2d');
    ctx.scale(3, 3);
    drawVictory(ctx, art, { height: 694 }, { ...show, age: 2.8 }, true);
    return canvas;
}
