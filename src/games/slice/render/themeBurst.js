import { box, line, oval, finish, gradient } from '../../../utils/canvas.js';

const turn = Math.PI * 2;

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

function berry(ctx, x, y, color) {
    oval(ctx, x, y, 6, 6, color, '#fff6d7', 1);
    oval(ctx, x - 2, y - 2, 2, 1.3, '#ffffffd3', null, 0, -0.65);
}

function fruit(ctx, kind, glaze) {
    const [edge, main, light] = glaze;
    const flesh = gradient(ctx, -12, 13, light, main);
    if (kind === 1) {
        ctx.beginPath();
        ctx.moveTo(0, -13);
        ctx.arc(0, -13, 24, 0.91, 2.23);
        ctx.closePath();
        finish(ctx, main, '#fffcc7', 2);
        ctx.beginPath();
        ctx.arc(0, -13, 25, 0.91, 2.23);
        finish(ctx, null, '#66de55', 3);
        for (const x of [-6, 0, 6]) oval(ctx, x, 2, 1.2, 2, '#391a21', null, 0, -x * 0.07);
    } else if (kind === 2 || kind === 6 || kind === 9) {
        if (kind === 6) {
            line(ctx, [-7, 4, 0, -12, 6, 6], '#e0f974', 2.4);
            sprout(ctx, 5, -12);
            berry(ctx, -6, 4, main);
            berry(ctx, 6, 6, main);
        } else {
            for (const [x, y] of [
                [-6, -4],
                [6, -5],
                [0, 5]
            ]) {
                berry(ctx, x, y, gradient(ctx, y - 6, y + 5, main, edge));
                if (kind === 9) oval(ctx, x + 2, y - 1, 2, 2, '#1b2886', light, 0.6);
            }
            if (kind === 2) berry(ctx, 0, 13, main);
        }
    } else if (kind === 3 || kind === 7 || kind === 10) {
        oval(ctx, 0, 0, 14, 14, main, '#fffbd7', 1.5);
        oval(ctx, 0, 0, 11, 11, flesh, light, 1.4);
        for (let j = 0; j < 10; j++) {
            ctx.rotate(turn / 10);
            if (kind === 10) oval(ctx, 0, -8, 0.9, 1.5, '#282e10');
            else line(ctx, [0, 0, 0, -10], light, 1.5);
        }
        oval(ctx, 0, 0, kind === 3 ? 2 : 4, kind === 3 ? 2 : 4, kind === 7 ? edge : '#fffad0');
    } else if (kind === 5) {
        ctx.beginPath();
        ctx.moveTo(-16, -6);
        ctx.quadraticCurveTo(2, 7, 16, -8);
        ctx.bezierCurveTo(17, 9, -9, 20, -16, -6);
        finish(ctx, flesh, '#ae6c19', 1.1);
        line(ctx, [-8, 2, -1, 5, 6, 4], light, 1.8);
    } else if (kind === 4) {
        ctx.beginPath();
        ctx.moveTo(0, 14);
        ctx.bezierCurveTo(-38, -19, 38, -19, 0, 14);
        finish(ctx, main, '#ffeccd', 1.1);
        for (const x of [-6, 0, 6]) {
            oval(ctx, x, -3, 0.95, 1.5, '#fff192');
            oval(ctx, x * 0.56, 4, 0.9, 1.4, '#fff6c9');
        }
        sprout(ctx, 0, -10);
    } else {
        if (kind === 11) {
            ctx.beginPath();
            ctx.moveTo(-5, -10);
            ctx.bezierCurveTo(-4, -18, 4, -18, 5, -10);
            ctx.bezierCurveTo(6, -2, 14, 3, 10, 10);
            ctx.bezierCurveTo(6, 19, -14, 15, -10, 4);
            ctx.closePath();
        } else {
            ctx.beginPath();
            ctx.moveTo(0, -8);
            ctx.bezierCurveTo(-18, -21, -18, 13, 0, 13);
            ctx.bezierCurveTo(18, 13, 18, -21, 0, -8);
        }
        finish(ctx, '#fff3cd', main, 3.3);
        if (kind === 8) oval(ctx, 0, 1, 4, 6, '#a45423', main, 1);
        else
            for (const side of [-1, 1])
                oval(ctx, side * 2.5, 3, 1.2, 2.6, '#773712', null, 0, -0.4 * side);
        sprout(ctx, 5, -12);
    }
}

