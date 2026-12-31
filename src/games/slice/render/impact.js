import { center, trayPoint } from './layout.js';
import { glint } from './motifBurst.js';
import { capacity } from '../utils/board.js';
import { yearThemes } from '../utils/newYear.js';
import { box, line, oval, label } from '../../../utils/canvas.js';
import { themeStyles } from '../config/themeStyles.js';

const lastSlot = trayPoint(capacity - 1).x;
const interval = 1.34;
const shockTime = 0.55;
const rescueTime = 1.2;
const landingTime = 0.29;

function edgeLight(ctx, layout, color, strength) {
    const { x, y, width, height } = layout.surface;
    ctx.save();
    ctx.globalAlpha = strength;
    const shade = ctx.createLinearGradient(x, 0, x + width, 0);
    shade.addColorStop(0, color);
    shade.addColorStop(0.14, '#00000000');
    shade.addColorStop(0.86, '#00000000');
    shade.addColorStop(1, color);
    ctx.fillStyle = shade;
    ctx.fillRect(x, y, width, height);
    ctx.restore();
}

// 两次脉冲与同一段双心跳对齐。只提示空位，不指向任何物件。
function pulse(ctx, layout, age) {
    const phase = age % interval;
    const beat = Math.max(0, 1 - Math.abs(phase - 0.04) * 7, 0.8 - Math.abs(phase - 0.22) * 6);
    const breath = 0.5 - 0.5 * Math.cos((phase * 2 * Math.PI) / interval);
    const h = layout.lantern ? 21 : 25;
    edgeLight(ctx, layout, '#ff3b14', 0.08 + beat * 0.19);
    ctx.save();
    ctx.translate(lastSlot, layout.trayY);
    ctx.shadowBlur = 6 + beat * 8;
    ctx.shadowColor = '#ff3207';
    box(ctx, -20, -h, 40, 2 * h, 11, '#fe341a31', '#ff4518', 2 + beat * 2);
    ctx.globalAlpha = 0.48 + 0.52 * Math.max(beat, breath);
    box(ctx, -18, 2 - h, 36, 2 * h - 4, 9, null, '#fff2b5', 1.5);
    label(ctx, '!', 0, 2, 23 + 5 * beat, '#fff4d8', 900);
    ctx.restore();
}

// 在撞紧的两侧留出两道亮边。此时三件仍然可见，等到释放才出现放射线。
function compression(ctx, point, layout) {
    ctx.save();
    ctx.translate(point.x, point.y);
    ctx.shadowColor = themeStyles[layout.theme].rim;
    ctx.shadowBlur = 9;
    for (const sign of [-1, 1]) {
        line(ctx, [48 * sign, -12, 43 * sign, 0, 48 * sign, 12], '#fffbd7', 3.2);
        line(ctx, [54 * sign, 0, 67 * sign, 0], '#ffda72', 2.5);
    }
    ctx.restore();
}

function shock(ctx, hit, layout) {
    const { x, y, age, power, clutch } = hit;
    const t = Math.min(1, age / shockTime);
    // 前半程扩到六成，外沿逐渐变细。后半程让开记忆圈的中心。
    const wave = t * (1.4 - 0.4 * t);
    const radius = 14 + (75 + power * 17) * wave;
    const rim = clutch ? '#ffb42b' : themeStyles[layout.theme].rim;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, 0.87);
    ctx.globalAlpha = 0.92 * (1 - t * t) ** 2;
    oval(ctx, 0, 0, radius, radius, null, rim, 9 - 7 * t);
    oval(ctx, 0, 0, radius + 4, radius + 4, null, '#fffce6', 2.6);
    if (t < 0.18) oval(ctx, 0, 0, 34, 34, '#fff7bf96');

    // 重击再带出一圈断续的反向光弧，不给整屏加白闪。
    if (power > 1 && t > 0.14) {
        ctx.save();
        ctx.rotate(-t * 1.65);
        ctx.globalAlpha *= Math.min(1, (t - 0.14) * 7);
        ctx.strokeStyle = clutch ? '#fff2a8' : '#fffef6';
        ctx.lineWidth = (power + 1.5) * (1 - t);
        for (let i = 0; i < 6; i++) {
            ctx.rotate(Math.PI / 3);
            ctx.beginPath();
            ctx.arc(0, 0, radius * 0.76, 0, 0.72);
            ctx.stroke();
        }
        ctx.restore();
    }
    ctx.lineCap = 'round';
    for (let i = 0; i < 12 + power * 3; i++) {
        const angle = i * 2.4 + x;
        const dir = Math.cos(angle);
        const pitch = Math.sin(angle);
        const r = radius * (0.88 + (i % 6) * 0.09);
        const tail = r + (9 + 13 * (i % 3)) * (1 - t);
        line(
            ctx,
            [dir * r, pitch * r, dir * tail, pitch * tail],
            i % 2 ? rim : '#fffada',
            (1.5 + (i % 3)) * (1 - t)
        );
    }
    ctx.restore();
}

