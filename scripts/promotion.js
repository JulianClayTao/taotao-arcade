import sharp from 'sharp';
import { join } from 'node:path';
import { loadImage, createCanvas } from '@napi-rs/canvas';
import { mkdir, copyFile, writeFile } from 'node:fs/promises';

import { game } from '../src/config/games.js';
import { box, oval, label, gradient } from '../src/utils/canvas.js';
import { setup, resolve, previewBlast } from '../src/games/slice/utils/board.js';
import { levels } from '../src/games/slice/config/levels.js';
import { skills } from '../src/games/slice/config/skills.js';
import { themes } from '../src/games/slice/config/themes.js';
import { measure, positions } from '../src/games/slice/render/layout.js';
import { createProduce } from '../src/games/slice/render/produce.js';
import { drawProduce } from '../src/games/slice/render/fruitBook.js';
import { createResonance } from '../src/games/slice/render/resonance.js';
import { drawOpening, drawOrchard } from '../src/games/slice/render/fruitScene.js';
import { createLanternSky } from '../src/games/slice/render/lanternSky.js';
import { glint } from '../src/games/slice/render/motifBurst.js';
import { drawLogo } from '../src/games/slice/services/themeImages.js';

const assets = 'src/games/slice/assets';
const output = join('dist', game.title + '-首发素材');
const designs = {
    orchard: {
        file: '01-晴日果园',
        title: '凑三个就爆',
        sub: '七个槽位，下一格留给谁？',
        bottom: '找出第三颗草莓',
        items: [4, 4, 4],
        ink: '#71300a',
        base: '#ed4802',
        gold: '#ffcc2e'
    },
    jade: {
        file: '02-云海玉境',
        title: '爆点选哪儿？',
        sub: '按住第三件，预览爆炸范围',
        bottom: '松手引爆，翻开玉匣',
        ink: '#003e42',
        base: '#04795d',
        gold: '#70eed2'
    },
    lantern: {
        file: '03-万家灯火',
        title: '满城花火',
        sub: '三种年货各消一组，点亮夜空',
        bottom: '解锁隐藏组合技',
        items: skills.lantern.secret.kinds,
        ink: '#66102e',
        base: '#af180f',
        gold: '#ffbd35'
    },
    workshop: {
        file: '04-机巧工坊',
        title: '只剩一格！',
        sub: '三对零件，选谁先出局？',
        bottom: '挑对零件，触发连爆',
        ink: '#102353',
        base: '#125bbe',
        gold: '#64ddff'
    },
    meadow: {
        file: '05-萌爪森林',
        title: '森林巡游',
        sub: '白兔、熊猫和狐狸，各消一组',
        bottom: '召集你的森林伙伴',
        items: skills.meadow.legend,
        ink: '#113d32',
        base: '#16745c',
        gold: '#ffd886'
    }
};
const width = 390;
const height = 694;
const cx = width / 2;

async function scene(theme) {
    const config = themes[theme];
    const load = (name) => loadImage(join(assets, name + '.webp'));
    const lantern = theme === 'lantern';
    const art = {
        theme,
        hall: await load(config.hall),
        table: await load(config.table),
        cover: await load(config.coverAtlas),
        produce: await load(config.atlas),
        logo: await load(theme + 'Title'),
        energy: { angle: 0, progress: 0, power: 0, time: 1.6, festival: 0 },
        resonance: lantern ? createLanternSky(() => {}) : createResonance(theme)
    };
    if (lantern) {
        art.energy.lamp = await load('silkLamp');
        art.energy.panel = await load('plumPanel');
    }
    return { art, produce: createProduce(createCanvas, art, null), design: designs[theme] };
}

function frame(scale, h = height) {
    const canvas = createCanvas(width * scale, h * scale);
    const ctx = canvas.getContext('2d');
    ctx.scale(scale, scale);
    ctx.lineCap = ctx.lineJoin = 'round';
    ctx.imageSmoothingQuality = 'high';
    return ctx;
}

