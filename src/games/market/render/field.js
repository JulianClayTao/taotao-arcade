import { gold, mist, cream, circle, sprite, diamond, lettering } from './ornaments.js';
import { field, goalText, waveCount } from '../utils/board.js';
import { guide, meter, drumWidth } from '../utils/rules.js';
import { skills } from '../config/levels.js';
import { box, line, label, gradient } from '../../../utils/canvas.js';

const tint = {
    jade: '#62ffd7',
    blue: '#66cfff',
    red: '#ff6745',
    amber: '#ffb83b',
    gold: '#ffd35e',
    white: '#ecffff',
    purple: '#db99ff'
};

function glow(ctx, x, y, r, center) {
    const color = ctx.createRadialGradient(x, y, 0, x, y, r);
    color.addColorStop(0, center);
    color.addColorStop(1, 'rgba(240,170,40,0)');
    ctx.fillStyle = color;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
}

function header(ctx, round, art) {
    ctx.fillStyle = gradient(ctx, 0, 83, '#00151ae6', '#00141850');
    ctx.fillRect(12, 0, 376, 83);
    let title = `${round.index + 1}  ${round.name}`;
    if (round.mode === 'endless') title = '无尽模式';
    if (round.mode === 'rogue') title = `试炼  ${round.index + 1}/${waveCount}`;
    lettering(ctx, title, 23, 31, 16, gold, 'left');
    lettering(ctx, round.score, 204, 29, 29, cream);
    sprite(ctx, art, 'ball', 289, 29, 14);
    label(ctx, `× ${round.spares}`, 313, 30, 14, cream);
    const fraction = meter(round);
    const hot = round.fever > 0;
    box(ctx, 24, 57, 211, 17, 8, '#001316', '#a58250', 1);
    if (fraction > 0) {
        const fill = hot ? '#198995' : '#b74a23';
        const length = Math.max(10, fraction * 207);
        box(ctx, 26, 59, length, 13, 6, gradient(ctx, 59, 72, hot ? '#56d9d4' : '#ffbc46', fill));
    }
    let text = '千响';
    if (hot) text = `千响 · ${round.fever.toFixed(1)}s`;
    else if (fraction === 1) text = '接珠触发千响';
    label(ctx, text, 130, 65.5, 11, cream);
    label(ctx, goalText(round), 311, 66, 14, cream);
}

function bells(ctx, r, art) {
    for (const bell of r.bells) {
        const { kind, x, y, size } = bell;
        if (kind === 'gold') {
            const active = r.time - bell.flash < 0.8;
            glow(ctx, x, y, size * 2.2, active ? '#fff9da' : '#f5a5289c');
            circle(
                ctx,
                x,
                y,
                size + 3 + Math.sin(r.time * 4),
                null,
                active ? cream : '#ffcf65',
                1.35
            );
        }
        sprite(ctx, art, kind, x, y, size * 2.11);
        if (bell === r.boss) {
            box(ctx, x - 25, y + size - 3, 50, 17, 8, '#471709', '#f6c463', 1);
            label(ctx, `${bell.hp} / ${r.target}`, x, y + size + 5, 11, cream);
        }
    }
}

function shatter(ctx, event, age) {
    const { x, y, kind } = event;
    if (age < 0.17) glow(ctx, x, y, 29, tint[kind]);
    for (let i = 0; i < 7; i++) {
        const angle = i * 2.4 + x + y / 2;
        const distance = (26 + 4 * i) * Math.sqrt(age * 2);
        const px = x + Math.cos(angle) * distance;
        const py = y + Math.sin(angle) * distance + age * age * 139;
        const size = (1 - age) * 5;
        ctx.beginPath();
        ctx.moveTo(px - size, py);
        ctx.lineTo(px + size * Math.cos(angle + age * 14), py - size);
        ctx.lineTo(px + size / 2, py + size);
        ctx.closePath();
        ctx.fillStyle = i % 3 ? tint[kind] : cream;
        ctx.fill();
    }
}

function effects(ctx, state) {
    for (const event of state.fx) {
        const age = state.time - event.start;
        const { type, x, y } = event;
        ctx.globalAlpha = Math.max(0, 1 - age / 0.6);
        if (type === 'shatter') shatter(ctx, event, age);
        if (type === 'burst' || type === 'gold' || type === 'fever') {
            const color = type === 'burst' ? '#ff7143' : '#ffd369';
            const radius = 10 + age * (type === 'fever' ? 1050 : 186);
            if (age < 0.19) glow(ctx, x, y, 73, color);
            circle(ctx, x, y, radius, null, color, 3.5 - age * 5);
            circle(ctx, x, y, radius * 0.88, null, cream, 1.3);
        }
        if (type === 'bolt') {
            const mx = (x + event.toX) / 2;
            const my = (y + event.toY) / 2;
            const path = [x, y, mx + 9, my - 8, mx - 6, my + 5, event.toX, event.toY];
            line(ctx, path, '#7a91ff', 5);
            line(ctx, path, '#efffff', 1.6);
        }
        if (type === 'drum' && age < 0.29) {
            glow(ctx, x, y, 40, '#ffe479');
            circle(ctx, x, y, 8 + age * 88, null, cream, 1.2);
            if (event.kind === 'perfect') lettering(ctx, '正中', x, y - 25 - age * 90, 15, gold);
        }
    }
    ctx.globalAlpha = 1;
}

