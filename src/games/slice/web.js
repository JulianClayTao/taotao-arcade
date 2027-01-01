import { createGame as start } from './index.js';
import { landingRandom } from './utils/pile.js';
import { setup, resolve } from './utils/board.js';
import { themes } from './config/themes.js';

// 固定一次正常发牌和六次明面点选，保留真实支撑、翻面和连锁判定。仅浏览器可进入。
export function clutchTrial() {
    let board = setup(1, landingRandom(551, 8));
    for (const id of [142, 167, 179, 84, 176, 174]) {
        board = resolve(board, id).board;
    }
    return { board, guide: 180, spin: 0 };
}

export function createGame(storage, ...args) {
    const params = new URLSearchParams(location.search);
    const theme = params.get('challenge');
    if (!Object.keys(themes).includes(theme)) return start(storage, ...args);
    // 网页直达试玩不读写正式进度，刷新即可重试。
    const isolated = { ...storage, load: () => null, save: () => true };
    const trial = { theme };
    if (params.get('clutch') === '1') Object.assign(trial, clutchTrial());
    return start(isolated, ...args, undefined, trial);
}
