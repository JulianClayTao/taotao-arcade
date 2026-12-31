import { clamp, smooth } from './jadeCast.js';
import { drawProduce } from './fruitBook.js';
import { drawRam } from './lanternRam.js';
import { drawSalute } from './lanternSky.js';
import { koi, glint, drawBurst } from './motifBurst.js';
import { coin, glow, lamp, sparks, cracker, envelope } from './lanternMagic.js';
import { timing } from '../config/itemTiming.js';
import { line, oval, finish, gradient } from '../../../utils/canvas.js';

const turn = Math.PI * 2;
const gold = '#ffdf65';
const ivory = '#fffbe2';
const amber = '#ff951e';
const red = '#eb2611';

// 宫灯从中心向两侧点亮。灯穗随上升摆动，火星在灯下散开。
function street(ctx, t, spread) {
    for (const i of [0, -1, 1, -2, 2]) {
        const u = clamp(t * 1.36 - Math.abs(i) * 0.16);
        if (!u) continue;
        const x = i * 36 * spread + Math.sin(i + u * 5) * 5;
        const y = -u * (i ? 66 : 101) + Math.abs(i) * 14;
        const size = smooth(u * 5) * (1.08 - Math.abs(i) * 0.17);
        glow(ctx, x, y, 48 * size, amber, 0.65);
        lamp(ctx, x, y - 14, size, 0.23 * Math.sin(u * 8 + i));
        sparks(ctx, x, y + 15, u, 29, 7, gold, i);
    }
}

function lightTail(ctx, x, y, t) {
    const warmth = 0.65 + 0.35 * Math.abs(Math.cos(21 * t));
    glow(ctx, x, y, 37, amber, warmth);
    for (let j = 1; j <= 4; j++) {
        const size = 5 - j;
        glint(ctx, x - 1.6 * j * j, y - j * 8, size, size * 1.5, gold);
    }
}

function river(ctx, t, spread) {
    for (const offset of [0, 0.24, 0.5]) {
        const u = clamp(t - offset);
        if (!u) continue;
        const r = 19 + 85 * Math.sqrt(u);
        oval(ctx, 0, 5, r, r * 0.48, '#1eeffe1a', '#3beeffb9', 4 - 3 * u);
        oval(ctx, 0, 5, r - 4, r * 0.48 - 3, null, ivory, 1.3);
    }
    for (let i = 0; i < 16; i++) {
        const a = i * 2.4;
        const x = Math.cos(a) * (76 + (i % 3) * 12) * spread;
        const y = Math.sin(a) * 58 * spread - Math.sin(t * Math.PI) * (i % 5) * 12;
        oval(ctx, x, y, 2.6, 4.1, '#57e4ff', ivory, 1, a);
    }
    ctx.scale(1.16, 0.9 + 0.26 * Math.sin(t * Math.PI));
    koi(ctx, t, spread, lightTail);
}

// 红包先揭封，再从开口抛出三批不同高度的金币，翻面时露出厚度。
function packet(ctx, t) {
    const open = smooth(t * 7);
    const recoil = Math.sin(open * Math.PI) * 9;
    envelope(ctx, 0, 22 - recoil + 26 * t * t, 1.05 - 0.34 * t, Math.sin(t * 12) * 0.11, open);
    glow(ctx, 0, -9, 51, amber, 1 - t);
    for (let i = 0; i < 15; i++) {
        const u = (t - 0.08 - 0.115 * (i % 3)) / 0.72;
        if (u <= 0 || u >= 1) continue;
        const x = 112 * Math.sin(i * 2.4) * u;
        const y = -12 + 63 * u * u - (68 + 37 * Math.cos(i * 3.9)) * 4 * u * (1 - u);
        const size = (0.75 + (i % 4) * 0.15) * Math.sin(Math.PI * u) ** 0.45;
        coin(ctx, x, y, i + 13 * u, size);
    }
}

