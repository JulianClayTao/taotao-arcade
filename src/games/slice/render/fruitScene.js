import { clipBowl, glassView, drawGlassBase, drawGlassFront } from './glass.js';
import { positions } from './layout.js';
import { fruitItem } from './produce.js';
import { drawFruitHud } from './fruitHud.js';
import { moveJade, castCaption, drawJadeAim } from './jadeCast.js';
import { jadeSky, jadeScene } from './jadeScene.js';
import { lanternMagic } from './lanternMagic.js';
import { orchardSky, orchardMagic } from './orchardMagic.js';
import { workshopSky, workshopMagic } from './workshopMagic.js';
import { themes, introItems } from '../config/themes.js';
import { missionText } from '../utils/mission.js';
import { line, oval, label } from '../../../utils/canvas.js';
import { themeStyles } from '../config/themeStyles.js';

// 实战、试招和通关共用同一组场景层。灯市的常驻夜空由烟花实例更新。
export const skillScenes = {
    jade: { sky: jadeSky, draw: jadeScene },
    orchard: { sky: orchardSky, draw: orchardMagic },
    workshop: { sky: workshopSky, draw: workshopMagic },
    lantern: { draw: lanternMagic }
};

// 大厅中跃起的物件回到本局实际的三个起手爆点。
const featured = [5, 27, 17];
const mix = (a, b, t) => a + (b - a) * t;

export function ease(value) {
    const t = Math.min(1, Math.max(0, value));
    return t * t * (3 - 2 * t);
}

function background(ctx, art, layout, t, dt) {
    if (art.theme === 'lantern') {
        const mode = t < 1 ? 'lobby' : 'play';
        art.resonance.draw(ctx, layout, dt, art.energy, mode, art.table);
        return;
    }
    const h = layout.height;
    ctx.save();
    if (t < 1) {
        const scale = 1 + 0.14 * t;
        ctx.drawImage(art.hall, 195 * (1 - scale), -h * t * 0.14, 390 * scale, h * scale);
    }
    if (t > 0) {
        ctx.globalAlpha = ease((t - 0.07) / 0.62);
        const scale = 1 + 0.17 * (1 - t);
        ctx.drawImage(
            art.table,
            195 * (1 - scale),
            -h * (scale - 1) * 0.93,
            390 * scale,
            h * scale
        );
    }
    ctx.restore();
    art.resonance.draw(ctx, layout, dt, art.produce);
}

function entryItems(board, layout, v, time, launch, touch, theme) {
    const items = [];
    const poses = positions(board, layout);
    const solid = theme !== 'orchard';
    const lantern = theme === 'lantern';
    let n = 0;
    const start = launch === null ? 0 : launch;
    for (const p of poses.values()) {
        const item = fruitItem(p, layout);
        const id = p.tile.id;
        const hero = featured.indexOf(id);
        const seed = Math.cos(id * 18.3);
        const wobble = Math.sin(time * 2.5 + id);
        const drift = touch > 0 ? Math.sin(touch * Math.PI) * Math.cos(id * 2.45) : 0;
        const row = Math.floor(n / 8);
        const a = (Math.PI * 2 * ((n % 8) + row * 0.42)) / 8 + 0.21 + (lantern ? seed * 0.33 : 0);
        const size = hero >= 0 ? 85 : 115 + seed * 10;
        const radius = solid ? 131 - row * 21 : 76 + row * 28;
        let x = Math.sin(a) * radius;
        let z = Math.cos(a) * radius;
        const tier = solid
            ? layout.height * (0.013 + row * 0.04)
            : -v.depth * (0.727 - row * 0.285);
        let height = tier + seed * 7 + drift * 18 + wobble * 1.45;
        if (lantern) {
            x += Math.sin(id * 13.32) * 16;
            height += Math.cos(id * 9.27) * 14;
        }
        if (hero >= 0) {
            const side = hero - 1;
            x = side * (63 + wobble * 4 + drift * 6);
            z = 12;
            const peak = solid ? 0.186 : 0.116;
            const shoulder = solid ? 0.135 : 0.051;
            height = layout.height * (side ? shoulder : peak) + wobble * 5 + drift * 21;
        } else n++;
        // 先绕碗抬升，再让物件沿弧线进入各自的支撑点，落地弹起后归位。
        const u = Math.min(1, Math.max(0, (start - 0.2 - 0.045 * (id % 5)) / 0.89));
        const travel = ease(u);
        const lift = 4 * u * (1 - u);
        const bounce = Math.max(0, 1 - (start - 1.09 - 0.045 * (id % 5)) / 0.24);
        const hop = u >= 1 ? Math.sin(Math.PI * bounce) * bounce : 0;
        const turn = v.t * 0.43;
        const px = x * Math.cos(turn) - z * Math.sin(turn);
        const pz = x * Math.sin(turn) + z * Math.cos(turn);
        const wx = mix(px, p.x - 195, travel);
        const wz = mix(pz, p.y - layout.cy, travel);
        const wy = mix(height, -v.depth * 0.45 + p.z * 0.42, travel) + lift * (34 + seed * 28);
        const close = 1 + Math.sin(v.t * Math.PI) * 0.065;
        item.x = 195 + wx * close;
        item.y = v.y + (wz * v.top - wy * v.side) * close - 18 * hop;
        item.z = mix(wz * v.side + wy * v.top + (hero >= 0 ? 260 : 0), p.z, travel);
        item.size = mix(size, item.size, travel) * close * (1 + 0.09 * lift + 0.15 * hop);
        item.rz =
            mix(
                seed * (lantern && hero < 0 ? 1.22 : 0.34) + wobble * 0.04 + drift * 0.18,
                item.rz,
                travel
            ) +
            seed * lift * 0.76;
        item.rx += lift * 1.12 + wobble * 0.27 * (1 - travel);
        item.ry += seed * lift * 0.85;
        item.roll = lift * 2.2;
        item.squash = 0.1 * hop;
        // 大厅陈列与包裹的谜底无关。各自起飞时错峰翻转，在侧面对着镜头时换图。
        if (u < 0.44) {
            let display = item.index;
            if (p.tile.hidden) display = [10, 11, 6, 3, 9, 7][id % 6];
            if (theme !== 'orchard') {
                display =
                    hero < 0 ? (n + row) % themes[theme].items.length : themes[theme].samples[hero];
                if (hero === 1 && !lantern) display = 6;
            }
            if (display !== item.index) {
                const flip = ease(u / 0.44);
                const edge = Math.abs(Math.cos(Math.PI * flip));
                item.size *= 0.1 + edge * 0.9;
                item.rz += (1 - edge) * seed * 0.98;
                if (flip < 0.5) item.index = display;
            }
        }
        items.push(item);
    }
    return items.sort((a, b) => a.z - b.z);
}

