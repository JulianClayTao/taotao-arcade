import { timing } from './itemTiming.js';
import { meadowCues, meadowItems } from './meadowSound.js';
import { lanternCues, lanternTaps, lanternImpacts, lanternMaterials } from './lanternSound.js';

// 大厅换景的滑入声、经过屏幕中线的材质声和底座落定的短音。
export const slideSounds = {
    orchard: {
        lead: ['sweep', 1.16, 0.22],
        events: [
            [0.19, 'fruitDrops', 1.16, 0.34],
            [0.4, 'fruitPop', 1.08, 0.32]
        ]
    },
    jade: {
        lead: ['drift', 1.16, 0.29],
        events: [
            [0.18, 'pod', 1.12, 0.27],
            [0.41, 'select', 1.08, 0.32]
        ]
    },
    workshop: {
        lead: ['steamJet', 1.21, 0.16],
        events: [
            [0.16, 'toolRatchet', 1.16, 0.27],
            [0.4, 'toolLock', 0.98, 0.37]
        ]
    },
    lantern: {
        lead: ['paper', 0.96, 0.22],
        events: [
            [0.18, 'springString', 1.03, 0.32],
            [0.39, 'spark', 1.14, 0.23]
        ]
    },
    meadow: {
        lead: ['meadowLeaf', 1.08, 0.26],
        events: [
            [0.2, 'meadowPaw', 1.12, 0.32],
            [0.4, 'meadowBounce', 1.05, 0.31]
        ]
    }
};

const cues = {
    deal: { volume: 0.48 },
    flip: { volume: 0.36, voices: 2 },
    blind: { volume: 0.44 },
    reveal: { volume: 0.62 },
    lucky: { volume: 0.63 },
    select: { volume: 0.64, rates: [1, 0.96, 1.045, 0.98] },
    aim: { source: 'select', volume: 0.32, rates: [1.18] },
    glimpse: { source: 'reveal', volume: 0.42, rates: [1.12] },
    deny: { volume: 0.58 },
    sweep: { volume: 0.38 },
    counter: { volume: 0.42 },
    land: { volume: 0.46, voices: 2, rates: [0.91, 1.05, 0.98, 1.1] },
    combo: { volume: 0.5 },
    win: { volume: 0.9 },
    lose: { volume: 0.68 },
    undo: { volume: 0.62 },
    hint: { volume: 0.52 },
    shuffle: { volume: 0.58 }
};

const itemCues = {
    ...cues,
    selectTap: { source: 'select', voices: 3, volume: 0.06 },
    hit: { volume: 0.8, rates: [1, 0.97, 1.03] },
    slam: { volume: 0.93 },
    brush: { volume: 0.4 },
    clack: { volume: 0.44 }
};

const jadeCues = {
    wingWind: { volume: 0.44 },
    reedSnap: { volume: 0.44, voices: 2 },
    ...itemCues,
    press: { source: 'clack', volume: 0.108, voices: 2 },
    jadeTide: { volume: 0.84 },
    jadeGale: { volume: 0.72 },
    jadeFrost: { volume: 0.74 },
    jadeThunder: { volume: 0.86 },
    jadeBlossom: { volume: 0.77 },
    jadeRoar: { volume: 0.8 },
    hoof: { source: 'tapDeer', landing: 'reveal', volume: 0.4 },
    fog: { source: 'tapCloud', landing: 'drift', volume: 0.38, contactGain: 0.2 },
    drift: { source: 'cloudAir', voices: 2 },
    pod: { source: 'tapLotus', landing: 'lucky', volume: 0.41 },
    lily: { source: 'tapWave', landing: 'jadeGale', volume: 0.38 },
    hop: { source: 'tapRabbit', landing: 'combo', volume: 0.44 },
    ridge: { source: 'tapPeak', landing: 'combo', volume: 0.43 }
};

const doubleTap = { source: 'combo', volume: 0.47 };

