import { timing } from './itemTiming.js';

// 碰撞先落在木盘，只有已经揭晓的物件才叠加相应材质。
export const lanternMaterials = [
    'paper', // 宫灯
    'select', // 年橘
    'paper', // 锦鲤灯
    'paper',
    'rattle',
    'select', // 金羊灯的竹骨
    'select',
    'coin',
    'rattle',
    'paper',
    'rattle',
    'paper' // 倒福字
];

// 点选拟音、基准音高、音量、入槽轻响。后两项指定消除声及其在混音中的增益。
export const lanternTaps = [
    ['springPipa', 1, 0.59, 'clap', 'lanternWick', 0.68], // 宫灯，纸面和竹骨轻弹
    ['springCitrus', 1, 0.6, 'spark', 'springZest', 0.86], // 年橘，橘皮迸裂
    ['springKoi', 1, 0.57, 'spark', 'springFlute', 0.68], // 锦鲤灯，纸灯轻响，水泡上浮
    ['springPocket', 1, 0.61, 'cymbal', 'unseal', 0.85], // 红包，纸封弹开
    ['springCrack', 1, 0.64, 'cymbal', 'fuse', 0.94], // 爆竹，三声脆响
    ['springLamb', 1, 0.57, 'rattle', 'springHorn', 0.64], // 金羊灯，竹骨轻弹带动金饰
    ['springJiaozi', 1, 0.58, 'clap', 'springSteam', 0.8], // 饺子，落盘回弹
    ['springGold', 0.94, 0.6, 'cymbal', 'ingot', 0.84], // 元宝，厚重金属碰响
    ['springLionTap', 1, 0.59, 'clap', 'springDanceDrum', 0.85], // 醒狮头，单击转三连鼓
    ['springString', 1, 0.6, 'rattle', 'silkUnwind', 0.84], // 中国结，抽绳收结后落珠
    ['springFire', 1, 0.54, 'spark', 'lanternRocket', 1.12], // 烟花筒，点选引信，消除才升空
    ['springFu', 1, 0.6, 'select', 'springStamp', 0.85] // 倒福字，展纸贴福
];

// 每行记录从消除开始算起的秒数、声道、速率和音量。与动画共用时钟。
const replies = {
    springPipa: [
        [0.08, 'chime', 0.84, 0.34],
        [0.21, 'chime', 1.12, 0.24]
    ],
    springKoi: [
        [0.126, 'splash', 1.12, 0.32],
        [0.313, 'drop', 1.31, 0.17]
    ],
    springPocket: [
        [0.08, 'coinSpin', 1.15, 0.36],
        [0.16, 'chime', 1.17, 0.29],
        [0.27, 'coinSpin', 1.5, 0.23]
    ],
    springCrack: [
        [0.13, 'fuse', 1.24, 0.48],
        [0.26, 'fuse', 1.41, 0.33]
    ],
    springLamb: [
        [0.08, 'hoof', 0.94, 0.23],
        [0.29, 'hoof', 1.09, 0.36],
        [0.34, 'chime', 1.24, 0.24]
    ],
    springJiaozi: [[timing.plate, 'porcelain', 1.04, 0.49]],
    springGold: [
        [0.16, 'weight', 0.8, 0.52],
        [0.18, 'ingot', 0.76, 0.4],
        [0.28, 'coinSpin', 0.85, 0.23]
    ],
    springString: [
        [0.12, 'silk', 1.25, 0.14],
        [timing.knot, 'chime', 1.17, 0.23]
    ],
    springFire: [[timing.salute, 'salute', 1.18, 0.36]]
};

