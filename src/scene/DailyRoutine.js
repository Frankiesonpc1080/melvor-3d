// All times are game hours; all distances are world units.
const seconds = 30;
const clamp = (x) => Math.max(0, Math.min(1, x));
function ease(x) {
  const u = clamp(x);
  return u * u * (3 - 2 * u);
}
function turn(a, b, t) {
  return a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * ease(t);
}

function path(points) {
  const legs = [];
  let length = 0;
  for (let i = 1; i < points.length; i++) {
    const [x, z] = points[i - 1],
      [nx, nz] = points[i];
    const dx = nx - x,
      dz = nz - z,
      span = Math.hypot(dx, dz);
    if (span < 0.00001) continue;
    legs.push({ x, z, dx, dz, span, start: length, yaw: Math.atan2(dx, dz) });
    length += span;
  }
  return { legs, length };
}

// A brief ease at either endpoint with a constant-speed stretch between.
// Executing the same path backwards keeps the return trip on the paving.
function travel(p, progress, reverse, startYaw, endYaw, step, out) {
  const u = clamp(progress);
  const ramp = Math.min(0.23, 0.5 / p.length);
  const f =
    u < ramp ? (0.5 * u * u) / ramp : u > 1 - ramp ? 1 - ramp - (0.5 * (1 - u) ** 2) / ramp : u - ramp * 0.5;
  const travelled = (p.length * f) / (1 - ramp);
  const distance = reverse ? p.length - travelled : travelled;
  const legs = p.legs;
  let i = 0;
  while (i + 1 < legs.length && legs[i + 1].start <= distance) i++;
  const seg = legs[i],
    local = distance - seg.start;
  out.x = seg.x + (seg.dx * local) / seg.span;
  out.z = seg.z + (seg.dz * local) / seg.span;
  let facing = seg.yaw;
  if (i > 0) {
    const radius = Math.min(0.35, seg.span * 0.5, legs[i - 1].span * 0.5);
    if (local < radius) facing = turn(legs[i - 1].yaw, facing, 0.5 + (0.5 * local) / radius);
  }
  if (i + 1 < legs.length) {
    const radius = Math.min(0.35, seg.span * 0.5, legs[i + 1].span * 0.5);
    if (seg.span - local < radius)
      facing = turn(facing, legs[i + 1].yaw, 0.5 - (0.5 * (seg.span - local)) / radius);
  }
  if (reverse) facing += Math.PI;
  out.yaw = u < 0.5 ? turn(startYaw, facing, u / ramp) : turn(endYaw, facing, (1 - u) / ramp);
  out.walk = clamp(Math.min(u, 1 - u) / ramp);
  out.stride = (travelled * Math.PI) / step;
}

export function routine(skill, index, home, partner, route) {
  const even = plan(skill, index, home, partner, route, home.guest);
  const odd = plan(skill, index, home, partner, route, !home.guest);
  return (hour, env, out) => (env?.day & 1 ? odd : even)(hour, env, out);
}

function plan(skill, index, home, partner, route, guest) {
  const host = guest ? partner : home;
  const axis = host.yaw;
  const porch = route.work[0];
  const job = route.work[route.work.length - 1];
  const entrance = [home.x + Math.sin(home.yaw) * 0.08, home.z + Math.cos(home.yaw) * 0.08];
  const doorstep = path([entrance, porch]);
  const commute = path(route.work);
  const target = guest ? route.visit[route.visit.length - 1] : porch;
  const visitor = guest ? home : partner;
  const approach = (visitor.x - host.x) * Math.cos(axis) - (visitor.z - host.z) * Math.sin(axis);
  const side = (guest ? 1 : -1) * (approach >= 0 ? 1 : -1);
  const seat = [target[0] + side * 0.7 * Math.cos(axis), target[1] - side * 0.7 * Math.sin(axis)];
  const meeting = path([...(guest ? route.visit.slice(0, -1) : [porch]), seat]);
  const face = axis - side * Math.PI * 0.5;
  const stagger = (index * 0.618034) % 1;
  const shift = skill === 'astrology' ? 0.75 : skill === 'farming' ? -0.45 : 0;
  const step = 0.48 + 0.015 * (index % 7);
  const speed = skill === 'agility' ? 2.35 : 1.5 + 0.4 * stagger;
  const leave = 6.2 + 1.28 * stagger + shift;
  const duration = Math.min(3.4, commute.length / speed / seconds);
  const arrive = leave + duration;
  const depart = Math.min(19.23 - duration, 16.25 + 0.78 * stagger + shift * 0.42);
  const back = depart + duration;
  // Guests and hosts derive the same appointment from the host's address.
  const meet = 18.35 + 2.25 * (0.5 + 0.5 * Math.sin(host.x * 3 + host.z));
  const goodbye = meet + 1.06;
  const visitTime = Math.min(1.34, meeting.length / 1.58 / seconds);
  const visitStart = Math.max(back + 0.03, meet - visitTime - (guest ? 0 : 0.48));
  const settle = guest ? meet : meet - 0.48;
  const finish = goodbye + visitTime;
  const bedtime = finish + 0.14 + stagger * 0.23;
  const wake = leave - 0.28;
  const doorTime = 0.081;
  const reverse = home.yaw + Math.PI;
  const workYaw = commute.legs.at(-1)?.yaw ?? home.yaw;
  return function daily(hour, env, out) {
    out.visible = true;
    out.door = ease((hour - wake + .018) / .018) * (1 - ease((hour - bedtime - doorTime) / .018));
    out.x = porch[0];
    out.z = porch[1];
    out.yaw = home.yaw;
    out.walk = out.stride = out.work = 0;
    out.workTime = 0;
    out.guest = guest;
    out.workDuration = (depart - arrive) * seconds;
    if (hour < wake || hour >= bedtime + doorTime) {
      out.place = 'home';
      out.visible = false;
      out.x = entrance[0];
      out.z = entrance[1];
      return;
    }
    out.place = 'porch';
    if (hour < wake + doorTime)
      travel(doorstep, (hour - wake) / doorTime, false, home.yaw, home.yaw, step, out);
    else if (hour < leave) return;
    else if (hour < arrive) {
      out.place = 'commute';
      travel(commute, (hour - leave) / duration, false, home.yaw, workYaw, step, out);
    } else if (hour < depart) {
      out.place = 'work';
      out.x = job[0];
      out.z = job[1];
      out.yaw = workYaw;
      out.work = ease((Math.min(hour - arrive, depart - hour) * seconds) / 5);
      out.workTime = (hour - arrive) * seconds;
    } else if (hour < back) {
      out.place = 'commute';
      travel(commute, (hour - depart) / duration, true, workYaw, home.yaw, step, out);
    } else if (hour < visitStart) return;
    else if (hour < settle) {
      out.place = guest ? 'commute' : 'porch';
      travel(meeting, (hour - visitStart) / (settle - visitStart), false, home.yaw, face, step, out);
    } else if (hour < goodbye) {
      out.place = 'visit';
      out.x = seat[0];
      out.z = seat[1];
      out.yaw = face;
    } else if (hour < finish) {
      out.place = guest ? 'commute' : 'porch';
      travel(meeting, (hour - goodbye) / visitTime, true, face, home.yaw, step, out);
    } else if (hour < bedtime) out.yaw = turn(home.yaw, reverse, (hour - finish) / (bedtime - finish));
    else travel(doorstep, (hour - bedtime) / doorTime, true, reverse, reverse, step, out);
    // Keep feet locked to the route as the weather changes; soften arm movement.
    out.walk *= 1 - 0.14 * (env?.rain || 0) - 0.08 * (env?.snow || 0);
  };
}
