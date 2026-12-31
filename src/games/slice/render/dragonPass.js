import { sculptJaw, sculptPaw, sculptBody, sculptHead, sculptWhisker } from './jadeDragon.js';
import { createGlResources } from './glResources.js';

const inputs = `
    layout(location=0) in vec3 position;
    layout(location=1) in vec3 normal;
    layout(location=2) in vec3 color;
`;

const colorOutput = `
    out vec4 pixel;
    vec4 srgb(vec3 rgb) {
        vec3 bright = 1.055 * pow(max(rgb, vec3(0.)), vec3(0.41666)) - 0.055;
        return vec4(mix(bright, 12.92 * rgb, lessThanEqual(rgb, vec3(0.0031308))), 1.);
    }
`;

// 每个顶点按脊柱坐标读取相邻两段的切线，鳞片、背鳍和尾羽共用同一副骨架。
const bodyVertex = `
    ${inputs}
    uniform vec3 spine[40];
    uniform float clock;
    layout(location=3) in float skin;
    out vec3 shade;
    out vec3 surface;
    out vec3 local;
    out float scales;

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
        surface = mat3(x, forward, z) * normal;
        shade = color;
        local = position;
        scales = skin;
        gl_Position = project(p);
    }
`;

const bodyFragment = `
    ${colorOutput}
    uniform float clock;
    uniform float power;
    uniform float golden;
    in vec3 shade;
    in vec3 surface;
    in vec3 local;
    in float scales;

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
        pixel = srgb(mix(rgb, amber, golden));
    }
`;

const partVertex = `
    ${inputs}
    uniform mat3 basis;
    uniform vec3 origin;
    uniform vec3 offset;
    uniform mat3 joint;
    out vec3 shade;
    out vec3 surface;
    void main() {
        shade = color;
        surface = basis * (joint * normal);
        gl_Position = project(origin + basis * (offset + joint * position));
    }
`;

// 与原玉雕一致的正交视角和 Blinn-Phong 材质。固定光源的高光系数提前计算。
const partFragment = `
    ${colorOutput}
    uniform float power;
    uniform float golden;
    in vec3 shade;
    in vec3 surface;
    void main() {
        vec3 n = normalize(surface);
        vec3 lamp = normalize(vec3(-1., 1.4, 2.));
        vec3 light = 2.5 * vec3(1., 0.92158186, 0.70837578) * max(0., dot(n, lamp));
        vec3 ambient = 1.8 * vec3(0.75294222, 1., 0.97344529);
        float gloss = pow(max(0., dot(n, normalize(lamp + vec3(0., 0., 1.)))), 32.);
        vec3 spec = vec3(1.73168387, 2.21496895, 1.43396627) * gloss;
        vec3 jade = vec3(0., 0.1746474, 0.13563333) * (0.03 + 0.14 * power);
        vec3 amber = vec3(1., 0.17788842, 0.00151763) * 0.37;
        pixel = srgb((shade * (ambient + light) + spec * light) / 3.14159265 + mix(jade, amber, golden));
    }
`;

const dustVertex = `
    layout(location=0) in vec3 position;
    void main() {
        gl_Position = project(position);
        // 用实例四边形保留亚像素覆盖。部分驱动会将点精灵吸附到整数像素。
        vec2 corner = vec2(gl_VertexID & 1, gl_VertexID >> 1) - 0.5;
        gl_Position.xy += corner * 3.5 / vec2(780., floor(height * 2. + 0.5));
    }
`;

const dustFragment = `
    out vec4 pixel;
    void main() {
        pixel = vec4(134., 255., 237., 255.) / 255.;
    }
`;

function upload(gl, resources, mesh) {
    const vao = resources.array();
    resources.buffer(mesh.positions);
    resources.attribute(0, 3);
    resources.buffer(mesh.normals);
    resources.attribute(1, 3);
    resources.buffer(mesh.colors);
    resources.attribute(2, 3);
    if (mesh.skin) {
        resources.buffer(mesh.skin);
        resources.attribute(3, 1);
    }
    resources.buffer(mesh.indices, gl.STATIC_DRAW, gl.ELEMENT_ARRAY_BUFFER);
    return { vao, count: mesh.indices.length };
}

function heading(spine, k) {
    const a = spine[k];
    const b = spine[k + 1];
    return Math.atan2(a.x - b.x, b.y - a.y);
}

// 龙首和四爪按 ZXY 顺序转动，矩阵按列上传。
function orient(out, x, y, z) {
    const a = Math.cos(x),
        b = Math.sin(x);
    const c = Math.cos(y),
        d = Math.sin(y);
    const e = Math.cos(z),
        f = Math.sin(z);
    out[0] = c * e - b * d * f;
    out[1] = c * f + b * d * e;
    out[2] = -a * d;
    out[3] = -a * f;
    out[4] = a * e;
    out[5] = b;
    out[6] = d * e + b * c * f;
    out[7] = d * f - b * c * e;
    out[8] = a * c;
}

// 龙须沿头部局部坐标摆动，下颌和四爪也沿用这一组镜像和缩放。
function hinge(out, x, z, side, size = 1) {
    const a = Math.cos(x),
        b = Math.sin(x);
    const c = Math.cos(z),
        d = Math.sin(z);
    out[0] = side * size * c;
    out[1] = side * size * a * d;
    out[2] = side * size * b * d;
    out[3] = -size * d;
    out[4] = size * a * c;
    out[5] = size * b * c;
    out[6] = 0;
    out[7] = -size * b;
    out[8] = size * a;
}

