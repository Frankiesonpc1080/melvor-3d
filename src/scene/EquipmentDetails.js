import { ITEMS } from '../data/gameData.js';

const gold = 0xffc457,
  steel = 0xc7e1ee,
  ink = 0x352740,
  leather = 0x874629;
const sides = [-1, 1],
  shapes = ['gem', 'stone', 'cone', 'box'];
const families = new Map();
const designs = new Map();
for (const item of Object.values(ITEMS)) {
  if (item.category !== 'equipment') continue;
  const family = item.slot || 'accessory';
  const index = families.get(family) || 0;
  designs.set(item.id, index);
  families.set(family, index + 1);
}

// Scale the same catalogue cuts down to the character's joint attachments.
export function fitting(piece, item, x, y, z, size, axis = 'x') {
  const id = designs.get(item?.id);
  if (id === undefined) return;
  const row = 1 + (Math.floor(id / 4) % 4);
  const height = size * (1 + Math.floor(id / 16) * 0.21);
  const cut = ['gem', 'puff', 'tip', 'box'][id % 4];
  for (let j = 0; j < row; j++) {
    const shift = (j - (row - 1) / 2) * size * 0.82;
    piece(
      cut,
      j % 2 ? item.tierColor || steel : gold,
      x + (axis === 'x' ? shift : 0),
      y + (axis === 'y' ? shift : 0),
      z + (axis === 'z' ? shift : 0),
      size,
      height,
      size,
      0,
      0,
      shift * 2,
    );
  }
}

