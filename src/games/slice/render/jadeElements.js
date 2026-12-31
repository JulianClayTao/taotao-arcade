import { center } from './layout.js';
import { tau, smooth } from './jadeCast.js';
import { drawProduce } from './fruitBook.js';
import { glint } from './motifBurst.js';
import { line, oval, finish, gradient } from '../../../utils/canvas.js';

const white = '#f8ffff';
const gold = '#ffdf8b';
const ice = '#86eeff';

function halo(ctx, x, y, radius, tint) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, radius);
    g.addColorStop(0, white);
    g.addColorStop(0.25, tint + 'cc');
    g.addColorStop(1, tint + '00');
    ctx.fillStyle = g;
    ctx.fillRect(x - radius, y - radius, 2 * radius, 2 * radius);
}

function moon(ctx, frame, layout, produce) {
    const { x, y, t, age, flash } = frame;
    const plunge = smooth((t - 0.33) / 0.19);
    const px = x + (center - x) * 0.47 * (1 - plunge);
    const py = y + (layout.cy - 75 - y) * 0.46 * (1 - plunge);
    const size = (0.4 + 0.6 * smooth(t * 4.3) + flash * 0.2) * (1 - 0.67 * smooth((t - 0.54) * 5));
    ctx.save();
    ctx.translate(px, py);
    const tilt = t * 1.33 - 1.23 + plunge * 0.47;
    ctx.rotate(tilt);
    ctx.scale(size, size);
    ctx.globalAlpha *= 1 - smooth((t - 0.53) / 0.22);
    halo(ctx, 0, 0, 94, '#46eaff');
    oval(ctx, 0, 0, 55, 55, '#29316e7d', '#9cfff8', 1.1);
    ctx.beginPath();
    ctx.arc(0, 0, 51, -1.15, 1.15, true);
    ctx.bezierCurveTo(-26, 36, -26, -36, 51 * Math.cos(1.15), -51 * Math.sin(1.15));
    const frost = gradient(ctx, -51, 51, '#cbfaff', '#e6ffed');
    frost.addColorStop(0.34, '#fffde4');
    frost.addColorStop(0.71, '#7addff');
    ctx.save();
    ctx.shadowColor = '#49dbff';
    ctx.shadowBlur = 11;
    finish(ctx, frost, white, 3.5);
    ctx.restore();
    ctx.save();
    ctx.clip();
    for (let i = 0; i < 12; i++) {
        const a = Math.PI / 2 + i * 0.29;
        const u = Math.cos(a);
        const v = Math.sin(a);
        ctx.beginPath();
        ctx.moveTo(31 * u, 31 * v);
        ctx.lineTo(49 * Math.cos(a - 0.33), 49 * Math.sin(a - 0.33));
        ctx.lineTo(51 * u, 51 * v);
        finish(ctx, i % 2 ? '#3298dc58' : '#ffffffaa', white, 0.65);
    }
    ctx.restore();
    ctx.beginPath();
    ctx.arc(0, 0, 48, 1.44, 4.84);
    finish(ctx, null, gold, 1.75);
    // 月轮朝向随爆点旋转，玉兔只随跃起姿势转动，落脚后让位给冰花。
    if (frame.skill.kinds.includes(7) && t < 0.59) {
        const u = smooth((t - 0.07) / 0.29);
        const lift = 4 * u * (1 - u);
        ctx.save();
        ctx.globalAlpha *= smooth(t * 8) * (1 - smooth((t - 0.48) * 9.1));
        ctx.translate(16 + (1 - u) * 86, 8 - 35 * lift);
        ctx.rotate(Math.sin(u * tau) * 0.27 - tilt);
        ctx.shadowColor = '#463565';
        ctx.shadowBlur = 5;
        drawProduce(ctx, produce, 7, 0, 0, 40 + 12 * u);
        ctx.restore();
    }
    ctx.rotate(-age * 2);
    oval(ctx, 0, 0, 75, 25, null, ice, 1.4, -0.38);
    for (let i = 0; i < 12; i++) {
        ctx.rotate(tau / 12);
        const w = 2.4 + 1.58 * Math.cos(i * 2 + age * 13);
        glint(ctx, 59, 0, w * 0.76, w * 1.8, white);
    }
    ctx.restore();
}

