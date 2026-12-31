import { platePoint } from './layout.js';
import { grades, skills } from '../config/skills.js';
import { effectTitle } from '../utils/jadePower.js';
import { echoTime, castBeats } from '../config/castTiming.js';
import { box, line, oval, label, finish } from '../../../utils/canvas.js';

export const clamp = (n) => Math.min(1, Math.max(0, n));
export const tau = Math.PI * 2;
export function smooth(t) {
    const x = clamp(t);
    return x * x * (3 - 2 * x);
}

export function startCast(step, play, awakened = false) {
    const { power, tile } = step;
    const { skill } = power;
    const form = skill.form;
    const theme = power.theme || 'jade';
    const config = skills[theme];
    const duration = awakened ? config.encore : config.duration[form];
    let tier = skill.epic ? 2 : skill.rank;
    if (awakened) tier = 3;
    play(theme + 'Rise', form, tier);
    return {
        theme,
        power,
        skill,
        tile,
        form,
        tier,
        age: 0,
        duration,
        beats: castBeats(theme, power, awakened),
        nextBeat: 0,
        awakened,
        color: skills[theme].colors[form]
    };
}

// 让真正的飞散紧随技能落地。尾端恢复原速，青圈记忆时间不被占用。
export function castDelta(cast, dt) {
    if (!cast) return dt;
    const t = cast.age / cast.duration;
    if (t < 0.52) return dt * 0.018;
    if (t < 0.84) return dt * 0.39;
    return dt;
}

export function advanceCast(cast, layout, dt, art, play, vibrate) {
    const before = cast.age / cast.duration;
    cast.age += dt;
    const t = cast.age / cast.duration;
    const { tile, form, tier } = cast;
    const { x, y } = platePoint(tile, layout);
    // 卡顿后跳过过期的装饰声，命中与觉醒只结算一次。
    while (cast.nextBeat < cast.beats.length && cast.beats[cast.nextBeat][0] <= t) {
        const beat = cast.beats[cast.nextBeat++];
        if (t - beat[0] < 0.09) play('castBeat', beat);
    }
    let flash = Math.exp(-Math.max(0, t - 0.52) * 13) * (t >= 0.52 ? 1 : 0);
    if (before < 0.52 && t >= 0.52) {
        play(cast.theme + 'Strike', form, tier);
        vibrate?.(23 + tier * 9);
        art.resonance.emit(
            x,
            y,
            tile.kind,
            4 + tier,
            form,
            cast.skill.secret,
            cast.skill.kinds.includes(10)
        );
        art.energy.angle = Math.atan2(y - layout.cy, x - 195);
    }
    if (cast.skill.secret && t >= echoTime) {
        flash = Math.max(flash, 0.72 * Math.exp(-(t - echoTime) * 20));
        if (before < echoTime && before >= 0.52) {
            vibrate?.(13);
            if (cast.theme !== 'lantern') art.resonance.emit(x, y, tile.kind, 3, form);
        }
    }
    if (before < 0.81 && t >= 0.81) play(cast.theme + 'Tail', form, tier);
    if (cast.theme === 'lantern')
        art.energy.festival = Math.max(
            art.energy.festival,
            flash,
            smooth(t * 2) * smooth((1 - t) * 2.5)
        );
    art.energy.power = Math.max(
        art.energy.power,
        flash,
        smooth(t * 3) * (1 - smooth((t - 0.55) * 2.2)) * 0.8
    );
    return { ...cast, x, y, t, flash, fade: smooth(t * 6) * (1 - smooth((t - 0.69) / 0.31)) };
}

