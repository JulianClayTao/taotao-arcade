import { tools, toolX, center, fillSurface, titleBottom } from './layout.js';
import { levels, kindCount, extraSeconds, videoSeconds, challengeCount } from '../config/levels.js';
import { themes } from '../config/themes.js';
import { clearPercent } from '../utils/records.js';
import { box, line, oval, label, finish, gradient } from '../../../utils/canvas.js';
import { themeStyles } from '../config/themeStyles.js';

const confirmations = {
    confirmRestart: { button: '从第一关重来', tip: '重新开始后，本局进度无法恢复' },
    confirmHome: { button: '放弃并返回大厅', tip: '返回大厅后，下次挑战从第一关开始' }
};

const titles = {
    paused: '已暂停',
    lost: '七槽已满',
    timeout: '时间到',
    revived: '复活成功'
};

function revivalLabel(state) {
    const { revival, screen, demo, left } = state;
    const title = demo ? '模拟视频复活' : '看视频复活';
    const seconds = revival?.left ?? extraSeconds;
    if (screen === 'timeout') {
        if (revival?.returned)
            return (demo ? '模拟复活' : '看视频') + ' · 加' + seconds + '秒 腾两格';
        return title + ' · 加 ' + seconds + ' 秒';
    }
    if (revival && seconds > left)
        return (demo ? '模拟复活' : '看视频') + ' · 腾三格 补至' + seconds + '秒';
    return title + ' · 空出三格';
}

function menuItems(state) {
    const confirm = confirmations[state.screen];
    if (confirm) {
        return [
            ['cancelRestart', '取消，保留本局'],
            [state.screen, confirm.button]
        ];
    }
    if (state.screen === 'video') {
        return [['skip', state.demo ? '提前退出，不复活' : '取消等待，保留机会']];
    }
    if (state.screen === 'revived') return [['resume', '继续挑战']];
    if (state.screen === 'levels') return [['back', '返回']];
    const items = [];
    if (state.screen === 'lost' || state.screen === 'timeout') {
        if (state.canRevive) items.push(['revive', revivalLabel(state)]);
        const restart = state.restartLevel === 1 ? '重试第二关' : '再来一局';
        items.push(['restart', restart], ['levels', '选择难度']);
    } else {
        const challenge = state.board.level === 1;
        items.push(['resume', '继续游戏'], ['restart', challenge ? '从第一关重来' : '重新开始']);
        if (!challenge) items.push(['levels', '选择难度']);
        items.push(['sound', state.muted ? '音效 已关' : '音效 已开']);
    }
    items.push(['home', '返回大厅']);
    return items;
}

export function menuButtons(state, layout) {
    const middle = layout.height * 0.5;
    const buttons = [];
    const selecting = state.screen === 'levels';
    if (selecting) {
        for (let i = 0; i < levels.length; i++) {
            buttons.push({
                id: i,
                text: '第 ' + (i + 1) + ' 关  ·  ' + levels[i].name,
                x: center,
                y: middle - 86 + i * 104,
                w: 234,
                primary: state.restartLevel === i,
                disabled: i > state.unlocked
            });
        }
    }
    let start = middle + 5;
    if (state.screen === 'paused') start = middle - 28;
    else if (state.screen === 'video') start = middle + 104;
    else if (selecting) start = middle + 137;
    // 取消与暂停页的重开完全重合，确认避开重开和回大厅的整块热区。
    else if (confirmations[state.screen]) start = middle + 20;
    menuItems(state).forEach(([id, text], i) => {
        const y = start + i * 48;
        const share =
            id === 'home' &&
            state.canShare &&
            (state.screen === 'lost' || state.screen === 'timeout');
        if (id === 'sound' || share) {
            const music = state.musicMuted ? '音乐 已关' : '音乐 已开';
            buttons.push({ id, text, x: center - 62, y, w: 110 });
            buttons.push({
                id: share ? 'share' : 'music',
                text: share ? '分享挑战' : music,
                x: center + 62,
                y,
                w: 110
            });
            return;
        }
        const disabled = id === 'revive' && state.reviveReady === false;
        const w = id === 'revive' ? 258 : 234;
        buttons.push({ id, text, x: center, y, w, primary: !i && !selecting, disabled });
    });
    return buttons;
}

function buttonAt(buttons, x, y) {
    const item = buttons.find((p) => Math.abs(x - p.x) < p.w * 0.5 && Math.abs(y - p.y) < 22);
    return item && !item.disabled ? item.id : null;
}

