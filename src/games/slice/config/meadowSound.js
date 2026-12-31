// 先用软垫和绒布承接触碰，只有揭晓后的玩偶才会叫。连续落脚与松果弹跳保留重叠的余音。
export const meadowCues = {
    press: { source: 'meadowSelect', volume: 0.065, voices: 2 },
    selectTap: { source: 'meadowSelect', volume: 0.028, voices: 3 },
    land: { volume: 0.28, voices: 2, rates: [0.94, 1.04, 0.98, 1.08] },
    deal: { source: 'meadowPaw', volume: 0.37, voices: 2 },
    blind: { source: 'meadowLeaf', volume: 0.43 },
    flip: { source: 'meadowPuff', volume: 0.23, voices: 2 },
    reveal: { source: 'meadowBubble', volume: 0.46 },
    aim: { source: 'meadowNut', volume: 0.29 },
    glimpse: { source: 'meadowTwinkle', volume: 0.35 },
    sweep: { source: 'meadowHush', volume: 0.31 },
    combo: { source: 'meadowTwinkle', volume: 0.39 },
    lucky: { source: 'meadowParade', volume: 0.42 },
    meadowPaw: { voices: 2 },
    meadowBounce: { voices: 4 },
    meadowBamboo: {},
    meadowBubble: {},
    meadowHoof: {},
    meadowSplash: {},
    meadowLeaf: { voices: 2 },
    meadowHush: { voices: 2 },
    meadowPuff: { voices: 2 },
    meadowSnow: {},
    meadowNut: {},
    meadowSwirl: {},
    meadowTwinkle: { voices: 2 },
    meadowParade: {}
};

// 点选播动物叫声。三消用脚步、水花等短声收尾，避免第三只刚叫完又重复一遍。
export const meadowItems = [
    ['tapKitten', 'meadowPaw', 1.03, 0.48, [0.092, 'meadowBubble', 1.1, 0.22]],
    ['tapPuppy', 'meadowHush', 1.16, 0.51, [0.068, 'meadowPaw', 1.13, 0.25]],
    ['tapPanda', 'meadowBamboo', 0.97, 0.51, [0.088, 'meadowLeaf', 1.07, 0.26]],
    ['tapCalf', 'meadowHoof', 1.03, 0.49, [0.108, 'meadowHoof', 1.24, 0.24]],
    ['tapCub', 'meadowPuff', 0.88, 0.48, [0.094, 'meadowHush', 0.97, 0.27]],
    ['tapFox', 'meadowLeaf', 1.02, 0.5, [0.068, 'meadowSwirl', 1.15, 0.25]],
    ['tapBunny', 'meadowBounce', 1.14, 0.42, [0.116, 'meadowBounce', 1.32, 0.23]],
    ['tapDuck', 'meadowSplash', 1.19, 0.52, [0.077, 'meadowSplash', 1.35, 0.25]],
    ['tapPenguin', 'meadowSnow', 1.05, 0.46, [0.096, 'meadowPuff', 1.07, 0.24]],
    ['tapSquirrel', 'meadowNut', 1.12, 0.47, [0.12, 'meadowNut', 1.28, 0.21]],
    ['tapElephant', 'meadowSwirl', 0.95, 0.51, [0.087, 'meadowBamboo', 0.9, 0.25]],
    ['tapOwl', 'meadowTwinkle', 0.91, 0.48, [0.099, 'meadowTwinkle', 1.22, 0.22]]
];

// 组合技沿用玩偶的材质声。前后脚步、起跳回弹和隐藏技星光由 castTiming 跟随动画触发。
export const meadowSkills = [
    {
        meadowRise: [['meadowHush', 1.12, 0.4]],
        meadowStrike: [
            ['meadowTwinkle', 1.16, 0.52],
            ['meadowBubble', 0.94, 0.3]
        ],
        meadowTail: [['meadowLeaf', 1.27, 0.28]]
    },
    {
        meadowRise: [['meadowLeaf', 1.1, 0.4]],
        meadowStrike: [
            ['meadowNut', 1.08, 0.58],
            ['land', 1.05, 0.36]
        ],
        meadowTail: [['meadowPaw', 1.17, 0.33]]
    },
    {
        meadowRise: [['meadowSwirl', 1.11, 0.35]],
        meadowStrike: [
            ['meadowSnow', 1, 0.6],
            ['meadowPuff', 0.88, 0.43]
        ],
        meadowTail: [['meadowTwinkle', 0.91, 0.26]]
    },
    {
        meadowRise: [['meadowPaw', 1.07, 0.41]],
        meadowStrike: [
            ['meadowLeaf', 1.02, 0.56],
            ['hit', 1.09, 0.41]
        ],
        meadowTail: [['meadowBubble', 1.23, 0.29]]
    },
    {
        meadowRise: [['meadowHush', 0.84, 0.44]],
        meadowStrike: [
            ['meadowSwirl', 1.14, 0.57],
            ['meadowSplash', 0.91, 0.35]
        ],
        meadowTail: [['meadowPaw', 1.27, 0.34]]
    },
    {
        meadowRise: [['meadowBamboo', 0.96, 0.41]],
        meadowStrike: [
            ['meadowParade', 1.06, 0.6],
            ['slam', 1, 0.39]
        ],
        meadowTail: [['meadowBubble', 1.12, 0.35]],
        awakeRise: [['meadowSwirl', 1.17, 0.49]],
        awakeStrike: [
            ['meadowParade', 1.06, 0.63],
            ['slam', 1.14, 0.48],
            ['meadowSnow', 1.08, 0.32]
        ]
    }
];
