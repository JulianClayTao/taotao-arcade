// 主题共用相同编号，换主题不重新发牌。
export const kindCount = 12;
export const videoSeconds = 3;
export const extraSeconds = 60;

// layers 按由底到顶的半径平方排列。第一关预留连爆路线，第二关每局重新发牌。
export const levels = [
    {
        name: '初试',
        time: null,
        blind: 0.19,
        layers: [5, 1, 0],
        patterns: ['200543242004345240302', '51112', '4'],
        opening: [23, 25, 2, 20, 5, 17, 27],
        faceDown: [11, 24, 22, 26],
        tools: { undo: 2, hint: 3, shuffle: 1 }
    },
    {
        name: '挑战',
        time: 300,
        openingGroups: [3, 4, 4, 4, 2, 2, 2, 2, 2, 2, 2, 2],
        safeBlasts: 3,
        // 按场上和槽内剩余总数插值，控制爆破后的堆顶包裹占比，最后十组逐步放松。
        sealCurve: [
            [180, 0.14],
            [153, 0.18],
            [120, 0.27],
            [90, 0.37],
            [69, 0.48],
            [45, 0.55],
            [33, 0.49],
            [24, 0.32],
            [12, 0.28],
            [0, 0]
        ],
        layers: [10, 9, 9, 8, 5, 5, 4, 1],
        tools: { undo: 1, hint: 1, shuffle: 1 }
    }
];

// 层数和总数决定堆高、渲染容量及存档边界。旧挑战没有 total，继续按原来的盘面结算。
export const maxStack = levels[1].layers.length;
export const challengeCount = 180;
export const introCount = 27;
export const previousCount = 129;
const previousPile = { maxStack: 5, sliding: false };
const currentPile = { maxStack, sliding: true };

export function boardTotal(board) {
    if (board.level === 0) return introCount;
    return board.total ?? previousCount;
}

// 续局只保存爆破前的盘面和点击编号。落点候选会影响随机序列，须按开局版本重演。
export function pileRules(board) {
    return boardTotal(board) === previousCount ? previousPile : currentPile;
}
