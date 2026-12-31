import { createImageLayer } from '../services/themeImages.js';

// 只留一张盘面，RGBA 像素最多占 8 MiB。小盘逐件绘制，省去大图合成。
const maxPixels = 2 * 1024 * 1024;
const minItems = 60;

// 只合成大盘。每帧的物件都是新生成的绘制记录，按实际遮挡顺序比较，
// 不读取包裹里的花色。点选仍然用本帧的记录和棋盘。
function samePile(items, previous) {
    if (items.length !== previous.length) return false;
    for (let i = 0; i < items.length; i++) {
        const p = items[i];
        const q = previous[i];
        if (p.x !== q.x || p.y !== q.y || p.size !== q.size || p.index !== q.index) return false;
        if (p.rx !== q.rx || p.ry !== q.ry || p.rz !== q.rz) return false;
        if (p.squash !== q.squash || p.roll !== q.roll || p.glow !== q.glow) return false;
    }
    return true;
}

// 直接按目标像素绘制，保留非整数安全区偏移。只截取盘面到卡槽这一段，
// 高光和阴影留在边界内。WebGL 物件层沿用原来的双倍分辨率。
function makeLayer(createCanvas, ctx, layout, webgl) {
    const { height, cy, trayY, scale, left, top } = layout;
    const widthRatio = ctx.canvas?.width / layout.widthPx;
    const heightRatio = ctx.canvas?.height / layout.heightPx;
    const native = !webgl && widthRatio > 0 && heightRatio > 0;
    const sx = native ? widthRatio * scale : 2;
    const sy = native ? heightRatio * scale : Math.round(height * 2) / height;
    const tx = native ? left * widthRatio : 0;
    const ty = native ? top * heightRatio : 0;
    // 实时 WebGL 层恰好是 390 逻辑像素宽。2D 直绘允许两侧超出盘沿。
    const pad = webgl ? 0 : 32;
    const x = Math.floor(tx - pad * sx);
    const y = Math.floor(ty + (cy - 240) * sy);
    const width = Math.ceil(tx + (390 + pad) * sx) - x;
    const rows = Math.ceil(ty + (trayY + 64) * sy) - y;
    if (width * rows > maxPixels) return null;
    const layer = createImageLayer(createCanvas, width, rows);
    if (!layer) return null;
    layer.ctx.setTransform(sx, 0, 0, sy, tx - x, ty - y);
    return {
        ...layer,
        x: (x - tx) / sx,
        y: (y - ty) / sy,
        width: width / sx,
        height: rows / sy
    };
}

export function createPileLayer(createCanvas, paint) {
    let layer;
    let view;
    let ready = false;
    let disabled = false;

    return {
        draw(ctx, items, previous, layout, webgl) {
            if (!layout || items.length < minItems) {
                ready = false;
                return false;
            }
            if (view !== layout) {
                view = layout;
                layer = null;
                ready = false;
                disabled = false;
            }
            if (disabled) return false;
            if (!samePile(items, previous)) {
                ready = false;
                return false;
            }

            try {
                if (!layer) layer = makeLayer(createCanvas, ctx, layout, webgl);
                if (!layer) {
                    disabled = true;
                    return false;
                }
                const { canvas, x, y, width, height } = layer;
                if (!ready) {
                    layer.ctx.clearRect(x - 1, y - 1, width + 2, height + 2);
                    paint(layer.ctx, items, layout.height);
                    ready = true;
                }
                ctx.drawImage(canvas, x, y, width, height);
                return true;
            } catch (error) {
                // 有些设备创建离屏画布成功，但不支持再次从离屏画布采样。
                disabled = true;
                layer = null;
                console.warn('无法合成静止物件，恢复实时绘制', error);
                return false;
            }
        },

        clear() {
            ready = false;
            view = null;
            layer = null;
        }
    };
}
