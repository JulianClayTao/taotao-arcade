// 原生按钮浮在画布上层，单独维护显隐，避免遮住弹窗或随大厅动画反复创建。
export function createGameClub() {
    const api = wx;
    if (typeof api.createGameClubButton !== 'function') return null;
    let button;
    let placement;
    let requested = null;

    function dispose() {
        const previous = button;
        button = null;
        placement = null;
        try {
            previous?.destroy();
        } catch (error) {
            console.warn('释放游戏圈按钮失败', error);
        }
    }

    function update(style) {
        // 创建失败也记住本次布局，下次打开大厅再试，避免每帧反复调用失败的接口。
        if (style === requested) return;
        requested = style;
        try {
            if (!style) {
                button?.hide();
                return;
            }
            // 窗口重新测量或主题切换后，沿用旧坐标会覆盖相邻的分享按钮。
            if (style !== placement) {
                dispose();
                button = api.createGameClubButton({
                    type: 'text',
                    text: '游戏圈',
                    icon: 'light',
                    style: { ...style }
                });
                placement = style;
            }
            button.show();
        } catch (error) {
            dispose();
            console.warn('微信游戏圈入口暂不可用', error);
        }
    }

    return { update, dispose };
}
