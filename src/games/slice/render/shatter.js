import { center } from './layout.js';
import { glint, drawMotif, motifLife } from './motifBurst.js';
import { blastPalettes } from './themeBurst.js';
import { paw } from './meadowBurst.js';
import { lanternBursts, drawLanternBurst } from './lanternBurst.js';
import { line, finish } from '../../../utils/canvas.js';

const turn = Math.PI * 2;
const gold = '#ffcb56';
const ivory = '#fffad1';
const trim = [
    ['#075b58', '#36bdb5', '#c6ffff'],
    ['#a76727', '#f6d597', '#fffde2']
];

function halo(ctx, x, y, r) {
    const light = ctx.createRadialGradient(x, y, 0, x, y, r);
    light.addColorStop(0, '#fffce4');
    light.addColorStop(0.16, '#ffdc72f0');
    light.addColorStop(0.43, '#ffaf2878');
    light.addColorStop(1, '#ff770000');
    ctx.fillStyle = light;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
}

// 空中接触只有很短的冷光或焊花，中心点始终对准两物之间，避免遮住青圈提示。
function contact(ctx, event, metal) {
    const t = event.age / event.life;
    const spread = 1 - (1 - t) ** 2;
    const size = 0.58 + 0.42 * event.power;
    ctx.globalAlpha = 1 - t * t;
    ctx.rotate(-0.37 + spread * 0.24);
    ctx.scale(size, size);
    if (metal) {
        halo(ctx, 0, 0, 19 * (1 - t));
        for (let i = 0; i < 8; i++) {
            ctx.rotate(turn / 8);
            const r = 2 + spread * (i % 2 ? 32 : 18);
            const tail = r * (0.1 + 0.9 * t);
            line(ctx, [tail, 0, r, 0], '#ec6500', 3.4 * (1 - t));
            line(ctx, [tail, 0, r, 0], ivory, 1.7 * (1 - t));
        }
    } else {
        const r = 5 + spread * 16;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, turn);
        finish(ctx, null, '#008a9cb0', 3 * (1 - t));
        finish(ctx, null, '#e6ffff', 1.5 * (1 - t));
        for (let i = 0; i < 4; i++) {
            ctx.rotate(turn / 4);
            glint(ctx, r, 0, 6 * (1 - t), 3, '#cbffff');
        }
    }
    glint(ctx, 0, 0, 8 * (1 - t), 16 * (1 - t), '#ffffff');
}

function pulse(ctx, event) {
    const { type, age, power } = event;
    const touch = type === 'select';
    const landing = type === 'land';
    if (type === 'cover') {
        // 反扣用向内收拢的青光，与正面翻开的金色碎屑区分。
        const t = age / event.life;
        const r = 8 + 26 * (1 - t) ** 2;
        ctx.globalAlpha = 1 - t * t;
        ctx.rotate(t * 1.1);
        for (let i = 0; i < 4; i++) {
            ctx.rotate(turn / 4);
            ctx.beginPath();
            ctx.arc(0, 0, r, -0.48, 0.48);
            finish(ctx, null, '#11afa9a6', 4);
            finish(ctx, null, '#adfff5', 1.4);
            glint(ctx, r, 0, 3, 6, '#c2fff5');
        }
        return;
    }
    if (type === 'break') {
        if (age < 0.11) {
            ctx.globalAlpha = 1 - age / 0.11;
            halo(ctx, 0, 0, 13);
            glint(ctx, 0, 0, 8, 17, ivory);
        }
        return;
    }
    const t = age / (touch ? 0.32 : 0.26);
    if (t >= 1) return;
    const spread = 1 - (1 - t) ** 3;
    let r = (8 + 62 * spread) * power;
    if (touch) r = 19 + spread * 18;
    if (landing) r = 9 + spread * 21;
    ctx.save();
    if (landing) {
        ctx.translate(0, 14);
        ctx.scale(1, 0.34);
    }
    ctx.globalAlpha = (1 - t) ** 1.5;
    if (event.impact) {
        const front = ctx.createRadialGradient(0, 0, r * 0.68, 0, 0, r + 5);
        const edge = event.motif ? event.glaze[1] : gold;
        front.addColorStop(0, edge + '00');
        front.addColorStop(0.77, edge + '8f');
        front.addColorStop(1, edge + '00');
        ctx.fillStyle = front;
        ctx.fillRect(-r - 5, -r - 5, r * 2 + 10, r * 2 + 10);
        ctx.globalAlpha *= 0.74;
    }
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, turn);
    const accent = touch || landing ? event.glaze[1] : gold;
    finish(ctx, null, accent + '9c', 6 * (1 - t));
    finish(ctx, null, ivory, 2.1 * (1 - t));
    ctx.rotate(0.78 + spread);
    for (const side of [-1, 1]) {
        ctx.beginPath();
        const start = side * Math.PI * 0.5;
        ctx.arc(0, 0, r + 4, start - 0.75, start + 0.39);
        finish(ctx, null, accent, 1.4);
        if (touch) glint(ctx, 0, side * r, 4, 7, '#ffffe9');
    }
    ctx.restore();
}

