import { drawProduce } from './fruitBook.js';
import { kindCount } from '../config/levels.js';
import { themes } from '../config/themes.js';

const cell = 192;

// 最后一格固定放该主题的密封外壳。两种隐藏状态共用贴图、光照和点击轮廓。
function buildAtlas(createCanvas, { produce, cover, theme }) {
    const side = themes[theme].coverSize;
    const atlas = createCanvas(cell * 4, cell * 4);
    const ctx = atlas.getContext('2d');
    for (let index = kindCount; index >= 0; index--) {
        ctx.save();
        ctx.translate(((index % 4) + 0.5) * cell, (Math.floor(index / 4) + 0.5) * cell);
        ctx.shadowColor = '#401008b0';
        ctx.shadowBlur = 11;
        ctx.shadowOffsetX = 3;
        ctx.shadowOffsetY = 9;
        if (index === kindCount) ctx.drawImage(cover, -side / 2, -side / 2, side, side);
        else drawProduce(ctx, produce, index, 0, 0, 167);
        ctx.restore();
    }
    return atlas;
}

function drawFlat(ctx, atlas, items) {
    for (const p of items) {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rz + Math.sin(p.roll) * 0.26);
        ctx.scale(1 + p.squash * 0.65, 1 - p.squash);
        if (p.glow > 0) {
            ctx.shadowColor = '#ffcf08';
            ctx.shadowBlur = 8 + p.glow * 8;
        }
        ctx.drawImage(
            atlas,
            (p.index % 4) * cell,
            Math.floor(p.index / 4) * cell,
            cell,
            cell,
            -p.size / 2,
            -p.size / 2,
            p.size,
            p.size
        );
        ctx.restore();
    }
}

export function createProduce(createCanvas, art, createFruitMeshes) {
    let atlas;
    let opacity;
    let meshes;
    let previous = [];
    const mask = createCanvas(256, 256);
    const sample = mask.getContext('2d', { willReadFrequently: true });
    const cache = new Map();

    function setAtlas(next) {
        const { theme } = next;
        // 切换时一起换掉纹理、碰撞轮廓和点选缓存，复用同一个 WebGL 上下文。
        previous = [];
        if (!cache.has(theme)) {
            const sheet = buildAtlas(createCanvas, next);
            sample.clearRect(0, 0, mask.width, mask.height);
            sample.drawImage(sheet, 0, 0, cell * 4, cell * 4, 0, 0, mask.width, mask.height);
            const alpha = sample.getImageData?.(0, 0, mask.width, mask.height)?.data;
            cache.set(theme, { sheet, alpha });
        }
        const current = cache.get(theme);
        atlas = current.sheet;
        opacity = current.alpha;
        try {
            if (meshes) meshes.setAtlas(atlas, theme);
            else meshes = createFruitMeshes?.(createCanvas, atlas, theme);
        } catch (error) {
            meshes?.dispose();
            meshes = null;
            console.warn('立体物件初始化失败，启用轻量绘制', error);
        }
    }

    setAtlas(art);
    return {
        setAtlas,
        draw(ctx, items, height) {
            previous = items;
            if (meshes) meshes.draw(ctx, items, height);
            else drawFlat(ctx, atlas, items);
        },

        drawDragon(ctx, points, time, power, golden) {
            return meshes?.drawDragon?.(ctx, points, time, power, golden);
        },

        pick(board, x, y) {
            for (let i = previous.length - 1; i >= 0; i--) {
                const p = previous[i];
                const dx = (x - p.x) / p.size;
                const dy = (y - p.y) / p.size;
                if (Math.abs(dx) > 0.5 || Math.abs(dy) > 0.5) continue;
                if (!board.tiles.includes(p.tile)) continue;
                if (!opacity) {
                    if (dx * dx + dy * dy < 0.138) return p;
                    continue;
                }
                // 齿轮孔、锦鲤弯身等中心空隙仍可拿起。外缘按纹理放行，允许点选下层露出的部分。
                if (dx * dx + dy * dy < 0.0144) return p;
                const cos = Math.cos(p.rz),
                    sin = Math.sin(p.rz);
                const u = Math.floor((dx * cos + dy * sin + 0.5) * 64);
                const v = Math.floor((dy * cos - dx * sin + 0.5) * 64);
                if (u < 0 || u >= 64 || v < 0 || v >= 64) continue;
                const col = (p.index % 4) * 64 + u;
                const row = Math.floor(p.index / 4) * 64 + v;
                if (opacity[(row * 256 + col) * 4 + 3] > 155) return p;
            }
            return null;
        },

        dispose() {
            meshes?.dispose();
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
        // 包裹随堆叠角度稍微倾斜，问号保持易读，角度与内部物件种类无关。
        rz: hidden ? Math.sin(roll) * 0.6 + Math.sin(spin) * 0.43 : spin,
        rx: p.rx || 0,
        ry: p.ry || 0,
        size,
        squash: p.squash || 0,
        roll,
        glow: p.light || 0
    };
}
