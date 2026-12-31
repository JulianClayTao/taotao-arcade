import { center } from './layout.js';
import { glint, drawMotif } from './motifBurst.js';
import { blastPalettes } from './themeBurst.js';
import { paw, daisy } from './meadowBurst.js';
import { line, oval, finish, gradient } from '../../../utils/canvas.js';

const neutral = ['#527083', '#92ced9', '#ecffff'];
const turn = 2 * Math.PI;
const clamp = (n) => Math.min(1, Math.max(0, n));

// 从实际撞点出发，优先抵达最近的桌角。连爆激活对侧，合技继续传至上下边缘。
function routes(event, layout, metal) {
    const { x, y, force } = event;
    const dx = x < center ? -1 : 1;
    const dy = y < layout.cy ? -1 : 1;
    const paths = [];
    let count = force < 1 ? 1 : 2;
    if (force >= 2) count = Math.min(6, force + 1);
    for (let i = 0; i < count; i++) {
        const sx = i % 2 ? -dx : dx;
        const sy = i === 1 || i === 2 || i === 5 ? -dy : dy;
        const tx = center + sx * (i >= 4 ? 99 : 148 + 8 * Math.sin(3 * i + event.phase));
        let ty = layout.cy + sy * (layout.ry * 0.83 + 14 + 8 * Math.cos(i + event.phase));
        if (i >= 4) ty = sy < 0 ? 45 : layout.height - 70;
        if (force < 1 && y > layout.trayY - 44) ty = layout.trayY + 51;
        const length = Math.hypot(tx - x, ty - y);
        const delay = 0.05 + length / (1000 + 58 * force);
        const route = { tx, ty, sx, sy, delay, phase: event.phase + i };
        if (metal) {
            const edgeX = center + sx * 181;
            const edgeY = sy < 0 ? 12 : layout.height - 16;
            const bend = Math.min(29, Math.abs(ty - y), Math.abs(tx - x));
            const bendX = tx - Math.sign(tx - x) * bend;
            const bendY = ty - Math.sign(ty - y) * bend;
            Object.assign(route, { bendX, bendY, edgeX, edgeY });
            route.trace = [
                x,
                y,
                bendX,
                y,
                bendX,
                bendY,
                tx,
                ty,
                edgeX - sx * 10,
                ty,
                edgeX,
                ty + sy * 10,
                edgeX,
                edgeY
            ];
        }
        paths.push(route);
    }
    return paths;
}

function bloom(ctx, x, y, radius, tint) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, radius);
    g.addColorStop(0, '#ffffed');
    g.addColorStop(0.29, tint + 'cc');
    g.addColorStop(1, tint + '00');
    ctx.fillStyle = g;
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

// 只在一阵风里画一次枝影，密集落地按到达桌边的最强冲击合并，防止逐帧变黑。
function leaves(ctx, layout, jade, lower, strength, sway) {
    if (strength < 0.01) return;
    ctx.save();
    if (lower) {
        ctx.translate(center * 2, layout.height - 22);
        ctx.rotate(Math.PI);
    }
    ctx.globalAlpha = strength;
    ctx.translate(-8, 54 + (lower ? 25 : 0));
    ctx.rotate(0.07 + sway * 0.14);
    const width = jade ? 9 : 15;
    for (let layer = 0; layer < 2; layer++) {
        ctx.save();
        if (!layer) ctx.translate(9 + sway * 6, 18);
        ctx.beginPath();
        ctx.moveTo(0, 20);
        ctx.quadraticCurveTo(36, 13, 88, -30);
        finish(ctx, null, layer ? '#4265239c' : '#51311437', layer ? 2.2 : 5.5);
        for (let i = 0; i < 6; i++) {
            ctx.save();
            ctx.translate(9 + i * 12, 18 - i * 4 - i * i * 0.65);
            ctx.rotate((i % 2 ? 0.21 : 1.3) + 0.31 * Math.cos(i * 3.7) + sway * (0.12 + i * 0.05));
            const tip = (jade ? 58 : 38) + Math.cos(i * 7) * 9;
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.bezierCurveTo(12, -width, tip - 14, -width, tip, 0);
            ctx.quadraticCurveTo(tip * 0.45, width * 1.25, 0, 0);
            if (layer) {
                finish(ctx, gradient(ctx, -width, width, '#abc43a', '#215321'));
                line(ctx, [3, 0, tip * 0.92, -1], '#e6fc9e8c', 0.9);
            } else finish(ctx, '#32271145', '#36261316', 4);
            ctx.restore();
        }
        ctx.restore();
    }
    ctx.restore();
}

