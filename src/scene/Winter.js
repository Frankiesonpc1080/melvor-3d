import * as THREE from 'three';

const frost = 0xe2f1fa;
const roofs = new Set([0x137870, 0xb44434, 0x35537c, 0x653498, 0xb84331]);
const rocks = new Set([0x687485, 0x51596c, 0x84918b, 0xbfb196]);

// Keep caps in the same vertex batch as their supports, including newly built homes.
export function snowy(add) {
  return (shape, color, x, y, z, w, h, d, ...rotation) => {
    add(shape, color, x, y, z, w, h, d, ...rotation);
    const exposure = 0.5 + 0.5 * Math.sin(12.11 * x + 7.31 * z);
    if (shape === 'cone' && (color === 0x369568 || color === 0x5b9382) && exposure > 0.41) {
      const depth = 0.18 + exposure * 0.2;
      add(shape, frost, x, y + h * (0.515 - depth / 2), z, w * depth, h * depth, d * depth, ...rotation);
    } else if (shape === 'roof' && roofs.has(color)) {
      const depth = 0.32 + exposure * 0.12;
      add(shape, frost, x, y + h * (0.53 - depth / 2), z, w * depth, h * depth, d * depth);
    } else if (shape === 'stone' && rocks.has(color) && exposure > 0.6) {
      // Shore rocks roll around Z. Follow their highest support point.
      const angle = rotation[0] || 0;
      const u = w * Math.sin(angle),
        v = h * Math.cos(angle);
      const span = Math.hypot(u, v);
      const offset = (w * u * Math.cos(angle) - h * v * Math.sin(angle)) / span;
      add(shape, frost, x + offset * 0.37, y + span * 0.421, z, w * 0.67, span * 0.24, d * 0.67);
    }
  };
}

export function winter(scene) {
  const count = 390;
  const geometry = new THREE.BufferGeometry();
  const positions = new THREE.BufferAttribute(new Float32Array(count * 3), 3);
  positions.setUsage(THREE.DynamicDrawUsage);
  geometry.setAttribute('position', positions);
  // Soft circular flakes, including at the closest zoom level.
  const pixels = new Uint8Array(16 * 16 * 4).fill(255);
  for (let i = 0; i < 256; i++) {
    const radius = Math.hypot((i % 16) - 7.5, (i >> 4) - 7.5);
    pixels[i * 4 + 3] = 255 * (1 - THREE.MathUtils.smoothstep(radius, 2.5, 7.5));
  }
  const dot = new THREE.DataTexture(pixels, 16, 16);
  dot.magFilter = THREE.LinearFilter;
  dot.needsUpdate = true;
  const material = new THREE.PointsMaterial({
    map: dot,
    color: 0xfffcf5,
    size: 0.115,
    opacity: 0.72,
    transparent: true,
    depthWrite: false,
  });
  const snow = new THREE.Points(geometry, material);
  snow.name = 'Light flurries';
  snow.frustumCulled = false;
  scene.add(snow);

  const flakes = Array.from({ length: count }, (_, i) => {
    const a = 2.399963 * i,
      r = 34 * Math.sqrt((i * 137 % count) / count);
    return { x: r * Math.cos(a), z: r * Math.sin(a), speed: 0.65 + 0.2 * Math.cos(13 * i) };
  });
  function update(t, env, focus) {
    const amount = env?.snow ?? 0;
    snow.visible = amount > .01;
    if (!snow.visible) return;
    if(focus?.z>30)snow.position.set(focus.x,0,focus.z);
    else snow.position.set(0,0,0);
    material.opacity = (.48 + .4 * amount) * (1 - .28 * (env.night || 0));
    const active = Math.ceil(count * amount);
    geometry.setDrawRange(0, active);
    const breeze = Math.sin(0.36 * t) * (1.7 + (env.wind || 0) * 3);
    for (let i = 0; i < active; i++) {
      const { x, z, speed } = flakes[i];
      const fall = t * speed + i * 4.938;
      positions.setXYZ(i, x + breeze + 0.45 * Math.cos(fall), 10 - (fall % 10), z + 0.4 * Math.sin(fall));
    }
    positions.needsUpdate = true;
  }
  update(0);
  return update;
}
