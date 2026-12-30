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

function createSound(path) {
    if (!wx.createInnerAudioContext) return;
    let audio;
    let adjustable = true;

    function dispose() {
        const current = audio;
        if (!current) return;
        audio = null;
        try {
            current.offError?.(fail);
        } catch (error) {
            console.warn('无法移除音效监听', error);
        }
        try {
            current.destroy();
        } catch (error) {
            console.warn('无法释放音效', error);
        }
    }

    // 加载失败时只停用这一个音效，忽略销毁后才到达的错误。
    function fail(error) {
        if (!audio) return;
        console.warn(`音效播放失败 ${path}`, error);
        dispose();
    }

    try {
        audio = wx.createInnerAudioContext();
        audio.onError(fail);
        // 保留微信默认的静音开关行为，不更改全局音频选项。
        audio.src = path.replace(/^\.\//, '');
    } catch (error) {
        console.warn(`音效初始化失败 ${path}`, error);
        dispose();
        return;
    }

    function stop() {
        if (!audio) return;
        try {
            audio.stop();
        } catch (error) {
            fail(error);
        }
    }

    function setRate(rate) {
        if (!adjustable || !('playbackRate' in audio)) return;
        const speed = Number.isFinite(rate) ? Math.min(2, Math.max(0.5, rate)) : 1;
        try {
            if (audio.playbackRate !== speed) audio.playbackRate = speed;
        } catch {
            // 部分机型只允许原速播放。
            adjustable = false;
        }
    }

    function play(rate = 1) {
        if (!audio) return;
        try {
            if (audio.paused === false) audio.stop();
            setRate(rate);
            audio.play()?.catch?.(fail);
        } catch (error) {
            fail(error);
        }
    }

    return { play, stop, dispose };
}

export function createHost() {
    return {
        canvas: wx.createCanvas(),
        createImage: () => wx.createImage(),
        createSound,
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
            wx.onTouchStart(down);
            wx.onTouchMove(move);
            wx.onTouchEnd(up);
            wx.onTouchCancel(cancel);
            wx.onWindowResize(events.resize);
            wx.onHide(events.hide);
            wx.onShow(events.show);

            return () => {
                wx.offTouchStart(down);
                wx.offTouchMove(move);
                wx.offTouchEnd(up);
                wx.offTouchCancel(cancel);
                wx.offWindowResize(events.resize);
                wx.offHide(events.hide);
                wx.offShow(events.show);
            };
        }
    };
}
