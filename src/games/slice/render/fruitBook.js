import { center } from './layout.js';
import { themes } from '../config/themes.js';
import { seenItems } from '../utils/records.js';
import { box, line, oval, label, gradient } from '../../../utils/canvas.js';
import { themeStyles } from '../config/themeStyles.js';

const muted = '#607368';
const panels = {
    book: { height: 464, draw: collection },
    rank: { title: '本机挑战榜', height: 422, draw: ranking },
    achieve: { title: '我的成就', height: 434, draw: achievements },
    settings: { title: '游戏设置', height: 346, draw: settings }
};
const closeX = 332;
const closeY = 35;
const soundY = 105;
const replayX = 278;
const replayY = 431;

export function drawProduce(ctx, produce, kind, x, y, size) {
    if (!produce) return;
    const w = produce.width / 4;
    const h = produce.height / 3;
    const sx = (kind % 4) * w;
    const sy = Math.floor(kind / 4) * h;
    ctx.drawImage(produce, sx, sy, w, h, x - size / 2, y - size / 2, size, size);
}

function card(kind) {
    return { x: 81 + (kind % 4) * 76, y: 103 + Math.floor(kind / 4) * 104 };
}

export function bookCenter(layout, kind) {
    const { x, y } = card(kind);
    return { x, y: (layout.height - panels.book.height) / 2 + y + 34 };
}

export function bookAt(state, layout, x, y) {
    const panel = panels[state.panel];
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
        for (let kind = 0; kind < themes[state.theme].items.length; kind++) {
            const pos = card(kind);
            if (Math.abs(x - pos.x) <= 34 && localY >= pos.y && localY <= pos.y + 95)
                return 'listen' + kind;
        }
    }
    if (state.panel !== 'settings') return null;
    if (Math.abs(x - center) <= 147 && Math.abs(localY - soundY) <= 29) return 'sound';
    return null;
}

function header(ctx, { title, height }, theme, art) {
    const { paper, shade, trim, ink, shadow } = themeStyles[theme];
    const { noun, samples } = themes[theme];
    const heading = title ?? noun + '图鉴';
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
        const x = center + side * (heading.length * 13 + 23);
        drawProduce(ctx, art.produce, samples[1 + side], x, 37, 31);
    }
    label(ctx, heading, center, 40, 25, '#ffffff', 900);
    label(ctx, heading, center, 38, 25, ink, 900);
    oval(ctx, closeX, closeY + 2, 15.5, 15.5, '#bd560e');
    oval(
        ctx,
        closeX,
        closeY,
        15.5,
        15.5,
        gradient(ctx, 20, 50, '#ffb532', '#ed5e09'),
        '#fffdf3',
        1.6
    );
    for (const d of [-5, 5]) {
        line(ctx, [closeX - 5, closeY - d, closeX + 5, closeY + d], '#fffdf1', 3);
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
    const style = themeStyles[theme];
    const { ink, shade, paper, trim } = style;
    const { items: names } = themes[theme];
    const seen = seenItems(stats, theme);
    progress(ctx, '已收集', seen.length, names.length, style);
    names.forEach((name, kind) => {
        const { x, y } = card(kind);
        const selected = kind === bookPreview?.kind;
        const open = seen.includes(kind);
        const fill = open ? gradient(ctx, y, y + 95, '#fff', paper) : shade;
        box(ctx, x - 34, y + 2, 68, 95, 15, trim);
        box(ctx, x - 34, y, 68, 95, 15, fill, open ? trim : '#ffffff9f', 1.2);
        ctx.save();
        if (selected) box(ctx, x - 34, y, 68, 95, 15, null, style.base, 2.4);
        ctx.globalAlpha = open || selected ? 1 : 0.36;
        // 让正在运动的物件暂时代替静态图标，跟随同一次消除恢复，避免两张图重叠。
        if (selected && theme !== 'lantern') {
            const t = bookPreview.age / bookPreview.life;
            ctx.globalAlpha = Math.min(1, Math.max(0, 1 - 7 * t, (t - 0.61) * 4));
        }
        oval(ctx, x, y + 61, 20, 3.6, '#9c5a1928');
        drawProduce(ctx, art.produce, kind, x, y + 34, 61);
        ctx.restore();
        label(
            ctx,
            open ? name : '待解锁',
            x,
            y + 78,
            open ? Math.min(14, 60 / name.length) : 12,
            ink
        );
    });
    if (bookPreview) {
        const caption = muted ? '静音 · ' : '试听 · ';
        label(ctx, caption + names[bookPreview.kind], 125, replayY, 15, ink, 800);
        const fill = gradient(ctx, replayY - 17, replayY + 7, style.raised, style.base);
        box(ctx, replayX - 61, replayY - 15, 122, 34, 17, style.shadow);
        box(ctx, replayX - 61, replayY - 17, 122, 33, 17, fill, style.shine, 2);
        ctx.beginPath();
        ctx.moveTo(replayX - 42, replayY - 7);
        ctx.lineTo(replayX - 31, replayY);
        ctx.lineTo(replayX - 42, replayY + 7);
        ctx.fillStyle = style.shine;
        ctx.fill();
        label(ctx, '试放消除', replayX + 9, replayY, 15, paper, 900);
        return;
    }
    let tip =
        seen.length === names.length ? '图鉴已集齐 · 点物件试听' : '点物件试听 · 消除一组点亮图鉴';
    if (muted) tip = '音效已关闭，请在大厅设置中开启';
    label(ctx, tip, center, 432, 13, ink, 700);
}

