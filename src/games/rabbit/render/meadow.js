import { box, line, oval, finish, gradient } from '../../../utils/canvas.js';

export function flower(ctx, x, y, r, color = '#fffdf0') {
    for (let i = 0; i < 5; i++) {
        const angle = (Math.PI * 2 * i) / 5;
        oval(
            ctx,
            x + r * 0.6 * Math.cos(angle),
            y + r * 0.6 * Math.sin(angle),
            r * 0.48,
            r * 0.38,
            color,
            null,
            0,
            angle
        );
    }
    oval(ctx, x, y, r * 0.43, r * 0.43, '#ffba36');
}

function cloud(ctx, x, y, scale) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    const white = '#fffef1';
    box(ctx, -92, -11, 184, 30, 15, white);
    oval(ctx, -50, -10, 25, 23, white);
    oval(ctx, -9, -22, 40, 39, white);
    oval(ctx, 36, -14, 30, 26, white);
    oval(ctx, 71, 30, 23, 3, 'rgba(255,255,255,0.6)');
    ctx.restore();
}

function tree(ctx, x, y, size, bright) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size, size);
    oval(ctx, 2, 0, 45, 7, 'rgba(83, 127, 65, 64)');
    box(ctx, -7, -70, 14, 72, 6, '#a57245');
    const crown = gradient(
        ctx,
        -140,
        -28,
        bright ? '#c3ea56' : '#87d884',
        bright ? '#4aaf5d' : '#329b73'
    );
    oval(ctx, 0, -83, 43, 61, crown);
    oval(ctx, -17, -112, 12, 22, 'rgba(255, 255, 188, 85)', null, 0, 0.48);
    oval(ctx, 10, -125, 6, 4, 'rgba(255, 252, 182, 102)');
    line(ctx, [0, -10, 0, -63], '#896446', 6);
    line(ctx, [0, -34, -14, -50], '#896446', 5);
    line(ctx, [1, -26, 16, -42], '#896446', 5);
    ctx.restore();
}

function windmill(ctx, x, y) {
    ctx.save();
    ctx.translate(x, y);
    ctx.beginPath();
    ctx.moveTo(-24, 0);
    ctx.lineTo(-15, -70);
    ctx.lineTo(15, -70);
    ctx.lineTo(24, 0);
    ctx.closePath();
    finish(ctx, '#fff0c6');
    box(ctx, -7, -21, 14, 27, 6, '#b47953');
    ctx.beginPath();
    ctx.moveTo(-25, -62);
    ctx.lineTo(0, -94);
    ctx.lineTo(25, -62);
    ctx.closePath();
    finish(ctx, '#ee8660');
    ctx.translate(0, -62);
    ctx.rotate(-0.58);
    for (let i = 0; i < 4; i++) {
        line(ctx, [0, 0, 0, -59], '#b38357', 4);
        box(ctx, 0, -59, 10, 39, 2, '#fffdf1', '#d9aa71', 1.5);
        ctx.rotate(Math.PI / 2);
    }
    oval(ctx, 0, 0, 7, 7, '#a96c4d', '#fff1bc', 2);
    ctx.restore();
}

function fence(ctx, w) {
    ctx.save();
    ctx.rotate(-0.035);
    for (const y of [513, 539]) {
        box(ctx, -20, y, w + 40, 12, 4, '#dea05d');
        box(ctx, -20, y, w + 40, 7, 3, '#ffcf86');
    }
    for (let x = 18; x < w + 60; x += 83) {
        box(ctx, x, 496, 17, 67, 6, '#cb8b52');
        box(ctx, x, 493, 14, 67, 6, '#ffda91');
        for (const y of [516, 542]) oval(ctx, x + 7, y, 2.5, 2.5, '#b7824c');
    }
    ctx.restore();
}

function hillside(ctx, w, y, left, right, color) {
    ctx.beginPath();
    ctx.moveTo(0, left);
    ctx.bezierCurveTo(w * 0.35, left - 50, w * 0.55, y + 66, w, right);
    ctx.lineTo(w, 720);
    ctx.lineTo(0, 720);
    ctx.closePath();
    finish(ctx, color);
}

