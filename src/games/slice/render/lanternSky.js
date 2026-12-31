import { fillSurface, drawBackdrop } from './layout.js';
import { clamp, smooth } from './jadeCast.js';
import { blastPalettes } from './themeBurst.js';
import { timing } from '../config/itemTiming.js';
import { line, oval } from '../../../utils/canvas.js';

const tau = Math.PI * 2;
// 相对古城原画的窗棂、桥楼和临河灯笼坐标，映射到 390 宽的画布。
const windows = [
    [18, 141, 5],
    [54, 148, 3],
    [73, 136, 3],
    [92, 79, 6],
    [105, 79, 6],
    [93, 103, 5],
    [106, 103, 5],
    [102, 122, 4],
    [127, 108, 3],
    [142, 130, 3],
    [153, 142, 3],
    [174, 121, 3],
    [192, 134, 3],
    [210, 135, 3],
    [224, 135, 2],
    [276, 143, 2],
    [305, 140, 3],
    [329, 132, 3],
    [356, 117, 3],
    [369, 102, 3],
    [376, 143, 4]
];
const bloomColors = ['#ffc549', '#72ebff', '#ffcb44', '#ff4436', '#ff8292', '#ffe17c'];
// 普通年货借用灯笼、涟漪、方孔、短星、花瓣、长柳六种烟花轮廓。
const outlines = [0, 4, 1, 2, 3, 5, 1, 2, 3, 4, null, 0];

function halo(ctx, x, y, r, color, intensity) {
    if (intensity < 0.01) return;
    const glow = ctx.createRadialGradient(x, y, 0, x, y, r);
    glow.addColorStop(0, color);
    glow.addColorStop(0.3, color + '72');
    glow.addColorStop(1, color + '00');
    ctx.globalAlpha = clamp(intensity);
    ctx.fillStyle = glow;
    ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
}

export function lightTown(ctx, energy, h, time, waves, show) {
    const sy = h / 693;
    ctx.globalCompositeOperation = 'lighter';
    const lit = show ? 1 : energy.progress;
    const festival = energy.festival || 0;
    let index = 0;
    for (const [x, y, r] of windows) {
        const room = (index++ * 13) % windows.length;
        let glow =
            0.09 + 0.045 * Math.cos(time * 3 + index) + 0.46 * clamp(lit * windows.length - room);
        for (const w of waves) {
            const t = w.age - Math.abs(x - w.x) * 0.00163;
            if (t > 0) glow += w.strength * Math.exp(-4.5 * t);
        }
        glow += festival * (0.56 + 0.24 * Math.sin(x / 26 - time * 8));
        halo(ctx, x, y * sy, r * 5.5, '#ff720c', glow);
        ctx.globalAlpha = clamp(glow * 0.88);
        ctx.fillStyle = '#ffe28b';
        ctx.fillRect(x - r * 0.47, y * sy - r * 0.61, r * 0.92, r * 1.27);
        if (x < 121 || x > 362) continue;
        // 倒影与同一扇窗共用亮度，在河面上解成错相的波纹。
        for (let j = 0; j < 6; j++) {
            const offset = 2.7 * Math.sin(time * 2 + j * 1.38 + x);
            ctx.globalAlpha = clamp(glow * (0.54 - j * 0.068));
            ctx.fillRect(x + offset - 3, (148 + j * 3.3) * sy, 4 + offset, 1.15);
        }
    }
    ctx.globalAlpha = 1;
}

