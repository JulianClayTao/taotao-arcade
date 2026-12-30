import { levels } from '../config/levels.js';

export function createRound(index) {
    const { rows, limit } = levels[index];
    const map = rows.join('');
    const carrots = [];
    for (let i = 0; i < map.length; i++) {
        if (map[i] === 'C') carrots.push(i);
    }
    return {
        index,
        map,
        width: rows[0].length,
        at: map.indexOf('S'),
        limit,
        carrots,
        remaining: new Set(carrots),
        history: [],
        result: null
    };
}

function walkable(round, cell) {
    const tile = round.map[cell];
    if (tile === 'H') return round.remaining.size === 0;
    return tile === '.' || tile === 'S' || tile === 'C';
}

export function adjacent(round, cell, dx, dy) {
    const column = (cell % round.width) + dx;
    if (column < 0 || column >= round.width) return -1;
    const next = cell + dx + dy * round.width;
    return walkable(round, next) ? next : -1;
}

// 点击目的地时只规划本段路，不自动选择下一根萝卜。最多访问 25 格。
export function route(round, target) {
    if (!walkable(round, target)) return [];
    const queue = [round.at];
    const previous = new Map([[round.at, -1]]);
    for (const cell of queue) {
        if (cell === target) {
            const path = [];
            for (let at = cell; at !== round.at; at = previous.get(at)) path.push(at);
            return path.reverse();
        }
        for (const [dx, dy] of [
            [0, -1],
            [1, 0],
            [0, 1],
            [-1, 0]
        ]) {
            const next = adjacent(round, cell, dx, dy);
            if (next === -1 || previous.has(next)) continue;
            previous.set(next, cell);
            queue.push(next);
        }
    }
    return [];
}

export function step(round, next) {
    if (round.result || !walkable(round, next)) return false;
    const dx = (next % round.width) - (round.at % round.width);
    const dy = Math.floor(next / round.width) - Math.floor(round.at / round.width);
    if (Math.abs(dx) + Math.abs(dy) !== 1) return false;

    const picked = round.remaining.delete(next);
    round.history.push({ from: round.at, picked });
    round.at = next;
    if (round.map[next] === 'H') round.result = 'win';
    else if (round.history.length === round.limit) round.result = 'lost';
    return true;
}

export function undo(round) {
    if (round.result === 'win') return;
    const last = round.history.pop();
    if (!last) return;
    if (last.picked) round.remaining.add(round.at);
    round.at = last.from;
    round.result = null;
}
