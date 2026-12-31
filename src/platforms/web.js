import { createMusic } from './music.js';
import { createImpactAudio } from './impactAudio.js';

function viewport(canvas) {
    const rect = canvas.getBoundingClientRect();
    const style = getComputedStyle(document.body);
    return {
        width: rect.width,
        height: rect.height,
        ratio: window.devicePixelRatio || 1,
        top: parseFloat(style.paddingTop),
        right: Math.max(0, parseFloat(style.paddingRight) - (window.innerWidth - rect.right)),
        bottom: parseFloat(style.paddingBottom),
        left: Math.max(0, parseFloat(style.paddingLeft) - rect.left)
    };
}

function createSound(path) {
    if (typeof Audio !== 'function') return;
    const audio = new Audio(path);
    audio.preload = 'auto';
    audio.preservesPitch = false;
    audio.volume = 0.56;

    function stop() {
        audio.pause();
        audio.currentTime = 0;
    }

    return {
        play(rate = 1, volume = 1, loop = false) {
            stop();
            audio.loop = loop;
            audio.volume = Math.min(1, 0.56 * volume);
            audio.playbackRate = rate;
            audio.play()?.catch((error) => {
                // 快速重击和切后台都可能取消尚未起播的音效。
                if (error.name !== 'AbortError') console.warn('音效播放失败', path, error);
            });
        },
        stop,
        dispose() {
            stop();
            audio.removeAttribute('src');
            audio.load();
        }
    };
}

// 由玩家点击保存时同步调用。浏览器只能确认已发起下载，无法确认用户最终写入文件。
function savePoster(canvas, filename) {
    const link = document.createElement('a');
    if (!('download' in link) || !canvas?.toDataURL) return false;
    try {
        link.download = filename;
        link.href = canvas.toDataURL('image/png');
        if (!link.href.startsWith('data:image/png;base64,')) return false;
        link.click();
        return true;
    } catch (error) {
        console.warn('无法下载海报', error);
        return false;
    } finally {
        link.removeAttribute('href');
    }
}

export function createHost() {
    const canvas = document.querySelector('canvas');
    const preview = new URLSearchParams(location.search).get('play');
    const impact = createImpactAudio(createSound);
    let touchInput = false;

    return {
        canvas,
        savePoster,
        openLobby: ['jade', 'workshop', 'lantern', 'meadow'].includes(preview)
            ? preview
            : preview === 'fruit',
        setBackdrop(image) {
            const { classList, style } = document.body;
            if (!image?.src) {
                classList.remove('overlay');
                style.removeProperty('--backdrop');
                style.removeProperty('--overlay');
                return;
            }
            // 只替换隐藏层的图片。让宽屏两侧的虚化背景与大厅转场同时淡入。
            const layer = classList.toggle('overlay') ? '--overlay' : '--backdrop';
            style.setProperty(layer, 'url("' + image.src + '")');
        },
        rewarded: { demo: true },
        createMusic: (path) => createMusic(path, () => typeof Audio === 'function' && new Audio()),
        createSound: impact?.createSound ?? createSound,
        vibrate(durationMs) {
            if (!touchInput || document.hidden) return;
            if (!Number.isFinite(durationMs) || durationMs <= 0) return;
            try {
                navigator.vibrate?.(Math.min(50, durationMs));
            } catch {
                // 部分内嵌页面禁用震动，跳过触感反馈即可。
            }
        },
        createCanvas(width, height) {
            const surface = document.createElement('canvas');
            surface.width = width;
            surface.height = height;
            return surface;
        },
        viewport: () => viewport(canvas),
        createImage: () => new Image(),
        read: (key) => localStorage.getItem(key),
        write: (key, data) => localStorage.setItem(key, data),

        subscribe(events) {
            const controller = new AbortController();
            const options = { signal: controller.signal };

            canvas.addEventListener(
                'pointerdown',
                (event) => {
                    if (event.button !== 0 || !event.isPrimary) return;
                    // 物件入槽和连消会延后振动，保留最近一次真实触控的来源。
                    touchInput = event.isTrusted && event.pointerType === 'touch';
                    // 首次触屏在松手时才获得播放权限，后续按下仍可立即出声。
                    if (
                        event.pointerType === 'mouse' ||
                        navigator.userActivation?.hasBeenActive !== false
                    ) {
                        impact?.unlock();
                    }
                    canvas.setPointerCapture(event.pointerId);
                    // 画布在宽屏居中，指针捕获后 offset 仍以画布左上角为原点。
                    events.down(event.pointerId, event.offsetX, event.offsetY);
                },
                options
            );

            canvas.addEventListener(
                'pointerup',
                (event) => {
                    if (event.pointerType !== 'mouse') impact?.unlock();
                    events.up(event.pointerId, event.offsetX, event.offsetY);
                },
                options
            );

            const cancel = (event) => events.cancel(event.pointerId);
            canvas.addEventListener('pointercancel', cancel, options);
            canvas.addEventListener('lostpointercapture', cancel, options);
            window.addEventListener(
                'blur',
                () => {
                    touchInput = false;
                    events.cancel();
                },
                options
            );

            canvas.addEventListener(
                'pointermove',
                (event) => {
                    events.move(event.pointerId, event.offsetX, event.offsetY);
                    if (event.pointerType !== 'mouse') return;
                    canvas.style.cursor = events.hit(event.offsetX, event.offsetY) ? 'pointer' : '';
                },
                options
            );

            window.addEventListener(
                'keydown',
                (event) => {
                    if (event.metaKey || event.ctrlKey || event.altKey) return;
                    touchInput = false;
                    impact?.unlock();
                    if (events.key(event.key, event.repeat)) event.preventDefault();
                },
                options
            );

            window.addEventListener('resize', events.resize, options);
            window.addEventListener(
                'pagehide',
                (event) => {
                    touchInput = false;
                    // 历史缓存由 visibilitychange 恢复，卸载内嵌窗口时也要停止播放。
                    if (!event.persisted) events.hide();
                },
                options
            );
            document.addEventListener(
                'visibilitychange',
                () => {
                    if (document.hidden) {
                        touchInput = false;
                        events.hide();
                    } else events.show();
                },
                options
            );

            return () => {
                touchInput = false;
                controller.abort();
                impact?.dispose();
            };
        }
    };
}
