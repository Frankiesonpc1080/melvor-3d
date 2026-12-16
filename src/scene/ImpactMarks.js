import * as T from 'three';

// Project the mark onto the actual tree or the fractured face of the ore.
// Cast only on the first strike. Subsequent strokes reveal more triangles.
function scar(surface, hero, mine) {
  surface.updateWorldMatrix(true, false);
  const facing = hero.root.position.clone().sub(hero.lookTarget).setY(0).normalize();
  const center = hero.lookTarget.clone().addScaledVector(facing, 1.5);
  center.y += mine ? 0.712 : 0.772;
  const rise = mine ? 0.62 : 0;
  center.y += 1.5 * rise;
  const ray = new T.Raycaster(center.clone(), facing.clone().negate().setY(-rise).normalize(), 0, 2.3);
  const points = [],
    colors = [],
    ends = [];
  const hits = [];
  function sample(x, y) {
    if (mine) ray.ray.origin.set(center.x + x * facing.z, center.y + y, center.z - x * facing.x);
    else {
      // Wrap split bark round the curved trunk, including both exposed edges.
      const a = Math.atan2(facing.x, facing.z) + 8.5 * x;
      ray.ray.direction.set(-Math.sin(a), 0, -Math.cos(a));
      ray.ray.origin
        .copy(hero.lookTarget)
        .setY(center.y + y)
        .addScaledVector(ray.ray.direction, -1);
    }
    hits.length = 0;
    ray.intersectObject(surface, false, hits);
    if (!hits.length) return null;
    return surface.worldToLocal(hits[0].point.addScaledVector(ray.ray.direction, -0.011));
  }
  function strip(a, b, width, color) {
    const dx = b[0] - a[0],
      dy = b[1] - a[1],
      d = Math.hypot(dx, dy);
    const u = (-dy / d) * width,
      v = (dx / d) * width;
    const c = new T.Color(color);
    const n = Math.ceil(d / 0.031);
    let prev = null;
    for (let i = 0; i <= n; i++) {
      const x = a[0] + (dx * i) / n,
        y = a[1] + (dy * i) / n;
      const f = sample(x + u, y + v),
        g = sample(x - u, y - v);
      if (f && g && prev && prev[0].distanceToSquared(f) < 0.025 && prev[1].distanceToSquared(g) < 0.025) {
        for (const p of [f, g, prev[0], prev[0], g, prev[1]]) {
          points.push(p.x, p.y, p.z);
          colors.push(c.r, c.g, c.b);
        }
      }
      prev = f && g ? [f, g] : null;
    }
  }
  const paths = mine
    ? [
        [
          [-0.13, 0.13],
          [-0.044, 0.084],
          [0, 0],
          [0.091, -0.088],
          [0.16, -0.05],
        ],
        [
          [-0.29, -0.068],
          [-0.198, 0.018],
          [-0.117, -0.032],
          [0, 0],
          [0.048, 0.124],
          [0.116, 0.181],
        ],
        [
          [-0.044, 0.084],
          [-0.091, 0.22],
          [-0.188, 0.264],
        ],
        [
          [0.091, -0.088],
          [0.036, -0.213],
          [0.126, -0.277],
        ],
        [
          [0.16, -0.05],
          [0.237, 0.054],
          [0.346, 0.071],
        ],
        [
          [-0.117, -0.032],
          [-0.11, -0.166],
          [-0.253, -0.255],
        ],
      ]
    : [
        [
          [-0.118, 0.018],
          [0, -0.021],
          [0.122, 0.01],
        ],
        [
          [-0.17, -0.04],
          [0, -0.052],
          [0.16, -0.015],
        ],
        [
          [-0.19, 0.061],
          [0.068, 0.015],
          [0.159, 0.042],
        ],
        [
          [-0.178, -0.051],
          [0.033, -0.099],
          [0.136, -0.056],
        ],
        [
          [-0.16, 0.098],
          [0.036, 0.041],
          [0.171, 0.077],
        ],
        [
          [-0.128, -0.104],
          [0.018, -0.119],
          [0.121, -0.097],
        ],
      ];
  for (const path of paths) {
    for (let i = 1; i < path.length; i++) {
      const a = path[i - 1],
        b = path[i];
      strip(a, b, mine ? 0.016 : 0.029, mine ? 0x1d1528 : 0xf7c682);
      const offset = mine ? 0.021 : -0.022;
      strip([a[0], a[1] + offset], [b[0], b[1] + offset], mine ? 0.007 : 0.012, mine ? 0xffedba : 0x451d17);
    }
    ends.push(points.length / 3);
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(points, 3));
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  const mesh = new T.Mesh(geometry, new T.MeshBasicMaterial({ side: T.DoubleSide, vertexColors: true }));
  mesh.raycast = () => {};
  surface.add(mesh);
  return { mesh, ends };
}

