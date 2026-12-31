import { meadowSkills } from './meadowSound.js';
import { lanternSkills } from './lanternSound.js';

// 每层依次是声道、播放速率和音量，起势、命中和余音由画面时钟驱动。
export const castSounds = {
    lantern: lanternSkills,
    meadow: meadowSkills,
    orchard: [
        {
            // 果汁飞溅
            orchardRise: [['fruitSqueeze', 0.95, 0.32]],
            orchardStrike: [
                ['fruitDrops', 1.15, 0.52],
                ['hit', 1.07, 0.37]
            ],
            orchardTail: [['reveal', 1.29, 0.23]]
        },
        {
            // 鲜果连弹
            orchardRise: [['fruitBerry', 0.96, 0.37]],
            orchardStrike: [
                ['fruitTwin', 1.14, 0.44],
                ['land', 1.1, 0.24]
            ],
            orchardTail: [['fruitDrops', 1.31, 0.27]]
        },
        {
            // 果香流霞
            orchardRise: [['fruitPeel', 1.06, 0.4]],
            orchardStrike: [
                ['peelBurst', 1, 0.55],
                ['fruitPop', 0.85, 0.26]
            ],
            orchardTail: [['fruitDrops', 1.22, 0.28]]
        },
        {
            // 果肉旋涡
            orchardRise: [['juiceSwirl', 0.89, 0.51]],
            orchardStrike: [
                ['fruitSqueeze', 0.92, 0.48],
                ['fruitThud', 0.93, 0.31]
            ],
            orchardTail: [['fruitPop', 1.24, 0.31]]
        },
        {
            // 鲜果冰沙
            orchardRise: [['brush', 1.12, 0.27]],
            orchardStrike: [
                ['iceChips', 0.96, 0.55],
                ['ice', 1.23, 0.24]
            ],
            orchardTail: [['iceChips', 1.38, 0.25]]
        },
        {
            // 缤纷果宴
            orchardRise: [
                ['fruitThud', 0.88, 0.38],
                ['counter', 0.75, 0.26]
            ],
            orchardStrike: [
                ['slam', 0.95, 0.55],
                ['peelBurst', 0.83, 0.42]
            ],
            orchardTail: [['fruitTwin', 1.07, 0.39]],
            awakeRise: [['juiceSwirl', 1.23, 0.43]],
            awakeStrike: [
                ['slam', 0.99, 0.6],
                ['fruitSqueeze', 1.22, 0.36]
            ]
        }
    ],
    workshop: [
        {
            // 齿轮咬合
            workshopRise: [
                ['ratchet', 0.82, 0.41],
                ['select', 1.06, 0.29]
            ],
            workshopStrike: [
                ['toolRatchet', 1.09, 0.54],
                ['hit', 0.99, 0.47]
            ],
            workshopTail: [['land', 1.06, 0.37]]
        },
        {
            // 活塞探照
            workshopRise: [['switchOn', 0.96, 0.35]],
            workshopStrike: [
                ['toolSignal', 1.12, 0.26],
                ['clack', 1.11, 0.31]
            ],
            workshopTail: [['switchOn', 1.42, 0.24]]
        },
        {
            // 蒸汽破锁
            workshopRise: [['valve', 1, 0.29]],
            workshopStrike: [
                ['boltSnap', 1, 0.57],
                ['steamJet', 1.05, 0.39]
            ],
            workshopTail: [['toolKeys', 1.33, 0.26]]
        },
        {
            // 擒纵停摆
            workshopRise: [['toolDial', 1.12, 0.35]],
            workshopStrike: [
                ['gearBrake', 1.06, 0.56],
                ['toolLock', 0.88, 0.27]
            ],
            workshopTail: [['ratchet', 0.85, 0.24]]
        },
        {
            // 磁力回收
            workshopRise: [['magPull', 0.9, 0.48]],
            workshopStrike: [
                ['toolMagnet', 1, 0.46],
                ['toolIron', 0.86, 0.31]
            ],
            workshopTail: [['toolLock', 1.09, 0.36]]
        },
        {
            // 蒸汽引擎
            workshopRise: [
                ['stroke', 0.83, 0.43],
                ['toolMotor', 0.75, 0.35]
            ],
            workshopStrike: [
                ['slam', 0.89, 0.58],
                ['steamJet', 0.77, 0.42]
            ],
            workshopTail: [
                ['stroke', 1.19, 0.33],
                ['land', 0.96, 0.32]
            ],
            awakeRise: [
                ['toolRatchet', 0.73, 0.45],
                ['ratchet', 1.12, 0.34]
            ],
            awakeStrike: [
                ['slam', 0.89, 0.62],
                ['steamJet', 1.19, 0.42]
            ]
        }
    ],
    jade: [
        {
            // 莲池引潮
            jadeRise: [
                ['sweep', 0.73, 0.36],
                ['jadeBlossom', 0.86, 0.22]
            ],
            jadeStrike: [
                ['jadeTide', 1.02, 0.72],
                ['counter', 1.38, 0.2]
            ],
            jadeTail: [['pod', 1.22, 0.29]]
        },
        {
            // 千山归燕
            jadeRise: [['wingWind', 1, 0.43]],
            jadeStrike: [
                ['jadeGale', 1.22, 0.55],
                ['sweep', 1.58, 0.28]
            ],
            jadeTail: [['drift', 1.28, 0.26]]
        },
        {
            // 云月凝霜
            jadeRise: [['drift', 1.21, 0.38]],
            jadeStrike: [
                ['jadeFrost', 1.28, 0.38],
                ['reveal', 1.31, 0.28]
            ],
            jadeTail: [['fog', 1.16, 0.28]]
        },
        {
            // 竹节引雷
            jadeRise: [['jadeGale', 1.16, 0.21]],
            jadeStrike: [
                ['jadeThunder', 1.16, 0.54],
                ['reedSnap', 0.88, 0.42]
            ],
            jadeTail: [['drift', 1.13, 0.29]]
        },
        {
            // 白鹿回春
            jadeRise: [['drift', 0.95, 0.26]],
            jadeStrike: [
                ['jadeBlossom', 1.1, 0.53],
                ['brush', 1.32, 0.18]
            ],
            jadeTail: [['lucky', 1.26, 0.23]]
        },
        {
            // 跃浪化龙
            jadeRise: [
                ['jadeRoar', 0.92, 0.54],
                ['sweep', 0.65, 0.34]
            ],
            jadeStrike: [
                ['jadeThunder', 0.96, 0.73],
                ['jadeTide', 0.92, 0.41]
            ],
            jadeTail: [
                ['jadeGale', 1.13, 0.3],
                ['combo', 0.94, 0.27]
            ],
            awakeRise: [
                ['jadeRoar', 1.36, 0.57],
                ['counter', 0.56, 0.4]
            ],
            awakeStrike: [
                ['jadeThunder', 0.94, 0.76],
                ['jadeTide', 1.18, 0.56]
            ]
        }
    ]
};
