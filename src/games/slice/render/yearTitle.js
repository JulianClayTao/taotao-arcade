import { glint } from './motifBurst.js';
import { box, line, oval, label, finish, gradient } from '../../../utils/canvas.js';
import { drawLogo } from '../services/themeImages.js';

const targets = [0, 1, 4];
const prompts = ['点标题放烟花', '再点第二个咔', '最后点右边的嘭'];

function titleRect(h) {
    const bottom = h * 0.185 - 14;
    const width = Math.min(247, (bottom - 63) * 3.2);
    return { top: 63, bottom, width, y: (63 + bottom) / 2 };
}

export function titleAt(x, y, h) {
    const rect = titleRect(h);
    if (y < rect.top || y >= rect.bottom) return null;
    const i = Math.floor(((x - 195) / rect.width + 0.5) * 5);
    const step = targets.indexOf(i);
    return step < 0 ? null : 'knock' + (step + 1);
}

function pointer(ctx, x, y, cell, time) {
    const pulse = (1 + Math.sin(time * 5)) / 2;
    const top = Math.max(61, y - cell * 0.8) + pulse * 3;
    ctx.save();
    ctx.shadowColor = '#ff9500';
    ctx.shadowBlur = 5;
    ctx.beginPath();
    ctx.moveTo(x - 8, top);
    ctx.lineTo(x, top + 3);
    ctx.lineTo(x + 8, top);
    ctx.lineTo(x, top + 11);
    ctx.closePath();
    finish(ctx, '#ff4921', '#62200c', 4);
    finish(ctx, null, '#fff6a9', 2);
    glint(ctx, x - 10, top + 6, 2 + pulse, 3 + pulse, '#fff7ae');
    ctx.restore();
}

function hintStrip(ctx, y, step, time) {
    ctx.save();
    ctx.translate(195, y);
    ctx.shadowColor = '#451a1790';
    ctx.shadowBlur = 3;
    const fill = gradient(ctx, -11, 11, '#9f3223', '#601a20');
    box(ctx, -109, -11.5, 218, 23, 12, fill, '#ffdf85', 1.3);
    ctx.shadowBlur = 0;
    label(ctx, prompts[step], -50, 0, 14, '#fff7d5', 900);
    for (let i = 0; i < targets.length; i++) {
        const x = 16 + i * 39;
        if (i) {
            line(ctx, [x - 26, 0, x - 14, 0], '#ffcf88', 1.5);
            line(ctx, [x - 18, -3, x - 14, 0, x - 18, 3], '#ffcf88', 1.5);
        }
        if (i < step) {
            line(ctx, [x - 6, 0, x - 2, 4, x + 6, -4], '#ffe77d', 2.6);
            continue;
        }
        if (i === step) {
            ctx.shadowColor = '#ffaf1f';
            ctx.shadowBlur = 4 + Math.sin(time * 5) * 2;
            oval(ctx, x, 0, 9.5, 9.5, '#ffdb65', '#fffbcd', 1);
            ctx.shadowBlur = 0;
        }
        label(ctx, i === 2 ? '嘭' : '咔', x, 0, 14, i === step ? '#73191e' : '#ffedba', 900);
    }
    ctx.restore();
}

// 与今日进度共用一行。点中后持续指路，已经收集的主题只回应主动敲击。
export function drawYearHint(ctx, state, h, time) {
    const step = state.knock?.step ?? 0;
    const { width, y } = titleRect(h);
    const cycle = state.lobbyTime % 12;
    const idleHint = cycle > 1 && cycle < 7 && !state.year.badges.includes(state.theme);
    if (step || idleHint) {
        const cell = width / 5;
        const x = 195 + (targets[step] - 2) * cell;
        ctx.save();
        if (!step) ctx.globalAlpha *= Math.min(1, (cycle - 1) * 5, (7 - cycle) * 5);
        pointer(ctx, x, y, cell, time);
        hintStrip(ctx, h * 0.185, step, time);
        ctx.restore();
        return true;
    }
    const shine = (time + 0.6) % 5;
    if (shine < 1.35) {
        const x = 195 + (shine / 1.35 - 0.5) * width;
        const r = 7 * Math.sin((shine / 1.35) * Math.PI);
        ctx.save();
        ctx.shadowColor = '#ff9700';
        ctx.shadowBlur = 7;
        glint(ctx, x, y - 7, r, r * 1.65, '#fffecf');
        ctx.restore();
    }
    return false;
}

export function drawYearTitle(ctx, logo, h, time, knock, blast = null) {
    const { width, y } = titleRect(h);
    const cell = width / 5;
    const age = time - (knock?.time ?? -10);
    const hop = age < 0.32 ? Math.sin((Math.PI * age) / 0.32) : 0;
    const open = blast !== null;
    const step = knock?.step ?? 0;
    if (!logo || (!open && !hop)) drawLogo(ctx, logo, 195, y, width);
    else {
        for (let i = 0; i < 5; i++) {
            const a = i - 2;
            const span = logo.width / 5;
            const x = 195 + a * cell;
            ctx.save();
            ctx.translate(x, y);
            if (open) {
                ctx.globalAlpha *= 1 - Math.min(1, blast / 0.68) ** 2;
                ctx.translate(a * blast * 123, blast * (blast * 344 - 124 + (i % 2) * 71));
                ctx.rotate((a - 0.6) * blast * 2);
                ctx.scale(1 + blast, 1 + blast);
            } else if (step === i + 1) ctx.translate(0, -hop * 8);
            ctx.drawImage(
                logo,
                i * span,
                0,
                span,
                logo.height,
                -cell * 0.5,
                -width * 0.15625,
                cell + 0.3,
                width * 0.3125
            );
            ctx.restore();
        }
    }
    if (!step || age >= 0.55) return;
    ctx.save();
    ctx.shadowColor = '#ff9700';
    ctx.shadowBlur = 7;
    const p = age / 0.55;
    for (let i = 0; i < 9; i++) {
        const d = (16 + 32 * p) * (1 - (i % 3) * 0.13);
        const px = 195 + (step - 3) * cell + Math.cos(i * 2.4) * d;
        glint(ctx, px, y + Math.sin(i * 2.4) * d - 9, 3 * (1 - p), 5 * (1 - p), '#ffea8a');
    }
    ctx.restore();
}
