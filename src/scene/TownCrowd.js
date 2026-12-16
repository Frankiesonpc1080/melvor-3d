import * as T from 'three';
import { detail } from './Art.js';

const { sin, cos, PI, abs, min, max } = Math;
const turn = PI * 2,
  smooth = T.MathUtils.smoothstep;
const ink = 0x30283d,
  umber = 0x73412e,
  milk = 0xffefd2,
  gold = 0xf5b746;
const coats = [0x286068, 0xa54442, 0x6861a1, 0xca792f, 0x267858, 0xad3c67, 0x385a88, 0x8b5437];
const skins = [0xf4ba85, 0xb26b46, 0x95503b, 0xffcd98];
const hair = [0x633023, 0x2c2234, 0xc45a28, 0xf0ca81, 0xcfc3b9];
const both = [-1, 1];
const nearLimit = 128,
  farLimit = 420;

// One dynamic buffer per moving part, shared by every resident in view.
function costumes(root) {
  const batches = [];
  function batch(name, draw, capacity = nearLimit) {
    const { geometry, material } = detail(new T.Group(), draw);
    const mesh = new T.InstancedMesh(geometry, material, capacity);
    mesh.name = 'Town ' + name;
    mesh.count = 0;
    mesh.frustumCulled = false;
    mesh.raycast = () => {};
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    root.add(mesh);
    batches.push(mesh);
    return mesh;
  }
  const coat = batch('coats', (a) => {
    a('tunic', 0xfff7ef, 0, 0.215, 0, 0.458, 0.531, 0.364);
    a('drum', 0xd8d0ee, 0, -0.027, 0, 0.499, 0.079, 0.417);
  });
  const vest = batch('collars', (a) => {
    a('drum', umber, 0, 0.098, 0, 0.479, 0.069, 0.405);
    a('box', gold, 0, 0.099, 0.211, 0.105, 0.075, 0.043);
    a('drum', milk, 0, 0.433, 0, 0.484, 0.078, 0.449);
    a('gem', gold, 0, 0.404, 0.233, 0.133, 0.151, 0.048);
    a('box', 0xa36538, 0.091, 0.241, 0.195, 0.062, 0.342, 0.045, 0.451);
    a('box', umber, 0.042, 0.243, -0.221, 0.376, 0.299, 0.135);
    a('box', 0xad7139, 0.042, 0.311, -0.294, 0.37, 0.121, 0.037);
    a('gem', gold, 0.041, 0.265, -0.315, 0.078, 0.083, 0.033);
  });
  const head = batch('faces', (a) => {
    a('face', 0xffffff, 0, 0.163, 0, 0.424, 0.429, 0.407);
    for (const s of both) a('stone', 0xddcecb, s * 0.2, 0.148, 0, 0.084, 0.114, 0.103);
  });
  const eyes = batch('eyes', (a) => {
    for (const s of both) {
      a('stone', ink, s * 0.085, 0.192, 0.196, 0.062, 0.073, 0.052);
      a('box', milk, s * 0.085 + 0.009, 0.209, 0.222, 0.018, 0.019, 0.012);
    }
    a('box', umber, 0, 0.103, 0.195, 0.075, 0.018, 0.021);
  });
  const locks = batch('hair', (a) => {
    a('stone', 0xffffff, 0, 0.239, -0.074, 0.466, 0.397, 0.42);
    for (const s of both) a('stone', 0xffffff, s * 0.153, 0.281, 0.116, 0.163, 0.172, 0.144, -s * 0.32);
    a('stone', 0xeee3db, -0.043, 0.317, 0.143, 0.252, 0.117, 0.158, 0.28);
  });
  const hats = [
    batch('knit caps', (a) => {
      a('stone', 0xffffff, 0, 0.376, 0, 0.536, 0.339, 0.524);
      a('drum', 0xffebdf, 0, 0.303, 0, 0.518, 0.092, 0.497);
      a('stone', 0xfffce8, 0.075, 0.546, -0.031, 0.137, 0.137, 0.137);
    }),
    batch('straw hats', (a) => {
      a('drum', 0xe2a450, 0, 0.313, 0, 0.725, 0.047, 0.712);
      a('cone', 0xeebe6b, 0, 0.457, 0, 0.489, 0.296, 0.478);
      a('drum', 0xb34445, 0, 0.366, 0, 0.468, 0.041, 0.464);
    }),
    batch('braids', (a) => {
      for (let j = 0; j < 3; j++)
        a('stone', 0xffffff, j % 2 ? 0.046 : -0.022, 0.258 - 0.091 * j, -0.242, 0.164, 0.176, 0.153);
      a('gem', 0xffdbca, 0, 0.008, -0.256, 0.113, 0.161, 0.109);
    }),
    batch('berets', (a) => {
      a('stone', 0xffffff, 0.043, 0.351, -0.047, 0.606, 0.232, 0.551, 0.146);
      a('drum', 0xc1b3ad, 0, 0.303, 0, 0.489, 0.069, 0.484);
    }),
  ];
  const leg = batch(
    'legs',
    (a) => {
      a('drum', ink, 0, -0.116, 0, 0.157, 0.262, 0.171);
    },
    nearLimit * 2,
  );
  const boots = batch(
    'boots',
    (a) => {
      a('drum', umber, 0, -0.063, 0, 0.161, 0.201, 0.184);
      a('drum', 0xa06239, 0, -0.033, 0, 0.179, 0.061, 0.193);
      a('box', 0x422738, 0, -0.171, 0.033, 0.186, 0.126, 0.251);
    },
    nearLimit * 2,
  );
  const arm = batch(
    'sleeves',
    (a) => {
      a('stone', 0xffffff, 0, -0.058, 0, 0.189, 0.204, 0.202);
      a('drum', 0xfff1ec, 0, -0.174, 0, 0.146, 0.206, 0.157);
    },
    nearLimit * 2,
  );
  const hands = batch(
    'mittens',
    (a) => {
      a('drum', milk, 0, -0.268, 0, 0.153, 0.066, 0.157);
      a('stone', umber, 0, -0.338, 0.017, 0.153, 0.157, 0.149);
    },
    nearLimit * 2,
  );
  const umbrella = batch('rain umbrellas', (a) => {
    a('drum',umber,0,.355,0,.029,.821,.029);
    a('cone',0xffffff,-.11,.939,-.21,1.223,.382,1.199);
    a('drum',milk,-.11,.764,-.21,1.28,.054,1.25);
    a('gem',gold,-.11,1.149,-.21,.098,.132,.098);
    for(let i=0;i<8;i++)a('gem',milk,-.11+.598*sin(i*PI/4),.714,-.21+.596*cos(i*PI/4),.073,.112,.073);
  });
  const basket = batch('market baskets', (a) => {
    a('drum', 0xbe723c, 0, -0.195, 0, 0.299, 0.202, 0.304);
    a('drum', gold, 0, -0.103, 0, 0.328, 0.043, 0.327);
    for (const s of both) a('box', umber, s * 0.112, -0.054, 0, 0.024, 0.161, 0.024, s * 0.448);
    for (let j = -1; j <= 1; j++)
      a('stone', [0x9ac351, 0xfab63f, 0xed5656][j + 1], 0.083 * j, -0.064, 0.062, 0.112, 0.114, 0.116);
  });
  const parcel = batch('parcels', (a) => {
    a('box', 0xd19154, 0, -0.123, 0, 0.243, 0.257, 0.242);
    a('box', milk, 0, -0.121, 0, 0.044, 0.264, 0.25);
    a('box', milk, 0, -0.121, 0, 0.251, 0.053, 0.25);
  });
  const lantern = batch('lanterns', (a) => {
    a('box', ink, 0, -0.081, 0, 0.052, 0.178, 0.052);
    a('drum', gold, 0, -0.177, 0, 0.174, 0.194, 0.174);
    for (const y of [-0.069, -0.271]) a('drum', umber, 0, y, 0, 0.187, 0.053, 0.187);
  });
  lantern.material.emissive.setHex(0xfe8225);
  lantern.material.emissiveIntensity = 0.64;
  const hood = batch('rain capes', (a) => {
    a('stone', 0xffffff, 0, 0.213, -0.117, 0.581, 0.583, 0.464);
    a('stone', 0xffffff, 0, 0.378, 0.032, 0.567, 0.229, 0.501);
    a('cone', 0xede0d8, 0, 0.007, 0, 0.667, 0.342, 0.619);
  });
  const scarf = batch('winter scarves', (a) => {
    a('drum', 0xb82c51, 0, 0.449, 0, 0.527, 0.124, 0.478);
    a('box', 0xd84851, -0.109, 0.316, 0.196, 0.107, 0.228, 0.076, -0.17);
    a('box', milk, -0.124, 0.219, 0.196, 0.112, 0.039, 0.078, -0.17);
  });
  const distant = batch(
    'distant coats',
    (a) => {
      a('box', 0xffffff, 0, 0.679, 0, 0.482, 0.541, 0.392);
      a('box', 0x6c635e, 0, 0.228, 0, 0.312, 0.456, 0.226);
    },
    farLimit,
  );
  const profile = batch(
    'distant faces',
    (a) => {
      a('box', 0xe6a771, 0, 1.074, 0, 0.379, 0.327, 0.374);
      a('box', umber, 0, 1.246, -0.03, 0.437, 0.187, 0.421);
      a('box', milk, 0, 0.932, 0, 0.426, 0.061, 0.417);
    },
    farLimit,
  );
  const shadow = batch('footprints', (a) => a('drum', ink, 0, 0.018, 0, 0.73, 0.008, 0.57));
  shadow.material.transparent = true;
  shadow.material.opacity = 0.19;
  shadow.material.depthWrite = false;
  return {
    batches,
    coat,
    vest,
    head,
    eyes,
    locks,
    hats,
    leg,
    boots,
    arm,
    hands,
    basket,
    umbrella,
    parcel,
    lantern,
    scarf,
    hood,
    shadow,
    distant,
    profile,
  };
}

