import { gild, icon } from './summon.js';
import { drawProduce } from './fruitBook.js';
import { lanternMeterY } from './lanternHud.js';
import { recipe } from '../utils/fusion.js';
import { grades, medals, skills } from '../config/skills.js';
import { themes } from '../config/themes.js';
import { box, line, oval, label, gradient } from '../../../utils/canvas.js';

const ivory = '#fff4cb';
const lanternMedals = ['#ffdfbc', '#ffaaa0', '#ffdb66'];
const lanternRecipes = [
    [0, 1, 4],
    [2, 3, 8],
    [1, 5, 7],
    [0, 2, 4],
    [0, 3, 5],
    [0, 2, 5]
];

function meterY(layout) {
    if (layout.lantern) return lanternMeterY;
    return (layout.cy - layout.ry + 46) * 0.5;
}

export function meterHit(layout, x, y) {
    return Math.abs(meterY(layout) - y) < 18 && x > 9 && x < 135;
}

export function drawCharge(ctx, state, layout, art, scene) {
    // 留出灯笼和金羊飞过屋檐的位置，落地后恢复组合槽。
    if (layout.lantern && scene?.fade > 0.18) return;
    const y = meterY(layout);
    const { pending, count } = state.fusion;
    const { dark, legend } = skills[state.theme];
    const lantern = state.theme === 'lantern';
    const palette = lantern ? lanternMedals : medals;
    const edge = lantern ? '#dda964' : '#d4edf588';
    box(ctx, 12, y - 13, 120, 26, 13, dark + 'ed', '#ffe8a7', 1.25);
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
    if (scene && !lantern) {
        const { skill } = scene;
        box(ctx, 262, y - 16, 115, 32, 12, dark + 'f7', palette[skill.rank], 1);
        icon(ctx, art, skill, 279, y, 29, scene.age);
        label(ctx, skill.name, 332, y - 6, 12.1, ivory, 900);
        label(
            ctx,
            '组合技 ' + String(skill.id).padStart(3, '0'),
            332,
            y + 7,
            10.4,
            palette[skill.rank],
            700
        );
        return;
    }
    if (pending.length === 2) {
        box(ctx, 262, y - 13, 115, 26, 13, dark + 'ed', '#ffd268', 1);
        label(ctx, '再消一种触发', 319, y, 13, ivory, 900);
        return;
    }
    if (!count) return;
    const last = state.fusion.last;
    box(ctx, 262, y - 13, 115, 26, 13, dark + 'e8', palette[last.rank], 1);
    icon(ctx, art, last, 278, y, 26);
    const summary = lantern ? last.name + ' ×' + count : last.name + '  ·  ' + count + '次';
    label(ctx, summary, 331, y, 11.8, palette[last.rank], 900);
}

// 每个示例都走实战的配方判定，图谱直接展示可重复的合成路径。
export function sampleSkill(theme, form) {
    if (theme === 'lantern') return recipe(theme, lanternRecipes[form]);
    const { legend } = skills[theme];
    const others = themes[theme].items.map((_, i) => i).filter((i) => !legend.includes(i));
    if (theme === 'jade')
        return recipe(theme, [[0, 1, 4], [2, 3, 8], [3, 5, 7], [0, 1, 2], [0, 4, 5], legend][form]);
    let kinds = legend;
    if (form < 3) kinds = [legend[form], others[0], others[1]];
    else if (form === 3) kinds = [legend[0], legend[1], others[0]];
    else if (form === 4) kinds = [legend[0], legend[2], others[0]];
    return recipe(theme, kinds);
}

function cell(index) {
    return { x: 95 + (index % 3) * 100, y: 160 + Math.floor(index / 3) * 148 };
}

export function skillBookAt(layout, x, y) {
    const dy = y - layout.height / 2 + 262;
    if (Math.hypot(x - 339, dy - 31) < 24 || dy < 0 || dy > 524 || x < 18 || x > 372)
        return 'close';
    if (Math.abs(x - 195) < 111 && Math.abs(dy - 486) < 24) return 'show';
    for (let i = 0; i < 6; i++) {
        const pos = cell(i);
        if (Math.abs(x - pos.x) < 48 && Math.abs(dy - pos.y - 12) < 70) return 'demo' + i;
    }
    return null;
}

export function drawSkillBook(ctx, state, layout, art) {
    const { theme } = state;
    const { dark, legend } = skills[theme];
    const { items } = themes[theme];
    const found = state.stats.recipes[theme];
    const lantern = theme === 'lantern';
    const palette = lantern ? lanternMedals : medals;
    const descriptions = skills[theme].effects;
    ctx.save();
    ctx.fillStyle = '#020717bb';
    ctx.fillRect(0, 0, 390, layout.height);
    ctx.translate(0, layout.height / 2 - 262);
    const g = gradient(ctx, 0, 524, dark, '#081421');
    if (lantern) g.addColorStop(0.27, '#55181c');
    box(ctx, 17, 1, 356, 522, 25, g, '#ffc957', 2);
    box(ctx, 22, 6, 346, 512, 21, null, '#ffe7a45c', 1);
    if (lantern) gild(ctx, '万家灯火 · 组合技图谱', 34, 22, dark);
    else label(ctx, '组合技图谱', 195, 34, 24, ivory, 900);
    oval(ctx, 339, 31, 14, 14, '#ffffff19', '#fff5dbad', 1);
    for (const dir of [-1, 1]) line(ctx, [333, 31 - 6 * dir, 345, 31 + 6 * dir], ivory, 2);
    label(
        ctx,
        '每消除三种不同的' + themes[theme].noun + '，发动一次组合技',
        195,
        65,
        14,
        '#fcf5e7',
        700
    );
    label(
        ctx,
        '已发现 ' + found.length + ' / 220 种组合  ·  点图标试招',
        195,
        87,
        13,
        lantern ? '#ffd593' : '#bfe7ed',
        600
    );
    for (let i = 0; i < 6; i++) {
        const { x, y } = cell(i);
        const demo = sampleSkill(theme, i);
        const tint = palette[demo.rank];
        const lit = found.some((id) => id.form === i);
        const fill = gradient(ctx, y - 53, y + 82, tint + '34', tint + '05');
        box(ctx, x - 47, y - 53, 94, 138, 14, fill, lit ? tint : tint + '60', lit ? 1.9 : 1);
        icon(ctx, art, demo, x, y - 20, 61);
        label(ctx, descriptions[i], x, y + 39, 11.5, lantern ? '#ffe5af' : '#b1f6de', 700);
        label(ctx, demo.name, x, y + 20, 15, tint, 900);
        for (const [n, k] of demo.kinds.entries()) {
            const cx = x + (n - 1) * 27;
            oval(ctx, cx, y + 62, 11, 11, ivory, legend.includes(k) ? '#ffb515' : '#ffffff6c', 2);
            drawProduce(ctx, art.produce, k, cx, y + 62, 24);
        }
        if (lit) oval(ctx, x + 36, y - 42, 3.6, 3.6, '#ffdf61');
    }
    const exact = legend.map((k) => items[k]).join(' + ');
    label(ctx, grades[2] + '配方    ' + exact, 195, 417, 15, '#ffdc78', 900);
    const rule = '命中两种得稀有 · 接力触发稀有升史诗';
    label(ctx, rule, 195, 440, 13, '#fbf6e2', 600);
    box(ctx, 87, 466, 216, 39, 19, gradient(ctx, 466, 505, '#fff2ae', '#efa849'), '#fffacd', 1.4);
    label(ctx, '预览通关演出  ›', 195, 485, 17, dark, 900);
    ctx.restore();
}
