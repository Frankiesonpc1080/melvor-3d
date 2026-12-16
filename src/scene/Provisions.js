const shell = 0xff8756,
  cream = 0xffefbd,
  green = 0x6ca42c,
  brown = 0x784025,
  ink = 0x202537;
const fishShapes = {
  // Body height, length, dorsal fin count and fin sweep.
  sardine: [0.62, 1.92, 1, 0.26],
  trout: [0.91, 1.72, 2, 0.24],
  mackerel: [0.68, 2, 3, 0.45],
  salmon: [0.85, 2, 2, 0.63],
  herring: [0.71, 1.78, 1, 0.63],
  halibut: [1.18, 1.58, 6, 0.25],
  carp: [1.13, 1.67, 4, 0.68],
  shark: [0.92, 2.11, 1, 0.61],
  blowfish: [1.55, 1.6, 7, 0.04],
  poison: [1.12, 1.65, 5, 0.39],
  skeleton: [0.72, 1.88, 5, 0.06],
  anglerfish: [1.33, 1.5, 2, 0.22],
  fanfish: [1.07, 1.56, 6, 0.23],
  broad: [1.24, 1.78, 3, 0.14],
  cave: [0.93, 1.55, 4, 0.41],
  tilapia: [1.08, 1.74, 5, 0.38],
  magic: [0.91, 1.81, 3, 0.64],
  swordfish: [0.67, 1.95, 1, 0.72],
  whale: [1.15, 2.12, 1, 0.49],
  lava: [1.1, 1.71, 3, 0.12],
  spike: [0.92, 1.52, 7, 0.55],
  rockfish: [1.23, 1.49, 5, 0.04],
  magma: [0.91, 1.58, 4, 0.68],
  ghost: [0.78, 1.84, 3, 0.71],
  terrorfish: [1.34, 1.68, 4, 0.42],
  burnt: [0.76, 1.5, 4, 0.13],
};