// Stops are [x, z, seconds, facing, action]. Everyone in a lane uses the
// same timetable with staggered departures, so nobody overtakes at a stop.
function circuit(points, count, seed, speed, night = 0) {
  let duration = 0,
    distance = 0;
  const legs = points.map(([x, z, wait = 0, look, action], i) => {
    const next = points[(i + 1) % points.length];
    const dx = next[0] - x,
      dz = next[1] - z,
      length = Math.hypot(dx, dz);
    const travel = length / speed;
    const leg = {
      x,
      z,
      dx,
      dz,
      yaw: Math.atan2(dx, dz),
      length,
      distance,
      start: duration,
      wait,
      travel,
      look,
      action,
    };
    duration += wait + travel;
    distance += length;
    return leg;
  });
  for (let i = 0; i < legs.length; i++) legs[i].next = legs[(i + 1) % legs.length];
  return { legs, duration, count, seed, night, length: distance };
}

function block(radius, reverse, offset, occupied) {
  const points = [];
  const r = radius + (reverse ? -0.354 : 0.354);
  for (let side = 0; side < 4; side++) {
    const a = (side * PI) / 2,
      x = sin(a),
      z = cos(a);
    points.push([(x - z) * r, (-x - z) * r]);
    // Face the shop across the kerb. Shorter visits outside unbuilt lots.
    const street = side % 2 ? 2 : -2;
    const px = x * r + street * z,
      pz = -z * r + street * x;
    const look = (reverse ? 0 : PI) - a;
    const house = occupied.has(
      (Math.round(px + 1.65 * sin(look)) + 12) * 25 + Math.round(pz + 1.65 * cos(look)) + 12,
    );
    const visit = house ? ((offset + side) % 3 === 0 ? 4.6 : 2.6) : 0.72;
    points.push([px, pz, visit, look, house ? 'browse' : 'glance']);
    if (radius === 8) points.push([x * r + 5.85 * z, -z * r + 5.85 * x, 0.57, -a, 'glance']);
  }
  return reverse ? points.reverse() : points;
}

