import test from 'node:test';
import assert from 'node:assert/strict';

import { createShatter } from '../src/games/slice/render/shatter.js';
import { createJadeAudio } from '../src/games/slice/utils/jadeAudio.js';
import { createResonance } from '../src/games/slice/render/resonance.js';
import { createLanternSky } from '../src/games/slice/render/lanternSky.js';

const themes = ['jade', 'orchard', 'workshop'];
const layout = { height: 693, cy: 279, ry: 186, trayY: 568 };

function frame(effect, elapsed, energy) {
    const marks = [];
    const gradient = { addColorStop() {} };
    const ctx = new Proxy(
        {
            fill() {
                marks.push(this.fillStyle === gradient ? '渐变' : this.fillStyle);
            },
            stroke() {
                marks.push(this.strokeStyle === gradient ? '渐变' : this.strokeStyle);
            },
            createLinearGradient: () => gradient,
            createRadialGradient: () => gradient
        },
        { get: (target, name) => target[name] ?? (() => {}) }
    );
    effect.draw(ctx, layout, elapsed, energy, 'play');
    return marks;
}

test('合技三段音效分别响应启动、撞击与收尾，稀有度提高时主撞击更沉、更响', () => {
    for (const theme of themes) {
        const voices = [];
        const audio = createJadeAudio(
            (path) => ({
                play(rate, volume) {
                    voices.push({ path, rate, volume });
                }
            }),
            theme
        );
        let previous;
        for (const rank of [0, 1, 2]) {
            for (const cue of ['fusion', 'crown', 'finish']) {
                voices.length = 0;
                audio.play(cue, rank, 4);
                assert.ok(voices.length >= 2);
                assert.ok(
                    voices.every(({ rate, volume }) => rate > 0 && volume > 0 && volume <= 1)
                );
                if (cue !== 'crown') continue;
                const slam = voices.find(({ path }) => /slam\.wav$/i.test(path));
                assert.ok(slam);
                if (previous) {
                    assert.ok(slam.volume > previous.volume);
                    assert.ok(slam.rate < previous.rate);
                }
                previous = slam;
            }
        }
    }
});

test('桌面在暂停时保持同一帧，包裹不使用物件配色，清场和超时都释放余波', () => {
    for (const theme of [...themes, 'meadow']) {
        const effect = createResonance(theme);
        effect.emit(155, 270, null, 0.3);
        const sealed = frame(effect, 0.35);
        assert.ok(sealed.length > 0);
        assert.deepEqual(frame(effect, 0), sealed);
        effect.clear();
        assert.equal(frame(effect, 0).length, 0);
        effect.emit(155, 270, 12, 0.3);
        assert.deepEqual(frame(effect, 0.35), sealed);
        effect.clear();
        effect.emit(155, 270, 0, 0.3);
        assert.notDeepEqual(frame(effect, 0.35), sealed);
        for (let kind = 0; kind < 12; kind++) {
            effect.emit(195, 230, kind, 6);
            const storm = frame(effect, 0.37);
            assert.ok(storm.length > sealed.length);
            assert.equal(frame(effect, 3).length, 0);
        }
    }
});

test('绒偶消除时保留完整的对应动物，暗袋碰撞不带出动物、本体碎片或物件配色', () => {
    const fx = createShatter('meadow');
    const produce = { width: 768, height: 576 };
    const gradient = { addColorStop() {} };
    const sprites = [];
    const ctx = new Proxy(
        {
            createLinearGradient: () => gradient,
            createRadialGradient: () => gradient,
            drawImage(atlas, x, y, w, h) {
                assert.equal(atlas, produce);
                sprites.push(x / w + (y / h) * 4);
            }
        },
        { get: (target, name) => target[name] ?? (() => {}) }
    );
    for (let kind = 0; kind < 12; kind++) {
        const bump = fx.emit('bump', 143, 171, kind, 0.4);
        assert.equal(bump.glaze, undefined);
        assert.equal(bump.kind, undefined);
        const event = fx.emit('hit', 162, 175, kind, 0.5);
        assert.deepEqual(event.chips, []);
        assert.ok(fx.draw(ctx, 0.131, produce));
        assert.deepEqual(sprites.splice(0), [kind]);
        assert.equal(fx.draw(ctx, 1, produce), false);
    }
});

test('烟花筒由盘面主火箭发声，夜空只联动亮灯，其他组合技仍可发射', () => {
    const events = [];
    const sky = createLanternSky((name) => events.push(name));
    const energy = { progress: 0, festival: 0, angle: 0 };
    sky.emit(170, 350, 10, 1);
    frame(sky, 0.1, energy);
    frame(sky, 0.4, energy);
    assert.deepEqual(events, []);
    sky.emit(170, 350, 10, 4, 3);
    frame(sky, 0.1, energy);
    assert.ok(events.includes('rocket'));
});

test('灯盘随清盘进度点亮，烟花延后炸响，停帧与重新开局不重复触发', () => {
    const events = [];
    const sky = createLanternSky((name, tier) => events.push([name, tier]));
    const energy = { progress: 0, festival: 0, angle: 0 };
    frame(sky, 0, energy);
    sky.emit(117, 309, 4, 1);
    energy.progress = 1 / 12;
    const launch = frame(sky, 0.1, energy);
    assert.deepEqual(events, [
        ['light', 1],
        ['rocket', 1]
    ]);
    assert.deepEqual(frame(sky, 0, energy), launch);
    assert.equal(events.length, 2);
    const bloom = frame(sky, 0.4, energy);
    assert.ok(bloom.length > launch.length);
    assert.deepEqual(events.at(-1), ['fireworks', 1]);
    assert.deepEqual(frame(sky, 0, energy), bloom);
    sky.emit(219, 309, 5, 6, 5);
    sky.clear();
    frame(sky, 0.7, energy);
    assert.equal(events.length, 3);
});