function pawTap(ctx, event) {
    const t = event.age / event.life;
    const size = 0.81 + 0.49 * Math.sin(Math.PI * t);
    ctx.save();
    ctx.globalAlpha = (1 - t) ** 1.5;
    ctx.translate(16, -16 - 28 * t);
    ctx.rotate(0.31);
    ctx.scale(size, size);
    paw(ctx, '#ff987e');
    ctx.restore();
}

function flare(ctx, event) {
    const t = event.age / (event.motif ? 0.11 : 0.21);
    if (t >= 1) return;
    const radius = (1 - t) * event.power * (event.motif ? 0.58 : 1);
    ctx.globalAlpha = 1 - t * t;
    halo(ctx, 0, 0, 62 * radius);
    ctx.save();
    ctx.rotate(-0.1 + t * 0.14);
    ctx.save();
    ctx.scale(1.72, 0.12);
    halo(ctx, 0, 0, 58 * radius);
    ctx.restore();
    halo(ctx, 0, 0, 18 * radius);
    const shine = ctx.createRadialGradient(0, 0, 0, 0, 0, 87 * radius);
    shine.addColorStop(0, '#ffffff');
    shine.addColorStop(0.46, '#fffac7');
    shine.addColorStop(1, '#ffcb6100');
    glint(ctx, 0, 0, 87 * radius, 64 * radius, shine);
    ctx.rotate(Math.PI * 0.27 + t * 0.55);
    glint(ctx, 0, 0, 36 * radius, 47 * radius, shine);
    ctx.restore();
}

// 主束先拉成长芒，速度衰减后只余碎金。按两种色温合批，避免每粒绘制一次渐变。
function spray(ctx, event) {
    const { age, sparks, duration } = event;
    if (!sparks.length || age >= duration) return;
    const drag = Math.exp(-5.8 * age);
    const distance = (1 - drag) / 5.8;
    const fall = 186 * age * age;
    ctx.globalAlpha = Math.min(1, (1 - age / duration) * 2);
    for (let layer = 0; layer < 2; layer++) {
        ctx.beginPath();
        for (let i = layer; i < sparks.length; i += 2) {
            const s = sparks[i];
            const fade = 1 - age / s.life;
            if (fade <= 0) continue;
            const reach = s.start + s.speed * distance;
            const x = reach * s.dx;
            const y = reach * s.dy + fall;
            const size = s.size * Math.sqrt(fade);
            const tail = Math.min(reach, size + s.speed * drag * 0.035);
            const rx = size * s.dy;
            const ry = size * s.dx;
            ctx.moveTo(x - tail * s.dx, y - tail * s.dy);
            ctx.lineTo(x + rx, y - ry);
            ctx.lineTo(x + size * s.dx, y + size * s.dy);
            ctx.lineTo(x - rx, y + ry);
            ctx.closePath();
            if (event.impact) {
                const dust = Math.max(0.48, size);
                const gap = 0.67 + s.start * 0.035;
                ctx.rect(x * gap + 3 * ry, y * gap + 3 * rx, dust, dust);
                ctx.rect(x * 1.12 - 5 * ry, y * 1.12 - 5 * rx, dust * 0.76, dust * 0.76);
            }
        }
        const color = event.motif ? event.glaze[1] : gold;
        finish(ctx, layer ? ivory : color);
    }
}

function link(ctx) {
    ctx.beginPath();
    ctx.arc(0, 0, 0.85, 0.1, 5.13);
    finish(ctx, null, '#7e330f', 0.51);
    finish(ctx, null, gold, 0.34);
    ctx.beginPath();
    ctx.arc(0, 0, 0.92, 0.36, 2.15);
    finish(ctx, null, '#fffde1', 0.16);
}

