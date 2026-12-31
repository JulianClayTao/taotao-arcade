import { exposed, capacity } from './board.js';
import { readSkill } from './records.js';
import {
    levels,
    maxStack,
    kindCount,
    boardTotal,
    previousCount,
    challengeCount
} from '../config/levels.js';
import { themes } from '../config/themes.js';

function readPath(board, path) {
    if (!Array.isArray(path) || !inRange(path.length, 1, 3)) return [];
    if (board.tray.length + path.length > capacity || new Set(path).size !== path.length) return [];
    const top = exposed(board);
    const group = path.map((id) => top.find((tile) => tile.id === id && !tile.hidden));
    if (group.some((tile) => !tile || tile.kind !== group[0].kind)) return [];
    const held = board.tray.filter((tile) => tile.kind === group[0].kind).length;
    return held + path.length === 3 ? [...path] : [];
}

function packMove(move) {
    const { board, score, best, guide, mission, freeze, fusion } = move;
    const revivePath = readPath(board, move.revivePath);
    return {
        board,
        score,
        best,
        guide: revivePath[0] ?? guide,
        revivePath,
        freeze,
        fusion,
        mission: {
            chain: mission.chain,
            kinds: [...mission.kinds],
            marked: [...mission.marked],
            picked: [...mission.picked]
        }
    };
}

function historyLimit({ uses, earned, theme }, pending) {
    if (!pending) return uses.undo;
    // 这一手可能刚好获得撤回奖励。提前保留上一手，奖励次数仍在实际结算时发放。
    const bonus = !earned && themes[theme].tool === 'undo' ? 1 : 0;
    return Math.max(1, Math.min(2, uses.undo + bonus));
}

// 动画中的分数和组合技只结算了一部分。保存操作前快照和所点物件，恢复时重演这一步。
export function saveChallenge(state, spin, history) {
    if (state.board.level !== 1 || state.recorded || state.screen === 'won') return;
    const result = state.turn?.result ?? state.reveal?.result;
    const pending = result?.steps[0].tile.id;
    const current = pending ? history[history.length - 1] : state;
    const keep = historyLimit(state, pending);

    return {
        version: 1,
        theme: state.theme,
        spin,
        started: state.started,
        left: state.left,
        uses: { ...state.uses },
        earned: state.earned,
        canRevive: state.canRevive,
        revived: state.screen === 'revived',
        move: packMove(current),
        history: keep ? history.slice(-keep).map(packMove) : [],
        pending
    };
}

function inRange(n, min, max) {
    return Number.isInteger(n) && n >= min && n <= max;
}

function validKind(n) {
    return inRange(n, 0, kindCount - 1);
}

function validBoard(board) {
    if (board?.level !== 1 || !inRange(board.blastSeed, 0, 0xffffffff)) return false;
    if (!Array.isArray(board.tiles) || !Array.isArray(board.tray)) return false;
    if (!board.tiles.length) return false;
    const total = boardTotal(board);
    if (total !== previousCount && total !== challengeCount) return false;
    const length = board.tiles.length + board.tray.length;
    if (length < 3 || length > total || length % 3 || board.tray.length > capacity) return false;
    const ids = new Set();
    const stacks = new Set();
    const counts = Array(kindCount).fill(0);
    for (const tile of [...board.tray, ...board.tiles]) {
        if (!inRange(tile?.id, 1, total) || ids.has(tile.id) || !validKind(tile.kind)) return false;
        ids.add(tile.id);
        counts[tile.kind]++;
    }
    for (const tile of board.tray) {
        if (tile.hidden || board.tray.filter((t) => t.kind === tile.kind).length > 2) return false;
    }
    for (const tile of board.tiles) {
        const { x, y, z, hidden } = tile;
        if (!inRange(x, -3, 3) || !inRange(y, -3, 3) || !inRange(z, 0, maxStack - 1)) return false;
        if (x * x + y * y > 11 || !inRange(hidden, 0, 2)) return false;
        // 落地偏移是相邻支点间距的倍数。极端值会将仍计数的物件移出可点击区域。
        for (const shift of [tile.shiftX, tile.shiftY]) {
            if (shift != null && (!Number.isFinite(shift) || Math.abs(shift) > 2)) return false;
        }
        if (tile.twist != null && !Number.isFinite(tile.twist)) return false;
        stacks.add((7 * y + x) * maxStack + z);
    }
    if (stacks.size !== board.tiles.length || counts.some((n) => n % 3)) return false;
    // 提示会按层读取整摞，不能接受中间缺层的存档。
    return board.tiles.every(
        ({ x, y, z }) => z === 0 || stacks.has((7 * y + x) * maxStack + z - 1)
    );
}

