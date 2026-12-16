import { ITEMS } from '../data/gameData.js';

const brass = 0xffbd48,
  bone = 0xffefd2,
  ink = 0x302444,
  leaf = 0x69ad3e,
  oak = 0x8e4e2f,
  red = 0xe15337;
const tau = Math.PI * 2,
  sides = [-1, 1];
// Each set has its own shapes, e.g. flask bodies, stopper styles and neck fittings.
const groups = new Map();
const order = new Map();
for (const item of Object.values(ITEMS)) {
  const k = item.category;
  const count = groups.get(k) || 0;
  order.set(item.id, count);
  groups.set(k, count + 1);
}

export function artisan(item, add, c, light, deep) {
  const n = item.name.toLowerCase(),
    cat = item.category;
  const i = order.get(item.id) ?? item.tier;
  const has = (re) => re.test(n);
  const rock = (...args) => add('stone', ...args),
    gem = (...args) => add('gem', ...args),
    box = (...args) => add('box', ...args),
    cone = (...args) => add('cone', ...args);
  const disk = (col, x, y, z, d, h, depth = d, ...rot) => add('drum', col, x, y, z, d, h, depth, ...rot);
  function petals(count, x, y, z, r, color, shape = 'stone', offset = 0) {
    for (let j = 0; j < count; j++) {
      const a = (tau * j) / count + offset;
      add(shape, color, x + Math.sin(a) * r, y + Math.cos(a) * r, z, r * 0.76, r * 1.48, r * 0.54, -a);
    }
  }
  function emblem(k, x, y, z, r) {
    const shape = ['gem', 'stone', 'box', 'cone'][Math.floor(k / 6) % 4];
    petals(3 + (k % 6), x, y, z, r, brass, shape, k % 2 ? 0.36 : 0);
    rock(ink, x, y, z, r * 1.46, r * 1.46, r * 0.58);
    gem(light, x, y, z + r * 0.32, r * 0.91, r * 1.31, r * 0.65);
  }
  if (cat === 'shard') {
    for (const s of sides) gem(brass, s * 0.61, -0.32, 0.25, 0.33, 0.63, 0.24, -s * 0.7);
  }
  if (cat === 'potion') {
    const neck = Math.floor(i / 8);
    const h = 0.61 + neck * 0.063,
      w = [0.46, 0.6, 0.38, 0.48, 0.54, 0.43, 0.64][neck];
    const dye = c;
    switch (i % 8) {
      case 0:
        rock(dye, 0, -0.15, 0, 1.43, 1.31, 1.41);
        break;
      case 1:
        box(dye, 0, -0.2, 0, 1.13, 1.07, 0.93);
        rock(dye, 0, 0.26, 0, 1.23, 0.55, 0.98);
        break;
      case 2:
        cone(dye, 0, -0.05, 0, 1.51, 1.39, 1.51);
        break;
      case 3:
        gem(dye, 0, -0.11, 0, 1.65, 1.65, 1.42);
        break;
      case 4:
        disk(dye, 0, -0.16, 0, 0.97, 1.23);
        disk(brass, 0, 0.39, 0, 1.05, 0.11);
        break;
      case 5:
        rock(dye, 0, -0.38, 0, 1.57, 0.95, 1.48);
        disk(dye, 0, 0.12, 0, 0.74, 0.62);
        break;
      case 6:
        for (const s of sides) rock(dye, s * 0.32, -0.1, 0, 0.81, 1.29, 0.91, s * 0.34);
        break;
      case 7:
        disk(dye, 0, -0.36, 0, 1.31, 0.72);
        cone(dye, 0, 0.24, 0, 1.24, 0.66, 1.24);
        break;
    }
    disk(0x9cdbdb, 0, h / 2, 0, w, h + 0.14);
    disk(brass, 0, h, 0, w + 0.19, 0.13);
    disk(oak, 0, h + 0.15, 0, w * 0.7, 0.22);
    disk(brass, 0, -0.73, 0, [0.81, 1.17, 1.63, 0.6, 1.08, 1.12, 0.8, 1.4][i % 8], 0.14);
    const stopper = ['stone', 'gem', 'box', 'cone', 'roof', 'drum', 'gem'][neck];
    add(stopper, light, 0, h + 0.31, 0, w * 0.95, 0.27 + 0.055 * neck, w * 0.95, 0, 0.75);
    if (neck > 1)
      for (const s of sides)
        add(
          neck % 2 ? 'cone' : 'stone',
          brass,
          s * w * 0.58,
          h - 0.1,
          0,
          0.16,
          0.36 + 0.06 * neck,
          0.21,
          -s * (0.43 + neck * 0.09),
        );
    const front = [0.66, 0.48, 0.49, 0.65, 0.48, 0.68, 0.45, 0.64][i % 8];
    emblem(i, 0, -0.18, front, 0.2);
    rock(bone, -0.26, 0.03, front - 0.08, 0.13, 0.23, 0.11, -0.41);
    return true;
  }
  if (cat === 'logs') {
    const count = [2, 3, 4, 1, 2][i % 5],
      r = count === 1 ? 0.57 : count === 2 ? 0.46 : 0.36;
    const bark = has(/unholy|cursed|magic|mystic|revenant/)
      ? c
      : [0x84462e, 0x9b6434, 0x775238, 0x6d4830, 0xac6444][i % 5];
    for (let j = 0; j < count; j++) {
      const x = count === 1 ? 0 : ((j % 2) * 2 - 1) * r * (count === 3 && j === 2 ? 0 : 1),
        y = (j > 1 ? 1 : -1) * r * (count > 2 ? 0.92 : 0);
      const d = 1.25 + 0.27 * Math.floor(i / 5) + 0.16 * ((i + j) % 3);
      disk(bark, x, y, 0, r * 2, d, r * 2, 0, 0, Math.PI / 2);
      for (let k = 0; k < 3; k++)
        disk(
          k === 1 ? oak : 0xffcf86,
          x,
          y,
          d / 2 + k * 0.018,
          r * (1.73 - 0.53 * k),
          0.04,
          r * (1.73 - 0.53 * k),
          0,
          0,
          Math.PI / 2,
        );
      // Bands sit on the bark. Leave the gaps between the cut ends open.
      for (const side of sides) {
        const z = side * (0.23 + 0.074 * (i % 3));
        disk(0xe0a962, x, y, z, r * 2.12, 0.092, r * 2.12, 0, 0, Math.PI / 2);
      }
      if (i >= 10) {
        const angle = (j + 1) * 0.54;
        gem(
          has(/magic|revenant|mystic/) ? light : brass,
          x + r * 0.62 * Math.sin(angle),
          y + r * 0.62 * Math.cos(angle),
          d / 2 + 0.06,
          0.13,
          0.22,
          0.07,
          -angle,
        );
      }
      if (j === count - 1) {
        const buds = 1 + Math.floor(i / 5);
        for (let k = 0; k < buds; k++) {
          const a = (k - (buds - 1) / 2) * 0.68;
          const x1 = x + 0.41 * Math.sin(a),
            y1 = y + r * 0.76 + 0.4 * Math.cos(a);
          disk(bark, x + 0.22 * Math.sin(a), y1 - 0.23, 0, 0.14, 0.65, 0.14, -a);
          add(
            i % 2 ? 'stone' : 'gem',
            has(/magic|unholy|mystic/) ? light : leaf,
            x1,
            y1,
            0.04,
            0.32,
            0.61,
            0.31,
            -a,
          );
        }
      }
    }
    return true;
  }
  if (cat === 'ore' || cat === 'gem' || cat === 'shard') {
    const cut = cat === 'gem',
      clusters = cut ? 1 : 2 + (i % 5),
      form = Math.floor(i / 5);
    if (!cut) rock(deep, 0, -0.34, 0, 1.77, 0.92, 1.19);
    for (let j = 0; j < clusters; j++) {
      const a = (j - (clusters - 1) * 0.5) * 0.34;
      const x = 0.88 * Math.sin(a),
        y = 0.42 * Math.cos(a) - 0.28;
      const w = cut ? 1.56 : 1.12 - 0.087 * clusters,
        h = cut ? 1.53 : 1.03 + form * 0.24 - 0.27 * Math.abs(a);
      const shape = (cut ? ['gem', 'drum', 'stone', 'box', 'cone'] : ['stone', 'gem', 'drum', 'box', 'cone'])[
        cut ? i : form
      ];
      add(shape, c, x, y, -0.3 * Math.cos(j * 3), w, h, w * 0.89, -a, 0.55);
      if (shape === 'box' || shape === 'drum')
        cone(
          light,
          x + h * 0.54 * Math.sin(a),
          y + h * 0.54 * Math.cos(a),
          -0.3 * Math.cos(j * 3),
          w,
          0.53,
          w,
          -a,
        );
      if (cut) gem(bone, -0.26, 0.18, 0.27, 0.23, 0.54, 0.17, -0.31);
    }
    return true;
  }
  if (cat === 'bar' && !has(/dust|gem|bark/)) {
    const count = 1 + (i % 4);
    for (let j = 0; j < count; j++) {
      const x = (j - (count - 1) / 2) * 0.59;
      const length = 1.34 + 0.16 * Math.floor(i / 4);
      box(deep, x, 0, 0, 0.58, 0.44, length);
      box(c, x, 0.21, 0, 0.52, 0.19, length - 0.1);
      box(light, x - 0.2, 0.32, 0, 0.09, 0.04, length - 0.21);
      for (let k = 0; k < 1 + Math.floor(i / 4); k++)
        box(brass, x, 0.33, (k - Math.floor(i / 4) / 2) * 0.22, 0.42, 0.05, 0.09, 0, (i % 2 ? 1 : -1) * 0.33);
      if (has(/imbued/)) gem(light, x, 0.38, 0, 0.38, 0.26, 0.56);
    }
    return true;
  }
  if (cat === 'chest') {
    if (has(/scroll/)) {
      box(bone, 0, 0, 0, 1.52, 1.64, 0.11);
      for (const s of sides) {
        disk(oak, 0, s * 0.8, 0, 0.19, 2.01, 0.19, Math.PI / 2);
        disk(0xf6cf95, 0, s * 0.8, 0, 0.41, 1.62, 0.41, Math.PI / 2);
      }
      emblem(i, 0, 0, 0.09, 0.41);
      for (let j = 0; j <= i % 4; j++) gem(c, (j - (i % 4) * 0.5) * 0.31, -1.03, 0, 0.24, 0.56, 0.21);
    } else {
      const h = 0.74 + 0.13 * (i % 4),
        w = 1.42 + Math.floor(i / 4) * 0.13;
      box(oak, 0, 0, 0, w, h, 1.12);
      const shape = ['drum', 'box', 'roof', 'stone'][i % 4];
      if (shape === 'drum') disk(c, 0, h * 0.5, 0, 1.18, w, 1.18, Math.PI / 2);
      else add(shape, c, 0, h * 0.67, 0, w + 0.07, shape === 'box' ? 0.46 : 0.94, 1.22);
      box(ink, 0, h * 0.36, 0, w + 0.12, 0.13, 1.25);
      for (const s of sides) {
        box(brass, s * w * 0.4, 0, 0.56, 0.16, h, 0.15);
        box(ink, s * w * 0.4, -h * 0.52, 0, 0.33, 0.19, 1.23);
        if (i > 7) gem(light, s * w * 0.4, h * 0.71, 0.37, 0.29, 0.62, 0.3);
      }
      emblem(i, 0, h * 0.22, 0.66, 0.25);
    }
    return true;
  }

  if (cat === 'seed' || cat === 'herb') {
    const tree = has(/tree/),
      count = 3 + (i % 5),
      family = Math.floor(i / 5);
    const base = cat === 'seed' ? 0.49 : -0.53;
    if (cat === 'seed') {
      const w = tree ? 1.31 : 1.13;
      add(['stone', 'drum', 'box'][family % 3], oak, 0, -0.12, 0, w, 1.14, 0.84);
      disk(brass, 0, 0.39, 0, w + 0.07, 0.15, 0.97);
      emblem(i, 0, -0.11, 0.44, 0.21);
    }
    for (let j = 0; j < count; j++) {
      const f = j / (count - 1) - 0.5;
      const x = f * 1.12,
        y = base + 0.53 + family * 0.061 - f * f;
      const len = Math.hypot(x, y - base);
      disk(leaf, x / 2, (base + y) / 2, 0, 0.07, len + 0.16, 0.07, -Math.atan2(x, y - base));
      add(['stone', 'gem', 'cone'][family % 3], leaf, x * 0.86, y - 0.12, 0, 0.26, 0.56, 0.23, -f * 1.7);
      if (!tree)
        add(
          ['stone', 'cone', 'gem', 'drum'][family % 4],
          c,
          x,
          y + 0.15,
          0.04,
          0.24,
          0.29 + 0.08 * (i % 3),
          0.23,
          -f,
        );
      else if (j % 2) rock(red, x, y, 0.12, 0.25, 0.26, 0.26);
    }
    if (cat === 'herb') {
      disk(brass, 0, base + 0.09, 0, 0.41, 0.18, 0.32);
      petals(4 + family, 0, base + 0.13, 0.16, 0.18, bone);
    }
    return true;
  }
  if (cat === 'familiar') {
    const bird = has(/owl|crow|eagle/),
      horns = has(/ent|devil|leprechaun/);
    disk(deep, 0, 0, 0, 1.65, 0.37, 1.44 + (i % 6) * 0.11, 0, 0, Math.PI / 2);
    rock(c, 0, 0, 0.26, 1.29, 1.12, 0.69);
    for (const s of sides) {
      add(
        horns ? 'cone' : bird ? 'gem' : 'stone',
        light,
        s * 0.44,
        0.49,
        0.24,
        0.33 + 0.074 * (i % 4),
        0.34 + 0.15 * (i % 5),
        0.3,
        -s * (0.24 + 0.14 * Math.floor(i / 4)),
      );
      rock(ink, s * 0.23, 0.05, 0.57, 0.24, 0.26, 0.12);
      rock(bone, s * 0.22, 0.1, 0.63, 0.07, 0.07, 0.04);
      if (bird) gem(brass, s * 0.36, 0.33, 0.54, 0.53, 0.17, 0.17, s * 0.36);
    }
    if (has(/octopus/))
      for (let j = -2; j <= 2; j++) rock(light, j * 0.25, -0.54, 0.36, 0.2, 0.76, 0.2, j * 0.22);
    else
      add(
        bird ? 'cone' : 'stone',
        bird ? brass : light,
        0,
        -0.24,
        0.62,
        0.38 + 0.06 * (i % 3),
        bird ? 0.53 : 0.32,
        0.28,
        Math.PI,
      );
    return true;
  }
  if (cat === 'rune' && !has(/arrow|crossbow|pouch/)) {
    const form = Math.floor((i - 2) / 6);
    add(
      ['stone', 'drum', 'box', 'gem', 'stone'][form],
      bone,
      0,
      0,
      0,
      1.62,
      form === 1 ? 0.5 : 1.72,
      form === 1 ? 1.62 : 0.56,
      form === 4 ? 0.72 : 0,
      0,
      form === 1 ? Math.PI / 2 : 0,
    );
    const count = 3 + ((i - 2) % 6);
    if (has(/infernal/)) for (const s of sides) cone(c, 0.64 * s, 0.71, 0, 0.38, 0.73, 0.32, -s * 0.44);
    for (let j = 0; j < count; j++) {
      const a = (j * tau) / count,
        x = 0.49 * Math.sin(a),
        y = 0.49 * Math.cos(a);
      add(['gem', 'cone', 'box', 'stone', 'gem'][form], deep, x, y, 0.26, 0.27, 0.56, 0.21, -a + form * 0.25);
      gem(c, x * 1.67, y * 1.67, 0.08, 0.22, 0.45, 0.22, -a);
    }
    gem(c, 0, 0, 0.36, 0.64, 0.84, 0.32);
    return true;
  }
  if (has(/urn|prayer statue|prayer idol/)) {
    const size = has(/large/) ? 2 : has(/medium/) ? 1 : 0;
    const w = 0.91 + size * 0.19;
    if (has(/prayer/)) {
      cone(bone, 0, 0, 0, 1, 1.58, 0.82);
      rock(brass, 0, 0.78, 0, 0.63, 0.67, 0.67);
      for (const s of sides) gem(light, s * 0.51, 0.27, 0, 0.53, has(/idol/) ? 1.15 : 1.83, 0.33, -s * 0.46);
    } else {
      rock(c, 0, -0.12, 0, w, 1.41, w);
      disk(brass, 0, 0.59, 0, w * 0.79, 0.19);
      disk(brass, 0, -0.72, 0, w * 0.74, 0.13);
      if (has(/enchanted/)) gem(light, 0, 0.91, 0, 0.54, 0.69, 0.52);
      for (const s of sides) disk(brass, s * w * 0.54, 0.22, 0, 0.47, 0.12, 0.63, 0, 0, Math.PI / 2);
    }
    return true;
  }
  if (
    (cat === 'ingredient' && has(/arrowtips|crossbow head|shortbow|longbow/)) ||
    (cat === 'rune' && has(/arrow|crossbow/))
  ) {
    const cross = has(/crossbow/),
      bow = has(/longbow|shortbow/);
    const material = wordsIndex(n);
    const row = material % 4,
      shape = Math.floor(material / 4);
    if (bow) {
      for (const s of sides) {
        add(
          ['gem', 'cone', 'stone'][shape % 3],
          brass,
          -0.41,
          s * 1.2,
          0,
          0.23 + 0.05 * row,
          0.43,
          0.25,
          s * 0.53,
        );
        for (let j = 0; j <= row; j++)
          disk(oak, 0.43 - j * 0.044, s * (0.36 + j * 0.12), 0, 0.27, 0.078, 0.26, s * 0.3);
      }
      return false;
    }
    if (cross) {
      for (const s of sides) {
        box(c, s * 0.52, 0.24, 0, 1.17, 0.27, 0.28, s * (0.18 + row * 0.12));
        gem(light, s * 1.03, 0.39 + row * 0.13, 0, 0.35, 0.44 + shape * 0.11, 0.35);
      }
      box(oak, 0, -0.26, 0, 0.4, 1.25, 0.43);
      emblem(material, 0, 0.07, 0.25, 0.23);
    } else {
      for (let j = 0; j < 2 + row; j++) {
        const x = (j - (1 + row) / 2) * 0.41;
        add(['gem', 'cone', 'roof', 'stone'][shape % 4], c, x, 0.09, 0, 0.44, 1.08 + shape * 0.11, 0.39);
        box(deep, x, -0.46, 0, 0.15, 0.46, 0.16);
        if (shape > 2) gem(brass, x, -0.05, 0.2, 0.14, 0.48, 0.14);
      }
    }
    return true;
  }
  if (cat === 'loot' && has(/compass|spoon|stirrer|hook/)) {
    if (has(/compass/)) {
      disk(brass, 0, 0, 0, 1.64, 0.4, 1.64, 0, 0, Math.PI / 2);
      disk(bone, 0, 0, 0.2, 1.36, 0.16, 1.36, 0, 0, Math.PI / 2);
      gem(red, 0, 0, 0.32, 0.31, 1.36, 0.13, -0.61);
    } else {
      disk(oak, 0, 0, 0, 0.14, 1.65);
      if (has(/hook/)) for (const s of sides) cone(ink, s * 0.29, -0.46, 0, 0.39, 0.96, 0.31, -s * 0.52);
      else rock(has(/spoon/) ? bone : brass, 0, 0.8, 0, has(/spoon/) ? 0.69 : 0.39, 0.94, 0.29);
    }
    return true;
  }
  if (cat === 'ingredient') {
    if (has(/jade|zephyte|ectoplasm|^goo$|barrier gem|refined|shard|fragment/)) {
      for (let j = 0; j <= i % 4; j++)
        gem(
          light,
          (j - (i % 4) * 0.5) * 0.36,
          0.75,
          0,
          0.36,
          0.61 + 0.11 * (Math.floor(i / 4) % 6),
          0.42,
          (j - (i % 4) * 0.5) * 0.49,
        );
    }
    if (has(/sigil/))
      for (let j = 0; j <= i % 3; j++) gem(brass, (j - (i % 3) * 0.5) * 0.47, -0.84, 0, 0.32, 0.68, 0.26);
    if (has(/eyeball/) && has(/grass|horn/))
      for (const s of sides)
        cone(has(/grass/) ? leaf : bone, s * 0.58, 0.61, 0, 0.37, has(/horn/) ? 1.21 : 0.78, 0.39, -s * 0.61);
    if (has(/dust|ash/) && !has(/bone/))
      for (let j = 0; j <= i % 5; j++) gem(light, -0.63, 0.29 * j, 0, 0.39, 0.62, 0.31, 0.55);
    if (n === 'cursed dust') for (const s of sides) cone(ink, s * 0.54, 0.52, 0, 0.31, 0.74, 0.37, -s * 0.49);
    if (n === 'ash') rock(ink, 0.48, -0.36, 0.19, 0.74, 0.66, 0.68);
    if (has(/seeds/))
      for (let j = 0; j <= i % 3; j++)
        rock(leaf, (j - (i % 3) * 0.5) * 0.48, 0.98, 0, 0.36, 0.43, 0.31, -0.58 * j);
    if (has(/charcoal/)) box(ink, 0, -0.12, 0, 1.98, 0.97, 1.02);
  }
  if (cat === 'ingredient' && has(/plating/)) {
    for (let j = 0; j <= i % 3; j++) box(brass, 0, 0.39, (j - 1) * 0.37, 1.76, 0.09, 0.13);
  }
  if (cat === 'ingredient' && has(/hide|leather/)) {
    for (const s of sides) box(brass, s * 0.62, 0.24, 0, 0.14, 0.81, 1.68, 0, 0.11 * (i % 6));
    if (has(/elder/)) gem(brass, 0, 0.65, 0.39, 0.58, 0.58, 0.49);
    for (let j = 0; j < 3 + (i % 5); j++)
      gem(brass, (j - (2 + (i % 5)) / 2) * 0.21, 0.31, 0.72, 0.22, 0.52, 0.19);
  }
  if (has(/bowstring/)) {
    for (let i = 0; i < 18; i++) {
      const a = (i * tau) / 18;
      box(bone, 0.54 * Math.sin(a), 0.84 * Math.cos(a), 0, 0.27, 0.17, 0.21, -a);
    }
    box(oak, 0, 0, 0, 1.21, 0.22, 0.28);
    return true;
  }
  if (n === 'cream') {
    disk(0x87add6, 0, 0, 0, 1.25, 1.36);
    disk(brass, 0, 0.62, 0, 1.39, 0.16);
    rock(bone, 0, 0.68, 0, 1.21, 0.61, 1.21);
    return true;
  }
  if (has(/woven bags|coinpurse|backpack|runecrafting pouch/)) {
    emblem(has(/woven/) ? 1 : has(/coin/) ? 2 : has(/back/) ? 3 : 4, 0, 0.02, 0.62, 0.19);
    for (const s of sides)
      rock(oak, s * 0.63, 0.1, 0, 0.42, has(/coin/) ? 0.39 : has(/woven/) ? 0.66 : 0.94, 0.41);
    if (has(/backpack/)) for (const s of sides) box(oak, s * 0.62, 0, 0, 0.34, 0.82, 0.59);
  }
  if (cat === 'ingredient' && has(/jade|ectoplasm|zephyte/))
    emblem(has(/jade/) ? 4 : has(/ectoplasm/) ? 5 : 6, 0, 0, 0.37, 0.19);
  if (n === 'feathers') for (const s of sides) rock(bone, s * 0.34, 0.61, 0, 0.53, 1.36, 0.31, -s * 0.46);
  if (has(/sailor/)) for (let j = 0; j < 3; j++) box(bone, 0, -0.39 + j * 0.21, 0.41, 1.4, 0.09, 0.11);
  if (cat === 'bone' || has(/bones/)) {
    if (has(/dragon/)) for (const s of sides) cone(brass, s * 0.3, -0.74, 0, 0.28, 0.61, 0.32, s * 2.5);
    const big = has(/large|big/);
    for (let j = 0; j <= i % 4; j++)
      disk(has(/crystal/) ? c : brass, 0, (j - (i % 4) / 2) * 0.2, 0, big ? 0.59 : 0.48, 0.12);
    if (has(/dragon|magic|infernal|crystal/))
      for (const s of sides) gem(c, s * 0.31, 0.71, 0, 0.27, 0.72, 0.24, -s * 0.55);
  }
  if (
    cat === 'ingredient' &&
    has(
      /dust|ash|herb|ore|glass|stem|grass|fragment|gem|sigil|crystal|shard|eyeball|spores|goo|seeds|compost|charcoal|flower/,
    )
  ) {
    emblem(i % 24, 0, -0.07, has(/eyeball/) ? -0.7 : 0.61, 0.16 + 0.04 * Math.floor(i / 36));
  }
  if (cat === 'bar' && has(/dust|gem|bark/)) emblem(i, 0, 0.47, 0, 0.27);
  return false;
}

function wordsIndex(name) {
  const materials = [
    'bronze',
    'iron',
    'steel',
    'mithril',
    'adamant',
    'rune',
    'dragon',
    'corundum',
    'augite',
    'meteorite',
    'divine',
    'crystal',
    'pure',
    'aranite',
    'darksteel',
    'normal',
    'oak',
    'willow',
    'maple',
    'yew',
    'magic',
    'redwood',
    'elderwood',
    'revenant',
    'carrion',
  ];
  return Math.max(0, materials.indexOf(name.split(' ')[0]));
}
