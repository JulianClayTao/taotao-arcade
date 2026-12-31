import { tops, distance, position, blastArea, scatterPile, landingRandom } from './pile.js';
import { charge } from './fusion.js';
import { unseal, planJade } from './jadePower.js';
import { levels, kindCount, pileRules, extraSeconds, challengeCount } from '../config/levels.js';

export const capacity = 7;
const minimumRevivalSeconds = 30;

// 初试固定引导路线，其余位置按原有比例放置包裹。
function cover(tiles, config, fixed, random) {
    const partial = Math.round(tiles.length * 0.14);
    const backs = Math.round(tiles.length * config.blind);
    const pool = [];
    let assigned = 0;
    for (const tile of tiles) {
        if (config.faceDown?.includes(tile.id)) {
            tile.hidden = 2;
            assigned++;
        } else if (!fixed.has(tile.id)) pool.push(tile);
    }
    for (let i = 0; i < pool.length && i + assigned < backs + partial; i++) {
        const j = i + Math.floor(random() * (pool.length - i));
        [pool[i], pool[j]] = [pool[j], pool[i]];
        pool[i].hidden = i + assigned < backs ? 2 : 1;
    }
}

function mixKinds(tiles, random) {
    for (let i = tiles.length - 1; i > 0; i--) {
        const j = Math.floor(random() * (i + 1));
        [tiles[i].kind, tiles[j].kind] = [tiles[j].kind, tiles[i].kind];
    }
}

// 开局全盘只放七个包裹。六个分散在高处，另一个藏在深层，避免斜叠时露出成片包裹。
function arrangeOpening(tiles, surface, groups, random) {
    const visible = [...surface.values()];
    const sealed = [];
    const count = visible.length - groups.reduce((sum, size) => sum + size, 0);
    const high = visible.filter((tile) => tile.z >= 3);
    for (let i = 0; i < count; i++) {
        const free = high.filter((tile) => sealed.every((other) => distance(tile, other) >= 2));
        const spaced = free.filter((tile) => sealed.every((other) => distance(tile, other) >= 4));
        const choices = spaced.length ? spaced : free;
        const tile = choices[Math.floor(random() * choices.length)];
        tile.hidden = 2;
        sealed.push(tile);
    }
    const deep = tiles.filter((tile) => tile.z === 1 && surface.get(position(tile)).z >= 5);
    deep[Math.floor(random() * deep.length)].hidden = 2;

    // 四种开局三消各有三件放在中高堆，低处即使被遮挡也有机会直接起手。
    const faces = visible.filter((tile) => !tile.hidden);
    const stock = tiles.filter((tile) => !faces.includes(tile));
    const kinds = [...new Set(tiles.map((tile) => tile.kind))];
    for (const [index, size] of groups.entries()) {
        const kind = kinds[index];
        for (let i = 0; i < size; i++) {
            const choices = size >= 3 && i < 3 ? faces.filter((tile) => tile.z >= 3) : faces;
            const target = choices[Math.floor(random() * choices.length)];
            faces.splice(faces.indexOf(target), 1);
            if (target.kind === kind) continue;
            const other =
                stock.find((tile) => tile.kind === kind) ||
                faces.find((tile) => tile.kind === kind);
            other.kind = target.kind;
            target.kind = kind;
        }
    }
}

export function setup(level = 0, random = Math.random) {
    const config = levels[level];
    const { layers, patterns } = config;
    const tiles = [];
    const start = patterns ? 0 : Math.floor(random() * kindCount);
    for (const [z, radius] of layers.entries()) {
        let index = 0;
        for (let y = -3; y <= 3; y++) {
            for (let x = -3; x <= 3; x++) {
                if (x * x + y * y > radius) continue;
                // 挑战局按整组三张配牌，多出来的组从随机花色开始分配。
                const kind = patterns
                    ? Number(patterns[z][index++])
                    : (start + Math.floor(tiles.length / 3)) % kindCount;
                tiles.push({
                    id: tiles.length + 1,
                    kind,
                    x,
                    y,
                    z,
                    hidden: 0
                });
            }
        }
    }
    if (!patterns) mixKinds(tiles, random);
    const surface = tops(tiles);
    if (config.opening) {
        const fixed = new Set(config.opening);
        cover([...surface.values()], config, fixed, random);
        cover(
            tiles.filter((tile) => surface.get(position(tile)) !== tile),
            config,
            fixed,
            random
        );
    } else {
        arrangeOpening(tiles, surface, config.openingGroups, random);
    }
    const blastSeed = Math.floor(random() * 4294967296);
    return { level, total: tiles.length, tiles, tray: [], blastSeed };
}