export function juice(ctx, t, spread, event) {
    const { kind, glaze } = event;
    const [, main, light] = glaze;
    const count = kind % 2 ? 5 : 4;
    ctx.translate(0, 31 * t * t - 7);
    ctx.rotate(t * 0.87);
    for (let i = 0; i < count; i++) {
        ctx.rotate(turn / count);
        const radius = (i % 2 ? 64 : 51) * spread + 9;
        ctx.save();
        ctx.translate(radius, 0);
        ctx.rotate((i % 2 ? 1 : -1) * t * 3);
        fruit(ctx, kind, glaze);
        ctx.restore();

        // 细流先拉长、再断成液滴，叶片落在相邻两股果汁之间。
        const reach = radius + 31 * spread;
        ctx.save();
        ctx.rotate(0.37);
        ctx.beginPath();
        ctx.moveTo(reach * (0.15 + t * 0.8), 4);
        ctx.quadraticCurveTo(reach * 0.81, -13, reach, -2);
        finish(ctx, null, main + 'c4', 5 - 3 * t);
        oval(ctx, reach, -2, 4, 3, main, light, 1);
        oval(ctx, reach - 1, -3, 1.3, 0.87, '#fffde8');
        oval(ctx, reach * 0.84, -13, 2, 2, light);
        ctx.rotate(0.39);
        sprout(ctx, radius * 0.8, Math.sin(i + t * 7) * 7);
        ctx.restore();
    }
}

function cog(ctx, radius, paint) {
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
        ctx.rotate(turn / 8);
        ctx.lineTo(-radius * 0.31, -radius * 0.74);
        ctx.lineTo(-radius * 0.18, -radius);
        ctx.lineTo(radius * 0.18, -radius);
        ctx.lineTo(radius * 0.31, -radius * 0.74);
    }
    ctx.closePath();
    finish(ctx, paint, '#243544', 2.9);
    finish(ctx, null, '#e3fcff', 1.25);
    oval(ctx, 0, 0, radius * 0.59, radius * 0.59, '#2632426b', '#ecfcffac', 0.8);
    oval(ctx, 0, 0, radius * 0.36, radius * 0.36, '#183146', '#faffff', 1.2);
}

// 电器沿三组接点放电，其余零件像棘轮一样向外脱齿。高亮在打开机巧箱前退去。
function discharge(ctx, t, spread, kind, power) {
    if (t > 0.75) return;
    const electric = kind === 2 || kind === 4 || kind === 6 || kind === 7;
    const r = 21 + 66 * spread;
    ctx.save();
    ctx.globalAlpha *= Math.min(1, (0.75 - t) * 3);
    ctx.rotate(-1.7 * t);
    ctx.beginPath();
    if (electric) {
        for (let i = 0; i < 3; i++) {
            ctx.rotate(turn / 3);
            ctx.moveTo(7, 0);
            for (let j = 1; j <= 7; j++) {
                const phase = Math.floor(12 * t) + i * 11 + j * 2.4;
                ctx.lineTo((r * j) / 7, Math.sin(phase) * (5 + 7 * spread));
            }
        }
        finish(ctx, null, '#117cff56', 10);
        finish(ctx, null, '#0064b9', 4.2);
        finish(ctx, null, '#78ebff', 3);
        finish(ctx, null, '#f8ffff', 1.45);
    } else {
        const tooth = 3.6 * power;
        for (let i = 0; i < 12; i++) {
            ctx.rotate(turn / 12);
            ctx.moveTo(r, -8);
            ctx.lineTo(r + tooth, -5);
            ctx.lineTo(r + tooth, 5);
            ctx.lineTo(r, 8);
        }
        finish(ctx, null, '#493922bd', 4.2);
        finish(ctx, null, '#ff9821', 3.1);
        finish(ctx, null, '#fff7b9', 1.4);
    }
    ctx.restore();
}

