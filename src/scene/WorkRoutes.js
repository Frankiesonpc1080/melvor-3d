import { onStreet } from './IslandStreets.js';
import { lamps } from './GardenPaths.js';
import { meadowTrees } from './Meadow.js';
import { yards } from './StationGrowth.js';
import { agilityHeight } from './AgilityCourse.js';
import { Vector3 } from 'three';

// Half-unit cells on the main island, with a blocked margin around the shore.
const half = 67,
  size = 2 * half + 1,
  count = size * size;
const cell = (x, z) => half + Math.round(x * 2) + size * (half + Math.round(z * 2));
const xAt = (i) => ((i % size) - half) / 2;
const zAt = (i) => (Math.floor(i / size) - half) / 2;
const maps = new WeakMap();
const prev = new Int16Array(count),
  cost = new Uint32Array(count);
let terrain;
const steps = [1, -1, size, -size, size + 1, size - 1, 1 - size, -size - 1];

function obstacles(world) {
  const lots = Math.min(10, world.occupied?.length ?? 0);
  const cached = maps.get(world);
  if (cached?.lots === lots) return cached.blocked;
  const blocked = new Uint8Array(count);
  for (let i = 0; i < count; i++) if (xAt(i) ** 2 + zAt(i) ** 2 > 32 ** 2) blocked[i] = 1;
  function mark(x, z, w, h = w, round = false) {
    for (let u = Math.ceil(2 * (x - w)); u <= 2 * (x + w); u++) {
      for (let v = Math.ceil(2 * (z - h)); v <= 2 * (z + h); v++) {
        if (!round || ((u / 2 - x) / w) ** 2 + ((v / 2 - z) / h) ** 2 <= 1) blocked[cell(u / 2, v / 2)] = 1;
      }
    }
  }
  for (const [id, { home }] of world.residents) {
    // Leave a walkable strip between the south cottages for the park path.
    mark(home.x, home.z, id === 'shop' || id === 'combat' ? 1.9 : 2.04, 2.04);
  }
  for (const { basePos } of world.treeMeshes.values()) mark(basePos.x, basePos.z, 0.84, 0.84, true);
  for (const { group } of world.oreMeshes.values()) mark(group.position.x, group.position.z, 1.1, 1.02, true);
  for (let i = 0; i < lots; i++) {
    const [x, z, k] = world.occupied[i];
    mark(x, z, k + 0.31);
  }
  // Only the solid parts of stations block movement. Leave the working sides,
  // open arenas and the narrow central walk through the market accessible.
  const footprints = {
    cooking: [1.32, 1.12],
    firemaking: [1.32, 1.12],
    smithing: [1.1, 0.6],
    fletching: [0.95, 1.34],
    crafting: [1.18, 0.99],
    bank: [1.24, 0.88],
    shop: [1.48, 1.02],
    thieving: [1.45, 1.25],
    runecrafting: [1.41, 1.41, true],
    prayer: [1.28, 1.28, true],
    herblore: [1.46, 1.23],
    summoning: [1.96, 1.96, true],
    astrology: [2.51, 2.51, true],
    agility: [1.58, 3.49],
  };
  for (const [id, dimensions] of Object.entries(footprints)) {
    const p = world.stations.get(id);
    if (p) mark(p.x, p.z, ...dimensions);
  }
  for (const [x, z] of lamps) mark(x, z, 0.55, 0.55, true);
  for (const bounds of world.playground?.footprints ?? []) mark(...bounds);
  for (const [x, z, r] of world.streams?.obstacles ?? []) mark(x, z, r, r, true);
  for (const [x, z] of meadowTrees) mark(x, z, 0.62, 0.62, true);
  mark(-16, 4, 1.49, 1.49, true); // Windmill
  mark(0, 0, 2.08, 2.08, true); // Wayfinder plinth
  mark(0, -22, 1.06, 1.54); // Observatory stairway
  for (const [x, , z, , size = 1] of Object.values(yards)) mark(x, z, 0.74 * size);
  mark(5.2, 4.5, 1.48, 1.35); // Forge behind the anvil
  mark(-10, 17.7, 1.9, 1.75); // Town hall
  mark(-23, 20, 5.65, 5.2, true); // Tide pool
  mark(-22, 1.2, 3.23, 4.49); // Farm entrance is handled below
  mark(-22, 7.2, 1.7, 1.56);
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    mark(18 + 6 * Math.cos(a), 16 + 6 * Math.sin(a), i === 11 ? 1.73 : 0.76);
  }
  maps.set(world, { blocked, lots });
  return blocked;
}

// A manual step or a station right beside a prop can round into a blocked
// square. Use its closest open neighbour without moving the real destination.
function nearest(blocked, p) {
  const i = cell(p.x, p.z);
  if (blocked[i] === 0) return i;
  let best,
    distance = Infinity;
  for (let j = 0; j < count; j++)
    if (!blocked[j]) {
      const d = (p.x - xAt(j)) ** 2 + (p.z - zAt(j)) ** 2;
      if (d < distance) {
        distance = d;
        best = j;
      }
    }
  return best;
}

