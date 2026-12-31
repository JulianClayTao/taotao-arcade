import { glassView, drawGlassBase, drawGlassFront } from './glass.js';
import { finaleAt, drawVictory, posterCanvas } from './victory.js';
import { smooth, startCast, advanceCast } from './jadeCast.js';
import { createResonance } from './resonance.js';
import { sampleSkill, skillBookAt, drawSkillBook } from './skillBook.js';
import { skillScenes } from './fruitScene.js';
import { createLanternSky } from './lanternSky.js';
import { createPractice } from './jadePractice.js';
import { skills } from '../config/skills.js';
import { themes } from '../config/themes.js';
import { game } from '../../../config/games.js';

// 谢幕独立持有背景波纹和容器能量，图谱重播不会推进原对局。
function curtain(ctx, layout, art, produce, show, dt, play, vibrate) {
    const { theme } = art;
    const lantern = theme === 'lantern';
    if (!show.energy) {
        show.energy = { ...art.energy, power: 0, progress: 1, festival: 0, time: 0 };
        show.art = { ...art, energy: show.energy, resonance: show.resonance };
    }
    const { energy, resonance, hero } = show;
    energy.time += dt;
    energy.power *= Math.exp(-dt * 4);
    const frame = show.intro < 1 ? advanceCast(hero, layout, dt, show, play, vibrate) : null;
    if (frame) show.intro = frame.t;
    if (lantern) {
        energy.festival = smooth((show.intro - 0.17) * 3);
        resonance.draw(ctx, layout, dt, energy, 'victory', art.table);
    } else {
        ctx.drawImage(art.table, 0, 0, 390, layout.height);
        resonance.draw(ctx, layout, dt, art.produce);
    }
    if (!frame) return;
    const scene = skillScenes[theme];
    scene.sky?.(ctx, frame, layout, show.art);
    const tilt = lantern ? smooth((frame.t - 0.18) * 1.9) : 0;
    const v = glassView(layout, 1 - tilt * 0.67, theme);
    if (lantern) {
        const drop = layout.height * (0.08 * tilt + 0.7 * smooth((frame.t - 0.64) / 0.35));
        v.y += drop;
        v.foot += drop;
    }
    drawGlassBase(ctx, v, theme, energy);
    drawGlassFront(ctx, v, theme, energy);
    scene.draw(ctx, frame, layout, show.poses, show.art, produce);
}

export function createShowcase(state, storage, createCanvas, play, vibrate, stopSound) {
    let practice;
    let show;
    let held;

    function celebrate(preview) {
        const skill = preview ? sampleSkill(state.theme, 5) : state.fusion.best;
        const { theme } = state;
        show = {
            age: 0,
            intro: skill ? 0 : 1,
            poses: new Map(),
            skill,
            preview,
            score: state.score,
            count: state.fusion.count,
            best: state.best,
            left: Math.ceil(state.left),
            date: state.stats.day,
            share: !preview && state.canShare,
            download: !preview && !!storage.savePoster
        };
        show.resonance = theme === 'lantern' ? createLanternSky(play) : createResonance(theme);
        // 缺少组合技记录的续局仍能清盘。跳过施法动画，保留真实战绩和庆典。
        if (!skill) return;
        const power = {
            theme,
            skill,
            action: skills[theme].actions[skill.form],
            targets: [],
            returning: [],
            seconds: 0
        };
        const tile = { id: 0, x: theme === 'lantern' ? -0.7 : 0, y: 0, z: 0, kind: skill.kinds[2] };
        show.hero = startCast({ power, tile }, play);
        show.hero.duration = theme === 'lantern' ? 2.46 : 2;
        vibrate?.(28);
    }

    function hit(layout, p) {
        if (practice) return practice.hit(layout, p);
        if (show) return finaleAt(layout, show, p.x, p.y);
        return skillBookAt(layout, p.x, p.y);
    }

    function act(id, art) {
        if (id === 'poster') {
            if (!show?.download) return;
            const poster = posterCanvas(createCanvas, art, show);
            const title = show.skill?.name ?? '双关通关';
            const filename = game.title + '-' + themes[state.theme].name + '-' + title + '.png';
            show.notice = storage.savePoster(poster, filename) ? '已发起下载' : '请截图留念';
        } else if (id === 'replay' || id === 'show') {
            if (state.theme === 'lantern') stopSound();
            celebrate(true);
        } else if (id === 'back') {
            if (state.theme === 'lantern') stopSound();
            show = null;
        } else if (id === 'secret' || id.startsWith('demo')) {
            const form = id === 'secret' ? id : Number(id.slice(4));
            const skill = sampleSkill(state.theme, form);
            practice = createPractice(skill, art, play, vibrate);
        } else return id;
    }

    return {
        open(victory) {
            practice = null;
            show = null;
            held = null;
            if (victory) celebrate(false);
            else play('select');
        },
        hit,
        input(event, layout, p, art) {
            if (practice) {
                const action = event.key === 'Escape' ? 'back' : practice.input(event, layout, p);
                if (action && state.theme === 'lantern') stopSound();
                if (action === 'back') {
                    practice = null;
                    held = null;
                }
                return;
            }
            if (event.type === 'key') {
                if (event.repeat || event.key !== 'Escape' || state.screen === 'won') return;
                return act(show ? 'back' : 'close', art);
            }
            if (event.type === 'cancel') held = null;
            if (event.type === 'move' && held === 'share' && hit(layout, p) !== held) held = null;
            if (event.type === 'down') held = hit(layout, p);
            if (event.type !== 'up') return;
            const id = held;
            held = null;
            if (id && id === hit(layout, p)) return act(id, art);
        },
        draw(ctx, layout, art, dt, produce) {
            if (practice) {
                practice.draw(ctx, layout, produce, dt);
                return true;
            }
            if (show && (show.intro < 1 || art.theme === 'lantern')) {
                curtain(ctx, layout, art, produce, show, dt, play, vibrate);
                if (show.intro < 0.78) return true;
            }
            const h = layout.height;
            if (show) {
                show.age += dt;
                const { age, skill } = show;
                const rank = skill?.rank ?? 0;
                if (age - dt < 0.43 && age >= 0.43) {
                    play('crown', rank, skill?.kinds[1]);
                    vibrate?.(16 + rank * 8);
                }
                if (age - dt < 1.3 && age >= 1.3) play('finish', rank, skill?.kinds[2]);
                drawVictory(ctx, art, h, show);
                return true;
            }
            ctx.drawImage(state.home ? art.hall : art.table, 0, 0, 390, h);
            drawSkillBook(ctx, state, layout, art, held);
            return false;
        }
    };
}
