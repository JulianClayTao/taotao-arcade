import { band, alloy } from './vessel.js';
import { drawProduce } from './fruitBook.js';
import { glint } from './motifBurst.js';
import { blastPalettes } from './themeBurst.js';
import { skills } from '../config/skills.js';
import { box, line, oval, finish, gradient } from '../../../utils/canvas.js';

const tau = 2 * Math.PI;
const ivory = '#fffcdc';
const dark = '#0a1e39';
const cyan = '#b5faff';
const featured = {
    orchard: [0, 1, 2, 0, 2, 1],
    workshop: [0, 1, 2, 1, 0, 1]
};

// 优先突出配方里与技能呼应的材料，普通组合里没有它时只使用实际消除的三种。
function ingredients(theme, skill) {
    const { legend } = skills[theme];
    const target = legend[featured[theme][skill.form]];
    const order = skill.kinds.slice();
    const offset = order.indexOf(target);
    if (offset > 0) order.unshift(...order.splice(offset, 1));
    return order;
}

function ingredient(ctx, art, kind, x, y, size, spin) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(spin);
    ctx.shadowColor = '#14031eab';
    ctx.shadowOffsetY = 2;
    ctx.shadowBlur = 4;
    drawProduce(ctx, art.produce, kind, 0, 0, size);
    ctx.restore();
}

export function gear(ctx, x, y, r, teeth, face, angle) {
    ctx.save();
    ctx.translate(x, y);
    const arc = tau / teeth;
    // 齿盘转动，金属反光仍沿同一个光源方向。
    ctx.beginPath();
    for (let i = 0; i < teeth; i++) {
        const a = i * arc + angle;
        for (const offset of [-0.32, -0.2, 0.2, 0.32]) {
            const k = a + offset * arc;
            const radius = Math.abs(offset) > 0.2 ? r - 5 : r + 5;
            ctx.lineTo(radius * Math.cos(k), radius * Math.sin(k));
        }
    }
    ctx.closePath();
    finish(ctx, alloy(ctx, r, face), dark, 2);
    oval(ctx, 0, 0, r - 8, r - 8, gradient(ctx, -r, r, dark, '#315370'), ivory, 1.4);
    oval(ctx, 0, 0, r - 12, r - 12, null, '#030b28', 4);
    for (let i = 0; i < 4; i++) {
        const start = angle + (i * tau) / 4;
        band(ctx, 0, 0, r - 12, r - 12, start, start + 1.05, cyan, 2.6);
    }
    ctx.restore();
}

// 飞轮、铜线圈与活塞沿传动轴联动，电弧的位置每秒更新 16 次。
function dynamo(ctx, form, time) {
    const hot = form === 1 || form === 3;
    const color = hot ? '#ff8b16' : '#31caff';
    const phase = time * (form === 4 ? 7 : 4);
    const glow = ctx.createRadialGradient(0, -25, 6, 0, -20, 99);
    glow.addColorStop(0, '#fffffd');
    glow.addColorStop(0.48, color + 'cb');
    glow.addColorStop(1, color + '00');
    oval(ctx, 0, -20, 101, 101, glow);
    if (form >= 3) {
        for (const side of [-1, 1]) {
            ctx.save();
            ctx.scale(side, 1);
            ctx.translate(63, -35);
            ctx.rotate(0.45);
            const lift = 7 * Math.cos(phase * 2 + side);
            const ring = alloy(ctx, 15, 'bronze');
            const steel = alloy(ctx, 19, 'steel');
            box(ctx, -8, -35 + lift, 16, 71, 4, steel, dark, 2);
            box(ctx, -17, -42 + lift, 34, 10, 3, steel, dark, 2);
            box(ctx, -19, -19, 38, 75, 6, dark, steel, 3);
            for (let i = 0; i < 6; i++) {
                const y = 10 * i - 14;
                box(ctx, -17, y, 34, 8, 3, ring, '#794224');
                if (Math.sin(i - phase * 2) > 0.38) line(ctx, [-13, y - 1, 12, y - 1], cyan, 2.5);
            }
            ctx.restore();
        }
    }
    if (form === 4) return;
    ctx.save();
    const arcs = form === 5 ? 9 : 6;
    ctx.rotate(phase * 0.23);
    for (let i = 0; i < arcs; i++) {
        ctx.rotate(tau / arcs);
        if (hot) {
            const r = 88 + 14 * Math.sin(phase * 2 + i);
            line(ctx, [0, 0, r, 0], color, 5);
            line(ctx, [24, 0, r, 0], ivory, 2);
            glint(ctx, r, 0, 17, 6, ivory);
        } else {
            ctx.beginPath();
            ctx.moveTo(0, 0);
            for (let j = 0; j < 8; j++) {
                const y = Math.sin(Math.floor(time * 16) * 1.7 + i + 4.1 * j);
                ctx.lineTo(18 + 12 * j, 12 * y);
            }
            finish(ctx, null, color + '75', 9);
            finish(ctx, null, color, 5);
            finish(ctx, null, '#ffffff', 1.7);
        }
    }
    ctx.restore();
}

