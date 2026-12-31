import { colors, shells, drawYearSky } from './yearSky.js';
import {
    yearAt,
    drawYearPanel,
    drawYearNumber,
    drawYearPoster,
    saveYearPoster,
    drawYearButtons
} from './yearPanel.js';
import { drawYearTitle } from './yearTitle.js';
import { drawFriendShow } from './friendShow.js';
import { drawYearHall } from './fruitScene.js';
import { drawParade } from './yearParade.js';
import {
    awardYear,
    atMidnight,
    starHoldMs,
    yearThemes,
    letterReady,
    starAppears
} from '../utils/newYear.js';
import { knockYear, yearSound, friendSound, friendMusicVolume } from '../utils/yearSound.js';

function illuminate(show, from, art, h, vibrate) {
    show.flash = 0;
    for (const [i, [at, x, y, size, , key]] of shells.entries()) {
        if (show.age < at) break;
        const power = size / 169;
        if (from < at) {
            const force = art.theme === 'lantern' ? 0.8 : 1 + power;
            art.resonance.emit(x, h * y, (i * 3) % 12, force);
            art.energy.angle = Math.atan2(y - 0.5, x / 390 - 0.5);
            if (i === 3) vibrate?.(31);
            else if (i === 0 || i === 4) vibrate?.(12);
        }
        const flash = power * Math.exp(-4.5 * (show.age - at));
        if (flash > show.flash) {
            show.flash = flash;
            const palette = colors[show.midnight ? key : art.theme];
            show.tint = palette[i % palette.length];
        }
    }
}

