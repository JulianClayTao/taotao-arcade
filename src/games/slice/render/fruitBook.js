import { center, fillSurface } from './layout.js';
import { miniature } from './miniature.js';
import { themes } from '../config/themes.js';
import { yearThemes } from '../utils/newYear.js';
import { seenItems } from '../utils/records.js';
import { shelves, shelfLabel, drawCabinet, shelfProgress } from './collectionShelf.js';
import { box, line, oval, label, gradient } from '../../../utils/canvas.js';
import { themeStyles } from '../config/themeStyles.js';

const muted = '#607368';
const panels = {
    book: { height: 464, draw: collection },
    stats: { title: '个人战绩', height: 498, draw: personalStats },
    achieve: { title: '我的成就', height: 434, draw: achievements },
    settings: { title: '游戏设置', height: 346, draw: settings }
};
const festivalPanel = { ...panels.achieve, height: 516 };

function panelFor(state) {
    if (state.panel === 'achieve' && (state.year?.badges.length || state.year?.witness)) {
        return festivalPanel;
    }
    return panels[state.panel];
}

const closeX = 332;
const closeY = 35;
const soundY = 90;
const musicY = 143;
const ageY = 305;
const replayX = 278;
const replayY = 420;

export function drawProduce(ctx, produce, kind, x, y, size) {
    if (!produce) return;
    const w = produce.width / 4;
    const h = produce.height / 3;
    const sx = (kind % 4) * w;
    const sy = Math.floor(kind / 4) * h;
    ctx.drawImage(produce, sx, sy, w, h, x - size / 2, y - size / 2, size, size);
}

function card(theme, slot) {
    const kind = themes[theme].shelfOrder?.[slot] ?? slot;
    return { kind, x: 81 + (slot % 4) * 76, y: 103 + Math.floor(slot / 4) * 104 };
}

export function bookCenter(layout, kind) {
    const slot = themes[layout.theme].shelfOrder?.indexOf(kind) ?? kind;
    const { x, y } = card(layout.theme, slot);
    return { x, y: (layout.height - panels.book.height) / 2 + y + 34 };
}

export function bookAt(state, layout, x, y) {
    const panel = panelFor(state);
    if (!panel) return null;
    const top = (layout.height - panel.height) / 2;
    const localY = y - top;
    if (Math.hypot(x - closeX, localY - closeY) <= 23) return 'close';
    // 圆角外也属于遮罩。卡片内的点击只触发当前面板的操作。
    const dx = Math.max(0, Math.abs(x - center) - 143);
    const dy = Math.max(0, Math.abs(y - layout.height / 2) - (panel.height / 2 - 28));
    if (dx * dx + dy * dy > 28 ** 2) return 'close';
    if (state.panel === 'book') {
        if (state.bookPreview) {
            if (Math.abs(x - replayX) <= 64 && Math.abs(localY - replayY) <= 20) return 'replay';
        }
        for (const slot of themes[state.theme].items.keys()) {
            const pos = card(state.theme, slot);
            if (Math.abs(x - pos.x) <= 34 && localY >= pos.y && localY <= pos.y + 95)
                return 'listen' + pos.kind;
        }
    }
    if (panel === festivalPanel && Math.abs(x - center) < 148 && Math.abs(localY - 462) < 34) {
        return 'souvenir';
    }
    if (state.panel !== 'settings') return null;
    if (Math.abs(x - center) > 147) return null;
    if (Math.abs(localY - soundY) <= 22) return 'sound';
    if (Math.abs(localY - musicY) <= 22) return 'music';
    if (Math.abs(localY - ageY) <= 22) return 'age';
    return null;
}

