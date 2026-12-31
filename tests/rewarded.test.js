import test from 'node:test';
import assert from 'node:assert/strict';

import { createHost } from '../src/platforms/wechat.js';

function simulate(t) {
    const ad = {
        show: t.mock.fn(async () => {}),
        load: t.mock.fn(async () => {}),
        onClose: t.mock.fn(),
        onError: t.mock.fn(),
        offClose: t.mock.fn(),
        offError: t.mock.fn(),
        destroy: t.mock.fn()
    };
    const create = t.mock.fn(() => ad);
    globalThis.wx = { createCanvas: () => ({}), createRewardedVideoAd: create };
    const host = createHost(' test-unit ');
    const { rewarded } = host;
    t.after(() => {
        rewarded.dispose();
        delete globalThis.wx;
    });
    return { host, rewarded, create, ad };
}

// 保留已取消的回调供测试模拟迟到事件，按句柄核对每次结算是否释放全部定时器。
function watchTimers(t) {
    const pending = new Set();
    t.mock.method(globalThis, 'setTimeout', (fire, delay) => {
        const timer = { fire, delay };
        pending.add(timer);
        return timer;
    });
    t.mock.method(globalThis, 'clearTimeout', (timer) => pending.delete(timer));
    return pending;
}

test('微信未配广告位或不支持激励视频时不提供广告，启动游戏不请求广告', (t) => {
    const { create, rewarded } = simulate(t);
    assert.ok(rewarded);
    assert.equal(createHost().rewarded, null);
    assert.equal(createHost('   ').rewarded, null);
    delete wx.createRewardedVideoAd;
    assert.equal(createHost('test-unit').rewarded, null);
    assert.equal(create.mock.callCount(), 0);
});

test('微信激励视频展示成功仍需等待关闭，只有明确完整观看才可领奖', async (t) => {
    const { rewarded, create, ad } = simulate(t);
    const first = rewarded.show();
    assert.equal(await rewarded.show(), 'error');
    assert.equal(create.mock.callCount(), 1);
    assert.deepEqual(create.mock.calls[0].arguments[0], {
        adUnitId: 'test-unit',
        multiton: true,
        disableFallbackSharePage: true
    });
    assert.equal(ad.show.mock.callCount(), 1);
    assert.equal(ad.load.mock.callCount(), 0);

    const close = ad.onClose.mock.calls[0].arguments[0];
    const fail = ad.onError.mock.calls[0].arguments[0];
    close({ isEnded: true });
    close({ isEnded: false });
    fail();
    assert.equal(await first, 'completed');
    assert.deepEqual(ad.offClose.mock.calls[0].arguments, [close]);
    assert.deepEqual(ad.offError.mock.calls[0].arguments, [fail]);
    assert.equal(ad.destroy.mock.callCount(), 1);

    for (const result of [{ isEnded: false }, { isEnded: 1 }, {}, undefined]) {
        const next = rewarded.show();
        close({ isEnded: true });
        fail();
        ad.onClose.mock.calls.at(-1).arguments[0](result);
        assert.equal(await next, 'skipped');
    }
    assert.equal(ad.destroy.mock.callCount(), 5);
});

test('微信首次展示失败可补载一次，补载或重试失败不发奖励', async (t) => {
    const { rewarded, ad } = simulate(t);
    const reject = async () => {
        throw new Error('广告不可用');
    };
    ad.show.mock.mockImplementationOnce(reject);
    const first = rewarded.show();
    await new Promise((resolve) => setImmediate(resolve));
    assert.equal(ad.load.mock.callCount(), 1);
    assert.equal(ad.show.mock.callCount(), 2);
    ad.onClose.mock.calls[0].arguments[0]({ isEnded: true });
    assert.equal(await first, 'completed');

    ad.show.mock.mockImplementation(reject);
    ad.load.mock.mockImplementationOnce(reject);
    assert.equal(await rewarded.show(), 'error');
    assert.equal(await rewarded.show(), 'error');
    assert.equal(ad.load.mock.callCount(), 3);
    assert.equal(ad.show.mock.callCount(), 5);
    assert.equal(ad.destroy.mock.callCount(), 3);
});

test('微信创建异常和错误回调均可退出，过期关闭事件不能给后续广告发奖', async (t) => {
    const { rewarded, create, ad } = simulate(t);
    create.mock.mockImplementationOnce(() => {
        throw new Error('广告位不可用');
    });
    assert.equal(await rewarded.show(), 'error');
    const first = rewarded.show();
    const close = ad.onClose.mock.calls[0].arguments[0];
    ad.onError.mock.calls[0].arguments[0]();
    assert.equal(await first, 'error');
    const next = rewarded.show();
    close({ isEnded: true });
    ad.onClose.mock.calls[1].arguments[0]({ isEnded: false });
    assert.equal(await next, 'skipped');
    assert.equal(ad.destroy.mock.callCount(), 2);
});

