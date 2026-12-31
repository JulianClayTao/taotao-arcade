import { finish } from '../../../utils/canvas.js';

const metals = {
    gold: [
        '#7a390f',
        '#ffce64',
        '#fffbd0',
        '#de8625',
        '#ffdd7f',
        '#fff7bd',
        '#b56114',
        '#ffda70',
        '#874717'
    ],
    steel: [
        '#243449',
        '#718aa0',
        '#edfaff',
        '#7c8fa7',
        '#41576e',
        '#a7bfcd',
        '#31425c',
        '#d5ecfb',
        '#4a5d76'
    ],
    bronze: [
        '#5c2a0e',
        '#de761d',
        '#ffdc8d',
        '#e58027',
        '#78340d',
        '#ffcc6d',
        '#ea8029',
        '#ffda8c',
        '#934817'
    ],
    jade: [
        '#063431',
        '#1b8874',
        '#12604c',
        '#3cb88e',
        '#0a675a',
        '#0e8979',
        '#044543',
        '#37bd98',
        '#052929'
    ]
};

export function alloy(ctx, radius, material) {
    const g = ctx.createLinearGradient(-radius, 0, radius, 0);
    const stops = metals[material];
    stops.forEach((color, i) => g.addColorStop(i / (stops.length - 1), color));
    return g;
}

// 仅投影弧线的路径，不压扁金属包边的横截面。
export function band(ctx, x, y, rx, ry, a, b, ink, width) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(rx, ry);
    ctx.beginPath();
    ctx.arc(0, 0, 1, a, b);
    ctx.restore();
    finish(ctx, null, ink, width);
}

// 撞击从最近的边缘开始，沿圆周双向传到对面。
export function pulse({ angle, power }, position) {
    if (power < 0.01) return 0;
    const distance = Math.acos(Math.cos(position - angle));
    const spread = Math.PI * (1 - power);
    const offset = distance - spread;
    return Math.sqrt(power) * Math.exp(-4 * offset * offset);
}
