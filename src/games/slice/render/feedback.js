import { tools, toolX, center } from './layout.js';
import { introItems } from '../config/themes.js';
import { missionText } from '../utils/mission.js';
import { box, line, oval, label, gradient } from '../../../utils/canvas.js';

function halo(ctx, p, time, strong) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rz || 0);
    const s = p.scale || 1;
    ctx.scale(s, s);
    const pulse = 0.5 + 0.5 * Math.sin(time * 5);
    ctx.shadowColor = strong ? '#ffc335' : '#83ffdb';
    ctx.shadowBlur = strong ? 12 + 8 * pulse : 5;
    box(ctx, -20, -24, 40, 48, 7, null, strong ? '#ffae31' : '#5ff7d9', strong ? 3.4 : 1.7);
    box(ctx, -20, -24, 40, 48, 7, null, strong ? '#ffffca' : '#bafff5', 1.2);
    if (strong) {
        const a = time * 2.4;
        const x = Math.cos(a),
            y = Math.sin(a);
        const k = 1 / Math.max(Math.abs(x), Math.abs(y));
        ctx.translate(x * 20 * k, y * 24 * k);
        line(ctx, [-8, 0, 8, 0], '#ffffd0', 1.6);
        line(ctx, [0, -8, 0, 8], '#fffbc1', 1.6);
        oval(ctx, 0, 0, 2.6, 2.6, '#fff');
    }
    ctx.restore();
}

export function drawFocus(ctx, state, poses, time, preview, focus) {
    if (focus && !state.screen) {
        ctx.save();
        ctx.translate(focus.x, focus.y);
        ctx.rotate(focus.rz);
        const width = Math.max(0.15, Math.abs(Math.cos((focus.flip ?? 1) * Math.PI)));
        ctx.scale(focus.scale * width, focus.scale);
        ctx.shadowColor = '#ffae29';
        ctx.shadowBlur = 9;
        box(ctx, -20, -24, 40, 48, 7, null, '#ffe587', 2);
        ctx.restore();
    }
    if (state.turn || state.reveal || state.screen || state.pouring < 0.76) return;
    if (preview) {
        for (const id of preview.pair) halo(ctx, poses.get(id), time, true);
        halo(ctx, poses.get(preview.center), time, true);
        return;
    }
    const held = new Set();
    const ready = new Set();
    for (const t of state.board.tray) {
        if (held.has(t.kind)) ready.add(t.kind);
        held.add(t.kind);
    }
    for (const t of state.board.tray) {
        const pose = poses.get(t.id);
        if (ready.has(t.kind) && pose?.z === 10) halo(ctx, pose, time, false);
    }
    if (state.guide !== null) {
        const p = poses.get(state.guide);
        if (p) halo(ctx, p, time, true);
    }
}

function drawClock(ctx, state, layout) {
    const y = (layout.cy - layout.ry + 62) * 0.5;
    const seconds = Math.ceil(state.left);
    const value =
        String(Math.floor(seconds / 60)).padStart(2, '0') +
        ':' +
        String(seconds % 60).padStart(2, '0');
    const ink = seconds <= 10 ? '#ff9369' : '#ffe7a1';
    box(
        ctx,
        142,
        y - 15,
        106,
        30,
        15,
        gradient(ctx, y - 15, y + 15, '#123837', '#061b2a'),
        ink,
        1.3
    );
    oval(ctx, 163, y, 8.2, 8.2, null, ink, 1.6);
    line(ctx, [163, y - 5, 163, y, 166, y + 2], ink, 1.4);
    line(ctx, [160, y - 11, 166, y - 11], ink, 1.5);
    ctx.font = 'bold 20px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = ink;
    ctx.fillText(value, 205, y + 0.7);
}

export function drawMeters(ctx, layout, state) {
    ctx.save();
    box(ctx, 84, 6, 60, 25, 12, '#0b2933d9', '#e8bc71', 1);
    label(ctx, '换主题', 114, 18.5, 13, '#ffeab2', 600);
    if (state.left !== null) drawClock(ctx, state, layout);
    const y = layout.toolY;
    for (let i = 0; i < tools.length; i++) {
        const x = toolX(i);
        const count = state.uses[tools[i]];
        if (!count) oval(ctx, x, y, 24, 24, '#061529aa');
        oval(ctx, x + 17, y + 14, 9, 9, '#103936', '#eabc6e', 1.25);
        label(ctx, count, x + 17, y + 14, 12, '#fff5c6');
    }
    const board = state.turn?.board || state.board;
    label(ctx, '剩 ' + (board.tiles.length + board.tray.length) + ' 张', 302, 18, 13, '#ffe7ad');
    ctx.restore();
}

