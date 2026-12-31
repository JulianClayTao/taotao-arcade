import { box, line, oval, label, finish, gradient } from '../../../utils/canvas.js';

const gold = '#ffda82';
const ivory = '#fff4d4';
const red = '#841529';
const blue = '#122331';

export function bolt(ctx, x, y, r) {
    oval(ctx, x, y, r, r, gradient(ctx, y - r, y + r, '#fff8ce', '#91754f'), blue, 1);
    line(ctx, [x - r * 0.51, y + r * 0.36, x + r * 0.51, y - r * 0.36], blue, 1);
}

function rack(ctx, y, top, bottom) {
    box(ctx, 42, y, 306, 10, 3, gradient(ctx, y, y + 10, top, bottom), '#250e1166', 1);
    line(ctx, [46, y + 1, 344, y + 1], '#fffada88', 1.5);
}

function orchard(ctx, y) {
    // 水果铺的木搁板有一截露在价签下方。
    rack(ctx, y + 66, '#f5b557', '#783810');
    for (let i = 0; i < 7; i++) {
        const x = 53 + i * 43;
        line(ctx, [x, y + 71, x + 13, y + 70, x + 26, y + 72], '#8b471d92', 1.1);
    }
}

function basket(ctx, active) {
    oval(ctx, 0, 10, 33, 29, gradient(ctx, -26, 32, '#fff8ac3d', '#ffd64c00'));
    oval(ctx, 0, 19, 31, 10, '#56200e', '#ffc167', 3);
    ctx.beginPath();
    ctx.moveTo(-31, 19);
    ctx.lineTo(-23, 33);
    ctx.quadraticCurveTo(0, 40, 23, 33);
    ctx.lineTo(31, 19);
    ctx.quadraticCurveTo(0, 32, -31, 19);
    finish(ctx, gradient(ctx, 19, 35, '#ffa836', '#b5641a'), '#733510', 1.2);
    for (let i = -3; i <= 3; i++)
        line(ctx, [i * 8, 26 - Math.abs(i), i * 7, 34 - Math.abs(i)], '#ffd279', 3);
    oval(ctx, 0, 19, 31, 8, null, active ? '#fffc9a' : '#ffe091', 2);
}

function workshop(ctx, y) {
    rack(ctx, y + 88, '#708ea1', '#1b2933');
    for (const x of [49, 341]) bolt(ctx, x, y + 93, 3);
}

function drawer(ctx, active) {
    const edge = active ? '#ffbd42' : '#7991a4';
    box(ctx, -35, -34, 70, 91, 5, gradient(ctx, -34, 52, '#63798b', '#21303e'), blue, 2);
    box(ctx, -31, -30, 62, 62, 4, gradient(ctx, -24, 34, '#081421', '#284051'), edge, 1.4);
    for (const x of [-24, 24]) {
        bolt(ctx, x, -24, 2.6);
        line(ctx, [x - 3, 26, x + 3, 26], active ? gold : '#638593', 2);
    }
    for (let i = -1; i <= 1; i++)
        line(ctx, [i * 9 - 3, 27, i * 9 + 3, 27], active ? gold : '#638593', 2);
}

function cabinet(ctx, y) {
    rack(ctx, y + 63, '#b06632', '#451c1a');
    line(ctx, [45, y + 66, 345, y + 66], gold, 1);
    for (const x of [45, 345]) line(ctx, [x, y + 13, x, y + 60], '#deb57670', 1);
}

function moonGate(ctx, active) {
    const edge = active ? '#fffacd' : '#dec17c';
    oval(ctx, 0, -2, 32, 32, gradient(ctx, -34, 30, '#041e27', '#287469'), edge, 1.5);
    ctx.beginPath();
    ctx.arc(0, -2, 28.5, -2.95, -0.19);
    finish(ctx, null, '#fffad286', 1);
    oval(ctx, 0, 26, 28, 7, '#38231d', '#d29442', 1.8);
    box(ctx, -24, 26, 48, 7, 2, gradient(ctx, 26, 33, '#a85636', '#4f221e'), edge, 1);
    line(ctx, [-17, 29, 17, 29], '#ffcd77', 1);
}

function stall(ctx, y) {
    line(ctx, [42, y + 1, 348, y + 1], '#fccc56', 1.6);
    for (const x of [47, 343]) {
        line(ctx, [x, y + 1, x, y + 27], gold, 1);
        oval(ctx, x, y + 14, 3, 3, gold);
    }
}

function festive(ctx, active) {
    const edge = active ? '#ffffb5' : '#f4b046';
    ctx.beginPath();
    ctx.moveTo(-32, 28);
    ctx.lineTo(-32, -9);
    ctx.quadraticCurveTo(-32, -24, -18, -24);
    ctx.quadraticCurveTo(0, -42, 18, -24);
    ctx.quadraticCurveTo(32, -24, 32, -9);
    ctx.lineTo(32, 28);
    ctx.closePath();
    finish(ctx, gradient(ctx, -28, 27, '#430a28', '#b63222'), edge, 1.6);
    for (let i = 0; i < 9; i++) {
        const a = (Math.PI * i) / 8;
        line(ctx, [0, 24, 29 * Math.cos(a), 20 - 39 * Math.sin(a)], '#ffdd7950', 1.4);
    }
    box(ctx, -34, 23, 68, 9, 4, '#b71616', edge, 2);
    box(ctx, -23, 26, 46, 2, 1, edge);
}

