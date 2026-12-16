import { professions } from '../data/workLevels.js';

const brass = 0xffc759,
  linen = 0xffefca,
  hide = 0x6c3b2a,
  ink = 0x282439;
const sides = [-1, 1];

export function headdress(p, type, tier) {
  const [, coat, trim, style] = professions[type];
  const band = (c, y, w, h, d = w) => p('band', c, 0, y, 0, w, h, d);
  const pin = tier >= 5 ? brass : trim;
  if (style === 'toque') {
    band(linen, 0.505, 0.811, 0.24);
    for (let i = -1; i <= 1; i++)
      p(
        'puff',
        i ? 0xf8e2b7 : linen,
        i * 0.238,
        0.718 + (i ? 0 : 0.074),
        0,
        0.489,
        0.43,
        0.746,
        0,
        0,
        -i * 0.21,
      );
    band(trim, 0.432, 0.821, 0.043);
  } else if (style === 'hardhat' || style === 'lamp') {
    p('puff', trim, 0, 0.528, 0, 0.839, 0.53, 0.843);
    band(trim, 0.433, 0.928, 0.08);
    p('box', brass, 0, 0.692, 0, 0.112, 0.145, 0.55);
    if (style === 'lamp')
      for (const [z, r, c] of [
        [0.453, 0.272, ink],
        [0.488, 0.22, brass],
        [0.526, 0.164, 0xfff9db],
      ])
        p('band', c, 0, 0.57, z, r, 0.066, r, Math.PI / 2);
    else
      for (const s of sides) p('box', coat, s * 0.202, 0.58, 0.307, 0.057, 0.16, 0.097, -0.27, 0, -s * 0.26);
  } else if (style === 'goggles') {
    band(hide, 0.506, 0.815, 0.126);
    p('box', brass, 0, 0.506, 0.399, 0.209, 0.05, 0.079);
    for (const s of sides)
      for (const [z, w, c] of [
        [0.37, 0.278, ink],
        [0.411, 0.229, brass],
        [0.453, 0.178, 0x318fa1],
      ])
        p('band', c, s * 0.158, 0.502, z, w, 0.06, w, Math.PI / 2);
  } else if (style === 'band' || style === 'ribbon' || style === 'circlet') {
    band(style === 'circlet' ? brass : trim, 0.427, 0.8, 0.085);
    p('gem', coat, 0, 0.448, 0.406, 0.139, 0.211, 0.06);
    if (style === 'circlet')
      for (const s of sides) p('tip', pin, 0.21 * s, 0.529, 0.332, 0.155, 0.304, 0.085, 0, 0, -s * 0.35);
    else
      for (const s of sides)
        p('box', s < 0 ? coat : trim, s * 0.087, 0.272, -0.361, 0.106, 0.439, 0.063, 0.24, 0, s * 0.3);
  } else if (['stars', 'horns', 'herbs', 'straw', 'bucket'].includes(style)) {
    const c = style === 'straw' ? trim : coat;
    const wide = style === 'straw' ? 0.973 : style === 'bucket' ? 0.974 : 1.07;
    band(c, 0.435, wide, 0.064, wide * 0.93);
    if (style === 'bucket' || style === 'straw') {
      band(c, 0.546, 0.781, 0.214);
      p('puff', c, 0, 0.648, 0, 0.762, 0.235, 0.745);
      band(style === 'bucket' ? trim : hide, 0.522, 0.802, 0.068);
      if (style === 'straw')
        for (let i = 0; i < 16; i++)
          p(
            'box',
            linen,
            0.423 * Math.sin(i * 0.393),
            0.47,
            0.395 * Math.cos(i * 0.393),
            0.018,
            0.021,
            0.092,
            0,
            i * 0.393,
          );
    } else {
      const tall = style === 'stars';
      p('tip', coat, -0.034, tall ? 0.844 : 0.719, -0.04, 0.836, tall ? 0.953 : 0.704, 0.86, -0.13, 0, 0.162);
      band(tall ? brass : trim, 0.53, 0.769, 0.087);
      if (tall) {
        p('tip', coat, -0.216, 1.217, -0.09, 0.224, 0.419, 0.21, -0.19, 0, 1.23);
        p('gem', brass, -0.42, 1.169, -0.109, 0.137, 0.193, 0.134);
        for (let i = 0; i < 7; i++)
          p(
            'gem',
            i % 2 ? linen : trim,
            0.194 * Math.sin(i * 2) - 0.067,
            0.618 + i * 0.059,
            0.249 - 0.028 * i,
            0.066,
            0.106,
            0.063,
          );
      }
      if (style === 'horns')
        for (const s of sides) {
          p('tip', linen, 0.339 * s, 0.77, 0, 0.213, 0.577, 0.196, -0.14, 0, -s * 0.55);
          p('band', brass, 0.282 * s, 0.673, 0, 0.19, 0.08, 0.19, 0, 0, -s * 0.55);
        }
    }
    if (['herbs', 'straw', 'bucket'].includes(style)) {
      for (const s of sides)
        p('gem', 0x93bd5d, 0.293, 0.612, s * 0.111 + 0.198, 0.127, 0.302, 0.094, s * 0.48, 0, -0.45);
      p('puff', style === 'straw' ? linen : trim, 0.289, 0.55, 0.29, 0.168, 0.17, 0.142);
    }
  } else if (style === 'veil' || style === 'hood') {
    p('puff', coat, 0, 0.31, -0.154, 0.932, 0.953, 0.813);
    p('puff', coat, 0, 0.551, 0.071, 0.91, 0.481, 0.735);
    for (const s of sides) p('puff', coat, 0.351 * s, 0.255, 0.081, 0.226, 0.636, 0.547, 0, 0, 0.15 * s);
    p('gem', pin, 0, 0.401, 0.413, 0.101, 0.153, 0.063);
    if (style === 'hood') p('box', coat, 0, 0.042, 0.318, 0.495, 0.139, 0.117);
    else band(brass, 0.471, 0.899, 0.047);
  } else {
    p('puff', coat, style === 'beret' ? -0.073 : 0, 0.551, -0.024, 0.853, 0.392, 0.818, 0.041, 0, 0.13);
    band(trim, 0.433, 0.814, 0.115);
    if (style === 'knit') p('puff', linen, 0, 0.816, -0.044, 0.228, 0.209, 0.211);
    if (style === 'feather') {
      p('box', coat, 0, 0.408, 0.324, 0.612, 0.07, 0.407, -0.074);
      for (let i = 0; i < 3; i++)
        p(
          'gem',
          i === 1 ? 0xe96242 : linen,
          -0.32 - i * 0.043,
          0.658 + i * 0.045,
          0.11 - i * 0.043,
          0.124,
          0.404,
          0.068,
          -0.25,
          0,
          0.57,
        );
    }
    if (style === 'beret') p('band', trim, -0.115, 0.752, 0, 0.091, 0.092, 0.083);
  }
  if (tier >= 4) p('gem', pin, -0.334, 0.448, 0.258, 0.106, 0.166, 0.103);
}