// 缺口、暗棱、背光面在同一局部坐标内翻转；转向光源时亮面掠过碎片。
function splinter(ctx, chip, light) {
    const [shade, face, shine] = chip.glaze;
    const point = chip.tip;
    ctx.beginPath();
    ctx.moveTo(-0.86, -0.1);
    ctx.lineTo(0.32, -0.53);
    ctx.lineTo(1, point);
    ctx.lineTo(-0.37, 0.48);
    ctx.closePath();
    finish(ctx, shade, '#ffdd89', 0.088);
    ctx.beginPath();
    ctx.moveTo(-0.86, -0.1);
    ctx.lineTo(0.32, -0.53);
    ctx.lineTo(0.62, point - 0.04);
    ctx.lineTo(-0.43, 0.28);
    finish(ctx, light > 0.84 ? shine : face);
    ctx.beginPath();
    ctx.moveTo(-0.86, -0.1);
    ctx.lineTo(0.32, -0.53);
    ctx.lineTo(0.02, -0.11);
    finish(ctx, light > 0 ? '#fffee6' : shine);
    ctx.beginPath();
    ctx.moveTo(-0.37, 0.48);
    ctx.lineTo(0.62, point - 0.04);
    ctx.lineTo(1, point);
    finish(ctx, shine);
}

function fragments(ctx, event) {
    const { age, chips, type } = event;
    if (!chips.length) return;
    const chain = type === 'break';
    const confetti = type === 'win';
    const drag = confetti ? 0.94 : 3.35;
    const travel = (1 - Math.exp(-drag * age)) / drag;
    const fall = (confetti ? 253 : 337) * age * age;
    for (const chip of chips) {
        const t = age / chip.life;
        if (t >= 1) continue;
        const light = Math.cos(chip.angle + age * chip.spin * 1.6);
        let x = chip.x + travel * chip.vx;
        if (confetti) x += 13 * Math.sin(chip.angle + age * 5);
        const y = chip.y + travel * chip.vy + fall;
        const size = chip.size * Math.min(1, (1 - t) * 4);
        const width = 0.29 + Math.abs(light) * 0.71;
        ctx.save();
        ctx.globalAlpha = Math.min(1, (1 - t) * 3);
        ctx.translate(x, y);
        ctx.rotate(chip.angle + age * chip.spin);
        ctx.scale(size, size * width);
        if (chain) {
            ctx.scale(1.18, 0.73);
            link(ctx);
        } else if (confetti) {
            const [, color, bright] = chip.glaze;
            ctx.fillStyle = light > 0 ? bright : color;
            ctx.fillRect(-0.95, -0.42, 1.9, 0.84);
            ctx.fillStyle = color;
            ctx.fillRect(0, -0.42, 0.95, 0.84);
        } else {
            splinter(ctx, chip, light);
        }
        ctx.restore();
        if (!chain && light > 0.95 && t < 0.73) {
            ctx.globalAlpha = 1;
            if (!confetti) halo(ctx, x, y, size * 1.36);
            glint(ctx, x, y, size * 0.63, size, '#fffee0');
        }
    }
}

// 拖尾按同花色上一帧的最近位置续接，分开同时飞落的牌，最后半张牌让出牌面。
function addTrail(trails, x, y, kind, frame) {
    let track;
    let nearest = 65 * 65;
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
        if (trails.length >= 24) return;
        track = { kind, path: [] };
        trails.push(track);
    }
    track.frame = frame;
    if (track.path.length >= 20) track.path.shift();
    track.path.push({ x, y, age: 0, drift: Math.random() * 14 - 7 });
}

function ribbon(ctx, track, dt, glazes) {
    const { path, kind } = track;
    for (const point of path) point.age += dt;
    while (path.length && path[0].age > 0.17) path.shift();
    if (path.length < 2) return;
    const head = path[path.length - 1];
    const tail = path[0];
    ctx.beginPath();
    ctx.moveTo(tail.x, tail.y);
    let end = tail;
    for (let i = 1; i < path.length; i++) {
        const p = path[i];
        const dx = head.x - p.x;
        const dy = head.y - p.y;
        if (dx * dx + dy * dy < 484) break;
        ctx.lineTo(p.x, p.y);
        end = p;
    }
    if (end === tail) return;
    const paint = ctx.createLinearGradient(tail.x, tail.y, end.x, end.y);
    paint.addColorStop(0, '#ffe28e00');
    paint.addColorStop(0.35, glazes[kind][2] + 'bc');
    paint.addColorStop(0.71, gold);
    paint.addColorStop(1, '#ffffec');
    const fade = Math.max(0, 1 - head.age / 0.17);
    ctx.globalAlpha = fade * 0.19;
    finish(ctx, null, paint, 9);
    ctx.globalAlpha = fade * 0.47;
    finish(ctx, null, paint, 4);
    ctx.globalAlpha = fade;
    finish(ctx, null, paint, 1.6);
    for (const p of path) {
        const size = 2 * (1 - p.age / 0.17);
        glint(ctx, p.x + p.drift, p.y + p.drift * 0.6, size, size * 1.8, ivory);
        if (p === end) break;
    }
}