function plan(districts, occupied) {
  const routes = [];
  const growth = min(10, occupied.length);
  const market = [
    [-10.263, 19.58, 0.83, PI],
    [-9.582, 19.58],
    [-9.582, 20.83, 2.57, PI / 2, 'browse'],
    [-9.582, 23.09, 1.83, PI / 2, 'browse'],
    [-9.582, 25.19, 1.4, PI / 2, 'browse'],
    [-9.582, 26.12],
    [-10.263, 26.12],
    [-10.263, 25.12, 1.42, -PI / 2, 'browse'],
    [-10.263, 23.21, 1.8, -PI / 2, 'browse'],
    [-10.263, 20.73, 2.51, -PI / 2, 'browse'],
  ];
  const town = [circuit(market, 3 + Math.floor(growth / 3), 5, 1.04, 1)];
  // A pair of friends walk to the overlook, sit together, then part ways.
  for (const s of both) {
    const x = -7.56 + s * 0.439;
    town.push(
      circuit(
        [
          [x, 27.39, 10.5, -s * 0.35, 'sit'],
          [x, 28.136],
          [x + s * 1.12, 28.241, 3.4, 0, 'glance'],
          [x + s * 1.12, 28.745],
          [x, 28.745, 3.11, (-s * PI) / 2, 'talk'],
          [x, 28.136],
        ],
        1,
        s < 0 ? 18 : 21,
        0.903,
        s > 0 ? 1 : 0,
      ),
    );
  }
  routes.push({ x: -9.91, z: 24, lanes: town, offset: 0 });
  if (districts.length) {
    const crossing = [
      [-10.384, 29.847, 1.1, PI],
      [-9.623, 29.847],
      [-9.623, 42.31, 2.18, PI / 2, 'glance'],
      [-10.384, 42.31],
      [-10.384, 36.24, 1.14, -PI / 2, 'glance'],
    ];
    routes.push({ x: -10, z: 36, lanes: [circuit(crossing, 5, 37, 1.39, 1)], offset: 4 });
  }
  for (let i = 0; i < districts.length; i++) {
    const { x, z } = districts[i],
      plots = new Set();
    for (const [px, pz] of occupied) {
      if (abs(px - x) < 12 && abs(pz - z) < 12) plots.add((px - x + 12) * 25 + pz - z + 12);
    }
    const lanes = [];
    const n = Math.floor(plots.size / 8);
    const seed = i * 41 + 60;
    for (const r of [4, 8])
      for (const reverse of [false, true]) {
        const id = seed + (r === 8 ? 20 : 0) + (reverse ? 10 : 0);
        lanes.push(
          circuit(
            block(r, reverse, id, plots),
            r === 8 ? 3 + n : 2 + Math.ceil(n / 2),
            id,
            (reverse ? 0.93 : 1.16) + 0.04 * (i % 3),
            reverse ? 0 : 1,
          ),
        );
      }
    // A conversation in the square, with the two speakers arriving from
    // opposite intersections. Neither lane crosses the neighbouring loops.
    for (const s of both)
      lanes.push(
        circuit(
          [
            [0, s * 0.5, 4.2, s > 0 ? PI : 0, 'talk'],
            [0.35, s * 2.475, 0.58, (s * PI) / 2, 'glance'],
            [-0.35, s * 2.475],
          ],
          1,
          seed + (s > 0 ? 39 : 40),
          0.881,
        ),
      );
    routes.push({ x, z, lanes, offset: seed, cx: x, cz: z });
  }
  for (const area of routes) {
    const district = area.cx !== undefined;
    area.shelters=occupied.filter(([x,z])=>district ? abs(x-area.x)<12 && abs(z-area.z)<12 : z<26);
    if (!district) area.shelters.push([-10,17.7]);
  }
  return routes;
}