function atmosphere(ctx, h, time, fade, theme) {
    ctx.save();
    ctx.globalAlpha = fade;
    for (let i = 0; i < 18; i++) {
        const t = (time * 0.52 + i * 0.43) % 1;
        const side = i % 2 ? 1 : -1;
        const x = 195 + side * (34 + t * (51 + (i % 6) * 11));
        const y = h * 0.348 - (20 + (i % 5) * 11) * 4 * t * (1 - t);
        const size = 1 + Math.sin(t * Math.PI) * 2;
        if (theme === 'jade') {
            const angle = t * Math.PI * 2 + i;
            const drop = h * (0.15 + t * 0.27);
            oval(
                ctx,
                x + Math.sin(angle) * 16,
                drop,
                size * 2.3,
                size,
                '#ff9abec4',
                '#fff4e0',
                0.5,
                angle
            );
            continue;
        }
        if (theme === 'workshop') {
            const flare = Math.sin(t * Math.PI) * 3;
            line(ctx, [x - flare, y, x + flare, y], '#ffdc62', 1.2);
            line(ctx, [x, y - flare * 1.8, x, y + flare * 1.8], '#fff8d0', 1.4);
            continue;
        }
        oval(ctx, x, y, size, size * 1.1, '#ffe39770', '#fff7cead', 0.8);
        oval(ctx, x - 1, y - 1, size * 0.47, size * 0.47, '#fff');
    }
    ctx.restore();
}

export function drawOpening(ctx, layout, art, produce, board, time, launch, touch, dt, press) {
    const t = ease(((launch || 0) - 0.04) / 1.25);
    const v = glassView(layout, t, art.theme);
    art.energy.progress = 0;
    background(ctx, art, layout, t, dt);
    drawGlassBase(ctx, v, art.theme, art.energy);
    const items = entryItems(board, layout, v, time, launch, touch, art.theme);
    if (press?.item) {
        const item = items.find((other) => other.tile === press.item.tile);
        if (item) {
            const down = ease((time - press.time) / 0.066);
            item.size *= 1 - themes[art.theme].touch.press * down;
            item.y += 4 * down;
            item.glow = 0.52 * down;
            if (art.theme === 'orchard') item.squash = 0.12 * down;
        }
    }
    ctx.save();
    if (t < 0.57) clipBowl(ctx, v);
    produce.draw(ctx, items, layout.height);
    ctx.restore();
    drawGlassFront(ctx, v, art.theme, art.energy);
    if (layout.lantern) art.resonance.trails(ctx, layout);
    else if (t < 0.35) atmosphere(ctx, layout.height, time, 1 - t / 0.35, art.theme);
}

