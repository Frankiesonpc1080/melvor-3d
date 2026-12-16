import * as T from 'three';
import { detail } from './Art.js';

const ink = 0x30253b,
  leather = 0x8f472c,
  gold = 0xffb42d,
  ivory = 0xffedc2,
  green = 0x429944;
const sides = [-1, 1],
  tau = Math.PI * 2;
const minerals = {
  poison: 0x84ce3b,
  infernal: 0xea4530,
  lightning: 0x774ddf,
  leather: 0xbd6a36,
  hard: 0x683827,
  oak: 0x996235,
  willow: 0xc3a050,
  maple: 0xc44c25,
  redwood: 0x933729,
  elderwood: 0xd4ac73,
  magic: 0x944cdd,
  revenant: 0x51dbaa,
  carrion: 0x5d5f85,
  yew: 0x708342,
  bronze: 0xd17a43,
  iron: 0x948f98,
  steel: 0x92afbd,
  silver: 0xd8e1ee,
  gold,
  coal: 0x43394a,
  copper: 0xdb6831,
  tin: 0xb4b6c3,
  mithril: 0x438bec,
  adamant: 0x339563,
  adamantite: 0x339563,
  rune: 0x1cc1d3,
  runite: 0x1cc1d3,
  dragon: 0xd42f43,
  dragonite: 0xd42f43,
  corundum: 0xe94887,
  augite: 0x9062d9,
  crystal: 0x6ad6ef,
  divine: 0xffd979,
  topaz: 0xffa824,
  ruby: 0xf71342,
  diamond: 0xbbffff,
  sapphire: 0x285afa,
  emerald: 0x19ce71,
  water: 0x2c9bf2,
  fire: 0xff5423,
  earth: 0x76a634,
  air: 0x9bdaff,
  green: 0x31994f,
  red: 0xdc3939,
  blue: 0x3d65d4,
  black: 0x433448,
};

