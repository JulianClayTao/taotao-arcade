import { box, line, oval, finish, gradient } from '../../../utils/canvas.js';

const turn = Math.PI * 2;
const cream = '#fffad5';

// 顺序与每套牌面一致。三色分别用在碎片背面、主色火花和高光拖尾。
export const blastPalettes = {
    lantern: [
        ['#92200d', '#ff551e', '#ffec91'],
        ['#cd4a04', '#ff9917', '#fff8ab'],
        ['#b23123', '#ff7741', '#ffef98'],
        ['#a00815', '#ff3e35', '#ffde92'],
        ['#b61704', '#ff5c1f', '#ffffca'],
        ['#b1590b', '#ffb325', '#fff9c7'],
        ['#c9773e', '#ffdfac', '#fffef5'],
        ['#c25e0d', '#ffd344', '#fffbd5'],
        ['#bc1613', '#ffd061', '#ffffed'],
        ['#035455', '#49e3c2', '#fffbde'],
        ['#1c3471', '#87a7ff', '#ffd89b'],
        ['#910c19', '#ff3524', '#ffe788']
    ],
    jade: [
        ['#9b1e16', '#ff573b', '#ffbaa1'],
        ['#154c2c', '#45bf65', '#cbff9f'],
        ['#143780', '#319be7', '#baf5ff'],
        ['#a64408', '#ffb21a', '#fff7a7'],
        ['#af1a57', '#ff638d', '#ffd3e3'],
        ['#561582', '#ae65dc', '#ffd5ff'],
        ['#006369', '#13cbbb', '#c9fff4'],
        ['#a42c0c', '#ff7728', '#ffe1aa'],
        ['#17202d', '#526788', '#d2e3ff'],
        ['#bd3861', '#ff8376', '#ffe2d4'],
        ['#a21809', '#ff5025', '#ffe6b5'],
        ['#4c116e', '#ba6fff', '#ffe1ff']
    ],
    orchard: [
        ['#9b1910', '#ff3424', '#ffcec2'],
        ['#157745', '#ff4559', '#abff67'],
        ['#672397', '#ba66ff', '#f2cbff'],
        ['#d86510', '#ffa31d', '#fff097'],
        ['#b40536', '#ff3a69', '#ffc9d8'],
        ['#e18a0a', '#ffdf22', '#ffffbb'],
        ['#890b30', '#e91b49', '#ffa8c1'],
        ['#ba6900', '#ffd039', '#faff98'],
        ['#d3384a', '#ff9872', '#fff4bb'],
        ['#242d89', '#6183ff', '#ccd1ff'],
        ['#4a6b10', '#a3e736', '#f6ffa4'],
        ['#81900b', '#dce947', '#ffffae']
    ],
    workshop: [
        ['#183481', '#26a4ff', '#a3ebff'],
        ['#ac6415', '#ffb825', '#fff0b0'],
        ['#8d1621', '#ff3843', '#ffceb5'],
        ['#4b5f73', '#afc9e0', '#ffffff'],
        ['#a6630f', '#ffba27', '#fff4a6'],
        ['#7b2b12', '#ff7724', '#fff3d9'],
        ['#0e626d', '#13ead6', '#cafffc'],
        ['#176d4c', '#72ef55', '#d8ff9a'],
        ['#905414', '#e9b53a', '#fff2b2'],
        ['#5d279d', '#bd75ff', '#f4dcff'],
        ['#96381c', '#ff4d28', '#ffe7c8'],
        ['#293a87', '#5582ff', '#b2e4ff']
    ]
};

function sprout(ctx, x, y) {
    oval(ctx, x, y, 7, 3, '#91e53f', '#235e0d', 1, -0.62);
    line(ctx, [x - 5, y + 3, x + 4, y - 2], '#ffff90', 0.8);
}

