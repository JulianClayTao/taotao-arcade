import { createDragon } from './dragonPass.js';
import { createGlResources } from './glResources.js';
import { kindCount, challengeCount } from '../config/levels.js';

const size = 32;
const stride = size + 2;
const divisions = 24;
const floatsPerItem = 10;

// 在缩小的图集上求到轮廓的距离。细长的香蕉、果梗和分叉的果串都跟随各自的轮廓。
function roundSurface(alpha, kind, theme) {
    const depth = new Float32Array(stride * stride);
    const left = (kind % 4) * size;
    const top = Math.floor(kind / 4) * size;
    const diagonal = Math.SQRT2;
    let radius = 1;
    for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
            const index = (y + 1) * stride + x + 1;
            const cell = (top + y) * size * 4 + left + x;
            if (alpha[cell * 4 + 3] < 164) continue;
            depth[index] = Math.min(
                depth[index - 1] + 1,
                depth[index - stride] + 1,
                depth[index - stride - 1] + diagonal,
                depth[index - stride + 1] + diagonal
            );
        }
    }
    for (let i = depth.length - stride - 2; i > stride; i--) {
        if (!depth[i]) continue;
        depth[i] = Math.min(
            depth[i],
            depth[i + 1] + 1,
            depth[i + stride] + 1,
            depth[i + stride + 1] + diagonal,
            depth[i + stride - 1] + diagonal
        );
        radius = Math.max(radius, depth[i]);
    }
    // 西瓜、猕猴桃的切面更平，其他果实沿半球截面起伏。阴影留在底平面上。
    let thickness = 0.86;
    if (theme === 'workshop') thickness = 0.6;
    if (theme === 'jade') thickness = 0.73;
    if (theme === 'lantern') {
        thickness = [3, 9, 11].includes(kind) ? 0.46 : 0.74;
        if (kind === 1) thickness = 0.91;
    }
    if (theme === 'orchard' && (kind === 1 || kind === 10)) thickness = 0.46;
    // 箱盖与玉匣的正面平缓，避免边缘的锁扣和金线在翻动时过度弯曲。
    if (kind === kindCount && ['orchard', 'workshop', 'jade'].includes(theme)) thickness = 0.42;
    for (let i = 0; i < depth.length; i++) {
        const d = Math.max(0, depth[i] - 0.48);
        depth[i] = thickness * Math.sqrt(d * (2 * radius - d));
    }
    return depth;
}

function profiles(createCanvas, atlas, theme) {
    const small = createCanvas(size * 4, size * 4);
    const ctx = small.getContext('2d');
    ctx.drawImage(atlas, 0, 0, atlas.width, atlas.height, 0, 0, small.width, small.height);
    const { data } = ctx.getImageData(0, 0, small.width, small.height);
    const count = kindCount + 1;
    const packed = new Uint8Array(count * size * size * 4);
    for (let k = 0; k < count; k++) {
        // 最后一格也从包裹本身的轮廓生成厚度，不读取藏在里面的物件。
        const depth = roundSurface(data, k, theme);
        const z = new Float32Array(stride * stride);
        for (let y = 0; y < size; y++) {
            for (let x = 0; x < size; x++) {
                const i = (y + 1) * stride + x + 1;
                const horizontal = depth[i - 1] + depth[i + 1];
                const vertical = depth[i - stride] + depth[i + stride];
                z[i] = (depth[i] * 4 + horizontal + vertical) / 8;
            }
        }
        for (let y = 0; y < size; y++) {
            for (let x = 0; x < size; x++) {
                const i = (y + 1) * stride + x + 1;
                const offset = ((y * count + k) * size + x) * 4;
                const dx = z[i - 1] - z[i + 1];
                const dy = z[i - stride] - z[i + stride];
                const norm = 127 / Math.hypot(dx, dy, 2);
                packed[offset] = (z[i] / size) * 510;
                packed[offset + 1] = 128 + norm * dx;
                packed[offset + 2] = 128 + norm * dy;
                packed[offset + 3] = 128 + norm * 2;
            }
        }
    }
    return packed;
}

