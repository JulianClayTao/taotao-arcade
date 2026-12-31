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
    const { canvas } = host;
    const ctx = canvas.getContext('2d');
    const sounds = new Set();
    let pressed = null;
    let frame = null;
    let previousTime = null;
    let backdrop;
    let viewReady = false;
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
        host.openLobby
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
            image.onerror = () => {
                image.onload = image.onerror = null;
                reject(new Error(`无法读取游戏图片 ${path}`));
            };
            // 两端都从当前游戏目录读取，微信包内路径不带 ./ 前缀。
            image.src = path.replace(/^\.\//, '');
        });
    }

    function requestDraw() {
        if (!hidden && frame === null) frame = requestAnimationFrame(draw);
    }

    function draw(time) {
        frame = null;
        // 微信可能在窗口尺寸生效前加载好图片，此时只重新测量，不绘制未布局的场景。
        if (!viewReady) {
            resize();
            return;
        }
        const now = time ?? Date.now();
        const elapsed = previousTime === null ? 0 : Math.min(64, Math.max(0, now - previousTime));
        ctx.save();
        const animating = game.draw(ctx, elapsed);
        ctx.restore();
        if (game.backdrop !== backdrop) {
            backdrop = game.backdrop;
            host.setBackdrop?.(backdrop);
        }
        previousTime = animating ? now : null;
        if (animating) requestDraw();
    }

    function resize() {
        cancel();
        const view = host.viewport();
        viewReady = view.width > view.left + view.right && view.height > view.top + view.bottom;
        if (!viewReady) {
            previousTime = null;
            return;
        }
        const ratio = Math.min(2.5, Math.max(1, view.ratio));
        canvas.width = Math.round(view.width * ratio);
        canvas.height = Math.round(view.height * ratio);
        ctx.setTransform(canvas.width / view.width, 0, 0, canvas.height / view.height, 0, 0);
        game.resize(view);
        requestDraw();
    }

    function hide() {
        cancel();
        game.suspend?.();
        hidden = true;
        for (const sound of sounds) sound.stop();
        if (frame !== null) cancelAnimationFrame(frame);
        frame = null;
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
        if (game.continuousInput) input({ type: 'cancel', x, y });
    }

    const unsubscribe = host.subscribe({
        resize,
        cancel,
        hide,
        show() {
            hidden = false;
            resize();
        },
        multitouch: game.multitouch,
        blur: () => game.blur?.(),
        key: (key, repeat) => input({ type: 'key', key, repeat }),
        keyUp: (key) => game.heldKeys && input({ type: 'keyUp', key }),
        hit: (x, y) => viewReady && game.hit?.(x, y),

        down(pointer, x, y, device) {
            if (hidden || !viewReady) return;
            if (pressed) {
                if (game.multitouch && pointer !== pressed.pointer)
                    input({ type: 'secondary', x, y });
                return;
            }
            pressed = { pointer, x, y };
            if (game.continuousInput) {
                const event = { type: 'down', x, y };
                if (game.multitouch && device) event.device = device;
                input(event);
            }
        },

        move(pointer, x, y) {
            if (!game.continuousInput || !pressed || pressed.pointer !== pointer) return;
            pressed.x = x;
            pressed.y = y;
            input({ type: 'move', x, y });
        },

        up(pointer, x, y) {
            if (!pressed || pressed.pointer !== pointer) return;
            const origin = pressed;
            pressed = null;
            if (game.continuousInput) {
                input({ type: 'up', x, y });
                return;
            }
            const dx = x - origin.x;
            const dy = y - origin.y;
            if (Math.hypot(dx, dy) < 12) {
                input({ type: 'tap', x, y });
            } else {
                input({ type: 'swipe', x: origin.x, y: origin.y, dx, dy });
            }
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
        host.rewarded?.dispose();
    };
}
