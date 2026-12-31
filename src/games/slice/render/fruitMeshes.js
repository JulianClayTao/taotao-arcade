import * as THREE from 'three';

import { createDragon } from './jadeDragon.js';
import { kindCount } from '../config/levels.js';

const size = 32;
const stride = size + 2;
const capacity = 160;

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
    if (kind === kindCount && (theme === 'workshop' || theme === 'jade')) thickness = 0.42;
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
    const map = new THREE.DataTexture(packed, count * size, size);
    map.minFilter = map.magFilter = THREE.LinearFilter;
    map.needsUpdate = true;
    return map;
}

const vertexShader = `
    uniform sampler2D profiles;
    attribute vec4 placement;
    attribute vec4 pose;
    attribute vec2 motion;
    varying vec2 coord;
    varying vec3 surfaceNormal;
    varying float glow;

    mat2 rotation(float angle) {
        float a = cos(angle), b = sin(angle);
        return mat2(a, b, -b, a);
    }

    void main() {
        vec2 local = vec2(uv.x, 1.0 - uv.y);
        float shape = min(placement.w, ${kindCount}.0);
        const float edge = 0.5 / ${size}.0;
        vec2 texel = clamp(local, edge, 1.0 - edge);
        vec4 profile = texture2D(profiles, vec2((shape + texel.x) / ${kindCount + 1}.0, texel.y));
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
        gl_Position = projectionMatrix * modelViewMatrix * vec4(point.x, -point.y, point.z, 1.0);
    }
`;

const fragmentShader = `
    uniform sampler2D atlas;
    varying vec2 coord;
    varying vec3 surfaceNormal;
    varying float glow;

    void main() {
        vec4 color = texture2D(atlas, coord);
        vec3 n = normalize(surfaceNormal);
        float diffuse = max(0.0, dot(n, vec3(-0.46, -0.56, 0.69)));
        float shine = pow(max(0.0, dot(n, vec3(-0.33, -0.46, 0.824))), 56.0);
        float rim = 1.0 - max(0.0, n.z);
        float mask = smoothstep(0.4, 0.95, color.a);
        color.rgb *= 1.0 + mask * (0.105 * diffuse - 0.073);
        float light = shine * 0.18 + rim * rim * 0.088 + glow * 0.205;
        color.rgb = mix(color.rgb, color.a * vec3(1.0, 0.994, 0.882), mask * light);
        gl_FragColor = color;
    }
`;

// 同一批实例按盘面已有的遮挡顺序合成，不让两颗果实的倾斜面穿插。
export function createFruitMeshes(createCanvas, atlas, theme = 'orchard') {
    const surface = createCanvas(1, 1);
    const options = { alpha: true, antialias: true, premultipliedAlpha: true };
    const context = surface.getContext('webgl2', options);
    if (!context) return null;
    const maps = new Map();
    const profile = profiles(createCanvas, atlas, theme);
    maps.set(theme, profile);
    const renderer = new THREE.WebGLRenderer({ canvas: surface, context, ...options });
    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(0, 390, 0, -700, 1, 800);
    camera.position.z = 400;
    const texture = new THREE.CanvasTexture(atlas);
    // 在生成 mipmap 之前预乘，缩小时透明边缘不会与黑色插值。
    texture.flipY = false;
    texture.premultiplyAlpha = true;
    const material = new THREE.ShaderMaterial({
        uniforms: { atlas: { value: texture }, profiles: { value: profile } },
        vertexShader,
        fragmentShader,
        transparent: true,
        premultipliedAlpha: true,
        depthWrite: false,
        depthTest: false
    });
    const grid = new THREE.PlaneGeometry(1, 1, 24, 24);
    const geometry = new THREE.InstancedBufferGeometry();
    geometry.setIndex(grid.index);
    geometry.setAttribute('position', grid.attributes.position);
    geometry.setAttribute('uv', grid.attributes.uv);

    function addAttribute(name, length) {
        const attribute = new THREE.InstancedBufferAttribute(
            new Float32Array(capacity * length),
            length
        );
        attribute.setUsage(THREE.DynamicDrawUsage);
        geometry.setAttribute(name, attribute);
        return attribute;
    }

    const placement = addAttribute('placement', 4);
    const pose = addAttribute('pose', 4);
    const motion = addAttribute('motion', 2);
    const mesh = new THREE.Mesh(geometry, material);
    mesh.frustumCulled = false;
    scene.add(mesh);
    let spirit;
    let dragon;
    let dust;

    // 与玉雕共用现有 WebGL 上下文，第二次绘制的透明层放在盘沿和水光上方。
    function prepareDragon() {
        spirit = new THREE.Scene();
        const sun = new THREE.DirectionalLight(0xfff6db, 2.5);
        sun.position.set(-1, 1.4, 2);
        dragon = createDragon(THREE);
        const stars = new THREE.BufferGeometry();
        const attr = new THREE.BufferAttribute(new Float32Array(180 * 3), 3).setUsage(
            THREE.DynamicDrawUsage
        );
        stars.setAttribute('position', attr);
        dust = new THREE.Points(
            stars,
            new THREE.PointsMaterial({
                size: 1.75,
                color: 0x86ffed,
                transparent: true,
                depthWrite: false,
                blending: THREE.AdditiveBlending
            })
        );
        dust.frustumCulled = false;
        spirit.add(sun, new THREE.AmbientLight(0xe1fffc, 1.8), dragon.group, dust);
    }

    return {
        setAtlas(next, key) {
            if (!maps.has(key)) maps.set(key, profiles(createCanvas, next, key));
            material.uniforms.profiles.value = maps.get(key);
            texture.image = next;
            texture.needsUpdate = true;
        },

        draw(ctx, items, height) {
            if (!items.length) return;
            if (camera.bottom !== -height || surface.width === 1) {
                camera.bottom = -height;
                camera.updateProjectionMatrix();
                renderer.setSize(780, Math.round(height * 2), false);
            }
            geometry.instanceCount = items.length;
            for (let i = 0; i < items.length; i++) {
                const item = items[i];
                placement.setXYZW(i, item.x, item.y, item.size, item.index);
                pose.setXYZW(i, item.rx || 0, item.ry || 0, item.rz || 0, item.squash || 0);
                motion.setXY(i, item.roll || 0, item.glow || 0);
            }
            placement.needsUpdate = pose.needsUpdate = motion.needsUpdate = true;
            renderer.render(scene, camera);
            ctx.drawImage(surface, 0, 0, 390, height);
        },

        drawDragon(ctx, points, time, power, golden) {
            if (!spirit) prepareDragon();
            dragon.update(points, time, power, golden);
            const attr = dust.geometry.attributes.position;
            for (let i = 0; i < attr.count; i++) {
                const p = points[i % points.length];
                const a = i * 2.36 + time * 6;
                const r = 16 + Math.sin(i * 9.37 + time * 5) * 12 + power * 6;
                attr.setXYZ(
                    i,
                    p.x + r * Math.cos(a),
                    p.y + r * Math.sin(a),
                    p.z + 13 * Math.cos(a * 2)
                );
            }
            attr.needsUpdate = true;
            renderer.render(spirit, camera);
            ctx.drawImage(surface, 0, 0, 390, -camera.bottom);
            return true;
        },

        dispose() {
            dragon?.dispose();
            dust?.geometry.dispose();
            dust?.material.dispose();
            geometry.dispose();
            material.dispose();
            for (const map of maps.values()) map.dispose();
            maps.clear();
            texture.dispose();
            renderer.dispose();
        }
    };
}