export function exposed(board) {
    return [...tops(board.tiles).values()];
}

function clearLanding(tile) {
    if (!tile.landedLast) return tile;
    const next = { ...tile };
    delete next.landedLast;
    return next;
}

// 腾槽只退最后三张。先找空位和矮堆，后两张尽量远离已经放回的牌。
export function freeSlots(board) {
    if (board.tray.length !== capacity) return board;
    return returnToPile(board, board.tray.slice(-3));
}

function returnToPile(board, returning, reserved) {
    const { maxStack } = pileRules(board);
    const surface = tops(board.tiles);
    const spots = [];
    for (let y = -3; y <= 3; y++) {
        for (let x = -3; x <= 3; x++) {
            if (x * x + y * y > 11) continue;
            const key = position({ x, y });
            if (reserved?.has(key)) continue;
            const top = surface.get(key);
            if (top && top.z >= maxStack - 1) continue;
            spots.push({ x, y, z: top ? top.z + 1 : 0 });
        }
    }
    if (spots.length < returning.length) return board;
    const placed = [];
    for (const { id, kind } of returning) {
        let best = 0;
        let score = -Infinity;
        for (const [index, spot] of spots.entries()) {
            let gap = 16;
            for (const other of placed) gap = Math.min(gap, distance(spot, other));
            const value = gap - spot.z * 2;
            if (value > score) {
                best = index;
                score = value;
            }
        }
        const [target] = spots.splice(best, 1);
        placed.push({ id, kind, ...target, hidden: 0, landedLast: true });
    }
    const tiles = board.tiles.map(clearLanding).concat(placed);
    return { ...board, tiles, tray: board.tray.filter((tile) => !returning.includes(tile)) };
}

export function previewBlast(board, tile, fusion) {
    if (!tile || tile.hidden || !board.tiles.includes(tile)) return null;
    const pair = board.tray.filter((item) => item.kind === tile.kind);
    if (pair.length !== 2) return null;
    return {
        ...(fusion ? { power: planJade(board, tile, fusion, 1) } : {}),
        center: tile.id,
        pair: pair.map((item) => item.id),
        ...blastArea(board.tiles, tile, board.level === 1 ? 1 : 0)
    };
}

// 只按已消除的组数推进。撤回、续局、复活、技能退回单件都不需要另存难度。
function sealLimit(remaining, size) {
    const { safeBlasts, sealCurve } = levels[1];
    if (challengeCount - remaining <= safeBlasts * 3) return 0;
    for (let i = 1; i < sealCurve.length; i++) {
        const [end, to] = sealCurve[i];
        if (remaining < end) continue;
        const [start, from] = sealCurve[i - 1];
        const t = (start - remaining) / (start - end);
        return Math.round(size * (from + (to - from) * t));
    }
    return 0;
}

