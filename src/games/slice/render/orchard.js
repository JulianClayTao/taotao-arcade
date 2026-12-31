import { box, line, oval, finish, gradient } from '../../../utils/canvas.js';

function gloss(ctx, x, y, size = 1) {
    oval(ctx, x, y, size * 10, size * 4.9, '#fffbe0ce', null, 0, -0.87);
    oval(ctx, x - 8 * size, y + 12 * size, size * 2.8, size * 2.8, '#ffffffaa');
}

function fruit(ctx, x, y, r, light, tone, dark) {
    const paint = ctx.createRadialGradient(x - r * 0.35, y - r * 0.36, 2, x, y, r);
    paint.addColorStop(0, light);
    paint.addColorStop(0.6, tone);
    paint.addColorStop(1, dark);
    ctx.save();
    ctx.shadowColor = '#69311660';
    ctx.shadowBlur = 4;
    ctx.shadowOffsetY = 3;
    finish(ctx, paint, dark, 3);
    ctx.restore();
    finish(ctx, null, '#fff5a38f', 1.4);
}

function leaf(ctx, x, y, angle, scale = 1) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.scale(scale, scale);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(8, -29, 48, -18);
    ctx.quadraticCurveTo(31, 14, 0, 0);
    finish(ctx, gradient(ctx, -22, 3, '#bddd2c', '#24802a'), '#346712', 2);
    line(ctx, [1, 0, 37, -15], '#e3ef8f', 2);
    ctx.restore();
}

export function apple(ctx) {
    ctx.beginPath();
    ctx.moveTo(76, 55);
    ctx.bezierCurveTo(30, 26, 3, 84, 35, 132);
    ctx.bezierCurveTo(49, 155, 59, 149, 76, 144);
    ctx.bezierCurveTo(96, 153, 110, 154, 125, 118);
    ctx.bezierCurveTo(148, 59, 106, 36, 76, 55);
    fruit(ctx, 76, 95, 58, '#ff8060', '#ed1d26', '#960422');
    ctx.beginPath();
    ctx.moveTo(78, 65);
    ctx.quadraticCurveTo(67, 37, 81, 25);
    finish(ctx, null, '#6f340a', 8);
    leaf(ctx, 76, 43, 0.14, 0.95);
    gloss(ctx, 44, 75, 1.38);
    oval(ctx, 104, 81, 7, 15, '#fff5ad3d', null, 0, -0.36);
}

export function watermelon(ctx) {
    ctx.translate(76, 38);
    for (const [r, fill] of [
        [108, '#105f27'],
        [103, '#64bd2b'],
        [95, '#efffad'],
        [90, '#f93747']
    ]) {
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, r, Math.PI / 3.18, Math.PI - Math.PI / 3.18);
        ctx.closePath();
        finish(ctx, fill, '#62220a4a', 1.4);
    }
    for (const [x, y] of [
        [0, 27],
        [-15, 49],
        [13, 51],
        [-30, 68],
        [0, 74],
        [29, 68]
    ]) {
        oval(ctx, x, y, 3.8, 6.8, '#431224', '#ffb88b', 1.3, -x / 61);
    }
    line(ctx, [-26, 57, -10, 26], '#ffa68e', 4);
}

export function orange(ctx) {
    ctx.translate(76, 93);
    oval(ctx, 0, 0, 58, 58);
    fruit(ctx, 0, 0, 58, '#ffbf28', '#ff9512', '#e2640b');
    oval(ctx, 0, 0, 51, 51, '#fff5bd');
    for (let i = 0; i < 8; i++) {
        ctx.rotate(Math.PI / 4);
        ctx.beginPath();
        ctx.moveTo(0, -9);
        ctx.lineTo(16, -43);
        ctx.quadraticCurveTo(0, -50, -16, -43);
        ctx.closePath();
        finish(ctx, gradient(ctx, -48, -5, '#ff7d00', '#ffbf19'), '#ff9906', 1.9);
        oval(ctx, -6, -35, 2.1, 5.4, '#fff8aac9', null, 0, -0.2);
    }
    leaf(ctx, 10, -52, -0.04, 0.85);
}

