import * as T from 'three';
import { upgradeStation } from './StationUpgrades.js';
import { detail } from './Art.js';
import { professions, workTier } from '../data/workLevels.js';

// A work rack sits against each station, clear of its working side. An
// observatory has its own progression inside the opening cupola.
export const yards = {
  woodcutting: [-17.7, 0.28, -9.26, 0.33],
  mining: [17.98, 0.36, -10.74, -0.67],
  fishing: [-20.87, 0.52, 20.77, -2.34, 0.67],
  firemaking: [-10.3, 0.05, 5.73, 0.77, 0.88],
  cooking: [-3.94, 0.05, 2.37, -0.54, 0.88],
  smithing: [2.35, 0.05, 5.1, 0.78, 0.82],
  fletching: [10.3, 0.05, 5.63, -1.56, 0.7],
  crafting: [6.18, 0.05, 7.1, -2.37, 0.7],
  herblore: [23.9, 0.05, 1.35, -0.33, 0.77],
  thieving: [-8.83, 0.05, 14.85, 1.1, 0.75],
  summoning: [27.29, 0.05, -4.35, -0.91],
  prayer: [5.06, 0.05, -19.39, -0.68],
  runecrafting: [-1.55, 0.05, -16.02, -2.36, 0.64],
  farming: [-24.4, 0.05, -3.58, 0.95, 0.8],
  agility: [-29.07, 0.05, -5.3, 1.52, 0.79],
  township: [-12.89, 0.05, 17.13, 0.32, 0.87],
};
const oak = 0x784234,
  cream = 0xffefbb,
  metal = 0x46505d,
  gold = 0xf6b94b,
  copper = 0xd6884e;
const sides = [-1, 1];
function sample(add, id, x, y, z, j, trim) {
  const box = (c, w, h, d, a = 0) => add('box', c, x, y + h * 0.5, z, w, h, d, 0, a);
  const pot = (c, w, h) => add('drum', c, x, y + h * 0.5, z, w, h, w);
  const bud = (c, dx, dy, w, h, a = 0) => add('gem', c, x + dx, y + dy, z, w, h, w, a);
  if (['woodcutting', 'firemaking', 'township'].includes(id)) {
    if (id === 'township') box(copper, 0.26, 0.119, 0.3);
    else {
      add('drum', oak, x, y + 0.084, z, 0.181, 0.34, 0.18, 0, 0, Math.PI / 2);
      add('drum', 0xf1c486, x, y + 0.084, z + 0.174, 0.129, 0.018, 0.13, 0, 0, Math.PI / 2);
      if (id === 'firemaking') bud(0xd68237, 0, 0.184, 0.067, 0.16, 0.3);
    }
  } else if (id === 'summoning' || id === 'runecrafting' || id === 'thieving') {
    for (let i = 0; i < 3; i++)
      add(
        'drum',
        id === 'thieving' ? gold : i % 2 ? trim : 0x6953b1,
        x,
        0.023 + y + 0.04 * i,
        z,
        0.183,
        0.04,
        0.187,
      );
    if (id === 'runecrafting') bud(0x86eeff, 0, 0.18, 0.08, 0.1);
  } else if (id === 'mining' || id === 'smithing') {
    if (id === 'smithing') box(j % 2 ? copper : 0xbac5d1, 0.243, 0.107, 0.253);
    else {
      add('stone', metal, x, y + 0.083, z, 0.24, 0.19, 0.218);
      bud(j % 2 ? 0x7bdbe5 : 0xb489ee, 0.026, 0.165, 0.127, 0.214, 0.31);
    }
  } else if (id === 'prayer') {
    pot(cream, 0.142, 0.23);
    bud(0xffb140, 0, 0.295, 0.083, 0.168);
  } else if (id === 'fishing') {
    add('stone', j % 2 ? 0xfba679 : 0x7dc3d9, x, y + 0.08, z, 0.14, 0.141, 0.37);
    add('gem', 0x39648f, x, y + 0.08, z - 0.17, 0.196, 0.06, 0.14);
  } else if (id === 'cooking' || id === 'farming') {
    add('stone', id === 'farming' ? 0xe46527 : 0xc83f37, x, y + 0.089, z, 0.213, 0.217, 0.202);
    bud(0x509641, 0.037, 0.219, 0.079, 0.126, -0.61);
  } else if (id === 'fletching') {
    pot(oak, 0.176, 0.147);
    for (const s of sides) {
      add('drum', cream, x + 0.042 * s, y + 0.191, z, 0.019, 0.322, 0.019, s * -0.14);
      bud(s > 0 ? trim : 0xda5841, s * 0.066, 0.338, 0.043, 0.114, -s * 0.14);
    }
  } else if (id === 'crafting') {
    pot(oak, 0.208, 0.172);
    pot(j % 2 ? 0x388c83 : trim, 0.229, 0.127);
  } else {
    pot(id === 'agility' ? 0x82cacc : j % 2 ? 0x80bd63 : 0xa662b9, 0.191, 0.19);
    add('drum', cream, x, y + 0.217, z, 0.086, 0.084, 0.086);
    add('drum', oak, x, y + 0.263, z, 0.079, 0.03, 0.079);
  }
}