function land(tiles, moved, step, pending, random, tutorial, reserved, remaining) {
    const { tile: center, area, flipped, covered } = step;
    const nearby = [];
    const surface = tops(tiles);
    let sealed = 0;
    for (const tile of surface.values()) {
        if (tile.hidden) sealed++;
        const expanded = area.wave >= 2 && area.outer.has(tile.id);
        if (expanded || moved.has(tile.id) || distance(tile, center) <= 2) nearby.push(tile);
    }
    if (!nearby.length) return tiles;

    // 普通爆破保留金标和少量额外翻牌。二连补翻两张，三连扩大范围、减少反扣。
    let backChance = 0.32;
    if (area.bright) backChance = 0.48;
    if (area.edge) backChance = 0.14;
    if (area.wave === 2) backChance = 0.2;
    if (area.wave >= 3) backChance = 0.06;
    // 旧版续局和第一关维持原概率。新挑战的普通爆破补充包裹，连爆仍有破封优势。
    const gradual = remaining !== null;
    const limit = gradual ? sealLimit(remaining, surface.size) : 0;
    if (gradual && area.wave === 1) backChance *= 1.55;
    const candidates = [];
    const optional = [];
    for (const tile of nearby) {
        const roll = random();
        if (reserved.has(tile.id)) continue;
        if (tile.hidden) {
            if (tile.id === area.focus || tutorial?.includes(tile.id)) flipped.push(tile.id);
            else if (area.wave) optional.push({ id: tile.id, roll });
            else if (roll < 0.68) flipped.push(tile.id);
        } else if (roll < backChance && !tutorial?.includes(tile.id)) {
            if (gradual) candidates.push({ id: tile.id, roll });
            else covered.push(tile.id);
        }
    }
    if (area.wave) {
        optional.sort((a, b) => a.roll - b.roll);
        const bonus = (area.wave - 1) * 2;
        // 决胜阶段超出目标的包裹优先在本次爆区内打开，远处已记住的物件保持原状。
        const extra = gradual && remaining <= 30 ? Math.max(0, sealed - limit - flipped.length) : 0;
        const guaranteed = Math.max(extra, bonus);
        const flips = Math.max(guaranteed, bonus + (area.dense ? 2 : 1));
        for (const [i, option] of optional.entries()) {
            if (i >= flips || (i >= guaranteed && option.roll >= 0.46)) break;
            flipped.push(option.id);
        }
    }
    // 只在受波及的范围内随机补封，不追补连爆和技能多打开的包裹。
    const slots = limit - sealed + (area.wave === 1 ? flipped.length : 0);
    if (limit > 0 && slots > 0) {
        candidates.sort((a, b) => a.roll - b.roll);
        const count = Math.min(slots, remaining >= 150 ? 2 : 4);
        for (const candidate of candidates.slice(0, count)) covered.push(candidate.id);
    }

    // 爆区至少留一张明牌，避免残局仅存的几张被一齐反扣。
    if (!flipped.length && !nearby.some((tile) => !tile.hidden && !covered.includes(tile.id))) {
        const keep = nearby[Math.floor(random() * nearby.length)];
        if (keep.hidden) flipped.push(keep.id);
        else covered.splice(covered.indexOf(keep.id), 1);
    }
    for (const id of flipped) {
        if (!pending.includes(id)) pending.push(id);
    }
    // 每波只展示一张落地后仍在堆顶的暗牌。优先选原来就反扣的飞牌，不能改变结算朝向。
    const backs = nearby.filter((tile) => tile.hidden === 2 && !flipped.includes(tile.id));
    const flying = backs.find((tile) => moved.has(tile.id));
    step.glimpse = flying?.id ?? covered.find((id) => moved.has(id)) ?? backs[0]?.id ?? null;
    return tiles.map((tile) => {
        // 最后落下的牌压住邻摞斜伸过来的牌角。下一波重新堆叠时清除旧的先后关系。
        if (tile.id === step.glimpse) return { ...tile, hidden: 2, landedLast: true };
        const next = clearLanding(tile);
        if (flipped.includes(tile.id)) return { ...next, hidden: 0 };
        if (covered.includes(tile.id)) return { ...next, hidden: 2 };
        return next;
    });
}

