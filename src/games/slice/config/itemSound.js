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

// 按图鉴顺序配置点选拟音和碰撞副声。后两项是副声的速率和音量。
const jadeItems = [
    ['tapKoi', 'jadeTide', 1.57, 0.36], // 锦鲤
    ['tapBamboo', 'clack', 0.84, 0.49], // 竹子
    ['tapWave', 'jadeGale', 0.91, 0.37], // 海浪
    ['tapGinkgo', 'brush', 0.98, 0.45], // 银杏
    ['tapBlossom', 'jadeBlossom', 1.41, 0.34], // 梅花
    ['tapMoon', 'jadeFrost', 1.44, 0.27], // 弯月
    ['tapButterfly', 'flip', 1.38, 0.42], // 蝴蝶
    ['tapLantern', 'sweep', 0.76, 0.35], // 灯笼
    ['tapSwallow', 'counter', 1.41, 0.41], // 飞燕
    ['tapLongevity', 'reveal', 0.81, 0.46], // 寿桃
    ['tapCrab', 'combo', 0.73, 0.47], // 螃蟹
    ['tapBeads', 'lucky', 1.17, 0.43] // 紫葡萄
];

const orchardItems = [
    ['tapApple', 'fruitBite', 1.04, 0.63], // 苹果脆裂
    ['tapMelon', 'fruitThud', 0.9, 0.54], // 西瓜的空腔
    ['tapGrape', 'fruitPop', 1.1, 0.53], // 葡萄
    ['tapOrange', 'fruitPeel', 1.3, 0.56], // 橙子剥皮
    ['tapStrawberry', 'fruitSqueeze', 1.19, 0.49], // 草莓
    ['tapBanana', 'undo', 0.64, 0.38], // 香蕉
    ['tapCherry', 'fruitTwin', 1.2, 0.51], // 樱桃双弹
    ['tapPineapple', 'shuffle', 0.92, 0.32], // 菠萝硬壳
    ['tapPeach', 'fruitDrops', 1.24, 0.43], // 蜜桃
    ['tapBlueberry', 'fruitBerry', 1.37, 0.43], // 蓝莓
    ['tapKiwi', 'counter', 1.31, 0.36], // 猕猴桃
    ['tapPear', 'sweep', 0.98, 0.31] // 梨
];

const workshopItems = [
    ['tapGear', 'toolRatchet', 1.22, 0.56], // 齿轮连续咬合
    ['tapWrench', 'toolIron', 0.91, 0.58], // 扳手
    ['tapMagnet', 'toolMagnet', 0.99, 0.52], // 磁铁吸合
    ['tapBolt', 'toolLock', 1.07, 0.52], // 螺栓
    ['tapBulb', 'toolSignal', 1.17, 0.25], // 灯泡
    ['tapGauge', 'toolDial', 1.18, 0.48], // 仪表
    ['tapRobot', 'toolRobot', 1.03, 0.42], // 机器人
    ['tapBattery', 'toolValve', 1.37, 0.29], // 电池
    ['tapKeys', 'toolKeys', 1.14, 0.54], // 钥匙
    ['tapSpring', 'undo', 0.74, 0.48], // 弹簧
    ['tapHammer', 'toolHammer', 0.8, 0.42], // 锤子
    ['tapFan', 'toolMotor', 1.28, 0.29] // 叶轮
];

// 点选和入槽分别占用播放器，避免点选余音被碰撞、技能或下一次点选抢断。
function itemProfile(base, items) {
    const cues = { ...base };
    const taps = [];
    const impacts = [];
    for (const [source, ...impact] of items) {
        cues[source] = { voices: 3 };
        taps.push([source, 1, 0.6]);
        impacts.push(impact);
    }
    return { cues, taps, impacts };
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
