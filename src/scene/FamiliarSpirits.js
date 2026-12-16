import { Group } from 'three';
import { detail } from './Art.js';

const { sin, cos, PI } = Math;
const cream = 0xffeecf,
  ink = 0x291e37,
  gold = 0xffbd43,
  oak = 0x703c31,
  red = 0xd92d3c;
const sides = [-1, 1];
// Colour, contrasting belly and a distinguishing feature.
const signs = {
  ent: [0x915135, 0xffd377, 0x7ed453],
  mole: [0x544557, 0xc39097, 0xf89ab3],
  octopus: [0xdd59ac, 0xffbef3, 0x8752bd],
  pig: [0xff91a7, 0xffd2d3, 0xda597a],
  crow: [0x292241, 0x564891, 0x6d90d2],
  leprechaun: [0x258352, 0xfbac72, 0xfc7a23],
  monkey: [0x9c522b, 0xffcc91, 0xb46938],
  salamander: [0x197e8c, 0x58dfbd, 0xffac42],
  bear: [0x975234, 0xd3a364, 0x613231],
  devil: [red, 0xff8041, 0x833980],
  eagle: [0x71443b, cream, 0x9d6746],
  owl: [0xbd7444, 0xffdfad, 0x895444],
  beaver: [0xbc693d, 0xffc290, 0x784234],
  fox: [0xf06b2e, cream, 0x982e1d],
};
const birds = ['owl', 'eagle', 'crow'];
// Five columns of points (a..e, f..j, ... u..y). Follow the silhouette
// of a branch, digging claw, tentacles, snout, wings, hat, spiral tail, etc.
const signsToTrace = {
  ent: 'wmkgamlmecmhc',
  mole: 'pqfglgchrdiots',
  octopus: 'upgciotysnwrmlv',
  pig: 'kgagiedjotlqnsk',
  crow: 'mgakojemywnm',
  leprechaun: 'uflgbiendtosqpu',
  monkey: 'mnhgkpsyjdbfr',
  salamander: 'ulghdjnrqwyt',
  bear: 'qkgafmhdiotyswq',
  devil: 'afmhjeowkag',
  eagle: 'kagmhieonwmk',
  owl: 'agimejotwpkaghni',
  beaver: 'ckwoysqhic',
  fox: 'agiejowkfahc',
};
function face(a, id, fur, light, trim) {
  const bird = birds.includes(id),
    humanoid = id === 'leprechaun',
    mole = id === 'mole',
    fox = id === 'fox',
    ent = id === 'ent';
  const orb = (c, x, y, z, w, h = w, d = w) => a('stone', c, x, y, z, w, h, d);
  const base = humanoid || id === 'eagle' ? light : fur;
  orb(base, 0, 0, 0, 0.83, ent ? 0.87 : 0.727, 0.753);
  for (const s of sides) {
    if (fox || id === 'pig' || id === 'devil' || id === 'owl') {
      const horns = id === 'devil';
      a(
        'cone',
        horns ? ink : fur,
        s * 0.266,
        0.343,
        0,
        0.273,
        horns || fox ? 0.448 : 0.289,
        0.225,
        -s * 0.383,
      );
      if (!horns) a('gem', light, s * 0.266, 0.363, 0.099, 0.147, 0.238, 0.099, -s * 0.383);
    }
    if (['beaver', 'bear', 'monkey'].includes(id)) {
      const width = id === 'monkey' ? 0.349 : 0.249;
      orb(fur, 0.335 * s, 0.207, 0, width, width, 0.153);
      orb(light, 0.335 * s, 0.207, 0.066, width * 0.59, width * 0.59, 0.088);
    }
    if (['monkey', 'owl', 'fox', 'beaver'].includes(id))
      orb(light, 0.182 * s, 0.051, 0.286, 0.366, 0.347, 0.144);
    const eye = id === 'owl' ? 0.199 : mole ? 0.077 : 0.137;
    if (id === 'owl') orb(gold, s * 0.171, 0.073, 0.354, 0.259, 0.259, 0.095);
    orb(ent ? gold : ink, s * 0.171, 0.073, 0.395, eye, eye * 1.17, eye * 0.48);
    orb(cream, s * 0.171 + 0.019, 0.099, 0.395 + eye * 0.24, eye * 0.31);
    if (id === 'octopus' || id === 'pig') orb(0xff627e, s * 0.264, -0.051, 0.271, 0.115, 0.054, 0.08);
    if (ent) {
      a('drum', oak, 0.177 * s, 0.191, 0.341, 0.072, 0.257, 0.063, -1.37 * s);
      a('drum', oak, 0.311 * s, 0.381, 0, 0.107, 0.571, 0.124, -0.482 * s);
      for (let j = 0; j < 2; j++)
        orb(j ? trim : 0x26984c, (0.429 - j * 0.231) * s, 0.582, 0.037, 0.466, 0.414, 0.433);
      a('gem', trim, 0.104 * s, -0.301, 0.224, 0.217, 0.439, 0.162, -s * 0.277);
    }
  }
  if (id === 'eagle') {
    for (const s of sides) {
      a('gem', cream, s * 0.176, 0.209, 0.367, 0.096, 0.39, 0.106, -1.185 * s);
      a('gem', cream, s * 0.281, -0.222, 0.146, 0.185, 0.403, 0.129, s * 0.288);
    }
    a('cone', gold, 0, -0.102, 0.522, 0.121, 0.182, 0.127, PI);
  }
  if (bird) {
    a(
      'cone',
      id === 'crow' ? ink : gold,
      0,
      -0.034,
      0.438,
      0.181,
      id === 'owl' ? 0.178 : 0.296,
      0.198,
      0,
      0,
      1.8,
    );
    for (let i = -1; i <= 1; i++)
      a('gem', base, i * 0.092, 0.296, -0.163, 0.133, 0.382, 0.15, i * 0.353, 0, -0.67);
  } else if (id === 'pig') {
    orb(trim, 0, -0.082, 0.389, 0.337, 0.209, 0.168);
    for (const s of sides) orb(0x752950, 0.067 * s, -0.08, 0.464, 0.041, 0.072, 0.035);
  } else if (humanoid) {
    orb(trim, 0, -0.197, 0.216, 0.689, 0.457, 0.361);
    orb(light, 0, -0.052, 0.409, 0.151, 0.117, 0.113);
    a('drum', fur, 0, 0.284, 0, 1.08, 0.077, 1.064);
    a('drum', fur, 0, 0.493, 0, 0.682, 0.439, 0.704);
    a('drum', ink, 0, 0.388, 0, 0.711, 0.12, 0.715);
    a('box', gold, 0, 0.388, 0.363, 0.163, 0.136, 0.049);
  } else if (id === 'salamander') {
    orb(light, 0, -0.132, 0.27, 0.591, 0.222, 0.404);
    for (const s of sides)
      for (let j = 0; j < 3; j++)
        a('gem', trim, s * 0.428, 0.18 - j * 0.156, 0, 0.166, 0.391, 0.142, -s * (0.772 + j * 0.714));
  } else if (id === 'octopus') {
    a('drum', trim, 0, -0.075, 0.365, 0.182, 0.13, 0.183, 0, 0, PI * 0.5);
    orb(ink, 0, -0.075, 0.438, 0.116, 0.116, 0.044);
  } else if (!ent) {
    orb(light, 0, -0.095, 0.311, 0.423, 0.273, 0.241);
    orb(mole ? trim : ink, 0, -0.06, 0.451, mole ? 0.209 : 0.132, 0.122, 0.102);
    if (id === 'beaver') for (const s of sides) a('box', cream, s * 0.043, -0.216, 0.431, 0.08, 0.163, 0.047);
  }
}