function blast(tiles, step, pending, board, tutorial, tray) {
    const seed = board.blastSeed;
    const center = step.tile;
    // 每波先决定新露出牌的朝向，只锁定前一波已经翻正、排队接力的第三张。
    const reserved = new Set();
    if (pending.length) {
        const held = counts(tray);
        for (const tile of tiles) {
            if (!tile.hidden && held[tile.kind] === 2 && pending.includes(tile.id))
                reserved.add(tile.id);
        }
    }
    // 飞行和翻面使用独立的随机序列，调整落点不改变翻面的概率。
    const random = landingRandom(seed ^ 0x6c8e9cf5, center.id);
    const { settled, moved } = scatterPile(
        tiles,
        center,
        step.area,
        pending,
        random,
        pileRules(board)
    );
    if (step.area.wind) {
        // 连爆后边缘可能已没有合法着陆点，只给成功离堆的玉雕加风轨。
        step.power.targets = step.power.targets.filter((id) => moved.has(id));
    }
    const remaining = board.total === challengeCount ? tiles.length + tray.length : null;
    return land(
        settled,
        moved,
        step,
        pending,
        landingRandom(seed, center.id),
        tutorial,
        reserved,
        remaining
    );
}

// 抽出斜叠的下层牌时，上方玉牌各降一层，保留原来的偏移和朝向。撤回仍使用原盘面。
function removeTile(tiles, target) {
    const remaining = [];
    for (const tile of tiles) {
        if (tile === target) continue;
        if (tile.z > target.z && position(tile) === position(target)) {
            remaining.push({ ...tile, z: tile.z - 1 });
        } else remaining.push(tile);
    }
    return remaining;
}

export function resolve(board, selection, fusion) {
    if (board.tray.length >= capacity) return null;
    // 手动收牌传入画面命中的原牌。只有编号的推演沿用堆顶规则，不凭编号隔层取牌。
    const initial = Number.isInteger(selection)
        ? exposed(board).find((tile) => tile.id === selection)
        : selection;
    if (!initial || !board.tiles.includes(initial)) return null;
    const id = initial.id;
    const config = levels[board.level];
    const opening = config?.opening;
    const guided =
        opening &&
        opening[board.tray.length] === id &&
        board.tray.every((tile, i) => tile.id === opening[i]);
    const tutorial = guided ? config.faceDown : null;
    const pending = [id];
    const steps = [];
    let current = board;
    let assist;
    while (pending.length) {
        const next = pending.shift();
        const automatic = next !== id;
        const aided = next === assist;
        let tile = initial;
        if (automatic) {
            const eligible = aided ? current.tiles : exposed(current);
            tile = eligible.find((item) => item.id === next);
        }
        // 下一波可能把排队中的玉牌又扣回去，只有落地后朝上的牌才能接力。
        if (!tile || (automatic && tile.hidden)) continue;
        const matches = current.tray.filter((item) => item.kind === tile.kind);
        const clear = matches.length === 2;
        if (automatic && !clear) continue;
        let tiles = removeTile(current.tiles, tile);
        const step = { tile, pair: clear ? matches : [], flipped: [], covered: [] };
        let tray;
        if (clear) {
            step.area = blastArea(current.tiles, tile, board.level === 1 ? steps.length + 1 : 0);
            tray = current.tray.filter((item) => item.kind !== tile.kind);
            if (aided) step.aided = true;
            if (fusion && !aided) {
                const power = planJade(current, tile, fusion, steps.length + 1, pending);
                fusion = power?.next ?? charge(fusion, fusion.theme || 'jade', tile.kind);
                step.fusion = fusion;
                if (power) {
                    step.power = power;
                    if (power.action === 1) step.area.wind = new Set(power.targets);
                }
            }
            tiles = blast(tiles, step, pending, current, tutorial, tray);
            if (step.power) {
                tiles = unseal(tiles, step, pending, tray);
                assist = step.power.assist;
            }
        } else {
            const shown = tile.hidden ? { ...tile, hidden: 0 } : tile;
            tray = current.tray.concat(shown);
        }
        current = { ...current, tiles, tray };
        if (step.power?.returning.length) {
            const returning = tray.filter((p) => step.power.returning.includes(p.id));
            current = returnToPile(current, returning);
        }
        steps.push({ ...step, board: current });
    }
    let status = 'play';
    if (current.tray.length >= capacity) status = 'lost';
    if (!current.tray.length && !current.tiles.length) status = 'won';
    return { board: current, status, steps };
}

