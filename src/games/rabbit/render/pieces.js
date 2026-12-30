import { flower } from './meadow.js';
import { box, line, oval, finish, gradient } from '../../../utils/canvas.js';

export function carrot(ctx, x, y, scale = 1) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.rotate(0.54);
    const outline = '#9f491d';
    for (const angle of [-0.8, 0, 0.8]) {
        ctx.save();
        ctx.translate(0, -9);
        ctx.rotate(angle);
        oval(ctx, 0, -10, 5.4, 12, '#61c735', '#2e812a', 2);
        oval(ctx, -1, -14, 2, 5, '#baf343');
        ctx.restore();
    }
    ctx.beginPath();
    ctx.moveTo(-14, -4);
    ctx.bezierCurveTo(-16, -18, 16, -18, 14, -4);
    ctx.bezierCurveTo(13, 6, 6, 24, 0, 27);
    ctx.bezierCurveTo(-6, 28, -13, 8, -14, -4);
    ctx.closePath();
    finish(ctx, gradient(ctx, -12, 25, '#ffb321', '#ff6212'), outline, 2.3);
    oval(ctx, -7, -5, 3.1, 5.4, '#ffe476', null, 0, 0.55);
    line(ctx, [6, 0, 12, -1], '#d95a13', 2.3);
    line(ctx, [-10, 7, -4, 7], '#dc5711', 2);
    line(ctx, [2, 15, 6, 14], '#da5613', 2);
    ctx.restore();
}

export function rabbit(ctx, x, y, jump) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1 - jump * 0.06, 1 + jump * 0.06);
    const edge = '#703f30';
    for (const side of [-1, 1]) {
        ctx.save();
        ctx.translate(side * 9, -12);
        ctx.rotate(side * (0.24 + jump * 0.18));
        oval(ctx, 0, -14, 7.9, 17, '#fffdf6', edge, 2.6);
        oval(ctx, 0, -14, 3.9, 11, '#ffadad');
        ctx.restore();
    }

    oval(ctx, 0, 13, 15.5, 14, '#fffbec', edge, 2.4);
    oval(ctx, -9, 24, 7, 4.6, '#fff8ec', edge, 2);
    oval(ctx, 9, 24, 7, 4.6, '#fff8ec', edge, 2);
    line(ctx, [7, 9, 19, 18, 19, 11, 9, 7], '#126785', 4);
    line(ctx, [7, 9, 19, 16, 18, 11, 9, 7], '#3ec6ec', 3);
    oval(ctx, 0, 9, 16, 7, '#41cce5', '#216c86', 2.4);
    oval(ctx, -13, 16, 5, 6, '#fffdf8', edge, 1.9, -0.5);
    oval(ctx, 13, 16, 5, 6, '#fffdf8', edge, 1.9, 0.5);

    ctx.beginPath();
    ctx.moveTo(0, -23);
    ctx.bezierCurveTo(17, -23, 21, -12, 23, -5);
    ctx.bezierCurveTo(29, 9, 14, 13, 0, 13);
    ctx.bezierCurveTo(-14, 13, -29, 9, -23, -5);
    ctx.bezierCurveTo(-21, -12, -17, -23, 0, -23);
    finish(ctx, gradient(ctx, -14, 12, '#fffefa', '#ffeedc'), edge, 2.6);
    for (const side of [-1, 1]) {
        oval(ctx, side * 14, 3, 5, 3.1, '#ffada2');
        oval(ctx, side * 9, -4, 3, 4.2, '#482b28');
        oval(ctx, side * 9 - 0.75, -5.6, 1.1, 1.2, 'white');
    }
    ctx.beginPath();
    ctx.moveTo(-4, 2);
    ctx.quadraticCurveTo(-2, 5.8, 0, 2);
    ctx.quadraticCurveTo(2, 5.8, 4, 2);
    finish(ctx, null, edge, 1.5);
    oval(ctx, 0, 0, 1.9, 1.45, '#a4574b');
    ctx.restore();
}

export function cottage(ctx, x, y, ready) {
    ctx.save();
    ctx.translate(x, y);
    if (ready) oval(ctx, 0, -3, 32, 32, '#fff99c');
    const brown = '#814733';
    box(ctx, 10, -25, 9, 19, 2, '#d18a57', brown, 2);
    box(ctx, 8, -27, 13, 5, 2, '#ffe5a7', brown, 2);
    box(ctx, -23, -6, 46, 30, 4, '#ffdf90', brown, 2.4);
    box(ctx, -20, -2, 40, 22, 2, '#fff1b7');
    box(ctx, -9, 2, 18, 22, 7, ready ? '#ffc53a' : '#b96d3e', brown, 2);
    oval(ctx, 4, 15, 1.75, 1.75, '#ffe387');
    for (const sign of [-1, 1]) {
        box(ctx, sign * 15 - 3, 6, 6, 8, 2, '#88def1', brown, 1.4);
        oval(ctx, sign * 20, 21, 7, 5, '#68b83c', '#3e8128', 1.7);
    }
    box(ctx, -12, 22, 24, 5, 2, '#ffd898', brown, 2);
    ctx.beginPath();
    ctx.moveTo(-27, -3);
    ctx.quadraticCurveTo(-22, -17, -6, -29);
    ctx.quadraticCurveTo(0, -34, 6, -29);
    ctx.quadraticCurveTo(22, -17, 27, -3);
    ctx.quadraticCurveTo(28, 4, 18, 0);
    ctx.quadraticCurveTo(13, 4, 8, 0);
    ctx.quadraticCurveTo(0, 4, -8, 0);
    ctx.quadraticCurveTo(-13, 4, -18, 0);
    ctx.quadraticCurveTo(-28, 4, -27, -3);
    finish(ctx, gradient(ctx, -30, 1, '#ff9d55', '#e94e32'), brown, 2.4);
    line(ctx, [-19, -10, -12, -19, -5, -24], '#ffbd7a', 3);
    oval(ctx, 1, -13, 6.5, 6.5, '#fff8bc', brown, 1.6);
    line(ctx, [1, -17, 1, -9], brown, 1.5);
    line(ctx, [-3, -13, 5, -13], brown, 1.5);
    ctx.restore();
}

export function bush(ctx, x, y) {
    oval(ctx, x, y + 7, 29, 18, '#267344');
    for (const [dx, dy, r] of [
        [0, -6, 20],
        [-14, 3, 15],
        [14, 4, 15],
        [0, 10, 15]
    ]) {
        oval(
            ctx,
            x + dx,
            y + dy,
            r,
            r,
            gradient(ctx, y + dy - r, y + dy + 9, '#9de442', '#2c9a46')
        );
        oval(ctx, x + dx - 6, y + dy - r + 7, 5, 2.5, '#c9f467', null, 0, -0.62);
    }
    flower(ctx, x - 3, y - 9, 7, '#ffb4c8');
    flower(ctx, x + 17, y + 3, 6);
    flower(ctx, x - 16, y + 9, 5, '#fff49b');
}
