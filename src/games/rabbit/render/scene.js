import { board } from './board.js';
import { flower, meadow } from './meadow.js';
import { carrot, rabbit } from './pieces.js';
import { panelButtons } from '../utils/layout.js';
import { levels } from '../config/levels.js';
import { box, line, oval, label, finish, gradient } from '../../../utils/canvas.js';

const ink = '#633c28';
const names = { levels: '选关', undo: '撤回', reset: '重来', back: '继续游戏', next: '下一关' };

function title(ctx, x, y) {
    ctx.save();
    ctx.translate(x, y);
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';
    ctx.font = '900 50px "Microsoft YaHei", "PingFang SC", sans-serif';
    for (const [i, char] of [...'小兔回家'].entries()) {
        ctx.save();
        ctx.translate((i - 1.5) * 56, Math.abs(i - 1.5) * 4);
        ctx.rotate((i - 1.5) * 0.065);
        ctx.lineWidth = 10;
        ctx.strokeStyle = '#754227';
        ctx.strokeText(char, 0, 4);
        ctx.strokeText(char, 0, 0);
        ctx.lineWidth = 1;
        ctx.fillStyle = i < 2 ? '#fffdf1' : gradient(ctx, -19, 17, '#fff28c', '#ffb631');
        ctx.strokeStyle = ctx.fillStyle;
        ctx.strokeText(char, 0, 0);
        ctx.fillText(char, 0, 0);
        ctx.restore();
    }
    carrot(ctx, 134, 8, 0.8);
    flower(ctx, -134, 11, 12);
    flower(ctx, -122, -8, 6, '#ffd1d0');
    ctx.restore();
}

function stats(ctx, x, y, round) {
    ctx.save();
    ctx.translate(x, y);
    box(ctx, -174, -21, 348, 46, 23, 'rgba(127, 150, 57, 113)');
    box(ctx, -174, -23, 348, 46, 23, '#fffbe9', '#a66b37', 2.2);
    for (const dx of [-54, 48]) line(ctx, [dx, -10, dx, 10], '#e3cf9d', 1.8);
    line(ctx, [-150, 10, -150, -10], ink, 3);
    ctx.beginPath();
    ctx.moveTo(-149, -10);
    ctx.lineTo(-134, -6);
    ctx.lineTo(-149, 0);
    ctx.closePath();
    finish(ctx, '#f5803e', '#ae5423', 1.6);
    label(ctx, `第 ${round.index + 1} 关`, -99, 1, 17, ink);
    carrot(ctx, -27, 1, 0.55);
    label(
        ctx,
        `${round.carrots.length - round.remaining.size} / ${round.carrots.length}`,
        11,
        1,
        18,
        ink
    );

    for (const i of [-1, 1]) {
        const dx = 74 + i * 5;
        const dy = i * 4;
        oval(ctx, dx, dy + 3, 4, 6, '#a36b3d', null, 0, i * 0.26);
        oval(ctx, dx + i * 2, dy - 5, 3.5, 2.6, '#a36b3d');
    }
    const left = round.limit - round.history.length;
    label(ctx, `剩 ${left} 步`, 122, 1, 17, left <= 3 ? '#c34324' : ink);
    ctx.restore();
}

function icon(ctx, action, x, y, color) {
    ctx.save();
    ctx.translate(x, y);
    if (action === 'levels') {
        for (const dx of [-10, 1]) {
            for (const dy of [-10, 1]) box(ctx, dx, dy, 9, 9, 2, color);
        }
    } else if (action === 'undo') {
        ctx.beginPath();
        ctx.moveTo(-9, -4);
        ctx.lineTo(3, -4);
        ctx.bezierCurveTo(13, -4, 13, 9, 2, 9);
        ctx.lineTo(-3, 9);
        finish(ctx, null, color, 3.5);
        line(ctx, [-4, -10, -10, -4, -4, 2], color, 3.5);
    } else {
        ctx.beginPath();
        ctx.arc(0, 0, 9, Math.PI * 1.1, Math.PI * 2.83);
        finish(ctx, null, color, 3.5);
        line(ctx, [-9, -10, -9, -2, -2, -3], color, 3.5);
    }
    ctx.restore();
}