export function strawberry(ctx) {
    ctx.beginPath();
    ctx.moveTo(76, 151);
    ctx.bezierCurveTo(55, 146, 15, 93, 28, 68);
    ctx.bezierCurveTo(40, 40, 112, 39, 124, 68);
    ctx.bezierCurveTo(139, 98, 92, 148, 76, 151);
    fruit(ctx, 76, 94, 55, '#ff887c', '#fa264c', '#af0732');
    for (const [x, y] of [
        [45, 76],
        [65, 83],
        [87, 81],
        [107, 77],
        [55, 99],
        [77, 102],
        [99, 97],
        [67, 120],
        [87, 119],
        [77, 136]
    ]) {
        oval(ctx, x, y, 3.4, 5, '#ffe980', '#b72818', 1.5, (76 - x) / 70);
    }
    line(ctx, [76, 54, 90, 29], '#358516', 7);
    for (const angle of [-2.55, -1.76, 0.1, 0.68, 1.85]) leaf(ctx, 76, 52, angle, 0.7);
}

export function banana(ctx) {
    ctx.beginPath();
    ctx.moveTo(26, 100);
    ctx.bezierCurveTo(69, 115, 110, 70, 98, 37);
    ctx.lineTo(111, 30);
    ctx.bezierCurveTo(155, 91, 87, 158, 26, 111);
    ctx.closePath();
    fruit(ctx, 80, 79, 56, '#ffff81', '#fbb900', '#b36103');
    ctx.beginPath();
    ctx.moveTo(20, 125);
    ctx.bezierCurveTo(82, 134, 109, 94, 109, 53);
    ctx.lineTo(124, 48);
    ctx.bezierCurveTo(151, 117, 79, 168, 22, 136);
    ctx.closePath();
    fruit(ctx, 87, 97, 62, '#ffffac', '#ffd01e', '#d98504');
    ctx.beginPath();
    ctx.moveTo(35, 134);
    ctx.quadraticCurveTo(113, 144, 121, 68);
    finish(ctx, null, '#fff6a1', 4.8);
    line(ctx, [99, 37, 111, 30, 121, 47], '#64961b', 8);
    line(ctx, [19, 127, 22, 135], '#6c390c', 6);
}

export function cherry(ctx) {
    for (const x of [46, 105]) {
        ctx.beginPath();
        ctx.moveTo(85, 38);
        ctx.quadraticCurveTo(76, 68, x, 98);
        finish(ctx, null, '#557317', 6);
        const y = x === 46 ? 105 : 117;
        oval(ctx, x, y, 32, 31);
        fruit(ctx, x, y, 32, '#ff7097', '#d91044', '#750529');
        gloss(ctx, x - 13, y - 13, 0.82);
    }
    leaf(ctx, 83, 41, -2.61, 1.06);
    line(ctx, [85, 44, 99, 28], '#6f340a', 6);
}

export function pineapple(ctx) {
    for (const angle of [-2.21, -1.72, -1.1, -0.64, -0.18]) leaf(ctx, 76, 67, angle, 0.92);
    oval(ctx, 76, 107, 43, 47);
    fruit(ctx, 76, 107, 46, '#ffe749', '#f5ae0f', '#b75500');
    ctx.clip();
    for (let i = -3; i <= 3; i++) {
        for (const side of [-1, 1]) {
            const x = 76 + i * 25;
            line(ctx, [x - 50, 107 - side * 60, x + 50, 107 + side * 60], '#b86a00', 3.8);
            line(ctx, [x - 48, 107 - side * 60, x + 52, 107 + side * 60], '#fff3a1', 1.8);
        }
    }
}

