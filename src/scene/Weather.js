import * as T from 'three';

// A feathered, scalloped alpha mask for banks of mist. No per-frame texture uploads.
function wispMask() {
  const w = 128,
    h = 32,
    pixels = new Uint8Array(w * h * 4);
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const x = (i / (w - 1)) * 2 - 1,
        y = (j / (h - 1)) * 2 - 1;
      const v = (y + 0.13 * Math.sin(x * 7) + 0.08 * Math.cos(x * 13)) * (1.46 + 0.26 * Math.sin(x * 15));
      const density = Math.max(0, 1 - x * x - v * v);
      pixels.set([255, 255, 255, Math.round(255 * density ** 2)], 4 * (i + j * w));
    }
  const tex = new T.DataTexture(pixels, w, h);
  tex.magFilter = tex.minFilter = T.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

function surface(x, z) {
  if (Math.hypot(x + 23, z - 20) < 4.76) return 0.204;
  if (Math.hypot(x, z + 25.5) < 5.4) return 1.12;
  if (Math.hypot(x - 18, z - 16) < 6) return 0.16;
  if (Math.hypot(x + 18, z + 14) < 10.6) return 0.29;
  if (Math.hypot(x - 18, z + 14) < 10.6) return 0.37;
  return 0.067;
}

export function weather(scene) {
  const count = 1950;
  const material = (color, extras = {}) =>
    new T.MeshBasicMaterial({ color, transparent: true, depthWrite: false, ...extras });
  const drops = new T.BufferAttribute(new Float32Array(count * 6), 3).setUsage(T.DynamicDrawUsage);
  const streaks = new T.LineSegments(
    new T.BufferGeometry().setAttribute('position', drops),
    new T.LineBasicMaterial({ color: 0xc6edff, transparent: true, depthWrite: false }),
  );
  streaks.name = 'Rain';
  const splashes = new T.InstancedMesh(
    new T.RingGeometry(0.72, 1, 9).rotateX(-Math.PI / 2),
    material(0xd6f8ff),
    count,
  );
  const wisps = new T.InstancedMesh(
    new T.PlaneGeometry(),
    material(0xfff6ee, { map: wispMask(), side: T.DoubleSide }),
    34,
  );
  wisps.material.forceSinglePass = true;
  for (const mesh of [streaks, splashes, wisps]) {
    mesh.frustumCulled = false;
    mesh.visible = false;
    mesh.raycast = () => {};
    mesh.instanceMatrix?.setUsage(T.DynamicDrawUsage);
    scene.add(mesh);
  }
  const pivot = new T.Object3D();
  const seeds = Array.from({ length: count }, (_, i) => {
    const r = Math.sqrt((i + 0.5) / count) * 31.8,
      a = i * 2.399963;
    const x = r * Math.sin(a),
      z = r * Math.cos(a);
    return { x, z, base: surface(x, z), speed: 11 + 2 * Math.sin(i * 36), offset: (i * 0.75487766) % 1 };
  });
  return function update(t, env, focus) {
    const south = focus && focus.z > 30;
    for (const layer of [streaks, splashes, wisps]) {
      if (south) layer.position.set(focus.x,0,focus.z);
      else layer.position.set(0,0,0);
    }
    const { rain, mist, night, wind, cloud } = env;
    const gust = wind * (1 + 0.28 * Math.sin(t * 1.4) + 0.13 * Math.cos(t * 2.34));
    streaks.visible = splashes.visible = rain > 0.012;
    if (streaks.visible) {
      streaks.material.opacity = rain * (0.47 - 0.15 * night);
      splashes.material.opacity = rain * 0.58;
      splashes.count = 0;
      const n = Math.ceil(count * (0.36 + 0.48 * rain + 0.16 * (env.storm || 0)));
      // Interleave radii so a light shower still covers the whole island.
      for (let j = 0; j < n; j++) {
        const { x, z, base: height, speed, offset } = seeds[(j * 503) % count];
        const base = south ? .067 : height;
        const f = ((t * speed) / 14 + offset) % 1;
        const y = (1 - f) * 14;
        const dx = 0.08 + 0.29 * gust + 0.028 * Math.sin(z * 0.45 + t);
        const length = 0.28 + offset * 0.28;
        drops.setXYZ(2 * j, x - dx * y, base + y, z + 0.05 * y);
        drops.setXYZ(2 * j + 1, x - dx * (y + length), base + y + length, z + 0.05 * (y + length));
        if (f > 0.22) continue;
        const life = f / 0.22;
        pivot.position.set(x, base, z);
        pivot.scale.setScalar(0.027 + life * 0.141);
        pivot.rotation.set(0, 0, 0);
        pivot.updateMatrix();
        splashes.setMatrixAt(splashes.count++, pivot.matrix);
      }
      streaks.geometry.setDrawRange(0, n * 2);
      drops.needsUpdate = splashes.instanceMatrix.needsUpdate = true;
    }
    wisps.visible = mist > 0.01;
    if (wisps.visible) {
      wisps.material.opacity = mist * (0.34 + 0.13 * cloud);
      wisps.material.color.setRGB(1 - night * 0.55, 0.96 - night * 0.4, 0.92 - night * 0.18);
      for (let i = 0; i < wisps.count; i++) {
        const a = i * 2.399963,
          r = 10 + (24 * (i % 9)) / 8;
        const x = r * Math.sin(a) + 4 * Math.sin(i + t * 0.14) + gust * 0.62;
        const z = r * Math.cos(a) + 1.38 * Math.sin(i + t * 0.21);
        pivot.position.set(x, 0.85 + 0.38 * Math.sin(a + t * 0.33), z);
        pivot.rotation.set(-0.62 + 0.18 * Math.sin(a + t * 0.18), a * 0.41, 0, 'YXZ');
        pivot.scale.set(9 + 5 * Math.cos(i) + 2 * gust, 3.6 + 1.5 * Math.sin(i * 0.83 + t * 0.37), 1);
        pivot.updateMatrix();
        wisps.setMatrixAt(i, pivot.matrix);
      }
      wisps.instanceMatrix.needsUpdate = true;
    }
  };
}