export function familiar(id) {
  const [fur, light, trim] = signs[id];
  const bird = birds.includes(id),
    wings = bird || id === 'devil',
    octo = id === 'octopus',
    ent = id === 'ent';
  const root = new Group();
  root.name = 'Spirit · ' + id;
  const body = detail(root, (a) => {
    a(ent ? 'drum' : 'stone', fur, 0, 0, 0, 0.711, 0.759, 0.613);
    a('stone', light, 0, -0.041, 0.159, 0.551, 0.605, 0.347);
    if (id === 'leprechaun') {
      a('drum', ink, 0, -0.09, 0, 0.748, 0.098, 0.617);
      a('box', gold, 0, -0.083, 0.351, 0.169, 0.122, 0.054);
    }
    if (ent)
      for (let i = -2; i <= 2; i++)
        a('gem', i % 2 ? oak : trim, i * 0.139, -0.078, 0.222, 0.147, 0.794, 0.188, i * 0.111);
    if (bird)
      for (let i = -1; i <= 1; i++) a('gem', trim, i * 0.139, -0.069, 0.334, 0.138, 0.215, 0.046, i * 0.288);
    if (!octo)
      for (const s of sides) {
        a('stone', bird ? gold : ent ? oak : fur, 0.191 * s, -0.342, 0.044, 0.224, 0.205, 0.286);
        if (bird || ent || id === 'mole')
          for (let j = -1; j <= 1; j++)
            a(
              'gem',
              bird ? gold : ent ? oak : cream,
              0.191 * s + j * 0.061,
              -0.379,
              0.185,
              0.065,
              0.124,
              0.24,
              0.08 * j,
              0.21 * j,
            );
      }
  });
  const head = detail(body, (a) => face(a, id, fur, light, trim));
  head.position.set(0, octo ? 0.188 : 0.358, 0.107);
  const arms = [];
  for (let i = 0; i < (octo ? 8 : 2); i++) {
    const s = sides[i % 2];
    const limb = detail(body, (a) => {
      if (octo) {
        for (let j = 0; j < 5; j++) {
          const y = -sin(j * 0.82) * 0.15;
          a('stone', j === 4 ? trim : fur, 0, y, j * 0.126, 0.219 - j * 0.019, 0.221 - j * 0.015, 0.228);
          a('stone', light, 0, y - 0.067, j * 0.126, 0.116, 0.096, 0.119);
        }
      } else if (wings) {
        for (let j = 0; j < 5; j++) {
          const w = 0.219 - 0.019 * j;
          a(
            'gem',
            j % 2 ? trim : fur,
            s * (0.306 - 0.022 * j),
            -0.083 * j,
            0.076,
            0.955 - 0.091 * j,
            w,
            0.315,
            s * (0.26 - 0.109 * j),
          );
        }
        a('stone', fur, s * 0.183, 0.006, 0.05, 0.557, 0.284, 0.304);
      } else {
        a('drum', fur, 0, -0.147, 0.047, 0.181, 0.315, 0.206, 0, 0, -0.312);
        a('stone', id === 'mole' ? light : fur, 0, -0.291, 0.123, 0.211, 0.199, 0.21);
        if (id === 'mole')
          for (let j = -1; j <= 1; j++)
            a('gem', cream, j * 0.057, -0.344, 0.204, 0.076, 0.216, 0.096, 0, 0, -0.49);
        if (ent) a('gem', trim, s * 0.091, -0.265, 0.113, 0.227, 0.41, 0.215, -s * 0.395);
        if (id === 'leprechaun' && i === 1)
          a('drum', gold, 0, -0.325, 0.233, 0.18, 0.082, 0.18, 0, 0, PI * 0.5);
      }
    });
    if (octo) {
      limb.rotation.y = (i * PI) / 4;
      limb.position.set(0.139 * sin(limb.rotation.y), -0.267, 0.139 * cos(limb.rotation.y));
    } else limb.position.set(s * 0.303, 0.152, 0);
    arms.push(limb);
  }
  const tail = detail(body, (a) => {
    if (id === 'fox' || id === 'salamander') {
      a('stone', fur, 0, 0.012, -0.292, 0.411, 0.422, 0.77, 0, 0, 0.174);
      a('cone', id === 'fox' ? cream : trim, 0, 0.135, -0.637, 0.321, 0.45, 0.346, 0, 0, -1.36);
    } else if (id === 'beaver') a('stone', trim, 0, -0.046, -0.262, 0.454, 0.149, 0.762);
    else if (id === 'monkey' || id === 'pig' || id === 'devil') {
      const u = id === 'pig' ? 0.087 : 0.23;
      for (let j = 0; j < 9; j++)
        a(
          'stone',
          fur,
          0,
          u * (1 - cos(0.528 * j)),
          u * (-0.724 - sin(0.528 * j)),
          u * 0.58,
          u * 0.58,
          u * 0.58,
        );
      if (id === 'devil') a('gem', ink, 0, 0.247, 0.075, 0.172, 0.329, 0.152);
    } else a('stone', light, 0, 0, -0.095, 0.17, 0.164, 0.239);
  });
  tail.position.set(0.096, -0.14, -0.184);
  const emissive = ent ? 0x63972c : fur;
  root.traverse((m) => {
    if (m.isMesh) {
      m.material.emissive.setHex(emissive);
      m.material.emissiveIntensity = 0.134;
    }
  });
  function animate(t, p, rise, gather) {
    const u = Math.min(1, Math.max(0, (p - 0.294) / 0.39));
    const arc = sin(PI * u),
      wave = sin(2 * PI * u);
    const scale = 1.44 * rise * (1 - gather);
    root.visible = scale > 0.01;
    root.position.set(0, 0.42 + 1.093 * rise + 0.091 * sin(t * 8), 0);
    root.rotation.set(0, -0.349 + 0.217 * sin(t * 4.6), 0);
    root.scale.setScalar(scale);
    body.rotation.z = 0.084 * sin(t * 4);
    head.rotation.set(-0.195 + 0.157 * sin(t * 4.21), 0.236 * sin(t * 3.62), 0.162 * sin(t * 3.1));
    tail.rotation.y = -0.861 + 0.433 * sin(t * 8.6);
    tail.rotation.x = 0.34 + 0.247 * cos(t * 6);
    arms.forEach((limb, i) => {
      if (octo) limb.rotation.x = 0.48 * sin(i + t * 6.14);
      else if (wings) limb.rotation.z = sides[i] * (0.344 + 0.642 * sin(t * (id === 'owl' ? 7 : 11)));
      else {
        limb.rotation.z = sides[i] * (0.41 + 0.23 * sin(t * 6.66 + i) + 0.61 * sin(PI * p));
        limb.rotation.x = -0.623 - 0.512 * cos(t * 6 + i * 3);
      }
    });
    // The traveller settles at the seal centre before folding into a tablet.
    switch (id) {
      case 'ent':
        root.scale.y *= 0.59 + 0.41 * u;
        root.position.y += 0.24 * arc;
        arms.forEach((m, i) => (m.rotation.z += sides[i] * arc * 0.85));
        break;
      case 'mole':
        root.position.y -= 0.44 * wave;
        head.rotation.x += 0.55 * wave;
        arms.forEach((m, i) => (m.rotation.x += sides[i] * sin(PI * u * 6) * 0.81));
        break;
      case 'octopus':
        root.position.x = 0.49 * wave;
        root.rotation.y += PI * 2 * u;
        root.position.z = -0.41 * arc;
        break;
      case 'pig':
        root.position.y += 0.43 * absBounce(u);
        root.scale.y *= 1 - 0.24 * arc * cos(PI * u * 4);
        root.rotation.z = -0.35 * wave;
        break;
      case 'crow':
        root.position.set(0.72 * wave, root.position.y + 0.44 * arc, -0.52 * arc);
        root.rotation.z = 0.6 * wave;
        break;
      case 'leprechaun':
        root.position.x = -0.63 * arc;
        root.position.y += 0.37 * absBounce(u);
        root.rotation.y -= PI * 2 * u;
        arms[1].rotation.x -= arc;
        break;
      case 'monkey':
        root.rotation.x = -PI * 2 * u;
        root.position.y += 0.63 * arc;
        tail.rotation.x += wave;
        break;
      case 'salamander':
        root.position.z = 0.41 * wave;
        root.position.x = 0.43 * sin(PI * 4 * u);
        root.rotation.y += 0.6 * wave;
        tail.rotation.y += sin(PI * 6 * u);
        break;
      case 'bear':
        root.position.y += 0.64 * arc - 0.26 * wave;
        root.rotation.x = -0.36 * wave;
        arms.forEach((m) => (m.rotation.x -= arc));
        break;
      case 'devil':
        root.position.set(0.41 * arc, root.position.y + 0.43 * sin(PI * 3 * u), -0.41 * wave);
        root.rotation.z = -0.41 * arc;
        break;
      case 'eagle':
        root.position.set(-1.1 * arc, root.position.y + 0.6 * wave, 0.42 * arc);
        root.rotation.z = -0.54 * arc;
        root.rotation.x = 0.45 * wave;
        break;
      case 'owl':
        root.position.set(0.41 * arc, root.position.y + 0.57 * arc, -0.42 * arc);
        head.rotation.y += 1.14 * wave;
        break;
      case 'beaver':
        root.position.x = -0.65 * wave;
        root.rotation.x = 0.53 * wave;
        tail.rotation.x += sin(PI * u * 4);
        break;
      case 'fox':
        root.position.set(0.81 * arc, root.position.y + 0.63 * arc, 0.26 * wave);
        root.rotation.z = -0.39 * wave;
        tail.rotation.y += 0.91 * arc;
        break;
    }
  }
  return { root, animate, mark: signsToTrace[id], color: trim };
}

function absBounce(u) {
  return Math.abs(sin(PI * u * 2));
}