export class ImpactMarks {
  constructor(world) {
    this.world = world;
    this.chunks = new T.InstancedMesh(
      new T.DodecahedronGeometry(0.1),
      new T.MeshStandardMaterial({ flatShading: true }),
      8,
    );
    this.chunks.frustumCulled = false;
    this.chunks.count = 0;
    this.pivot = new T.Object3D();
    this.origin = new T.Vector3();
    this.material = new T.Color();
    this.age = 1;
    world.scene.add(this.chunks);
  }
  update(hero, mode, hit, point, dt) {
    const mine = mode === 'mining';
    const working = mine || mode === 'woodcutting';
    if (this.surface && (!working || this.target.distanceToSquared(hero.lookTarget) > 0.001)) {
      const mesh = this.mark.mesh;
      mesh.removeFromParent();
      mesh.geometry.dispose();
      mesh.material.dispose();
      this.surface = null;
      this.mark = null;
    }
    if (working && hit) {
      if (!this.surface) {
        const list = mine ? this.world.oreMeshes : this.world.treeMeshes;
        const entry = Array.from(list.values()).find(
          (e) => e.group.position.distanceToSquared(hero.lookTarget) < 0.001,
        );
        if (!entry) return;
        this.target = hero.lookTarget.clone();
        this.surface = mine ? entry.rockBody : entry.group.children[0];
        this.mark = scar(this.surface, hero, mine);
        this.strikes = 0;
      }
      const { mesh, ends } = this.mark;
      mesh.geometry.setDrawRange(0, ends[this.strikes++ % ends.length]);
      if (mine) {
        this.age = 0;
        this.origin.copy(point);
        this.floor = hero.root.position.y + 0.04;
        this.bearing = hero.root.rotation.y;
        this.chunks.count = 8;
        for (let i = 0; i < 8; i++) {
          const color = this.surface.geometry.attributes.color;
          this.material.fromBufferAttribute(color, Math.floor(((i + 0.5) * color.count) / 8));
          this.chunks.setColorAt(i, this.material);
        }
        this.chunks.instanceColor.needsUpdate = true;
      }
    }
    if (!this.chunks.count) return;
    this.age += dt;
    const u = this.age / 0.681;
    if (u >= 1 || !working) {
      this.chunks.count = 0;
      return;
    }
    const p = this.pivot;
    for (let i = 0; i < 8; i++) {
      const a = this.bearing + 2.46 * i;
      const r = (0.47 + 0.497 * u) * (1 + 0.213 * Math.cos(i));
      const y = this.origin.y + u * (0.91 + Math.sin(i) * 0.35 - 2.93 * u);
      p.position.set(
        this.origin.x + r * Math.sin(a),
        Math.max(this.floor, y),
        this.origin.z + r * Math.cos(a),
      );
      p.rotation.set(i + u * 6, u * 8, i * 3);
      p.scale.set(1, 0.67, 1.13).multiplyScalar((0.91 + 0.37 * Math.sin(i)) * (1 - u * u));
      p.updateMatrix();
      this.chunks.setMatrixAt(i, p.matrix);
    }
    this.chunks.instanceMatrix.needsUpdate = true;
  }
}
