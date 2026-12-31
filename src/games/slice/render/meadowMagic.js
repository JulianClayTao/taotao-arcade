import { center, fillSurface } from './layout.js';
import { tau, clamp, smooth } from './jadeCast.js';
import { drawProduce } from './fruitBook.js';
import { glint } from './motifBurst.js';
import { paw, snow, star, daisy, pineCone } from './meadowBurst.js';
import { echoTime, bounceTime } from '../config/castTiming.js';
import { line, oval, finish } from '../../../utils/canvas.js';

const ivory = '#fffde9';
const gold = '#ffe671';
const leader = [11, 9, 8, 0, 10, 2];

export function leadPal(skill) {
    const kind = leader[skill.form];
    return skill.kinds.includes(kind) ? kind : skill.kinds[2];
}

function glow(ctx, x, y, radius, tint) {
    const g = ctx.createRadialGradient(x, y, 1, x, y, radius);
    g.addColorStop(0, ivory);
    g.addColorStop(0.25, tint + 'ad');
    g.addColorStop(1, tint + '00');
    ctx.fillStyle = g;
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

function stamp(ctx, paint, x, y, size, angle, tint) {
    if (size < 0.04) return;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size, size);
    ctx.rotate(angle);
    paint(ctx, tint);
    ctx.restore();
}

function pal(ctx, art, kind, x, y, size, tilt, squash) {
    if (size < 1) return;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(tilt);
    ctx.scale(1 + squash, 1 - squash);
    ctx.shadowColor = '#0f152979';
    ctx.shadowOffsetY = size * 0.07;
    ctx.shadowBlur = 5;
    drawProduce(ctx, art.produce, kind, 0, 0, size);
    ctx.restore();
}

// 林间光斑被引向爆点，命中后再向画面两侧散开。秘技把林间变为深紫色的星夜。
export function meadowSky(ctx, frame, layout) {
    const { fade, t, age, form, color, skill, flash } = frame;
    if (!fade) return;
    ctx.save();
    ctx.globalAlpha *= fade;
    ctx.fillStyle = skill.secret ? '#1c1157db' : '#07372c7a';
    fillSurface(ctx, layout);
    const wave = smooth(t / 0.52) - smooth((t - 0.52) / 0.42);
    const count = skill.secret ? 44 : 26;
    for (let i = 0; i < count; i++) {
        const a = i * 2.4 + age * 0.38;
        const r = 1 - 0.21 * wave + 0.17 * Math.sin(i * 3.17);
        const x = center + Math.cos(a) * r * 218;
        const y = layout.cy + Math.sin(a) * r * layout.height * 0.56;
        const size = 0.55 + 0.37 * Math.sin(i + age * 5) + 0.3 * flash;
        if (skill.secret) stamp(ctx, star, x, y, size, a, gold);
        else if (form === 2) stamp(ctx, snow, x, y, size, a);
        else {
            oval(ctx, x, y, 12 * size, 12 * size, color + '47');
            glint(ctx, x, y, 4 * size, 8 * size, ivory);
        }
    }
    if (skill.secret) {
        for (let i = 0; i < 4; i++) {
            const q = clamp((t - i * 0.12) * 1.63);
            const x = 480 - 590 * q;
            const y = 20 + 76 * q + i * 148;
            line(ctx, [x, y, x + 80, y - 10], '#ba98ff66', 9);
            line(ctx, [x, y, x + 62, y - 8], '#feeaff', 1.4);
            stamp(ctx, star, x, y, 0.93, t * 4, gold);
        }
    }
    ctx.restore();
}

function ring(ctx, p, t, tint, r = 27) {
    if (t <= 0 || t >= 1) return;
    const r1 = r * (0.76 + 0.55 * t);
    ctx.save();
    ctx.globalAlpha *= Math.sin(t * Math.PI);
    oval(ctx, p.x, p.y, r1, r1, null, tint, 6 * (1 - t));
    oval(ctx, p.x, p.y, r1 + 2, r1 + 2, null, ivory, 1.65);
    for (let i = 0; i < 5; i++) {
        const a = (i * tau) / 5 + t;
        glint(ctx, p.x + Math.cos(a) * r1, p.y + Math.sin(a) * r1, 3.5, 6.4, ivory);
    }
    ctx.restore();
}

