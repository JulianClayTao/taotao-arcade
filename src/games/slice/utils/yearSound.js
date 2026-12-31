import { mergeAt, willowAt, volleyTimes } from './newYear.js';

// 和组合技共用时间点、声道、速率、音量四元组。短音交给已有播放器自然收尾。
const knocks = {
    orchard: 'fruitBite',
    jade: 'clack',
    workshop: 'toolLock',
    lantern: 'clap',
    meadow: 'meadowNut'
};

export function knockYear(play, theme, step) {
    const rate = step === 1 ? 0.97 : 1.16;
    // 森林的松果声有一段弹跳余音，第二个字借用同音源的独立瞄准声道。
    const channel = theme === 'meadow' && step === 2 ? 'aim' : knocks[theme];
    play('castBeat', [0, channel, rate, 0.58]);
    play('castBeat', [0, 'bodyKnock', rate * 1.13, 0.2]);
}

// 火线在首束升空时亮起。先听见闷响，几十毫秒后再听见亮点裂开。
const sky = [
    [0, 'bodyKnock', 0.81, 0.52],
    [0.05, 'pileRush', 0.86, 0.24],
    [1.55, 'toolMotor', 0.74, 0.13],
    [1.76, 'counter', 0.74, 0.3],
    [2.45, 'jadeThunder', 1.24, 0.36],
    [2.56, 'jadeFrost', 1.56, 0.14],
    [2.75, 'glimpse', 1.18, 0.24],
    [3.15, 'jadeThunder', 1.1, 0.41],
    [3.24, 'jadeFrost', 1.31, 0.18],
    [3.71, 'counter', 1.02, 0.24],
    [4.05, 'jadeThunder', 1.32, 0.32],
    [4.16, 'jadeFrost', 1.38, 0.14],
    [4.63, 'toolMotor', 1.16, 0.14],
    [5.18, 'jadeThunder', 0.76, 0.63],
    [5.18, 'bodyKnock', 0.78, 0.37],
    [5.29, 'jadeFrost', 1.04, 0.27],
    [5.49, 'glimpse', 1.24, 0.29],
    [6.25, 'jadeThunder', 0.98, 0.45],
    [6.37, 'jadeFrost', 1.29, 0.23],
    [6.52, 'pileRush', 1.26, 0.15]
];

const accents = {
    orchard: [
        [0.08, 'fruitShell', 0.91, 0.44],
        [0.47, 'juiceSwirl', 0.9, 0.38],
        [0.82, 'fruitPop', 0.79, 0.48],
        [1.06, 'fruitPop', 1.02, 0.46],
        [1.27, 'fruitPop', 1.22, 0.43],
        [1.53, 'peelBurst', 0.83, 0.4],
        [2.57, 'fruitDrops', 1.2, 0.54],
        [3.29, 'tapOrange', 1.03, 0.61],
        [4.12, 'slam', 1.18, 0.45],
        [5.29, 'juiceSwirl', 0.88, 0.55],
        [5.79, 'fruitDrops', 1.09, 0.54],
        [6.46, 'iceChips', 1.16, 0.47],
        [6.89, 'fruitPop', 1.13, 0.41],
        [7.15, 'fruitPop', 1.38, 0.36]
    ],
    jade: [
        [0, 'reedSnap', 0.94, 0.41],
        [0.39, 'drift', 0.83, 0.26],
        [0.91, 'tapMoon', 1.1, 0.41],
        [1.46, 'jadeGale', 0.76, 0.34],
        [2.48, 'jadeRoar', 0.89, 0.42],
        [3.53, 'wingWind', 0.89, 0.32],
        [4.21, 'jadeTide', 1.17, 0.32],
        [5.36, 'jadeRoar', 1.07, 0.35],
        [6.32, 'jadeBlossom', 1.1, 0.4],
        [7.02, 'tapMoon', 1.19, 0.33]
    ],
    workshop: [
        [0, 'boltSnap', 0.86, 0.41],
        [0.42, 'winding', 0.86, 0.4],
        [0.81, 'toolRatchet', 0.88, 0.54],
        [1.4, 'steamJet', 1.06, 0.38],
        [2.18, 'toolLock', 0.82, 0.52],
        [2.72, 'toolRatchet', 1.18, 0.38],
        [3.18, 'toolLock', 1.01, 0.6],
        [3.68, 'toolRatchet', 1.28, 0.45],
        [4.18, 'toolLock', 1.21, 0.63],
        [4.51, 'winding', 1.36, 0.42],
        [5.18, 'slam', 0.88, 0.59],
        [5.84, 'toolKeys', 1.08, 0.51],
        [6.43, 'gearBrake', 1.15, 0.47],
        [7.06, 'tapBulb', 1.09, 0.49]
    ],
    lantern: [
        [0.01, 'drum', 0.86, 0.43],
        [0.42, 'springPipa', 0.98, 0.42],
        [0.93, 'fuse', 0.92, 0.43],
        [1.55, 'rocket', 0.78, 0.47],
        [2.49, 'fireworks', 1.13, 0.38],
        [3.18, 'springCrack', 1.15, 0.55],
        [3.51, 'rocket', 1.15, 0.31],
        [4.06, 'cymbal', 1.15, 0.28],
        [4.55, 'rocket', 0.92, 0.42],
        [5.22, 'fireworks', 0.93, 0.47],
        [5.61, 'drum', 1.08, 0.37],
        [6.26, 'fireworks', 1.12, 0.36],
        [6.73, 'joy', 1, 0.43]
    ],
    meadow: [
        [0, 'meadowPuff', 1.09, 0.49],
        [0.4, 'meadowSwirl', 0.85, 0.43],
        [0.89, 'meadowBounce', 0.93, 0.4],
        [1.52, 'tapPuppy', 1.09, 0.49],
        [1.85, 'tapKitten', 1.11, 0.44],
        [2.18, 'tapCub', 1.14, 0.43],
        [2.51, 'tapCalf', 1.09, 0.48],
        [3.42, 'meadowPaw', 1.03, 0.43],
        [4.05, 'meadowHush', 0.96, 0.54],
        [4.51, 'meadowHoof', 0.92, 0.34],
        [5.18, 'meadowParade', 1.03, 0.49],
        [5.78, 'meadowBounce', 1.14, 0.42],
        [6.42, 'meadowSnow', 0.89, 0.46],
        [7.02, 'meadowTwinkle', 1.19, 0.37]
    ]
};

