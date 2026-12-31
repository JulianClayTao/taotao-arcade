import { center } from './layout.js';
import { line, oval } from '../../../utils/canvas.js';

export const revealTime = 0.81;
const showFace = 0.41;

function clamp(v) {
    return Math.max(0, Math.min(v, 1));
}

function ease(v) {
    const t = clamp(v);
    return t * t * (3 - 2 * t);
}

// 先让低层落下，顶层稍晚跟进。腾空时的高度只影响投影，不改变关卡的支撑关系。
export function deal(poses, age) {
    for (const p of poses.values()) {
        const { id, z } = p.tile;
        const seed = Math.cos(id * 41.27);
        const delay = Math.min(z, 2) * 0.072 + Math.max(0, z - 2) * 0.032 + 0.073 * (1 + seed);
        const elapsed = age - delay;
        const u = clamp(elapsed / 0.338);
        const down = 1 - u * u;
        const bounce = clamp((elapsed - 0.338) / 0.235);
        const lift = Math.sin(bounce * Math.PI) * (1 - bounce) * 31;
        const height = down * (p.y + 90) + lift;
        p.x += seed * (70 * down + lift * 0.35);
        p.y -= height;
        p.z += height * 0.38;
        p.shadow = height * 0.18;
        p.rx += down * (0.62 + seed) + lift * 0.021;
        p.ry += seed * (down * 1.38 + lift * 0.01);
        p.rz += seed * down * 1.26;
    }
}

// 盲选先锁定原来的暗牌，揭晓后再让它入槽或在原位引爆。
export function peek(reveal, poses, layout, dt, play, fx, vibrate) {
    const old = reveal.age;
    reveal.age += dt;
    const { age, tile, result } = reveal;
    const p = poses.get(tile.id);
    const match = result.steps[0].pair.length > 0;
    const focus = ease(age / 0.21) * (1 - ease((age - 0.61) / (revealTime - 0.61)));
    p.cover = tile.hidden;
    p.flip = ease((age - 0.202) / 0.36);
    p.x += (center - p.x) * focus * 0.74;
    p.y += (layout.cy - p.y) * focus * 0.74 - 13 * focus;
    p.scale += 1.02 * focus;
    p.z = 465;
    p.shadow = 24 * focus;
    p.rz *= 1 - focus;
    p.ry *= 1 - focus;
    p.rx = focus * 0.22;
    reveal.pose = p;
    reveal.focus = focus;
    if (old < showFace && age >= showFace) {
        reveal.shown = true;
        // 只有主动盲选才携带 held，恢复存档时沿用通用揭晓音。
        if (layout.theme === 'meadow' && reveal.held != null) {
            play('select', reveal.held, tile.kind);
        } else play(match ? 'lucky' : 'reveal');
        fx.emit(match ? 'power' : 'select', p.x, p.y, tile.kind);
        vibrate?.(match ? 24 : 9);
    }
}

export function lightReveal(ctx, reveal) {
    const { age, pose, focus, result } = reveal;
    const { x, y } = pose;
    const lucky = reveal.shown && result.steps[0].pair.length;
    const tint = lucky ? '#ffdc73' : '#6effdf';
    ctx.save();
    ctx.translate(x, y);
    ctx.globalAlpha = focus;
    const ring = ctx.createRadialGradient(0, 0, 24, 0, 0, 130);
    ring.addColorStop(0, '#041f2b00');
    ring.addColorStop(0.31, '#04263958');
    ring.addColorStop(0.56, '#02101f99');
    ring.addColorStop(1, '#05141a00');
    ctx.fillStyle = ring;
    ctx.fillRect(-130, -130, 260, 260);
    ctx.shadowColor = tint;
    ctx.shadowBlur = 9;
    for (let i = 0; i < 24; i++) {
        ctx.rotate(Math.PI / 12);
        const angle = age * 6.5 + i * 0.01;
        const r = 63 + 3 * Math.sin(i + age * 25);
        const length = i % 3 === 0 ? 15 : 4;
        ctx.save();
        ctx.rotate(angle);
        line(ctx, [r, 0, r + length, 0], tint, i % 3 === 0 ? 2 : 1);
        ctx.restore();
    }
    oval(ctx, 0, 0, 60, 60, null, tint, 1.1);
    ctx.restore();
}

