import { createGame as start } from './index.js';
import { createFruitMeshes } from './render/fruitMeshes.js';

export function createGame(...args) {
    return start(...args, createFruitMeshes);
}
