import { fillSurface } from './layout.js';
import { tau, clamp, smooth } from './jadeCast.js';
import { drawBud, drawSpirit } from './jadeWings.js';
import { leap, lotus, clouds, ridges, waterlily } from './jadeRelics.js';
import { glint } from './motifBurst.js';
import { drawElements } from './jadeElements.js';
import { line, oval, finish, gradient } from '../../../utils/canvas.js';

const ivory = '#fff9ce';
const gold = '#ffc44c';
const sea = '#46ffe8';

function halo(ctx, x, y, r, color, strength) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, ivory);
    g.addColorStop(0.32, color);
    g.addColorStop(1, color + '00');
    ctx.save();
    ctx.globalAlpha *= strength;
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
    ctx.restore();
}

// 山脊在玉盏后做两层视差，远山沉进雾里。两侧近峰预留给飞瀑与落雷。
function mountains(ctx, frame, horizon, ink) {
    const { t, age, x, color, form, flash } = frame;
    for (let layer = 0; layer < 2; layer++) {
        const drift =
            (t - 0.5) * (x - 195) * (0.11 + layer * 0.14) + Math.sin(age * 1.7) * 6 * layer;
        const base = horizon + layer * 32;
        ctx.beginPath();
        ctx.moveTo(-35, base + 45);
        let last = base;
        for (let i = -7; i <= 71; i++) {
            const u = i * 6;
            const r = Math.abs(u - 195) / 195;
            const slope =
                Math.sin(i * 0.53 + layer * 5.9) * 15 + Math.sin(i * 0.18 + layer * 1.2) * 22;
            const peak = base - 30 - r * 39 + slope + Math.sin(i * 4.6) * 6;
            ctx.quadraticCurveTo(u + drift - 6, last, u + drift - 3, (peak + last) * 0.5);
            last = peak;
        }
        ctx.lineTo(436, base + 45);
        const rock = gradient(ctx, base - 110, base + 45, ink + (layer ? 'b3' : '76'), ink + '00');
        rock.addColorStop(0.58, ink + (layer ? '8e' : '45'));
        finish(ctx, rock, color + '48', 1.1);
    }
    for (let i = 0; i < 11; i++) {
        const px = ((i * 137 + age * (form === 1 ? 133 : 41)) % 690) - 150;
        const py = horizon - 32 + (i % 5) * 13 + Math.cos(age * 3 + i) * 5;
        ctx.save();
        ctx.translate(px, py);
        ctx.scale(1, 0.075 + 0.03 * Math.sin(age * 3 + i));
        halo(ctx, 0, 0, 150, color, 0.16 + 0.16 * flash);
        ctx.restore();
    }
}

function falls(ctx, frame, layout, horizon) {
    const { form, flash, x, t, age } = frame;
    const base = layout.cy + layout.ry + 24;
    const span = base - horizon;
    const ink = form === 5 ? gold : sea;
    for (const side of [-1, 1]) {
        const start = 195 + side * 153;
        const bottom = 195 + side * 142 + (x - 195) * 0.12;
        ctx.beginPath();
        ctx.moveTo(start - 6, horizon - 64);
        ctx.lineTo(start + 6, horizon - 64);
        ctx.quadraticCurveTo(195 + side * 198 + 17, layout.cy, bottom + 31, base);
        ctx.lineTo(bottom - 31, base);
        ctx.quadraticCurveTo(195 + side * 198 - 17, layout.cy, start - 6, horizon - 64);
        const sheet = gradient(ctx, horizon - 64, base, ink + '00', ivory + '7c');
        sheet.addColorStop(0.19, ink + 'a3');
        sheet.addColorStop(0.83, ink + '42');
        finish(ctx, sheet);
        for (let j = 0; j < 22; j++) {
            const q = (j * 0.618 + age * (0.74 + 0.15 * Math.sin(j))) % 1;
            const py = horizon - 48 + q * (span + 36);
            const px =
                start +
                (bottom - start) * q +
                side * Math.sin(q * Math.PI) * 23 +
                Math.sin(j * 2.75) * (5 + 15 * q);
            line(ctx, [px, py, px - side * 1.5, py + 11 + q * 20], ivory + 'a1', 1.2);
        }
        for (let j = 0; j < 4; j++) {
            const q = (t * 2 + j * 0.25) % 1;
            oval(ctx, bottom, base, q * 94, q * 17, null, ivory + 'b9', 2 * (1 - q));
        }
        halo(ctx, bottom, base, 47 + 20 * flash, ink, 0.47);
        for (let j = 0; j < 19; j++) {
            const q = (age * 1.96 + j * 0.618) % 1;
            const px = bottom + Math.sin(j * 4.1) * q * 48;
            const py = base - q * (1 - q) * (40 + 25 * Math.sin(j));
            oval(ctx, px, py, 2 - q, 1.3, ivory + 'bd');
        }
    }
}

