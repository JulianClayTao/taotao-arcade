import { grades } from '../config/skills.js';
import { bolt, shelves } from './collectionShelf.js';
import { box, line, oval, label, finish, gradient } from '../../../utils/canvas.js';

const gold = '#ffdc7b';
const pearl = '#fff4d9';
const steel = '#162739';

function light(ctx, y, r, color) {
    const halo = ctx.createRadialGradient(0, y, 0, 0, y, r);
    halo.addColorStop(0, color + 'da');
    halo.addColorStop(1, color + '00');
    oval(ctx, 0, y, r, r, halo);
}

function leaves(ctx, x, y, side) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(side, 1);
    for (let i = 0; i < 2; i++) {
        ctx.rotate(i ? 1.1 : -0.48);
        oval(ctx, 7, 0, 8, 4.5, gradient(ctx, -4, 5, '#caef51', '#46802b'), '#47732a', 0.8);
        line(ctx, [1, 0, 11, 0], '#f4f49b', 0.9);
    }
    ctx.restore();
}

// 果园用奶油色的果铺价签，底部的纸带放配方。
function orchard(ctx, legend) {
    const rim = legend ? '#ffad16' : '#ab541c';
    box(ctx, -47, -72, 94, 149, 13, '#59240a');
    box(ctx, -47, -74, 94, 148, 13, gradient(ctx, -74, 74, '#fffce8', '#ffda8f'), rim, 2);
    box(ctx, -43, -70, 86, 140, 10, null, '#efb461', 1);
    const sun = gradient(ctx, -69, 2, '#fde499', '#fff9db');
    oval(ctx, 0, -34, 38, 35, sun);
    leaves(ctx, -39, -58, 1);
    leaves(ctx, 39, -58, -1);
    box(ctx, -43, 41, 86, 29, 8, '#d88a3347');
    for (let i = -4; i <= 4; i++) line(ctx, [i * 9 - 2, 41, i * 9 + 2, 41], '#bf7639', 1);
}

// 用断开的圆弧和刻度围出工坊的仪表盘，配方嵌在下方的金属槽里。
function workshop(ctx, legend) {
    const edge = legend ? gold : '#acc6dc';
    const metal = gradient(ctx, -74, 74, '#91a7b6', '#36465a');
    metal.addColorStop(0.46, '#293847');
    metal.addColorStop(0.58, '#526474');
    box(ctx, -48, -73, 96, 150, 7, '#090f18');
    box(ctx, -47, -74, 94, 148, 7, metal, edge, 1.4);
    box(ctx, -43, -70, 86, 140, 5, gradient(ctx, -68, 58, '#0a1722', '#254158'), steel, 1.5);
    ctx.save();
    ctx.translate(0, -33);
    oval(ctx, 0, 0, 36, 36, '#081422', '#718da2', 1.5);
    for (let i = 0; i < 32; i++) {
        ctx.rotate(Math.PI / 16);
        line(ctx, [0, 32, 0, i % 4 ? 34 : 37], i % 4 ? '#7797ae' : gold, i % 4 ? 1.1 : 2);
    }
    ctx.restore();
    for (const side of [-1, 1]) {
        bolt(ctx, side * 38, -65, 3.2);
        bolt(ctx, side * 38, 35, 2.3);
    }
    box(ctx, -44, 4, 88, 21, 3, '#0a151f', edge, 0.9);
    box(ctx, -44, 42, 88, 28, 3, '#0d1724', '#647b91', 1);
}

function jade(ctx, legend) {
    const edge = legend ? gold : '#cdaa61';
    const silk = gradient(ctx, -70, 75, '#267765', '#07302e');
    silk.addColorStop(0.48, '#115349');
    box(ctx, -46, -73, 92, 148, 21, silk, edge, 1.3);
    box(ctx, -42, -69, 84, 140, 18, null, '#c3ffde47', 1);
    oval(ctx, 0, -33, 37, 37, gradient(ctx, -70, 4, '#041d2b', '#328572'), edge, 1.7);
    oval(ctx, 0, -33, 33, 33, null, '#c9ead280', 1);
    for (const side of [-1, 1]) {
        const x = side * 39;
        line(ctx, [x, -45, x, -22, side * 32, -15, x, -8, x, 1], edge, 1);
        oval(ctx, x, -15, 2.4, 2.4, '#7cf6ba', pearl, 0.8);
    }
    box(ctx, -40, 5, 80, 19, 9, '#092c29', '#c79951', 0.9);
    line(ctx, [-36, 41, 36, 41], '#dcb96294', 1);
}

