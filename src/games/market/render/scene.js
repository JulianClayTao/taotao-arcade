import { fieldView } from './field.js';
import { gold, mist, cream, plate, circle, sprite, diamond, lettering } from './ornaments.js';
import { waveCount } from '../utils/board.js';
import { controls } from '../utils/layout.js';
import { levels, skills } from '../config/levels.js';
import { box, line, label, gradient } from '../../../utils/canvas.js';

const chapterIcons = ['jade', 'amber', 'red', 'blue', 'purple', 'gold'];
const palettes = {
    story: { tone: 'gold', icon: 'gold' },
    endless: { tone: 'teal', icon: 'jade' },
    rogue: { tone: 'indigo', icon: 'purple' }
};

function background(ctx, scene, art, home) {
    const { view, left, scale } = scene;
    ctx.fillStyle = '#00191d';
    ctx.fillRect(0, 0, view.width, view.height);
    if (!art) return;
    if (!home) {
        ctx.drawImage(art.lake, 0, 0, view.width, view.height);
        return;
    }
    // 封面中间保留标题。横向宽屏以同色夜景填充两边。
    const width = Math.min(view.width, 480 * scale);
    const height = Math.min(view.height, 855 * scale);
    if (width < view.width || height < view.height) {
        ctx.drawImage(art.lake, 0, 0, view.width, view.height);
        ctx.fillStyle = '#001419bb';
        ctx.fillRect(0, 0, view.width, view.height);
    }
    const offset = Math.max(0, (view.height - height) / 2);
    ctx.drawImage(art.title, left + 200 * scale - width / 2, offset, width, height);
}

function panel(ctx, title, caption, y, h) {
    box(ctx, 38, y + 7, 324, h, 23, '#00000062');
    box(ctx, 38, y, 324, h, 22, gradient(ctx, y, y + h, '#113d42', '#031e27'), '#ebc579', 1.6);
    box(ctx, 43, y + 5, 314, h - 10, 18, null, '#8d7546', 0.8);
    lettering(ctx, title, 200, y + 44, title.length > 7 ? 23 : 28, gold);
    for (const sign of [-1, 1]) {
        const x = 200 + sign * 121;
        line(ctx, [x - 15, y + 44, x + 15, y + 44], '#d6ae67', 0.9);
        diamond(ctx, x, y + 44, 5);
    }
    label(ctx, caption, 200, y + 82, 13, mist, 500);
}

function modeButton(ctx, item, art, records) {
    const { id, x, y, w, h, title } = item;
    const { tone, icon } = palettes[id];
    const { ink, sub } = plate(ctx, x, y, w, h, tone, 4);
    const cleared = records.story.filter(Boolean).length;
    let detail = `烟雨江南   ·   ${cleared} / ${levels.length} 关`;
    if (id !== 'story') {
        detail = id === 'endless' ? '守住红线，挑战最高分' : '五轮试炼，叠加强化';
        if (records[id]) detail = `最佳成绩   ${records[id]}`;
    }
    sprite(ctx, art, icon, x - 104, y, 36);
    lettering(ctx, title, x - 68, y - 8, 22, ink, 'left');
    ctx.font = '500 12px "Microsoft YaHei","PingFang SC",sans-serif';
    ctx.fillStyle = sub;
    ctx.fillText(detail, x - 67, y + 14);
    line(ctx, [x + 113, y - 6, x + 119, y, x + 113, y + 6], ink, 2);
}

function drawButton(ctx, art, state, item) {
    const { id, x, y, w, h, title, style } = item;
    ctx.save();
    if (state.pressed === id) {
        ctx.translate(0, 2);
        ctx.globalAlpha = 0.79;
    }
    if (style === 'mode') modeButton(ctx, item, art, state.records);
    else if (style === 'pause') {
        circle(ctx, x, y, 17, gradient(ctx, y - 17, y + 17, '#815427', '#28150e'), '#edc781', 1.3);
        for (const dx of [-5, 1]) box(ctx, x + dx, y - 6, 4, 12, 1, cream);
    } else if (style === 'text') label(ctx, title, x, y, 14, cream, 500);
    else if (style === 'power') {
        const skill = skills[id];
        plate(ctx, x, y, w, h, 'teal', 3);
        sprite(ctx, art, skill.icon, 94, y, 37);
        lettering(ctx, skill.name, 128, y - 11, 20, gold, 'left');
        ctx.font = '500 13px "Microsoft YaHei","PingFang SC",sans-serif';
        ctx.fillStyle = cream;
        ctx.fillText(skill.text, 128, y + 13);
    } else if (style === 'level') {
        const best = state.records.story[id];
        plate(ctx, x, y, w, h, id === 5 ? 'ruby' : 'teal', 2);
        sprite(ctx, art, chapterIcons[id], x - 36, y - 10, 22);
        lettering(ctx, title, x + 15, y - 8, id > 3 ? 15 : 17, cream);
        label(
            ctx,
            best ? `最高 ${best}` : `第 ${id + 1} 关`,
            x,
            y + 17,
            12,
            best ? gold : mist,
            500
        );
    } else {
        const { ink } = plate(ctx, x, y, w, h, style, 3);
        label(ctx, title, x, y, 16, ink);
    }
    ctx.restore();
}

