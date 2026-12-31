import { paintFace } from './faces.js';
import { tools, toolX, center } from './layout.js';
import { levels, kindCount, extraSeconds, videoSeconds } from '../config/levels.js';
import { themes } from '../config/themes.js';
import { clearPercent } from '../utils/records.js';
import { box, label, gradient } from '../../../utils/canvas.js';

const confirmations = {
    confirmRestart: { button: '从第一关重来', tip: '重新开始后，本局进度无法恢复' },
    confirmHome: { button: '放弃并返回大厅', tip: '返回大厅后，下次挑战从第一关开始' }
};

const titles = {
    paused: '已暂停',
    won: '挑战成功',
    lost: '七槽已满',
    timeout: '时间到',
    revived: '复活成功'
};

function writing(ctx, value, y, size, color = '#ffedbc', weight = 700) {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = weight + ' ' + size + 'px KaiTi, STKaiti, "Songti SC", serif';
    ctx.fillStyle = color;
    ctx.fillText(value, center, y);
}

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
    if (state.screen === 'themes') return [['resume', '返回游戏']];
    if (state.screen === 'won' || state.screen === 'lost' || state.screen === 'timeout') {
        let restart = '再来一局';
        if (state.screen === 'won') restart = '再战一局';
        else if (state.restartLevel !== state.board.level) restart = '从第一关重来';
        const items = [
            ['restart', restart],
            ['levels', '选择难度']
        ];
        if (state.canRevive && state.screen !== 'won') {
            items.unshift(['revive', revivalLabel(state)]);
        }
        return items;
    }
    if (state.screen === 'levels') return [['back', '返回']];
    const challenge = state.board.level === 1;
    const items = [
        ['resume', '继续游戏'],
        ['restart', challenge ? '从第一关重来' : '重新开始']
    ];
    if (!challenge) items.push(['levels', '选择难度']);
    items.push(['sound', state.muted ? '音效已关  ·  点击开启' : '音效已开  ·  点击关闭']);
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
    if (state.screen === 'themes') {
        Object.keys(themes)
            .filter((key) => key !== 'lantern')
            .forEach((id, i) => {
                buttons.push({
                    id,
                    x: center,
                    y: middle - 103 + i * 84,
                    w: 268,
                    h: 76,
                    theme: true
                });
            });
    }
    const items = menuItems(state);
    items.forEach(([id, text], i) => {
        let y = middle - 28 + i * 48;
        if (state.screen === 'themes') y = middle + 154;
        else if (state.screen === 'video') y = middle + 104;
        else if (selecting) y = middle + 137;
        // 取消与暂停页的重开完全重合，确认避开重开和回大厅的整块热区。
        else if (confirmations[state.screen]) y = middle + 20 + i * 48;
        else if (state.screen !== 'paused' && items.length < 4) y += 33;
        const disabled = id === 'revive' && state.reviveReady === false;
        const w = id === 'revive' ? 258 : 234;
        buttons.push({ id, text, x: center, y, w, primary: !i && !selecting, disabled });
    });
    return buttons;
}

export function menuButtonAt(buttons, x, y) {
    const button = buttons.find(
        (p) => Math.abs(x - p.x) < p.w * 0.5 && Math.abs(y - p.y) < (p.h || 44) * 0.5
    );
    if (button && !button.disabled) return button.id;
    return null;
}

export function actionAt(state, layout, x, y) {
    if (state.screen) return menuButtonAt(menuButtons(state, layout), x, y);
    if (!state.turn && !state.reveal && Math.abs(x - 114) < 34 && y >= 0 && y < 39) return 'themes';
    if (Math.hypot(x - 366, y - 20) < 25) return 'pause';
    for (let i = 0; i < tools.length; i++) {
        if (Math.hypot(x - toolX(i), y - layout.toolY) < 31) return tools[i];
    }
    return null;
}

function themeRow(ctx, jade, p, active) {
    const { name, samples, task, target, reward } = themes[p.id];
    const { x, y, w, h } = p;
    const colors = { jade: '#105456', orchard: '#774120', workshop: '#253755' };
    box(
        ctx,
        x - w / 2,
        y - h / 2,
        w,
        h,
        14,
        colors[p.id],
        active ? '#ffe396' : '#c99b6380',
        active ? 2 : 1
    );
    for (const i of [0, 2, 1]) {
        ctx.save();
        ctx.translate(114 + (i - 1) * 25, y + (i === 1 ? 3 : -3));
        ctx.rotate((i - 1) * 0.25);
        ctx.scale(0.24, 0.24);
        ctx.translate(-76, -90);
        paintFace(ctx, jade, samples[i], p.id);
        ctx.restore();
    }
    const title = active ? name + '  ✓' : name;
    label(ctx, title, 245, y - 17, 18, '#fff0c2', 700);
    const goal = p.id === 'jade' ? task : task + ' ×' + target;
    label(ctx, goal, 245, y + 4, 13, '#fff3d6', 500);
    label(ctx, '奖励' + reward + ' +1', 245, y + 22, 12, '#ffcf7b', 600);
}

function drawVideo(ctx, state, y) {
    writing(ctx, state.demo ? '浏览器模拟视频' : '正在打开微信视频', y - 82, 23);
    const text = state.demo ? '仅供试玩，不会播放真实广告' : '请完整观看激励视频';
    label(ctx, text, center, y - 42, 14, '#ffe8bb', 500);
    if (!state.demo) {
        label(ctx, '若视频未打开，可取消后重试', center, y + 12, 14, '#ffe8bb', 500);
        return;
    }
    const left = Math.ceil(videoSeconds - state.video.age);
    label(ctx, left + ' 秒后可复活', center, y + 6, 19, '#ffdd8e');
    box(ctx, 94, y + 36, 202, 8, 4, '#02171e');
    const width = Math.max(8, (202 * state.video.age) / videoSeconds);
    box(ctx, 94, y + 36, width, 8, 4, '#ffdc88');
}

