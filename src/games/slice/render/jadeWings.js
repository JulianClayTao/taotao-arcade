import { glint } from './motifBurst.js';
import { line, oval, finish, gradient } from '../../../utils/canvas.js';

const pearl = '#fffde0';
const amber = '#ffe27a';
const ink = '#16234a';
const sides = [-1, 1];

// 以羽根和羽尖之间的法向量定义叶片，可以独立控制羽骨弯曲和羽片的宽度。
function plume(ctx, x, y, tx, ty, width, curl, fill, edge) {
    const dx = tx - x;
    const dy = ty - y;
    const length = Math.max(1, Math.hypot(dx, dy));
    const u = -dy / length;
    const v = dx / length;
    const a = curl + width;
    const b = curl - width;
    const mx = x + dx * 0.7;
    const my = y + dy * 0.7;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.bezierCurveTo(x + u * a, y + v * a, mx + u * a, my + v * a, tx, ty);
    ctx.bezierCurveTo(mx + u * b, my + v * b, x + u * b, y + v * b, x, y);
    finish(ctx, fill, edge, 0.87);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(mx + u * curl * 1.5, my + v * curl * 1.5, tx - dx * 0.12, ty - dy * 0.12);
    finish(ctx, null, '#fffaca99', 0.77);
}

function fins(ctx, beat, power) {
    const spread = Math.sin(beat * 0.5) * 0.18 + power * 0.22;
    const silk = gradient(ctx, 0, 33, '#c73112', '#fffbd9a6');
    silk.addColorStop(0.48, '#ffae62ed');
    for (const side of sides) {
        ctx.save();
        ctx.scale(1, side);
        ctx.translate(16, 12);
        ctx.rotate(-spread);
        plume(ctx, 0, 0, -17, 20, 9, -4, silk, amber);
        plume(ctx, 1, 0, -9, 22, 6, -4, silk, pearl);
        ctx.restore();
    }
}

function caudal(ctx, beat, power, root, sway) {
    ctx.save();
    ctx.translate(-26, root);
    ctx.rotate((sway - root) * -0.049);
    const fin = ctx.createLinearGradient(0, 0, -40, 0);
    fin.addColorStop(0, '#c42513');
    fin.addColorStop(0.41, '#ff6029f5');
    fin.addColorStop(0.75, '#ffbd77da');
    fin.addColorStop(1, '#ffffdf92');
    // 尾鳍要比尾柄慢半拍，回摆时双叶会先合拢再展开。
    const tip = Math.sin(beat - 3.7) * 8;
    const spread = 15 + 4 * power + Math.cos(beat * 2) * 3;
    for (const side of sides) {
        ctx.save();
        ctx.scale(1, side);
        const y = tip * side + spread;
        ctx.beginPath();
        ctx.moveTo(4, -2);
        ctx.bezierCurveTo(-10, -7, -13, y + 7, -40, y);
        ctx.bezierCurveTo(-29, y - 9, -33, -3, -8, -2);
        ctx.lineTo(4, -2);
        finish(ctx, fin, amber, 1.25);
        for (let i = 1; i <= 4; i++) {
            const t = i * 0.19;
            ctx.beginPath();
            ctx.moveTo(-1, 1);
            ctx.bezierCurveTo(-13, -1, -13, y * t, -25 - 11 * t, y - 11 + 12 * t);
            finish(ctx, null, '#fff4b988', 0.77);
        }
        ctx.restore();
    }
    ctx.restore();
}