export function jadeSky(ctx, frame, layout) {
    const { color, x, y, fade, age, t, form, flash } = frame;
    if (!fade) return;
    const h = layout.height;
    const horizon = layout.cy - layout.ry + 48;
    const deep = ['#033c53', '#0c473d', '#0f2051', '#230d4f', '#501036', '#031a34'][form];
    ctx.save();
    ctx.globalAlpha *= fade;
    const dusk = gradient(ctx, 0, h, deep + '67', deep + '70');
    dusk.addColorStop(0.37, deep + '27');
    ctx.fillStyle = dusk;
    fillSurface(ctx, layout);
    if (form === 2) {
        const mx = 310 - 0.28 * (x - 195);
        const my = horizon - 60 - 32 * smooth(t * 1.7);
        halo(ctx, mx, my, 75, color, 0.47);
        oval(ctx, mx, my, 26, 26, '#ffffedc0');
    }
    mountains(ctx, frame, horizon, deep);
    if (form === 0 || form === 5) falls(ctx, frame, layout, horizon);
    if (form === 3) {
        const spark = flash + 0.53 * Math.pow(Math.abs(Math.sin(age * 12)), 8);
        ctx.save();
        ctx.globalAlpha *= clamp(spark);
        for (const start of [37, 347]) {
            const path = [start, horizon - 84];
            for (let i = 1; i <= 17; i++) {
                const q = i / 17;
                path.push(
                    start + (x - start) * q + Math.sin(i * 14.6 + age * 24) * 19,
                    horizon - 84 + q * (y - horizon + 84)
                );
            }
            line(ctx, path, color + '72', 8);
            line(ctx, path, ivory, 1.6);
            halo(ctx, start, horizon - 84, 68, color, 0.69);
        }
        ctx.restore();
    }
    // 风从桌面左上方的竹枝掠过，梅花从原有的右下角花瓣处卷起。
    for (let i = 0; i < 42; i++) {
        const q = (i * 0.618 + age * 0.55) % 1;
        const size = Math.sin(q * Math.PI);
        const a = i * 1.48 + age * 2.5 + Math.sin(i * 12.94) * 2;
        if (form === 1 || form === 4) {
            const green = form === 1;
            const origin = green ? 45 : 345;
            const px = origin + (x - origin) * q + Math.sin(a) * q * 178;
            const py = (green ? h * q : h * (1 - q)) + Math.sin(a) * 40;
            ctx.save();
            ctx.translate(px, py);
            ctx.rotate(a + q * 8);
            ctx.scale(size, size);
            ctx.beginPath();
            ctx.moveTo(-12, 0);
            ctx.quadraticCurveTo(6, green ? -7 : -14, 13, 1);
            ctx.quadraticCurveTo(5, green ? 3 : 11, -12, 0);
            finish(ctx, green ? '#399c60c4' : '#ed85aaa8', ivory + 'ad', 0.8);
            line(ctx, [-8, 0, 8, -0.7], color, 1.2);
            ctx.restore();
        } else if (form === 2) {
            glint(ctx, ((i * 139) % 390) + 15 * Math.sin(a), h * q, 2 * size, 4 * size, ivory);
        } else if (form === 5) {
            const r = 94 + 318 * q;
            glint(ctx, x + Math.cos(a) * r, y + Math.sin(a) * r, 2 * size, 6 * size, gold);
        }
    }
    halo(ctx, x, y, 152 + flash * 79, color, 0.32);
    if (t >= 0.52) {
        const r = (t - 0.52) * 980;
        oval(ctx, x, y, r, r, null, color + '55', 16);
        oval(ctx, x, y, r + 9, r + 9, null, ivory, 1.55);
    }
    ctx.restore();
}