// 只追踪已标记的物件编号，不从暗袋读取种类。透视时光点留在外缘，给正面让位。
function fireflies(ctx, frame, targets, layout, art) {
    const { t, color, age, x, y } = frame;
    // 玩偶从爆点飞到篮沿上方，在透视开启之前让出目标。
    const side = x >= center ? -1 : 1;
    const takeoff = smooth((t - 0.04) / 0.24);
    const guideX = x + (center + side * 151 - x) * takeoff;
    const guideY = y + (layout.cy - layout.ry * 0.8 - y) * takeoff + 6 * Math.sin(age * 7);
    const size = 81 * takeoff * smooth((1 - t) * 3.8);
    glow(ctx, guideX, guideY, 2 + size * 0.81, color);
    pal(
        ctx,
        art,
        leadPal(frame.skill),
        guideX,
        guideY,
        size,
        -side * 0.23,
        0.05 * Math.sin(age * 9)
    );
    for (let i = 0; i < 15; i++) {
        const target = targets.length ? targets[i % targets.length] : frame;
        const q = smooth((t - 0.16 - 0.012 * i) * 3.2);
        const a = age * 4 + i * 2.4;
        const r = 44 - 12 * q + 6 * Math.sin(7 * age + i);
        const cx = guideX + (target.x - guideX) * q;
        const cy = guideY + (target.y - guideY) * q;
        const px = cx + r * Math.cos(a);
        const py = cy + r * Math.sin(a);
        ctx.beginPath();
        ctx.arc(cx, cy, r, a - 0.66, a);
        finish(ctx, null, '#f4ff957a', 1.9);
        glow(ctx, px, py, 14 + 6 * Math.cos(age * 8 + i), color);
        oval(ctx, px, py, 3.5, 3.5, '#fcff9b', ivory, 0.9);
    }
    for (const target of targets) ring(ctx, target, (t - 0.21) * 1.43, color);
}

function cones(ctx, frame, targets) {
    const { t, color, x, y } = frame;
    for (const [i, p] of targets.entries()) {
        const hit = bounceTime(i);
        const q = clamp((t - hit + 0.33) / 0.33);
        if (!q) continue;
        const after = clamp((t - hit) * 4.7);
        const side = i % 2 ? 33 : -33;
        let px = p.x + side * after;
        let py = p.y - 143 * after * (1 - after);
        const size = (0.88 + 1.3 * Math.sin(q * Math.PI)) * (1 - after);
        if (q < 1) {
            const from = Math.max(0, q - 0.48);
            ctx.beginPath();
            for (let j = 0; j <= 10; j++) {
                const v = from + ((q - from) * j) / 10;
                const lift = Math.sin(v * Math.PI);
                px = x + (p.x - x) * v + side * lift;
                py = y + (p.y - y) * v - lift * 91;
                ctx.lineTo(px, py);
            }
            finish(ctx, null, '#ffb4498c', 6);
            finish(ctx, null, ivory, 1.4);
        }
        stamp(ctx, pineCone, px, py, size, (q + after) * tau);
        ring(ctx, p, after, color, 38);
    }
}

function frost(ctx, frame, targets, layout) {
    const { t, x, y, color, age, power } = frame;
    const q = smooth((t - 0.11) / 0.41);
    const { clockY } = layout;
    if (power.seconds) {
        for (const side of [-1, 1]) {
            const px = x + (center + side * 54 - x) * q + Math.sin(Math.PI * q) * side * 73;
            const py = y + (clockY - y) * q;
            glow(ctx, px, py, 29, color);
            stamp(ctx, snow, px, py, 1.39, q * Math.PI);
        }
    }
    const speed = q * 1.75;
    for (let i = 0; i < 18; i++) {
        const a = (i * tau) / 18 + speed;
        const r = layout.ry * (0.57 + 0.35 * q + Math.sin(i * 2) * 0.05);
        const px = center + Math.cos(a) * r;
        const py = layout.cy + Math.sin(a) * r;
        stamp(ctx, snow, px, py, 0.82 + 0.56 * Math.cos(i * 7) + 0.1 * Math.sin(age), a);
    }
    for (const p of targets) ring(ctx, p, (t - 0.4) * 2, color);
}

