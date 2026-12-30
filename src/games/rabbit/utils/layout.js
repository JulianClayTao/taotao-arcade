import { levels } from '../config/levels.js';

export const tileSize = 68;
const cellsPerSide = 5;
export const boardSize = tileSize * cellsPerSide;

function button(id, x, y, width, height = 48) {
    return { id, x, y, width, height };
}

export function layout(view) {
    const width = view.width - view.left - view.right;
    const height = view.height - view.top - view.bottom;
    const wide = width > height * 1.35 && height < 560;
    const designWidth = wide ? 764 : 390;
    const designHeight = wide ? 404 : 638;
    const scale = Math.min(width / designWidth, height / designHeight, 1.55);
    const center = wide ? 191 : 195;
    const controlsY = wide ? 318 : 596;
    return {
        view,
        scale,
        left: view.left + (width - designWidth * scale) / 2,
        top: view.top + (height - designHeight * scale) / 2,
        boardX: wide ? 400 : 25,
        boardY: wide ? 28 : 188,
        titleX: center,
        titleY: wide ? 85 : 46,
        statsY: wide ? 222 : 140,
        middleX: designWidth / 2,
        middleY: designHeight / 2,
        controls: [
            button('levels', center - 119, controlsY, 106),
            button('undo', center, controlsY, 106),
            button('reset', center + 119, controlsY, 106)
        ]
    };
}

export function panelButtons(scene, panel) {
    const { middleX: x, middleY: y } = scene;
    if (panel === 'levels') {
        const cells = levels.map((_, index) =>
            button(index, x + ((index % 3) - 1) * 88, y - 40 + Math.floor(index / 3) * 74, 72, 60)
        );
        return [...cells, button('back', x, y + 112, 160)];
    }
    const primary = panel === 'win' ? 'next' : 'undo';
    return [button('reset', x - 72, y + 70, 122), button(primary, x + 66, y + 70, 138)];
}

export function pick(scene, panel, point) {
    const x = (point.x - scene.left) / scene.scale;
    const y = (point.y - scene.top) / scene.scale;
    const buttons = panel ? panelButtons(scene, panel) : scene.controls;
    for (const item of buttons) {
        if (Math.abs(item.x - x) <= item.width / 2 && Math.abs(item.y - y) <= item.height / 2) {
            return { action: item.id };
        }
    }
    if (panel) return null;

    const col = Math.floor((x - scene.boardX) / tileSize);
    const row = Math.floor((y - scene.boardY) / tileSize);
    if (col < 0 || col >= cellsPerSide || row < 0 || row >= cellsPerSide) return null;
    return { cell: row * cellsPerSide + col };
}