export function itemModel(item) {
  const group = new T.Group(),
    n = item.name.toLowerCase(),
    cat = item.category,
    slot = item.slot;
  let seed = 7;
  for (const char of n) seed = (seed * 31 + char.charCodeAt(0)) >>> 0;
  const words = n.split(/[^a-z]+/);
  const colors = words.filter((k) => Object.hasOwn(minerals, k)).map((k) => minerals[k]);
  const hue = new T.Color().setHSL((seed % 360) / 360, 0.73, 0.45, T.SRGBColorSpace);
  const c = colors[0] ?? item.color ?? item.tierColor ?? hue;
  const deep = new T.Color(c).multiplyScalar(0.43),
    light = new T.Color(c).lerp(new T.Color(ivory), 0.38);
  const jewel = colors[1] ?? hue;
  let tilt = 0;
  const has = (re) => re.test(n);
  const cooked = cat === 'food' && !has(/raw/);
  detail(group, (add) => {
    const oval = (...args) => add('stone', ...args);
    const box = (...args) => add('box', ...args);
    const disc = (color, x, y, z, w, h, d = w, ...rot) => add('drum', color, x, y, z, w, h, d, ...rot);
    const point = (...args) => add('cone', ...args);
    const gem = (...args) => add('gem', ...args);
    function loop(color, x, y, z, rx, ry, thick, start = 0, arc = tau) {
      const count = Math.ceil(arc * 3);
      for (let i = 0; i < count; i++) {
        const a = start + (arc * (i + 0.5)) / count;
        const dx = -rx * Math.sin(a),
          dy = ry * Math.cos(a);
        box(
          color,
          x + rx * Math.cos(a),
          y + ry * Math.sin(a),
          z,
          ((Math.hypot(dx, dy) * arc) / count) * 1.12,
          thick,
          thick,
          Math.atan2(dy, dx),
        );
      }
    }
    function leaf(x, y, z, r = 0) {
      oval(green, x, y, z, 0.24, 0.63, 0.14, r);
      oval(0x9dc94b, x + 0.045, y + 0.01, z + 0.04, 0.1, 0.49, 0.1, r);
    }
    function sprig(y) {
      for (const s of sides) leaf(s * 0.18, y, 0.03, -s * 0.92);
    }
    function bag() {
      oval(0xb36d3d, 0, 0, 0, 1.35, 1.36, 1.09);
      point(0xeab577, 0, 0.72, 0, 0.82, 0.55, 0.63, Math.PI);
      disc(gold, 0, 0.52, 0, 0.69, 0.14, 0.5);
      oval(ivory, 0, 0, 0.49, 0.72, 0.71, 0.11);
      for (let i = -1; i <= 1; i++) oval(c, i * 0.14, 0.04 - i * i * 0.12, 0.56, 0.15, 0.26, 0.13, -i * 0.48);
    }
    if (cat === 'fires') {
      if (has(/fire/)) {
        for (const s of sides) disc(leather, 0, -0.51, 0, 0.42, 1.79, 0.42, Math.PI / 2, s * 0.58);
        for (let i = -1; i <= 1; i++)
          point(0xff541e, i * 0.36, 0.12, 0, 0.72, 1.7 - i * i * 0.55, 0.71, -0.21 * i);
        point(gold, 0, 0, 0.29, 0.68, 1.19, 0.58);
      } else {
        box(ink, 0, 0, 0, 1.78, 1.38, 1.2);
        box(leather, 0, 0.6, 0, 2, 0.23, 1.36);
        box(gold, 0, -0.06, 0.64, 1.17, 0.72, 0.11);
        box(0xff6016, 0, -0.09, 0.71, 0.89, 0.49, 0.06);
        disc(ink, 0.47, 1, -0.21, 0.44, 0.82);
        disc(gold, 0.47, 1.38, -0.21, 0.57, 0.15);
      }
    } else if (has(/book|journal|permit/)) {
      box(ivory, 0, 0, 0, 1.26, 1.65, 0.48);
      for (const s of sides) box(c, 0, 0, s * 0.24, 1.39, 1.78, 0.12);
      box(leather, -0.61, 0, 0, 0.24, 1.78, 0.64);
      gem(gold, 0.1, 0.07, 0.33, 0.67, 1, 0.12);
      gem(deep, 0.1, 0.07, 0.4, 0.33, 0.62, 0.11);
    } else if (has(/crown/)) {
      disc(gold, 0, 0, 0, 1.61, 0.53);
      disc(0xab2138, 0, 0.21, 0, 1.44, 0.41);
      for (let i = 0; i < 8; i++) {
        const x = 0.71 * Math.cos((i * tau) / 8),
          z = 0.71 * Math.sin((i * tau) / 8);
        point(gold, x, 0.46, z, 0.5, 0.93, 0.48);
        oval(jewel, x, 0.89, z, 0.22, 0.24, 0.22);
      }
    } else if (has(/eyeball/)) {
      oval(ivory, 0, 0, 0, 1.6, 1.6, 1.6);
      oval(c, 0, 0, 0.59, 1.04, 1.12, 0.64);
      oval(ink, 0, 0, 0.87, 0.38, 0.72, 0.18);
      oval(ivory, -0.2, 0.24, 0.93, 0.18, 0.18, 0.14);
    } else if (has(/mushrooms|spores/)) {
      for (const i of [-1, 1]) {
        disc(ivory, i * 0.41, -0.25, 0, 0.41, 1.1);
        oval(0xdd3b24, i * 0.41, 0.3 + i * 0.16, 0, 1.22, 0.87, 1.12);
        for (let j = -1; j <= 1; j++)
          oval(ivory, i * 0.41 + j * 0.29, 0.51 + i * 0.16, 0.37 - j * j * 0.08, 0.19, 0.16, 0.2);
      }
    } else if (cat === 'logs' || has(/logs/)) {
      const bark = has(/magic|cursed|unholy/)
        ? c
        : new T.Color().setHSL(0.04 + (seed % 8) * 0.008, 0.53, 0.26 + (seed % 5) * 0.042, T.SRGBColorSpace);
      for (const [x, y] of [
        [-0.37, -0.24],
        [0.37, -0.24],
        [0, 0.36],
      ]) {
        disc(bark, x, y, 0, 0.76, 1.67, 0.76, 0, 0, Math.PI / 2);
        for (const [i, d] of [0.65, 0.47, 0.34, 0.13].entries())
          disc(i % 2 ? 0xb06b39 : 0xffcf84, x, y, 0.85 + i * 0.015, d, 0.042, d, 0, 0, Math.PI / 2);
      }
      sprig(0.92);
      if (has(/magic|unholy|cursed|elder|revenant/)) gem(hue, 0, 0.48, 0.97, 0.51, 0.62, 0.21);
      else if (has(/maple|oak|willow/)) leaf(0.42, 0.68, 0.53, -0.75);
      group.rotation.y = -0.78;
      tilt = -0.42;
    } else if (cat === 'ore' || has(/ ore|charcoal/)) {
      for (let i = -1; i <= 1; i++) {
        const x = i * 0.55,
          y = -0.31 * i * i;
        oval(0x544658, x, y, 0, 1, 1.12, 0.96, 0.35 * i);
        gem(c, x, y + 0.22, 0.29, 0.64, 0.99 + (seed % 4) * 0.1, 0.66, -i * 0.6);
        gem(light, x + 0.17, y + 0.02, 0.49, 0.35, 0.62, 0.31, -0.38);
      }
    } else if (cat === 'bar' || has(/plating/)) {
      for (const [x, y] of [
        [-0.32, 0],
        [0.32, 0],
        [0, 0.36],
      ]) {
        box(deep, x, y, 0, 0.62, 0.34, 1.56);
        box(c, x, y + 0.12, 0, 0.54, 0.26, 1.47);
        box(light, x - 0.16, y + 0.25, 0, 0.11, 0.022, 1.35);
        box(gold, x, y + 0.26, 0, 0.21, 0.026, 0.22, 0, 0.77);
      }
      group.rotation.y = -0.78;
      group.rotation.x = 0.27;
    } else if (cat === 'potion') {
      const lv = ['i', 'ii', 'iii', 'iv'].indexOf(words.at(-1)) + 1;
      const dye = new T.Color().setHSL(
        Array.from(n.replace(/ [iv]+$/, '')).reduce((a, b) => (a * 17 + b.charCodeAt(0)) % 353, 1) / 353,
        0.8,
        0.53,
        T.SRGBColorSpace,
      );
      const w = 1.13 + lv * 0.085;
      oval(dye, 0, -0.2, 0, w, 1.34, w);
      disc(0x99d9db, 0, 0.47, 0, 0.54, 0.55);
      disc(gold, 0, 0.61, 0, 0.73, 0.16);
      disc(leather, 0, 0.83, 0, 0.49, 0.29);
      disc(gold, 0, -0.75, 0, 0.86, 0.12);
      oval(ivory, -0.31, 0.02, w * 0.395, 0.19, 0.36, 0.12, -0.47);
      for (let i = 0; i < lv; i++) gem(ivory, (i - (lv - 1) / 2) * 0.18, -0.26, w * 0.51, 0.19, 0.32, 0.12);
    } else if (cat === 'herb' || has(/herb|grass|stem|flower/)) {
      for (let i = -2; i <= 2; i++) {
        const x = i * 0.32,
          y = 0.55 - 0.11 * i * i;
        disc(green, x * 0.54, -0.2, 0.02, 0.075, 1.47, 0.075, -i * 0.34);
        leaf(x, y, 0, -i * 0.51);
        oval(hue, x, y + 0.21, 0.1, 0.29, 0.31, 0.33);
      }
      box(gold, 0, -0.54, 0.12, 0.62, 0.19, 0.37);
    } else if (cat === 'seed' || has(/pouch|bag|purse|sack|seeds|flour|backpack/)) bag();
    else if (has(/soup|stew/)) {
      point(hue, 0, -0.22, 0, 1.67, 1.28, 1.67, Math.PI);
      disc(ivory, 0, 0.36, 0, 1.82, 0.17);
      disc(has(/cream|corn/) ? ivory : has(/mushroom|beef/) ? leather : 0xef832c, 0, 0.47, 0, 1.58, 0.08);
      for (let i = 0; i < 7; i++)
        oval(
          [green, ivory, leather][i % 3],
          Math.cos(i * 5 + (seed % 19)) * 0.49,
          0.54,
          Math.sin(i * 5 + (seed % 19)) * 0.46,
          0.26,
          0.14,
          0.25,
        );
      disc(leather, 0.55, 0.84, 0, 0.12, 1.22, 0.12, -0.58);
      group.rotation.x = 0.35;
    } else if (has(/pizza|pie|bread|cake|sandwich|cheese/)) {
      if (has(/cheese/)) {
        box(gold, 0, 0, 0, 1.78, 1.06, 1.1);
        for (let i = -1; i <= 1; i++) oval(0xcd6929, 0.54 * i, 0.24 - i * i * 0.42, 0.54, 0.33, 0.32, 0.05);
      } else if (has(/pie/)) {
        disc(leather, 0, 0, 0, 1.71, 0.43);
        oval(0xe99947, 0, 0.19, 0, 1.79, 0.54, 1.78);
        for (const s of sides)
          for (let j = -1; j <= 1; j++) box(ivory, 0, 0.47, j * 0.4, 1.32, 0.05, 0.13, 0, s * 0.71);
        group.rotation.x = 0.42;
      } else if (has(/bread/)) {
        oval(0xc77830, 0, 0, 0, 1.95, 1.09, 1.19);
        for (let i = -1; i <= 1; i++) oval(0xffce77, i * 0.42, 0.38, 0.08, 0.15, 0.28, 0.86, -0.3, 0.34);
      } else {
        const tall = has(/cake|sandwich/);
        for (let i = 0; i < (tall ? 5 : 2); i++)
          disc(i % 2 ? (has(/strawberry|cherry/) ? 0xff969b : ivory) : 0xd68b39, 0, i * 0.19, 0, 1.64, 0.21);
        for (let i = 0; i < 7; i++)
          oval(
            i % 3 ? 0xc83335 : green,
            0.54 * Math.cos(i + (seed % 23)),
            tall ? 0.98 : 0.34,
            0.54 * Math.sin(i + (seed % 23)),
            0.3,
            tall ? 0.29 : 0.12,
            0.31,
          );
        group.rotation.x = tall ? 0.13 : 0.51;
      }
    } else if (has(/shrimp|lobster|crab/)) {
      const shell = has(/frost|blue/) ? 0x41a3cc : cooked ? 0xff7045 : 0xc34b4e;
      for (let i = -1; i <= 1; i++) oval(shell, 0, i * 0.32, 0, 1.16 - i * i * 0.42, 0.58, 0.81);
      for (const s of sides) {
        oval(shell, s * 0.72, 0.29, 0, 0.53, 0.69, 0.47, -s * 0.61);
        oval(ink, s * 0.21, 0.45, 0.33, 0.18, 0.21, 0.17);
        for (let j = 0; j < 3; j++) disc(shell, s * 0.59, -0.1 - j * 0.18, 0, 0.09, 0.72, 0.09, s * 1.03);
      }
      if (!has(/crab/)) for (const s of sides) oval(shell, s * 0.14, -0.71, 0, 0.37, 0.49, 0.27, s * 0.67);
    } else if (
      !has(/manta ray/) &&
      (cat === 'raw_fish' ||
        has(/herring|swordfish/) ||
        (cooked && !has(/beef|chicken|cabbage|berry|melon|corn|carrot/)))
    ) {
      const fish = cooked
        ? new T.Color().setHSL(0.045 + (seed % 52) / 1000, 0.68, 0.42 + (seed % 12) / 100, T.SRGBColorSpace)
        : c;
      const marks = 2 + (seed % 4);
      for (let j = 0; j < marks; j++)
        oval(cooked ? leather : deep, -0.22 + j * 0.14, 0.14, 0.31, 0.087, 0.31, 0.08, 0.31);
      const tall = has(/ray|blowfish/) ? 1.34 : has(/eel/) ? 0.48 : 0.87;
      oval(fish, 0, 0, 0, 1.76, tall, 0.74);
      oval(ivory, -0.04, -tall * 0.23, 0.12, 1.33, tall * 0.45, 0.54);
      for (const s of sides) oval(fish, 1, s * 0.23, 0, 0.44, 0.76, 0.23, -s * 0.74);
      point(deep, 0.06, tall * 0.49, 0, 0.73, 0.56, 0.19, -0.34);
      oval(ivory, -0.51, 0.11, 0.29, 0.37, 0.36, 0.18);
      oval(ink, -0.54, 0.12, 0.38, 0.21, 0.23, 0.09);
      oval(fish, 0.18, -0.07, 0.39, 0.54, 0.29, 0.14, -0.36);
      if (has(/swordfish/)) point(fish, -1.06, 0, 0, 0.21, 0.85, 0.19, Math.PI / 2);
      tilt = 0.23;
    } else if (has(/carrot|chilli|corn|banana/)) {
      point(has(/carrot/) ? 0xf98220 : has(/chilli/) ? 0xf0392c : gold, 0, 0, 0, 0.82, 1.65, 0.8, Math.PI);
      sprig(0.87);
      tilt = -0.52;
    } else if (has(/apple|cherr|tomato|berr|pumpkin|melon|cabbage|onion|potato|starfruit/)) {
      const fruit = has(/cabbage|melon/)
        ? green
        : has(/pumpkin/)
          ? 0xe6771a
          : has(/onion|potato/)
            ? 0xe4ba7b
            : 0xe73a46;
      for (const s of sides) oval(fruit, s * 0.22, 0, 0, 1.09, 1.32, 1.23);
      disc(leather, 0, 0.71, 0, 0.12, 0.5, 0.12, -0.24);
      leaf(0.24, 0.83, 0, -0.92);
      oval(ivory, -0.34, 0.25, 0.54, 0.14, 0.26, 0.08, -0.41);
    } else if (has(/beef|chicken/)) {
      oval(0xb84c30, 0, 0, 0, 1.22, 1.48, 1.27);
      disc(ivory, 0, 0.84, 0, 0.23, 0.67);
      for (const s of sides) oval(ivory, 0.13 * s, 1.13, 0, 0.34, 0.31, 0.32);
      tilt = -0.68;
    } else if (has(/bones?/)) {
      disc(ivory, 0, 0, 0, 0.38, 1.63);
      for (const s of sides) for (const j of sides) oval(ivory, s * 0.18, j * 0.78, 0, 0.49, 0.49, 0.47);
      if (n !== 'bones') disc(hue, 0, 0, 0, 0.41, 0.38);
      tilt = -0.75;
    } else if (slot === 'ring' || slot === 'amulet') {
      const chain = slot === 'amulet';
      loop(c, 0, 0, 0, 0.69, 0.74, chain ? 0.1 : 0.25);
      const y = chain ? -0.69 : 0.75;
      oval(gold, 0, y, 0, 0.8, 0.57, 0.52);
      gem(jewel, 0, y, 0.19, 0.7, 0.8, 0.52);
      tilt = chain ? 0 : -0.37;
    } else if (slot === 'helmet' && has(/hat|hood/)) {
      if (has(/chef/)) {
        disc(ivory, 0, 0, 0, 1.16, 0.68);
        for (let i = -1; i <= 1; i++) oval(ivory, i * 0.48, 0.51, 0, 0.97, 1.21 - i * i * 0.28, 1.26);
      } else {
        disc(deep, 0, -0.51, 0, 2.01, 0.14);
        point(c, 0, 0.21, 0, 1.31, 1.86, 1.26, -0.26);
        disc(leather, -0.11, -0.26, 0, 1.24, 0.26);
        gem(gold, -0.09, -0.25, 0.63, 0.43, 0.51, 0.22);
        oval(jewel, 0.22, 1.07, 0, 0.24, 0.25, 0.23);
      }
    } else if (slot === 'helmet') {
      oval(c, 0, 0.14, 0, 1.56, 1.44, 1.49);
      disc(deep, 0, -0.2, 0, 1.46, 0.85);
      box(ink, 0, -0.13, 0.63, 1.12, 0.38, 0.29);
      for (const s of sides) {
        box(c, 0.54 * s, -0.34, 0.55, 0.32, 0.77, 0.44, -s * 0.17);
        oval(gold, 0.62 * s, 0.19, 0.44, 0.18, 0.18, 0.25);
      }
      box(gold, 0, 0.24, 0.74, 1.29, 0.14, 0.16);
      box(gold, 0, -0.06, 0.79, 0.16, 0.68, 0.12);
      oval(jewel, 0, 0.9, -0.02, 0.33, 0.66, 1.29);
    } else if (slot === 'body' || slot === 'cape' || has(/ top$/)) {
      box(c, 0, 0, 0, 1.38, 1.6, 0.79);
      for (const s of sides) {
        oval(light, 0.76 * s, 0.59, 0, 0.8, 0.72, 1.02);
        box(gold, 0.33 * s, 0.18, 0.47, 0.77, 0.12, 0.13, s * 0.49);
      }
      disc(ink, 0, 0.82, 0, 0.76, 0.09, 0.68);
      box(leather, 0, -0.58, 0, 1.5, 0.26, 0.92);
      box(gold, 0, -0.58, 0.51, 0.43, 0.31, 0.13);
      gem(jewel, 0, 0.12, 0.55, 0.38, 0.62, 0.26);
      if (slot === 'cape') point(deep, 0, -0.35, -0.33, 2.8, 3.2, 0.85);
    } else if (slot === 'legs' || slot === 'boots' || slot === 'gloves') {
      for (const s of sides) {
        const x = s * 0.42;
        box(c, x, 0, 0, 0.71, slot === 'legs' ? 1.75 : 1.17, 0.76);
        box(gold, x, slot === 'legs' ? 0.59 : 0.53, 0, 0.78, 0.19, 0.86);
        gem(hue, x, 0.33, 0.41, 0.31, 0.39, 0.19);
        if (slot === 'boots') {
          oval(light, x, -0.41, 0.39, 0.83, 0.67, 1.29);
          box(leather, x, -0.68, 0.21, 0.81, 0.19, 1.47);
        } else if (slot === 'gloves') {
          oval(c, x + s * 0.34, -0.16, 0.13, 0.32, 0.67, 0.5, -s * 0.44);
          for (let j = -1; j <= 1; j++) oval(light, x + j * 0.23, -0.54, 0.04, 0.25, 0.49, 0.66);
        } else oval(light, x, -0.17, 0.33, 0.74, 0.78, 0.41);
      }
    } else if (slot === 'shield') {
      disc(c, 0, 0, 0, 1.89, 0.32, 1.89, 0, 0, Math.PI / 2);
      loop(gold, 0, 0, 0.19, 0.91, 0.91, 0.16);
      gem(gold, 0, 0, 0.23, 1.17, 1.63, 0.46);
      gem(jewel, 0, 0, 0.48, 0.64, 1.03, 0.35);
    } else if (has(/bow/) && !has(/bowstring/)) {
      if (has(/longbow/)) group.scale.y = 1.32;
      if (!has(/\(u\)/)) gem(hue, 0.46, 0.02, 0.16, 0.26, 0.33, 0.12);
      loop(c, -0.4, 0, 0, 0.87, 1.16, 0.19, -Math.PI / 2, Math.PI);
      box(ivory, -0.4, 0, 0, 0.054, 2.31, 0.05);
      for (const s of sides) oval(gold, -0.4, 1.12 * s, 0, 0.25, 0.25, 0.25);
      box(leather, 0.46, 0, 0, 0.26, 0.59, 0.25);
      if (has(/crossbow/)) box(leather, -0.32, 0, 0, 2, 0.25, 0.35);
      tilt = -0.5;
    } else if (slot === 'quiver' || has(/arrow|javelin|bolt|feather/)) {
      for (let i = -1; i <= 1; i++) {
        const x = i * 0.45;
        disc(leather, x, 0, 0, 0.13, 1.64);
        point(c, x, 0.74, 0, 0.53, 0.79, 0.5);
        for (const s of sides)
          oval(has(/feather/) ? ivory : jewel, x + s * 0.1, -0.65, 0, 0.21, 0.64, 0.16, s * 0.31);
      }
      tilt = -0.63;
    } else if (has(/staff|wand| rod/)) {
      disc(leather, 0, 0, 0, 0.22, 2.22);
      for (const y of [-1, 0.6, 0.96]) disc(gold, 0, y, 0, 0.33, 0.16);
      if (cat === 'rods') loop(gold, 0.27, -0.55, 0, 0.26, 0.26, 0.14);
      else {
        loop(gold, 0, 1.18, 0, 0.48, 0.54, 0.11);
        gem(hue, 0, 0.57, 0.21, 0.28, 0.43, 0.14);
        gem(c, 0, 1.18, 0.04, 0.76, 0.95, 0.74);
      }
      tilt = -0.48;
    } else if (has(/axe|hammer/)) {
      disc(leather, 0, 0, 0, 0.23, 2.19);
      for (const y of [-0.97, 0.44, 0.88]) disc(gold, 0, y, 0, 0.31, 0.14);
      box(c, 0, 0.71, 0, 1.21, 0.49, 0.49);
      for (const s of sides) {
        if (has(/pickaxe/)) point(c, s * 0.73, 0.59, 0, 0.53, 0.83, 0.49, -s * 1.84);
        else box(light, s * 0.64, 0.68, 0, 0.21, has(/hammer/) ? 0.6 : 0.93, 0.45, s * 0.14);
      }
      tilt = -0.62;
    } else if (slot === 'weapon' || has(/blade/)) {
      disc(leather, 0, -0.83, 0, 0.21, 0.91);
      oval(gold, 0, -1.21, 0, 0.4, 0.4, 0.41);
      box(gold, 0, -0.44, 0, 1.04, 0.19, 0.31);
      gem(jewel, 0, -0.42, 0.17, 0.39, 0.44, 0.2);
      const h = has(/dagger/) ? 0.71 : 1.36;
      box(c, 0, h / 2 - 0.33, 0, 0.43, h, 0.23);
      box(light, -0.13, h / 2 - 0.33, 0.13, 0.13, h, 0.035);
      point(c, 0, h - 0.09, 0, 0.49, 0.61, 0.27, has(/scimitar/) ? -0.34 : 0);
      tilt = -0.66;
    } else if (has(/manta ray/)) {
      gem(c, 0, 0, 0, 2.25, 1.38, 0.43);
      oval(light, 0, 0.12, 0, 0.7, 1.1, 0.48);
      for (const s of sides) oval(ink, 0.17 * s, 0.4, 0.18, 0.14, 0.14, 0.17);
      point(deep, 0, -0.85, 0, 0.16, 1, 0.18, Math.PI);
    } else if (cat === 'chest' || cat === 'loot') {
      box(leather, 0, 0, 0, 1.87, 1.13, 1.24);
      disc(c, 0, 0.49, 0, 1.25, 1.88, 1.25, Math.PI / 2);
      box(ink, 0, 0.26, 0, 1.94, 0.11, 1.32);
      for (const s of sides) box(gold, s * 0.71, 0.14, 0, 0.18, 1.46, 1.35);
      box(gold, 0, 0.23, 0.69, 0.42, 0.47, 0.12);
      oval(ink, 0, 0.23, 0.77, 0.16, 0.23, 0.09);
    } else if (cat === 'rune' || cat === 'familiar' || has(/sigil/)) {
      oval(cat === 'rune' ? 0xdad1c6 : deep, 0, 0, 0, 1.72, 1.87, 0.74);
      const count = 3 + (seed % 4);
      for (let i = 0; i < count; i++) {
        const a = (i * tau) / count;
        box(ink, 0.37 * Math.cos(a), 0.37 * Math.sin(a), 0.36, 0.62, 0.22, 0.12, a + 0.43);
        box(c, 0.37 * Math.cos(a), 0.37 * Math.sin(a), 0.44, 0.52, 0.12, 0.08, a + 0.43);
      }
      gem(jewel, 0, 0, 0.47, 0.57, 0.7, 0.29);
    } else if (has(/hide|leather/)) {
      for (let i = 0; i < 3; i++) box(i === 1 ? deep : c, 0, i * 0.22, 0, 1.53, 0.21, 1.29, 0, i * 0.27);
      box(gold, 0, 0.24, 0, 0.22, 0.77, 1.64);
    } else if (has(/dust|ash|compost|spores/)) {
      bag();
      for (let i = 0; i < 4; i++) gem(gold, 0.65 * Math.sin(i * 3), 1 + i * 0.11, 0, 0.23, 0.33, 0.23);
    } else {
      for (let i = -1; i <= 1; i++)
        gem(i === 0 ? c : light, i * 0.44, -i * i * 0.25, 0, 0.85, 1.96 - 0.73 * i * i, 0.86, -i * 0.39);
      gem(ivory, -0.14, 0.39, 0.33, 0.14, 0.41, 0.13, -0.24);
    }
  });
  group.rotation.z = tilt;
  return group;
}