function kernels(ctx, count, radius, phase, color) {
    ctx.save();
    ctx.rotate(phase);
    for (let i = 0; i < count; i++) {
        ctx.rotate(turn / count);
        const r = radius * (0.68 + (i % 3) * 0.16);
        oval(ctx, r, 0, 3.5, 1.7, color, cream, 0.7, 0.36);
    }
    ctx.restore();
}

function apple(ctx, t, spread, { glaze: [edge, main] }) {
    for (const side of [-1, 1]) {
        ctx.save();
        ctx.scale(side, 1);
        ctx.translate(44 * spread, 64 * t * t - 17 * spread);
        ctx.rotate(t * 1.56);
        ctx.beginPath();
        ctx.moveTo(0, -20);
        ctx.bezierCurveTo(36, -44, 36, 39, 0, 23);
        ctx.closePath();
        finish(ctx, gradient(ctx, -26, 25, '#fffde7', '#ffd48b'), edge, 5);
        finish(ctx, null, main, 3);
        oval(ctx, 6, 5, 2.6, 5, '#8b410f', null, 0, 0.34);
        if (side === 1) sprout(ctx, 6, -29);
        ctx.restore();
    }
    kernels(ctx, 5, 78 * spread, t, '#773318');
}

function melon(ctx, t, spread, { glaze: [edge, main] }) {
    for (let i = -2; i <= 2; i++) {
        ctx.save();
        ctx.rotate(0.69 * i);
        ctx.translate(0, -(66 + 9 * (i % 2)) * spread + 65 * t * t);
        ctx.rotate(Math.PI + i * t);
        ctx.beginPath();
        ctx.moveTo(0, -18);
        ctx.arc(0, -18, 34, 0.94, 2.2);
        ctx.closePath();
        finish(ctx, gradient(ctx, -18, 13, main, '#ff1935'), cream, 2);
        ctx.beginPath();
        ctx.arc(0, -18, 37, 0.94, 2.2);
        finish(ctx, null, edge, 6);
        finish(ctx, null, '#94ec32', 3);
        for (const x of [-8, 0, 8]) oval(ctx, x, 5, 1.5, 2.6, '#411e25', null, 0, -x * 0.06);
        ctx.restore();
    }
    kernels(ctx, 13, 104 * spread, -t, '#301217');
}

function grapes(ctx, t, spread, { glaze: [edge, main, light] }) {
    for (let i = 0; i < 9; i++) {
        const u = Math.max(0, t - i * 0.056);
        const r = 19 + spread * 13 + 80 * u;
        const x = r * Math.cos(i * 2.4);
        const y = r * Math.sin(i * 2.4) + 26 * t * t;
        if (u >= 0.55) continue;
        if (u < 0.21) {
            oval(
                ctx,
                x,
                y,
                10 + u * 22,
                11 + u * 22,
                gradient(ctx, y - 10, y + 10, main, edge),
                light,
                1.5
            );
            oval(ctx, x - 3, y - 4, 4, 2, '#fffafa');
        } else {
            ctx.save();
            ctx.translate(x, y);
            ctx.globalAlpha *= Math.max(0, 1 - (u - 0.21) * 3);
            oval(ctx, 0, 0, 12 + 30 * u, 12 + 30 * u, null, light, 3);
            kernels(ctx, 6, u * 65, i, main);
            ctx.restore();
        }
    }
}

function orange(ctx, t, spread, { glaze: [edge, main, light] }) {
    // 橙皮先绕出长卷，果瓣再从内圈散开。
    ctx.rotate(4 * spread);
    const r = 6 + 33 * spread;
    for (let i = 0; i < 9; i++) {
        ctx.rotate(turn / 9);
        ctx.beginPath();
        ctx.moveTo(0, -r);
        ctx.arc(0, -r, 32, -2.04, -1.1);
        ctx.closePath();
        finish(ctx, gradient(ctx, -r, -r - 24, main, '#ff7200'), edge, 3);
        finish(ctx, null, cream, 1.6);
        line(ctx, [0, -r - 10, 0, -r - 23], light, 2);
    }
    ctx.beginPath();
    for (let i = 0; i <= 42; i++) {
        const radius = 11 + 2.1 * i * spread;
        ctx.lineTo(radius * Math.cos(i * 0.24), radius * Math.sin(i * 0.24));
    }
    finish(ctx, null, edge, 9);
    finish(ctx, null, main, 7);
    finish(ctx, null, light, 2);
}

