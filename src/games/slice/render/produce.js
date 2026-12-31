import { drawProduce } from './fruitBook.js';
import { createPileLayer } from './pileLayer.js';
import { createFruitMeshes } from './fruitMeshes.js';
import { kindCount } from '../config/levels.js';
import { themes } from '../config/themes.js';
import { createImageLayer } from '../services/themeImages.js';

const cell = 192;

// 缓存和直接绘制都用同一物件编号，密封时只绘制外壳。
function drawCell(ctx, art, index, size) {
    if (index === kindCount) {
        const side = (themes[art.theme].coverSize * size) / cell;
        ctx.drawImage(art.cover, -side / 2, -side / 2, side, side);
    } else drawProduce(ctx, art.produce, index, 0, 0, (167 * size) / cell);
}

function buildAtlas(createCanvas, art) {
    const layer = createImageLayer(createCanvas, cell * 4, cell * 4);
    if (!layer) return null;
    const { ctx, canvas } = layer;
    // 部分微信环境能创建离屏画布，但首次设置阴影或绘图才会失败。
    try {
        for (let index = kindCount; index >= 0; index--) {
            ctx.save();
            ctx.translate(((index % 4) + 0.5) * cell, (Math.floor(index / 4) + 0.5) * cell);
            ctx.shadowColor = '#401008b0';
            ctx.shadowBlur = 11;
            ctx.shadowOffsetX = 3;
            ctx.shadowOffsetY = 9;
            drawCell(ctx, art, index, cell);
            ctx.restore();
        }
        return canvas;
    } catch (error) {
        console.warn('无法绘制物件图集，改用原图', error);
        return null;
    }
}

function readMask(layer, sheet) {
    if (!sheet || !layer) return;
    const { ctx, canvas } = layer;
    const { width, height } = canvas;
    try {
        ctx.clearRect(0, 0, width, height);
        ctx.drawImage(sheet, 0, 0, cell * 4, cell * 4, 0, 0, width, height);
        return ctx.getImageData?.(0, 0, width, height)?.data;
    } catch (error) {
        console.warn('无法读取物件轮廓，改用近似点选区域', error);
    }
}

function drawSprite(ctx, atlas, art, p) {
    if (atlas && !atlas.direct) {
        try {
            ctx.drawImage(
                atlas.sheet,
                (p.index % 4) * cell,
                Math.floor(p.index / 4) * cell,
                cell,
                cell,
                -p.size / 2,
                -p.size / 2,
                p.size,
                p.size
            );
            return;
        } catch (error) {
            // 主画布可能拒绝已成功绘制的离屏图集。仅停用该主题的 2D 合成，保留轮廓和 GL 纹理。
            atlas.direct = true;
            console.warn('无法合成物件图集，改用原图', error);
        }
    }
    drawCell(ctx, art, p.index, p.size);
}

function drawFlat(ctx, atlas, art, items) {
    for (const p of items) {
        ctx.save();
        try {
            ctx.translate(p.x, p.y);
            ctx.rotate(p.rz + Math.sin(p.roll) * 0.26);
            ctx.scale(1 + p.squash * 0.65, 1 - p.squash);
            if (p.glow > 0) {
                ctx.shadowColor = '#ffcf08';
                ctx.shadowBlur = 8 + p.glow * 8;
            }
            drawSprite(ctx, atlas, art, p);
        } finally {
            ctx.restore();
        }
    }
}

