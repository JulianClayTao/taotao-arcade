import { animate, createTurn } from './turn.js';
import { drawRelay } from './blast.js';
import { positions, platePoint } from './layout.js';
import { jadeAim, aimStart, choosePoint } from './jadeAim.js';
import { castDelta, startCast, advanceCast, castCaption } from './jadeCast.js';
import { createResonance } from './resonance.js';
import { drawCharge } from './skillBook.js';
import { drawOrchard } from './fruitScene.js';
import { createLanternSky } from './lanternSky.js';
import { resolve } from '../utils/board.js';
import { newFusion } from '../utils/fusion.js';
import { skills } from '../config/skills.js';
import { themes } from '../config/themes.js';
import { effectTitle } from '../utils/jadePower.js';
import { box, oval, label, gradient } from '../../../utils/canvas.js';
import { themeStyles } from '../config/themeStyles.js';

const ivory = '#fff9d2';
const initialTime = 60;

// 单独的练习棋盘。中、左、右各留一个同款爆点，其余包裹的位置不对称，方便比较落点。
// 传说技能在中间还能揭开第二对的第三件，演示补齐和正常连爆合在一起的二段觉醒。
function makeBoard(skill, theme) {
    const kind = skill.kinds[2];
    const other = (kind + 1) % 12;
    const third = (kind + 2) % 12;
    const holds = [kind, kind, other, other];
    if (skill.secret && theme === 'workshop') holds.push(third, (third + 1) % 12);
    else if (skill.form === 5) holds.push(third, third);
    else holds.push(third);
    const tray = holds.map((kind, i) => ({ id: 51 + i, kind, hidden: 0, x: 0, y: 0, z: 0 }));
    const tiles = [];
    const options = [];
    for (let x = -3; x <= 3; x++) {
        for (let y = -3; y <= 3; y++) {
            if (x * x + y * y > 9) continue;
            const id = tiles.length + 1;
            const pick = y === 0 && Math.abs(x) % 2 === 0;
            const hidden = y !== 0 && (x >= 0 || y === 1 || y === -1) ? 2 : 0;
            const tile = { id, kind: (kind + 3 + (id % 8)) % 12, x, y, z: 0, hidden };
            if (x === 0 && y === 0) {
                tiles.push({ ...tile, kind: third, hidden: 0 });
                tile.z = 1;
                tile.id = tiles.length + 1;
            }
            if (x === 1 && y === -1) tile.kind = other;
            if (pick) {
                tile.kind = kind;
                options.push(tile);
            }
            tiles.push(tile);
        }
    }
    if (theme !== 'jade') {
        // 留出三个同款爆点，震散类技能另叠高堆，方便比较不同爆点的影响。
        for (const tile of tiles) {
            if (options.includes(tile)) continue;
            tile.shiftX = Math.sin(tile.id * 4.5) * 0.2;
            tile.shiftY = Math.cos(tile.id * 3.1) * 0.17;
        }
        if (skills[theme].actions[skill.form] === 1) {
            for (const [x, y] of [
                [-2, -1],
                [-1, 1],
                [1, -1],
                [2, 1]
            ]) {
                for (let z = 1; z <= 2; z++) {
                    const id = tiles.length + 1;
                    const item = (kind + 3 + (id % 8)) % 12;
                    tiles.push({
                        id,
                        x,
                        y,
                        z,
                        kind: item,
                        hidden: 0,
                        shiftX: 0.25 * z,
                        shiftY: -0.12 * z
                    });
                }
            }
        }
    }
    return { board: { tiles, tray, level: 1, blastSeed: 51 }, options };
}

function footer(ctx, layout, active, style) {
    const y = layout.toolY;
    for (const [i, title] of ['返回图谱', '重新选点'].entries()) {
        const x = 106 + i * 178;
        box(
            ctx,
            x - 79,
            y - 22,
            158,
            44,
            22,
            gradient(ctx, y - 22, y + 22, style.rim, style.ink),
            '#ffe39d',
            1.6
        );
        label(ctx, title, x, y, 16, i && active ? '#ffe69e' : ivory, 900);
    }
}

