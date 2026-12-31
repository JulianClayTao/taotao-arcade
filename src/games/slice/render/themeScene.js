import { toolX, center } from './layout.js';
import { box, line, oval, finish, gradient } from '../../../utils/canvas.js';

const turn = Math.PI * 2;

function glare(ctx, x, y, radius, color) {
    const light = ctx.createRadialGradient(x, y, 0, x, y, radius);
    light.addColorStop(0, color);
    light.addColorStop(1, color.slice(0, 7) + '00');
    ctx.fillStyle = light;
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

function leaf(ctx, x, y, angle, size) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.scale(size, size);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(10, -19, 35, -6);
    ctx.quadraticCurveTo(17, 13, 0, 0);
    finish(ctx, gradient(ctx, -10, 6, '#c8db49', '#247945'), '#205432', 0.7);
    line(ctx, [1, 0, 27, -5], '#f2ffc583', 1.2);
    ctx.restore();
}

function apple(ctx, x, y, scale) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    line(ctx, [0, 0, -5, -23], '#6f4917', 3);
    leaf(ctx, -4, -16, -0.22, 0.68);
    const blush = ctx.createRadialGradient(-8, -9, 0, 0, -2, 19);
    blush.addColorStop(0, '#ffb652');
    blush.addColorStop(0.65, '#ec481e');
    blush.addColorStop(1, '#a51520');
    ctx.beginPath();
    ctx.moveTo(0, -12);
    ctx.bezierCurveTo(-25, -28, -22, 20, -4, 16);
    ctx.bezierCurveTo(17, 24, 27, -25, 0, -12);
    finish(ctx, blush, '#992610', 1);
    oval(ctx, -9, -7, 2, 4, '#fff6bbcb', null, 0, 0.63);
    ctx.restore();
}

function orchard(ctx, { height, cy, ry }) {
    const horizon = cy + ry;
    const sky = gradient(ctx, 47, horizon, '#63c6e0', '#fff4c8');
    sky.addColorStop(0.27, '#c1f1f0');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 390, height);
    glare(ctx, 255, 96, 160, '#ffffdf');
    oval(ctx, 255, 96, 30, 30, '#fff9d3');
    for (let i = 0; i < 9; i++) {
        const x = 16 + ((i * 83) % 390);
        const y = 121 + 32 * Math.cos(i * 2.6);
        oval(ctx, x, y, 44, 8, '#fffce97a');
        oval(ctx, x + 3, y - 4, 23, 12, '#fffce962');
    }
    // 远山、成排果树和前景草坡逐层压暗，保留盘下文字的对比度。
    for (let i = 0; i < 4; i++) {
        const y = horizon - 252 + i * 72;
        ctx.beginPath();
        ctx.moveTo(0, height);
        for (let x = 0; x <= 390; x += 3) ctx.lineTo(x, y + 55 * Math.sin(x / 97 + i * 3.4));
        ctx.lineTo(390, height);
        finish(ctx, ['#91c7ae', '#61a98d', '#a8cb56', '#73a839'][i]);
    }
    ctx.fillStyle = gradient(ctx, horizon - 22, height, '#85aa30', '#10462d');
    ctx.fillRect(0, horizon - 22, 390, height - horizon + 22);
    for (let i = -6; i <= 6; i++) {
        const x = center + i * 42;
        ctx.beginPath();
        ctx.moveTo(center + i * 15, horizon - 36);
        ctx.quadraticCurveTo(x, horizon + 9, center + i * 217, height);
        finish(ctx, null, '#c7d55f5c', 10);
    }
    for (const side of [0, 1]) {
        ctx.save();
        if (side) {
            ctx.translate(390, 0);
            ctx.scale(-1, 1);
        }
        for (let i = 0; i < 7; i++) {
            const x = 11 + i * 24;
            const y = horizon - 18 - i * 3;
            const r = 32 - i * 3.1;
            line(ctx, [x, y, x + 4, y + r * 1.7], '#6e5126', r * 0.25);
            oval(ctx, x, y, r, r * 1.14, gradient(ctx, y - r, y + r, '#c5da50', '#267445'));
            for (let j = 0; j < 7; j++)
                oval(
                    ctx,
                    x + r * 0.79 * Math.sin(j * 2.5),
                    y + r * 0.76 * Math.cos(j * 4),
                    2,
                    2,
                    '#ff8b21'
                );
        }
        ctx.beginPath();
        ctx.moveTo(-40, 184);
        ctx.quadraticCurveTo(9, 62, 144, 18);
        finish(ctx, null, '#614523', 12);
        for (let i = 0; i < 27; i++) {
            const x = (i * 31) % 119;
            const y = 125 - x * 0.97 + 18 * Math.sin(i + side);
            oval(ctx, x, y, 33, 24, gradient(ctx, y - 24, y + 23, '#a5c849', '#20663c'));
            leaf(ctx, x, y + 4, Math.sin(i) + 0.48, 0.87);
        }
        apple(ctx, 34, 122 + side * 6, 1.1);
        apple(ctx, 94, 77, 0.76);
        for (let i = 0; i < 42; i++) {
            const x = (i * 17) % 94;
            const y = height - 12 - ((i * 43) % 131) + x;
            oval(ctx, x, y, 34, 21, '#105333');
            leaf(ctx, x, y, Math.sin(i) * 1.28 - 0.28, 1.4);
        }
        apple(ctx, 19, height - 37, 1.43);
        apple(ctx, 60, height - 6, 1.14);
        ctx.restore();
    }
    glare(ctx, 222, 59, 140, '#ffedaa70');
}