function strawberry(ctx, t, spread, { glaze: [edge, main, light] }) {
    for (let i = 0; i < 6; i++) {
        ctx.rotate(turn / 6);
        const y = -(9 + 39 * spread);
        ctx.beginPath();
        ctx.moveTo(0, y + 19);
        ctx.bezierCurveTo(-42, y - 12, -9, y - 27, 0, y - 13);
        ctx.bezierCurveTo(9, y - 27, 42, y - 12, 0, y + 19);
        finish(ctx, gradient(ctx, y - 16, y + 17, main, edge), light, 2);
        for (const x of [-8, 0, 8]) oval(ctx, x, y - 4, 1.6, 3, cream);
    }
    kernels(ctx, 18, 95 * spread, t, '#ffd357');
}

function banana(ctx, t, spread, { glaze: [edge, main, light] }) {
    for (const side of [-1, 1]) {
        const x = side * spread;
        ctx.beginPath();
        ctx.moveTo(0, 24);
        ctx.bezierCurveTo(12 * x, -22, 72 * x, -8, 66 * x, 43);
        ctx.quadraticCurveTo(43 * x, 5, 0, 39);
        finish(ctx, gradient(ctx, 0, 34, light, main), edge, 2.5);
        finish(ctx, null, cream, 1);
    }
    for (let i = 0; i < 4; i++) {
        const u = Math.max(0, t - i * 0.095);
        const x = (i - 1.5) * 41 * u;
        const y = 10 - 310 * u + 261 * u * u;
        oval(ctx, x, y, 17, 10, cream, '#f8ae21', 3, x * 0.037);
        oval(ctx, x, y, 5, 3, '#c9893e');
    }
}

function cherry(ctx, t, spread, { glaze: [edge, main] }) {
    const swing = Math.abs(Math.cos(5 * t)) * spread;
    for (const side of [-1, 1]) {
        const x = side * (13 + 60 * swing);
        const y = 25 - swing * 50;
        ctx.beginPath();
        ctx.moveTo(0, -48);
        ctx.quadraticCurveTo(x * 0.8, -36, x, y);
        finish(ctx, null, '#2b7619', 6);
        finish(ctx, null, '#deff71', 2.5);
        oval(ctx, x, y, 19, 18, gradient(ctx, y - 16, y + 16, main, edge), cream, 1.6);
        oval(ctx, x - 6, y - 6, 6, 3, '#fffbe9', null, 0, -0.6);
    }
    sprout(ctx, 6, -49);
    if (t > 0.31) kernels(ctx, 10, (t - 0.31) * 185, 0, main);
}

function pineapple(ctx, t, spread, { glaze: [edge, main, light] }) {
    for (let i = -2; i <= 2; i++) {
        ctx.save();
        ctx.translate(0, -55 * spread);
        ctx.rotate(i * 0.48);
        oval(ctx, 0, -21, 6, 25, gradient(ctx, -42, 0, '#c0f834', '#12732c'), cream, 1.2);
        ctx.restore();
    }
    for (let i = -2; i <= 2; i++) {
        for (let j = -1; j <= 1; j++) {
            ctx.save();
            ctx.translate(
                i * (13 + 23 * spread),
                (j + (i % 2) * 0.5) * (25 + 16 * spread) + t * t * 48
            );
            ctx.rotate(Math.PI / 4 + i * t);
            box(ctx, -9, -9, 18, 18, 3, gradient(ctx, -9, 9, light, main), edge, 1.8);
            line(ctx, [-5, 3, -5, -5, 4, -5], cream, 2);
            ctx.restore();
        }
    }
}