export function flipGroup(board, step, poses, age, dt, emit) {
    const ids = step.flipped.concat(step.covered ?? []);
    if (!ids.length) return;
    for (const id of ids) {
        if (id === step.glimpse) continue;
        const pose = poses.get(id);
        const prior = board.tiles.find((tile) => tile.id === id);
        const radius = Math.hypot(prior.x - step.tile.x, prior.y - step.tile.y);
        const start = 0.075 + Math.min(2, radius) * 0.054;
        const closing = pose.tile.hidden === 2;
        const progress = ease((age - start) / 0.279);
        // flip 表示明面朝上的程度。反扣沿相反方向转，落稳后沿用结算牌面。
        if (progress < 1) {
            pose.cover = closing ? pose.tile.hidden : prior.hidden;
            pose.flip = closing ? 1 - progress : progress;
        }
        const peak = Math.sin(progress * Math.PI);
        pose.y -= peak * 19;
        pose.z += peak * 156;
        pose.rx *= 1 - peak;
        pose.ry *= 1 - peak;
        pose.scale += peak * 0.16;
        pose.shadow = (pose.shadow || 0) + peak * 14;
        if (age - dt < start + 0.165 && age >= start + 0.165) {
            emit(closing ? 'cover' : 'sparkle', pose);
        }
    }
    if (age - dt < 0.178 && age >= 0.178) emit('flip', poses.get(ids[0]), ids.length);
}

// 只改这一帧的朝向。实际花色、落点和反扣状态都来自已经结算好的同一张牌。
export function glimpse(step, poses, age, dt, emit) {
    if (!step.glimpse || age >= 0.54) return null;
    const p = poses.get(step.glimpse);
    const wasOpen = step.covered.includes(step.glimpse);
    const open = wasOpen ? 1 : ease((age - 0.07) / 0.09);
    const close = ease((age - 0.312) / 0.105);
    const clarity = ease((age - 0.075) / 0.084) * (1 - close);
    const glow = ease((age - 0.072) / 0.08) * (1 - ease((age - 0.415) / 0.125));
    p.flip = open * (1 - close);
    p.rz *= 1 - clarity;
    p.ry *= 1 - clarity;
    p.rx += (0.12 - p.rx) * clarity;
    p.y -= 16 * clarity;
    p.z += 380 * glow;
    p.scale *= 1 + 0.43 * clarity;
    p.shadow = (p.shadow || 0) + 19 * clarity;
    if (age - dt < 0.14 && age >= 0.14) emit('glimpse', p);
    if (age - dt < 0.382 && age >= 0.382) emit('cover', p);
    return { pose: p, glow, age };
}

export function lightGlimpse(ctx, memory) {
    const { pose, glow, age } = memory;
    if (glow <= 0) return;
    ctx.save();
    ctx.translate(pose.x, pose.y);
    ctx.globalAlpha = glow;
    const radius = 49 - 13 * ease((age - 0.32) / 0.1);
    const beam = ctx.createRadialGradient(0, 0, radius - 7, 0, 0, radius + 92);
    beam.addColorStop(0, '#03233400');
    beam.addColorStop(0.09, '#53ffeb77');
    beam.addColorStop(0.22, '#011629aa');
    beam.addColorStop(1, '#07192700');
    ctx.fillStyle = beam;
    ctx.fillRect(-150, -150, 300, 300);
    ctx.shadowColor = '#2dffe6';
    ctx.shadowBlur = 9;
    oval(ctx, 0, 0, radius, radius, null, '#78ffe2', 1.4);
    ctx.rotate(4.5 * age);
    for (let i = 0; i < 4; i++) {
        ctx.rotate(Math.PI / 2);
        line(ctx, [radius + 9, -5, radius + 3, 0, radius + 9, 5], '#fffad5', 2);
        oval(ctx, radius, 0, 2.6, 2.6, '#fbfff5');
    }
    ctx.restore();
}
