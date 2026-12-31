import { label } from '../utils/canvas.js';

const resizeDelays = [50, 100, 200, 400, 800, 1200];

function createStorage(host, id) {
    const key = `taotao-arcade:${id}:v1`;
    return {
        savePoster: host.savePoster,

        load(suffix = '') {
            try {
                const data = host.read(key + suffix);
                return data ? JSON.parse(data) : null;
            } catch (error) {
                console.warn('无法读取本地存档', error);
                return null;
            }
        },

        save(data, suffix = '') {
            try {
                return host.write(key + suffix, JSON.stringify(data)) !== false;
            } catch (error) {
                console.warn('本地存档写入失败', error);
                return false;
            }
        }
    };
}

// 平台输入和游戏绘制都使用逻辑像素，像素比只应用到画布缓冲区。
export function start(host, createGame, id) {
    const { canvas, resumeDelays = [] } = host;
    const ctx = canvas.getContext('2d');
    const sounds = new Set();
    let pressed = null;
    let frame = null;
    let previousTime = null;
    let backdrop;
    let viewReady = false;
    let resizeTimer = null;
    let resizeAttempts = 0;
    let resumeTimer = null;
    let awaitingPaint = false;
    let resumeStep = resumeDelays.length;
    let hidden = false;
    let disposed = false;
    loadImage.onDemand = Boolean(host.prepareImage);
    const game = createGame(
        createStorage(host, id),
        requestDraw,
        loadImage,
        createSound,
        host.createCanvas,
        host.vibrate,
        host.rewarded,
        host.openLobby,
        host.sharing,
        host.createMusic
    );

    function createSound(path) {
        if (disposed) return;
        const sound = host.createSound?.(path);
        if (!sound) return;
        sounds.add(sound);
        return {
            play(rate, volume, loop, elapsed) {
                if (!hidden && sounds.has(sound)) sound.play(rate, volume, loop, elapsed);
            },

            soften(factor) {
                if (!hidden && sounds.has(sound)) sound.soften?.(factor);
            },

            stop() {
                if (sounds.has(sound)) sound.stop();
            },
            dispose() {
                if (sounds.delete(sound)) sound.dispose();
            }
        };
    }

    async function loadImage(path) {
        if (host.prepareImage) path = await host.prepareImage(path);
        if (disposed) throw new Error('游戏已退出');
        return new Promise((resolve, reject) => {
            const image = host.createImage();
            image.onload = () => {
                image.onload = image.onerror = null;
                resolve(image);
            };
            image.onerror = (reason) => {
                image.onload = image.onerror = null;
                const error = new Error('无法读取游戏图片 ' + path);
                error.file = path.split('/').pop();
                error.reason = reason?.errMsg || reason?.message;
                reject(error);
            };
            // 两端都从当前游戏目录读取，微信包内路径不带 ./ 前缀。
            image.src = path.replace(/^\.\//, '');
        });
    }

    function requestDraw() {
        if (hidden || disposed || frame !== null) return;
        const pending = {};
        frame = pending;
        pending.id = requestAnimationFrame((time) => {
            // 取消后的回调也可能迟到，不能影响下一次回到前台的帧。
            if (frame !== pending) return;
            frame = null;
            draw(time);
        });
    }

    function cancelFrame() {
        if (!frame) return;
        const { id } = frame;
        frame = null;
        cancelAnimationFrame(id);
    }

    function draw(time) {
        // 素材先就绪时可提前重测一次，失败后沿用已安排的延时重测。
        if (!viewReady) {
            resize();
            return;
        }
        const now = time ?? Date.now();
        const elapsed = previousTime === null ? 0 : Math.min(64, Math.max(0, now - previousTime));
        ctx.save();
        const animating = game.draw(ctx, elapsed);
        ctx.restore();
        host.gameClub?.update(game.clubButton);
        awaitingPaint = false;
        if (game.backdrop !== backdrop) {
            backdrop = game.backdrop;
            host.setBackdrop?.(backdrop);
        }
        previousTime = animating ? now : null;
        if (animating) requestDraw();
    }

    function clearResumeTimer() {
        if (resumeTimer === null) return;
        clearTimeout(resumeTimer);
        resumeTimer = null;
    }

    // 暂停页画完即停。系统在解锁后重建显示表面时，间隔补画几次，不重置对局。
    function scheduleResumeDraw() {
        if (resumeTimer !== null || resumeStep >= resumeDelays.length) return;
        const pending = frame;
        const timer = setTimeout(() => {
            if (resumeTimer !== timer) return;
            clearResumeTimer();
            if (hidden || disposed || !viewReady) return;

            if (frame && frame === pending) {
                // 整个间隔都没收到这一帧，直接补画一次，不把等待时间计入动画。
                cancelFrame();
                draw(previousTime);
            } else if (!frame) requestDraw();
            scheduleResumeDraw();
        }, resumeDelays[resumeStep++]);
        resumeTimer = timer;
    }

    function clearResizeTimer() {
        if (resizeTimer === null) return;
        clearTimeout(resizeTimer);
        resizeTimer = null;
    }

    // 微信冷启动时尺寸可能晚于图片就绪，且不一定再通知窗口变化。
    function retryResize() {
        if (resizeTimer !== null) return;
        if (resizeAttempts === resizeDelays.length) {
            // 暂用独立缓冲尺寸显示提示，不能用猜测的窗口尺寸布局或接收对局操作。
            canvas.width = 390;
            canvas.height = 670;
            ctx.setTransform(1, 0, 0, 1, 0, 0);
            ctx.fillStyle = '#0c1c2c';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            label(ctx, '窗口尚未就绪，点此重试', 195, 335, 22, '#f4d188');
            return;
        }
        const delay = resizeDelays[resizeAttempts++];
        const timer = setTimeout(() => {
            if (resizeTimer !== timer) return;
            clearResizeTimer();
            resize();
        }, delay);
        resizeTimer = timer;
    }

    function resize() {
        if (hidden || disposed) return;
        cancel();
        const view = host.viewport();
        viewReady = view.width > view.left + view.right && view.height > view.top + view.bottom;
        if (!viewReady) {
            host.gameClub?.update(null);
            previousTime = null;
            clearResumeTimer();
            retryResize();
            return;
        }
        clearResizeTimer();
        resizeAttempts = 0;
        const ratio = Math.min(2.5, Math.max(1, view.ratio));
        // 相同的宽高再次赋值也会清空画布，解锁时尽量保留原有缓冲。
        const width = Math.round(view.width * ratio);
        const height = Math.round(view.height * ratio);
        if (canvas.width !== width) canvas.width = width;
        if (canvas.height !== height) canvas.height = height;
        ctx.setTransform(canvas.width / view.width, 0, 0, canvas.height / view.height, 0, 0);
        game.resize(view);
        requestDraw();
        scheduleResumeDraw();
    }

    function hide() {
        cancel();
        host.gameClub?.update(null);
        game.suspend?.();
        hidden = true;
        clearResizeTimer();
        resizeAttempts = 0;
        for (const sound of sounds) sound.stop();
        clearResumeTimer();
        resumeStep = resumeDelays.length;
        cancelFrame();
        previousTime = null;
    }

    function input(event) {
        if (hidden || !viewReady || !game.input(event)) return false;
        requestDraw();
        return true;
    }

    function cancel(pointer) {
        if (!pressed) return;
        if (pointer !== undefined && pressed.pointer !== pointer) return;
        const { x, y } = pressed;
        pressed = null;
        input({ type: 'cancel', x, y });
    }

    const unsubscribe = host.subscribe({
        resize,
        cancel,
        hide,
        show(theme) {
            if (disposed) return;
            if (hidden && resumeDelays.length) awaitingPaint = true;
            hidden = false;
            clearResumeTimer();
            resumeStep = 0;
            resize();
            if (theme) game.receiveTheme?.(theme);
        },
        key: (key, repeat) => input({ type: 'key', key, repeat }),
        hit: (x, y) => (viewReady ? game.hit?.(x, y) : resizeTimer === null),

        down(pointer, x, y) {
            if (hidden || pressed) return;
            if (!viewReady) {
                if (resizeTimer === null) {
                    resizeAttempts = 0;
                    resize();
                }
                return;
            }
            // 解锁后第一帧还没画出时，触摸不能穿透到继续游戏或复活按钮。
            if (awaitingPaint) return;
            pressed = { pointer, x, y };
            input({ type: 'down', x, y });
        },

        move(pointer, x, y) {
            if (!pressed || pressed.pointer !== pointer) return;
            pressed.x = x;
            pressed.y = y;
            input({ type: 'move', x, y });
        },

        up(pointer, x, y) {
            if (!pressed || pressed.pointer !== pointer) return;
            pressed = null;
            input({ type: 'up', x, y });
        }
    });
    resize();

    return () => {
        if (disposed) return;
        disposed = true;
        hide();
        unsubscribe();
        for (const sound of sounds) sound.dispose();
        sounds.clear();
        game.dispose?.();
        host.gameClub?.dispose();
        host.rewarded?.dispose();
    };
}
