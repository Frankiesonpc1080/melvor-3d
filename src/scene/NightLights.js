import * as T from 'three';
import { lamps } from './GardenPaths.js';
import { townLots, streetSize, districtSize } from './TownPlan.js';

// Three batches for opaque lamp glass, camera-facing halos and ground light.
export function nightLights(scene, town, residents) {
  const glass = [],
    halos = [],
    pools = [];
  function windowAt(x, y, z, w, h, d) {
    glass.push([x, y, z, w, h, d]);
    halos.push([x, y, z, Math.max(w, h) * 4]);
  }
  function cottage(x, z, k) {
    for (const s of [-1, 1]) {
      windowAt(x + s * 0.46 * k, 0.05 + 0.68 * k, z + 0.783 * k, 0.28 * k, 0.33 * k, 0.012);
      windowAt(x + s * 0.44 * k, 0.05 + 0.66 * k, z - 0.804 * k, 0.33 * k, 0.36 * k, 0.012);
      for (const t of [-1, 1])
        windowAt(x + s * 0.876 * k, 0.05 + 0.65 * k, z + t * 0.13 * k, 0.012, 0.38 * k, 0.2 * k);
    }
    pools.push([x, 0.146, z + 1.1 * k, 3.1 * k]);
  }
  for (const { home } of residents.values()) {
    const [x, z] = home.porch;
    pools.push([x, 0.154, z, 4.2]);
    halos.push([x - 0.5 * Math.sin(home.yaw), 1.45, z - 0.5 * Math.cos(home.yaw), 2.6]);
  }
  for (const [x, z] of lamps) {
    windowAt(x, 1.56, z, 0.351, 0.396, 0.351);
    pools.push([x, 0.153, z, 4.5]);
  }
  for (const s of [-1, 1]) windowAt(-16 + s * 0.64, 2.85, 5.102, 0.32, 0.64, 0.016);
  pools.push([-16, 0.14, 5.68, 4]);
  cottage(-2.4, 12.05, 1.75);
  cottage(-10, 17.7, 1.7);
  cottage(-22, 7.2, 1.43);
  for (const [x, z, w] of [
    [-4.5, 15.7, 9],
    [2.7, 3.13, 7.6],
    [-13.9, 26.6, 9.4],
  ]) {
    for (let i = 0; i < 18; i++) {
      halos.push([x + (i * w) / 18, 3.42 - 0.73 * Math.abs(Math.sin((i * Math.PI) / 9)), z, 1.12]);
      if (i % 4 === 2) pools.push([x + (i * w) / 18, 0.15, z, 4.7]);
    }
  }
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    const x = 18 + 6 * Math.cos(a),
      z = 16 + 6 * Math.sin(a);
    halos.push([x, 1.64, z, 2.7]);
    pools.push([x, 0.21, z, 4.8]);
  }
  for (const [x, y, z] of [
    [-7.2, 1, 5.2],
    [-3.8, 1, 5],
  ]) {
    halos.push([x, y, z, 3.6]);
    pools.push([x, 0.16, z, 5.4]);
  }
  halos.push([-21.4, 2.4, 22.1, 3.1], [0, 2.72, -23.8, 4.2]);
  pools.push([-21.4, 0.54, 22.1, 4.7], [0, 1.18, -22.8, 5.3]);
  for (const s of [-1, 1]) {
    halos.push([s * 1.5, 2.3, -23.8, 3], [s * 4.4, 2, -23, 2]);
    pools.push([s * 3.9, 1.18, -23, 3.5]);
  }
  for (const x of [15.61, 18.99]) {
    windowAt(x, 2.27, -18.31, 0.32, 0.53, 0.33);
    pools.push([x, 0.43, -18, 3.2]);
  }
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext('2d');
  const glow = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  for (const [r, alpha] of [
    [0, 1],
    [0.22, 0.61],
    [0.53, 0.18],
    [1, 0],
  ])
    glow.addColorStop(r, `rgba(255,255,255,${alpha})`);
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 64, 64);
  const map = new T.CanvasTexture(canvas);
  const matrix = new T.Matrix4();
  const horizontal = new T.Matrix4().makeRotationX(-Math.PI / 2);
  const pane = new T.BoxGeometry(),
    plane = new T.PlaneGeometry();
  function material(solid = false) {
    return new T.MeshBasicMaterial({
      color: solid ? 0xffe99d : 0xff9935,
      map: solid ? null : map,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
  }
  const windows = material(true),
    haze = material(),
    ground = material();
  function batch(entries, geometry, paint) {
    const mesh = new T.InstancedMesh(geometry, paint, entries.length);
    entries.forEach(([x, y, z, w, h = w, d = w], i) => {
      matrix.makeScale(w, h, d);
      if (entries === pools) matrix.multiply(horizontal);
      matrix.setPosition(x, y, z);
      mesh.setMatrixAt(i, matrix);
    });
    mesh.raycast = () => {};
    // Cover the whole cell before its draw count is limited to built lots.
    mesh.computeBoundingSphere();
    scene.add(mesh);
    entries.length = 0;
    return mesh;
  }
  // Offset only the glow, keeping the pane depth-tested against its building.
  haze.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace(
      '#include <project_vertex>',
      `
      vec4 mvPosition=modelViewMatrix*instanceMatrix[3];
      mvPosition.xy+=position.xy*instanceMatrix[0].x*smoothstep(.8,3.,-mvPosition.z);
      mvPosition.z+=.24;
      gl_Position=projectionMatrix*mvPosition;`,
    );
  };
  // District lots need independent bounds so a close camera can cull whole
  // neighbourhoods. Each cell keeps global lot order for cheap prefix draws.
  const village = { start: 0, end: streetSize };
  const cells = [village];
  for (let start = streetSize; start < townLots.length; start += districtSize) {
    cells.push({ start, end: Math.min(start + districtSize, townLots.length) });
  }
  function buildCell(cell) {
    cell.fixed = [glass.length, halos.length, pools.length];
    for (let i = cell.start; i < cell.end; i++) cottage(...townLots[i]);
    cell.panes = batch(glass, pane, windows);
    cell.aura = batch(halos, plane, haze);
    cell.spill = batch(pools, plane, ground);
  }
  buildCell(village);
  village.panes.name = 'Lit windows and lamps';
  let lastCount = -1,
    lastNight = false;
  return (t, env) => {
    const n = T.MathUtils.smoothstep(env.night, 0.04, 0.93);
    const lit = n > 0;
    const total = town.userData.ids?.length ?? 0;
    if (total !== lastCount || lastNight !== lit) {
      for (const cell of cells) {
        const homes = Math.max(0, Math.min(total, cell.end) - cell.start);
        if (!cell.panes) {
          if (!homes || !lit) continue;
          buildCell(cell);
        }
        const { panes, aura, spill, fixed } = cell;
        panes.count = fixed[0] + 8 * homes;
        aura.count = fixed[1] + 8 * homes;
        spill.count = fixed[2] + homes;
        panes.visible = aura.visible = spill.visible = lit && panes.count > 0;
      }
      lastCount = total;
      lastNight = lit;
    }
    windows.opacity = n * 0.92;
    haze.opacity = n * (0.41 + 0.018 * Math.sin(4.5 * t));
    ground.opacity = n * 0.55;
  };
}