const countdown = [
    [2.18, 'bodyKnock', 0.91, 0.44],
    [3.18, 'bodyKnock', 1.06, 0.48],
    [4.18, 'bodyKnock', 1.24, 0.52],
    [4.76, 'counter', 0.85, 0.46],
    [5.57, 'win', 0.98, 0.43],
    [6.91, 'jadeFrost', 1.55, 0.16],
    [7.2, 'glimpse', 1.32, 0.34]
];

// 每帧只读编排好的事件。按演出时间跨过的区间播放，掉帧不漏响，暂停不补响。
const shows = {};
const byTime = (a, b) => a[0] - b[0];
for (const [theme, effects] of Object.entries(accents)) {
    const normal = [...sky, ...effects].sort(byTime);
    shows[theme] = { normal, midnight: [...normal, ...countdown].sort(byTime) };
}

// 流光汇合时轻轻掠过，主烟花和侧面的小烟花各自保留尾音。
const finale = [
    [0, 'pileRush', 0.74, 0.18],
    [2.46, 'comet', 0.93, 0.21],
    [mergeAt, 'pileRush', 1.18, 0.24],
    [4.95, 'comet', 1.28, 0.24],
    [willowAt, 'willow', 1, 0.85],
    [willowAt, 'bodyKnock', 0.74, 0.21],
    [volleyTimes[1], 'jadeThunder', 1.25, 0.27],
    [volleyTimes[2], 'willow', 1.37, 0.36],
    [volleyTimes[3], 'jadeThunder', 0.95, 0.25]
];

function beatsBetween(play, beats, from, to) {
    for (const beat of beats) {
        if (beat[0] > to) break;
        if (beat[0] > from) play('castBeat', beat);
    }
}

export function yearSound(play, theme, midnight, from, to) {
    const show = shows[theme];
    beatsBetween(play, midnight ? show.midnight : show.normal, from, to);
}

export function friendMusicVolume(elapsed) {
    if (elapsed < willowAt - 0.2) return 0.2;
    const sinceVolley = elapsed - volleyTimes[volleyTimes.length - 1];
    if (sinceVolley <= 0) return 0.12;

    // 每 0.2 秒给播放器一个新目标，留出原有的渐变时间。读信期间保持循环，不重启曲子。
    const step = Math.min(10, Math.floor(sinceVolley * 5));
    return (12 + 2 * step) / 100;
}

export function friendSound(play, from, to, vibrate) {
    if (from < 0) play('prepareFinale');
    beatsBetween(play, finale, from, to);
    if (from < mergeAt && to >= mergeAt) vibrate?.(12);
    if (from < willowAt && to >= willowAt) vibrate?.(33);
}
