import { kinds, levels, skills } from '../config/levels.js';

export const field = { left: 13, right: 387, top: 84, drum: 616, danger: 547, radius: 6.4 };
export const waveCount = 5;
export const maxBalls = 48;
const rowHeight = 37;

function bell(symbol, column, y, health = 1) {
    const boss = symbol === 'g' && health > 1;
    return {
        x: 35 + column * 33,
        y,
        kind: kinds[symbol],
        size: boss ? 38 : 15,
        hp: symbol === 'g' ? health : 1,
        flash: -1
    };
}

export function addRow(round, y) {
    const symbols = 'jjjbwbwwbaaarrp';
    const gap = (round.row * 3) % 11;
    for (let column = 0; column < 11; column++) {
        if (column === gap && round.row % 3 !== 0) continue;
        const i = Math.floor(round.random() * symbols.length);
        const symbol = column === 5 && round.row % 4 === 0 ? 'p' : symbols[i];
        round.bells.push(bell(symbol, column, y));
    }
    round.row++;
}

export function fallDistance(time) {
    return Math.min(0.22, 0.052 + time * 0.00095);
}

export function descend(round) {
    // 只在球飞行期间推进，补发或暂停不消耗空间。
    const distance = fallDistance(round.time);
    round.offset += distance;
    for (const item of round.bells) {
        item.y += distance;
        if (item.y + item.size >= field.danger) {
            round.phase = 'lost';
            round.reason = '铃阵越过了警戒线';
            return;
        }
    }
    if (round.offset >= rowHeight || !round.bells.length) {
        if (round.bells.length) round.offset -= rowHeight;
        else round.offset = 0;
        addRow(round, field.top + 19 + round.offset);
    }
}

function prepareWave(round) {
    round.phase = 'ready';
    round.time = 0;
    round.lastHit = -10;
    round.spares = 2 + Number(round.powers.includes('ward'));
    round.width = round.powers.includes('broad') ? 157 : 112;
    round.x = 200;
    round.aim = 0;
    round.progress = 0;
    round.bells = [];
    round.boss = null;
    round.balls = [];
    round.pulses = [];
    round.events = [];
    round.combo = 0;
    round.energy = 0;
    round.fever = 0;
    round.bounce = -1;
    round.lastSplit = -1;

    if (round.mode === 'endless') {
        for (let i = 0; i < 8; i++) addRow(round, field.top + 19 + i * rowHeight);
        round.name = '无尽';
        return;
    }

    const level = levels[round.pattern];
    round.name = level.name;
    let gold = 0;
    for (const [row, symbols] of level.rows.entries()) {
        for (const [col, symbol] of [...symbols].entries()) {
            if (symbol === '.') continue;
            const item = bell(symbol, col, field.top + 24 + row * rowHeight, level.health);
            round.bells.push(item);
            if (item.size > 15) round.boss = item;
            if (symbol === 'g') gold += item.hp;
        }
    }
    round.goal = gold ? 'gold' : 'count';
    round.target = gold || level.quota;
}

function offer(round) {
    round.phase = 'draft';
    const available = Object.keys(skills).filter((name) => !round.powers.includes(name));
    round.choices = [];
    while (round.choices.length < 3) {
        const index = Math.floor(round.random() * available.length);
        round.choices.push(available.splice(index, 1)[0]);
    }
}

export function createRound(mode, index = 0, random = Math.random) {
    const round = {
        mode,
        index,
        random,
        pattern: index,
        score: 0,
        peak: 0,
        broken: 0,
        row: 0,
        offset: 0,
        powers: [],
        choices: [],
        events: [],
        bells: [],
        balls: [],
        pulses: []
    };
    if (mode === 'rogue') {
        // 开场练手、末阵守钟，中间从四张图中不重复地抽取三张。
        const pool = [1, 2, 3, 4];
        round.sequence = [0];
        while (round.sequence.length < waveCount - 1) {
            round.sequence.push(pool.splice(Math.floor(random() * pool.length), 1)[0]);
        }
        round.sequence.push(5);
        offer(round);
    } else prepareWave(round);
    return round;
}

export function draft(round, name) {
    if (round.phase !== 'draft' || !round.choices.includes(name)) return false;
    round.powers.push(name);
    round.pattern = round.sequence[round.index];
    prepareWave(round);
    return true;
}

export function nextWave(round) {
    if (round.mode !== 'rogue' || round.phase !== 'won' || round.index + 1 >= waveCount)
        return false;
    round.index++;
    offer(round);
    return true;
}

export function goalText(round) {
    if (round.mode === 'endless') return '守住红线';
    const title = round.goal === 'gold' ? '敲金钟' : '碎铃';
    return `${title}  ${round.progress}/${round.target}`;
}
