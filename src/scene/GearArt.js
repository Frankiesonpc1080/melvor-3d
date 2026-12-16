import { headdress, smock } from './Workwear.js';
import { professions } from '../data/workLevels.js';
import { fitting } from './EquipmentDetails.js';
import * as T from 'three';
import { ITEMS } from '../data/gameData.js';

const gold = 0xffc45f,
  dark = 0x263044,
  wood = 0x79442c,
  white = 0xf0faff;
const sides = [-1, 1];
const shapes = {
  box: new T.BoxGeometry(),
  band: new T.CylinderGeometry(0.5, 0.52, 1, 10),
  gem: new T.OctahedronGeometry(0.5),
  puff: new T.DodecahedronGeometry(0.55),
  tip: new T.ConeGeometry(0.55, 1, 6),
};

function travelPack(p) {
  const hide = 0xad633b,
    shade = 0x693b31,
    flap = 0xce8341,
    wool = 0x31736a;
  p('box', shade, 0, 0.4, -0.29, 0.56, 0.49, 0.213);
  p('puff', hide, 0, 0.39, -0.397, 0.599, 0.524, 0.229);
  p('box', flap, 0, 0.475, -0.489, 0.475, 0.177, 0.059);
  p('box', shade, 0, 0.388, -0.522, 0.081, 0.15, 0.035);
  p('gem', gold, 0, 0.362, -0.547, 0.088, 0.103, 0.027);
  // Wool bedroll with folded ends, brass catches and stitched flap.
  p('band', wool, 0, 0.643, -0.401, 0.196, 0.656, 0.196, 0, 0, Math.PI / 2);
  for (const s of sides) {
    p('band', shade, s * 0.183, 0.643, -0.401, 0.212, 0.05, 0.212, 0, 0, Math.PI / 2);
    p('band', 0x71a388, s * 0.332, 0.643, -0.401, 0.13, 0.012, 0.131, 0, 0, Math.PI / 2);
    p('box', shade, s * 0.183, 0.349, -0.449, 0.052, 0.304, 0.067);
    p('box', gold, s * 0.183, 0.588, -0.485, 0.055, 0.043, 0.027);
    for (let j = 1; j <= 4; j++) p('box', 0xffdc86, s * 0.049 * j, 0.417, -0.521, 0.023, 0.012, 0.012);
  }
  p('band', 0x18494b, 0.283, 0.344, -0.345, 0.125, 0.245, 0.125);
  p('band', gold, 0.283, 0.481, -0.345, 0.077, 0.054, 0.077);
}

// One buffer per moving attachment, rebuilt only on appearance changes.
function attach(hero, parent, draw) {
  const positions = [],
    colors = [],
    p = new T.Vector3(),
    tint = new T.Color(),
    joint = new T.Object3D();
  function piece(kind, c, x, y, z, w, h, d, rx = 0, ry = 0, rz = 0) {
    joint.position.set(x, y, z);
    joint.rotation.set(rx, ry, rz);
    joint.scale.set(w, h, d);
    joint.updateMatrix();
    tint.set(c);
    const {
      index,
      attributes: { position },
    } = shapes[kind];
    for (let i = 0; i < (index?.count ?? position.count); i++) {
      p.fromBufferAttribute(position, index ? index.getX(i) : i).applyMatrix4(joint.matrix);
      positions.push(p.x, p.y, p.z);
      colors.push(tint.r, tint.g, tint.b);
    }
  }
  draw(piece);
  if (!positions.length) return;
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  const mesh = new T.Mesh(
    geo,
    new T.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.53, metalness: 0.15 }),
  );
  mesh.castShadow = true;
  parent.add(mesh);
  hero.gearMeshes.push(mesh);
}

export function clearGear(hero) {
  for (const mesh of hero.gearMeshes || []) {
    mesh.removeFromParent();
    mesh.geometry.dispose();
    mesh.material.dispose();
  }
  hero.gearMeshes = [];
}

