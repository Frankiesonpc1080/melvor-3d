import { townLots, buildingOrder } from './TownPlan.js';
import { guilds } from './TownGuilds.js';
import { industries } from './TownIndustries.js';
import { homesteads } from './TownHomesteads.js';
import * as T from 'three';
import { ITEMS, TOWNSHIP_BUILDINGS } from '../data/gameData.js';
import { itemModel } from './ItemModels.js';
import { detail } from './Art.js';

export { townLots };

const oak = 0x633d32,
  cedar = 0xb1703d,
  iron = 0x354054,
  brass = 0xf1b840;

const buildingTypes = new Map(TOWNSHIP_BUILDINGS.map((entry, style) => [entry.id, { ...entry, style }]));
const emptyCounts = {},
  emptyOrder = [];
const snapshots = new WeakMap();

function sameOrder(a, b) {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
  return true;
}

function sameCounts(a, b) {
  for (const id in a) if (a[id] !== b[id]) return false;
  for (const id in b) if (a[id] !== b[id]) return false;
  return true;
}

function makeBatch(id, count) {
  const type = buildingTypes.get(id);
  const model = detail(new T.Group(), (add) => buildLot(add, id, type?.style ?? 0));
  const mesh = new T.InstancedMesh(model.geometry, model.material, Math.max(count, type?.maxBuilt ?? 1));
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  mesh.name = type?.name || 'House';
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.userData.building = id;
  mesh.userData.lotIndices = [];
  mesh.userData.interact = {
    kind: 'zone',
    skill: 'township',
    building: id,
    label: mesh.name,
    sub: 'Open Township',
  };
  return mesh;
}

// Raycaster.instanceId is local to a building type. The same mesh can have
// copies in several districts, so the actual address comes from the batch.
export function townHit(hit) {
  const meta = hit?.object?.userData;
  if (meta?.interact?.skill !== 'township') return null;
  const lotIndex = meta.lotIndices?.[hit.instanceId];
  return lotIndex == null ? null : { ...meta.interact, lotIndex };
}

const matrix = new T.Matrix4();
const bounds = new T.Sphere();
const view = new T.Frustum();
const shadow = new T.Vector3();

// Pack visible copies into the beginning of the instance buffer. Keep sites
// intact for future views, and keep the hit lookup in draw order.
function drawSites(mesh, origin, frustum) {
  const { sites, lotIndices } = mesh.userData;
  let count = 0,
    dirty = false;
  for (const index of sites) {
    const [x, z, k] = townLots[index];
    if (frustum) {
      bounds.copy(mesh.geometry.boundingSphere);
      bounds.center.multiplyScalar(k);
      bounds.center.x += x;
      bounds.center.y += 0.05;
      bounds.center.z += z;
      bounds.radius *= k;
      if (!frustum.intersectsSphere(bounds)) continue;
    }
    if (lotIndices[count] !== index) {
      lotIndices[count] = index;
      matrix.makeScale(k, k, k).setPosition(x - origin.x, 0.05 - origin.y, z - origin.z);
      mesh.setMatrixAt(count, matrix);
      dirty = true;
    }
    count++;
  }
  lotIndices.length = mesh.count = count;
  if (dirty) mesh.instanceMatrix.needsUpdate = true;
}

export function cullTown(group, camera, sunDir) {
  if (!group.children.length) return;
  camera.updateMatrixWorld();
  view.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
  // Keep offscreen casters whose shadows can reach a visible surface. Match
  // the sun/moon switch and minimum light elevation in Climate.
  if (sunDir) {
    shadow.copy(sunDir).multiplyScalar(sunDir.y < 0 ? 1 : -1);
    shadow.y = -Math.max(0.19, Math.abs(shadow.y));
    shadow.multiplyScalar(group.userData.height / -shadow.y);
    for (const plane of view.planes) plane.constant += Math.max(0, plane.normal.dot(shadow));
  }
  const origin = group.parent?.position ?? group.position;
  for (const mesh of group.children) drawSites(mesh, origin, view);
}

