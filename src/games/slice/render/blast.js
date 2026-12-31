import { center } from './layout.js';
import { box, line, oval, label, finish } from '../../../utils/canvas.js';

const gold = '#ffcf59';
const jade = '#66ffdf';

// 爆点和落牌都可能偏离格心，直接描出每张牌的范围，避免用一个大圆误指旁边的牌。
function mark(ctx, pose, inner, pulse) {
    ctx.save();
    ctx.translate(pose.x, pose.y);
    ctx.rotate(pose.rz);
    ctx.scale(pose.scale, pose.scale);
    if (inner) {
        ctx.shadowColor = '#2affca';
        ctx.shadowBlur = 5 + 3 * pulse;
        box(ctx, -19, -22, 38, 45, 6, '#1feabd1d', jade, 1.6);
    } else {
        ctx.globalAlpha = 0.63 + 0.23 * pulse;
        for (const side of [-1, 1]) {
            ctx.save();
            ctx.scale(side, side);
            line(ctx, [-19, -12, -19, -18, -15, -22, -9, -22], '#003d40', 3.4);
            line(ctx, [-19, -12, -19, -18, -15, -22, -9, -22], jade, 1.9);
            ctx.restore();
        }
    }
    ctx.restore();
}

function lock(ctx, pose, pulse) {
    ctx.save();
    ctx.translate(pose.x, pose.y);
    ctx.save();
    ctx.rotate(pose.rz);
    ctx.scale(pose.scale, pose.scale);
    ctx.shadowBlur = 10 + pulse * 6;
    ctx.shadowColor = '#ff9e0f';
    box(ctx, -19, -23, 38, 46, 6, '#ffb20835', gold, 3);
    box(ctx, -19, -23, 38, 46, 6, null, '#fff9cf', 1.2);
    ctx.restore();
    box(ctx, -17, -9, 34, 18, 7, '#ffd978', '#804114', 1);
    label(ctx, '必翻', 0, 0.4, 12, '#482708', 800);
    ctx.restore();
}

// 金线从槽中两张同花色的牌汇向爆点；连消时缩短到落稳前的一瞬。
function connect(ctx, start, end, side, t, relay) {
    const x = (start.x + end.x) / 2 + side * 54;
    const y = (start.y + end.y) / 2;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(start.x, start.y - 18);
    ctx.quadraticCurveTo(x, y, end.x, end.y);
    finish(ctx, null, relay ? '#10efb778' : '#ffdb703b', relay ? 6 : 3);
    finish(ctx, null, relay ? '#eafffd' : '#ffed9dac', relay ? 2 : 0.9);
    const a = 1 - t;
    const px = a * a * start.x + 2 * a * t * x + t * t * end.x;
    const py = a * a * (start.y - 18) + 2 * a * t * y + t * t * end.y;
    ctx.shadowColor = relay ? jade : gold;
    ctx.shadowBlur = 9;
    oval(ctx, px, py, relay ? 5 : 2.5, relay ? 5 : 2.5, '#fffbd4');
    ctx.restore();
}

export function drawBlast(ctx, preview, poses, layout, age) {
    const p = poses.get(preview.center);
    const pulse = 0.5 + 0.5 * Math.cos(age * 5);
    ctx.save();
    ctx.globalAlpha = Math.min(1, age / 0.12);
    const shade = ctx.createRadialGradient(p.x, p.y, 26, p.x, p.y, 153);
    shade.addColorStop(0, '#03162400');
    shade.addColorStop(0.47, '#03162416');
    shade.addColorStop(1, '#01142295');
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, center * 2, layout.height);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const id of preview.outer) mark(ctx, poses.get(id), false, pulse);
    for (const id of preview.inner) {
        if (id !== preview.focus) mark(ctx, poses.get(id), true, pulse);
    }
    for (const [i, id] of preview.pair.entries()) {
        connect(ctx, poses.get(id), p, i === 0 ? -1 : 1, (age * 1.2) % 1, false);
    }
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(age * 0.69);
    for (let i = 0; i < 4; i++) {
        ctx.rotate(Math.PI * 0.5);
        ctx.beginPath();
        ctx.arc(0, 0, 36 + pulse * 2, -0.42, 0.42);
        finish(ctx, null, '#a0450bbb', 4);
        finish(ctx, null, '#ffeb94', 2);
        line(ctx, [45, -4, 40, 0, 45, 4], '#fff5c4', 2);
    }
    ctx.restore();
    if (preview.focus !== null) lock(ctx, poses.get(preview.focus), pulse);
    ctx.restore();
}

export function drawRelay(ctx, poses, relay) {
    const { step, progress } = relay;
    const target = poses.get(step.tile.id);
    for (const [i, tile] of step.pair.entries()) {
        const from = poses.get(tile.id);
        connect(ctx, from, target, i === 0 ? -1 : 1, progress, true);
    }
    oval(
        ctx,
        target.x,
        target.y,
        30 + 14 * (1 - progress),
        30 + 14 * (1 - progress),
        null,
        jade,
        2
    );
}