function turnTo(a, b, u) {
  return a + Math.atan2(sin(b - a), cos(b - a)) * smooth(u, 0, 1);
}

function sample(lane, seconds, state) {
  const time = seconds % lane.duration;
  let i = 0;
  while (i + 1 < lane.legs.length && time >= lane.legs[i + 1].start) i++;
  const leg = lane.legs[i];
  state.vertical = abs(leg.dz) > abs(leg.dx);
  const age = time - leg.start;
  const local = age - leg.wait;
  const face = leg.look ?? leg.yaw;
  state.pose = null;
  state.sit = 0;
  if (local < 0) {
    const blend = min(leg.wait * 0.48, 0.43);
    state.walk = 0;
    state.yaw = turnTo(face, leg.yaw, 1 + local / blend);
    state.pose = leg.action;
    if (state.pose === 'sit') state.sit = smooth(min(age, -local), 0, 0.62);
    state.x = leg.x;
    state.z = leg.z;
    return;
  }
  const u = min(1, local / leg.travel);
  const slow = min(0.259, 0.18 / leg.travel);
  const a = leg.wait ? slow : 0,
    b = leg.next.wait ? slow : 0;
  const d = u < a ? (u * u) / (2 * a) : u > 1 - b ? 1 - (a + b) / 2 - (1 - u) ** 2 / (2 * b) : u - a / 2;
  const f = d / (1 - (a + b) / 2);
  state.x = leg.x + leg.dx * f;
  state.z = leg.z + leg.dz * f;
  state.yaw = turnTo(leg.yaw, leg.next.look ?? leg.next.yaw, (u - 1 + slow * 2) / (slow * 2));
  state.walk = min(1, a ? u / a : 1, b ? (1 - u) / b : 1);
  state.stride = ((leg.distance + leg.length * f) * turn * Math.round(lane.length / 0.732)) / lane.length;
}

