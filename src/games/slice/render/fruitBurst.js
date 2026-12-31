import { center } from './layout.js';
import { glint, drawMotif, motifLife } from './motifBurst.js';
import { blastPalettes } from './themeBurst.js';
import { landingRandom } from '../utils/pile.js';
import { timing } from '../config/itemTiming.js';
import { line, oval, finish, gradient } from '../../../utils/canvas.js';

const turn = Math.PI * 2;
const milk = '#fffde3';
const colors = blastPalettes.orchard;

// 果汁和碎屑在破皮、切开或落地时才迸出。其余水果仍在初次碰撞时爆开。
const splashAt = {
    4: timing.strawberryPop,
    5: timing.bananaFirst,
    7: timing.shellSplit,
    9: timing.berryFirst,
    10: timing.seedScatter,
    11: timing.pearDrop
};

// 随机数只在触发时使用。重绘和暂停不改粒子的弹道，也不消耗发牌随机数。
function spray(type, x, y, kind, amount) {
    const win = type === 'win';
    const force = type === 'slam' ? 1.06 + 0.09 * amount : 1;
    const random = landingRandom(Math.floor(17 * x + 37 * y), kind + 1);
    const droplets = !win && kind === 9;
    const count = win ? 72 : Math.round((droplets ? 11 : 24) * force);
    const bits = [];
    for (let i = 0; i < count; i++) {
        const angle = (turn * (i + random())) / count;
        const spin = (random() - 0.5) * 25;
        const chunk = !droplets && i % 5 === 0;
        const speed = force * (285 + 614 * random());
        let vx = Math.cos(angle) * speed;
        let vy = Math.sin(angle) * speed * 0.87 - 94;
        if (win) {
            vx = 2 * (center - x) + (random() - 0.5) * 484;
            vy = -446 - random() * 446;
        }
        bits.push({
            vx,
            vy,
            angle,
            spin,
            chunk,
            x: win ? (i % 2 ? 166 : -166) : 0,
            y: win ? 204 : 0,
            kind: win ? i % colors.length : kind,
            life: win ? 1.5 + random() * 0.55 : 0.19 + random() * 0.17,
            size: chunk ? 6 + random() * 6 : 1.5 + random() * 3.6
        });
    }
    return {
        type,
        x,
        y,
        kind,
        power: force,
        glaze: colors[kind],
        bits,
        age: 0,
        life: win ? 2.06 : motifLife
    };
}

function pulp(ctx, kind) {
    const [skin, flesh, light] = colors[kind];
    ctx.beginPath();
    ctx.moveTo(-0.94, -0.5);
    ctx.lineTo(0.12, -1.1);
    ctx.lineTo(1, -0.28);
    ctx.quadraticCurveTo(-0.15, 1.77, -0.94, -0.5);
    const tint = gradient(ctx, -1, 0.72, light, flesh);
    finish(ctx, tint, skin, 0.12);
    ctx.beginPath();
    ctx.moveTo(-0.94, -0.5);
    ctx.quadraticCurveTo(-0.15, 1.77, 1, -0.28);
    finish(ctx, null, kind === 1 ? '#6ac141' : skin, 0.24);
    line(ctx, [-0.68, -0.46, 0.07, -0.92, 0.48, -0.58], '#fffbdaba', 0.12);
    if (kind === 1 || kind === 10) oval(ctx, 0, -0.1, 0.11, 0.18, '#39281c');
    if (kind === 3 || kind === 7) line(ctx, [0.1, -0.92, 0, 0.39], milk, 0.1);
}