function ranking(ctx, { stats, theme }, art) {
    const { ink, rim, shadow } = themeStyles[theme];
    const rows = [...stats.runs]
        .sort((a, b) => b.percent - a.percent || b.score - a.score || b.best - a.best)
        .slice(0, 5);
    if (!rows.length) {
        oval(ctx, center, 229, 85, 8, '#80430c1c');
        drawProduce(ctx, art.produce, 8, 161, 178, 104);
        drawProduce(ctx, art.produce, 4, 228, 184, 106);
        drawProduce(ctx, art.produce, 9, 186, 213, 64);
        label(ctx, '还没有挑战记录', center, 275, 19, ink);
        label(ctx, '完成一局第二关挑战，留下第一条战绩', center, 309, 13, muted);
        return;
    }
    const columns = [69, 119, 184, 249, 316];
    const headings = ['排名', '主题', '清盘进度', '得分', '连爆'];
    box(ctx, 46, 73, 298, 31, 12, rim);
    headings.forEach((name, i) => label(ctx, name, columns[i], 88, 12, '#fff9df'));
    rows.forEach((run, i) => {
        const y = 134 + 50 * i;
        box(ctx, 46, y - 21, 298, 42, 12, i === 0 ? '#ffe4a3' : '#fffdf3', '#f6d49c');
        if (i < 3) {
            const medal = ['#f6aa10', '#97aeb0', '#c9874c'][i];
            oval(ctx, 69, y + 1, 12, 12, '#80430755');
            oval(ctx, 69, y, 12, 12, medal, '#fff9e8', 1.6);
        }
        label(ctx, i + 1, 69, y, 14, i < 3 ? '#fff' : muted, 900);
        label(ctx, themes[run.theme]?.name ?? '往期记录', 119, y - 7, 12, ink);
        label(ctx, run.date, 119, y + 9, 11, muted);
        label(ctx, run.percent + '%', 184, y, 15, shadow, 900);
        label(ctx, run.score, 249, y, 14, ink);
        label(ctx, run.best, 316, y, 14, ink);
    });
    label(ctx, '本机前五名，同进度时按得分、连爆排序', center, 388, 13, muted);
}

function achievements(ctx, { stats, theme }, art) {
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
}

function settings(ctx, state) {
    const enabled = !state.muted;
    const { ink, paper, trim, rim } = themeStyles[state.theme];
    box(ctx, 48, soundY - 29, 294, 58, 16, paper, trim);
    label(ctx, '游戏音效', 105, soundY, 16, ink);
    label(ctx, enabled ? '已开启' : '已关闭', 239, soundY, 13, enabled ? ink : muted);
    box(ctx, 271, soundY - 15, 56, 30, 15, enabled ? rim : '#9ba79b');
    oval(ctx, enabled ? 312 : 286, soundY, 12, 12, '#fffbe8');
    label(ctx, '怎么玩', center, 171, 17, ink, 900);
    const tips = [
        '点选相同' + themes[state.theme].noun + '，集齐三个就会引爆',
        '按住第三个看范围，松手引爆，滑开取消',
        '七格装满即失败，第二关限时五分钟'
    ];
    tips.forEach((tip, i) => {
        const y = 210 + 39 * i;
        oval(ctx, 70, y, 11, 11, rim);
        label(ctx, i + 1, 70, y, 13, '#fff');
        label(ctx, tip, 94 + tip.length * 7, y, 14, ink, 600);
    });
}

export function drawBook(ctx, state, layout, art) {
    const panel = panels[state.panel];
    if (!panel) return;
    ctx.save();
    ctx.fillStyle = '#102e2bb3';
    ctx.fillRect(0, 0, 390, layout.height);
    ctx.translate(0, (layout.height - panel.height) / 2);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    header(ctx, panel, state.theme, art);
    panel.draw(ctx, state, art);
    ctx.restore();
}