function ring(ctx, item, time, color = '#ffef5f') {
    const r = item.size * 0.381;
    ctx.save();
    ctx.shadowColor = color;
    ctx.shadowBlur = 9;
    oval(ctx, item.x, item.y, r, r, null, color, 2.3 + Math.sin(time * 6) * 0.5);
    oval(ctx, item.x, item.y, r + 1, r + 1, null, '#ffffffd9', 1.1);
    ctx.restore();
}

// 两件飞回爆点的最后一段才收光，三束高光和碰撞使用同一个回合时钟。
function gather(ctx, turn, poses, theme) {
    const t = turn.age / turn.impact;
    if (t <= 0.38 || t >= 1) return;
    const step = turn.result.steps[turn.index];
    const p = poses.get(step.tile.id);
    if (!p) return;
    const style = themeStyles[theme];
    const u = (t - 0.38) / 0.62;
    const radius = 26 + 51 * (1 - u * u);
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(u * 0.83);
    ctx.lineCap = 'round';
    ctx.shadowColor = style.shine;
    ctx.shadowBlur = 8;
    ctx.globalAlpha = 0.93 * ease(u * 3);
    for (let i = 0; i < 3; i++) {
        ctx.rotate((2 * Math.PI) / 3);
        ctx.beginPath();
        ctx.arc(0, 0, radius, -0.69 * u, 0.43);
        ctx.strokeStyle = style.shine;
        ctx.lineWidth = 1 + 3 * u;
        ctx.stroke();
        const r = radius * 0.91;
        oval(ctx, r, radius * 0.415, 1.5 + 2 * u, 2 + 4 * u, '#fffef1', null, 0, 0.43);
    }
    ctx.restore();
}

function aim(ctx, preview, poses, time) {
    const p = poses.get(preview.center);
    const r = (preview.high ? 114 : 91) + Math.sin(time * 5) * 2;
    ctx.save();
    ctx.translate(p.x, p.y);
    const glow = ctx.createRadialGradient(0, 0, r * 0.5, 0, 0, r);
    glow.addColorStop(0, '#ff9a0000');
    glow.addColorStop(1, '#ffc40025');
    ctx.shadowColor = '#ff8800';
    ctx.shadowBlur = 9;
    oval(ctx, 0, 0, r, r, glow, '#ffce10', 3);
    oval(ctx, 0, 0, r, r, null, '#fffeda', 1.3);
    ctx.lineCap = 'round';
    for (let i = 0; i < 4; i++) {
        ctx.rotate(Math.PI / 2);
        line(ctx, [r - 6, 0, r + 6, 0], '#fffed9', 3.5);
    }
    ctx.restore();
    if (preview.focus != null) {
        const focus = poses.get(preview.focus);
        oval(ctx, focus.x, focus.y, 26, 26, null, '#80fff6', 2.6);
    }
}

export function drawOrchard(
    ctx,
    state,
    layout,
    art,
    produce,
    poses,
    time,
    preview,
    focus,
    dt,
    cast
) {
    const v = glassView(layout, 1, art.theme);
    if (layout.lantern) {
        const { turn, board } = state;
        const live = turn?.bodies ? turn.result.steps[turn.index].board : turn?.board || board;
        const left = live.tiles.length + live.tray.length;
        // 首关九组、挑战四十三组。转场时保留已点亮的灯，撤回按棋盘回退。
        if (!state.practice) art.energy.progress = 1 - (left + (live.level ? 0 : 129)) / 156;
    }
    background(ctx, art, layout, 1, dt);
    if (cast) {
        skillScenes[art.theme].sky?.(ctx, cast, layout, art);
        moveJade(poses, cast, layout);
    }
    drawGlassBase(ctx, v, art.theme, art.energy);
    drawFruitHud(ctx, state, layout, art.logo);
    const items = [];
    const highlights = [];
    const { board, guide, turn, reveal } = state;
    const active = !state.screen && !turn && !reveal && state.pouring > 0.78;
    const pairs = new Set();
    for (const tile of board.tray) {
        if (board.tray.some((t) => t.kind === tile.kind && t !== tile)) pairs.add(tile.id);
    }
    for (const p of poses.values()) {
        const item = fruitItem(p, layout);
        // 玉石和金属的形变比水果硬，包裹的弹性不受内部物件影响。
        if (item.index !== themes[art.theme].items.length && art.theme !== 'orchard') {
            item.squash *= art.theme === 'jade' ? 0.35 : 0.16;
        }
        const id = p.tile.id;
        const choice = preview ? preview.center === id : id === guide;
        if (active && (choice || (pairs.has(id) && p.z === 10))) {
            // 金圈目标浮到堆顶，绘制和点选共用排序。只调整本帧层级，保留包裹和爆点预览。
            if (choice && !preview && board.tiles.includes(p.tile)) item.z = 250;
            item.glow = Math.max(item.glow, choice ? 0.78 : 0.38);
            highlights.push(item);
        }
        if (p.shadow > 1) {
            const r = item.size * 0.28;
            oval(ctx, p.x, p.y + p.shadow, r, r * 0.6, '#54160735');
        }
        items.push(item);
    }
    items.sort((a, b) => a.z - b.z);
    produce.draw(ctx, items, layout.height);
    drawGlassFront(ctx, v, art.theme, art.energy);
    for (const item of highlights) ring(ctx, item, time);
    if (turn && !turn.bodies) gather(ctx, turn, poses, art.theme);
    if (preview) aim(ctx, preview, poses, time);
    if (preview?.power) drawJadeAim(ctx, preview, poses, time);
    if (layout.lantern) art.resonance.trails(ctx, layout);
    if (cast) skillScenes[art.theme].draw(ctx, cast, layout, poses, art, produce);
    if (focus && !cast) ring(ctx, fruitItem(focus, layout), time, '#ffcc37');
}