function current(ctx, x, y, r, angle, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    for (let j = 0; j < 5; j++) {
        ctx.beginPath();
        ctx.arc(0, 0, r + j * 3, 0.18 + j * 0.1, 2.4 - j * 0.25);
        finish(ctx, null, j === 1 ? ivory : color + 'a6', j ? 1.6 : 7);
    }
    ctx.restore();
}

// 水面、山影和云气在主角俯冲前让出爆点，云层向两侧飘出盘沿。
function landscape(ctx, frame, art) {
    const { x, y, form, t } = frame;
    const open = smooth(t * 3);
    const drift = smooth((t - 0.4) * 2);
    ctx.save();
    ctx.globalAlpha *= 1 - smooth((t - 0.51) * 2.4);
    ctx.translate(x, y);
    if (form === 0) {
        ctx.scale(0.85, 0.67);
        lotus(ctx, t, open, frame, art.produce);
    } else {
        if (form === 1) {
            ctx.save();
            ctx.scale(1.48, 1.14);
            ridges(ctx, t);
            ctx.restore();
        }
        for (const side of [-1, 1]) {
            ctx.save();
            ctx.translate(side * (53 + 89 * drift), side * 19 - 22 * open);
            ctx.scale(side * 0.75, 0.63);
            clouds(ctx, t, open);
            ctx.restore();
        }
    }
    ctx.restore();
}

// 从盏沿朝实际爆点收拢。选择不同的玉雕，飞燕落点与双鱼的轨迹随之改变。
function flight(ctx, frame, layout) {
    const { t, x, y, age, form, color } = frame;
    const fish = form === 0;
    const dive = smooth((t - 0.26) / 0.31);
    const leave = smooth((t - 0.57) / 0.35);
    const count = fish ? 2 : 3;
    for (let i = count - 1; i >= 0; i--) {
        const a = t * (fish ? 8.3 : 5.7) + (tau * i) / count - 2.8;
        const radius = (fish ? 116 : 159) * (1 - dive) + 26 + leave * 193;
        const cx = 195 + (x - 195) * dive;
        const cy = layout.cy + (y - layout.cy) * dive;
        const px = cx + radius * Math.cos(a);
        const py = cy + radius * Math.sin(a) * 0.81;
        const size =
            (fish ? 1.08 : i ? 0.54 : 1.12) * (0.42 + 0.58 * smooth(t * 6)) * (1 - 0.28 * leave);
        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(1, 0.81);
        current(ctx, 0, 0, radius - 12, a - 2.4, color);
        ctx.restore();
        halo(ctx, px, py, fish ? 64 : 85, color, 0.57);
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(a + Math.PI * 0.5 + dive * 0.38 - leave);
        ctx.scale(size, size);
        drawSpirit(ctx, form, age + i * 0.31, smooth(t * 5));
        ctx.restore();
    }
}