function bends(blocked, from, to) {
  const start = nearest(blocked, from),
    end = nearest(blocked, to);
  // Prefer the paved lane but allow short cuts across open ground to a
  // tree, vein or the side of a workbench. Sample the street plan only once.
  terrain ??= Uint8Array.from({ length: count }, (_, i) => (onStreet(xAt(i), zAt(i), -0.06) ? 1 : 2));
  // Test the exact approaches, since rounding a long diagonal to a nearby
  // cell can otherwise clip a corner of a cottage near the destination.
  function clear(a, b) {
    const p = a === end && a === cell(to.x, to.z) ? to : null;
    const q = b === start && b === cell(from.x, from.z) ? from : null;
    const x = p?.x ?? xAt(a),
      z = p?.z ?? zAt(a);
    const dx = (q?.x ?? xAt(b)) - x,
      dz = (q?.z ?? zAt(b)) - z;
    const n = Math.ceil(8 * Math.max(Math.abs(dx), Math.abs(dz)));
    let weight = 0;
    for (let j = 1; j < n; j++) {
      const k = cell(x + (dx * j) / n, z + (dz * j) / n);
      if (blocked[k]) return false;
      weight += terrain[k];
    }
    return (Math.hypot(dx, dz) * 10 * weight) / Math.max(1, n - 1) <= (cost[a] - cost[b]) * 1.08 + 6;
  }
  if (start === end) return [];
  prev.fill(-1);
  cost.fill(0xffffffff);
  prev[start] = start;
  cost[start] = 0;
  // Dijkstra with integer distance buckets (5 per half step, 7 diagonal).
  const queue = [[start]];
  for (let d = 0; d < queue.length && d < cost[end]; d++) {
    if (!queue[d]) continue;
    for (const p of queue[d]) {
      if (cost[p] !== d) continue;
      for (const step of steps) {
        const q = p + step;
        if (blocked[q]) continue;
        const diagonal = Math.abs(step) > 1 && Math.abs(step) !== size;
        if (diagonal) {
          const row = Math.sign(step) * size;
          if (blocked[p + row] || blocked[q - row]) continue;
        }
        const distance = d + (diagonal ? 7 : 5) * terrain[q];
        if (distance >= cost[q]) continue;
        cost[q] = distance;
        prev[q] = p;
        (queue[distance] ??= []).push(q);
      }
    }
  }
  if (prev[end] < 0) return [];
  // Trace backwards and skip every grid step with an unobstructed shortcut.
  const corners = [];
  for (let i = end; i !== start;) {
    let next = prev[i];
    while (next !== start && clear(i, prev[next])) next = prev[next];
    if (next !== start) corners.push(next);
    i = next;
  }
  return corners.reverse();
}

// The curved roof stands 2.88 units above the stone terrace.
export function observatoryHeight(x, z) {
  if (Math.hypot(x, z + 25.5) <= 2.35) return 3.98;
  if (Math.abs(x) < 0.85 && z <= -20.15 && z > -23.45) return 1.1 + 2.88 * Math.min(1, (-z - 20.15) / 3);
}

function entrance(p) {
  if (agilityHeight(p.x, p.z) != null) return new Vector3(-26.5, 0.05, -0.32);
  if (observatoryHeight(p.x, p.z) != null) return new Vector3(0, 1.1, -20.15);
  if (Math.abs(p.x + 22) < 0.4 && p.z > -3.5 && p.z < 5.4) return new Vector3(-22, 0.05, -3.5);
  if (p.z > 17.2 && p.x < -18.2 && Math.abs(p.x + p.z + 1) < 1.64) return new Vector3(-18, 0.45, 17);
}

function ground(x, z) {
  const raised = observatoryHeight(x, z) ?? agilityHeight(x, z);
  if (raised != null) return raised;
  const summit = Math.hypot(x, z + 25.5);
  if (summit < 7.25) return Math.max(0.05, 1.1 * Math.min(1, (7.25 - summit) / 1.75));
  if (Math.hypot(x + 18, z + 14) < 11) return 0.275;
  if (Math.hypot(x - 18, z + 14) < 11) return 0.355;
  return 0.05;
}

// Anchor a visitor's approach on walkable ground even if a friend is on a roof or ride.
export function nearbyStand(world, p) {
  const cellId = nearest(obstacles(world), p);
  const x = xAt(cellId), z = zAt(cellId);
  return new Vector3(x, ground(x, z), z);
}

// Keep the long, level part of an approach at ground height. Start stepping
// up at the foot of a mound, rather than levitating towards the last waypoint.
function graded(from, route, to) {
  const points = [];
  let a = from;
  for (const b of [...route, to]) {
    const dx = b.x - a.x,
      dz = b.z - a.z;
    const n = Math.ceil(Math.hypot(dx, dz) * 2);
    let level = ground(a.x, a.z);
    for (let j = 1; j <= n; j++) {
      const x = a.x + (dx * j) / n,
        z = a.z + (dz * j) / n,
        y = ground(x, z);
      if (Math.abs(y - level) < 0.12) continue;
      if (j > 2 && (!points.length || Math.hypot(x - points.at(-1).x, z - points.at(-1).z) > 1.2)) {
        points.push(new Vector3(x - dx / n, level, z - dz / n));
      }
      if (j < n) points.push(new Vector3(x, y, z));
      level = y;
    }
    if (b !== to) points.push(b);
    a = b;
  }
  return points;
}

// The caller owns the final working position and facing. Return only waypoints.
export function workRoute(world, from, to) {
  const exit = entrance(from),
    entry = entrance(to);
  if (exit && entry?.equals(exit)) return [];
  const map = obstacles(world);
  const route = [];
  if (exit) {
    route.push(exit);
    if (exit.z === 17) route.push(new Vector3(-17.25, 0.05, 16.25));
  }
  for (const i of bends(map, exit || from, entry || to)) {
    const x = xAt(i),
      z = zAt(i);
    route.push(new Vector3(x, ground(x, z), z));
  }
  if (entry) {
    if (entry.z === 17) route.push(new Vector3(-17.25, 0.05, 16.25));
    route.push(entry);
  }
  return graded(from, route, to);
}
