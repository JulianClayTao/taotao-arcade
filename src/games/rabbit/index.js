import { step, undo, route, adjacent, createRound } from './utils/rules.js';
import { paint } from './render/scene.js';
import { pick, layout } from './utils/layout.js';
import { levels } from './config/levels.js';

const directions = {
    ArrowUp: [0, -1],
    ArrowRight: [1, 0],
    ArrowDown: [0, 1],
    ArrowLeft: [-1, 0]
};
const hopTime = 146;

function restore(data) {
    const best = [];
    if (Array.isArray(data?.best)) {
        for (const score of data.best) {
            if (!Number.isInteger(score) || score < 1 || best.length >= levels.length) break;
            if (score > levels[best.length].limit) break;
            best.push(score);
        }
    }
    return best;
}

export function createGame(storage, requestDraw) {
    const best = restore(storage.load());
    const state = {
        round: createRound(Math.min(best.length, levels.length - 1)),
        best,
        panel: null,
        message: '',
        saved: true,
        hop: null,
        path: []
    };
    let scene;
    let messageTimer = null;

    function clearMessage() {
        if (messageTimer !== null) clearTimeout(messageTimer);
        messageTimer = null;
        state.message = '';
    }

    function notify(message) {
        clearMessage();
        state.message = message;
        // 提示停留时画面静止，到期只需再画一帧。
        messageTimer = setTimeout(() => {
            clearMessage();
            requestDraw();
        }, 1450);
    }

    function beginHop() {
        const round = state.round;
        const from = round.at;
        if (!step(round, state.path.shift())) {
            state.path = [];
            return;
        }
        state.hop = { from, progress: 0, picked: round.history[round.history.length - 1].picked };
        if (round.result) state.path = [];
        if (round.result === 'win') {
            const score = round.history.length;
            best[round.index] = Math.min(best[round.index] ?? score, score);
            state.saved = storage.save({ best });
        }
    }

    function go(path) {
        if (!path.length) {
            notify('这里走不通，试试旁边的草地');
            return;
        }
        clearMessage();
        state.path = path;
        if (!state.hop) beginHop();
    }

    function move(dx, dy) {
        const { round } = state;
        const next = adjacent(round, round.at, dx, dy);
        go(next === -1 ? [] : [next]);
    }

    function act(action) {
        if (typeof action === 'number' && action > best.length) {
            notify('先完成前面的关卡吧');
            return;
        }
        state.path = [];
        state.hop = null;
        clearMessage();
        state.panel = null;
        const { round } = state;
        if (action === 'levels') state.panel = 'levels';
        if (action === 'reset') state.round = createRound(round.index);
        if (action === 'undo') undo(round);
        if (action === 'back') state.panel = round.result;
        if (typeof action === 'number') state.round = createRound(action);
        if (action === 'next') {
            if (round.index === levels.length - 1) state.panel = 'levels';
            else state.round = createRound(round.index + 1);
        }
    }

    function onKey(key) {
        if (key === 'Escape') {
            if (state.panel === 'levels') act('back');
            else act('levels');
        } else if (key === 'Enter' && state.panel) {
            if (state.panel === 'win') act('next');
            else if (state.panel === 'lost') act('undo');
            else act('back');
        } else if (key.toLowerCase() === 'r') act('reset');
        else if (!state.panel && key === 'Backspace') act('undo');
        else if (!state.panel && Object.hasOwnProperty.call(directions, key))
            move(...directions[key]);
        else return false;
        return true;
    }

    function input(event) {
        const { round, panel } = state;
        if (round.result && state.hop) return false;
        if (event.type === 'key') return onKey(event.key);
        const target = pick(scene, panel, event);
        if (!target) return false;
        if (event.type === 'swipe') {
            if (target.cell === undefined) return false;
            if (Math.abs(event.dx) > Math.abs(event.dy)) move(Math.sign(event.dx), 0);
            else move(0, Math.sign(event.dy));
        } else if (target.action !== undefined) {
            act(target.action);
        } else if (round.map[target.cell] === 'H' && round.remaining.size) {
            notify(`还差 ${round.remaining.size} 根萝卜，收齐再回家`);
        } else if (target.cell !== round.at) {
            go(route(round, target.cell));
        }
        return true;
    }

    return {
        resize(view) {
            scene = layout(view);
        },
        hit(x, y) {
            return Boolean(pick(scene, state.panel, { x, y }));
        },
        input,
        dispose: clearMessage,
        draw(ctx, elapsed) {
            const { hop, round } = state;
            if (hop) {
                hop.progress += elapsed / hopTime;
                if (hop.progress >= 1) {
                    state.hop = null;
                    if (round.result) state.panel = round.result;
                    else if (state.path.length) beginHop();
                    else if (hop.picked && !round.remaining.size) notify('萝卜收齐啦，快回小屋！');
                }
            }
            paint(ctx, scene, state);
            return Boolean(state.hop);
        }
    };
}