function projectiles(ctx, r, art) {
    const hot = r.fever > 0;
    const length = hot ? 42 : 30;
    for (const ball of r.balls) {
        const { x, y, dx, dy, charged } = ball;
        const tx = x - dx * length,
            ty = y - dy * length;
        const tint = ctx.createLinearGradient(tx, ty, x, y);
        tint.addColorStop(0, 'rgba(255,151,19,0)');
        const trail = charged ? '#ffca60' : '#f68c2ba8';
        tint.addColorStop(1, hot ? '#aefffb' : trail);
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.lineTo(x - dy * 5, y + dx * 5);
        ctx.lineTo(x + dy * 5, y - dx * 5);
        ctx.closePath();
        ctx.fillStyle = tint;
        ctx.fill();
        if (charged) circle(ctx, x, y, 8, '#ffbc4930', hot ? '#a4ffff' : '#fff0a8', 1);
        sprite(ctx, art, 'ball', x, y, 13.5);
    }
}

function countdown(ctx, state, art) {
    const { round: r, time } = state;
    const age = time - state.flash;
    if (age < 1) {
        ctx.globalAlpha = Math.min(1, (1 - age) * 3);
        glow(ctx, 200, 395, 100, '#ff761794');
        sprite(ctx, art, 'logo', 200, 395, 146 + age * 36);
        ctx.globalAlpha = 1;
    }
    if (r.combo >= 3 && r.phase === 'live') {
        const pulse = 1 + Math.max(0, 0.16 - (r.time - r.lastHit));
        lettering(ctx, `${r.combo} 连击`, 200, 503, 22 * pulse, gold);
    }
    if (state.endTime !== null && r.phase === 'won') {
        const progress = Math.min(1, (time - state.endTime) * 2);
        for (let i = 0; i < 3; i++) {
            const x = 54 + i * 146,
                y = 248 + (i % 2) * 119;
            for (let n = 0; n < 24; n++) {
                const a = n * 2.4;
                const d = (50 + n * 3) * progress;
                diamond(
                    ctx,
                    x + d * Math.cos(a),
                    y + d * Math.sin(a) + progress * progress * 15,
                    4,
                    n % 3 ? gold : mist
                );
            }
        }
    }
}

function ready(ctx, state, art) {
    const r = state.round;
    const { dots, target } = guide(r);
    for (const { x, y } of dots) circle(ctx, x, y, 1.9, cream);
    if (target) circle(ctx, target.x, target.y, target.size + 4, null, cream, 1.3);
    glow(ctx, r.x, 605, 23, '#ffbc41ac');
    sprite(ctx, art, 'ball', r.x, field.drum - field.radius, 15);
    if (state.aiming) return;
    let text = '击中紫铃，一次散出六颗珠';
    if (r.pattern === 2) text = '击中红铃，引爆周围的风铃';
    if (r.goal === 'gold') text = '用发射或接回的光珠敲金钟';
    if (r.mode === 'endless') text = '别让风铃越过红线';
    if (r.time > 0) text = '补发机会 · 进度保留';
    box(ctx, 73, 508, 254, 36, 18, '#042029ee', '#c9a462', 1);
    label(ctx, text, 200, 526, 15, cream);
}

export function fieldView(ctx, state, art) {
    const r = state.round;
    ctx.save();
    ctx.beginPath();
    ctx.rect(field.left, field.top, field.right - field.left, 580);
    ctx.clip();
    if (r.mode === 'endless') {
        for (let x = 18; x < 384; x += 12)
            line(ctx, [x, field.danger, x + 6, field.danger], '#ff735b', 1.6);
    }
    bells(ctx, r, art);
    const width = drumWidth(r);
    const squeeze = Math.max(0, 1 - (r.time - r.bounce) * 7);
    const height = width * 0.31 - 6 * squeeze;
    sprite(ctx, art, 'drum', r.x, field.drum + height * 0.33 + 3 * squeeze, width, height);
    effects(ctx, state);
    countdown(ctx, state, art);
    if (r.phase === 'ready') ready(ctx, state, art);
    else projectiles(ctx, r, art);
    ctx.restore();
    header(ctx, r, art);
    const waiting = r.phase === 'ready';
    let hint = '左右滑动接珠  ·  鼓边斜弹';
    if (r.powers.length) hint = r.powers.map((id) => skills[id].name).join('  ·  ');
    if (waiting) hint = '拖动瞄准  ·  松手发射';
    if (!waiting && r.mode === 'endless')
        hint = `坚持 ${Math.floor(r.time)} 秒   ·   击碎 ${r.broken} 只铃`;
    box(ctx, 50, 663, 300, 28, 14, '#001a23a6');
    label(ctx, hint, 200, 677, 13, cream, 500);
}