export function moveJade(poses, frame, layout) {
    const { t, x, y, power, fade } = frame;
    const form = power.action;
    const targets = power.targets;
    for (const [id, p] of poses) {
        if (p.y >= layout.trayY - 31 || p.scale < 0.12 || p.tile.id === frame.tile.id) continue;
        const dx = p.x - x,
            dy = p.y - y;
        const r = Math.max(1, Math.hypot(dx, dy));
        const wave = clamp((t - 0.478) * 4.3 - r * 0.0029);
        const marked = targets.includes(id);
        const front = Math.sin(Math.PI * wave);
        const lift = front * (marked ? 25 : 9) * fade;
        const draw = fade * Math.sin(Math.PI * clamp(t / 0.56));
        const inward = draw * Math.min(r * 0.115, 12);
        const swirl = draw * (form === 1 ? 33 : 6) * Math.min(1, r / 55);
        const delta = lift * 0.72 - inward;
        p.x += (delta * dx - swirl * dy) / r;
        p.y += (delta * dy + swirl * dx) / r - lift;
        p.rz += Math.sin(id * 7.34) * lift * 0.023 + swirl * 0.014;
        p.rx = (p.rx || 0) + lift * 0.032;
        p.shadow = (p.shadow || 0) + lift;
        p.scale *= 1 + 0.004 * lift;
        p.z += lift * 1.73;
        p.light = 0.7 * front + draw * 0.36;
        if (!marked) continue;
        if (form === 0 && t > 0.24 && t < 0.93) {
            const sight = smooth((t - 0.24) * 7) * smooth((0.93 - t) * 7);
            p.cover = 2;
            p.flip = sight;
            p.scale *= 1 + sight * 0.19;
            p.z += sight * 385;
            p.y -= sight * 12;
        }
        if (form === 1) p.roll = (p.roll || 0) + draw * 2.1;
    }
}

export function castCaption(ctx, layout, power, awakened = false) {
    const { skill } = power;
    const lantern = power.theme === 'lantern';
    const y = power.returning.length
        ? Math.max(112, layout.cy - layout.ry + 13)
        : (layout.trayY - 36 + layout.cy + layout.ry + (lantern ? 29 : 0)) / 2;
    let grade = skill.epic ? '史诗' : grades[skill.rank];
    if (skill.secret) grade = '秘技';
    const config = skills[power.theme || 'jade'];
    const { awakening } = config;
    const title = awakened ? awakening : grade + ' · ' + skill.name;
    const extra = '三连爆 · ' + skill.name;
    const detail = awakened ? extra : effectTitle(power);
    const color = config.colors[skill.form];
    box(ctx, 32, y - 16, 326, 32, 16, config.dark + 'f5', '#efc571', 1.2);
    label(ctx, title, 110, y, 15.3, '#fff4bf', 900);
    line(ctx, [181, y - 8, 181, y + 8], '#ffdc89a0', 1);
    label(ctx, detail, 266, y, 14, color, 900);
}

// 金环是能换到的同款爆点，技能色标记只沿当前选择连向受影响的物件。
export function drawJadeAim(ctx, preview, poses, time) {
    const power = preview.power;
    const tint = skills[power.theme || 'jade'].colors[power.skill.form];
    const center = poses.get(preview.center);
    ctx.save();
    ctx.lineCap = 'round';
    ctx.shadowColor = '#002329';
    ctx.shadowBlur = 5;
    for (const id of preview.alternatives || []) {
        const p = poses.get(id);
        if (!p || id === preview.center) continue;
        oval(ctx, p.x, p.y, 30, 30, null, '#ffb524', 2);
        oval(ctx, p.x, p.y, 28, 28, null, '#ffffbb', 1.6);
    }
    for (const id of [...power.targets, ...power.returning]) {
        const p = poses.get(id);
        if (!p) continue;
        const a = (time * 1.7 + id * 0.4) % 1;
        line(ctx, [center.x, center.y, p.x, p.y], '#02262999', 3.2);
        line(ctx, [center.x, center.y, p.x, p.y], tint, 1.6);
        oval(ctx, center.x * (1 - a) + p.x * a, center.y * (1 - a) + p.y * a, 3, 3, '#ffffdd');
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(time * 1.68);
        for (let i = 0; i < 4; i++) {
            ctx.rotate(tau / 4);
            ctx.beginPath();
            ctx.arc(0, 0, 27, -0.59, 0.59);
            finish(ctx, null, '#0a4350', 5);
            finish(ctx, null, tint, 2.8);
            oval(ctx, 27, 0, 2, 2, '#fff');
        }
        ctx.restore();
    }
    ctx.restore();
}
