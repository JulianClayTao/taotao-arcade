import test from 'node:test';
import assert from 'node:assert/strict';

import { includeSliceAsset } from '../scripts/build.js';
import { themes } from '../src/games/slice/config/themes.js';
import { createJadeAudio } from '../src/games/slice/utils/jadeAudio.js';

test('碰局微信素材排除旧音效和开发者配置，保留四主题实际加载的音效', () => {
    for (const name of [
        'lanternHit.wav',
        'lanternSlam.wav',
        'lanternCrackle.wav',
        'project.config.json',
        'project.private.config.json',
        'local/Project.backup.JSON'
    ]) {
        assert.equal(includeSliceAsset('assets/' + name), false, name);
    }
    for (const theme of Object.keys(themes)) {
        createJadeAudio((path) => {
            assert.ok(includeSliceAsset(path), theme + ' 需要 ' + path);
        }, theme);
    }
    assert.ok(includeSliceAsset('assets/lanternTitle.webp'));
});
