// 同一张透明图集的前五格为微缩展台，后四格给工具栏。每格都有独立留白。
export function miniature(ctx, image, i, x, y, size) {
    const cell = 192;
    ctx.drawImage(
        image,
        (i % 3) * cell,
        Math.floor(i / 3) * cell,
        cell,
        cell,
        x - size / 2,
        y - size / 2,
        size,
        size
    );
}
