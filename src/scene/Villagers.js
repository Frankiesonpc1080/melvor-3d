import { detail } from './Art.js';

const ink = 0x23243a,
  leather = 0x613929,
  gold = 0xf5ba4c,
  cream = 0xffefcf;
const skin = [0xe79c62, 0x96523a, 0xffc394, 0xba7045];
const hair = [0x4c2a25, 0x292035, 0xb44929, 0xffdfaa, 0xc9d0dd];

// Local station coordinates keep attendants with their counters when the map changes.
const cast = {
  shop: [1.97, 0, 0.57, -0.68, 0xcd3053, 3, 1, 'turban'],
  bank: [-1.46, 0, 0.33, 0.65, 0x234579, 0, 4, 'cap'],
  thieving: [1.42, 0, 0.61, -0.72, 0x613697, 2, 1, 'hood'],
  fishing: [-20.4, 0.52, 18.54, -1.25, 0x156191, 1, 4, 'knit'],
  cooking: [1.42, 0, -0.51, -0.82, 0xc4492a, 3, 0, 'chef'],
  smithing: [1.61, 0, 0.4, -0.65, 0x485577, 1, 2, 'goggles'],
  crafting: [1.41, 0, -0.22, -0.78, 0x17776e, 2, 2, 'bun'],
  farming: [-1.71, 0, 4.43, -0.75, 0x3a8247, 0, 2, 'straw'],
  herblore: [1.41, 0, -0.38, -0.56, 0x196049, 1, 3, 'witch'],
  astrology: [-2.55, 0, 0.61, 0.79, 0x493f9d, 3, 4, 'witch'],
  prayer: [2.54, 0, 0.27, -0.53, 0x387f9f, 0, 3, 'hood'],
  township: [-4.89, 0, 0.48, 0.68, 0x823637, 2, 0, 'cap'],
  agility: [-1.59, 0, 0.74, 0.77, 0x2f8d87, 1, 1, 'bun'],
};

function attendant(body, arms, add, coat, face, locks, hat) {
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
    body('drum', ink, s * 0.16, 0.45, 0, 0.265, 0.56, 0.29);
    body('stone', leather, s * 0.16, 0.145, 0.05, 0.32, 0.31, 0.45);
    body('drum', leather, s * 0.16, 0.27, 0, 0.31, 0.1, 0.32);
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

export function villagers(scene) {
  const rigs = [];
  for (const station of scene.children) {
    const meta = station.children.find((c) => c.userData.interact?.kind === 'zone')?.userData.interact;
    if (!meta || !cast[meta.skill]) continue;
    const [x, y, z, yaw, coat, complexion, style, hat] = cast[meta.skill];
    const model = detail(station, (body) => {
      const parts = { head: [], left: [], right: [] };
      const collect =
        (part) =>
        (...args) =>
          parts[part].push(args);
      attendant(
        body,
        { '-1': collect('left'), 1: collect('right') },
        collect('head'),
        coat,
        skin[complexion],
        hair[style],
        hat,
      );
      const rig = { phase: rigs.length * 2.4 };
      for (const [name, shapes] of Object.entries(parts)) {
        const joint = detail(station, (add) => shapes.forEach((args) => add(...args)));
        joint.position.set(
          name === 'head' ? 0 : name === 'left' ? -0.36 : 0.36,
          name === 'head' ? 1.32 : 1.16,
          0,
        );
        joint.geometry.translate(-joint.position.x, -joint.position.y, 0);
        joint.userData.interact = meta;
        joint.name = name;
        rig[name] = joint;
      }
      rigs.push(rig);
    });
    const { head, left, right } = rigs.at(-1);
    model.add(head, left, right);
    model.position.set(x, y, z);
    model.rotation.y = yaw;
    model.userData.interact = meta;
    model.name = meta.skill + ' attendant';
  }
  return (t) => {
    for (const { head, left, right, phase } of rigs) {
      const sway = Math.sin(t * 1.8 + phase);
      const greeting = Math.max(0, Math.sin(t * 0.73 + phase)) ** 6;
      head.rotation.y = 0.32 * Math.sin(t * 0.84 + phase);
      head.rotation.x = 0.075 * sway + 0.17 * greeting;
      head.rotation.z = 0.065 * Math.cos(t + phase);
      left.rotation.x = -0.12 + 0.15 * sway;
      right.rotation.x = -0.17 - greeting * 1.35;
      right.rotation.z = 0.09 + greeting * (0.78 + 0.24 * Math.sin(8 * t + phase));
    }
  };
}