// 跟随第一件和最后一件的实际触地位置，贴着堆面展开短促的涟漪。
function ripple(ctx, point, layout) {
    const t = point.age / landingTime;
    const radius = 8 + (1 - (1 - t) ** 2) * (16 + 14 * point.force);
    ctx.save();
    ctx.translate(point.x, point.y + 14);
    ctx.globalAlpha = 0.88 * (1 - t);
    oval(ctx, 0, 0, radius, radius * 0.39, null, themeStyles[layout.theme].rim, 3.5);
    oval(ctx, 0, -1, radius, radius * 0.39, null, '#fff7cd', 1.4);
    for (const sign of [-1, 1]) {
        const dx = sign * radius;
        const y = -t * (1 - t) * 45;
        line(ctx, [dx, y, dx + sign * 6, y - 6 * (1 - t)], '#fff6cd', 2.4);
    }
    ctx.restore();
}

// 两道弧光从爆点追到刚腾出的卡槽，沿槽边扫过。字幕贴在槽上沿，避开盘内暗牌。
function rescue(ctx, layout, hit) {
    const { age, x, y } = hit;
    const t = Math.min(1, age / 0.54);
    const bottom = layout.trayY;
    edgeLight(ctx, layout, '#ffce32', 0.48 * (1 - t));
    ctx.save();
    for (const sign of [-1, 1]) {
        for (let i = 0; i < 13; i++) {
            const u = t - i * 0.019;
            if (u < 0) break;
            const arc = Math.sin(u * Math.PI);
            const px = x + (lastSlot - x) * u + arc * (sign * 67 - 18);
            const py = y + (bottom - y) * u * u;
            ctx.globalAlpha = (1 - i / 13) * (1 - t ** 5);
            const size = 5.5 - i * 0.31;
            oval(ctx, px, py, size, size, i < 3 ? '#fffdeb' : '#ffbd34');
        }
    }
    const sweep = Math.min(1, Math.max(0, (age - 0.43) / 0.54));
    ctx.globalAlpha = Math.sin(sweep * Math.PI);
    const front = 352 - 314 * sweep;
    ctx.shadowColor = '#ffa600';
    ctx.shadowBlur = 7;
    for (const dy of [-26, 26]) line(ctx, [front, bottom + dy, 352, bottom + dy], '#fff3a2', 3);
    ctx.globalAlpha = Math.min(1, age * 7, Math.max(0, (rescueTime - age) * 3.8));
    ctx.translate(center, bottom - 36 - Math.min(1, age * 5) * 5);
    const scale =
        0.82 + Math.min(1, age * 6) * 0.18 + Math.sin(Math.min(1, age * 3) * Math.PI) * 0.14;
    ctx.scale(scale, scale);
    box(ctx, -67, -14, 134, 28, 14, '#853311', '#ffda6a', 1.6);
    label(ctx, '极限翻盘', 0, 1, 19, '#fff5c9', 900);
    for (const sign of [-1, 1]) {
        line(ctx, [46 * sign, -4, 51 * sign, 0, 46 * sign, 4], '#ffd65a', 2.4);
    }
    ctx.restore();
}

function goldShower(ctx, { x, y, age, power }) {
    const t = age / shockTime;
    const radius = (1 - (1 - t) ** 3) * (85 + 16 * power);
    ctx.save();
    ctx.globalAlpha = 1 - t * t;
    ctx.shadowColor = '#ff8700';
    ctx.shadowBlur = 6;
    for (let i = 0; i < 22; i++) {
        const a = i * 2.4;
        const r = radius * (1 - 0.08 * (i % 5));
        const px = x + Math.cos(a) * r;
        const py = y + Math.sin(a) * r + 48 * t * t;
        const size = Math.sin(t * Math.PI) * (2 + (i % 5));
        glint(ctx, px, py, size, size * 1.6, i % 2 ? '#ffdc54' : '#fffeed');
    }
    ctx.restore();
}

export function createImpact(play) {
    const landings = [];
    let pressure = -1;
    let hit;
    return {
        reset() {
            landings.length = 0;
            hit = null;
            pressure = -1;
        },

        strike(x, y, chain, clutch) {
            hit = { x, y, clutch, power: clutch ? 3 : Math.min(3, chain), age: 0 };
            if (clutch) play('breakFree');
        },

        land(x, y, force) {
            landings.push({ x, y, force, age: 0 });
        },

        draw(ctx, state, layout, dt, frame) {
            if (state.screen) return;
            const { board, turn, reveal } = state;
            if (
                board.level === 1 &&
                board.tray.length === capacity - 1 &&
                !turn &&
                !reveal &&
                state.pouring >= 0.78
            ) {
                if (pressure === -1) pressure = -0.36;
                const before = pressure;
                pressure += dt;
                if (pressure >= 0) {
                    if (Math.floor(before / interval) !== Math.floor(pressure / interval))
                        play('lastPulse', pressure);
                    pulse(ctx, layout, pressure);
                }
            } else pressure = -1;
            for (let i = landings.length - 1; i >= 0; i--) {
                const point = landings[i];
                ripple(ctx, point, layout);
                point.age += dt;
                if (point.age >= landingTime) landings.splice(i, 1);
            }
            if (frame.contact) compression(ctx, frame.center, layout);
            if (!hit) return;
            if (hit.age < shockTime) {
                shock(ctx, hit, layout);
                if (state.year?.badges.length === yearThemes.length) goldShower(ctx, hit);
            }
            if (hit.clutch) rescue(ctx, layout, hit);
            hit.age += dt;
            if (hit.age >= (hit.clutch ? rescueTime : shockTime)) hit = null;
        }
    };
}
