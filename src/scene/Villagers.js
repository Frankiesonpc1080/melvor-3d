import { neighbourhoods } from './Neighbourhoods.js';
import { villagers as castLines } from '../data/VillageDialogue.js';
import { Group } from 'three';
import { schedule } from './VillageSchedule.js';
import { villageProp } from './VillageProps.js';
import { detail } from './Art.js';

const ink = 0x23243a,
  leather = 0x613929,
  gold = 0xf5ba4c,
  cream = 0xffefcf;
const skin = [0xe79c62, 0x96523a, 0xffc394, 0xba7045];
const hair = [0x4c2a25, 0x292035, 0xb44929, 0xffdfaa, 0xc9d0dd];

// Coat, complexion, hair and hat.
const cast = {
  firemaking: [0xb4401e, 0, 4, 'knit'],
  fletching: [0x357341, 3, 3, 'cap'],
  runecrafting: [0x2750a2, 1, 4, 'hood'],
  summoning: [0x99347e, 2, 0, 'witch'],
  combat: [0x9c2538, 1, 1, 'cap'],
  shop: [0xcd3053, 3, 1, 'turban'],
  bank: [0x234579, 0, 4, 'cap'],
  thieving: [0x613697, 2, 1, 'hood'],
  fishing: [0x156191, 1, 4, 'knit'],
  cooking: [0xc4492a, 3, 0, 'chef'],
  smithing: [0x485577, 1, 2, 'goggles'],
  crafting: [0x17776e, 2, 2, 'bun'],
  farming: [0x3a8247, 0, 2, 'straw'],
  herblore: [0x196049, 1, 3, 'witch'],
  astrology: [0x493f9d, 3, 4, 'witch'],
  prayer: [0x387f9f, 0, 3, 'hood'],
  township: [0x823637, 2, 0, 'cap'],
  agility: [0x2f8d87, 1, 1, 'bun'],
};