// 接触时沿两牌中心连线劈开，主体飞散后不再绘制裂纹。
function fracture(ctx, event) {
    if (event.age >= 0.11) return;
    ctx.save();
    ctx.rotate(event.angle);
    ctx.globalAlpha = Math.min(1, (0.11 - event.age) * 50);
    const reach = Math.min(1, 0.36 + event.age * 20);
    ctx.scale(reach, reach);
    ctx.beginPath();
    for (const side of [-1, 1]) {
        ctx.moveTo(3 * side, -1.5);
        ctx.lineTo(9 * side, -5);
        ctx.lineTo(12 * side, -4);
        ctx.lineTo(21 * side, -13);
        ctx.lineTo(24 * side, -12);
        ctx.lineTo(35 * side, -16 - side * 3);
        ctx.moveTo(21 * side, -13);
        ctx.lineTo(20 * side, -21);
        ctx.moveTo(3 * side, 3);
        ctx.lineTo(7 * side, 7);
        ctx.lineTo(15 * side, 9);
        ctx.lineTo(14 * side, 12);
        ctx.lineTo(26 * side + 3, 21);
        ctx.moveTo(15 * side, 9);
        ctx.lineTo(25 * side, 6);
        ctx.lineTo(31 * side, 10);
        ctx.lineTo(39 * side, 10);
    }
    finish(ctx, null, '#613422df', 2.1);
    finish(ctx, null, '#fff4ae', 0.98);
    ctx.restore();
}

// 发射时生成两条锯齿路径，转折点严格经过目标，闪烁时交替使用。
function lightning(x, y, points) {
    const arcs = [];
    let a = 0;
    let b = 0;
    for (const point of points) {
        const dx = point.x - x - a;
        const dy = point.y - y - b;
        const length = Math.hypot(dx, dy);
        if (length < 1) continue;
        const steps = Math.max(4, Math.ceil(length / 9));
        const stroke = [a, b];
        for (let j = 1; j < steps; j++) {
            const t = j / steps;
            const offset = ((Math.random() - 0.5) * Math.min(17, length * 0.31)) / length;
            stroke.push(a + dx * t - dy * offset, b + dy * t + dx * offset);
        }
        a += dx;
        b += dy;
        stroke.push(a, b);
        arcs.push(stroke);
    }
    return arcs;
}

function discharge(ctx, event) {
    const t = event.age / 0.35;
    if (t >= 1) return;
    const flicker = Math.floor(t * 8) % 2;
    ctx.globalAlpha = (1 - t * t) * (flicker ? 0.63 : 1);
    for (const arc of event.bolts[flicker]) {
        line(ctx, arc, '#62b4ff44', 14);
        line(ctx, arc, '#4c19ffd0', 7);
        line(ctx, arc, '#64ccff', 3.9);
        line(ctx, arc, '#f5ffff', 1.7);
        halo(ctx, arc[arc.length - 2], arc[arc.length - 1], 13);
        glint(ctx, arc[arc.length - 2], arc[arc.length - 1], 10, 17, '#f5ffff');
    }
    const extent = 49 * (1 - t);
    glint(ctx, 0, 0, extent, extent * 1.3, '#83caff');
    glint(ctx, 0, 0, extent * 0.66, extent, '#fff');
}