function fragments(ctx, event, age) {
    const { bits } = event;
    const win = event.type === 'win';
    const friction = win ? 0.85 : 5.5;
    const travel = (1 - Math.exp(-friction * age)) / friction;
    const gravity = (win ? 540 : 380) * age * age;
    for (const bit of bits) {
        const t = age / bit.life;
        if (t >= 1) continue;
        const x = bit.x + bit.vx * travel;
        const y = bit.y + bit.vy * travel + gravity;
        const size = bit.size * Math.min(1, (1 - t) * 3.2);
        const phase = bit.angle + bit.spin * age;
        ctx.save();
        ctx.translate(x, y);
        ctx.globalAlpha = Math.min(1, (1 - t) * 2.25);
        if (bit.chunk) {
            ctx.rotate(phase);
            ctx.scale(size, size * (0.35 + 0.65 * Math.abs(Math.sin(phase))));
            pulp(ctx, bit.kind);
        } else {
            const [, flesh, light] = colors[bit.kind];
            ctx.rotate(bit.angle);
            ctx.scale(size * (1 + 1.54 * (1 - t) ** 3), size);
            oval(ctx, 0, 0, 1, 1, flesh, light, 0.15);
            oval(ctx, -0.21, -0.44, 0.37, 0.21, '#fffceb');
        }
        ctx.restore();
        if (bit.size > 4 && Math.cos(phase) > 0.88 && t < 0.68)
            glint(ctx, x + 1, y - 3, 3, 6, milk);
    }
}

// 先拉开有厚度的果汁膜，膜断裂后只保留周围飞散的果粒，给青圈亮面留出视野。
function splash(ctx, event, age) {
    const t = age / 0.195;
    if (t >= 1) return;
    const [, main, light] = colors[event.kind];
    const spread = 1 - (1 - t) ** 3;
    ctx.save();
    ctx.globalAlpha = Math.min(1, 2 * (1 - t));
    ctx.rotate(0.12 * event.kind + 0.27 * t);
    for (let i = 0; i < 9; i++) {
        ctx.rotate(turn / 9);
        const r = event.power * (14 + (64 + 19 * Math.sin(i * 4.2)) * spread);
        const start = r * (0.08 + 0.85 * t);
        const width = (1 - t) * 11;
        const bend = Math.sin(i * 2) * r * 0.22;
        ctx.beginPath();
        ctx.moveTo(start, -width);
        ctx.bezierCurveTo(r * 0.66, -width * 0.38, r * 0.73, bend - width, r, bend);
        ctx.bezierCurveTo(r * 0.91, bend + width, r * 0.68, 0, start, width);
        ctx.closePath();
        finish(ctx, main + 'dc', light, 1.3);
        ctx.beginPath();
        ctx.moveTo(start, -width * 0.76);
        ctx.quadraticCurveTo(r * 0.72, bend * 0.7 - width * 0.72, r - 5, bend - 1);
        finish(ctx, null, milk, 1.45);
        oval(ctx, r, bend, 4.8, 4, main, light, 1);
        oval(ctx, r - 1, bend - 1, 2.4, 1.3, milk);
    }
    if (t < 0.61) {
        const r = (1 - t / 0.61) * 51 * event.power;
        const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
        glow.addColorStop(0, '#ffffff');
        glow.addColorStop(0.34, light);
        glow.addColorStop(1, main + '00');
        ctx.fillStyle = glow;
        ctx.fillRect(-r, -r, 2 * r, 2 * r);
        glint(ctx, 0, 0, r * 1.5, r, milk);
    }
    ctx.restore();
}

function shock(ctx, event, age) {
    const [, main, light] = colors[event.kind];
    const waves = event.type === 'slam' ? 2 : 1;
    for (let i = 0; i < waves; i++) {
        const t = (age - i * 0.048) / 0.256;
        if (t < 0 || t >= 1) continue;
        const r = 16 + event.power * (1 - (1 - t) ** 3) * (111 - i * 22);
        ctx.save();
        ctx.globalAlpha = (1 - t) ** 1.45;
        oval(ctx, 0, 0, r, r, null, main + '8c', 16 * (1 - t));
        oval(ctx, 0, 0, r, r, null, light, 5 * (1 - t));
        oval(ctx, 0, 0, r + 2, r + 2, null, '#ffffff', 1.6);
        for (let j = 0; j < 12; j++) {
            ctx.rotate(turn / 12);
            glint(ctx, r, 0, (j % 3 ? 9 : 18) * (1 - t), 2, milk);
        }
        ctx.restore();
    }
}

