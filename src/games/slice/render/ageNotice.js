import { center } from './layout.js';
import { game } from '../../../config/games.js';
import { box, line, oval, label, gradient } from '../../../utils/canvas.js';

const advice = [
    '抵制不良游戏，拒绝盗版游戏。',
    '注意自我保护，谨防受骗上当。',
    '适度游戏益脑，沉迷游戏伤身。',
    '合理安排时间，享受健康生活。'
];
const badgeX = 300;
const badgeY = 34;
const badgeWidth = 30;
const welcomeBadgeX = 78;
const noticeHeight = 135;
const noticeBottom = 92;
const detailsHeight = 344;

export function ageBadgeAt(x, y) {
    return Math.abs(x - badgeX) <= 26 && Math.abs(y - badgeY) <= 30;
}

export function drawAgeBadge(ctx, image, x = badgeX, y = badgeY, width = badgeWidth) {
    const height = width * (183 / 144);
    ctx.drawImage(image, x - width / 2, y - height / 2, width, height);
}

export function welcomeAt(x, y, height, details) {
    if (Math.abs(y - height + 48) <= 32 && Math.abs(x - center) <= 134) {
        return details ? 'back' : 'enter';
    }
    if (details) return null;
    const mid = height - noticeBottom - noticeHeight / 2;
    if (Math.abs(x - welcomeBadgeX) <= 43 && Math.abs(y - mid) <= 62) return 'age';
    return null;
}

function paperPanel(ctx, height, style) {
    const { rim, paper, shade } = style;
    const fill = gradient(ctx, 0, height, paper + 'ed', shade + 'df');
    ctx.save();
    ctx.shadowColor = '#34150630';
    ctx.shadowBlur = 8;
    ctx.shadowOffsetY = 3;
    box(ctx, 33, 0, 324, height, 18, fill, rim + '55', 1);
    ctx.restore();
}

function drawAdvice(ctx, x, y, style) {
    label(ctx, '健康游戏忠告', x, y, 16, style.ink, 700);
    for (const side of [-1, 1]) {
        line(ctx, [x + side * 58, y, x + side * 90, y], style.trim, 1.5);
        oval(ctx, x + side * 58, y, 2, 2, style.rim);
    }
    advice.forEach((sentence, i) => {
        label(ctx, sentence, x + 4, y + 25 + i * 20, 13, style.ink, 400);
    });
}

function drawDetails(ctx, rating, style) {
    const { ink, trim } = style;
    drawAgeBadge(ctx, rating, 85, 41, 42);
    label(ctx, '适合 ' + game.ageRating + ' 周岁及以上用户', 225, 29, 16, ink, 700);
    label(ctx, '建议未成年人在家长监护下游戏', 225, 53, 13, ink, 400);
    line(ctx, [56, 81, 334, 81], trim, 1);
    const lines = [
        '本游戏为休闲消除游戏。收集三个相同物件',
        '即可消除，搭配不同物件可触发组合技能。',
        '游戏不含聊天、交易和充值功能。',
        '请按微信平台要求完成实名认证。未成年人',
        '仅可在周五、周六、周日及法定节假日的',
        '晚 8 点至 9 点游戏，请合理安排休息。'
    ];
    ctx.save();
    ctx.fillStyle = ink;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = '400 13px "Microsoft YaHei", "PingFang SC", sans-serif';
    lines.forEach((text, i) => ctx.fillText(text, 64, 100 + i * 19 + (i >= 3 ? 8 : 0)));
    ctx.restore();
    line(ctx, [56, 221, 334, 221], trim, 1);
    drawAdvice(ctx, center, 242, style);
}

export function drawAgeNotice(ctx, layout, rating, style, details) {
    const height = details ? detailsHeight : noticeHeight;
    ctx.save();
    ctx.translate(0, layout.height - height - noticeBottom);
    paperPanel(ctx, height, style);
    if (details) {
        drawDetails(ctx, rating, style);
    } else {
        const mid = height / 2;
        drawAgeBadge(ctx, rating, welcomeBadgeX, mid - 10, 46);
        label(ctx, '查看详情 ›', welcomeBadgeX, mid + 34, 12, style.ink, 500);
        line(ctx, [123, mid - 42, 123, mid + 42], style.trim, 1);
        drawAdvice(ctx, 240, 24, style);
    }
    ctx.restore();
}