// Each upgrade extends the previous structure. Bake only the current tier,
// with one additional draw range for the gradually filled top shelf.
function makeRack(id, rank, parent) {
  const [, cloth, trim] = professions[id];
  const magic = ['runecrafting', 'summoning', 'prayer'].includes(id);
  const garden = ['farming', 'herblore', 'woodcutting'].includes(id);
  const heavy = ['mining', 'township', 'smithing', 'firemaking'].includes(id);
  const wood = magic ? 0x524268 : heavy ? 0x77382b : oak;
  const cap = rank >= 5 ? gold : trim;
  const casing = detail(parent, (a) => {
    const box = (...args) => a('box', ...args);
    for (const s of sides) {
      for (const d of sides) box(wood, s * 0.504, 0.251, d * 0.252, 0.104, 0.502, 0.109);
      box(copper, 0, 0.126, s * 0.246, 1.04, 0.119, 0.082);
      box(wood, s * 0.512, 0.519, 0, 0.095, 0.131, 0.627);
    }
    box(wood, 0, 0.414, 0, 1.158, 0.139, 0.656);
    box(trim, 0, 0.434, 0.339, 1.159, 0.046, 0.042);
    // Tier 2: a working backboard with trade equipment.
    if (rank < 2) return;
    for (const s of sides) {
      box(wood, s * 0.507, 1.02, -0.256, 0.078, 1.178, 0.095);
      box(cap, s * 0.507, 0.656, -0.256, 0.106, 0.062, 0.119);
      box(wood, 0, 1.217 + s * 0.113, -0.313, 1.061, 0.193, 0.061);
    }
    for (let i = -1; i < 2; i++) {
      const x = i * 0.294;
      if (magic) {
        a('gem', trim, x, 1.216, -0.207, 0.176, 0.312, 0.112);
        a('gem', gold, x, 1.216, -0.151, 0.088, 0.154, 0.032);
      } else if (garden) {
        for (const s of sides)
          a(
            'gem',
            i === 0 ? 0x43985a : 0x93bf53,
            x + s * 0.052,
            1.148,
            -0.215,
            0.128,
            0.354,
            0.106,
            s * 0.354,
          );
        a('drum', gold, x, 1.299, -0.209, 0.122, 0.055, 0.118);
      } else if (heavy) {
        box(cream, x, 1.088, -0.221, 0.048, 0.494, 0.055);
        box(metal, x, 1.263, -0.197, 0.226, 0.131, 0.113);
        box(gold, x, 1.34, -0.19, 0.069, 0.047, 0.082);
      } else if (id === 'cooking') {
        a('drum', metal, x, 1.124, -0.207, 0.241, 0.059, 0.24, 0, 0, Math.PI / 2);
        box(wood, x, 1.304, -0.195, 0.051, 0.221, 0.059);
      } else {
        a('drum', i ? trim : cloth, x, 1.165, -0.207, 0.172, 0.369, 0.171);
        for (const s of sides) a('drum', cream, x, 1.165 + s * 0.123, -0.207, 0.179, 0.038, 0.175);
      }
    }
    if (rank < 3) return;
    // The oil lamp and brackets face the work area.
    box(wood, 0, 1.579, -0.25, 1.414, 0.106, 0.117);
    box(wood, 0.584, 1.591, 0.008, 0.079, 0.085, 0.558);
    for (const y of [1.171, 1.477]) box(metal, 0.578, y, 0.224, 0.254, 0.072, 0.241);
    a('roof', cloth, 0.578, 1.557, 0.224, 0.331, 0.154, 0.33);
    if (rank < 4) return;
    for (const s of sides) box(wood, s * 0.51, 1.7, -0.252, 0.086, 0.5, 0.109);
    if (magic || heavy) {
      for (const s of sides) box(wood, s * 0.31, 1.963, -0.251, 0.803, 0.128, 0.176, -s * 0.478);
      for (let i = -2; i <= 2; i++)
        box(
          i % 2 ? trim : cloth,
          i * 0.277,
          2.163 - 0.135 * Math.abs(i),
          -0.05,
          0.292,
          0.109,
          0.731,
          -Math.sign(i) * 0.44,
        );
    } else {
      for (let j = -3; j <= 3; j++) {
        const color = j % 2 ? cloth : cream;
        box(color, 0.208 * j, 1.881, -0.05, 0.211, 0.101, 0.901, 0, 0, 0.2);
        a('stone', color, 0.208 * j, 1.753, 0.375, 0.215, 0.234, 0.088);
      }
    }
    if (rank < 5) return;
    for (const s of sides) {
      box(gold, s * 0.518, 1.071, -0.251, 0.091, 0.041, 0.124);
      a('gem', trim, s * 0.521, 1.572, -0.139, 0.136, 0.182, 0.091);
      box(cloth, s * 0.437, 0.259, 0.301, 0.235, 0.362, 0.053);
      a('gem', gold, s * 0.437, 0.252, 0.34, 0.113, 0.211, 0.051);
      for (let i = 0; i < 3; i++) {
        a('gem', 0x58a05d, s * (0.59 + i * 0.06), 0.436, 0.148, 0.091, 0.35, 0.093, -s * 0.61);
        a('stone', i % 2 ? trim : cream, s * (0.614 + i * 0.06), 0.535, 0.155, 0.115, 0.118, 0.125);
      }
    }
    if (rank < 6) return;
    for (let i = -2; i <= 2; i++) {
      const x = 0.132 * i,
        y = (heavy || magic ? 2.236 : 2.003) - 0.049 * Math.abs(i);
      a(
        'gem',
        i === 0 ? 0x97fff0 : gold,
        x,
        y + 0.093,
        -0.114,
        0.171,
        0.35 - 0.046 * Math.abs(i),
        0.147,
        -i * 0.27,
      );
    }
    box(gold, 0, 0.515, -0.165, 1.144, 0.064, 0.078);
  });
  // Each of the six slots of a given trade uses the same geometry.
  const stock = detail(parent, (add) => {
    for (let j = 0; j < 6; j++) sample(add, id, ((j % 3) - 1) * 0.302, 0.49, j < 3 ? 0.144 : -0.084, j, trim);
  });
  const perSlot = stock.geometry.attributes.position.count / 6;
  const lamp =
    rank >= 3 ? detail(parent, (a) => a('box', 0xffc37b, 0.578, 1.318, 0.227, 0.173, 0.269, 0.177)) : null;
  if (lamp) lamp.material.emissive.setHex(0xffa449);
  // At mastery the workshop earns a hanging guild pennant and a lit finial.
  const pennant =
    rank >= 5
      ? detail(parent, (a) => {
          a('box', gold, -0.54, 2.03, -0.23, 0.052, 1.18, 0.052);
          a('box', gold, -0.33, 2.59, -0.23, 0.53, 0.046, 0.049);
          a('box', cloth, -0.31, 2.427, -0.23, 0.366, 0.293, 0.045);
          a('gem', trim, -0.31, 2.43, -0.196, 0.139, 0.206, 0.042);
          for (const side of sides) a('gem', gold, -0.31 + side * 0.119, 2.269, -0.23, 0.12, 0.155, 0.046);
          if (rank === 6) {
            for (let j = -1; j <= 1; j++)
              a('gem', j ? gold : 0x9affec, -0.54 + j * 0.084, 2.735, -0.23, 0.083, 0.231, 0.084, -j * 0.51);
          }
        })
      : null;
  if (pennant) pennant.material.emissive.setHex(rank === 6 ? 0x288375 : 0x72421b);
  return { casing, stock, lamp, perSlot, rank, pennant };
}