// 六棱冰花从中心向外长出，近端小枝先分叉。
function crystal(ctx, x, y, radius, stage, angle) {
    if (stage <= 0) return;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    const end = radius * stage;
    if (radius > 30) {
        const shard = gradient(ctx, -end * 0.21, end * 0.21, '#87ebff55', '#083d97a1');
        shard.addColorStop(0.5, '#c4fdffeb');
        for (let i = 0; i < 6; i++) {
            ctx.rotate(tau / 6);
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.lineTo(end * 0.35, -end * 0.2);
            ctx.lineTo(end * 1.1, 0);
            ctx.lineTo(end * 0.35, end * 0.2);
            ctx.closePath();
            finish(ctx, shard, ice, 1.4);
            glint(ctx, end, 0, 5, 9, white);
        }
    }
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
        ctx.rotate(tau / 6);
        ctx.moveTo(0, 0);
        ctx.lineTo(end, 0);
        for (let j = 0; j < 3; j++) {
            const d = radius * (0.29 + j * 0.22);
            if (end <= d) break;
            const arm = Math.min(end - d, radius * (0.27 - j * 0.043));
            ctx.moveTo(d + arm, -arm * 0.84);
            ctx.lineTo(d, 0);
            ctx.lineTo(d + arm, arm * 0.84);
        }
    }
    finish(ctx, null, '#085da499', Math.max(3, radius * 0.171));
    finish(ctx, null, '#43dffc', Math.max(1.8, radius * 0.091));
    finish(ctx, null, white, Math.max(0.86, radius * 0.04));
    oval(ctx, 0, 0, stage * radius * 0.14, stage * radius * 0.14, ice, white, 1.25);
    ctx.restore();
}

function frostPath(ctx, frame, pos, progress) {
    const dx = pos.x - frame.x;
    const dy = pos.y - frame.y;
    const dist = Math.max(1, Math.hypot(dx, dy));
    ctx.save();
    ctx.translate(frame.x, frame.y);
    ctx.rotate(Math.atan2(dy, dx));
    const n = Math.ceil(dist / 20);
    const bend = Math.min(32, dist * 0.19);
    const drift = (u) => Math.sin(u * tau) * bend;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    for (let i = 1; i <= n * 2; i++) {
        const u = Math.min(i / (n * 2), progress);
        ctx.lineTo(u * dist, drift(u));
        if (u >= progress) break;
    }
    finish(ctx, null, '#048bdf5c', 13);
    finish(ctx, null, ice, 4);
    finish(ctx, null, white, 1.7);
    for (let i = 1; i < n; i++) {
        const u = i / n;
        if (u > progress) break;
        const dir = i % 2 ? -1 : 1;
        const radius = 5 + 10 * Math.sin(i * 1.3) ** 2;
        crystal(ctx, u * dist, drift(u) + dir * 6, radius, smooth((progress - u) * 10), i * 0.39);
    }
    halo(ctx, progress * dist, drift(progress), 24, ice);
    ctx.restore();
}

function frost(ctx, frame, layout, poses, produce) {
    const { x, y, t, age, power } = frame;
    moon(ctx, frame, layout, produce);
    if (t < 0.52) return;
    const spread = smooth((t - 0.52) / 0.29);
    crystal(ctx, x, y, 71, spread, age * 0.38);
    if (power.seconds) {
        const timerY = (layout.cy - layout.ry + 46) * 0.5;
        frostPath(ctx, frame, { x: center, y: timerY + 14 }, spread);
        for (const side of [-1, 1]) {
            crystal(ctx, center + side * 51, timerY, 21, smooth((t - 0.7) * 9), side * 0.5);
        }
    } else {
        // 教学关没有倒计时，冰晶直接沿爆点伸到需要破封的物件。
        for (const id of power.targets) {
            const target = poses.get(id);
            if (!target) continue;
            frostPath(ctx, frame, target, spread);
            crystal(ctx, target.x, target.y, 25, smooth((t - 0.68) * 8), id);
        }
    }
}

