import { center } from './layout.js';
import { colors, shells } from './yearSky.js';
import { tau, clamp, smooth } from './jadeCast.js';
import { drawProduce } from './fruitBook.js';
import { riverDragon } from './jadeScene.js';
import { miniature } from './miniature.js';
import { waterlily } from './jadeRelics.js';
import { lightTown } from './lanternSky.js';
import { glint } from './motifBurst.js';
import { paw } from './meadowBurst.js';
import { gear } from './deviceEmblem.js';
import { glow, sparks } from './lanternMagic.js';
import { yearThemes } from '../utils/newYear.js';
import { box, line, oval, label, finish, gradient } from '../../../utils/canvas.js';

const gold = '#ffcf57';
const pearl = '#fffce4';
const ribbons = yearThemes.map((name) => colors[name][0]);
const finale = shells[3][0];
// 按站位记录玩偶编号及各自叫声起音的时间。
const arrivals = [
    [3, 2.51],
    [4, 2.18],
    [1, 1.52],
    [0, 1.85]
];

// 五个展台共用主包图集，离线时也能合演。旋转半径始终给中间倒数的字留白。
function reunion(ctx, h, t, art) {
    const rise = smooth((t - 1.05) / 1.18);
    const vanish = smooth((t - 4.93) / 0.4);
    if (vanish >= 1) return;
    const y = h * (0.505 - rise * 0.12 - vanish * 0.065);
    const r = (18 + 112 * rise) * (1 - vanish);
    const turn = 1.24 * t + 0.9 * rise + 0.95 * vanish;
    ctx.globalAlpha *= 1 - vanish;
    for (const [i, tint] of ribbons.entries()) {
        const a = turn + (i * tau) / ribbons.length;
        ctx.beginPath();
        ctx.arc(center, y, r, a - 1.2, a);
        finish(ctx, null, tint + '39', 16);
        finish(ctx, null, tint, 2.8);
        for (let j = 0; j < 8; j++) {
            const p = a - j * 0.15;
            const d = r + Math.sin(5 * j + 3 * t) * (16 - j);
            glint(ctx, center + Math.cos(p) * d, y + Math.sin(p) * d, 1.8, 3.5, pearl);
        }
        const x = center + r * Math.cos(a);
        const v = y + r * Math.sin(a);
        glow(ctx, x, v, 79, tint, 0.91);
        miniature(ctx, art.brand, i, x, v, (44 + 44 * rise) * (1 - vanish));
    }
}

// 三轮果实从橙心向外飞溅，皮肉和汁珠共享发射角、各自受重力下落。
function harvest(ctx, h, t, art) {
    const rise = smooth((t - 1.1) / 0.95);
    const split = smooth((t - 3.72) / 0.6);
    const lift = smooth((t - 4.48) / 0.7);
    const y = h * (0.57 - 0.105 * rise - 0.145 * lift);
    for (let j = 0; j < 3; j++) {
        const u = t - shells[j][0];
        if (u < 0 || u > 2.5) continue;
        const speed = 1 - Math.exp(-1.5 * u);
        ctx.save();
        ctx.globalAlpha *= 1 - smooth(u - 1.5);
        for (let i = 0; i < 29; i++) {
            const a = 2.4 * i + j;
            const vx = (172 + Math.sin(14 * a) * 75) * Math.sin(a);
            const vy = 230 + 157 * Math.cos(a);
            const x = center + vx * speed;
            const v = h * 0.465 - vy * u + 168 * u * u;
            if (i % 3) {
                oval(
                    ctx,
                    x,
                    v,
                    3.1,
                    5,
                    i % 2 ? '#ff8a15' : gold,
                    pearl,
                    0.9,
                    -Math.atan2(vx, vy - 336 * u)
                );
            } else {
                ctx.save();
                ctx.translate(x, v);
                ctx.rotate(a + u * Math.sin(a) * 4);
                drawProduce(
                    ctx,
                    art.produce,
                    j === 2 ? 3 : (i + j) % 12,
                    0,
                    0,
                    41 + 16 * Math.cos(a)
                );
                ctx.restore();
            }
        }
        ctx.restore();
    }
    if (lift >= 1) return;
    ctx.translate(center, y);
    const size = rise * (1 - lift);
    if (!size) return;
    ctx.scale(size, size);
    ctx.rotate(0.34 * Math.sin(t * 4) + 1.23 * split + lift);
    glow(ctx, 0, 0, 135, '#f89c0a', 0.9);
    drawProduce(ctx, art.produce, 3, 0, 0, 155 * (1 - split * 0.85));
    for (let i = 0; i < 10; i++) {
        ctx.rotate(tau / 10);
        if (split) {
            ctx.save();
            ctx.translate(48 * split, 0);
            ctx.scale(split, split);
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.arc(0, 0, 56, -0.29, 0.29);
            ctx.closePath();
            finish(ctx, gradient(ctx, -12, 14, gold, '#fb6c0f'), '#ff800e', 8);
            finish(ctx, null, pearl, 3);
            for (let j = -1; j <= 1; j++)
                oval(ctx, 32, j * 6, 15, 1.7, '#ffeb78c0', null, 0, j * 0.2);
            ctx.restore();
        }
        glint(ctx, 78 + split * 45, 0, 2, 8, pearl);
    }
}

