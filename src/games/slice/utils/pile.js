// 格点只记录支撑关系。每张飞落的牌另存相对支点的偏移和朝向，移走上层后底牌留在原处。
export const position = (tile) => tile.y * 7 + tile.x;
export const distance = (a, b) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2;

export function tops(tiles) {
    const surface = new Map();
    for (const tile of tiles) {
        const key = position(tile);
        const top = surface.get(key);
        if (!top || tile.z > top.z) surface.set(key, tile);
    }
    return surface;
}

// 每张牌至多作为一次爆点。开局种子和爆点编号相同时，提示预演与撤回重放结果一致。
export function landingRandom(seed, id) {
    let value = seed ^ Math.imul(id, 0x9e3779b1) || 1;
    return () => {
        value ^= value << 13;
        value ^= value >>> 17;
        value ^= value << 5;
        return (value >>> 0) / 4294967296;
    };
}

// 支点附近挑一个能露出下层玉边的方向，避免和另一堆的堆顶完全重合。
function restOn(tile, target, settled, random) {
    let support = null;
    const nearby = [];
    for (const other of settled) {
        if (other === tile) continue;
        const d = distance(other, target);
        if (d === 0) {
            if (!support || other.z > support.z) support = other;
        } else if (d <= 4) nearby.push(other);
    }
    const start = random() * Math.PI * 2;
    const reach = 0.27 + random() * 0.19;
    let best = Infinity;
    let shiftX = 0;
    let shiftY = 0;
    for (let i = 0; i < 8; i++) {
        const angle = start + i * 2.4;
        const dx = (support?.shiftX || 0) * 0.72 + Math.cos(angle) * reach;
        const dy = (support?.shiftY || 0) * 0.72 + Math.sin(angle) * reach;
        const x = target.x + dx;
        const y = target.y + dy;
        let cost = Math.max(0, dx * dx + dy * dy - 0.25);
        cost += Math.max(0, x * x + y * y - 10.4);
        for (const other of nearby) {
            const u = x - other.x - (other.shiftX || 0);
            const v = y - other.y - (other.shiftY || 0);
            cost += Math.max(0, 0.55 - u * u - v * v) * 3;
        }
        if (cost < best) {
            shiftX = dx;
            shiftY = dy;
            best = cost;
        }
        if (cost === 0) break;
    }
    return { ...tile, ...target, shiftX, shiftY };
}

// 按爆心到玉牌的方向给出飞行距离和偏角。碰到盘边会折回，落在已有牌堆上会增加一层。
function destination(surface, tile, center, blocked, stack, random, maxStack) {
    const angle = Math.atan2(tile.y - center.y, tile.x - center.x) + (random() - 0.5) * 1.9;
    const length = 1.2 + random() * 1.55;
    let tx = tile.x + Math.cos(angle) * length;
    let ty = tile.y + Math.sin(angle) * length;
    const radius = Math.hypot(tx, ty);
    if (radius > 3.25) {
        const bounce = (6.5 - radius) / radius;
        tx *= bounce;
        ty *= bounce;
    }
    let best = null;
    let cost = Infinity;
    for (let y = -3; y <= 3; y++) {
        for (let x = -3; x <= 3; x++) {
            if (x * x + y * y > 11) continue;
            const travel = (x - tile.x) ** 2 + (y - tile.y) ** 2;
            if (travel === 0 || travel > 9) continue;
            const key = y * 7 + x;
            if (blocked.has(key)) continue;
            const top = surface.get(key);
            if (top && top.z >= maxStack - 1) continue;
            if (top && surface.size <= 8) continue;
            const z = top ? top.z + 1 : 0;
            let score = (x - tx) ** 2 + (y - ty) ** 2 + random() * 0.96;
            if (stack !== !!top) score += 6.7;
            if (z >= 3) score += (z - 2) * 0.82;
            if (score < cost) {
                cost = score;
                best = { x, y, z };
            }
        }
    }
    return best;
}

// 挑战关的外圈高堆失稳后，顺坡滑到相邻低处。只动一次原堆顶，不覆盖爆心和待接力的物件。
function slideDown(candidates, surface, blocked, settled, moved, pending, random) {
    let left = 3;
    for (const { tile } of candidates) {
        if (!left || blocked.has(position(tile)) || tile.z < 3) continue;
        let low;
        for (const neighbor of surface.values()) {
            if (neighbor.z + 3 > tile.z || blocked.has(position(neighbor))) continue;
            if (distance(tile, neighbor) > 2 || (low && low.z <= neighbor.z)) continue;
            low = neighbor;
        }
        if (!low) continue;
        const under = settled.find((p) => position(p) === position(tile) && p.z === tile.z - 1);
        if (!under) continue;
        const target = { x: low.x, y: low.y, z: low.z + 1 };
        const landed = restOn(tile, target, settled, random);
        landed.twist = (random() - 0.5) * Math.PI;
        settled[settled.indexOf(tile)] = landed;
        moved.add(tile.id);
        blocked.add(position(tile));
        blocked.add(position(low));
        pending.push(under.id);
        left--;
    }
}

