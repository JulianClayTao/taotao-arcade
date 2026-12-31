import { center } from './layout.js';
import { actionAt, menuButtons, drawMenuText, menuButtonAt } from './interface.js';
import { levels, kindCount, videoSeconds } from '../config/levels.js';
import { themes } from '../config/themes.js';
import { box, line, oval, label, finish, gradient } from '../../../utils/canvas.js';
import { themeStyles } from '../config/themeStyles.js';

function fruitButtons(state, layout) {
    const buttons = menuButtons(state, layout);
    // 原有操作的纵坐标保持不变，返回大厅独占最后一行。
    if (['paused', 'won', 'lost', 'timeout'].includes(state.screen)) {
        const last = buttons[buttons.length - 1];
        buttons.push({ id: 'home', text: '返回大厅', x: last.x, y: last.y + 48, w: last.w });
    }
    return buttons;
}

export function fruitMenuAt(state, layout, x, y) {
    if (state.screen) return menuButtonAt(fruitButtons(state, layout), x, y);
    if (!state.turn && !state.reveal && x >= 6 && x < 106 && y >= 0 && y < 48) return 'pause';
    const id = actionAt(state, layout, x, y);
    return id === 'themes' ? null : id;
}

function ornament(ctx, x, y, direction, theme) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(direction, 1);
    const { rim, ink, shine } = themeStyles[theme];
    if (theme === 'workshop') {
        for (let i = 0; i < 8; i++) {
            ctx.rotate(Math.PI / 4);
            box(ctx, -2, -12, 4, 5, 1, ink);
        }
        oval(ctx, 0, 0, 9, 9, gradient(ctx, -9, 9, shine, rim), ink);
        oval(ctx, 0, 0, 4, 4, '#fcb538', ink);
    } else {
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(5, -16, 27, -11);
        ctx.quadraticCurveTo(18, 6, 0, 0);
        const fill =
            theme !== 'orchard'
                ? gradient(ctx, -13, 3, shine, rim)
                : gradient(ctx, -13, 3, '#c3e742', '#398025');
        finish(ctx, fill, ink, 0.8);
        line(ctx, [1, 0, 21, -9], '#ecf490', 1);
    }
    ctx.restore();
}

function panel(ctx, top, bottom, theme) {
    const { ink, rim, shine, paper, shade, trim } = themeStyles[theme];
    const height = bottom - top;
    ctx.save();
    ctx.shadowColor = '#230a01a1';
    ctx.shadowBlur = 25;
    ctx.shadowOffsetY = 11;
    box(ctx, 38, top + 4, 314, height, 29, ink);
    ctx.restore();
    box(ctx, 38, top, 314, height, 29, gradient(ctx, top, bottom, rim, ink), shine, 1.5);
    box(ctx, 43, top + 5, 304, height - 10, 24, gradient(ctx, top, bottom, paper, shade), trim, 2);
    box(ctx, 45, top + 7, 300, height - 15, 22, null, '#fffcdf', 2);
    for (const side of [-1, 1]) ornament(ctx, center + side * 103, top + 43, side, theme);
}

function button(ctx, item, style) {
    const { ink, raised, base, shadow, paper, shade, trim } = style;
    const { x, y, w, text, disabled, primary } = item;
    const left = x - w * 0.5;
    ctx.save();
    if (disabled) ctx.globalAlpha = 0.46;
    ctx.save();
    ctx.shadowColor = '#94420f62';
    ctx.shadowBlur = 4;
    ctx.shadowOffsetY = 2;
    box(ctx, left, y - 17, w, 38, 19, primary ? shadow : trim);
    ctx.restore();
    const fill = primary
        ? gradient(ctx, y - 19, y + 19, raised, base)
        : gradient(ctx, y - 19, y + 19, paper, shade);
    box(ctx, left, y - 20, w, 38, 19, fill, primary ? base : trim, 1);
    box(ctx, left + 1, y - 19, w - 2, 36, 18, null, primary ? '#ffdb7d' : '#fffbea', 1.2);
    ctx.shadowColor = primary ? shadow : '#fff8e7';
    ctx.shadowOffsetY = 1;
    label(ctx, text, x, y - 1, primary ? 17 : 15, primary ? '#fffdf0' : ink, 800);
    ctx.restore();
}

function levelTitle(ctx, level, y, { ink, rim }) {
    box(
        ctx,
        center - 76,
        y - 15,
        152,
        30,
        15,
        gradient(ctx, y - 15, y + 15, rim, ink),
        '#ffcd77',
        1.6
    );
    label(
        ctx,
        '第 ' + (level + 1) + ' 关  ·  ' + levels[level].name,
        center,
        y,
        15,
        '#fff2d1',
        800
    );
}

function drawVideo(ctx, state, y) {
    const { ink } = themeStyles[state.theme];
    label(ctx, state.demo ? '浏览器模拟视频' : '正在打开微信视频', center, y - 74, 24, ink, 800);
    const tip = state.demo ? '仅供试玩，不会播放真实广告' : '请完整观看激励视频';
    label(ctx, tip, center, y - 37, 14, ink, 500);
    if (!state.demo) {
        label(ctx, '若视频未打开，可取消后重试', center, y + 8, 14, ink, 600);
        return;
    }
    const age = Math.min(videoSeconds, state.video.age);
    label(ctx, Math.ceil(videoSeconds - age) + ' 秒后可复活', center, y + 8, 21, ink, 800);
    box(ctx, 94, y + 36, 202, 9, 4.5, '#e3b17b', '#fffadf', 1.5);
    const width = Math.max(9, (202 * age) / videoSeconds);
    box(ctx, 94, y + 36, width, 9, 4.5, gradient(ctx, y + 36, y + 45, '#ffaf25', '#ed5900'));
}

export function drawFruitMenu(ctx, state, layout) {
    const { screen, board, theme } = state;
    const style = themeStyles[theme];
    const { ink } = style;
    const { noun } = themes[theme];
    const y = layout.height * 0.5;
    const buttons = fruitButtons(state, layout);
    const video = screen === 'video';
    const top = y - (video ? 163 : 201);
    const last = buttons[buttons.length - 1];
    const bottom = last ? last.y + 45 : y + 19;
    ctx.save();
    ctx.fillStyle = '#1e150f90';
    ctx.fillRect(0, 0, 390, layout.height);
    panel(ctx, top, bottom, theme);
    if (screen === 'levels') {
        label(ctx, '选择难度', center, y - 151, 24, ink, 900);
        label(ctx, '27 个' + noun + '  ·  6 种  ·  不限时', center, y - 45, 14, ink, 500);
        const info = state.unlocked
            ? '129 个' + noun + '  ·  ' + kindCount + ' 种  ·  ' + levels[1].time / 60 + ' 分钟'
            : '通过第一关后解锁';
        label(ctx, info, center, y + 59, 14, ink, 500);
    } else {
        levelTitle(ctx, board.level, top + 43, style);
        if (video) drawVideo(ctx, state, y);
        else drawMenuText(ctx, state, y, style);
    }
    for (const item of buttons) button(ctx, item, style);
    ctx.restore();
}