function bloom(ctx, frame, poses, produce, layout) {
    const { x, y, t, age, color, power } = frame;
    const grow = smooth(t * 2.1);
    const targets = power.returning.length ? power.returning : power.targets;
    for (const id of targets) {
        const p = poses.get(id);
        if (!p) continue;
        let px = x,
            py = y;
        for (let i = 1; i <= 19; i++) {
            const q = (i * grow) / 19;
            const bend = Math.sin(Math.PI * q);
            const nx = x + (p.x - x) * q + bend * 41 * Math.cos(q * 7 + id);
            const ny = y + (p.y - y) * q + bend * 27;
            const seg = [px, py, nx, ny];
            line(ctx, seg, '#4e263c', 10 - 7 * q);
            line(ctx, seg, gold, 1.7);
            if (i % 3 === 0) {
                ctx.save();
                ctx.translate(nx, ny);
                ctx.scale(0.21, 0.21);
                drawBud(ctx, age + i, grow);
                ctx.restore();
            }
            px = nx;
            py = ny;
        }
        halo(ctx, px, py, 65, color, 0.7);
    }
    const target = poses.get(targets[0]) ?? frame;
    const approach = smooth((t - 0.11) / 0.41);
    const start = { x: x > 195 ? x - 106 : x + 106, y: y + 24 };
    if (frame.skill.kinds.includes(9)) {
        const end = {
            x: Math.max(43, Math.min(347, target.x)),
            y: Math.min(layout.trayY - 48, target.y - 29)
        };
        leap(ctx, produce, start, end, approach, 87 + 13 * grow);
    }
    ctx.save();
    const lift = power.returning.length ? smooth((t - 0.38) * 7) : 0;
    ctx.translate(target.x + (target.x < 195 ? 1 : -1) * 33 * lift, target.y - 22 * lift);
    ctx.rotate(t * 1.27);
    const bud = 0.16 + grow * 0.38 - 0.25 * lift;
    ctx.scale(bud, bud);
    drawBud(ctx, age, grow);
    ctx.restore();
}

// 环绕玉盏后从月门俯冲。身体滞后于头部，40 个采样点在相机空间保持深度变化。
function spine(layout, frame) {
    const { x, y, t } = frame;
    const points = [];
    for (let i = 0; i < 40; i++) {
        const p = t - i * 0.0082;
        const angle = p * 11.6 - 3.5;
        const dive = smooth((p - 0.32) / 0.205);
        const away = smooth((p - 0.55) / 0.3);
        const r = (120 + 22 * Math.sin(2.2 * angle)) * (1 - dive) + away * 178;
        const u = 195 + (x - 195) * dive * (1 - away);
        const v = layout.cy + (y - layout.cy) * dive * (1 - away);
        const px = u + r * Math.cos(angle);
        const py = v + r * Math.sin(angle) - away * 116;
        points.push({ x: px, y: -py, z: 39 * Math.sin(p * 15) + 17 * Math.sin(angle * 2) });
    }
    return points;
}

