const tau = Math.PI * 2;
const jade = 0x007467;
const mint = 0x58f6cf;
const deep = 0x003741;
const gold = 0xe9931a;
const brass = 0xab5517;
const ivory = 0xffeb99;
const white = 0xfffee6;

function bridge(index, row, next, sides) {
    for (let i = 0; i < sides; i++) {
        const a = row + i;
        const b = next + i;
        index.push(a, a + 1, b, b, a + 1, b + 1);
    }
}

// 沿每一段曲线取 Catmull-Rom 中点，只在造型初始化时平滑弯折。
function roundPath(path) {
    const result = [path[0]];
    for (let i = 1; i < path.length; i++) {
        const a = path[Math.max(0, i - 2)];
        const b = path[i - 1];
        const c = path[i];
        const d = path[Math.min(i + 1, path.length - 1)];
        const mid = [];
        for (let j = 0; j < 3; j++) {
            mid.push((9 * (b[j] + c[j]) - a[j] - d[j]) / 16);
        }
        mid.push((b[3] + c[3]) * 0.5, undefined, ((b[5] ?? 1) + (c[5] ?? 1)) * 0.5);
        result.push(mid, c);
    }
    return result;
}

function normalized(x, y, z) {
    const length = Math.hypot(x, y, z) || 1;
    return { x: x / length, y: y / length, z: z / length };
}

function cross(a, b) {
    return normalized(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x);
}

function linear(value) {
    const channel = (value & 255) / 255;
    if (channel <= 0.04045) return channel / 12.92;
    return ((channel + 0.055) / 1.055) ** 2.4;
}

// 累加相邻三角形的面积法线，保留原来玉雕接缝的光泽。
function normals(coords, indices) {
    const result = new Float32Array(coords.length);
    for (let i = 0; i < indices.length; i += 3) {
        const a = indices[i] * 3;
        const b = indices[i + 1] * 3;
        const c = indices[i + 2] * 3;
        const x = coords[c] - coords[b];
        const y = coords[c + 1] - coords[b + 1];
        const z = coords[c + 2] - coords[b + 2];
        const u = coords[a] - coords[b];
        const v = coords[a + 1] - coords[b + 1];
        const w = coords[a + 2] - coords[b + 2];
        for (let j = i; j < i + 3; j++) {
            const k = indices[j] * 3;
            result[k] += y * w - z * v;
            result[k + 1] += z * u - x * w;
            result[k + 2] += x * v - y * u;
        }
    }
    for (let i = 0; i < result.length; i += 3) {
        const length = Math.hypot(result[i], result[i + 1], result[i + 2]) || 1;
        result[i] /= length;
        result[i + 1] /= length;
        result[i + 2] /= length;
    }
    return result;
}

