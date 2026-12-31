import { themes } from '../config/themes.js';

function chainGoal(theme) {
    return theme === 'jade' || theme === 'lantern';
}

export function newMission() {
    return { kinds: new Set(), marked: new Set(), picked: new Set(), chain: 0 };
}

export function progress(theme, mission) {
    if (theme === 'orchard') return mission.kinds.size;
    if (theme === 'workshop' || theme === 'meadow') return mission.picked.size;
    return mission.chain;
}

// 撤回沿用旧快照。只记录当前主题的操作，换主题保留各自进度。
export function advance(theme, mission, result) {
    const steps = result.steps;
    const tile = steps[0].tile;
    const cleared = steps[0].pair.length > 0;
    const next = { ...mission };
    if (chainGoal(theme) && cleared) next.chain = Math.max(mission.chain, steps.length);
    if (theme === 'orchard' && cleared) {
        next.kinds = new Set(mission.kinds);
        for (const step of steps) next.kinds.add(step.tile.kind);
    }
    if (theme === 'workshop' && tile.hidden === 2 && mission.marked.has(tile.id)) {
        next.picked = new Set(mission.picked).add(tile.id);
    }
    // 连爆和技能真正打开的袋子都计入，同一玩偶重新被盖住后不重复计数。
    if (theme === 'meadow' && cleared) {
        next.picked = new Set(mission.picked);
        for (const step of steps) {
            for (const id of step.flipped) next.picked.add(id);
        }
    }

    // 只有仍然反扣、且没有被洗牌改图案的记忆牌有效。
    if (theme === 'workshop' && cleared) {
        const marked = new Set(mission.marked);
        for (const step of steps) {
            for (const id of step.flipped) marked.delete(id);
            if (step.glimpse != null) marked.add(step.glimpse);
        }
        next.marked = marked;
    }
    return next;
}

export function missionText(state) {
    if (state.earned) return '';
    const { task, target, reward } = themes[state.theme];
    const count = progress(state.theme, state.mission);
    const meter = chainGoal(state.theme) ? '' : '  ' + count + '/' + target;
    return task + meter + '  ·  奖励' + reward + ' +1';
}
