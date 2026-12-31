import { flatShape } from './layout.js';
import {
    kiwi,
    pear,
    apple,
    banana,
    cherry,
    orange,
    blueberry,
    pineapple,
    strawberry,
    watermelon,
    orchardBack
} from './orchard.js';
import { workshop, workshopBack } from './workshop.js';
import { box, line, oval, finish, gradient } from '../../../utils/canvas.js';

// 前六种纹样取自原图集，其余直接在同尺寸的牌面上绘制。
const motifs = [
    [322, 544, 77, 96],
    [431, 292, 78, 94],
    [332, 425, 85, 94],
    [521, 298, 74, 88],
    [345, 301, 73, 87],
    [246, 436, 77, 87],
    butterfly,
    lantern,
    swallow,
    peach,
    crab,
    grapes
];

// 按明面、露角、共用完整牌背的顺序缓存纹理。
const sealed = motifs.length * 2;
const orchard = [
    apple,
    watermelon,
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
const themes = {
    orchard: {
        motifs: orchard,
        back: orchardBack,
        face: ['#fffce6', '#ffe5af'],
        border: ['#fff1ad', '#bc670b'],
        side: ['#ffb341', '#77410e', '#d38c29']
    },
    workshop: {
        motifs: workshop,
        back: workshopBack,
        face: ['#f5fcff', '#b1c7d8'],
        border: ['#ddf4ff', '#334c68'],
        side: ['#93aabe', '#1e2a43', '#66859a']
    }
};

// 玉质底色上的纹样共用描金和下沿的浮雕阴影。高光留在外轮廓内，缩小后图案依然清楚。
function enamel(ctx, color) {
    ctx.save();
    ctx.shadowColor = '#57230080';
    ctx.shadowBlur = 4;
    ctx.shadowOffsetY = 3;
    finish(ctx, color, '#844107', 4);
    ctx.restore();
    finish(ctx, null, gradient(ctx, 34, 145, '#ffdf88', '#ce892b'), 2);
}

function butterfly(ctx) {
    const wing = gradient(ctx, 34, 105, '#09dbb8', '#004345');
    const tail = gradient(ctx, 87, 143, '#094e56', '#0dbb9a');
    for (const side of [-1, 1]) {
        ctx.save();
        ctx.translate(76, 0);
        ctx.scale(side, 1);
        ctx.beginPath();
        ctx.moveTo(1, 90);
        ctx.bezierCurveTo(48, 79, 57, 110, 29, 135);
        ctx.bezierCurveTo(13, 150, 4, 117, 1, 90);
        enamel(ctx, tail);

        ctx.beginPath();
        ctx.moveTo(3, 98);
        ctx.bezierCurveTo(0, 74, 29, 33, 55, 35);
        ctx.bezierCurveTo(68, 37, 55, 82, 41, 91);
        ctx.quadraticCurveTo(29, 100, 3, 98);
        enamel(ctx, wing);

        ctx.beginPath();
        ctx.moveTo(11, 86);
        ctx.quadraticCurveTo(36, 49, 52, 47);
        ctx.quadraticCurveTo(45, 72, 11, 86);
        finish(ctx, '#9bffea90');
        oval(ctx, 46, 53, 4, 8, '#d1fff0', null, 0, 0.75);
        oval(ctx, 26, 115, 7, 11, '#034f55', '#ffd77c', 2, 0.64);
        oval(ctx, 24, 111, 2, 4, '#beffeaab', null, 0, 0.67);
        ctx.beginPath();
        ctx.moveTo(0, 77);
        ctx.quadraticCurveTo(4, 58, 13, 53);
        finish(ctx, null, '#603308', 3);
        ctx.restore();
    }
    oval(ctx, 76, 96, 6, 31, '#123c31', '#fcd175', 2);
    oval(ctx, 76, 71, 6, 7, '#094138', '#ffe9a2', 2);
}

function lantern(ctx) {
    const metal = gradient(ctx, 44, 135, '#fbce53', '#a23c03');
    oval(ctx, 76, 40, 13, 17, null, '#9c4c0f', 5);
    oval(ctx, 76, 40, 13, 17, null, '#ffc754', 2);
    line(ctx, [76, 119, 76, 148], '#962800', 7);
    box(ctx, 65, 137, 22, 21, 5, '#ea4906', '#b13408', 2);
    for (const x of [71, 77, 83]) line(ctx, [x, 140, x, 155], '#ffb73d', 2);
    oval(ctx, 76, 133, 8, 7, '#fdba27', '#ad4a0d', 2);
    for (const y of [37, 111]) box(ctx, 51, y, 50, 15, 5, metal, '#833709', 3);

    const silk = ctx.createRadialGradient(63, 66, 2, 73, 82, 57);
    silk.addColorStop(0, '#ffbb31');
    silk.addColorStop(0.55, '#fe6100');
    silk.addColorStop(1, '#ab1200');
    oval(ctx, 76, 81, 56, 37);
    enamel(ctx, silk);
    for (const w of [42, 19]) oval(ctx, 76, 81, w, 37, null, '#ffcf57', 3);
    oval(ctx, 49, 62, 10, 4, '#fff5bdc9', null, 0, -0.81);
}

function swallow(ctx) {
    ctx.translate(80, 86);
    ctx.scale(0.95, 0.95);
    ctx.rotate(-0.31);
    ctx.beginPath();
    ctx.moveTo(0, -55);
    ctx.lineTo(6, -46);
    ctx.quadraticCurveTo(16, -41, 14, -24);
    ctx.bezierCurveTo(34, -37, 57, -36, 66, -28);
    ctx.quadraticCurveTo(42, -24, 19, 11);
    ctx.lineTo(18, 4);
    ctx.lineTo(11, 18);
    ctx.quadraticCurveTo(13, 42, 28, 69);
    ctx.quadraticCurveTo(7, 53, 0, 35);
    ctx.quadraticCurveTo(-8, 53, -29, 69);
    ctx.quadraticCurveTo(-11, 42, -11, 18);
    ctx.lineTo(-18, 4);
    ctx.lineTo(-19, 11);
    ctx.quadraticCurveTo(-42, -24, -66, -28);
    ctx.bezierCurveTo(-57, -36, -34, -37, -14, -24);
    ctx.quadraticCurveTo(-16, -41, -6, -46);
    ctx.closePath();
    enamel(ctx, gradient(ctx, -44, 52, '#30415a', '#080d1a'));
    oval(ctx, 0, -4, 10, 19, '#ffefd0');
    oval(ctx, 0, -26, 8, 6, '#bf3509');
    for (const side of [-1, 1]) {
        oval(ctx, 7 * side, -38, 2.3, 2.3, '#fffcc2');
        oval(ctx, 31 * side, -20, 17, 4, '#6f90ab', null, 0, side * -0.49);
    }
}

function peach(ctx) {
    const blush = ctx.createRadialGradient(55, 106, 5, 71, 100, 66);
    blush.addColorStop(0, '#ffe68b');
    blush.addColorStop(0.48, '#ff9060');
    blush.addColorStop(0.87, '#ef335e');
    blush.addColorStop(1, '#b51246');
    ctx.beginPath();
    ctx.moveTo(78, 153);
    ctx.bezierCurveTo(53, 144, 21, 130, 21, 92);
    ctx.bezierCurveTo(19, 60, 50, 49, 76, 65);
    ctx.bezierCurveTo(100, 47, 132, 64, 131, 93);
    ctx.bezierCurveTo(130, 129, 97, 143, 78, 153);
    enamel(ctx, blush);
    ctx.beginPath();
    ctx.moveTo(77, 64);
    ctx.bezierCurveTo(108, 87, 87, 128, 78, 144);
    ctx.bezierCurveTo(85, 125, 97, 92, 77, 72);
    finish(ctx, '#ab194e9e');
    oval(ctx, 46, 81, 7, 14, '#fff1cec9', null, 0, 0.69);
    oval(ctx, 36, 99, 3.7, 4, '#fff1cebd');
    line(ctx, [77, 65, 64, 32], '#7c3605', 7);

    ctx.beginPath();
    ctx.moveTo(72, 55);
    ctx.quadraticCurveTo(76, 21, 125, 26);
    ctx.quadraticCurveTo(111, 66, 72, 55);
    enamel(ctx, gradient(ctx, 25, 58, '#72bd1b', '#11551e'));
    line(ctx, [75, 54, 113, 33], '#c9df5d', 2);
}

function crab(ctx) {
    ctx.translate(76, 0);
    const claw = gradient(ctx, 37, 80, '#ff6120', '#ab1205');
    for (const side of [-1, 1]) {
        ctx.save();
        ctx.scale(side, 1);
        for (let i = 0; i < 4; i++) {
            const x = 58 - i * i * 2;
            const y = 79 + i * 15;
            const leg = [24 - i * 2, 88 + i * 9, x - 7, y, x + 2, y + 12];
            line(ctx, leg, '#9d2805', 8);
            line(ctx, leg, '#ff5e1d', 5);
        }
        line(ctx, [29, 90, 43, 64], '#9f2609', 12);
        line(ctx, [29, 90, 43, 64], '#f54710', 8);
        ctx.beginPath();
        ctx.moveTo(42, 70);
        ctx.bezierCurveTo(20, 70, 16, 43, 34, 31);
        ctx.lineTo(40, 51);
        ctx.lineTo(56, 35);
        ctx.bezierCurveTo(71, 50, 57, 70, 42, 70);
        enamel(ctx, claw);
        oval(ctx, 53, 53, 3, 7, '#ffce89', null, 0, 0.4);
        line(ctx, [13, 77, 16, 61], '#b52707', 8);
        oval(ctx, 16, 60, 6, 7, '#431a0d', '#ffbc45', 2);
        oval(ctx, 14, 58, 2, 2, '#fff5ca');
        ctx.restore();
    }
    const shell = ctx.createRadialGradient(-9, 85, 3, 0, 96, 36);
    shell.addColorStop(0, '#ff9740');
    shell.addColorStop(0.52, '#fc4109');
    shell.addColorStop(1, '#ad0a03');
    oval(ctx, 0, 96, 38, 28);
    enamel(ctx, shell);
    oval(ctx, -16, 82, 10, 3, '#ffdfac', null, 0, -0.48);
    ctx.beginPath();
    ctx.moveTo(-19, 111);
    ctx.quadraticCurveTo(0, 122, 19, 111);
    finish(ctx, null, '#ffb458', 2);
}

function grapes(ctx) {
    ctx.translate(76, 90);
    ctx.rotate(0.08);
    ctx.translate(0, -90);
    line(ctx, [1, 69, 2, 43, 18, 22], '#66370f', 8);
    ctx.beginPath();
    ctx.moveTo(3, 48);
    ctx.quadraticCurveTo(-14, 15, -51, 29);
    ctx.quadraticCurveTo(-29, 61, 3, 48);
    enamel(ctx, gradient(ctx, 25, 55, '#88bd22', '#215415'));
    line(ctx, [-39, 33, -2, 48], '#d1eb7c', 2);
    ctx.beginPath();
    ctx.moveTo(3, 46);
    ctx.bezierCurveTo(14, 33, 44, 28, 42, 42);
    ctx.bezierCurveTo(41, 53, 27, 52, 33, 41);
    finish(ctx, null, '#40701b', 3);

    // 从尖端向上画，让前排果实压住后排，缩小后仍能辨出果粒。
    for (const [x, y] of [
        [0, 137],
        [-12, 111],
        [15, 111],
        [-26, 87],
        [27, 86],
        [-30, 65],
        [30, 65],
        [0, 62],
        [1, 91]
    ]) {
        const berry = ctx.createRadialGradient(x - 6, y - 7, 1, x, y, 17);
        berry.addColorStop(0, '#d890ff');
        berry.addColorStop(0.48, '#8721cb');
        berry.addColorStop(1, '#34065b');
        oval(ctx, x, y, 17, 17);
        enamel(ctx, berry);
        oval(ctx, x - 6, y - 7, 5, 2.7, '#fff0ffcd', null, 0, -0.56);
    }
}

export function paintFace(ctx, jade, kind, theme = 'jade') {
    const style = themes[theme];
    const border = style?.border || ['#fffad5', '#936223'];
    ctx.save();
    box(ctx, 0, 0, 152, 180, 24, gradient(ctx, 0, 180, ...border));
    box(ctx, 3, 4, 146, 171, 21, style?.side[1] || '#f0c383', '#ffe7ae', 2);
    box(ctx, 5, 5, 142, 165, 20, null);
    ctx.clip();
    const motif = (style?.motifs || motifs)[kind];
    if (typeof motif === 'function') {
        ctx.save();
        ctx.fillStyle = gradient(ctx, 5, 170, ...(style?.face || ['#edd8b6', '#d8b98e']));
        ctx.fillRect(5, 5, 142, 165);
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        if (theme === 'workshop') ctx.translate(76, 89);
        motif(ctx);
        ctx.restore();
    } else ctx.drawImage(jade, ...motif, 5, 5, 142, 165);
    if (style) {
        box(ctx, 6, 7, 140, 162, 19, null, gradient(ctx, 6, 170, ...border), 5);
        box(ctx, 10, 11, 132, 154, 15, null, '#ffffff90', 2);
        if (theme === 'workshop') {
            for (const x of [17, 135])
                for (const y of [18, 156]) oval(ctx, x, y, 3.5, 3.5, '#243a50', '#ffb442', 1.7);
        }
        ctx.restore();
        return;
    }
    const edge = ctx.createLinearGradient(0, 0, 152, 0);
    for (const [stop, color] of [
        [0, '#f7c46f'],
        [0.05, '#fffad9bf'],
        [0.13, '#fff8e000'],
        [0.87, '#ffda8000'],
        [1, '#91501577']
    ])
        edge.addColorStop(stop, color);
    ctx.fillStyle = edge;
    ctx.fillRect(0, 0, 152, 180);
    box(ctx, 5, 6, 142, 164, 20, null, gradient(ctx, 6, 170, '#fffde8', '#ac692b'), 4);
    box(ctx, 8, 9, 136, 158, 17, null, gradient(ctx, 9, 167, '#fffcdf9f', '#fff4b600'), 2);
    ctx.restore();
}

function pendant(ctx, scale, x, y) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    const relief = gradient(ctx, -53, 54, '#fffcd6', '#cc771c');
    ctx.beginPath();
    for (let i = 0; i < 4; i++) {
        ctx.rotate(Math.PI / 2);
        ctx.moveTo(0, -53);
        ctx.lineTo(9, -42);
        ctx.lineTo(9, -34);
        ctx.bezierCurveTo(10, -28, 32, -26, 27, -14);
        ctx.bezierCurveTo(22, -4, 9, -11, 15, -18);
        ctx.lineTo(19, -16);
        ctx.moveTo(0, -53);
        ctx.quadraticCurveTo(-7, -38, -27, -30);
        ctx.lineTo(-33, -33);
        ctx.lineTo(-30, -27);
        ctx.quadraticCurveTo(-38, -7, -53, 0);
        ctx.moveTo(0, -20);
        ctx.lineTo(7, -29);
        ctx.lineTo(0, -37);
        ctx.lineTo(-7, -29);
        ctx.closePath();
    }
    finish(ctx, null, '#311d0f', 6);
    finish(ctx, null, relief, 3.8);
    finish(ctx, null, '#fff1b5', 1.25);
    const gem = ctx.createRadialGradient(-5, -7, 0, -1, -2, 17);
    gem.addColorStop(0, '#fcfff0');
    gem.addColorStop(0.23, '#80efd0');
    gem.addColorStop(0.65, '#007363');
    gem.addColorStop(1, '#02261f');
    oval(ctx, 0, 0, 18, 18, '#7b4715', relief, 3.5);
    oval(ctx, 0, 0, 14, 14, gem, '#fff2b6', 2.5);
    ctx.restore();
}

