// Run with Node 22.15+ from any directory. No browser or server required.
import { strict as assert } from 'node:assert';
import { createHash } from 'node:crypto';
import { registerHooks } from 'node:module';
import { ITEMS, MONSTERS, TOWNSHIP_BUILDINGS } from '../src/data/gameData.js';

registerHooks({
  resolve(specifier, context, next) {
    if (specifier !== 'three') return next(specifier, context);
    return { url: new URL('../vendor/three/three.module.js', import.meta.url).href, shortCircuit: true };
  },
});
const T = await import('three');
const { itemModel } = await import('../src/scene/ItemModels.js');
const { EnemyBuilder } = await import('../src/scene/EnemyBuilder.js');

function check(family, entries, build) {
  const seen = new Map();
  let minimum = Infinity;
  for (const entry of entries) {
    const label = entry.name + ' (' + entry.id + ')';
    const model = build(entry);
    model.updateMatrixWorld(true);
    const bounds = new T.Box3().setFromObject(model, true);
    const center = bounds.getCenter(new T.Vector3());
    const extent = bounds.getSize(new T.Vector3()).length();
    assert(Number.isFinite(extent) && extent > 0, 'Empty or invalid model for ' + label);

    // Match render-sprites' unposed cloud comparison, ignoring colours,
    // uniform scale, translation, tessellation order and duplicated vertices.
    const point = new T.Vector3();
    const points = new Set();
    let triangles = 0;
    model.traverse((part) => {
      if (!part.isMesh) return;
      const pos = part.geometry.attributes.position;
      triangles += (part.geometry.index?.count ?? pos.count) / 3;
      for (let i = 0; i < pos.count; i++) {
        point
          .fromBufferAttribute(pos, i)
          .applyMatrix4(part.matrixWorld)
          .sub(center)
          .multiplyScalar(1000 / extent)
          .round();
        const key = (point.x * 2048 + point.y) * 2048 + point.z;
        if (!Number.isFinite(key)) throw Error('Invalid vertex in ' + label);
        points.add(key);
      }
    });
    assert(Number.isInteger(triangles) && triangles >= 100, label + ' has ' + triangles + ' triangles');
    minimum = Math.min(minimum, triangles);
    const signature = createHash('sha256').update(Float64Array.from(points).sort()).digest('hex');
    assert(!seen.has(signature), 'Shared geometry for ' + seen.get(signature) + ' and ' + label);
    seen.set(signature, label);
  }
  assert(seen.size, 'No ' + family + ' tested');
  console.log(family + ' · ' + seen.size + ' distinct meshes · ' + minimum + ' triangles minimum');
}

check('Items', Object.values(ITEMS), itemModel);
const enemy = new EnemyBuilder(new T.Scene());
check('Monsters', MONSTERS, (entry) => {
  enemy.setEnemy(entry.id, entry);
  return enemy.root.children[0];
});

const { settleTown, townLots, townHit, cullTown } = await import('../src/scene/Workshops.js');
const town = new T.Group(),
  lots = new T.Group();
town.position.set(-10, 0.05, 22.5);
town.add(lots);
const envelope = new T.Box3();
check('Township', TOWNSHIP_BUILDINGS, ({ id }) => {
  settleTown(lots, { [id]: 1 });
  const batch = lots.children[0];
  assert(batch.isInstancedMesh && batch.count === 1);
  assert.equal(townHit({ object: batch, instanceId: 0 }).building, id);
  envelope.union(new T.Box3().setFromBufferAttribute(batch.geometry.attributes.position));
  return new T.Mesh(batch.geometry, batch.material);
});

// Reserve the largest footprint at each site across all possible unlock orders.
const sites = townLots.map(([x, z, k]) =>
  envelope.clone().applyMatrix4(new T.Matrix4().makeScale(k, k, k).setPosition(x, 0, z)),
);
for (const [i, site] of sites.entries()) {
  for (let j = 0; j < i; j++) assert(!site.intersectsBox(sites[j]), 'Overlapping lots ' + j + ' and ' + i);
}

// Interleave purchases so that copies in each batch have non-contiguous addresses.
const counts = Object.fromEntries(TOWNSHIP_BUILDINGS.map(({ id, maxBuilt }) => [id, maxBuilt]));
const order = [];
for (let i = 0; i < Math.max(...Object.values(counts)); i++) {
  for (const { id, maxBuilt } of TOWNSHIP_BUILDINGS) if (i < maxBuilt) order.push(id);
}
assert(order.length <= townLots.length);
const [first, second] = order;
const purchases = [first, second];
const owned = { [first]: 1, [second]: 1 };
settleTown(lots, owned, purchases);
const unchanged = lots.children.find((mesh) => mesh.userData.building === second);
const version = unchanged.instanceMatrix.version;
owned[first]++;
purchases.push(first);
settleTown(lots, owned, purchases);
assert.deepEqual(lots.userData.ids, purchases);
assert.equal(unchanged.instanceMatrix.version, version);
assert.equal(townHit({ object: unchanged, instanceId: 0 }).lotIndex, 1);
settleTown(lots, counts, order);
const ids = lots.userData.ids;
assert.deepEqual(ids, order);
settleTown(lots, { ...counts }, [...order]);
assert.equal(lots.userData.ids, ids);
assert.equal(lots.children.length, TOWNSHIP_BUILDINGS.length);
town.updateMatrixWorld(true);
const visited = new Set(),
  matrix = new T.Matrix4();
for (const batch of lots.children) {
  assert.equal(batch.count, counts[batch.userData.building]);
  for (let i = 0; i < batch.count; i++) {
    const { lotIndex, building } = townHit({ object: batch, instanceId: i });
    assert.equal(building, order[lotIndex]);
    visited.add(lotIndex);
    batch.getMatrixAt(i, matrix);
    matrix.premultiply(batch.matrixWorld);
    const [x, z, scale] = townLots[lotIndex];
    const pos = new T.Vector3().setFromMatrixPosition(matrix);
    assert(pos.distanceTo(new T.Vector3(x, 0.05, z)) < 1e-4);
    assert(Math.abs(matrix.elements[0] - scale) < 1e-5);
  }
}
assert.equal(visited.size, order.length);
const [x, z] = townLots[0];
const ray = new T.Raycaster(new T.Vector3(x, 10, z), new T.Vector3(0, -1, 0));
assert.equal(townHit(ray.intersectObject(lots, true)[0]).lotIndex, 0);
assert.equal(townHit({ object: town }), null);
const drawn = () => lots.children.reduce((n, batch) => n + batch.count, 0);
const camera = new T.PerspectiveCamera(55, 1, 0.1, 1000);
const [lastX, lastZ] = townLots[order.length - 1];
camera.position.set(lastX, 8, lastZ);
camera.lookAt(lastX, 0, lastZ);
const sun = new T.Vector3(1, 0.5, 0.1).normalize();
cullTown(lots, camera, sun);
assert(drawn() > 0 && drawn() < visited.size / 10);
ray.ray.origin.copy(camera.position);
assert.equal(townHit(ray.intersectObject(lots, true)[0]).lotIndex, order.length - 1);
camera.position.set(-10, 400, 110);
camera.lookAt(-10, 0, 110);
cullTown(lots, camera, sun.negate());
assert.equal(drawn(), visited.size);
settleTown(lots, {});
assert.equal(lots.children.length, 0);
console.log('Township · ' + visited.size + ' separate, selectable lots');
