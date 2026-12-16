import { Group, Vector3, MathUtils, Box3 } from 'three';
import { detail } from './Art.js';
import { itemModel } from './ItemModels.js';
import { reach } from './SkillMotion.js';
import { THIEVING_NPCS, ITEMS } from '../data/gameData.js';

const { sin, cos, PI, abs, max } = Math,
  ease = MathUtils.smoothstep;
const leather = 0x75402b,
  black = 0x282436,
  gold = 0xffc556,
  white = 0xfff0ca,
  green = 0x96c269,
  purple = 0x643779,
  silver = 0x9ab6ca,
  red = 0xbe3632,
  blue = 0x306491,
  wine = 0x742642;
const sides = [-1, 1];

// Pavements between the houses, stalls and lamps. Direction is along the lane.
const lanes = [
  [3.69, 18.89, -1],
  [-4.05, 7.99, -1],
  [3.55, 10.87, 1],
  [-16.45, 16.47, 1],
  [-10.76, 7.83, -1],
  [-5.1, 17.81, -1],
];

// Separate silhouettes even for two characters visiting from the same area.
// Each costume pairs headwear with a trade-specific detail and walking lane.
const looks = {
  man: ['cap', 'buttons', blue, 0, 0],
  woman: ['bun', 'shawl', 0x147f69, 1, 0],
  golbin: ['tuft', 'fangs', leather, 0, 4, 0.81],
  bandit_thug: ['wrap', 'mask', 0x764735, 2, 5],
  golbin_chief: ['plume', 'fangs', red, 0, 4, 0.91],
  marauder: ['horn', 'fur', 0x544b4e, 3, 5, 1.09],
  assistant_cook: ['kerchief', 'apron', 0x168672, 3, 1],
  merchant: ['turban', 'purse', 0x2b526c, 1, 0],
  chef: ['chef', 'apron', red, 2, 1],
  bob_the_farmer: ['straw', 'patch', 0x648039, 0, 4],
  dock_hand: ['rag', 'stripes', 0xa44627, 3, 3],
  troll: ['moss', 'fur', 0x926642, 4, 2, 1.19],
  fisherman: ['knit', 'fish', blue, 2, 3],
  cyclops: ['tuft', 'chain', 0x683747, 0, 2, 1.22],
  lumberjack: ['knit', 'plaid', red, 0, 4, 1.07],
  squire: ['helm', 'tabard', blue, 1, 2, 0.93],
  miner: ['lamp', 'dust', 0x5a6274, 3, 2],
  acolyte: ['hood', 'stole', 0x26827e, 1, 1],
  court_jester: ['bells', 'motley', 0x8c3486, 2, 0],
  wizard: ['wizard', 'stars', 0x343177, 2, 1],
  knight: ['plume', 'mail', silver, 3, 2, 1.06],
  princess: ['tiara', 'pendant', 0xd55277, 2, 0],
  king: ['crown', 'ermine', red, 1, 0, 1.07],
  explorer: ['pith', 'pack', 0xc28651, 3, 4],
  necromancer: ['horn', 'skull', purple, 5, 5],
  pilgrim: ['wrap', 'scarf', 0xce8040, 1, 3],
  adventurer: ['feather', 'pack', 0x1e8052, 0, 4],
  dark_knight: ['horn', 'mail', black, 5, 2, 1.11],
  treasure_hunter: ['tricorn', 'purse', wine, 1, 3],
  sage: ['cone', 'leaf', 0x7e9856, 2, 1],
  travelling_merchant: ['turban', 'pack', 0x8b4171, 3, 3, 1.1],
  vampire: ['slick', 'collar', black, 5, 5],
  madremonte: ['blossom', 'leaf', 0x268f82, 4, 4],
  vampire_lord: ['crown', 'collar', wine, 5, 5, 1.12],
};
// Local detour, passing side, motion and bait. Each visitor has a different
// reason to stop. The thrown props are stage business, never inventory drops.
const detours = {
  man: [0, 0, 0.29, 'skip', 'apple'],
  woman: [-0.19, 0.13, -0.26, 'flutter', 'fine_coinpurse'],
  golbin: [0.12, 0.05, 0.43, 'roll', 'bones'],
  bandit_thug: [-0.13, 0.19, -0.31, 'skip', 'silver_bar'],
  golbin_chief: [-0.07, -0.19, -0.42, 'lob', 'golbin_mask'],
  marauder: [0.12, -0.06, 0.38, 'roll', 'gold_bar'],
  assistant_cook: [0.18, 0.14, -0.36, 'lob', 'carrot'],
  merchant: [0.05, -0.14, 0.41, 'flutter', 'merchant_s_permit'],
  chef: [-0.11, -0.04, 0.34, 'skip', 'bread'],
  bob_the_farmer: [0.07, 0.21, -0.37, 'roll', 'potatoes'],
  dock_hand: [0.06, 0.02, 0.26, 'lob', 'raw_lobster'],
  troll: [0.09, 0.11, 0.47, 'skip', 'raw_beef'],
  fisherman: [-0.17, 0.11, -0.45, 'skip', 'raw_trout'],
  cyclops: [0.18, -0.13, -0.42, 'float', 'diamond'],
  lumberjack: [0.18, -0.09, -0.34, 'roll', 'normal_logs'],
  squire: [-0.09, -0.16, 0.28, 'roll', 'training_shield'],
  miner: [-0.18, 0.13, 0.44, 'lob', 'coal_ore'],
  acolyte: [0.04, -0.16, 0.31, 'flutter', 'book_of_scholars'],
  court_jester: [-0.07, -0.21, -0.44, 'lob', 'jester_s_hat'],
  wizard: [-0.16, 0.19, 0.41, 'float', 'rune_essence'],
  knight: [0.14, 0.19, -0.35, 'skip', 'knight_s_defender'],
  princess: [0.19, 0.06, -0.33, 'float', 'jadestone'],
  king: [-0.14, 0.01, 0.48, 'roll', 'gold_crested_shield'],
  explorer: [-0.16, 0.13, 0.25, 'skip', 'grappling_hook'],
  necromancer: [-0.17, -0.09, 0.36, 'float', 'necromancers_crown'],
  pilgrim: [0.2, -0.12, -0.37, 'float', 'amulet_of_prayers'],
  adventurer: [-0.18, -0.14, 0.34, 'lob', 'adventurers_backpack'],
  dark_knight: [0.19, 0.08, -0.47, 'lob', 'dark_blade_defender'],
  treasure_hunter: [-0.08, -0.16, 0.42, 'flutter', 'hunters_journal'],
  sage: [0.08, 0.05, -0.43, 'lob', 'potion_stirrer'],
  travelling_merchant: [0.14, 0.17, -0.32, 'roll', '2_000_travellers_compass'],
  vampire: [0.03, 0.21, 0.29, 'skip', 'blood_ring'],
  madremonte: [0.14, 0.14, -0.49, 'flutter', 'crown_of_madremonte'],
  vampire_lord: [-0.18, -0.2, 0.32, 'flutter', 'vampiric_cloak'],
};
export function laneFor(id = 'man') {
  const [x, z, d] = lanes[looks[id]?.[4] ?? 0];
  const [dx, dz, bend, motion, bait] = detours[id];
  const stand = new Vector3(x + dx, 0, z + dz);
  return {
    stand,
    focus: stand.clone().add(new Vector3(1.61 * d, 0, 0)),
    d,
    bend,
    turn: dx - dz,
    motion,
    bait,
  };
}