// 独立轮换播放器，连点、连消和背景声互不截断。
const tapCues = {
    fuse: { source: 'springCrack', voices: 3 },
    ingot: { source: 'springGold', voices: 2 },
    chime: { source: 'tapBlossom', voices: 2 },
    splash: { source: 'tapKoi' },
    drop: { source: 'fruitPop' },
    coinSpin: { source: 'tapMoon', voices: 2 },
    hoof: { source: 'tapBamboo', voices: 2 },
    weight: { source: 'lanternLand' },
    porcelain: { source: 'springJiaozi' },
    silk: { source: 'brush' },
    salute: { source: 'lanternSky' },
    unseal: { source: 'flip' }
};
export const lanternImpacts = [];
for (const [name, rate, volume, reply, impact, impactGain] of lanternTaps) {
    tapCues[name] = { voices: 3 };
    tapCues[impact] = { ...tapCues[impact], impactGain, replies: replies[name] };
    lanternImpacts.push([impact, rate, volume, reply]);
}

export const lanternCues = {
    ...tapCues,
    silkLift: { volume: 0.5 },
    wickRun: { volume: 0.41 },
    press: { source: 'springClap', volume: 0.081, voices: 2 },
    paperTap: { source: 'lanternPaper', volume: 0.08, voices: 3 },
    coinTap: { source: 'lanternCoin', volume: 0.08, voices: 3 },
    rattleTap: { source: 'lanternRattle', volume: 0.055, voices: 3 },
    selectTap: { source: 'lanternSelect', volume: 0.07, voices: 3 },
    deal: { source: 'lanternRattle', volume: 0.32 },
    blind: { source: 'springBongo', volume: 0.44, rates: [0.87] },
    reveal: { source: 'springSlide', volume: 0.38, rates: [1.25] },
    lucky: { source: 'springHorn', volume: 0.53 },
    aim: { source: 'springString', volume: 0.21 },
    glimpse: { source: 'lanternWick', volume: 0.26, rates: [1.16] },
    flip: { source: 'lanternPaper', volume: 0.19, voices: 2 },
    combo: { source: 'springSpark', volume: 0.31 },
    paper: { source: 'lanternPaper', volume: 0.21 },
    coin: { source: 'lanternCoin', volume: 0.22 },
    rattle: { source: 'lanternRattle', volume: 0.19 },
    select: { volume: 0.19 },
    rocket: { source: 'lanternRocket', volume: 0.17, voices: 2 },
    fireworks: { source: 'lanternSky', volume: 0.25, voices: 3 },
    light: { source: 'lanternWick', volume: 0.32 },
    jadeTide: { volume: 0.62 },
    spark: { source: 'springSpark' },
    clap: { source: 'springClap' },
    cymbal: { source: 'springCymbal' },
    slide: { source: 'springSlide' },
    festive: { source: 'springFestive' },
    drum: { source: 'springDrum' },
    street: { source: 'springLight' },
    leap: { source: 'springLeap' },
    rich: { source: 'springRich' },
    lion: { source: 'springLion' },
    luckyRain: { source: 'springLucky' },
    dance: { source: 'springDance' },
    bloom: { source: 'springBloom' },
    joy: { source: 'springJoy' }
};

// 起势和命中保留单一主声，沿途声响由飞行、破封和收回的动作触发。
export const lanternSkills = [
    {
        // 灯映长街
        lanternRise: [['spark', 0.91, 0.25]],
        lanternStrike: [['street', 1, 0.57]]
    },
    {
        // 锦鲤跃门
        lanternRise: [['jadeTide', 1.22, 0.26]],
        lanternStrike: [['leap', 1, 0.59]]
    },
    {
        // 金玉满堂
        lanternRise: [['coin', 1.15, 0.31]],
        lanternStrike: [['ingot', 0.93, 0.56]]
    },
    {
        // 爆竹迎春
        lanternRise: [['wickRun', 1, 0.41]],
        lanternStrike: [['fuse', 0.92, 0.58]]
    },
    {
        // 福从天降
        lanternRise: [['paper', 0.95, 0.29]],
        lanternStrike: [['silkLift', 1, 0.54]]
    },
    {
        // 三阳开泰、万家齐明
        lanternRise: [['rattle', 1.1, 0.32]],
        awakeRise: [['spark', 1.12, 0.29]],
        lanternStrike: [['dance', 1, 0.48]],
        awakeStrike: [['bloom', 1, 0.59]]
    }
];