// 工坊使用零件本身的咬合声预告翻面。复用原声道，避免为每次反弹再建音频实例。
const workshopCues = {
    magPull: { volume: 0.44 },
    boltSnap: { volume: 0.44, voices: 2 },
    gearBrake: { volume: 0.44 },
    steamJet: { source: 'boilerSteam', voices: 2 },
    ...itemCues,
    press: { source: 'toolLock', volume: 0.154, voices: 2 },
    toolRatchet: { volume: 0.45 },
    toolIron: { volume: 0.44 },
    toolMagnet: { volume: 0.43 },
    toolLock: { volume: 0.42 },
    toolSignal: { volume: 0.32 },
    toolDial: { volume: 0.49 },
    valve: { source: 'tapBoiler', landing: 'toolValve', contactGain: 0.6 },
    thread: { source: 'tapBolt', landing: 'toolLock', contactGain: 0.44 },
    winding: { landing: 'toolKeys', contactGain: 0.36 },
    bearing: { source: 'tapFan', landing: 'toolMotor', contactGain: 0.43 },
    switchOn: { source: 'tapLever', landing: 'clack', contactGain: 0.45 },
    induction: { source: 'tapCoil', landing: 'brush', contactGain: 0.29 },
    stroke: { source: 'tapPiston', landing: 'toolIron', contactGain: 0.69 },
    toolKeys: { volume: 0.42 },
    toolMotor: { volume: 0.39 },
    toolValve: { volume: 0.36 },
    doubleTap,
    ratchet: { source: 'flip', volume: 0.41 },
    aim: { source: 'select', volume: 0.28, rates: [1.3] },
    glimpse: { source: 'land', volume: 0.3, rates: [1.33] },
    flip: { source: 'select', volume: 0.26, voices: 2 },
    combo: { source: 'select', volume: 0.49 },
    counter: { volume: 0.4, rates: [0.86] }
};

// 果园沿用同一组声部，接力改用短促的果汁声，避开玉牌的高频尾音。
const orchardCues = {
    peelBurst: { volume: 0.44 },
    juiceSwirl: { volume: 0.44 },
    iceChips: { volume: 0.44, voices: 2 },
    ...itemCues,
    press: { source: 'fruitThud', volume: 0.14, voices: 2 },
    ice: { source: 'springSpark', volume: 0.52 },
    fruitBite: { volume: 0.46 },
    fruitThud: { volume: 0.38 },
    fruitPop: { volume: 0.44 },
    fruitPeel: { volume: 0.39 },
    fruitSqueeze: { volume: 0.42, contactGain: 0.63 },
    peel: { source: 'tapBanana', landing: 'bananaSlice', contactGain: 0.46 },
    bananaSlice: { volume: 0.37 },
    fruitShell: { contactGain: 0.7 },
    thinSlice: { source: 'tapKiwi', landing: 'brush', contactGain: 0.32 },
    fall: { source: 'brush', landing: 'sweep', contactGain: 0.26 },
    fruitTwin: { volume: 0.41 },
    fruitDrops: { volume: 0.37 },
    fruitBerry: { volume: 0.42, contactGain: 0.32 },
    doubleTap,
    deal: { source: 'bowl', volume: 0.22 },
    aim: { source: 'counter', volume: 0.26, rates: [1.36] },
    select: { volume: 0.54, rates: [1, 0.98, 1.04, 0.97] },
    land: { volume: 0.55, voices: 2, rates: [1.03, 0.98, 1.015, 0.96] },
    flip: { volume: 0.16, voices: 2 },
    glimpse: { source: 'select', volume: 0.18, rates: [1.38] },
    combo: { source: 'select', volume: 0.28 },
    sweep: { volume: 0.34, rates: [0.97] },
    counter: { volume: 0.42, rates: [0.96] }
};