function uniform(skill, body, add, coat) {
  const jade = 0x49a891,
    claret = 0xb43849;
  const leaf = (x, y, z, a, c = jade) => add('gem', c, x, y, z, 0.115, 0.244, 0.068, a);
  const pin = (x, y, z, c) => {
    add('gem', gold, x, y, z, 0.173, 0.208, 0.067);
    add('gem', c, x, y, z + 0.029, 0.107, 0.129, 0.053);
  };
  switch (skill) {
    case 'firemaking':
      for (let i = -2; i <= 2; i++)
        add('gem', i % 2 ? cream : gold, i * 0.117, 1.944, 0.378 - i * i * 0.019, 0.091, 0.132, 0.044);
      body('box', claret, -0.143, 1.092, 0.29, 0.162, 0.466, 0.086, -0.2);
      break;
    case 'fletching':
      leaf(-0.343, 2.083, 0.147, 0.41, 0xeab05f);
      leaf(-0.404, 2.112, 0.114, 0.56, 0x26856e);
      add('box', cream, -0.338, 2.03, 0.186, 0.017, 0.327, 0.024, 0.41);
      pin(-0.27, 1.943, 0.265, claret);
      break;
    case 'runecrafting':
      pin(0, 1.872, 0.389, 0x80dcf4);
      for (const s of [-1, 1]) body('gem', 0x72d2ec, s * 0.102, 1.039, 0.26, 0.099, 0.212, 0.062, s * 0.382);
      break;
    case 'summoning':
      for (const s of [-1, 1]) {
        add('cone', coat, s * 0.305, 2.114, 0, 0.226, 0.389, 0.209, -s * 0.31);
        add('gem', 0xff918d, s * 0.299, 2.11, 0.069, 0.101, 0.223, 0.057, -s * 0.31);
      }
      pin(0, 1.973, 0.412, 0x95ebc3);
      break;
    case 'combat':
      body('box', claret, 0, 1.045, 0.272, 0.149, 0.666, 0.068, -0.801);
      body('gem', gold, -0.117, 1.02, 0.337, 0.198, 0.193, 0.053);
      body('gem', ink, -0.117, 1.02, 0.364, 0.107, 0.103, 0.034);
      break;
    case 'shop':
      add('gem', jade, 0, 1.903, 0.473, 0.131, 0.221, 0.067);
      for (const s of [-1, 1]) {
        add('drum', gold, s * 0.351, 1.478, 0.079, 0.11, 0.031, 0.123, 0, 0, Math.PI / 2);
        add('gem', jade, s * 0.351, 1.383, 0.08, 0.074, 0.139, 0.088);
      }
      break;
    case 'bank':
      for (const s of [-1, 1]) {
        for (let i = 0; i < 10; i++) {
          const a = (i * Math.PI) / 5;
          add(
            'box',
            gold,
            s * 0.129 + 0.104 * Math.sin(a),
            1.61 + 0.095 * Math.cos(a),
            0.367,
            0.072,
            0.019,
            0.022,
            -a,
          );
        }
      }
      add('box', gold, 0, 1.628, 0.365, 0.085, 0.023, 0.024);
      add('box', ink, 0, 1.948, 0.343, 0.178, 0.139, 0.046);
      add('gem', gold, 0, 1.948, 0.375, 0.118, 0.11, 0.045);
      break;
    case 'thieving':
      add('stone', ink, 0, 1.414, 0.184, 0.593, 0.273, 0.39);
      body('box', leather, 0.184, 0.846, 0.255, 0.216, 0.219, 0.127, 0, 0.45);
      body('gem', gold, 0.21, 0.85, 0.334, 0.059, 0.07, 0.04);
      break;
    case 'fishing':
      add('stone', cream, 0.284, 1.986, 0.259, 0.15, 0.203, 0.147);
      add('drum', claret, 0.284, 1.956, 0.259, 0.155, 0.072, 0.15);
      body('box', 0x224058, 0, 1.023, 0.268, 0.739, 0.052, 0.103);
      break;
    case 'cooking':
      for (const s of [-1, 1]) {
        add('box', claret, s * 0.113, 1.309, 0.353, 0.242, 0.116, 0.114, s * 0.234);
        for (let i = 0; i < 3; i++)
          body('stone', leather, s * 0.088, 1.14 - i * 0.091, 0.337, 0.049, 0.05, 0.031);
      }
      body('box', claret, 0, 0.696, 0.342, 0.465, 0.046, 0.032);
      break;
    case 'smithing':
      body('box', 0xa96339, 0, 0.905, 0.342, 0.31, 0.188, 0.049);
      for (const s of [-1, 1]) {
        body('stone', gold, s * 0.118, 0.958, 0.366, 0.044, 0.045, 0.025);
        add('stone', 0x6edcf0, s * 0.172, 1.903, 0.353, 0.062, 0.042, 0.027);
      }
      break;
    case 'crafting':
      add('drum', 0xc98642, 0, 2.038, -0.13, 0.039, 0.782, 0.039, 1.16);
      add('gem', claret, -0.356, 2.187, -0.13, 0.111, 0.111, 0.09);
      for (let i = -1; i <= 1; i++)
        body('drum', i ? cream : claret, i * 0.086, 0.836, 0.299, 0.081, 0.161, 0.08);
      break;
    case 'farming':
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        add(
          'stone',
          cream,
          -0.217 + 0.087 * Math.sin(a),
          1.953 + 0.087 * Math.cos(a),
          0.365,
          0.11,
          0.101,
          0.062,
        );
      }
      add('stone', 0xffa424, -0.217, 1.953, 0.396, 0.123, 0.121, 0.081);
      leaf(-0.328, 1.984, 0.294, 0.84);
      break;
    case 'herblore':
      for (let i = 0; i < 3; i++)
        leaf(
          0.191 + 0.088 * i,
          2.023 - 0.024 * i,
          0.342 - 0.047 * i,
          -0.419 - 0.283 * i,
          i === 1 ? 0x7cab4b : jade,
        );
      for (let i = 0; i < 3; i++)
        add(
          'stone',
          claret,
          0.212 + i * 0.051,
          1.932 + 0.022 * (i % 2),
          0.379 - i * 0.022,
          0.071,
          0.072,
          0.067,
        );
      break;
    case 'astrology':
      for (let i = 0; i < 7; i++) {
        const a = 0.56 + i * 0.655;
        add(
          'box',
          cream,
          0.096 * Math.cos(a),
          2.207 + 0.096 * Math.sin(a),
          0.283,
          0.081,
          0.044,
          0.042,
          a + Math.PI / 2,
        );
      }
      add('gem', gold, 0.137, 2.233, 0.259, 0.09, 0.149, 0.059);
      break;
    case 'prayer':
      for (const s of [-1, 1]) {
        body('box', cream, s * 0.18, 1, 0.239, 0.115, 0.622, 0.059, 0, s * 0.36);
        body('gem', gold, s * 0.18, 0.776, 0.281, 0.075, 0.117, 0.047);
      }
      pin(0, 1.917, 0.389, cream);
      break;
    case 'township':
      for (let j = -2; j <= 2; j++)
        body('gem', gold, j * 0.089, 1.127 + 0.014 * j * j, 0.294 - j * j * 0.013, 0.107, 0.121, 0.053);
      body('drum', gold, 0, 1.001, 0.297, 0.152, 0.086, 0.152, 0, 0, Math.PI / 2);
      body('gem', claret, 0, 1, 0.353, 0.113, 0.111, 0.037);
      break;
    case 'agility':
      add('drum', claret, 0, 1.792, 0, 0.749, 0.118, 0.772);
      for (const s of [-1, 1])
        add('box', claret, -0.362, 1.818 + s * 0.046, -0.184, 0.385, 0.081, 0.053, s * 0.259);
      break;
  }
}

