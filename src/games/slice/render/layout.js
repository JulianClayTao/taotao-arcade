import { themes } from '../config/themes.js';

export const center = 195;
export const trayStep = 45;
export const titleBottom = 48;
export const tools = ['undo', 'hint', 'shuffle'];
export const toolX = (i) => center + (i - 1) * 92;

export function measure(view, spin = 0, level = 0, theme) {
    const w = view.width - view.left - view.right;
    const h = view.height - view.top - view.bottom;
    const scale = Math.min(w / 390, h / 670);
    const height = Math.min(888, h / scale);
    const left = view.left + (w - 390 * scale) / 2;
    const top = view.top + (h - height * scale) / 2;
    // 连消时整盘有小幅震动，多留一圈底图，避免边缘露出画布底色。
    const bleed = 12;
    const layout = {
        theme: theme ?? 'orchard',
        spin,
        level,
        widthPx: view.width,
        heightPx: view.height,
        left,
        top,
        // 点击与棋盘沿用安全区，背景和遮罩使用完整画布的逻辑边界。
        surface: {
            x: -left / scale - bleed,
            y: -top / scale - bleed,
            width: view.width / scale + 2 * bleed,
            height: view.height / scale + 2 * bleed
        },
        clockY: 23,
        meterY: titleBottom + 14,
        height,
        scale,
        cy: (height - 135) * 0.5,
        ry: Math.min(186, (height - 316) * 0.5),
        trayY: height - 125,
        toolY: height - 52
    };
    if (theme === 'lantern') {
        layout.lantern = true;
        layout.ry = Math.min(171, (height - 412) * 0.5);
        layout.cy = Math.min(height * 0.535, layout.trayY - 104 - layout.ry);
    }
    return layout;
}

export function drawBackdrop(ctx, layout, image, zoom = 1, anchor = 1) {
    const { x, y, width, height } = layout.surface ?? {
        x: 0,
        y: 0,
        width: 390,
        height: layout.height
    };
    const dx = width * (zoom - 1) * 0.5;
    const dy = height * (zoom - 1) * anchor;
    ctx.drawImage(image, x - dx, y - dy, width * zoom, height * zoom);
}

export function fillSurface(ctx, layout) {
    if (!layout.surface) return ctx.fillRect(0, 0, 390, layout.height);
    const { x, y, width, height } = layout.surface;
    ctx.fillRect(x, y, width, height);
}

export function trayPoint(i) {
    return { x: center + (i - 3) * trayStep, scale: 1.01, rz: 0, z: 10 };
}

// 仅调整显示顺序，撤回、复活和存档仍按实际收取顺序处理。第三件直接引爆，不入槽。
export function groupedTray(tray) {
    if (tray.length < 3) return tray;
    const ordered = [];
    for (const tile of tray) {
        const first = ordered.findIndex((item) => item.kind === tile.kind);
        if (first < 0) ordered.push(tile);
        else ordered.splice(first + 1, 0, tile);
    }
    return ordered;
}

// 高度沿斜向投影，给下层物件留出可见边缘。错位只取决于物件和布局，重绘时不漂移。
export function platePoint(tile, layout) {
    const { z, id } = tile;
    const scattered = tile.shiftX !== undefined;
    const x = tile.x + (tile.shiftX || 0);
    const y = tile.y + (tile.shiftY || 0);
    const noise = Math.sin(id * 36.47 + layout.spin * 4.2);
    const tilt = layout.spin + 0.22 + Math.sin(x * 0.9 + y * 0.84) * 0.062;
    const u = x * Math.cos(tilt) - y * Math.sin(tilt);
    const v = x * Math.sin(tilt) + y * Math.cos(tilt);
    const wobble = Math.cos(32.26 * id + layout.spin * 3.3);
    const intro = layout.level === 0;
    // 用同一套尺寸和投影驱动绘制、点选、预瞄与碰撞。包裹大小只跟编号有关。
    const twist = Math.sin(id * 2.41 + layout.spin + z * 1.17);
    let size = 1;
    if (!intro) {
        const base = tile.hidden ? 1 : themes[layout.theme ?? 'orchard'].sizes[tile.kind];
        size = base * (1 + 0.075 * twist);
    }
    const inset = Math.max(0, size - 1) * 24;
    if (layout.lantern) {
        // 分层打乱方位，投影到椭圆灯盘。坍塌已有独立落点，不再二次加大偏移。
        const reach = intro ? 2.36 : 3.29;
        let jitter = scattered ? 3 : 10;
        if (!intro) jitter = scattered ? 6 : 13;
        const radius = layout.ry - (intro ? 34 : 31 + inset);
        const px = ((u - twist * v * 0.086) * 150) / reach + jitter * wobble + z * 4;
        const py = ((v + twist * u * 0.086) * radius) / reach + jitter * noise - z * 4.4;
        const edge = Math.max(1, Math.hypot(px / (149 - inset), py / radius));
        return {
            tile,
            x: center + px / edge,
            y: layout.cy + py / edge,
            z: tile.landedLast ? 180 : (intro ? 31 : 21) * z + v * 2 + noise * 3,
            rx: noise * 0.23,
            ry: wobble * 0.24,
            shadow: 0,
            rz: noise * 0.89 + wobble * 0.47 + twist * 0.28 + (tile.twist || 0),
            scale: intro ? 1.32 + z * 0.032 + twist * 0.075 : (1.065 + z * 0.021) * size
        };
    }
    // 失去支撑的果实滚向碗底，避免爆开后全部留在边缘。
    let pitch = intro ? 58 : 48;
    if (scattered) pitch *= intro ? 0.63 : 0.88;
    const radius = layout.ry - (intro ? 38 : 33 + inset);
    let shift = scattered ? 2 : 6;
    if (!intro) shift = scattered ? 6 : 13;
    const skew = intro ? 0 : twist * 0.12;
    const dx = (u - v * skew) * pitch + shift * wobble + 3 * z;
    const dy = (v + u * skew) * pitch + shift * noise - 4.5 * z;
    const limit = Math.max(1, Math.hypot(dx, dy) / radius);
    return {
        tile,
        x: center + dx / limit,
        y: layout.cy + dy / limit,
        z: tile.landedLast ? 180 : (intro ? 30 : 21) * z + 4 * v,
        rx: noise * 0.17,
        ry: wobble * 0.19,
        shadow: 0,
        rz: noise * 0.65 + wobble * 0.32 + skew * 5 + (tile.twist || 0),
        scale: intro ? 1.39 + z * 0.027 : (1.09 + z * 0.021) * size
    };
}

export function positions(board, layout) {
    const poses = new Map();
    for (const tile of board.tiles) poses.set(tile.id, platePoint(tile, layout));
    groupedTray(board.tray).forEach((tile, i) => {
        poses.set(tile.id, { ...trayPoint(i), y: layout.trayY, tile });
    });
    return poses;
}
