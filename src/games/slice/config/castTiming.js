// 按演出进度触发。数字声源只引用已凑齐的三种材料，不读取堆中未揭晓的内容。
export const arrivals = [0.17, 0.264, 0.358];
export const bounceTime = (i) => 0.52 + i * 0.046;
export const echoTime = 0.7;

const echoes = {
    meadow: [echoTime, 'meadowTwinkle', 1.27, 0.36],
    orchard: [echoTime, 'fruitBerry', 1.31, 0.38],
    workshop: [echoTime, 'boltSnap', 1.25, 0.37],
    jade: [echoTime, 'jadeFrost', 1.4, 0.19],
    lantern: [echoTime, 'cymbal', 1.18, 0.29]
};

function fruit(beats, form, kinds, count) {
    if (form === 1) {
        for (let i = 0; i < count; i++)
            beats.push([bounceTime(i), kinds[i % 3], 1.05 + i * 0.08, 0.45]);
    }
    if (form === 2) beats.push([0.39, 'fruitBite', 1.12, 0.25]);
    if (form === 3) beats.push([0.66, 'fruitDrops', 1.14, 0.28]);
    if (form === 4) beats.push([0.43, 'fruitSqueeze', 1.18, 0.28]);
    if (form === 5) beats.push([0.41, 'juiceSwirl', 1.12, 0.36], [0.65, 'fruitDrops', 1.1, 0.35]);
}

function machine(beats, form, kinds) {
    if (form === 1 && kinds.includes(1) && kinds[2] !== 1) beats.push([0.42, 'stroke', 1.14, 0.38]);
    if (form === 2) beats.push([0.31, 'steamJet', 0.96, 0.31], [0.69, 'boltSnap', 1.31, 0.26]);
    if (form === 3)
        beats.push(
            [0.21, 'ratchet', 1.47, 0.24],
            [0.32, 'clack', 1.07, 0.28],
            [0.46, 'ratchet', 0.85, 0.27]
        );
    if (form === 4 && kinds.includes(7)) beats.push([0.4, 'induction', 1.25, 0.32]);
    if (form === 5) beats.push([0.36, 'toolIron', 1.08, 0.31], [0.66, 'stroke', 1.16, 0.35]);
}

function jade(beats, form, kinds) {
    if (form === 1) beats.push([0.4, 'brush', 1.28, 0.21]);
    if (form === 2 && kinds.includes(7)) beats.push([0.44, 'hop', 1.15, 0.22]);
    if (form === 3) beats.push([0.29, 'reedSnap', 1.24, 0.34], [0.427, 'reedSnap', 1.07, 0.44]);
    if (form === 4 && kinds.includes(9)) {
        if (kinds[2] !== 9) beats.push([0.41, 'hoof', 1.14, 0.28]);
        beats.push([0.72, 'hoof', 0.98, 0.35]);
    }
}

function street(beats, form, kinds, count) {
    if (form === 0) beats.push([0.44, 'light', 1.12, 0.23]);
    if (form === 1) beats.push([0.43, 'splash', 1.12, 0.31]);
    if (form === 2)
        beats.push(
            [0.39, 'coinSpin', 1.16, 0.3],
            [0.63, 'coinSpin', 1.37, 0.29],
            [0.74, 'coin', 1.18, 0.24]
        );
    if (form === 3) {
        if (kinds[2] === 4) beats.push([0.21, 'fuse', 1.37, 0.24]);
        else beats.push([0.388, 'fuse', 1.22, 0.35]);
        for (let i = 0; i < count; i += 2)
            beats.push([0.57 + i * 0.05, 'fuse', 1.15 + i * 0.08, 0.29 - i * 0.025]);
    }
    if (form === 4) beats.push([0.41, 'unseal', 1.04, 0.25], [0.72, 'chime', 1.13, 0.27]);
    if (form === 5)
        beats.push(
            [0.26, 'hoof', 1.12, 0.31],
            [0.39, 'hoof', 0.97, 0.34],
            [0.52, 'drum', 1.03, 0.37]
        );
}

function forest(beats, form, kinds, count) {
    if (form === 0) beats.push([0.32, 'meadowTwinkle', 1.05, 0.32]);
    if (form === 1) {
        for (let i = 0; i < count; i++) {
            beats.push([bounceTime(i), 'meadowBounce', 0.92 + i * 0.1, 0.32]);
        }
    }
    if (form === 2) beats.push([0.4, 'meadowHush', 0.87, 0.35]);
    if (form === 3) beats.push([0.39, 'meadowPaw', 1.13, 0.37], [0.57, 'meadowPuff', 1.06, 0.34]);
    if (form === 4) beats.push([0.36, 'meadowPuff', 0.92, 0.32], [0.65, 'meadowLeaf', 1.12, 0.3]);
    if (form === 5) {
        for (const [i, kind] of kinds.entries()) {
            beats.push([0.36 + i * 0.115, 'meadowPaw', 0.91 + kind * 0.03, 0.37]);
        }
        beats.push([0.74, 'meadowTwinkle', 1.16, 0.36]);
    }
}

const accents = { orchard: fruit, workshop: machine, jade, lantern: street, meadow: forest };

export function castBeats(theme, power, awakened) {
    const { skill, targets } = power;
    const kinds = power.materials ?? skill.kinds;
    const beats = awakened ? [] : arrivals.map((at, i) => [at, kinds[i], 1 + i * 0.055, 0.295]);
    accents[theme](beats, skill.form, kinds, targets.length);
    if (skill.secret) beats.push(echoes[theme]);
    return beats.sort((a, b) => a[0] - b[0]);
}