// 把角、眉骨、爪、鬃毛等按部位合并，每个可动部位只有一次绘制。
function sculpture() {
    const coords = [];
    const colors = [];
    const index = [];
    let red, green, blue;

    function tint(color) {
        red = linear(color >> 16);
        green = linear(color >> 8);
        blue = linear(color);
    }

    function vertex(x, y, z) {
        coords.push(x, y, z);
        colors.push(red, green, blue);
    }

    // 从前一截面平移法线，防止胡须或鹿角拐弯时截面突然翻转。
    function sweep(color, controls, sides = 7, rounded = true) {
        let up;
        const path = rounded ? roundPath(controls) : controls;
        tint(color);
        for (let i = 0; i < path.length; i++) {
            const [x, y, z, r, ink, flat = 1] = path[i];
            if (ink !== undefined) tint(ink);
            const a = path[Math.max(0, i - 1)];
            const b = path[Math.min(path.length - 1, i + 1)];
            const tangent = normalized(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
            if (i === 0) {
                up = Math.abs(tangent.z) > 0.9 ? { x: 0, y: 1, z: 0 } : { x: 0, y: 0, z: 1 };
            }
            const side = cross(up, tangent);
            up = cross(tangent, side);
            const row = coords.length / 3;
            if (i) bridge(index, row - sides - 1, row, sides);
            for (let j = 0; j <= sides; j++) {
                const t = (j * tau) / sides;
                const u = r * Math.cos(t);
                const v = r * flat * Math.sin(t);
                vertex(
                    x + side.x * u + up.x * v,
                    y + side.y * u + up.y * v,
                    z + side.z * u + up.z * v
                );
            }
        }
    }

    function oval(color, x, y, z, rx, ry, rz, angle = 0) {
        tint(color);
        const cos = Math.cos(angle);
        const sin = Math.sin(angle);
        const sides = 12;
        for (let i = 0; i <= 7; i++) {
            const lat = ((i - 3.5) * Math.PI) / 7;
            const v = Math.sin(lat) * ry;
            const row = coords.length / 3;
            if (i) bridge(index, row - sides - 1, row, sides);
            for (let j = 0; j <= sides; j++) {
                const t = (j * tau) / sides;
                const u = rx * Math.cos(lat) * Math.sin(t);
                const w = rz * Math.cos(lat) * Math.cos(t);
                vertex(x + u * cos - v * sin, y + u * sin + v * cos, z + w);
            }
        }
    }

    function mesh() {
        const positions = new Float32Array(coords);
        return {
            positions,
            normals: normals(positions, index),
            colors: new Float32Array(colors),
            indices: new Uint16Array(index)
        };
    }

    return { oval, sweep, mesh, vertexCount: () => coords.length / 3 };
}

// 龙首局部坐标中，鼻尖朝 -Y，背脊朝 +Z。
export function sculptHead() {
    const { sweep, oval, mesh } = sculpture();
    oval(deep, 0, 1, -1, 19, 20, 15);
    oval(jade, 0, 0, 3, 17, 18, 14);
    oval(0x24ae90, 0, -17, 4, 10.5, 17, 8);
    oval(gold, 0, -29, 2, 12, 9, 7);
    oval(jade, 0, -30, 5, 11.5, 7, 7);
    oval(mint, 0, -20, 10, 4, 9, 3);
    // 额心镶嵌的水滴形宝石。
    sweep(gold, [
        [0, -12, 15, 0],
        [0, -1, 17, 6],
        [0, 12, 14, 0]
    ]);
    sweep(mint, [
        [0, -9, 17, 0],
        [0, -1, 20, 3.8],
        [0, 9, 17, 0]
    ]);
    for (const d of [-1, 1]) {
        const x = 13 * d;
        oval(0x011528, x, -9, 11, 8.6, 5.2, 4.8, d * 0.52);
        oval(0xff7800, x, -10, 13, 6.4, 3.7, 4.4, d * 0.52);
        oval(0xffeb6b, x, -10.5, 15.8, 4.8, 2.5, 2.7, d * 0.52);
        oval(0x062432, x, -11, 18, 0.9, 2.7, 1);
        sweep(brass, [
            [d * 4, -14, 14, 0],
            [d * 8, -8, 17, 2.7, ivory],
            [d * 16, -4, 14, 4.1, gold],
            [d * 23, 1, 14, 2.4],
            [d * 31, 12, 17, 0, ivory]
        ]);
        oval(gold, d * 6, -32, 10, 4.3, 3.4, 2.6, d * 0.6);
        oval(deep, d * 6, -33, 11, 2.8, 2.3, 2.5, d * 0.6);
        // 面颊金边和两排獠牙。
        sweep(gold, [
            [d * 7, -34, 0, 2],
            [d * 12, -22, 0, 2.5],
            [d * 19, -9, 3, 3, ivory],
            [d * 26, -5, 5, 0, gold]
        ]);
        for (let i = 0; i < 2; i++) {
            const y = -31 + i * 8;
            sweep(ivory, [
                [d * 9, y, 1, 3],
                [d * 10, y - 3, -5, 2, white],
                [d * 9, y - 4, -12 + i * 5, 0]
            ]);
        }
        // 分叉鹿角由暗金过渡到亮金。
        sweep(
            brass,
            [
                [d * 10, 4, 8, 5.7],
                [d * 15, 14, 15, 4.6, gold],
                [d * 23, 23, 23, 3.5],
                [d * 31, 36, 24, 2, ivory],
                [d * 30, 46, 30, 0, white]
            ],
            10
        );
        sweep(gold, [
            [d * 17, 15, 15, 3.1],
            [d * 27, 17, 20, 2.6],
            [d * 37, 26, 22, 0, ivory]
        ]);
        sweep(gold, [
            [d * 24, 24, 22, 3],
            [d * 21, 32, 27, 1.9],
            [d * 22, 41, 29, 0, white]
        ]);
        // 层叠的耳鳍和鬃毛。
        for (let i = 0; i < 5; i++) {
            const y = i * 6 - 11;
            const z = 2 + i;
            const outer = 37 - i * 3;
            sweep(deep, [
                [d * 12, y, z, 5],
                [d * 22, y + 5, z, 6.1, jade, 0.65],
                [d * outer, y + 17, z, 3.3, i % 2 ? mint : gold, 0.46],
                [d * (outer - 4), y + 26, z + 3, 1.9],
                [d * (outer + 2), y + 36, z + 6, 0, ivory]
            ]);
        }
        sweep(deep, [
            [d * 6, -18, 9, 2],
            [d * 11, -18, 10, 1.3, brass],
            [d * 19, -14, 11, 1.4, ivory],
            [d * 27, -7, 13, 0, gold]
        ]);
    }
    return mesh();
}

export function sculptJaw() {
    const { oval, sweep, mesh } = sculpture();
    oval(gold, 0, -13, 0, 10.7, 16, 4.3);
    oval(0x610a22, 0, -14, 2, 9.5, 14, 3);
    oval(0xf74331, 0, -16, 4, 6, 10, 2);
    for (const d of [-1, 1]) {
        sweep(white, [
            [d * 7, -24, 0, 2.4],
            [d * 8, -26, 9, 0]
        ]);
        sweep(ivory, [
            [d * 4, -22, -3, 4],
            [d * 7, -18, -11, 2.8, gold],
            [d * 10, -11, -21, 0]
        ]);
    }
    return mesh();
}

export function sculptWhisker() {
    const { sweep, mesh } = sculpture();
    sweep(gold, [
        [0, 0, 0, 2.1],
        [10, -5, 3, 1.7, ivory],
        [22, -7, 4, 1.4],
        [33, -3, 3, 1.1, gold],
        [41, 6, 3, 1.1],
        [43, 19, 6, 1],
        [39, 32, 8, 1, white],
        [38, 45, 9, 0.9],
        [44, 55, 10, 0.8],
        [56, 61, 10, 0.55, gold],
        [62, 55, 11, 0.52],
        [59, 50, 9, 0.45, ivory],
        [54, 50, 8, 0]
    ]);
    return mesh();
}

export function sculptBody() {
    const { sweep, mesh, vertexCount } = sculpture();
    const rings = [];
    for (let i = 0; i <= 78; i++) {
        const t = i / 78;
        rings.push([0, t * 520, 0, radius(t)]);
    }
    sweep(jade, rings, 16, false);
    const skinVertices = vertexCount();
    for (let i = 0; i < 25; i++) {
        const y = 13 + 17 * i;
        const r = radius(y / 520);
        const s = i % 2 ? -1 : 1;
        sweep(
            brass,
            [
                [0, y, r * 0.7, 4],
                [s, y + 5, r + 4, 4.4, gold],
                [s * 4, y + 11, r + 10, 2.5, ivory],
                [s * 6, y + 22, r + 13, 0, white]
            ],
            5
        );
    }

    for (let i = -2; i <= 2; i++) {
        const color = i % 2 ? mint : gold;
        sweep(deep, [
            [0, 435, 0, 3],
            [2 * i, 448, 2, 4, jade],
            [8 * i, 467, 5 - i * i, 5, color, 0.55],
            [9 * i, 482, 10 - i * i, 3.5, color, 0.5],
            [7 * i, 495, 6 - i * i, 1.8, ivory],
            [12 * i, 520 - 6 * Math.abs(i), 6 - i * i, 0, white]
        ]);
    }
    const body = mesh();
    body.skin = new Float32Array(vertexCount());
    body.skin.fill(1, 0, skinVertices);
    return body;
}

function radius(t) {
    return 14.8 * (1 - t ** 2.2) + 0.3;
}

export function sculptPaw() {
    const { sweep, mesh } = sculpture();
    sweep(deep, [
        [6, 0, 0, 4],
        [15, 0, 2, 6, jade],
        [21, 6, 4, 4.5],
        [26, 6, 5, 4],
        [27, -1, 8, 3.5, mint],
        [32, -10, 7, 5, jade],
        [34, -13, 7, 1]
    ]);
    sweep(mint, [
        [22, 5, 4, 3.4],
        [28, 12, 5, 2.6, gold],
        [33, 21, 3, 0, ivory]
    ]);
    sweep(brass, [
        [26, 0, 8, 4],
        [28, -3, 8, 4.8, ivory],
        [29, -5, 8, 4.3, gold]
    ]);
    for (let i = -1; i <= 1; i++) {
        sweep(
            brass,
            [
                [31, -10, 7, 2.7],
                [34 + i * 5, -15, 8, 2.5, gold],
                [36 + i * 8, -20 + i * i * 3, 9, 1.6, ivory],
                [34 + i * 9, -25 + i * i * 4, 3, 0, white]
            ],
            6
        );
    }
    return mesh();
}