export function meadow(ctx, view) {
    const unit = view.height / 720;
    const w = view.width / unit;
    ctx.save();
    ctx.scale(unit, unit);
    ctx.fillStyle = gradient(ctx, 0, 440, '#7fd8fb', '#fffad0');
    ctx.fillRect(0, 0, w, 720);
    oval(ctx, w * 0.14, 144, 79, 79, 'rgba(255, 255, 229, 67)');
    oval(ctx, w * 0.14, 144, 59, 59, '#fff6b0');
    cloud(ctx, w * 0.09 - 26, 206, 1.06);
    cloud(ctx, w * 0.91 + 10, 113, 1.13);
    cloud(ctx, w * 0.69 + 52, 240, 0.57);
    cloud(ctx, w * 0.31 - 40, 78, 0.44);

    for (let i = 0; i < 3; i++) {
        const x = w * 0.76 + i * 25;
        const y = (w < 720 ? 45 : 154) + Math.sin(i * 4) * 16;
        ctx.beginPath();
        ctx.moveTo(x - 8, y);
        ctx.quadraticCurveTo(x - 3, y - 1, x, y + 5);
        ctx.quadraticCurveTo(x + 3, y - 1, x + 8, y);
        finish(ctx, null, '#5facc7', 2.7);
    }
    for (let x = -40; x < w + 100; x += 154) {
        oval(ctx, x, 491, 130, 167 + 41 * Math.cos(x * 0.03), '#91dabb');
        oval(ctx, x + 14, 505, 114, 154 + 30 * Math.cos(x * 0.06), '#72cbb1');
    }
    if (w > 840) windmill(ctx, w * 0.865, 409);
    hillside(ctx, w, 406, 400, 362, '#b4df71');
    for (let x = -4; x < w + 70; x += 48) {
        const wave = Math.sin(x * 0.038);
        tree(ctx, x, 453 + wave * 19, 0.46 + wave * 0.13, false);
    }
    hillside(ctx, w, 446, 444, 432, gradient(ctx, 415, 590, '#93d877', '#d4ee79'));
    if (w > 765) {
        tree(ctx, w * 0.047, 495, 1.52, false);
        tree(ctx, w * 0.119, 488, 0.98, true);
        tree(ctx, w * 0.95, 469, 1.37, true);
    }
    hillside(ctx, w, 546, 494, 493, gradient(ctx, 491, 690, '#e3ef81', '#99d94d'));
    fence(ctx, w);
    for (let i = 0; i < w / 9; i++) {
        const x = (i * 137) % w;
        const y = 560 + ((i * 43) % 150);
        const r = (y - 480) * 0.04;
        oval(ctx, x, y, r * 1.8, r * 0.33, 'rgba(123, 184, 77, 82)');
        if (i % 3 === 0) flower(ctx, x, y - r, r, i % 2 ? '#fffdf2' : '#ffe577');
        else line(ctx, [x - r * 0.6, y - r * 0.55, x, y, x + r * 0.5, y - r], '#81be47', 2.5);
    }
    for (const side of [0, 1]) {
        ctx.save();
        if (side) {
            ctx.translate(w, 0);
            ctx.scale(-1, 1);
        }
        const extent = Math.min(w * 0.24, 350);
        oval(ctx, 0, 737, extent, 83, '#3ba962');
        for (let x = extent; x >= -45; x -= 49) {
            const y = 654 + 110 * (x / extent) + Math.sin(x) * 12;
            oval(ctx, x, y, 65, 67, gradient(ctx, y - 67, y + 12, '#86d952', '#3ba962'));
            oval(ctx, x - 17, y - 49, 16, 7, 'rgba(206, 239, 112, 79)', null, 0, -0.48);
            flower(ctx, x + 6, y - 40, 11, x % 2 > 0 ? '#ffbac3' : '#fff6cf');
        }
        ctx.restore();
    }
    ctx.restore();
}
