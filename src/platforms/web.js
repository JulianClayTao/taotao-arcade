function viewport() {
    const style = getComputedStyle(document.body);
    return {
        width: window.innerWidth,
        height: window.innerHeight,
        ratio: window.devicePixelRatio || 1,
        top: parseFloat(style.paddingTop),
        right: parseFloat(style.paddingRight),
        bottom: parseFloat(style.paddingBottom),
        left: parseFloat(style.paddingLeft)
    };
}

export function createHost() {
    const canvas = document.querySelector('canvas');

    return {
        canvas,
        viewport,
        createImage: () => new Image(),
        read: (key) => localStorage.getItem(key),
        write: (key, data) => localStorage.setItem(key, data),

        subscribe(events) {
            const controller = new AbortController();
            const options = { signal: controller.signal };

            canvas.addEventListener(
                'pointerdown',
                (event) => {
                    if (!event.isPrimary || event.button !== 0) return;
                    canvas.setPointerCapture(event.pointerId);
                    events.down(event.pointerId, event.clientX, event.clientY);
                },
                options
            );

            canvas.addEventListener(
                'pointerup',
                (event) => {
                    events.up(event.pointerId, event.clientX, event.clientY);
                },
                options
            );

            const cancel = (event) => events.cancel(event.pointerId);
            canvas.addEventListener('pointercancel', cancel, options);
            canvas.addEventListener('lostpointercapture', cancel, options);
            window.addEventListener('blur', () => events.cancel(), options);

            canvas.addEventListener(
                'pointermove',
                (event) => {
                    events.move(event.pointerId, event.clientX, event.clientY);
                    if (event.pointerType !== 'mouse') return;
                    canvas.style.cursor = events.hit(event.clientX, event.clientY)
                        ? 'pointer'
                        : 'default';
                },
                options
            );

            window.addEventListener(
                'keydown',
                (event) => {
                    if (event.metaKey || event.ctrlKey || event.altKey) return;
                    if (events.key(event.key)) event.preventDefault();
                },
                options
            );

            window.addEventListener('resize', events.resize, options);
            document.addEventListener(
                'visibilitychange',
                () => {
                    if (document.hidden) events.hide();
                    else events.show();
                },
                options
            );

            return () => controller.abort();
        }
    };
}