function peach(ctx, t, spread, { glaze: [edge, main, light] }) {
    for (const side of [-1, 1]) {
        ctx.save();
        ctx.scale(side, 1);
        ctx.translate(spread * 53, 10 - 33 * Math.sin(t * 4));
        ctx.rotate(t * 2);
        ctx.beginPath();
        ctx.moveTo(-11, -30);
        ctx.bezierCurveTo(47, -11, 21, 39, -12, 24);
        ctx.quadraticCurveTo(-4, -5, -11, -30);
        finish(ctx, gradient(ctx, -29, 21, edge, main), light, 3);
        sprout(ctx, 0, 26);
        ctx.restore();
    }
    ctx.translate(0, 16 - 308 * t + 329 * t * t);
    ctx.rotate(8 * t);
    oval(ctx, 0, 0, 11, 17, '#ab5127', light, 2);
    for (const x of [-4, 1, 6]) line(ctx, [x - 1, -10, x + 1, 1, x - 2, 10], '#ffa657', 2);
}

function blueberry(ctx, t, spread, { glaze: [edge, main, light] }) {
    for (let i = -2; i <= 2; i++) {
        const u = t - Math.abs(i) * 0.12;
        if (u <= 0) continue;
        const x = i * 34 * spread;
        const bounce = Math.abs(Math.sin(7.5 * u));
        const y = 24 - 73 * bounce;
        oval(ctx, x, 40, 10 + 16 * (1 - bounce), 6, null, light, 3);
        oval(ctx, x, y, 16, 12 + 5 * bounce, gradient(ctx, y - 13, y + 17, main, edge), light, 1.3);
        oval(ctx, x - 6, y - 3, 4, 2, '#fff');
        oval(ctx, x + 3, y - 7, 5, 3, edge, light, 1.4);
    }
}

function kiwi(ctx, t, spread, { glaze: [edge, main, light] }) {
    ctx.rotate(-7 * t);
    const r = 23 + 22 * spread;
    oval(ctx, 0, 0, r, r, gradient(ctx, -r, r, light, main), edge, 4);
    for (let i = 0; i < 18; i++) {
        ctx.rotate(turn / 18);
        line(ctx, [0, 0, r - 5, 0], cream, 2);
        oval(ctx, 22 + ((i % 3) * 36 + 31) * t * t, 0, 3.8, 2, '#312614');
    }
    oval(ctx, 0, 0, 13, 17, cream);
    kernels(ctx, 15, 96 * spread, 0, '#223416');
}

function pear(ctx, t, spread, { glaze: [edge, main, light] }) {
    const fall = Math.min(1, t / 0.47);
    const y = -52 + 78 * fall * fall;
    if (fall < 1) {
        ctx.translate(0, y);
        ctx.beginPath();
        ctx.moveTo(0, -36);
        ctx.bezierCurveTo(6, -9, 27, -8, 22, 11);
        ctx.bezierCurveTo(16, 33, -26, 26, -22, 1);
        ctx.quadraticCurveTo(-19, -8, 0, -36);
        finish(ctx, gradient(ctx, -20, 22, light, main), edge, 2);
        oval(ctx, -10, 0, 4, 8, cream, null, 0, 0.45);
        sprout(ctx, 5, -33);
        return;
    }
    const splash = (t - 0.47) * 2;
    const r = 21 + 63 * splash;
    oval(ctx, 0, 42, r, 12, null, cream, 5);
    oval(ctx, 0, 42, r, 12, null, main, 2);
    for (let i = -4; i <= 4; i++) {
        const x = i * (6 + 20 * splash);
        const top = 34 - (230 + 53 * Math.cos(i * 4)) * splash + 240 * splash * splash;
        line(ctx, [x * 0.8, top + 20, x, top], main, 5);
        oval(ctx, x, top - 6, 5, 8, light, edge, 1, x * 0.012);
    }
}

export const fruitBursts = [
    apple,
    melon,
    grapes,
    orange,
    strawberry,
    banana,
    cherry,
    pineapple,
    peach,
    blueberry,
    kiwi,
    pear
];