function sleeve(ctx, half, theme) {
    ctx.save();
    box(ctx, 0, 0, 152, 180, 24, null);
    ctx.clip();
    if (half) {
        ctx.beginPath();
        ctx.moveTo(0, 133);
        ctx.lineTo(152, 34);
        ctx.lineTo(152, 180);
        ctx.lineTo(0, 180);
        ctx.closePath();
        ctx.clip();
    }
    const style = themes[theme];
    if (style) {
        style.back(ctx, half);
        ctx.restore();
        return;
    }
    const gold = ctx.createLinearGradient(16, 0, 124, 160);
    for (const [p, color] of [
        [0, '#ffe19f'],
        [0.14, '#fffce2'],
        [0.31, '#ae7029'],
        [0.61, '#ffe49b'],
        [0.86, '#a65913'],
        [1, '#ffdd70']
    ])
        gold.addColorStop(p, color);
    const stone = ctx.createRadialGradient(54, 31, 0, 76, 68, 118);
    stone.addColorStop(0, '#228a7e');
    stone.addColorStop(0.54, '#075448');
    stone.addColorStop(0.89, '#042b2d');
    stone.addColorStop(1, '#157264');
    box(ctx, 0, 0, 152, 180, 24, gold);
    box(ctx, 5, 5, 142, 169, 20, stone, '#67451c', 2);
    box(ctx, 10, 10, 132, 159, 16, null, gold, 2);
    for (let i = 0; i < 7; i++) {
        const y = 42 + i * 31;
        ctx.beginPath();
        ctx.moveTo(11, y);
        ctx.bezierCurveTo(65, y - 10, 61, y - 85, 141, y - 76);
        finish(ctx, null, '#9afbd60e', 10);
    }
    for (const x of [22, 130])
        for (const y of [22, 157]) {
            const dx = x === 22 ? 1 : -1;
            const dy = y === 22 ? 1 : -1;
            line(ctx, [x, y + 17 * dy, x, y, x + 17 * dx, y], gold, 4);
            oval(ctx, x + 8 * dx, y + 8 * dy, 3.7, 3.7, '#ffdd96');
        }
    if (half) {
        line(ctx, [0, 133, 152, 34], '#4c1f0a', 21);
        line(ctx, [0, 133, 152, 34], gold, 16);
        line(ctx, [0, 133, 152, 34], '#fff5b8', 4);
        line(ctx, [9, 144, 144, 56], gold, 1.8);
        pendant(ctx, 0.62, 93, 121);
    } else {
        oval(ctx, 76, 90, 52, 53, null, '#efc97980', 1.8);
        pendant(ctx, 1.07, 76, 90);
        for (const y of [22, 157]) oval(ctx, 76, y, 5, 5, gold);
    }
    ctx.restore();
}