function ascent(ctx, h, t, produce) {
    const y = h * 0.45;
    const exit = smooth((t - 4.35) / 0.95);
    const open = smooth(t - 1.2);
    const point = (u) => {
        const angle = u * 3.12 + 0.42 * Math.sin(3.9 * u);
        const turn = smooth((u - 4.25) / 0.92);
        // 最后保留一小圈，避免龙首收束到同一点时失去切向。
        const r = (128 + 14 * Math.sin(angle * 2.3)) * (1 - turn * 0.9);
        return {
            x: center + r * Math.cos(angle),
            y: -y - r * Math.sin(angle) + h * 0.13 * turn - h * 0.45 * (1 - smooth(u - 0.95)),
            z: 36 * Math.sin(angle * 1.4)
        };
    };
    ctx.save();
    ctx.translate(center, y - h * exit * 0.13);
    ctx.scale(1 - exit * 0.85, 1 - exit * 0.85);
    glow(ctx, 0, 0, 112, '#47eeed', 0.85);
    waterlily(ctx, open, open);
    ctx.restore();
    const points = [];
    for (let i = 0; i < 40; i++) points.push(point(t - i * 0.037));
    const bead = point(t + 0.185);
    glow(ctx, bead.x, -bead.y, 46, gold, 1);
    oval(ctx, bead.x, -bead.y, 8, 8, pearl, gold, 2);
    if (!produce?.drawDragon?.(ctx, points, t, 0.62 + exit * 0.38, true)) {
        riverDragon(ctx, points, true);
    }
}