// 波纹穿过容器底下的桌面，由粗到细，波峰抵达边缘时激活各自的落点。
function wave(ctx, event, jade) {
    const { age, x, y, force, glaze } = event;
    const count = force < 2 ? 1 : 2;
    for (let i = 0; i < count; i++) {
        const t = (age - i * 0.102) / 0.62;
        if (t <= 0 || t >= 1) continue;
        const r = 12 + (540 + force * 27) * t * (1.2 - 0.2 * t);
        ctx.globalAlpha = (1 - t) * Math.min(0.96, 0.22 + 0.44 * force) * (1 - 0.35 * i);
        ctx.beginPath();
        ctx.arc(x, y, r, 0, turn);
        finish(ctx, null, glaze[1] + '52', 12 + 2 * force);
        finish(ctx, null, jade ? '#196862a3' : glaze[0] + 'a2', 4.5);
        finish(ctx, null, '#fffdd4', 2.2);
        ctx.beginPath();
        ctx.arc(x, y, r - 8, 0, turn);
        finish(ctx, null, glaze[2], 1.2);
    }
}

function dew(ctx, x, y, r, glaze, angle) {
    const [shade, main, light] = glaze;
    oval(ctx, x + r * 0.28, y + r * 0.36, r, r * 0.74, '#501d124e', null, 0, angle);
    oval(ctx, x, y, r, r * 0.8, main + 'c9', shade + 'a8', 0.85, angle);
    oval(ctx, x + r * 0.29, y + r * 0.33, r * 0.41, r * 0.19, light, null, 0, -0.43);
    oval(ctx, x - r * 0.24, y - r * 0.37, r * 0.38, r * 0.18, '#ffffe9', null, 0, -0.32);
}

function spray(ctx, event, route, local, jade) {
    const { force, glaze, life } = event;
    const { tx, ty, phase } = route;
    const t = local / (life - route.delay);
    const size = 0.43 + Math.sqrt(force) * 0.42;
    const travel = 1 - (1 - clamp(local * 3)) ** 2;
    // 远端先亮起，涟漪分两层离开撞击点，再留下渐干的汁液或花瓣。
    if (force >= 1 && local < 0.71) {
        ctx.globalAlpha = (1 - local / 0.71) * Math.min(0.8, 0.28 + force * 0.11);
        bloom(ctx, tx, ty, (66 + force * 13) * (0.6 + 0.4 * travel), glaze[1]);
        const radius = (13 + travel * 53) * size;
        oval(ctx, tx, ty, radius, radius * 0.85, null, glaze[0], 2.4);
        oval(ctx, tx, ty - 2, radius, radius * 0.85, null, '#ffffdf', 2.2);
        oval(ctx, tx, ty, radius * 0.75, radius * 0.66, null, glaze[2], 1.3);
    }
    ctx.globalAlpha = clamp((1 - t) * 2.3) * Math.min(1, 0.51 + 0.32 * force);
    if (!jade) {
        // 果汁先洇开成半透明的湿痕，较小的水珠仍保持清晰的高光。
        const r = (5 + 17 * travel) * size;
        oval(ctx, tx, ty, r, r * 0.71, glaze[0] + '3e', glaze[0] + '4b', 1, phase);
        dew(ctx, tx - r * 0.3, ty, 7 * size, glaze, phase);
    }
    const count = force < 1 ? 2 : 6;
    for (let i = 0; i < count; i++) {
        const angle = phase + (turn * i) / count;
        const r = (8 + (i % 3) * 12 + Math.sin(angle) * 6) * travel;
        const x = tx + Math.cos(angle) * r;
        const y = ty + Math.sin(angle) * r;
        if (!jade) {
            dew(ctx, x, y, (2.2 + (i % 3)) * size, glaze, angle);
            continue;
        }
        const offset = 16 * Math.sin(t * 7 + phase) * t;
        const lift = 60 * t * (1 - t);
        const pink = i % 2 === 0;
        const rotation = angle + t * (pink ? 3 : -3);
        const w = (2 + Math.abs(Math.cos(rotation * 2)) * 3) * size;
        const h = size * (7 + (i % 3));
        oval(ctx, x + offset + 4, y + 4 + lift * 1.6, w, h, '#18503436', null, 0, rotation);
        oval(
            ctx,
            x + offset,
            y + lift,
            w,
            h,
            pink ? '#ff92b5' : glaze[1],
            '#fffbdf',
            0.84,
            rotation
        );
        glint(ctx, x + offset - 1.8, y + lift - 3, 1.7, 3.5, '#fffff0');
    }
}

// 落地在草坪留下爪印。连爆时从爪印周围长出一簇雏菊，沿实际触发方向依次绽开。
function meadow(ctx, event, route, local) {
    const { tx, ty, phase } = route;
    const { force, glaze } = event;
    const t = local / (event.life - route.delay);
    const grow = clamp(local * 5);
    const size = (0.51 + 0.19 * force) * grow;
    if (!size) return;
    ctx.save();
    ctx.globalAlpha = Math.min(1, (1 - t) * 2.3);
    ctx.translate(tx, ty);
    ctx.rotate(phase * 0.27);
    ctx.scale(size, size);
    paw(ctx, glaze[1]);
    const count = force >= 1 ? 4 : 0;
    for (let i = 0; i < count; i++) {
        const q = clamp((local - i * 0.061) * 4.5);
        if (!q) continue;
        ctx.rotate(turn / count);
        ctx.save();
        ctx.translate(18 + 13 * q, 4 * Math.sin(phase + t * 7));
        ctx.rotate(t * 2);
        ctx.scale(q, q);
        daisy(ctx, i % 2 ? '#fff4ca' : glaze[1]);
        ctx.restore();
    }
    ctx.restore();
}