function cyclone(ctx, age) {
    const t = age / 0.56;
    if (t >= 1) return;
    const r = 27 + 71 * (1 - (1 - t) ** 3);
    ctx.globalAlpha = 1 - t * t;
    ctx.rotate(-11 * t);
    for (let i = 0; i < 3; i++) {
        ctx.rotate(turn / 3);
        ctx.beginPath();
        ctx.moveTo(-r * 0.49, -r * 0.21);
        ctx.bezierCurveTo(-r * 0.22, -r, r * 0.91, -r * 0.55, r, r * 0.13);
        ctx.bezierCurveTo(r * 0.74, -r * 0.48, -r * 0.12, -r * 0.88, -r * 0.49, -r * 0.21);
        finish(ctx, null, '#4cffce33', 8);
        finish(ctx, '#4fffcdbd', '#c4fff6', 1.3);
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.58, -1.42, 0.28);
        finish(ctx, null, '#bcffcf', 1.7);
        glint(ctx, r * 0.58, 0, 4, 8, '#fbffdc');
        for (let k = 0; k < 6; k++) {
            const angle = k * 1.7 + t * 5;
            const distance = r * (0.28 + k * 0.129);
            glint(ctx, Math.cos(angle) * distance, Math.sin(angle) * distance, 1.6, 3.8, '#c5ffe9');
        }
    }
}

function shock(ctx, event) {
    const { age, type } = event;
    const clearing = type === 'power';
    let color = type === 'slam' ? event.glaze[1] : '#ff8827';
    if (clearing) color = '#43f6e4';
    if (clearing) ctx.scale(1, 0.43);
    for (let i = 0; i < 2; i++) {
        const t = (age - i * 0.077) / 0.39;
        if (t < 0 || t >= 1) continue;
        const r = (1 - (1 - t) ** 3) * (139 - i * 28) + 9;
        ctx.globalAlpha = (1 - t) ** 1.4;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, turn);
        finish(ctx, null, color + '61', 14 * (1 - t));
        finish(ctx, null, color, 4.6 * (1 - t));
        finish(ctx, null, ivory, 2 * (1 - t));
        if (clearing) continue;
        for (let k = 0; k < 12; k++) {
            ctx.rotate(turn / 12);
            glint(ctx, 0, r, 2.3, (k % 3 ? 15 : 29) * (1 - t), '#fff0ab');
        }
    }
}

function special(ctx, event) {
    switch (event.type) {
        case 'hit':
            fracture(ctx, event);
            break;
        case 'bolt':
            discharge(ctx, event);
            break;
        case 'wind':
            cyclone(ctx, event.age);
            break;
        case 'blast':
        case 'slam':
        case 'power':
            shock(ctx, event);
            break;
        case 'counter': {
            const t = event.age / 0.26;
            if (t >= 1) return;
            ctx.globalAlpha = 1 - t;
            halo(ctx, 0, 0, 33 * (1 - t));
            const r = 13 + t * 50;
            for (let i = 0; i < 6; i++) {
                ctx.rotate(turn / 6);
                line(ctx, [-6, r - 10, 0, r, 6, r - 10], ivory, 2.5);
            }
        }
    }
}

function comboBanner(ctx, caption, outline) {
    const { combo, age, x, y, tier } = caption;
    const scale = Math.min(1, age / 0.13);
    const pop = 0.72 + scale * 0.28 + Math.sin(scale * Math.PI) * 0.24;
    const size = pop * (1 + tier * 0.047);
    ctx.save();
    const margin = tier ? 99 : 76;
    ctx.translate(
        Math.max(margin, Math.min(center * 2 - margin, x)),
        Math.max(94, y - 61 - 19 * age)
    );
    ctx.scale(size, size);
    ctx.rotate(-0.06);
    ctx.globalAlpha = Math.min(1, (0.79 - age) * 5);
    ctx.lineJoin = 'round';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const shine = ctx.createLinearGradient(0, -13, 0, 13);
    shine.addColorStop(0, '#ffffef');
    shine.addColorStop(0.37, '#fff7ba');
    shine.addColorStop(0.54, '#ffce50');
    shine.addColorStop(0.82, ['#ffac2d', '#ff8629', '#ff653e', '#ff5366', '#ff3c8e'][tier]);
    shine.addColorStop(1, '#ffe589');
    ctx.lineWidth = 3.6;
    ctx.strokeStyle = outline;
    ctx.fillStyle = shine;
    ctx.font = 'italic 900 32px Georgia, serif';
    const value = String(combo);
    const width = ctx.measureText(value).width;
    ctx.strokeText(value, 29, -2);
    ctx.fillText(value, 29, -2);
    ctx.font = '900 21px "Microsoft YaHei", "PingFang SC", sans-serif';
    const left = -width / 2 - 8;
    ctx.strokeText('连爆', left, 0);
    ctx.fillText('连爆', left, 0);
    ctx.font = 'bold 15px Arial, sans-serif';
    ctx.strokeText('×', left + 29, 1);
    ctx.fillText('×', left + 29, 1);
    line(ctx, [left - 16, 14, 22, 14], '#fff4a9a0', 0.8);
    glint(ctx, 32 + width / 2, -13, 5, 9, ivory);
    glint(ctx, left - 23, 11, 6, 4, gold);
    for (const side of [-1, 1]) {
        for (let i = 0; i < tier; i++) {
            const dx = side * (49 + Math.min(width / 2, 17) * 0.42);
            const y = 8 - i * 4;
            const reach = side * (7 + i * 2);
            ctx.beginPath();
            ctx.moveTo(dx, y);
            ctx.lineTo(dx + reach, y - 4 - i * 0.65);
            ctx.lineTo(dx + reach * 0.46, y + 0.5);
            finish(ctx, shine, '#fff3bb', 0.55);
        }
    }
    ctx.restore();
}