export const shelves = {
    meadow: {
        row: orchard,
        slot: basket,
        accent: '#ffda83',
        ink: '#fff9da',
        plate: '#186051',
        edge: '#d3b361',
        shadow: '#0a322b',
        radius: 10
    },
    orchard: {
        row: orchard,
        slot: basket,
        accent: '#ffdf8a',
        ink: '#5a240a',
        plate: '#fff2c3',
        edge: '#ae531d',
        shadow: '#562008',
        radius: 6
    },
    jade: {
        row: cabinet,
        slot: moonGate,
        accent: '#aeffda',
        ink: '#fcf0c5',
        plate: '#14443d',
        edge: '#ceae6e',
        shadow: '#052222',
        radius: 10
    },
    workshop: {
        row: workshop,
        slot: drawer,
        accent: '#ffc751',
        ink: '#f5fcff',
        plate: blue,
        edge: '#7995a6',
        shadow: '#0a131c',
        radius: 3
    },
    lantern: {
        row: stall,
        slot: festive,
        accent: '#ffde64',
        ink: '#fff0b6',
        plate: red,
        edge: '#edaf35',
        shadow: '#690616',
        radius: 5
    }
};

function titleTrim(ctx, theme, color, distance) {
    for (const side of [-1, 1]) {
        if (theme === 'orchard' && side < 0) continue;
        ctx.save();
        ctx.translate(195 + side * distance, 43);
        ctx.scale(side, 1);
        if (theme === 'orchard' || theme === 'meadow') {
            for (let i = 0; i < 3; i++) {
                oval(
                    ctx,
                    10 + i * 11,
                    i % 2 ? -5 : 3,
                    9,
                    4.6,
                    i === 1 ? '#b0d94c' : '#7bbb36',
                    '#faf1a1',
                    0.9,
                    i % 2 ? -0.67 : 0.56
                );
            }
        } else if (theme === 'workshop') {
            for (let j = 0; j < 5; j++)
                line(ctx, [j * 8 + 1, 6, j * 8 + 6, -6], j % 2 ? blue : color, 5);
        } else {
            line(ctx, [0, 0, 12, 0, 19, -6, 26, 0, 42, 0], gold, 1.6);
            line(ctx, [12, 0, 19, 6, 26, 0], gold, 1.6);
            oval(ctx, 19, 0, 3, 3, color);
        }
        ctx.restore();
    }
}

export function drawCabinet(ctx, theme, art, title, height) {
    const { accent, shadow } = shelves[theme];
    ctx.save();
    ctx.shadowColor = '#090511ba';
    ctx.shadowBlur = 22;
    ctx.shadowOffsetY = 10;
    box(ctx, 16, 0, 358, height, 18, shadow);
    ctx.restore();
    ctx.save();
    box(ctx, 16, 0, 358, height, 17, shadow);
    ctx.clip();
    if (art.shelf) ctx.drawImage(art.shelf, 16, 0, 358, height);
    ctx.restore();
    box(ctx, 16, 0, 358, height, 17, null, '#ffdf9880', 1.1);
    titleTrim(ctx, theme, accent, title.length * 13 + 16);
    label(ctx, title, 195, 46, 27, shadow, 900);
    label(ctx, title, 195, 43, 27, ivory, 900);
}

export function shelfProgress(ctx, theme, count, total) {
    const { accent } = shelves[theme];
    box(ctx, 70, 65, 251, 28, 14, '#12081566', '#fff4c732', 1);
    label(ctx, '已收集', 105, 79, 13, ivory);
    for (let i = 0; i < total; i++) {
        const filled = i < count;
        const x = 138 + i * 9.2;
        box(
            ctx,
            x,
            75,
            7,
            8,
            theme === 'workshop' ? 1 : 3.5,
            filled ? accent : '#00000045',
            filled ? ivory : '#ffffff61',
            0.8
        );
    }
    label(ctx, count + ' / ' + total, 282, 79, 14, accent, 900);
}

export function shelfLabel(ctx, style, name, open, selected) {
    const { ink, edge, plate, radius, accent } = style;
    const text = selected ? '#371a0a' : ink;
    box(ctx, -33, 34, 66, 21, radius, selected ? gold : plate, selected ? ivory : edge, 1);
    if (!open) {
        ctx.beginPath();
        ctx.arc(-24, 43, 2.7, Math.PI, Math.PI * 2);
        finish(ctx, null, text, 1.55);
        box(ctx, -28, 43, 8, 6, 1.6, text);
    } else {
        line(
            ctx,
            [-28, 44, -25, 47, -20, 41],
            selected || style === shelves.orchard ? text : accent,
            2
        );
    }
    label(ctx, name, 6, 45, Math.min(13, 45 / name.length), text, 800);
}
