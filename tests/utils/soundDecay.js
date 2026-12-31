import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

export function assertDecay(path, attackSeconds, tailSeconds) {
    const data = readFileSync(new URL('../../src/games/slice/' + path, import.meta.url));
    const pcm = data.indexOf('data') + 8;
    const rate = data.readUInt32LE(24);
    assert.equal(data.readUInt16LE(34), 16);
    assert.equal(data.readUInt16LE(22), 1);

    // 末段的均方功率应比起音低至少 30 分贝。
    const attack = power(data, pcm, Math.round(rate * attackSeconds));
    const tail = Math.round(rate * tailSeconds);
    assert.ok(attack > 0, path);
    assert.ok(power(data, data.length - tail * 2, tail) < attack / 1000, path);
}

function power(data, start, frames) {
    let sum = 0;
    for (let i = 0; i < frames; i++) sum += data.readInt16LE(start + i * 2) ** 2;
    return sum / frames;
}