// 轻量画面也沿用同一条空间曲线。背鳍、甲片与鬃毛随节段切线转动。
export function riverDragon(ctx, points, golden) {
    const ink = golden ? '#802113' : '#052e3a';
    const mid = golden ? '#eb7412' : '#008882';
    const light = golden ? '#fff183' : '#67ffdd';
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (let i = 39; i > 0; i--) {
        const a = points[i],
            b = points[i - 1];
        const r = 16 - 0.29 * i;
        const path = [a.x, -a.y, b.x, -b.y];
        line(ctx, path, ink, 2 * r + 3);
        line(ctx, path, gold, 2 * r + 1);
        line(ctx, path, mid, 2 * r - 1);
    }
    for (let i = 39; i > 0; i--) {
        const a = points[i],
            b = points[i - 1];
        const r = 16 - 0.29 * i;
        ctx.save();
        ctx.translate(a.x, -a.y);
        ctx.rotate(Math.atan2(a.y - b.y, b.x - a.x));
        ctx.scale(r / 14, r / 14);
        if (i % 2 === 1) {
            const tip = i > 34 ? 39 : 17;
            ctx.beginPath();
            ctx.moveTo(2, 8);
            ctx.quadraticCurveTo(-7, 19, -tip, 25);
            ctx.quadraticCurveTo(-13, 14, -9, 5);
            finish(ctx, gradient(ctx, 9, 25, '#d76b11', ivory), gold, 1);
        }
        for (const sign of [-1, 1]) {
            ctx.beginPath();
            ctx.moveTo(4, sign * 11);
            ctx.quadraticCurveTo(-12, sign * 9, -15, 0);
            ctx.quadraticCurveTo(-6, -sign * 2, 4, 0);
            finish(ctx, gradient(ctx, 0, 11 * sign, light, ink), gold, 0.9);
        }
        oval(ctx, 0, 1, 7, 2.8, light);
        ctx.restore();
    }
    const [head, neck] = points;
    ctx.translate(head.x, -head.y);
    ctx.rotate(Math.atan2(neck.y - head.y, head.x - neck.x));
    const skin = gradient(ctx, -22, 22, ink, mid);
    skin.addColorStop(0.49, light);
    oval(ctx, -2, 0, 27, 25, skin, gold, 1.8);
    for (const side of [-1, 1]) {
        ctx.save();
        ctx.scale(1, side);
        for (let j = 0; j < 6; j++) {
            ctx.save();
            ctx.rotate(j * 0.18 - 0.39);
            ctx.beginPath();
            ctx.moveTo(0, 10);
            ctx.bezierCurveTo(-13, 34, -39, 43, -57 + 2 * j, 29);
            ctx.quadraticCurveTo(-38, 33, -22, 12);
            finish(ctx, gradient(ctx, 10, 35, mid, j % 2 ? light : gold), ivory, 0.75);
            ctx.restore();
        }
        const antler = [-4, 12, -22, 28, -37, 26, -55, 36];
        line(ctx, antler, '#9f5214', 7);
        line(ctx, antler, gold, 5.5);
        line(ctx, [-22, 28, -34, 40, -45, 44], gold, 4);
        line(ctx, antler, ivory, 1.4);
        oval(ctx, 9, 13, 11, 6, ink, gold, 1.2, -0.28);
        oval(ctx, 10, 13, 7, 4.4, gold, ivory, 0.8, -0.33);
        oval(ctx, 13, 13, 2.5, 4, ink);
        line(ctx, [15, 8, 6, 5, -13, 14], gold, 4);
        ctx.beginPath();
        ctx.moveTo(26, 5);
        ctx.bezierCurveTo(61, 12, 46, 47, 16, 35);
        ctx.bezierCurveTo(-15, 22, -8, 55, -33, 51);
        finish(ctx, null, gold, 2.1);
        finish(ctx, null, ivory, 0.7);
        ctx.restore();
    }
    oval(ctx, 20, 0, 17, 10, skin, gold, 1.5);
    oval(ctx, 33, 0, 7.5, 11, ink, gold, 2);
    for (const y of [-5, 5]) oval(ctx, 34, y, 3.4, 2.2, gold);
    glint(ctx, -5, 0, 8, 7, ivory);
    ctx.restore();
}

function ascend(ctx, frame, layout, produce) {
    const { t, x, y, age, flash, awakened } = frame;
    const points = spine(layout, frame);
    const head = points[0];
    const radius = 91 + 32 * Math.sin(t * 4);
    const gate = smooth(t * 6) * (1 - smooth((t - 0.4) * 4));
    ctx.save();
    ctx.globalAlpha *= gate;
    halo(ctx, 195, layout.cy, radius + 80, gold, 0.6);
    oval(ctx, 195, layout.cy, radius, radius, '#023844af', gold, 7);
    oval(ctx, 195, layout.cy, radius + 5, radius + 5, null, ivory, 2);
    current(ctx, 195, layout.cy, radius - 14, age * 4, sea);
    // 蓝莲沿月门下缘绽放，把中间的冲刺路线留给锦鲤和龙头。
    if (gate > 0) {
        ctx.translate(195, layout.cy + radius * 0.78);
        const bloom = clamp(t * 2.05);
        ctx.scale(0.82, 0.82);
        waterlily(ctx, bloom, smooth(bloom * 2.5));
    }
    ctx.restore();
    if (t < 0.19) {
        ctx.save();
        ctx.translate(head.x, -head.y);
        ctx.rotate(t * 11.6 - 2.1);
        drawSpirit(ctx, 0, age, 1);
        ctx.restore();
    }
    ctx.save();
    ctx.globalAlpha *= smooth((t - 0.09) * 12);
    for (let i = 39; i > 0; i--) {
        const p = points[i],
            q = points[i - 1];
        const seg = [p.x, -p.y, q.x, -q.y];
        line(ctx, seg, '#47ffd985', 51 - i * 0.9);
        line(ctx, seg, ivory, 4);
    }
    halo(ctx, head.x, -head.y, 97, sea, 0.9);
    if (awakened) {
        ctx.save();
        // 第二道龙从对面掠过月门，最终汇合在同一个玩家爆点。
        const mirror = points.map((p) => ({
            x:
                390 -
                p.x +
                2 * (x - 195) * smooth((t - 0.37) / 0.16) * (1 - smooth((t - 0.56) / 0.23)),
            y: p.y,
            z: p.z
        }));
        halo(ctx, mirror[0].x, -mirror[0].y, 82, gold, 0.82);
        if (!produce.drawDragon(ctx, mirror, age, flash, true)) riverDragon(ctx, mirror, true);
        ctx.restore();
    }
    if (!produce.drawDragon(ctx, points, age, flash + 0.47 * (1 - flash)))
        riverDragon(ctx, points, false);
    ctx.restore();
    if (t > 0.34) halo(ctx, x, y, 22 + flash * 78, gold, 0.8);
}

