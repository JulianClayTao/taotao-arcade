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

// 把角、眉骨、爪、鬃毛等按部位合并，每个可动部位只有一次绘制。
function sculpture(THREE) {
    const coords = [];
    const colors = [];
    const index = [];
    const tint = new THREE.Color();
    const tangent = new THREE.Vector3();
    const side = new THREE.Vector3();
    const up = new THREE.Vector3();

    function vertex(x, y, z) {
        coords.push(x, y, z);
        colors.push(tint.r, tint.g, tint.b);
    }

    // 从前一截面平移法线，防止胡须或鹿角拐弯时截面突然翻转。
    function sweep(color, controls, sides = 7, rounded = true) {
        const path = rounded ? roundPath(controls) : controls;
        tint.setHex(color);
        for (let i = 0; i < path.length; i++) {
            const [x, y, z, r, ink, flat = 1] = path[i];
            if (ink !== undefined) tint.setHex(ink);
            const a = path[Math.max(0, i - 1)];
            const b = path[Math.min(path.length - 1, i + 1)];
            tangent.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
            if (i === 0) {
                up.set(0, 0, 1);
                if (Math.abs(tangent.z) > 0.9) up.set(0, 1, 0);
            }
            side.crossVectors(up, tangent).normalize();
            up.crossVectors(tangent, side);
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
        tint.setHex(color);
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

    function mesh(material) {
        const geometry = new THREE.BufferGeometry();
        geometry.setIndex(index);
        geometry.setAttribute('position', new THREE.Float32BufferAttribute(coords, 3));
        geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
        geometry.computeVertexNormals();
        return new THREE.Mesh(geometry, material);
    }

    return { oval, sweep, mesh, vertexCount: () => coords.length / 3 };
}

// 龙首局部坐标中，鼻尖朝 -Y，背脊朝 +Z。
function sculptHead(THREE, material) {
    const { sweep, oval, mesh } = sculpture(THREE);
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
    return mesh(material);
}

function sculptJaw(THREE, material) {
    const { oval, sweep, mesh } = sculpture(THREE);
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
    return mesh(material);
}

function sculptWhisker(THREE, material) {
    const { sweep, mesh } = sculpture(THREE);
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
    return mesh(material);
}

// 每个顶点按脊柱坐标读取相邻两段的切线，鳞片、背鳍和尾羽共用同一副骨架。
const bodyVertex = `
    uniform vec3 spine[40];
    uniform float clock;
    attribute float skin;
    varying vec3 shade;
    varying vec3 surface;
    varying vec3 local;
    varying float scales;

    void main() {
        float segment = clamp(position.y * 39.0 / 520.0, 0.0, 39.0);
        int i = min(int(segment), 38);
        float t = segment - float(i);
        vec3 a = spine[i];
        vec3 b = spine[i + 1];
        vec3 forward = mix(b - spine[max(i - 1, 0)], spine[min(i + 2, 39)] - a, t);
        if (dot(forward.xy, forward.xy) < 0.0001) forward = vec3(0., 1., 0.);
        forward = normalize(forward);
        vec3 side = normalize(vec3(forward.y, -forward.x, 0.));
        vec3 up = cross(side, forward);
        float curl = sin(position.y * 0.036 - clock * 7.8);
        float roll = 0.38 + 0.43 * curl;
        vec3 x = side * cos(roll) - up * sin(roll);
        vec3 z = up * cos(roll) + side * sin(roll);
        vec3 anchor = mix(a, b, t);
        anchor += side * smoothstep(290., 520., position.y) * curl * 11.;
        vec3 p = anchor + x * position.x + z * position.z;
        surface = mat3(normalMatrix) * mat3(x, forward, z) * normal;
        shade = color;
        local = position;
        scales = skin;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
    }
`;

const bodyFragment = `
    uniform float clock;
    uniform float power;
    uniform float golden;
    varying vec3 shade;
    varying vec3 surface;
    varying vec3 local;
    varying float scales;

    void main() {
        vec3 n = normalize(surface);
        vec3 ink = shade;
        float light = 0.;
        if (scales > 0.5) {
            // 双行交错的鱼鳞，使用弧形边界和切线高光。
            vec2 grid = vec2(atan(local.x, local.z) * 1.90986, local.y * 0.086);
            float left = abs(fract(grid.x) - 0.5);
            float right = 0.5 - left;
            float row = fract(grid.y * 0.5) * 2.0;
            float a = fract((row + left * left * 2.5) * 0.5) * 2.;
            float b = fract((row + 1. + right * right * 2.5) * 0.5) * 2.;
            float u = min(a, b);
            float edge = 1. - smoothstep(0.04, 0.19, u);
            float arc = cos(grid.x * 3.14159);
            vec3 tint = mix(vec3(0.001,0.043,0.048),vec3(0.008,0.51,0.34), u * 0.65 + arc * 0.11);
            tint *= 1. - smoothstep(0.73, 1.16, u) * 0.72;
            float gilt = smoothstep(0.3, 0.88, sin(grid.x * 1.57 + 0.9));
            ink = mix(tint, mix(vec3(.07,.85,.72),vec3(1.,.67,.21),gilt), edge);
            light = edge * (0.26 + 0.54 * power);
        }
        vec3 lamp = normalize(vec3(-0.46, 0.57, 0.82));
        float diffuse = 0.56 + max(dot(n, lamp), 0.) * 0.96;
        float gloss = pow(max(0.,dot(n,normalize(lamp + vec3(0.,0.,1.)))), 25.);
        float rim = pow(1. - abs(n.z), 3.);
        float pulse = pow(0.5 + 0.5 * cos(local.y * 0.042 - clock * 13.), 7.);
        vec3 rgb = ink * (diffuse + light + 0.7 * pulse * power);
        rgb += vec3(0.53, 1., 0.91) * (gloss * 0.37 + rim * 0.38);
        float luma = dot(rgb, vec3(0.35,0.56,0.09));
        vec3 amber = vec3(luma*2.75, luma*1.26, 0.085*luma) + max(0., luma-0.4);
        gl_FragColor = vec4(mix(rgb, amber, golden), 1.);
        #include <colorspace_fragment>
    }
`;

function sculptBody(THREE, uniforms) {
    const { sweep, mesh, vertexCount } = sculpture(THREE);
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
    const material = new THREE.ShaderMaterial({
        uniforms,
        vertexShader: bodyVertex,
        fragmentShader: bodyFragment,
        vertexColors: true
    });
    const body = mesh(material);
    const skin = new Float32Array(vertexCount());
    skin.fill(1, 0, skinVertices);
    body.geometry.setAttribute('skin', new THREE.BufferAttribute(skin, 1));
    body.frustumCulled = false;
    return body;
}

function radius(t) {
    return 14.8 * (1 - t ** 2.2) + 0.3;
}

function sculptPaw(THREE, material) {
    const { sweep, mesh } = sculpture(THREE);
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
    return mesh(material);
}

export function createDragon(THREE) {
    const group = new THREE.Group();
    const spine = Array.from({ length: 40 }, () => new THREE.Vector3());
    const uniforms = {
        spine: { value: spine },
        clock: { value: 0 },
        power: { value: 0 },
        golden: { value: 0 }
    };
    const body = sculptBody(THREE, uniforms);
    const material = new THREE.MeshPhongMaterial({
        vertexColors: true,
        specular: 0xabbf9d,
        shininess: 32,
        emissive: jade
    });
    const head = sculptHead(THREE, material);
    const jaw = sculptJaw(THREE, material);
    jaw.position.set(0, -9, -6);
    head.add(jaw);
    const whisker = sculptWhisker(THREE, material);
    const paw = sculptPaw(THREE, material);
    const whiskers = [whisker, whisker.clone()];
    const paws = [paw, paw.clone(), paw.clone(), paw.clone()];
    for (let i = 0; i < 2; i++) {
        const d = i ? -1 : 1;
        whiskers[i].position.set(9 * d, -30, 7);
        whiskers[i].scale.x = d;
        head.add(whiskers[i]);
        paws[i].scale.x = d;
        paws[i + 2].scale.set(0.8 * d, 0.8, 0.8);
    }
    group.add(body, head, ...paws);

    function update(points, time, power, golden = false) {
        if (!points || points.length !== spine.length) return;
        for (let i = 0; i < spine.length; i++) spine[i].copy(points[i]);
        uniforms.clock.value = time;
        uniforms.power.value = power;
        uniforms.golden.value = golden ? 1 : 0;
        material.emissive.set(golden ? 0xff7505 : jade);
        material.emissiveIntensity = golden ? 0.37 : 0.03 + 0.14 * power;

        head.position.copy(spine[0]);
        head.position.z += 6;
        const angle = heading(spine, 0);
        const pitch = -0.47 - 0.36 * power - 0.11 * Math.sin(time * 8);
        head.rotation.set(pitch, Math.sin(time * 5) * 0.15, angle, 'ZXY');
        jaw.rotation.x = 0.11 + 0.66 * power + 0.14 * Math.sin(time * 12);
        for (const [i, hair] of whiskers.entries()) {
            hair.rotation.z = Math.sin(time * 8 + i) * 0.31;
            hair.rotation.x = Math.sin(time * 6 + i * 2) * 0.53;
        }
        for (const [i, claw] of paws.entries()) {
            const k = i < 2 ? 5 : 21;
            const d = i % 2 ? -1 : 1;
            const reach = Math.sin(time * 8 + 2 * i);
            claw.position.copy(spine[k]);
            claw.rotation.set(
                0.24 * reach,
                0,
                heading(spine, k) + d * (0.17 + 0.51 * reach),
                'ZXY'
            );
        }
    }

    function dispose() {
        group.removeFromParent();
        body.material.dispose();
        material.dispose();
        for (const part of [body, head, jaw, whisker, paw]) part.geometry.dispose();
    }

    return { group, update, dispose };
}

function heading(spine, k) {
    const a = spine[k];
    const b = spine[k + 1];
    return Math.atan2(a.x - b.x, b.y - a.y);
}