export function createProduce(createCanvas, initial, createMeshes = createFruitMeshes) {
    let art;
    let atlas;
    let meshes;
    let previous = [];
    const mask = createImageLayer(createCanvas, 256, 256, { willReadFrequently: true });
    const cache = new Map();
    const pile = createPileLayer(createCanvas, paint);

    function fallback(error) {
        meshes?.dispose();
        meshes = null;
        pile.clear();
        console.warn('立体物件不可用，启用轻量绘制', error);
    }

    function paint(ctx, items, height) {
        if (meshes) {
            try {
                if (meshes.draw(ctx, items, height) !== false) return;
            } catch (error) {
                fallback(error);
            }
        }
        drawFlat(ctx, atlas, art, items);
    }

    function setAtlas(next) {
        pile.clear();
        const { theme } = next;
        art = next;
        // 切换时一起换掉纹理、碰撞轮廓和点选缓存，复用同一个 WebGL 上下文。
        previous = [];
        if (!cache.has(theme)) {
            const sheet = buildAtlas(createCanvas, next);
            cache.set(theme, { sheet, alpha: readMask(mask, sheet), direct: !sheet });
        }
        atlas = cache.get(theme);
        if (!atlas.sheet) {
            meshes?.dispose();
            meshes = null;
            return;
        }
        try {
            if (meshes) meshes.setAtlas(atlas.sheet, theme);
            else meshes = createMeshes?.(createCanvas, atlas.sheet, theme, pile.clear);
        } catch (error) {
            fallback(error);
        }
    }

    setAtlas(initial);
    return {
        setAtlas,
        draw(ctx, items, height, outgoing, layout) {
            // 转场中旧物件沿用缓存图集，不切换 WebGL 纹理，也不覆盖新场景的点选记录。
            if (outgoing) {
                drawFlat(ctx, cache.get(outgoing.theme), outgoing, items);
                return;
            }
            const last = previous;
            previous = items;
            if (!atlas.direct && pile.draw(ctx, items, last, layout, Boolean(meshes))) return;
            paint(ctx, items, height);
        },

        drawDragon(ctx, points, time, power, golden) {
            return meshes?.drawDragon?.(ctx, points, time, power, golden);
        },

        pick(board, x, y) {
            const opacity = atlas.alpha;
            for (let i = previous.length - 1; i >= 0; i--) {
                const p = previous[i];
                const dx = (x - p.x) / p.size;
                const dy = (y - p.y) / p.size;
                if (Math.abs(dx) > 0.5 || Math.abs(dy) > 0.5) continue;
                if (!board.tiles.includes(p.tile)) continue;
                const picnic = p.index === kindCount && art.theme === 'orchard';
                if (!opacity && !picnic) {
                    if (dx * dx + dy * dy < 0.138) return p;
                    continue;
                }
                // 齿轮孔、锦鲤弯身等中心空隙仍可拿起。外缘按纹理放行，允许点选下层露出的部分。
                if (dx * dx + dy * dy < 0.0144) return p;
                const cos = Math.cos(p.rz),
                    sin = Math.sin(p.rz);
                const localX = dx * cos + dy * sin;
                const localY = dy * cos - dx * sin;
                if (!opacity) {
                    // 野餐盒宽高约为 3:2。无法读像素时也让上下空隙露出的水果可以点到。
                    const half = themes.orchard.coverSize / (cell * 2);
                    if (Math.abs(localX) < half && Math.abs(localY) < half * 0.66) return p;
                    continue;
                }
                const u = Math.floor((localX + 0.5) * 64);
                const v = Math.floor((localY + 0.5) * 64);
                if (u < 0 || u >= 64 || v < 0 || v >= 64) continue;
                const col = (p.index % 4) * 64 + u;
                const row = Math.floor(p.index / 4) * 64 + v;
                if (opacity[(row * 256 + col) * 4 + 3] > 155) return p;
            }
            return null;
        },

        dispose() {
            meshes?.dispose();
            pile.clear();
            cache.clear();
            previous = [];
        }
    };
}

export function fruitItem(p, layout) {
    const cover = p.cover ?? p.tile.hidden;
    const hidden = cover && (p.flip ?? 0) < 0.5;
    const inSlot = p.z === 10 && (p.y === layout.trayY || p.pulse > 0);
    const size = (inSlot ? 56 : 62) * p.scale;
    const spin = p.rz || 0;
    const roll = p.roll || 0;
    return {
        tile: p.tile,
        index: hidden ? kindCount : p.tile.kind,
        x: p.x,
        y: p.y,
        z: p.z,
        // 包裹随堆叠角度轻微倾斜，角度与内部物件种类无关。
        rz: hidden ? Math.sin(roll) * 0.6 + Math.sin(spin) * 0.43 : spin,
        rx: p.rx || 0,
        ry: p.ry || 0,
        size,
        squash: p.squash || 0,
        roll,
        glow: p.light || 0
    };
}
