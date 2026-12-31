import { themes } from '../config/themes.js';
import { game } from '../../../config/games.js';

export const ageBadgeKey = 'age' + game.ageRating;

// 部分设备有离屏接口，但无法分配指定尺寸的画布。只放弃这层缓存，仍使用原始贴图。
export function createImageLayer(createCanvas, width, height, options) {
    try {
        const canvas = createCanvas(width, height);
        const ctx = canvas?.getContext('2d', options);
        if (ctx) return { canvas, ctx };
    } catch (error) {
        console.warn('无法创建离屏画布，改用原图', error);
    }
    return null;
}

// 四套标题都是 768 × 240 的透明图，以中心定位，避免在顶栏和海报中拉伸。
export function drawLogo(ctx, logo, cx, cy, width) {
    if (logo) {
        const height = width * (240 / 768);
        ctx.drawImage(logo, cx - width / 2, cy - height / 2, width, height);
        return;
    }
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '900 ' + Math.floor(width / game.title.length) + 'px sans-serif';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#47230c';
    ctx.strokeText(game.title, cx, cy);
    ctx.fillStyle = '#ffea9e';
    ctx.fillText(game.title, cx, cy);
    ctx.restore();
}

export function filesFor(theme) {
    const { atlas, hall, table, coverAtlas } = themes[theme];
    const names = new Set([atlas, hall, table, coverAtlas, theme + 'Shelf', ageBadgeKey]);
    names.add(theme + 'Skills');
    if (theme !== 'lantern') names.add('brand');
    names.add(theme + 'Title');
    if (theme === 'jade') names.add('jadeSpirits');
    if (theme === 'lantern') {
        names.add('silkLamp');
        names.add('plumPanel');
    }
    return [...names].map((key) => key + '.webp');
}

// 当前主题单独就绪。大厅预取其它主题时共享相同图片，失败后切换主题可以重新请求。
export function createThemeImages(loadImage) {
    const images = {};
    const loading = new Map();
    const ready = new Set();
    let disposed = false;

    async function fetchImage(file) {
        const key = file.split('.')[0];
        if (images[key]) return images[key];
        if (loading.has(key)) return loading.get(key).promise;
        let timer;
        const expired = new Error('图片载入超时 ' + file);
        const timeout = new Promise((resolve, reject) => {
            timer = setTimeout(() => reject(expired), 10000);
        });
        // 兼容缺少 Promise.prototype.finally 的微信运行环境。
        try {
            const promise = Promise.race([loadImage('assets/' + file), timeout]);
            loading.set(key, { timer, promise });
            const image = await promise;
            if (!disposed) images[key] = image;
        } catch (cause) {
            // 真机上只展示包内素材名，完整错误保留给开发者工具。
            const error = new Error('主题图片载入失败 ' + key);
            const stage = cause === expired ? '图片超时' : '图片读取';
            error.detail = stage + ' · ' + (cause?.file || key);
            error.cause = cause;
            throw error;
        } finally {
            clearTimeout(timer);
            loading.delete(key);
        }
    }

    async function load(theme) {
        if (ready.has(theme) || disposed) return;
        await Promise.all(filesFor(theme).map(fetchImage));
        if (disposed) return;
        ready.add(theme);
    }

    function prefetch(theme) {
        // 微信分包首次点选才下载，避免只进大厅就拉取全部主题。
        if (loadImage.onDemand) return;
        for (const other of Object.keys(themes)) {
            if (other !== theme)
                load(other).catch(() => {
                    // 预取失败保留当前大厅。玩家切到对应主题时重新加载并显示错误。
                });
        }
    }

    return {
        images,
        ready,
        load,
        prefetch,
        dispose() {
            disposed = true;
            for (const { timer } of loading.values()) clearTimeout(timer);
            loading.clear();
        }
    };
}