function help(ctx, art) {
    panel(ctx, '玩法说明', '拖动瞄准，松手发射。左右滑动接珠。', 124, 456);
    const rows = [
        ['drum', '鼓边斜弹，鼓心直弹并蓄能'],
        ['purple', '光珠击中紫铃散出六珠，黄铃加一珠'],
        ['red', '红梅铃炸开邻铃，触发连锁'],
        ['gold', '用发射或鼓面弹回的光珠敲金钟'],
        ['ball', '千响蓄满后接珠，穿透铃阵并加倍得分']
    ];
    rows.forEach(([icon, text], i) => {
        const y = 252 + i * 55;
        sprite(ctx, art, icon, 83, y, icon === 'drum' ? 41 : 24);
        label(ctx, text, 222, y, 12.6, cream, 500);
    });
}

function result(ctx, state) {
    const { round: r, panel: current, records } = state;
    const won = current === 'won';
    const more = r.mode === 'rogue' && r.index + 1 < waveCount;
    let title = '挑战结束';
    if (won) {
        title = '金钟长鸣';
        if (r.mode === 'story') title = r.name + ' · 通关';
        else if (more) title = `第 ${r.index + 1} 轮通过`;
    }
    let best = records[r.mode];
    if (r.mode === 'story') best = records.story[r.index];
    let caption = won ? '铃阵已破' : r.reason;
    if (best) caption += `    ·    最高 ${best}`;
    if (!state.saved) caption = '存档失败，本次进度仅在游戏内保留';
    panel(ctx, title, caption, 180, 338);
    lettering(ctx, r.score, 200, 307, 36, cream);
    label(ctx, `碎铃 ${r.broken}     ·     最高 ${r.peak} 连击`, 200, 345, 14, gold, 500);
}

function overlay(ctx, art, state) {
    const { panel: current, round: r, records } = state;
    if (current === 'home') {
        diamond(ctx, 200, 666, 3.5);
        if (!state.saved) label(ctx, '存档失败，当前设置仅本次有效', 200, 695, 12, cream);
        return;
    }
    if (current === 'levels')
        panel(
            ctx,
            '烟雨江南',
            `闯关模式   ·   已通过 ${records.story.filter(Boolean).length} / ${levels.length} 关`,
            134,
            435
        );
    if (current === 'help') help(ctx, art);
    if (current === 'draft') {
        const row = `第 ${r.index + 1} / ${waveCount} 轮    ·    选一项强化，保留到本局结束`;
        panel(ctx, '肉鸽模式', row, 136, 427);
    }
    if (current === 'pause') {
        panel(ctx, '暂停', '左右滑动接珠，越靠鼓边弹得越斜', 171, 362);
        const text = r.powers.map((key) => skills[key].name).join(' · ');
        let tip = '千响蓄满后，接珠触发穿透';
        if (r.goal === 'gold') tip = '金钟要用发射或接回的光珠敲响';
        label(ctx, text || tip, 200, 282, 12.5, gold, 500);
        if (r.mode === 'story') label(ctx, '重开将从本关开始', 200, 446, 13, mist, 500);
        if (r.mode === 'rogue') label(ctx, '重开将清空本局强化', 200, 446, 13, mist, 500);
        if (r.mode === 'endless') label(ctx, '风铃越过红线，挑战结束', 200, 446, 13, mist, 500);
    }
    if (current === 'won' || current === 'lost') result(ctx, state);
}

export function paint(ctx, scene, art, state) {
    ctx.save();
    const { round, panel: current } = state;
    background(ctx, scene, art, current === 'home');
    if (!art) {
        label(
            ctx,
            state.failed ? '加载失败，轻触重试' : '千响 · 加载中',
            scene.view.width / 2,
            scene.view.height / 2,
            18,
            gold
        );
        ctx.restore();
        return;
    }
    ctx.translate(scene.left, scene.top);
    ctx.scale(scene.scale, scene.scale);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (round && current !== 'draft') fieldView(ctx, state, art);
    if (current && current !== 'home') {
        ctx.fillStyle = '#0010169c';
        ctx.fillRect(
            -scene.left / scene.scale,
            -scene.top / scene.scale,
            scene.view.width / scene.scale,
            scene.view.height / scene.scale
        );
        if (!round || current === 'draft') sprite(ctx, art, 'logo', 200, 72, 110);
    }
    overlay(ctx, art, state);
    for (const item of controls(state)) drawButton(ctx, art, state, item);
    ctx.restore();
}