// 引火点从下往上跳。尚未点燃的炮仗仍挂在绳上，炸开的每一节独立喷出红纸。
function stringCrackers(ctx, t) {
    const top = -66 * smooth(5 * t);
    const fuse = Math.min(1, t * 1.69);
    const height = 100 * smooth(6 * t);
    const tip = top + height * (1 - fuse);
    line(ctx, [0, top, 0, tip], '#9d1708', 5);
    line(ctx, [0, top, 0, tip], gold, 1.6);
    for (let i = 0; i < 8; i++) {
        const side = i % 2 ? 1 : -1;
        const x = 13 * side;
        const y = top + height * (1 - i / 8);
        const u = (t - 0.048 - i * 0.073) * 2.45;
        if (u <= 0) {
            line(ctx, [0, y, x, y + 4], gold, 2);
            cracker(ctx, x, y + 3, -side * (0.66 + 0.12 * Math.sin(t * 20 + i)));
            continue;
        }
        if (u >= 1) continue;
        glow(ctx, x, y, 35 * (1 - u), amber);
        sparks(ctx, x, y, u, 51, 11, amber, i);
        for (let j = 0; j < 7; j++) {
            const a = j * 2.4 + i;
            ctx.save();
            ctx.translate(
                x + (side * 24 + Math.cos(a) * 63) * u,
                y + Math.sin(a) * 50 * u + 44 * u * u
            );
            ctx.rotate(a + u * 12);
            ctx.globalAlpha *= 1 - u * u;
            ctx.fillStyle = j % 4 ? red : gold;
            ctx.fillRect(-5, -2, 10, 5 * Math.cos(a + u * 8));
            ctx.restore();
        }
    }
    if (fuse < 1) glint(ctx, 0, tip, 15, 21, ivory);
}

function goldenRam(ctx, t, spread, event) {
    const side = event.x > 195 ? -1 : 1;
    const hop = clamp(t * 1.8);
    ctx.scale(side, 1);
    const x = -28 * smooth(t * 7) + 79 * hop + 36 * (1 - Math.cos((t - 0.56) * 5)) * t;
    const y = -58 * Math.sin(Math.PI * hop) - 42 * (1 - hop) - 47 * smooth((t - 0.6) * 3);
    for (let i = 0; i < 12; i++) {
        const p = i / 12;
        glint(
            ctx,
            x - 14 - p * 74 * spread,
            y + 9 + Math.sin(9 * p + t * 7) * 11,
            4 - 3 * p,
            7 - 5 * p,
            gold
        );
    }
    sparks(ctx, 40, 31, (t - 0.52) * 2, 65, 23, gold);
    glow(ctx, x, y, 65, amber, 0.52);
    ctx.translate(x, y);
    ctx.scale(0.55, 0.55);
    ctx.rotate(0.24 * Math.sin(t * 11 - 2));
    drawRam(ctx, 12 * t, 0.58 + 0.36 * Math.cos(t * 13));
}

function treasure(ctx, t, spread, event, produce) {
    const fall = clamp(t / 0.32);
    const bounce = clamp((t - 0.32) * 3);
    const y = 16 - 86 * (1 - fall * fall) - 24 * Math.sin(bounce * Math.PI);
    if (fall === 1) {
        const u = (t - 0.32) / 0.68;
        for (const delay of [0, 0.22]) {
            const r = 16 + 105 * smooth((u - delay) * 1.45);
            oval(ctx, 0, 34, r, r * 0.23, '#ffbd2522', gold, 6 * (1 - u));
            oval(ctx, 0, 34, r, r * 0.23, null, ivory, 1);
        }
        sparks(ctx, 0, 24, u, 99, 39, amber);
    }
    const squash = Math.max(0, 1 - Math.abs(t - 0.32) * 11) * 0.38;
    ctx.translate(0, y);
    ctx.scale(1 + squash, 1 - squash);
    ctx.rotate((1 - fall) * -0.44);
    drawProduce(ctx, produce, event.kind, 0, 0, 94 - 25 * t);
    glint(ctx, -24 + 54 * spread, -12, 12, 21, ivory);
}

