// 经后台审核的转发图需要同时配置图片编号和地址。未配置时使用包内本地图片。
function message(card, covers) {
    const { theme, title, imageUrl } = card;
    const query = 'kkTheme=' + encodeURIComponent(theme);
    const cover = covers?.[theme];
    if (cover?.id && cover.url) {
        return { title, query, imageUrl: cover.url, imageUrlId: cover.id };
    }
    return { title, query, imageUrl };
}

function reportFailure(error) {
    console.warn('微信分享暂不可用', error);
}

function open(api, payload) {
    try {
        // 微信不提供可靠的送达回执。取消、返回、超时都不计战绩或发放奖励。
        api.shareAppMessage({ ...payload, toCurrentGroup: false });
    } catch (error) {
        reportFailure(error);
        try {
            api.showToast?.({
                title: '暂时无法分享，请稍后再试',
                icon: 'none',
                fail: reportFailure
            });
        } catch (toastError) {
            reportFailure(toastError);
        }
    }
}

export function createSharing(covers) {
    const api = wx;
    let launchTheme;
    try {
        launchTheme = api.getLaunchOptionsSync?.()?.query?.kkTheme;
    } catch (error) {
        reportFailure(error);
    }

    return {
        launchTheme,
        open:
            typeof api.shareAppMessage === 'function'
                ? (card) => open(api, message(card, covers))
                : null,
        subscribe(getCard) {
            const friend = () => ({ ...message(getCard(), covers), toCurrentGroup: false });
            const timeline = () => {
                const card = message(getCard(), covers);
                // 从个人战绩等弹窗打开菜单时，也只展示主题图，避免默认截图带出本机记录。
                return { ...card, imagePreviewUrl: card.imageUrl };
            };
            const menus = [];
            const stops = [];
            function listen(name, key, handler) {
                const on = 'onShare' + key;
                const off = 'offShare' + key;
                if (typeof api[on] !== 'function' || typeof api[off] !== 'function') return;
                try {
                    api[on](handler);
                    menus.push(name);
                    stops.push(() => api[off](handler));
                } catch (error) {
                    reportFailure(error);
                }
            }

            // 部分客户端能注册朋友圈监听，却拒绝同时显示两项菜单。保留好友入口。
            function display(names) {
                function fail(error) {
                    if (!stops.length) return;
                    if (names.length > 1) display(['shareAppMessage']);
                    else reportFailure(error);
                }

                try {
                    api.showShareMenu?.({ menus: names, withShareTicket: false, fail });
                } catch (error) {
                    fail(error);
                }
            }

            listen('shareAppMessage', 'AppMessage', friend);
            if (menus.length) {
                listen('shareTimeline', 'Timeline', timeline);
                display(menus);
            }
            return () => {
                for (const stop of stops.splice(0)) {
                    try {
                        stop();
                    } catch (error) {
                        reportFailure(error);
                    }
                }
            };
        }
    };
}