function lanterns(ctx, time, h, energy, show) {
    const count = show ? 14 : 4 + Math.floor(energy.progress * 6);
    for (let i = 0; i < count; i++) {
        const t = (time * (0.036 + (i % 3) * 0.008) + i * 0.617 + 0.42) % 1;
        const x = 14 + ((i * 103 + 131) % 353) + 6 * Math.sin(time + i);
        const y = h * (0.22 - 0.25 * t);
        const r = 1.4 + (i % 3) * 0.9;
        const a = clamp(5 * t) * clamp(6 * (1 - t));
        halo(ctx, x, y, r * 4.2, '#ff6115', a * 0.65);
        ctx.globalAlpha = a;
        ctx.fillStyle = '#ff932c';
        ctx.fillRect(x - r, y - r * 1.4, 2 * r, 2.45 * r);
        ctx.fillStyle = '#fff9b2';
        ctx.fillRect(x - r * 0.54, y, 1.06 * r, 1.18 * r);
    }
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#e7f9ff';
    for (let i = 1; i <= 54; i++) {
        const y = (i * 123.34 + time * (7 + (i % 5) * 4)) % h;
        const x = (i * 79.8 + time * 4 + 6 * Math.sin(i * 1.35 + time)) % 390;
        const r = 0.48 + (i % 4) * 0.27;
        ctx.globalAlpha = (y > 0.34 * h ? 0.26 : 0.56) * (0.74 + 0.26 * Math.cos(time + i));
        ctx.beginPath();
        ctx.arc(x, y, r, 0, tau);
        ctx.fill();
    }
}

// 每束烟花只生成一次初速，三层拖尾与星点复用同一条飞行轨迹。
function makeStars(large, size, end, form) {
    const count = large ? 74 : 45;
    const stars = [];
    for (let i = 0; i < count; i++) {
        const seed = i * 43.28 + end;
        const angle = (tau * i) / count + 0.062 * Math.sin(seed * 2.3);
        const noise = Math.sin(seed);
        let radius = (i % 3 ? 0.92 : 0.59) + 0.14 * Math.sin(seed * 7.4);
        let stretch = 1;
        let tail = 0.82 + 0.16 * Math.cos(5.13 * seed);
        let gravity = 0.34;
        if (form === 0) {
            // 灯笼上下收窄，锦鲤舒展成两圈水波，铜钱留出方孔。
            radius = 0.93 - 0.08 * Math.cos(8 * angle);
            stretch = 0.8;
        } else if (form === 1) {
            radius = i % 2 ? 1.07 : 0.67;
            stretch = 0.42;
            gravity = 0.22;
        } else if (form === 2) {
            radius =
                i % 3 ? 1 : 0.38 / Math.max(Math.abs(Math.cos(angle)), Math.abs(Math.sin(angle)));
            tail *= 0.42;
        } else if (form === 3) {
            radius *= 1.08;
            tail *= 0.56;
        } else if (form === 4) {
            radius = 0.76 + 0.26 * Math.sin(5 * angle);
        } else if (form === 5) {
            tail *= 1.42;
            gravity = 0.48;
        }
        stars.push({
            seed,
            dx: size * radius * Math.cos(angle),
            dy: size * radius * stretch * Math.sin(angle),
            speed: 1.1 + 0.12 * noise,
            tail,
            gravity: size * gravity,
            drift: 2.6 * noise,
            glitter: 0.37 + 0.43 * (0.5 + 0.5 * Math.sin(seed * 17))
        });
    }
    return stars;
}