// 按图鉴顺序列出点选声、撞击声及其速率、音量。
// 后续各声跟随动画时间，依次为触发秒数、音源、速率、音量。
const jadeItems = [
    // 锦鲤
    [
        'tapKoi',
        'jadeTide',
        1.57,
        0.36,
        [0.095, 'tapKoi', 1.16, 0.46],
        [0.237, 'reveal', 1.39, 0.22]
    ],
    // 竹子
    [
        'tapBamboo',
        'clack',
        0.84,
        0.49,
        [0.081, 'tapBamboo', 1.07, 0.46],
        [0.181, 'clack', 1.32, 0.29],
        [0.245, 'brush', 1.26, 0.17]
    ],
    // 蓝莲开两层，花心聚成的露珠最后落水。
    [
        'tapWaterlily',
        'lily',
        1.21,
        0.42,
        [0.073, 'tapWaterlily', 0.92, 0.45],
        [0.161, 'tapWaterlily', 1.18, 0.32],
        [0.302, 'tapKoi', 1.24, 0.23]
    ],
    // 银杏
    [
        'tapGinkgo',
        'brush',
        0.98,
        0.45,
        [0.086, 'tapGinkgo', 1.14, 0.46],
        [0.186, 'brush', 1.56, 0.21]
    ],
    // 梅花
    [
        'tapBlossom',
        'jadeBlossom',
        1.41,
        0.34,
        [0.074, 'tapBlossom', 1.08, 0.47],
        [0.191, 'tapBlossom', 1.28, 0.39],
        [0.268, 'reveal', 1.63, 0.19]
    ],
    // 弯月
    [
        'tapMoon',
        'jadeFrost',
        1.44,
        0.27,
        [0.128, 'tapMoon', 0.98, 0.51],
        [0.252, 'tapBeads', 1.46, 0.23]
    ],
    // 蝴蝶
    [
        'tapButterfly',
        'flip',
        1.38,
        0.42,
        [0.072, 'tapButterfly', 1.18, 0.43],
        [0.199, 'tapButterfly', 1.42, 0.32]
    ],
    // 玉兔前后两次落脚，第二次带一点月光的余音。
    [
        'tapRabbit',
        'hop',
        0.93,
        0.45,
        [0.155, 'tapRabbit', 1.17, 0.36],
        [0.309, 'tapMoon', 1.23, 0.32]
    ],
    // 飞燕
    [
        'tapSwallow',
        'counter',
        1.41,
        0.41,
        [0.091, 'tapSwallow', 1.04, 0.52],
        [0.243, 'brush', 1.57, 0.18]
    ],
    // 白鹿，起跳与落蹄
    ['tapDeer', 'hoof', 1.06, 0.52, [0.084, 'brush', 1.36, 0.16], [0.293, 'tapDeer', 0.91, 0.41]],
    // 祥云只续一层渐强的风声，和起音重叠后一起散开。
    ['tapCloud', 'fog', 0.93, 0.52, [0.065, 'cloudAir', 1.04, 0.43]],
    // 莲蓬
    ['tapLotus', 'pod', 0.92, 0.52, [0.113, 'tapLotus', 1.13, 0.32], [0.242, 'tapKoi', 1.34, 0.32]]
];

const orchardItems = [
    // 苹果脆裂
    [
        'tapApple',
        'fruitBite',
        1.04,
        0.63,
        [0.078, 'tapApple', 1.22, 0.38],
        [0.21, 'fruitBite', 1.31, 0.23]
    ],
    // 西瓜的空腔
    [
        'tapMelon',
        'fruitThud',
        0.9,
        0.54,
        [0.067, 'tapMelon', 1.15, 0.39],
        [0.165, 'fruitSqueeze', 0.93, 0.36]
    ],
    // 葡萄
    [
        'tapGrape',
        'fruitPop',
        1.1,
        0.53,
        [0.093, 'fruitPop', 1.29, 0.37],
        [0.189, 'tapGrape', 1.26, 0.37],
        [0.282, 'fruitPop', 1.63, 0.28]
    ],
    // 橙子剥皮
    [
        'tapOrange',
        'fruitPeel',
        1.3,
        0.56,
        [0.073, 'tapOrange', 1.14, 0.37],
        [0.221, 'fruitDrops', 1.53, 0.27]
    ],
    // 草莓
    [
        'tapStrawberry',
        'fruitSqueeze',
        1.08,
        0.4,
        [timing.strawberryPop, 'tapStrawberry', 1.07, 0.52],
        [0.214, 'tapStrawberry', 1.31, 0.19]
    ],
    // 香蕉
    [
        'tapBanana',
        'peel',
        1,
        0.49,
        [timing.bananaFirst, 'bananaSlice', 1, 0.39],
        [timing.bananaNext, 'bananaSlice', 1.18, 0.3]
    ],
    // 樱桃双弹
    ['tapCherry', 'fruitTwin', 1.2, 0.51, [0.152, 'tapCherry', 1.22, 0.4]],
    // 菠萝硬壳
    [
        'tapPineapple',
        'fruitShell',
        1,
        0.58,
        [timing.shellSplit, 'tapPineapple', 1.09, 0.48],
        [0.254, 'fruitDrops', 0.96, 0.21]
    ],
    // 蜜桃
    [
        'tapPeach',
        'fruitDrops',
        1.24,
        0.43,
        [0.092, 'tapPeach', 1.11, 0.39],
        [0.255, 'fruitThud', 1.46, 0.23]
    ],
    // 蓝莓
    [
        'tapBlueberry',
        'fruitBerry',
        1,
        0.36,
        [timing.berryFirst, 'tapBlueberry', 0.97, 0.56],
        [timing.berryNext, 'tapBlueberry', 1.16, 0.29]
    ],
    // 猕猴桃
    ['tapKiwi', 'thinSlice', 1.07, 0.56, [timing.seedScatter, 'kiwiSeeds', 1.04, 0.38]],
    // 梨
    [
        'tapPear',
        'fall',
        1.32,
        0.19,
        [timing.pearDrop, 'tapPear', 1, 0.59],
        [0.302, 'fruitDrops', 1.14, 0.26]
    ]
];