export function createYearShow(state, preview, storage, createCanvas, play, vibrate, stop, save) {
    let show;
    let autoStarted = false;
    const record = state.year;

    function open(midnight, invite = false, gallery = false) {
        state.knock = null;
        state.panel = null;
        state.bookPreview = null;
        state.notice = '';
        stop();
        show = {
            midnight,
            invite,
            preview,
            age: gallery ? starAppears + 1 : 0,
            finale: null,
            held: null,
            flash: 0,
            full: record.badges.length === yearThemes.length
        };
        if (!invite && !gallery) {
            vibrate?.(18);
            yearSound(play, state.theme, midnight, -1, 0);
        }
    }

    function checkClock(now) {
        if (preview || autoStarted || record.witness) return;
        // 主烟花在开场后 5.18 秒绽放。只有自动开场才消耗本次启动的机会。
        if (!atMidnight(now, 5180)) return;
        autoStarted = true;
        open(true);
    }

    function knock(id, time) {
        const step = Number(id.slice(-1));
        const before = state.knock?.step ?? 0;
        if (step !== 1 && step !== before + 1) {
            state.knock = null;
            return;
        }
        if (step === 3) {
            open(!preview && !record.witness && atMidnight(Date.now()));
            return;
        }
        state.knock = { time, step };
        knockYear(play, state.theme, step);
        vibrate?.(step * 6);
    }

    function close() {
        stop();
        show = null;
    }

    function startFinale() {
        show.replaying = show.finale !== null;
        show.finale = 0;
        friendSound(play, -1, 0, vibrate);
    }

    function back() {
        show.held = null;
        if (show.poster) show.poster = false;
        else if (show.finale !== null) {
            stop();
            show.finale = null;
        } else close();
    }

    function poster(ctx, layout, art, produce) {
        const picture = { age: 8, flash: 0 };
        drawYearHall(ctx, layout, art, produce, state.board, 8, 0, picture);
        drawYearSky(ctx, layout.height, 5.95, art.theme, true, false);
        drawYearNumber(ctx, layout.height, 8, true);
        drawYearPoster(ctx, layout.height, art, record);
    }

    function input(event, layout, p, art, produce) {
        if (event.type === 'key') {
            if (event.key === 'Escape' && !event.repeat) back();
            return;
        }
        if (event.type === 'cancel') {
            show.held = null;
            return;
        }
        const id = yearAt(show, layout.height, p.x, p.y);
        if (event.type === 'down') {
            show.held = id;
            if (id === 'star') {
                show.pressedAt = Date.now();
                show.lit = false;
            }
        }
        if (event.type === 'move' && show.held !== id) show.held = null;
        if (event.type !== 'up') return;
        const held = show.held;
        show.held = null;
        if (!id || id !== held) return;
        if (id === 'star') {
            if (Date.now() - show.pressedAt >= starHoldMs) startFinale();
        } else if (id === 'encore') startFinale();
        else if (id === 'home') close();
        else if (id === 'play') open(show.midnight);
        else if (id === 'midnight' && preview) open(true);
        else if (id === 'back') back();
        else if (id === 'poster' && show.full) {
            const saved = saveYearPoster(createCanvas, storage, (ctx, sheet) =>
                poster(ctx, sheet, art, produce)
            );
            if (saved) show.notice = '已发起纪念海报下载';
            else show.poster = true;
        } else if (preview && yearThemes.includes(id)) {
            if (state.theme === id) open(false);
            else return id;
        }
    }

    function draw(ctx, layout, art, produce, time, dt) {
        if (show.poster) {
            poster(ctx, layout, art, produce);
            return;
        }
        const h = layout.height;
        if (show.finale !== null) {
            const from = show.finale;
            show.finale += dt;
            if (from <= letterReady) friendSound(play, from, show.finale, vibrate);
            // 转场时保留原结算画面。彩蛋独立计时，不能再次结算纪念章。
            if (show.finale < 1 && !show.replaying) {
                drawYearHall(ctx, layout, art, produce, state.board, time, dt, show);
                drawYearSky(ctx, h, show.age, art.theme, show.midnight);
                drawYearNumber(ctx, h, show.age, show.midnight);
                drawYearPanel(ctx, h, art, record, show);
            }
            drawFriendShow(ctx, layout, show.finale, show.replaying);
            drawYearButtons(ctx, show, h);
            return;
        }
        if (show.held === 'star' && !show.lit && Date.now() - show.pressedAt >= starHoldMs) {
            show.lit = true;
            vibrate?.(18);
            play('castBeat', [0, 'glimpse', 1.15, 0.38]);
        }
        const from = show.age;
        show.age += dt;
        const { age, midnight, invite } = show;
        if (!invite) {
            if (from <= 8) yearSound(play, art.theme, midnight, from, age);
            illuminate(show, from, art, h, vibrate);
            // 看到主烟花和两侧齐放才点亮纪念章。中途关闭、看海报及重播不重复记账。
            if (from < 6.25 && age >= 6.25 && !(preview && midnight)) {
                show.reward = awardYear(record, art.theme, midnight);
                show.full = record.badges.length === yearThemes.length;
                if (show.reward) save(true);
            }
        }
        const clock = invite ? 5.95 + 0.22 * Math.sin(age * 1.8) : age;
        drawYearHall(
            ctx,
            layout,
            art,
            produce,
            state.board,
            time,
            dt,
            invite ? { age: 8, flash: 0 } : show
        );
        if (!invite && age < 0.69) drawYearTitle(ctx, art.logo, h, time, null, age);
        if (!invite) drawParade(ctx, h, age, art.theme, art, midnight, produce, layout.surface);
        drawYearSky(ctx, h, clock, art.theme, midnight, !invite);
        if (!invite) drawYearNumber(ctx, h, age, midnight);
        drawYearPanel(ctx, h, art, record, show);
    }

    return {
        get active() {
            return !!show;
        },
        get musicVolume() {
            if (!show || show.invite) return;
            if (show.finale !== null) return friendMusicVolume(show.finale);
            if (show.age < 7.5 || show.held === 'star') return 0.04;
        },
        checkClock,
        open,
        knock,
        input,
        draw,
        hit(h, p) {
            return !!yearAt(show, h, p.x, p.y);
        },
        release() {
            if (show) show.held = null;
            state.knock = null;
        }
    };
}
