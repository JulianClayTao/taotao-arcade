// 同一分包的资源共用一笔请求。加载超时后允许重试，迟到的回调不能改变新请求。
export function createPackages(groups, imagePaths = {}) {
    const owners = new Map();
    const ready = new Set();
    const pending = new Map();
    let disposed = false;
    for (const [name, files] of Object.entries(groups)) {
        for (const file of files) owners.set('assets/' + file, name);
    }

    function resolvePath(path) {
        if (imagePaths[path]) return imagePaths[path];
        const name = owners.get(path);
        return name ? name + path.slice('assets'.length) : path;
    }

    async function load(name) {
        const current = pending.get(name);
        if (current) return current.promise;
        const request = {};
        pending.set(name, request);
        request.promise = new Promise((resolve, reject) => {
            let settled = false;

            function finish(error) {
                if (settled) return;
                settled = true;
                clearTimeout(timer);
                if (error) {
                    reject(error);
                    return;
                }
                ready.add(name);
                resolve();
            }

            // 给主题图片本身的 10 秒超时留出解码时间。
            const timer = setTimeout(() => finish(new Error('分包载入超时 ' + name)), 8000);
            request.cancel = () => finish(new Error('已停止加载分包 ' + name));
            try {
                wx.loadSubpackage({
                    name,
                    success: () => finish(),
                    fail: (error) => finish(new Error(error?.errMsg || '分包载入失败 ' + name))
                });
            } catch (error) {
                finish(error || new Error('无法申请分包 ' + name));
            }
        });
        try {
            await request.promise;
        } finally {
            // 同一帧内即使宿主同步失败，也只发起一次请求。
            pending.delete(name);
        }
    }

    async function prepareAsset(path) {
        const name = owners.get(path);
        if (!disposed && name && !ready.has(name)) await load(name);
        if (disposed) throw new Error('游戏已退出');
        return resolvePath(path);
    }

    return {
        resolvePath,
        prepareAsset,
        prepareImage: prepareAsset,
        dispose() {
            disposed = true;
            for (const request of pending.values()) request.cancel();
        }
    };
}