function pulse(ctx, event) {
    const { type, kind, amount } = event;
    const t = event.age / event.life;
    const closing = type === 'cover';
    const landing = type === 'land';
    const spark = type === 'bump' || type === 'break';
    const tone = closing ? '#42ffd5' : colors[kind][2];
    const growth = 1 - (1 - t) ** 2;
    ctx.globalAlpha = 1 - t * t;
    if (spark) {
        // 空中碰撞只闪白星，不通过果汁颜色泄露暗面花色。
        const r = (12 + 13 * amount) * (1 - t);
        ctx.rotate(t * 0.67);
        glint(ctx, 0, 0, r, r * 1.23, milk);
        for (let i = 0; i < 6; i++) {
            ctx.rotate(turn / 6);
            const start = 4 + growth * 14;
            line(ctx, [start, 0, start + 0.46 * r, 0], '#ffffff', 1.9);
        }
        return;
    }
    if (landing) {
        ctx.translate(0, 15);
        ctx.scale(1, 0.4);
    }
    let radius = 18 + 23 * growth;
    if (closing) radius = 36 - 25 * growth;
    else if (type === 'power' || type === 'counter') radius += 24;
    oval(ctx, 0, 0, radius, radius, null, tone + '8c', 5 * (1 - t));
    oval(ctx, 0, 0, radius, radius, null, milk, 1.4);
    ctx.rotate(2 * t);
    for (let i = 0; i < 5; i++) {
        ctx.rotate(turn / 5);
        glint(ctx, radius, 0, 3 * (1 - t), 7 * (1 - t), milk);
    }
}

// 同花色的两个果子会同时从槽中出发，每条轨迹每帧最多接收一个点。
function addTrail(trails, x, y, kind, frame) {
    let track;
    let nearest = 150 ** 2;
    for (const item of trails) {
        if (item.kind !== kind || item.frame !== frame - 1) continue;
        const tail = item.path[item.path.length - 1];
        const gap = (tail.x - x) ** 2 + (tail.y - y) ** 2;
        if (gap < nearest) {
            track = item;
            nearest = gap;
        }
    }
    if (!track) {
        if (trails.length >= 12) return;
        track = { kind, path: [] };
        trails.push(track);
    }
    track.frame = frame;
    track.path.push({ x, y, age: 0 });
}

function paintTrail(ctx, track, dt) {
    const { path, kind } = track;
    for (const point of path) point.age += dt;
    while (path.length && path[0].age > 0.14) path.shift();
    if (path.length < 2) return;
    const start = path[0];
    const end = path[path.length - 1];
    if (Math.hypot(end.x - start.x, end.y - start.y) < 7) return;
    const [, color, light] = colors[kind];
    const ink = ctx.createLinearGradient(start.x, start.y, end.x, end.y);
    ink.addColorStop(0, color + '00');
    ink.addColorStop(0.55, light + 'bf');
    ink.addColorStop(1, milk);
    ctx.beginPath();
    ctx.moveTo(start.x, start.y);
    for (const p of path) ctx.lineTo(p.x, p.y);
    ctx.save();
    ctx.globalAlpha = 0.24 * (1 - end.age / 0.14);
    finish(ctx, null, ink, 12);
    ctx.globalAlpha *= 3.3;
    finish(ctx, null, ink, 3.2);
    ctx.restore();
}