function counts(tiles) {
    const result = Array(kindCount).fill(0);
    for (const tile of tiles) result[tile.kind]++;
    return result;
}

// 退回的物件必定明放在不同堆顶，选路线时先把它们也算上，再保护路线的原有落点。
function revivalGroup(board, surface, returning) {
    const kept = board.tray.length - returning.length;
    const held = counts(board.tray.slice(0, kept));
    const pool = returning.concat(board.tiles);
    const buried = (tile) => !surface.has(tile) && !returning.includes(tile);
    const groups = [];
    for (let kind = 0; kind < kindCount; kind++) {
        const need = 3 - held[kind];
        // 最后一件会直接引爆，不会先占满第七格。
        if (need < 1 || need > capacity - kept) continue;
        const candidates = pool.filter((tile) => tile.kind === kind);
        if (candidates.length < need) continue;
        candidates.sort((a, b) => Number(buried(a)) - Number(buried(b)) || a.hidden - b.hidden);
        const picks = candidates.slice(0, need);
        groups.push({
            picks,
            lifted: picks.filter(buried),
            revealed: picks.filter((tile) => tile.hidden).map((tile) => tile.id)
        });
    }
    // 优先原地可走的明牌，其次少挪、少翻；同等条件下先补对子。
    groups.sort(
        (a, b) =>
            a.lifted.length - b.lifted.length ||
            a.revealed.length - b.revealed.length ||
            a.picks.length - b.picks.length
    );
    return groups[0];
}

export function planRevival(board, left, reason) {
    const seconds = reason === 'timeout' ? extraSeconds : Math.max(left, minimumRevivalSeconds);
    const unchanged = { board, left: seconds, returned: 0, revealed: [], match: [] };
    const surface = new Set(exposed(board));
    let returned = 0;
    if (board.tray.length === capacity) returned = 3;
    else if (board.tray.length === capacity - 1) {
        const held = counts(board.tray);
        const canClear = [...surface].some((tile) => !tile.hidden && held[tile.kind] === 2);
        if (!canClear) returned = 2;
    }

    const returning = board.tray.slice(board.tray.length - returned);
    const group = revivalGroup(board, surface, returning);
    if (!group) return unchanged;
    const { picks, lifted, revealed } = group;
    let next = board;
    if (lifted.length || returned) {
        // 同一摞从高到低抽出，避免下层先移走让上层的引用失效。
        let tiles = board.tiles;
        lifted.sort((a, b) => b.z - a.z);
        for (const tile of lifted) tiles = removeTile(tiles, tile);
        const reserved = new Set(picks.filter((tile) => surface.has(tile)).map(position));
        const base = { ...board, tiles };
        next = returnToPile(base, lifted.concat(returning), reserved);
        if (next === base) return unchanged;
    }
    if (revealed.length) {
        const tiles = next.tiles.map((tile) => {
            if (tile.hidden && revealed.includes(tile.id)) return { ...tile, hidden: 0 };
            return tile;
        });
        next = { ...next, tiles };
    }
    return { board: next, left: seconds, returned, revealed, match: picks.map((tile) => tile.id) };
}

// 若爆点会揭开另一种花色，先在爆区外准备对子，保留原定的第三张作为引爆点。
function preparePair(board, visible, held, center, result) {
    const before = new Set(visible.filter((tile) => !tile.hidden).map((tile) => tile.id));
    for (const next of exposed(result.board)) {
        if (next.hidden || before.has(next.id)) continue;
        const need = 2 - held[next.kind];
        if (need <= 0 || board.tray.length + need >= capacity) continue;
        const remote = visible.filter(
            (tile) => tile.kind === next.kind && distance(tile, center) > 2
        );
        if (remote.length >= need) return remote.sort((a, b) => a.hidden - b.hidden)[0];
    }
    return null;
}

