import { waveCount } from './board.js';
import { modes, levels } from '../config/levels.js';

export function layout(view) {
    const width = view.width - view.left - view.right;
    const height = view.height - view.top - view.bottom;
    const scale = Math.min(width / 400, height / 704);
    return {
        view,
        scale,
        left: view.left + (width - 400 * scale) / 2,
        top: view.top + (height - 704 * scale) / 2
    };
}

export function logical(scene, x, y) {
    return { x: (x - scene.left) / scene.scale, y: (y - scene.top) / scene.scale };
}

function button(id, title, y, x = 200, w = 246, h = 45, style = 'teal') {
    return { id, title, x, y, w, h, style };
}

export function controls(state) {
    const { round, panel, muted } = state;
    const soundText = muted ? '音效 关' : '音效 开';
    const home = button('home', '返回首页', 499, 200, 180, 42, 'text');
    switch (panel) {
        case 'home':
            return [
                ...Object.entries(modes).map(([id, title], i) =>
                    button(id, title, 428 + 80 * i, 200, 300, 64, 'mode')
                ),
                button('sound', soundText, 666, 143, 94, 40, 'text'),
                button('help', '玩法说明', 666, 257, 94, 40, 'text')
            ];
        case 'levels': {
            const choices = levels.map((level, i) =>
                button(
                    i,
                    level.name,
                    274 + 86 * Math.floor(i / 2),
                    132 + 136 * (i % 2),
                    122,
                    72,
                    'level'
                )
            );
            return [...choices, button('home', '返回首页', 523, 200, 165)];
        }
        case 'help':
            return [button('home', '知道了', 533, 200, 214, 48, 'gold')];
        case 'draft':
            return [
                ...round.choices.map((id, i) =>
                    button(id, '', 267 + i * 85, 200, 280, 71, 'power')
                ),
                button('home', '返回首页', 522, 200, 146, 40, 'text')
            ];
        case 'pause':
            return [
                button('resume', '继续游戏', 327, 200, 246, 48, 'gold'),
                button('restart', round.mode === 'story' ? '重开本关' : '重开本局', 390, 134, 114),
                button('sound', soundText, 390, 266, 114),
                home
            ];
        case 'won':
        case 'lost': {
            let main = button('restart', '再来一局', 397, 200, 242, 48, 'gold');
            if (round.mode === 'story') {
                if (panel === 'lost') main.title = '再试一次';
                else if (round.index + 1 < levels.length)
                    main = button('next', '下一关', 397, 200, 242, 48, 'gold');
                else main = button('story', '返回选关', 397, 200, 242, 48, 'gold');
                return [
                    main,
                    button('home', '返回首页', 461, 135, 115),
                    main.id === 'story'
                        ? button('restart', '重玩本关', 461, 265, 115)
                        : button('story', '选择关卡', 461, 265, 115)
                ];
            }
            if (panel === 'won' && round.index + 1 < waveCount)
                main = button('next', '选择下一轮强化', 397, 200, 242, 48, 'gold');
            return [main, button('home', '返回首页', 460, 200, 164, 42, 'text')];
        }
        default:
            if (round.phase === 'lost' || round.phase === 'won') return [];
            return [button('pause', '', 30, 359, 48, 46, 'pause')];
    }
}

export function pick(state, point) {
    return controls(state).find(
        (item) =>
            Math.abs(item.x - point.x) <= item.w / 2 && Math.abs(item.y - point.y) <= item.h / 2
    );
}
