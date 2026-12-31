import { fillSurface, titleBottom } from './layout.js';
import { icon } from './summon.js';
import { smooth } from './jadeCast.js';
import { closeButton, drawProduce } from './fruitBook.js';
import { blastPalettes } from './themeBurst.js';
import { drawPlate, drawFinaleButton } from './skillPlates.js';
import { recipe } from '../utils/fusion.js';
import { grades, medals, skills } from '../config/skills.js';
import { themes } from '../config/themes.js';
import { clearPercent } from '../utils/records.js';
import { shelves, drawCabinet } from './collectionShelf.js';
import { arrivals } from '../config/castTiming.js';
import { box, line, oval, label } from '../../../utils/canvas.js';
import { themeStyles } from '../config/themeStyles.js';

const bookHeight = 564;
const closeX = 336;
const closeY = 43;
const previewY = 508;
const ivory = '#fff4cb';
const lanternMedals = ['#ffdfbc', '#ffaaa0', '#ffdb66'];
const secretX = 102;
const finaleX = 254;

export function meterHit(layout, x, y) {
    return y >= titleBottom && y < layout.meterY + 18 && x > 9 && x < 138;
}

// 每件从自己的蓄能格飞出，抵达爆点的帧与材质音共用时间表。
function ingredients(ctx, scene, art, top) {
    const { t, x, y, power, skill, theme } = scene;
    const kinds = power.materials ?? skill.kinds;
    for (const [i, at] of arrivals.entries()) {
        const q = (t - at + 0.17) / 0.17;
        if (q < 0 || q > 1.43) continue;
        const u = smooth(q);
        const kind = kinds[i];
        const [edge, base, light] = blastPalettes[theme][kind];
        const sx = 69 + i * 23;
        const px = sx + (x - sx) * u + Math.sin(u * Math.PI) * (i - 1) * 57;
        const py = top + (y - top) * u;
        ctx.save();
        ctx.globalAlpha *= 1 - smooth((q - 1) * 2.4);
        if (q < 1) {
            ctx.beginPath();
            ctx.moveTo(sx, top);
            ctx.quadraticCurveTo(
                sx + (x - sx) * u * 0.5 + (i - 1) * 85 * u,
                (py + top) / 2,
                px,
                py
            );
            ctx.strokeStyle = base + '85';
            ctx.lineWidth = 6;
            ctx.stroke();
            ctx.lineWidth = 1.5;
            ctx.strokeStyle = light;
            ctx.stroke();
        }
        const r = 13 + Math.sin(u * Math.PI) * 8 + Math.max(0, q - 1) * 83;
        oval(ctx, px, py, r, r, q < 1 ? edge + 'be' : null, light, 2);
        if (q <= 1) drawProduce(ctx, art.produce, kind, px, py, 2.08 * r);
        ctx.restore();
    }
}

// 实战把清盘进度和组合槽排进同一行。试招的中央留给计时器。
function progress(ctx, state, layout, y, style, caption) {
    const board = state.turn?.board || state.board;
    const remaining = board.tiles.length + board.tray.length;
    const percent = clearPercent(board);
    const unit = layout.lantern ? ' 件' : ' 个';
    const color = layout.lantern ? '#ffdc80' : style.shine;
    line(ctx, [137, y - 8, 137, y + 8], ivory + '69', 1);
    if (!caption) label(ctx, '清盘 ' + percent + '%', 181, y, 12, ivory, 800);
    const start = caption ? 149 : 218;
    const width = 289 - start;
    const track = y + (caption ? 9 : -2.5);
    const height = caption ? 2.4 : 5;
    box(ctx, start, track, width, height, height / 2, '#00000055', '#ffffff40', 0.6);
    if (percent > 0) {
        const length = Math.max(height, (width * percent) / 100);
        box(ctx, start, track, length, height, height / 2, color);
    }
    const fill = layout.lantern ? '#ffe5a5' : style.shade;
    box(ctx, 299, y - 10.5, 74, 21, 10.5, fill);
    label(ctx, '剩 ' + remaining + unit, 336, y, 12.5, style.ink, 900);
}

export function drawCharge(ctx, state, layout, art, scene) {
    const y = layout.meterY;
    if (scene && !scene.awakened && scene.t < 0.44) ingredients(ctx, scene, art, y);
    const { pending, count, last } = state.fusion;
    const { legend } = skills[state.theme];
    const style = themeStyles[state.theme];
    const lantern = layout.lantern;
    const palette = lantern ? lanternMedals : medals;
    const edge = lantern ? '#dda964' : '#d4edf588';
    const dark = lantern ? '#350f1c' : style.ink;
    const trigger = pending.length === 2;
    const active = scene?.skill;
    const caption = Boolean(active) || trigger || count > 0;
    const practice = state.practice;
    ctx.save();
    ctx.shadowColor = '#381d0860';
    ctx.shadowBlur = 5;
    ctx.shadowOffsetY = 2;
    box(
        ctx,
        12,
        y - 14,
        practice ? 120 : 366,
        28,
        14,
        dark + 'ed',
        lantern ? '#ffc86a' : '#ffefbf',
        1.2
    );
    ctx.restore();
    label(ctx, '组合技', 38, y, 12, ivory, 900);
    for (let i = 0; i < 3; i++) {
        const x = 69 + i * 23;
        const kind = pending[i];
        const special = legend.includes(kind);
        oval(
            ctx,
            x,
            y,
            9.8,
            9.8,
            kind === undefined ? '#ffffff20' : '#fffbe1',
            special ? '#ffe251' : edge,
            special ? 2 : 1
        );
        if (kind !== undefined) drawProduce(ctx, art.produce, kind, x, y, 21);
    }
    if (!practice) progress(ctx, state, layout, y, style, caption);
    if (!caption) return;
    const mid = practice ? 319 : 219;
    const cy = practice ? y : y - 2;
    if (practice) box(ctx, 262, y - 14, 115, 28, 14, dark + 'ed', '#ffd268', 1);
    if (active) {
        const number = '组合技 ' + String(active.id).padStart(3, '0');
        if (practice) {
            label(ctx, active.name, mid, y - 6, 12, ivory, 900);
            label(ctx, number, mid, y + 6, 10, palette[active.rank], 700);
        } else {
            label(ctx, active.name, mid - 38, cy, 12.2, ivory, 900);
            label(ctx, number, mid + 31, cy, 11, palette[active.rank], 800);
        }
        return;
    }
    if (trigger) {
        label(ctx, '再消一种触发', mid, cy, 12.4, '#ffdf81', 900);
        return;
    }
    icon(ctx, art, last, mid - 42, cy, 21);
    const summary = last.name + ' ×' + count;
    label(ctx, summary, mid + 10, cy, 11.8, palette[last.rank], 900);
}