function workshop(ctx, art, form, kinds, time) {
    const angle = time * (form === 4 ? 2.1 : 1.37);
    const mesh = form === 0;
    if (form === 5) {
        const rim = alloy(ctx, 101, 'gold');
        oval(ctx, 0, 0, 99, 99, gradient(ctx, -99, 99, '#2c6484', dark), rim, 8);
        for (let i = 0; i < 12; i++) {
            const a = (i * tau) / 12 - angle;
            band(ctx, 0, 0, 105, 105, a, a + 0.25, cyan, 3);
        }
    }
    if (!mesh) dynamo(ctx, form, time);
    const offset = mesh ? -24 : -36;
    const y = offset + 74;
    if (mesh || form >= 3) {
        gear(ctx, 0, offset, 55, 14, 'bronze', angle);
        // 主轴十四齿，两侧十齿，按齿数比反向旋转。
        for (const side of [-1, 1]) {
            const theta = Math.atan2(74, side * 58);
            const phase = 2.4 * theta + 0.9 * Math.PI;
            gear(ctx, side * 58, y, 39, 10, 'steel', -angle * 1.4 + phase);
        }
    } else {
        for (const side of [-1, 1]) {
            gear(ctx, side * 51, y, 45, 12, 'bronze', side * angle);
        }
    }
    const sway = Math.sin(time * 4) * 0.13;
    for (const side of [-1, 1]) {
        const kind = kinds[side < 0 ? 1 : 2];
        const turn = kind === 0 || kind === 11 ? -angle * 1.4 : side * (sway + 0.3);
        ingredient(ctx, art, kind, 56 * side, y, mesh ? 75 : 88, turn);
    }
    const rotation = kinds[0] === 0 ? angle : -0.36 + sway;
    ingredient(ctx, art, kinds[0], 0, offset, mesh ? 106 : 116, rotation);
    if (kinds[0] === 4) {
        const shine = 0.5 + 0.5 * Math.sin(11 * time);
        const flash = ctx.createRadialGradient(0, offset - 16, 0, 0, offset - 16, 54);
        flash.addColorStop(0, '#fffede');
        flash.addColorStop(0.38, '#ffcd2492');
        flash.addColorStop(1, '#ffd92a00');
        oval(ctx, 0, offset - 16, 54, 54, flash);
        glint(ctx, 0, offset - 16, 9 + 12 * shine, 26 * shine, ivory);
    }
}

function splash(ctx, palette, form, time) {
    const whirl = form === 3;
    const count = form === 5 ? 18 : 12;
    ctx.save();
    if (form === 0) {
        ctx.translate(0, 29);
        ctx.scale(1.02, 0.79);
    }
    if (form === 2) {
        ctx.rotate(-0.52);
        ctx.scale(1, 0.63);
    }
    if (whirl) oval(ctx, 0, 0, 74, 74, palette[0][1], ivory, 2);
    ctx.rotate(time * (whirl ? 2.8 : 0.43));
    for (let i = 0; i < count; i++) {
        ctx.rotate(tau / count);
        const [, main, light] = palette[i % 3];
        const wave = Math.sin(i * 3.3 + time * 6);
        const r = 91 + 13 * wave;
        const k = whirl ? 47 : 18;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.bezierCurveTo(r * 0.5, 2 * k, r * 0.73, -9, r, -5);
        ctx.bezierCurveTo(r * 0.72, -14, r * 0.66, -k, 0, 0);
        const paint = gradient(ctx, -18, 26, main, light);
        finish(ctx, paint, ivory, 1);
        oval(ctx, r - 4, -5, 7 + wave, 5, main, light, 1.6);
        oval(ctx, r - 4, -6, 4, 1.4, ivory);
        const t = (time * 1.7 + i * 0.38) % 1;
        const dx = r * 0.6 + 46 * t;
        const dy = -26 + 10 * t * t;
        const size = 5 * Math.sin(Math.PI * t);
        oval(ctx, dx, dy, size * 1.5, size, main, light, 1);
        oval(ctx, dx - 1, dy - 1, size * 0.64, size * 0.4, '#fffcf7');
    }
    ctx.restore();
}