function instructions(theme) {
    const [a, b, c] = introItems(theme);
    const [first, second, third] = themes[theme].units;
    return [
        '先收两' + first + a,
        '再点一' + first + a,
        '接着收两' + second + b,
        '再点一' + second + b,
        '现在收三' + third + c,
        '再来一' + third + c,
        '按住金圈' + c + '，预览爆点'
    ];
}

const tutorial = {};
for (const key of Object.keys(themes)) tutorial[key] = instructions(key);

export function drawFruitTip(ctx, state, layout, preview, memory, cast) {
    if (state.screen) return;
    if (preview?.power) {
        castCaption(ctx, layout, preview.power);
        const y = layout.cy + layout.ry;
        const hint = preview.alternatives.length > 1 ? '滑向另一个金圈换点' : '滑到空白处取消';
        label(
            ctx,
            hint,
            195,
            y + (layout.lantern ? 21 : 10),
            12,
            layout.lantern ? '#fff3be' : '#024842',
            800
        );
        return;
    }
    if (cast && !memory?.glow) return castCaption(ctx, layout, cast.power, cast.awakened);
    const y = (layout.cy + layout.ry + layout.trayY - 36 + (layout.lantern ? 29 : 0)) / 2;
    const { board, turn, notice, intro, reveal } = state;
    const { noun, cover } = themes[state.theme];
    const { ink, paper } = themeStyles[state.theme];
    const color = layout.lantern ? '#ffeaac' : ink;
    let text = '三个相同的' + noun + '就能引爆';
    let detail = '';
    if (board.tray.length) text = '点' + cover + '揭晓，物件直接入槽';
    if (board.tray.some((t) => board.tray.some((u) => u !== t && u.kind === t.kind)))
        text = '按住第三个' + noun + '选择爆点';
    if (board.tray.length === 6) text = '只剩一格，先凑齐三个';
    if (intro) text = tutorial[state.theme][board.tray.length] || text;
    else if (state.revivePath?.length)
        text = '跟着金圈消一组 · 还差 ' + state.revivePath.length + ' 个';
    else if (state.guide) text = '试试金圈里的' + noun;
    if (notice) text = notice;
    if (board.level === 1) detail = missionText(state);
    if (preview) {
        text =
            preview.alternatives?.length > 1
                ? '滑向另一金圈换点 · 松手引爆'
                : '松手引爆  ·  滑开取消';
        detail = preview.dark ? '范围内有 ' + preview.dark + ' 个' + cover : '';
    } else if (reveal) {
        text = reveal.shown ? cover + '打开了' : '揭晓神秘' + noun;
        detail = '';
    } else if (turn) {
        text = turn.index ? '连锁引爆！' : '三合一，引爆！';
        if (memory?.glow > 0.13) text = '记住青圈里的' + noun + '和落点';
        detail = '';
    }
    const room = layout.trayY - 36 - layout.cy - layout.ry;
    if (room < 48) detail = '';
    ctx.save();
    ctx.shadowColor = layout.lantern ? '#140302' : paper;
    ctx.shadowBlur = 4;
    label(ctx, text, 195, y - (detail ? 8 : 0), 16.5, color, 900);
    if (detail) label(ctx, detail, 195, y + 11, 12.5, color, 700);
    ctx.restore();
}