const tosses = {
  roll: (u) => 0.72 * (1 - ease(u, 0, 0.53)) + 0.19 * abs(sin(PI * 4 * u)) + 0.14,
  skip: (u) => 1.3 * (1 - u) + 0.63 * abs(sin(PI * 2 * u)) + 0.14,
  flutter: (u) => 1.31 * (1 - u) + 1.16 * sin(PI * u) + 0.23 * sin(PI * 5 * u) + 0.14,
  lob: (u) => 1.28 * (1 - u) + 1.73 * sin(PI * u) + 0.14,
  float: (u) => 1.33 + 0.64 * sin(PI * u) + 0.17 * sin(PI * 4 * u),
};

function portrait(add, id, hat, coat, skin, hair) {
  const monster = id.includes('golbin') || id === 'troll';
  const eye = id === 'cyclops',
    vampire = id.startsWith('vampire');
  const dot = (c, x, y, z, w, h = w, d = w) => add('stone', c, x, y, z, w, h, d);
  const brim = (c, y, w, h) => add('drum', c, 0, y, 0, w, h, w * 0.94);
  dot(skin, 0, 0.14, 0, 0.72, 0.71, 0.66);
  dot(hair, 0, 0.31, -0.068, 0.77, 0.54, 0.65);
  dot(skin, 0, 0.09, 0.341, 0.11, 0.104, 0.1);
  for (const s of sides) {
    dot(skin, s * 0.34, 0.1, 0, 0.122, 0.15, 0.16);
    if (monster || vampire) add('cone', skin, s * 0.41, 0.155, 0.015, 0.18, 0.37, 0.132, -s * 1.14);
    if (!eye) {
      dot(white, s * 0.142, 0.155, 0.294, 0.13, 0.119, 0.053);
      dot(vampire ? red : black, s * 0.142, 0.15, 0.316, 0.078, 0.105, 0.04);
      dot(white, s * 0.154, 0.17, 0.343, 0.028);
      add('box', hair, s * 0.15, 0.245, 0.294, 0.161, 0.039, 0.041, s * (vampire ? 0.32 : 0.066));
    }
    if (monster || vampire)
      add('cone', white, s * 0.124, 0.003, 0.321, 0.063, 0.131, 0.054, vampire ? PI : 0);
    if (/bun|tiara|blossom/.test(hat)) dot(hair, 0.316 * s, 0.047, -0.125, 0.22, 0.632, 0.38);
    if (/wizard|king|sage|miner|fisherman|lumberjack|vampire_lord/.test(id)) {
      dot(hair, s * 0.181, -0.036, 0.188, 0.224, 0.233, 0.199);
      dot(hair, s * 0.076, 0.021, 0.323, 0.18, 0.1, 0.099);
      add(
        'gem',
        hair,
        s * 0.062,
        -0.127,
        0.226,
        0.267,
        id === 'sage' || id === 'wizard' ? 0.554 : 0.317,
        0.212,
      );
    }
  }
  if (eye) {
    dot(white, 0, 0.18, 0.299, 0.316, 0.27, 0.14);
    dot(black, 0.024, 0.179, 0.36, 0.149, 0.192, 0.081);
    dot(white, 0.042, 0.215, 0.405, 0.044);
  }
  switch (hat) {
    case 'cap':
    case 'feather':
    case 'pith':
    case 'straw':
    case 'cone':
    case 'wizard': {
      const c = hat === 'straw' ? 0xe2af4b : hat === 'pith' ? 0xf4d997 : coat;
      if (hat === 'cap') add('box', c, 0, 0.35, 0.296, 0.55, 0.062, 0.429);
      else brim(c, 0.36, hat === 'straw' ? 1.18 : 1.017, 0.068);
      if (hat === 'cone') {
        add('cone', c, 0, 0.533, 0, 1.03, 0.405, 0.973);
        for (let j = 0; j < 8; j++) {
          const t = j * 0.785;
          dot(white, 0.328 * sin(t), 0.469, 0.328 * cos(t), 0.122, 0.072, 0.125);
        }
        add('gem', green, 0.116, 0.755, 0, 0.194, 0.486, 0.131, -0.71);
      } else if (hat === 'wizard') {
        add('cone', c, 0, 0.661, 0, 0.76, 0.811, 0.71, -0.19);
        dot(gold, 0.085, 1.026, 0, 0.097);
      } else dot(c, 0, 0.444, 0, 0.741, 0.433, 0.715);
      brim(hat === 'straw' ? wine : leather, 0.438, 0.757, 0.083);
      if (hat === 'feather') add('gem', red, 0.224, 0.699, 0.187, 0.139, 0.583, 0.088, -0.51);
      break;
    }
    case 'horn':
    case 'helm':
    case 'plume':
    case 'lamp':
      dot(hat === 'horn' ? black : silver, 0, 0.343, 0, 0.81, 0.527, 0.775);
      brim(hat === 'lamp' ? gold : leather, 0.344, 0.82, 0.083);
      if (hat === 'horn')
        for (const s of sides) add('cone', white, s * 0.374, 0.576, 0, 0.203, 0.541, 0.238, -0.56 * s);
      if (hat === 'plume') {
        dot(red, 0, 0.755, -0.122, 0.17, 0.318, 0.662);
        brim(gold, 0.598, 0.187, 0.169);
      }
      if (hat === 'lamp') {
        dot(black, 0, 0.419, 0.374, 0.247);
        dot(0xffec6a, 0, 0.416, 0.457, 0.183);
      }
      break;
    case 'turban':
    case 'wrap':
    case 'kerchief':
    case 'knit':
    case 'rag':
    case 'hood': {
      const c = hat === 'turban' ? 0xd37141 : hat === 'kerchief' ? white : coat;
      dot(c, 0, 0.401, 0, 0.829, 0.529, 0.756);
      brim(c, 0.345, 0.835, 0.145);
      if (hat === 'turban' || hat === 'wrap') {
        add('drum', hat === 'turban' ? gold : white, 0, 0.453, 0, 0.848, 0.117, 0.79, 0.177);
        add('gem', 0x42cbd1, 0, 0.425, 0.423, 0.158, 0.253, 0.093);
      } else if (hat === 'knit') dot(white, 0, 0.71, 0, 0.206);
      else if (hat === 'hood') for (const s of sides) dot(c, s * 0.292, 0.22, -0.016, 0.255, 0.612, 0.65);
      else {
        dot(c, 0.323, 0.305, -0.244, 0.189);
        add('gem', c, 0.282, 0.145, -0.34, 0.239, 0.391, 0.155, 0.3);
      }
      break;
    }
    case 'crown':
    case 'tiara':
      brim(gold, 0.428, 0.796, 0.107);
      for (let i = 0; i < 8; i++)
        add(
          'gem',
          gold,
          0.36 * sin((i * PI) / 4),
          0.522,
          0.36 * cos((i * PI) / 4),
          0.159,
          hat === 'tiara' ? 0.243 : 0.359,
          0.147,
        );
      dot(id === 'king' ? red : 0x76f5ff, 0, 0.479, 0.398, 0.147);
      break;
    case 'chef':
      brim(white, 0.479, 0.738, 0.322);
      for (let i = -1; i <= 1; i++) dot(white, i * 0.231, 0.684 - 0.068 * abs(i), 0, 0.541, 0.443, 0.73);
      break;
    case 'bells':
      for (let i = -1; i <= 1; i++) {
        add('cone', i === 0 ? gold : coat, i * 0.217, 0.516, 0, 0.366, 0.49, 0.421, -i * 0.85);
        dot(gold, i * 0.425, 0.772 - 0.105 * abs(i), 0, 0.144);
      }
      break;
    case 'tricorn':
      brim(wine, 0.441, 0.754, 0.285);
      for (let i = 0; i < 3; i++)
        add(
          'box',
          black,
          0.303 * sin(i * 2.094),
          0.452,
          0.303 * cos(i * 2.094),
          1.027,
          0.231,
          0.133,
          0,
          i * 2.094,
        );
      break;
    case 'bun':
      dot(hair, 0, 0.624, -0.184, 0.431);
      brim(coat, 0.519, 0.483, 0.072);
      break;
    case 'blossom':
    case 'moss':
      for (let i = 0; i < 9; i++) {
        dot(i % 2 ? green : 0x39844a, 0.344 * sin(i * 0.7), 0.467, 0.344 * cos(i * 0.7), 0.312, 0.375, 0.211);
        if (hat === 'blossom')
          dot(i % 3 ? 0xffcf41 : 0xff769b, 0.409 * sin(i * 0.7), 0.448, 0.409 * cos(i * 0.7), 0.162);
      }
      break;
    default:
      for (let i = -1; i <= 1; i++)
        add(
          'cone',
          hair,
          i * 0.112,
          0.501,
          0.024,
          0.247,
          0.377,
          0.328,
          -0.52 * i,
          0,
          hat === 'slick' ? -0.98 : 0,
        );
  }
}

