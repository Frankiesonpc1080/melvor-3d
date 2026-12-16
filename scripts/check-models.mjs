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

const { settleTown, townLots } = await import('../src/scene/Workshops.js');
const town = new T.Group(),
  lots = new T.Group();
town.add(lots);
const envelope = new T.Box3();
check('Township', TOWNSHIP_BUILDINGS, ({ id }) => {
  settleTown(lots, { [id]: 1 });
  const lot = lots.children[0];
  assert.equal(lot.children[0].userData.interact.skill, 'township');
  envelope.union(new T.Box3().setFromBufferAttribute(lot.children[0].geometry.attributes.position));
  return lot;
});

// Reserve the largest footprint at each site across all possible unlock orders.
const sites = townLots.map(([x, z, k]) =>
  envelope.clone().applyMatrix4(new T.Matrix4().makeScale(k, k, k).setPosition(x, 0, z)),
);
for (const [i, site] of sites.entries()) {
  for (let j = 0; j < i; j++) assert(!site.intersectsBox(sites[j]), 'Overlapping lots ' + j + ' and ' + i);
}