function koi(ctx, time, power) {
    const beat = time * 13;
    const root = Math.sin(beat - 1.3) * (6 + 4 * power);
    const sway = Math.sin(beat - 2.3) * (12 + 2 * power);
    const bend = Math.sin(beat) * 5;
    ctx.translate(-3, 0);
    caudal(ctx, beat, power, root, sway);
    fins(ctx, beat, power);
    const scale = gradient(ctx, -19, 19, '#bf885e', '#9c5144');
    scale.addColorStop(0.33, '#fff7da');
    scale.addColorStop(0.65, '#fbf6da');
    const patch = gradient(ctx, -18, 18, '#ad171d', '#af0d12');
    patch.addColorStop(0.34, '#ff8041');
    patch.addColorStop(0.6, '#fa3721');

    ctx.beginPath();
    ctx.moveTo(52, 0);
    ctx.bezierCurveTo(51, -15, 24, -22, 8, bend - 17);
    ctx.bezierCurveTo(-5, bend - 15, -18, root - 5, -29, root - 4.5);
    ctx.quadraticCurveTo(-24, root, -29, root + 4.5);
    ctx.bezierCurveTo(-19, root + 3, -5, bend + 16, 8, bend + 17);
    ctx.bezierCurveTo(24, 22, 51, 14, 52, 0);
    finish(ctx, scale, amber, 1.8);
    ctx.save();
    ctx.clip();
    oval(ctx, 13, bend - 8, 13, 14, patch);
    oval(ctx, 3, bend + 6, 10, 9, patch);
    oval(ctx, -17, root - 2, 8, 9, patch);
    // 同一行鱼鳞合成一条描边，随着躯干摆动平移。
    ctx.beginPath();
    for (let i = 0; i < 9; i++) {
        const x = 23 - i * 5;
        const offset = x < 0 ? root : bend;
        for (let j = -3; j <= 3; j++) {
            const y = offset + j * 6 + (i % 2) * 3;
            ctx.moveTo(x, y - 3);
            ctx.quadraticCurveTo(x - 6, y, x, y + 3);
        }
    }
    finish(ctx, null, '#ffde9299', 0.9);
    ctx.restore();
    plume(ctx, 14, bend, -23, root, 3.9, -bend, '#ffba61b3', pearl);
    oval(ctx, 36, -1.7, 8.5, 8.3, patch, amber, 1);
    oval(ctx, 32, -6, 4.2, 1.5, '#fff4da99', null, 0, -0.49);
    for (const side of sides) {
        ctx.save();
        ctx.scale(1, side);
        ctx.beginPath();
        ctx.moveTo(48, 5);
        ctx.bezierCurveTo(55, 12, 48, 23, 35 + bend, 21);
        finish(ctx, null, '#bc3915', 2.1);
        finish(ctx, null, amber, 1.2);
        oval(ctx, 41, 9.4, 4, 3, ink, amber, 1.35, -0.4);
        oval(ctx, 42, 9, 1.1, 0.9, pearl);
        ctx.restore();
    }
    glint(ctx, 11 + 11 * Math.sin(beat * 0.37), bend - 8, 4, 7, pearl);
}

// 肩、肘、腕依序拍动，放平时翼尖比腕关节稍晚换向。
function wing(ctx, side, phase, power) {
    const lift = Math.cos(phase);
    const fold = Math.sin(phase - 0.95);
    const reach = 0.66 + 0.34 * fold;
    const wrist = 21 + 10 * Math.sin(phase - 0.42);
    const wristY = 32 + 7 * Math.sin(phase);
    const sweep = 14 * Math.sin(phase - 1.28);
    const span = 99 + 8 * power;
    ctx.save();
    ctx.scale(1, side * (1 + 0.08 * side * lift));
    const tipY = wristY + (span - wristY) * reach;
    const primary = gradient(ctx, 16, tipY, '#203966', '#8bfaff');
    primary.addColorStop(0.54, '#101a43');
    primary.addColorStop(0.84, '#254889');
    const cover = gradient(ctx, 8, tipY * 0.82, '#222d57', '#abf1fb');
    cover.addColorStop(0.48, '#3c77ae');
    const mantle = gradient(ctx, 0, wristY + 20, '#111834', '#467fd4');
    mantle.addColorStop(0.6, '#306bb5');

    // 由短到长的初级飞羽向后掠，翼尖收拢成镰刀形。
    for (let i = 0; i < 5; i++) {
        const t = i / 5;
        const y = wristY * t;
        plume(ctx, 5 + wrist * t, 6 + y, -28 + t * 4, 12 + y, 8, -3, primary, '#97cced');
    }
    for (let i = 0; i < 7; i++) {
        const t = i / 6;
        const tx = -27 + 13 * Math.sin(Math.PI * t) + t * (sweep - 18);
        const ty = wristY + (tipY - wristY) * (0.12 + 0.88 * t);
        plume(ctx, wrist - 8, wristY - 16, tx, ty, 11 - 6 * t, -4 - 6 * t, primary, '#98dbff');
    }
    for (let i = 0; i < 6; i++) {
        const t = i / 5;
        const x = -21 + 15 * Math.sin(t * 2.27);
        const y = wristY + (tipY - wristY) * (-0.03 + 0.66 * t);
        plume(ctx, wrist - 4, wristY - 17, x, y, 8, -8, cover, '#d9f7ff');
    }
    ctx.beginPath();
    ctx.moveTo(10, 0);
    ctx.bezierCurveTo(11, 14, wrist + 12, wristY - 4, wrist - 4, wristY + 15);
    ctx.bezierCurveTo(wrist - 8, wristY, -18, 26, -18, 0);
    finish(ctx, mantle, amber, 1.55);
    for (let i = 0; i < 4; i++) {
        const t = i / 3;
        plume(ctx, 8, 8, wrist * t - 20 + t * 8, 16 + t * (wristY - 11), 5, -2, mantle, '#b9dcff');
    }
    glint(ctx, wrist, wristY, 4 + power, 6 + 4 * power, pearl);
    ctx.restore();
}