function coatDetails(add, style, coat, skin) {
  const box = (c, x, y, z, w, h, d, angle) => add('box', c, x, y, z, w, h, d, angle);
  const dot = (c, x, y, z, w, h = w, d = w) => add('stone', c, x, y, z, w, h, d);
  add('drum', coat, 0, 0.19, 0, 0.717, 0.651, 0.547);
  box(leather, 0, 0.025, 0, 0.713, 0.112, 0.562);
  box(gold, 0, 0.031, 0.288, 0.169, 0.115, 0.046);
  add('drum', skin, 0, 0.571, 0, 0.221, 0.271, 0.24);
  for (const s of sides) {
    dot(coat, s * 0.319, 0.414, 0, 0.23, 0.23, 0.42);
    box(gold, 0.174 * s, 0.446, 0.249, 0.061, 0.129, 0.036, -s * 0.56);
  }
  if (/collar|stole|ermine|stars|leaf|pendant|skull/.test(style)) {
    add('cone', coat, 0, 0.282, 0, 0.877, 1.23, 0.71);
    for (const s of sides)
      box(style === 'collar' ? red : gold, s * 0.133, 0.155, 0.259, 0.077, 0.926, 0.046, 0.054 * s);
  }
  if (/apron|patch|dust|tabard/.test(style)) {
    box(style === 'tabard' ? red : style === 'dust' ? leather : white, 0, 0.105, 0.29, 0.533, 0.771, 0.048);
    box(gold, 0, 0.108, 0.321, 0.206, 0.144, 0.044);
  }
  if (/mask|scarf|shawl/.test(style)) {
    add(
      'drum',
      style === 'mask' ? black : style === 'shawl' ? white : wine,
      0,
      style === 'mask' ? 0.647 : 0.485,
      0,
      0.734,
      style === 'mask' ? 0.285 : 0.18,
      0.638,
    );
    add('gem', style === 'mask' ? black : red, 0.12, 0.269, 0.31, 0.248, 0.509, 0.073, 0.24);
  }
  if (/stripes|plaid|mail/.test(style)) {
    for (let i = 0; i < 4; i++)
      box(style === 'mail' ? 0x697b94 : white, 0, 0.105 + i * 0.112, 0.259, 0.559, 0.04, 0.046);
    if (style === 'plaid') for (const s of sides) box(black, s * 0.118, 0.277, 0.28, 0.045, 0.43, 0.034);
  }
  if (style === 'pack') {
    box(leather, 0, 0.283, -0.321, 0.574, 0.603, 0.252);
    add('drum', 0xf1cb92, 0, 0.591, -0.326, 0.17, 0.703, 0.17, PI / 2);
    for (const s of sides) box(0xc5894f, s * 0.171, 0.317, -0.436, 0.059, 0.564, 0.037);
  }
  if (/ermine|fur|chain|fangs/.test(style))
    for (let i = -3; i <= 3; i++)
      dot(
        style === 'chain' ? silver : white,
        i * 0.101,
        0.397 + i * i * 0.012,
        0.295 - i * i * 0.017,
        0.137,
        style === 'fangs' ? 0.31 : 0.166,
        0.141,
      );
  if (/collar|pendant|skull|fish/.test(style)) {
    for (const s of sides)
      add('gem', style === 'collar' ? wine : gold, s * 0.127, 0.431, 0.242, 0.164, 0.518, 0.085, -s * 0.685);
    dot(style === 'skull' ? white : 0x5ae5ed, 0, 0.263, 0.322, 0.209);
    if (style === 'skull') for (const s of sides) dot(black, s * 0.05, 0.27, 0.404, 0.046);
  }
  if (style === 'purse') for (const s of sides) dot(leather, s * 0.244, 0.082, 0.214, 0.235, 0.281, 0.163);
  if (/buttons|stole|stars|motley|leaf/.test(style))
    for (let i = 0; i < 3; i++)
      add(
        'gem',
        style === 'leaf' ? green : gold,
        style === 'buttons' ? 0 : 0.145 * (i % 2 ? 1 : -1),
        0.138 + 0.129 * i,
        0.289,
        0.091,
        0.151,
        0.054,
        0.43,
      );
}