function machine(ctx, t, kind, glaze) {
    const [edge, main, light] = glaze;
    const paint = gradient(ctx, -12, 12, light, main);
    ctx.rotate((kind === 0 || kind === 11 ? 9 : 1.8) * t);
    if (kind === 0) cog(ctx, 18, paint);
    else if (kind === 1 || kind === 8) {
        line(ctx, [-13, 13, 8, -8], main, 6);
        ctx.beginPath();
        ctx.arc(8, -8, 7, 0.2, kind === 8 ? turn + 0.2 : 4.56);
        finish(ctx, null, light, 4);
        if (kind === 8) line(ctx, [-10, 10, -5, 15], main, 4);
    } else if (kind === 2) {
        ctx.beginPath();
        ctx.arc(0, 3, 10, 0, Math.PI);
        finish(ctx, null, main, 7);
        for (const x of [-10, 10]) {
            line(ctx, [x, 4, x, -7], main, 7);
            line(ctx, [x, -7, x, -13], '#ecfcff', 7);
        }
    } else if (kind === 3 || kind === 10) {
        line(ctx, [0, -7, 0, 16], main, 6);
        box(ctx, -13, -14, 26, 10, 2, kind === 3 ? paint : '#c5e0ed', '#f7ffff', 1);
        if (kind === 3)
            for (let j = 0; j < 4; j++) line(ctx, [-5, 1 + j * 4, 5, -3 + j * 4], light, 1.8);
    } else if (kind === 4) {
        oval(ctx, 0, -4, 12, 12, paint, light, 2);
        line(ctx, [-5, -7, 0, 0, 5, -7], '#fff', 2);
        box(ctx, -6, 8, 12, 7, 2, '#adc1d2', '#ffefca', 1);
    } else if (kind === 5) {
        oval(ctx, 0, 0, 14, 14, '#fffbec', main, 3);
        ctx.rotate(Math.sin(t * 11) * 1.67);
        line(ctx, [0, 0, 0, -11], '#ee3114', 2.7);
        oval(ctx, 0, 0, 3, 3, '#122a44');
    } else if (kind === 6 || kind === 7) {
        if (kind === 6) {
            line(ctx, [0, -7, 0, -14], light, 2);
            oval(ctx, 0, -15, 2, 2, main);
            box(ctx, -14, -9, 28, 20, 5, '#153047', main, 3);
            for (const x of [-5, 5]) oval(ctx, x, 0, 2, 3, light);
        } else {
            box(ctx, -9, -12, 18, 26, 2, main, light, 1.8);
            box(ctx, -4, -16, 8, 4, 1, light);
            line(ctx, [3, -8, -4, 1, 4, 1, -2, 9], edge, 2);
        }
    } else if (kind === 9) {
        const step = 5 + Math.sin(t * 13) * 2;
        for (let i = -2; i <= 2; i++) oval(ctx, 0, i * step, 11, 4, null, paint, 2.4, -0.22);
    } else {
        for (let i = 0; i < 3; i++) {
            ctx.rotate(turn / 3);
            oval(ctx, 0, -9, 5, 11, paint, light, 1, 0.31);
        }
        oval(ctx, 0, 0, 4.5, 4.5, edge, light, 1.6);
    }
}

export function machineBurst(ctx, t, spread, event) {
    const { kind, glaze } = event;
    const [, main, light] = glaze;
    discharge(ctx, t, spread, kind, event.power);
    ctx.rotate(1.6 * t);
    for (let i = 0; i < 6; i++) {
        ctx.rotate(turn / 6);
        ctx.save();
        ctx.translate(12 + (i % 2 ? 42 : 61) * spread, 0);
        if (i % 2) machine(ctx, t, kind, glaze);
        else {
            ctx.rotate(-6 * t);
            cog(ctx, 11, gradient(ctx, -10, 9, '#ffdc80', '#a25b0a'));
        }
        ctx.restore();
        ctx.rotate(0.24);
        const r = 16 + 85 * spread;
        line(ctx, [r * (0.3 + 0.7 * t), 0, r, 0], main, 3.3);
        line(ctx, [r * (0.3 + 0.7 * t), 0, r, 0], light, 1.1);
        line(ctx, [r - 12, 7, r - 4, 9], '#ffe49c', 1.4);
        ctx.rotate(-0.24);
    }
}