function attendant(body, arms, legs, knees, add, coat, face, locks, hat, skill) {
  const disc = (c, y, w, h) => add('drum', c, 0, y, 0, w, h, w);
  const apron = hat === 'chef' || hat === 'goggles';
  const trim = hat === 'chef' ? cream : gold;
  const beard = hat === 'knit' || hat === 'cap' || hat === 'goggles';
  body('tunic', coat, 0, 0.962, 0, 0.675, 0.75, 0.54);
  body('tunic', trim, 0, 0.609, 0, 0.685, 0.049, 0.551);
  body('drum', leather, 0, 0.8, 0, 0.72, 0.12, 0.57);
  body('box', trim, 0, 0.8, 0.29, 0.16, 0.13, 0.04);
  add('face', face, 0, 1.61, 0, 0.667, 0.668, 0.63);
  add('stone', locks, 0, 1.72, -0.095, 0.77, 0.66, 0.64);
  if (hat !== 'hood' && hat !== 'knit') {
    for (let i = -2; i <= 2; i++)
      add(
        'stone',
        locks,
        i * 0.109,
        1.808 + 0.016 * Math.sin(i),
        0.23 - 0.018 * i * i,
        0.183,
        0.214,
        0.211,
        0.6,
      );
  }
  add('stone', face, 0, 1.544, 0.323, 0.086, 0.094, 0.085);
  if (!apron)
    for (let i = 0; i < 3; i++) body('stone', trim, 0, 1.121 - i * 0.099, 0.289, 0.053, 0.053, 0.047);
  body('drum', cream, 0, 1.32, 0, 0.65, 0.11, 0.65);
  body('gem', trim, 0, 1.26, 0.317, 0.17, 0.24, 0.08);
  for (const s of [-1, 1]) {
    const reach = s < 0 ? 0.08 : 0.24;
    legs[s]('drum', ink, s * 0.16, 0.49, 0, 0.265, 0.39, 0.29);
    knees[s]('stone', ink, s * 0.16, 0.33, 0, 0.27, 0.26, 0.29);
    knees[s]('stone', leather, s * 0.16, 0.145, 0.05, 0.32, 0.31, 0.45);
    knees[s]('drum', leather, s * 0.16, 0.27, 0, 0.31, 0.1, 0.32);
    knees[s]('drum', ink, s * 0.16, 0.038, 0.048, 0.307, 0.056, 0.414);
    knees[s]('gem', gold, s * 0.277, 0.268, 0.105, 0.062, 0.069, 0.044);
    arms[s]('stone', coat, s * 0.36, 1.15, 0, 0.3, 0.42, 0.36, s * 0.3);
    arms[s]('drum', coat, s * 0.425, 0.96, reach / 2, 0.22, 0.35, 0.23, 0, 0, -reach * 2.5);
    arms[s]('drum', trim, s * 0.425, 0.85, reach, 0.23, 0.075, 0.24);
    arms[s]('drum', leather, s * 0.425, 0.903, reach * 0.87, 0.243, 0.041, 0.247, 0, 0, -reach * 2.5);
    arms[s]('stone', face, s * 0.425, 0.76, reach, 0.22, 0.23, 0.24);
    add('stone', face, s * 0.324, 1.56, 0, 0.13, 0.18, 0.14);
    add('stone', ink, s * 0.129, 1.61, 0.312, 0.083, 0.113, 0.062);
    add('stone', cream, s * 0.129 + 0.009, 1.632, 0.344, 0.03, 0.03, 0.017);
    add('box', locks, s * 0.13, 1.702, 0.314, 0.117, 0.031, 0.035, -s * 0.127);
    add('stone', locks, s * 0.281, 1.684, 0.115, 0.141, 0.267, 0.204, s * 0.218);
    if (beard) add('stone', locks, s * 0.092, 1.483, 0.312, 0.207, 0.099, 0.112, -s * 0.219);
    else if (hat !== 'hood') {
      add('stone', locks, s * 0.272, 1.536, -0.163, 0.204, 0.384, 0.25);
      if (hat === 'witch' || hat === 'straw') {
        for (let i = 0; i < 4; i++)
          add(
            'stone',
            locks,
            s * (0.272 + 0.027 * (i % 2)),
            1.416 - 0.108 * i,
            -0.21,
            0.142,
            0.168,
            0.152,
            s * 0.231,
          );
        add('gem', gold, s * 0.301, 1.052, -0.21, 0.118, 0.159, 0.12);
      }
    }
    if (hat === 'goggles') {
      add('drum', gold, s * 0.148, 1.872, 0.278, 0.21, 0.12, 0.21, 0, 0, Math.PI / 2);
      add('drum', ink, s * 0.148, 1.872, 0.31, 0.15, 0.09, 0.15, 0, 0, Math.PI / 2);
    }
  }
  if (beard) {
    add('stone', locks, 0, 1.397, 0.177, 0.56, 0.42, 0.38);
    for (let i = -1; i <= 1; i++)
      add('stone', locks, i * 0.098, 1.352 + 0.038 * Math.abs(i), 0.294, 0.189, 0.264, 0.168, -i * 0.39);
  }
  add('box', leather, 0, beard ? 1.43 : 1.48, beard ? 0.378 : 0.29, 0.093, 0.021, 0.023);
  if (apron) body('box', hat === 'chef' ? cream : leather, 0, 0.915, 0.303, 0.46, 0.67, 0.06);
  switch (hat) {
    case 'chef':
      disc(cream, 1.886, 0.71, 0.225);
      for (let i = -1; i <= 1; i++)
        add('stone', cream, i * 0.232, 2.08, 0, 0.51, 0.48 - Math.abs(i) * 0.12, 0.78);
      break;
    case 'witch':
    case 'straw': {
      const c = hat === 'straw' ? 0xe8b94c : coat;
      disc(c, 1.837, 1.23, 0.095);
      const height = hat === 'straw' ? 0.4 : 0.89;
      add('cone', c, 0, 1.82 + height / 2, 0, 0.83, height, 0.83, -0.13);
      disc(hat === 'straw' ? leather : gold, 1.94, 0.78, 0.082);
      break;
    }
    case 'turban':
      add('stone', cream, 0, 1.95, 0, 0.93, 0.57, 0.87);
      disc(coat, 1.837, 0.86, 0.115);
      add('gem', gold, 0, 1.903, 0.419, 0.22, 0.32, 0.13);
      break;
    case 'hood':
      add('stone', coat, 0, 1.691, -0.148, 0.93, 0.97, 0.81);
      add('stone', coat, 0, 1.923, 0.075, 0.86, 0.38, 0.67);
      break;
    case 'bun':
      add('stone', locks, 0, 2.05, -0.193, 0.51, 0.52, 0.49);
      add('drum', gold, 0, 1.946, -0.193, 0.49, 0.071, 0.48);
      break;
    case 'cap':
    case 'knit':
      add('stone', coat, 0, 1.94, 0, 0.82, 0.46, 0.8);
      disc(trim, 1.823, 0.78, 0.091);
      if (hat === 'cap') add('box', ink, 0, 1.8, 0.34, 0.6, 0.075, 0.29);
      else add('stone', cream, 0, 2.19, 0, 0.21, 0.22, 0.21);
  }
  uniform(skill, body, add, coat);
}