function swallow(ctx, time, power) {
    const phase = time * 17;
    const bend = 8 * Math.cos(phase * 0.56);
    const spread = 24 + 6 * power + 5 * Math.sin(phase - 1.57);
    const body = gradient(ctx, -15, 13, ink, '#060f33');
    body.addColorStop(0.33, '#387cd5');
    body.addColorStop(0.74, '#161c53');
    for (const side of sides) {
        const y = side * spread + bend;
        plume(ctx, -12, 0, -80, y, 9, side * -6, body, amber);
        plume(ctx, -13, 0, -56, y * 0.46, 6, side * -3, body, '#c5fcff');
        plume(ctx, -13, 0, -45, y * 0.4, 3, side * -3, pearl, '#ffe185');
        wing(ctx, side, phase, power);
    }
    oval(ctx, 0, 0, 32, 14, pearl, amber, 1);
    oval(ctx, -4, -1.4, 29, 12.5, body);
    for (const side of sides) {
        plume(ctx, 9, 3 * side, -31, 4 * side, 7, -4 * side, body, '#9beaff');
    }
    ctx.save();
    ctx.translate(23, -1);
    ctx.rotate(bend * 0.021);
    ctx.beginPath();
    ctx.moveTo(5, -6);
    ctx.lineTo(24, 0);
    ctx.lineTo(5, 5);
    finish(ctx, ink, amber, 1.2);
    oval(ctx, -4, 0, 14, 12, pearl);
    oval(ctx, 0, 0, 14, 11.5, body, '#c7efff', 1.25);
    oval(ctx, 8, 0, 5.3, 8.4, '#fb4016', '#ffb934', 1);
    for (const side of sides) {
        oval(ctx, 6, 6.8 * side, 4.2, 2.4, ink, amber, 0.85, side * -0.42);
        oval(ctx, 7, 6.7 * side, 1.3, 1.15, pearl);
    }
    ctx.restore();
}

function petal(ctx, length, width, paint) {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(
        length * 0.29,
        -width * 0.7,
        length * 0.78,
        -width * 1.4,
        length * 0.97,
        -width * 0.4
    );
    ctx.quadraticCurveTo(length * 1.04, -width * 0.12, length * 0.94, 0);
    ctx.bezierCurveTo(length * 1.08, width * 0.56, length * 0.72, width * 1.41, 0, 0);
    finish(ctx, paint, amber, Math.min(1.35, length * 0.045));
}