// 结绳依次解开成四道丝带，金边和青丝沿同一路径穿插，珠子沿绳梢飞出。
function silk(ctx, t, spread, { age, kind }, produce) {
    const open = smooth(age / 0.14);
    const tighten = smooth((age - 0.14) / (timing.knot - 0.14));
    const reach = 17 + 67 * open - 40 * tighten;
    ctx.save();
    ctx.rotate(-0.84 + 0.32 * open + 0.52 * tighten);
    for (let i = 0; i < 4; i++) {
        ctx.rotate(turn / 4);
        const twist = (1 - tighten) * 17 * Math.sin(t * 7 + i * Math.PI);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.bezierCurveTo(22, -31, reach, twist - 23, reach, twist);
        ctx.bezierCurveTo(reach, twist + 24, 16, 25, 0, 0);
        finish(ctx, null, '#704018', 10);
        finish(ctx, null, gold, 8);
        finish(ctx, null, i % 2 ? '#00b399' : '#037d72', 5);
        finish(ctx, null, '#96ffdb', 1);
    }
    ctx.restore();

    const elapsed = age - timing.knot;
    const settle = Math.sin(clamp(elapsed / 0.13) * Math.PI);
    const y = 27 + 28 * tighten - 6 * settle;
    const x = (1 - t) * 17 * Math.sin(11 * t);
    line(ctx, [0, 0, x, y], '#97410d', 5);
    line(ctx, [0, 0, x, y], gold, 2.5);
    for (let i = -3; i <= 3; i++) {
        const end = x * 1.6 + i * (2.7 + 1.6 * settle);
        line(ctx, [x, y, end, y + 26 - Math.abs(i)], i % 2 ? '#038477' : '#23cfaf', 3);
    }
    drawProduce(ctx, produce, kind, 0, -4, 59);
    oval(ctx, x, y, 8, 8, gradient(ctx, y - 8, y + 8, '#9bffe2', '#00755e'), gold, 2);
    glint(ctx, x - 2, y - 3, 2 + 8 * settle, 3 + 10 * settle, ivory);
}

// 橘瓣沿切线翻开，果汁比果肉飞得远，叶子留在两股汁液之间。
function citrus(ctx, t, spread) {
    ctx.rotate(-0.56 + 1.5 * t);
    const pulp = gradient(ctx, -12, 8, '#fff373', '#ff7a00');
    for (let i = 0; i < 7; i++) {
        ctx.rotate(turn / 7);
        const r = 11 + (i % 2 ? 65 : 46) * spread;
        ctx.beginPath();
        ctx.moveTo(r * t, 0);
        ctx.quadraticCurveTo(r * 0.84, -13, r * 1.38, -9);
        finish(ctx, null, '#ffad08cf', 5 * (1 - t));
        oval(ctx, r * 1.38, -9, 4, 3, '#ffad08', ivory, 1);
        oval(ctx, r * 1.21, -16, 2, 2, gold);
        ctx.save();
        ctx.translate(r, 0);
        ctx.rotate(1.2 + (i % 2 ? 3 : -4) * t);
        ctx.scale(1, 0.76 + 0.24 * Math.cos(11 * t + i));
        ctx.beginPath();
        ctx.arc(0, -7, 16, 0, Math.PI);
        ctx.closePath();
        finish(ctx, pulp, '#da5200', 4.5);
        finish(ctx, null, '#fff1b4', 2);
        for (let j = 1; j < 6; j++) {
            const a = (j * Math.PI) / 6;
            line(ctx, [0, -6, 15 * Math.cos(a), 15 * Math.sin(a) - 7], '#fffed1', 1.2);
        }
        ctx.restore();
        if (i % 2) {
            ctx.save();
            ctx.translate(r * 0.8, r * 0.52);
            ctx.rotate(-5 * t);
            oval(ctx, 0, 0, 11, 4, '#71c51b', '#f1ff79', 1);
            line(ctx, [-11, 0, 7, 0], '#387e0e', 1);
            ctx.restore();
        }
    }
}