function basket(ctx) {
    oval(ctx, 0, 11, 193, 193, '#412b0f66');
    oval(ctx, 0, 7, 191, 192, gradient(ctx, -192, 204, '#8f5323', '#663712'), '#482707', 2);
    oval(ctx, 0, 0, 192, 192, gradient(ctx, -197, 197, '#ffe8a1', '#b76b25'), '#ffe5a8', 2);
    // 交织的柳条边和细布纹只在静态层绘制一次。
    for (let i = 0; i < 88; i++) {
        ctx.rotate(turn / 88);
        ctx.beginPath();
        ctx.moveTo(-8, -174);
        ctx.quadraticCurveTo(-9, -184, -2, -191);
        ctx.quadraticCurveTo(5, -193, 9, -190);
        ctx.lineTo(4, -175);
        finish(ctx, gradient(ctx, -192, -174, '#ffdf87', '#ab5d1b'), '#84461d', 1);
        line(ctx, [-4, -181, 0, -189, 5, -190], '#fff4bc9c', 1.25);
    }
    oval(ctx, 0, 0, 176, 176, '#74451e', '#ffeda2', 2);
    oval(ctx, 0, 0, 172, 172, gradient(ctx, -172, 171, '#20573c', '#419366'), '#d49334', 2);
    ctx.save();
    ctx.clip();
    ctx.rotate(0.63);
    for (let i = 0; i < 2; i++) {
        ctx.rotate(Math.PI / 2);
        for (let x = -168; x <= 168; x += 24) {
            ctx.fillStyle = '#dbeda113';
            ctx.fillRect(x, -172, 11, 344);
            ctx.fillStyle = '#fff8bf14';
            ctx.fillRect(x + 14, -172, 1, 344);
        }
    }
    const rim = ctx.createRadialGradient(0, 14, 115, 0, 0, 174);
    rim.addColorStop(0, '#193b1600');
    rim.addColorStop(0.81, '#082d2266');
    rim.addColorStop(1, '#062218bf');
    oval(ctx, 0, 0, 175, 175, rim);
    ctx.restore();
    for (let i = 0; i < 4; i++) {
        ctx.rotate(Math.PI / 2);
        for (const side of [-1, 1]) leaf(ctx, 0, -182, side > 0 ? 0.18 : 3.23, 0.72);
        for (let j = 0; j < 5; j++) {
            const a = (turn * j) / 5;
            oval(ctx, 6 * Math.sin(a), -182 + 6 * Math.cos(a), 4.4, 5, '#fffce1', '#ce8935', 0.6);
        }
        oval(ctx, 0, -182, 4, 4, '#ffb61c', '#ee8e16', 1);
    }
}

