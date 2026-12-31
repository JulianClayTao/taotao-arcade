const loadTimeout = 15000;
const playbackTimeout = 180000;
const closeGrace = 5000;

function release(ad, onClose, onError) {
    if (!ad) return;
    const actions = [
        () => ad.offClose?.(onClose),
        () => ad.offError?.(onError),
        () => ad.destroy?.()
    ];
    for (const action of actions) {
        try {
            action();
        } catch (error) {
            console.warn('释放激励视频资源失败', error);
        }
    }
}

export function createRewarded(unit) {
    const adUnitId = typeof unit === 'string' ? unit.trim() : '';
    if (!adUnitId || typeof wx.createRewardedVideoAd !== 'function') return null;
    let disposed = false;
    let hidden = false;
    let active = null;

    async function present(ad, request) {
        try {
            await ad.show();
        } catch {
            // 只有一直留在前台的首次展示可以补载。已经切出过的请求不能自动再播。
            if (active !== request) return;
            if (request.phase !== 'opening') return request.finish('error');
            request.phase = 'loading';
            await ad.load();
            if (active !== request) return;
            request.phase = 'opening';
            await ad.show();
        }
    }

    // 回到前台与关闭回调可能先后到达。等待期间再次切出则取消这次检查。
    function visibility(nextHidden) {
        if (hidden === nextHidden) return;
        hidden = nextHidden;
        const request = active;
        if (!request) return;
        if (request.grace !== null) {
            clearTimeout(request.grace);
            request.grace = null;
        }
        if (hidden) {
            // 补载中尚未展示，切出时直接终止。展示本身也可能先触发切后台，再返回成功。
            if (request.phase === 'loading') request.finish('error');
            else request.waitForClose();
            return;
        }
        const grace = setTimeout(() => {
            if (request.grace === grace) request.finish('error');
        }, closeGrace);
        request.grace = grace;
    }

    async function show() {
        if (disposed || hidden || active) return 'error';
        return new Promise((resolve) => {
            let ad;
            const request = { finish, waitForClose, phase: 'opening', grace: null };
            let timeout = setTimeout(() => {
                if (request.phase !== 'waiting') onError();
            }, loadTimeout);

            function waitForClose() {
                if (active !== request || request.phase === 'waiting') return;
                request.phase = 'waiting';
                clearTimeout(timeout);
                // 没有切换前后台也可能丢失关闭事件。超时只恢复重试，不代替看完凭证。
                timeout = setTimeout(onError, playbackTimeout);
            }

            function finish(status) {
                if (active !== request) return;
                active = null;
                clearTimeout(timeout);
                if (request.grace !== null) clearTimeout(request.grace);
                release(ad, onClose, onError);
                resolve(status);
            }

            function onClose(result) {
                finish(result?.isEnded === true ? 'completed' : 'skipped');
            }

            function onError() {
                finish('error');
            }

            // 每次用户主动点击才创建独立实例，过期的关闭和加载回调不能结算下一次。
            active = request;
            try {
                ad = wx.createRewardedVideoAd({
                    adUnitId,
                    multiton: true,
                    disableFallbackSharePage: true
                });
                ad.onClose(onClose);
                ad.onError(onError);
                if (active !== request) return;
                present(ad, request).then(waitForClose, onError);
            } catch {
                onError();
            }
        });
    }

    function cancel() {
        if (!active) return false;
        active.finish('cancelled');
        return true;
    }

    function dispose() {
        disposed = true;
        active?.finish('error');
    }

    return { show, visibility, cancel, dispose };
}