// Cycle through four cuts, four ornament counts and eight profiles per family.
export function equipmentDetails(item, add) {
  const n = item.name.toLowerCase(),
    slot = item.slot;
  if (/herring|swordfish/.test(n)) return;
  const tool = ['pickaxes', 'axes', 'rods'].includes(item.category);
  if (!tool && item.category !== 'equipment') return;
  const id = tool ? (item.tier - 1) * 3 + 1 : (designs.get(item.id) ?? 0);
  const cut = id % 4,
    row = (Math.floor(id / 4) % 4) + 1,
    profile = Math.floor(id / 16);
  const size = 0.22 + cut * 0.065;
  const shade = item.tierColor || item.color || 0x468aa0;
  const trim = /silver|ice|water|steel|mithril|crystal/.test(n) ? steel : gold;
  const box = (...p) => add('box', ...p);
  const stone = (...p) => add('stone', ...p);
  const jewel = (...p) => add('gem', ...p);
  // Fan of facets around the outside of a fitting.
  function fan(x, y, z, axis, span, radius) {
    for (let i = 0; i < row; i++) {
      const a = axis + (i - (row - 1) / 2) * span;
      const length = size + 0.055 * profile + 0.09 * Math.sin((Math.PI * (i + 1)) / (row + 1));
      const r = radius + length * 0.22;
      add(
        shapes[cut],
        i % 2 ? shade : trim,
        x - r * Math.sin(a),
        y + r * Math.cos(a),
        z,
        0.18 + profile * 0.018,
        length,
        0.19,
        a,
      );
    }
  }
  if (slot === 'ring' || slot === 'amulet') {
    const sign = slot === 'ring' ? 1 : -1;
    if (slot === 'amulet') box(trim, 0, -0.67, 0.17, 0.13, 0.43, 0.41);
    for (const s of sides) {
      for (let j = 0; j < row; j++) {
        const a = 0.42 + j * 0.35;
        add(
          shapes[cut],
          trim,
          s * 0.69 * Math.sin(a),
          sign * 0.74 * Math.cos(a),
          0.13,
          size * 0.75,
          size,
          0.21,
          s * sign * a,
        );
      }
    }
    fan(0, sign * 0.75, 0, sign > 0 ? 0 : Math.PI, 0.47, 0.22);
    jewel(shade, 0, sign * 0.75, 0.43, 0.24 + profile * 0.14, 0.31, 0.13);
  } else if (slot === 'shield' || /book/.test(n)) {
    const book = /book/.test(n);
    for (const s of sides) {
      fan(0, 0, 0.07, s * (1.16 + profile * 0.37), 0.32, book ? 0.66 : 0.86);
      for (let i = 0; i < row; i++) {
        const a = 0.74 + i * 0.49;
        stone(trim, s * 0.73 * Math.sin(a), 0.73 * Math.cos(a), book ? 0.32 : 0.21, 0.13, 0.13, 0.13);
      }
    }
    if (/defender/.test(n)) jewel(steel, 0, -0.77, 0.06, 0.89, 1.55, 0.32);
  } else if (slot === 'helmet') {
    if (/hat|hood/.test(n)) {
      for (let i = 0; i < row; i++) {
        const y = 0.12 + i * 0.21;
        add('drum', trim, 0.26 * y - 0.08, y, 0, 1.08 - i * 0.23, 0.054, 1.08 - i * 0.23, -0.26);
      }
      fan(-0.57, -0.28, 0.14, 0.74, 0.31, 0.16);
    } else {
      for (const s of sides) {
        fan(s * 0.55, 0.35, 0, -s * (0.47 + profile * 0.34), 0.34, 0.17);
        box(ink, s * 0.49, -0.4, 0.78, 0.07, 0.35, 0.05, s * 0.18);
      }
    }
  } else if (slot === 'body' || slot === 'cape') {
    for (const s of sides) {
      fan(s * 0.74, 0.52, 0.08, -s * (0.46 + profile * 0.42), 0.34, 0.31);
      for (let j = 0; j < row; j++) box(trim, s * 0.33, -0.31 + j * 0.13, 0.43, 0.51, 0.054, 0.074, s * 0.24);
      if (/robes|cape/.test(n)) box(shade, s * 0.43, -0.89, -0.05, 0.94, 0.82, 0.57, s * 0.17);
    }
    if (slot === 'cape') fan(0, -1.76, -0.33, Math.PI, 0.3, 0.05);
  } else if (['legs', 'boots', 'gloves'].includes(slot)) {
    for (const s of sides) {
      const x = s * 0.42;
      fan(x, 0.39, 0.06, -s * (0.97 + profile * 0.37), 0.34, 0.29);
      for (let j = 0; j < row; j++) {
        const y = 0.16 - j * 0.145;
        box(trim, x, y, slot === 'boots' ? 0.49 : 0.39, 0.58, 0.059, 0.085, s * (0.26 - profile * 0.16));
      }
      if (slot === 'legs') {
        jewel(trim, x, -0.17, 0.52, 0.39, 0.51, 0.17);
        for (let j = 0; j < row; j++)
          add(shapes[cut], trim, s * 0.79, 0.47 - j * 0.26, 0, 0.22 + profile * 0.08, 0.39, 0.51, -s * 0.52);
      }
      if (/boots/.test(n)) jewel(trim, x, -0.43, 0.95, 0.45, 0.39, 0.21);
      if (/bottoms/.test(n)) box(shade, x, -0.61, 0, 0.84, 0.56, 0.88, s * 0.11);
    }
  } else if (slot === 'quiver') {
    for (let i = -1; i <= 1; i++) {
      const x = i * 0.45;
      if (/knife|heads/.test(n)) jewel(steel, x, 0.69, 0.1, 0.38, 1.17, 0.11);
      if (/javelin/.test(n)) box(leather, x, -0.87, 0, 0.11, 0.89, 0.11);
      for (let j = 0; j < row; j++)
        add('drum', trim, x, 0.32 - j * 0.13, 0, 0.23 + profile * 0.039, 0.073, 0.23 + profile * 0.039);
      for (const s of sides)
        add(shapes[cut], shade, x + s * 0.14, -0.71, 0.09, 0.16, size + 0.1, 0.12, s * 0.55);
    }
  } else if (/bow/.test(n)) {
    for (const s of sides) {
      fan(0.18, s * 0.82, 0.02, -s * 0.82 + (s < 0 ? Math.PI : 0), 0.27, 0.03);
      for (let j = 0; j < row; j++) {
        const a = 0.23 + 0.16 * j;
        box(trim, -0.4 + 0.87 * Math.cos(a), s * 1.16 * Math.sin(a), 0.02, 0.29, 0.073, 0.24, s * a);
      }
    }
    if (/crossbow/.test(n)) box(ink, -0.52, 0, 0.2, 1.11, 0.19, 0.27);
  } else if (/staff|wand|rod/.test(n)) {
    if (tool) {
      add('drum', trim, 0.27, -0.55, 0, 0.37, 0.24, 0.37, 0, 0, Math.PI / 2);
      fan(0, 1, 0, 0, 0.51, 0.09);
    } else fan(0, 1.18, 0, 0, 0.59, 0.46);
    for (let j = 0; j < row; j++) add('drum', trim, 0, 0.31 - j * 0.21, 0, 0.33, 0.08, 0.33);
  } else if (/axe|hammer/.test(n)) {
    fan(0, 0.91, 0, 0, 0.46, 0.08);
    if (tool) add('drum', leather, 0, -0.59, 0, 0.31, 0.59, 0.31);
    if (/pickaxe/.test(n)) box(steel, 0, 0.95, 0, 1.36, 0.12, 0.37);
    for (const s of sides) {
      box(ink, s * 0.38, 0.72, 0.26, 0.13, 0.43, 0.08, -s * 0.28);
      jewel(trim, s * 0.38, 0.72, 0.31, 0.12, 0.26, 0.09);
    }
    stone(trim, 0, 0.71, 0.28, size, 0.31, 0.17);
  } else if (slot === 'weapon' || /blade/.test(n)) {
    for (const s of sides) {
      fan(s * 0.43, -0.43, 0.04, -s * (0.69 + profile * 0.17), 0.39, 0.06);
      if (/twin/.test(n)) jewel(steel, s * 0.26, 0.51, 0.08, 0.31, 1.64, 0.21);
    }
    box(ink, 0.035, /dagger/.test(n) ? -0.05 : 0.28, 0.13, 0.067, /dagger/.test(n) ? 0.48 : 1.06, 0.05);
    if (/2h/.test(n)) add('drum', leather, 0, -1.36, 0, 0.18, 0.66, 0.18);
  } else if (/bag|pouch|sack/.test(n)) {
    for (const s of sides) box(leather, s * 0.39, 0.16, 0.46, 0.16, 0.8, 0.15, -s * 0.26);
    for (const s of sides) add(shapes[cut], leather, s * 0.66, -0.18, 0, 0.42, 0.51 + row * 0.17, 0.72);
    fan(0, 0.6, 0, 0, 0.58, 0.23);
  } else if (/urn/.test(n)) {
    const w = /small/.test(n) ? 1.2 : /medium/.test(n) ? 1.48 : 1.77;
    stone(shade, 0, -0.24, 0, w, 1.73, w);
    add('drum', trim, 0, 0.56, 0, w * 0.74, 0.14, w * 0.74);
    add('drum', ink, 0, 0.65, 0, w * 0.57, 0.09, w * 0.57);
  } else {
    for (const s of sides) fan(s * 0.62, 0.4, 0.05, -s * 1.55, 0.26, 0.11);
  }
}
