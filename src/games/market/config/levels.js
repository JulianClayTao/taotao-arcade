// 铃阵从上往下读。留白决定借墙入口，金钟和连锁路径手动布置。
export const kinds = {
    j: 'jade',
    b: 'blue',
    w: 'white',
    a: 'amber',
    r: 'red',
    p: 'purple',
    g: 'gold'
};

export const levels = [
    {
        name: '初响',
        quota: 42,
        rows: [
            '..jbjwjbj..',
            '.bwwajajwb.',
            'jjaabwbaajj',
            'bwrjajajrwb',
            'wajwbpbjwaw',
            '.bajwawjab.',
            '..wbrarbw..',
            '...japaj...',
            '.....p.....'
        ]
    },
    {
        name: '双月',
        rows: [
            'jbaj...jabj',
            'bwgj...jgwb',
            'jwab...bawj',
            'wrjw...wjrw',
            '.jbpj.jpbj.',
            '..wabwbaw..',
            '...brarb...',
            '....jpj....'
        ]
    },
    {
        name: '花火',
        quota: 72,
        rows: [
            'wrwjwbwjwrw',
            'jbawrprwabj',
            'bwjwabawjwb',
            '.rajwbwjar.',
            'ajb.rwr.bja',
            'wprabjbarpw',
            'bjwbajabwjb',
            '.jw.rbr.wj.',
            '...awpwa...',
            '.....a.....'
        ]
    },
    {
        name: '回廊',
        rows: [
            '.abwrjrwba.',
            '.jwg...gwj.',
            '.bbwj.jwbb.',
            '.rrba.abrr.',
            '..jwp.pwj..',
            '.jbaw.wabj.',
            '.wbrj.jrbw.',
            '.abjbgbjba.',
            '.wpbajrbpw.',
            '..jj...jj..'
        ]
    },
    {
        name: '三潭印月',
        rows: [
            '.....w.....',
            '.b..jaj..b.',
            'jaj.bgb.jaj',
            'wgw.ara.wgw',
            'arajbpbjara',
            'jbpw...wpbj',
            '.baj.w.jab.',
            '..jrabarj..',
            '...wprpw...',
            '.a..wbw..a.',
            '.....j.....'
        ]
    },
    {
        name: '古寺晨钟',
        health: 7,
        rows: [
            'jabarwrabaj',
            'wprj...jrpw',
            '.ab.....ba.',
            'jb...g...bj',
            'wrb.....brw',
            '.wja...ajw.',
            '..brjwjrb..',
            '.jabpapbaj.',
            'wbwj...jwbw',
            'ajra...arja',
            '.wp.....pw.'
        ]
    }
];

export const modes = {
    story: '闯关模式',
    endless: '无尽模式',
    rogue: '肉鸽模式'
};

export const skills = {
    split: { name: '双生', text: '鼓心接珠，分出一颗新珠', icon: 'purple' },
    thunder: { name: '引雷', text: '每碎 6 铃，雷击附近 3 铃', icon: 'blue' },
    flame: { name: '燎原', text: '每碎 8 铃，引爆周围铃阵', icon: 'red' },
    pierce: { name: '穿云', text: '每次回弹可穿透 2 只普通铃', icon: 'jade' },
    broad: { name: '长风', text: '鼓面加宽 40%，更容易接珠', icon: 'white' },
    ward: { name: '回春', text: '每阵额外获得 1 次补发', icon: 'gold' },
    surge: { name: '沸金', text: '每次起手同时发射 5 颗金珠', icon: 'amber' },
    echo: { name: '余音', text: '千响蓄能加倍，持续时间加长', icon: 'purple' }
};