function header(ctx, { title, height }, theme, art) {
    const { paper, shade, trim, ink, shadow } = themeStyles[theme];
    const { samples } = themes[theme];
    ctx.save();
    ctx.shadowColor = '#3117058c';
    ctx.shadowBlur = 20;
    ctx.shadowOffsetY = 10;
    box(ctx, 24, 5, 342, height, 28, shadow);
    ctx.restore();
    box(ctx, 24, 2, 342, height, 28, gradient(ctx, 0, height, paper, trim));
    const cream = gradient(ctx, 0, height, shade, shade);
    cream.addColorStop(0.27, paper);
    box(ctx, 25, 0, 340, height - 2, 27, cream, '#fffdf0', 2);
    box(ctx, 31, 6, 328, height - 14, 22, null, trim, 1.2);

    for (const side of [-1, 1]) {
        const x = center + side * (title.length * 13 + 23);
        drawProduce(ctx, art.produce, samples[1 + side], x, 37, 31);
    }
    label(ctx, title, center, 40, 25, '#ffffff', 900);
    label(ctx, title, center, 38, 25, ink, 900);
}

export function closeButton(ctx, x = closeX, y = closeY) {
    oval(ctx, x, y + 2, 15.5, 15.5, '#bd560e');
    oval(
        ctx,
        x,
        y,
        15.5,
        15.5,
        gradient(ctx, y - 15, y + 15, '#ffb532', '#ed5e09'),
        '#fffdf3',
        1.6
    );
    for (const d of [-5, 5]) {
        line(ctx, [x - 5, y - d, x + 5, y + d], '#fffdf1', 3);
    }
}

function progress(ctx, caption, count, total, { ink, shade, raised, base, shadow }) {
    label(ctx, caption, 98, 78, 14, ink);
    box(ctx, 146, 74, 134, 9, 4.5, shade, '#00000012');
    const width = (134 * count) / total;
    if (width > 0) box(ctx, 146, 74, width, 9, 4.5, gradient(ctx, 74, 83, raised, base));
    label(ctx, count + ' / ' + total, 311, 78, 14, shadow, 900);
}

function collection(ctx, { stats, theme, bookPreview, muted }, art) {
    const style = shelves[theme];
    const { accent, shadow } = style;
    const { items: names, noun } = themes[theme];
    const seen = seenItems(stats, theme);
    drawCabinet(ctx, theme, art, noun + '图鉴', panels.book.height);
    shelfProgress(ctx, theme, seen.length, names.length);
    for (const slot of names.keys()) {
        const { x, y, kind } = card(theme, slot);
        const selected = kind === bookPreview?.kind;
        const open = seen.includes(kind);
        if (slot % 4 === 0) style.row(ctx, y);
        ctx.save();
        ctx.translate(x, y + 34);
        style.slot(ctx, selected || open);
        if (selected) {
            ctx.shadowBlur = 7;
            ctx.shadowColor = accent;
            box(ctx, -35, -34, 70, 92, style.radius + 3, null, accent, 2);
            ctx.shadowBlur = 0;
        }
        ctx.save();
        ctx.globalAlpha = open || selected ? 1 : 0.8;
        // 静态图案跟随同一次消除淡出、恢复，预览不写入收集记录。
        if (selected && theme !== 'lantern') {
            const t = bookPreview.age / bookPreview.life;
            ctx.globalAlpha = Math.min(1, Math.max(0, 1 - 7 * t, (t - 0.61) * 4));
        }
        oval(ctx, 0, 22, 21, 4.5, '#15050977');
        drawProduce(ctx, art.produce, kind, 0, 0, selected ? 64 : 58);
        ctx.restore();
        shelfLabel(ctx, style, names[kind], open, selected);
        ctx.restore();
    }
    const bright = '#fff5d8';
    if (bookPreview) {
        const caption = muted ? '静音 · ' : '试听 · ';
        box(ctx, 55, replayY - 15, 147, 30, 15, shadow + 'dc');
        label(ctx, caption + names[bookPreview.kind], 128, replayY, 15, bright, 800);
        const fill = gradient(ctx, replayY - 17, replayY + 11, bright, accent);
        box(ctx, replayX - 61, replayY - 15, 122, 34, 17, shadow);
        box(ctx, replayX - 61, replayY - 17, 122, 33, 17, fill, bright, 1.5);
        ctx.beginPath();
        ctx.moveTo(replayX - 42, replayY - 7);
        ctx.lineTo(replayX - 31, replayY);
        ctx.lineTo(replayX - 42, replayY + 7);
        ctx.fillStyle = shadow;
        ctx.fill();
        label(ctx, '试放消除', replayX + 9, replayY, 15, shadow, 900);
        return;
    }
    let tip = '点物件试听 · 消除一组即可点亮';
    if (seen.length === names.length) tip = '图鉴已集齐 · 点物件试放消除';
    if (muted) tip = '已静音 · 点物件试放消除';
    box(ctx, 80, replayY - 14, 230, 28, 14, shadow + 'dc');
    label(ctx, tip, center, replayY, 14, bright, 700);
}

