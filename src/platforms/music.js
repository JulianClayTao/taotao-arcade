import { cancelFade, fadeVolume } from './audioFade.js';

// 长音乐交给宿主循环播放，暂停保留进度，只有出错或退出时才释放播放器。
export function createMusic(path, createAudio, prepareAsset) {
    let track;
    let active = false;
    let disposed = false;
    let sequence = 0;
    let target = 0;

    function release(error) {
        if (error && error.name !== 'NotAllowedError') console.warn('背景音乐播放失败', error);
        cancelFade(track);
        active = false;
        sequence++;
        if (!track) return;
        const { audio, fail, onPlay } = track;
        track = null;
        try {
            audio.offPlay?.(onPlay);
            audio.offError?.(fail);
            audio.removeEventListener?.('error', fail);
        } catch (error) {
            console.warn('无法移除背景音乐监听', error);
        }
        try {
            if (audio.destroy) {
                audio.destroy();
            } else {
                audio.pause();
                audio.removeAttribute('src');
                audio.load();
            }
        } catch (error) {
            console.warn('无法释放背景音乐', error);
        }
    }

    function interrupted() {
        // 播放器加载期间 paused 也可能为真，须先确认本轮确实起播过。
        if (!active || !track?.started) return false;
        try {
            return track.audio.paused === true;
        } catch (error) {
            // 系统回收原生播放器后，读取状态也可能失败，允许本次手势重新创建。
            release(error);
            return true;
        }
    }

    function pauseTrack() {
        try {
            track?.audio.pause();
        } catch (error) {
            release(error);
        }
    }

    async function play(volume) {
        if (disposed || !Number.isFinite(volume)) return;
        const previous = target;
        target = Math.max(0, Math.min(1, volume));
        let request = sequence;
        try {
            if (active && !interrupted()) {
                if (track && previous !== target) fadeVolume(track, target, 6, 30);
                return;
            }
            request = ++sequence;
            active = true;
            if (!track) {
                // 浏览器必须在用户手势中同步起播。微信等待分包时可能已切后台或关闭音乐。
                const src = prepareAsset ? await prepareAsset(path) : path;
                if (sequence !== request) return;
                const audio = createAudio();
                if (!audio) {
                    active = false;
                    return;
                }
                const fail = (error) => {
                    if (track?.audio === audio) release(error);
                };
                // 微信原生播放器可能在加载期间收到暂停，随后才通知开始播放。
                const onPlay = () => {
                    if (track?.audio !== audio) return;
                    if (active) track.started = true;
                    else pauseTrack();
                };
                track = { audio, fail, onPlay, started: false };
                audio.onError?.(fail);
                audio.onPlay?.(onPlay);
                audio.addEventListener?.('error', fail);
                audio.loop = true;
                audio.src = src;
                if (sequence !== request) return;
            }
            cancelFade(track);
            track.started = false;
            const { audio } = track;
            audio.volume = target;
            if (sequence !== request) return;
            await audio.play();
            if (sequence === request && audio.paused === false) track.started = true;
        } catch (error) {
            if (sequence === request) release(error);
        }
    }

    function pause() {
        if (!active) return;
        active = false;
        sequence++;
        cancelFade(track);
        pauseTrack();
    }

    function dispose() {
        disposed = true;
        release();
    }

    return { play, pause, dispose, interrupted };
}