// 传动轮咬合，最后三下秒针逐格归零，钟面散开后齿轮仍沿切线飞出。
function clockwork(ctx, h, t) {
    const rise = smooth((t - 1.03) / 1.07);
    const burst = smooth((t - finale) / 0.97);
    const y = h * (0.224 + 0.249 * rise);
    const x = 346 - 151 * rise;
    glow(ctx, 346, h * 0.224, 68, '#ffb224', 0.52 + 0.23 * Math.sin(t * tau));
    ctx.translate(x, y);
    ctx.scale(0.14 + 0.86 * rise, 0.14 + 0.86 * rise);
    glow(ctx, 0, 0, 186, '#2cc9fa', 0.76);
    const angle = t * 0.74;
    for (let i = 0; i < 6; i++) {
        const a = (i * tau) / 6 + 0.52 + burst * 0.66;
        const r = 139 + 230 * burst;
        const u = r * Math.sin(a);
        const v = r * Math.cos(a);
        gear(ctx, u, v, 32, 10, i % 2 ? 'gold' : 'steel', -angle * 3.3);
        oval(ctx, u, v, 9, 9, '#874110', gold, 2);
        glint(ctx, u, v, 5, 8, pearl);
    }
    const shrink = 1 - smooth((t - finale) / 0.46);
    if (!shrink) return;
    ctx.scale(shrink, shrink);
    gear(ctx, 0, 0, 106, 33, 'gold', angle);
    oval(ctx, 0, 0, 81, 81, gradient(ctx, -80, 80, '#102040', '#115370'), gold, 3);
    for (let i = 0; i < 60; i++) {
        ctx.rotate(tau / 60);
        line(ctx, [0, -76, 0, i % 5 === 4 ? -66 : -73], pearl, i % 5 === 4 ? 3 : 1);
    }
    label(ctx, 'XII', 0, -52, 21, gold);
    label(ctx, 'VI', 0, 52, 20, gold);
    label(ctx, 'III', 52, 0, 20, gold);
    label(ctx, 'IX', -52, 0, 20, gold);
    const remaining = Math.max(0, finale - t);
    const tick = Math.floor(remaining) + smooth((remaining % 1) * 6);
    line(ctx, [0, 11, -tick * 2, -42], '#99edff', 6);
    ctx.rotate((-tick * tau) / 12);
    line(ctx, [0, 17, 0, -67], '#e97c17', 8);
    line(ctx, [0, 17, 0, -67], gold, 4);
    oval(ctx, 0, 0, 8, 8, '#f5851d', pearl, 2);
}

function town(ctx, h, t, surface) {
    ctx.save();
    if (surface) {
        ctx.translate(surface.x, surface.y);
        ctx.scale(surface.width / 390, surface.height / h);
    }
    const progress = smooth((t - 1.13) / 2.8) * (1 - smooth(t - 6.55));
    const festival = smooth((t - 3) / 2) * (1 - smooth((t - 5.67) * 0.85));
    lightTown(ctx, { progress, festival }, h, t, [], false);
    ctx.restore();

    for (let i = 0; i < 32; i++) {
        const hero = i === 31;
        const q = (t - (hero ? 1.44 : 1 + ((i * 0.39) % 3))) / (hero ? 5.25 : 3.5 + (i % 3));
        if (q <= 0 || q > 1) continue;
        const drift = Math.sin(q * 6.6 + i);
        const x = (hero ? center : 10 + ((i * 137) % 370)) + 14 * drift;
        const y = h * (0.86 - 1.03 * q);
        const size = (hero ? 1.9 : 0.23 + (i % 6) * 0.14) * (1 - 0.57 * q);
        ctx.save();
        ctx.globalAlpha *= smooth(q * 5) * (1 - smooth((q - 0.67) * 4));
        ctx.translate(x, y);
        ctx.scale(size, size);
        ctx.rotate(-0.15 * drift);
        glow(ctx, 0, 9, 65, '#ff6316', 0.78 + 0.12 * Math.sin(12 * t + i));
        ctx.beginPath();
        ctx.moveTo(-13, 21);
        ctx.quadraticCurveTo(-25, -12, -17, -23);
        ctx.quadraticCurveTo(0, -30, 17, -23);
        ctx.quadraticCurveTo(25, -12, 13, 21);
        ctx.closePath();
        const shade = gradient(ctx, -25, 21, '#af0604', '#ffed73');
        shade.addColorStop(0.48, '#ff5610');
        finish(ctx, shade, '#ffb530', 1);
        line(ctx, [-10, -24, -7, 19, 7, 19, 10, -24], '#ffdd667a', 1);
        oval(ctx, 0, 21, 13, 3, '#ae2304', gold, 1.2);
        oval(ctx, 0, 18, 3.3, 6, pearl);
        if (i % 3 === 0 || hero) label(ctx, '福', 0, -4, 20, '#fff2ae', 900);
        ctx.restore();
    }
}