function build(station, meta) {
  const skill = meta.skill;
  const [coat, complexion, style, hat] = cast[skill];
  const root = new Group(),
    hips = new Group();
  root.name = skill + ' attendant';
  root.position.y = skill === 'fishing' ? 0.52 : 0;
  station.add(root);
  root.add(hips);
  hips.name = 'hips';
  const rig = { root, hips };
  const parts = {};
  const collect =
    (key) =>
    (...args) =>
      (parts[key] ??= []).push(args);
  const pair = (suffix) => ({ '-1': collect('left' + suffix), 1: collect('right' + suffix) });
  attendant(
    collect('torso'),
    pair(''),
    pair('Leg'),
    pair('Knee'),
    collect('head'),
    coat,
    skin[complexion],
    hair[style],
    hat,
    skill,
  );

  function joint(parent, key, x, y, px = 0, py = 0.62) {
    const mesh = detail(parent, (add) => parts[key].forEach((args) => add(...args)));
    mesh.geometry.translate(-x, -y, 0);
    mesh.position.set(x - px, y - py, 0);
    mesh.name = key;
    mesh.userData.interact = meta;
    rig[key] = mesh;
    return mesh;
  }
  const torso = joint(hips, 'torso', 0, 0.62);
  joint(torso, 'head', 0, 1.32);
  for (const side of ['left', 'right']) {
    const sign = side === 'left' ? -1 : 1;
    joint(torso, side, sign * 0.36, 1.16);
    const x = sign * 0.16;
    const thigh = joint(hips, side + 'Leg', x, 0.62);
    joint(thigh, side + 'Knee', x, 0.33, x);
  }
  villageProp(skill, rig.right);
  return rig;
}

// A separate pair of carpenters work the scaffolding while the named
// residents keep their own schedules.
export function siteWorker(parent, skill) {
  const rig = build(parent, {skill});
  rig.root.traverse(part => { delete part.userData.interact; });
  return rig;
}

export function villagers(scene, residents, interactables) {
  for (const station of scene.children) {
    const meta = station.children.find((c) => c.userData.interact?.kind === 'zone')?.userData.interact;
    if (!meta || !cast[meta.skill]) continue;
    const rig = build(station, {
      ...meta,
      npc: meta.skill,
      label: castLines[meta.skill].name,
      sub: 'Talk • Friendship and quests',
    });
    residents.set(meta.skill, rig);
  }
  const { homes, animate } = neighbourhoods(scene, residents, interactables);
  const routines = [];
  for (const [skill, rig] of residents) {
    rig.home = homes[skill];
    routines.push(schedule(rig, skill, routines.length, homes));
  }
  const update = (t, env) => {
    animate(t, env);
    for (const run of routines) run(t, env);
  };
  update(0);
  return update;
}
