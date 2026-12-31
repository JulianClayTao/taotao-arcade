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
        blind: 0.49,
        middleBlind: 0.64,
        bottomBlind: 0.48,
        openingGroups: [3, 3, 2, 2, 2, 2],
        fruitGroups: [3, 3, 2, 2, 2, 2, 2, 2, 2, 2, 2, 1],
        layers: [10, 9, 9, 8, 2],
        tools: { undo: 1, hint: 1, shuffle: 1 }
    }
];
