// 音量渐变属于本次播放。微信会复用播放器，取消后迟到的回调不能改变下一声。
export function cancelFade(track) {
    if (!track?.fade) return;
    clearTimeout(track.fade.timer);
    track.fade = null;
}

export function fadeVolume(track, target, steps, interval) {
    cancelFade(track);
    const { audio } = track;
    const start = audio.volume;
    const fade = { timer: null, step: 0 };
    track.fade = fade;

    function advance() {
        if (track.fade !== fade) return;
        if (fade.timer !== null) clearTimeout(fade.timer);
        try {
            fade.step++;
            if (fade.step === steps) {
                track.fade = null;
                audio.volume = target;
                return;
            }
            audio.volume = start + ((target - start) * fade.step) / steps;
            if (track.fade === fade) fade.timer = setTimeout(advance, interval);
        } catch (error) {
            track.fail(error);
        }
    }

    advance();
}