function circuit(ctx, event, route, local) {
    const { tx, ty, sx, sy, trace, bendX, bendY, edgeX, edgeY } = route;
    const { x, y, force, glaze } = event;
    const terminal = clamp(local / 0.25);
    const fade = clamp((event.life - event.age) * 2.7);
    const power = Math.min(1, 0.33 + 0.43 * force);
    ctx.globalAlpha = fade * power * Math.min(1, event.age * 7);
    line(ctx, trace, '#1a385079', 5.8);
    line(ctx, trace, '#ebb46b', 2.4);
    line(ctx, trace, '#544739', 1.1);
    const lead = clamp(event.age / route.delay);
    const px = lead < 1 ? x + (bendX - x) * Math.min(1, lead * 2) : edgeX;
    const py = lead < 1 ? y + (bendY - y) * clamp(2 * lead - 1) : ty + (edgeY - ty) * terminal;
    const flare = ctx.createRadialGradient(px, py, 0, px, py, 98 + force * 19);
    flare.addColorStop(0, '#ffffff');
    flare.addColorStop(0.4, glaze[2]);
    flare.addColorStop(1, glaze[1] + '00');
    line(ctx, trace, flare, 5.4);
    if (local < 0) return;
    oval(ctx, tx, ty, 5.3, 5.3, glaze[1], '#163450', 2);
    glint(ctx, tx, ty, 10, 10, '#ffffff');
    if (terminal < 1) return;
    const spark = clamp((local - 0.25) / 0.4);
    if (spark >= 1) return;
    ctx.globalAlpha *= 1 - spark;
    bloom(ctx, edgeX, edgeY, 27 + 7 * force, glaze[1]);
    for (let i = 1; i < 7; i++) {
        const a = i * 0.23;
        const r = spark * (27 + (i % 3) * 23) * power;
        const dx = -sx * Math.cos(a) * r;
        const dy = -sy * Math.sin(a) * r;
        line(ctx, [edgeX + dx * 0.54, edgeY + dy * 0.54, edgeX + dx, edgeY + dy], '#fff49b', 2);
    }
}

export function createResonance(theme) {
    const jade = theme === 'jade';
    const metal = theme === 'workshop';
    const pulses = [];

    function emit(x, y, kind, force) {
        if (!(force > 0)) return;
        const power = Math.min(6, force);
        const glaze = blastPalettes[theme][kind] ?? neutral;
        const minor = power < 1;
        // 大爆炸经常伴随多次落地。只回收同一档最早的波纹，避免小波纹截断连爆。
        let count = 0;
        for (let i = pulses.length - 1; i >= 0; i--) {
            if (pulses[i].minor !== minor) continue;
            if (++count >= (minor ? 6 : 3)) pulses.splice(i, 1);
        }
        pulses.push({
            x,
            y,
            kind,
            glaze,
            minor,
            phase: Math.sin(x * 2.7 + y * 0.8) * 3,
            force: power,
            life: minor ? 0.76 : 1.23 + power * 0.14,
            age: 0
        });
    }

    function draw(ctx, layout, dt, produce) {
        if (!pulses.length) return;
        ctx.save();
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        let wind = 0;
        let sway = 0;
        for (let i = pulses.length - 1; i >= 0; i--) {
            const p = pulses[i];
            p.age += dt;
            if (p.age >= p.life) {
                pulses.splice(i, 1);
                continue;
            }
            if (layout.height !== p.height) {
                p.arms = routes(p, layout, metal);
                p.height = layout.height;
            }
            if (!metal) wave(ctx, p, jade);
            for (const [j, ray] of p.arms.entries()) {
                const local = p.age - ray.delay;
                if (metal) circuit(ctx, p, ray, local);
                if (local < 0) continue;
                if (!metal) {
                    if (theme === 'meadow') meadow(ctx, p, ray, local);
                    else spray(ctx, p, ray, local, jade);
                    const air =
                        Math.sin((Math.PI * local) / (p.life - ray.delay)) *
                        Math.min(1, 0.16 + 0.28 * p.force);
                    if (air > wind) {
                        wind = air;
                        sway = air * Math.sin(14 * local);
                    }
                }
                if (j !== 0 || p.force < 1 || p.glaze === neutral || local >= 0.5) continue;
                // 边缘再现同一物件的小型纹样，封住的物件只使用统一配色。
                ctx.save();
                ctx.translate(ray.tx, ray.ty);
                const scale = 0.33 + p.force * 0.036;
                ctx.scale(scale, scale);
                drawMotif(
                    ctx,
                    { kind: p.kind, glaze: p.glaze, age: local, life: 0.5, power: 1 },
                    theme,
                    produce
                );
                ctx.restore();
            }
        }
        if (wind) {
            leaves(ctx, layout, jade, false, wind, sway);
            leaves(ctx, layout, jade, true, wind * 0.82, -sway);
        }
        ctx.restore();
    }

    return {
        emit,
        draw,
        clear() {
            pulses.length = 0;
        }
    };
}
