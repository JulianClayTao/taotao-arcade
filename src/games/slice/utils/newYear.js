import { themes } from '../config/themes.js';

// 与大厅展台、brand 图集前五格一一对应。将来新增其他主题不改变本届纪念章的总数。
export const yearThemes = ['orchard', 'jade', 'workshop', 'lantern', 'meadow'];
export const starHoldMs = 2000;
export const starAppears = 8;
export const mergeAt = 4.35;
export const willowAt = 6;
export const volleyTimes = [willowAt, 6.73, 7.33, 7.96];
export const letterReady = 15;
const zero = new Date(2027, 0, 1).getTime();

export function atMidnight(now, lead = 5 * 60000) {
    return now >= zero - lead && now < zero + 5 * 60000;
}

export function readNewYear(saved) {
    const keys = Array.isArray(saved?.badges) ? saved.badges : [];
    return {
        badges: yearThemes.filter((key) => keys.includes(key)),
        witness: saved?.witness === true
    };
}

export function yearTitle(record) {
    if (record?.badges.length === yearThemes.length) return '烟花收藏家';
    if (record?.witness) return '跨年见证者';
    return '';
}

export function awardYear(record, theme, midnight) {
    if (midnight) {
        if (record.witness) return '';
        record.witness = true;
        return '跨年见证者';
    }
    if (!yearThemes.includes(theme) || record.badges.includes(theme)) return '';
    record.badges.push(theme);
    if (record.badges.length === yearThemes.length) return '烟花收藏家';
    return themes[theme].name + '纪念章';
}