function burst(type, x, y, kind, power, glazes, delay = 0) {
    const chain = type === 'break';
    const win = type === 'win';
    const landing = type === 'land';
    const motif = type === 'hit' || type === 'slam';
    const impact = motif || type === 'blast' || type === 'power' || win;
    const sparks = [];
    const chips = [];
    let count = 0;
    let pieces = 0;
    let duration = 0.32;
    let life = duration;
    if (motif) {
        count = Math.floor(22 * power);
        if (glazes !== blastPalettes.meadow) pieces = Math.floor(7 * power);
        duration = 0.34;
        life = motifLife;
    } else if (impact) {
        count = Math.floor(46 * power);
        pieces = Math.floor(14 * power);
        duration = Math.min(0.58, 0.49 * power);
        life = Math.min(0.81, 0.69 * power);
    } else if (chain) {
        count = 8;
        pieces = 2;
        life = 0.46;
    } else if (landing) count = 9;
    else if (type === 'collapse') {
        count = 12;
        pieces = 5;
        life = 0.55;
    } else if (type === 'cover') {
        life = 0.27;
    } else if (type !== 'select') {
        count = 21;
        life = 0.56;
    }
    if (win) life = 2.18;
    const lift = type === 'power' || landing;
    for (let i = 0; i < count; i++) {
        const u = (i + Math.random()) / count;
        const angle = lift ? Math.PI * (0.96 + u * 1.08) : turn * u;
        const speed = impact ? 162 + Math.random() * 580 : 84 + Math.random() * 155;
        sparks.push({
            dx: Math.cos(angle),
            dy: Math.sin(angle),
            start: landing ? 11 : Math.random() * 6,
            speed: speed * power,
            size: 0.47 + Math.random() * 1.03,
            life: duration * (0.45 + 0.55 * Math.random())
        });
    }
    for (let i = 0; i < pieces; i++) {
        const u = (i + Math.random()) / pieces;
        const angle = lift ? Math.PI * (1 + u) : turn * u;
        const side = i % 2 ? 1 : -1;
        let speed = (132 + Math.random() * 235) * power;
        let size = 3 + Math.random() * 5;
        let glaze = i % 3 ? glazes[kind] : trim[i % 2];
        if (chain) {
            speed = 84 + 84 * Math.random();
            size = 3.7;
        }
        if (type === 'collapse') {
            glaze = trim[i % 2];
            speed *= 0.72;
        }
        if (win) {
            speed = 630 + 416 * Math.random();
            size = 2.9 + Math.random() * 3.3;
            glaze = glazes[i % 2 ? 3 : i % 7];
        }
        chips.push({
            x: win ? center - x + side * (142 + Math.random() * 31) : Math.cos(angle) * size,
            y: win ? 153 + Math.random() * 47 : Math.sin(angle) * size,
            vx: win ? -side * (13 + Math.random() * 297) : speed * Math.cos(angle),
            vy: win ? -speed : speed * Math.sin(angle) - 78,
            size,
            glaze,
            angle,
            tip: Math.random() * 0.55 - 0.22,
            spin: (5 + Math.random() * 11) * side,
            life: life * (0.66 + Math.random() * 0.34)
        });
    }
    return {
        type,
        kind,
        glaze: glazes[kind],
        motif,
        x,
        y,
        age: -delay,
        power,
        life,
        duration,
        impact,
        sparks,
        chips
    };
}