// 没有现成三张时，按每摞从上往下的取牌顺序，找出剩余槽位装得下的最短取法。
function buriedHint(board, held) {
    const free = capacity - board.tray.length;
    if (free < 2) return null;
    const stacks = new Map();
    for (const tile of board.tiles) {
        const key = position(tile);
        if (!stacks.has(key)) stacks.set(key, []);
        stacks.get(key)[tile.z] = tile;
    }

    let best = null;
    for (let kind = 0; kind < kindCount; kind++) {
        const need = 3 - held[kind];
        if (need > free) continue;
        const paths = [{ cost: 0 }];
        for (const stack of stacks.values()) {
            // 倒序合并，确保同一摞上方的牌只占用一次槽位。
            for (let count = need - 1; count >= 0; count--) {
                const prior = paths[count];
                if (!prior) continue;
                let found = count;
                for (let depth = 1; depth <= stack.length && found < need; depth++) {
                    const cost = prior.cost + depth;
                    if (cost > free) break;
                    if (stack[stack.length - depth].kind !== kind) continue;
                    found++;
                    if (!paths[found] || cost < paths[found].cost) {
                        paths[found] = { cost, id: stack[stack.length - 1].id };
                    }
                }
            }
        }
        const path = paths[need];
        if (path && (!best || path.cost < best.cost)) best = path;
    }
    return best?.id ?? null;
}

export function hint(board, canReach) {
    const { tiles, tray, level } = board;
    if (!tiles.length || tray.length >= capacity) return null;
    const visible = exposed(board);
    const opening = levels[level]?.opening;
    if (opening) {
        const pattern = [1, 1, 0, 0, 4, 4, 4];
        const intact = opening.every((id, i) => {
            const tile = tray[i] || visible.find((item) => item.id === id);
            return tile?.id === id && tile.kind === pattern[i] && !tile.hidden;
        });
        if (intact) return opening[tray.length];
    }
    const held = counts(tray);
    // 已有对子时，提示也可以利用从堆边露出的第三张。
    if (canReach) {
        for (const tile of tiles) {
            if (held[tile.kind] !== 2 || visible.includes(tile)) continue;
            if (canReach(tile)) visible.push(tile);
        }
    }
    const available = counts(visible);
    const free = capacity - tray.length;
    let best = null;
    let score = -Infinity;
    for (const tile of visible) {
        const n = held[tile.kind];
        const need = 3 - n;
        if (need > free || available[tile.kind] < need) continue;
        let value = n * 10 + tile.z;
        let choice = tile;
        if (n === 2) {
            const result = resolve(board, tile);
            value += 100 * result.steps.length;
            if (result.steps.length < 3 && tray.length < capacity - 1) {
                const prep = preparePair(board, visible, held, tile, result);
                if (prep) {
                    value += 40 + held[prep.kind] * 10;
                    choice = prep;
                }
            }
        }
        value -= (choice.hidden || 0) * 6;
        if (value <= score) continue;
        score = value;
        best = choice.id;
    }
    return best ?? buriedHint(board, held);
}

export function shuffle(board, random = Math.random) {
    const tiles = board.tiles.map((tile) => ({ ...tile }));
    mixKinds(tiles, random);
    if (tiles.length && tiles.every((tile, i) => tile.kind === board.tiles[i].kind)) {
        const other = tiles.find((tile) => tile.kind !== tiles[0].kind);
        if (other) [tiles[0].kind, other.kind] = [other.kind, tiles[0].kind];
    }
    // 只剩一格且已攒好对子时，洗牌至少留一张能解围的堆顶牌。
    if (board.tray.length === capacity - 1) {
        const held = counts(board.tray);
        const surface = tops(tiles);
        const completes = (tile) => held[tile.kind] === 2;
        if (![...surface.values()].some(completes)) {
            const hidden = tiles.find(completes);
            if (hidden) {
                const top = surface.get(position(hidden));
                [hidden.kind, top.kind] = [top.kind, hidden.kind];
            }
        }
    }
    return { ...board, tiles };
}