function opening(ctx, { art, produce }, h, top) {
    const layout = measure(
        { width, height: h, left: 0, right: 0, top: 0, bottom: 0 },
        0,
        0,
        art.theme
    );
    layout.height = h;
    ctx.save();
    ctx.translate(0, top);
    drawOpening(
        ctx,
        layout,
        art,
        produce,
        setup(0, () => 0),
        1.6,
        null,
        1,
        0.22
    );
    ctx.restore();
}

// 按新手引导真实拿取六件物件，在第七件按下时定格。复用关卡计算的爆点和槽位。
function playScene(ctx, { art, produce }) {
    const view = { width, height, top: 0, bottom: 0, left: 0, right: 0 };
    const layout = measure(view, 0.61, 0, art.theme);
    const route = levels[0].opening;
    let board = setup(0, () => 0);
    for (const id of route.slice(0, -1)) board = resolve(board, id).board;
    const target = board.tiles.find((tile) => tile.id === route[route.length - 1]);
    const preview = previewBlast(board, target);
    const state = { theme: art.theme, board, practice: true, left: null, pouring: 1 };
    // 将上方操作栏换成宣传标题，保留器皿、物件、瞄准圈和底部七格的真实相对位置。
    const cutoff = 82;
    const top = 148;
    const table = art.table;
    ctx.drawImage(table, 0, 0, table.width, (table.height * cutoff) / height, 0, 0, width, top);
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, top, width, height - top);
    ctx.clip();
    ctx.translate(0, top - cutoff);
    drawOrchard(
        ctx,
        state,
        layout,
        art,
        produce,
        positions(board, layout),
        1.5,
        preview,
        null,
        0.08
    );
    ctx.restore();
}

function headline(ctx, design) {
    const { ink, base, gold, title } = design;
    ctx.save();
    ctx.translate(cx, 67);
    ctx.rotate(-0.045);
    const size = title.length > 5 ? 53 : 64;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '900 ' + size + 'px "HarmonyOS Sans SC", "Microsoft YaHei", sans-serif';
    ctx.shadowColor = '#23160b70';
    ctx.shadowOffsetY = 8;
    ctx.shadowBlur = 10;
    for (const [color, stroke, y] of [
        [ink, 12, 5],
        ['#fff3bf', 10, 0],
        [base, 6, 0],
        [ink, 2, 1]
    ]) {
        ctx.lineWidth = stroke;
        ctx.strokeStyle = color;
        ctx.strokeText(title, 0, y);
        ctx.shadowColor = 'transparent';
    }
    const paint = gradient(ctx, -23, 24, '#fffef6', gold);
    paint.addColorStop(0.43, '#fff9cc');
    ctx.fillStyle = paint;
    ctx.fillText(title, 0, 0);
    ctx.restore();
    caption(ctx, design);
}

function caption(ctx, { sub, ink }) {
    const w = sub.length * 16 + 42;
    box(ctx, cx - w / 2, 116, w, 32, 16, ink + 'eb', '#ffefb4', 1.25);
    label(ctx, sub, cx, 132, 16, '#fff8da', 800);
    for (const s of [-1, 1]) glint(ctx, cx + (w / 2 - 12) * s, 132, 3, 5, '#ffd780');
}

function trio(ctx, { art, design }) {
    const { ink, gold, items, bottom } = design;
    ctx.save();
    ctx.translate(cx, 580);
    for (let i = -1; i <= 1; i++) {
        const x = i * 102;
        if (i !== 1) label(ctx, '+', x + 51, 1, 27, '#ffefad', 900);
        ctx.save();
        ctx.shadowColor = ink + 'be';
        ctx.shadowBlur = 10;
        ctx.shadowOffsetY = 4;
        oval(ctx, x, 0, 38, 38, gradient(ctx, -36, 36, '#fffbe7', '#ffc45e'), gold, 2);
        ctx.restore();
        oval(ctx, x, 0, 35, 35, null, '#fffde4', 1.6);
        drawProduce(ctx, art.produce, items[i + 1], x, -3, 72);
        glint(ctx, x + 26, -27, 6, 10, '#ffffff');
    }
    ctx.shadowColor = ink;
    ctx.shadowBlur = 8;
    ctx.shadowOffsetY = 2;
    label(ctx, bottom, 0, 70, 23, '#fffde5', 900);
    ctx.restore();
}