export function settleTown(group, buildings = emptyCounts, order = emptyOrder) {
  // Game state mutates both structures in place. Compare against the last
  // snapshot before allocating a plan or touching instance buffers.
  if (!Array.isArray(order)) order = emptyOrder;
  const previous = snapshots.get(group);
  if (previous && sameCounts(previous.counts, buildings) && sameOrder(previous.order, order)) return;
  const ids = buildingOrder(buildings, order);
  snapshots.set(group, { counts: { ...buildings }, order: order.slice() });
  if (group.userData.ids && sameOrder(group.userData.ids, ids)) return;

  const addresses = new Map();
  ids.forEach((id, i) => {
    if (!addresses.has(id)) addresses.set(id, []);
    addresses.get(id).push(i);
  });
  const existing = new Map(group.children.map((mesh) => [mesh.userData.building, mesh]));
  const origin = group.parent?.position ?? group.position;
  for (const [id, sites] of addresses) {
    let mesh = existing.get(id);
    if (!mesh || mesh.instanceMatrix.count < sites.length) {
      mesh = makeBatch(id, sites.length);
      group.add(mesh);
    } else {
      existing.delete(id);
      if (sameOrder(mesh.userData.sites, sites)) continue;
    }
    mesh.userData.sites = sites;
    drawSites(mesh, origin, null);
    // Use full bounds for Three's own main-camera and shadow-camera tests.
    mesh.computeBoundingSphere();
    mesh.computeBoundingBox();
  }
  for (const mesh of existing.values()) {
    mesh.removeFromParent();
    mesh.dispose();
    mesh.geometry.dispose();
    mesh.material.dispose();
  }
  group.userData.height = group.children.reduce((h, m) => Math.max(h, m.boundingBox.max.y), 0);
  group.userData.ids = ids;
}

