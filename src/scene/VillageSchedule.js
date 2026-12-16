import { villageMotion } from './VillageMotion.js';
import { routes } from './VillageRoutes.js';

const smooth = (x) => x * x * (3 - 2 * x);
const turn = (a, b, u) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * smooth(u);

// Integrate linear acceleration and braking so the feet slow down with the body.
function distance(u) {
  if (u < 0.2) return (u * u) / 0.32;
  if (u > 0.8) return 1 - (1 - u) ** 2 / 0.32;
  return (u - 0.1) / 0.8;
}

export function schedule(rig, skill, index) {
  const stops = routes[skill];
  const speed = skill === 'agility' ? 2.7 : 1.04 + ((index * 7) % 11) * 0.055;
  const step = skill === 'agility' ? 0.72 : 0.48 + ((index * 3) % 7) * 0.018;
  let period = 0;
  const legs = stops.map(([x, z, yaw, wait], i) => {
    const [nx, nz, nextYaw] = stops[(i + 1) % stops.length];
    const dx = nx - x,
      dz = nz - z,
      length = Math.hypot(dx, dz);
    const duration = length / (speed * 0.8),
      start = period;
    period += wait + duration;
    return {
      x,
      z,
      yaw,
      wait,
      dx,
      dz,
      nextYaw,
      length,
      start,
      end: period,
      duration,
      heading: Math.atan2(dx, dz),
    };
  });
  const offset = ((index * 0.618034 + 0.23) % 1) * period;
  return (t) => {
    const clock = (t + offset) % period;
    const leg = legs.find((l) => clock < l.end);
    const { x, z, yaw, wait, dx, dz, nextYaw, length, start, duration, heading } = leg;
    const age = clock - start;
    const u = Math.max(0, (age - wait) / duration);
    const d = distance(u);
    const walk = Math.min(1, u * 5, (1 - u) * 5);
    const work = wait < 2 ? 0 : smooth(Math.max(0, Math.min(1, age * 2, (wait - age) * 2)));
    rig.root.position.x = x + dx * d;
    rig.root.position.z = z + dz * d;
    rig.root.rotation.y =
      u < 0.5 ? turn(yaw, heading, Math.min(1, u * 5)) : turn(heading, nextYaw, Math.max(0, u * 5 - 4));
    villageMotion(rig, skill, t + index * 2.41, walk, (d * length * Math.PI) / step, work);
  };
}
