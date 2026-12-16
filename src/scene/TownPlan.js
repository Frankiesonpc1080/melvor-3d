import { TOWNSHIP_BUILDINGS } from '../data/gameData.js';

// The original high street faces the town hall. New land grows outwards from
// the footbridge, filling the nearest connected block before starting another.
const highStreet = [
  [-11.53, 20.73, 0.82],
  [-7.96, 20.73, 0.73],
  [-13.46, 20.73, 0.79],
  [-6.26, 20.73, 0.7],
  [-11.53, 22.99, 0.86],
  [-8.15, 22.99, 0.78],
  [-13.46, 22.99, 0.77],
  [-8.27, 25.18, 0.75],
  [-11.53, 25.18, 0.77],
  [-13.46, 25.18, 0.76],
];
export const streetSize = highStreet.length;
export const townLots = highStreet.slice();
export const districts = [];
const offsets = [];
for (let z = -10; z <= 10; z += 4)
  for (let x = -10; x <= 10; x += 4) {
    if (Math.abs(x) > 2 || Math.abs(z) > 2) offsets.push([x, z]);
  }
offsets.sort(([x, z], [a, b]) => Math.abs(x) + z - Math.abs(a) - b);
export const districtSize = offsets.length;
const max = TOWNSHIP_BUILDINGS.reduce((sum, b) => sum + b.maxBuilt, 0);
const rows = Math.ceil((max - streetSize) / districtSize / 9);
for (let j = 0; j < rows; j++)
  for (let i = -4; i <= 4; i++) districts.push({ x: -10 + i * 24, z: 52 + 24 * j });
districts.sort((a, b) => Math.hypot(a.x + 10, a.z - 40) - Math.hypot(b.x + 10, b.z - 40));
districts.length = Math.ceil((max - streetSize) / districtSize);
for (const { x, z } of districts) {
  for (const [dx, dz] of offsets) townLots.push([x + dx, z + dz, 1.08]);
}

// Counts are authoritative, including in saves from before build order was recorded.
export function buildingOrder(buildings, order = []) {
  const left = { ...buildings },
    ids = [];
  if (Array.isArray(order))
    for (const id of order) {
      if (ids.length === townLots.length) break;
      if (Object.hasOwn(left, id) && left[id] > 0) {
        ids.push(id);
        left[id]--;
      }
    }
  for (const [id, count] of Object.entries(left)) {
    for (let i = 0; i < count && ids.length < townLots.length; i++) ids.push(id);
  }
  return ids;
}

export function districtCount(count) {
  return Math.max(0, Math.ceil((count - streetSize) / districtSize));
}

export function districtName(index) {
  if (index < 0) return 'High Street';
  const names = ['Willow', 'Rowan', 'Heather', 'Alder', 'Poppy', 'Clover', 'Birch', 'Maple', 'Holly'];
  return (
    names[index % names.length] +
    ' ' +
    ['Quay', 'Green', 'Square', 'Market', 'Gardens', 'Lane', 'Court', 'Heights'][
      Math.floor(index / names.length)
    ]
  );
}

// Road intersections are on a four-unit grid. Within each row of districts
// the way back to the central avenue is always clear.
export function walkTown(pos, next, active, lots) {
  const land = (x, z) => {
    if (Math.hypot(x, z) <= 33) return true;
    if (!active.length) return false;
    if (z >= 28 && z <= 41 && Math.abs(x + 10) < 1.48) return true;
    return (
      active.some((d) => Math.abs(x - d.x) <= 12 && Math.abs(z - d.z) <= 12) &&
      [
        [-0.4, 0],
        [0.4, 0],
        [0, -0.4],
        [0, 0.4],
      ].every(([dx, dz]) => active.some((d) => Math.abs(x + dx - d.x) <= 12 && Math.abs(z + dz - d.z) <= 12))
    );
  };
  function clear(x, z) {
    if (!land(x, z)) return false;
    if (z >= 40) {
      const dx = Math.abs((Math.abs(x + 10) % 4) - 2),
        dz = Math.abs((z % 4) - 2);
      // Keep to streets, including around the plaza planters and vacant gardens.
      return dx > 1.37 || dz > 1.37;
    }
    if (Math.abs(x + 7.56) < 1.44 && Math.abs(z - 27.2) < 0.5) return false;
    if (z > 19 && z < 27) {
      for (let i = 0; i < Math.min(lots.length, streetSize); i++) {
        const [lx, lz, k] = lots[i];
        if (Math.abs(x - lx) < k + 0.27 && Math.abs(z - lz) < k + 0.27) return false;
      }
    }
    return true;
  }
  if (!clear(next.x, pos.z)) next.x = pos.x;
  if (!clear(next.x, next.z)) next.z = pos.z;
}

// Guide a returning player along the roads, never straight across open water.
export function townExit(pos, target, waypoint) {
  if (pos.z < 26) {
    if (target.z < 19 && pos.z > 19.55 && Math.abs(pos.x + 10) < 1.15) return waypoint.set(-9.9, 0.05, 19.5);
    return null;
  }
  if (pos.z >= 40) {
    const streetX = Math.round((pos.x + 10) / 4) * 4 - 10;
    const streetZ = pos.z < 40.7 ? 40.5 : Math.max(44, Math.round(pos.z / 4) * 4);
    if (Math.abs(pos.x + 10) > 0.1) {
      if (Math.abs(pos.z - streetZ) > 0.1) {
        if (Math.abs(pos.x - streetX) > 0.1) return waypoint.set(streetX, 0.05, pos.z);
        return waypoint.set(streetX, 0.05, streetZ);
      }
      return waypoint.set(-10, 0.05, streetZ);
    }
  }
  if (pos.z > 31 || Math.abs(pos.x + 10) < 2) return waypoint.set(-10, 0.08, 25.9);
  return null;
}
