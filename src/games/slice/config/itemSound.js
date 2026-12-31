import { lanternCues, lanternTaps, lanternImpacts, lanternMaterials } from './lanternSound.js';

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
    ...itemCues,
    press: { source: 'clack', volume: 0.108, voices: 2 },
    jadeTide: { volume: 0.84 },
    jadeGale: { volume: 0.72 },
    jadeFrost: { volume: 0.74 },
    jadeThunder: { volume: 0.86 },
    jadeBlossom: { volume: 0.77 },
    jadeRoar: { volume: 0.8 }
};

const doubleTap = { source: 'combo', volume: 0.47 };

// 工坊使用零件本身的咬合声预告翻面。复用原声道，避免为每次反弹再建音频实例。
const workshopCues = {
    ...itemCues,
    press: { source: 'toolLock', volume: 0.154, voices: 2 },
    toolRatchet: { volume: 0.45 },
    toolIron: { volume: 0.44 },
    toolMagnet: { volume: 0.43 },
    toolLock: { volume: 0.42 },
    toolSignal: { volume: 0.32 },
    toolDial: { volume: 0.49 },
    toolRobot: { volume: 0.32 },
    toolKeys: { volume: 0.42 },
    toolHammer: { volume: 0.42 },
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
    ...itemCues,
    press: { source: 'fruitThud', volume: 0.14, voices: 2 },
    ice: { source: 'springSpark', volume: 0.52 },
    fruitBite: { volume: 0.46 },
    fruitThud: { volume: 0.38 },
    fruitPop: { volume: 0.44 },
    fruitPeel: { volume: 0.39 },
    fruitSqueeze: { volume: 0.42 },
    fruitTwin: { volume: 0.41 },
    fruitDrops: { volume: 0.37 },
    fruitBerry: { volume: 0.42 },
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
    // 海浪
    [
        'tapWave',
        'jadeGale',
        0.91,
        0.37,
        [0.092, 'tapWave', 0.96, 0.42],
        [0.196, 'tapKoi', 0.88, 0.36]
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
    // 灯笼
    [
        'tapLantern',
        'sweep',
        0.76,
        0.35,
        [0.085, 'tapLantern', 1.03, 0.47],
        [0.227, 'lucky', 1.32, 0.24]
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
    // 寿桃
    [
        'tapLongevity',
        'reveal',
        0.81,
        0.46,
        [0.113, 'tapLongevity', 1.08, 0.43],
        [0.25, 'tapBlossom', 1.36, 0.35]
    ],
    // 螃蟹
    ['tapCrab', 'combo', 0.73, 0.47, [0.08, 'tapCrab', 1.19, 0.42], [0.311, 'clack', 1.14, 0.39]],
    // 紫葡萄
    [
        'tapBeads',
        'lucky',
        1.17,
        0.43,
        [0.069, 'tapBeads', 0.98, 0.51],
        [0.222, 'tapBeads', 1.27, 0.39]
    ]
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
        1.19,
        0.49,
        [0.086, 'tapStrawberry', 1.24, 0.36],
        [0.206, 'fruitBerry', 1.32, 0.26]
    ],
    // 香蕉
    [
        'tapBanana',
        'undo',
        0.64,
        0.38,
        [0.069, 'tapBanana', 0.96, 0.44],
        [0.191, 'fruitPeel', 1.54, 0.36]
    ],
    // 樱桃双弹
    ['tapCherry', 'fruitTwin', 1.2, 0.51, [0.152, 'tapCherry', 1.22, 0.4]],
    // 菠萝硬壳
    [
        'tapPineapple',
        'shuffle',
        0.92,
        0.32,
        [0.085, 'tapPineapple', 1.16, 0.47],
        [0.219, 'fruitBite', 0.92, 0.42]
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
        1.37,
        0.43,
        [0.083, 'tapBlueberry', 0.99, 0.42],
        [0.221, 'fruitBerry', 1.04, 0.38],
        [0.341, 'fruitBerry', 1.51, 0.26]
    ],
    // 猕猴桃
    [
        'tapKiwi',
        'counter',
        1.31,
        0.36,
        [0.077, 'tapKiwi', 1.14, 0.39],
        [0.207, 'fruitSqueeze', 1.47, 0.27]
    ],
    // 梨
    [
        'tapPear',
        'sweep',
        0.98,
        0.31,
        [0.069, 'tapPear', 1.18, 0.37],
        [0.222, 'fruitDrops', 1.11, 0.49]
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
    // 扳手
    [
        'tapWrench',
        'toolIron',
        0.91,
        0.58,
        [0.139, 'toolIron', 1.14, 0.37],
        [0.321, 'tapWrench', 1.22, 0.46]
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
        'toolLock',
        1.07,
        0.52,
        [0.058, 'toolRatchet', 1.48, 0.43],
        [0.176, 'tapBolt', 1.18, 0.46]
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
    // 仪表
    [
        'tapGauge',
        'toolDial',
        1.18,
        0.48,
        [0.094, 'tapGauge', 1.22, 0.45],
        [0.191, 'toolIron', 1.47, 0.34]
    ],
    // 机器人
    ['tapRobot', 'toolRobot', 1.03, 0.42, [0.136, 'tapRobot', 1.25, 0.29]],
    // 电池
    [
        'tapBattery',
        'toolValve',
        1.37,
        0.29,
        [0.076, 'tapBattery', 1.24, 0.34],
        [0.202, 'toolMagnet', 1.43, 0.49]
    ],
    // 钥匙
    [
        'tapKeys',
        'toolKeys',
        1.14,
        0.54,
        [0.142, 'toolLock', 1.08, 0.5],
        [0.249, 'tapKeys', 1.27, 0.42]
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
    // 锤子
    [
        'tapHammer',
        'toolHammer',
        0.8,
        0.42,
        [0.122, 'tapHammer', 0.98, 0.59],
        [0.164, 'toolHammer', 1.13, 0.46]
    ],
    // 叶轮
    [
        'tapFan',
        'toolMotor',
        1.28,
        0.29,
        [0.113, 'tapFan', 1.14, 0.57],
        [0.206, 'toolValve', 1.35, 0.31]
    ]
];

// 点选和入槽分别占用播放器，避免点选余音被碰撞、技能或下一次点选抢断。
function itemProfile(base, items) {
    const cues = { ...base };
    const taps = [];
    const impacts = [];
    const replies = [];
    for (const [source, sound, rate, volume, ...events] of items) {
        cues[source] = { voices: 3 };
        taps.push([source, 1, 0.6]);
        impacts.push([sound, rate, volume]);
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
    return { cues, taps, impacts, replies };
}

export const itemSounds = {
    jade: itemProfile(jadeCues, jadeItems),
    orchard: itemProfile(orchardCues, orchardItems),
    workshop: itemProfile(workshopCues, workshopItems),
    lantern: {
        cues: { ...cues, ...lanternCues },
        materials: lanternMaterials,
        taps: lanternTaps,
        impacts: lanternImpacts
    }
};