export function smock(p, type, tier) {
  const [, coat, trim] = professions[type];
  const robe = ['astrology', 'summoning', 'prayer', 'runecrafting', 'herblore'].includes(type);
  const apron = ['crafting', 'cooking', 'farming', 'township', 'smithing', 'fletching'].includes(type);
  const light = type === 'agility' || type === 'thieving';
  p('band', coat, 0, 0.356, 0, 0.832, 0.805, 0.615);
  p('band', coat, 0, 0.013, 0, 0.825, 0.177, 0.609);
  p('band', hide, 0, 0.146, 0, 0.863, 0.099, 0.631);
  p('band', trim, 0, 0.689, 0, 0.854, 0.093, 0.694);
  if (apron) {
    p('box', coat, 0, 0.311, 0.34, 0.478, 0.713, 0.05);
    p('box', trim, 0, 0.146, 0.369, 0.318, 0.168, 0.031);
    for (const s of sides) {
      p('box', hide, s * 0.219, 0.444, 0.353, 0.061, 0.522, 0.052, 0, 0, -s * 0.13);
      p('puff', brass, s * 0.217, 0.509, 0.384, 0.047, 0.057, 0.053);
    }
  } else {
    for (const s of sides) p('box', trim, s * 0.144, 0.49, 0.329, 0.048, 0.488, 0.049, 0, 0, -s * 0.55);
    p('gem', brass, 0, 0.383, 0.36, 0.166, 0.184, 0.052);
  }
  if (tier >= 5) {
    // Pleats flare behind the legs. The max-level mantle adds a crystal clasp and rays.
    const edge = tier === 6 ? 0x98f7fa : brass;
    for (let j = -4; j <= 4; j++) {
      const hem = 1.04 + (tier === 6 ? 0.12 : 0) - Math.abs(j) * 0.039;
      const x = j * 0.09;
      p(
        'box',
        Math.abs(j) === 4 ? edge : coat,
        x,
        0.73 - hem / 2,
        -0.386,
        0.105,
        hem,
        0.068,
        0.23,
        0,
        j * 0.034,
      );
      p('gem', trim, x * 1.16, 0.76 - hem, -0.525, 0.115, 0.135, 0.065);
    }
    for (const s of sides) {
      p('puff', edge, s * 0.286, 0.693, 0.265, 0.13, 0.13, 0.081);
      p('box', trim, s * 0.127, 0.321, -0.46, 0.04, 0.371, 0.042, 0.23, 0, s * 0.73);
      if (tier === 6) {
        for (let i = 0; i < 3; i++)
          p(
            'gem',
            i === 1 ? edge : brass,
            s * (0.119 + 0.071 * i),
            0.438 - i * 0.059,
            -0.472,
            0.076,
            0.204,
            0.041,
            0,
            0,
            s * (0.51 + i * 0.24),
          );
      }
    }
    p('gem', edge, 0, 0.32, -0.473, 0.185, 0.28, 0.056);
  } else if (robe) {
    for (let j = -3; j <= 3; j++)
      p(
        'box',
        Math.abs(j) === 3 ? trim : coat,
        j * 0.108,
        0.264,
        -0.348 + Math.abs(j) * 0.02,
        0.12,
        0.948 - 0.033 * Math.abs(j),
        0.069,
        0.168,
      );
    for (let i = 0; i < 4; i++)
      p(
        'gem',
        i === 0 ? brass : trim,
        0,
        0.577 - 0.153 * i,
        -0.412 + 0.024 * i,
        0.19 - i * 0.022,
        0.196,
        0.043,
      );
  } else if (!light) {
    p('puff', hide, 0, 0.317, -0.34, 0.648, 0.606, 0.296);
    p('box', coat, 0, 0.413, -0.483, 0.48, 0.277, 0.065);
    p('box', trim, 0, 0.325, -0.52, 0.467, 0.046, 0.031);
    if (type === 'fletching')
      for (let i = -1; i <= 1; i++) {
        p('band', brass, 0.208 + i * 0.102, 0.749, -0.395, 0.025, 0.35, 0.025, 0, 0, -0.32);
        p('gem', i ? linen : trim, 0.261 + i * 0.102, 0.921, -0.395, 0.091, 0.2, 0.062, 0, 0, -0.32);
      }
    if (type === 'woodcutting' || type === 'firemaking')
      for (const s of sides)
        p(
          'band',
          s > 0 ? hide : 0xaa623b,
          0,
          0.676,
          -0.389 + s * 0.086,
          0.162,
          0.743,
          0.157,
          0,
          0,
          Math.PI / 2,
        );
    if (type === 'fishing') p('band', trim, -0.273, 0.387, -0.382, 0.163, 0.291, 0.161);
    if (type === 'township' || type === 'crafting')
      for (const s of sides)
        p('band', s === 1 ? linen : trim, s * 0.266, 0.39, -0.355, 0.155, 0.577, 0.15, 0, 0, 0.11 * s);
  }
  for (const s of sides) {
    p('puff', type === 'herblore' ? 0x9c50b1 : hide, 0.309 * s, 0.133, 0.213, 0.184, 0.245, 0.161);
    p('box', brass, 0.309 * s, 0.166, 0.299, 0.062, 0.037, 0.024);
  }
  for (let j = 0; j < tier; j++)
    p('gem', tier === 6 ? 0x92f7f5 : brass, (j - (tier - 1) / 2) * 0.065, 0.602, 0.379, 0.039, 0.067, 0.031);
}