function leaves(ctx, phase, surge, light) {
    ctx.save();
    ctx.rotate(0.14 * Math.sin(phase * 6) - 0.22 * light);
    ctx.scale(surge, surge);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(18, -12, 53, -5);
    finish(ctx, null, '#10543e', 3);
    finish(ctx, null, gold, 1);
    for (let i = 0; i < 6; i++) {
        ctx.save();
        ctx.translate(9 + i * 8, -4 - Math.cos(i - 3) * 2);
        const rise = i % 2 === 0;
        const flutter = 0.16 * Math.sin(phase * 12 - i * 0.42);
        ctx.rotate((rise ? -1.04 : 1.11) - i * 0.05 + flutter);
        const len = 28 + Math.cos(i * 2.4) * 9;
        const blade = gradient(ctx, -8, 4, light > 0.6 ? '#fffde9' : '#aaff8e', '#006b65');
        blade.addColorStop(0.67, '#00be76');
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.bezierCurveTo(6, -11, len - 6, -4, len, 3);
        ctx.quadraticCurveTo(len * 0.4, 5, 0, 0);
        finish(ctx, blade, '#ceffe2', 0.87);
        ctx.beginPath();
        ctx.moveTo(2, 0);
        ctx.quadraticCurveTo(len * 0.55, -4, len, 3);
        finish(ctx, null, '#f6ffb4', 0.8);
        ctx.restore();
    }
    ctx.restore();
}

// 竹节的世界坐标同时用于描画雷路，两者在竹秆倾斜时仍保持重合。
function bamboo(ctx, frame, angle, length, count, side) {
    const { x, y, age, t, flash } = frame;
    const growth = smooth((t - Math.abs(side) * 0.075) / 0.334);
    const segment = length / count;
    const width = side === 0 ? 9 : 5.6;
    const nodes = [{ x, y }];
    const sway = angle + 0.046 * Math.sin(age * 10 + side) - flash * side * 0.13;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(sway);
    const stalk = ctx.createLinearGradient(-width, 0, width, 0);
    stalk.addColorStop(0, '#063d43');
    stalk.addColorStop(0.29, '#41eb83');
    stalk.addColorStop(0.4, '#daffbf');
    stalk.addColorStop(0.58, '#22d892');
    stalk.addColorStop(1, '#00605a');
    for (let i = 0; i < count; i++) {
        const progress = Math.min(1, growth * count - i);
        if (progress <= 0) break;
        const h = segment * progress;
        const w = width * (1 - 0.09 * i);
        ctx.beginPath();
        ctx.moveTo(-w, 0);
        ctx.quadraticCurveTo(-w * 0.72, -h / 2, -w, -h);
        ctx.lineTo(w, -h);
        ctx.quadraticCurveTo(w * 0.72, -h / 2, w, 0);
        finish(ctx, stalk, '#c6ffa4', 0.8);
        ctx.translate(0, -h);
        oval(ctx, 0, 0, w + 1.5, 2.9, flash > 0.4 ? white : '#057d6c', gold, 1.4);
        const dist = i * segment + h;
        nodes.push({ x: x + Math.sin(sway) * dist, y: y - Math.cos(sway) * dist });
        if (i === 0) continue;
        ctx.save();
        ctx.scale(i % 2 ? 1 : -1, 1);
        if (side) ctx.scale(0.68, 0.72);
        leaves(ctx, age + i * 0.38, smooth(progress), flash);
        ctx.restore();
    }
    ctx.restore();
    return nodes;
}

function bolt(ctx, start, end, age, progress, strong) {
    if (progress <= 0) return;
    const dx = end.x - start.x;
    const dy = end.y - start.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 1) return;
    const teeth = Math.max(4, Math.ceil(dist / 8));
    const chaos = Math.min(18, dist * 0.15);
    ctx.save();
    ctx.translate(start.x, start.y);
    ctx.rotate(Math.atan2(dy, dx));
    const forks = [];
    ctx.beginPath();
    ctx.moveTo(0, 0);
    for (let i = 1; i <= teeth; i++) {
        const u = Math.min(i / teeth, progress);
        const x = dist * u;
        const y =
            Math.sin(u * Math.PI) *
            chaos *
            (Math.cos(i * i * 1.73 + age * 19) * 0.71 + Math.sin(i * 0.84 - age * 12));
        ctx.lineTo(x, y);
        if (i % 4 === 2 && u < progress * 0.86) {
            const d = (i % 8 === 2 ? 1 : -1) * chaos;
            forks.push([x, y, x + 5, y + d, x + 12, y + d * 0.83, x + 25, y + d * 2.3]);
        }
        if (u >= progress) break;
    }
    const weight = strong ? 1 : 0.64;
    finish(ctx, null, '#660aff5c', 15 * weight);
    finish(ctx, null, '#a256ff', 6.6 * weight);
    finish(ctx, null, '#e0d2ff', 3.8 * weight);
    finish(ctx, null, white, 1.58 * weight);
    for (const branch of forks) {
        line(ctx, branch, '#9151ff', 4.1 * weight);
        finish(ctx, null, '#f2ebff', 1.2 * weight);
    }
    ctx.restore();
}