// 青花盘接住三颗弹起的饺子，水汽在落盘后继续上升。
function jiaozi(ctx, t, spread, event, produce) {
    const width = 14 + spread * 43;
    const elapsed = event.age - timing.plate;
    const settle = Math.sin(Math.PI * clamp(elapsed / 0.096));
    const y = 24 + 4 * settle;
    if (elapsed > 0 && elapsed < 0.14) {
        const u = elapsed / 0.14;
        oval(ctx, 0, y, width + 39 * u, 16 + 14 * u, null, gold, 3 * (1 - u));
    }
    oval(ctx, 0, y + 5, width, 13, '#bfeeff', '#2c689d', 2);
    oval(ctx, 0, y, width, 13, ivory, gold, 2);
    oval(ctx, 0, y, width * 0.88, 10, '#cbe8ff', '#337cb5', 2);
    for (let i = -1; i <= 1; i++) {
        const x = i * 32 * spread;
        const phase = i * 2 + t * 8;
        const sway = 15 * Math.sin(phase);
        const high = -14 - 82 * t;
        ctx.beginPath();
        ctx.moveTo(x, high + 57);
        ctx.bezierCurveTo(x - sway * 2, high + 31, x + sway * 2, high + 28, x, high);
        finish(ctx, null, '#fff8d688', 12 * (1 - t));
        finish(ctx, null, '#fffffff2', 4 * (1 - t));
        const bounce = Math.sin(Math.PI * clamp(event.age / timing.plate));
        const height = (i ? 38 : 66) * bounce + 5 * settle;
        oval(ctx, x, y, 11 - 6 * bounce, 3, '#12457457');
        ctx.save();
        ctx.translate(x, y - 12 - height);
        ctx.rotate(0.47 + i * bounce * 0.96);
        const squash = Math.max(0, 1 - height / 11) * 0.3;
        ctx.scale(1 + squash, 1 - squash);
        drawProduce(ctx, produce, event.kind, 0, 0, i ? 36 : 44);
        ctx.restore();
    }
}

function streamers(ctx, t, spread) {
    for (const side of [-1, 1]) {
        ctx.save();
        ctx.scale(side, 1);
        const wave = Math.sin(11 * t) * 29;
        ctx.beginPath();
        ctx.moveTo(0, 10);
        ctx.bezierCurveTo(39, 72, 53, -66 + wave, 89 * spread, wave);
        finish(ctx, null, gold, 9);
        finish(ctx, null, '#ec2918', 6);
        ctx.rotate(-0.92 + 0.38 * t);
        for (let i = 0; i < 11; i++) {
            ctx.rotate(0.21);
            const r = (56 + ((i * 23) % 46)) * spread;
            ctx.save();
            ctx.translate(r, 26 * t * t);
            ctx.rotate(i + t * 7);
            ctx.fillStyle = i % 2 ? gold : '#f73620';
            ctx.fillRect(-5, -2, 10, 4 * Math.cos(i + 12 * t));
            ctx.restore();
        }
        ctx.restore();
    }
}