function flare(ctx, s, sy) {
    const t = s.age - s.flight;
    if (t < 0 || t > 1.65) return;
    const x = s.end,
        y = s.alt * sy;
    const flash = Math.exp(-t * 6.1);
    const fade = smooth((1.5 - t) / 1.08);
    const size = s.size;
    halo(ctx, x, y, size * 2.2, s.color, flash * 0.43 + fade * 0.085);
    halo(ctx, x, y, size * 0.61, '#ffe7ac', flash);
    if (!s.local) halo(ctx, x, 134 * sy, size * 1.1, s.color, flash * 0.33);
    ctx.save();
    ctx.translate(x, y);
    ctx.lineCap = 'round';
    // 外圈金柳、内圈彩星和末段碎光分别批量绘制，阻力衰减后再向下飘落。
    const colors = [s.color, s.form === 1 ? '#9bedff' : '#ffd774', '#fff9ca'];
    for (let layer = 0; layer < 3; layer++) {
        ctx.strokeStyle = colors[layer];
        ctx.lineWidth = [1.21, 0.64, 1.15][layer] * (s.local ? 1.6 : 1);
        ctx.globalAlpha = fade * [0.55, 0.58, 0.91][layer];
        ctx.beginPath();
        for (let i = 0; i < s.stars.length; i++) {
            const { seed, dx, dy, speed, gravity, drift, glitter } = s.stars[i];
            const u = t * speed;
            const r = 1 - Math.exp(-u * 3.55);
            let tail = (layer === 0 ? 0.39 : 0.19) * s.stars[i].tail;
            if (layer === 2) {
                if (Math.sin(29 * u + seed) < -0.45) continue;
                tail = 0.013;
            }
            const from = Math.max(u * 0.05, u - tail);
            const reach = 1 - Math.exp(-from * 3.55);
            const px = dx * r + drift * u;
            const py = dy * r + gravity * u * u;
            ctx.moveTo(dx * reach + drift * from, dy * reach + gravity * from * from);
            const mid = (u + from) * 0.5;
            const bend = 1 - Math.exp(-mid * 3.55);
            ctx.quadraticCurveTo(dx * bend + drift * mid, dy * bend + gravity * mid * mid, px, py);
            if (layer === 0 && t > 0.14) {
                const star = u * glitter;
                const radial = 1 - Math.exp(-star * 3.55);
                const sx = dx * radial + drift * star;
                const sy = dy * radial + gravity * star * star;
                ctx.moveTo(sx, sy);
                ctx.lineTo(sx + 0.48, sy + 0.46);
            }
            if (layer === 2 && s.large && i % 3 === 0 && u > 0.47) {
                const branch = (u - 0.47) * 14;
                for (let j = 0; j < 5; j++) {
                    const a = (tau * j) / 5 + seed;
                    const sx = px + Math.cos(a) * branch;
                    const sy = py + Math.sin(a) * branch;
                    ctx.moveTo(sx, sy);
                    ctx.lineTo(sx + 0.4, sy + 0.53);
                }
            }
        }
        ctx.stroke();
    }
    ctx.restore();
}

function trajectory(s, sy, t) {
    const r = 1 - (1 - t) ** 1.74;
    return {
        x: s.x + (s.end - s.x) * r + Math.sin(t * Math.PI) * s.arc,
        y: s.y + (s.alt * sy - s.y) * r
    };
}

function trail(ctx, s, sy) {
    if (s.age < 0 || s.age > s.flight + 0.095) return;
    const t = clamp(s.age / s.flight);
    const tip = trajectory(s, sy, t);
    const fade = clamp(1 - (s.age - s.flight) / 0.095);
    let last = tip;
    for (let i = 1; i <= 16; i++) {
        const u = t - 0.021 * i;
        if (u < 0) break;
        const p = trajectory(s, sy, u);
        ctx.globalAlpha = (1 - i / 17) * fade;
        const width = (2.1 - i * 0.106) * (s.local ? 1.85 : 1);
        line(ctx, [last.x, last.y, p.x, p.y], i < 4 ? '#fffad0' : s.color, width);
        ctx.fillStyle = '#ffdb80';
        ctx.fillRect(p.x + Math.sin(i * 17.8 + s.end) * i * 0.39, p.y, 1.22, 1.36);
        last = p;
    }
    halo(ctx, tip.x, tip.y, 16, s.color, fade);
    ctx.globalAlpha = fade;
    oval(ctx, tip.x, tip.y, 2.23, 3.1, '#fff7ce');
}