function buildDragon(gl, resources) {
    const body = resources.program(bodyVertex, bodyFragment, [
        'spine[0]',
        'clock',
        'power',
        'golden'
    ]);
    const parts = resources.program(partVertex, partFragment, [
        'basis',
        'origin',
        'offset',
        'joint',
        'power',
        'golden'
    ]);
    const dust = resources.program(dustVertex, dustFragment, []);
    const trunk = upload(gl, resources, sculptBody());
    const head = upload(gl, resources, sculptHead());
    const jaw = upload(gl, resources, sculptJaw());
    const whisker = upload(gl, resources, sculptWhisker());
    const paw = upload(gl, resources, sculptPaw());
    const stars = resources.array();
    const coords = new Float32Array(180 * 3);
    const buffer = resources.buffer(coords.byteLength, gl.DYNAMIC_DRAW);
    resources.attribute(0, 3, 0, 0, true);
    const spine = new Float32Array(40 * 3);
    const basis = new Float32Array(9);
    const joint = new Float32Array(9);
    let checked = false;

    function render(mesh) {
        gl.bindVertexArray(mesh.vao);
        gl.drawElements(gl.TRIANGLES, mesh.count, gl.UNSIGNED_SHORT, 0);
    }

    function part(mesh, x, y, z, pitch, angle, side, size) {
        hinge(joint, pitch, angle, side, size);
        gl.uniform3f(parts.offset, x, y, z);
        gl.uniformMatrix3fv(parts.joint, false, joint);
        gl.frontFace(side < 0 ? gl.CW : gl.CCW);
        render(mesh);
    }

    function drawParts(points, time, power) {
        const pitch = -0.47 - 0.36 * power - 0.11 * Math.sin(time * 8);
        orient(basis, pitch, Math.sin(time * 5) * 0.15, heading(points, 0));
        gl.uniformMatrix3fv(parts.basis, false, basis);
        gl.uniform3f(parts.origin, points[0].x, points[0].y, points[0].z + 6);
        part(head, 0, 0, 0, 0, 0, 1);
        part(jaw, 0, -9, -6, 0.11 + 0.66 * power + 0.14 * Math.sin(time * 12), 0, 1);
        for (let i = 0; i < 2; i++) {
            const side = i ? -1 : 1;
            const wave = Math.sin(time * 6 + i * 2) * 0.53;
            part(whisker, 9 * side, -30, 7, wave, Math.sin(time * 8 + i) * 0.31, side);
        }
        for (let i = 0; i < 4; i++) {
            const k = i < 2 ? 5 : 21;
            const p = points[k];
            const side = i % 2 ? -1 : 1;
            const reach = Math.sin(time * 8 + 2 * i);
            orient(basis, 0.24 * reach, 0, heading(points, k) + side * (0.17 + 0.51 * reach));
            gl.uniform3f(parts.origin, p.x, p.y, p.z);
            gl.uniformMatrix3fv(parts.basis, false, basis);
            part(paw, 0, 0, 0, 0, 0, side, i < 2 ? 1 : 0.8);
        }
    }

    function sparkles(points, time, power, height) {
        for (let i = 0; i < coords.length / 3; i++) {
            const p = points[i % points.length];
            const a = i * 2.36 + time * 6;
            const r = 16 + Math.sin(i * 9.37 + time * 5) * 12 + power * 6;
            coords[i * 3] = p.x + r * Math.cos(a);
            coords[i * 3 + 1] = p.y + r * Math.sin(a);
            coords[i * 3 + 2] = p.z + 13 * Math.cos(a * 2);
        }
        gl.useProgram(dust.id);
        gl.uniform1f(dust.height, height);
        gl.bindVertexArray(stars);
        gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, coords);
        // 最后一只龙爪为镜像，星尘不沿用它的背面剔除方向。
        gl.disable(gl.CULL_FACE);
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
        gl.depthMask(false);
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, coords.length / 3);
        gl.depthMask(true);
    }

    function draw(points, time, power, golden, height) {
        gl.enable(gl.DEPTH_TEST);
        gl.depthFunc(gl.LEQUAL);
        gl.depthMask(true);
        gl.frontFace(gl.CCW);
        gl.enable(gl.CULL_FACE);
        gl.disable(gl.BLEND);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        for (let i = 0; i < points.length; i++) {
            spine[i * 3] = points[i].x;
            spine[i * 3 + 1] = points[i].y;
            spine[i * 3 + 2] = points[i].z;
        }
        gl.useProgram(body.id);
        gl.uniform1f(body.height, height);
        gl.uniform1f(body.clock, time);
        gl.uniform1f(body.power, power);
        gl.uniform1f(body.golden, golden ? 1 : 0);
        gl.uniform3fv(body['spine[0]'], spine);
        render(trunk);
        gl.useProgram(parts.id);
        gl.uniform1f(parts.height, height);
        gl.uniform1f(parts.power, power);
        gl.uniform1f(parts.golden, golden ? 1 : 0);
        drawParts(points, time, power);
        sparkles(points, time, power, height);
        if (!checked) {
            resources.check('玉龙');
            checked = true;
        }
    }

    return { draw, dispose: resources.dispose };
}

export function createDragon(gl) {
    const resources = createGlResources(gl);
    try {
        return buildDragon(gl, resources);
    } catch (error) {
        resources.dispose();
        throw error;
    }
}