test('微信激励视频补载中销毁，迟到的加载与关闭不会再展示或发奖', async (t) => {
    const { rewarded, create, ad } = simulate(t);
    let loaded;
    const loading = new Promise((resolve) => {
        loaded = resolve;
    });
    ad.show.mock.mockImplementationOnce(() => Promise.reject(new Error('尚未就绪')));
    ad.load.mock.mockImplementationOnce(() => loading);
    const pending = rewarded.show();
    await new Promise((resolve) => setImmediate(resolve));
    rewarded.dispose();
    rewarded.dispose();
    assert.equal(await pending, 'error');
    loaded();
    ad.onClose.mock.calls[0].arguments[0]({ isEnded: true });
    assert.equal(await rewarded.show(), 'error');
    assert.equal(create.mock.callCount(), 1);
    assert.equal(ad.show.mock.callCount(), 1);
    assert.equal(ad.destroy.mock.callCount(), 1);
});

test('微信激励视频加载超时后可重试，正常播放期间不受加载超时限制', async (t) => {
    const { rewarded, ad } = simulate(t);
    const timers = watchTimers(t);
    ad.show.mock.mockImplementationOnce(() => new Promise(() => {}));
    const pending = rewarded.show();
    const [load] = timers;
    assert.equal(load.delay, 15000);
    load.fire();
    assert.equal(await pending, 'error');
    assert.equal(ad.destroy.mock.callCount(), 1);
    assert.equal(timers.size, 0);

    const next = rewarded.show();
    await new Promise((resolve) => setImmediate(resolve));
    assert.deepEqual(
        [...timers].map((timer) => timer.delay),
        [180000]
    );
    ad.onClose.mock.calls[1].arguments[0]({ isEnded: true });
    assert.equal(await next, 'completed');
    assert.equal(timers.size, 0);
});

test('微信激励视频先回前台后关闭仍可领奖，切出、切回与解绑不重复注册', async (t) => {
    const { host, rewarded, ad } = simulate(t);
    const timers = watchTimers(t);
    const handlers = new Map();
    for (const event of [
        'TouchStart',
        'TouchMove',
        'TouchEnd',
        'TouchCancel',
        'WindowResize',
        'Hide',
        'Show'
    ]) {
        wx['on' + event] = (fn) => handlers.set(event, fn);
        wx['off' + event] = (fn) => {
            assert.equal(handlers.get(event), fn);
            handlers.delete(event);
        };
    }
    const events = { hide: t.mock.fn(), show: t.mock.fn() };
    const unsubscribe = host.subscribe(events);
    const pending = rewarded.show();
    const [load] = timers;
    handlers.get('Hide')();
    await new Promise((resolve) => setImmediate(resolve));
    load.fire();
    handlers.get('Show')();
    handlers.get('Show')();
    assert.deepEqual(
        [...timers].map((timer) => timer.delay),
        [180000, 5000]
    );
    const prior = [...timers].at(-1);
    handlers.get('Hide')();
    assert.equal(timers.size, 1);
    handlers.get('Show')();
    prior.fire();
    assert.equal(timers.size, 2);
    assert.equal(events.show.mock.callCount(), 3);
    assert.equal(events.hide.mock.callCount(), 2);
    ad.onClose.mock.calls[0].arguments[0]({ isEnded: true });
    assert.equal(await pending, 'completed');
    assert.equal(timers.size, 0);
    unsubscribe();
    assert.equal(handlers.size, 0);
});

test('激励视频回前台丢失关闭事件时退出重试，迟到的成功或超时事件不能结算新广告', async (t) => {
    const { rewarded, ad } = simulate(t);
    const timers = watchTimers(t);
    const first = rewarded.show();
    await new Promise((resolve) => setImmediate(resolve));
    rewarded.visibility(true);
    rewarded.visibility(false);
    const [watchdog, grace] = timers;
    grace.fire();
    assert.equal(await first, 'error');
    assert.equal(ad.destroy.mock.callCount(), 1);
    assert.equal(timers.size, 0);

    const next = rewarded.show();
    watchdog.fire();
    ad.onClose.mock.calls[0].arguments[0]({ isEnded: true });
    ad.onClose.mock.calls[1].arguments[0]({ isEnded: false });
    assert.equal(await next, 'skipped');
    assert.equal(ad.destroy.mock.callCount(), 2);
    assert.equal(timers.size, 0);
});