export class StationGrowth {
  constructor(scene, world) {
    this.world = world;
    this.yards = new Map();
    for (const [id, [x, y, z, yaw, size = 1]] of Object.entries(yards)) {
      const parent = new T.Group();
      parent.position.set(x, y, z);
      parent.rotation.y = yaw;
      parent.scale.setScalar(size);
      parent.name = id + ' supplies';
      scene.add(parent);
      this.yards.set(id, { parent });
    }
  }
  sync(game) {
    if (this.account !== game.state) {
      this.account = game.state;
      this.counts = game.state.stationStock ??= {};
    }
    for (const [id, yard] of this.yards) {
      const rank = workTier(game.getSkillLevel(id));
      if (rank !== yard.rank) {
        for (const part of yard.parent.children) {
          part.geometry.dispose();
          part.material.dispose();
        }
        yard.parent.clear();
        if (yard.upgrade) {
          yard.upgrade.removeFromParent();
          yard.upgrade.geometry.dispose();
          yard.upgrade.material.dispose();
        }
        yard.upgrade = upgradeStation(this.world, id, rank);
        Object.assign(yard, makeRack(id, rank, yard.parent));
      }
      this.fill(id);
    }
  }
  fill(id, earn = false) {
    const rack = this.yards.get(id);
    if (!rack) return;
    if (earn) this.counts[id] = Math.min(5, (this.counts[id] || 0) + 1);
    const n = Math.min(6, (this.counts[id] || 0) + 1);
    rack.stock.geometry.setDrawRange(0, rack.perSlot * n);
  }
  update(night) {
    for (const { lamp, pennant } of this.yards.values()) {
      if (lamp) lamp.material.emissiveIntensity = 0.2 + 1.43 * (night || 0);
      if (pennant) pennant.material.emissiveIntensity = 0.18 + 0.76 * (night || 0);
    }
  }
}