function glass(ctx, ice, time) {
    const rim = ice ? '#d6ffff' : '#ffe291';
    const shade = ice ? '#13aaff' : '#fe476e';
    const r = ice ? 75 : 98;
    const h = ice ? 25 : 40;
    const stem = ice ? 71 : 76;
    const foot = gradient(ctx, stem, 98, '#ffe8ca', shade);
    oval(ctx, 0, 92, 44, 8, foot, ivory, 2);
    box(ctx, -8, stem - 8, 16, 28, 5, foot, ivory, 2);
    const body = ctx.createLinearGradient(-r, 0, r, 0);
    body.addColorStop(0, rim);
    body.addColorStop(0.22, shade + 'e9');
    body.addColorStop(0.34, '#ffffffa8');
    body.addColorStop(0.48, shade + 'ee');
    body.addColorStop(0.85, shade);
    body.addColorStop(1, rim);
    ctx.beginPath();
    ctx.moveTo(-r, h);
    ctx.bezierCurveTo(-r * 0.81, 95, r * 0.81, 95, r, h);
    finish(ctx, body, rim, 2.8);
    band(ctx, 0, h, r, 14, 0, Math.PI, rim, 3);
    band(ctx, 0, h, r - 6, 20, 0.2, 2.98, ivory, 1.8);
    glint(ctx, -0.74 * r, h + 13, 6, 12 + 7 * Math.sin(time * 8), ivory);
    if (!ice) return;
    for (let i = 0; i < 7; i++) {
        ctx.save();
        ctx.translate(-68 + 22 * i, h + 2 * Math.sin(time * 3 + i));
        ctx.rotate(0.6 * i + time * 0.7);
        box(ctx, -10, -10, 20, 20, 4, gradient(ctx, -10, 10, '#ffffffd8', '#4bf6ffbc'), rim, 2);
        line(ctx, [-6, 4, -6, -6, 5, -6], ivory, 2);
        ctx.restore();
    }
}

function orchard(ctx, art, form, kinds, time) {
    const palette = kinds.map((kind) => blastPalettes.orchard[kind]);
    const dessert = form >= 4;
    const whirl = form === 3;
    const bouncing = form === 1;
    splash(ctx, palette, form, time);
    if (dessert) {
        const r = form === 4 ? 75 : 98;
        oval(ctx, 0, form === 4 ? 25 : 40, r, 15, '#ffdab6', ivory, 3);
    }
    const phase = time * (bouncing ? 7 : 4);
    for (let i = 2; i >= 0; i--) {
        const side = [0, -1, 1][i];
        const swing = phase + (i * tau) / 3;
        const pulse = Math.sin(swing);
        let x = 52 * side;
        let y = 26 - 9 * pulse;
        if (!i) y = -38 - 12 * pulse;
        if (bouncing) {
            x = side * 62;
            y = 8 - side * 30 - 52 * Math.abs(pulse);
            const trail = gradient(ctx, y, 73, '#fffbd4', '#f42f6c00');
            line(ctx, [x, y, x - 5, 73], trail, 18);
        }
        if (form === 2) {
            x = i ? 44 * side : -25;
            y = i ? 9 - side * 41 - 7 * pulse : -38 - 7 * pulse;
        }
        if (dessert) y -= i ? 28 : 10;
        if (whirl) {
            x = 52 * Math.cos(swing);
            y = 52 * pulse;
        }
        let size = i ? 101 : 127;
        if (bouncing) size = i ? 83 : 124;
        ingredient(ctx, art, kinds[i], x, y, size, -0.18 * side + 0.2 * pulse);
    }
    if (dessert) glass(ctx, form === 4, time);
    else if (form !== 0) {
        if (form === 2) ctx.rotate(-0.45);
        if (whirl) ctx.rotate(phase);
        const tint = form === 2 ? '#ffdfa9' : palette[0][1];
        for (let i = 0; i < 2; i++) {
            const y = 50 + 13 * i;
            const t = time * 2 + i;
            const r = 96 - 21 * i;
            band(ctx, 0, y, r, 18, 0.44 + 0.4 * Math.sin(t), 2.79 + 0.3 * Math.sin(t), tint, 8);
            band(ctx, 0, y - 1, r, 18, 0.65, 2.5, ivory, 1.9);
            glint(ctx, r * Math.cos(t), y + 18 * Math.abs(Math.sin(t)), 6, 11, ivory);
        }
    }
}

export function drawEmblem(ctx, art, skill, x, y, size, time = 0) {
    const kinds = ingredients(art.theme, skill);
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size / 232, size / 232);
    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (art.theme === 'workshop') workshop(ctx, art, skill.form, kinds, time);
    else orchard(ctx, art, skill.form, kinds, time);
    ctx.restore();
}
