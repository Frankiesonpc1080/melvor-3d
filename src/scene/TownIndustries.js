// Distinct working silhouettes above the shared township roofs.
export function industries(add, id) {
  const timber = 0x694134,
    cedar = 0xba7140,
    gold = 0xf1af43,
    ash = 0x424457,
    cream = 0xffebc0,
    scarlet = 0xcc4436,
    jade = 0x278678,
    slate = 0x778394;
  const box = (...args) => add('box', ...args);
  const drum = (c, x, y, z, d, h) => add('drum', c, x, y, z, d, h, d);
  const sides = [-1, 1];
  const cap = (colour, x, y, z, width) => {
    add('roof', colour, x, y, z, width, 0.36, width);
    add('gem', gold, x, y + 0.21, z, 0.13, 0.23, 0.13);
  };
  function wheel(x, y, z, r) {
    for (let j = 0; j < 12; j++) {
      const a = (j * Math.PI) / 6;
      box(cedar, x + r * Math.cos(a), y + r * Math.sin(a), z, 0.073, r * 0.56, 0.13, a);
      if (j < 3) box(gold, x, y, z, 2 * r, 0.052, 0.072, a * 2);
    }
    add('drum', ash, x, y, z, 0.18, 0.19, 0.18, 0, 0, Math.PI / 2);
  }
  function frame(w, h) {
    for (const s of sides) {
      box(timber, s * w, 2.04 + h * 0.5, 0.42, 0.098, h + 1, 0.15);
      box(gold, s * w, 2.04 + h, 0.42, 0.157, 0.13, 0.21);
    }
    box(cedar, 0, 2.08 + h, 0.42, w * 2 + 0.3, 0.12, 0.18);
  }
  function cupola(c, w, h) {
    box(cream, 0, 2.1, 0, w, 1 + h, w);
    for (const s of sides) {
      box(timber, s * w * 0.22, 2.38 + h, w * 0.5, 0.1, 0.27, 0.07);
      box(c, s * w * 0.5, 2.36 + h, 0, 0.07, 0.24, w * 0.61);
    }
    cap(c, 0, 2.73 + h, 0, w + 0.25);
  }
  function crop(x, y, z, c) {
    drum(cedar, x, y, z, 0.36, 0.29);
    drum(gold, x, y + 0.11, z, 0.41, 0.061);
    for (let j = 0; j < 5; j++) {
      const a = j * Math.PI * 0.4;
      add(
        'gem',
        j % 2 ? jade : 0x6e9f44,
        x + 0.145 * Math.cos(a),
        y + 0.29,
        z + 0.145 * Math.sin(a),
        0.14,
        0.46,
        0.21,
        -0.81,
        -a,
      );
    }
    add('stone', c, x, y + 0.46, z, 0.228, 0.24, 0.228);
  }
  switch (id) {
    case 'carpenters_workshop':
      for (let j = -1; j <= 1; j++) {
        box(j ? cedar : cream, j * 0.215, 1.88, 0.7, 0.176, 1.16, 0.16, -j * 0.22);
        box(timber, 0, 1.76 + j * 0.22, 0.81, 0.76, 0.067, 0.073);
      }
      break;
    case 'carpenters_factory':
      frame(0.48, 0.46);
      wheel(0, 2.29, 0.63, 0.41);
      break;
    case 'carpenters_foundry':
      for (let j = -1; j <= 1; j++) {
        box(ash, j * 0.39, 1.92, 0.43, 0.37, 0.64, 0.6);
        box(0xb65836, j * 0.39, 2.27, 0.43, 0.51, 0.09, 0.73, 0.47);
        box(gold, j * 0.39, 2.13, 0.75, 0.21, 0.13, 0.045);
      }
      break;
    case 'carpenters_estate':
      cupola(cedar, 0.58, 0.14);
      wheel(0, 2.28, 0.45, 0.21);
      break;
    case 'miners_pit':
      frame(0.49, 0.72);
      wheel(0, 2.81, 0.55, 0.21);
      box(ash, 0, 2.39, 0.7, 0.044, 0.64, 0.044);
      drum(slate, 0, 2.11, 0.7, 0.32, 0.29);
      break;
    case 'miners_field':
      box(cedar, 0, 1.88, 0.56, 1.56, 0.14, 0.55);
      for (let i = -2; i <= 2; i++)
        add(
          'gem',
          i % 2 ? 0x82deec : 0x558ab3,
          i * 0.26,
          2.06,
          0.58,
          0.31,
          1.13 - 0.28 * Math.abs(i),
          0.32,
          -i * 0.24,
        );
      break;
    case 'miners_quarry':
      for (let j = 0; j < 3; j++) {
        box(j === 1 ? ash : slate, 0, 1.93 + j * 0.23, 0.49, 1.44 - j * 0.34, 0.238, 0.68);
        for (const s of sides) box(gold, s * (0.57 - j * 0.16), 1.93 + j * 0.23, 0.84, 0.09, 0.19, 0.048);
      }
      break;
    case 'miners_estate':
      frame(0.45, 0.63);
      cap(ash, 0, 2.89, 0.42, 1.34);
      add('gem', 0x72eaca, 0, 2.39, 0.5, 0.53, 0.65, 0.46);
      break;
    case 'blacksmiths_smithy':
      drum(ash, 0, 2.08, 0.52, 0.48, 0.33);
      add('cone', scarlet, 0, 2.32, 0.52, 0.53, 0.55, 0.52, Math.PI);
      drum(gold, 0, 2.57, 0.52, 0.64, 0.09);
      break;
    case 'blacksmiths_workshop':
      for (let j = -1; j <= 1; j++) {
        const h = j === 0 ? 2.77 : 2.38;
        drum(ash, j * 0.38, h - 0.53, 0.52, 0.25, 1.08);
        drum(cedar, j * 0.38, h, 0.52, 0.34, 0.145);
        drum(gold, j * 0.38, h - 0.21, 0.52, 0.282, 0.056);
      }
      break;
    case 'blacksmiths_forge':
      for (let j = 0; j < 4; j++)
        drum(j % 2 ? ash : 0xb94f36, 0, 1.92 + j * 0.19, 0.45, 0.92 - j * 0.13, 0.2);
      drum(gold, 0, 2.63, 0.45, 0.59, 0.123);
      for (const s of sides) add('gem', 0xff8635, s * 0.083, 2.74, 0.45, 0.22, 0.42, 0.26, -s * 0.28);
      break;
    case 'blacksmiths_estate':
      cupola(scarlet, 0.68, 0.28);
      for (const s of sides) box(gold, s * 0.26, 2.27, 0.49, 0.09, 0.86, 0.09, -s * 0.64);
      break;
    case 'hunters_cabin':
    case 'hunters_lodge':
      for (const s of sides) {
        box(cream, s * 0.22, 2.06, 0.85, 0.078, 0.89, 0.079, -s * 0.64);
        box(cream, s * 0.19, 2.29, 0.85, 0.062, 0.4, 0.064, s * 0.23);
        if (id === 'hunters_lodge') {
          box(cream, s * 0.53, 2.41, 0.85, 0.071, 0.45, 0.079, -s * 0.82);
          box(cream, s * 0.43, 2.55, 0.85, 0.057, 0.39, 0.069);
          box(cedar, s * 0.6, 1.53, 0.46, 0.32, 0.48, 0.34);
          box(timber, s * 0.6, 1.613, 0.64, 0.147, 0.16, 0.052);
          cap(jade, s * 0.6, 1.87, 0.46, 0.52);
        }
      }
      add('gem', timber, 0, 1.87, 0.866, 0.46, 0.51, 0.22);
      break;
    case 'hunters_villa':
      for (const s of sides) {
        box(cedar, s * 0.51, 1.87, 0.32, 0.54, 0.76, 0.52);
        box(ash, s * 0.51, 2.07, 0.593, 0.23, 0.25, 0.053);
        cap(jade, s * 0.51, 2.41, 0.32, 0.79);
      }
      break;
    case 'hunters_estate':
      cupola(0x365c55, 0.86, 0.35);
      drum(timber, 0, 3.37, 0, 0.066, 0.71);
      add('gem', scarlet, 0.27, 3.53, 0, 0.65, 0.29, 0.052);
      break;
    case 'gatherers_hut':
      crop(0, 2.19, 0.36, scarlet);
      break;
    case 'gatherers_lodge':
      box(cedar, 0, 1.914, 0.47, 1.47, 0.186, 0.49);
      for (const s of sides) crop(s * 0.431, 2.12, 0.46, gold);
      break;
    case 'gatherers_villa':
      frame(0.59, 0.54);
      for (let i = -2; i <= 2; i++) {
        add('stone', i % 2 ? jade : 0x87aa42, i * 0.293, 2.72, 0.42, 0.46, 0.34, 0.46);
        add('stone', i % 2 ? scarlet : gold, i * 0.293, 2.62, 0.63, 0.161, 0.184, 0.18);
      }
      break;
    case 'gatherers_estate':
      cupola(0x639341, 0.72, 0.05);
      for (const s of sides) crop(s * 0.66, 1.85, 0.18, 0xf6ad76);
  }
}
