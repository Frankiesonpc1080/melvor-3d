import * as T from 'three';
import { detail } from './Art.js';
import { workRoute } from './WorkRoutes.js';
import { villageMotion } from './VillageMotion.js';

const { sin, cos, PI } = Math;
const { clamp, smoothstep, lerp } = T.MathUtils;
const point = (x, z, y = 0.05) => new T.Vector3(x, y, z);
const up = new T.Vector3(0, 1, 0);

// Translucent wet stones, a scalloped shoreline, sky streaks and spreading
// ringlets. All the water in a basin, including the ripples, is one draw.
export function puddle(parent, x, y, z, rx, rz) {
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      time: { value: 0 },
      wet: { value: 0 },
      mirror: { value: null },
      mirrored: { value: new T.Matrix4() },
    },
    vertexShader: `
      uniform mat4 mirrored;
      varying vec2 p; varying vec4 reflection;
      void main() {
        p = position.xy;
        reflection=mirrored*modelMatrix*vec4(position,1.);
        gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec2 p; varying vec4 reflection;
      uniform float time;
      uniform float wet; uniform sampler2D mirror;
      void main() {
        float r = length(p);
        float a = atan(p.y,p.x);
        r += .054*sin(5.*a)+.046*cos(3.*a)+.016*sin(11.*a+time*.9);
        if (r > .88) discard;
        float streak = sin(26.*p.y + 8.*p.x + sin(3.*p.x + time*.9));
        float glow = .14*smoothstep(.61,.98,streak);
        for(int i=0;i<4;i++){
          float d = time*.9 + float(i)*.26;
          float f = fract(d);
          vec2 center = vec2(sin(floor(d)*31.+float(i)*12.),cos(float(i)*2.4+floor(d)*.84))*.45;
          float ring = abs(length(p-center)-f*.21);
          glow += .47*(1.-smoothstep(.002,.024,ring))*(1.-f);
        }
        vec3 color=mix(vec3(.085,.29,.38),vec3(.31,.58,.65),.5+.5*sin(p.y*4.+p.x*3.));
        vec2 uv=reflection.xy/reflection.w*.5+.5;
        vec4 image=texture2D(mirror,uv+vec2(.0023*streak,.005*glow));
        color=mix(color,image.rgb,.67*image.a);
        color += glow + .49*smoothstep(.828,.88,r);
        gl_FragColor=vec4(color,smoothstep(0.,.18,wet)*(.63+glow*.51));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new T.Mesh(new T.PlaneGeometry(2, 2), material);
  mesh.name = 'Rain puddle';
  mesh.rotation.x = -PI / 2;
  mesh.position.set(x, y, z);
  mesh.raycast = () => {};
  mesh.visible = false;
  parent.add(mesh);
  return {
    mesh,
    update(t, coverage) {
      mesh.visible = coverage > 0.01;
      if (!mesh.visible) return;
      material.uniforms.time.value = t + x * 0.77 + z;
      material.uniforms.wet.value = coverage;
      const radius = Math.sqrt(coverage);
      mesh.scale.set(rx * radius, rz * radius, 1);
    },
  };
}

// A detour overrides the visible pose, never the timetable. Returning walkers
// catch up to their live waypoint rather than teleporting when weather clears.
class Detours {
  constructor(world) {
    this.world = world;
    this.actors = new Map();
    for (const [skill, rig] of world.residents) {
      const { x, z, yaw, porch } = rig.home;
      this.actors.set(skill, {
        skill,
        rig,
        delay: this.actors.size * 0.027,
        heading: 0,
        stride: 0,
        post: point(...porch),
        door: point(x + sin(yaw) * 0.08, z + cos(yaw) * 0.08),
        p: new T.Vector3(),
        schedule: new T.Vector3(),
      });
    }
  }
  request(skill, dest, yaw, place) {
    const a = this.actors.get(skill);
    if (!a) return false;
    a.request = { dest, yaw, place };
    return a.place === place && a.p.distanceToSquared(dest) < 0.0001;
  }
  update(t, dt, e, worker, elapsed) {
    for (const a of this.actors.values()) {
      const { rig, p, skill, door, post } = a;
      const { root, daily } = rig;
      const shelter = e.storm > 0.2 && worker !== a.skill && (elapsed > a.delay || !!a.place);
      const job = shelter ? { dest: door, yaw: rig.home.yaw + PI, place: 'shelter' } : a.request;
      a.request = null;
      if (!job && !a.place) continue;
      const scheduled = a.schedule.copy(root.position).add(root.parent.position);
      const { dest, yaw, place } = job || { dest: scheduled, yaw: root.rotation.y, place: 'return' };
      if (!a.place) {
        p.copy(scheduled);
        a.heading = root.rotation.y;
      }
      if (place !== a.place || a.aim.distanceToSquared(dest) > 2.25) {
        a.place = place;
        a.aim = dest.clone();
        const out = p.distanceToSquared(door) < 0.25;
        const inside = dest.distanceToSquared(door) < 0.25;
        const route = workRoute(this.world, out ? post : p, inside ? post : dest);
        if (out) route.unshift(post);
        if (inside) route.push(post);
        a.path = p.distanceToSquared(dest) < 0.04 ? [] : route;
      }
      let budget = dt * (shelter || place === 'fire' ? 4.45 : 3.5);
      const walk = p.distanceToSquared(dest) > 0.0001;
      while (budget > 0.00001) {
        const node = a.path[0] || dest;
        const length = p.distanceTo(node);
        const moved = Math.min(budget, length);
        if (moved > 0.00001) {
          a.heading = Math.atan2(node.x - p.x, node.z - p.z);
          p.lerp(node, moved / length);
          a.stride += moved * 5.64;
          budget -= moved;
        }
        if (length > moved || !a.path.length) break;
        a.path.shift();
      }
      if (place === 'return' && !a.path.length && p.distanceToSquared(dest) < 0.0001) {
        a.place = null;
        continue;
      }
      if (!walk) a.heading = yaw;
      daily.place = place;
      root.position.copy(p).sub(root.parent.position);
      root.rotation.y = a.heading;
      root.visible = daily.visible = p.distanceToSquared(door) > 0.012;
      rig.workProp.visible = false;
      if (!root.visible) continue;
      villageMotion(rig, skill, t, walk ? 1 : 0, a.stride, 0);
      // The bucket needs both arms when it tips. Fold the umbrella at the curb.
      rig.dressWeather(t, e, place === 'fire' ? 'home' : place);
    }
  }
}

const iron = 0x313649,
  brass = 0xe3a63e,
  oak = 0x7c4735,
  straw = 0xecaf4f,
  foam = 0xd4faff;
function tools(scene) {
  const bucket = detail(scene, (add) => {
    for (let i = 0; i < 10; i++) {
      const a = (i * PI) / 5;
      add('box', i % 2 ? 0xb56839 : oak, 0.19 * sin(a), -0.386, 0.19 * cos(a), 0.122, 0.346, 0.047, 0, a);
    }
    for (const y of [-0.54, -0.239]) add('drum', iron, 0, y, 0, 0.468, 0.054, 0.468);
    for (const s of [-1, 1]) {
      add('box', iron, s * 0.218, -0.169, 0, 0.029, 0.317, 0.035);
      add('gem', brass, s * 0.238, -0.28, 0, 0.044, 0.075, 0.075);
    }
    add('drum', brass, 0, 0, 0, 0.048, 0.457, 0.048, PI / 2);
  });
  const fill = detail(bucket, (add) => add('drum', 0x64d7f0, 0, -0.2, 0, 0.391, 0.022, 0.391));
  const broom = detail(scene, (add) => {
    add('drum', oak, 0, 0.412, 0, 0.059, 0.971, 0.059);
    add('drum', brass, 0, 0.85, 0, 0.075, 0.102, 0.075);
    add('box', oak, 0, -0.069, 0, 0.611, 0.116, 0.129);
    add('box', brass, 0, -0.125, 0, 0.629, 0.042, 0.132);
    for (let i = -4; i <= 4; i++)
      add('box', i % 2 ? straw : 0xf9da85, i * 0.069, -0.191, 0, 0.068, 0.118, 0.082, -i * 0.024);
  });
  const water = new T.InstancedMesh(
    new T.IcosahedronGeometry(1, 0),
    new T.MeshBasicMaterial({ color: 0x4abbff }),
    96,
  );
  water.frustumCulled = false;
  water.instanceMatrix.setUsage(T.DynamicDrawUsage);
  bucket.name = 'Fire bucket';
  broom.name = 'Street broom';
  water.name = 'Water spray';
  scene.add(water);
  for (const part of [bucket, broom, water]) {
    part.visible = false;
    part.traverse((m) => {
      m.raycast = () => {};
    });
  }
  const pose = new T.Object3D(),
    wrist = new T.Vector3(),
    lip = new T.Vector3();
  function spray(n, set) {
    water.visible = true;
    water.count = n;
    for (let i = 0; i < n; i++) {
      set(i, pose);
      pose.updateMatrix();
      water.setMatrixAt(i, pose.matrix);
    }
    water.instanceMatrix.needsUpdate = true;
  }
  function palm(rig) {
    return rig.right.localToWorld(wrist.set(0.065, -0.4, 0.08));
  }
  function pour(rig, event, t) {
    const age = event.action;
    const lift = smoothstep(age, 0, 0.64) * (1 - smoothstep(age, 1.36, 1.94));
    const tip = smoothstep(age, 0.51, 0.99) * (1 - smoothstep(age, 1.32, 1.89));
    const reach = 0.5 + 0.08 * sin(t * 12);
    rig.right.rotation.set(-reach - (1.93 - reach) * lift, -0.34 * lift, 0.33 * (1 - lift));
    rig.left.rotation.set(-0.15 - 1.68 * lift, 0.53 * lift, -0.05);
    rig.head.rotation.x = -0.25;
    rig.torso.rotation.z = -0.098 * lift;
    bucket.visible = true;
    bucket.position.copy(palm(rig));
    bucket.rotation.set(-tip * 2.26, rig.root.rotation.y, 0, 'YXZ');
    fill.visible = age < 1.19;
    if (age < 0.79 || age > 2.01) return;
    if (!event.source) event.source = bucket.localToWorld(lip.set(0, -0.178, 0.216)).clone();
    const source = event.source;
    spray(96, (i, p) => {
      const f = clamp((age - 0.79 - (i % 16) * 0.029) / 0.593, 0, 1);
      const a = i * 2.39,
        flight = sin(PI * f);
      const d = (0.102 + 0.159 * f) * flight;
      p.position.lerpVectors(source, event.target, f);
      p.position.x += d * sin(a);
      p.position.z += d * cos(a);
      p.position.y += flight * (1.14 + 0.15 * sin(i));
      p.scale.setScalar((0.036 + 0.019 * (i % 3)) * Math.sqrt(flight));
      if (f === 1) {
        const u = clamp((age - 1.38 - (i % 16) * 0.029) / 0.37, 0, 1);
        p.position.x += u * 0.86 * sin(a);
        p.position.z += u * 0.86 * cos(a);
        p.position.y += sin(PI * u) * 0.311 - 0.72 * u * u;
        p.scale.setScalar(0.076 * (1 - u));
      }
    });
  }
  function sweep(rig, event) {
    const age = event.action;
    const pulse = age > 0 ? sin(age * PI * 2.17) : 0;
    rig.right.rotation.set(-0.83 - 0.37 * pulse, -0.25, 0.03);
    rig.torso.rotation.x = 0.14 + 0.054 * pulse;
    rig.head.rotation.x = 0.28;
    const hand = palm(rig);
    broom.visible = true;
    broom.rotation.set(-0.33 - 0.18 * pulse, rig.root.rotation.y, 0, 'YXZ');
    const handle = (hand.y - 0.326) / cos(broom.rotation.x);
    broom.position.set(0, -handle, 0).applyQuaternion(broom.quaternion).add(hand);
    if (!age) return;
    spray(46, (i, p) => {
      const f = (age * 1.69 + i * 0.134) % 1;
      p.position.lerpVectors(broom.position, event.drain, f);
      p.position.z += 0.25 * cos(i * 8) * (1 - f);
      p.position.y = 0.093 + (0.094 + 0.053 * sin(i)) * sin(f * PI);
      p.scale.set(0.069, 0.024, 0.047).multiplyScalar(sin(f * PI));
    });
  }
  return {
    bucket,
    broom,
    water,
    update(event, rig, t) {
      bucket.visible = broom.visible = water.visible = false;
      if (!rig?.root.visible) return;
      if (event.kind === 'fire') pour(rig, event, t);
      else sweep(rig, event);
    },
  };
}

function lightning({ scene, bonfireFlames }) {
  const lowMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const bolt = new T.Group();
  bolt.name = 'Forked lightning';
  const segment = new T.CylinderGeometry(1, 1, 1, 5);
  const rays = [0xfffbdf, 0x88caff].map((color, i) => {
    const material = new T.MeshBasicMaterial({
      color,
      transparent: true,
      depthWrite: false,
      toneMapped: false,
      blending: i ? T.AdditiveBlending : T.NormalBlending,
    });
    const mesh = new T.InstancedMesh(segment, material, 60);
    mesh.frustumCulled = false;
    mesh.raycast = () => {};
    bolt.add(mesh);
    return mesh;
  });
  const mark = detail(scene, (add) => {
    for (let i = 0; i < 9; i++)
      add(
        'stone',
        i % 2 ? 0x302231 : 0x623534,
        0.342 * sin(i * 2.4),
        0.031,
        0.082 * cos(i * 2.4),
        0.398,
        0.089,
        0.307,
      );
  });
  mark.name = 'Soot on eaves';
  // The same layered flame mesh and wind as the hearth, at a smaller scale.
  const fire = bonfireFlames[0].clone();
  fire.name = 'Chimney embers';
  const smoke = new T.InstancedMesh(
    new T.DodecahedronGeometry(0.5),
    new T.MeshBasicMaterial({ color: 0x555369, transparent: true, opacity: 0.51, depthWrite: false }),
    16,
  );
  smoke.name = 'Rain steam';
  smoke.frustumCulled = false;
  const light = new T.PointLight(0xff782b, 0, 4.2);
  scene.add(fire, light, bolt, smoke);
  for (const o of [fire, mark, smoke, bolt]) {
    o.visible = false;
    o.traverse((m) => {
      m.raycast = () => {};
    });
  }
  const pivot = new T.Object3D(),
    delta = new T.Vector3();
  function strike({ target, yaw }, e, seed) {
    e.thunder = (e.thunder || 0) + 1;
    e.flash = lowMotion ? 0 : 0.87;
    for (const ray of rays) ray.count = 0;
    let i = 0;
    function branch(a, n, w, dx, step) {
      for (let j = 0; j < n; j++, i++) {
        const next = a.clone();
        next.x += dx + sin((i + seed) * 53.17) * 0.55;
        next.z += cos((i + seed) * 4.54) * 0.44;
        next.y += step * (0.92 + 0.42 * sin(i * 8.84));
        pivot.position.lerpVectors(a, next, 0.5);
        delta.subVectors(next, a);
        const length = delta.length();
        pivot.quaternion.setFromUnitVectors(up, delta.normalize());
        rays.forEach((ray, k) => {
          const r = (k ? 5 : 1) * w;
          pivot.scale.set(r, length + 0.05, r);
          pivot.updateMatrix();
          ray.setMatrixAt(ray.count++, pivot.matrix);
        });
        if (n === 22 && [4, 7, 10, 14].includes(j)) branch(next, 6, 0.022, j % 2 ? -0.53 : 0.48, -0.477);
        a = next;
      }
    }
    branch(target, 22, 0.066, 0.12, 0.903);
    for (const ray of rays) ray.instanceMatrix.needsUpdate = true;
    fire.position.copy(target);
    light.position.copy(target).y += 0.47;
    mark.position.copy(target);
    mark.rotation.y = yaw + PI;
    smoke.position.copy(target);
  }
  return {
    fire,
    mark,
    light,
    bolt,
    smoke,
    strike,
    update(event, t) {
      const active = event?.kind === 'fire';
      bolt.visible = fire.visible = smoke.visible = mark.visible = false;
      light.intensity = 0;
      if (!active) return;
      const { age, action } = event;
      bolt.visible = age < 0.57;
      if (bolt.visible) {
        const opacity = 1 - smoothstep(age, 0.19, 0.56);
        rays[0].material.opacity = opacity * (lowMotion ? 0.68 : 1);
        rays[1].material.opacity = opacity * 0.24;
      }
      const douse = smoothstep(action, 1.36, 1.78);
      const heat = smoothstep(age, 0.11, 0.51) * (1 - douse);
      mark.visible = action < 4.34;
      mark.scale.setScalar(1 - smoothstep(action, 2.94, 4.31));
      fire.visible = heat > 0.01;
      fire.scale.set(0.73 * heat, (0.704 + 0.076 * sin(t * 11.87)) * heat, 0.582 * heat);
      fire.rotation.y = t * 1.12;
      light.intensity = heat * (3.3 + 0.5 * sin(t * 8.46));
      smoke.visible = age > 0.25 && action < 3.43;
      if (smoke.visible) {
        smoke.material.color.setHex(douse > 0.5 ? 0xf2fcff : 0x605661);
        for (let j = 0; j < smoke.count; j++) {
          const f = (t * 0.57 + j / 16) % 1;
          pivot.position.set(f * 0.87 + 0.13 * sin(j * 17 + t * 3), 0.31 + f * 2.48, 0.198 * cos(j * 2));
          pivot.rotation.set(j, t + j, 0);
          pivot.scale.setScalar(
            (0.36 + 0.31 * douse) *
              (1 + 0.18 * sin(j)) *
              Math.sqrt(sin(PI * f)) *
              smoothstep(age - f * 1.33, 0, 0.62) *
              (1 - smoothstep(action, 1.8 + f, 2.37 + f)),
          );
          pivot.updateMatrix();
          smoke.setMatrixAt(j, pivot.matrix);
        }
        smoke.instanceMatrix.needsUpdate = true;
      }
    },
  };
}

function basin(scene, z, skill) {
  const target = point(0, z, 0.094),
    drain = point(0.706, z, 0.093);
  const pool = puddle(scene, 0, 0.086, z, 1.21, 1.46);
  const grate = detail(scene, (add) => {
    add('box', iron, 0, 0.003, 0, 0.426, 0.018, 0.74);
    for (const s of [-1, 1]) add('box', brass, s * 0.184, 0.018, 0, 0.034, 0.017, 0.748);
    for (let i = -3; i <= 3; i++) add('box', 0x756b5c, 0, 0.016, i * 0.107, 0.38, 0.014, 0.046);
  });
  grate.name = 'Brass drain';
  grate.position.copy(drain).setY(0.078);
  grate.raycast = () => {};
  return {
    kind: 'flood',
    target,
    drain,
    skill,
    pool,
    water: 0,
    stand: point(-1.03, z + 0.27),
    yaw: PI / 2,
    eye: point(3.62, z + 3.625, 4.01),
    focus: point(-0.4, z, 0.82),
  };
}

function fireSite(world, skill) {
  const { home } = world.residents.get(skill);
  const facing = home.yaw;
  // Stay below the harbour cherry and away from the arena pennants.
  const eyeX = skill === 'combat' ? -5.35 : 4.55;
  const eyeZ = skill === 'crafting' || skill === 'combat' ? 5.76 : 7.63;
  const gable = skill === 'township';
  const here = (x, z, y = 0.05) =>
    point(home.x + x * cos(facing) + z * sin(facing), home.z - x * sin(facing) + z * cos(facing), y);
  return {
    kind: 'fire',
    skill: home.partner,
    target: gable ? here(1.13, 1.259, 2.514) : here(0.42, 1.276, 2.195),
    stand: here(0.04, 3.243),
    yaw: facing + PI,
    eye: here(eyeX, eyeZ, 4.23),
    focus: here(0.47, 1.98, 1.94),
  };
}

export class Storm {
  constructor(world) {
    const { scene } = world;
    this.detours = new Detours(world);
    this.tools = tools(scene);
    this.lightning = lightning(world);
    this.world = world;
    this.sites = {
      fire: ['smithing', 'crafting', 'cooking', 'prayer', 'combat', 'township'].map((skill) =>
        fireSite(world, skill),
      ),
      flood: [basin(scene, 5.6, 'cooking'), basin(scene, -9.45, 'prayer')],
    };
    this.showers = [
      [0, -4.26, 0.73, 0.98],
      [-4.81, -1.43, 0.76, 0.54],
      [4.51, -1.47, 0.84, 0.55],
      [0, 11.82, 0.65, 0.94],
      [-14, 0.04, 0.79, 0.68],
      [10.63, 7.51, 0.74, 0.59],
      [0, -13.76, 0.61, 0.83],
    ].map(([x, z, rx, rz]) => puddle(scene, x, 0.088, z, rx, rz));
    this.index = { fire: 0, flood: 0 };
    this.event = null;
    this.elapsed = 0;
  }

  excursion(skill, dest, yaw) {
    if (this.mode === 'fire' || this.event?.skill === skill) return false;
    return this.detours.request(skill, dest, yaw, 'excursion');
  }

  peek(kind) {
    if (this.event?.kind === kind) return this.event;
    const sites = this.sites[kind];
    return sites[this.index[kind] % sites.length];
  }

  update(t, dt, e = {}) {
    const rain = e.rain || 0;
    const mode = e.storm > 0.2 ? 'fire' : rain > 0.66 ? 'flood' : null;
    if (mode !== this.mode) {
      this.mode = mode;
      this.elapsed = 0;
      this.event = null;
    }
    this.elapsed += dt;
    if (!this.event && mode && this.elapsed >= (mode === 'fire' ? 2.23 : 4.51)) {
      const site = this.peek(mode);
      if (mode === 'fire' || site.water > 0.68) {
        this.event = { ...site, age: 0, action: 0, site };
        this.index[mode]++;
        if (mode === 'fire') this.lightning.strike(site, e, this.index.fire);
      }
    }
    const event = this.event;
    let rig = null;
    if (event) {
      const fire = event.kind === 'fire';
      event.age += dt;
      if (event.age > (fire ? 1.47 : 0.05)) {
        const arrived = this.detours.request(event.skill, event.stand, event.yaw, event.kind);
        if (arrived) event.action += dt;
        rig = this.detours.actors.get(event.skill).rig;
      }
    }
    this.detours.update(t, dt, e, rig ? event.skill : null, this.elapsed < 0 ? Infinity : this.elapsed);
    e.weatherAction = event?.kind;
    e.weatherPhase = event?.action || 0;
    e.weatherDistance = event?.target.distanceTo(this.world.focus || event.target) || 0;
    e.strikeAge = event?.kind === 'fire' ? event.age : Infinity;
    this.tools.update(event, rig, t);
    this.lightning.update(event, t);
    for (const site of this.sites.flood) {
      if (site === event?.site && event.action) {
        site.water = 1 - 0.98 * smoothstep(event.action, 0, 4.06);
      } else {
        const target = rain > 0.65 ? 1 : rain * 0.66;
        site.water = clamp(target, site.water - dt * 0.41, site.water + dt * 0.201);
      }
      site.pool.update(t, site.water);
    }
    for (const shower of this.showers) shower.update(t, rain);
    if (event?.action > 4.4) {
      this.event = null;
      this.elapsed = -9;
    }
  }
}