function blossom(ctx, radius, open, phase, double) {
    const size = radius * (0.21 + 0.79 * open);
    const outer = ctx.createLinearGradient(0, 0, size, 0);
    outer.addColorStop(0, '#950744');
    outer.addColorStop(0.48, '#e32162');
    outer.addColorStop(0.88, '#ffadc5');
    outer.addColorStop(1, pearl);
    const layers = double ? 2 : 1;
    for (let layer = 0; layer < layers; layer++) {
        ctx.save();
        if (layer) {
            const scale = 0.42 + 0.28 * open;
            ctx.scale(scale, scale);
            ctx.rotate(Math.PI / 5);
        }
        // 花瓣从侧立到展开，每瓣错开少许，内层慢半拍。
        for (let i = 0; i < 5; i++) {
            ctx.rotate(Math.PI * 0.4);
            const breath = Math.sin(phase + i * 1.25);
            const length = size * (1 - 0.04 * breath);
            const width = length * (0.43 + 0.26 * open + 0.06 * breath);
            petal(ctx, length, width, outer);
            if (!double) continue;
            for (const side of sides) {
                ctx.beginPath();
                ctx.moveTo(0.14 * length, 0);
                ctx.quadraticCurveTo(
                    0.42 * length,
                    side * 0.34 * width,
                    0.73 * length,
                    side * 0.32 * width
                );
                finish(ctx, null, '#ffccd37d', 1);
            }
            if (layer) glint(ctx, length * 0.88, -width * 0.23, 3, 5 + 2 * breath, pearl);
        }
        ctx.restore();
    }
    const count = double ? 17 : 7;
    ctx.save();
    ctx.rotate(phase * 0.16);
    for (let i = 0; i < count; i++) {
        ctx.rotate((Math.PI * 2) / count);
        const x = size * (0.29 + Math.sin(i * 2.6 + phase) * 0.09);
        line(ctx, [0, 0, x, 0], '#ffe678', double ? 1.25 : 0.75);
        oval(ctx, x, 0, double ? 2 : 1, double ? 1.55 : 1, pearl, '#fda733', 0.74);
    }
    ctx.restore();
    oval(ctx, 0, 0, size * 0.12, size * 0.12, amber, pearl, 1);
    if (double) glint(ctx, 0, 0, size * 0.2, size * 0.33, pearl);
}

// 细枝上每隔几节会开出一朵小花，不再嵌套生成枝条、花簇和花雨。
export function drawBud(ctx, time, power) {
    blossom(ctx, 67, power, time * 5, false);
}

function plum(ctx, time, power) {
    const phase = time * 5;
    ctx.rotate(-0.75 + 0.14 * Math.sin(phase * 0.5));
    for (let i = 0; i < 5; i++) {
        ctx.rotate(Math.PI * 0.4);
        ctx.save();
        const rise = Math.max(0, Math.min(1, power * 1.24 - i * 0.06));
        const reach = 12 + (i % 2 ? 68 : 78) * rise;
        const bend = 8 * Math.cos(phase + i);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(reach * 0.49, 20, reach, bend);
        finish(ctx, null, '#50213a', 4);
        finish(ctx, null, '#f3bf71', 1.35);
        plume(ctx, reach - 8, bend, reach - 14, bend - 29, 7, -4, '#0d8e79', amber);
        plume(ctx, reach - 15, bend, reach + 7, bend + 23, 6, 4, '#044056', amber);
        ctx.translate(reach, bend);
        ctx.rotate(i + phase * 0.11);
        blossom(ctx, 18 + 4 * (i % 2), rise, phase + i, false);
        ctx.restore();
    }
    blossom(ctx, 66, power, phase, true);
    for (let i = 0; i < 11; i++) {
        ctx.rotate(2.4);
        const age = (time * 0.84 + 0.618 * i) % 1;
        ctx.save();
        ctx.translate(36 * power + 86 * age, 12 * Math.sin(phase + i));
        ctx.rotate(phase + i);
        ctx.globalAlpha *= Math.sin(age * Math.PI) * power;
        petal(ctx, 15, 9, i % 2 ? '#ff95b8' : '#ffdbe0');
        ctx.restore();
    }
}

export function drawSpirit(ctx, form, time, power) {
    ctx.save();
    // 光晕由场景统一绘制，细小的鳞片和花蕊不重复投影。
    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (form === 0) koi(ctx, time, power);
    if (form === 1) swallow(ctx, time, power);
    if (form === 4) plum(ctx, time, power);
    ctx.restore();
}