const vertexShader = `
    uniform sampler2D profiles;
    layout(location=0) in vec2 uv;
    layout(location=1) in vec4 placement;
    layout(location=2) in vec4 pose;
    layout(location=3) in vec2 motion;
    out vec2 coord;
    out vec3 surfaceNormal;
    out float glow;

    mat2 rotation(float angle) {
        float a = cos(angle), b = sin(angle);
        return mat2(a, b, -b, a);
    }

    void main() {
        vec2 local = vec2(uv.x, 1.0 - uv.y);
        float shape = min(placement.w, ${kindCount}.0);
        const float edge = 0.5 / ${size}.0;
        vec2 texel = clamp(local, edge, 1.0 - edge);
        vec4 profile = texture(profiles, vec2((shape + texel.x) / ${kindCount + 1}.0, texel.y));
        vec3 point = vec3(local - 0.5, profile.r * 0.5);
        vec3 n = profile.gba * 2.0 - 1.0;

        vec2 tilt = pose.xy * 0.3 + vec2(0.097, 0.061) * sin(motion.x);
        tilt = clamp(tilt, -0.23, 0.23);
        mat2 pitch = rotation(tilt.x);
        mat2 yaw = rotation(tilt.y);
        mat2 spin = rotation(pose.z);
        point.yz = pitch * point.yz;
        point.zx = yaw * point.zx;
        point.xy = spin * point.xy;
        n.yz = pitch * n.yz;
        n.zx = yaw * n.zx;
        n.xy = spin * n.xy;
        vec2 stretch = vec2(1.0 + pose.w * 0.54, 1.0 - pose.w);
        point.xy *= stretch;
        n.xy /= stretch;
        surfaceNormal = n;
        glow = motion.y;
        vec2 cell = vec2(mod(placement.w, 4.0), floor(placement.w / 4.0));
        coord = (cell + clamp(local, 0.01, 0.99)) / vec2(4.0, 4.0);
        point *= placement.z;
        point.xy += placement.xy;
        gl_Position = project(vec3(point.x, -point.y, point.z));
    }
`;

const fragmentShader = `
    uniform sampler2D atlas;
    out vec4 pixel;
    in vec2 coord;
    in vec3 surfaceNormal;
    in float glow;

    void main() {
        vec4 color = texture(atlas, coord);
        vec3 n = normalize(surfaceNormal);
        float diffuse = max(0.0, dot(n, vec3(-0.46, -0.56, 0.69)));
        float shine = pow(max(0.0, dot(n, vec3(-0.33, -0.46, 0.824))), 56.0);
        float rim = 1.0 - max(0.0, n.z);
        float mask = smoothstep(0.4, 0.95, color.a);
        color.rgb *= 1.0 + mask * (0.105 * diffuse - 0.073);
        float light = shine * 0.18 + rim * rim * 0.088 + glow * 0.205;
        color.rgb = mix(color.rgb, color.a * vec3(1.0, 0.994, 0.882), mask * light);
        pixel = color;
    }
`;

// 共享一张 24 x 24 网格，三角形对角线、纹理方向与原来的平面一致。
function createGrid(gl, resources) {
    const stride = divisions + 1;
    const coords = new Float32Array(stride * stride * 2);
    const indices = new Uint16Array(divisions * divisions * 6);
    let offset = 0;
    for (let y = 0; y <= divisions; y++) {
        for (let x = 0; x <= divisions; x++) {
            const i = y * stride + x;
            coords[i * 2] = x / divisions;
            coords[i * 2 + 1] = 1 - y / divisions;
            if (x === divisions || y === divisions) continue;
            const next = i + stride;
            indices[offset++] = i;
            indices[offset++] = next;
            indices[offset++] = i + 1;
            indices[offset++] = next;
            indices[offset++] = next + 1;
            indices[offset++] = i + 1;
        }
    }

    const vao = resources.array();
    resources.buffer(coords);
    resources.attribute(0, 2);
    resources.buffer(indices, gl.STATIC_DRAW, gl.ELEMENT_ARRAY_BUFFER);

    const values = new Float32Array(challengeCount * floatsPerItem);
    const instances = resources.buffer(values.byteLength, gl.DYNAMIC_DRAW);
    resources.attribute(1, 4, floatsPerItem, 0, true);
    resources.attribute(2, 4, floatsPerItem, 4, true);
    resources.attribute(3, 2, floatsPerItem, 8, true);
    return { vao, instances, values, count: indices.length };
}

function uploadInstances(gl, grid, items) {
    const { values, instances } = grid;
    let i = 0;
    for (const item of items) {
        values[i++] = item.x;
        values[i++] = item.y;
        values[i++] = item.size;
        values[i++] = item.index;
        values[i++] = item.rx || 0;
        values[i++] = item.ry || 0;
        values[i++] = item.rz || 0;
        values[i++] = item.squash || 0;
        values[i++] = item.roll || 0;
        values[i++] = item.glow || 0;
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, instances);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, values, 0, i);
}

function bindTexture(gl, unit, texture, mipmaps) {
    gl.activeTexture(unit);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    const filter = mipmaps ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR;
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
}

