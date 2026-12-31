import { themes } from './themes.js';

// 金色配方的三个材料没有先后顺序。凑到其中两种也能发动稀有组合技。
const harvestTiming = [1.46, 1.55, 1.65, 1.68, 1.69, 2.52];
// 结算动作依次为透视、震散、停表、破封、退回、破封补对。主题内按技能顺序映射。
export const skills = {
    lantern: {
        actions: [0, 5, 1, 3, 4, 5],
        effects: [
            '透视' + themes.lantern.cover,
            '补齐对子',
            '震散高堆',
            '爆破' + themes.lantern.cover,
            '退回单件',
            '破封补对'
        ],
        duration: [1.44, 1.7, 1.55, 1.6, 1.65, 2.65],
        encore: 1.88,
        awakening: '万家齐明',
        legend: [0, 2, 5],
        names: ['灯映长街', '锦鲤跃门', '金玉满堂', '爆竹迎春', '福从天降', '三阳开泰'],
        colors: ['#ffd361', '#ff9b61', '#ffed89', '#ff7965', '#ffacbb', '#ffe598'],
        dark: '#330e22',
        title: '万家掌灯人'
    },
    jade: {
        actions: [0, 1, 2, 3, 4, 5],
        effects: [
            '透视' + themes.jade.cover,
            '吹开高堆',
            '停表五秒',
            '开启' + themes.jade.cover,
            '退回单件',
            '破封补对'
        ],
        duration: [1.34, 1.15, 1.28, 1.52, 1.65, 2.38],
        encore: 1.55,
        awakening: '双龙觉醒',
        legend: [0, 2, 5],
        names: ['锦鲤引潮', '飞燕卷风', '弯月凝霜', '竹节引雷', '梅花回春', '跃浪化龙'],
        colors: ['#38e7ff', '#84ffc5', '#76cfff', '#baa2ff', '#ff729d', '#39ffc4'],
        dark: '#022e37',
        title: '云海天尊'
    },
    orchard: {
        actions: [0, 1, 3, 4, 2, 5],
        effects: [
            '透视' + themes.orchard.cover,
            '弹开堆顶',
            '打开' + themes.orchard.cover,
            '卷回单件',
            '冰封计时',
            '破封补对'
        ],
        duration: harvestTiming,
        encore: 1.86,
        awakening: '满园丰收',
        legend: [4, 6, 8],
        names: ['果汁飞溅', '鲜果连弹', '果香流霞', '果肉旋涡', '鲜果冰沙', '缤纷果宴'],
        colors: ['#ffbe25', '#00f8cf', '#39ddff', '#bb79ff', '#ffaa25', '#ff3959'],
        dark: '#401331',
        title: '果园之王'
    },
    workshop: {
        actions: [1, 0, 3, 2, 4, 5],
        effects: [
            '拨开堆顶',
            '透视' + themes.workshop.cover,
            '解锁' + themes.workshop.cover,
            '停表五秒',
            '回收单件',
            '破封补对'
        ],
        duration: harvestTiming,
        encore: 1.86,
        awakening: '全速运转',
        legend: [0, 4, 7],
        names: ['齿轮咬合', '线圈闪燃', '电流过载', '发电机组', '马达增压', '满载共振'],
        colors: ['#ffae23', '#ff4a31', '#03ddff', '#fc882f', '#ffc950', '#0ce9ff'],
        dark: '#0c1740',
        title: '首席机械师'
    }
};

export const grades = ['闪耀', '稀有', '传说'];
export const medals = ['#93efff', '#ffb1ff', '#ffdb66'];
