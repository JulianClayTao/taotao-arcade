import { box, line, oval, finish, gradient } from '../../../utils/canvas.js';

const ink = '#17283b';

function alloy(ctx, x, y, width, height, dark, light) {
    const paint = ctx.createLinearGradient(x, y, x + width, y + height);
    paint.addColorStop(0, light);
    paint.addColorStop(0.31, dark);
    paint.addColorStop(0.5, light);
    paint.addColorStop(0.84, dark);
    paint.addColorStop(1, light);
    return paint;
}

function edge(ctx, fill) {
    ctx.save();
    ctx.shadowColor = '#102342a8';
    ctx.shadowBlur = 4;
    ctx.shadowOffsetY = 3;
    finish(ctx, fill, ink, 5);
    ctx.restore();
    finish(ctx, null, '#e1f7ff94', 1.5);
}

function rivet(ctx, x, y, r) {
    oval(ctx, x, y, r, r, gradient(ctx, y - r, y + r, '#ffffff', '#66778b'), ink, 2);
    line(ctx, [x - r * 0.45, y + r * 0.45, x + r * 0.45, y - r * 0.45], ink, 2.5);
}

function gear(ctx, copper = false) {
    const paint = copper
        ? alloy(ctx, -45, -45, 77, 90, '#bc5600', '#ffe798')
        : alloy(ctx, -45, -45, 78, 90, '#004da3', '#5ddbff');
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
        ctx.rotate(Math.PI / 4);
        ctx.lineTo(-9, -42);
        ctx.lineTo(-9, -58);
        ctx.lineTo(9, -58);
        ctx.lineTo(9, -42);
    }
    ctx.closePath();
    edge(ctx, paint);
    oval(ctx, 0, 0, 33, 33, null, '#eefaff99', 3);
    oval(ctx, 0, 0, 22, 22, ink, '#fad583', 4);
    oval(ctx, 0, 0, 16, 16, copper ? '#67f5ff' : '#e6faff');
}

function wrench(ctx) {
    ctx.rotate(0.62);
    ctx.beginPath();
    ctx.moveTo(-14, -12);
    ctx.bezierCurveTo(-41, -24, -34, -54, -16, -63);
    ctx.lineTo(-16, -35);
    ctx.lineTo(0, -24);
    ctx.lineTo(16, -35);
    ctx.lineTo(16, -63);
    ctx.bezierCurveTo(34, -54, 41, -24, 14, -12);
    ctx.lineTo(14, 37);
    ctx.bezierCurveTo(43, 80, -43, 80, -14, 37);
    ctx.closePath();
    edge(ctx, alloy(ctx, -30, -53, 53, 110, '#cb7104', '#ffe990'));
    line(ctx, [0, -5, 0, 30], '#af580a', 6);
    oval(ctx, 0, 49, 8, 8, '#deecf5', '#864000', 3);
}

function magnet(ctx) {
    ctx.rotate(0.45);
    ctx.beginPath();
    ctx.moveTo(-49, -45);
    ctx.lineTo(-49, 7);
    ctx.bezierCurveTo(-49, 70, 49, 70, 49, 7);
    ctx.lineTo(49, -45);
    ctx.lineTo(19, -45);
    ctx.lineTo(19, 7);
    ctx.bezierCurveTo(19, 34, -19, 34, -19, 7);
    ctx.lineTo(-19, -45);
    ctx.closePath();
    edge(ctx, gradient(ctx, -38, 54, '#fa5454', '#ac0820'));
    for (const x of [-49, 19]) {
        box(ctx, x, -51, 30, 22, 3, gradient(ctx, -51, -29, '#fff', '#7998aa'), ink, 3);
        line(ctx, [x + 7, -22, x + 7, 10], '#ffada0', 4);
    }
}

function screw(ctx) {
    ctx.rotate(-0.56);
    ctx.beginPath();
    ctx.moveTo(-15, -32);
    ctx.lineTo(-15, 36);
    ctx.lineTo(0, 63);
    ctx.lineTo(15, 36);
    ctx.lineTo(15, -32);
    ctx.closePath();
    const paint = alloy(ctx, -18, 0, 42, 0, '#536979', '#f7fcff');
    edge(ctx, paint);
    for (let y = -27; y <= 35; y += 12) {
        line(ctx, [-21, y + 8, 21, y], ink, 8);
        line(ctx, [-21, y + 7, 21, y - 1], '#b4cee0', 4);
    }
    box(ctx, -31, -59, 62, 29, 5, paint, ink, 5);
    box(ctx, -6, -61, 12, 15, 2, ink);
}