function readMove(data, theme) {
    if (!validBoard(data?.board)) return null;
    const { board, mission, fusion, guide, best, score, freeze } = data;
    if (!inRange(score, 0, Number.MAX_SAFE_INTEGER) || !inRange(best, 0, 3)) return null;
    if (!Number.isFinite(freeze) || freeze < 0 || freeze > 7) return null;
    if (!inRange(mission?.chain, 0, 3) || !Array.isArray(mission.kinds)) return null;
    if (!mission.kinds.every(validKind)) return null;
    for (const set of [mission.marked, mission.picked]) {
        if (!Array.isArray(set) || !set.every((id) => inRange(id, 1, boardTotal(board))))
            return null;
    }
    if (!Array.isArray(fusion?.pending) || fusion.pending.length > 2) return null;
    if (!fusion.pending.every(validKind) || !inRange(fusion.count, 0, boardTotal(board) / 3))
        return null;
    if (new Set(fusion.pending).size !== fusion.pending.length) return null;
    const strongest = readSkill(theme, fusion.best);
    if (fusion.count && !strongest) return null;
    const revivePath = readPath(board, data.revivePath);
    const hint = board.tiles.some((item) => item.id === guide) ? guide : null;
    return {
        board,
        score,
        best,
        freeze,
        intro: false,
        guide: revivePath[0] ?? hint,
        revivePath,
        mission: {
            chain: mission.chain,
            kinds: new Set(mission.kinds),
            marked: new Set(mission.marked),
            picked: new Set(mission.picked)
        },
        fusion: {
            theme,
            pending: fusion.pending,
            count: fusion.count,
            best: strongest,
            last: readSkill(theme, fusion.last)
        }
    };
}

function readHistory(data, current) {
    const { history, theme, pending } = data;
    const limit = historyLimit(data, pending);
    const moves = [];
    // 未完成的一手在 move 里也有完整的操作前快照，恢复时以它为准。
    if (pending) moves.push(current);
    if (!Array.isArray(history)) return moves;
    let next = current;
    let index = history.length - (pending ? 2 : 1);
    // 只保留连续有效的最近两手，绝不越过坏记录撤回到更早的状态。
    while (index >= 0 && moves.length < limit) {
        const previous = readMove(history[index--], theme);
        if (!previous || previous.board.blastSeed !== current.board.blastSeed) break;
        if (boardTotal(previous.board) !== boardTotal(current.board)) break;
        if (previous.board.tray.length === capacity || previous.score > next.score) break;
        const ids = new Set(
            [...previous.board.tiles, ...previous.board.tray].map((tile) => tile.id)
        );
        if (![...next.board.tiles, ...next.board.tray].every((tile) => ids.has(tile.id))) break;
        moves.unshift(previous);
        next = previous;
    }
    return moves;
}

export function readChallenge(data) {
    if (data?.version !== 1 || !Object.keys(themes).includes(data.theme)) return null;
    const { theme, spin, started, left, uses, pending } = data;
    if (!Number.isFinite(spin) || Math.abs(spin) > 2 * Math.PI || typeof started !== 'boolean')
        return null;
    if (!Number.isFinite(left) || left < 0 || left > levels[1].time) return null;
    for (const key of Object.keys(levels[1].tools)) {
        if (!inRange(uses?.[key], 0, 2)) return null;
    }
    const move = readMove(data.move, theme);
    if (!move) return null;
    const revived = data.revived === true;
    if (pending != null) {
        if (revived || !started || !left || move.board.tray.length === capacity) return null;
        const tile = move.board.tiles.find((t) => t.id === pending);
        if (!tile) return null;
        if (!tile.hidden && move.board.tray.filter((t) => t.kind === tile.kind).length !== 2) {
            return null;
        }
    }

    return {
        spin,
        history: revived ? [] : readHistory(data, move),
        pending,
        state: {
            ...move,
            theme,
            started,
            left,
            uses: { ...uses },
            earned: Object.values(themes).some(({ reward }) => reward === data.earned)
                ? data.earned
                : '',
            canRevive: !revived && data.canRevive === true,
            screen: revived ? 'revived' : 'paused'
        }
    };
}