function banner(ctx, event) {
    const t = event.age / event.life;
    const triple = event.amount >= 3;
    const text = triple ? '三连爆' : '二连爆';
    const pop = Math.min(1, t * 4);
    const size = (0.75 + 0.25 * pop + 0.17 * Math.sin(Math.PI * pop)) * (triple ? 1.15 : 1);
    ctx.save();
    ctx.globalAlpha = Math.min(1, t * 16, (1 - t) * 3.2);
    ctx.translate(
        Math.max(91, Math.min(center * 2 - 91, event.x)),
        Math.max(128, event.y - 74) - 12 * t
    );
    ctx.rotate(-0.075);
    ctx.scale(size, size);
    ctx.font = '900 30px "Microsoft YaHei","PingFang SC",sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.strokeStyle = '#772a0d';
    ctx.lineWidth = 8;
    ctx.strokeText(text, 0, 3);
    ctx.strokeStyle = '#fff9d6';
    ctx.lineWidth = 5;
    ctx.strokeText(text, 0, 0);
    const paint = gradient(ctx, -14, 13, '#ffc41b', triple ? '#da1531' : '#da4105');
    paint.addColorStop(0.46, '#ff7b05');
    ctx.fillStyle = paint;
    ctx.fillText(text, 0, 0);
    for (const side of [-1, 1]) {
        glint(ctx, side * 58, -5, 8, 13, '#ffad12');
        glint(ctx, side * 58, -5, 4.4, 8, milk);
        glint(ctx, side * 67, 5, 3.4, 5.8, milk);
    }
    ctx.restore();
}

export function createFruitBurst() {
    const events = [];
    const trails = [];
    let caption;
    let frame = 0;

    function emit(type, x, y, kind = 0, amount = 0, points = []) {
        if (type === 'listen') type = 'hit';
        if (type === 'trail') {
            addTrail(trails, x, y, kind, frame);
            return;
        }
        if (type === 'combo') {
            if (amount >= 2) caption = { x, y, amount, age: 0, life: 0.55 };
            return;
        }
        const burst = type === 'hit' || type === 'slam' || type === 'win';
        const life = type === 'bump' || type === 'break' ? 0.137 : 0.25;
        const event = burst
            ? spray(type, x, y, kind, amount)
            : { type, x, y, kind, amount, life, age: 0 };
        events.push(event);
        if (events.length > 32) events.shift();
        return event;
    }

    function draw(ctx, dt, produce, scale = 1) {
        frame++;
        if (!events.length && !trails.length && !caption) return false;
        ctx.save();
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        for (let i = trails.length - 1; i >= 0; i--) {
            paintTrail(ctx, trails[i], dt);
            if (!trails[i].path.length) trails.splice(i, 1);
        }
        for (let i = events.length - 1; i >= 0; i--) {
            const event = events[i];
            event.age += dt;
            if (event.age >= event.life) {
                events.splice(i, 1);
                continue;
            }
            ctx.save();
            ctx.translate(event.x, event.y);
            if (scale !== 1) ctx.scale(scale, scale);
            if (!event.bits) pulse(ctx, event);
            else if (event.type === 'win') fragments(ctx, event, event.age);
            else {
                const age = event.age - (splashAt[event.kind] ?? 0);
                if (age >= 0) {
                    ctx.save();
                    if (event.kind === 9 || event.kind === 11) ctx.translate(0, 35);
                    shock(ctx, event, age);
                    // 蓝莓保持完整，只在触地时闪出少量露珠。
                    if (event.kind !== 9) splash(ctx, event, age);
                    fragments(ctx, event, age);
                    ctx.restore();
                }
                drawMotif(ctx, event, 'orchard', produce);
            }
            ctx.restore();
        }
        if (caption) {
            caption.age += dt;
            if (caption.age >= caption.life) caption = null;
            else banner(ctx, caption);
        }
        ctx.restore();
        return events.length > 0 || trails.length > 0 || !!caption;
    }

    function clear() {
        events.length = 0;
        trails.length = 0;
        caption = null;
        frame = 0;
    }

    return { emit, draw, clear };
}
