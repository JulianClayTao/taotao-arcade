import { lanternSkills } from './lanternSound.js';

// 每层依次是声道、播放速率和音量。按动画事件触发，留出玉雕撞击和落地的声部。
const jadeSkills = [
    {
        // 锦鲤引潮。水花拍下后留下几颗短促的气泡。
        jadeRise: [
            ['sweep', 0.62, 0.39],
            ['jadeBlossom', 0.86, 0.26]
        ],
        jadeStrike: [
            ['jadeTide', 1.02],
            ['counter', 1.38, 0.24]
        ],
        jadeTail: [
            ['glimpse', 1.24, 0.28],
            ['clack', 1.53, 0.16]
        ]
    },
    {
        // 飞燕卷风。双翼拍风时加速掠过，扫过后风声变轻。
        jadeRise: [
            ['counter', 0.61, 0.42],
            ['flip', 1.23, 0.23]
        ],
        jadeStrike: [
            ['jadeGale', 1.12],
            ['sweep', 1.6, 0.41]
        ],
        jadeTail: [['flip', 0.93, 0.26]]
    },
    {
        // 弯月凝霜。冰裂起音短，碎晶落定后再发出轻响。
        jadeRise: [
            ['sweep', 0.73, 0.4],
            ['aim', 1.09, 0.24]
        ],
        jadeStrike: [
            ['jadeFrost', 0.89],
            ['reveal', 0.72, 0.28]
        ],
        jadeTail: [['combo', 1.3, 0.31]]
    },
    {
        // 竹节引雷。两次竹节断裂衔接低沉的滚雷。
        jadeRise: [
            ['jadeGale', 0.8, 0.38],
            ['flip', 0.96, 0.3]
        ],
        jadeStrike: [
            ['jadeThunder', 1.04],
            ['jadeFrost', 1.06, 0.36]
        ],
        jadeTail: [['counter', 0.77, 0.29]]
    },
    {
        // 梅花回春。花瓣舒展时逐层加入清亮的玉石声。
        jadeRise: [
            ['jadeGale', 0.74, 0.21],
            ['glimpse', 1.04, 0.19]
        ],
        jadeStrike: [
            ['jadeBlossom', 1.03],
            ['combo', 1.27, 0.26]
        ],
        jadeTail: [
            ['lucky', 1.29, 0.32],
            ['flip', 1.13, 0.16]
        ]
    },
    {
        // 跃浪化龙。龙吟跟随升空，俯冲时以水浪和雷声回应落点。
        jadeRise: [
            ['jadeRoar', 0.86],
            ['sweep', 0.65, 0.34]
        ],
        // 二次觉醒的俯冲提前至 0.81 秒，缩短龙吟并以急促的逆风作衬。
        awakeRise: [
            ['jadeRoar', 1.36, 0.76],
            ['counter', 0.56, 0.42]
        ],
        jadeStrike: [
            ['jadeThunder', 0.96, 0.85],
            ['jadeTide', 0.92, 0.48]
        ],
        jadeTail: [
            ['jadeGale', 1.13, 0.3],
            ['combo', 0.94, 0.27]
        ]
    }
];