// 盘面从真实爆点冲到屋檐上方，图鉴在卡片上方缩短升程。复用夜空的轨迹和星芒。
export function drawSalute(ctx, event, preview) {
    if (!event.shell) {
        const end = preview ? -21 : (195 - event.x) * 0.55;
        const size = preview ? 70 : 80 + 13 * event.power;
        event.shell = {
            x: 0,
            y: 0,
            end,
            alt: preview ? -127 : 111 - event.y,
            arc: end > 0 ? 16 : -16,
            flight: timing.salute,
            color: '#fe5287',
            large: true,
            local: true,
            size,
            stars: makeStars(true, size, end)
        };
    }
    const s = event.shell;
    s.age = event.age;
    // 浅色图鉴临时衬一片夜空，余辉散尽后恢复卡片。
    if (preview) {
        const sky = ctx.createRadialGradient(s.end, s.alt, 0, s.end, s.alt, 119);
        sky.addColorStop(0, '#120e36');
        sky.addColorStop(0.58, '#191039f7');
        sky.addColorStop(1, '#16103c00');
        ctx.globalAlpha = smooth(event.age * 4) * smooth((1 - event.age) * 4);
        ctx.fillStyle = sky;
        ctx.fillRect(s.end - 119, s.alt - 119, 238, 238);
    }
    ctx.globalCompositeOperation = 'lighter';
    if (s.age < s.flight) {
        const rise = s.age / s.flight;
        halo(ctx, 0, 0, 43, '#ffb634', (1 - rise) * 0.85);
        ctx.globalAlpha = 1 - rise;
        for (let i = -4; i <= 4; i++) {
            const x = i * 9 * rise;
            const y = (47 * rise - 86 + 6 * Math.abs(i)) * rise;
            line(ctx, [x, y, x * 0.7, y + 12], '#ffce5d', 2);
        }
    }
    trail(ctx, s, 1);
    // 飞行结束后加速星屑的飘落，下一轮消除开始前收净。
    s.age = s.flight + (event.age - s.flight) * 2.15;
    flare(ctx, s, 1);
    // 主花之后补一圈延迟发亮的金星，随余辉一起下落。
    const glow = (event.age - s.flight - 0.084) / 0.54;
    if (glow <= 0 || glow >= 1) return;
    const radius = s.size * (0.17 + 0.58 * (1 - (1 - glow) ** 3));
    ctx.globalAlpha = Math.sin(Math.PI * glow);
    for (let i = 0; i < 21; i++) {
        const a = (i * tau) / 21 + 0.24 * glow;
        const x = s.end + Math.cos(a) * radius;
        const y = s.alt + Math.sin(a) * radius + 41 * glow * glow;
        oval(ctx, x, y, 3.7, 1.7, '#ffde6f', null, 0, a);
        oval(ctx, x, y, 1.3, 1.3, '#fff');
    }
}