function drawButton(ctx, item, text, { disabled = false, primary = false, withIcon = false } = {}) {
    const { x, y, width, height, id } = item;
    const left = x - width / 2;
    const top = y - height / 2;
    const radius = 18;
    const face = primary ? gradient(ctx, top, top + height, '#ffdf61', '#ffaf38') : '#fff8de';
    const color = disabled ? '#8d9472' : ink;
    box(ctx, left, top + 5, width, height, radius, '#b8793c', '#875127', 2.4);
    box(ctx, left, top, width, height, radius, disabled ? '#e1e8c0' : face, '#875127', 2.4);
    line(ctx, [left + 15, top + 4, left + width - 15, top + 4], primary ? '#fff49a' : '#ffffff', 2);
    if (withIcon) icon(ctx, id, x - 23, y, color);
    label(ctx, text, x + (withIcon ? 14 : 0), y + 1, 18, color);
}

function panel(ctx, scene, state) {
    const { middleX: x, middleY: y } = scene;
    const { panel, round, best } = state;
    const won = panel === 'win';
    const last = round.index === levels.length - 1;
    const select = panel === 'levels';
    const h = select ? 324 : 260;
    box(ctx, x - 166, y - h / 2 + 7, 332, h, 28, '#ad6d36', ink, 3);
    box(ctx, x - 166, y - h / 2, 332, h, 28, '#fff8dc', ink, 3);
    if (select) {
        label(ctx, '选择关卡', x, y - 119, 26, ink);
    } else {
        rabbit(ctx, x, y - 102, 0);
        let header = '步数用完了';
        if (won) header = last ? '全部通关！' : '小兔到家啦！';
        label(ctx, header, x, y - 46, 27, ink);
        let summary = '撤回一步，换条路试试';
        if (won) summary = `用了 ${round.history.length} 步   ·   最佳 ${best[round.index]} 步`;
        label(ctx, summary, x, y - 4, 17, '#987044');
        if (!state.saved) label(ctx, '存储不可用，进度仅本次有效', x, y + 24, 13, '#b85030');
    }
    for (const button of panelButtons(scene, panel)) {
        const { id } = button;
        if (typeof id === 'number') {
            drawButton(ctx, button, `${id + 1}`, {
                disabled: id > best.length,
                primary: id === round.index
            });
            if (best[id]) flower(ctx, button.x + 24, button.y - 19, 8, '#ffcb41');
        } else {
            let text = names[id];
            if (id === 'next' && last) text = '返回选关';
            if (id === 'undo') text = '撤回一步';
            drawButton(ctx, button, text, { primary: id !== 'reset' });
        }
    }
}

export function paint(ctx, scene, state) {
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    meadow(ctx, scene.view);
    ctx.save();
    ctx.translate(scene.left, scene.top);
    ctx.scale(scene.scale, scene.scale);
    title(ctx, scene.titleX, scene.titleY - 5);
    if (!state.message || state.panel) {
        label(ctx, '点格子或滑动，收齐萝卜再回家', scene.titleX, scene.titleY + 47, 16, '#235e56');
    }
    stats(ctx, scene.titleX, scene.statsY, state.round);
    ctx.save();
    ctx.translate(scene.boardX, scene.boardY);
    board(ctx, state);
    ctx.restore();

    for (const item of scene.controls) {
        drawButton(ctx, item, names[item.id], {
            withIcon: true,
            disabled: item.id === 'undo' && !state.round.history.length,
            primary: item.id === 'reset'
        });
    }
    ctx.restore();
    if (state.panel) {
        ctx.fillStyle = 'rgba(31, 52, 41, 0.44)';
        ctx.fillRect(0, 0, scene.view.width, scene.view.height);
    }
    ctx.translate(scene.left, scene.top);
    ctx.scale(scene.scale, scene.scale);
    if (state.panel) panel(ctx, scene, state);
    if (state.message) {
        const x = state.panel ? scene.middleX : scene.titleX;
        const y = state.panel ? scene.middleY : scene.titleY + 47;
        box(ctx, x - 145, y - 17, 290, 34, 17, '#493622');
        label(ctx, state.message, x, y + 1, 15, '#fffbe5');
    }
}