export function townCrowd(scene) {
  const root = new T.Group();
  root.name = 'Town residents';
  scene.add(root);
  const parts = costumes(root);
  const frustum = new T.Frustum(),
    bounds = new T.Sphere(new T.Vector3(), 14);
  const resident = new T.Matrix4(),
    local = new T.Matrix4(),
    point = new T.Vector3();
  const rotate = new T.Euler(0, 0, 0, 'YXZ'),
    color = new T.Color();
  const state = { stride: 0 };
  let refuge = 0, marketClock = 0, watching = 0, watchX = 0, watchZ = 0;
  let planKey = '',
    blocks = [],
    clock = 0;

  function wear(mesh, shade) {
    const i = mesh.count++;
    mesh.setMatrixAt(i, local);
    if (shade !== undefined) mesh.setColorAt(i, color.setHex(shade));
  }
  function joint(x, y, z, pitch = 0, yaw = 0, roll = 0) {
    local
      .makeRotationFromEuler(rotate.set(pitch, yaw, roll))
      .setPosition(x, y, z)
      .premultiply(resident);
  }
  function draw(id, x, z, t, env, bridge, far) {
    const { walk, stride, yaw, pose, sit } = state;
    const height = 0.856 + ((id * 17) % 15) * 0.012;
    resident
      .makeRotationY(yaw)
      .scale(point.setScalar(height))
      .setPosition(x, bridge ? 0.08 : 0.05, z);
    const coat = coats[(id * 3) % coats.length];
    const step = sin(stride) * walk;
    const bob = abs(step) * 0.032 + 0.008 * sin(t * 2.69 + id);
    if (far) {
      joint(0, bob, 0, 0.054 * walk, 0, 0.058 * step);
      wear(parts.distant, coat);
      wear(parts.profile);
      return;
    }
    const rain = env.rain > 0.18,
      cold = env.snow > 0.16;
    const night = env.night > 0.44;
    const gait = walk * 0.079;
    const hip = 0.448 + bob + sit * (0.675 / height - 0.448);
    const turnHead = 0.117 * sin(t * 1.42 + id) + 0.1 * step;
    const lean = gait + (rain ? 0.123 : cold ? 0.084 : 0) + (pose === 'browse' ? 0.146 : 0);
    const chat = pose === 'talk' || pose === 'sit';
    const nod = chat ? sin(t * 5 + id) * 0.136 : pose === 'browse' ? 0.224 : 0;
    joint(0, 0, 0);
    wear(parts.shadow);
    joint(0, hip, 0, lean, 0.094 * step, 0.043 * step);
    wear(parts.coat, coat);
    wear(parts.vest);
    if (cold) wear(parts.scarf);
    joint(0, hip + 0.444, lean * 0.406, nod + 0.18 * lean, turnHead, step * 0.036);
    wear(parts.head, skins[(id * 5 + Math.floor(id / 4)) % skins.length]);
    wear(parts.eyes);
    wear(parts.locks, hair[id % hair.length]);
    if (rain) wear(parts.hood, coat);
    else wear(parts.hats[id % 4], id % 4 === 2 ? hair[id % hair.length] : coats[(id + 3) % coats.length]);
    const carry = rain || sit < 0.1 && (night || id % 3 !== 1);
    for (const s of both) {
      const bend = 0.47 * max(0, s * cos(stride)) * walk;
      const thigh = -s * 0.477 * step - 0.49 * bend - 1.53 * sit;
      joint(s * 0.101, hip, 0, thigh);
      wear(parts.leg);
      joint(s * 0.101, hip - 0.214 * cos(thigh), -0.214 * sin(thigh), thigh + bend + 1.47 * sit);
      wear(parts.boots);
      const held = s > 0 && carry;
      const wave = chat && s < 0 ? 0.828 + 0.283 * sin(t * 4 + id) : 0;
      const swing = held && rain ? -1.31 : held ? -0.27 + 0.134 * step : s * 0.63 * step - 0.12 - 0.464 * sit - wave;
      const side = held ? 0.296 : 0.241;
      const shoulder = hip + 0.357;
      joint(s * side, shoulder, lean * 0.36, swing, 0, s * 0.068);
      wear(parts.arm, coat);
      wear(parts.hands);
      if (held) {
        joint(side + 0.023, shoulder - 0.338 * cos(swing), lean * 0.36 - 0.338 * sin(swing), -0.21 * step);
        if (rain) wear(parts.umbrella,coats[(id+5)%coats.length]);
        else wear(night ? parts.lantern : id % 3 === 2 ? parts.basket : parts.parcel);
      }
    }
  }
  return (t, dt, env = {}, camera, districts = [], occupied = [], heroPosition, site) => {
    const key = districts.length + ':' + occupied.length;
    if (key !== planKey) {
      blocks = plan(districts, occupied);
      planKey = key;
    }
    // Integrate weather pace. Multiplying elapsed time by rain would teleport
    // a walker as soon as cloud cover changed.
    // Pause the pedestrian circuits while shoppers hurry to the nearest
    // occupied stall. Reversing the same route keeps bridge traffic on deck.
    const thunder=env.storm>.2;
    refuge=T.MathUtils.clamp(refuge+(thunder?dt:-dt),0,6);
    const step = refuge ? 0 : dt * (1 + 0.23 * (env.rain || 0) - 0.095 * (env.snow || 0));
    clock += step;
    // The narrow High Street has no third lane. Pause the shoppers to watch
    // the crew from either side, then let them resume from the same spots.
    if (site && site[1] < 26 && abs(site[0] + 9.91) < 2.1 && heroPosition &&
        Math.hypot(heroPosition.x + 9.91, heroPosition.z - site[1]) < 3.8) {
      [watchX, watchZ] = site;
      watching = min(1, watching + dt * 3.2);
    } else watching = max(0, watching - dt * 1.27);
    marketClock += step * (1 - watching);
    for (const mesh of parts.batches) mesh.count = 0;
    const hour = env.hour ?? 12;
    const mapView = camera?.position.y > 105;
    if (camera?.projectionMatrix)
      frustum.setFromProjectionMatrix(
        local.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
      );
    for (const block of blocks) {
      bounds.center.set(block.x, 0.83, block.z);
      block.distance = camera ? bounds.center.distanceToSquared(camera.position) : 0;
    }
    blocks.sort((a, b) => a.distance - b.distance);
    for (const block of blocks) {
      if(refuge===6)break;
      if (!mapView && block.distance > 190 ** 2) break;
      bounds.center.set(block.x, 0.83, block.z);
      if (camera?.projectionMatrix && !frustum.intersectsSphere(bounds)) continue;
      for (const lane of block.lanes) {
        // Keep the entire expanded town animated in overview, rather than
        // exhausting all instances on the districts nearest the camera.
        for (let j = 0; j < (mapView ? 1 : lane.count); j++) {
          const id = lane.seed + j;
          const wake = 5.22 + ((id * 7) % 19) * 0.139,
            bed = 19.44 + ((id * 5) % 23) * 0.132;
          if (j >= lane.night && (hour < wake || hour >= bed)) continue;
          if (j >= lane.night && env.rain > 0.67 && id % 4 === 0) continue;
          const far = block.distance > 56 ** 2 || parts.coat.count === nearLimit;
          if (far && parts.distant.count === farLimit) break;
          const market = lane.seed === 5;
          sample(lane, (market ? marketClock : clock) + block.offset + (j * lane.duration) / lane.count, state);
          let x = (block.cx || 0) + state.x,
            z = (block.cz || 0) + state.z;
          if(refuge>0){
            let closest=Infinity, toX=x,toZ=z;
            for(const [homeX,homeZ] of block.shelters){
              const d=Math.hypot(homeX-x, homeZ-z);
              if(d<closest){closest=d;toX=homeX;toZ=homeZ;}
            }
            const distance=refuge*(3.66+(id%7)*.093);
            if(distance>closest-.3)continue;
            const yaw=Math.atan2(toX-x,toZ-z);
            state.sit=0;
            state.walk=1;
            state.yaw=yaw+(thunder?0:PI);
            state.stride=distance*7.1;
            x+=distance*sin(yaw);
            z+=distance*cos(yaw);
          } else if (market && watching) {
            const dz = z - watchZ;
            const blend = watching * (1 - smooth(abs(dz), 1.25, 2.6));
            z += (dz < 0 ? -1 : 1) * max(0, 1.22 - abs(dz) * 0.6) * watching;
            state.walk *= 1 - watching;
            state.yaw = turnTo(state.yaw, Math.atan2(watchX - x, watchZ - z), blend);
          } else if (heroPosition && state.sit === 0) {
            const dx = x - heroPosition.x,
              dz = z - heroPosition.z;
            const space = Math.hypot(dx, dz);
            if (space < 1.5) {
              const off = state.vertical ? dx : dz;
              const axis = state.vertical ? x : z;
              const origin = state.vertical ? block.cx : block.cz;
              const center =
                origin !== undefined ? origin + 4 * Math.round((axis - origin) / 4) : z < 27 ? -9.92 : -10;
              const side = axis < center ? -1 : 1;
              const player = axis - off - center;
              const width = origin !== undefined ? 0.448 : z < 27 ? 0.5 : 1.37;
              // Reserve the oncoming lane, easing both streams around the
              // same side of a player standing on a wide bridge.
              let target = axis;
              if (origin !== undefined || (state.vertical && (z < 26.6 || block.offset === 4))) {
                const lateral = side * player;
                const outside = min(width, max(0.394, lateral + 0.767));
                const inside = min(width, max(0.54 - width, lateral - 0.726));
                target = center + side * (lateral < width - 0.56 ? outside : inside);
                if (lateral <= 0) target = center + side * min(width, max(0.41, 0.804 + lateral * 0.31));
              }
              const along = abs(state.vertical ? dz : dx);
              const blend = (1 - smooth(along, 0.37, 1.34)) * (1 - smooth(space, 1.18, 1.49));
              const moved = T.MathUtils.lerp(axis, target, blend);
              if (state.vertical) x = moved;
              else z = moved;
              state.yaw += 0.44 * side * blend;
            }
          }
          draw(id, x, z, t, env, z > 29 && z < 40 && !block.cx, far);
        }
      }
    }
    for (const mesh of parts.batches) {
      mesh.visible = mesh.count > 0;
      if (!mesh.visible) continue;
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }
    root.userData.residents = parts.coat.count + parts.distant.count;
    root.userData.nearby = parts.coat.count;
  };
}
