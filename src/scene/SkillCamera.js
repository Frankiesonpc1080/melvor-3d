import { MathUtils as M } from 'three';

// Alternate cuts relative to the station's authored view. Pan and elevation
// are in radians. The last value widens the view when the hands travel.
export const cuts = {
  idle: [0.64, 0.17, 1.12],
  woodcutting: [-0.34, 0.14, 1.16],
  mining: [0.35, 0.17, 1.13],
  fishing: [0.32, 0.11, 1.09],
  firemaking: [-0.42, 0.18, 1.13],
  smithing: [0.29, -0.09, 1.08],
  cooking: [-0.29, 0.14, 1.1],
  farming: [-0.28, -0.08, 1.09],
  crafting: [0.32, 0.16, 1.06],
  fletching: [-0.41, 0.15, 1.12],
  runecrafting: [0.52, 0.1, 1.08],
  herblore: [-0.26, 0.14, 1.12],
  thieving: [0.31, 0.18, 1.14],
  summoning: [-0.38, 0.18, 1.13],
  agility: [-0.31, 0.18, 1.11],
  astrology: [0.42, -0.044, 1.13],
  township: [0.41, 0.1, 1.16],
  prayer: [-0.43, 0.12, 1.1],
  combat: [0.47, 0.19, 1.09],
};

export function changeShot(sc) {
  sc.setFollow(true);
  sc.alternate = !sc.alternate;
  sc.userOrbit = false;
}

export function direct(sc, dt, progress, moving) {
  const shot = sc.shot,
    view = sc.travel,
    mode = shot.mode;
  if (sc.userOrbit || mode === 'pet' || mode === 'play') return;
  shot.still = moving ? 0 : (shot.still || 0) + dt;
  const variant = cuts[mode];
  if (variant) {
    // A slow dolly with long still holds. Resume at the user's last chosen cut.
    const phase = (shot.still + 2) % 38;
    const auto = sc.reducedMotion ? 0 : M.smootherstep(phase, 13, 19) * (1 - M.smootherstep(phase, 29, 36));
    const blend = (sc.alternate ? 1 - auto : auto) * progress;
    const drift = sc.reducedMotion ? 0 : M.smoothstep(shot.still, 3, 7) * Math.sin(shot.still * 0.32);
    const sign = mode === 'farming' ? Math.sign(sc.hero.lookTarget.x - sc.hero.targetPos.x) : 1;
    view.theta += sign * variant[0] * blend + 0.033 * drift;
    view.phi -= variant[1] * blend;
    const inspect = sc.handwork.finish?.skill === mode;
    shot.detail = M.damp(shot.detail || 0, inspect ? 0.047 : 0, inspect ? 6 : 3, dt);
    view.radius *= 1 + blend * (variant[2] - 1) + drift * 0.018 - shot.detail;
  }
  // Project footprints onto the proposed sightline. Raising the camera only
  // when height actually overlaps keeps distant roofs from pumping the zoom.
  const p = sc.hero.root.position,
    dx = Math.sin(view.theta),
    dz = Math.cos(view.theta);
  const range = view.radius * Math.sin(view.phi);
  let pitch = view.phi,
    dodge = 0;
  function obstacle(x, z, r, h, actor = false) {
    const a = x - p.x,
      b = z - p.z,
      along = a * dx + b * dz;
    if (along <= 0.35 || along > range + r) return;
    const side = a * dz - b * dx;
    const width = r + 0.38;
    if (Math.abs(side) > width) return;
    const height = h - 1.11 - p.y;
    if (height <= 0) return;
    const hit = Math.atan2(Math.max(0.38, along - 0.65 * r), height);
    const amount = (1 - M.smoothstep(Math.abs(side), r * 0.78, width)) * M.smoothstep(along, 0.35, 1.13);
    if (hit > view.phi + 0.045) return;
    if (actor) {
      const nudge = (side >= 0 ? -1 : 1) * amount * 0.31;
      if (Math.abs(nudge) > Math.abs(dodge)) dodge = nudge;
    }
    pitch = Math.min(pitch, M.lerp(view.phi, Math.max(actor ? 0.61 : 0.4, hit - 0.052), amount));
  }
  for (const { home, root } of sc.world.residents.values()) {
    obstacle(home.x, home.z, 1.82, 4.35);
    if (root.visible) {
      // A villager's coordinates are local to their station, even when visiting a friend.
      const v = root.position,
        s = root.parent.position;
      obstacle(v.x + s.x, v.z + s.z, 0.51, v.y + s.y + 2.25, true);
    }
  }
  for (const { char } of sc.remotePlayers.values()) {
    const q = char.root.position;
    obstacle(q.x, q.z, 0.54, q.y + 2.42, true);
  }
  for (const [x, z, k] of sc.nearbyTrees) obstacle(x, z, 1.37 * k, 4.35 * k);
  if (p.z > 15)
    for (const [x, z, k] of sc.world.occupied) {
      if (Math.abs(z - p.z) < 10) obstacle(x, z, k, 3.8);
    }
  obstacle(-10, 17.7, 1.96, 4.8);
  obstacle(-16, 4, 1.53, 5.7);
  obstacle(5.2, 4.5, 1.4, 3.5);
  // Low-pass a passing pedestrian independently of the approach pan.
  shot.dodge = M.damp(shot.dodge || 0, dodge, 4, dt);
  view.theta += shot.dodge;
  view.phi = pitch;
}
