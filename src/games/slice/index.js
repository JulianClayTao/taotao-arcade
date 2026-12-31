import { animate, pressItem, createTurn, drawFlights, launchFlight } from './render/turn.js';
import {
    hint,
    setup,
    resolve,
    shuffle,
    capacity,
    planRevival,
    previewBlast
} from './utils/board.js';
import { drawRelay } from './render/blast.js';
import {
    lobbyAt,
    drawLobby,
    nextTheme,
    drawWelcome,
    themeDirection,
    clubButtonStyle
} from './render/lobby.js';
import { newFusion } from './utils/fusion.js';
import { levels, videoSeconds } from './config/levels.js';
import { themes } from './config/themes.js';
import { createImpact } from './render/impact.js';
import { tools, toolX, center, measure, positions, platePoint } from './render/layout.js';
import { deal, peek, revealTime, lightReveal, lightGlimpse } from './render/reveal.js';
import { advance, progress, newMission } from './utils/mission.js';
import { atMidnight, readNewYear } from './utils/newYear.js';
import { recordRun, seenItems, updateBest, readRecords } from './utils/records.js';
import { jadeAim, aimStart, choosePoint } from './render/jadeAim.js';
import { createProduce } from './render/produce.js';
import { createShatter } from './render/shatter.js';
import { drawFruitHud } from './render/fruitHud.js';
import { castDelta, startCast, advanceCast } from './render/jadeCast.js';
import { createShowcase } from './render/showcase.js';
import { createYearShow } from './render/yearShow.js';
import { createJadeAudio } from './utils/jadeAudio.js';
import { effectTitle } from './utils/jadePower.js';
import { game } from '../../config/games.js';
import { box, label } from '../../utils/canvas.js';
import { welcomeAt } from './render/ageNotice.js';
import { bookAt, bookCenter } from './render/fruitBook.js';
import { recoveryAt, fruitMenuAt, drawRecovery, drawFruitMenu } from './render/fruitMenu.js';
import { createResonance } from './render/resonance.js';
import { meterHit, drawCharge } from './render/skillBook.js';
import { createFruitBurst } from './render/fruitBurst.js';
import { ease, drawOpening, drawOrchard, displayPoint, drawFruitTip } from './render/fruitScene.js';
import { createLanternSky } from './render/lanternSky.js';
import { createGameSave } from './services/gameSave.js';
import { shareCard } from './services/shareCard.js';
import { saveChallenge } from './utils/challengeSave.js';
import { ageBadgeKey, createThemeImages } from './services/themeImages.js';

const pausedScreens = new Set(['paused', 'levels', 'revived', 'confirmRestart', 'confirmHome']);