export function createShatter(theme = 'jade') {
    const glazes = blastPalettes[theme] ?? blastPalettes.jade;
    const metal = theme === 'workshop';
    const outline = { lantern: '#771606', workshop: '#142a45' }[theme] || '#024c42';
    const events = [];
    const trails = [];
    let caption;
    let frame = 0;

    function emit(type, x, y, kind = 0, amount = 0, points = []) {
        const lantern = theme === 'lantern' ? lanternBursts[kind] : null;
        // 大厅和图鉴沿用各物件的展示动画，有专用轻触动作时优先播放轻触。
        if (type === 'listen') type = lantern?.tap ? 'select' : 'hit';
        if (type === 'trail') {
            addTrail(trails, x, y, kind, frame);
            return;
        }
        let power = 1;
        if (type === 'hit') power = 1.09 + 0.41 * Math.min(1, Math.max(0, amount));
        if (type === 'slam') power = amount >= 3 ? 1.92 : 1.59;
        if (type === 'blast') power = 1.32;
        if (type === 'combo') {
            // 七槽最多预留三对，二连和三连各提升一档。
            const tier = Math.min(2, Math.max(0, amount - 1));
            if (amount >= 2) caption = { combo: amount, tier, x, y, age: 0 };
            // 同帧的 hit 或 slam 已承担爆破，连消只显示倍率，避免再叠一层金色闪光。
            return;
        }
        if (type === 'win') {
            power = 1.4;
            events.push(burst(type, x - 84, y - 134, 4, 0.98, glazes, 0.17));
            events.push(burst(type, x + 90, y - 73, 2, 1.06, glazes, 0.31));
        }
        // 二次碰撞可能发生在揭晓之前。故意不带物件编号、纹样和碎片颜色。
        const event =
            type === 'bump'
                ? { type, x, y, power: amount, life: 0.155, age: 0 }
                : burst(type, x, y, kind, power, glazes);
        if (type === 'bolt') {
            const path = points.length
                ? points
                : [
                      { x: x - 46, y: y - 76 },
                      { x, y },
                      { x: x + 62, y: y + 59 }
                  ];
            event.bolts = [lightning(x, y, path), lightning(x, y, path)];
        }
        if (type === 'hit') {
            event.angle = 0;
            if (points.length >= 2)
                event.angle = Math.atan2(points[1].y - points[0].y, points[1].x - points[0].x);
        }
        if (event.motif && lantern) event.life = lantern.life;
        if (type === 'select' && lantern?.tap) event.tap = lantern.tap;
        if (type === 'select' && theme === 'meadow') event.tap = pawTap;
        events.push(event);
        if (events.length > 32) events.splice(0, events.length - 32);
        return event;
    }

    function draw(ctx, dt, produce, scale = 1) {
        frame++;
        if (!trails.length && !events.length && !caption) return false;
        ctx.save();
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        for (let i = trails.length - 1; i >= 0; i--) {
            const trail = trails[i];
            ribbon(ctx, trail, dt, glazes);
            if (!trail.path.length) trails.splice(i, 1);
        }
        for (let i = events.length - 1; i >= 0; i--) {
            const event = events[i];
            event.age += dt;
            if (event.age >= event.life) {
                events.splice(i, 1);
                continue;
            }
            if (event.age < 0) continue;
            ctx.save();
            ctx.translate(event.x, event.y);
            if (scale !== 1) ctx.scale(scale, scale);
            if (event.tap) event.tap(ctx, event);
            if (event.type === 'bump') {
                contact(ctx, event, metal);
                ctx.restore();
                continue;
            }
            if (event.type !== 'collapse' && event.type !== 'wind' && event.type !== 'bolt')
                pulse(ctx, event);
            spray(ctx, event);
            fragments(ctx, event);
            if (event.impact) flare(ctx, event);
            if (event.motif) {
                if (theme === 'lantern') drawLanternBurst(ctx, event, produce, scale !== 1);
                else drawMotif(ctx, event, theme, produce);
            }
            special(ctx, event);
            ctx.restore();
        }
        if (caption) {
            caption.age += dt;
            if (caption.age >= 0.79) caption = null;
            else comboBanner(ctx, caption, outline);
        }
        ctx.restore();
        return events.length > 0 || trails.length > 0 || !!caption;
    }

    function clear() {
        trails.length = 0;
        events.length = 0;
        caption = null;
        frame = 0;
    }

    return { emit, draw, clear };
}