function pounce(ctx, frame, targets) {
    const { t, x, y, color, skill } = frame;
    const stampColor = skill.secret ? gold : color;
    for (const [i, p] of targets.entries()) {
        const angle = Math.atan2(p.y - y, p.x - x);
        for (let j = 1; j <= 4; j++) {
            const q = j / 4;
            const u = clamp((t - 0.22 - 0.06 * j - i * 0.022) * 3.8);
            const side = (j % 2 ? 1 : -1) * (1 - q) * 13;
            const px = x + (p.x - x) * q + Math.sin(angle) * side;
            const py = y + (p.y - y) * q - Math.cos(angle) * side - 22 * (1 - u);
            const size = Math.sin(Math.PI * u) * (j === 4 ? 2.55 : 0.88);
            stamp(ctx, paw, px, py, size, angle + Math.PI / 2, stampColor);
        }
        ring(ctx, p, (t - 0.52 - i * 0.022) * 3.4, stampColor, 34);
    }
    if (skill.secret) {
        for (let n = 0; n < 16; n++) {
            const a = (tau * n) / 16 + frame.age;
            const u = smooth((t - echoTime) * 4);
            const r = 97 + u * (71 + 39 * Math.cos(n * 7));
            stamp(ctx, star, x + r * Math.cos(a), y + r * Math.sin(a), 0.52 + u, -a, gold);
        }
    }
}

function trunk(ctx, frame, targets, layout, art) {
    const { x, t, age, color } = frame;
    const reach = smooth((t - 0.18) / 0.34);
    const pull = smooth((t - 0.53) / 0.35);
    const y = Math.max(layout.meterY + 62, frame.y - 49 * reach - 13 * pull);
    // 象鼻喷出的水带分流跟随每件被卷回的物件，包括二连爆强化后的第二件。
    for (const [i, p] of targets.entries()) {
        const px = x + (p.x - x) * reach;
        const py = y + (p.y - y) * reach;
        const bend = (i % 2 ? -1 : 1) * Math.min(76, Math.hypot(px - x, py - y) * 0.41);
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.bezierCurveTo(x - bend, y + 60 * reach, px + bend, py + 19, px, py);
        finish(ctx, null, '#372a6688', 15);
        finish(ctx, null, '#72d7ee', 12);
        finish(ctx, null, '#e6fdff', 3);
        const r = 29 + 8 * Math.sin(pull * Math.PI);
        for (let j = 0; j < 8; j++) {
            const a = age * 5 + (tau * j) / 8;
            const dx = px + r * Math.cos(a);
            const dy = py + r * Math.sin(a);
            oval(ctx, dx, dy, 4, 4, '#8fe8fb', ivory, 1.2);
        }
        ring(ctx, p, (t - 0.48) * 2.5, color);
    }
    const size = (72 + 34 * reach) * smooth(t * 4) * (1 - pull * 0.6);
    pal(ctx, art, leadPal(frame.skill), x, y, size, 0.1 * Math.sin(t * 9), reach * 0.09);
}

// 花环沿圆周接力点亮，通关海报保留三只玩偶在同一帧的位置。
export function meadowCrest(ctx, art, skill, x, y, size, age) {
    ctx.save();
    ctx.translate(x, y);
    const scale = size / 260;
    ctx.scale(scale, scale);
    glow(ctx, 0, 0, 151, '#b4ef80');
    oval(ctx, 0, 0, 122, 110, null, '#588d35', 11);
    oval(ctx, 0, 0, 122, 110, null, '#ffe599', 2.7);
    for (let i = 0; i < 24; i++) {
        const a = (i * tau) / 24;
        const dx = Math.cos(a) * 122;
        const dy = Math.sin(a) * 110;
        const s = 1.29 + 0.3 * Math.cos(6 * a + age * 4);
        if (i % 3 === 0) stamp(ctx, star, dx, dy, s, -a, gold);
        else stamp(ctx, daisy, dx, dy, s, a + age * 1.23, i % 2 ? ivory : '#ffb8b6');
    }
    const lead = leadPal(skill);
    const others = skill.kinds.filter((k) => k !== lead);
    for (const [i, kind] of others.entries()) {
        const side = i ? 1 : -1;
        const hop = Math.sin(age * 5 + i * 3);
        pal(ctx, art, kind, side * 79, -22 + hop * 9, 104, side * 0.31 + 0.11 * hop, 0.06 * hop);
    }
    pal(ctx, art, lead, 0, 15 + 5 * Math.sin(age * 4), 155, 0.083 * Math.sin(age * 4), 0);
    stamp(ctx, paw, 0, 101, 2.07, 0.18 * Math.sin(age * 3), '#ff9159');
    ctx.restore();
}

