import { recipe, recipeById } from './fusion.js';
import { kindCount, boardTotal } from '../config/levels.js';
import { themes } from '../config/themes.js';

export function recordDay(today = new Date()) {
    return [today.getFullYear(), today.getMonth() + 1, today.getDate()].join('/');
}

function validCount(n) {
    return Number.isSafeInteger(n) && n >= 0;
}

function readCount(value, max = Number.MAX_SAFE_INTEGER) {
    // 兼容旧存档的数字字符串，不对未知对象做隐式类型转换。
    const n = typeof value === 'string' ? Number(value) : value;
    return validCount(n) && n <= max ? n : 0;
}

function uniqueKinds(values) {
    if (!Array.isArray(values)) return [];
    const kinds = values.filter((kind) => Number.isInteger(kind) && kind >= 0 && kind < kindCount);
    return [...new Set(kinds)];
}

export function readSkill(theme, skill) {
    const kinds = skill?.kinds;
    if (!Array.isArray(kinds) || kinds.length !== 3 || uniqueKinds(kinds).length !== 3) return null;
    const restored = recipe(theme, kinds);
    if (skill.epic === true) restored.epic = true;
    return restored;
}

function readRecipes(theme, entries) {
    if (!Array.isArray(entries)) return [];
    const found = new Map();
    for (const item of entries) {
        if (!Number.isInteger(item?.id) || item.id < 1 || item.id > 220) continue;
        // 保留以往收集的编号；技能调整后，按同一组材料重新点亮对应图谱。
        const { id } = item;
        if (found.has(id)) continue;
        found.set(id, { id, form: recipeById(theme, id).form });
    }
    return [...found.values()];
}

function rankRuns(runs) {
    runs.sort((a, b) => b.percent - a.percent || b.score - a.score || b.best - a.best);
    runs.length = Math.min(runs.length, 10);
    return runs;
}

function readRuns(entries) {
    if (!Array.isArray(entries)) return [];
    const runs = [];
    for (const item of entries) {
        if (!validCount(item?.percent) || item.percent > 100) continue;
        const { date, theme, percent, score, best } = item;
        if (!validCount(score) || !validCount(best)) continue;
        if (typeof date !== 'string' || !/^(0?[1-9]|1[0-2])\/(0?[1-9]|[12]\d|3[01])$/.test(date))
            continue;

        // 早期的成绩没有主题。独立修复附带的技能，避免一条损坏记录拖累整张榜。
        const run = { date, best, percent, score };
        if (typeof theme === 'string' && Object.prototype.hasOwnProperty.call(themes, theme)) {
            run.theme = theme;
            const skill = readSkill(theme, item.skill);
            if (skill) run.skill = skill;
        }
        runs.push(run);
    }
    return rankRuns(runs);
}

export function readRecords(data) {
    const today = recordDay();
    const collections = {};
    const recipes = {};
    for (const theme of Object.keys(themes)) {
        recipes[theme] = readRecipes(theme, data?.recipes?.[theme]);
        // 旧版只有果园有图鉴。继续使用 seen，避免新旧客户端互相覆盖收集记录。
        const saved = data?.collections?.[theme];
        const history = saved ?? (theme === 'orchard' ? data : null);
        const collection = { best: readCount(history?.best), wins: readCount(history?.wins) };
        const peak = readCount(history?.peak, 100);
        if (peak) collection.peak = peak;
        if (theme !== 'orchard') collection.seen = uniqueKinds(saved?.seen);
        collections[theme] = collection;
    }
    // 旧存档只保留十条总榜成绩，按已有的主题标记补回能确认的历史进度。
    const runs = readRuns(data?.runs);
    for (const run of runs) {
        if (run.theme && run.percent) {
            const collection = collections[run.theme];
            if (!collection.wins) collection.peak = Math.max(collection.peak ?? 0, run.percent);
        }
    }
    return {
        day: today,
        todayBest: data?.day === today ? readCount(data.todayBest, 100) : 0,
        seen: uniqueKinds(data?.seen),
        collections,
        recipes,
        runs,
        best: readCount(data?.best),
        wins: readCount(data?.wins)
    };
}

export function seenItems(stats, theme) {
    return theme === 'orchard' ? stats.seen : stats.collections[theme].seen;
}

export function updateBest(stats, theme, best) {
    const current = stats.collections[theme];
    stats.best = Math.max(stats.best, best);
    current.best = Math.max(current.best, best);
}

export function clearPercent(board) {
    const total = boardTotal(board);
    return Math.floor((100 * (total - board.tiles.length - board.tray.length)) / total);
}

// 只结算已经结束或主动放弃的挑战。等待玩家决定是否复活时暂不入榜。
export function recordRun(state) {
    if (!state.started || state.board.level !== 1 || state.recorded) return;
    state.recorded = true;
    const { stats, best, score, board, theme = 'orchard' } = state;
    const percent = clearPercent(board);
    const today = recordDay();
    if (stats.day !== today) {
        stats.day = today;
        stats.todayBest = 0;
    }
    stats.todayBest = Math.max(stats.todayBest, percent);
    const collection = stats.collections?.[theme];
    if (collection && percent > (collection.peak ?? 0)) collection.peak = percent;
    if (percent === 100) {
        stats.wins++;
        collection.wins++;
    }
    const run = { date: today.slice(5), theme, best, percent, score };
    if (state.fusion?.best) run.skill = state.fusion.best;
    stats.runs.unshift(run);
    rankRuns(stats.runs);
}
