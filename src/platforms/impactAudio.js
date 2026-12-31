// 在第一次手势前预取短音效。浏览器要求在手势中启用 AudioContext。
export function createImpactAudio(fallback) {
    const Context = window.AudioContext || window.webkitAudioContext;
    if (!Context || location.protocol === 'file:') return;
    let context;
    let output;
    let closed = false;
    const clips = new Map();

    function unlock() {
        if (closed) return;
        if (!context) {
            try {
                context = new Context({ latencyHint: 'interactive' });
            } catch {
                closed = true;
                return;
            }
            output = context.destination;
            // 全场只建一次均衡器，补一点物件的低中频，收住金属连击的尖锐高频。
            if (context.createBiquadFilter) {
                const treble = context.createBiquadFilter();
                treble.type = 'highshelf';
                treble.frequency.value = 3250;
                treble.gain.value = -2.3;
                const body = context.createBiquadFilter();
                body.type = 'lowshelf';
                body.frequency.value = 390;
                body.gain.value = 1.6;
                body.connect(treble).connect(output);
                output = body;
            }
            for (const clip of clips.values()) decode(clip);
        }
        if (context.state !== 'running') context.resume().catch(() => {});
    }

    function decode(clip) {
        clip.ready = clip.data
            .then((data) => {
                if (!data || closed) return null;
                return context.decodeAudioData(data);
            })
            .catch(() => null);
    }

    function createSound(path) {
        if (!clips.has(path)) {
            const data = fetch(path)
                .then((response) => (response.ok ? response.arrayBuffer() : null))
                .catch(() => null);
            const clip = { data };
            clips.set(path, clip);
            if (context) decode(clip);
        }
        const clip = clips.get(path);
        let id = 0;
        let source;
        let backup;

        function stop() {
            id++;
            // 松手有时正好落在波峰，极短淡出避免截断音频时产生爆音。
            if (source) {
                const { gain, voice } = source;
                const t = context.currentTime;
                gain.gain.cancelScheduledValues(t);
                gain.gain.setValueAtTime(gain.gain.value, t);
                gain.gain.linearRampToValueAtTime(0, t + 0.016);
                voice.stop(t + 0.017);
            }
            source = null;
            backup?.stop();
        }

        return {
            async play(rate = 1, volume = 1, loop = false, elapsed) {
                stop();
                const token = id;
                const start = performance.now();
                const buffer = await clip.ready;
                if (token !== id) return;
                if (!buffer || !context) {
                    backup ??= fallback(path);
                    backup?.play(rate, volume, loop);
                    return;
                }
                // 持续音按手势进度播放，首帧解码和中途恢复声音都不改变听到的力度。
                let offset = 0;
                if (elapsed !== undefined) {
                    offset = (elapsed + (performance.now() - start) / 1000) * rate;
                    if (offset >= buffer.duration) return;
                }
                const gain = context.createGain();
                gain.gain.value = 0.64 * volume;
                const voice = context.createBufferSource();
                voice.buffer = buffer;
                voice.loop = loop;
                voice.playbackRate.value = rate;
                voice.connect(gain).connect(output);
                voice.onended = () => {
                    voice.disconnect();
                    gain.disconnect();
                    if (source?.voice === voice) source = null;
                };
                source = { voice, gain };
                voice.start(0, offset);
            },

            // 连点只压低上一件的余响，保留原本的结束时间。
            soften(factor) {
                if (!source) return;
                const level = source.gain.gain;
                const t = context.currentTime;
                level.setValueAtTime(level.value, t);
                level.linearRampToValueAtTime(level.value * factor, t + 0.055);
            },

            stop,
            dispose() {
                stop();
                backup?.dispose();
            }
        };
    }

    return {
        unlock,
        createSound,
        dispose() {
            closed = true;
            clips.clear();
            context?.close().catch(() => {});
        }
    };
}