// 红绸挂签上方留出绳结的位置，技能图标衬在深色夜空上。
function lantern(ctx, legend) {
    const rim = legend ? '#fff19a' : '#edaa46';
    line(ctx, [0, -81, 0, -62], gold, 3);
    ctx.beginPath();
    ctx.moveTo(0, -74);
    ctx.quadraticCurveTo(9, -74, 16, -68);
    ctx.lineTo(37, -64);
    ctx.quadraticCurveTo(39, -56, 46, -55);
    ctx.lineTo(46, 59);
    ctx.quadraticCurveTo(46, 69, 35, 70);
    ctx.lineTo(0, 76);
    ctx.lineTo(-35, 70);
    ctx.quadraticCurveTo(-46, 69, -46, 59);
    ctx.lineTo(-46, -55);
    ctx.quadraticCurveTo(-39, -56, -37, -64);
    ctx.lineTo(-16, -68);
    ctx.quadraticCurveTo(-9, -74, 0, -74);
    ctx.closePath();
    finish(ctx, gradient(ctx, -74, 72, '#58122d', '#af161e'), rim, 1.9);
    oval(ctx, 0, -31, 38, 34, gradient(ctx, -65, 3, '#290f36', '#981a32'), '#ffce707a', 1.3);
    for (const side of [-1, 1]) {
        const x = side * 41;
        line(ctx, [x, -45, x, -6], rim, 1);
        oval(ctx, x, -42, 2.7, 2.7, gold);
    }
    box(ctx, -44, 3, 88, 22, 5, gradient(ctx, 3, 25, '#f3471f', '#a00c17'), rim, 1);
    box(ctx, -43, 42, 86, 27, 11, '#611326', '#eb9a3a', 1.2);
}

const plates = {
    meadow: { draw: orchard, size: 74, ink: '#133931', detail: '#6e321c', button: '#ffc474' },
    orchard: { draw: orchard, size: 73, ink: '#6d290a', detail: '#8c4319', button: '#ffbf3d' },
    jade: { draw: jade, size: 71, ink: '#fff3be', detail: '#baf8df', button: '#9dffcc' },
    workshop: { draw: workshop, size: 66, ink: '#ffe3a1', detail: '#cae9ff', button: '#ffab24' },
    lantern: { draw: lantern, size: 71, ink: '#fff6bd', detail: '#ffdfae', button: '#ffb733' }
};

function marked(ctx) {
    oval(ctx, -34, -60, 9, 9, '#096544', pearl, 1.4);
    line(ctx, [-38, -60, -35, -57, -30, -63], pearl, 2.2);
}

export function drawPlate(ctx, art, skill, effect, found) {
    const { theme, skillIcons } = art;
    const { draw, size, ink, detail } = plates[theme];
    const legendary = skill.rank === 2;
    if (legendary) {
        ctx.save();
        ctx.shadowBlur = 9;
        ctx.shadowColor = '#ffc43b';
        box(ctx, -45, -69, 90, 140, 16, '#ffaa29');
        ctx.restore();
    }
    draw(ctx, legendary);
    const y = theme === 'lantern' ? -31 : -33;
    if (legendary) light(ctx, y, 42, '#ffca42');

    // 技能图集固定两行三列，顺序与图谱和试招一致。
    const w = skillIcons.width / 3;
    const h = skillIcons.height / 2;
    const sx = (skill.form % 3) * w;
    const sy = Math.floor(skill.form / 3) * h;
    ctx.save();
    ctx.shadowColor = '#16091491';
    ctx.shadowOffsetY = 2;
    ctx.shadowBlur = 3;
    ctx.drawImage(skillIcons, sx, sy, w, h, -size / 2, y - size / 2, size, size);
    ctx.restore();
    if (found) marked(ctx);
    if (skill.rank > 0) {
        const rim = legendary ? '#fff2ab' : '#e9e3ff';
        const tint = legendary ? '#9d420a' : '#613c94';
        box(ctx, 14, -75, 32, 17, 6, tint, rim, 1);
        label(ctx, grades[skill.rank], 30, -66, 11.5, rim, 900);
    }
    label(ctx, skill.name, 0, 15, 16, ink, 900);
    label(ctx, effect, 0, 33, 12, detail, 700);
}

export function drawFinaleButton(ctx, theme, pressed) {
    const { shadow } = shelves[theme];
    const radius = theme === 'workshop' ? 6 : 20;
    const fill = gradient(ctx, -19, 20, pearl, plates[theme].button);
    ctx.save();
    if (pressed) ctx.translate(0, 3);
    box(ctx, -82, -15, 164, 40, radius, shadow, '#d99c4c', 1.5);
    box(ctx, -82, -20, 164, 40, radius, fill, '#fff3aa', 1.75);
    box(ctx, -77, -16, 154, 32, radius - 4, null, shadow + '55', 1);
    for (const side of [-1, 1]) {
        if (theme === 'workshop') bolt(ctx, side * 69, 0, 4.3);
        else if (theme === 'orchard' || theme === 'meadow') leaves(ctx, side * 67, 2, side);
        else {
            const x = side * 68;
            line(ctx, [x - 5, 0, x, -5, x + 5, 0, x, 5, x - 5, 0], shadow, 1.3);
        }
    }
    ctx.beginPath();
    ctx.moveTo(-55, -7);
    ctx.lineTo(-44, 0);
    ctx.lineTo(-55, 7);
    finish(ctx, shadow);
    label(ctx, '预览通关演出', 10, 0, 15, shadow, 900);
    ctx.restore();
}
