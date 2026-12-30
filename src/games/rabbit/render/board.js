import { flower } from './meadow.js';
import { bush, carrot, rabbit, cottage } from './pieces.js';
import { tileSize, boardSize } from '../utils/layout.js';
import { box, line, oval, finish, gradient } from '../../../utils/canvas.js';

function frame(ctx) {
    const size = boardSize + 26;
    const wood = gradient(ctx, -12, boardSize + 10, '#ffc675', '#db8c43');
    box(ctx, -14, -2, size + 2, size + 4, 25, 'rgba(74, 105, 45, 85)');
    box(ctx, -13, -5, size, size + 2, 24, '#bb6939', '#803f26', 3);
    box(ctx, -13, -13, size, size, 24, wood, '#89462b', 3);
    box(ctx, -10, -10, size - 6, size - 6, 21, null, '#ffdd91', 3);
    box(ctx, -3, -3, boardSize + 6, boardSize + 6, 14, '#699036', '#965622', 3);
    for (const x of [0, boardSize]) {
        for (const y of [0, boardSize]) {
            oval(ctx, x, y, 4.8, 4.8, '#934f28');
            oval(ctx, x, y - 1, 3.1, 3.1, '#ffe18e');
        }
    }
}

function pond(ctx, x, y, cell) {
    box(ctx, x - 33, y - 33, 66, 66, 10, '#287f9e');
    box(ctx, x - 33, y - 29, 66, 62, 9, gradient(ctx, y - 30, y + 32, '#3eb6e2', '#6ce8ef'));
    for (const [dx, dy, length] of [
        [-27, -19, 16],
        [-3, -19, 6],
        [7, 19, 17],
        [-14, 6, 9]
    ]) {
        line(ctx, [x + dx, y + dy, x + dx + length, y + dy], '#cbfafa', 2.6);
    }
    const direction = cell % 2 ? 1 : -1;
    ctx.save();
    ctx.translate(x + direction * 10, y - direction);
    oval(ctx, 0, 4, 15, 10, 'rgba(24, 135, 150, 136)');
    ctx.scale(1, 0.74);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, 15, 0.04, Math.PI * 1.78);
    ctx.closePath();
    finish(ctx, '#8cda52', '#3ba66a', 1.7);
    ctx.restore();
    if (cell % 2) flower(ctx, x + 5, y - 6, 7, '#ffcee1');
}

function lawn(ctx, x, y, cell) {
    const light = cell % 2 === 0;
    const turf = gradient(
        ctx,
        y - 33,
        y + 32,
        light ? '#cdf066' : '#b4e759',
        light ? '#aae450' : '#90d344'
    );
    box(ctx, x - 33, y - 33, 66, 66, 9, '#65b53c');
    box(ctx, x - 33, y - 33, 66, 62, 9, turf);
    line(ctx, [x - 24, y - 31, x + 24, y - 31], 'rgba(238, 255, 153, 136)', 2);
    const offset = cell % 3 === 0 ? -19 : 19;
    const dx = x + offset;
    const dy = y + (cell % 4 < 2 ? 16 : -14);
    line(ctx, [dx - 5, dy - 5, dx - 2, dy, dx, dy - 7], 'rgba(120, 188, 53, 170)', 2);
    line(ctx, [dx + 3, dy, dx + 6, dy - 4], 'rgba(120, 188, 53, 170)', 2);
    oval(ctx, x - offset, y - 11, 2.6, 1.8, 'rgba(255, 255, 153, 136)');
    if (cell % 7 === 1) flower(ctx, x - 17, y + 14, 4.5);
}

function center(cell, width) {
    return [((cell % width) + 0.5) * tileSize, (Math.floor(cell / width) + 0.5) * tileSize];
}

export function board(ctx, state) {
    const { round, hop, path } = state;
    frame(ctx);
    for (let cell = 0; cell < round.map.length; cell++) {
        const [x, y] = center(cell, round.width);
        if (round.map[cell] === '~') pond(ctx, x, y, cell);
        else lawn(ctx, x, y, cell);
    }
    for (const cell of path) {
        const [x, y] = center(cell, round.width);
        oval(ctx, x, y, 5, 5, '#fffde1', '#73ae43', 1.8);
    }
    for (let cell = 0; cell < round.map.length; cell++) {
        const [x, y] = center(cell, round.width);
        const tile = round.map[cell];
        if (round.remaining.has(cell)) {
            oval(ctx, x, y + 21, 16, 6, 'rgba(94, 128, 45, 102)');
            carrot(ctx, x, y, 0.92);
        }
        if (tile === '#') bush(ctx, x, y);
        if (tile === 'H') cottage(ctx, x, y, !round.remaining.size);
    }

    const [endX, endY] = center(round.at, round.width);
    const [startX, startY] = center(hop?.from ?? round.at, round.width);
    const t = hop?.progress ?? 1;
    const jump = Math.sin(t * Math.PI);
    const x = startX + (endX - startX) * t;
    const y = startY + (endY - startY) * t;
    oval(ctx, x, y + 23, 23 - jump * 4, 7, 'rgba(78, 114, 45, 112)');
    rabbit(ctx, x, y + 2 - jump * 15, jump);
    if (hop?.picked) {
        for (let i = 0; i < 6; i++) {
            const angle = (i * Math.PI) / 3;
            oval(
                ctx,
                endX + Math.cos(angle) * t * 34,
                endY + Math.sin(angle) * t * 34,
                4 * jump,
                4 * jump,
                '#fffacc'
            );
        }
    }
}