function personalStats(ctx, { stats, theme }, art) {
    const { ink, rim, shadow, shade, paper, trim } = themeStyles[theme];
    // 结算和读档时已按清盘进度、得分、连爆排序，单局记录只保留最佳的几局。
    const bestRun = stats.runs[0];
    const summary = [
        ['最高连爆', stats.best],
        ['累计通关', stats.wins],
        ['最佳进度', bestRun ? bestRun.percent + '%' : '—']
    ];
    box(ctx, 46, 67, 298, 66, 16, gradient(ctx, 67, 133, rim, ink), trim);
    summary.forEach(([name, value], i) => {
        const x = center + (i - 1) * 98;
        if (i) line(ctx, [x - 49, 82, x - 49, 118], '#fffbe65c', 1);
        label(ctx, value, x, 89, 23, '#fff4bc', 900);
        label(ctx, name, x, 115, 13, '#fffdf5');
    });

    label(ctx, '主题图鉴', center, 144, 15, ink, 900);
    Object.keys(themes).forEach((key, i) => {
        const x = 51 + (i % 2) * 157;
        const y = 168 + Math.floor(i / 2) * 31;
        const count = seenItems(stats, key).length;
        const total = themes[key].items.length;
        label(ctx, themes[key].name, x + 28, y, 14, ink);
        label(ctx, count + ' / ' + total, x + 108, y, 13, shadow);
        box(ctx, x, y + 11, 131, 6, 3, '#1528141c');
        if (count) {
            const { raised, base } = themeStyles[key];
            const fill = gradient(ctx, y + 11, y + 17, raised, base);
            box(ctx, x, y + 11, (131 * count) / total, 6, 3, fill);
        }
    });

    if (!bestRun) {
        oval(ctx, center, 370, 76, 7, '#80430c1c');
        drawProduce(ctx, art.produce, 8, 161, 316, 93);
        drawProduce(ctx, art.produce, 4, 228, 322, 96);
        drawProduce(ctx, art.produce, 9, 186, 353, 55);
        label(ctx, '还没有挑战记录', center, 405, 19, ink);
        label(ctx, '完成第二关挑战，在这里查看战绩', center, 437, 14, muted);
        return;
    }
    const columns = [76, 136, 201, 265, 320];
    const headings = ['日期', '主题', '清盘', '得分', '连爆'];
    box(ctx, 46, 255, 298, 30, 11, shade, trim);
    headings.forEach((name, i) => label(ctx, name, columns[i], 270, 13, ink));
    stats.runs.slice(0, 5).forEach((run, i) => {
        const y = 304 + i * 33;
        if (i % 2 === 0) box(ctx, 46, y - 15, 298, 30, 9, paper);
        label(ctx, run.date, columns[0], y, 12, muted);
        label(ctx, themes[run.theme]?.name ?? '往期记录', columns[1], y, 13, ink);
        label(ctx, run.percent + '%', columns[2], y, 14, shadow, 900);
        label(ctx, run.score, columns[3], y, 13, ink);
        label(ctx, run.best, columns[4], y, 14, ink);
    });
    label(ctx, '仅保存在本机 · 展示第二关最佳五局', center, 468, 13, muted);
}