function thunder(ctx, frame, layout, poses, produce) {
    const { x, y, age, t, flash, power } = frame;
    const lean = (center - x) / 360;
    const secret = frame.skill.secret;
    const moonPoint = {
        x: center + (x < center ? 78 : -78),
        y: Math.max(139, layout.cy - layout.ry + 46)
    };
    if (secret) {
        const rise = smooth(t * 4);
        halo(ctx, moonPoint.x, moonPoint.y, 72 * rise + 1, '#93bbff');
        drawProduce(ctx, produce, 5, moonPoint.x, moonPoint.y, 80 * rise + 1);
        for (const side of [-1, 1]) {
            drawProduce(
                ctx,
                produce,
                10,
                moonPoint.x + side * (64 - rise * 41 + 17 * Math.sin(t * 9)),
                moonPoint.y + 16,
                61 * rise + 1
            );
        }
    }
    const length = Math.min(174, Math.max(97, y - 61));
    ctx.save();
    ctx.globalAlpha *= 1 - smooth((t - 0.59) * 4.6);
    for (const side of [-1, 1]) {
        bamboo(ctx, frame, lean + side * 0.52, length * 0.76, 3, side);
    }
    const nodes = bamboo(ctx, frame, lean, length, 4, 0);
    ctx.restore();
    if (nodes.length < 2 || t < 0.28) return;

    const tip = nodes[nodes.length - 1];
    const cloud = secret
        ? moonPoint
        : {
              x: center + (x < center ? 98 : -98),
              y: Math.max(106, layout.cy - layout.ry + 11)
          };
    for (const [i, point] of nodes.entries()) {
        const snap = 1 - smooth(Math.abs(t - 0.29 - (nodes.length - i - 1) * 0.057) * 16);
        if (!snap) continue;
        halo(ctx, point.x, point.y, 25 * snap, gold);
        glint(ctx, point.x, point.y, 15 * snap, 6 * snap, white);
    }
    const charge = smooth((t - 0.28) * 7);
    const strike = smooth((t - 0.418) / 0.102);
    ctx.save();
    ctx.globalAlpha *= 1 - smooth((t - 0.545) * 6);
    halo(ctx, cloud.x, cloud.y, 1 + 42 * charge, '#915bff');
    halo(ctx, tip.x, tip.y, 8 + 29 * charge, '#af85ff');
    glint(ctx, tip.x, tip.y, 12 * charge, 26 * charge, white);
    bolt(ctx, cloud, tip, age, Math.min(1, strike * 2), true);
    for (let i = nodes.length - 1; i > 0; i--) {
        const local = (strike * 2 - 1) * (nodes.length - 1) - (nodes.length - i - 1);
        bolt(ctx, nodes[i], nodes[i - 1], age, Math.min(1, local), true);
    }
    ctx.restore();
    if (t < 0.52) return;

    halo(ctx, x, y, 28 + 46 * flash, '#9d61ff');
    let previous = frame;
    for (const [index, id] of power.targets.entries()) {
        const target = poses.get(id);
        if (!target) continue;
        const step = (t - 0.52) * 16 - index * 0.66;
        if (step <= 0) break;
        ctx.save();
        ctx.globalAlpha *= 1 - 0.84 * smooth((step - 1.3) * 0.49);
        bolt(ctx, previous, target, age, smooth(step), false);
        if (secret && t > 0.68) {
            const fork = smooth((t - 0.68) * 14);
            bolt(
                ctx,
                moonPoint,
                target,
                age + index * 0.11,
                fork,
                index === power.targets.length - 1
            );
        }
        const z = smooth(step);
        halo(ctx, target.x, target.y, 1 + 31 * z, '#ae8bff');
        glint(ctx, target.x, target.y, 15 * z, 26 * z, white);
        ctx.restore();
        previous = target;
    }
}

export function drawElements(ctx, frame, layout, poses, produce) {
    ctx.save();
    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (frame.form === 2) frost(ctx, frame, layout, poses, produce);
    if (frame.form === 3) thunder(ctx, frame, layout, poses, produce);
    ctx.restore();
}