export function provisions(item, add, c, deep) {
  const n = item.name.toLowerCase(),
    has = (re) => re.test(n);
  const oval = (...p) => add('stone', ...p),
    stick = (...p) => add('drum', ...p),
    tip = (...p) => add('cone', ...p);
  const sides = [-1, 1];
  const meal = item.category === 'food' || n === 'herring' || n === 'swordfish';
  if (n === 'burnt fish') {
    oval(0x472f2e, 0, 0, 0, 1.638, 0.87, 0.632);
    for (const s of sides) tip(0x55352d, 0.893, 0.193 * s, 0, 0.55, 0.698, 0.284, -s * 0.6);
    for (let j = -1; j <= 1; j++) oval(0x251d29, 0.295 * j, 0.035, 0.269, 0.126, 0.679, 0.099, -0.313);
    oval(0xe9c777, -0.559, 0.099, 0.224, 0.164, 0.164, 0.107);
    return true;
  }
  if (has(/soup|stew|pizza|sandwich|cake|pie|bread/)) {
    if (has(/soup|stew/)) {
      if (has(/spicy/)) tip(0xf73729, -0.32, 0.63, 0.34, 0.22, 0.67, 0.28, -0.84);
      const recipes = [
        'basic',
        'hearty',
        'cream corn',
        'chicken soup',
        'mushroom soup',
        'beef mushroom',
        'pumpkin',
        'spicy',
        'chicken cream',
      ];
      const recipe = recipes.findIndex((prefix) => n.startsWith(prefix));
      for (let j = 0; j <= recipe % 3; j++)
        oval(cream, -0.56 + j * 0.33, 0.63, 0.11, 0.17, 0.29 + 0.17 * Math.floor(recipe / 3), 0.18, -0.4);
      if (!has(/x4/)) stick(brown, -0.88, 0.41, 0, 0.31, 0.38, 0.33);
      // The rim and serving handles change with each type of bowl.
      for (const s of sides)
        stick(brown, s * (0.92 + 0.051 * recipe), 0.34, 0, 0.32 + 0.062 * recipe, 0.11, 0.27);
      const handle = has(/hearty|spicy|cream/);
      if (handle) for (const s of sides) oval(brown, s * 0.87, 0.25, 0, 0.49, 0.23, 0.38);
      if (has(/mushroom/)) for (const s of sides) oval(cream, s * 0.26, 0.62, 0, 0.38, 0.25, 0.41);
      if (has(/chicken|beef/)) oval(brown, -0.28, 0.61, 0.24, 0.38, 0.39, 0.47);
      if (has(/corn/)) for (let j = -1; j <= 1; j++) oval(0xffbb33, j * 0.19, 0.61, 0.28, 0.21, 0.18, 0.24);
    }
    if (has(/apple pie/)) oval(green, 0, 0.59, -0.43, 0.52, 0.77, 0.49, -0.66);
    if (has(/pizza/)) {
      const toppings = has(/fancy/) ? 5 : has(/meat/) ? 4 : has(/spicy/) ? 3 : 2;
      for (let j = 0; j < toppings; j++)
        oval(shell, (j - (toppings - 1) * 0.5) * 0.31, 0.39, -0.57, 0.31, 0.46, 0.31);
      if (!has(/x8/)) oval(brown, 0, -0.14, 0, 1.79, 0.36, 1.76);
    }
    if (has(/bread x3/)) for (const s of sides) oval(cream, s * 0.9, 0, 0, 0.34, 0.98, 0.97);
    if (has(/banana/)) for (let j = -1; j <= 1; j++) oval(0xffd149, j * 0.41, 0.48, 0.31, 0.32, 0.19, 0.32);
    if (has(/cupcake/)) tip(0xa85238, 0, -0.24, 0, 1.67, 1.19, 1.62, Math.PI);
    if (has(/sandwich/)) add('box', green, 0, 0.48, 0, 1.59, 0.17, 1.52, 0, 0.62);
    if (has(/pizza/) && !has(/x8/))
      for (let i = -1; i <= 1; i++) oval(shell, i * 0.35, 0.47, 0.02, 0.32, 0.32, 0.36);
    return false;
  }
  if (has(/chicken|beef/)) {
    const meat = meal ? 0xb65234 : 0xe8887d;
    if (has(/beef/)) {
      oval(cream, 0, 0, 0, 1.94, 1.31, 0.72);
      oval(meat, 0, 0, 0.08, 1.79, 1.19, 0.77);
      oval(cream, 0.44, 0.02, 0.39, 0.44, 0.39, 0.18);
    } else {
      oval(meat, -0.12, -0.17, 0, 1.17, 1.38, 1.15);
      stick(cream, 0.28, 0.59, 0, 0.24, 1.05, 0.24, -0.47);
      for (const s of sides) oval(cream, 0.48 + s * 0.15, 1, 0, 0.38, 0.36, 0.35);
    }
    if (meal) oval(green, -0.54, -0.43, 0, 0.82, 0.33, 0.38, -0.28);
    if (meal) for (let j = -1; j <= 1; j++) oval(brown, j * 0.24, -0.11, 0.42, 0.1, 0.64, 0.29, -0.34);
    return true;
  }
  if (
    !has(/crab/) &&
    has(
      /tomato|strawberr|cherry|apple|potato|onion|pumpkin|melon|cabbage|starfruit|wildberry|banana|carrot|corn|chilli/,
    )
  ) {
    if (has(/strawberr|wildberry/)) {
      const num = has(/wild/) ? 5 : 3;
      for (let j = 0; j < num; j++)
        oval(
          num === 5 ? 0x67294f : 0xe3313c,
          0.43 * Math.sin((j * 6.28) / num),
          0.43 * Math.cos((j * 6.28) / num),
          0,
          0.82,
          0.81,
          0.87,
        );
      oval(green, 0, 0.72, 0, 0.83, 0.33, 0.51);
      return true;
    }
    if (has(/cherry|banana/)) {
      for (const s of sides) {
        oval(
          has(/banana/) ? 0xffc542 : 0xcf1835,
          s * 0.44,
          -0.27,
          0,
          0.79,
          has(/banana/) ? 1.49 : 0.83,
          0.75,
          -s * 0.39,
        );
        stick(green, s * 0.23, 0.36, 0, 0.09, 1, 0.09, s * 0.48);
      }
      return true;
    }
    if (has(/cabbage|tomato|pumpkin|melon|starfruit/)) {
      for (const s of sides) oval(green, s * 0.203, 0.622, 0.077, 0.287, 0.658, 0.129, -s * 0.991);
      const col = has(/tomato/) ? 0xe54127 : has(/pumpkin|starfruit/) ? 0xf79822 : green;
      const count = has(/starfruit/) ? 5 : has(/pumpkin/) ? 9 : has(/melon/) ? 6 : has(/cabbage/) ? 7 : 4;
      for (let j = 0; j < count; j++) {
        const a = (j * 6.283) / count;
        add(
          has(/starfruit/) ? 'gem' : 'stone',
          col,
          0.41 * Math.sin(a),
          0,
          0.41 * Math.cos(a),
          0.84,
          1.24,
          0.78,
          0,
          a,
          has(/cabbage/) ? 0.43 : 0,
        );
      }
      stick(brown, 0, 0.69, 0, 0.15, 0.39, 0.17, 0.24);
      return true;
    }
    if (has(/ancient/)) oval(green, 0, 0.81, 0, 0.27, 0.89, 0.26);
    if (has(/corn/)) {
      for (let j = 0; j < 5; j++) stick(0xffc637, 0, j * 0.21 - 0.43, 0, 0.73, 0.19, 0.71);
      for (const s of sides) oval(green, s * 0.37, -0.29, 0, 0.29, 1.14, 0.39, -s * 0.48);
      return true;
    }
    if (has(/chilli/)) tip(0xe73318, -0.16, -0.65, 0, 0.32, 0.74, 0.31, 2.52);
    if (has(/potato/)) oval(0xe8c47a, -0.54, -0.39, 0.08, 1.03, 0.77, 0.88);
    if (has(/potato/)) for (const s of sides) oval(brown, 0.36 * s, 0.21 * s, 0.51, 0.21, 0.23, 0.14);
    if (has(/onion/)) tip(cream, 0, 0.59, 0, 0.77, 0.84, 0.68);
    return false;
  }
  const species = Object.keys(fishShapes).find((key) => n.includes(key));
  if (!species && !has(/shrimp|crab|lobster|jellyfish|eel|seahorse|manta ray/)) return false;
  if (meal) {
    for (let j = -1; j <= 1; j++) oval(brown, 0.24 * j, 0, 0.38, 0.085, 0.42, 0.16, -0.36);
    for (const s of sides) oval(green, s * 0.32, -0.45, 0.17, 0.58, 0.25, 0.24, s * 0.33);
  }
  const flesh = meal ? shell : has(/shrimp/) ? 0xff9478 : c;
  if (has(/shrimp|lobster|crab/)) {
    if (has(/shrimp/))
      for (let j = 0; j < 6; j++)
        oval(
          flesh,
          0.53 * Math.sin(j * 0.57),
          0.54 * Math.cos(j * 0.57),
          0,
          0.68 - j * 0.068,
          0.63 - j * 0.054,
          0.57,
        );
    else {
      const legs = has(/frost/) ? 5 : has(/blue/) ? 4 : 3;
      oval(flesh, 0, 0, 0, 1.27, 0.94, 0.88);
      for (const s of sides) {
        for (let j = 0; j < legs; j++) stick(flesh, s * 0.67, 0.06 - j * 0.16, 0, 0.14, 0.86, 0.14, s * 1.14);
        oval(flesh, s * 0.78, 0.42, 0, 0.53, 0.72, 0.53, -s * 0.45);
        for (const t of sides) tip(flesh, s * 0.78 + t * 0.18, 0.77, 0, 0.23, 0.49, 0.23, -t * 0.21);
      }
      if (has(/lobster/))
        for (let j = 1; j <= 3; j++) oval(flesh, 0, -j * 0.34, 0, 0.97 - 0.12 * j, 0.51, 0.53);
      if (has(/chilli/)) tip(0xee3922, 0, 0.59, 0, 0.33, 0.88, 0.32, -0.67);
    }
    for (const s of sides) oval(ink, s * 0.16, 0.43, 0.24, 0.18, 0.22, 0.18);
    return true;
  }
  if (has(/jellyfish|seahorse|eel/)) {
    if (has(/jellyfish/)) {
      oval(flesh, 0, 0.41, 0, 1.55, 1.12, 1.41);
      for (let j = -2; j <= 2; j++)
        oval(deep, j * 0.26, -0.36, 0, 0.19, 1.39 - 0.13 * Math.abs(j), 0.21, 0.14 * j);
    } else {
      const horse = has(/horse/);
      for (let j = 0; j < 10; j++)
        oval(
          flesh,
          horse ? 0.34 * Math.sin(j * 0.69) : 0.91 - j * 0.18,
          horse ? j * 0.18 - 0.8 : 0.33 * Math.sin(j * 0.73),
          0,
          0.21 + 0.037 * j,
          0.27 + 0.038 * j,
          0.24 + 0.037 * j,
        );
      oval(ink, -0.17, 0.24 + (horse ? 0.58 : 0), 0.27, 0.14, 0.15, 0.14);
      if (horse) oval(flesh, -0.44, 0.76, 0, 0.67, 0.23, 0.22);
      if (has(/mystic/)) tip(cream, 0, 1.17, 0, 0.25, 0.56, 0.22);
    }
    return true;
  }
  if (has(/manta/)) {
    if (has(/frozen/)) for (const s of sides) tip(0xabedff, s * 0.63, 0.29, 0, 0.42, 0.69, 0.32, -s * 0.42);
    return false;
  }
  const [h, w, fins, rake] = fishShapes[species];
  const size = has(/large/) ? 1.21 : 1;
  oval(flesh, 0, 0, 0, w, h * size, 0.76);
  oval(cream, -0.05, -h * 0.23, 0.08, w * 0.76, h * 0.43, 0.55);
  for (const s of sides) oval(deep, w * 0.56, s * 0.19, 0, 0.38, 0.73, 0.24, -s * 0.67);
  for (let j = 0; j < fins; j++) {
    const f = (j - (fins - 1) / 2) / fins;
    tip(
      deep,
      f * w * 0.7 + 0.11,
      h * (0.48 - 0.44 * f * f) * size,
      0,
      0.72 / Math.sqrt(fins),
      has(/shark|fanfish/) ? 0.84 : 0.43,
      0.21,
      -rake,
    );
  }
  oval(cream, -w * 0.29, 0.11, 0.3, 0.34, 0.34, 0.16);
  oval(ink, -w * 0.31, 0.1, 0.39, 0.21, 0.21, 0.1);
  oval(flesh, 0.21, -0.09, 0.37, 0.56, 0.31, 0.13, -0.34);
  if (has(/swordfish/)) tip(flesh, -1.14, 0, 0, 0.21, 0.93, 0.19, Math.PI / 2);
  if (has(/leaping/)) for (const s of sides) oval(0x7edafa, s * 0.38, -0.63, 0, 0.19, 0.35, 0.22, s * 0.54);
  if (has(/angler/)) {
    stick(ink, -0.46, 0.74, 0, 0.07, 0.73, 0.07, 0.69);
    oval(0xffda37, -0.71, 1.06, 0, 0.36, 0.38, 0.32);
  }
  if (has(/mystic/)) tip(cream, -0.62, 0.46, 0, 0.3, 0.85, 0.27, 0.63);
  if (has(/mystic|magic/)) add('gem', cream, 0, 0.12, 0.42, 0.34, 0.55, 0.15);
  if (has(/whale/)) for (const s of sides) oval(0x6adcfc, s * 0.16, 0.86, 0, 0.16, 0.72, 0.2, -s * 0.41);
  if (has(/shark|terror/))
    for (let j = 0; j < 4; j++) tip(cream, -0.74 + 0.11 * j, -0.12, 0.32, 0.11, 0.21, 0.1, Math.PI);
  return true;
}
