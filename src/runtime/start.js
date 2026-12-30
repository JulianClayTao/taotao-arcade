function createStorage(host, id) {
    const key = `taotao-arcade:${id}:v1`;
    return {
        load() {
            try {
                const data = host.read(key);
                return data ? JSON.parse(data) : null;
            } catch (error) {
                console.warn('无法读取本地存档', error);
                return null;
            }
        },

        save(data) {
            try {
                host.write(key, JSON.stringify(data));
                return true;
            } catch (error) {
                console.warn('存档写入失败，进度仅在本次游戏内保留', error);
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
    let viewReady = false;
    let hidden = false;
    let disposed = false;
    const game = createGame(createStorage(host, id), requestDraw, loadImage, createSound);

    function createSound(path) {
        if (disposed) return;
        const sound = host.createSound?.(path);
        if (!sound) return;
        sounds.add(sound);
        return {
            play(rate) {
                if (!hidden && sounds.has(sound)) sound.play(rate);
            },
            stop() {
                if (sounds.has(sound)) sound.stop();
            },
            dispose() {
                if (sounds.delete(sound)) sound.dispose();
            }
        };
    }

    function loadImage(path) {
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
        key: (key) => input({ type: 'key', key }),
        hit: (x, y) => viewReady && game.hit?.(x, y),

        down(pointer, x, y) {
            if (hidden || !viewReady || pressed) return;
            pressed = { pointer, x, y };
            if (game.continuousInput) input({ type: 'down', x, y });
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
    };
}
