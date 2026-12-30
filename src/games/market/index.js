import { draft, nextWave, createRound } from './utils/board.js';
import { aim, step, serve, steer, stepMs } from './utils/rules.js';
import { paint } from './render/scene.js';
import { pick, layout, logical } from './utils/layout.js';
import { levels } from './config/levels.js';

function score(value) {
    return Number.isSafeInteger(value) && value > 0 ? value : 0;
}

function readRecords(data) {
    return {
        story: levels.map((_, i) => score(data?.story?.[i])),
        endless: score(data?.endless),
        rogue: score(data?.rogue)
    };
}

function createAudio(createSound) {
    const clip = (name) => createSound?.(`assets/${name}.wav`);
    const voices = [clip('chime'), clip('chime'), clip('chime')];
    const tones = {
        jade: 1,
        blue: 0.84,
        white: 1.12,
        red: 1.26,
        amber: 1.5,
        purple: 1.68,
        gold: 0.75
    };
    const clips = { gong: clip('gong'), crystal: clip('crystal'), drum: clip('drum') };
    const last = {};
    let voice = 0;
    return {
        play(name, time, kind = 'jade') {
            if (name === 'chime') {
                if (time !== undefined && time - last.chime < 0.086) return;
                voices[voice]?.play(tones[kind]);
                voice = (voice + 1) % voices.length;
            } else {
                const cooldown = { drum: 0.08, crystal: 0.26, gong: 0.8 };
                if (time - last[name] < cooldown[name]) return;
                clips[name]?.play(kind === 'perfect' ? 1.17 : 1);
            }
            last[name] = time;
        },
        stop() {
            for (const sound of [...voices, ...Object.values(clips)]) sound?.stop();
        }
    };
}

function effects(state, sound) {
    const { round, time, muted } = state;
    for (const event of round.events) {
        event.start = time;
        state.fx.push(event);
        if (event.type === 'fever') state.flash = time;
        if (muted) continue;
        if (event.type === 'drum') sound.play('drum', time, event.kind);
        if (event.type === 'shatter') {
            if (['red', 'purple'].includes(event.kind)) sound.play('crystal', time);
            sound.play('chime', time, event.kind);
        }
        if (event.type === 'gold' || event.type === 'fever') sound.play('gong', time);
    }
    round.events.length = 0;
    if (state.fx.length > 64) state.fx.splice(0, state.fx.length - 64);
}

export function createGame(storage, requestDraw, loadImage, createSound) {
    const original = storage.load();
    const state = {
        records: readRecords(original?.chimes),
        muted: original?.chimes?.muted === true,
        round: null,
        panel: 'home',
        time: 0,
        fx: [],
        saved: true,
        pressed: null,
        flash: -10
    };
    const sound = createAudio(createSound);
    let scene;
    let art;
    let disposed = false;
    let drag = false;
    let lag = 0;

    async function load() {
        state.failed = false;
        try {
            const [lake, chimes, title] = await Promise.all([
                loadImage('assets/lake.jpg'),
                loadImage('assets/chimes.png'),
                loadImage('assets/title.jpg')
            ]);
            if (!disposed) art = { lake, chimes, title };
        } catch (error) {
            console.warn('千响资源加载失败', error);
            state.failed = true;
        }
        if (!disposed) requestDraw();
    }
    load();

    function save() {
        // 沿用原有项目和本地存档槽，保留旧游戏的历史成绩。
        state.saved = storage.save({
            ...original,
            chimes: { ...state.records, muted: state.muted }
        });
    }

    function finish() {
        const { mode, index, phase, score: total } = state.round;
        const won = phase === 'won';
        if (won && !state.muted) sound.play('gong', state.time);
        if (mode === 'story') {
            if (won) state.records.story[index] = Math.max(total, state.records.story[index]);
        } else state.records[mode] = Math.max(total, state.records[mode]);
        save();
        drag = false;
        state.endTime = state.time;
    }

    function enter(round) {
        state.round = round;
        state.aiming = false;
        state.panel = round.phase === 'draft' ? 'draft' : null;
        state.fx = [];
        state.flash = -10;
        state.endTime = null;
        lag = 0;
    }

    function act(id) {
        const { round } = state;
        if (id === 'sound') {
            state.muted = !state.muted;
            if (state.muted) sound.stop();
            save();
        }
        if (!state.muted) sound.play('chime', undefined, 'white');
        if (id === 'sound') return;
        if (id === 'home') {
            state.round = null;
            state.fx = [];
            state.panel = 'home';
            return;
        }
        if (id === 'story') {
            state.panel = 'levels';
            state.round = null;
            return;
        }
        if (id === 'pause' || id === 'help') {
            state.panel = id;
            return;
        }
        if (id === 'resume') {
            state.panel = null;
            return;
        }
        if (typeof id === 'number') return enter(createRound('story', id));
        if (id === 'rogue' || id === 'endless') return enter(createRound(id));
        if (id === 'restart')
            return enter(createRound(round.mode, round.mode === 'story' ? round.index : 0));
        if (id === 'next') {
            if (nextWave(round)) return enter(round);
            return enter(createRound('story', round.index + 1));
        }
        if (state.panel === 'draft' && draft(round, id)) enter(round);
    }

    function input(event) {
        if (event.type === 'key') return false;
        if (!art) {
            if (event.type === 'up' && state.failed) load();
            return true;
        }
        if (event.type === 'cancel') {
            state.pressed = null;
            state.aiming = false;
            drag = false;
            return true;
        }
        const point = logical(scene, event.x, event.y);
        const { round, panel } = state;
        if (event.type === 'down') {
            state.pressed = pick(state, point)?.id;
            drag = state.pressed === undefined && !panel && state.endTime === null;
            if (drag && round.phase === 'ready') state.aiming = true;
        }
        if (drag && round && !panel) {
            if (round.phase === 'ready') aim(round, point.x, point.y);
            if (round.phase === 'live') steer(round, point.x);
        }
        if (event.type === 'up') {
            if (drag && round.phase === 'ready') {
                serve(round);
                effects(state, sound);
            } else if (state.pressed != null && state.pressed === pick(state, point)?.id) {
                act(state.pressed);
            }
            state.pressed = null;
            state.aiming = false;
            drag = false;
        }
        return true;
    }

    function tick(elapsed) {
        if (state.panel) return;
        state.time += elapsed / 1000;
        const { round, time } = state;
        state.fx = state.fx.filter((event) => time - event.start < 0.62);
        if (state.endTime !== null) {
            if (time - state.endTime > 0.84) state.panel = round.phase;
            return;
        }
        if (round.phase !== 'live') return;
        lag += elapsed;
        while (round.phase === 'live' && lag >= stepMs) {
            lag -= stepMs;
            step(round);
            effects(state, sound);
        }
        if (round.phase === 'lost' || round.phase === 'won') finish();
        if (round.phase === 'ready') {
            drag = false;
            state.aiming = false;
            lag = 0;
        }
    }

    return {
        continuousInput: true,
        input,
        resize(view) {
            scene = layout(view);
        },
        hit(x, y) {
            return !state.panel || Boolean(pick(state, logical(scene, x, y)));
        },
        suspend() {
            if (!state.panel && state.round?.phase === 'live') state.panel = 'pause';
        },
        draw(ctx, elapsed) {
            if (art) tick(elapsed);
            paint(ctx, scene, art, state);
            return Boolean(
                art && !state.panel && (state.round.phase !== 'ready' || state.fx.length)
            );
        },
        dispose() {
            disposed = true;
            art = null;
        }
    };
}