export function buildLot(add, id, index) {
  const box = (...args) => add('box', ...args);
  const cylinder = (c, x, y, z, w, h) => add('drum', c, x, y, z, w, h, w);
  const has = (re) => re.test(id);
  const sides = [-1, 1],
    ivory = 0xffebbe,
    frost = 0xe0eff9;
  const harbor = has(/fisher/),
    lands = has(/farm|plantation|mill|garden|orchard|gatherer/);
  const industrial = has(/miner|blacksmith|carpenter/),
    lodge = has(/hunter|camp|forest|shelter|wooden/);
  const arcade = has(/market|tailor|cloth|outfit|trading|tavern|hats/);
  const tower = has(/hall|chapel|academy|magic|school|library|manor|worship|cemetery/);
  const healer = has(/herbal|infirmary|healing|hospital/);
  const roof = harbor
    ? 0x246c82
    : lands
      ? 0x588244
      : industrial
        ? 0x4a576b
        : healer
          ? 0x238c81
          : tower
            ? 0x644275
            : [0xac493d, 0xdb8e43, 0x457467, 0x9a3d53][index % 4];
  const plaster = industrial ? 0xc08e78 : lodge ? 0xd59e66 : harbor ? 0xc8dfdb : ivory;
  box(plaster, 0, 0.6, 0, 1.6, 1.2, 1.45);
  box(iron, 0, 0.131, 0, 1.685, 0.262, 1.51);
  box(oak, 0, 1.107, 0, 1.799, 0.153, 1.634);
  box(oak, 0, 0.462, 0.74, 0.438, 0.924, 0.098);
  box(roof, 0, 0.439, 0.805, 0.342, 0.8, 0.061);
  add('gem', brass, 0.101, 0.462, 0.847, 0.083, 0.085, 0.047);
  box(0xb39983, 0, 0.071, 0.877, 0.6, 0.128, 0.294);
  for (const s of sides) {
    box(oak, 0.46 * s, 0.66, 0.744, 0.368, 0.453, 0.084);
    box(brass, 0.46 * s, 0.68, 0.755, 0.28, 0.33, 0.055);
    box(oak, 0.44 * s, 0.66, -0.731, 0.446, 0.477, 0.092);
    box(brass, 0.44 * s, 0.66, -0.78, 0.33, 0.36, 0.04);
    box(cedar, 0.46 * s, 0.437, 0.795, 0.42, 0.082, 0.174);
    box(oak, 0.818 * s, 0.65, 0, 0.069, 0.517, 0.603);
    for (const j of sides) {
      box(oak, 0.779 * s, 0.639, j * 0.693, 0.131, 1.18, 0.117);
      box(brass, 0.851 * s, 0.65, j * 0.13, 0.046, 0.38, 0.2);
      box(cedar, 0.776 * s, 0.945, 0.441 * j, 0.104, 0.52, 0.1, 0, 0, -j * 0.793);
    }
  }
  if (lodge || industrial || harbor || has(/store|repository|warehouse|hut/)) {
    for (let i = 0; i < 7; i++) box(plaster, 0, 1.171 + i * 0.117, 0, 1.67 - i * 0.232, 0.129, 1.394);
    for (const s of sides) {
      for (let i = 0; i < 4; i++) {
        const u = (i + 0.5) / 4;
        box(
          i % 2 ? roof : new T.Color(roof).multiplyScalar(1.24),
          s * u,
          2.03 - u * 0.86,
          0,
          0.349,
          0.11,
          1.946,
          -s * 0.647,
        );
      }
      for (const j of sides) box(oak, s * 0.5, 1.603, j * 0.981, 1.385, 0.137, 0.087, -s * 0.707);
      box(cedar, s * 0.316, 1.386, 0.707, 0.079, 0.512, 0.088, s * 0.55);
    }
    box(frost, 0, 2.064, 0, 0.311, 0.107, 1.989);
    add('gem', brass, 0, 1.472, 0.743, 0.26, 0.39, 0.089);
  } else {
    for (let i = 0; i < 4; i++) {
      const w = 1 - i * 0.239;
      add(
        'roof',
        i === 3 ? frost : i % 2 ? new T.Color(roof).multiplyScalar(1.29) : roof,
        0,
        2.136 - 0.481 * w + 0.064 * i,
        0,
        2.098 * w,
        0.974 * w,
        1.959 * w,
      );
    }
    add('gem', brass, 0, 2.316, 0, 0.173, 0.354, 0.173);
  }
  if (tower || id === 'mill') {
    box(plaster, 0, 2.041, 0, 0.792, 1.244, 0.757);
    for (const s of sides) box(oak, s * 0.214, 2.359, 0.396, 0.138, 0.371, 0.071);
    box(oak, 0, 2.641, 0, 0.982, 0.104, 0.914);
    add('roof', roof, 0, 2.974, 0, 1.169, 0.635, 1.15);
    add('gem', brass, 0, 3.348, 0, 0.204, 0.464, 0.209);
    if (id === 'mill') {
      for (let i = 0; i < 4; i++) {
        const a = 0.59 + (i * Math.PI) / 2;
        box(oak, 0.513 * Math.cos(a), 2.233 + 0.513 * Math.sin(a), 0.912, 1.079, 0.081, 0.077, a);
        box(ivory, 0.708 * Math.cos(a), 2.233 + 0.708 * Math.sin(a), 0.954, 0.673, 0.178, 0.055, a);
      }
      add('stone', brass, 0, 2.233, 0.96, 0.269, 0.269, 0.269);
    }
  } else if (industrial) {
    for (const s of sides) {
      const h = s === 1 ? 2.606 : 2.227;
      box(0x784636, s * 0.49, h - 0.644, -0.36, 0.361, 1.292, 0.358);
      for (let j = 0; j < 3; j++) box(0xb57558, s * 0.49, h - j * 0.213, -0.36, 0.39, 0.089, 0.381);
      box(iron, s * 0.49, h, -0.36, 0.459, 0.155, 0.458);
    }
  } else if (arcade || healer || lands) {
    for (let i = -3; i <= 3; i++) {
      const tint = i % 2 ? ivory : roof;
      box(tint, i * 0.233, 1.068, 0.877, 0.232, 0.062, 0.59, 0, 0, 0.25);
      add('stone', tint, i * 0.233, 0.946, 1.165, 0.24, 0.199, 0.091);
    }
    if (healer) {
      box(0xb73940, 0, 0.619, 0.847, 0.273, 0.081, 0.045);
      box(0xb73940, 0, 0.619, 0.847, 0.081, 0.277, 0.045);
    }
  } else {
    box(0x934f3b, 0.482, 1.959, -0.249, 0.259, 0.971, 0.3);
    box(iron, 0.482, 2.402, -0.249, 0.377, 0.164, 0.393);
    box(frost, 0.482, 2.489, -0.249, 0.366, 0.045, 0.372);
  }
  if (lands || lodge) {
    for (const s of sides) {
      box(cedar, s * 0.553, 0.206, 0.824, 0.473, 0.296, 0.196);
      for (let i = -1; i <= 1; i++)
        add(
          'gem',
          i ? 0x579150 : 0xf4bc53,
          s * 0.55 + 0.127 * i,
          0.388,
          0.874,
          0.149,
          0.334,
          0.173,
          -i * 0.41,
        );
    }
  }
  if (harbor || arcade || has(/store|repository|warehouse/)) {
    for (const s of sides) {
      cylinder(cedar, s * 0.726, 0.312, 0.944, 0.392, 0.579);
      for (const y of [0.171, 0.468]) cylinder(iron, s * 0.726, y, 0.944, 0.419, 0.059);
    }
  }
  if (lodge && index % 2) {
    for (let i = 0; i < 3; i++) {
      box(cedar, 0, 1.083 + i * 0.068, 0.84 - i * 0.141, 1.541, 0.091, 0.222, 0, 0, 0.271);
    }
    for (const s of sides) box(oak, s * 0.66, 0.564, 0.932, 0.088, 1.01, 0.09);
  }
  if (id === 'statue_of_worship' || id === 'chapel') {
    box(brass, 0, 3.295, 0, 0.104, 0.602, 0.101);
    box(brass, 0, 3.442, 0, 0.426, 0.082, 0.095);
  }
  if (id === 'cool_rocks' || id === 'cemetery' || id === 'library') {
    for (const s of sides) {
      box(iron, 0.592 * s, 0.155, 0.914, 0.531, 0.293, 0.309);
      for (let j = -1; j <= 1; j++) {
        const x = 0.592 * s + 0.138 * j;
        if (id === 'cool_rocks')
          add('gem', j ? 0x8c8cdb : 0x62e0ee, x, 0.515, 0.993, 0.182, j ? 0.543 : 0.802, 0.19, -0.216 * j);
        if (id === 'library')
          box([0xbf4e37, 0x735178, 0x238b72][j + 1], x, 0.445, 0.948, 0.117, 0.413 + 0.051 * j, 0.148);
      }
      if (id === 'cemetery') {
        box(0xa59da9, 0.592 * s, 0.442, 0.963, 0.28, 0.46, 0.154);
        add('stone', 0xa59da9, 0.592 * s, 0.655, 0.963, 0.286, 0.269, 0.167);
      }
    }
  }
  if (id === 'malcs_cats' || id === 'prats_hats') {
    add('drum', oak, 0, 1.39, 0.808, 0.598, 0.116, 0.598, 0, 0, Math.PI / 2);
    if (id === 'malcs_cats') {
      add('stone', 0xedaa53, 0, 1.39, 0.921, 0.523, 0.39, 0.19);
      for (const s of sides) {
        add('cone', 0xedaa53, s * 0.134, 1.581, 0.917, 0.19, 0.224, 0.117, -0.24 * s);
        add('gem', iron, s * 0.107, 1.396, 1.011, 0.047, 0.091, 0.042);
      }
    } else {
      box(brass, 0, 1.354, 0.928, 0.44, 0.066, 0.064);
      box(brass, 0, 1.476, 0.928, 0.259, 0.235, 0.059);
    }
  }
  homesteads(add, id);
  industries(add, id);
  guilds(add, id);
  if (id === 'town_hall') {
    // The clock faces the main road.
    for (const [c, r, z] of [
      [brass, 0.55, 0.47],
      [ivory, 0.45, 0.49],
    ]) {
      add('drum', c, 0, 2.34, z, r, 0.08, r, 0, 0, Math.PI / 2);
    }
    box(iron, 0.056, 2.41, 0.545, 0.048, 0.191, 0.051, -0.69);
    box(iron, -0.076, 2.366, 0.545, 0.174, 0.047, 0.05, -0.36);
    for (const s of sides) {
      box(0xa33644, s * 0.679, 1.04, 0.84, 0.236, 0.638, 0.079);
      add('gem', brass, s * 0.679, 0.98, 0.89, 0.159, 0.232, 0.031);
    }
  }
  if (id === 'statue_of_worship') {
    for (const s of sides) {
      for (let i = 0; i < 4; i++) {
        add(
          'gem',
          i % 2 ? brass : ivory,
          s * (0.33 + i * 0.119),
          2.78 + i * 0.123,
          0.398,
          0.24,
          0.94,
          0.29,
          -s * (0.96 - 0.12 * i),
        );
      }
    }
    add('gem', 0x49d5be, 0, 2.59, 0.486, 0.43, 0.69, 0.26);
  }
  if (id === 'market' || id === 'trading_post') {
    for (const s of sides) {
      box(cedar, s * 0.715, 0.614, 0.936, 0.514, 0.107, 0.44);
      if (id === 'market') {
        for (let j = -1; j <= 1; j++)
          add('stone', s < 0 ? 0xeb483f : 0x8da83f, s * 0.715 + j * 0.155, 0.741, 0.957, 0.166, 0.207, 0.179);
      } else {
        box(0xd29056, s * 0.715, 0.769, 0.944, 0.348, 0.234, 0.304);
        box(ivory, s * 0.715, 0.769, 0.944, 0.069, 0.242, 0.314);
      }
    }
    if (id === 'trading_post') {
      cylinder(oak, 0, 2.54, 0, 0.087, 0.937);
      box(brass, 0, 2.917, 0, 0.917, 0.049, 0.057);
      add('gem', brass, 0.393, 2.917, 0, 0.363, 0.198, 0.102);
      box(0xb94730, -0.322, 2.917, 0, 0.199, 0.214, 0.062);
    }
  }
  if (id === 'tavern') {
    // Tankard sign above the awning.
    cylinder(iron, 0, 1.459, 0.813, 0.45, 0.56);
    cylinder(brass, 0, 1.478, 0.813, 0.466, 0.417);
    for (let j = -1; j <= 1; j++) add('stone', ivory, j * 0.146, 1.749, 0.834, 0.23, j ? 0.174 : 0.255, 0.32);
    box(brass, 0.348, 1.483, 0.823, 0.082, 0.312, 0.081);
    for (const s of sides) box(brass, 0.263, 1.483 + s * 0.138, 0.823, 0.192, 0.077, 0.081);
  }
  if (id === 'gardens' || id === 'orchard') {
    for (const s of sides) {
      cylinder(oak, s * 0.91, 0.62, 0.654, 0.089, 1.19);
      if (id === 'orchard') {
        add('stone', 0x4f813b, s * 0.91, 1.26, 0.68, 0.418, 0.602, 0.46);
        for (let i = -1; i <= 1; i++)
          add('stone', 0xea4d35, s * 0.91 + i * 0.134, 1.243 + i * 0.089, 0.857, 0.129, 0.134, 0.12);
      } else {
        for (let i = 0; i < 6; i++) {
          add('gem', 0x477f52, s * 0.95, 0.45 + 0.198 * i, 0.686, 0.24, 0.38, 0.142, s * Math.sin(i * 3));
          add('stone', i % 2 ? 0xff9aab : 0xce3e58, s * 0.948, 0.472 + 0.198 * i, 0.755, 0.176, 0.15, 0.155);
        }
      }
    }
  }
}
export function stock(parent, kind) {
  function put(id, x, y, z, size, clearance = Infinity) {
    const model = itemModel(ITEMS[id]);
    const box = new T.Box3().setFromObject(model, true);
    const mid = box.getCenter(new T.Vector3());
    // Flat loaves and spread herbs need more shelf space than upright bottles.
    const span = box.getSize(new T.Vector3());
    const scale = Math.min(size / span.y, clearance / Math.max(span.x, span.z));
    model.scale.setScalar(scale);
    model.position.set(x - mid.x * scale, y - box.min.y * scale, z - mid.z * scale);
    parent.add(model);
  }
  detail(parent, (add) => {
    const beam = (...args) => add('box', ...args);
    const sides = [-1, 1];
    function crate(x, z, w) {
      for (const s of sides) {
        for (const t of sides) {
          beam(oak, x + s * w * 0.45, 0.36, z + t * 0.39, 0.11, 0.72, 0.11);
          beam(iron, x + s * w * 0.45, 0.664, z + t * 0.39, 0.142, 0.088, 0.151);
          add('gem', brass, x + s * w * 0.45, 0.54, z + t * 0.478, 0.082, 0.082, 0.061);
        }
        for (let i = 0; i < 3; i++) {
          beam(cedar, x, 0.12 + i * 0.21, z + s * 0.43, w, 0.17, 0.07);
          beam(cedar, x + s * w * 0.48, 0.12 + i * 0.21, z, 0.07, 0.17, 0.84);
        }
      }
      beam(oak, x, 0.45, z, w, 0.11, 0.86);
    }
    if (kind === 'shop') {
      crate(-1.87, 0.24, 1.23);
      for (let i = 0; i < 4; i++)
        put(
          i % 2 ? 'apple' : 'tomatoes',
          -2.13 + (i % 2) * 0.45,
          0.49,
          0.06 + Math.floor(i / 2) * 0.38,
          0.51,
          0.392,
        );
      ['bread', 'carrot', 'cheese', 'apple'].forEach((id, i) => {
        const x = -0.76 + i * 0.49;
        add('drum', i % 2 ? 0xffe6bb : 0x693625, x, 0.923, 0.14, 0.477, 0.051, 0.477);
        put(id, x, 0.947, 0.14, 0.43, 0.448);
      });
      for (let i = 0; i < 8; i++) {
        const x = i * 0.31 - 1.09;
        add('cone', i % 2 ? 0xffeed0 : 0xac2c40, x, 1.94, 1, 0.33, 0.23, 0.15, Math.PI);
      }
    } else if (kind === 'smithing') {
      crate(-1.82, -0.68, 1.36);
      put('iron_bar', -1.82, 0.5, -0.68, 0.56, 0.776);
      put('gold_bar', 0.54, 1.71, 0.39, 0.33);
      put('bronze_bar', -0.5, 1.71, 0.39, 0.33);
      for (const s of sides) {
        beam(iron, s * 1.01, 0.9, 0.79, 0.19, 1.81, 0.22);
        for (let i = 0; i < 3; i++) beam(brass, s * 1.01, 0.281 + i * 0.664, 0.79, 0.231, 0.073, 0.263);
      }
    } else if (kind === 'herblore') {
      for (const s of sides) {
        beam(oak, -1.45 + s * 1.24, 1.23, -1.42, 0.16, 2.46, 0.17);
        add('gem', brass, -1.45 + s * 1.24, 2.56, -1.42, 0.32, 0.52, 0.32);
      }
      const goods = [
        'bird_nest_potion_i',
        'garum_herb',
        'melee_evasion_potion_i',
        'mantalyme_herb',
        'barrier_touch_potion_i',
        'lemontyle_herb',
        'ranged_assistance_potion_i',
        'melee_accuracy_potion_i',
      ];
      for (let i = -3; i <= 3; i++)
        beam(i % 2 ? 0x547065 : 0x48655b, -1.45 + i * 0.33, 1.24, -1.784, 0.321, 2.19, 0.103);
      beam(oak, -1.45, 2.35, -1.413, 2.86, 0.153, 0.819);
      beam(brass, -1.45, 2.383, -0.995, 2.71, 0.041, 0.044);
      for (let row = 0; row < 2; row++) {
        const y = 0.71 + row * 0.94;
        beam(cedar, -1.45, y, -1.42, 2.74, 0.15, 0.71);
        for (let i = 0; i < 4; i++) {
          const x = -2.3 + i * 0.57;
          put(goods[row * 4 + i], x, y + 0.075, -1.42, 0.58, 0.524);
          beam(0xffdfaf, x, y, -1.045, 0.238, 0.101, 0.023);
          beam(oak, x, y, -1.028, 0.146, 0.024, 0.017);
        }
      }
    } else if (kind === 'pier') {
      crate(0.83, -1.61, 1.08);
      put('raw_trout', 0.83, 0.51, -1.68, 0.48);
      put('raw_sardine', 0.83, 0.64, -1.38, 0.38);
    } else if (kind === 'lumber') {
      // A covered rack in the strip beside the windmill keeps Cider Walk clear.
      for (const s of sides) {
        beam(oak, -18 + s * 0.602, 0.166, 4, 0.121, 0.204, 2.858);
        beam(oak, -18, 0.866, 4 + s * 1.272, 0.122, 1.664, 0.149);
        beam(0x94704e, -18 + s * 0.359, 1.571, 4, 0.866, 0.107, 2.987, -s * 0.447);
      }
      beam(cedar, -18, 0.299, 4, 1.357, 0.108, 2.632);
      put('oak_logs', -18, 0.349, 3.366, 0.979, 1.076);
      put('normal_logs', -18, 0.349, 4.573, 1.046, 1.112);
    } else if (kind === 'mine') {
      // Timbered adit and narrow gauge tracks at the quarry face.
      const x = 17.3,
        z = -18.95;
      beam(0x221e2c, x, 1.69, z, 3.7, 2.91, 0.38);
      for (const s of sides) {
        beam(oak, x + s * 1.7, 1.81, z + 0.22, 0.43, 3.42, 0.54);
        beam(cedar, x + s * 1.23, 2.68, z + 0.47, 0.31, 1.58, 0.28, -s * 0.81);
        beam(iron, x + s * 0.46, 0.51, z + 2.35, 0.1, 0.12, 4.4);
        beam(brass, x + s * 1.69, 2.27, z + 0.61, 0.31, 0.53, 0.31);
        add('roof', iron, x + s * 1.69, 2.64, z + 0.61, 0.67, 0.39, 0.59);
      }
      for (let i = 0; i < 7; i++) beam(oak, x, 0.41, z + 0.45 + i * 0.64, 1.53, 0.1, 0.21);
      beam(cedar, x, 3.41, z + 0.24, 4.52, 0.41, 0.64);
      beam(iron, x, 1.08, z + 2.61, 1.26, 0.73, 1.48);
      beam(0x73717b, x, 1.426, z + 2.61, 1.382, 0.101, 1.624);
      for (const s of sides) {
        beam(cedar, x, 1.13, z + 2.61 + s * 0.745, 1.191, 0.401, 0.069);
        for (const t of sides) {
          beam(iron, x + s * 0.441, 1.11, z + 2.61 + t * 0.774, 0.09, 0.498, 0.079);
          add('drum', oak, x + s * 0.61, 0.76, z + 2.61 + t * 0.43, 0.53, 0.2, 0.53, Math.PI / 2);
          add('drum', brass, x + s * 0.732, 0.76, z + 2.61 + t * 0.43, 0.2, 0.077, 0.2, Math.PI / 2);
        }
      }
      put('copper_ore', x, 1.4, z + 2.54, 0.67);
    }
  });
}
