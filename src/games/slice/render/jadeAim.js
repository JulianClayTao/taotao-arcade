import { platePoint } from './layout.js';
import { previewBlast } from '../utils/board.js';

export function jadeAim(board, tile, fusion, alternatives) {
    const preview = previewBlast(board, tile, fusion);
    if (preview) preview.alternatives = alternatives;
    return preview;
}

// 仅在玩家已经按住能三消的明面玉雕后启用换点。滑过空隙不选牌，松开时仍须命中。
export function choosePoint(press, layout, p) {
    if (Math.hypot(p.x - press.start.x, p.y - press.start.y) < 14) return press.origin;
    let nearest = null;
    let best = 29;
    for (const tile of press.options) {
        const pos = platePoint(tile, layout);
        const d = Math.hypot(p.x - pos.x, p.y - pos.y);
        if (d < best) {
            nearest = tile;
            best = d;
        }
    }
    return nearest;
}

export function aimStart(board, origin, start, fusion, options) {
    const ids = options.map((t) => t.id);
    const preview = jadeAim(board, origin, fusion, ids);
    return { origin, start, options, ids, tile: origin, preview, age: 0 };
}