export function createLanternSky(play) {
    const shells = [];
    const waves = [];
    let time = 0;
    let next = 0;
    let serial = 0;
    let count;
    function launch(x, y, end, alt, color, large, delay, silent = false, form) {
        if (shells.length >= 9) shells.shift();
        const arc = (serial++ % 2 ? 1 : -1) * (13 + (serial % 4) * 3);
        const flight = large ? 0.34 : 0.42;
        const size = (large ? 47 : 28) + (serial % 4) * 4;
        const stars = makeStars(large, size, end, form);
        shells.push({
            x,
            y,
            end,
            alt,
            color,
            large,
            age: -delay,
            arc,
            flight,
            size,
            silent,
            stars,
            form
        });
    }
    function pulse(x, strength, delay = 0) {
        if (waves.length >= 6) waves.shift();
        waves.push({ x, age: -delay, strength });
    }
    return {
        clear() {
            shells.length = waves.length = 0;
            count = undefined;
            time = next = serial = 0;
        },
        emit(x, y, kind, force, form, secret = false, hasRocket = kind === 10) {
            if (force < 0.3) return;
            pulse(x, Math.min(0.95, force * 0.67));
            if (force < 1) return;
            // 烟花筒的主火箭在物件前方绘制。这里只让灯火和水面随开花亮起。
            if (kind === 10 && form === undefined) {
                pulse(x + (195 - x) * 0.55, 1.35, timing.salute + 0.05);
                return;
            }
            const color =
                force >= 4 && form !== undefined
                    ? bloomColors[form]
                    : blastPalettes.lantern[kind]?.[1] || '#ffae42';
            const side = x > 195 ? 1 : -1;
            // 背景烟花让出主声，只有烟花筒参与引爆或全城庆典时才叠加升空声。
            const celebration = form === 5 || secret || (form === 3 && hasRocket);
            const silent = force >= 4 && form !== undefined && !celebration;
            const end = clamp((x - 44) / 302) * 302 + 44;
            launch(
                x,
                y,
                end,
                86 + (serial % 3) * 9,
                color,
                force >= 2,
                0,
                silent,
                form ?? outlines[kind]
            );
            if (force >= 2)
                launch(
                    x,
                    y,
                    195 - side * 117,
                    82,
                    form === 1 ? '#48edff' : '#ff6778',
                    false,
                    0.17,
                    silent
                );
            if (force >= 4) launch(x, y, 195 + side * 84, 70, '#ffd574', true, 0.33, silent);
            if (form === 3 && force >= 4) {
                launch(x, y, 193 + side * 141, 102, '#ff572c', false, 0.44, silent);
                launch(x, y, 195 - side * 148, 75, '#ff434d', false, 0.52, silent);
            }
            if (secret) {
                launch(x, y, 85, 51, '#5beaff', true, 0.26, true, 1);
                launch(x, y, 305, 51, '#fd8dff', true, 0.26, true, 1);
                launch(x, y, 195, 65, '#ffef92', true, 0.59, false, 5);
            }
            if (form === 5 && force >= 4) {
                launch(x, y, 61, 50, '#ffb328', true, 0.57);
                launch(x, y, 323, 70, '#ffeb92', true, 0.72);
            }
        },
        draw(ctx, layout, dt, energy, mode, background) {
            const h = layout.height,
                sy = h / 693;
            const victory = mode === 'victory';
            const lobby = mode === 'lobby';
            time += dt;
            const lamps = Math.floor(energy.progress * 12);
            if (count !== undefined && lamps > count && !victory) {
                play('light', lamps);
                pulse(195 + 169 * Math.cos(energy.angle), 1.05);
            }
            count = lamps;
            if ((lobby || victory) && time >= next) {
                const right = serial % 2 === 0;
                const x = right ? 310 : 61;
                const delay = next === 0 ? -0.52 : 0;
                launch(
                    x,
                    h * 0.19,
                    x + 10 * Math.cos(serial),
                    58 + (serial % 3) * 10,
                    right ? '#ffb43c' : '#ff6782',
                    true,
                    delay,
                    lobby || time > 3.5
                );
                if (!next || victory)
                    launch(
                        276,
                        h * 0.205,
                        right ? 352 : 76,
                        74,
                        '#ff7268',
                        false,
                        delay + 0.08,
                        true
                    );
                next = time + (victory ? 0.64 : 2.5);
            }
            ctx.save();
            drawBackdrop(ctx, layout, background);
            ctx.fillStyle = '#060c25';
            ctx.globalAlpha = lobby ? 0.04 : 0.18 * (1 - energy.progress) * (1 - energy.festival);
            fillSurface(ctx, layout);
            for (let i = waves.length - 1; i >= 0; i--) {
                waves[i].age += dt;
                if (waves[i].age > 1.8) waves.splice(i, 1);
            }
            // 灯窗和倒影跟随背景原画，升空轨迹仍从安全区内的爆点出发。
            ctx.save();
            if (layout.surface) {
                const { x, y, width, height } = layout.surface;
                ctx.translate(x, y);
                ctx.scale(width / 390, height / h);
            }
            lightTown(ctx, energy, h, time, waves, victory);
            lanterns(ctx, time, h, energy, victory);
            ctx.restore();
            ctx.globalCompositeOperation = 'lighter';
            for (let i = shells.length - 1; i >= 0; i--) {
                const s = shells[i];
                const before = s.age;
                s.age += dt;
                if (s.age > 2.1) {
                    shells.splice(i, 1);
                    continue;
                }
                const tier = s.large ? 2 : 1;
                if (!s.silent && before <= 0 && s.age > 0) play('rocket', tier);
                if (before < s.flight && s.age >= s.flight) {
                    pulse(s.end, s.large ? 1.13 : 0.58);
                    if (!s.silent) play('fireworks', tier);
                }
                flare(ctx, s, sy);
                if (victory) trail(ctx, s, sy);
            }
            ctx.restore();
        },
        trails(ctx, layout) {
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            for (const s of shells) trail(ctx, s, layout.height / 693);
            ctx.restore();
        }
    };
}