function lion(ctx, t, spread, event, produce) {
    streamers(ctx, t, spread);
    // 第三记重鼓带动狮头跃起，三道鼓纹由近到远依次展开。
    for (const beat of [0, 0.12, 0.23]) {
        const phase = (t - beat) * 1.52;
        if (phase < 0 || phase >= 1) continue;
        const r = 19 + 83 * phase;
        oval(ctx, 0, 10, r, r * 0.76, null, '#fd700a', 7 * (1 - phase));
        oval(ctx, 0, 10, r, r * 0.76, null, ivory, 3 * (1 - phase));
    }
    const leap = Math.sin(Math.max(0, t - 0.23) * 4.08);
    const nod = Math.cos(t * 51) * Math.max(0, 1 - t * 3);
    ctx.translate(10 * Math.sin(8 * t), 6 + 9 * nod - 30 * leap);
    ctx.rotate(0.23 * Math.sin(13 * t));
    ctx.scale(1 - 0.1 * leap, 1 + 0.19 * leap - 0.11 * nod);
    drawProduce(ctx, produce, event.kind, 0, 0, 78);
}

function blessing(ctx, t, spread, event, produce) {
    const stamp = Math.min(1, t / 0.23);
    const fly = Math.max(0, (t - 0.23) / 0.77);
    if (fly > 0) {
        streamers(ctx, fly, 1 - (1 - fly) ** 3);
        for (const delay of [0, 0.15]) {
            if (fly < delay) continue;
            const r = 26 + (fly - delay) ** 0.64 * 69;
            const corners = [0, -r, r, 0, 0, r, -r, 0, 0, -r];
            line(ctx, corners, '#c91116', 7 * (1 - fly));
            line(ctx, corners, gold, 4 * (1 - fly));
        }
    }
    // 纸张从侧面转正压下，弹起后抛出四枚小福贴。
    for (let i = 0; i < 4 && fly > 0; i++) {
        ctx.save();
        ctx.rotate((turn * (i + 0.5)) / 4);
        ctx.translate(15 + 79 * Math.sqrt(fly), 0);
        ctx.rotate(fly * 5);
        drawProduce(ctx, produce, event.kind, 0, 0, 23);
        ctx.restore();
    }
    ctx.translate(0, -42 * (1 - stamp) ** 2);
    ctx.rotate((1 - stamp) * 0.74);
    ctx.scale(1, 0.18 + 0.82 * stamp);
    const size = 76 + Math.sin(15 * fly) * 14 * (1 - fly);
    drawProduce(ctx, produce, event.kind, 0, 0, size * spread ** 0.25);
}

// 时长按年货编号排列，普通消除在翻面阶段淡出。烟花在盘面上方多留一段余辉。
export const lanternBursts = [
    { life: 0.61, draw: street },
    { life: 0.45, draw: citrus },
    { life: 0.54, draw: river },
    { life: 0.64, draw: packet },
    { life: 0.56, draw: stringCrackers },
    { life: 0.58, draw: goldenRam },
    { life: 0.45, draw: jiaozi },
    { life: 0.54, draw: treasure },
    { life: 0.45, draw: lion },
    { life: 0.54, draw: silk },
    { life: 1, draw: drawSalute, tap: drawFuse },
    { life: 0.45, draw: blessing }
];

// 轻点只点亮引线，火箭和开花保留给消除。
function drawFuse(ctx, { age, life }) {
    const t = age / life;
    const u = smooth(t * 1.4);
    const x = 25 - 20 * u;
    const y = -36 + 18 * u;
    ctx.globalAlpha *= 1 - smooth((t - 0.58) / 0.42);
    line(ctx, [4, -17, x, y], '#74380a', 4);
    line(ctx, [4, -17, x, y], gold, 1.8);
    glow(ctx, x, y, 29, amber);
    sparks(ctx, x, y, t, 33, 9, amber);
    sparks(ctx, x, y, (t - 0.23) * 1.4, 26, 8, gold, 1.5);
    glint(ctx, x, y, 5, 9, ivory);
}

export function drawLanternBurst(ctx, event, produce, preview) {
    const draw = lanternBursts[event.kind]?.draw;
    if (draw !== drawSalute) return drawBurst(ctx, event, draw, produce);
    ctx.save();
    drawSalute(ctx, event, preview);
    ctx.restore();
}