function poster(data, branded) {
    const ctx = frame(3);
    const { design, art } = data;
    if (design.items) opening(ctx, data, art.theme === 'orchard' ? 832 : 788, 0);
    else playScene(ctx, data);
    if (branded) {
        drawLogo(ctx, art.logo, cx, 65, 298);
        caption(ctx, design);
    } else headline(ctx, design);
    if (design.items) {
        ctx.fillStyle = gradient(ctx, 485, height, design.ink + '00', design.ink + 'dd');
        ctx.fillRect(0, 485, width, height - 485);
        trio(ctx, data);
    } else {
        label(ctx, design.bottom, cx, 566, 19, design.ink, 900);
    }
    return ctx.canvas;
}

function card(data) {
    const ctx = frame(3, 312);
    opening(ctx, data, 552, data.art.theme === 'lantern' ? -44 : -34);
    drawLogo(ctx, data.art.logo, cx, 43, 236);
    return ctx.canvas;
}

// 微信竖排宣传位按 100 KB 限制导出，分享小图单独编码，不将高清海报塞进包内。
async function jpeg(canvas, w, h, limit) {
    const source = sharp(canvas.toBuffer('image/png')).resize(w, h, { fit: 'fill' });
    for (let quality = 92; quality >= 36; quality -= 3) {
        const bytes = await source.jpeg({ quality, mozjpeg: true }).toBuffer();
        if (bytes.length < limit) return bytes;
    }
    throw new Error('宣传素材超出体积限制');
}

async function overview(prints, posters, cards) {
    const columns = Object.entries(designs);
    const canvas = createCanvas(72 + columns.length * 258, 1488);
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#101932';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    box(ctx, 42, 35, 6, 34, 3, '#ffd471');
    label(ctx, game.title, 147, 52, 32, '#fff7e7', 900);
    label(ctx, '首发素材总览', 337, 53, 22, '#cedbf6');
    for (const [i, [theme]] of columns.entries()) {
        label(ctx, '0' + (i + 1) + '    ' + themes[theme].name, 165 + i * 258, 115, 20, '#ffd471');
    }
    const rows = [
        [prints, '竖版宣传图', '506 × 900', 184, 437],
        [posters, '高清海报', '1080 × 1920', 697, 437],
        [cards, '好友分享卡', '500 × 400', 1210, 197]
    ];
    for (const [folder, title, size, y, h] of rows) {
        box(ctx, 42, y - 41, canvas.width - 84, 29, 7, '#243253');
        label(ctx, title, 119, y - 26, 18, '#e5edff');
        label(ctx, size, canvas.width - 124, y - 26, 16, '#c6d8f8');
        for (const [i, [, design]] of columns.entries()) {
            const art = await loadImage(join(folder, design.file + '.jpg'));
            ctx.drawImage(art, 42 + 258 * i, y, 246, h);
        }
    }
    label(
        ctx,
        '推荐展示顺序     01 晴日果园     /     02 云海玉境     /     03 万家灯火',
        canvas.width / 2,
        1446,
        19,
        '#ffe4a8'
    );
    await writeFile(join(output, '素材总览.jpg'), canvas.toBuffer('image/jpeg', 93));
}

async function run() {
    const prints = join(output, '竖版宣传图');
    const cards = join(output, '好友分享卡');
    const posters = join(output, '高清海报');
    for (const folder of [prints, cards, posters]) await mkdir(folder, { recursive: true });
    for (const [theme, design] of Object.entries(designs)) {
        const data = await scene(theme);
        const file = design.file + '.jpg';
        const small = await jpeg(card(data), 500, 400, 58000);
        await writeFile(join(assets, theme + 'Share.jpg'), small);
        await writeFile(join(cards, file), small);
        const promo = await jpeg(poster(data, false), 506, 900, 99000);
        await writeFile(join(prints, file), promo);
        const large = await jpeg(poster(data, true), 1080, 1920, 950000);
        await writeFile(join(posters, file), large);
        data.produce.dispose();
        console.log(file, '宣传图', promo.length, '分享卡', small.length, '海报', large.length);
    }
    await copyFile('docs/首发文案.txt', join(output, '首发文案.txt'));
    await overview(prints, posters, cards);
}

await run();
