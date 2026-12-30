import test from 'node:test';
import assert from 'node:assert/strict';

import { createGame } from '../src/games/market/index.js';
import { layout, controls } from '../src/games/market/utils/layout.js';
import { modes, levels, skills } from '../src/games/market/config/levels.js';
import { sprites } from '../src/games/market/config/sprites.js';

const view = { width: 360, height: 780, left: 0, top: 82, right: 0, bottom: 24 };

// 用实际画布文字、音效调用与存档结果观察入口，所有按钮都走按下和松开流程。
async function open(t, initial = null) {
    const scene = layout(view);
    const text = [];
    const played = [];
    const writes = [];
    let drumX;
    const gradient = () => ({ addColorStop() {} });
    const ctx = new Proxy(
        {
            createLinearGradient: gradient,
            createRadialGradient: gradient,
            measureText: (value) => ({ width: String(value).length * 14 }),
            drawImage(image, sx, sy, sw, sh, x, y, w) {
                if (sx === sprites.drum[0] && sy === sprites.drum[1]) drumX = x + w / 2;
            },
            fillText: (value) => text.push(String(value))
        },
        { get: (target, key) => target[key] ?? (() => {}) }
    );
    const storage = {
        load: () => initial,
        save(data) {
            writes.push(structuredClone(data));
            return true;
        }
    };
    const loadImage = async (path) => ({ path, width: 1080, height: 1920 });
    const createSound = (path) => ({ play: () => played.push(path), stop() {} });
    let game;
    await new Promise((resolve) => {
        game = createGame(storage, resolve, loadImage, createSound);
        game.resize(view);
    });
    t.after(() => game.dispose());

    function draw(ms = 0) {
        drumX = undefined;
        text.length = 0;
        return game.draw(ctx, ms);
    }

    function touch(type, x, y) {
        const px = scene.left + x * scene.scale;
        const py = scene.top + y * scene.scale;
        if (type === 'down') assert.ok(game.hit(px, py));
        game.input({ type, x: px, y: py });
    }

    function tap(x, y) {
        touch('down', x, y);
        touch('up', x, y);
        return draw();
    }

    function press(panel, id, round) {
        const item = controls({ panel, round }).find((button) => button.id === id);
        assert.ok(item, String(id));
        return tap(item.x, item.y);
    }

    draw();
    return {
        game,
        draw,
        touch,
        tap,
        press,
        played,
        writes,
        screen: () => text.join(' '),
        drum: () => drumX
    };
}

test('安全区缩放后，首页三种模式、说明与选关可往返', async (t) => {
    const { game, touch, press, draw, screen } = await open(t);
    assert.ok(game.continuousInput);
    for (const title of Object.values(modes)) assert.ok(screen().includes(title));
    const first = controls({ panel: 'home' })[0];
    touch('down', first.x, first.y);
    touch('cancel', first.x, first.y);
    touch('up', first.x, first.y);
    draw();
    assert.ok(screen().includes(modes.story));
    press('home', 'help');
    assert.match(screen(), /玩法|发射|瞄准/);
    press('help', 'home');
    press('home', 'story');
    for (const level of levels) assert.ok(screen().includes(level.name));
    press('levels', 'home');
    assert.ok(screen().includes(modes.endless));
});

test('点选末关、取消瞄准、拖动发射、移鼓与前后台暂停恢复', async (t) => {
    const { game, touch, press, draw, played, screen, drum } = await open(t);
    const story = { mode: 'story' };
    press('home', 'story');
    press('levels', levels.length - 1);
    assert.ok(screen().includes(levels.at(-1).name));
    touch('down', 200, 540);
    touch('move', 145, 215);
    touch('cancel', 145, 215);
    assert.equal(draw(32), false);
    assert.ok(!played.includes('assets/drum.wav'));
    touch('down', 200, 540);
    touch('move', 145, 215);
    touch('up', 145, 215);
    assert.equal(draw(32), true);
    assert.ok(played.includes('assets/drum.wav'));
    const start = drum();
    touch('down', 240, 540);
    touch('move', 340, 540);
    draw(32);
    assert.ok(drum() > start);
    touch('up', 340, 540);
    game.suspend();
    assert.equal(draw(32), false);
    assert.match(screen(), /继续/);
    assert.equal(press('pause', 'resume', story), true);
    assert.equal(press(null, 'pause', story), false);
    assert.equal(press('pause', 'restart', story), false);
    assert.equal(drum(), start);
    assert.ok(screen().includes(levels.at(-1).name));
    press(null, 'pause', story);
    press('pause', 'home', story);
    assert.ok(screen().includes(modes.story));
});

test('静音持久化，挑战结算保留原项目历史和其余模式成绩', async (t) => {
    const initial = {
        best: 12,
        fruit: { best: [2, 3], muted: false },
        chimes: { endless: 900, rogue: 800 }
    };
    const { press, draw, tap, writes, played, screen } = await open(t, initial);
    press('home', 'sound');
    assert.equal(writes.at(-1).chimes.muted, true);
    press('home', 'story');
    press('levels', 0);
    tap(200, 220);
    for (let i = 0; i < 500; i++) {
        if (!draw(32)) break;
    }
    const saved = writes.at(-1);
    assert.ok(saved.chimes.story[0] > 0);
    assert.equal(saved.best, initial.best);
    assert.deepEqual(saved.fruit, initial.fruit);
    assert.equal(saved.chimes.endless, 900);
    assert.equal(saved.chimes.rogue, 800);
    assert.deepEqual(played, []);
    press('won', 'next', { mode: 'story', index: 0 });
    assert.ok(screen().includes(levels[1].name));

    const reopened = await open(t, saved);
    reopened.press('home', 'endless');
    assert.equal(reopened.tap(200, 220), true);
    assert.deepEqual(reopened.played, []);
    const endless = { mode: 'endless' };
    reopened.press(null, 'pause', endless);
    reopened.press('pause', 'sound', endless);
    assert.equal(reopened.writes.at(-1).chimes.muted, false);
    assert.ok(reopened.played.length);
    assert.equal(reopened.press('pause', 'restart', endless), false);
    assert.match(reopened.screen(), /无尽|红线/);
});

test('肉鸽先三选一才可发球，重开回到选技界面', async (t) => {
    const { press, tap, screen } = await open(t);
    const rogue = { mode: 'rogue' };
    const offered = () => Object.keys(skills).filter((id) => screen().includes(skills[id].name));
    press('home', 'rogue');
    const choices = offered();
    assert.equal(choices.length, 3);
    const position = (id) => screen().indexOf(skills[id].name);
    choices.sort((a, b) => position(a) - position(b));
    press('draft', choices[0], { choices });
    assert.equal(tap(200, 280), true);
    press(null, 'pause', rogue);
    assert.ok(screen().includes(skills[choices[0]].name));
    press('pause', 'restart', rogue);
    assert.equal(offered().length, 3);
    press('draft', 'home', { choices: offered() });
    assert.ok(screen().includes(modes.rogue));
});