export function outfit(hero, equipment, type, tools, style) {
  const key = JSON.stringify([equipment, type, tools, style]);
  if (hero.gearKey === key) return;
  clearGear(hero);
  const uniform = Object.hasOwn(professions,type) && professions[type];
  const tier = tools?.workTier || 1;
  const gear = uniform ? {} : Object.fromEntries(Object.entries(equipment).map(([slot, id]) => [slot, ITEMS[id]]));
  const color = (slot) => gear[slot]?.tierColor || 0x87abc9;
  attach(hero, hero.headGroup, (p) => {
    if (!gear.helmet) {
      const chestnut = 0x783e29,
        shadow = 0x512733;
      p('puff', shadow, 0, 0.36, -0.123, 0.721, 0.498, 0.581);
      p('puff', chestnut, 0, 0.476, -0.018, 0.74, 0.386, 0.736);
      // Swept fringe, warm highlights and a tapered lock behind each ear.
      for (const s of sides) {
        p('puff', shadow, s * 0.281, 0.351, 0.063, 0.155, 0.317, 0.332, 0.14, 0, s * 0.12);
        p('puff', chestnut, s * 0.281, 0.454, 0.152, 0.155, 0.277, 0.257, 0.22, 0, -s * 0.17);
      }
      for (let i = -2; i <= 2; i++) {
        p(
          'puff',
          i % 2 ? 0x5a302b : chestnut,
          i * 0.112,
          0.289 + 0.028 * Math.cos(i * 2),
          -0.267,
          0.172,
          0.31,
          0.191,
          -0.25,
          0,
          -0.33,
        );
        p(
          'puff',
          i % 2 ? 0x8d4829 : chestnut,
          i * 0.103,
          0.478 + 0.022 * i,
          0.241,
          0.183,
          0.263,
          0.214,
          -0.24,
          0,
          -0.84,
        );
      }
      if (uniform) return headdress(p,type,tier);
      p('puff', 0xa65b32, -0.064, 0.577, 0.153, 0.335, 0.131, 0.295, 0.21, 0, 0.38);
      p('tip', 0x783e29, -0.108, 0.657, 0.053, 0.104, 0.219, 0.149, -0.44, 0, 0.88);
      return;
    }
    // Match the silhouette of the inspected item on both preview and field rigs.
    const { id, name } = gear.helmet;
    if (id === 'chef_s_hat') return headdress(p, 'cooking', 5);
    if (id === 'miner_s_helmet') return headdress(p, 'mining', 5);
    if (/crown/i.test(name)) {
      const green = id === 'crown_of_madremonte';
      const stone = green ? 0x1fa064 : 0xb659de;
      p('puff', green ? 0x633723 : dark, 0, .45, -.06, .769, .39, .755);
      p('band', gold, 0, .48, 0, .826, .19, .793);
      p('band', stone, 0, .48, 0, .84, .055, .806);
      for (let j=0;j<10;j++) {
        const a=j*Math.PI/5, x=.373*Math.sin(a), z=.37*Math.cos(a);
        p('tip', gold, x, .648, z, .225, j%2 ? .238 : .357, .159, 0, a);
        p('gem', stone, x*1.067, .49, z*1.067, .091, .152, .09, 0, a);
        if (!(j%2)) p('puff', green ? stone : white, x, .815, z, .094, .111, .094);
      }
      return;
    }
    if (id === 'jester_s_hat') {
      p('band', gold, 0, .477, 0, .829, .186, .81);
      for (const s of sides) {
        p('tip', s === 1 ? 0xa52c40 : 0x177676, s*.241, .646, 0, .512, .653, .673, 0, 0, -s*.957);
        p('puff', gold, s*.503, .79, 0, .147, .147, .147);
      }
      return;
    }
    if (id === 'golbin_mask') {
      p('puff', 0x4a823c, 0, .275, 0, .879, .789, .889);
      p('puff', 0x9cb63b, 0, .189, .421, .197, .168, .176);
      for (const s of sides) {
        p('tip', 0x659c51, s*.436, .315, 0, .226, .316, .256, 0, 0, -s*.97);
        p('gem', dark, s*.143, .281, .39, .221, .123, .11, 0, 0, s*.25);
        p('tip', white, s*.131, .075, .354, .079, .146, .107);
      }
      return;
    }
    const c = color('helmet');
    fitting(p, gear.helmet, 0, 0.63, 0.21, 0.138);
    p('band', c, 0, 0.46, 0, 0.76, 0.19, 0.76);
    p('puff', c, 0, 0.55, 0, 0.69, 0.32, 0.69);
    p('band', gold, 0, 0.39, 0, 0.78, 0.05, 0.78);
    p('gem', gold, 0, 0.48, 0.365, 0.13, 0.19, 0.07);
    for (let i = 1; i < 10; i++) {
      const a = (i * Math.PI) / 5;
      p('puff', gold, 0.366 * Math.sin(a), 0.462, 0.366 * Math.cos(a), 0.041, 0.041, 0.041);
    }
    if (/hat|hood/i.test(gear.helmet.name)) p('tip', c, 0, 0.78, -0.04, 0.65, 0.63, 0.64, -0.24);
    else {
      for (const s of sides) p('box', c, s * 0.274, 0.256, 0.067, 0.072, 0.28, 0.38, 0.12);
      p('puff', 0xb62c47, 0, 0.701, -0.064, 0.14, 0.26, 0.54, 0.31);
    }
  });
  attach(hero, hero.torsoGroup, (p) => {
    if (uniform) return smock(p,type,tier);
    if (!gear.cape && !gear.quiver) travelPack(p);
    if (gear.body) {
      const c = color('body');
      fitting(p, gear.body, 0, 0.36, 0.304, 0.116);
      p('box', c, 0, 0.46, 0, 0.738, 0.46, 0.475);
      p('puff', c, 0, 0.531, 0.04, 0.9, 0.51, 0.53);
      for (const s of sides) p('box', gold, s * 0.14, 0.476, 0.299, 0.32, 0.043, 0.047, 0, 0, s * 0.42);
      p('band', c, 0, 0.064, 0, 0.887, 0.125, 0.58);
      for (const s of sides) {
        for (let j = 0; j < 3; j++)
          p('box', c, s * 0.246, 0.309 + j * 0.071, 0.274, 0.129, 0.051, 0.065, 0, s * 0.31, s * 0.22);
        p('gem', gold, s * 0.283, 0.606, 0.229, 0.067, 0.083, 0.061);
      }
    } else {
      p('box', wood, 0.134, 0.492, 0.245, 0.093, 0.497, 0.044, 0, 0, -0.57);
      p('box', gold, 0.116, 0.473, 0.274, 0.097, 0.094, 0.038, 0, 0, -0.57);
      p('box', wood, 0.116, 0.473, 0.296, 0.056, 0.047, 0.014, 0, 0, -0.57);
      p('box', 0xb0683d, 0.237, 0.157, 0.229, 0.182, 0.197, 0.114, 0, 0.36, 0.053);
      p('gem', gold, 0.263, 0.181, 0.289, 0.074, 0.074, 0.021);
    }
    if (gear.amulet) {
      fitting(p, gear.amulet, 0, 0.491, 0.389, 0.057);
      for (const s of sides) p('box', gold, s * 0.1, 0.646, 0.34, 0.03, 0.329, 0.03, 0, 0, -s * 0.67);
      p('gem', color('amulet'), 0, 0.511, 0.35, 0.153, 0.202, 0.085);
    }
    if (gear.cape) {
      fitting(p, gear.cape, 0, 0.41, -0.45, 0.21);
      for (let i = -3; i <= 3; i++)
        p(
          'box',
          Math.abs(i) === 3 ? gold : color('cape'),
          i * 0.104,
          0.235,
          -0.371 + 0.014 * Math.abs(i),
          0.116,
          1.04 - Math.abs(i) * 0.047,
          0.067,
          0.19,
          0,
          i * 0.032,
        );
      for (const s of sides) {
        p('box', gold, s * 0.119, 0.033, -0.454, 0.039, 0.351, 0.019, 0.19, 0, s * 0.776);
        p('gem', gold, s * 0.251, -0.106, -0.465, 0.084, 0.134, 0.024);
      }
    }
    if (gear.quiver) {
      fitting(p, gear.quiver, -0.32, 0.68, -0.601, 0.066, 'y');
      p('band', wood, -0.241, 0.53, -0.49, 0.254, 0.669, 0.254, 0, 0, 0.48);
      for (let i = 0; i < 3; i++)
        p('puff', color('quiver'), -0.47 + i * 0.058, 0.932, -0.49, 0.077, 0.32, 0.09, 0, 0, 0.59 - i * 0.15);
    }
  });
  for (const s of sides) {
    attach(hero, s < 0 ? hero.leftLeg : hero.rightLeg, (p) => {
      if (gear.legs) {
        fitting(p, gear.legs, 0, -0.21, 0.178, 0.084);
        p('box', color('legs'), 0, -0.18, 0, 0.312, 0.39, 0.334);
      }
    });
    attach(hero, s < 0 ? hero.leftKnee : hero.rightKnee, (p) => {
      if (gear.legs) {
        p('puff', color('legs'), 0, 0.028, 0.138, 0.34, 0.26, 0.18);
      }
      if (gear.boots) {
        fitting(p, gear.boots, 0, -0.13, 0.265, 0.092);
        p('box', color('boots'), 0, -0.202, 0.054, 0.344, 0.321, 0.427);
        p('box', gold, 0, -0.069, 0.045, 0.352, 0.065, 0.435);
        p('box', dark, 0, -0.336, 0.054, 0.35, 0.064, 0.44);
      }
    });
    attach(hero, s < 0 ? hero.leftArmPivot : hero.rightArmPivot, (p) => {
      if (uniform) {
        p('band',uniform[1],0,-.11,0,.328,.346,.312);
        p('band',uniform[2],0,-.227,0,.346,.074,.32);
        if (tier >= 3) p('band',gold,0,-.176,0,.342,.028,.319);
      }
      if (gear.body) p('puff', color('body'), 0, 0.021, 0, 0.47, 0.438, 0.488);
    });
    attach(hero, s < 0 ? hero.leftElbow : hero.rightElbow, (p) => {
      if (uniform) {
        p('band',uniform[1],0,-.071,0,.285,.226,.277);
        p('band',uniform[2],0,-.169,0,.291,.044,.286);
      }
      if (gear.gloves) {
        fitting(p, gear.gloves, s * 0.18, -0.116, 0, 0.092, 'z');
        p('band', color('gloves'), 0, -0.125, 0, 0.37, 0.18, 0.38);
      }
    });
    attach(hero, s < 0 ? hero.leftWrist : hero.rightWrist, (p) => {
      if (s > 0) fitting(p, gear.ring, 0.205, 0, 0.036, 0.041, 'z');
      // Keep sleeve cuffs on the forearm. A turning wrist carries only the glove.
      if ((type === 'mining' || type === 'woodcutting') && !gear.gloves) {
        p('puff', 0x86472c, 0, 0, 0, .336,.31,.31);
        for (let i=-1;i<=1;i++)
          p('puff', 0xbf783e, -.027*s, .082, .084*i, .259,.181,.092);
        p('puff',0xd29149,-.107*s,.047,.107,.129,.16,.132);
      }
      if (gear.gloves) {
        p('puff', color('gloves'), 0, 0, 0, 0.348, 0.318, 0.354);
      }
      if (s > 0 && gear.ring) p('gem', color('ring'), 0.16, 0, 0.036, 0.11, 0.114, 0.102);
    });
  }
  if (gear.shield && ['idle', 'combat'].includes(type))
    attach(hero, hero.shieldGroup, (p) => {
      fitting(p, gear.shield, -0.255, 0, 0, 0.137, 'y');
      for (const [x, r, c] of [
        [-0.06, 0.81, gold],
        [-0.1, 0.71, color('shield')],
        [-0.143, 0.31, dark],
      ]) {
        p('band', c, x, 0, 0, r, 0.063, r, 0, 0, Math.PI / 2);
      }
      p('gem', gold, -0.19, 0, 0, 0.165, 0.39, 0.251);
      for (let j = 0; j < 8; j++)
        p(
          'puff',
          gold,
          -0.137,
          0.31 * Math.sin((j * Math.PI) / 4),
          0.31 * Math.cos((j * Math.PI) / 4),
          0.046,
          0.061,
          0.061,
        );
    });
  attach(hero, hero.handItemGroup, (p) =>
    held(p, type, tools, style, ['idle', 'combat'].includes(type) ? gear.weapon : null),
  );
  hero.gearKey = key;
}

