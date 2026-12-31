import { animate, pressItem, createTurn, drawFlights } from './render/turn.js';
import {
    hint,
    setup,
    resolve,
    shuffle,
    capacity,
    planRevival,
    previewBlast
} from './utils/board.js';
import { drawBlast, drawRelay } from './render/blast.js';
import { drawFlat, createFaces } from './render/faces.js';
import { lobbyAt, drawLobby, nextTheme } from './render/lobby.js';
import { newFusion } from './utils/fusion.js';
import { levels, videoSeconds } from './config/levels.js';
import { themes } from './config/themes.js';
import { tools, toolX, center, tileAt, measure, positions, platePoint } from './render/layout.js';
import { deal, peek, revealTime, lightReveal, lightGlimpse } from './render/reveal.js';
import { advance, progress, newMission } from './utils/mission.js';
import { recordRun, seenItems, updateBest, readRecords } from './utils/records.js';
import { jadeAim, aimStart, choosePoint } from './render/jadeAim.js';
import { createProduce } from './render/produce.js';
import { createShatter } from './render/shatter.js';
import { drawFocus, drawMeters, drawMessage, landingText } from './render/feedback.js';
import { drawFruitHud } from './render/fruitHud.js';
import { castDelta, startCast, advanceCast } from './render/jadeCast.js';
import { createPavilion } from './render/pavilion.js';
import { createShowcase } from './render/showcase.js';
import { createJadeAudio } from './utils/jadeAudio.js';
import { effectTitle } from './utils/jadePower.js';
import { box, label } from '../../utils/canvas.js';
import { bookAt, bookCenter } from './render/fruitBook.js';
import { fruitMenuAt, drawFruitMenu } from './render/fruitMenu.js';
import { actionAt, drawMenu } from './render/interface.js';
import { createResonance } from './render/resonance.js';
import { meterHit, drawCharge } from './render/skillBook.js';
import { createFruitBurst } from './render/fruitBurst.js';
import { ease, drawOpening, drawOrchard, drawFruitTip } from './render/fruitScene.js';
import { createLanternSky } from './render/lanternSky.js';
import { createGameSave } from './services/gameSave.js';
import { saveChallenge } from './utils/challengeSave.js';
import { createThemeImages } from './services/themeImages.js';