function bolt(ctx, x, y) {
    oval(ctx, x, y, 5.3, 5.3, '#081522', '#788ba2', 1);
    oval(ctx, x, y - 0.9, 4, 4, gradient(ctx, y - 5, y + 3, '#eff9fa', '#637987'));
    line(ctx, [x - 2.2, y + 1.2, x + 2.2, y - 2.6], '#142d44', 1.4);
}

function wheel(ctx, x, y, radius, count) {
    ctx.save();
    ctx.translate(x, y);
    const copper = gradient(ctx, -radius, radius, '#ffa736', '#4e2a11');
    ctx.beginPath();
    for (let i = 0; i < count; i++) {
        ctx.rotate(turn / count);
        const w = (Math.PI * radius) / count;
        ctx.lineTo(-w, -radius * 0.84);
        ctx.lineTo(-w * 0.59, -radius * 0.84);
        ctx.lineTo(-w * 0.39, -radius);
        ctx.lineTo(w * 0.39, -radius);
        ctx.lineTo(w * 0.59, -radius * 0.84);
    }
    ctx.closePath();
    finish(ctx, copper, '#ffc977', 0.8);
    oval(ctx, 0, 0, radius * 0.67, radius * 0.67, '#102236', '#67361b', 2);
    for (let i = 0; i < 3; i++) {
        ctx.rotate(turn / 6);
        line(ctx, [0, -radius * 0.73, 0, radius * 0.73], '#b87631', radius * 0.17);
    }
    oval(ctx, 0, 0, radius * 0.34, radius * 0.34, copper, '#f6bc66', 1);
    bolt(ctx, 0, 0);
    ctx.restore();
}

function workshop(ctx, { height, cy, ry, trayY }) {
    ctx.fillStyle = gradient(ctx, 0, height, '#112c4f', '#071324');
    ctx.fillRect(0, 0, 390, height);
    for (let y = 42; y < height; y += 38) {
        for (let x = 5; x < 410; x += 103) {
            box(ctx, x, y, 99, 34, 3, gradient(ctx, y, y + 34, '#203953', '#142e49'), '#081421', 1);
            line(ctx, [x + 3, y + 2, x + 96, y + 2], '#3d5267', 1);
        }
    }
    for (const side of [-1, 1]) {
        const x = center + side * 126;
        for (const [offset, ink] of [
            [0, '#ea9a47'],
            [17, '#72b6c9']
        ]) {
            const px = x + offset;
            const pipe = ctx.createLinearGradient(px - 8, 0, px + 8, 0);
            pipe.addColorStop(0, '#142333');
            pipe.addColorStop(0.43, ink);
            pipe.addColorStop(1, '#081820');
            ctx.fillStyle = pipe;
            ctx.fillRect(px - 8, 48, 16, height - 48);
            for (let y = 65; y < height; y += 72)
                box(ctx, px - 10, y, 20, 10, 1.4, pipe, '#0a1c31', 1.3);
        }
        for (const y of [63, cy - ry - 20, trayY + 52]) {
            const led = center + side * 85;
            box(ctx, led - 12, y, 24, 5, 2, '#4df6ff', '#041629', 2);
            glare(ctx, led, y, 23, '#11eefa54');
        }
        const xEdge = center + side * 183;
        wheel(ctx, xEdge, 101, 56, 16);
        wheel(ctx, xEdge - 54 * side, 171, 37, 13);
        wheel(ctx, xEdge, cy + ry + 5, 68, 18);
        wheel(ctx, xEdge - 61 * side, height - 5, 35, 12);
        wheel(ctx, xEdge, height - 20, 29, 10);
    }
    for (const y of [59, cy + ry + 45]) {
        glare(ctx, 196, y, 180, '#2796f138');
    }
}

