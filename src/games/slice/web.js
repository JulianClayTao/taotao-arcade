import { createGame as start } from './index.js';
import { createTiles } from './render/tiles.js';
import { createFruitMeshes } from './render/fruitMeshes.js';

export function createGame(...args) {
    return start(...args, createTiles, createFruitMeshes);
}
