export function gradient(ctx, top, bottom, start, end) {
    const color = ctx.createLinearGradient(0, top, 0, bottom);
    color.addColorStop(0, start);
    color.addColorStop(1, end);
    return color;
}

export function finish(ctx, fill, stroke, width = 1) {
    if (fill) {
        ctx.fillStyle = fill;
        ctx.fill();
    }
    if (stroke) {
        ctx.strokeStyle = stroke;
        ctx.lineWidth = width;
        ctx.stroke();
    }
}

export function oval(ctx, x, y, rx, ry, fill, stroke, width, rotation = 0) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rotation);
    ctx.scale(rx, ry);
    ctx.beginPath();
    ctx.arc(0, 0, 1, 0, Math.PI * 2);
    ctx.restore();
    finish(ctx, fill, stroke, width);
}

// 兼容未实现 roundRect 的小游戏 Canvas。
export function box(ctx, x, y, w, h, r, fill, stroke, width) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
    finish(ctx, fill, stroke, width);
}

export function line(ctx, points, color, width) {
    ctx.beginPath();
    ctx.moveTo(points[0], points[1]);
    for (let i = 2; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1]);
    finish(ctx, null, color, width);
}

export function label(ctx, value, x, y, size, color, weight = 700) {
    ctx.font = `${weight} ${size}px "Microsoft YaHei", "PingFang SC", sans-serif`;
    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(value), x, y);
}
