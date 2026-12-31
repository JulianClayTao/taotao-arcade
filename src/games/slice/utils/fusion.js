import { kindCount } from '../config/levels.js';
import { skills } from '../config/skills.js';

// 金色材料只决定稀有度。配方按实物的作用配对，使用排好序的编号，调换消除顺序不会换招。
function orchardForm(has) {
    if (has(8) && (has(4) || has(6))) return 4;
    if (has(4) && has(6)) return 3;
    if (has(4)) return 0;
    if (has(6)) return 1;
    if (has(8)) return 2;
    if (has(2) || has(9)) return 1;
    if (has(3) || has(5) || has(10)) return 2;
    return 0;
}

function workshopForm(has) {
    if (has(2) && (has(7) || has(10))) return 4;
    if (has(5) && (has(0) || has(8))) return 3;
    if (has(10)) return 2;
    if (has(0)) return 0;
    if (has(1) || has(4) || has(6)) return 1;
    if (has(2)) return 4;
    if (has(5)) return 3;
    return 1;
}

function jadeForm(has) {
    if (has(9) && (has(0) || has(5))) return 4;
    if (has(1) && (has(2) || has(5))) return 3;
    // 锦鲤、梅花和弯月沿用回春效果，改由梅枝牵回槽内单件。
    if (has(0) && has(4) && has(5)) return 4;
    if (has(8)) return 1;
    if (has(5)) return 2;
    if (has(0)) return 0;
    if (has(9)) return 4;
    if (has(1)) return 3;
    return 0;
}

function lanternForm(has) {
    if (has(4) && (has(0) || has(10))) return 3;
    if (has(3) && (has(5) || has(11))) return 4;
    if (has(7)) return 2;
    if (has(2)) return 1;
    if (has(0)) return 0;
    if (has(3)) return 4;
    if (has(4)) return 3;
    return 0;
}

function meadowForm(has) {
    // 优先识别搭档，保证松果、停表、开袋与卷回都能在配方里找到主角。
    if (has(9) && (has(6) || has(7))) return 1;
    if (has(8) && (has(2) || has(1))) return 2;
    if (has(0) && (has(5) || has(4))) return 3;
    if (has(10)) return 4;
    if (has(9)) return 1;
    if (has(8)) return 2;
    if (has(0)) return 3;
    return 0;
}

const forms = {
    orchard: orchardForm,
    workshop: workshopForm,
    jade: jadeForm,
    lantern: lanternForm,
    meadow: meadowForm
};

function title(theme, form, has) {
    if (theme === 'jade' && form === 4 && !has(9)) return '梅枝回春';
    if (theme === 'jade' && form === 0 && !has(0)) return '花影引潮';
    if (theme === 'workshop' && form === 1 && !has(1)) return '巡光探照';
    return skills[theme].names[form];
}

// 将无序的三个编号按最大、次大、最小的顺序编号，恰好落在 1 到 220。
export function recipe(theme, ingredients) {
    const kinds = [...ingredients].sort((a, b) => a - b);
    const [a, b, c] = kinds;
    const id = 1 + a + (b * (b - 1)) / 2 + (c * (c - 1) * (c - 2)) / 6;
    const { legend, secret } = skills[theme];
    const has = (kind) => kinds.includes(kind);
    const matches = legend.filter(has).length;
    const rank = Math.max(0, matches - 1);
    const form = matches === 3 ? 5 : forms[theme](has);
    const skill = { id, form, rank, kinds, name: title(theme, form, has) };
    if (secret.kinds.every(has)) {
        skill.secret = true;
        skill.name = secret.name;
    }
    return skill;
}

// 旧图谱只存配方编号。逐层减去更小的最大编号和次大编号对应的组合数。
export function recipeById(theme, id) {
    if (!Number.isInteger(id) || id < 1) return null;
    for (let c = 2; c < kindCount; c++) {
        const count = (c * (c - 1)) / 2;
        if (id > count) {
            id -= count;
            continue;
        }
        for (let b = 1; b < c; b++) {
            if (id <= b) return recipe(theme, [id - 1, b, c]);
            id -= b;
        }
    }
    return null;
}

export function newFusion(theme) {
    return { theme, pending: [], best: null, last: null, count: 0 };
}

// 消除后才计入，重复种类不占下一格。用不可变快照让撤回与自动连爆走同一条路径。
export function charge(fusion, theme, kind) {
    if (fusion.pending.includes(kind)) return fusion;
    const pending = fusion.pending.concat(kind);
    if (pending.length < 3) return { ...fusion, theme, pending };
    const last = recipe(theme, pending);
    const best = !fusion.best || last.rank >= fusion.best.rank ? last : fusion.best;
    return { theme, pending: [], best, last, count: fusion.count + 1 };
}
