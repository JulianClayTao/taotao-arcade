// 保留已取消的回调供测试模拟迟到事件，按句柄核对每次结算是否释放全部定时器。
export function watchTimers(t) {
    const pending = new Set();
    t.mock.method(globalThis, 'setTimeout', (fire, delay) => {
        const timer = { fire, delay };
        pending.add(timer);
        return timer;
    });
    t.mock.method(globalThis, 'clearTimeout', (timer) => pending.delete(timer));
    return pending;
}
