import { drawProduce } from './fruitBook.js';
import { drawSpirit } from './jadeWings.js';
import { glint } from './motifBurst.js';
import { blastPalettes } from './themeBurst.js';
import { leadPal } from './meadowMagic.js';
import { drawEmblem } from './deviceEmblem.js';
import { medals, skills } from '../config/skills.js';
import { line, oval, finish, gradient } from '../../../utils/canvas.js';

const tau = Math.PI * 2;
const pearl = '#fffbd4';
const lanternIcons = [0, 2, 7, 4, 3, 5];

export function icon(ctx, art, skill, x, y, size, time = 0) {
    const { form, kinds } = skill;
    if (art.theme === 'meadow') return drawProduce(ctx, art.produce, leadPal(skill), x, y, size);
    if (art.theme === 'lantern') {
        let kind = lanternIcons[form];
        if (skill.secret || !kinds.includes(kind)) kind = kinds[2];
        return drawProduce(ctx, art.produce, kind, x, y, size);
    }
    if (art.theme !== 'jade') return drawEmblem(ctx, art, skill, x, y, size, time);
    if (skill.secret) return drawProduce(ctx, art.produce, 5, x, y, size);
    if (form === 4 && !kinds.includes(9)) return drawProduce(ctx, art.produce, 4, x, y, size);
    if (form === 0 && !kinds.includes(0)) {
        const flower = kinds.find((k) => k === 2 || k === 4 || k === 11);
        return drawProduce(ctx, art.produce, flower ?? kinds[0], x, y, size);
    }
    if (size > 100 && [0, 1].includes(form)) {
        ctx.save();
        ctx.translate(x, y);
        const scale = size / (form === 0 ? 130 : 209);
        ctx.scale(scale, scale);
        ctx.rotate((form === 1 ? -0.63 : -0.26) + Math.sin(time * 2) * 0.15);
        drawSpirit(ctx, form, time, 1);
        ctx.restore();
        return;
    }
    if (form !== 5 && form !== 0) {
        const kind = [0, 8, 5, 1, 9][form];
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(Math.sin(time * 3) * 0.12);
        drawProduce(ctx, art.produce, kind, 0, 0, size * 1.05);
        ctx.restore();
        return;
    }
    const sheet = art.spirits;
    const w = sheet.width / 3;
    const h = sheet.height / 2;
    // 每格向内取一像素，避免图集在斜切采样时带上相邻角色的高光。
    ctx.drawImage(
        sheet,
        (form % 3) * w + 1,
        Math.floor(form / 3) * h + 1,
        w - 2,
        h - 2,
        x - size / 2,
        y - size / 2,
        size,
        size
    );
}

function aura(ctx, radius, color, alpha) {
    const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, radius);
    glow.addColorStop(0, pearl);
    glow.addColorStop(0.35, color);
    glow.addColorStop(1, color + '00');
    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.fillStyle = glow;
    ctx.fillRect(-radius, -radius, 2 * radius, 2 * radius);
    ctx.restore();
}

// 由三种物件各自带出一道彩色轨迹。材料决定花瓣数、入射角、曲率与尾迹形状。
function orbit(ctx, art, skill, phase, radius) {
    const colors = blastPalettes[art.theme];
    const { kinds, form, rank } = skill;
    for (let j = 0; j < 3; j++) {
        const kind = kinds[j];
        const [, main, light] = colors[kind];
        const angle = (j * tau) / 3 + phase * (1.25 + rank * 0.4) + skill.id * 0.35;
        const length = 1.33 + 0.055 * kind;
        ctx.save();
        ctx.rotate(angle);
        const wave = Math.sin(3 * phase + kind);
        const rx = radius * (0.92 + wave * 0.06);
        const ry = radius * (0.66 + 0.13 * (j % 2));
        const end = (form === 1 ? 0.18 : 0.74) + 0.04 * kind;
        for (let i = 0; i < 3; i++) {
            ctx.beginPath();
            ctx.moveTo(rx, 0);
            for (let n = 1; n <= 21; n++) {
                const t = n / 21;
                const a = -t * length;
                let bend = Math.sin(t * Math.PI) * (9 + i * 5 + kind);
                if (art.theme === 'workshop') bend += n % 2 ? 3 + kind * 0.6 : -4;
                const k = 1 - end * t * t;
                ctx.lineTo((rx + bend) * Math.cos(a) * k, (ry + bend) * Math.sin(a) * k);
            }
            const inks = [main + '70', main, light];
            finish(ctx, null, inks[i], [10, 4.3, 1.6][i]);
        }
        ctx.translate(rx, 0);
        glint(ctx, 0, 0, 10, 19, pearl);
        ctx.rotate(-angle);
        oval(ctx, 0, 0, 14, 14, main, pearl, 1.1);
        drawProduce(ctx, art.produce, kind, 0, 0, 26);
        ctx.restore();
    }
}