test('微信没有切换前后台且缺少关闭回调时有最终兜底，销毁后不再保留等待', async (t) => {
    const { rewarded, ad } = simulate(t);
    const timers = watchTimers(t);
    const first = rewarded.show();
    await new Promise((resolve) => setImmediate(resolve));
    rewarded.visibility(false);
    assert.equal(timers.size, 1);
    const [watchdog] = timers;
    watchdog.fire();
    assert.equal(await first, 'error');
    assert.equal(timers.size, 0);

    const next = rewarded.show();
    await new Promise((resolve) => setImmediate(resolve));
    rewarded.visibility(true);
    rewarded.visibility(false);
    assert.equal(timers.size, 2);
    rewarded.dispose();
    assert.equal(await next, 'error');
    assert.equal(timers.size, 0);
    assert.equal(ad.destroy.mock.callCount(), 2);
    ad.onClose.mock.calls[1].arguments[0]({ isEnded: true });
    assert.equal(await rewarded.show(), 'error');
});

test('先切出再回前台，展示结果迟到也从回前台起等五秒，期间仍可正常领奖', async (t) => {
    const { rewarded, ad } = simulate(t);
    const timers = watchTimers(t);
    for (const completed of [false, true]) {
        let shown;
        const pending = new Promise((resolve) => {
            shown = resolve;
        });
        ad.show.mock.mockImplementationOnce(() => pending);
        const result = rewarded.show();
        const [load] = timers;
        rewarded.visibility(true);
        load.fire();
        rewarded.visibility(false);
        const [watchdog, grace] = timers;
        assert.equal(watchdog.delay, 180000);
        assert.equal(grace.delay, 5000);
        if (completed) {
            ad.onClose.mock.calls.at(-1).arguments[0]({ isEnded: true });
            assert.equal(await result, 'completed');
        }
        shown();
        await new Promise((resolve) => setImmediate(resolve));
        if (!completed) {
            assert.deepEqual([...timers], [watchdog, grace]);
            grace.fire();
            assert.equal(await result, 'error');
        }
        assert.equal(timers.size, 0);
    }
    assert.equal(ad.destroy.mock.callCount(), 2);
});

test('切后台后不再补播，补载中切走即便返回后加载成功也须重新点击', async (t) => {
    const { rewarded, create, ad } = simulate(t);
    const timers = watchTimers(t);
    rewarded.visibility(true);
    assert.equal(await rewarded.show(), 'error');
    assert.equal(create.mock.callCount(), 0);
    rewarded.visibility(false);
    ad.show.mock.mockImplementation(async () => {
        throw new Error('尚未就绪');
    });
    const first = rewarded.show();
    rewarded.visibility(true);
    rewarded.visibility(false);
    assert.equal(await first, 'error');
    assert.equal(ad.load.mock.callCount(), 0);

    let loaded;
    const loading = new Promise((resolve) => {
        loaded = resolve;
    });
    ad.load.mock.mockImplementationOnce(() => loading);
    const second = rewarded.show();
    await new Promise((resolve) => setImmediate(resolve));
    assert.equal(ad.load.mock.callCount(), 1);
    rewarded.visibility(true);
    rewarded.visibility(false);
    loaded();
    assert.equal(await second, 'error');
    assert.equal(ad.show.mock.callCount(), 2);
    assert.equal(ad.destroy.mock.callCount(), 2);
    assert.equal(timers.size, 0);
});

test('取消打开或等待关闭的广告立即释放，旧回调不能影响后续复活', async (t) => {
    const { rewarded, ad } = simulate(t);
    const timers = watchTimers(t);
    let rejectShow;
    const opening = new Promise((resolve, reject) => {
        rejectShow = reject;
    });
    ad.show.mock.mockImplementationOnce(() => opening);
    const first = rewarded.show();
    const [load] = timers;
    const close = ad.onClose.mock.calls[0].arguments[0];
    const fail = ad.onError.mock.calls[0].arguments[0];
    assert.equal(rewarded.cancel(), true);
    assert.equal(rewarded.cancel(), false);
    assert.equal(await first, 'cancelled');
    assert.deepEqual(ad.offClose.mock.calls[0].arguments, [close]);
    assert.deepEqual(ad.offError.mock.calls[0].arguments, [fail]);
    assert.equal(ad.destroy.mock.callCount(), 1);
    assert.equal(timers.size, 0);

    const second = rewarded.show();
    rejectShow(new Error('上次打开失败'));
    close({ isEnded: true });
    fail();
    load.fire();
    await new Promise((resolve) => setImmediate(resolve));
    assert.equal(ad.load.mock.callCount(), 0);
    rewarded.visibility(true);
    rewarded.visibility(false);
    const saved = [...timers];
    assert.equal(saved.length, 2);
    assert.equal(rewarded.cancel(), true);
    assert.equal(await second, 'cancelled');
    assert.equal(timers.size, 0);

    const third = rewarded.show();
    for (const timer of saved) timer.fire();
    ad.onClose.mock.calls[1].arguments[0]({ isEnded: false });
    ad.onClose.mock.calls[2].arguments[0]({ isEnded: true });
    assert.equal(rewarded.cancel(), false);
    assert.equal(await third, 'completed');
    assert.equal(ad.destroy.mock.callCount(), 3);
    assert.equal(timers.size, 0);
});
