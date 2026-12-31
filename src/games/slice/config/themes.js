// coverSize 为 192 像素图集格内的边长。方箱略小，给下层物件留出相近的可点击面积。
export const themes = {
    jade: {
        name: '云海玉境',
        touch: { press: 0.065, lift: 43, bounce: 5, spin: 0.28, arc: 19 },
        noun: '玉雕',
        cover: '玉匣',
        coverAtlas: 'jadeCase',
        coverSize: 152,
        atlas: 'carvings',
        hall: 'pavilion',
        table: 'celadon',
        items: [
            '锦鲤',
            '竹子',
            '蓝莲',
            '银杏',
            '梅花',
            '弯月',
            '蝴蝶',
            '玉兔',
            '飞燕',
            '白鹿',
            '祥云',
            '莲蓬'
        ],
        // 荷塘、庭院、月夜各占一排。仅图鉴换位，棋盘、配方和存档沿用原编号。
        shelfOrder: [0, 2, 11, 6, 1, 4, 3, 9, 8, 5, 7, 10],
        units: ['节', '尾', '朵'],
        pitch: [1.03, 0.9, 1.04, 1.12, 1.18, 1.07, 1.14, 1.02, 1.09, 0.98, 0.93, 1.04],
        samples: [1, 0, 4],
        task: '打出二连爆',
        target: 2,
        tool: 'hint',
        reward: '提示'
    },
    orchard: {
        name: '晴日果园',
        touch: { press: 0.11, lift: 56, bounce: 11, spin: 0.58, arc: 24 },
        noun: '水果',
        cover: '果篮',
        coverAtlas: 'basket',
        coverSize: 142,
        atlas: 'produce',
        hall: 'kitchen',
        table: 'wood',
        items: [
            '苹果',
            '西瓜',
            '葡萄',
            '橙子',
            '草莓',
            '香蕉',
            '樱桃',
            '菠萝',
            '蜜桃',
            '蓝莓',
            '猕猴桃',
            '梨'
        ],
        units: ['个', '个', '颗'],
        samples: [1, 0, 2],
        // 西瓜和菠萝落地偏沉，莓果偏清脆。
        pitch: [1, 0.81, 1.09, 0.96, 1.14, 0.92, 1.17, 0.87, 1.04, 1.22, 1.07, 0.94],
        task: '消除不同水果',
        target: 5,
        tool: 'undo',
        reward: '撤回'
    },
    workshop: {
        name: '机巧工坊',
        touch: { press: 0.047, lift: 26, bounce: 3, spin: 0.18, arc: 9 },
        noun: '零件',
        cover: '机巧箱',
        coverAtlas: 'toolCase',
        coverSize: 136,
        atlas: 'parts',
        hall: 'atelier',
        table: 'steel',
        items: [
            '齿轮',
            '活塞',
            '磁铁',
            '螺栓',
            '灯泡',
            '压力表',
            '操纵杆',
            '铜线圈',
            '发条钥匙',
            '弹簧',
            '蒸汽锅炉',
            '叶轮'
        ],
        units: ['个', '个', '个'],
        samples: [2, 0, 4],
        pitch: [0.94, 1, 0.9, 1.16, 1.21, 1.04, 0.93, 0.98, 1.12, 1.18, 0.8, 1.07],
        task: '找回青圈零件',
        target: 2,
        tool: 'shuffle',
        reward: '洗牌'
    },
    lantern: {
        name: '万家灯火',
        touch: { press: 0.09, lift: 60, bounce: 8, spin: 0.48, arc: 34 },
        noun: '年货',
        cover: '锦囊',
        coverAtlas: 'pouch',
        coverSize: 156,
        atlas: 'festival',
        hall: 'town',
        table: 'town',
        items: [
            '宫灯',
            '年橘',
            '锦鲤灯',
            '红包',
            '爆竹',
            '金羊灯',
            '饺子',
            '元宝',
            '醒狮头',
            '中国结',
            '烟花筒',
            '倒福字'
        ],
        units: ['颗', '盏', '串'],
        samples: [2, 5, 0],
        pitch: [0.97, 1.19, 1.08, 1.16, 0.93, 0.91, 1.13, 0.96, 0.85, 1.05, 0.82, 1.21],
        task: '打出二连爆',
        target: 2,
        tool: 'hint',
        reward: '提示'
    }
};

// 各套实物沿用相同的首关布局与三连路线。
export function introItems(theme) {
    const { items } = themes[theme];
    return [items[1], items[0], items[4]];
}