function berry(ctx, x, y, r) {
    oval(ctx, x, y, r, r);
    fruit(ctx, x, y, r, '#93c6ff', '#2866dc', '#132567');
    ctx.save();
    ctx.translate(x + r * 0.06, y - r * 0.25);
    ctx.beginPath();
    for (let i = 0; i < 12; i++) {
        ctx.rotate(Math.PI / 6);
        ctx.lineTo(0, r * (i % 2 ? 0.27 : 0.51));
    }
    ctx.closePath();
    finish(ctx, '#15174d', '#91b7fe', 2);
    ctx.restore();
    gloss(ctx, x - r * 0.6, y - r * 0.28, r * 0.021);
}

export function blueberry(ctx) {
    leaf(ctx, 77, 66, -0.24, 1.04);
    berry(ctx, 53, 66, 36);
    berry(ctx, 99, 91, 36);
    berry(ctx, 56, 116, 35);
}

export function kiwi(ctx) {
    ctx.translate(76, 89);
    ctx.rotate(0.48);
    oval(ctx, 0, 0, 49, 61, '#824318', '#ad6816', 2);
    oval(ctx, 0, 0, 43, 55);
    fruit(ctx, 0, 0, 55, '#dcff68', '#9fda22', '#4f970b');
    for (let i = 0; i < 16; i++) {
        const angle = (Math.PI * i) / 8;
        const x = Math.sin(angle),
            y = Math.cos(angle);
        line(ctx, [x * 14, y * 19, x * 39, y * 49], '#e9ff947e', 3.7);
        oval(ctx, x * 21, y * 28, 2.8, 4.6, '#353412', null, 0, -angle);
    }
    oval(ctx, 0, 0, 13, 20, '#fff6bd');
}

export function pear(ctx) {
    line(ctx, [73, 56, 86, 26], '#78380a', 9);
    leaf(ctx, 78, 40, -2.59, 0.91);
    ctx.beginPath();
    ctx.moveTo(75, 48);
    ctx.bezierCurveTo(102, 47, 88, 69, 115, 92);
    ctx.bezierCurveTo(154, 140, 65, 173, 33, 133);
    ctx.bezierCurveTo(10, 99, 49, 89, 53, 69);
    ctx.quadraticCurveTo(59, 46, 75, 48);
    fruit(ctx, 75, 93, 59, '#e1f75d', '#a4c608', '#6e930a');
    gloss(ctx, 48, 106, 1.19);
    for (const [x, y] of [
        [69, 124],
        [88, 136],
        [107, 108],
        [86, 82],
        [104, 125]
    ])
        oval(ctx, x, y, 1.8, 1.8, '#456508b0');
}

export function orchardBack(ctx, half) {
    const panel = ctx.createRadialGradient(40, 18, 3, 76, 90, 110);
    panel.addColorStop(0, '#a9d558');
    panel.addColorStop(0.56, '#498934');
    panel.addColorStop(1, '#154721');
    box(ctx, 0, 0, 152, 180, 24, '#87500e');
    box(ctx, 4, 4, 144, 170, 21, panel, '#ffd774', 4);
    box(ctx, 10, 10, 132, 157, 18, null, '#fdda6a', 2);
    for (const x of [17, 135]) {
        for (const y of [22, 158]) oval(ctx, x, y, 4, 4, '#ffe78c');
    }
    if (half) {
        line(ctx, [0, 133, 152, 34], '#7f4610', 19);
        line(ctx, [0, 133, 152, 34], '#ffd46a', 12);
        line(ctx, [0, 133, 152, 34], '#fff1be', 3);
        ctx.translate(33, 61);
        ctx.scale(0.66, 0.66);
    }
    oval(ctx, 76, 89, 47, 47, '#1d5c2d', '#ffde84', 4);
    oval(ctx, 76, 89, 41, 41, null, '#e1f283', 1.6);
    for (let i = 0; i < 8; i++) {
        ctx.save();
        ctx.translate(76, 89);
        ctx.rotate((i * Math.PI) / 4);
        leaf(ctx, 0, 0, 0.58, 0.76);
        ctx.restore();
    }
    berry(ctx, 76, 89, 17);
}