// 果园的起势用剥皮和吸入声，落点保留果汁爆开的低音，尾段留下果籽跳动。
const orchardSkills = [
    {
        // 果汁飞溅
        orchardRise: [
            ['counter', 0.84, 0.4],
            ['flip', 0.87, 0.27]
        ],
        orchardStrike: [
            ['fruitDrops', 1.15, 0.52],
            ['hit', 1.07, 0.55]
        ],
        orchardTail: [['reveal', 1.29, 0.35]]
    },
    {
        // 鲜果连弹
        orchardRise: [
            ['select', 0.89, 0.43],
            ['brush', 1.16, 0.28]
        ],
        orchardStrike: [
            ['fruitTwin', 1.18, 0.52],
            ['land', 0.86, 0.51]
        ],
        orchardTail: [
            ['lucky', 1.25, 0.45],
            ['combo', 1.32, 0.27]
        ]
    },
    {
        // 果香流霞
        orchardRise: [
            ['fruitPeel', 1.06, 0.39],
            ['combo', 1.21, 0.36]
        ],
        orchardStrike: [
            ['sweep', 0.75, 0.51],
            ['lucky', 0.94, 0.56]
        ],
        orchardTail: [
            ['counter', 1.35, 0.24],
            ['select', 1.23, 0.29]
        ]
    },
    {
        // 果肉旋涡
        orchardRise: [
            ['sweep', 0.59, 0.46],
            ['undo', 0.78, 0.34]
        ],
        orchardStrike: [
            ['fruitSqueeze', 0.71, 0.5],
            ['slam', 1.07, 0.57]
        ],
        orchardTail: [['deal', 1.22, 0.35]]
    },
    {
        // 鲜果冰沙
        orchardRise: [
            ['brush', 0.78, 0.38],
            ['clack', 1.27, 0.32]
        ],
        orchardStrike: [
            ['ice', 0.94, 0.48],
            ['hit', 1.18, 0.54]
        ],
        orchardTail: [
            ['doubleTap', 1.34, 0.4],
            ['flip', 1.42, 0.21]
        ]
    },
    {
        // 缤纷果宴
        orchardRise: [
            ['fruitThud', 0.75, 0.48],
            ['counter', 0.67, 0.4]
        ],
        awakeRise: [
            ['lucky', 1.25, 0.46],
            ['sweep', 0.63, 0.47]
        ],
        orchardStrike: [
            ['slam', 0.95, 0.78],
            ['deal', 1.04, 0.45]
        ],
        orchardTail: [
            ['lucky', 1.07, 0.46],
            ['land', 1.31, 0.34]
        ]
    }
];

// 工坊先给出具体零件的动作声，再由金属碰撞和惯性回转收尾。
const workshopSkills = [
    {
        // 齿轮咬合
        workshopRise: [
            ['ratchet', 0.82, 0.41],
            ['select', 1.06, 0.29]
        ],
        workshopStrike: [
            ['toolRatchet', 1.09, 0.54],
            ['hit', 0.99, 0.58]
        ],
        workshopTail: [['land', 1.06, 0.37]]
    },
    {
        // 线圈闪燃
        workshopRise: [
            ['toolValve', 1.08, 0.36],
            ['brush', 1.14, 0.35]
        ],
        workshopStrike: [
            ['toolMagnet', 1.22, 0.49],
            ['land', 1.11, 0.56]
        ],
        workshopTail: [['ratchet', 1.45, 0.35]]
    },
    {
        // 电流过载
        workshopRise: [
            ['toolSignal', 0.85, 0.22],
            ['hint', 1.23, 0.25]
        ],
        workshopStrike: [
            ['toolHammer', 1.05, 0.41],
            ['hit', 1.17, 0.54]
        ],
        workshopTail: [
            ['doubleTap', 1.44, 0.33],
            ['select', 1.3, 0.3]
        ]
    },
    {
        // 发电机组
        workshopRise: [
            ['toolDial', 1.14, 0.45],
            ['flip', 0.82, 0.27]
        ],
        workshopStrike: [
            ['toolLock', 0.78, 0.52],
            ['slam', 1.12, 0.63]
        ],
        workshopTail: [
            ['clack', 0.85, 0.37],
            ['counter', 1.09, 0.29]
        ]
    },
    {
        // 马达增压
        workshopRise: [
            ['toolMotor', 0.99, 0.38],
            ['land', 0.79, 0.35]
        ],
        workshopStrike: [
            ['toolIron', 0.71, 0.56],
            ['hit', 0.81, 0.56]
        ],
        workshopTail: [
            ['deal', 1.59, 0.24],
            ['ratchet', 0.97, 0.33]
        ]
    },
    {
        // 满载共振
        workshopRise: [
            ['sweep', 0.57, 0.47],
            ['toolMotor', 0.75, 0.35]
        ],
        awakeRise: [
            ['toolRatchet', 0.73, 0.56],
            ['ratchet', 1.12, 0.46]
        ],
        workshopStrike: [
            ['slam', 0.89, 0.75],
            ['toolValve', 0.78, 0.35]
        ],
        workshopTail: [
            ['toolKeys', 1.17, 0.33],
            ['land', 0.96, 0.41]
        ]
    }
];

export const castSounds = {
    jade: jadeSkills,
    lantern: lanternSkills,
    orchard: orchardSkills,
    workshop: workshopSkills
};