function rays(ctx, skill, time, radius, color) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const alpha = ctx.globalAlpha;
    const count = 26 + skill.rank * 10;
    for (let i = 0; i < count; i++) {
        ctx.rotate(tau / count);
        const t = (time * (0.8 + 0.11 * (i % 4)) + i * 0.618) % 1;
        const reach = radius * (0.52 + t * (0.95 + 0.4 * Math.cos(i + skill.id)));
        ctx.globalAlpha = alpha * 0.54 * Math.sin(t * Math.PI);
        if (i % 4 === 1) {
            glint(ctx, reach, 0, 5, 2.6, pearl);
            continue;
        }
        const size = radius * (0.3 + 0.13 * Math.cos(i)) * (1 - t);
        ctx.beginPath();
        ctx.moveTo(reach - size, 0);
        ctx.lineTo(reach, 0.75 + 1.5 * (i % 3));
        ctx.lineTo(reach + size * 0.18, 0);
        finish(ctx, i % 3 ? color : pearl);
    }
    ctx.restore();
}

// 六套轨迹分别使用漩涡、横向斩光、上涌光柱、碎裂、双翼和日冕。
function signature(ctx, form, r, color, time) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    ctx.shadowColor = color;
    ctx.shadowBlur = 7;
    const phase = time * tau;
    if (form === 0) {
        for (let i = 0; i < 5; i++) {
            ctx.rotate(tau / 5);
            ctx.beginPath();
            ctx.arc(0, 0, r * (0.73 + i * 0.08), phase * 0.28, phase * 0.28 + 1.7);
            finish(ctx, null, color + '9f', 1.6 + i * 0.28);
        }
    } else if (form === 1) {
        ctx.rotate(-0.36);
        for (let i = -4; i <= 4; i++) {
            const y = i * 22;
            const x = Math.cos(phase + i * 1.7) * 86;
            line(ctx, [x - 169, y, x + 114, y], color + '84', 4);
            line(ctx, [x - 135, y, x + 146, y], pearl, 0.9);
        }
    } else if (form === 2) {
        for (let i = -4; i <= 4; i++) {
            const x = (i * r) / 4;
            const y = Math.sin(phase + i * 2) * 67;
            const g = gradient(ctx, y - r * 1.45, y + r, color + '00', color + '95');
            ctx.beginPath();
            ctx.moveTo(x - 8, y - r * 1.45);
            ctx.lineTo(x + 6, y - r * 1.45);
            ctx.lineTo(x + 0.3, y + r);
            finish(ctx, g);
            glint(ctx, x, y - r, 2, 18, pearl);
        }
    } else if (form === 3) {
        for (let i = 0; i < 9; i++) {
            ctx.rotate(tau / 9);
            const offset = 11 * Math.cos(phase * 2 + i);
            const path = [
                40,
                0,
                r * 0.72,
                offset,
                r * 0.9,
                offset - 22,
                r * 1.13,
                offset - 17,
                r * 1.4,
                5 + offset
            ];
            line(ctx, path, color + '83', 6);
            line(ctx, path, pearl, 1.25);
        }
    } else if (form === 4) {
        for (const sign of [-1, 1]) {
            ctx.save();
            ctx.scale(sign, 1);
            for (let j = 0; j < 12; j++) {
                const x = r * (1.47 - j * 0.038);
                const y = r * (-1 + j * 0.131 + 0.11 * Math.sin(phase + j * 0.54));
                ctx.beginPath();
                ctx.moveTo(0, 48);
                ctx.quadraticCurveTo(x * 0.6, y + 30, x, y);
                ctx.quadraticCurveTo(x * 0.78, y + 43, 0, 48);
                finish(ctx, color + '41', pearl + 'cc', 0.94);
            }
            ctx.restore();
        }
    } else {
        ctx.rotate(phase * 0.18);
        for (let i = 0; i < 24; i++) {
            ctx.rotate(tau / 24);
            const d = i % 3 ? r * 1.14 : r * 1.42;
            line(ctx, [r * 0.89, -8, d, 0, r * 0.89, 8], i % 3 ? color : pearl, 1.8);
            oval(ctx, r * 0.95, 0, 3, 3, pearl);
        }
        oval(ctx, 0, 0, r * 0.88, r * 0.88, null, '#ffce60', 4);
        oval(ctx, 0, 0, r, r, null, pearl, 1.4);
    }
    ctx.restore();
}

export function crest(ctx, art, skill, x, y, size, time) {
    const { form, rank } = skill;
    const color = skills[art.theme].colors[form];
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size / 246, size / 246);
    aura(ctx, 213, color, 0.77);
    rays(ctx, skill, time, 142, color);
    signature(ctx, form, 126 + 4 * Math.sin(time * 6), color, time);
    orbit(ctx, art, skill, time, 148);
    ctx.shadowColor = medals[rank];
    ctx.shadowBlur = 10 + rank * 3;
    icon(ctx, art, skill, 0, -4, 232, time);
    ctx.restore();
}

export function gild(ctx, name, y, size, ink, x = 195) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.font = '900 ' + size + 'px "STKaiti","KaiTi","Microsoft YaHei",sans-serif';
    ctx.strokeStyle = ink;
    ctx.lineWidth = size * 0.16;
    ctx.shadowColor = '#1008189c';
    ctx.shadowBlur = 6;
    ctx.shadowOffsetY = 3;
    ctx.strokeText(name, x, y);
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;
    const g = gradient(ctx, y - size * 0.5, y + size * 0.52, '#fffde8', '#ffac33');
    g.addColorStop(0.42, '#fff6c4');
    g.addColorStop(0.56, '#ffd56c');
    g.addColorStop(0.88, '#ffdf79');
    ctx.fillStyle = g;
    ctx.fillText(name, x, y);
    ctx.restore();
}
