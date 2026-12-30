import { sprites } from '../config/sprites.js';
import { box, finish, gradient } from '../../../utils/canvas.js';

export const cream = '#fff0c6';
export const gold = '#ffd686';
export const mist = '#b8dfd9';

export function sprite(ctx, art, name, x, y, w, h) {
    const [sx, sy, sw, sh] = sprites[name];
    const height = h ?? (w * sh) / sw;
    ctx.drawImage(art.chimes, sx, sy, sw, sh, x - w / 2, y - height / 2, w, height);
}

export function lettering(ctx, text, x, y, size, fill = cream, align = 'center', weight = 700) {
    ctx.font = `${weight} ${size}px "STKaiti","KaiTi","Songti SC","SimSun","PingFang SC",serif`;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.fillStyle = fill;
    ctx.fillText(String(text), x, y);
}

export function circle(ctx, x, y, r, fill, stroke, width = 1) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    finish(ctx, fill, stroke, width);
}

export function diamond(ctx, x, y, r, color = gold) {
    ctx.beginPath();
    ctx.moveTo(x, y - r);
    ctx.lineTo(x + r * 0.7, y);
    ctx.lineTo(x, y + r);
    ctx.lineTo(x - r * 0.7, y);
    ctx.closePath();
    finish(ctx, color);
}

const paints = {
    gold: ['#ffedab', '#eda645', '#66340f', '#87511c', '#ffebac'],
    teal: ['#146665', '#093238', '#fff2c6', '#b4ded5', '#c3a265'],
    ruby: ['#b43d31', '#701c22', '#fff0c2', '#ffd4ab', '#f3b969'],
    indigo: ['#464578', '#211e44', '#fff0c2', '#e1d5ff', '#be9963']
};

export function plate(ctx, x, y, w, h, tone, raised = 0) {
    const [top, bottom, ink, sub, edge] = paints[tone];
    const l = x - w / 2,
        t = y - h / 2;
    const r = Math.min(15, h / 3);
    if (raised) box(ctx, l, t + raised, w, h, r, '#140d0d9c', '#24160c', 1);
    box(ctx, l, t, w, h, r, gradient(ctx, t, t + h, top, bottom), edge, 1.4);
    box(
        ctx,
        l + 3.4,
        t + 3.4,
        w - 6.8,
        h - 6.8,
        r - 2,
        null,
        tone === 'gold' ? '#b26b28' : '#f4cc8066',
        0.85
    );
    return { ink, sub };
}
