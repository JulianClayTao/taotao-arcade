import { oval, finish } from '../../../utils/canvas.js';

const jade = '#66ffdf';

// 连消时从槽中两个同款物件连到下一个爆点。
function connect(ctx, start, end, side, t) {
    const x = (start.x + end.x) / 2 + side * 54;
    const y = (start.y + end.y) / 2;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(start.x, start.y - 18);
    ctx.quadraticCurveTo(x, y, end.x, end.y);
    finish(ctx, null, '#10efb778', 6);
    finish(ctx, null, '#eafffd', 2);
    const a = 1 - t;
    const px = a * a * start.x + 2 * a * t * x + t * t * end.x;
    const py = a * a * (start.y - 18) + 2 * a * t * y + t * t * end.y;
    ctx.shadowColor = jade;
    ctx.shadowBlur = 9;
    oval(ctx, px, py, 5, 5, '#fffbd4');
    ctx.restore();
}

export function drawRelay(ctx, poses, relay) {
    const { step, progress } = relay;
    const target = poses.get(step.tile.id);
    for (const [i, tile] of step.pair.entries()) {
        const from = poses.get(tile.id);
        connect(ctx, from, target, i === 0 ? -1 : 1, progress);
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
