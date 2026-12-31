import { clamp, smooth } from './jadeCast.js';
import { drawProduce } from './fruitBook.js';
import { timing } from '../config/itemTiming.js';
import { line, oval, finish, gradient } from '../../../utils/canvas.js';

const turn = Math.PI * 2;
const cream = '#fffad5';

// 顺序与每套牌面一致。三色分别用在碎片背面、主色火花和高光拖尾。
export const blastPalettes = {
    meadow: [
        ['#425580', '#89b5ef', '#ebf7ff'],
        ['#b66c2e', '#ffc65b', '#fffbda'],
        ['#1b6358', '#62dfa9', '#f6fff5'],
        ['#773d24', '#e3a36c', '#fff7d6'],
        ['#4a2618', '#ff8521', '#fff1ce'],
        ['#a92c12', '#ff6f3c', '#fff3ce'],
        ['#c94d83', '#ff9ab9', '#fffaf8'],
        ['#d76b11', '#ffda41', '#fffcc3'],
        ['#17498b', '#5cd7ff', '#edffff'],
        ['#974119', '#ed9642', '#ffeed2'],
        ['#465fbb', '#8cbcff', '#e4fdff'],
        ['#654297', '#bd7ff7', '#fff0bc']
    ],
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
        ['#11628d', '#34d2fb', '#d9fcff'],
        ['#a64408', '#ffb21a', '#fff7a7'],
        ['#af1a57', '#ff638d', '#ffd3e3'],
        ['#561582', '#ae65dc', '#ffd5ff'],
        ['#006369', '#13cbbb', '#c9fff4'],
        ['#9d5034', '#ffb682', '#fff7df'],
        ['#17202d', '#526788', '#d2e3ff'],
        ['#a46511', '#ffca52', '#fffcf1'],
        ['#7633b5', '#c98cfa', '#fff4ed'],
        ['#327810', '#a1dc3a', '#fff0ae']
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
        ['#543b22', '#eaa332', '#ecfcff'],
        ['#8d1621', '#ff3843', '#ffceb5'],
        ['#4b5f73', '#afc9e0', '#ffffff'],
        ['#a6630f', '#ffba27', '#fff4a6'],
        ['#7b2b12', '#ff7724', '#fff3d9'],
        ['#99200c', '#ff5036', '#ffffa2'],
        ['#893512', '#ff9241', '#acfcff'],
        ['#905414', '#e9b53a', '#fff2b2'],
        ['#5d279d', '#bd75ff', '#f4dcff'],
        ['#132e58', '#549cf1', '#fff2c1'],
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

function strawberry(ctx, t, spread, { age, kind, glaze: [edge, main, light] }, produce) {
    const squeeze = clamp(age / timing.strawberryPop);
    const u = clamp((age - timing.strawberryPop) / 0.36);
    if (u < 0.19) {
        ctx.save();
        ctx.globalAlpha *= 1 - u / 0.19;
        ctx.scale(1 + 0.42 * squeeze, 1 - 0.36 * squeeze);
        drawProduce(ctx, produce, kind, 0, 0, 82);
        ctx.restore();
    }
    if (!u) return;
    const radius = 20 + 76 * (1 - (1 - u) ** 3);
    for (let i = 0; i < 11; i++) {
        const a = (turn * i) / 11 + Math.sin(i * 8) * 0.19;
        const length = radius * (0.72 + 0.24 * Math.sin(i * 11));
        const x = Math.cos(a) * length;
        const y = Math.sin(a) * length + 34 * u * u;
        const drop = 4 + 2.3 * Math.cos(i * 9) + 2 * (1 - u);
        line(ctx, [x * (0.56 + 0.37 * u), y * (0.56 + 0.37 * u), x, y], main, drop);
        oval(ctx, x, y, drop * 1.5, drop, main, edge, 1, a);
        oval(ctx, x - 2, y - 2, 2, 1.5, light);
    }
    kernels(ctx, 15, radius + 9, t, '#ffe28e');
    const heart = smooth((u - 0.12) / 0.34);
    if (!heart) return;
    ctx.translate(0, 10 - 32 * u);
    ctx.scale(heart, heart);
    ctx.beginPath();
    ctx.moveTo(0, 25);
    ctx.bezierCurveTo(-58, -11, -16, -37, 0, -16);
    ctx.bezierCurveTo(16, -37, 58, -11, 0, 25);
    finish(ctx, gradient(ctx, -22, 24, main, edge), light, 2.4);
    oval(ctx, -12, -12, 6, 3, cream, null, 0, -0.57);
}

function banana(ctx, t, spread, { age, glaze: [edge, main, light] }) {
    const peel = smooth(age / 0.21);
    for (const side of [-1, 1]) {
        ctx.save();
        ctx.scale(side, 1);
        ctx.translate(0, 29);
        ctx.rotate((1 - peel) * -1.32);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.bezierCurveTo(20, -23, 58, -48, 72, 9);
        ctx.bezierCurveTo(48, -17, 32, 11, 0, 16);
        finish(ctx, gradient(ctx, -24, 16, light, main), edge, 2);
        ctx.beginPath();
        ctx.moveTo(2, 4);
        ctx.quadraticCurveTo(44, -29, 59, -11);
        finish(ctx, null, cream, 3);
        ctx.restore();

        const start = side < 0 ? timing.bananaFirst : timing.bananaNext;
        const u = (age - start) / 0.36;
        if (u < 0) continue;
        ctx.save();
        ctx.translate(side * (11 + 46 * u), 13 - 273 * u + 223 * u * u);
        ctx.rotate(side * (u * 3.6 - 0.3));
        oval(ctx, 0, 6, 20, 15, '#f3b437', edge, 1.5);
        oval(ctx, 0, 0, 20, 15, gradient(ctx, -14, 15, cream, '#ffdf92'), '#fff8ce', 2);
        for (let i = 0; i < 3; i++) {
            ctx.rotate(turn / 3);
            oval(ctx, 4, 0, 2.4, 1.45, '#b9823f');
        }
        ctx.restore();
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

function pineapple(ctx, t, spread, { age, kind, glaze: [edge, main] }, produce) {
    const u = clamp((age - timing.shellSplit) / 0.44);
    if (u < 0.14) {
        ctx.save();
        ctx.globalAlpha *= 1 - u / 0.14;
        ctx.rotate(0.08 * Math.sin(age * 121));
        drawProduce(ctx, produce, kind, 0, -6, 101);
        ctx.restore();
    }
    if (!u) return;
    const split = 1 - (1 - u) ** 3;
    ctx.save();
    ctx.translate(-27 * u, -14 - 137 * u + 120 * u * u);
    ctx.rotate(-1.4 * u);
    for (let i = -2; i <= 2; i++) {
        ctx.save();
        ctx.rotate(i * 0.43);
        ctx.beginPath();
        ctx.moveTo(0, 5);
        ctx.quadraticCurveTo(-15, -17, 2, -42 + Math.abs(i) * 5);
        ctx.quadraticCurveTo(9, -10, 0, 5);
        finish(ctx, gradient(ctx, -42, 0, '#d5fd46', '#196333'), '#488329', 1.4);
        line(ctx, [0, 0, -2, -21], '#aad83c', 1.6);
        ctx.restore();
    }
    ctx.restore();

    // 外圈带叶眼的菱形果皮先裂开，浅色的果肉慢半拍才抛出。
    for (let i = 0; i < 8; i++) {
        const a = ((i + 0.5) * turn) / 8;
        const x = Math.cos(a) * (19 + 68 * split);
        const y = Math.sin(a) * (17 + 46 * split) - 78 * u + 145 * u * u;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(0.4 * a + Math.sin(i * 7) * 5 * u);
        ctx.beginPath();
        ctx.moveTo(-12, 0);
        ctx.lineTo(-2, -17);
        ctx.lineTo(13, -2);
        ctx.lineTo(1, 15);
        ctx.closePath();
        finish(ctx, gradient(ctx, -13, 12, '#ffcb41', '#ab5e13'), '#6d5717', 2);
        line(ctx, [-9, 0, -2, -13, 9, -2], '#fff186', 2.5);
        line(ctx, [-5, -1, 0, 5, 6, -3], '#65722e', 4);
        oval(ctx, 0, -1, 3, 2, '#754018');
        ctx.restore();
    }
    for (let i = -2; i <= 2; i++) {
        const v = (u - 0.065 - 0.042 * Math.abs(i)) * 1.17;
        if (v <= 0) continue;
        ctx.save();
        const lift = 203 - 34 * Math.abs(i) + Math.sin(i * 13.8) * 63;
        ctx.translate(i * (10 + 31 * v), 14 - lift * v + 249 * v * v);
        ctx.rotate(i * v * 2 + 0.27 + Math.sin(4 * i));
        const w = 14 + Math.sin(i * 4) * 3;
        ctx.beginPath();
        ctx.moveTo(-w, 5);
        ctx.lineTo(3, -16);
        ctx.lineTo(w, 6);
        ctx.quadraticCurveTo(2, 17, -w, 5);
        ctx.closePath();
        finish(ctx, gradient(ctx, -12, 13, '#fff6a0', main), edge, 1.2);
        line(ctx, [-w + 4, 4, 3, -11, 0, 6], cream, 2.5);
        line(ctx, [6, -6, w - 4, 5], '#ffaa16', 2.1);
        ctx.restore();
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

function blueberry(ctx, t, spread, { age, glaze: [edge, main, light] }) {
    const { berryFirst, berryNext } = timing;
    // 两段抛物线落在同一条线上。落地压扁，回弹时再拉长。
    const first = age < berryFirst;
    const u = first ? age / berryFirst : clamp((age - berryFirst) / (berryNext - berryFirst));
    const height = 4 * u * (1 - u) * (first ? 67 : 35);
    const since = age - (age < berryNext ? berryFirst : berryNext);
    const squash = Math.max(
        0,
        1 - Math.min(Math.abs(age - berryFirst), Math.abs(age - berryNext)) / 0.042
    );
    for (let i = -1; i <= 1; i++) {
        const x = i * 52 * spread;
        const r = i === 0 ? 24 : 17;
        const y = 39 - height * (i === 0 ? 1 : 0.81) - r + 6 * squash;
        oval(ctx, x, 39, r * 0.85 - height * 0.1, 5, '#34216e55');
        if (since >= 0 && since < 0.115) {
            const ring = since / 0.115;
            oval(ctx, x, 39, r + 16 * ring, 5 + 6 * ring, null, light, 3.6 * (1 - ring));
        }
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(1 + 0.29 * squash, 1 - 0.32 * squash);
        oval(ctx, 0, 0, r, r, gradient(ctx, -r, r, main, edge), light, 1.4);
        oval(ctx, -r * 0.41, -r * 0.29, 4, 2.5, '#ffffffbd', null, 0, -0.55);
        ctx.translate(0.28 * r, -0.47 * r);
        ctx.rotate(t * (2.6 + i));
        for (let j = 0; j < 5; j++) {
            ctx.rotate(turn / 5);
            oval(ctx, 0.18 * r, 0, 0.21 * r, 0.095 * r, edge);
        }
        oval(ctx, 0, 0, 3, 3, '#271548');
        ctx.restore();
    }
}

function kiwi(ctx, t, spread, { age, glaze: [edge, main, light] }) {
    const cut = clamp(age / timing.seedScatter);
    const seeds = clamp((age - timing.seedScatter) / 0.32);
    const r = 23 + 22 * spread;
    ctx.save();
    ctx.rotate(-cut * 0.5 - seeds * 3);
    oval(ctx, 0, 0, r, r, gradient(ctx, -r, r, light, main), '#925c28', 4);
    oval(ctx, 0, 0, r - 3, r - 3, null, edge, 1.8);
    for (let i = 0; i < 24; i++) {
        ctx.rotate(turn / 24);
        line(ctx, [0, 0, r - 7, 0], '#fffee3bc', 1.7);
        const drift = i % 2 ? 0 : (50 + 19 * Math.sin(i * 5)) * seeds;
        oval(ctx, 0.56 * r + drift, 0, 3.1, 1.6, '#312614', null, 0, 0.28);
    }
    oval(ctx, 0, 0, 11, 15, cream);
    ctx.restore();
    if (cut < 1) {
        ctx.rotate(-0.68);
        const x = 144 * cut - 72;
        line(ctx, [x - 61, 0, x + 29, 0], '#faffb7a6', 9);
        line(ctx, [x - 73, 0, x + 34, 0], '#fff', 3);
    }
}

function pear(ctx, t, spread, { age, life, kind, glaze: [edge, main, light] }, produce) {
    const fall = clamp(age / timing.pearDrop);
    if (fall < 1) {
        const y = -54 + 67 * fall * fall;
        oval(ctx, 0, 42, 31 - fall * 13, 6, '#59820d4a');
        ctx.translate(0, y);
        ctx.rotate(0.46 * (fall - 1));
        drawProduce(ctx, produce, kind, 0, 0, 75);
        return;
    }
    const splash = (age - timing.pearDrop) / (life - timing.pearDrop);
    const r = 21 + 63 * splash;
    oval(ctx, 0, 42, r, 12, null, cream, 5);
    oval(ctx, 0, 42, r, 12, null, main, 2);
    for (let i = -4; i <= 4; i++) {
        const x = i * (6 + 20 * splash);
        const top = 34 - (230 + 53 * Math.cos(i * 4)) * splash + 240 * splash * splash;
        line(ctx, [x * 0.8, top + 20, x, top], main, 5);
        oval(ctx, x, top - 6, 5, 8, light, edge, 1, x * 0.012);
        oval(ctx, x - 1, top - 9, 1.5, 2.6, '#fff');
        oval(ctx, x * 0.82, top - 18, 2.3, 3.6, '#b8f9ff', cream, 1);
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