// 按爆破前的堆顶圈定范围，不看暗牌图案、压在爆点下的牌或本局的随机种子。
export function blastArea(tiles, center, wave = 0) {
    const surface = tops(tiles);
    const inner = new Set();
    const outer = new Set();
    const high = wave > 0 && center.z >= 3;
    const edge = wave > 0 && !high && center.x ** 2 + center.y ** 2 >= 8;
    let reach = 5;
    if (edge) reach = 4;
    if (high || wave >= 2) reach = 8;
    if (wave >= 3) reach = 13;
    let dark = 0;
    let focus = null;
    let nearest = Infinity;
    for (const tile of surface.values()) {
        if (tile === center) continue;
        const d = distance(tile, center);
        if (d <= 2) {
            inner.add(tile.id);
            if (tile.hidden && d < nearest) {
                nearest = d;
                focus = tile.id;
            }
        } else if (d <= reach && (surface.size > 8 || wave >= 2)) outer.add(tile.id);
        else continue;
        if (tile.hidden) dark++;
    }
    const total = inner.size + outer.size;
    const dense = total >= 3 && dark * 2 >= total;
    const bright = wave > 0 && total >= 3 && dark * 3 < total;
    return { inner, outer, focus, dark, dense, bright, high, edge, wave };
}

export function scatterPile(tiles, center, area, pending, random, rules) {
    const surface = tops(tiles);
    const under = surface.get(position(center));
    // 从侧面抽走下层牌时，降下来的原堆顶不属于新露出的牌。
    if (under && under.z < center.z) pending.push(under.id);
    const blocked = new Set([position(center)]);
    const candidates = [];
    for (const tile of surface.values()) {
        if (pending.includes(tile.id)) {
            blocked.add(position(tile));
            continue;
        }
        const wind = area.wind?.has(tile.id);
        if (wind || area.inner.has(tile.id)) blocked.add(position(tile));
        else if (!area.outer.has(tile.id)) continue;
        const d = distance(tile, center);
        candidates.push({ tile, priority: d + random() * 1.65 - tile.z * 0.23 - (wind ? 20 : 0) });
    }
    candidates.sort((a, b) => a.priority - b.priority);
    let force = 5;
    if (area.edge) force = 2;
    if (area.high) force = 7;
    if (area.wave >= 2) force = 6 + area.wave;
    if (area.wind) force += area.wind.size;
    const limit = Math.min(candidates.length, force + Math.floor(random() * 3));
    const flying = candidates.slice(0, limit);
    // 不压住这一次将露出的底牌，不把尚未腾空的牌当成落点。
    for (const { tile } of flying) blocked.add(position(tile));
    const moved = new Set();
    const settled = tiles.slice();
    // 牌多时让一对飞牌落向同一处。残局多留些空隙，减少反复盖住底牌的情况。
    const dense = tiles.length >= 18 && surface.size >= 12;
    let stackChance = 0.88;
    if (area.wave) stackChance = area.dense ? 0.94 : 0.72;
    if (area.edge || area.wave >= 3) stackChance = 0.4;
    let perch = null;
    let stackedTogether = false;
    for (const { tile } of flying) {
        const stack = dense && !area.wind?.has(tile.id) && random() < stackChance;
        let target = null;
        if (perch && !area.wind?.has(tile.id) && distance(perch, tile) <= 9 && random() < 0.84) {
            target = { x: perch.x, y: perch.y, z: perch.z + 1 };
            stackedTogether = true;
            perch = null;
        } else target = destination(surface, tile, center, blocked, stack, random, rules.maxStack);
        if (!target) continue;
        const source = position(tile);
        const revealed = tiles.find(
            (item) => item.x === tile.x && item.y === tile.y && item.z === tile.z - 1
        );
        if (revealed) {
            surface.set(source, revealed);
            pending.push(revealed.id);
        } else surface.delete(source);
        const landed = restOn(tile, target, settled, random);
        settled[settled.indexOf(tile)] = landed;
        landed.twist = (random() - 0.5) * Math.PI * 2;
        moved.add(tile.id);
        surface.set(position(target), landed);
        blocked.add(position(target));
        if (dense && !stackedTogether && target.z <= 2 && !tile.hidden) perch = target;
    }
    if (rules.sliding && area.wave && dense) {
        slideDown(candidates.slice(limit), surface, blocked, settled, moved, pending, random);
    }
    return { settled, moved };
}