function bulb(ctx) {
    for (let i = -2; i <= 2; i++) {
        ctx.save();
        ctx.translate(0, -14);
        ctx.rotate(i * 0.83);
        line(ctx, [0, -47, 0, -56], '#bd6702', 6);
        ctx.restore();
    }
    ctx.beginPath();
    ctx.moveTo(-18, 33);
    ctx.bezierCurveTo(-18, 18, -39, 16, -39, -12);
    ctx.bezierCurveTo(-39, -64, 39, -64, 39, -12);
    ctx.bezierCurveTo(39, 16, 18, 18, 18, 33);
    ctx.closePath();
    edge(ctx, gradient(ctx, -48, 31, '#fff46b', '#ff8c00'));
    line(ctx, [-7, 28, -14, -9, 0, 3, 14, -9, 7, 28], '#884009', 4);
    oval(ctx, -19, -26, 5, 11, '#fff', null, 0, 0.68);
    oval(ctx, 0, 54, 12, 8, ink);
    for (let y = 29; y <= 49; y += 10)
        box(ctx, -21, y, 42, 10, 4, gradient(ctx, y, y + 10, '#fff', '#7696b7'), ink, 2);
}

function gauge(ctx) {
    oval(ctx, 0, 0, 57, 57);
    edge(ctx, alloy(ctx, -42, -45, 84, 90, '#304157', '#a1c6de'));
    oval(ctx, 0, 0, 46, 46, '#fffbe2', ink, 4);
    for (let i = -5; i <= 5; i++) {
        ctx.save();
        ctx.rotate(i * 0.4);
        line(ctx, [0, -39, 0, i % 2 ? -30 : -34], i > 2 ? '#cc210b' : ink, 5);
        ctx.restore();
    }
    box(ctx, -16, 18, 32, 13, 3, ink);
    for (const x of [-9, 0, 9]) line(ctx, [x, 22, x, 27], '#62fcff', 3);
    line(ctx, [-12, 11, 23, -26], ink, 9);
    line(ctx, [-12, 11, 23, -26], '#f2270a', 6);
    oval(ctx, 0, 0, 9, 9, '#cc2515', ink, 3);
}

function robot(ctx) {
    line(ctx, [0, -26, 0, -54], ink, 7);
    oval(ctx, 0, -55, 10, 10, '#ff631c', ink, 4);
    box(ctx, -61, -11, 122, 39, 6, '#e87512', ink, 4);
    box(ctx, -48, -34, 96, 83, 19, gradient(ctx, -34, 47, '#92feff', '#04999c'), ink, 5);
    box(ctx, -39, -19, 78, 40, 12, ink);
    for (const x of [-20, 20]) oval(ctx, x, 1, 8, 11, '#adfffa', '#26f4fa', 3);
    for (let x = -16; x <= 16; x += 8) line(ctx, [x, 30, x, 37], ink, 4);
}

function battery(ctx) {
    const fill = alloy(ctx, -32, 0, 65, 0, '#1c7237', '#92ee2e');
    box(ctx, -17, -64, 34, 16, 4, ink);
    box(ctx, -34, -54, 68, 110, 8, fill, ink, 5);
    for (const y of [-54, 44])
        box(ctx, -34, y, 68, 13, 4, gradient(ctx, y, y + 13, '#fff', '#618095'), ink, 3);
    ctx.beginPath();
    ctx.moveTo(13, -35);
    ctx.lineTo(-20, 4);
    ctx.lineTo(-3, 4);
    ctx.lineTo(-10, 33);
    ctx.lineTo(20, -8);
    ctx.lineTo(4, -8);
    ctx.closePath();
    finish(ctx, '#fff790', '#2d5013', 3);
}

function key(ctx) {
    ctx.rotate(-0.64);
    const gold = alloy(ctx, -20, -7, 41, 10, '#b25711', '#ffd559');
    ctx.beginPath();
    ctx.moveTo(-10, -25);
    ctx.lineTo(-10, 63);
    ctx.lineTo(21, 63);
    ctx.lineTo(21, 49);
    ctx.lineTo(8, 49);
    ctx.lineTo(8, 38);
    ctx.lineTo(27, 38);
    ctx.lineTo(27, 24);
    ctx.lineTo(8, 24);
    ctx.lineTo(8, -25);
    ctx.closePath();
    edge(ctx, gold);
    oval(ctx, 0, -34, 30, 30);
    edge(ctx, gold);
    oval(ctx, 0, -34, 13, 13, '#deecf5', ink, 4);
    line(ctx, [-5, -5, -5, 55], '#fff8b9', 3);
}

