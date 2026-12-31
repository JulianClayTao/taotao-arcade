import { themes } from '../config/themes.js';

function filesFor(theme, modern) {
    if (!modern) return ['clouds.jpg', 'jade.jpg'];
    const { atlas, hall, table, coverAtlas } = themes[theme];
    const names = new Set([atlas, hall, table, coverAtlas]);
    if (theme !== 'lantern') names.add('brand');
    if (theme !== 'orchard') names.add(theme + 'Title');
    if (theme === 'jade') names.add('jadeSpirits');
    if (theme === 'lantern') {
        names.add('silkLamp');
        names.add('plumPanel');
    }
    return [...names].map((key) => key + '.webp');
}

// 当前主题单独就绪。大厅预取其它主题时共享相同图片，失败后切换主题可以重新请求。
export function createThemeImages(loadImage, createCanvas, modern) {
    const images = {};
    const loading = new Map();
    const ready = new Set();
    let disposed = false;

    function fetchImage(file) {
        const key = file.split('.')[0];
        if (images[key]) return images[key];
        if (loading.has(key)) return loading.get(key).promise;
        let timer;
        const timeout = new Promise((resolve, reject) => {
            timer = setTimeout(() => reject(new Error('图片载入超时 ' + file)), 10000);
        });
        const promise = Promise.race([loadImage('assets/' + file), timeout])
            .then((image) => {
                if (!disposed) images[key] = image;
            })
            .finally(() => {
                clearTimeout(timer);
                loading.delete(key);
            });
        loading.set(key, { timer, promise });
        return promise;
    }

    async function load(theme) {
        if (ready.has(theme) || disposed) return;
        await Promise.all(filesFor(theme, modern).map(fetchImage));
        if (disposed) return;
        if (modern && theme === 'orchard' && !images.orchardTitle) {
            const logo = createCanvas(480, 264);
            logo.getContext('2d').drawImage(images.brand, 36, 30, 1168, 700, 0, 0, 480, 264);
            images.orchardTitle = logo;
        }
        ready.add(theme);
    }

    function prefetch(theme) {
        if (!modern) return;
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