function held(p, type, tools, style, item) {
  const name = item?.name || '',
    c = item?.tierColor || 0x9eb7dc;
  const axis = Math.PI / 2;
  if (item && ['idle', 'combat'].includes(type)) {
    const bow = /bow/i.test(name);
    fitting(
      p,
      item,
      0,
      bow ? 0.27 : 0.048,
      bow ? (/crossbow/i.test(name) ? 0.42 : -0.045) : 0.168,
      0.093,
      bow ? 'y' : 'x',
    );
  }
  const shaft = (tint, z, r, len) => p('band', tint, 0, 0, z, r, len, r, axis);
  function grip(len) {
    shaft(wood, (len - 0.25) / 2, 0.087, len + 0.25);
    shaft(gold, -0.24, 0.111, 0.06);
    shaft(gold, 0.128, 0.11, 0.05);
  }
  if (type === 'cooking') {
    grip(0.42);
    p('puff', wood, 0, 0, 0.52, 0.23, 0.075, 0.31);
    p('puff', 0xe49341, 0, 0.04, 0.52, 0.18, 0.05, 0.23);
  } else if (type === 'astrology') {
    for (let i = 0; i < 3; i++) {
      const r = 0.14 + i * 0.045;
      shaft(0x36477b, i * 0.22, r, 0.22);
      shaft(gold, i * 0.22 + 0.1, r + 0.03, 0.044);
    }
    shaft(0x87eeff, 0.57, 0.19, 0.025);
  } else if (type === 'firemaking') {
    shaft(wood, 0.12, 0.13, 0.55);
    shaft(0xff9837, 0.4, 0.12, 0.05);
  } else if (type === 'farming') {
    grip(0.34);
    p('tip', c, 0, 0, 0.47, 0.25, 0.32, 0.08, axis);
  } else if (type === 'fishing') {
    grip(0.33);
    // Separate cane sections allow Handwork to load the blank progressively.
    for(let i=0;i<10;i++){
      const u=(i+.5)/10, r=.071-.047*u;
      p('band',tools?.rod || wood,0,.58*u,.31+1.38*u,r,.16,r,1.173);
      if(i%3===0)p('band',gold,0,.58*u,.31+1.38*u,r+.012,.027,r+.012,1.173);
    }
    p('gem', gold, 0, .58, 1.69, .039, .039, .026);
    p('band', wood, 0,-.086,.22,.159,.18,.159,0,0,axis);
    p('band', gold,-.122,-.086,.22,.058,.131,.058,0,0,axis);
    p('band', gold, 0, -0.082, 0.22, 0.174, 0.088, 0.174, 0, 0, axis);
  } else if (type === 'fletching') {
    grip(0.23);
    shaft(gold, 0.23, 0.13, 0.05);
    p('box', 0xe1f2f5, 0, 0, 0.39, 0.09, 0.045, 0.32);
    p('tip', white, 0, 0, 0.59, 0.086, 0.13, 0.053, axis);
  } else if (type === 'mining') {
    // The shaft runs through the two palms along +Z, with the steel in
    // the vertical swing plane. The lower point meets the seam at impact.
    const metal = tools?.pickaxe || c;
    grip(0.942);
    for (let j = 0; j < 8; j++) shaft(j % 2 ? 0x64392e : 0x8e5032, -0.17 + 0.069 * j, 0.104, 0.066);
    shaft(gold, 0.382, 0.113, 0.047);
    shaft(dark, 0.81, 0.141, 0.125);
    shaft(gold, 0.856, 0.156, 0.043);
    p('box', metal, 0, 0, 0.92, 0.173, 0.279, 0.158);
    for (const s of sides) {
      p('box', metal, 0, s * 0.203, 0.906, 0.135, 0.201, 0.136, -s * 0.16);
      p('tip', metal, 0, s * 0.384, 0.831, 0.14, 0.245, 0.121, -s * 0.51, 0, s < 0 ? Math.PI : 0);
      p('gem', gold, s * 0.092, 0, 0.923, 0.05, 0.107, 0.094);
    }
    shaft(gold, 1.01, 0.117, 0.035);
  } else if (type === 'crafting' || type === 'smithing' || type === 'township') {
    grip(0.61);
    p('box', dark, 0, 0, 0.542, 0.231, 0.422, 0.25);
    for (const s of sides) p('box', c, 0, s * 0.207, 0.542, 0.247, 0.068, 0.266);
    shaft(gold, 0.671, 0.12, 0.052);
  } else if (type === 'herblore') {
    p('puff', 0x36e4ae, 0, 0, 0.19, 0.342, 0.388, 0.342);
    p('band', gold, 0, 0.186, 0.19, 0.188, 0.08, 0.188);
    p('band', wood, 0, 0.246, 0.19, 0.127, 0.06, 0.127);
  } else if (
    ['runecrafting', 'summoning'].includes(type) ||
    (type === 'combat' && style === 'magic') ||
    (type !== 'woodcutting' && /wand|staff/i.test(name) && type !== 'fletching')
  ) {
    const z = /wand/i.test(name) ? 0.61 : 0.994;
    grip(z);
    shaft(gold, z, 0.15, 0.109);
    for (const s of sides) p('tip', gold, s * 0.097, 0, z + 0.11, 0.101, 0.323, 0.116, axis, 0, -s * 0.46);
    p(
      'gem',
      /fire/i.test(name) ? 0xff5724 : /water/i.test(name) ? 0x47ddee : 0xa774ff,
      0,
      0,
      z + 0.218,
      0.231,
      0.236,
      0.373,
    );
  } else if ((type === 'combat' && style === 'ranged') || (type !== 'woodcutting' && /bow/i.test(name))) {
    const cross = /crossbow/i.test(name);
    if (cross) grip(0.62);
    const z = cross ? 0.494 : 0.053;
    for (const s of sides) {
      p('band', wood, 0, s * 0.144, z - 0.032, 0.093, 0.31, 0.096, -s * 0.288);
      p('band', c, 0, s * 0.421, z - 0.163, 0.069, 0.325, 0.077, -s * 0.608);
      p('puff', gold, 0, s * 0.55, z - 0.251, 0.094, 0.086, 0.085);
    }
    p('band', white, 0, 0, z - 0.25, 0.012, 1.102, 0.012);
  } else if (type === 'woodcutting') {
    // The cutting edge is below the two grips, on the leading side of the arc.
    const steel = tools?.axe || c;
    grip(.796);
    for(let j=0;j<8;j++) shaft(j%2?0x553127:0x875036,-.17+.066*j,.106,.064);
    shaft(gold,.356,.115,.046);
    p('box',dark,0,.026,.719,.166,.206,.203);
    for(const s of sides)p('gem',gold,.086*s,.028,.719,.042,.074,.073);
    for(let i=-2;i<=2;i++){
      const edge=-.273+.011*i*i;
      p('box',steel,0,-.147,.72+i*.060,.118,.214,.088,-i*.19);
      p('box',white,0,edge,.72+i*.084,.055,.063,.09,.244*i);
    }
    shaft(gold,.829,.122,.045);
  } else if (/axe/i.test(name)) {
    grip(0.77);
    p('box', dark, 0, 0, 0.688, 0.155, 0.202, 0.216);
    p('band', c, 0, 0.176, 0.688, 0.082, 0.245, 0.381);
    p('box', white, 0, 0.29, 0.688, 0.064, 0.048, 0.383);
    shaft(gold, 0.812, 0.123, 0.058);
  } else if (item) {
    grip(0.179);
    const len = /dagger/i.test(name) ? 0.431 : /2h/i.test(name) ? 1.015 : 0.792;
    p('box', gold, 0, 0, 0.176, 0.372, 0.084, 0.067);
    p('gem', c, 0, 0, 0.172, 0.133, 0.154, 0.132);
    p('box', c, 0, 0, 0.197 + len * 0.389, 0.149, 0.067, len * 0.78);
    p(
      'tip',
      c,
      /scimitar/i.test(name) ? 0.04 : 0,
      0,
      0.197 + len * 0.887,
      0.165,
      len * 0.274,
      0.075,
      axis,
      0,
      /scimitar/i.test(name) ? -0.41 : 0,
    );
    p('box', white, 0, 0.034, 0.205 + len * 0.361, 0.025, 0.013, len * 0.719);
  }
}