function steel(ctx) {
    const reflection = ctx.createLinearGradient(-152, -114, 163, 117);
    const stops = ['#6b8baf', '#d9eef5', '#456784', '#98b5d5', '#304064', '#aec8d5', '#416482'];
    stops.forEach((color, i) => reflection.addColorStop(i / (stops.length - 1), color));
    oval(ctx, 0, 10, 193, 194, '#050d19b8');
    oval(ctx, 0, 5, 192, 192, '#21344c', '#4e6a8c', 2);
    oval(ctx, 0, 0, 192, 192, reflection, '#c5e4f7', 1.4);
    oval(ctx, 0, 0, 188, 188, '#152e47', '#203244', 2);
    oval(ctx, 0, 0, 184, 184, reflection, '#d2dbde', 1);
    oval(ctx, 0, 0, 174, 174, '#0e1f35', '#122540', 1.5);
    const surface = ctx.createRadialGradient(0, 24, 0, 0, 0, 171);
    surface.addColorStop(0, '#264b6a');
    surface.addColorStop(0.86, '#153049');
    surface.addColorStop(1, '#051421');
    oval(ctx, 0, 0, 170, 170, surface, '#47d9e7', 1.2);
    ctx.save();
    ctx.clip();
    for (let i = -160; i < 170; i += 20) {
        line(ctx, [-170, i, 170, i], '#7ebace19', 1);
        line(ctx, [i, -170, i, 170], '#7ebace19', 1);
    }
    for (const r of [31, 40, 89, 132, 144, 159]) oval(ctx, 0, 0, r, r, null, '#6ea4c330', 1);
    ctx.restore();
    for (let i = 0; i < 16; i++) {
        ctx.rotate(turn / 16);
        bolt(ctx, 0, -180);
        ctx.beginPath();
        ctx.arc(0, 0, 186, -1.515, -1.235);
        finish(ctx, null, i % 4 === 0 ? '#ffad3f' : '#54edfc', 2.4);
        for (let k = 0; k < 6; k++) {
            const x = 13 + 7 * k;
            const y = -Math.sqrt(180 ** 2 - x ** 2);
            line(ctx, [x - 1.3, y - 3, x + 1.3, y + 3], '#142a415e', 2);
        }
    }
}

function deck(ctx, layout, machine) {
    const { trayY: y } = layout;
    const pale = machine ? '#a1d9ec' : '#ffe495';
    const plate = gradient(
        ctx,
        y - 34,
        y + 35,
        machine ? '#637d99' : '#f0b85e',
        machine ? '#23334a' : '#995324'
    );
    box(ctx, 13, y - 30, 364, 70, 13, '#0715207a');
    box(ctx, 14, y - 34, 362, 68, 12, plate, '#131b20', 1.6);
    box(ctx, 16, y - 32, 358, 64, 10, null, pale, 1.15);
    for (let i = -3; i <= 3; i++) {
        const x = center + i * 45;
        const inset = gradient(
            ctx,
            y - 26,
            y + 28,
            machine ? '#010915' : '#3c2012',
            machine ? '#143353' : '#925524'
        );
        box(ctx, x - 21, y - 26, 42, 54, 6, inset, pale, 1.2);
        box(ctx, x - 21, y - 27, 42, 54, 6, null, '#131920', 1.8);
        if (machine) line(ctx, [x - 8, y + 25, x + 8, y + 25], '#4bddf0', 1.2);
        else line(ctx, [x - 9, y - 23, x + 9, y - 23], '#281003', 1.4);
    }
    for (const x of [27, 363]) {
        if (machine) {
            bolt(ctx, x, y - 18);
            bolt(ctx, x, y + 18);
            box(ctx, x - 2, y - 7, 4, 14, 2, '#ffa742');
        } else {
            leaf(ctx, x, y, 1.67, 0.58);
            leaf(ctx, x, y, -1.39, 0.58);
        }
    }
}

