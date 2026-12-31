import { themes } from '../config/themes.js';
import { castSounds } from '../config/castSound.js';
import { itemSounds, slideSounds } from '../config/itemSound.js';

// 默认每件升一个半音。森林的第三只再升两个半音，听到叫声就能分辨是否凑齐。
const tapSteps = [1, 2 ** (1 / 12), 2 ** (2 / 12)];
const themeSteps = {
    lantern: [1, 2 ** (2 / 12), 2 ** (4 / 12)],
    meadow: [1, 2 ** (1 / 12), 2 ** (3 / 12)]
};
// 音高的变化小于四分之一个半音，凑对的升调始终能听出来。
const touches = [
    { rate: 1, gain: 1, body: 1 },
    { rate: 0.988, gain: 0.97, body: 1.18 },
    { rate: 1.009, gain: 1.02, body: 0.89 }
];
const themed = new Set(['select', 'land', 'hit', 'slam']);
const finaleClips = ['comet', 'willow'];
const showCues = {
    toolMotor: itemSounds.workshop.cues.toolMotor,
    jadeThunder: itemSounds.jade.cues.jadeThunder,
    jadeFrost: itemSounds.jade.cues.jadeFrost
};

export function createJadeAudio(createSound, theme = 'jade') {
    const channels = new Map();
    let profile;
    let lastBump;
    let lastImpact;
    let lastRocket;
    let lastFireworks;
    let lastLanternCue;
    let lastTap;
    let previousLead;
    let sequence;

    function resetTiming() {
        lastTap = lastBump = lastImpact = -Infinity;
        previousLead = null;
        sequence = null;
        lastRocket = lastFireworks = lastLanternCue = -Infinity;
    }

    function prepareChannel(name, cue) {
        let source = cue.source || name;
        if (theme !== 'jade' && themed.has(source)) {
            source = theme + source[0].toUpperCase() + source.slice(1);
        }
        const old = channels.get(name);
        const voices = cue.voices ?? 1;
        if (old?.source === source && old.clips.length === voices) return;
        for (const clip of old?.clips ?? []) clip?.dispose?.();
        // 轮换声部让连续落槽的前一声自然收尾。
        const file = `assets/${source}.${cue.format ?? 'wav'}`;
        const clips = Array.from({ length: voices }, () => createSound?.(file));
        channels.set(name, { source, clips, index: 0 });
    }

    function setTheme(next) {
        theme = next;
        profile = {
            ...itemSounds[next].cues,
            bodyKnock: { volume: 0.44 },
            breakFree: { volume: 0.44 },
            lastPulse: { volume: 0.33 },
            pileRush: { volume: 0.32 }
        };
        resetTiming();
        for (const [name, channel] of channels) {
            if (profile[name]) continue;
            for (const clip of channel.clips) clip?.dispose?.();
            channels.delete(name);
        }
        for (const [name, cue] of Object.entries(profile)) prepareChannel(name, cue);
    }

    function strike(name, rate = 1, volume) {
        const channel = channels.get(name);
        if (!channel) return;
        const { clips, index } = channel;
        const cue = profile[name];
        const variation = cue.rates ? cue.rates[index % cue.rates.length] : 1;
        const clip = clips[index % clips.length];
        clip?.play(rate * variation, volume ?? cue.volume, false);
        channel.index++;
        return clip;
    }

    function accent(layer, gain, rate = 1) {
        if (!layer) return;
        const [name, speed, volume] = layer;
        return strike(name, speed * rate, volume * gain);
    }

    function selectItem(tap, held, material, pitch, contactGain) {
        const now = Date.now();
        const gap = now - lastTap;
        // 叫声比短促的敲击更长，连点时提前给新一声留出空间，保留上一声的尾音。
        const animal = theme === 'meadow';
        const overlap = animal ? 400 : 260;
        const density = Math.max(0, Math.min(1, (overlap - gap) / (overlap - 80)));
        if (density > 0) previousLead?.soften?.(1 - (animal ? 0.76 : 0.54) * density);
        lastTap = now;

        const steps = themeSteps[theme] ?? tapSteps;
        const variation = touches[channels.get(tap[0]).index % touches.length];
        const speed = (steps[held] ?? 1) * variation.rate;
        const strength = 0.95 + Math.min(2, Math.max(0, held)) * 0.068;
        previousLead = accent(tap, strength * variation.gain * (1 - 0.1 * density), speed);

        // 用偏低的材质声衬托起音，密集点选时减轻，避免盖过下一件。
        const body = (material ?? 'select') + 'Tap';
        const volume = profile[body].volume * variation.body * (1.48 - density * 0.67);
        strike(body, (pitch * 0.86) / variation.rate, volume * contactGain);
    }

    function bump(force) {
        if (force < 0.08) return;
        const now = Date.now();
        const since = now - lastImpact;
        // 碗中同一批接触只取一次，主爆破的起音留白，反弹时再逐渐恢复力度。
        if (since < 90 || now - lastBump < (force > 0.72 ? 82 : 110)) return;
        lastBump = now;
        const gain = Math.min(1, 0.5 + (since - 90) / 480);
        const volume = (0.07 + 0.28 * force) * gain;
        // 刚飞起来的物件可能还没揭晓，二次碰撞只由材质和相对速度决定。
        if (theme === 'workshop') return strike('select', 1.47 - 0.41 * force, volume);
        if (theme === 'jade' || theme === 'lantern') {
            return strike('land', 1.46 - 0.38 * force, volume);
        }
        strike('deal', 1.35 - 0.31 * force, volume);
    }

    // 合技的三段由动画时钟触发。每段使用不同声道，暂停、重开后不会留下延迟播放的声音。
    function fusion(name, rank, pitch) {
        const tier = Math.max(0, Math.min(2, rank));
        if (theme === 'lantern') {
            // 清盘演出先拨弦，0.43 秒响鼓，1.30 秒起奏收尾。由画面时钟触发。
            if (name === 'fusion') {
                strike('springPipa', 0.96, 0.31);
                return strike('slide', 1.13, 0.4);
            }
            if (name === 'crown') {
                lastImpact = Date.now();
                strike('cymbal', 1.12, 0.2);
                return strike('drum', 1.03, 0.38 + tier * 0.055);
            }
            lastBump = Date.now();
            strike('spark', 1.23, 0.24);
            return strike('joy', 1, 0.51);
        }
        const fruit = theme === 'orchard';
        const metal = theme === 'workshop';
        if (name === 'fusion') {
            strike('aim', 0.87 + 0.11 * tier, 0.34);
            strike('sweep', 1.13 - 0.13 * tier, 0.37 + 0.07 * tier);
            if (tier) strike('counter', 0.97 - 0.1 * tier, 0.22 + 0.05 * tier);
            return;
        }
        if (name === 'crown') {
            lastImpact = Date.now();
            const weight = 1 + (pitch - 1) * 0.54;
            strike('land', (metal ? 1.13 : 1.25) * pitch, 0.32);
            strike('slam', (1.04 - 0.105 * tier) * weight, 0.76 + 0.08 * tier);
            if (tier === 2) strike(fruit ? 'deal' : 'reveal', 1.35, 0.24);
            return;
        }
        lastBump = Date.now();
        strike('combo', 1.03 + 0.15 * tier, 0.36 + 0.08 * tier);
        strike('lucky', (metal ? 0.82 : 0.96) + 0.1 * tier, 0.32 + 0.07 * tier);
    }

    function castSkill(skill, name, rank = 0) {
        const tier = Math.max(0, Math.min(3, rank));
        const stage = name.slice(theme.length);
        const awakened = tier === 3 && skill['awake' + stage];
        const layers = awakened || skill[name];
        const impact = stage === 'Strike';
        if (impact) lastImpact = Date.now();
        if (theme === 'lantern') lastLanternCue = Date.now();
        // 灯市只调整命中力度，保留原音高和余音时长。
        const weight = impact && theme !== 'lantern' ? 1 - tier * 0.044 : 1;
        const gain = 1 + tier * (impact ? 0.05 : 0.023);
        for (const [channel, speed, volume = profile[channel].volume] of layers) {
            if (channel === 'rocket') lastRocket = Date.now();
            strike(channel, speed * weight, volume * gain);
        }
    }

    // 跟随画面时间，停帧不会补响。新一轮消除只替换尚未触发的声响。
    function advance(dt) {
        if (!sequence || dt <= 0) return;
        sequence.age += dt;
        while (sequence.index < sequence.events.length) {
            const [at, channel, rate, volume] = sequence.events[sequence.index];
            if (sequence.age < at) return;
            strike(channel, rate, volume);
            sequence.index++;
        }
        sequence = null;
    }

    function sky(name, rank) {
        if (theme !== 'lantern') return;
        const now = Date.now();
        const tier = Math.max(0, Math.min(3, rank));
        // 技能起势和命中时给命中声留出空间，让背景烟花各自响完。
        const skyGain = now - lastLanternCue < 1100 ? 0.33 : 1;
        if (name === 'rocket') {
            if (now - lastRocket < 440) return;
            lastRocket = now;
            return strike(
                name,
                1.19 - tier * 0.08,
                (profile.rocket.volume + tier * 0.035) * skyGain
            );
        }
        if (now - lastFireworks < 480) return;
        lastFireworks = now;
        const gain = now - lastImpact < 380 ? 0.68 * skyGain : skyGain;
        strike(name, 1.12 - tier * 0.08, (profile.fireworks.volume + tier * 0.064) * gain);
    }

    function play(name, value = 0, kind) {
        // 松手后有一段安静的转场，趁此时解码长尾音，不占普通对局的预加载时间。
        if (name === 'prepareFinale') {
            for (const clip of finaleClips) {
                profile[clip] = { format: 'mp3', volume: 1, voices: clip === 'willow' ? 2 : 1 };
                prepareChannel(clip, profile[clip]);
            }
            return;
        }
        if (name === 'select' || name === 'pop' || name === 'launch') sequence = null;
        if (name === 'lastPulse') return strike(name, 1, value < 4 ? 0.33 : 0.19);
        // 撞击随连消逐次加重，低频先收住，再让主题材质和后续的奖励音出头。
        if (name === 'bodyKnock') {
            const tier = Math.min(2, Math.max(0, value - 1));
            return strike(name, 1.06 - tier * 0.105, profile.bodyKnock.volume + 0.065 * tier);
        }
        if (name === 'pileRush') return strike(name, 1.02 - value * 0.1);
        if (name === 'themeSlide') {
            const { lead, events } = slideSounds[theme];
            sequence = { events, index: 0, age: 0 };
            return accent(lead, 1, value < 0 ? 0.95 : 1);
        }
        // 技能事件的两个参数是演出编号和稀有度，和普通碰撞的力度、物件编号分开处理。
        if (name === 'castBeat') {
            const [, clip, speed, gain] = value;
            if (typeof clip === 'number') return accent(itemSounds[theme].taps[clip], gain, speed);
            // 跨主题演出按需借用声道。普通对局不预载，换主题时仍由 setTheme 统一释放。
            if (!profile[clip] && showCues[clip]) {
                profile[clip] = showCues[clip];
                prepareChannel(clip, profile[clip]);
            }
            return strike(clip, speed, gain);
        }
        const skill = castSounds[theme][value];
        if (Array.isArray(skill?.[name])) return castSkill(skill, name, kind);
        const fruit = theme === 'orchard';
        const metal = theme === 'workshop';
        const lantern = theme === 'lantern';
        const sounds = itemSounds[theme];
        const material = sounds.materials?.[kind];
        const impact = sounds.impacts[kind];
        const cue = impact && profile[impact[0]];
        // 云气等轻柔物件只压低共用的敲击层，保留主音和连点升调。
        const contactGain = cue?.contactGain ?? 1;
        const pitch = themes[theme].pitch?.[kind] ?? 1;
        const force = Math.max(0, Math.min(1, value));
        const chain = Math.max(0, Math.min(2, value - 2));
        if (name === 'pop' || name === 'select') {
            const tap = sounds.taps[kind];
            if (tap) return selectItem(tap, value, material, pitch, contactGain);
            if (lantern) return strike('springString', 1, 0.32);
            if (name === 'select') return strike('select', pitch);
            strike('land', metal ? 0.91 : 1.26, fruit ? 0.3 : 0.37);
            return strike('select', 1.14 * pitch, 0.46);
        }

        switch (name) {
            case 'press': {
                const quiet = Date.now() - lastTap < 115;
                const rate = 1.04 + (pitch - 1) * 0.65;
                return strike(name, rate, profile.press.volume * contactGain * (quiet ? 0.43 : 1));
            }
            case 'sweep':
            case 'counter': {
                // 吸入声比碰撞略早到峰值，给三消的第一下留出空间。
                const speed = name === 'sweep' ? 0.96 : 1.02;
                return strike(name, speed, lantern ? 0.135 : 0.19);
            }
            case 'light':
                if (!lantern) return;
                return strike('light', 0.82 + 0.05 * Math.max(0, Math.min(11, value - 1)));
            case 'rocket':
            case 'fireworks':
                return sky(name, value);
            case 'fusion':
            case 'crown':
            case 'finish':
                return fusion(name, value, pitch);
            case 'launch':
                if (lantern) {
                    strike('clap', 1.04, 0.25);
                    return strike('slide', 1.1, 0.42);
                }
                strike('select', theme === 'jade' ? 1.08 : 0.84, fruit ? 0.37 : 0.52);
                return strike('sweep', theme === 'jade' ? 0.78 : 0.61, 0.55);
            case 'pour':
                if (lantern) {
                    strike('rattle', 0.97, 0.32);
                    return strike('springPipa', 1.06, 0.37);
                }
                if (fruit) {
                    strike('deal', 0.96, 0.63);
                    return strike('slam', 1.18, 0.42);
                }
                strike('deal', metal ? 1.13 : 1.26, 0.4);
                return strike('land', metal ? 0.83 : 1.16, 0.63);
            case 'land': {
                lastBump = Date.now();
                // 物件触底常与下一次点击重叠，按最近的点选时间给主音让位。
                const level = lastBump - lastTap < 138 ? 0.48 : 1;
                if (lantern) {
                    if (impact) {
                        const reply = impact[3];
                        strike(reply, pitch, 0.053 * level);
                        strike(material, pitch, 0.068 * level);
                    }
                    return strike(
                        'land',
                        (1.12 - 0.18 * force) * pitch,
                        impact ? 0.13 * level : 0.19
                    );
                }
                accent(sounds.landings[kind], 0.085 * level, 0.97);
                if (!force) {
                    const volume = profile.land.volume * contactGain * (impact ? 0.32 * level : 1);
                    return strike('land', (fruit ? 1.09 : 1) * pitch, volume);
                }
                if (fruit) {
                    return strike(
                        'land',
                        (1.02 - 0.19 * force) * pitch,
                        (0.2 + force * 0.13) * contactGain
                    );
                }
                return strike(
                    'land',
                    (1.1 - 0.28 * force) * pitch,
                    (0.21 + force * 0.2) * contactGain
                );
            }
            case 'bump':
                return bump(force);
            case 'hit':
            case 'slam': {
                lastImpact = Date.now();
                const heavy = name === 'slam';
                let events = lantern ? cue?.replies : sounds.replies[kind];
                // 只在自动连消时补叫声。等爆破起音过去再响，暂停或点下一只会取消。
                if (theme === 'meadow' && heavy && events) {
                    const [voice] = sounds.taps[kind];
                    events = [...events, [0.18, voice, 1 + 0.055 * chain, 0.32]];
                }
                sequence = events ? { events, age: 0, index: 0 } : null;
                if (lantern) {
                    // 独立消除声在前，压低共用鼓点和材质声。连爆仍逐次升调。
                    lastLanternCue = lastImpact;
                    const backing = events ? 0.25 : 0.44;
                    accent(impact, cue?.impactGain ?? 0.28);
                    strike(material || 'land', 1.1 * pitch, (heavy ? 0.25 : 0.21) * backing);
                    const rate = heavy ? 1.04 + chain * 0.12 : 0.92;
                    const volume = heavy ? 0.46 + chain * 0.03 : 0.43;
                    return strike('festive', rate, volume * backing);
                }
                const weight = 1 + 0.55 * (pitch - 1);
                accent(impact, heavy ? 1.08 : 1, 1.06 - chain * 0.05);
                // 让出物件动作声的空间，连爆仍保留更低、更重的撞击。
                let backing = 1;
                if (events) backing = (theme === 'jade' ? 0.27 : 0.48) * contactGain;
                if (fruit) {
                    if (!impact) strike('land', heavy ? 0.96 : 1.12, 0.25);
                    if (!heavy) return strike('hit', 1.05 * weight, 0.69 * backing);
                    return strike(
                        'slam',
                        (1.04 - chain * 0.08) * weight,
                        (0.72 + chain * 0.06) * backing
                    );
                }
                if (!impact) strike('land', metal ? 1.07 : 1.25, heavy ? 0.35 : 0.26);
                if (!heavy) return strike('hit', weight, (metal ? 0.74 : 0.62) * backing);
                return strike(
                    'slam',
                    (1 - chain * 0.1) * weight,
                    ((metal ? 0.8 : 0.69) + chain * 0.045) * backing
                );
            }
            case 'combo':
                // 连爆奖励比主撞击晚 150 毫秒，零件低频收紧，玉石靠清脆的高音收尾。
                lastBump = Date.now();
                if (lantern) {
                    strike('clap', 1.06 + chain * 0.1, 0.21);
                    return strike('combo', 1.04 + chain * 0.13, 0.27 + chain * 0.03);
                }
                if (fruit) {
                    strike('deal', 1.22 + chain * 0.08, 0.35 + chain * 0.07);
                    return strike('combo', 1.13 + chain * 0.14, 0.25 + chain * 0.05);
                }
                strike('land', (metal ? 0.92 : 1.22) + chain * 0.08, 0.19 + chain * 0.05);
                return strike('combo', 1.03 + chain * 0.14, 0.41 + chain * 0.07);
            case 'flip': {
                if (fruit) return strike('flip', 1.33 - 0.16 * Math.min(1, value / 6));
                const spread = Math.max(0, Math.min(1, (value - 1) / 7));
                return strike('flip', 1.13 - 0.22 * spread, profile.flip.volume + 0.12 * spread);
            }
            default:
                return strike(name);
        }
    }

    setTheme(theme);
    return {
        setTheme,
        play,
        advance,

        stop() {
            resetTiming();
            for (const channel of channels.values()) {
                for (const clip of channel.clips) clip?.stop();
                channel.index = 0;
            }
        }
    };
}
