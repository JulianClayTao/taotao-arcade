import { readChallenge } from '../utils/challengeSave.js';

const backupSlot = ':backup';

function revision(data) {
    return Number.isSafeInteger(data?.revision) && data.revision > 0 ? data.revision : 0;
}

// 两个槽只在关键节点同步。正常行棋每次写主档，主档拒写时改写备用槽。
export function createGameSave(storage) {
    const primary = storage.load();
    const backup = storage.load(backupSlot);
    let latest = primary;
    let sequence = Math.max(revision(primary), revision(backup));
    if (revision(backup) > revision(primary)) latest = backup;
    let checkpoint = readChallenge(latest?.challenge);
    if (!checkpoint && latest?.challenge && latest !== backup && revision(backup) === sequence) {
        // 只接受同一批次的替补盘面，不让过期存档复活已经结束的一局。
        checkpoint = readChallenge(backup?.challenge);
        if (checkpoint) latest = { ...latest, challenge: backup.challenge };
    }
    let needsBackup = false;

    function write(data, critical) {
        const next = { ...data, revision: ++sequence };
        const written = storage.save(next) !== false;
        needsBackup ||= critical;
        if (written && !needsBackup) return true;
        const backed = storage.save(next, backupSlot) !== false;
        needsBackup = !written && !backed;
        return written || backed;
    }

    return { saved: latest, checkpoint, write };
}