function parade(ctx, frame, targets, layout, art) {
    const { age, t, skill, color, awakened } = frame;
    const reach = smooth(t / 0.38);
    const shift = smooth((t - 0.48) / 0.38);
    const n = awakened ? 12 : 10;
    const r = layout.ry * (0.28 + 0.63 * reach);
    for (let i = 0; i < n; i++) {
        const a = (tau * i) / n + (awakened ? -age : age) * 1.91;
        const x = center + r * Math.cos(a);
        const y = layout.cy + r * Math.sin(a);
        const s = Math.sin(Math.PI * t);
        if (awakened) pal(ctx, art, skill.kinds[i % 3], x, y, 52 * s, 0.22 * Math.sin(a), 0);
        else stamp(ctx, i % 2 ? paw : daisy, x, y, 1.62 * s, a + Math.PI, gold);
    }
    for (const [i, kind] of skill.kinds.entries()) {
        const a = 1.7 * reach + (i * tau) / 3;
        const jump = Math.abs(Math.sin(t * 11.4 - i * 1.2));
        const px = frame.x + (center + 78 * Math.cos(a) - frame.x) * reach;
        const py = frame.y + (layout.cy + 52 * Math.sin(a) - frame.y) * reach;
        const p = targets[i] ?? frame;
        const x = px + (p.x - px) * shift;
        const y = py + (p.y - py) * shift - 45 * jump;
        const size = reach * (awakened ? 117 : 99) * (1 - shift * 0.77);
        glow(ctx, x, y, size * 0.79 + 2, gold);
        pal(ctx, art, kind, x, y, size, Math.cos(a) * 0.27, 0.14 - 0.22 * jump);
    }
    for (const [i, target] of targets.entries()) {
        const q = smooth((t - 0.43 - 0.025 * i) * 4);
        const x = center + (target.x - center) * q;
        const y = layout.cy + (target.y - layout.cy) * q - 46 * Math.sin(Math.PI * q);
        stamp(ctx, star, x, y, 1.52 * Math.sin(q * Math.PI), tau * q, gold);
        ring(ctx, target, (t - 0.61 - 0.02 * i) * 3.3, color, 31);
    }
}

const actions = [fireflies, cones, frost, pounce, trunk, parade];

export function meadowMagic(ctx, frame, layout, poses, art) {
    const { t, fade, form, power, skill, color, x, y } = frame;
    if (!fade) return;
    const ids = power.returning?.length ? power.returning : power.targets;
    const targets = ids.map((id) => poses.get(id)).filter(Boolean);
    const assist = poses.get(power.assist);
    if (assist && !targets.includes(assist)) targets.unshift(assist);
    // 庆典中棋盘已清空，向篮沿送出祝福。实战有物件但未命中时不画虚假落点。
    if (!poses.size) {
        for (let i = 0; i < 3; i++) {
            const a = Math.PI / 2 + (tau * i) / 3;
            targets.push({ x: center + Math.cos(a) * 107, y: layout.cy + Math.sin(a) * 97 });
        }
    }
    ctx.save();
    ctx.globalAlpha *= fade;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;
    oval(
        ctx,
        center,
        layout.cy,
        layout.ry - 5,
        layout.ry - 5,
        skill.secret ? '#1a144798' : '#0a2b3657'
    );
    if (form !== 0) glow(ctx, x, y, 45 + 69 * frame.flash, color);
    actions[form](ctx, frame, targets, layout, art);
    if (form > 0 && form < 4) {
        const scatter = smooth((t - 0.52) * 2.45);
        const jump = Math.sin(Math.PI * clamp((t - 0.14) / 0.43));
        const size = (67 + 29 * jump) * smooth((t - 0.075) * 4.8) * (1 - scatter);
        const targetY = Math.max(layout.meterY + 60, y - 23 - 42 * jump);
        const tilt = 0.16 * Math.sin(11 * t);
        pal(ctx, art, leadPal(skill), x, targetY, size, tilt, 0.1 - 0.2 * jump);
    }
    ring(ctx, frame, (t - 0.52) * 2.6, color, 72);
    ctx.restore();
}
