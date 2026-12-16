const oak = 0x6b3b2f,
  brass = 0xf9b743,
  cream = 0xffe5b4,
  red = 0xb84339,
  pine = 0x326454;
const sides = [-1, 1];

export function homesteads(add, id) {
  const box = (...args) => add('box', ...args);
  const round = (paint, x, y, z, w, h) => add('drum', paint, x, y, z, w, h, w);
  function turret(x, z, top, paint) {
    box(cream, x, top - 0.57, z, 0.469, 1.14, 0.466);
    box(oak, x, top - 0.234, z + 0.24, 0.244, 0.301, 0.045);
    box(brass, x, top - 0.221, z + 0.268, 0.125, 0.172, 0.019);
    box(oak, x, top, z, 0.594, 0.076, 0.589);
    add('roof', paint, x, top + 0.228, z, 0.707, 0.479, 0.676);
    add('gem', brass, x, top + 0.493, z, 0.115, 0.231, 0.115);
  }
  function pennant(x, z, height, paint) {
    round(oak, x, height - 0.387, z, 0.064, 0.894);
    add('gem', brass, x, height + 0.1, z, 0.123, 0.185, 0.123);
    box(paint, x + 0.217, height - 0.109, z, 0.423, 0.251, 0.043);
    add('gem', cream, x + 0.176, height - 0.109, z + 0.03, 0.118, 0.173, 0.053);
  }
  function logs(x, z) {
    for (const j of [-1, 0, 1]) {
      const y = j ? 0.177 : 0.388;
      add('drum', oak, x + 0.128 * j, y, z, 0.261, 0.558, 0.261, 0, 0, Math.PI / 2);
      add('drum', 0xe8ad66, x + 0.128 * j, y, z + 0.285, 0.18, 0.036, 0.18, 0, 0, Math.PI / 2);
    }
  }
  function tree(x, y, z) {
    round(oak, x, y + 0.2, z, 0.095, 0.461);
    add('cone', pine, x, y + 0.418, z, 0.497, 0.517, 0.442);
    add('cone', 0x66913c, x, y + 0.649, z, 0.371, 0.529, 0.369);
  }
  switch (id) {
    case 'basic_shelter':
      for (const z of [-0.642, 0.642])
        for (const s of sides) box(0xd09455, 0.463 * s, 1.698, z, 1.248, 0.059, 0.147, -0.705 * s);
      break;
    case 'wooden_hut':
      for (const s of sides) box(oak, 0.269 * s, 1.902, 0.946, 0.14, 1.067, 0.14, s * 0.795);
      logs(-0.544, 0.886);
      break;
    case 'house':
      turret(0, 0.561, 1.974, 0x52738c);
      break;
    case 'cottage':
      for (let j = -2; j <= 2; j++) {
        const x = -0.51 + j * 0.174;
        const y = 1.964 + 0.156 * j;
        add('stone', pine, x, y, 0.095, 0.395, 0.335, 0.324);
        add('stone', red, x, y + 0.117, 0.148, 0.179, 0.188, 0.181);
      }
      break;
    case 'large_cottage':
      for (const s of sides) turret(0.531 * s, 0.435, 2.023, red);
      break;
    case 'manor':
      pennant(0, 0, 3.813, red);
      break;
    case 'estate':
      turret(-0.478, -0.139, 2.46, pine);
      pennant(-0.478, -0.139, 3.37, brass);
      break;
    case 'fishermans_dock':
      for (const s of sides) {
        round(cream, 0.899 * s, 0.381, 0.731, 0.165, 0.78);
        round(0x326f85, 0.899 * s, 0.645, 0.731, 0.191, 0.145);
      }
      break;
    case 'fishermans_pier':
      pennant(0, 0.457, 2.769, 0x168286);
      break;
    case 'fishermans_port':
      round(cream, -0.463, 1.957, -0.288, 0.497, 1.462);
      round(red, -0.463, 2.221, -0.288, 0.506, 0.216);
      round(brass, -0.463, 2.758, -0.288, 0.453, 0.246);
      add('cone', red, -0.463, 2.962, -0.288, 0.672, 0.303, 0.672);
      break;
    case 'fishermans_estate':
      turret(-0.436, -0.41, 2.387, 0x255675);
      pennant(0, 0.52, 2.59, cream);
      break;
    case 'farmland':
      for (let j = -1; j <= 1; j++)
        add('gem', brass, j * 0.184, 1.647, 0.649, 0.162, 0.793, 0.182, -0.416 * j);
      break;
    case 'mill':
      box(oak, 0, 2.233, 0.646, 0.155, 0.16, 0.606);
      break;
    case 'plantation':
      for (const s of sides) tree(s * 0.769, 0, -0.98);
      break;
    case 'farming_estate':
      turret(0.571, 0, 2.199, red);
      round(brass, -0.565, 1.847, 0, 0.46, 1.106);
      add('cone', red, -0.565, 2.556, 0, 0.617, 0.366, 0.612);
      break;
    case 'woodcutters_camp':
      logs(-0.672, -0.826);
      break;
    case 'logging_camp':
      for (const s of sides) logs(0.655 * s, -0.858);
      pennant(0, -0.447, 2.579, red);
      break;
    case 'forestry_camp':
      tree(-0.619, 0, -0.98);
      logs(0.654, -0.871);
      break;
    case 'forestry_estate':
      turret(-0.622, 0.232, 2.374, pine);
      tree(0.695, 0, -0.966);
      break;
  }
}