function guideText(state) {
    if (state.reveal) {
        if (!state.reveal.shown) return '盲选揭晓';
        if (state.reveal.result.steps[0].pair.length) return '凑齐三张！立即引爆';
        return '翻开入槽';
    }
    if (state.notice) return state.notice;
    const { board, guide, intro } = state;
    if (intro) {
        const [first, second, third] = introItems(state.theme);
        const lines = [
            '先收两张' + first,
            '再收一张' + first,
            '接着收两张' + second,
            '再收一张' + second,
            '现在收三张' + third,
            '再收一张' + third,
            '按住金边' + third + '，看看能炸到哪里'
        ];
        return lines[board.tray.length];
    }
    if (guide !== null) return '试试发光的牌';
    const hasPair = new Set(board.tray.map((t) => t.kind)).size < board.tray.length;
    if (board.tray.length === 6) {
        if (hasPair) return '只剩一格，按住第三张选爆点';
        return state.uses.undo ? '六张都不同，先撤回一步' : '六张都不同，已无法配成三张';
    }
    if (!state.started && board.level === 1) return '十二种花色，先找齐一组再收牌';
    if (board.tray.length === 0) return '记住青圈牌的落点，反扣后还能拿';
    if (board.tray.length === 1) return '点牌收进卡槽，第三张决定爆点';
    if (hasPair) return '按住第三张选爆点，滑开可换';
    return '卡槽  ' + board.tray.length + ' / 7    ·    ' + state.score + ' 分';
}

export function landingText(step) {
    const parts = [];
    if (step.flipped.length) parts.push('翻开 ' + step.flipped.length + ' 张');
    if (step.covered.length) parts.push('反扣 ' + step.covered.length + ' 张');
    return parts.join('  ·  ');
}

function blastTip(area) {
    let effect = '随机翻面';
    if (area.edge) effect = '边缘少飞散';
    else if (area.high) effect = '高堆易坍塌';
    else if (area.dense) effect = '暗牌易堆叠';
    else if (area.bright) effect = '明牌易反扣';
    if (!area.dark) return effect + '  ·  附近没有暗牌';
    const target = area.focus === null ? '无必翻' : '必翻 1 张';
    return effect + '  ·  暗牌 ' + area.dark + ' 张  ·  ' + target;
}

export function drawMessage(ctx, state, layout, preview, memory) {
    if (state.screen) return;
    const y = (layout.cy + layout.ry + layout.trayY - 28) * 0.5;
    let text = guideText(state);
    if (state.turn) {
        const wave = state.turn.result.steps[state.turn.index];
        text = '三张合一';
        if (state.turn.index) text = '新露出的牌触发连爆';
        if (wave.area.wave === 2) text = '二连爆  ·  扩大范围，多翻两张';
        if (wave.area.wave === 3) text = '三连爆  ·  震开牌堆，减少反扣';
        if (state.turn.age >= state.turn.impact) text = landingText(wave) || text;
        if (memory && memory.glow > 0.15) text = '记住青圈里的牌和落点';
    }
    let detail = '';
    if (preview) {
        text = '松手引爆  ·  滑开取消';
        detail = blastTip(preview);
    } else if (state.board.level === 1 && !state.turn && !state.reveal) {
        detail = missionText(state);
    } else if (!state.started) {
        detail = '露出就能点 · 点背面盲选 · 爆炸随机翻面';
    }
    ctx.save();
    ctx.translate(center, y);
    ctx.scale(166, detail ? 36 : 30);
    const shade = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    shade.addColorStop(0, '#061729de');
    shade.addColorStop(0.58, '#061729b6');
    shade.addColorStop(1, '#06172900');
    ctx.fillStyle = shade;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
    if (preview) {
        box(ctx, center - 111, y - 25, 222, 50, 12, '#051b27ee', '#efc67695', 1);
        for (const side of [-1, 1]) {
            const x = center + side * 111;
            line(ctx, [x, y - 6, x + 4, y, x, y + 6, x - 4, y, x, y - 6], '#f0c878', 1.4);
        }
    }
    ctx.save();
    ctx.shadowColor = '#08121b';
    ctx.shadowBlur = 4;
    label(ctx, text, center, detail ? y - 8 : y, detail ? 17 : 15, '#fff0c4', 650);
    if (detail) label(ctx, detail, center, y + 12, 12, '#ffe8b5', 500);
    ctx.restore();
}