function panel(ctx, level, machine) {
    const pale = machine ? '#b0edff' : '#fff5be';
    const ink = gradient(
        ctx,
        0,
        46,
        machine ? '#253f5b' : '#327452',
        machine ? '#0a1830' : '#15372e'
    );
    ctx.fillStyle = ink;
    ctx.fillRect(0, 0, 390, 46);
    line(ctx, [0, 44, 390, 44], machine ? '#7bb9da' : '#ffc15e', 2);
    if (machine) {
        ctx.fillStyle = '#152332';
        ctx.fillRect(77, 46, 236, 7);
        ctx.beginPath();
        for (let i = 0; i < 17; i++) {
            const x = 77 + i * 14;
            ctx.moveTo(x, 46);
            ctx.lineTo(x + 6, 46);
            ctx.lineTo(x + 12, 53);
            ctx.lineTo(x + 6, 53);
            ctx.closePath();
        }
        finish(ctx, '#ffaf47');
    }
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';
    ctx.fillStyle = pale;
    ctx.font = 'bold 25px KaiTi, STKaiti, serif';
    ctx.fillText('碰局', 38, 21);
    ctx.font = 'bold 16px "Microsoft YaHei",sans-serif';
    ctx.fillText('第 ' + (level + 1) + ' 关', center, 20);
    oval(ctx, 366, 20, 15, 15, '#0e263b', pale, 1.4);
    for (const x of [363, 369]) line(ctx, [x, 14, x, 26], pale, 2.6);
}

export function drawStage(ctx, level, layout, theme) {
    const machine = theme === 'workshop';
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, 390, layout.height);
    ctx.clip();
    if (machine) workshop(ctx, layout);
    else orchard(ctx, layout);
    ctx.save();
    ctx.translate(center, layout.cy);
    ctx.scale(1, layout.ry / 192);
    if (machine) steel(ctx);
    else basket(ctx);
    ctx.restore();
    panel(ctx, level, machine);
    deck(ctx, layout, machine);
    for (let i = 0; i < 3; i++) {
        const x = toolX(i);
        const y = layout.toolY;
        oval(ctx, x, y + 3, 27, 27, '#04221aa3');
        oval(
            ctx,
            x,
            y,
            27,
            27,
            machine ? '#3b6685' : '#945426',
            machine ? '#90dbe6' : '#ffe494',
            1.5
        );
    }
    ctx.restore();
}

// 动态层只画盘外的光点，避开牌面和翻牌记忆区。
export function drawAtmosphere(ctx, layout, theme, time) {
    ctx.save();
    if (theme === 'orchard') {
        const top = layout.cy - layout.ry;
        for (let i = 0; i < 22; i++) {
            const x = 10 + ((i * 137) % 366) + Math.sin(i + time * 0.64) * 8;
            const y = 54 + ((i * 19 + time * (4 + (i % 7))) % (top - 45));
            ctx.globalAlpha = 0.48 + 0.46 * Math.cos(i + time * 1.8);
            oval(ctx, x, y, 0.9 + (i % 3), 0.9 + (i % 3), '#fffbcf');
        }
    } else {
        for (const side of [-1, 1]) {
            const x = center + side * 85;
            const y = layout.cy - layout.ry - 17;
            ctx.globalAlpha = 0.55 + 0.44 * Math.sin(time * 3.3 + side);
            glare(ctx, x, y, 20, '#84ffff');
            line(ctx, [x - 10, y, x + 10, y], '#edffff', 2.6);
        }
    }
    ctx.restore();
}