const workshopItems = [
    // 齿轮连续咬合
    [
        'tapGear',
        'toolRatchet',
        1.22,
        0.56,
        [0.084, 'tapGear', 1.03, 0.39],
        [0.205, 'toolRatchet', 1.41, 0.38]
    ],
    // 活塞，两次冲程
    [
        'tapPiston',
        'stroke',
        1,
        0.54,
        [timing.pistonReturn, 'toolValve', 1.22, 0.15],
        [timing.pistonStrike, 'tapPiston', 1.08, 0.44]
    ],
    // 磁铁吸合
    [
        'tapMagnet',
        'toolMagnet',
        0.99,
        0.52,
        [0.102, 'tapMagnet', 0.89, 0.38],
        [0.294, 'toolLock', 1.25, 0.51]
    ],
    // 螺栓
    [
        'tapBolt',
        'thread',
        1,
        0.48,
        [0.083, 'tapBolt', 1.22, 0.3],
        [timing.boltLock, 'toolLock', 1.04, 0.5]
    ],
    // 灯泡
    [
        'tapBulb',
        'toolSignal',
        1.17,
        0.25,
        [0.091, 'tapBulb', 1.09, 0.55],
        [0.204, 'toolSignal', 1.49, 0.14]
    ],
    // 压力表
    [
        'tapGauge',
        'toolDial',
        1.18,
        0.48,
        [0.094, 'tapGauge', 1.22, 0.45],
        [0.191, 'toolIron', 1.47, 0.34]
    ],
    // 操纵杆
    ['tapLever', 'switchOn', 1, 0.47, [timing.leverLock, 'toolLatch', 1, 0.56]],
    // 铜线圈
    ['tapCoil', 'induction', 1.02, 0.55, [timing.coilArc, 'coilArc', 1.04, 0.36]],
    // 发条钥匙
    [
        'tapKeys',
        'winding',
        1.17,
        0.26,
        [timing.keyFirst, 'toolKeys', 1.06, 0.48],
        [timing.keyNext, 'toolKeys', 1.16, 0.51],
        [timing.keyRelease, 'keyRelease', 1, 0.42]
    ],
    // 弹簧
    [
        'tapSpring',
        'undo',
        0.74,
        0.48,
        [0.108, 'tapSpring', 1.09, 0.62],
        [0.247, 'toolValve', 1.68, 0.23]
    ],
    // 蒸汽锅炉
    [
        'tapBoiler',
        'valve',
        1.05,
        0.45,
        [timing.valveLeft, 'boilerSteam', 1.05, 0.36],
        [timing.valveRight, 'boilerSteam', 0.94, 0.32]
    ],
    // 叶轮
    ['tapFan', 'bearing', 1.06, 0.39, [timing.fanStart, 'fanSpin', 1, 0.5]]
];

// 点选和入槽分别占用播放器，避免点选余音被碰撞、技能或下一次点选抢断。
function itemProfile(base, items) {
    const cues = { ...base };
    const taps = [];
    const impacts = [];
    const landings = [];
    const replies = [];
    for (const [source, sound, rate, volume, ...events] of items) {
        cues[source] = { voices: 3 };
        taps.push([source, 1, 0.6]);
        impacts.push([sound, rate, volume]);
        landings.push([base[sound].landing ?? sound, rate, volume]);
        // 回声与落槽、点选分离。同一段里连续响两次的音源才额外留一条声道。
        const used = new Set();
        replies.push(
            events.map(([at, clip, speed, gain]) => {
                const channel = 'reply' + clip;
                if (!cues[channel]) cues[channel] = { source: clip };
                if (used.has(clip)) cues[channel].voices = 2;
                used.add(clip);
                return [at, channel, speed, gain];
            })
        );
    }
    return { cues, taps, impacts, landings, replies };
}

export const itemSounds = {
    jade: itemProfile(jadeCues, jadeItems),
    orchard: itemProfile(orchardCues, orchardItems),
    workshop: itemProfile(workshopCues, workshopItems),
    meadow: itemProfile({ ...itemCues, ...meadowCues }, meadowItems),
    lantern: {
        cues: { ...cues, ...lanternCues },
        materials: lanternMaterials,
        taps: lanternTaps,
        impacts: lanternImpacts
    }
};