function recoveryButtons(layout) {
    const y = layout.height * 0.5;
    return [
        { id: 'retry', text: '重试原局', x: center, y, w: 234, primary: true },
        { id: 'orchard', text: '先玩晴日果园', x: center, y: y + 52, w: 234 }
    ];
}

export function recoveryAt(layout, { x, y }) {
    return buttonAt(recoveryButtons(layout), x, y);
}

export function drawRecovery(ctx, layout, theme) {
    const style = themeStyles[theme];
    const y = layout.height * 0.5;
    panel(ctx, y - 134, y + 126, theme);
    label(ctx, '原局已保留', center, y - 91, 23, style.ink, 900);
    label(ctx, themes[theme].name + '暂时无法载入', center, y - 52, 16, style.ink, 600);
    for (const item of recoveryButtons(layout)) button(ctx, item, style);
    label(ctx, '果园临时挑战只记战绩，不覆盖原局', center, y + 96, 14, style.ink, 500);
}

export function fruitMenuAt(state, layout, x, y) {
    if (state.screen) return buttonAt(menuButtons(state, layout), x, y);
    if (!state.turn && !state.reveal && x >= 6 && x < 132 && y >= 0 && y < titleBottom)
        return 'pause';
    if (y >= 0 && Math.hypot(x - 366, y - 22) < 23) return 'pause';
    for (let i = 0; i < tools.length; i++) {
        if (Math.hypot(x - toolX(i), y - layout.toolY) < 31) return tools[i];
    }
    return null;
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

function drawMenuText(ctx, state, y, { ink, shadow }) {
    const { board, screen, canRevive } = state;
    const confirm = confirmations[screen];
    const title = confirm ? '放弃当前挑战？' : titles[screen];
    const { name, noun } = themes[state.theme];
    label(ctx, title, center, y - 106, 28, ink, 900);
    if (!confirm && screen !== 'lost' && screen !== 'timeout') {
        const subtitle =
            screen === 'revived'
                ? state.adMessage || '继续挑战'
                : name + '  ·  三个相同的' + noun + '就能引爆';
        label(ctx, subtitle, center, y - 70, 14, ink, 600);
        if (screen === 'revived' && state.revivePath?.length) {
            label(ctx, '跟着金圈消一组，不扣提示次数', center, y - 42, 14, ink, 600);
        }
        return;
    }

    // 槽内尚未消掉的物件也计入剩余数量。
    const remaining = board.tiles.length + board.tray.length;
    let progress = '清盘进度 ' + clearPercent(board) + '%  ·  还剩 ' + remaining + ' 个' + noun;
    if (remaining <= 9) progress += '  ·  只差 ' + Math.ceil(remaining / 3) + ' 组';
    label(ctx, progress, center, y - 72, 14, ink, 800);
    if (confirm) {
        label(ctx, confirm.tip, center, y - 42, 14, ink, 500);
        return;
    }
    if (!canRevive) return;

    let tip = '复活后会提示一组可消物件';
    if (screen === 'lost') tip = '最近收取的三个' + noun + '会放回盘中';
    else if (state.revival?.returned) tip = '放回最近收取的两件，留出三格';
    const message = state.saveFailed ? '请先重试存档，以免丢失复活奖励' : state.adMessage || tip;
    label(ctx, message, center, y - 50, 13, ink, 500);
    const rule = state.demo
        ? '本局限一次  ·  模拟观看 ' + videoSeconds + ' 秒'
        : '本局限一次  ·  完整观看广告后复活';
    label(ctx, rule, center, y - 31, 12, shadow, 600);
}

export function drawFruitMenu(ctx, state, layout) {
    const { screen, board, theme } = state;
    const style = themeStyles[theme];
    const { ink } = style;
    const { noun } = themes[theme];
    const y = layout.height * 0.5;
    const buttons = menuButtons(state, layout);
    const video = screen === 'video';
    const top = y - (video ? 163 : 201);
    const last = buttons[buttons.length - 1];
    const bottom = last ? last.y + 45 : y + 19;
    ctx.save();
    ctx.fillStyle = '#1e150f90';
    fillSurface(ctx, layout);
    panel(ctx, top, bottom, theme);
    if (screen === 'levels') {
        label(ctx, '选择难度', center, y - 151, 24, ink, 900);
        label(ctx, '27 个' + noun + '  ·  6 种  ·  不限时', center, y - 45, 14, ink, 500);
        const info = state.unlocked
            ? challengeCount +
              ' 个' +
              noun +
              '  ·  ' +
              kindCount +
              ' 种  ·  ' +
              levels[1].time / 60 +
              ' 分钟'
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