// 鸿运帽与玩偶一起起跳，帽顶绒球比起跳慢半拍。
function cap(ctx, t, wave) {
    ctx.translate(0, -33);
    ctx.rotate(0.08 * wave);
    oval(ctx, 0, -4, 23, 16, gradient(ctx, -18, 5, '#ff5c32', '#b30510'), gold, 1.3);
    for (const sign of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(0, -19);
        ctx.quadraticCurveTo(12 * sign, -15, 11 * sign, 0);
        finish(ctx, null, '#ffce6e', 1.2);
    }
    oval(ctx, 3 * Math.sin(9 * t), -21, 6, 6, '#ed2911', pearl, 1.3);
    box(ctx, -24, -4, 48, 10, 5, gradient(ctx, -4, 6, pearl, '#e6ab53'), '#9e2b14', 1);
    oval(ctx, 0, 0, 6, 6, '#e82014', gold, 1.5);
    glint(ctx, 0, 0, 2.5, 4, pearl);
}

function greetings(ctx, h, t, art) {
    const bow = Math.sin(Math.PI * clamp((t - 3.72) / 0.68));
    const hop = Math.sin(Math.PI * clamp((t - finale + 0.35) / 0.7));
    const exit = 1 - smooth((t - 6.1) * 1.12);
    for (const [i, [kind, cue]] of arrivals.entries()) {
        const x = 54 + i * 94;
        const age = t - cue;
        if (age < -0.3 || !exit) continue;
        const land = smooth((age + 0.3) / 0.48);
        const wave = Math.sin(age * 7.8);
        const jump = hop * 84 + 14 * (1 + wave) * (1 - bow);
        const y = h * (0.89 - 0.3 * land);
        const size = exit * (0.83 + land * 0.17);
        ctx.save();
        ctx.globalAlpha *= smooth(land * 3);
        const radius = 39 * size * (1 - jump / 260);
        oval(ctx, x, y, radius, 7 * size, '#12081b9c');
        oval(ctx, x, y, radius + 6, 10 * size, null, ribbons[i] + 'ba', 1.2);
        sparks(ctx, x, y - 24, (age + 0.26) * 1.4, 92, 16, gold);
        ctx.translate(x, y - jump);
        ctx.scale(size * (1 + 0.08 * bow), size * (1 - 0.24 * bow));
        ctx.rotate(0.083 * wave);
        glow(ctx, 0, -40, 73, ribbons[i], 0.85);
        ctx.translate(0, -49);
        drawProduce(ctx, art.produce, kind, 0, 0, 106);
        cap(ctx, age, wave);
        ctx.restore();
    }
    for (let i = 0; i < 18; i++) {
        const phase = (t - 1.55 - i * 0.21) / 2.18;
        if (phase <= 0 || phase >= 1) continue;
        ctx.save();
        ctx.translate(21 + ((107 * i) % 350), h * (0.68 - 0.51 * phase));
        ctx.globalAlpha *= Math.sin(Math.PI * phase) * 0.8;
        ctx.rotate(Math.sin(t * 3 + i));
        paw(ctx, ribbons[i % ribbons.length]);
        ctx.restore();
    }
}

export function drawParade(ctx, h, t, theme, art, midnight, produce, surface) {
    if (t <= 1 || t >= 7.55) return;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.globalAlpha *= smooth((t - 1) * 2) * (1 - smooth(t - 6.55));
    if (midnight) reunion(ctx, h, t, art);
    else if (theme === 'orchard') harvest(ctx, h, t, art);
    else if (theme === 'jade') {
        ctx.globalAlpha *= 1 - smooth((t - 4.97) * 2.1);
        if (ctx.globalAlpha > 0) ascent(ctx, h, t, produce);
    } else if (theme === 'workshop') clockwork(ctx, h, t);
    else if (theme === 'lantern') town(ctx, h, t, surface);
    else if (theme === 'meadow') greetings(ctx, h, t, art);
    ctx.restore();
}