function burst(ctx, frame) {
    const { form, x, y, color, t, tier, flash } = frame;
    if (t < 0.52) return;
    const elapsed = (t - 0.52) / 0.48;
    const r = 10 + elapsed * 360;
    oval(ctx, x, y, r, r, null, color + '80', 20 * (1 - elapsed));
    oval(ctx, x, y, r + 5, r + 5, null, ivory, 2);
    halo(ctx, x, y, 58 + 130 * flash, color, flash);
    for (let i = 0; i < 62 + tier * 29; i++) {
        const dir = i * 2.399;
        const q = clamp(elapsed * (1 + 0.34 * Math.sin(i * 12)));
        const speed = 86 + 196 * Math.abs(Math.cos(i * 4.72));
        const u = speed * q * (1.55 - q * 0.55);
        const px = x + Math.cos(dir) * u;
        const py = y + Math.sin(dir) * u + 84 * q * q;
        const size = (1 - q) * 6;
        if (form === 4 || form === 0 || form === 1) {
            oval(
                ctx,
                px,
                py,
                size * 1.6,
                size * 0.78,
                i % 2 ? color : ivory,
                ivory,
                0.7,
                dir + q * 6
            );
        } else {
            line(
                ctx,
                [px, py, px + Math.cos(dir) * size * 4, py + Math.sin(dir) * size * 4],
                i % 2 ? color : ivory,
                size * 0.65
            );
        }
    }
}

export function jadeScene(ctx, frame, layout, poses, art, produce) {
    const { x, y, age, color, form, fade, power, skill } = frame;
    if (!fade) return;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.globalAlpha = fade;
    const r = layout.ry;
    const wash = ctx.createRadialGradient(x, y, 13, x, y, 315);
    wash.addColorStop(0, '#02152a80');
    wash.addColorStop(1, '#051c3b3a');
    oval(ctx, 195, layout.cy, r, r, wash, color, 2);
    current(ctx, 195, layout.cy, r - 8, age * 4, color);
    current(ctx, 195, layout.cy, r - 8, age * 4 + Math.PI, color);

    for (const id of power.targets) {
        const p = poses.get(id);
        if (!p) continue;
        const radius = 27 + 6 * Math.cos(age * 9 + id);
        oval(ctx, p.x, p.y, radius, radius, null, color, 2);
        glint(ctx, p.x + radius, p.y, 4, 8, ivory);
    }

    if (form <= 2) landscape(ctx, frame, art);
    if (form === 1 || (form === 0 && skill.kinds.includes(0))) flight(ctx, frame, layout);
    if (form === 2 || form === 3) drawElements(ctx, frame, layout, poses, art.produce);
    if (form === 4) bloom(ctx, frame, poses, art.produce, layout);
    if (form === 5) ascend(ctx, frame, layout, produce);
    burst(ctx, frame);
    ctx.restore();
}