// 每个示例都走实战的配方判定，图谱直接展示可重复的合成路径。
export function sampleSkill(theme, form) {
    const { legend, samples, secret } = skills[theme];
    if (form === 'secret') return recipe(theme, secret.kinds);
    return recipe(theme, form === 5 ? legend : samples[form]);
}

function cell(index) {
    return { x: 95 + (index % 3) * 100, y: 190 + Math.floor(index / 3) * 157 };
}

export function skillBookAt(layout, x, y) {
    const dy = y - (layout.height - bookHeight) / 2;
    if (dy < 0 || dy > bookHeight || x < 16 || x > 374) return 'close';
    if (Math.hypot(x - closeX, dy - closeY) < 23) return 'close';
    if (Math.abs(dy - previewY) < 24) {
        if (Math.abs(x - secretX) < 60) return 'secret';
        if (Math.abs(x - finaleX) < 84) return 'show';
    }
    for (let i = 0; i < 6; i++) {
        const pos = cell(i);
        if (Math.abs(x - pos.x) <= 48 && Math.abs(dy - pos.y) <= 75) return 'demo' + i;
    }
    return null;
}

function drawSample(ctx, art, i, discovered, pressed) {
    const { theme } = art;
    const { x, y } = cell(i);
    const sample = sampleSkill(theme, i);
    const { effects, legend } = skills[theme];
    ctx.save();
    ctx.translate(x, y);
    if (pressed) {
        ctx.translate(0, 2);
        ctx.scale(0.955, 0.955);
    }
    drawPlate(ctx, art, sample, effects[i], discovered);
    for (const [n, kind] of sample.kinds.entries()) {
        const cx = (n - 1) * 28;
        const special = legend.includes(kind);
        oval(ctx, cx, 56, 11, 11, ivory, special ? '#ffb515' : '#d4e3e6', special ? 2.2 : 1);
        drawProduce(ctx, art.produce, kind, cx, 56, 24);
    }
    ctx.restore();
}

export function drawSkillBook(ctx, state, layout, art, held) {
    const { theme } = state;
    const { legend } = skills[theme];
    const { items, noun } = themes[theme];
    const { shadow, accent } = shelves[theme];
    const found = state.stats.recipes[theme];
    ctx.save();
    ctx.fillStyle = '#060c16a8';
    fillSurface(ctx, layout);
    ctx.translate(0, (layout.height - bookHeight) / 2);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    drawCabinet(ctx, theme, art, '组合技图谱', bookHeight);
    closeButton(ctx, closeX, closeY);
    label(ctx, '三种不同的' + noun + '各消一组，发动组合技', 195, 71, 14, ivory, 700);
    box(ctx, 62, 83, 266, 25, 12, shadow + 'db', '#fff4c74d', 1);
    label(ctx, '已发现 ' + found.length + ' / 220 种组合', 145, 96, 13, ivory, 700);
    line(ctx, [225, 89, 225, 102], accent + '77', 1);
    label(ctx, '点技能试招', 276, 96, 13, accent, 900);

    for (let i = 0; i < 6; i++) {
        const discovered = found.some((item) => item.form === i);
        drawSample(ctx, art, i, discovered, held === 'demo' + i);
    }

    const exact = legend.map((k) => items[k]).join(' + ');
    box(ctx, 46, 430, 298, 47, 12, shadow + 'cf', '#fff4c742', 1);
    label(ctx, grades[2] + '配方    ' + exact, 195, 443, 15, '#ffdc78', 900);
    label(ctx, '凑齐其中两种为稀有，连爆时可升为史诗', 195, 465, 13, ivory, 600);
    const hidden = sampleSkill(theme, 'secret');
    const known = found.some((entry) => entry.id === hidden.id);
    const y = previewY + (held === 'secret' ? 3 : 0);
    const radius = theme === 'workshop' ? 7 : 19;
    box(ctx, secretX - 59, y - 16, 118, 40, radius, shadow);
    box(ctx, secretX - 59, y - 20, 118, 40, radius, skills[theme].dark, '#ffe099', 1.7);
    label(ctx, known ? hidden.name + '  ›' : '隐藏试招  ›', secretX, y - 8, 13, '#ffe099', 900);
    for (const [i, kind] of hidden.kinds.entries()) {
        const x = secretX + (i - 1) * 25;
        if (known || i < 2) drawProduce(ctx, art.produce, kind, x, y + 8, 19);
        else ctx.drawImage(art.cover, x - 10, y - 2, 20, 20);
    }
    ctx.translate(finaleX, previewY);
    drawFinaleButton(ctx, theme, held === 'show');
    ctx.restore();
}