function paint(ctx, jade, index, theme) {
    if (index !== sealed) paintFace(ctx, jade, index % motifs.length, theme);
    if (index >= motifs.length) sleeve(ctx, index !== sealed, theme);
}

export function createFaces(createCanvas, jade, theme = 'jade') {
    return Array.from({ length: sealed + 1 }, (_, index) => {
        const surface = createCanvas?.(152, 180);
        if (surface) paint(surface.getContext('2d'), jade, index, theme);
        return surface;
    });
}

// 未翻牌时暗面两侧都不挂真实牌图。翻开时把封套移到背面，接近侧立后才装入明面。
export function tileSides(p) {
    const cover = p.cover ?? p.tile.hidden ?? 0;
    const kind = p.tile.kind;
    let front = kind;
    if (cover === 1) front = motifs.length + kind;
    if (cover === 2) front = sealed;
    const ry = p.ry || 0;
    if (!cover || p.flip === undefined) return { front, back: sealed, ry };
    const flip = Math.max(0, Math.min(1, p.flip));
    return {
        front: flip >= 0.5 ? kind : sealed,
        back: flip < 0.5 ? front : sealed,
        ry: ry + (1 - flip) * Math.PI
    };
}

export function drawFlat(ctx, poses, faces, jade, theme = 'jade') {
    const [light, dark, base] = themes[theme]?.side || ['#339b7b', '#094336', '#2e7660'];
    for (const p of poses) {
        const { front, back, ry } = tileSides(p);
        const { facing, width, edge, full, heightScale } = flatShape(p, ry);
        const s = p.scale ?? 1;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rz || 0);
        ctx.scale(s, s * heightScale);
        const rim = ctx.createLinearGradient(0, -22, 0, 26);
        rim.addColorStop(0, '#fff9b9');
        rim.addColorStop(0.09, light);
        rim.addColorStop(0.7, dark);
        rim.addColorStop(0.92, base);
        rim.addColorStop(1, '#805522');
        box(
            ctx,
            -full / 2,
            -22,
            full,
            48,
            6,
            rim,
            gradient(ctx, -21, 26, '#ffe198', '#b1752d'),
            1.2
        );
        // 侧立时仍保留两道金边，让翻面中点呈现牌的真实厚度。
        if (Math.abs(edge) > 6) {
            const x = Math.sign(facing ? -edge : edge) * width * 0.5;
            for (const side of [-1, 1]) {
                const dx = x + side * (Math.abs(edge) * 0.5 - 2);
                line(ctx, [dx, -19, dx, 23], '#f6c969', 1.1);
            }
        }
        if (width > 0.18) {
            ctx.translate((facing ? edge : -edge) / 2 - width / 2, -22.5);
            const index = facing ? front : back;
            const surface = faces[index];
            if (surface) ctx.drawImage(surface, 0, 0, width, 45);
            else {
                ctx.scale(width / 152, 0.25);
                paint(ctx, jade, index, theme);
            }
        }
        ctx.restore();
    }
}