function spring(ctx) {
    ctx.rotate(0.23);
    const wire = alloy(ctx, -33, 0, 70, 0, '#5c108d', '#d293ff');
    for (let i = 0; i < 2; i++) {
        for (let j = 0; j < 5; j++) {
            const y = -52 + j * 21;
            ctx.beginPath();
            ctx.moveTo(-32, y + 16);
            if (i === 0) ctx.bezierCurveTo(-55, y - 8, 34, y - 13, 34, y);
            else ctx.bezierCurveTo(-27, y + 23, 49, y + 26, 34, y);
            finish(ctx, null, ink, 14);
            finish(ctx, null, i ? wire : '#7735af', 9);
        }
    }
}

function hammer(ctx) {
    ctx.rotate(0.54);
    box(ctx, -11, -36, 22, 99, 7, gradient(ctx, -18, 58, '#ff7628', '#cf0e14'), ink, 4);
    for (let y = 29; y < 59; y += 10) line(ctx, [-9, y, 9, y - 5], '#982013', 3);
    ctx.beginPath();
    ctx.moveTo(-42, -54);
    ctx.lineTo(17, -54);
    ctx.quadraticCurveTo(39, -54, 48, -26);
    ctx.lineTo(21, -32);
    ctx.lineTo(16, -20);
    ctx.lineTo(-42, -20);
    ctx.closePath();
    const steel = alloy(ctx, 0, -54, 0, 36, '#3c4d66', '#bcd7e6');
    edge(ctx, steel);
    box(ctx, -49, -58, 16, 42, 3, steel, ink, 4);
    rivet(ctx, 0, -37, 7);
}

function propeller(ctx) {
    for (let i = 0; i < 3; i++) {
        ctx.rotate((Math.PI * 2) / 3);
        ctx.beginPath();
        ctx.moveTo(-8, -2);
        ctx.bezierCurveTo(-44, -41, -10, -70, 21, -51);
        ctx.bezierCurveTo(37, -40, 9, -33, 6, -6);
        ctx.closePath();
        edge(ctx, gradient(ctx, -56, -3, '#37e5ff', '#0053bc'));
        oval(ctx, -6, -45, 10, 3, '#f2ffffa8', null, 0, -0.3);
    }
    oval(ctx, 0, 0, 15, 15, '#fda221', ink, 4);
    rivet(ctx, 0, 0, 8);
}

export const workshop = [
    gear,
    wrench,
    magnet,
    screw,
    bulb,
    gauge,
    robot,
    battery,
    key,
    spring,
    hammer,
    propeller
];

export function workshopBack(ctx, half) {
    box(ctx, 0, 0, 152, 180, 24, gradient(ctx, 0, 180, '#e3faff', '#223957'));
    box(ctx, 5, 5, 142, 169, 20, gradient(ctx, 6, 170, '#233e59', '#101727'), '#ffb24e', 3);
    for (const x of [15, 137]) {
        for (const y of [16, 163]) rivet(ctx, x, y, 5);
    }
    for (let i = 0; i < 4; i++) {
        const d = 12 * i;
        line(ctx, [18, 67 + d, 51, 34 + d, 85, 34 + d, 126, 75 + d], '#39dbff73', 2);
        line(ctx, [28, 96 + d, 62, 130 + d, 114, 130 + d], '#84eaff8a', 2);
        oval(ctx, 114, 130 + d, 3, 3, '#8bf2ff');
    }
    if (half) {
        line(ctx, [0, 133, 152, 34], '#021529', 19);
        line(ctx, [0, 133, 152, 34], '#ffad3c', 13);
        for (let i = 0; i < 8; i++)
            line(ctx, [17 + i * 18, 115 - i * 11.8, 23 + i * 18, 122 - i * 11.8], ink, 6);
        ctx.translate(99, 119);
        ctx.scale(0.55, 0.55);
    } else ctx.translate(76, 89);
    gear(ctx, true);
}