function achievements(ctx, { stats, theme, year }, art) {
    const style = themeStyles[theme];
    const { ink, shade, paper, trim, badges, rim, shadow } = style;
    const { noun, items } = themes[theme];
    const { best, wins } = stats.collections[theme];
    const count = seenItems(stats, theme).length;
    const goals = [
        { kind: 4, title: badges[0], detail: '消除任意一种' + noun, value: count, target: 1 },
        { kind: 6, title: '连环好手', detail: '一次触发三连爆', value: best, target: 3 },
        {
            kind: 7,
            title: badges[1],
            detail: '收集全部' + noun,
            value: count,
            target: items.length
        },
        { kind: 1, title: '清盘高手', detail: '通过第二关挑战', value: wins, target: 1 }
    ];
    const completed = goals.filter(({ value, target }) => value >= target);
    progress(ctx, themes[theme].name, completed.length, goals.length, style);
    goals.forEach(({ kind, title, detail, value, target }, i) => {
        const done = value >= target;
        const y = 139 + i * 76;
        box(ctx, 47, y - 33, 296, 66, 16, done ? shade : paper, trim);
        oval(ctx, 82, y, 24, 24, done ? '#ffd66d' : shade);
        drawProduce(ctx, art.produce, kind, 82, y, 46);
        label(ctx, title, 154, y - 10, 16, ink, 900);
        label(ctx, detail, 122 + detail.length * 6.5, y + 13, 13, muted, 500);
        if (done) box(ctx, 269, y - 13, 60, 26, 13, rim);
        label(ctx, done ? '已达成' : value + ' / ' + target, 299, y, 13, done ? '#fffcea' : shadow);
    });
    if (!year?.badges.length && !year?.witness) return;
    box(ctx, 47, 429, 296, 66, 16, gradient(ctx, 429, 495, '#4b2240', '#1d1329'), '#f3bd64', 1.6);
    const badge = year.witness ? '跨年见证者' : '新年第一嘭';
    label(ctx, badge, 101, 450, 15, '#ffe4a2', 900);
    label(ctx, '纪念章 ' + year.badges.length + ' / 5', 101, 474, 12, '#fff3e4');
    for (const [i, key] of yearThemes.entries()) {
        ctx.save();
        if (!year.badges.includes(key)) ctx.globalAlpha = 0.25;
        miniature(ctx, art.brand, i, 172 + 33 * i, 461, 39);
        ctx.restore();
    }
    line(ctx, [322, 457, 327, 462, 322, 467], '#ffe4a2', 2);
}

function audioSwitch(ctx, y, title, enabled, { ink, paper, trim, rim }) {
    box(ctx, 48, y - 22, 294, 44, 15, paper, trim);
    label(ctx, title, 105, y, 16, ink);
    label(ctx, enabled ? '已开启' : '已关闭', 239, y, 13, enabled ? ink : muted);
    box(ctx, 271, y - 14, 56, 28, 14, enabled ? rim : '#9ba79b');
    oval(ctx, enabled ? 313 : 285, y, 11, 11, '#fffbe8');
}

function settings(ctx, state) {
    const style = themeStyles[state.theme];
    const { ink, trim, rim } = style;
    audioSwitch(ctx, soundY, '游戏音效', !state.muted, style);
    audioSwitch(ctx, musicY, '背景音乐', !state.musicMuted, style);
    label(ctx, '怎么玩', center, 187, 17, ink, 900);
    const tips = [
        '点选相同' + themes[state.theme].noun + '，集齐三个就会引爆',
        '按住第三个看范围，松手引爆，滑开取消',
        '七格装满即失败，第二关限时五分钟'
    ];
    tips.forEach((tip, i) => {
        const y = 213 + 26 * i;
        oval(ctx, 70, y, 11, 11, rim);
        label(ctx, i + 1, 70, y, 13, '#fff');
        label(ctx, tip, 94 + tip.length * 7, y, 14, ink, 600);
    });

    line(ctx, [58, ageY - 24, 332, ageY - 24], trim, 1);
    label(ctx, '适龄说明', center - 6, ageY, 15, ink, 700);
    line(ctx, [231, ageY - 4, 235, ageY, 231, ageY + 4], rim, 2);
}

export function drawBook(ctx, state, layout, art) {
    const panel = panelFor(state);
    if (!panel) return;
    ctx.save();
    ctx.fillStyle = '#102e2bb3';
    fillSurface(ctx, layout);
    ctx.translate(0, (layout.height - panel.height) / 2);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (state.panel !== 'book') header(ctx, panel, state.theme, art);
    panel.draw(ctx, state, art);
    closeButton(ctx);
    ctx.restore();
}
