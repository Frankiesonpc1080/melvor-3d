const oak = 0x613b34,
  honey = 0xf4b949,
  blue = 0x446e95,
  rose = 0xbc4555,
  mint = 0x63b58d,
  white = 0xffefc9,
  violet = 0x815a95;
const sides = [-1, 1];

// The roof crests are part of the lot's existing vertex-colour batch.
export function guilds(add, id) {
  const box = (...p) => add('box', ...p);
  const gem = (...p) => add('gem', ...p);
  const drum = (c, x, y, z, w, h) => add('drum', c, x, y, z, w, h, w);
  const turret = (x, y, z, c, w) => {
    drum(white, x, y - 0.39, z, w, 0.79);
    drum(honey, x, y - 0.106, z, w * 1.13, 0.091);
    add('cone', c, x, y + 0.209, z, w * 1.32, 0.51, w * 1.32);
    gem(honey, x, y + 0.509, z, 0.116, 0.212, 0.116);
  };
  const flag = (x, y, z, c) => {
    drum(oak, x, y, z, 0.055, 0.766);
    box(c, x + 0.174, y + 0.188, z, 0.344, 0.182, 0.047);
    gem(honey, x, y + 0.396, z, 0.115, 0.136, 0.116);
  };
  const spool = (x, y, z, c) => {
    drum(c, x, y, z, 0.282, 0.345);
    for (const s of sides) drum(honey, x, y + s * 0.181, z, 0.349, 0.073);
  };
  switch (id) {
    case 'herbalist':
      for (const s of sides) {
        box(oak, s * 0.48, 0.251, 0.935, 0.531, 0.223, 0.342);
        for (let i = -1; i <= 1; i++)
          gem(i ? mint : honey, s * 0.48 + i * 0.141, 0.517, 0.949, 0.171, 0.435, 0.134, -i * 0.43);
      }
      for (let i = -1; i <= 1; i++)
        gem(i ? mint : 0x368464, i * 0.177, 2.355, 0.043, 0.198, 0.492, 0.156, -i * 0.609);
      break;
    case 'infirmary':
      box(white, 0, 2.323, 0, 0.439, 0.492, 0.434);
      add('roof', rose, 0, 2.724, 0, 0.685, 0.344, 0.686);
      for (const s of sides) {
        box(rose, 0, 2.393, s * 0.229, 0.311, 0.087, 0.033);
        box(rose, 0, 2.393, s * 0.229, 0.086, 0.307, 0.033);
      }
      break;
    case 'healing_centre':
      add('stone', mint, 0, 2.354, 0, 0.879, 0.715, 0.887);
      drum(honey, 0, 2.441, 0, 0.867, 0.062);
      for (const s of sides) gem(white, s * 0.276, 2.718, 0, 0.152, 0.618, 0.153, -s * 0.653);
      break;
    case 'hospital':
      for (const s of sides) turret(0.611 * s, 2.358, -0.24, 0x266f67, 0.432);
      flag(0, 2.561, 0, rose);
      break;
    case 'tailor':
      spool(0, 2.447, 0, rose);
      box(oak, 0, 2.619, 0, 0.044, 0.72, 0.043, 0.425);
      gem(honey, -0.153, 2.962, 0, 0.127, 0.131, 0.129);
      break;
    case 'clothier':
      for (let i = -1; i <= 1; i++)
        spool(i * 0.348, 2.345 - 0.201 * Math.abs(i), 0, [mint, blue, honey][i + 1]);
      break;
    case 'outfitter':
      box(oak, 0, 2.353, 0, 0.886, 0.087, 0.085);
      for (const s of sides) box(blue, s * 0.178, 2.394, 0, 0.163, 0.275, 0.281);
      box(rose, 0, 2.452, 0, 0.437, 0.375, 0.312);
      add('stone', white, 0, 2.618, 0.055, 0.245, 0.107, 0.245);
      break;
    case 'clothiers_estate':
      for (const s of sides) {
        turret(s * 0.604, 2.037, -0.147, violet, 0.353);
        flag(s * 0.604, 2.606, -0.147, s > 0 ? mint : rose);
      }
      break;
    case 'magic_emporium':
      for (const s of sides) {
        gem(0x85e8eb, s * 0.588, 2.341, 0, 0.309, 1.192, 0.332, -s * 0.192);
        gem(violet, s * 0.731, 2.111, 0, 0.204, 0.955, 0.245, -s * 0.457);
      }
      gem(0xf79adb, 0, 3.594, 0, 0.322, 0.637, 0.323);
      break;
    case 'storehouse':
      for (const s of sides) box(oak, s * 0.487, 1.445, 0.764, 0.103, 0.56, 0.085, s * 0.573);
      box(honey, 0, 1.811, 0.769, 0.65, 0.084, 0.093);
      break;
    case 'warehouse':
      box(oak, 0, 2.149, 0.604, 0.146, 0.184, 1.148);
      box(oak, 0, 1.827, 1.069, 0.042, 0.613, 0.048);
      box(0xba7845, 0, 1.482, 1.044, 0.364, 0.308, 0.276);
      for (const s of sides) box(honey, s * 0.128, 1.482, 1.044, 0.045, 0.341, 0.289);
      break;
    case 'repository':
      turret(-0.399, 2.246, 0.229, blue, 0.493);
      box(blue, -0.399, 1.991, 0.47, 0.165, 0.202, 0.037);
      break;
    case 'large_repository':
      for (const s of sides) {
        box(oak, 0, 2.21, s * 0.512, 0.863, 0.411, 0.561);
        for (let i = -1; i <= 1; i++) box(blue, 0.231 * i, 2.234, s * 0.8, 0.172, 0.209, 0.048);
        add('roof', blue, 0, 2.572, s * 0.512, 1.031, 0.39, 0.766);
      }
      break;
    case 'school':
      flag(0, 3.625, 0, rose);
      add('cone', honey, 0, 2.424, 0.484, 0.289, 0.32, 0.283);
      add('stone', oak, 0, 2.26, 0.481, 0.103, 0.111, 0.093);
      break;
    case 'large_school':
      for (const s of sides) turret(s * 0.631, 2.197, -0.193, rose, 0.41);
      add('drum', white, 0, 2.356, 0.439, 0.442, 0.131, 0.441, 0, 0, Math.PI / 2);
      box(oak, 0, 2.422, 0.513, 0.035, 0.148, 0.032);
      box(oak, 0.056, 2.331, 0.515, 0.146, 0.038, 0.033, -0.39);
      break;
    case 'academy':
      add('stone', blue, 0, 3.139, 0, 1.056, 0.881, 1.068);
      drum(honey, 0, 3.061, 0, 1.129, 0.097);
      for (const s of sides) gem(white, s * 0.253, 3.44, 0.259, 0.111, 0.213, 0.103);
      break;
    case 'large_academy':
      for (const s of sides)
        for (const t of sides) turret(s * 0.651, t > 0 ? 2.309 : 2.799, t * 0.417, violet, 0.432);
      flag(0, 3.688, 0, blue);
      break;
  }
}