export function createGame(
    storage,
    requestDraw,
    loadImage,
    createSound,
    createCanvas,
    vibrate,
    rewarded,
    openLobby,
    createTiles,
    createFruitMeshes
) {
    // 旧十关存档保留已通过入门关的进度。
    const savedLevel = (n) => (Number.isInteger(n) && n > 0 ? 1 : 0);
    const preview = Object.keys(themes).includes(openLobby) ? openLobby : null;
    const modern = typeof openLobby === 'boolean' || !!preview;
    const gameSave = createGameSave(storage, modern);
    const { saved, checkpoint } = gameSave;
    const record = saved?.concealed;
    const stats = readRecords(saved?.fruitStats);
    const classicTheme = Object.keys(themes).includes(saved?.theme) ? saved.theme : 'jade';
    let theme = !modern && classicTheme === 'lantern' ? 'jade' : classicTheme;
    if (modern && (openLobby || !saved?.fruitStats)) theme = preview || 'orchard';
    if (checkpoint) theme = checkpoint.state.theme;
    const state = {
        stats,
        panel: null,
        listenKind: null,
        home: !checkpoint && modern && !!(openLobby || record),
        entering: null,
        recorded: false,
        saveFailed: false,
        board: null,
        theme,
        mission: null,
        earned: '',
        canRevive: false,
        revival: null,
        revivePath: [],
        reviveReady: false,
        demo: rewarded?.demo === true,
        video: null,
        adMessage: '',
        muted: saved?.muted === true,
        unlocked: saved?.challenge && !checkpoint ? 0 : savedLevel(record?.unlocked),
        left: null,
        started: false,
        score: 0,
        best: 0,
        uses: null,
        turn: null,
        reveal: null,
        pouring: 0,
        screen: null,
        intro: false,
        guide: null,
        notice: '',
        // 挑战失败后保留原盘面展示结算，重开和读档都从第一关开始。
        get restartLevel() {
            return Math.min(this.board.level, this.unlocked);
        }
    };
    const sound = createJadeAudio(createSound, state.theme);
    const showcase = createShowcase(state, storage, createCanvas, play, vibrate, sound.stop);
    let cast = null;
    let fx = createEffects();
    let produce;
    let viewport;
    let tapTime = -Infinity;
    let lobbyPress = null;
    const history = [];
    const flights = [];
    let layout;
    let spin = 0;
    let pressed = null;
    let unlockedAudio = false;
    let art;
    const artSource = createThemeImages(loadImage, createCanvas, modern);
    const images = artSource.images;
    let loadingTheme = null;
    let models;
    let flatPoses;
    let pavilion;
    let disposed = false;
    let failure = false;
    let time = 0;
    let shake = 0;
    let stamp = 0;
    let noticeUntil = 0;
    let shuffleTime = -1;
    let previousScreen = null;
    let lastSave = 0;
    let reviveShownAt = null;
    let saveRetries = 0;

    function createEffects() {
        if (modern && state.theme === 'orchard') return createFruitBurst();
        return createShatter(state.theme);
    }

    function updateLayout() {
        if (viewport) layout = measure(viewport, spin, modern, state.board.level, state.theme);
    }

    function save(critical = false) {
        lastSave = Date.now();
        const written = gameSave.write(
            {
                ...saved,
                fruitStats: stats,
                challenge: saveChallenge(state, spin, history),
                muted: state.muted,
                theme: state.theme,
                concealed: { level: state.restartLevel, unlocked: state.unlocked }
            },
            critical
        );
        state.saveFailed = !written;
        saveRetries = written ? 0 : saveRetries + 1;
    }

    function play(name, value, kind) {
        if (!state.muted) sound.play(name, value, kind);
    }

    function notice(text, duration = 1.42) {
        state.notice = text;
        noticeUntil = time + duration;
    }

    function resetMotion() {
        fx.clear();
        art?.resonance?.clear();
        cast = null;
        sound.stop();
        flights.length = 0;
        state.screen = null;
        state.turn = null;
        pressed = null;
        state.reveal = null;
        state.pouring = 1.13;

        state.notice = '';
        previousScreen = null;
        shake = 0;
        shuffleTime = -1;
    }

    function begin(level) {
        resetMotion();
        history.length = 0;
        state.board = setup(level, Math.random, modern);
        spin = Math.random() * Math.PI * 2;
        state.recorded = false;
        updateLayout();
        state.pouring = 0;
        if (unlockedAudio && !state.home) play(modern ? 'pour' : 'deal');
        state.best = 0;
        state.score = 0;
        state.started = false;
        state.left = levels[level].time;
        state.uses = { ...levels[level].tools };
        state.mission = newMission();
        state.fusion = newFusion(state.theme);
        state.freeze = 0;
        state.earned = '';
        state.canRevive = level === 1 && !!rewarded;
        state.revival = null;
        state.revivePath = [];
        state.adMessage = '';
        state.video = null;
        state.intro = level === 0;
        state.guide = levels[level].opening?.[0] ?? null;
    }

    function snapshot() {
        const { board, score, best, intro, guide, mission } = state;
        if (history.length >= 4) history.shift();
        history.push({
            board,
            score,
            best,
            intro,
            guide,
            revivePath: state.revivePath,
            mission,
            freeze: state.freeze,
            fusion: state.fusion
        });
    }

    function trackMission(result) {
        if (state.board.level !== 1 || state.earned) return;
        const { tool, target, reward } = themes[state.theme];
        state.mission = advance(state.theme, state.mission, result);
        if (progress(state.theme, state.mission) < target) return;

        // 道具与领取记录不随撤回回滚，避免切换主题后重复领。
        state.earned = reward;
        state.uses[tool]++;
        fx.emit('select', toolX(tools.indexOf(tool)), layout.toolY, result.steps[0].tile.kind);
        notice('目标达成  ·  ' + reward + ' +1', 2);
        play('lucky');
    }

    function exitChallenge(home) {
        const challenge = state.board.level === 1;
        if (challenge) {
            // 动画中放弃时，成绩与完成上一手的盘面保持一致。
            if (state.turn) Object.assign(state, history[history.length - 1]);
            recordRun(state);
            state.unlocked = 0;
        }
        state.home = home;
        if (home) artSource.prefetch(state.theme);
        state.entering = null;
        begin(0);
        save(challenge);
        if (!home) play('select');
    }

    function lose(reason) {
        if (state.turn) state.board = state.turn.result.board;
        if (state.reveal) state.board = state.reveal.result.board;
        resetMotion();
        state.screen = reason;
        state.adMessage = '';
        state.reviveReady = false;
        reviveShownAt = null;
        // 先确认能交付的盘面和奖励再展示广告，完整观看后直接应用同一份结果。
        if (state.canRevive) {
            state.revival = planRevival(state.board, state.left, reason);
            state.canRevive = state.revival.match.length > 0;
        }
        if (state.board.level > 0) {
            state.unlocked = 0;
            if (!state.canRevive) recordRun(state);
            save(true);
        }
        // 从待复活存档重进时只显示原来的结果，不再播放失败音效或振动。
        if (unlockedAudio) {
            play('lose');
            vibrate?.(32);
        }
    }

    // 只在可以拿牌时计时。盲选揭晓和连爆期间持续同步时钟，避免落地后一次扣回。
    function updateClock() {
        if (state.left === null || !state.started) return;
        if (state.screen || state.board.tray.length === capacity) return;
        const now = Date.now();
        if (state.turn || state.reveal) {
            stamp = now;
            return;
        }
        const elapsed = Math.max(0, now - stamp) * 0.001;
        const frozen = Math.min(state.freeze, elapsed);
        state.freeze -= frozen;
        state.left = Math.max(0, Math.round((state.left - elapsed + frozen) * 1000) / 1000);
        stamp = now;
        if (state.left <= 0) lose('timeout');
        else if (now - lastSave >= 5000) save();
    }

    function win() {
        const next = state.board.level + 1;
        if (next < levels.length) {
            state.unlocked = Math.max(state.unlocked, next);
            begin(next);
            notice('第一关通过，进入挑战关', 1.2);
        } else {
            state.screen = 'won';
            state.unlocked = 0;
            recordRun(state);
            if (modern) {
                showcase.open(true);
            } else {
                play('win');
                fx.emit('win', center, layout.height * 0.35);
            }
        }
        save(true);
    }

    function pause() {
        sound.stop();
        state.screen = 'paused';
        pressed = null;
        if (state.board.level === 1) save();
    }

    function finishVideo(ticket, result) {
        if (disposed || state.video !== ticket) return;
        state.video = null;
        pressed = null;
        if (result !== 'completed') {
            state.screen = ticket.reason;
            state.reviveReady = false;
            reviveShownAt = null;
            state.adMessage = '视频暂不可用，请稍后再试';
            if (result === 'skipped') state.adMessage = '未看完，仍可重试';
            if (result === 'cancelled') state.adMessage = '已取消，复活机会保留';
        } else {
            const plan = state.revival;
            state.revival = null;
            state.canRevive = false;
            state.unlocked = 1;
            state.board = plan.board;
            const gain = [];
            if (plan.returned) gain.push('腾出 ' + plan.returned + ' 格');
            if (plan.left > state.left) gain.push('剩余 ' + plan.left + ' 秒');
            state.left = plan.left;
            state.adMessage = gain.join('  ·  ');
            history.length = 0;
            state.revivePath = plan.match;
            state.guide = plan.match[0];
            state.screen = 'revived';
            save(true);
            play('lucky');
        }
        requestDraw();
    }

    function cancelVideo() {
        const ticket = state.video;
        if (!ticket) return;
        if (state.demo) finishVideo(ticket, 'skipped');
        else if (rewarded.cancel) rewarded.cancel();
        else finishVideo(ticket, 'cancelled');
    }

    async function showVideo() {
        if (!state.canRevive || !state.reviveReady || state.saveFailed || state.video) return;
        const ticket = { reason: state.screen, age: 0 };
        state.video = ticket;
        state.screen = 'video';
        state.adMessage = '';
        sound.stop();
        if (state.demo) return;
        let result;
        try {
            result = await rewarded.show();
        } catch {
            result = 'error';
        }
        finishVideo(ticket, result);
    }

    function refreshArt() {
        if (modern) {
            const { atlas, hall, table, coverAtlas } = themes[state.theme];
            art = {
                theme: state.theme,
                resonance:
                    state.theme === 'lantern'
                        ? createLanternSky(play)
                        : createResonance(state.theme),
                cover: images[coverAtlas],
                energy: {
                    power: 0,
                    angle: 0,
                    time: 0,
                    progress: 0,
                    festival: 0,
                    lamp: images.silkLamp,
                    panel: images.plumPanel
                },
                hall: images[hall],
                table: images[table],
                logo: images[state.theme + 'Title'],
                spirits: images.jadeSpirits,
                brand: images.brand,
                produce: images[atlas]
            };
            if (produce) produce.setAtlas(art);
            else produce = createProduce(createCanvas, art, createFruitMeshes);
            return;
        }
        art = images;
        art.faces = createFaces(createCanvas, art.jade, state.theme);
        pavilion = createPavilion(createCanvas, art, state.theme);
        try {
            models ??= createTiles?.(createCanvas, art.faces);
            models?.setFaces(art.faces, state.theme);
        } catch (error) {
            console.warn('3D 牌面初始化失败，改用轻量绘制', error);
        }
    }

    function changeTheme(theme) {
        if (modern && !artSource.ready.has(theme)) {
            loadArt(theme);
            return;
        }
        state.notice = '';
        if (state.theme !== theme) {
            state.theme = theme;
            if (modern) state.fusion = newFusion(theme);
            updateLayout();
            fx.clear();
            fx = createEffects();
            tapTime = -Infinity;
            sound.stop();
            refreshArt();
            sound.setTheme(theme);
            play('select');
            save();
        }
        state.screen = null;
        stamp = Date.now();
    }

    function useTool(id) {
        if (!state.uses[id]) {
            play('deny');
            notice('本关次数已用完');
            return;
        }
        if (id === 'undo') {
            if (!history.length) {
                play('deny');
                notice('还没有可以撤回的操作');
                return;
            }
            resetMotion();
            const snapshot = history.pop();
            // 回退掉刚刚触发的停表，不追回已经使用的秒数。
            const freeze = Math.min(state.freeze, snapshot.freeze);
            Object.assign(state, snapshot, { freeze });
            notice('已撤回');
        } else if (id === 'hint') {
            if (state.revivePath.length) {
                notice('按金圈收齐一组，不消耗提示次数');
                return;
            }
            const next = hint(state.board, canReach);
            if (next === null) {
                const tray = state.board.tray;
                const pair = new Set(tray.map((tile) => tile.kind)).size < tray.length;
                if (pair && state.uses.shuffle)
                    notice(modern ? '找找露出的部分，或试试洗牌' : '找找露出的牌角，或试试洗牌');
                else if (state.uses.undo && history.length) notice('这一步无法凑齐，试试撤回');
                else notice('当前没有能解围的选择');
                play('deny');
                return;
            }
            state.guide = next;
            state.notice = '';
        } else if (id === 'shuffle') {
            const next = shuffle(state.board);
            if (next.tiles.every((t, i) => t.kind === state.board.tiles[i].kind)) {
                play('deny');
                notice('剩余图案无法交换');
                return;
            }
            snapshot();
            resetMotion();
            state.intro = false;
            state.guide = null;
            state.revivePath = [];
            state.board = next;
            state.mission = { ...state.mission, marked: new Set() };
            shuffleTime = time;
            notice(modern ? '已重新排列' : '已重排盘中图案');
        }
        state.uses[id]--;
        if (state.board.level === 1) save();
        play(id);
    }

    function action(id) {
        if (id === 'skills') {
            pressed = null;
            state.screen = 'skills';
            showcase.open(false);
        } else if (id === 'cancelRestart') {
            state.screen = previousScreen;
        } else if (id === 'confirmRestart' || id === 'confirmHome') {
            if (state.screen === id) exitChallenge(id === 'confirmHome');
        } else if (id === 'home' || id === 'restart' || Number.isInteger(id)) {
            const active = state.screen === 'paused' || state.screen === 'revived';
            if (state.board.level === 1 && active) {
                previousScreen = state.screen;
                state.screen = id === 'home' ? 'confirmHome' : 'confirmRestart';
            } else if (state.board.level === 0 && id === 1 && state.unlocked) {
                begin(1);
                save();
                play('select');
            } else {
                exitChallenge(id === 'home');
            }
        } else if (id === 'revive') showVideo();
        else if (id === 'skip') cancelVideo();
        else if (id === 'themes') {
            sound.stop();
            pressed = null;
            state.screen = 'themes';
        } else if (Object.prototype.hasOwnProperty.call(themes, id)) changeTheme(id);
        else if (id === 'pause') pause();
        else if (id === 'resume') {
            state.screen = null;
            state.adMessage = '';
            if (state.left !== null) {
                stamp = Date.now();
                save();
            }
        } else if (id === 'sound') {
            state.muted = !state.muted;
            sound.stop();
            play('select');
            save();
            notice(state.muted ? '已关闭音效' : '已开启音效');
        } else if (id === 'levels') {
            if (state.board.level === 1 && state.screen === 'paused') return;
            previousScreen = state.screen;
            state.screen = 'levels';
        } else if (id === 'back') state.screen = previousScreen;
        else if (!state.reveal && (!state.turn || id === 'undo')) useTool(id);
    }

    function take(tile) {
        const result = resolve(state.board, tile, modern ? state.fusion : undefined);
        if (!result) return;
        if (!state.started) {
            state.started = true;
            if (state.left !== null) stamp = Date.now();
        }
        snapshot();
        state.revivePath = tile.id === state.revivePath[0] ? state.revivePath.slice(1) : [];
        selectTile(tile, result);
        if (state.board.level === 1) save();
    }

    function selectTile(tile, result) {
        state.notice = '';
        if (tile.hidden) {
            state.guide = null;
            state.intro = false;
            state.reveal = { tile, result, age: 0 };
            play('blind');
            vibrate?.(9);
            return;
        }
        const p = platePoint(tile, layout);
        fx.emit('select', p.x, p.y, tile.kind);
        // 只从揭晓后的槽位取数，撤回和补对后不需要维护另一份连点状态。
        const held = state.board.tray.filter((item) => item.kind === tile.kind).length;
        play('select', held, tile.kind);
        vibrate?.([5, 9, 13][held]);
        collect(tile, result);
    }

    function collect(tile, result) {
        const board = state.board;
        const follows = state.intro && tile.id === state.guide;
        state.guide = state.revivePath[0] ?? null;
        state.intro = false;
        if (!result.steps[0].pair.length) {
            const mate = board.tray.find((other) => other.kind === tile.kind);
            flights.push({ tile, age: 0, mate: mate?.id });
            state.board = result.board;
            trackMission(result);
            if (follows) {
                const next = levels[0].opening[state.board.tray.length];
                state.intro = !!next;
                if (next) state.guide = next;
            }
        } else {
            state.revivePath = [];
            state.guide = null;
            state.turn = createTurn(board, result, flights);
        }
    }

    function resonate(x, y, kind, force) {
        if (!modern) return;
        if (force >= art.energy.power) {
            art.energy.angle = Math.atan2(y - layout.cy, x - center);
            art.energy.power = Math.min(1, force);
        }
        art.resonance.emit(x, y, kind, force);
    }

    function collectSkill() {
        const { turn } = state;
        const step = turn.result.steps[turn.index];
        if (step.fusion) state.fusion = step.fusion;
        if (step.power) {
            turn.skill = step.power.skill;
            turn.power = step.power;
            cast = startCast(step, play);
        } else if (turn.index === 2 && turn.skill?.form === 5) {
            cast = startCast({ tile: step.tile, power: turn.power }, play, true);
        }
    }

    function emit(type, pose, index = 0, skillSound = false) {
        const { x, y, tile } = pose;
        if (type === 'land') resonate(x, y, tile.kind, 0.32);
        if (type === 'bump' || type === 'drop')
            resonate(x, y, null, 0.13 + Math.min(0.26, index * 0.24));
        // 未揭晓的物件不按种类调音或给碎屑着色。
        if (modern && type === 'bump') {
            fx.emit(type, x, y, 9, index);
            play(type, index);
            return;
        }
        if (type === 'sparkle') {
            fx.emit('break', x, y, tile.kind);
            return;
        }
        if (type === 'drop') {
            // 散落时可能先触地再揭晓，统一按力度发声。入槽仍保留物件音色。
            play('land', index, modern || tile.hidden ? undefined : tile.kind);
            return;
        }
        if (type === 'cover') {
            fx.emit('cover', x, y);
            return;
        }
        if (type === 'flip') {
            play('flip', index);
            vibrate?.(9);
            return;
        }
        if (type === 'glimpse') {
            play('glimpse');
            return;
        }
        if (type === 'reward') {
            play('combo', index);
            return;
        }
        if (type === 'impact') {
            resonate(x, y, tile.kind, index);
            const strong = index > 1;
            const bonus = 100 * index * index;
            state.score += bonus;
            state.best = Math.max(state.best, index);
            fx.emit(strong ? 'slam' : 'hit', x, y, tile.kind, strong ? index : 0.76);
            fx.emit('combo', x, Math.max(169, y), tile.kind, index);
            if (!skillSound) play(strong ? 'slam' : 'hit', index, tile.kind);
            if (modern) collectSkill();
            shake = 4.5 + index * 1.5;
            vibrate?.(16 + index * 6);
            return;
        }
        if (type !== 'sweep') fx.emit(type, x, y, tile.kind, index);
        if (type !== 'trail') play(type, index, tile.kind);
    }

    function renderTiles(ctx, poses) {
        if (!state.turn && !state.reveal && state.revivePath.length) {
            const target = poses.get(state.guide);
            if (target) target.z = 250;
        }
        const list = [...poses.values()].sort((a, b) => a.z - b.z);
        for (const p of list) {
            const s = p.scale ?? 1;
            ctx.save();
            ctx.translate(p.x + 1, p.y + 4 + (p.shadow || 0));
            ctx.rotate(p.rz || 0);
            const w =
                p.flip === undefined ? 1 : Math.max(0.36, Math.abs(Math.cos(p.flip * Math.PI)));
            ctx.scale(s * w, s);
            if (p.shadow || p.z > 200) ctx.globalAlpha = 0.36;
            box(ctx, -19, -21, 38, 45, 6, '#140d0975');
            box(ctx, -21, -23, 42, 49, 8, '#1c120835');
            ctx.restore();
        }
        if (models) models.draw(ctx, list, layout.height);
        else {
            flatPoses = poses;
            drawFlat(ctx, list, art.faces, art.jade, state.theme);
        }
    }

    function pickTile(x, y) {
        if (modern) return produce.pick(state.board, x, y)?.tile ?? null;
        if (models) return models.pick(state.board, x, y);
        return tileAt(state.board, layout, x, y, flatPoses);
    }

    // 仅在请求提示时检查候选牌的中心和四周。手指实际点击不受采样点限制。
    function canReach(tile) {
        const p = platePoint(tile, layout);
        const cos = Math.cos(p.rz) * p.scale;
        const sin = Math.sin(p.rz) * p.scale;
        for (const u of [0, -14, 14]) {
            for (const v of [0, -17, 17]) {
                const x = p.x + u * cos - v * sin;
                const y = p.y + u * sin + v * cos;
                if (pickTile(x, y) === tile) return true;
            }
        }
        return false;
    }

    function drawBoard(ctx, dt) {
        const { board, turn } = state;
        // 保留腾空的一瞬，等大招散去再进入青圈记忆窗口。整段仍在原有的连消停表内。
        const motionDt = castDelta(cast, dt);
        const frame = turn
            ? animate(turn, layout, motionDt, emit)
            : { poses: positions(board, layout) };
        const { poses } = frame;
        const scene = cast ? advanceCast(cast, layout, dt, art, play, vibrate) : null;
        if (scene?.t >= 1) cast = null;
        drawFlights(flights, poses, layout, dt, emit);
        if (state.pouring < 1.13) {
            state.pouring += dt;
            deal(poses, state.pouring);
        }
        if (pressed?.tile) {
            const pose = poses.get(pressed.tile.id);
            pressed.age += dt;
            if (pressed.preview) {
                if (pressed.age - dt < 0.14 && pressed.age >= 0.14) {
                    play('aim');
                    vibrate?.(7);
                }
                pose.z = 240;
            }
            pressItem(pose, layout, pressed.age, Boolean(pressed.preview));
        }
        if (state.reveal) peek(state.reveal, poses, layout, dt, play, fx, vibrate);
        if (!turn && time - shuffleTime < 0.68) {
            for (const tile of board.tiles) {
                const t = (time - shuffleTime - (tile.y + 3) * 0.039) / 0.34;
                if (t >= 0 && t < 1) poses.get(tile.id).ry = t * Math.PI * 2;
            }
        }
        ctx.save();
        if (shake > 0.08) {
            ctx.translate(shake * Math.cos(time * 105), shake * Math.sin(time * 85));
            shake *= Math.exp(-dt * 14);
        }
        if (frame.charge) {
            ctx.translate(frame.center.x, frame.center.y);
            const zoom = 1 + 0.03 * frame.charge ** 2;
            ctx.scale(zoom, zoom);
            ctx.translate(-frame.center.x, -frame.center.y);
        }
        if (modern) {
            drawOrchard(
                ctx,
                state,
                layout,
                art,
                produce,
                poses,
                time,
                pressed?.preview,
                frame.focus,
                dt,
                scene
            );
        } else {
            pavilion(ctx, board, layout, time);
            renderTiles(ctx, poses);
            if (pressed?.preview) drawBlast(ctx, pressed.preview, poses, layout, pressed.age);
            drawFocus(ctx, state, poses, time, pressed?.preview, frame.focus);
        }
        if (frame.relay) drawRelay(ctx, poses, frame.relay);
        if (state.reveal) lightReveal(ctx, state.reveal);
        if (frame.memory) lightGlimpse(ctx, frame.memory);
        ctx.restore();
        if (state.reveal?.age >= revealTime) {
            const { tile, result } = state.reveal;
            state.reveal = null;
            collect(tile, result);
            if (state.board.level === 1 && !state.turn) save();
        }
        if (frame.done) {
            state.board = turn.result.board;
            state.turn = null;
            if (turn.power?.seconds) state.freeze = turn.power.seconds;
            if (modern) {
                updateBest(stats, state.theme, state.best);
                const found = stats.recipes[state.theme];
                if (turn.skill && !found.some((p) => p.id === turn.skill.id)) {
                    const { id, form } = turn.skill;
                    found.push({ id, form });
                }
                const seen = seenItems(stats, state.theme);
                for (const step of turn.result.steps) {
                    if (!seen.includes(step.tile.kind)) seen.push(step.tile.kind);
                }
            }
            if (turn.result.status === 'won') win();
            else if (turn.index) {
                notice(
                    turn.index +
                        1 +
                        ' 连爆   ·   消除 ' +
                        turn.result.steps.length * 3 +
                        (modern ? ' 个' : ' 张')
                );
            } else {
                const { flipped, covered } = turn.result.steps[0];
                const message = modern
                    ? [
                          flipped.length && '打开 ' + flipped.length + ' 个',
                          covered.length && '封住 ' + covered.length + ' 个'
                      ]
                          .filter(Boolean)
                          .join('  ·  ')
                    : landingText(turn.result.steps[0]);
                if (message) notice(message, 0.86);
            }
            if (turn.result.status !== 'won') {
                if (turn.power) notice(turn.skill.name + '  ·  ' + effectTitle(turn.power), 1.36);
                // 先结算任务奖励，再把完整的回合写入存档。
                trackMission(turn.result);
                if (modern || state.board.level === 1) save();
            }
        }
        if (!state.screen && !flights.length && state.board.tray.length === capacity) lose('lost');
        if (modern) {
            drawCharge(ctx, state, layout, art, scene);
            drawFruitTip(ctx, state, layout, pressed?.preview, frame.memory, scene);
        } else {
            drawMeters(ctx, layout, state);
            drawMessage(ctx, state, layout, pressed?.preview, frame.memory);
        }
        if (dt > 0) {
            const effectTime = turn ? dt * 0.81 : dt;
            sound.advance(effectTime);
            fx.draw(ctx, effectTime, art.produce);
        }
        if (state.screen && !showingSkills()) {
            if (state.canRevive && (state.screen === 'lost' || state.screen === 'timeout')) {
                // 从玩家第一次真正看到失败面板开始计时，切后台或载入图片不抵扣等待时间。
                reviveShownAt ??= Date.now();
                state.reviveReady = !state.saveFailed && Date.now() - reviveShownAt >= 400;
            }
            if (modern) drawFruitMenu(ctx, state, layout);
            else drawMenu(ctx, state, layout, art.jade);
        }
    }

    function saveButton(p) {
        return state.saveFailed && Math.abs(p.x - center) <= 144 && Math.abs(p.y - 111) <= 21;
    }

    function drawSaveWarning(ctx) {
        if (!state.saveFailed) return;
        box(ctx, 51, 90, 288, 42, 15, '#541b16', '#ffb680', 1.4);
        label(ctx, '存档失败，退出可能丢失进度', 155, 111, 14, '#fff4d6', 700);
        label(ctx, '点此重试', 295, 111, 14, '#ffcb6c', 800);
    }

    function local(x, y) {
        return { x: (x - layout.left) / layout.scale, y: (y - layout.top) / layout.scale };
    }

    function menuAt(p) {
        if (modern && !state.screen && !state.turn && !state.reveal && meterHit(layout, p.x, p.y))
            return 'skills';
        if (modern) return fruitMenuAt(state, layout, p.x, p.y);
        return actionAt(state, layout, p.x, p.y);
    }

    function lobbyButton(p) {
        if (state.panel) return bookAt(state, layout, p.x, p.y);
        return lobbyAt(p.x, p.y, layout.height);
    }

    function lobbyInput(event) {
        if (state.entering !== null) return true;
        if (event.type === 'cancel') {
            lobbyPress = null;
            return true;
        }
        if (event.type === 'key') {
            if (event.repeat) return false;
            if (event.key === 'Escape') {
                state.panel = null;
                if (state.listenKind !== null) sound.stop();
                state.listenKind = null;
                fx.clear();
            } else if (event.key.toLowerCase() === 'm') action('sound');
            else return false;
            return true;
        }
        const p = local(event.x, event.y);
        if (event.type === 'down') {
            unlockedAudio = true;
            lobbyPress = { ...p, id: lobbyButton(p), time };
            if (lobbyPress.id === 'pop') {
                lobbyPress.item = produce.pick(state.board, p.x, p.y);
                if (lobbyPress.item) play('press', 0, lobbyPress.item.index);
            }
            return true;
        }
        if (event.type !== 'up' || !lobbyPress) return false;
        const origin = lobbyPress;
        lobbyPress = null;
        let id = origin.id;
        const dx = p.x - origin.x;
        if (!state.panel && Math.abs(dx) > 46) id = dx > 0 ? 'prev' : 'next';
        else if (id !== lobbyButton(p)) return false;
        if (!id) return false;
        if (id === 'start') {
            state.entering = 0;
            state.notice = '';
            play('launch');
            vibrate?.(9);
        } else if (id === 'sound' || id === 'skills') action(id);
        else if (id === 'next' || id === 'prev')
            changeTheme(nextTheme(state.theme, id === 'next' ? 1 : -1));
        else if (id === 'pop') {
            tapTime = time;
            // 大厅可提前试爆任一陈列品，只取画面中的编号，避免读到包裹内的物件。
            const kind = origin.item?.index ?? produce.pick(state.board, p.x, p.y)?.index ?? 4;
            play('pop', 0, kind);
            resonate(p.x, p.y, kind, 1);
            fx.emit('hit', p.x, p.y, kind, 0.45);
            vibrate?.(8);
        } else if (id === 'replay' || id.startsWith('listen')) {
            const replay = id === 'replay';
            if (!replay) state.listenKind = Number(id.slice(6));
            if (replay) play('hit', 1, state.listenKind);
            else play('select', 0, state.listenKind);
            // 图鉴只试放当前年货，不触发盘面结算、收集或组合技。
            if (state.theme === 'lantern') {
                const pos = bookCenter(layout, state.listenKind);
                fx.clear();
                fx.emit('hit', pos.x, pos.y, state.listenKind, replay ? 0.76 : 0);
            }
        } else {
            if (state.listenKind !== null) fx.clear();
            state.listenKind = null;
            state.panel = id === 'close' ? null : id;
            play('select');
        }
        return true;
    }

    function drawHome(ctx, dt) {
        time += dt;
        sound.advance(dt);
        if (state.entering !== null) {
            state.entering += dt;
            if (state.entering - dt < 0.85 && state.entering >= 0.85) {
                play('pour');
                vibrate?.(12);
            }
        }
        const t = state.entering || 0;
        drawOpening(
            ctx,
            layout,
            art,
            produce,
            state.board,
            time,
            state.entering,
            Math.min(1, (time - tapTime) / 0.7),
            dt,
            lobbyPress
        );
        if (t > 1.08) {
            ctx.save();
            ctx.globalAlpha = ease((t - 1.08) / 0.44);
            drawFruitHud(ctx, state, layout, art.logo);
            ctx.restore();
        }
        const previewing = state.panel === 'book' && state.theme === 'lantern';
        if (!previewing) fx.draw(ctx, dt, art.produce);
        if (t < 0.34) drawLobby(ctx, state, layout, art, time, 1 - ease(t / 0.34));
        if (previewing && state.listenKind !== null) return fx.draw(ctx, dt, art.produce, 0.68);
        if (loadingTheme || (state.notice && time < noticeUntil)) {
            const text = loadingTheme ? '正在加载主题…' : state.notice;
            const y = layout.height * 0.25;
            box(ctx, 85, y - 16, 220, 32, 16, '#161724e6');
            label(ctx, text, center, y, 15, '#fff4d6', 700);
        }
        if (t >= 1.55) {
            state.entering = null;
            state.home = false;
            state.pouring = 1.13;
            save();
        }
        drawSaveWarning(ctx);
        return !state.panel;
    }

    function keyAction(key) {
        const k = key.toLowerCase();
        if (k === 'm') action('sound');
        else if (k === 'escape') {
            if (!state.screen) pause();
            else if (['paused', 'themes', 'revived'].includes(state.screen)) action('resume');
            else if (state.video) action('skip');
            else if (state.screen === 'levels') action('back');
            else if (['confirmRestart', 'confirmHome'].includes(state.screen))
                action('cancelRestart');
        } else if (k === 'z' && !state.screen) action('undo');
        else if (k === 'h' && !state.screen) action('hint');
        else return false;
        return true;
    }

    function showingSkills() {
        return modern && (state.screen === 'skills' || state.screen === 'won');
    }

    function input(event) {
        if (loadingTheme) return false;
        if (!art) {
            if (!failure || event.type !== 'down') return false;
            loadArt(state.theme);
            return true;
        }
        if (state.saveFailed && event.type === 'down' && saveButton(local(event.x, event.y))) {
            save(true);
            return true;
        }
        if (showingSkills()) {
            const id = showcase.input(event, layout, local(event.x, event.y), art);
            if (id === 'close') action('resume');
            if (id === 'home') action('home');
            if (id === 'again') action(0);
            return true;
        }
        if (state.home) return lobbyInput(event);
        if (event.type === 'cancel') {
            pressed = null;
            return true;
        }
        if (!state.screen) {
            updateClock();
            if (state.screen || state.board.tray.length === capacity) return true;
        }
        if (event.type === 'key') {
            if (event.repeat || pressed) return false;
            unlockedAudio = true;
            return keyAction(event.key);
        }
        const p = local(event.x, event.y);
        // 广告相关按钮只响应完整的点击，按下后滑出、取消或换面板都不触发。
        if (pressed?.button) {
            const { button } = pressed;
            if (menuAt(p) !== button) pressed = null;
            else if (event.type === 'up') {
                pressed = null;
                action(button);
            }
            return true;
        }
        if (event.type === 'down') {
            unlockedAudio = true;
            const id = menuAt(p);
            if (id === 'revive' || id === 'skip') {
                pressed = { button: id };
                return true;
            }
            if (id !== null) {
                action(id);
                return true;
            }
            if (state.screen || state.turn || state.reveal) return false;
            const tile = pickTile(p.x, p.y);
            if (!tile) return false;
            state.pouring = 1.13;
            if (modern) play('press', 0, tile.hidden ? undefined : tile.kind);
            const preview = previewBlast(state.board, tile);
            if (modern && preview) {
                const options = state.board.tiles.filter(
                    (other) =>
                        other.kind === tile.kind &&
                        !other.hidden &&
                        (other === tile || canReach(other))
                );
                pressed = aimStart(state.board, tile, p, state.fusion, options);
            } else pressed = { tile, start: p, age: 0, preview };
            return true;
        }

        if (!pressed || state.screen) return false;
        if (pressed.options) {
            const next = choosePoint(pressed, layout, p);
            if (event.type === 'up') {
                pressed = null;
                if (next) take(next);
                else notice('已取消，换个爆点试试', 0.68);
            } else if (next !== pressed.tile) {
                pressed.tile = next;
                pressed.preview = jadeAim(state.board, next, state.fusion, pressed.ids);
                if (next) {
                    play('aim');
                    vibrate?.(5);
                }
            }
            return true;
        }
        // 比较爆点时允许指尖轻微抖动，滑开取消后必须重新按下才会收牌。
        const { tile, start } = pressed;
        const tolerance = pressed.preview ? 14 : 9;
        if (Math.hypot(p.x - start.x, p.y - start.y) >= tolerance) {
            if (pressed.preview) notice('已取消，换个爆点试试', 0.68);
            pressed = null;
            return true;
        }
        if (event.type === 'up') {
            pressed = null;
            take(tile);
        }
        return true;
    }

    function restoreChallenge(run) {
        Object.assign(state, run.state);
        history.push(...run.history);
        spin = run.spin;
        state.unlocked = 1;
        state.pouring = 1.13;
        state.canRevive = state.canRevive && !!rewarded;

        // 未确认看完的视频只恢复到失败页，不恢复请求本身。
        if (state.board.tray.length === capacity || state.left === 0) {
            lose(state.left === 0 ? 'timeout' : 'lost');
        } else if (run.pending) {
            const tile = state.board.tiles.find((item) => item.id === run.pending);
            const result = resolve(state.board, tile, modern ? state.fusion : undefined);
            // 首次测量画布前只还原动画，不重复触发点选音效和振动。
            state.guide = null;
            state.revivePath = [];
            if (tile.hidden) state.reveal = { tile, result, age: 0 };
            else collect(tile, result);
        } else if (state.screen === 'revived') {
            state.adMessage = '已恢复复活后的进度';
        }
    }

    if (checkpoint) restoreChallenge(checkpoint);
    else begin(state.home ? 0 : Math.min(savedLevel(record?.level), state.unlocked));

    async function loadArt(theme) {
        if (loadingTheme || disposed) return;
        loadingTheme = theme;
        failure = false;
        const previous = art;
        const previousTheme = state.theme;
        try {
            await artSource.load(theme);
            if (disposed) return;
            if (theme === state.theme) refreshArt();
            else changeTheme(theme);
        } catch (error) {
            if (disposed) return;
            console.warn('碰局素材加载失败', error);
            art = previous;
            state.theme = previousTheme;
            failure = true;
            if (art) notice('切换失败，点主题名重试', 2);
        } finally {
            loadingTheme = null;
            if (!disposed) requestDraw();
        }
    }

    async function loadHome() {
        const selected = state.theme;
        const initial = loadArt(selected);
        artSource.prefetch(selected);
        await initial;
        if (disposed || art || !loadImage.onDemand || selected === 'orchard') return;

        // 仅大厅可离线回果园。读档中的第二关保留原主题和盘面，等待玩家重试。
        state.theme = 'orchard';
        state.fusion = newFusion(state.theme);
        sound.setTheme(state.theme);
        updateLayout();
        notice('主题暂不可用，先玩果园', 3);
        await loadArt(state.theme);
    }

    if (state.home) loadHome();
    else loadArt(state.theme);

    return {
        continuousInput: true,
        get backdrop() {
            return art?.hall;
        },
        input,
        resize(view) {
            viewport = view;
            updateLayout();
            if (state.saveFailed) save(true);

            pressed = null;
            if (state.turn?.bodies) {
                // 已经爆开的回合沿用已结算的牌位，避免旋转屏幕后再次引爆。
                state.turn.bodies = [];
            }
        },
        hit(x, y) {
            const p = local(x, y);
            if (loadingTheme) return false;
            if (!art) return failure;
            if (saveButton(p)) return true;
            if (showingSkills()) return !!showcase.hit(layout, p);
            if (state.home) return state.entering === null && lobbyButton(p) !== null;
            if (menuAt(p) !== null) return true;
            if (state.screen) return false;

            return !state.turn && !state.reveal && !!pickTile(p.x, p.y);
        },
        draw(ctx, elapsed) {
            ctx.fillStyle = '#0c1c2c';
            ctx.fillRect(0, 0, layout.widthPx, layout.heightPx);
            ctx.translate(layout.left, layout.top);
            ctx.scale(layout.scale, layout.scale);
            if (!art) {
                label(
                    ctx,
                    failure ? '载入失败，点此重试' : '碰 局',
                    center,
                    layout.height * 0.5,
                    24,
                    '#f4d188'
                );
                return false;
            }
            if (modern) {
                art.energy.time = time;
                art.energy.festival *= Math.exp(-elapsed * 0.0035);
                art.energy.power *= Math.exp(-elapsed * 0.0035);
            }
            // 两个槽都写入失败时限次补写。暂停页无持续动画，也要给短暂故障恢复的机会。
            if (state.saveFailed && saveRetries <= 3 && Date.now() - lastSave >= saveRetries * 1000)
                save(true);
            const retrying = state.saveFailed && saveRetries <= 3;
            if (showingSkills()) {
                const animated = showcase.draw(ctx, layout, art, elapsed * 0.001, produce);
                drawSaveWarning(ctx);
                return animated || retrying;
            }
            if (state.home) return drawHome(ctx, elapsed * 0.001) || retrying;
            updateClock();
            if (state.video && state.demo) {
                state.video.age += elapsed * 0.001;
                if (state.video.age >= videoSeconds) finishVideo(state.video, 'completed');
            }
            const paused =
                ['paused', 'themes', 'levels', 'revived', 'confirmRestart', 'confirmHome'].includes(
                    state.screen
                ) ||
                (state.screen === 'video' && !state.demo);
            const dt = paused ? 0 : elapsed * 0.001;
            time += dt;
            if (time > noticeUntil) state.notice = '';
            drawBoard(ctx, dt);
            drawSaveWarning(ctx);
            return !paused || retrying;
        },
        suspend() {
            sound.stop();
            pressed = null;
            state.reviveReady = false;
            reviveShownAt = null;
            if (state.saveFailed) save(true);
            if (art && state.started && !state.screen) {
                updateClock();
                if (!state.screen && state.board.tray.length === capacity) lose('lost');
                if (!state.screen) pause();
            }
        },
        dispose() {
            disposed = true;
            artSource.dispose();
            models?.dispose();
            produce?.dispose();
            fx.clear();
        }
    };
}
