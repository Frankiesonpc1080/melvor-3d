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

function attendant(body, arms, legs, knees, add, coat, face, locks, hat) {
  const disc = (c, y, w, h) => add('drum', c, 0, y, 0, w, h, w);
  const apron = hat === 'chef' || hat === 'goggles';
  const trim = hat === 'chef' ? cream : gold;
  const beard = hat === 'knit' || hat === 'cap' || hat === 'goggles';
  body('drum', coat, 0, 0.97, 0, 0.67, 0.72, 0.54);
  body('drum', leather, 0, 0.8, 0, 0.72, 0.12, 0.57);
  body('box', trim, 0, 0.8, 0.29, 0.16, 0.13, 0.04);
  add('stone', face, 0, 1.61, 0, 0.69, 0.68, 0.65);
  add('stone', locks, 0, 1.72, -0.095, 0.77, 0.66, 0.64);
  body('drum', cream, 0, 1.32, 0, 0.65, 0.11, 0.65);
  body('gem', trim, 0, 1.26, 0.317, 0.17, 0.24, 0.08);
  for (const s of [-1, 1]) {
    const reach = s < 0 ? 0.08 : 0.24;
    legs[s]('drum', ink, s * 0.16, 0.49, 0, 0.265, 0.39, 0.29);
    knees[s]('stone', ink, s * 0.16, 0.33, 0, 0.27, 0.26, 0.29);
    knees[s]('stone', leather, s * 0.16, 0.145, 0.05, 0.32, 0.31, 0.45);
    knees[s]('drum', leather, s * 0.16, 0.27, 0, 0.31, 0.1, 0.32);
    arms[s]('stone', coat, s * 0.36, 1.15, 0, 0.3, 0.42, 0.36, s * 0.3);
    arms[s]('drum', coat, s * 0.425, 0.96, reach / 2, 0.22, 0.35, 0.23, 0, 0, -reach * 2.5);
    arms[s]('drum', trim, s * 0.425, 0.85, reach, 0.23, 0.075, 0.24);
    arms[s]('stone', face, s * 0.425, 0.76, reach, 0.22, 0.23, 0.24);
    add('stone', face, s * 0.324, 1.56, 0, 0.13, 0.18, 0.14);
    add('stone', ink, s * 0.129, 1.61, 0.305, 0.07, 0.102, 0.066);
    add('box', locks, s * 0.13, 1.695, 0.286, 0.117, 0.029, 0.045, -s * 0.12);
    if (hat === 'goggles') {
      add('drum', gold, s * 0.148, 1.872, 0.278, 0.21, 0.12, 0.21, 0, 0, Math.PI / 2);
      add('drum', ink, s * 0.148, 1.872, 0.31, 0.15, 0.09, 0.15, 0, 0, Math.PI / 2);
    }
  }
  if (beard) add('stone', locks, 0, 1.397, 0.177, 0.56, 0.42, 0.38);
  add('box', leather, 0, 1.48, beard ? 0.368 : 0.296, 0.117, 0.027, 0.023);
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