export function createPractice(skill, art, play, vibrate) {
    const { theme } = art;
    const lantern = theme === 'lantern';
    const { effects, awakening, secret } = skills[theme];
    const materials = skill.kinds.map((kind) => themes[theme].items[kind]).join(' + ');
    const intro = skill.secret
        ? materials + ' · ' + secret.bonus
        : effects[skill.form] + ' · 即将演示中间爆点';
    const style = themeStyles[theme];
    const room = {
        ...art,
        energy: { ...art.energy, time: 0, progress: 0.33 },
        resonance: lantern ? createLanternSky(play) : createResonance(theme)
    };
    let board, options, press, cast, summary, preview, auto;
    let time = 0;
    const state = { practice: true, theme, pouring: 1.13, turn: null };

    function reset(first = false) {
        ({ board, options } = makeBoard(skill, theme));
        state.board = board;
        state.turn = null;
        state.fusion = { ...newFusion(theme), pending: skill.kinds.slice(0, 2) };
        state.left = initialTime;
        state.freeze = 0;
        summary = '';
        press = cast = null;
        preview = jadeAim(
            board,
            options[1],
            state.fusion,
            options.map((p) => p.id)
        );
        auto = first;
        room.energy.power = 0;
        room.energy.angle = 0;
        room.energy.festival = 0;
        room.resonance.clear();
    }

    function launch(tile) {
        const result = resolve(board, tile, state.fusion);
        state.turn = createTurn(board, result, []);
        preview = null;
        auto = false;
    }

    function emit(type, p, index, skillSound = false) {
        if (type === 'contact') {
            play('bodyKnock', index);
            vibrate?.(16 + index * 6);
        } else if (type === 'impact') {
            const turn = state.turn;
            const step = turn.result.steps[turn.index];
            if (step.power) {
                cast = startCast(step, play);
                turn.power = step.power;
                summary = effectTitle(step.power);
            } else if (index === 3 && skill.form === 5) {
                cast = startCast({ power: turn.power, tile: step.tile }, play, true);
                summary = '三连爆 · ' + awakening;
            }
            if (step.fusion) state.fusion = step.fusion;
            if (!skillSound || !lantern)
                room.resonance.emit(p.x, p.y, p.tile.kind, index, step.power?.skill.form);
            if (!skillSound) play(index > 1 ? 'slam' : 'hit', index, p.tile.kind);
        } else if (type === 'collapse') play('pileRush', index);
        else if (type === 'drop') play('land', index);
        else if (type === 'reward' && lantern) play('combo', index);
        else if (['flip', 'bump', 'sweep'].includes(type)) play(type, index);
    }

    function hit(layout, p) {
        if (Math.hypot(p.x - 366, p.y - 20) < 23) return 'back';
        if (Math.abs(p.y - layout.toolY) < 28) return p.x < 195 ? 'back' : 'retry';
        if (state.turn || summary) return null;
        return options.find((tile) => {
            const pos = platePoint(tile, layout);
            return Math.hypot(pos.x - p.x, pos.y - p.y) < 33;
        });
    }

    reset(true);
    return {
        hit(layout, p) {
            return hit({ ...layout, level: 1, spin: 0 }, p);
        },
        input(event, layout, p) {
            const view = { ...layout, level: 1, spin: 0 };
            if (event.type === 'cancel') {
                press = null;
                return;
            }
            if (event.type === 'down') {
                const target = hit(view, p);
                auto = false;
                if (!target) return;
                if (target === 'back' || target === 'retry') {
                    press = target;
                    return;
                }
                press = aimStart(board, target, p, state.fusion, options);
                preview = press.preview;
                play('aim');
                return;
            }
            if (!press) return;
            if (typeof press === 'string') {
                if (event.type !== 'up') return;
                const id = press;
                press = null;
                if (hit(view, p) !== id) return;
                if (id === 'back') return id;
                reset();
                return id;
            }
            const next = choosePoint(press, view, p);
            if (next && next !== press.tile) {
                play('aim');
                vibrate?.(5);
            }
            press.tile = next;
            preview = jadeAim(board, next, state.fusion, press.ids);
            if (event.type === 'up') {
                press = null;
                if (next) launch(next);
            }
        },
        draw(ctx, layout, produce, dt) {
            time += dt;
            if (auto && time > 1.15) launch(options[1]);
            // 试招第一排显示技能名称，计时器与停表特效一起落到第二排。
            const view = { ...layout, level: 1, spin: 0, clockY: layout.meterY };
            room.energy.time = time;
            room.energy.power *= Math.exp(-dt * 3.5);
            if (lantern) room.energy.festival *= Math.exp(-dt * 2.25);
            const turn = state.turn;
            if (!turn && summary) {
                if (state.freeze > 0) state.freeze = Math.max(0, state.freeze - dt);
                else state.left = Math.max(0, state.left - dt);
            }
            const frame = turn
                ? animate(turn, view, castDelta(cast, dt), emit)
                : { poses: positions(state.board, view) };
            const scene = cast ? advanceCast(cast, view, dt, room, play, vibrate) : null;
            if (scene?.t >= 1) cast = null;
            drawOrchard(
                ctx,
                state,
                view,
                room,
                produce,
                frame.poses,
                time,
                preview,
                frame.focus,
                dt,
                scene
            );
            if (frame.relay) drawRelay(ctx, frame.poses, frame.relay);
            if (frame.done) {
                state.board = turn.result.board;
                state.freeze = turn.power.seconds;
                state.turn = null;
            }
            if (!turn && !summary && !preview) {
                for (const tile of options) {
                    const pos = platePoint(tile, view);
                    oval(ctx, pos.x, pos.y, 29, 29, null, '#ffeb78', 3);
                }
            }
            drawCharge(ctx, state, view, room, scene);
            box(ctx, 111, 4, 155, 34, 17, style.ink, '#ffdb85', 1.5);
            label(ctx, '试招 · ' + skill.name, 189, 21, 16, ivory, 900);
            const y = (view.cy + view.ry + view.trayY - 36 + (lantern ? 29 : 0)) / 2;
            if (scene) castCaption(ctx, view, scene.power, scene.awakened);
            else if (press?.tile && preview?.power) castCaption(ctx, view, preview.power);
            else {
                let action = summary;
                if (!action) action = auto ? intro : '按住金圈滑动换点，松手释放';
                const small = action.length > 16;
                if (lantern || small)
                    box(ctx, 28, y - 16, 334, 32, 16, style.ink + 'f5', style.trim, 1.3);
                label(
                    ctx,
                    action,
                    195,
                    y,
                    small ? 13 : 16,
                    lantern || small ? ivory : style.ink,
                    900
                );
            }
            footer(ctx, view, summary, style);
        }
    };
}
