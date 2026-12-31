import { createMusic } from './music.js';
import { createRewarded } from './rewarded.js';
import { cancelFade, fadeVolume } from './audioFade.js';
import { createGameClub } from './wechatClub.js';
import { createSharing } from './wechatShare.js';
import { createPackages } from './wechatPackages.js';

function viewport() {
    let info = wx.getWindowInfo?.();
    if (!(info?.windowWidth > 0 && info.windowHeight > 0)) {
        info = wx.getSystemInfoSync?.() ?? info;
    }
    if (!info) return { width: 0, height: 0 };
    const { windowWidth: width, windowHeight: height, pixelRatio, safeArea } = info;
    // 胶囊可能在安全区内部，单独给它留出上边距。
    const menu = wx.getMenuButtonBoundingClientRect?.();
    const menuBottom = menu?.bottom > 0 && menu.bottom < height ? menu.bottom : 0;
    return {
        width,
        height,
        ratio: pixelRatio || 1,
        top: Math.max(safeArea?.top || 0, menuBottom),
        bottom: Math.max(0, height - (safeArea?.bottom ?? height)),
        left: safeArea?.left || 0,
        right: Math.max(0, width - (safeArea?.right ?? width))
    };
}

function createSound(path, cache) {
    if (!wx.createInnerAudioContext) return;
    let voice;
    let disposed = false;

    function release() {
        const current = voice;
        if (!current) return;
        voice = null;
        cancelFade(current);
        cache.delete(current);
        const { audio } = current;
        try {
            audio.offError?.(current.fail);
            audio.offEnded?.(current.end);
        } catch (error) {
            console.warn('无法移除音效监听', error);
        }
        try {
            audio.destroy();
        } catch (error) {
            console.warn('无法释放音效', error);
        }
    }

    function dispose() {
        disposed = true;
        release();
    }

    function prepare() {
        try {
            // 16 是缓存目标。正在起播或响尾音的声部先保留，下次创建时再回收。
            for (const old of cache) {
                if (cache.size < 16) break;
                const paused = !old.audio.onEnded && old.audio.paused === true;
                if (old.playing && !paused) continue;
                old.release();
            }

            const audio = wx.createInnerAudioContext();
            if (!audio) return;
            const current = { audio, release, adjustable: true, playing: false, sequence: 0 };
            voice = current;
            current.end = () => {
                cancelFade(current);
                current.playing = false;
            };
            current.fail = (error) => {
                // 旧实例迟到的错误不能影响下一次重试。
                if (voice !== current) return;
                console.warn(`音效播放失败 ${path}`, error);
                release();
            };
            audio.onError(current.fail);
            audio.onEnded?.(current.end);
            // 保留微信默认的静音开关行为，不更改全局音频选项。
            audio.src = path.replace(/^\.\//, '');
        } catch (error) {
            console.warn(`音效初始化失败 ${path}`, error);
            release();
        }
    }

    function stop() {
        const current = voice;
        if (!current) return;
        current.sequence++;
        cancelFade(current);
        try {
            current.audio.stop();
            current.playing = false;
        } catch (error) {
            current.fail(error);
        }
    }

    function setRate(current, rate) {
        const { audio } = current;
        if (!current.adjustable || !('playbackRate' in audio)) return;
        const speed = Number.isFinite(rate) ? Math.min(2, Math.max(0.5, rate)) : 1;
        try {
            if (audio.playbackRate !== speed) audio.playbackRate = speed;
        } catch {
            // 部分机型只允许原速播放。
            current.adjustable = false;
        }
    }

    function soften(factor) {
        const current = voice;
        if (!current?.playing || !Number.isFinite(factor) || factor >= 1) return;
        try {
            const volume = current.audio.volume;
            if (!Number.isFinite(volume) || volume <= 0) return;
            current.volume ??= volume;
            // 对齐浏览器约 55 毫秒的余响渐变，不截断动物叫声。
            fadeVolume(current, volume * Math.max(0, factor), 4, 18);
        } catch (error) {
            current.fail(error);
        }
    }

    function play(rate = 1, volume, loop) {
        if (disposed) return;
        if (!voice) prepare();
        const current = voice;
        if (!current) return;
        cache.delete(current);
        cache.add(current);
        const { audio } = current;
        const sequence = ++current.sequence;
        cancelFade(current);
        try {
            if (audio.paused === false) audio.stop();
            if (volume !== undefined) current.volume = Math.max(0, Math.min(1, volume * 0.64));
            if (current.volume !== undefined) audio.volume = current.volume;
            if (loop !== undefined) audio.loop = loop;
            setRate(current, rate);
            current.playing = true;
            audio.play()?.catch?.((error) => {
                if (current.sequence === sequence) current.fail(error);
            });
        } catch (error) {
            current.fail(error);
        }
    }

    return { play, soften, stop, dispose };
}

export function createHost(adUnitId, groups, imagePaths, covers, enableClub = false) {
    const canvas = wx.createCanvas();
    const packages = groups && createPackages(groups, imagePaths);
    const sounds = new Set();
    const rewarded = createRewarded(adUnitId);
    return {
        canvas,
        // 安卓解锁时微信可能先通知前台，稍后才恢复屏幕画布。
        resumeDelays: [80, 220, 500, 800],
        openLobby: false,
        sharing: createSharing(covers),
        gameClub: enableClub ? createGameClub() : null,
        prepareImage: packages?.prepareImage,
        rewarded,
        createCanvas(width, height, type = '2d') {
            // 小游戏首次 createCanvas 返回主画布，后续调用可单独申请 WebGL 2 上下文。
            if (type === '2d' && wx.createOffscreenCanvas) {
                return wx.createOffscreenCanvas({ type, width, height });
            }
            const surface = wx.createCanvas();
            if (!surface || surface === canvas) return null;
            surface.width = width;
            surface.height = height;
            return surface;
        },
        createImage: () => wx.createImage(),
        // 音乐单独按需加载，不占用短音效的缓存名额。
        createMusic: (path) =>
            createMusic(path, () => wx.createInnerAudioContext?.(), packages?.prepareAsset),
        // 微信音效在首次播放才创建，此时对应主题的图片和声音已经到齐。
        createSound: (path) => createSound(packages ? packages.resolvePath(path) : path, sounds),
        vibrate(durationMs) {
            if (!Number.isFinite(durationMs) || durationMs <= 0) return;
            let type = 'light';
            if (durationMs >= 30) type = 'heavy';
            else if (durationMs >= 15) type = 'medium';
            try {
                wx.vibrateShort?.({ type, fail() {} });
            } catch {
                // 旧基础库或当前设备不支持振动时，跳过触感反馈。
            }
        },
        viewport,
        read: (key) => wx.getStorageSync(key),
        write: (key, data) => wx.setStorageSync(key, data),

        subscribe(events) {
            const down = ({ changedTouches }) => {
                const point = changedTouches[0];
                if (point) events.down(point.identifier, point.clientX, point.clientY);
            };
            const move = ({ changedTouches, touches }) => {
                for (const point of changedTouches ?? touches) {
                    events.move(point.identifier, point.clientX, point.clientY);
                }
            };
            const up = ({ changedTouches }) => {
                for (const point of changedTouches) {
                    events.up(point.identifier, point.clientX, point.clientY);
                }
            };
            const cancel = (event) => {
                const points = event?.changedTouches;
                if (!points?.length) return events.cancel();
                for (const point of points) events.cancel(point.identifier);
            };
            const hide = () => {
                rewarded?.visibility(true);
                events.hide();
            };
            const show = (options) => {
                rewarded?.visibility(false);
                events.show(options?.query?.kkTheme);
            };
            wx.onTouchStart(down);
            wx.onTouchMove(move);
            wx.onTouchEnd(up);
            wx.onTouchCancel(cancel);
            wx.onWindowResize(events.resize);
            wx.onHide(hide);
            wx.onShow(show);

            return () => {
                packages?.dispose();
                wx.offTouchStart(down);
                wx.offTouchMove(move);
                wx.offTouchEnd(up);
                wx.offTouchCancel(cancel);
                wx.offWindowResize(events.resize);
                wx.offHide(hide);
                wx.offShow(show);
            };
        }
    };
}