function visitor(id) {
  const root = new Group(),
    stride = new Group();
  root.add(stride);
  const [hat, badge, coat, face, , size = 1] = looks[id];
  const skin = id.includes('golbin')
    ? green
    : [0xf2af73, 0x9d5c42, 0xffcca0, 0xc48057, 0x88a062, 0xe3ceec][face];
  const hair = /sage|wizard|king/.test(id)
    ? 0xe0ded3
    : [leather, black, 0xa33e29, 0x492523, 0x395b48, black][face];
  root.scale.setScalar(size);
  root.name = 'Thieving · ' + THIEVING_NPCS.find((n) => n.id === id).name;
  const torso = detail(stride, (add) => coatDetails(add, badge, coat, skin));
  torso.position.y = 0.645;
  const head = detail(torso, (add) => portrait(add, id, hat, coat, skin, hair));
  head.position.y = 0.676;
  const arms = [],
    feet = [];
  for (const s of sides) {
    const arm = detail(torso, (add) => {
      add('drum', coat, 0, -0.157, 0, 0.192, 0.362, 0.228);
      add('drum', gold, 0, -0.292, 0, 0.197, 0.059, 0.236);
      add('drum', coat, 0, -0.407, 0.069, 0.158, 0.237, 0.168, 0, 0, -0.47);
      add('stone', skin, 0, -0.532, 0.143, 0.183, 0.206, 0.183);
    });
    arm.position.set(s * 0.378, 0.398, 0);
    arms.push(arm);
    const boot = detail(stride, (add) => {
      add('drum', black, 0, -0.174, 0, 0.236, 0.432, 0.236);
      add('drum', leather, 0, -0.443, 0, 0.229, 0.251, 0.233);
      add('drum', gold, 0, -0.329, 0, 0.243, 0.042, 0.24);
      add('box', leather, 0, -0.546, 0.066, 0.226, 0.16, 0.344);
      add('box', black, 0, -0.612, 0.065, 0.247, 0.046, 0.363);
    });
    boot.position.set(s * 0.166, 0.637, 0);
    feet.push(boot);
  }
  const purse = detail(torso, (add) => {
    add('stone', leather, 0, 0, 0, 0.301, 0.274, 0.24);
    add('drum', gold, 0, 0.102, 0, 0.178, 0.065, 0.153);
    add('gem', gold, 0, 0, -0.123, 0.114, 0.138, 0.046);
  });
  purse.position.set(0.209, 0.046, -0.278);
  const alert = detail(stride, (add) => {
    add('box', red, 0, 0.173, 0, 0.114, 0.359, 0.125);
    add('stone', red, 0, -0.128, 0, 0.161, 0.19, 0.174);
  });
  alert.material.emissive.setHex(0xf2351d);
  alert.position.y = 2.268;
  const route = laneFor(id);
  const decoy = new Group(),
    prop = itemModel(ITEMS[route.bait]);
  const box = new Box3().setFromObject(prop),
    extent = box.getSize(new Vector3());
  prop.position.sub(box.getCenter(new Vector3()));
  decoy.scale.setScalar(0.381 / (root.scale.x * max(extent.x, extent.y, extent.z)));
  decoy.add(prop);
  root.add(decoy);
  return { root, stride, head, arms, feet, torso, decoy, alert, purse, route };
}

