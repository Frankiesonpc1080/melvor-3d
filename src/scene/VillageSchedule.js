import { routine } from './DailyRoutine.js';
import { villageWeather } from './VillageWeather.js';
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

export function schedule(rig, skill, index, homes) {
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
  const home = homes[skill];
  const daily = routine(skill, index, home, homes[home.partner], home);
  const weather = rig.dressWeather = villageWeather(rig, skill);
  const station = rig.root.parent.position;
  const day = (rig.daily = {});
  const prop = rig.workProp = rig.root.getObjectByName(skill + ' hand prop');
  rig.root.traverse((m) => {
    if (m.isMesh) m.userData.interact = rig.head.userData.interact;
  });
  return (t, env = {}) => {
    const timed = Number.isFinite(env.hour);
    if (timed) daily(env.hour, env, day);
    else Object.assign(day, { place: 'work', visible: true, work: 1 });
    rig.root.visible = day.visible;
    prop.visible = day.place === 'work';
    const { x: wx, z: wz, place } = day;
    if (place !== 'work') {
      let y = 0.05;
      if (skill === 'astrology') y += 1.05 * smooth(Math.max(0, Math.min(1, (-wz - 18.08) / 2.2)));
      if (skill === 'fishing') y += 0.47 * smooth(Math.max(0, Math.min(1, (wz - 15.7) / 1.1)));
      rig.root.position.set(wx - station.x, y - station.y, wz - station.z);
      rig.root.rotation.y = day.yaw;
      if (day.visible) villageMotion(rig, skill, t + index * 2.41, day.walk, day.stride, 0);
      weather(t, env, place);
      return;
    }
    // Fit whole patrols inside the shift, starting and ending at its gate.
    const clock = timed
      ? ((day.workTime / day.workDuration) * Math.round(day.workDuration / period) * period) % period
      : (t + offset) % period;
    rig.root.position.y = skill === 'fishing' ? 0.52 : 0;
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
    if (timed && day.work < 1) rig.root.rotation.y = turn(day.yaw, rig.root.rotation.y, day.work);
    rig.jobWeight = work * day.work;
    rig.jobTime = t + index * 2.41;
    villageMotion(rig, skill, t + index * 2.41, walk, (d * length * Math.PI) / step, work * day.work);
    weather(t, env, place);
  };
}
