import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

import { tileSides } from './faces.js';

// 正交投影让牌面大小与触摸范围一致，保留侧面、倒角及翻飞时的透视缩短。
export function createTiles(createCanvas, faces) {
    const surface = createCanvas(1, 1);
    if (!surface.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true }))
        return null;
    const renderer = new THREE.WebGLRenderer({ canvas: surface, alpha: true, antialias: true });
    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(0, 390, 700, 0, 1, 1200);
    const raycaster = new THREE.Raycaster();
    camera.position.z = 800;
    const key = new THREE.DirectionalLight(0xffefc8, 2.1);
    key.position.set(-6, 7, 4);
    const rim = new THREE.DirectionalLight(0x9bffed, 2.4);
    rim.position.set(4, -3, -2);
    scene.add(key, rim, new THREE.HemisphereLight(0xffedd1, 0xdba35c, 1.6));

    const body = new RoundedBoxGeometry(38, 46, 16, 3, 5.6);
    const face = new RoundedBoxGeometry(37.8, 45, 8, 3, 4);
    body.computeBoundingBox();
    face.computeBoundingBox();
    // 正面包住倒角。六个面的 UV 采用同一平面投影，翻转时侧缘不会出现压缩图案。
    const { position, uv } = face.attributes;
    for (let i = 0; i < position.count; i++)
        uv.setXY(i, position.getX(i) / 37.8 + 0.5, position.getY(i) / 45 + 0.5);
    const jade = new THREE.MeshPhongMaterial({
        color: 0x438470,
        specular: 0xffdb88,
        shininess: 32
    });
    const gold = new THREE.MeshPhongMaterial({
        color: 0xd09039,
        specular: 0xffedb0,
        shininess: 24
    });
    const paints = faces.map((source) => {
        const map = new THREE.CanvasTexture(source);
        map.colorSpace = THREE.SRGBColorSpace;
        return new THREE.MeshBasicMaterial({ map, alphaTest: 0.45 });
    });
    const pool = [];
    function addPiece() {
        const tile = new THREE.Mesh(body, gold);
        const frame = new THREE.Mesh(body, jade);
        frame.scale.set(1.018, 1.02, 0.66);
        const front = new THREE.Mesh(face, paints[0]);
        front.position.z = 6;
        const back = new THREE.Mesh(face, paints[0]);
        back.position.z = -6;
        back.rotation.y = Math.PI;
        tile.add(frame, front, back);
        scene.add(tile);
        const piece = { tile, front, back };
        pool.push(piece);
        return piece;
    }

    return {
        setFaces(sources, theme) {
            const colors = { jade: 0x438470, orchard: 0xee9143, workshop: 0x567887 };
            jade.color.setHex(colors[theme]);
            for (const [index, paint] of paints.entries()) {
                paint.map.image = sources[index];
                paint.map.needsUpdate = true;
            }
        },

        draw(ctx, poses, height) {
            if (camera.top !== height || surface.width === 1) {
                camera.top = height;
                camera.updateProjectionMatrix();
                renderer.setSize(780, Math.round(height * 2), false);
            }
            for (let i = 0; i < poses.length; i++) {
                const { tile, front, back } = pool[i] || addPiece();
                const p = poses[i];
                const sides = tileSides(p);
                tile.visible = true;
                tile.userData.source = p.tile;
                tile.position.set(p.x, height - p.y - 1.7, p.z ?? 0);
                tile.scale.setScalar(p.scale ?? 1);
                tile.rotation.set(
                    -0.255 + (p.rx || 0),
                    (195 - p.x) * 0.00065 + sides.ry,
                    -(p.rz || 0),
                    'ZXY'
                );
                front.material = paints[sides.front];
                back.material = paints[sides.back];
            }
            for (let i = poses.length; i < pool.length; i++) pool[i].tile.visible = false;
            renderer.render(scene, camera);
            ctx.drawImage(surface, 0, 0, 390, height);
        },
        pick(board, x, y) {
            // 同一摞的牌可能已经错开，沿正交相机视线找触点处最靠前的实际表面。
            raycaster.setFromCamera(
                { x: (2 * x) / camera.right - 1, y: 1 - (2 * y) / camera.top },
                camera
            );
            let nearest = Infinity;
            let picked = null;
            for (const { tile } of pool) {
                if (!tile.visible) break;
                const source = tile.userData.source;
                const dx = x - tile.position.x;
                const dy = camera.top - y - tile.position.y;
                if (dx * dx + dy * dy > (34 * tile.scale.x) ** 2) continue;
                // 排除槽牌、入槽途中的牌和上一帧已被移走的牌。
                if (!board.tiles.includes(source)) continue;
                const hit = raycaster.intersectObject(tile, true)[0];
                if (!hit || hit.distance > nearest) continue;
                nearest = hit.distance;
                picked = source;
            }
            return picked;
        },
        dispose() {
            for (const paint of paints) {
                paint.map.dispose();
                paint.dispose();
            }
            jade.dispose();
            gold.dispose();
            face.dispose();
            body.dispose();
            renderer.dispose();
        }
    };
}