export class MarketTargets {
  constructor(scene) {
    this.scene = scene;
    this.visitors = new Map();
  }
  begin(id = 'man') {
    this.stop();
    if (!this.visitors.has(id)) this.visitors.set(id, visitor(id));
    this.actor = this.visitors.get(id);
    this.scene.add(this.actor.root);
    this.enter = 1;
  }
  stop() {
    this.actor?.root.removeFromParent();
    this.actor = null;
    this.resultTime = 0;
  }
  theft(ok) {
    this.ok = ok;
    this.resultTime = 0.61;
  }
  update(hero, work, t, dt) {
    const { root, stride, head, arms, feet, torso, decoy, alert, purse, route } = this.actor;
    const { stand, d, bend, motion } = route;
    const walking = hero.isMoving;
    const p = walking ? 0 : hero.skillPhase;
    this.resultTime = max(0, this.resultTime - dt);
    const result = walking ? 0 : ease(this.resultTime, 0, 0.32);
    const caught = this.ok ? 0 : result;
    const reachIn = ease(p, 0.45, 0.747) - ease(p, 0.802, 0.986);
    const sneak = ease(p, 0.12, 0.629) - ease(p, 0.853, 1);
    const toss = ease(p, 0.169, 0.52);
    const distract = ease(p, 0.26, 0.442) - ease(p, 0.592, 0.746);
    this.enter = walking ? max(0, this.enter - dt * 1.87) : 0;
    const walk = walking ? this.enter : 1 - ease(p, 0.146, 0.34) + ease(p, 0.877, 1);
    const cadence = t * (8.71 + 2.72 * bend);
    const step = sin(cadence) * walk;
    const arc = sin(PI * this.enter) + sin(PI * ease(p, 0, 0.65));
    const drift = arc * (bend + route.turn * cos(PI * toss));
    const gap =
      1.61 -
      this.enter * 0.683 +
      0.232 * sin(p * PI * 2) +
      0.207 * sneak +
      0.154 * caught +
      bend * arc * 0.45;
    root.position.set(stand.x + d * gap, 0.04, stand.z + (drift - 0.045) * d);
    root.rotation.y = d * PI * 0.5 + (0.42 + bend * 0.36) * distract - drift + 2.72 * caught + 0.095 * step;
    stride.position.y = 0.043 * abs(step) + 0.129 * sin(caught * PI);
    torso.rotation.z = 0.04 * step;
    head.rotation.y = -0.14 * sin(t * 2.8) + (0.58 + 0.36 * bend) * distract + 0.28 * caught;
    head.rotation.x = (0.78 - tosses[motion](toss) * 0.53) * distract + 0.12 * sin(t * 3.77) * caught;
    for (let i = 0; i < 2; i++) {
      const s = sides[i];
      feet[i].rotation.x = s * 0.551 * step;
      feet[i].position.y = 0.637 + 0.116 * max(0, -cos(cadence) * s) * walk;
      arms[i].rotation.x = -s * 0.451 * step - caught * (i === 0 ? 1.23 : 2.14) - 0.21 * distract;
      arms[i].rotation.z = s * (0.137 + 0.51 * caught);
    }
    purse.visible = !this.ok || !result;
    alert.visible = caught > 0.061;
    alert.rotation.y = -root.rotation.y + (d === 1 ? PI : 0);
    decoy.visible = toss > 0 && toss < 1;
    if (decoy.visible) {
      const u = toss;
      const lateral = -0.42 + 1.34 * ease(u, 0, 0.53) + bend * sin(PI * u * (motion === 'flutter' ? 4 : 1));
      decoy.position.set(stand.x + d * (0.42 + (2.18 + bend) * u), tosses[motion](u), stand.z - d * lateral);
      root.worldToLocal(decoy.position);
      decoy.rotation.set(
        motion === 'roll' ? u * PI * 5 : 0.16,
        u * PI * (1 + bend),
        u * PI * (motion === 'float' ? 0.29 : 2),
      );
    }
    if (walking) return;
    // The hips move along the lane, while the hands are solved in rig space.
    const low = max(0, 1 - root.scale.x);
    const forward = (0.591 + low * 0.554) * sneak - 0.174 * caught;
    const crouch = 0.19 + (0.722 + low * 0.85) * sneak - 0.112 * caught;
    const scuff = sin(PI * 6 * p) * (1 - reachIn);
    hero.step.position.set(0.061 * scuff, 0.72 * (cos(crouch) - 1), forward);
    hero.torsoGroup.rotation.set(0.098 + 0.134 * sneak - 0.369 * caught, 0.137 * scuff + 0.16 * reachIn, 0);
    hero.headGroup.rotation.set(-0.052 - 0.302 * caught, 0.331 * scuff - 0.34 * distract, 0);
    for (const [i, side] of ['left', 'right'].entries()) {
      hero[side + 'Leg'].rotation.x = -crouch + sides[i] * scuff * 0.317;
      hero[side + 'Knee'].rotation.x = 2 * crouch + 0.181 * abs(scuff);
    }
    const fling = sin(PI * ease(p, 0.083, 0.331));
    const lift = motion === 'roll' ? -0.31 : motion === 'lob' ? 0.67 : 0.44;
    reach(
      hero,
      'left',
      -0.406 + bend * fling,
      1.07 + lift * fling + 0.344 * caught,
      0.264 + forward + 0.231 * fling,
    );
    const snag = 0.782 * root.scale.x;
    reach(
      hero,
      'right',
      0.347 - 0.138 * reachIn,
      1.02 + (snag - 1.02) * reachIn + 0.612 * caught,
      0.37 + forward + reachIn * (gap - 0.278 * root.scale.x - 0.37 - forward),
      -0.24,
    );
    const item = work.product;
    if (!item) return;
    hero.root.worldToLocal(hero.rightWrist.getWorldPosition(item.position));
    item.position.y -= 0.073;
    item.position.z += 0.127;
    item.visible = this.ok === true && result > 0;
    item.scale.setScalar(0.355 * item.userData.unit * result);
    hero.workpiece = item.visible ? item : null;
  }
}