export function createGame(
    storage,
    requestDraw,
    loadImage,
    createSound,
    createCanvas,
    vibrate,
    rewarded,
    openLobby,
    sharing,
    createMusic,
    createFruitMeshes,
    trial,
    yearPreview
) {
    // 旧十关存档保留已通过入门关的进度。
    const savedLevel = (n) => (Number.isInteger(n) && n > 0 ? 1 : 0);
    const preview = Object.keys(themes).includes(openLobby) ? openLobby : null;
    const gameSave = createGameSave(storage);
    const { saved, checkpoint } = gameSave;
    const record = saved?.concealed;
    const stats = readRecords(saved?.fruitStats);
    let theme = trial?.theme || preview || (yearPreview ? 'lantern' : 'orchard');
    if (!openLobby && saved?.fruitStats && Object.keys(themes).includes(saved.theme)) {
        theme = saved.theme;
    }
    // 分享链接只能选主题。正在进行的挑战始终按本机存档恢复。
    if (!trial && !openLobby && Object.keys(themes).includes(sharing?.launchTheme)) {
        theme = sharing.launchTheme;
    }
    if (checkpoint) theme = checkpoint.state.theme;
    const state = {
        stats,
        knock: null,
        lobbyTime: 0,
        year: readNewYear(saved?.newYear2027),
        canShare: typeof sharing?.open === 'function',
        panel: null,
        bookPreview: null,
        home: !checkpoint && !!(openLobby || record || yearPreview),
        entering: null,
        recorded: false,
        saveFailed: false,
        board: checkpoint?.state.board ?? null,
        parkedTheme: checkpoint?.state.theme ?? null,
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
        // 旧版只有音效开关，已静音的玩家升级后仍保持安静。
        musicMuted:
            typeof saved?.musicMuted === 'boolean' ? saved.musicMuted : saved?.muted === true,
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
        // 满槽或超时保留挑战关，通关或主动放弃才回到初试。
        get restartLevel() {
            return Math.min(this.board.level, this.unlocked);
        }
    };
    const sound = createJadeAudio(createSound, state.theme);
    const impact = createImpact(play);
    const year = createYearShow(
        state,
        yearPreview,
        storage,
        createCanvas,
        play,
        vibrate,
        sound.stop,
        save
    );
    const showcase = createShowcase(state, storage, createCanvas, play, vibrate, sound.stop);
    let cast = null;
    let fx = createEffects();
    let produce;
    let viewport;
    let tapTime = -Infinity;
    let lobbyPress = null;
    let slide = null;
    // 带主题参数的试玩链接直接进大厅。正常冷启动显示一次，切回前台不重复展示。
    let welcome = !trial && !openLobby && !yearPreview;
    let welcomeTime = 0;
    let ageOpen = false;
    const history = [];
    const flights = [];
    let layout;
    let clubStyle;
    let spin = 0;
    let pressed = null;
    let unlockedAudio = false;
    let music;
    let musicVolume = 0;
    let musicRetryAt = 0;
    let art;
    const artSource = createThemeImages(loadImage);
    const images = artSource.images;
    let loadingTheme = null;
    let disposed = false;
    let failure = '';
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
        if (state.theme === 'orchard') return createFruitBurst();
        return createShatter(state.theme);
    }

    function updateLayout() {
        if (!viewport) return;
        layout = measure(viewport, spin, state.board.level, state.theme);
        clubStyle = clubButtonStyle(layout);
    }

    function save(critical = false) {
        lastSave = Date.now();
        // 临时挑战只更新设置和战绩，主备槽始终保留原局的盘面、计时和解锁进度。
        const data = {
            ...saved,
            fruitStats: stats,
            muted: state.muted,
            musicMuted: state.musicMuted
        };
        if (state.year.badges.length || state.year.witness) data.newYear2027 = state.year;
        if (!state.parkedTheme) {
            data.challenge = saveChallenge(state, spin, history);
            data.theme = state.theme;
            data.concealed = { level: state.restartLevel, unlocked: state.unlocked };
        }
        const written = gameSave.write(data, critical);
        state.saveFailed = !written;
        saveRetries = written ? 0 : saveRetries + 1;
    }

    function backgroundVolume() {
        if (!unlockedAudio || state.musicMuted || welcome || ageOpen || !art) return 0;
        if (state.video || pausedScreens.has(state.screen)) return 0;
        const showVolume = year.musicVolume;
        if (showVolume !== undefined) return showVolume;
        // 试听、合技和通关时给物件声及庆典声留出空间。
        if (cast || showingSkills() || state.panel === 'book') return 0.09;
        if (state.home && state.entering === null) return 0.28;
        return 0.17;
    }

    function syncMusic(gesture = false) {
        if (!createMusic || disposed) return;
        if (!music && !gesture) return;
        const volume = backgroundVolume();
        if (!volume) {
            stopMusic();
            return;
        }
        // 前台被系统打断后，下一次手势即可续播。分包加载失败仍按原间隔重试。
        if (volume === musicVolume) {
            if (!gesture) return;
            if (Date.now() < musicRetryAt && !music?.interrupted?.()) return;
        }
        music ??= createMusic(game.music);
        musicVolume = volume;
        musicRetryAt = Date.now() + 10000;
        music.play(volume);
    }

    function stopMusic() {
        if (!musicVolume) return;
        musicVolume = 0;
        music.pause();
    }

    function play(name, value, kind) {
        if (name === 'lastPulse' && !unlockedAudio) return;
        if (!welcome && !ageOpen && !state.muted) sound.play(name, value, kind);
    }

    function notice(text, duration = 1.42) {
        state.notice = text;
        noticeUntil = time + duration;
    }

    function resetMotion() {
        impact.reset();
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

    function begin(level, opening) {
        resetMotion();
        history.length = 0;
        state.board = opening?.board ?? setup(level);
        spin = opening?.spin ?? Math.random() * Math.PI * 2;
        state.recorded = false;
        updateLayout();
        state.pouring = 0;
        if (unlockedAudio && !state.home) play('pour');
        state.best = 0;
        state.score = 0;
        state.started = false;
        state.left = levels[level].time;
        state.uses = { ...levels[level].tools };
        state.mission = newMission();
        state.fusion = newFusion(state.theme);
        state.freeze = 0;
        state.earned = '';
        state.canRevive = level === 1 && !state.parkedTheme && !!rewarded;
        state.revival = null;
        state.revivePath = [];
        state.adMessage = '';
        state.video = null;
        state.intro = level === 0;
        state.guide = opening?.guide ?? levels[level].opening?.[0] ?? null;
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

    function exitChallenge(home, nextLevel = 0) {
        const challenge = state.board.level === 1;
        if (challenge) {
            // 动画中放弃时，成绩与完成上一手的盘面保持一致。
            if (state.turn) Object.assign(state, history[history.length - 1]);
            recordRun(state);
            state.unlocked = nextLevel;
        }
        state.home = home;
        if (home) artSource.prefetch(state.theme);
        state.entering = null;
        begin(nextLevel);
        save(challenge || nextLevel === 1);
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
            showcase.open(true);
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
        stopMusic();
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
        const { atlas, hall, table, coverAtlas } = themes[state.theme];
        art = {
            theme: state.theme,
            resonance:
                state.theme === 'lantern' ? createLanternSky(play) : createResonance(state.theme),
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
            shelf: images[state.theme + 'Shelf'],
            skillIcons: images[state.theme + 'Skills'],
            rating: images[ageBadgeKey],
            logo: images[state.theme + 'Title'],
            spirits: images.jadeSpirits,
            brand: images.brand,
            produce: images[atlas]
        };
        if (produce) produce.setAtlas(art);
        else produce = createProduce(createCanvas, art, createFruitMeshes);
    }

    function pickDisplay(p) {
        const point = displayPoint(layout, p);
        return produce.pick(state.board, point.x, point.y);
    }

    function advanceSlide(dt) {
        if (lobbyPress?.drag) return { offset: lobbyPress.drag };
        if (!slide) return null;
        const duration = slide.from ? 0.56 : 0.22;
        if (!loadingTheme) slide.progress += dt / duration;
        const { progress, direction, start } = slide;
        if (progress >= 1) {
            slide = null;
            return null;
        }
        if (!slide.from) return { offset: start * (1 - ease(progress)) };
        const settle = Math.sin(Math.PI * ease((progress - 0.66) / 0.34));
        const travel = ease(progress / 0.8);
        const offset = (direction * 390 + start) * (1 - travel) - direction * 8 * settle;
        return { ...slide, offset, settle };
    }

    function changeTheme(theme, start = 0) {
        if (!artSource.ready.has(theme)) {
            slide = start ? { start, progress: 0 } : null;
            loadArt(theme, start);
            return;
        }
        const switching = theme !== state.theme;
        if (switching) {
            state.knock = null;
            if (art && state.home && !state.parkedTheme) {
                const direction = themeDirection(state.theme, theme);
                slide = { from: art, direction, start, progress: 0 };
            }
            state.theme = theme;
            fx.clear();
            fx = createEffects();
            tapTime = -Infinity;
            sound.stop();
            sound.setTheme(theme);
        }
        refreshArt();
        if (!switching && !state.parkedTheme) return;
        state.notice = '';
        stamp = Date.now();

        // 资源就绪后才还原续局，断网或反复重试都不会提前结算、消耗时间或复活机会。
        if (state.parkedTheme === theme) {
            state.parkedTheme = null;
            state.home = false;
            state.recorded = false;
            resetMotion();
            history.length = 0;
            restoreChallenge(checkpoint);
            updateLayout();
            return;
        }
        if (state.parkedTheme) {
            state.home = true;
            state.unlocked = 0;
            begin(0);
            return;
        }
        state.fusion = newFusion(theme);
        state.screen = null;
        updateLayout();
        if (year.active && yearPreview) {
            slide = null;
            year.open(false);
            return;
        }
        if (slide?.from) {
            play('themeSlide', slide.direction);
            vibrate?.(7);
        }
        save();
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
                if (pair && state.uses.shuffle) notice('找找露出的部分，或试试洗牌');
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
            notice('已重新排列');
        }
        state.uses[id]--;
        if (state.board.level === 1) save();
        play(id);
    }

    function currentShare() {
        return shareCard(state, !welcome && !ageOpen && !state.home);
    }

    function idleLobby() {
        if (!art || loadingTheme || welcome || ageOpen || year.active) return false;
        return state.home && !state.panel && !state.screen && state.entering === null;
    }

    function action(id) {
        if (id === 'share') {
            if (state.canShare) sharing.open(currentShare());
            return;
        }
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
            } else {
                const level = id === 'restart' ? state.restartLevel : id;
                exitChallenge(id === 'home', level === 1 ? state.unlocked : 0);
            }
        } else if (id === 'revive') showVideo();
        else if (id === 'skip') cancelVideo();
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
        } else if (id === 'music') {
            state.musicMuted = !state.musicMuted;
            save();
        } else if (id === 'levels') {
            if (state.board.level === 1 && state.screen === 'paused') return;
            previousScreen = state.screen;
            state.screen = 'levels';
        } else if (id === 'back') state.screen = previousScreen;
        else if (!state.reveal && (!state.turn || id === 'undo')) useTool(id);
    }

    function take(tile) {
        const result = resolve(state.board, tile, state.fusion);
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
        // 按点选前的槽位数升调，盲选延迟到揭晓时再播放。
        const held = state.board.tray.filter((item) => item.kind === tile.kind).length;
        if (tile.hidden) {
            state.guide = null;
            state.intro = false;
            state.reveal = { tile, result, age: 0, held };
            play('blind');
            vibrate?.(9);
            return;
        }
        const p = platePoint(tile, layout);
        fx.emit('select', p.x, p.y, tile.kind);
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
            launchFlight(flights, tile, board.tray, layout);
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
        if (type === 'bump') {
            fx.emit(type, x, y, 9, index);
            play(type, index);
            return;
        }
        if (type === 'sparkle') {
            fx.emit('break', x, y, tile.kind);
            return;
        }
        if (type === 'collapse') {
            fx.emit('bump', x, y + 12, 9, 0.86);
            play('pileRush', index);
            vibrate?.(11);
            return;
        }
        if (type === 'drop') {
            impact.land(x, y, index);
            // 散落时可能先触地再揭晓，统一按力度发声。入槽仍保留物件音色。
            play('land', index);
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
        if (type === 'contact') {
            const clutch = index === 1 && state.turn.clutch;
            play('bodyKnock', clutch ? 3 : index);
            vibrate?.(clutch ? 42 : 16 + index * 6);
            return;
        }
        if (type === 'impact') {
            if (!skillSound || state.theme !== 'lantern') resonate(x, y, tile.kind, index);
            const clutch = index === 1 && state.turn.clutch;
            const strong = index > 1 || clutch;
            impact.strike(x, y, index, clutch);
            const bonus = 100 * index * index;
            state.score += bonus;
            state.best = Math.max(state.best, index);
            fx.emit(strong ? 'slam' : 'hit', x, y, tile.kind, strong ? index : 0.76);
            fx.emit('combo', x, Math.max(169, y), tile.kind, index);
            if (!skillSound) play(strong ? 'slam' : 'hit', index, tile.kind);
            collectSkill();
            shake = clutch ? 9 : 4.5 + index * 1.5;
            return;
        }
        if (type !== 'sweep') fx.emit(type, x, y, tile.kind, index);
        if (type !== 'trail') play(type, index, tile.kind);
    }

    function pickTile(x, y) {
        return produce.pick(state.board, x, y)?.tile ?? null;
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
        let camera;
        if (frame.charge || shake > 0.08) {
            camera = { x: 0, y: 0, zoom: 1 };
            if (shake > 0.08) {
                camera.x = shake * Math.cos(time * 105);
                camera.y = shake * Math.sin(time * 85);
                shake *= Math.exp(-dt * 14);
            }
            if (frame.charge) {
                const scale = turn.clutch && !turn.index ? 0.055 : 0.026 + 0.006 * turn.index;
                const push = scale * frame.charge ** 2;
                camera.zoom += push;
                camera.x -= frame.center.x * push;
                camera.y -= frame.center.y * push;
            }
            ctx.translate(camera.x, camera.y);
            ctx.scale(camera.zoom, camera.zoom);
        }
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
            scene,
            camera
        );
        impact.draw(ctx, state, layout, dt, frame);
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
            if (turn.result.status === 'won') win();
            else if (turn.index) {
                notice(turn.index + 1 + ' 连爆   ·   消除 ' + turn.result.steps.length * 3 + ' 个');
            } else {
                const { flipped, covered } = turn.result.steps[0];
                const message = [
                    flipped.length && '打开 ' + flipped.length + ' 个',
                    covered.length && '封住 ' + covered.length + ' 个'
                ]
                    .filter(Boolean)
                    .join('  ·  ');
                if (message) notice(message, 0.86);
            }
            if (turn.result.status !== 'won') {
                if (turn.power) notice(turn.skill.name + '  ·  ' + effectTitle(turn.power), 1.36);
                // 先结算任务奖励，再把完整的回合写入存档。
                trackMission(turn.result);
                save();
            }
        }
        if (!state.screen && !flights.length && state.board.tray.length === capacity) lose('lost');
        drawCharge(ctx, state, layout, art, scene);
        drawFruitTip(ctx, state, layout, pressed?.preview, frame.memory, scene);
        if (dt > 0) {
            // 只拉长爆破碎片与对应的材质尾声，技能节拍、输入和倒计时仍用真实时间。
            let effectTime = dt;
            if (turn?.bodies) effectTime *= turn.clutch && !turn.index ? 0.6 : 0.7;
            sound.advance(effectTime);
            fx.draw(ctx, effectTime, art.produce);
        }
        if (state.screen && !showingSkills()) {
            if (state.canRevive && (state.screen === 'lost' || state.screen === 'timeout')) {
                // 从玩家第一次真正看到失败面板开始计时，切后台或载入图片不抵扣等待时间。
                reviveShownAt ??= Date.now();
                state.reviveReady = !state.saveFailed && Date.now() - reviveShownAt >= 400;
            }
            drawFruitMenu(ctx, state, layout);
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
        if (!state.screen && !state.turn && !state.reveal && meterHit(layout, p.x, p.y))
            return 'skills';
        return fruitMenuAt(state, layout, p.x, p.y);
    }

    function lobbyButton(p) {
        if (welcome || ageOpen) return welcomeAt(p.x, p.y, layout.height, ageOpen);
        if (state.panel) return bookAt(state, layout, p.x, p.y);
        return lobbyAt(p.x, p.y, layout.height, state.parkedTheme);
    }

    function lobbyInput(event) {
        if (state.entering !== null) return true;
        if (event.type === 'cancel') {
            if (lobbyPress?.drag) slide = { start: lobbyPress.drag, progress: 0 };
            lobbyPress = null;
            return true;
        }
        if (event.type === 'key') {
            if (event.repeat) return false;
            if (welcome || ageOpen) {
                lobbyPress = null;
                if (event.key === 'Escape' && ageOpen) ageOpen = false;
                else if (event.key === 'Enter') {
                    if (ageOpen) ageOpen = false;
                    else welcome = false;
                }
                return true;
            }
            if (event.key === 'Escape') {
                state.panel = null;
                if (state.bookPreview) sound.stop();
                state.bookPreview = null;
                fx.clear();
            } else if (event.key.toLowerCase() === 'm') action('sound');
            else return false;
            return true;
        }
        const p = local(event.x, event.y);
        if (event.type === 'down') {
            unlockedAudio = true;
            const id = lobbyButton(p);
            if (!id?.startsWith('knock')) state.knock = null;
            const swipe =
                !state.parkedTheme &&
                !state.panel &&
                (id === 'pop' ||
                    id === 'prev' ||
                    id === 'next' ||
                    Object.prototype.hasOwnProperty.call(themes, id));
            lobbyPress = { ...p, id, time, swipe, drag: 0 };
            if (id === 'pop' && !slide) {
                lobbyPress.item = pickDisplay(p);
                if (lobbyPress.item) play('press', 0, lobbyPress.item.index);
            }
            return true;
        }
        if (event.type === 'move' && lobbyPress) {
            if (!lobbyPress.swipe) return true;
            const dx = p.x - lobbyPress.x;
            const dy = p.y - lobbyPress.y;
            if (Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy)) {
                lobbyPress.item = null;
                lobbyPress.dragging = true;
                slide = null;
            }
            if (lobbyPress.dragging) lobbyPress.drag = 124 * Math.tanh(dx / 155);
            return true;
        }
        if (event.type !== 'up' || !lobbyPress) return false;
        const origin = lobbyPress;
        lobbyPress = null;
        const id = origin.id;
        const dx = p.x - origin.x;
        if (welcome || ageOpen || id === 'age') {
            if (id !== lobbyButton(p) || Math.hypot(dx, p.y - origin.y) > 12) return true;
            if (id === 'age') ageOpen = true;
            else if (id === 'back') ageOpen = false;
            else if (id === 'enter') welcome = false;
            return true;
        }
        const distance = Math.abs(dx);
        const dy = Math.abs(p.y - origin.y);
        // 轻甩与慢拖都可翻页，纵向划动、拖回原位和取消不触发物件或按钮。
        const quick = time - origin.time < 0.205 && distance > 28;
        if (origin.swipe && distance > dy * 1.3 && (distance > 48 || quick)) {
            changeTheme(nextTheme(state.theme, dx > 0 ? -1 : 1), origin.drag);
            return true;
        }
        if (origin.dragging || Math.max(distance, dy) > 15) {
            if (origin.drag) slide = { start: origin.drag, progress: 0 };
            return true;
        }
        if (!id || id !== lobbyButton(p)) return false;
        if (id.startsWith('knock')) {
            slide = null;
            year.knock(id, time);
            return true;
        }
        if (id === 'souvenir') {
            year.open(state.year.witness && !state.year.badges.length, false, true);
            return true;
        }
        if (id === 'next' || id === 'prev') {
            changeTheme(nextTheme(state.theme, id === 'next' ? 1 : -1));
            return true;
        }
        if (Object.prototype.hasOwnProperty.call(themes, id)) {
            if (state.theme !== id) changeTheme(id);
            else {
                tapTime = time;
                play('select');
            }
            return true;
        }
        if (id === 'pop' && slide) return true;
        slide = null;
        if (id === 'start') {
            state.entering = 0;
            state.notice = '';
            play('launch');
            vibrate?.(9);
        } else if (id === 'sound' || id === 'music' || id === 'skills') action(id);
        else if (id === 'restore') changeTheme(state.parkedTheme);
        else if (id === 'pop') {
            tapTime = time;
            // 大厅可提前试爆任一陈列品，只取画面中的编号，避免读到包裹内的物件。
            const kind = origin.item?.index ?? pickDisplay(p)?.index ?? 4;
            play('pop', 0, kind);
            const preview = fx.emit('listen', p.x, p.y, kind, 0.45);
            if (preview.type === 'hit') resonate(p.x, p.y, kind, 1);
            vibrate?.(8);
        } else if (id === 'replay' || id.startsWith('listen')) {
            const replay = id === 'replay';
            const kind = replay ? state.bookPreview.kind : Number(id.slice(6));
            if (replay) play('hit', 1, kind);
            else play('select', 0, kind);
            // 图鉴复用对局的消除动画，不触发盘面结算、收集或组合技。
            const pos = bookCenter(layout, kind);
            fx.clear();
            state.bookPreview = fx.emit(
                replay ? 'hit' : 'listen',
                pos.x,
                pos.y,
                kind,
                replay ? 0.76 : 0
            );
        } else {
            if (state.bookPreview) fx.clear();
            state.bookPreview = null;
            state.panel = id === 'close' ? null : id;
            play('select');
        }
        return true;
    }

    function drawHome(ctx, dt) {
        time += dt;
        sound.advance(dt);
        // 从对局返回或切换展台后，按本次停留时间轮播彩蛋提示。
        const idle = !slide && idleLobby();
        state.lobbyTime = idle ? state.lobbyTime + dt : 0;
        if (state.knock && time - state.knock.time > 3) state.knock = null;
        if (!lobbyPress && idle) year.checkClock(Date.now());
        if (year.active) {
            year.draw(ctx, layout, art, produce, time, dt);
            drawSaveWarning(ctx);
            if (loadingTheme || (failure && time < noticeUntil)) {
                label(
                    ctx,
                    loadingTheme ? '正在加载主题…' : state.notice,
                    center,
                    67,
                    15,
                    '#fff3cd'
                );
            }
            return true;
        }
        if (state.entering !== null) {
            state.entering += dt;
            if (state.entering - dt < 0.85 && state.entering >= 0.85) {
                play('pour');
                vibrate?.(12);
            }
        }
        const t = state.entering || 0;
        const motion = advanceSlide(dt);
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
            { press: lobbyPress, motion }
        );
        if (t > 1.08) {
            ctx.save();
            ctx.globalAlpha = ease((t - 1.08) / 0.44);
            drawFruitHud(ctx, state, layout, art.logo);
            drawCharge(ctx, state, layout, art);
            ctx.restore();
        }
        const previewing = state.panel === 'book';
        if (!previewing) fx.draw(ctx, dt, art.produce);
        if (t < 0.34) {
            const active = lobbyPress?.dragging ? null : lobbyPress?.id;
            drawLobby(ctx, state, layout, art, time, 1 - ease(t / 0.34), active, motion?.settle);
        }
        if (previewing && state.bookPreview) {
            return fx.draw(ctx, dt, art.produce, state.theme === 'lantern' ? 0.68 : 0.8);
        }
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
            else if (['paused', 'revived'].includes(state.screen)) action('resume');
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
        return state.screen === 'skills' || state.screen === 'won';
    }

    function offerOrchard() {
        return failure && state.parkedTheme && state.parkedTheme !== 'orchard';
    }

    function recoveryInput(event) {
        if (!failure || event.type === 'key') return false;
        if (!offerOrchard()) {
            if (event.type !== 'down') return false;
            loadArt(state.theme);
            return true;
        }
        const id = recoveryAt(layout, local(event.x, event.y));
        if (event.type === 'down') {
            lobbyPress = id;
            return !!id;
        }
        if (event.type === 'cancel' || lobbyPress !== id) lobbyPress = null;
        if (event.type === 'up' && lobbyPress) {
            lobbyPress = null;
            loadArt(id === 'retry' ? state.theme : 'orchard');
        }
        return true;
    }

    function handleInput(event) {
        if (loadingTheme) return false;
        if (!art) return recoveryInput(event);
        if (welcome || ageOpen) {
            const entering = welcome;
            const handled = lobbyInput(event);
            // 新玩家跨年时先进入空闲大厅，任何正在恢复的挑战都优先原局。
            if (
                entering &&
                !welcome &&
                !checkpoint &&
                !state.year.witness &&
                atMidnight(Date.now())
            ) {
                state.home = true;
            }
            return handled;
        }
        if (state.saveFailed && event.type === 'down' && saveButton(local(event.x, event.y))) {
            save(true);
            return true;
        }
        if (year.active) {
            const theme = year.input(event, layout, local(event.x, event.y), art, produce);
            if (theme) changeTheme(theme);
            return true;
        }
        if (showingSkills()) {
            const id = showcase.input(event, layout, local(event.x, event.y), art);
            if (id === 'share') action(id);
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
        // 广告与分享只响应完整的点击，按下后滑出、取消或换面板都不触发。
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
            if (id === 'revive' || id === 'skip' || id === 'share') {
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
            play('press', 0, tile.hidden ? undefined : tile.kind);
            const preview = previewBlast(state.board, tile);
            if (preview) {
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
        // 单件点选滑开即取消，比较爆点的手势已由上方单独处理。
        const { tile, start } = pressed;
        if (Math.hypot(p.x - start.x, p.y - start.y) >= 9) {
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
            const result = resolve(state.board, tile, state.fusion);
            // 首次测量画布前只还原动画，不重复触发点选音效和振动。
            state.guide = null;
            state.revivePath = [];
            if (tile.hidden) state.reveal = { tile, result, age: 0 };
            else collect(tile, result);
        } else if (state.screen === 'revived') {
            state.adMessage = '已恢复复活后的进度';
        }
    }

    if (trial) {
        state.home = false;
        state.unlocked = 1;
        begin(1, trial);
    } else if (!checkpoint)
        begin(state.home ? 0 : Math.min(savedLevel(record?.level), state.unlocked));

    // 续局只陈列初始物件，避免提前显示第二关盘面或把收集槽带入开场动画。
    const displayBoard = welcome && checkpoint ? setup(0, () => 0) : null;

    async function loadArt(theme, start = 0) {
        if (loadingTheme || disposed) return;
        loadingTheme = theme;
        failure = '';
        let stage = '图片加载';
        const previous = art;
        const previousTheme = state.theme;
        try {
            await artSource.load(theme);
            if (disposed) return;
            stage = '画面初始化';
            changeTheme(theme, start);
        } catch (error) {
            if (disposed) return;
            failure = error?.detail || stage + ' · ' + themes[theme].name;
            console.warn(game.title + '载入失败', failure, error?.cause ?? error);
            slide = start ? { start, progress: 0 } : null;
            art = previous;
            state.theme = previousTheme;
            if (art) {
                const message = state.parkedTheme
                    ? '原局暂时无法加载，请稍后重试'
                    : '切换失败，点主题名重试';
                notice(message, 2);
            }
        } finally {
            loadingTheme = null;
            if (!disposed) requestDraw();
        }
    }

    async function loadInitialArt() {
        const selected = state.theme;
        const initial = loadArt(selected);
        if (state.home) artSource.prefetch(selected);
        await initial;
        if (disposed || art || checkpoint || !loadImage.onDemand || selected === 'orchard') return;

        // 没有续局时，分包不可用就直接进入主包果园。
        state.theme = 'orchard';
        fx = createEffects();
        state.fusion = newFusion(state.theme);
        sound.setTheme(state.theme);
        updateLayout();
        notice('主题暂不可用，先玩果园', 3);
        await loadArt(state.theme);
    }

    if (yearPreview === 'friends') year.open(false, false, true);
    else if (yearPreview) year.open(yearPreview === 'midnight', true);
    loadInitialArt();
    const stopSharing = sharing?.subscribe?.(currentShare);

    return {
        receiveTheme(theme) {
            // 从微信会话切回只在空闲大厅换主题，不打断对局或覆盖临时续局。
            if (!idleLobby() || state.parkedTheme || lobbyPress) return;
            if (theme !== state.theme && Object.keys(themes).includes(theme)) changeTheme(theme);
        },
        get clubButton() {
            return idleLobby() ? clubStyle : null;
        },
        get backdrop() {
            return art?.hall;
        },
        input(event) {
            const handled = handleInput(event);
            // 菜单可能在按下时已处理完动作，松手仍是移动浏览器允许起播的手势。
            if (event.type === 'up' || (handled && event.type === 'key')) {
                unlockedAudio = true;
                syncMusic(true);
            }
            return handled;
        },
        resize(view) {
            viewport = view;
            year.release();
            updateLayout();
            if (state.saveFailed) save(true);

            lobbyPress = null;
            pressed = null;
            if (state.turn?.bodies) {
                // 已经爆开的回合沿用已结算的牌位，避免旋转屏幕后再次引爆。
                state.turn.bodies = [];
            }
        },
        hit(x, y) {
            const p = local(x, y);
            if (loadingTheme) return false;
            if (!art) return offerOrchard() ? recoveryAt(layout, p) !== null : !!failure;
            if (welcome || ageOpen) return lobbyButton(p) !== null;
            if (saveButton(p)) return true;
            if (year.active) return year.hit(layout.height, p);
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
                if (offerOrchard()) {
                    drawRecovery(ctx, layout, state.parkedTheme);
                    return false;
                }
                label(
                    ctx,
                    failure ? '载入失败，点此重试' : game.title,
                    center,
                    layout.height * 0.5,
                    24,
                    '#f4d188'
                );
                if (failure) label(ctx, failure, center, layout.height * 0.5 + 38, 15, '#c4d5e4');
                return false;
            }
            syncMusic();
            art.energy.time = time;
            art.energy.festival *= Math.exp(-elapsed * 0.0035);
            art.energy.power *= Math.exp(-elapsed * 0.0035);
            // 两个槽都写入失败时限次补写。暂停页无持续动画，也要给短暂故障恢复的机会。
            if (state.saveFailed && saveRetries <= 3 && Date.now() - lastSave >= saveRetries * 1000)
                save(true);
            const retrying = state.saveFailed && saveRetries <= 3;
            if (welcome || ageOpen) {
                const dt = ageOpen ? 0 : elapsed * 0.001;
                welcomeTime += dt;
                const sceneTime = welcome ? welcomeTime : time;
                const board = welcome && displayBoard ? displayBoard : state.board;
                drawOpening(ctx, layout, art, produce, board, sceneTime, null, 1, dt);
                drawWelcome(ctx, layout, art, sceneTime, ageOpen);
                return !ageOpen || retrying;
            }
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
                pausedScreens.has(state.screen) || (state.screen === 'video' && !state.demo);
            const dt = paused ? 0 : elapsed * 0.001;
            time += dt;
            if (time > noticeUntil) state.notice = '';
            drawBoard(ctx, dt);
            drawSaveWarning(ctx);
            return !paused || retrying;
        },
        suspend() {
            year.release();
            stopMusic();
            sound.stop();
            slide = null;
            lobbyPress = null;
            pressed = null;
            state.reviveReady = false;
            reviveShownAt = null;
            if (state.saveFailed) save(true);
            if (!welcome && art && state.started && !state.screen) {
                updateClock();
                if (!state.screen && state.board.tray.length === capacity) lose('lost');
                if (!state.screen) pause();
            }
        },
        dispose() {
            disposed = true;
            music?.dispose();
            stopSharing?.();
            artSource.dispose();
            produce?.dispose();
            fx.clear();
        }
    };
}
