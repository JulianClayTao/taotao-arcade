import { themes } from '../config/themes.js';
import { clearPercent } from '../utils/records.js';
import { game } from '../../../config/games.js';

const invites = {
    meadow: '萌爪森林，收好两只狗狗，第三只躲到哪儿了？',
    orchard: '第三块西瓜藏在哪？七个槽位，凑三个就消！',
    jade: '云海玉境，按住第三件玉雕，挑个爆点试试！',
    workshop: '机巧工坊，七格装零件，你会先拿哪一件？',
    lantern: '万家灯火，凑齐三盏宫灯，看看会炸出什么？'
};

// 只有实际对局的结算页可以带成绩，试招、预览与未打开的续局都使用主题邀请。
export function shareCard(state, includeResult) {
    const { theme, screen, board } = state;
    const name = themes[theme].name;
    let text = invites[theme];
    if (includeResult && screen === 'won') {
        text = name + '双关通关！本局最高 ' + state.best + ' 连爆，得分 ' + state.score;
    } else if (includeResult && (screen === 'lost' || screen === 'timeout')) {
        const percent = clearPercent(board);
        if (percent > 0)
            text = name + '第' + (board.level + 1) + '关清掉了 ' + percent + '%，你会怎么选？';
    }
    return {
        theme,
        title: '《' + game.title + '》' + text,
        imageUrl: 'assets/' + theme + 'Share.jpg'
    };
}