function createBatch(gl, resources) {
    const program = resources.program(vertexShader, fragmentShader, ['atlas', 'profiles']);
    const grid = createGrid(gl, resources);
    gl.useProgram(program.id);
    gl.uniform1i(program.atlas, 0);
    gl.uniform1i(program.profiles, 1);
    const sheet = resources.texture();
    const relief = resources.texture();
    bindTexture(gl, gl.TEXTURE0, sheet, true);
    bindTexture(gl, gl.TEXTURE1, relief, false);

    function upload(atlas, profile) {
        gl.activeTexture(gl.TEXTURE0);
        // 图集在生成缩略层前预乘，法线与厚度是原始数据，不能预乘。
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, atlas);
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.activeTexture(gl.TEXTURE1);
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
        gl.texImage2D(
            gl.TEXTURE_2D,
            0,
            gl.RGBA,
            (kindCount + 1) * size,
            size,
            0,
            gl.RGBA,
            gl.UNSIGNED_BYTE,
            profile
        );
        resources.check('上传图集');
    }

    function draw(items, height) {
        gl.disable(gl.DEPTH_TEST);
        gl.enable(gl.CULL_FACE);
        gl.frontFace(gl.CCW);
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.useProgram(program.id);
        gl.uniform1f(program.height, height);
        gl.bindVertexArray(grid.vao);
        uploadInstances(gl, grid, items);
        // 透明物件已按遮挡关系排好，所有花色与包裹仅提交一个批次。
        gl.drawElementsInstanced(gl.TRIANGLES, grid.count, gl.UNSIGNED_SHORT, 0, items.length);
    }

    return { upload, draw };
}

// 小游戏可能返回 GL 上下文，却不能把离屏 GL 画布合成到主 2D 画布。
// 仅初始化时做一次小尺寸回读，避免把透明空帧当作正常的绘制结果。
function verifySurface(gl, surface, createCanvas) {
    const sample = createCanvas(2, 2).getContext('2d');
    gl.clearColor(1, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    sample.drawImage(surface, 0, 0);
    gl.clearColor(0, 0, 0, 0);
    const data = sample.getImageData(0, 0, 1, 1).data;
    if (data[0] < 240 || data[1] > 10 || data[3] < 240) {
        throw new Error('离屏 WebGL 画布合成失败');
    }
}

export function createFruitMeshes(createCanvas, initial, theme, invalidate) {
    const surface = createCanvas(2, 2, 'webgl2');
    const gl = surface?.getContext('webgl2', {
        alpha: true,
        antialias: true,
        premultipliedAlpha: true
    });
    if (typeof gl?.TRIANGLES !== 'number' || !gl.drawElementsInstanced) return null;
    if (!gl.vertexAttribDivisor || !gl.createVertexArray) return null;
    if (gl.getContextAttributes?.()?.alpha === false) return null;
    verifySurface(gl, surface, createCanvas);
    const maps = new Map();
    let atlas = initial;
    let key = theme;
    let batch;
    let resources;
    let dragon;
    let dragonFailed = false;
    let lost = false;
    let height = 0;
    let checkDraw = true;

    function upload() {
        if (!maps.has(key)) maps.set(key, profiles(createCanvas, atlas, key));
        batch.upload(atlas, maps.get(key));
        checkDraw = true;
    }

    function initialize() {
        resources = createGlResources(gl);
        batch = createBatch(gl, resources);
        upload();
    }

    function onLost(event) {
        event.preventDefault?.();
        lost = true;
        // 浏览器已回收旧上下文里的对象，恢复后不能再用这些句柄调用 delete*。
        batch = null;
        resources = null;
        dragon = null;
        invalidate?.();
    }

    function onRestored() {
        // 恢复后所有旧句柄都已失效。等下一次绘制，再按当前主题建立 GPU 资源。
        lost = false;
        dragonFailed = false;
        height = 0;
        invalidate?.();
    }

    function dispose() {
        surface.removeEventListener?.('webglcontextlost', onLost);
        surface.removeEventListener?.('webglcontextrestored', onRestored);
        dragon?.dispose();
        resources?.dispose();
        maps.clear();
    }

    try {
        initialize();
        surface.addEventListener?.('webglcontextlost', onLost);
        surface.addEventListener?.('webglcontextrestored', onRestored);
    } catch (error) {
        dispose();
        throw error;
    }

    return {
        setAtlas(next, name) {
            atlas = next;
            key = name;
            if (batch && !lost && !gl.isContextLost?.()) upload();
        },

        draw(ctx, items, nextHeight) {
            if (!items.length) return true;
            if (items.length > challengeCount || lost || gl.isContextLost?.()) return false;
            if (!batch) initialize();
            if (height !== nextHeight) {
                height = nextHeight;
                surface.width = 780;
                surface.height = Math.round(height * 2);
                gl.viewport(0, 0, surface.width, surface.height);
                checkDraw = true;
            }
            batch.draw(items, height);
            if (checkDraw) {
                resources.check('绘制实例');
                checkDraw = false;
            }
            ctx.drawImage(surface, 0, 0, 390, height);
            return true;
        },

        drawDragon(ctx, points, time, power, golden) {
            if (dragonFailed || !height || lost || gl.isContextLost?.()) return false;
            try {
                if (!dragon) dragon = createDragon(gl);
                dragon.draw(points, time, power, golden, height);
                ctx.drawImage(surface, 0, 0, 390, height);
                return true;
            } catch (error) {
                dragon?.dispose();
                dragon = null;
                dragonFailed = true;
                console.warn('玉龙使用平面特效', error);
                return false;
            }
        },

        dispose
    };
}
