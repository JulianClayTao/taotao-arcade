import { tops, distance } from './pile.js';
import { charge } from './fusion.js';
import { skills } from '../config/skills.js';

const ranges = [6, 10, 6, 10, 8, 24];

function singles(tray, kind) {
    return tray.filter((t) => t.kind !== kind && !tray.some((p) => p !== t && p.kind === t.kind));
}

export function effectTitle(power) {
    const { action, targets, seconds, returning } = power;
    if (seconds) return '停表 ' + seconds + ' 秒';
    if (returning.length) return '退回 ' + returning.length + ' 个单件';
    const n = targets.length;
    if (action === 5 && power.pair) return n ? '破封 ' + n + ' 个 · 补齐一对' : '补齐一对';
    if (!n) return '范围内无目标';
    if (action === 0) return '短暂透视 ' + n + ' 个';
    if (action === 1) return '吹散 ' + n + ' 处堆顶';
    return '破封 ' + n + ' 个';
}

// 只读取露在外面的轮廓、包裹和槽内物件。预览不依赖暗牌花色、落点随机数或未来连锁。
export function planJade(board, tile, fusion, wave, pending = []) {
    if (!fusion || fusion.pending.length !== 2 || fusion.pending.includes(tile.kind)) return null;
    const theme = fusion.theme || 'jade';
    const next = charge(fusion, theme, tile.kind);
    const { form, rank } = next.last;
    const lantern = theme === 'lantern';
    const action = skills[theme].actions[form];
    const epic = rank === 1 && wave >= 2;
    if (epic) {
        next.last = { ...next.last, epic: true };
        if (next.best.rank <= 1) next.best = next.last;
    } else if (fusion.best?.epic && rank <= 1) next.best = fusion.best;
    const seconds = board.level && action === 2 ? 5 + (epic ? 2 : 0) : 0;
    const returning =
        action === 4
            ? singles(board.tray, tile.kind)
                  .slice(epic || next.last.secret ? -2 : -1)
                  .map((t) => t.id)
            : [];
    const materials = fusion.pending.concat(tile.kind);
    const power = {
        theme,
        action,
        skill: next.last,
        materials,
        next,
        targets: [],
        returning,
        seconds
    };
    if (action === 5)
        power.pair = board.tray.some(
            (p) => p.kind !== tile.kind && board.tray.some((q) => q !== p && q.kind === p.kind)
        );
    if (returning.length || seconds) return power;

    const wind = action === 1;
    const koi = lantern && form === 1;
    if (koi && power.pair) return power;
    const bonus = Number(!!next.last.secret) + (epic ? 2 : 0);
    const max = koi ? 2 : [3, 3, 2, 4, 3, 6][action] + bonus;
    const reach = ranges[action] + (epic ? 4 : 0);
    const candidates = [];
    for (const p of tops(board.tiles).values()) {
        if (p === tile || (!wind && !p.hidden)) continue;
        if (wind && pending.includes(p.id)) continue;
        const d = distance(tile, p);
        if (d <= reach) candidates.push({ id: p.id, weight: d - (wind ? p.z * 1.35 : 0) });
    }
    candidates.sort((a, b) => a.weight - b.weight || a.id - b.id);
    power.targets = candidates.slice(0, max).map((p) => p.id);
    return power;
}

// 破封发生在普通落地判定之后，锁定预览标记的原物件。飞到别处时追随它的编号。
export function unseal(tiles, step, pending, tray) {
    const { power } = step;
    if (!power || power.seconds || power.returning.length) return tiles;
    const { action } = power;
    if (action === 0 || action === 1) return tiles;

    const opened = new Set(power.targets);
    if (action === 5) {
        const pairs = tray.filter((p) => tray.some((q) => q !== p && q.kind === p.kind));
        // 只为一对找第三件。实战结算时才搜索，预览期间不暴露其位置。
        let nearest;
        for (const t of tiles) {
            if (!pairs.some((p) => p.kind === t.kind)) continue;
            if (!nearest || distance(t, step.tile) < distance(nearest, step.tile)) nearest = t;
        }
        if (nearest) {
            power.assist = nearest.id;
            opened.add(nearest.id);
            pending.unshift(nearest.id);
        }
    }
    step.covered = step.covered.filter((id) => !opened.has(id));
    if (opened.has(step.glimpse)) step.glimpse = null;
    return tiles.map((t) => {
        if (!opened.has(t.id) || !t.hidden) return t;
        if (!step.flipped.includes(t.id)) step.flipped.push(t.id);
        if (!pending.includes(t.id)) pending.push(t.id);
        return { ...t, hidden: 0 };
    });
}