function subtitle(state, noun) {
    if (state.screen === 'revived') return state.adMessage || '继续挑战';
    if (state.screen === 'won') {
        const remaining = state.left === null ? '' : '  ·  余 ' + Math.ceil(state.left) + ' 秒';
        return state.score + ' 分' + remaining + '  ·  最高 ' + state.best + ' 连爆';
    }
    if (!noun) return '三消会随机翻开或反扣附近的牌';
    return themes[state.theme].name + '  ·  三个相同的' + noun + '就能引爆';
}

// 牌面版和主题版共用结算口径，槽内尚未消掉的物件也计入剩余数量。
export function drawMenuText(ctx, state, y, style) {
    const { board, screen, canRevive } = state;
    const confirm = confirmations[screen];
    const title = confirm ? '放弃当前挑战？' : titles[screen];
    const noun = style ? themes[state.theme].noun : '';
    const ink = style?.ink || '#ecdcb9';
    if (style) label(ctx, title, center, y - 106, 28, ink, 900);
    else {
        const heading = confirm || screen === 'paused' ? title : title.split('').join(' ');
        writing(ctx, heading, y - 106, 31, gradient(ctx, y - 121, y - 93, '#fffbee', '#f5c26d'));
    }
    if (!confirm && screen !== 'lost' && screen !== 'timeout') {
        label(ctx, subtitle(state, noun), center, y - 70, 14, ink, 600);
        if (screen === 'revived' && state.revivePath?.length) {
            const hint = noun ? '跟着金圈消一组，不扣提示次数' : '跟着亮牌消一组，不扣提示次数';
            label(ctx, hint, center, y - 42, 14, ink, 600);
        }
        return;
    }

    const remaining = board.tiles.length + board.tray.length;
    const unit = noun ? ' 个' + noun : ' 张牌';
    let progress = '清盘进度 ' + clearPercent(board) + '%  ·  还剩 ' + remaining + unit;
    if (remaining <= 9) progress += '  ·  只差 ' + Math.ceil(remaining / 3) + ' 组';
    label(ctx, progress, center, y - 72, 14, ink, 800);
    if (confirm) {
        label(ctx, confirm.tip, center, y - 42, 14, ink, 500);
        return;
    }
    if (!canRevive) return;

    let tip = '复活后会提示一组可消物件';
    if (screen === 'lost') tip = noun ? '最后三个' + noun + '会放回盘中' : '最后三张牌会放回盘中';
    else if (state.revival?.returned) tip = '最后两件放回盘中，给你留出三格';
    const message = state.saveFailed ? '请先重试存档，以免丢失复活奖励' : state.adMessage || tip;
    label(ctx, message, center, y - 50, 13, ink, 500);
    const rule = state.demo
        ? '本局限一次  ·  模拟观看 ' + videoSeconds + ' 秒'
        : '本局限一次  ·  完整观看广告后复活';
    label(ctx, rule, center, y - 31, 12, style?.shadow || '#ffcd76', 600);
}

export function drawMenu(ctx, state, layout, jade) {
    const { screen, board } = state;
    const y = layout.height * 0.5;
    ctx.fillStyle = '#020e1fa1';
    ctx.fillRect(0, 0, 390, layout.height);
    const bg = gradient(ctx, y - 198, y + 198, '#16504d', '#081d28');
    box(ctx, 39, y - 202, 312, 404, 32, bg, '#9e6326', 4);
    box(ctx, 39, y - 202, 312, 404, 32, null, '#ffe8ab', 2);
    box(ctx, 45, y - 196, 300, 392, 27, null, '#e4c88a73', 1);
    let title = '第 ' + (board.level + 1) + ' 关  ·  ' + levels[board.level].name;
    if (screen === 'levels') title = '选 择 难 度';
    if (screen === 'themes') title = '切换主题  ·  保留牌局';
    writing(ctx, title, y - (screen === 'themes' ? 165 : 156), 19);
    if (screen === 'themes') {
        const tip = state.earned
            ? '本局已领取  ·  ' + state.earned + ' +1'
            : '第二关目标奖励每局限领一次';
        label(ctx, tip, center, y + 118, 12, '#ffe0a2', 500);
    } else if (screen === 'video') drawVideo(ctx, state, y);
    else if (screen === 'levels') {
        label(ctx, '27 张  ·  6 种花色  ·  不限时', center, y - 46, 14, '#ffe8bb', 500);
        const challenge = state.unlocked
            ? `129 张  ·  ${kindCount} 种花色  ·  ${levels[1].time / 60} 分钟`
            : '通过第一关后解锁';
        label(ctx, challenge, center, y + 58, 14, '#ffe8bb', 500);
    } else drawMenuText(ctx, state, y);
    for (const p of menuButtons(state, layout)) {
        if (p.theme) {
            themeRow(ctx, jade, p, p.id === state.theme);
            continue;
        }
        const fill = p.primary
            ? gradient(ctx, p.y - 20, p.y + 20, '#fff1b6', '#e3a850')
            : '#0a2834ab';
        ctx.globalAlpha = p.disabled ? 0.4 : 1;
        box(ctx, p.x - p.w / 2, p.y - 19, p.w, 38, 18, fill, '#c79e5d', 1);
        label(ctx, p.text, p.x, p.y, p.primary ? 17 : 14, p.primary ? '#34220d' : '#ffe9b6', 600);
    }
    ctx.globalAlpha = 1;
}
