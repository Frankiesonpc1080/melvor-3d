import * as T from 'three';
import { ITEMS } from '../data/gameData.js';
import { itemModel } from './ItemModels.js';
import { detail } from './Art.js';

const oak = 0x633d32,
  cedar = 0xb1703d,
  iron = 0x354054,
  brass = 0xf1b840;
export function stock(parent, kind) {
  function put(id, x, y, z, size, yaw = 0) {
    const model = itemModel(ITEMS[id]);
    model.rotation.y += yaw;
    const box = new T.Box3().setFromObject(model, true);
    const mid = box.getCenter(new T.Vector3());
    const scale = size / box.getSize(new T.Vector3()).y;
    model.scale.setScalar(scale);
    model.position.set(x - mid.x * scale, y - box.min.y * scale, z - mid.z * scale);
    parent.add(model);
  }
  detail(parent, (add) => {
    const beam = (...args) => add('box', ...args);
    const sides = [-1, 1];
    function crate(x, z, w) {
      for (const s of sides) {
        for (const t of sides) beam(oak, x + s * w * 0.45, 0.36, z + t * 0.39, 0.11, 0.72, 0.11);
        for (let i = 0; i < 3; i++) {
          beam(cedar, x, 0.12 + i * 0.21, z + s * 0.43, w, 0.17, 0.07);
          beam(cedar, x + s * w * 0.48, 0.12 + i * 0.21, z, 0.07, 0.17, 0.84);
        }
      }
      beam(oak, x, 0.45, z, w, 0.11, 0.86);
    }
    if (kind === 'shop') {
      crate(-1.87, 0.24, 1.23);
      for (let i = 0; i < 4; i++)
        put(
          i % 2 ? 'apple' : 'tomatoes',
          -2.13 + (i % 2) * 0.45,
          0.49,
          0.06 + Math.floor(i / 2) * 0.38,
          0.53,
        );
      ['bread', 'carrot', 'cheese', 'apple'].forEach((id, i) => put(id, -0.76 + i * 0.49, 0.9, 0.14, 0.43));
      for (let i = 0; i < 8; i++) {
        const x = i * 0.31 - 1.09;
        add('cone', i % 2 ? 0xffeed0 : 0xac2c40, x, 1.94, 1, 0.33, 0.23, 0.15, Math.PI);
      }
    } else if (kind === 'smithing') {
      crate(-1.82, -0.68, 1.36);
      put('iron_bar', -1.82, 0.5, -0.68, 0.56);
      put('gold_bar', 0.54, 1.71, 0.39, 0.33);
      put('bronze_bar', -0.5, 1.71, 0.39, 0.33);
      for (const s of sides) beam(iron, s * 1.01, 0.9, 0.79, 0.19, 1.81, 0.22);
    } else if (kind === 'herblore') {
      for (const s of sides) {
        beam(oak, -1.45 + s * 1.24, 1.23, -1.42, 0.16, 2.46, 0.17);
        add('gem', brass, -1.45 + s * 1.24, 2.56, -1.42, 0.32, 0.52, 0.32);
      }
      const goods = [
        'bird_nest_potion_i',
        'garum_herb',
        'melee_evasion_potion_i',
        'mantalyme_herb',
        'barrier_touch_potion_i',
        'lemontyle_herb',
        'ranged_assistance_potion_i',
        'melee_accuracy_potion_i',
      ];
      for (let row = 0; row < 2; row++) {
        const y = 0.71 + row * 0.94;
        beam(cedar, -1.45, y, -1.42, 2.74, 0.15, 0.71);
        for (let i = 0; i < 4; i++) put(goods[row * 4 + i], -2.3 + i * 0.57, y + 0.075, -1.42, 0.58);
      }
    } else if (kind === 'pier') {
      crate(0.83, -1.61, 1.08);
      put('raw_trout', 0.83, 0.51, -1.68, 0.48);
      put('raw_sardine', 0.83, 0.64, -1.38, 0.38);
    } else if (kind === 'lumber') {
      put('oak_logs', -12.5, 0.08, 1.83, 1.19);
      put('normal_logs', -11.17, 0.08, 1.68, 1.11);
      put('teak_logs', -11.9, 1.02, 1.71, 0.99);
    } else if (kind === 'mine') {
      // Timbered adit and narrow gauge tracks at the quarry face.
      const x = 17.3,
        z = -18.95;
      beam(0x221e2c, x, 1.69, z, 3.7, 2.91, 0.38);
      for (const s of sides) {
        beam(oak, x + s * 1.7, 1.81, z + 0.22, 0.43, 3.42, 0.54);
        beam(cedar, x + s * 1.23, 2.68, z + 0.47, 0.31, 1.58, 0.28, -s * 0.81);
        beam(iron, x + s * 0.46, 0.51, z + 2.35, 0.1, 0.12, 4.4);
        beam(brass, x + s * 1.69, 2.27, z + 0.61, 0.31, 0.53, 0.31);
        add('roof', iron, x + s * 1.69, 2.64, z + 0.61, 0.67, 0.39, 0.59);
      }
      for (let i = 0; i < 7; i++) beam(oak, x, 0.41, z + 0.45 + i * 0.64, 1.53, 0.1, 0.21);
      beam(cedar, x, 3.41, z + 0.24, 4.52, 0.41, 0.64);
      beam(iron, x, 1.08, z + 2.61, 1.26, 0.73, 1.48);
      for (const s of sides)
        for (const t of sides)
          add('drum', oak, x + s * 0.61, 0.76, z + 2.61 + t * 0.43, 0.53, 0.2, 0.53, Math.PI / 2);
      put('copper_ore', x, 1.4, z + 2.54, 0.67);
    }
  });
}
