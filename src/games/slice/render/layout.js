export const center = 195;
export const tools = ['undo', 'hint', 'shuffle'];
export const toolX = (i) => center + (i - 1) * 92;

export function measure(view, spin = 0, fruit = false, level = 0, theme) {
    const w = view.width - view.left - view.right;
    const h = view.height - view.top - view.bottom;
    const scale = Math.min(w / 390, h / 670);
    const height = Math.min(888, h / scale);
    const layout = {
        theme: theme ?? 'orchard',
        spin,
        fruit,
        level,
        widthPx: view.width,
        heightPx: view.height,
        left: view.left + (w - 390 * scale) / 2,
        top: view.top + (h - height * scale) / 2,
        height,
        scale,
        cy: fruit ? (height - 135) * 0.5 : height * 0.421,
        ry: fruit
            ? Math.min(186, (height - 316) * 0.5)
            : Math.min(208, 182 + (height - 670) * 0.154),
        trayY: fruit ? height - 125 : height - 111 - (height - 693) * 0.15,
        toolY: fruit ? height - 52 : height - 35 - (height - 693) * 0.04
    };
    if (fruit && theme === 'lantern') {
        layout.lantern = true;
        layout.ry = Math.min(171, (height - 412) * 0.5);
        layout.cy = Math.min(height * 0.535, layout.trayY - 104 - layout.ry);
    }
    return layout;
}

export function trayPoint(i) {
    return { x: center + (i - 3) * 45, scale: 1.01, rz: 0, z: 10 };
}

// 高度沿斜向投影，给下层留下可见的玉边。轻微错位只取决于牌本身，重绘时不漂移。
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
    if (layout.fruit) {
        const intro = layout.level === 0;
        if (layout.lantern) {
            // 分层打乱方位，投影到椭圆灯盘。坍塌已有独立落点，不再二次加大偏移。
            const twist = Math.sin(id * 2.41 + layout.spin + z * 1.17);
            const reach = intro ? 2.36 : 3.29;
            const jitter = scattered ? 3 : 10;
            const radius = layout.ry - (intro ? 34 : 31);
            const px = ((u - twist * v * 0.086) * 150) / reach + jitter * wobble + z * 4;
            const py = ((v + twist * u * 0.086) * radius) / reach + jitter * noise - z * 4.4;
            const edge = Math.max(1, Math.hypot(px / 149, py / radius));
            return {
                tile,
                x: center + px / edge,
                y: layout.cy + py / edge,
                z: tile.landedLast ? 180 : 31 * z + v * 2 + noise * 3,
                rx: noise * 0.23,
                ry: wobble * 0.24,
                shadow: 0,
                rz: noise * 0.89 + wobble * 0.47 + twist * 0.28 + (tile.twist || 0),
                scale: (intro ? 1.32 : 1.14) + z * 0.032 + twist * 0.075
            };
        }
        // 失去支撑的果实滚向碗底，避免爆开后全部留在边缘。
        let pitch = intro ? 58 : 48;
        if (scattered) pitch *= intro ? 0.63 : 0.88;
        const radius = layout.ry - (intro ? 38 : 33);
        const shift = scattered ? 2 : 6;
        const dx = u * pitch + shift * wobble + 3 * z;
        const dy = v * pitch + shift * noise - 4.5 * z;
        const limit = Math.max(1, Math.hypot(dx, dy) / radius);
        return {
            tile,
            x: center + dx / limit,
            y: layout.cy + dy / limit,
            z: tile.landedLast ? 180 : 30 * z + 4 * v,
            rx: noise * 0.17,
            ry: wobble * 0.19,
            shadow: 0,
            rz: noise * 0.65 + wobble * 0.32 + (tile.twist || 0),
            scale: (intro ? 1.39 : 1.16) + z * 0.027
        };
    }
    const jitter = scattered ? 0 : 5.8;
    const px = u * 46 + jitter * wobble + z * 2.1;
    const py = v * layout.ry * 0.247 - z * (scattered ? 3.8 : 5.6) + noise * jitter + 6;
    const bound = Math.max(1, Math.hypot(px / 152, py / (layout.ry - 31)));
    return {
        tile,
        x: center + px / bound,
        y: layout.cy + py / bound,
        // 只改变最后落牌在重叠处的前后顺序，不改变支撑层高和投影坐标。
        z: tile.landedLast ? 180 : 30 * z + v * 4,
        rx: -0.16 + (scattered ? 0.25 : 0.19) * noise,
        shadow: scattered && z > 0 ? 3 : 0,
        ry: 0.234 * wobble,
        rz: noise * 0.83 + Math.cos(id * 5.26 + layout.spin) * 0.39 + (tile.twist || 0),
        scale: 1.082 + z * 0.012
    };
}

export function positions(board, layout) {
    const poses = new Map();
    for (const tile of board.tiles) poses.set(tile.id, platePoint(tile, layout));
    board.tray.forEach((tile, i) => poses.set(tile.id, { ...trayPoint(i), y: layout.trayY, tile }));
    return poses;
}

// 轻量版绘制和触摸共用斜转后的牌宽、侧边厚度和纵向缩放。
export function flatShape(p, ry = p.ry || 0) {
    const cosine = Math.cos(ry);
    const tilt = Math.cos(p.rx || 0);
    const width = 38 * Math.abs(cosine);
    const edge = 17 * Math.sin(ry);
    return {
        width,
        edge,
        full: width + Math.abs(edge),
        facing: cosine * tilt >= 0,
        heightScale: Math.max(0.15, Math.abs(tilt))
    };
}

export function tileAt(board, layout, x, y, poses) {
    let best = null;
    let front = -Infinity;
    for (const tile of board.tiles) {
        const p = poses ? poses.get(tile.id) : platePoint(tile, layout);
        if (!p || p.tile !== tile || p.z < front) continue;
        const dx = x - p.x;
        const dy = y - p.y;
        if (Math.abs(dx) > 36 * p.scale || Math.abs(dy) > 36 * p.scale) continue;
        const cos = Math.cos(p.rz);
        const sin = Math.sin(p.rz);
        const { full, heightScale } = flatShape(p);
        const u = Math.abs(dx * cos + dy * sin) / p.scale;
        const v = (dy * cos - dx * sin) / (p.scale * heightScale);
        // 玉边从 -22 到 26，圆角半径 6，描边向外延伸 0.6。透明角落仍能点到下层。
        const cornerX = Math.max(0, u - (full / 2 - 6));
        const cornerY = Math.max(0, Math.abs(v - 2) - 18);
        if (cornerX * cornerX + cornerY * cornerY > 6.6 ** 2) continue;
        // 同深度时最后绘制的牌在上面。
        front = p.z;
        best = tile;
    }
    return best;
}
