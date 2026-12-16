import { onStreet } from './IslandStreets.js';
import { snowy } from './Winter.js';
import * as T from 'three';

const shapes = {
  box: new T.BoxGeometry(),
  stone: new T.DodecahedronGeometry(0.55),
  gem: new T.OctahedronGeometry(0.5),
  cone: new T.ConeGeometry(0.55, 1, 7),
  drum: new T.CylinderGeometry(0.5, 0.52, 1, 10),
  roof: new T.ConeGeometry(0.71, 1, 4).rotateY(Math.PI / 4),
};
const gold = 0xffbf58,
  oak = 0x673c32,
  ink = 0x273049,
  ivory = 0xffedc1,
  jade = 0x137870;
const sides = [-1, 1],
  tau = Math.PI * 2;

// Bake small pieces into one vertex-coloured mesh per moving or clickable parent.
export function detail(parent, draw) {
  const bind = parent.userData.bindPart;
  if (bind) {
    const batches = new Map();
    draw((shape, color, x, y, z, ...rest) => {
      const joint = bind(x, y, z, shape);
      const origin = joint.userData.origin || new T.Vector3();
      if (!batches.has(joint)) batches.set(joint, []);
      batches.get(joint).push([shape, color, x - origin.x, y - origin.y, z - origin.z, ...rest]);
    });
    for (const [joint, parts] of batches) bake(joint, (add) => parts.forEach((args) => add(...args)));
    return;
  }
  return bake(parent, draw);
}

function bake(parent, draw) {
  const vertices = [],
    colors = [],
    pivot = new T.Object3D(),
    point = new T.Vector3(),
    tint = new T.Color();
  function add(shape, c, x, y, z, w, h, d, roll = 0, yaw = 0, pitch = 0) {
    pivot.position.set(x, y, z);
    pivot.scale.set(w, h, d);
    pivot.rotation.set(pitch, yaw, roll);
    pivot.updateMatrix();
    tint.set(c);
    const geo = shapes[shape],
      pos = geo.attributes.position;
    for (let i = 0; i < (geo.index?.count ?? pos.count); i++) {
      point.fromBufferAttribute(pos, geo.index ? geo.index.getX(i) : i).applyMatrix4(pivot.matrix);
      vertices.push(point.x, point.y, point.z);
      colors.push(tint.r, tint.g, tint.b);
    }
  }
  draw(add);
  if (!vertices.length) return;
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  const mesh = new T.Mesh(geo, new T.MeshStandardMaterial({ vertexColors: true, flatShading: true }));
  mesh.castShadow = mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

export function treeWind(grove) {
  const wind = { value: 0 };
  // Bend the batched pine tops and their snow caps without moving the roots.
  grove.material.onBeforeCompile = (shader) => {
    shader.uniforms.windTime = wind;
    shader.vertexShader =
      'uniform float windTime;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      float phase = windTime * 1.4 + position.x * .26 + position.z * .18;
      transformed.xz += vec2(sin(phase) + .34 * sin(phase * 2.2), .52 * cos(phase))
                        * max(0.,position.y - .4) * .031;
    `,
      );
  };
  return (t) => {
    wind.value = t;
  };
}

export function landscape(scene) {
  const pines = [];
  let seed = 319;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  detail(scene, (add) => {
    add = snowy(add);
    function pine(x, z, h) {
      // Allow an occasional glade. Keep room for the cottage roofs and the hilltop dome.
      if (Math.abs(x) < 5.8 && z < -20 || z > 24 && x < -4 && x > -16) return;
      if (z > 13) h = Math.min(h, 2.95);
      if (pines.some(([px, pz, ph]) => Math.hypot(x - px, z - pz) < .19 * (h + ph))) return;
      pines.push([x, z, h]);
    }
    for (let i = 0; i < 155; i++) {
      const a = i * 2.4,
        r = 35 + rand() * 2,
        x = r * Math.cos(a),
        z = r * Math.sin(a);
      const h = z < -24 ? 3 + rand() * 7 : rand() * 2;
      // Leave pockets of sand between slate outcrops where the south coast is sheltered.
      const width = 2 + rand() * 3, depth = 3 + rand() * 2;
      if ((z < 3 || Math.sin(a * 7 + .7) > -.45) && !(z > 29 && Math.abs(x + 10) < 5)) {
        add('stone', i % 2 ? 0x687485 : 0x51596c, x, -.88, z, width, h + 1, depth, a * .12, -a);
      }
      if (z < -24 || (Math.abs(x) > 30 && z < 12)) pine(x * 0.89, z * 0.89, 3 + rand() * 5);
      add('stone', 0xb8f5e9, 39 * Math.cos(a), -1.38, 39 * Math.sin(a), 0.25, 0.065, 1 + rand() * 2, 0, -a);
    }
    for (let i = 0; i < 490; i++) {
      const a = rand() * tau,
        r = Math.sqrt(rand()) * 32,
        x = r * Math.cos(a),
        z = r * Math.sin(a);
      if (
        Math.hypot(x + 22, z - 19) < 7.5 ||
        Math.hypot(x - 18, z - 16) < 7 ||
        (Math.abs(x) < 11 && z > -19 && z < 17) ||
        (x < -5 && z > 16 && z < 26) ||
        (Math.abs(x) > 10 && z < -5 && r < 27) ||
        (Math.abs(x) > 18 && Math.abs(z) < 6)
      )
        continue;
      if (onStreet(x,z,.52)) continue;
      const edge = r > 28 || (z < -8 && Math.abs(x) > 7);
      const y = Math.hypot(Math.abs(x) - 18, z + 14) < 10.5 ? x < 0 ? .275 : .355 : .05;
      if (edge && i % 3 === 0) pine(x, z, 2 + rand() * 3);
      else if (edge || i % 6 === 0) {
        if (Math.abs(x + 26.5) < 1.93 && Math.abs(z + 4) < 3.95) continue;
        if (z > 23 && x > -15 && x < -3) continue;
        const young = i % 4 === 1;
        const leaves = young ? 0x88a648 : i % 2 ? 0x347458 : 0x4b825c;
        const size = .62 + .36 * Math.cos(i * 1.74) ** 2;
        if (!young) add('stone', 0x285c4c, x, y + .31 * size, z, size, size * .78, size);
        for (let j = 0; j < 6; j++) {
          const b = i + j * 2.4, span = size * (.25 + .21 * (j % 2));
          const px = x + span * Math.cos(b), pz = z + span * Math.sin(b);
          const py = y + size * (young ? .21 : j % 2 ? .33 : .52);
          add('gem', j % 3 ? leaves : 0x90b75e, px, py, pz, .42 * size, size, .5 * size, -.72 - .1 * j, -b);
          if (!young && j % 2 === 0 && i % 5 < 2)
            add('stone', j ? 0xcf3f3e : 0xea7c45, px, py + .18, pz, .19, .21, .18);
        }
      } else {
        for (let j = -1; j <= 1; j++)
          add('cone', 0x568936, x + j * 0.1, y + 0.14, z, 0.12, 0.38, 0.13, -j * 0.47);
        add('stone', [ivory, gold, 0xff7965][i % 3], x, y + 0.38, z, 0.17, 0.16, 0.17);
      }
    }
    // Wind-shaped marram and shell banks bridge the turf and beach without a solid rim.
    for (let i = 0; i < 92; i++) {
      const a = i * 2.4, dx = Math.cos(a), dz = Math.sin(a);
      if (dz < -.5) continue;
      const r = 33 + .65 * Math.sin(i);
      const x = r * dx, z = r * dz;
      if (z > 29 && Math.abs(x + 10) < 2.8) continue;
      const reed = Math.cos(a * 9 - .33) > -.13;
      for (let j = 0; j < 5; j++) {
        const span = .32 * Math.sin(j * 1.62 + i);
        const px = x + j * .16 * dz + span * dx;
        const pz = z - j * .16 * dx + span * dz;
        if (reed) {
          const h = .51 + .29 * Math.cos(i * 2.1 + j);
          add('gem', j % 2 ? 0xa0a358 : 0xc6b566, px, h * .36, pz, .11, h, .18, -.43 + j * .21, -a);
        } else {
          add('gem', j % 2 ? 0xc5ac87 : 0xe5c490, px, -.023, pz, .46, .088, .73, 0, -a + j);
        }
      }
      if (i % 4 === 1) {
        const sx = 34.1 * dx, sz = 34.1 * dz;
        for (let j = 0; j < 5; j++) {
          const b = j * tau / 5 + i;
          add('gem', 0xde815c, sx + .15 * Math.cos(b), -.006, sz + .15 * Math.sin(b), .4, .105, .18, 0, -b);
        }
      }
    }
    // Snow line above the quarry
    for (let i = 0; i < 9; i++) {
      const x = 9 + i * 2.28,
        z = -24 + Math.sin(i) * 1.32,
        h = 5 + 4 * Math.sin(i * 1.76) ** 2;
      // Staggered spurs break up the straight ridge. Their caps follow the same facets.
      const cliff = [0x475a71, 0x687899, 0x5f7484][i % 3];
      const width = 4.8 + 1.45 * Math.sin(2.13 * i) ** 2;
      const snow = 0.24 + 0.09 * Math.sin(i * 2.3);
      add('cone', cliff, x, h * 0.47, z, width, h, 5, 0, i);
      add('cone', 0xe4eef7, x, h * (0.98 - snow / 2), z, width * snow, h * snow, 5 * snow, 0, i);
      for (const s of [-1, 1]) {
        const spur = h * (0.41 + 0.26 * Math.cos(i * 3.4 + s) ** 2);
        add('cone', s > 0 ? 0x6b7e90 : 0x42596d, x + s, spur * 0.48, z + 1.1, 2.7, spur, 2.55, 0, i + s);
        add('cone', 0xc4dce9, x + s, spur * 0.89, z + 1.1, 0.57, spur * 0.21, 0.54, 0, i + s);
      }
    }
    // Raised tidal pool with a cobble bank.
    add('drum', 0x58b5aa, -23, 0.09, 20, 11, 0.16, 10);
    add('drum', 0x137f89, -23, 0.16, 20, 9.7, 0.06, 8.7);
    for (let i = 0; i < 42; i++) {
      const a = (i * tau) / 42;
      add(
        'stone',
        i % 2 ? 0x84918b : 0xbfb196,
        -23 + 5.45 * Math.cos(a),
        0.12,
        20 + 5 * Math.sin(a),
        1.22,
        0.4 + rand() * 0.56,
        1,
      );
      add('stone', i % 2 ? 0x82dace : 0x45bdb0, -23 + rand() * 6 - 3, 0.2, 20 + rand() * 5 - 2.5, 0.2 + rand() * 0.6, 0.012, 0.05);
      if (i % 3 === 0 && i !== 36) {
        const px = -23 + 5.03 * Math.cos(a), pz = 20 + 4.67 * Math.sin(a);
        for (const s of [-1, 0, 1]) {
          add('gem', s ? 0x447e60 : 0x7ca45b, px + s * 0.14, 0.43, pz, 0.21, 0.98, 0.14, -s * 0.43);
        }
        if (i % 2) {
          add('box', 0x698649, px, 0.65, pz, 0.042, 0.93, 0.042);
          add('stone', 0x985438, px, 1.14, pz, 0.13, 0.43, 0.13);
        }
      }
    }
    for (const a of [0.54, 1.35, 2.93, 3.92]) {
      const x = -23 + 4.14 * Math.cos(a), z = 20 + 3.72 * Math.sin(a);
      for (const s of [1,-1]) {
        add('drum', s > 0 ? 0x4c9362 : 0x386954, x + s * 0.24, 0.21, z + s * 0.13, 0.6, 0.028, 0.5);
      }
      for (let j = 0; j < 6; j++) {
        const b = j * tau / 6;
        add('gem', j % 2 ? 0xffccc1 : ivory, x + 0.23 + Math.cos(b) * 0.09, 0.31, z + 0.13 + Math.sin(b) * 0.09, 0.13, 0.29, 0.14, -1, -b);
      }
      add('stone', gold, x + 0.23, 0.37, z + 0.13, 0.13, 0.14, 0.13);
    }
    // Central wayfinder and garden.
    for (let i = 0; i < 3; i++)
      add('drum', [0x69768a, ivory, jade][i], 0, 0.16 + i * 0.18, 0, 4 - i * 0.49, 0.2, 4 - i * 0.49);

    add('drum', 0x125560, 0, 0.63, 0, 2.65, 0.06, 2.65);
    for (let i = 0; i < 16; i++) {
      const a = (i * tau) / 16, dx = Math.cos(a), dz = Math.sin(a);
      add('gem', i % 2 ? ivory : gold, dx * 0.77, 0.67, dz * 0.77, i % 2 ? 0.51 : 1.26, 0.085, 0.19, 0, -a);
      if (i % 2) continue;
      const height = i % 4 ? 0.44 : 0.76;
      add('cone', gold, dx * 1.32, 0.62 + height / 2, dz * 1.32, 0.27, height, 0.27);
      add('gem', 0x75f3d7, dx * 1.32, 0.62 + height, dz * 1.32, 0.19, 0.24, 0.19);
    }
  });
  const grove = detail(scene, (add) => {
    add = snowy(add);
    for (const [x, z, h] of pines) {
      add('drum', oak, x, h * 0.23, z, h * 0.083, h * 0.46, h * 0.083);
      const tint = Math.sin(x * 1.35 + z * 0.38);
      const cedar = tint < -.72;
      if (cedar) {
        // Rounded, many-headed cedars alternate with the pointed alpine firs.
        for (let j = 0; j < 6; j++) {
          const a = j * 2.4 + z, r = h * (.16 - .029 * j);
          const w = h * (.39 - j * .022);
          const cx = x + Math.cos(a) * r, cz = z + Math.sin(a) * r;
          add('stone', j < 2 ? 0x214e47 : j < 4 ? 0x3f7355 : 0x588560, cx, (.35 + .097 * j) * h,
            cz, w, w * 1.41, w, -.14, -a);
          if (j === 5 && z < -20)
            add('stone', 0xdbece8, cx, h * .989, cz, w * .74, w * .43, w * .74);
        }
        continue;
      }
      const foliage = tint > 0 ? [0x17484b, 0x24655a, 0x369568] : [0x1e4250, 0x326367, 0x5b9382];
      for (let i = 0; i < foliage.length; i++) {
        const w = h * (0.59 - i * 0.112 + tint * 0.066);
        const y = h * (0.44 + i * 0.2), yaw = x + i * 0.56;
        add('cone', foliage[i], x, y, z, w, h * 0.49, w, 0, yaw);
        // Hanging tips are deliberately irregular so neighbouring firs don't tile.
        for (let j = 0; j < 4; j++) {
          const a = j * tau / 4 + yaw;
          const r = w * 0.39;
          add('gem', foliage[i], x + r * Math.cos(a), y - h * (0.158 + 0.024 * Math.sin(a)), z + r * Math.sin(a),
            w * 0.26, w * 0.59, w * 0.33, 0.72, -a);
        }
      }
    }
  });
  const sway = treeWind(grove);
  const beacon = detail(scene, (add) => {
    add('gem', 0x57ece6, 0, 0, 0, 1.5, 2.7, 1.5);
    for (let i = 0; i < 5; i++) {
      const a = (i * tau) / 5;
      add('gem', gold, Math.cos(a) * 0.94, Math.sin(a * 2) * 0.24, Math.sin(a) * 0.94, 0.18, 0.42, 0.18);
    }
  });
  beacon.material.emissive.setHex(0x0b4849);
  return (t) => {
    sway(t);
    beacon.rotation.y = t * 0.52;
    beacon.position.y = 2.16 + 0.14 * Math.sin(t * 1.65);
  };
}

export function foliage(group, {species,canopy,scale}, i, trail) {
  const pine = ['yew','redwood','spruce'].includes(species);
  const thorn = ['unholy','cursed','carrion'].includes(species);
  const magic = ['magic','mystic','revenant','elderwood'].includes(species);
  const hanging = species==='willow' || species==='grove';
  const bark = thorn ? 0x433242 : magic ? 0x644569 : species==='redwood' ? 0x94472c : 0x744229;
  const shade = new T.Color(canopy).multiplyScalar(.55);
  const tip = new T.Color(canopy).lerp(new T.Color(0xffefb4),.21);
  // Leave a tool swing and headroom on the trail-facing side of each trunk.
  const approach = trail ? trail.clone().sub(group.position).setY(0).normalize() : new T.Vector3(0, 0, 1);
  const clearance = Math.max(0, 2.26 / scale - (pine ? .96 : 1.69));
  const mesh = detail(group, add => {
    let rise = 0;
    function part(shape,c,x,y,z,w,h,d,roll=0,yaw=0){
      add(shape,c,x*scale,(y+rise)*scale,z*scale,w*scale,h*scale,d*scale,roll,yaw);
    }
    const trunk = 2.3 + clearance;
    part('drum',bark,0,trunk/2,0,.55,trunk,.54);
    part('cone',bark,0,.8,0,.87,1.6,.87);
    for(let j=0;j<5;j++){
      const a = i+j*tau/5;
      part('gem',bark,.39*Math.cos(a),.24,.39*Math.sin(a),.35,1.19,.35,.98,-a);
    }
    rise = clearance;
    if(pine) {
      const n = species==='redwood'?5:species==='yew'?3:4;
      for(let j=0;j<n;j++){
        const w = 2.75-j*.38;
        const y = 2+j*.63;
        part('cone',j===0?shade:canopy,0,y,0,w,1.99,w,0,j);
        for(let k=0;k<5;k++){
          const a = j+k*tau/5;
          part('gem',j%2?canopy:shade,w*.4*Math.cos(a),y-.6,w*.4*Math.sin(a),.63,1.24,.54,.83,-a);
        }
      }
      return;
    }
    const n = 4 + i%3;
    const crown = species==='hornbeam'?4.2:species==='oak'?3.45:3.72;
    for(let j=0;j<n;j++){
      const a = i+j*tau/n, dx = Math.cos(a), dz = Math.sin(a);
      const y = 2.48 + Math.sin(j+i)**2*.55;
      part('drum',bark,.47*dx,1.95,.47*dz,.238,1.62,.23,-.71,-a);
      if(thorn) {
        part('cone',bark,.95*dx,y,.95*dz,.32,1.65,.32,-.19,-a);
        part('cone',bark,1.16*dx,y+.03,1.16*dz,.22,.98,.22,-.97,-a);
        part('gem',canopy,1.03*dx,y+.8,1.03*dz,.43,.79,.41,-.12,-a);
        part('gem',0xff854a,.81*dx,y-.35,.81*dz,.21,.55,.19);
      } else {
        part('stone',j%2?shade:canopy,.84*dx,y,.84*dz,1.62,1.35,1.51,.16,-a);
        part('stone',canopy,.88*dx,y+.42,.88*dz,1.29,1.11,1.25);
        for(let s=-1;s<=1;s++){
          const ex = 1.36*dx-.33*s*dz, ez = 1.36*dz+.33*s*dx;
          const drape = hanging && ex*approach.x+ez*approach.z < 1;
          part('gem',s?canopy:tip,ex,y+(drape?-.61:.2),ez,.44,drape?2.19:.89,.48,drape?.08:.65,-a);
        }
        if(magic)part('gem',0xb9fff6,1.28*dx,y-.42,1.28*dz,.28,.74,.29,.2,-a);
        if(species==='linden'||species==='normal')part('stone',gold,1.44*dx,y-.31,1.44*dz,.23,.26,.24);
      }
    }
    part(thorn?'gem':'stone',canopy,0,crown-.45,0,thorn?1.41:2.21,1.97,thorn?1.38:2.16);
    part(magic||thorn?'gem':'stone',tip,.13,crown+.04,.09,1.52,magic?1.92:1.17,1.47);
  });
  if(magic)mesh.material.emissive.setHex(canopy).multiplyScalar(.12);
}

export function dress(g, kind) {
  detail(g, (add) => {
    add = snowy(add);
    const box = (...args) => add('box', ...args);
    const disk = (c, x, y, z, w, h) => add('drum', c, x, y, z, w, h, w);
    function cottage(x, z, k, roof) {
      box(oak, x, 0.13 * k, z, 1.68 * k, 0.26 * k, 1.51 * k);
      box(oak, x, 1.11 * k, z, 1.8 * k, 0.13 * k, 1.63 * k);
      for (const side of sides) {
        box(oak, x + side * 0.79 * k, 0.6 * k, z - 0.69 * k, 0.12 * k, 1.17 * k, 0.13 * k);
        box(oak, x + side * 0.81 * k, 0.65 * k, z, 0.08 * k, 0.55 * k, 0.64 * k);
        for (const t of sides)
          box(gold, x + side * 0.85 * k, 0.65 * k, z + t * 0.13 * k, 0.045 * k, 0.38 * k, 0.2 * k);
        box(oak, x + side * 0.44 * k, 0.66 * k, z - 0.73 * k, 0.47 * k, 0.5 * k, 0.07 * k);
        box(gold, x + side * 0.44 * k, 0.66 * k, z - 0.78 * k, 0.33 * k, 0.36 * k, 0.04 * k);
      }
      box(ivory, x, k * 0.6, z, k * 1.6, k * 1.2, k * 1.45);
      for(let n=0;n<5;n++) {
        const r=1-n*.2;
        const tint=new T.Color(roof).offsetHSL(.008*n,0,.022*n);
        add('roof', tint, x, k*(1.12+n*.228+r*.56), z, 2.14*k*r, 1.12*k*r, 2.03*k*r);
        box(oak,x,(1.1+n*.228)*k,z,2.08*k*r,.055*k,1.98*k*r);
      }
      box(0xac6337,x,.955*k,z+.8*k,.67*k,.079*k,.32*k,0,0,.18);
      for(const side of sides) {
        box(oak,x+side*.69*k,.82*k,z+.739*k,.083*k,.59*k,.082*k,-side*.5);
        box(0x8b4b29,x+side*.44*k,.69*k,z-.808*k,.045*k,.45*k,.02*k);
        box(0x8b4b29,x+side*.44*k,.69*k,z-.808*k,.38*k,.045*k,.02*k);
      }
      box(0x924a37,x+.54*k,2.28*k,z-.18*k,.41*k,.14*k,.43*k);
      box(ivory,x+.54*k,2.38*k,z-.18*k,.41*k,.057*k,.42*k);
      box(oak, x, k * 0.44, z + k * 0.74, 0.42 * k, 0.89 * k, 0.06 * k);
      box(ink, x + 0.54 * k, 1.86 * k, z - 0.18 * k, 0.29 * k, 0.95 * k, 0.32 * k);
      for (const s of sides) {
        box(oak, x + s * 0.74 * k, 0.59 * k, z + 0.72 * k, 0.11 * k, k * 1.2, 0.12 * k);
        box(gold, x + s * 0.46 * k, 0.68 * k, z + 0.74 * k, 0.28 * k, 0.33 * k, 0.08 * k);
        box(oak, x + s * 0.46 * k, 0.48 * k, z + 0.75 * k, 0.36 * k, 0.07 * k, 0.13 * k);
      }
    }
    switch (kind) {
      case 'township':
        cottage(0, -4.8, 1.7, jade);
        break;
      case 'house':
        cottage(0, 0, 1, 0xb44434);
        break;
      case 'shop':
        for (const s of sides) box(oak, s * 1.03, 1.09, 0, 0.12, 2.19, 0.13);
        for (let i = -3; i <= 3; i++) {
          const c = i % 2 ? ivory : 0xe33844;
          box(c, i * 0.36, 2.31, 0.12, 0.361, 0.11, 1.85, 0, 0, 0.14);
          add('stone', c, i * 0.36, 2.08, 1, 0.39, 0.35, 0.17);
        }
        break;
      case 'bank':
        cottage(0, -2.15, 1.75, 0x35537c);
        for (const s of sides) box(gold, s * 0.6, 0.49, 0, 0.12, 0.98, 1.17);
        box(ink, 0, 0.55, 0.61, 0.11, 0.17, 0.05);
        break;
      case 'thieving': {
        // A silk awning over the pawnbroker's open counter.
        const plum = 0x582d76,
          violet = 0x824397;
        for (let i = 0; i < 4; i++) {
          const k = 1 - i / 4;
          add('roof', i % 2 ? violet : plum, 0, 2.77 - 0.46 * k, 0, 2.28 * k, 0.98 * k, 1.73 * k);
        }
        disk(gold, 0, 2.76, 0, 0.155, 0.21);
        add('gem', 0x46dcc5, 0, 2.95, 0, 0.22, 0.31, 0.22);
        box(ink, 0, 1.856, 0, 2.16, 0.11, 1.56);
        box(oak, 0, 0.41, 0, 1.64, 0.82, 1.03);
        box(0xb16a43, 0, 0.84, 0, 1.86, 0.126, 1.26);
        box(plum, 0, 0.91, 0, 1.36, 0.027, 1.17);
        for (const s of sides) {
          for (const y of [0.24, 0.587]) {
            box(0x95513a, 0, y, s * 0.528, 1.34, 0.28, 0.043);
            for (const x of [-0.45, 0.45]) disk(gold, x, y, s * 0.57, 0.086, 0.089);
          }
          for (const t of sides) {
            box(oak, s * 0.812, 0.946, t * 0.513, 0.13, 1.89, 0.13);
            for (const y of [0.11, 0.99, 1.735]) disk(gold, s * 0.812, y, t * 0.513, 0.19, 0.066);
          }
          for (let j = -3; j <= 3; j++) {
            add('gem', j % 2 ? violet : plum, j * 0.303, 1.795, 0.775 * s, 0.34, 0.38, 0.068);
            disk(gold, j * 0.303, 1.607, 0.775 * s, 0.046, 0.057);
          }
          // Strap-bound cashbox and two jewel catches.
          box(gold, -0.32 + s * 0.18, 1.078, 0, 0.049, 0.318, 0.43);
          add('gem', 0x52dddb, -0.32, 1.074, s * 0.22, 0.114, 0.156, 0.067);
        }
        box(ink, -0.32, 1.078, 0, 0.58, 0.306, 0.404);
        box(gold, -0.32, 1.11, 0, 0.59, 0.031, 0.422);
        for (let i = 0; i < 6; i++) {
          const x = 0.17 + (i % 2) * 0.242,
            z = Math.floor(i / 2) * 0.24 - 0.24;
          for (let j = 0; j <= (i * 7) % 5; j++)
            disk(j % 2 ? 0xe79130 : 0xffd663, x, 0.946 + j * 0.043, z, 0.193, 0.043);
        }
        break;
      }
      case 'plot':
        for (const side of sides) {
          box(0x9e6237, side * 1.1, 0.18, 0, 0.1, 0.24, 2.18);
          box(0xb17547, 0, 0.18, side, 2.2, 0.24, 0.11);
          for (const z of sides) {
            box(oak, side * 1.084, 0.203, z * 0.991, 0.186, 0.407, 0.179);
            box(0xc18855, side * 1.084, 0.419, z * 0.991, 0.176, 0.033, 0.163);
          }
        }
        for (let j = -2; j <= 2; j++) box(0x75442b, j * 0.421, 0.22, 0, 0.32, 0.08, 1.83);
        break;
      case 'farming':
        for (const s of sides) {
          for (let j = -4; j <= 4; j++) box(oak, s * 2.81, 0.43, j, 0.14, 0.87, 0.15);
          box(0xb88247, s * 2.81, 0.59, 0, 0.16, 0.13, 8.1);
        }
        cottage(0, 6, 1.43, 0xb84331);
        break;
      case 'pier':
        for (let i = 0; i < 11; i++) {
          const z = i * 0.72 - 2.6;
          for (const s of sides) {
            disk(ink, s * 1.12, 0.227, z, 0.069, 0.025);
            box(
              i % 3 === 0 ? 0x613c2a : 0x9e683c,
              0.31 * Math.sin(i * 5),
              0.224,
              z + s * 0.16,
              1.3 + 0.61 * Math.cos(i * 2 + s),
              0.012,
              0.024,
              0,
              0.033 * s,
            );
          }
        }
        for (const y of [1.88, 2.31]) box(ink, 1.2, y, 4.6, 0.46, 0.081, 0.46);
        add('roof', jade, 1.2, 2.46, 4.6, 0.61, 0.29, 0.61);
        add('gem', gold, 1.2, 2.61, 4.6, 0.11, 0.19, 0.11);
        for (const s of sides)
          for (const t of sides) box(oak, 1.2 + s * 0.17, 2.1, 4.6 + t * 0.17, 0.044, 0.43, 0.044);

        for (const s of sides)
          for (let i = 0; i < 4; i++) {
            disk(oak, s * 1.28, 0.24, i * 2.16 - 2.45, 0.22, 1.09);
            disk(ivory, s * 1.28, 0.66, i * 2.16 - 2.45, 0.24, 0.095);
          }
        break;
      case 'cooking':
      case 'firemaking':
        disk(0x483739, 0, 0.076, 0, 1.73, 0.11);
        for (let i = 0; i < 12; i++) {
          const a = (i * tau) / 12;
          if (kind === 'firemaking')
            box(
              i % 2 ? 0x775c53 : 0x987362,
              0.91 * Math.cos(a),
              0.179,
              0.91 * Math.sin(a),
              0.23,
              0.345,
              0.447,
              0,
              -a,
            );
          add(
            'gem',
            i % 2 ? 0xf57636 : 0xffbd56,
            0.57 * Math.cos(a),
            0.19,
            0.57 * Math.sin(a),
            0.24,
            0.19,
            0.23,
          );
        }
        for (const s of sides) {
          box(oak, 0, 0.23, s * 0.27, 1.65, 0.27, 0.26, 0, s * 0.59);
        }
        if (kind === 'cooking') {
          for (const s of sides) {
            box(oak, s * 0.86, 1, 0, 0.146, 2.12, 0.146, s * 0.16);
            box(gold, s * 0.713, 1.97, 0, 0.227, 0.174, 0.197);
            box(ink, s * 0.393, 1.193, 0, 0.246, 0.104, 0.177);
            box(0x775c51, s * 0.214, 1.629, 0, 0.053, 0.688, 0.058, s * 0.575);
          }
          disk(0x724939, 0, 1.365, 0, 0.853, 0.232);
          disk(0xc58c56, 0, 1.492, 0, 0.816, 0.09);
          disk(0xe76830, 0, 1.54, 0, 0.704, 0.031);
          for (let j = 0; j < 6; j++) {
            const x = 0.244 * Math.cos(j * 2.4),
              z = 0.256 * Math.sin(j * 2.4);
            add('stone', [ivory, 0x70ba62, 0xffb93e][j % 3], x, 1.572, z, 0.114, 0.088, 0.152);
          }
          box(ink, 0, 1.94, 0, 1.86, 0.09, 0.11);
          disk(ink, 0, 1.862, 0, 0.062, 0.226);
        }
        break;
      case 'smithing':
        for (let row = 0; row < 5; row++) {
          const y = 0.185 + row * 0.329;
          for (const s of sides) {
            for (let j = -1; j <= 1; j++)
              box((row + j) % 2 ? 0x86605a : 0xa16850, 1.04 * s, y, 0.545 * j, 0.128, 0.31, 0.52);
            box(0x8a6260, s * 0.854, y, 0.861, 0.332, 0.303, 0.11);
          }
        }
        box(ink, 0, 1.653, 0, 2.283, 0.118, 1.852);
        box(0x784a3b, 0, 2.15, -0.29, 1, 1.51, 0.98);
        for (let row = 0; row < 4; row++) {
          const y = 1.876 + row * 0.248;
          for (const s of sides) {
            box((row + s) % 3 ? 0xb56d51 : 0x9a5c4a, s * 0.245, y, 0.21, 0.47, 0.224, 0.078);
            box(row % 2 ? 0x8a5142 : 0xa5634f, s * 0.508, y, -0.29, 0.074, 0.223, 0.941);
          }
        }
        box(ink, 0, 2.904, -0.29, 1.318, 0.178, 1.234);
        box(0xb78361, 0, 3.055, -0.29, 1.134, 0.126, 1.086);
        box(ink, 0, 3.116, -0.29, 0.849, 0.053, 0.791);
        box(ink, 0, 0.57, 0.891, 1.213, 0.976, 0.084);
        box(ink, 0, 0.243, 1.02, 1.237, 0.12, 0.382);
        for (let i = -2; i <= 2; i++)
          add(
            'cone',
            i % 2 ? 0xff852f : gold,
            0.184 * i,
            0.479,
            1.041,
            0.231,
            0.636 - 0.096 * Math.abs(i),
            0.221,
            i * 0.113,
          );
        for (let i = 0; i < 7; i++) {
          const a = (Math.PI * i) / 6;
          box(0xb29680, 0.68 * Math.cos(a), 0.66 + 0.66 * Math.sin(a), 0.9, 0.29, 0.31, 0.28, a);
        }
        box(ink, -1.5, 0.71, 1.2, 1.34, 0.16, 0.62);
        box(0x8698b0, -1.5, 0.795, 1.2, 1.294, 0.055, 0.602);
        for (const s of sides) {
          box(ink, -1.5 + s * 0.398, 0.328, 1.476, 0.115, 0.685, 0.071);
          add('gem', gold, -1.5 + s * 0.398, 0.537, 1.526, 0.104, 0.106, 0.066);
        }
        break;
      case 'crafting':
        box(0xe49b53, 0, 0.9, 0, 2, 0.11, 1.2);
        for (let i = -2; i <= 2; i++)
          box(i % 2 ? 0xc8854c : 0xd19961, 0, 0.966, i * 0.232, 1.99, 0.041, 0.221);
        box(0x24695f, 0, 0.994, 0, 0.857, 0.036, 1.138);
        disk(0x71493b, 0, 1.013, 0, 0.567, 0.092);
        disk(gold, 0, 1.064, 0, 0.425, 0.063);
        for (const s of sides) {
          for (const j of sides) {
            box(oak, 0.826 * s, 0.45, 0.49 * j, 0.16, 0.9, 0.15);
            box(ink, 0.826 * s, 0.148, 0.49 * j, 0.192, 0.124, 0.173);
            box(0xb57240, 0.355 * j, 0.59, 0.524 * s, 0.643, 0.288, 0.078);
            add('stone', gold, 0.355 * j, 0.59, 0.596 * s, 0.107, 0.097, 0.119);
          }
          box(0x593d38, 0.681 * s, 1.01, 0, 0.449, 0.065, 0.486);
          add('gem', s < 0 ? gold : jade, s * 0.674, 1.213, s < 0 ? 0.36 : 0, 0.36, 0.39, 0.36);
          disk(oak, 0.648 * s, 1.106, -0.416, 0.131, 0.276);
          disk(s < 0 ? ivory : 0xb54e5a, 0.648 * s, 1.111, -0.416, 0.201, 0.173);
        }
        break;
      case 'fletching': {
        const walnut = 0x563323,
          maple = 0xd9944d,
          pine = 0x277268,
          linen = 0xffe7b4;
        // Trestles, through-tenons and breadboard ends.
        for (const s of sides) {
          box(walnut, 0, 0.676, s * 0.742, 1.02, 0.15, 0.146);
          box(0xc78746, 0, 0.784, s * 0.928, 1.16, 0.112, 0.102);
          box(oak, s * 0.46, 0.244, 0, 0.12, 0.104, 1.67);
          box(walnut, s * 0.529, 0.581, 0, 0.071, 0.302, 1.63);
          box(pine, s * 0.564, 0.586, 0, 0.02, 0.229, 1.418);
          for (const t of sides) {
            const x = s * 0.454,
              z = t * 0.75;
            box(0x99552f, x, 0.35, z, 0.165, 0.7, 0.166);
            box(walnut, x, 0.077, z, 0.205, 0.146, 0.217);
            box(maple, x, 0.17, z, 0.19, 0.035, 0.197);
            box(0xebc366, x, 0.375, z, 0.178, 0.04, 0.18);
            box(0xc88c50, x, 0.843, t * 0.93, 0.037, 0.012, 0.044);
            box(0xb7763f, s * 0.36, 0.34, t * 0.75, 0.11, 0.51, 0.1, -s * 0.52);
            add('gem', gold, s * 0.581, 0.59, t * 0.631, 0.035, 0.126, 0.1);
          }
        }
        for (let i = -2; i <= 2; i++) box(i % 2 ? maple : 0xe4ab62, i * 0.232, 0.784, 0, 0.226, 0.112, 1.752);
        // A strung bow hanging from brass pegs on the outward apron.
        for (const s of sides) {
          disk(gold, 0.603, 0.593, s * 0.46, 0.059, 0.121);
          for (let i = 0; i < 7; i++) {
            const a = (i + 0.5) * 0.173;
            box(
              i === 6 ? gold : 0xf29b3e,
              0.61,
              0.439 + 0.275 * Math.cos(a),
              s * 0.694 * Math.sin(a),
              0.054,
              0.049,
              0.026 + 0.173 * Math.hypot(0.694 * Math.cos(a), 0.275 * Math.sin(a)),
              0,
              0,
              s * Math.atan(0.396 * Math.tan(a)),
            );
          }
        }
        box(linen, 0.613, 0.534, 0, 0.02, 0.015, 1.314);
        box(oak, 0.612, 0.712, 0, 0.078, 0.074, 0.246);
        for (const s of sides) box(gold, 0.612, 0.71, s * 0.109, 0.081, 0.08, 0.026);
        // A low cutting mat leaves a clear lane along the player's side.
        box(0x174648, -0.222, 0.85, 0, 0.701, 0.02, 1.567);
        box(0x478476, -0.222, 0.865, 0, 0.656, 0.012, 1.496);
        for (let i = -7; i <= 7; i++)
          box(linen, 0.067, 0.873, i * 0.096, i % 2 ? 0.031 : 0.055, 0.006, 0.008);
        for (let i = 0; i < 9; i++)
          box(
            i % 2 ? linen : maple,
            0.167 + 0.086 * Math.sin(i * 13),
            0.855,
            (i - 4) * 0.113,
            0.024,
            0.018,
            0.092,
            0,
            i * 1.9,
          );
        // Thread reels, wax pot and an open stock drawer.
        for (let i = 0; i < 3; i++) {
          const z = -0.73 + i * 0.206;
          disk([0xbb5746, linen, pine][i], 0.388, 0.924, z, 0.133, 0.134);
          for (const y of [0.862, 0.994]) disk(oak, 0.388, y, z, 0.172, 0.031);
          disk(maple, 0.388, 1.025, z, 0.068, 0.048);
        }
        disk(0x9e4939, 0.377, 0.893, -0.082, 0.226, 0.102);
        disk(0xf8bf44, 0.377, 0.948, -0.082, 0.181, 0.02);
        box(walnut, 0, 0.394, -0.863, 0.692, 0.126, 0.413);
        for (let i = -3; i <= 3; i++)
          box(i % 2 ? linen : maple, i * 0.082, 0.49, -0.885, 0.042, 0.044, 0.298);
        box(0xb06e41, 0, 0.49, -1.06, 0.745, 0.218, 0.061);
        box(walnut, 0, 0.49, -1.093, 0.251, 0.12, 0.022);
        add('drum', gold, 0, 0.49, -1.117, 0.084, 0.068, 0.084, 0, 0, Math.PI / 2);
        // Kestrel's drying rack and a cup of striped kingfisher plumes.
        function plume(x, y, z, c, a, k) {
          const vane = (shape, tint, r, w, h, d) =>
            add(shape, tint, x - Math.sin(a) * r * k, y + Math.cos(a) * r * k, z, w * k, h * k, d * k, a);
          vane('box', linen, 0.16, 0.018, 0.34, 0.018);
          vane('gem', c, 0.31, 0.174, 0.41, 0.088);
          vane('gem', linen, 0.42, 0.118, 0.17, 0.07);
          vane('gem', c, 0.466, 0.076, 0.11, 0.056);
        }
        for (const s of sides) {
          box(oak, s * 0.433, 1.263, 0.906, 0.073, 0.858, 0.078);
          disk(gold, s * 0.433, 1.668, 0.906, 0.095, 0.064);
          add('gem', pine, s * 0.433, 1.752, 0.906, 0.134, 0.151, 0.135);
        }
        box(maple, 0, 1.57, 0.906, 0.959, 0.073, 0.083);
        for (let i = -2; i <= 2; i++) {
          box(gold, i * 0.167, 1.57, 0.851, 0.045, 0.085, 0.056);
          plume(
            i * 0.167,
            1.564,
            0.845,
            [0xda6048, 0x4693b2, linen, pine, 0xd69035][i + 2],
            Math.PI + 0.082 * i,
            0.93,
          );
        }
        disk(0x724332, 0.378, 1.034, 0.393, 0.26, 0.385);
        for (const y of [0.903, 1.18]) disk(gold, 0.378, y, 0.393, 0.283, 0.049);
        for (let i = -2; i <= 2; i++)
          plume(
            0.378,
            1.167,
            0.393 + i * 0.04,
            [pine, linen, 0xcc563f, 0x3280be, maple][i + 2],
            i * 0.238,
            1.16 - 0.09 * Math.abs(i),
          );
        break;
      }
      case 'agility':
        // Common landing decks, boundary timbers and finish pennants.
        for (const s of sides) {
          box(oak, s * 1.218, 0.055, 0, 0.125, 0.156, 6.57);
          for (let i = 0; i < 4; i++)
            box(i % 2 ? 0xc7864c : 0xe3ab66, 0, 0.062, s * (2.039 + i * 0.348), 2.324, 0.124, 0.342);
          for (const t of sides) {
            const x = t * 1.223,
              z = s * 2.93;
            disk(oak, x, 0.497, z, 0.148, 0.992);
            disk(gold, x, 0.889, z, 0.18, 0.068);
            add('gem', gold, x, 1.05, z, 0.177, 0.255, 0.177);
            box(t < 0 ? 0xd9533d : jade, x + 0.163 * t, 0.67, z, 0.355, 0.311, 0.048);
            box(ivory, x + 0.11 * t, 0.67, z, 0.035, 0.31, 0.051);
            for (let i = 0; i < 3; i++) {
              const xx = t * (0.195 + 0.373 * i);
              box(i % 2 ? ivory : ink, xx, 0.131, s * 2.881, 0.369, 0.017, 0.144);
              box(i % 2 ? ink : ivory, xx, 0.131, s * 3.027, 0.369, 0.017, 0.144);
            }
          }
        }
        break;
      case 'herblore':
        disk(0x765540, 0, 0.105, 0, 1.592, 0.192);
        disk(0xb36f38, 0, 0.329, 0, 1.675, 0.084);
        disk(gold, 0, 1, 0, 1.98, 0.09);
        for (let j = 0; j < 10; j++) {
          const a = (j * tau) / 10;
          add('gem', gold, 0.839 * Math.sin(a), 0.612, 0.839 * Math.cos(a), 0.154, 0.292, 0.11, 0, a);
        }
        for (const s of sides) {
          box(0xb87035, s * 0.922, 0.881, 0, 0.377, 0.132, 0.278);
          box(ink, s * 1.111, 0.884, 0, 0.149, 0.165, 0.407);
        }
        for (let i = 0; i < 7; i++)
          add('stone', 0x64fda9, 0.51 * Math.cos(i), 1.21 + i * 0.13, 0.4 * Math.sin(i), 0.21, 0.21, 0.21);
        break;
      case 'combat':
      case 'prayer':
      case 'runecrafting':
      case 'summoning': {
        const arena = kind === 'combat';
        const r = arena ? 6 : 1.94,
          n = arena ? 12 : 8;
        if (arena) {
          for (let j = 0; j < 48; j++) {
            const a = (j * tau) / 48;
            for (const radius of [3.92, 5.42]) {
              box(
                j % 2 ? 0xab6841 : ivory,
                Math.cos(a) * radius,
                0.153,
                Math.sin(a) * radius,
                0.17,
                0.024,
                radius * 0.117,
                0,
                -a,
              );
            }
          }
        }
        const color =
          { prayer: gold, summoning: 0xff537b, runecrafting: 0x9983ff, combat: 0xc32848 }[kind] || jade;
        if (kind === 'prayer') {
          box(0xad8e7b, 0, 0.18, 0, 2.267, 0.254, 1.419);
          box(0xffeac3, 0, 1.034, 0, 2.324, 0.163, 1.394);
          box(0x476484, 0, 0.74, 0.736, 0.673, 0.836, 0.054);
          box(0x476484, 0, 1.129, 0, 0.673, 0.039, 1.431);
          add('gem', gold, 0, 0.719, 0.771, 0.443, 0.16, 0.05);
          add('gem', gold, 0, 0.719, 0.771, 0.152, 0.564, 0.055);
          for (const s of sides) {
            box(0xc5a06a, s * 0.803, 0.688, 0.614, 0.134, 0.695, 0.108);
            disk(gold, s * 0.808, 1.178, 0, 0.373, 0.152);
            disk(ivory, s * 0.808, 1.394, 0, 0.207, 0.314);
            add('gem', 0xff9139, s * 0.808, 1.674, 0, 0.149, 0.284, 0.146);
          }
        }
        if (kind === 'summoning' || kind === 'runecrafting') {
          const runes = kind === 'runecrafting';
          const y = runes ? 0.421 : 0.091;
          disk(0x523e62, 0, y, 0, 2.598, 0.058);
          disk(ink, 0, y + 0.056, 0, 1.192, 0.112);
          disk(gold, 0, y + 0.127, 0, 0.857, 0.061);
          for (let i = 0; i < 12; i++) {
            const a = (i * tau) / 12;
            const x = Math.sin(a),
              z = Math.cos(a);
            box(color, x, y + 0.049, z, 0.47, 0.051, 0.063, 0, a);
            add(
              'gem',
              i % 2 ? color : gold,
              x * 0.816,
              y + 0.059,
              z * 0.816,
              0.144,
              runes ? 0.271 : 0.076,
              0.268,
              0,
              a,
            );
          }
        }
        for (let i = 0; i < n; i++) {
          const a = (tau * i) / n,
            x = r * Math.cos(a),
            z = r * Math.sin(a);
          if (arena && (i === 11 || Math.cos(a) < -0.75)) continue;
          // Leave the approach and the work surface clear of obelisks.
          const entrance = kind === 'runecrafting' ? 1 : kind === 'prayer' ? 2 : 3;
          if (!arena && (i === entrance || i === entrance + 1)) {
            disk(gold, x, 0.076, z, 0.346, 0.063);
            continue;
          }
          const h = arena ? (z < -0.1 ? 3.6 : 1.3) : kind === 'prayer' && i === 4 ? 0.32 : 1 + 0.56 * Math.cos(a * 2);
          const w = arena ? 1 : 0.41;
          disk(ink, x, h / 2, z, w * 0.83, h);
          for (const y of [0.16, h]) disk(gold, x, y, z, w * 1.09, 0.13);
          if (!arena) add('gem', color, x, h + 0.34, z, 0.37, 0.59, 0.37);
          if (arena && h > 2) box(color, x, 2.23, z + 0.52, 0.79, 1.95, 0.08);
        }
      }
    }
  });
}

// Flat facets through the cheeks, a narrow jaw and a broad brow. Each
// horizontal ring is [height, half width, front, back] in local units.
function carved(rings) {
  const points = [],
    indices = [];
  const outline = [
    [0, 1],
    [0.55, 0.96],
    [0.89, 0.73],
    [1, 0.25],
    [0.97, -0.48],
    [0.68, -0.91],
    [0, -1],
    [-0.68, -0.91],
    [-0.97, -0.48],
    [-1, 0.25],
    [-0.89, 0.73],
    [-0.55, 0.96],
  ];
  const n = outline.length;
  for (const [y, w, front, back] of rings) {
    const first = points.length / 3;
    for (let i = 0; i < n; i++) {
      const [x, z] = outline[i];
      points.push(x * w, y, z * (z > 0 ? front : back));
      if (first) {
        const a = first + i,
          b = first + ((i + 1) % n);
        indices.push(a - n, b - n, b, a - n, b, a);
      }
    }
  }
  const top = points.length / 3 - n;
  for (let i = 1; i < n - 1; i++) indices.push(0, i + 1, i, top, top + i, top + i + 1);
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(points, 3));
  geometry.setIndex(indices);
  return geometry;
}

shapes.face = carved([
  [-0.49, 0.21, 0.28, 0.25],
  [-0.36, 0.41, 0.45, 0.39],
  [-0.12, 0.49, 0.51, 0.48],
  [0.19, 0.5, 0.51, 0.5],
  [0.38, 0.41, 0.43, 0.4],
  [0.5, 0.26, 0.25, 0.24],
]);
shapes.tunic = carved([
  [-0.5, 0.52, 0.51, 0.53],
  [-0.26, 0.46, 0.48, 0.47],
  [0.15, 0.5, 0.54, 0.51],
  [0.36, 0.53, 0.51, 0.49],
  [0.5, 0.36, 0.41, 0.41],
]);

export function adventurer(hero) {
  const teal = hero.isRemote ? 0x316eb1 : 0x19716b;
  const claret = 0xa22c43,
    red = 0xd44943;
  detail(hero.torsoGroup, (add) => {
    add('tunic', teal, 0, 0.364, 0, 0.711, 0.82, 0.443);
    add('tunic', 0x16494f, 0, -0.026, 0, 0.725, 0.063, 0.456);
    add('tunic', oak, 0, 0.17, 0, 0.735, 0.133, 0.507);
    add('box', gold, 0, 0.17, 0.27, 0.195, 0.134, 0.04);
    add('box', 0x482a2b, 0, 0.17, 0.294, 0.117, 0.065, 0.013);
    add('box', gold, 0.05, 0.17, 0.303, 0.084, 0.02, 0.013);
    add('tunic', claret, 0, 0.727, 0, 0.799, 0.162, 0.67);
    add('drum', red, 0, 0.796, 0, 0.791, 0.104, 0.65, -0.09);
    add('box', claret, -0.22, 0.47, 0.26, 0.157, 0.54, 0.066, -0.22);
    add('box', red, -0.145, 0.53, 0.29, 0.135, 0.368, 0.05, 0.12);
    for (const s of sides) {
      add('box', ivory, -0.26, 0.274 + s * 0.025, 0.298, 0.154, 0.021, 0.017, -0.22);
      add('stone', gold, 0.255 * s, 0.17, 0.223, 0.041, 0.041, 0.041);
    }
    add('gem', gold, -0.105, 0.726, 0.36, 0.217, 0.227, 0.083);
    add('gem', jade, -0.105, 0.726, 0.402, 0.134, 0.148, 0.051);
  });
  for (const leg of [hero.leftKnee, hero.rightKnee])
    detail(leg, (add) => {
      add('drum', oak, 0, -0.174, 0, 0.32, 0.26, 0.319);
      add('stone', 0x914c2c, 0, -0.244, 0.071, 0.304, 0.217, 0.387);
      add('drum', 0x3a2430, 0, -0.327, 0.07, 0.325, 0.069, 0.39);
      add('drum', 0xb66d43, 0, -0.075, 0, 0.34, 0.08, 0.33);
      for (const s of sides) add('box', ivory, 0, -0.145, 0.156, 0.127, 0.021, 0.017, s * 0.55);
    });
  for (const arm of [hero.leftArmPivot, hero.rightArmPivot])
    detail(arm, (add) => {
      add('stone', ink, 0, 0, 0, 0.43, 0.42, 0.46);
      add('drum', gold, 0, -0.09, 0, 0.39, 0.07, 0.42);
      add('drum', teal, 0, -0.168, 0, 0.328, 0.096, 0.34);
      add('gem', gold, 0, 0.027, 0.218, 0.127, 0.14, 0.052);
    });
  for (const elbow of [hero.leftElbow, hero.rightElbow])
    detail(elbow, (add) => {
      add('drum', oak, 0, -0.12, 0, 0.33, 0.23, 0.34);
      add('drum', gold, 0, -0.2, 0, 0.35, 0.05, 0.36);
      add('drum', 0x9c5437, 0, -0.049, 0, 0.345, 0.057, 0.35);
    });
  for (const wrist of [hero.leftWrist, hero.rightWrist])
    detail(wrist, (add) => {
      add('stone', 0xf1ad78, 0, 0, 0, 0.29, 0.28, 0.3);
      add('stone', 0xf1ad78, wrist === hero.leftWrist ? 0.097 : -0.097, 0.022, 0.078, 0.12, 0.15, 0.126);
    });
  detail(hero.headGroup, (add) => {
    add('face', 0xf6c08c, 0, 0.253, 0, 0.567, 0.54, 0.532);
    for (const s of sides) {
      add('stone', 0xe2a270, s * 0.271, 0.221, 0, 0.138, 0.179, 0.147);
      add('stone', 0xf48b68, s * 0.181, 0.213, 0.242, 0.107, 0.052, 0.023);
      add('stone', 0x362335, s * 0.118, 0.282, 0.26, 0.082, 0.106, 0.046);
      add('stone', 0xfff8de, s * 0.118 + 0.01, 0.302, 0.285, 0.027, 0.028, 0.014);
      add('box', oak, s * 0.117, 0.359, 0.264, 0.128, 0.028, 0.031, -s * 0.16);
      add('box', oak, s * 0.046, 0.149, 0.257, 0.044, 0.019, 0.019, s * 0.45);
    }
    add('stone', 0xe59467, 0, 0.224, 0.268, 0.061, 0.065, 0.072);
    add('box', oak, 0, 0.141, 0.257, 0.07, 0.018, 0.02);
  });
}

export function creature(g, type, c, name) {
  detail(g, (add) => {
    const dragon = type === 'dragon';
    for (const s of sides) {
      function eye(x, y, z, size = 0.09, color = ink) {
        add('stone', color, s * x, y, z, size, size * 1.25, size);
        if (color !== ink) add('stone', ink, s * x, y, z + size * 0.4, size * 0.42, size * 0.72, size * 0.37);
        add(
          'stone',
          0xfff9cf,
          s * x + size * 0.123,
          y + size * 0.25,
          z + size * 0.505,
          size * 0.296,
          size * 0.29,
          size * 0.18,
        );
      }
      if (type === 'bird') {
        eye(0.15, 0.96, 0.468);
        for (let i = 0; i < 3; i++) {
          add(
            'stone',
            i % 2 ? ivory : 0xe6c68b,
            s * (0.379 + 0.029 * i),
            0.49,
            -0.084 + i * 0.109,
            0.141,
            0.421,
            0.181,
            -s * 0.32,
            0,
            0.46,
          );
          add(
            'cone',
            gold,
            s * (0.153 + 0.052 * (i - 1)),
            0.049,
            0.133,
            0.051,
            0.155,
            0.046,
            0,
            s * 0.29 * (i - 1),
            1.56,
          );
        }
        add('stone', 0xe6dabe, s * 0.32, 0.58, -0.06, 0.29, 0.4, 0.67);
        add('drum', gold, s * 0.15, 0.15, 0, 0.085, 0.32, 0.085);
        add('stone', gold, s * 0.15, 0.06, 0.07, 0.17, 0.11, 0.28);
        add('cone', ivory, s * 0.1, 0.78, -0.41, 0.23, 0.62, 0.28, 0, 0, -0.75);
      } else if (type === 'spider') {
        eye(0.12, 0.767, 0.611, 0.158, 0xf03450);
        eye(0.292, 0.823, 0.522, 0.088, 0xff972b);
        add('gem', c, s * 0.29, 1.21, -0.58, 0.31, 0.19, 0.59);
        add('cone', ivory, s * 0.16, 0.49, 0.59, 0.14, 0.35, 0.14, Math.PI);
        if (s > 0) add('stone', ink, 0, 0.77, -0.59, 1.23, 1.13, 1.24);
        for (let i = 0; i < 4; i++) {
          const z = i * 0.38 - 0.62;
          add('drum', ink, s * 0.84, 0.72, z, 0.14, 0.93, 0.14, s * 0.39);
          add('cone', ink, s * 1.23, 0.52, z, 0.21, 1.23, 0.22, Math.PI + s * 0.38);
          add('stone', c, s * 1.013, 1.067, z, 0.208, 0.197, 0.213);
          add('gem', ivory, s * 1.024, 1.159, z, 0.089, 0.103, 0.061);
        }
      } else if (type === 'beast' || dragon) {
        const y = dragon ? 2.32 : 1.05,
          z = dragon ? 1.2 : 0.75;
        eye(dragon ? 0.32 : 0.26, y + 0.06, z + (dragon ? 0.38 : 0.24), 0.13, gold);
        add(
          'stone',
          ink,
          s * (dragon ? 0.31 : 0.225),
          y + 0.147,
          z + (dragon ? 0.36 : 0.24),
          0.179,
          0.066,
          0.123,
          s * 0.27,
        );
        add('cone', ink, s * 0.22, y + 0.36, z, 0.21, 0.49, 0.24, -s * 0.29, 0, -0.4);
        if (s > 0) add('stone', ink, 0, y - 0.09, z + (dragon ? 0.48 : 0.32), 0.46, 0.32, 0.42);
        if (name.includes('cow')) {
          add('stone', ink, s * 0.45, 0.94, -0.15, 0.24, 0.51, 0.57);
          add('stone', 0xffac98, s * 0.09, 0.96, 1.12, 0.38, 0.29, 0.26);
          add('cone', ivory, s * 0.31, 1.33, 0.76, 0.15, 0.42, 0.17, -s * 0.79);
        }
        if (dragon) {
          for (const t of sides)
            for (let j = 0; j < 3; j++)
              add(
                'cone',
                ivory,
                s * (0.42 + 0.114 * (j - 1)),
                0.097,
                t * 0.6 + 0.277,
                0.095,
                0.344,
                0.123,
                0,
                s * 0.13 * (j - 1),
                1.823,
              );
          for (let i = 0; i < 3; i++)
            add(
              'gem',
              i % 2 ? gold : ivory,
              s * 0.53,
              1.039,
              0.473 - i * 0.39,
              0.122,
              0.315,
              0.312,
              s * 0.161,
            );
          add('stone', ink, s * 0.101, 2.276, 1.837, 0.082, 0.062, 0.117);
          for (let j = 0; j < 4; j++)
            add('gem', j % 2 ? ivory : gold, s * 0.55, 1.21, 0.66 - j * 0.38, 0.21, 0.41, 0.37);
          add('stone', c, s * 0.32, 2.49, 1.46, 0.19, 0.18, 0.41, s * 0.31);
          add('cone', c, s * 0.41, 2.34, 0.96, 0.31, 0.73, 0.32, -s * 0.7, 0, -0.74);
          for (const t of sides) add('stone', c, s * 0.43, 0.55, t * 0.6, 0.52, 1.28, 0.59);
          add('stone', c, s * 0.44, 1.31, 0.32, 0.55, 0.78, 0.75);
          add('cone', ivory, s * 0.22, 2.19, 1.74, 0.09, 0.24, 0.09, Math.PI);
          add('cone', ink, s * 0.26, 2.71, 1.13, 0.18, 0.68, 0.21, -s * 0.24, 0, -0.75);
        }
      } else if (type === 'golem') {
        add('stone', ink, s * 0.46, 0.49, 0, 0.77, 1.15, 0.9);
        add('stone', 0x637587, s * 1.03, 1.78, 0, 0.95, 0.85, 0.97);
        add('gem', c, s * 1.1, 2.26, 0, 0.36, 1, 0.4, -s * 0.45);
        eye(0.21, 1.97, 0.725, 0.191, gold);
        add('stone', ink, s * 0.221, 2.077, 0.652, 0.437, 0.148, 0.243, s * 0.18);
        for (let j = 0; j < 3; j++)
          add('gem', c, s * (0.963 + j * 0.093), 1.1 + j * 0.046, 0.244, 0.105, 0.408, 0.137, -s * 0.39);
      } else {
        const glow = type === 'demon' || type === 'undead';
        const faceZ = type === 'knight' ? 0.294 : 0.256;
        eye(0.11, 1.86, faceZ, 0.092, glow ? 0xff713c : ink);
        if (type !== 'knight') {
          add('box', ink, s * 0.112, 1.956, 0.253, 0.143, 0.035, 0.04, s * 0.213);
          if (!glow) add('box', oak, s * 0.037, 1.733, 0.252, 0.089, 0.027, 0.022, -s * 0.12);
        }
        add('stone', ink, s * 0.49, 1.44, 0, 0.44, 0.41, 0.52);
        add('box', oak, s * 0.18, 0.16, 0.04, 0.3, 0.32, 0.37);
        add('drum', gold, s * 0.48, 0.91, 0, 0.34, 0.09, 0.34);
        add('box', ink, s * 0.18, 0.052, 0.059, 0.312, 0.101, 0.382);
        for (let j = 0; j < 3; j++)
          add('box', ivory, s * 0.18, 0.133 + 0.053 * j, 0.226, 0.128, 0.017, 0.024, j % 2 ? -0.38 : 0.38);
        if (type === 'goblin') add('cone', 0x519d43, s * 0.34, 1.89, 0, 0.25, 0.41, 0.19, -s * 1.2);
      }
    }
    if (dragon) {
      for (let i = 0; i < 7; i++)
        add('cone', gold, 0, 1.76 - i * 0.083, 0.61 - i * 0.36, 0.24, 0.46 - i * 0.03, 0.26, 0, 0, -0.54);
    }
    if (dragon || type === 'beast') {
      for (let i = 0; i < 5; i++) {
        const w = (dragon ? 0.65 : 0.34) * (1 - i * 0.16);
        add(
          'stone',
          c,
          0,
          (dragon ? 1.14 : 0.81) + i * 0.065,
          -(dragon ? 0.85 : 0.61) - (dragon ? 0.44 : 0.21) * (i - 0.077 * i * i),
          w,
          w,
          w * 1.8,
        );
      }
    } else if (!['bird', 'spider', 'golem'].includes(type)) {
      add('box', oak, 0, 0.85, 0, 0.78, 0.16, 0.47);
      add('box', gold, 0, 0.85, 0.25, 0.19, 0.18, 0.05);
      add(
        'drum',
        type === 'wizard' ? 0x562b96 : ink,
        0,
        2.07,
        0,
        type === 'wizard' ? 0.98 : 0.73,
        0.11,
        0.72,
      );
      const trim = new T.Color(c).lerp(new T.Color(ivory), 0.38);
      const dark = new T.Color(c).multiplyScalar(0.34);
      if (/king|queen|lord|monarch|leader/.test(name)) {
        add('drum', gold, 0, 2.18, 0, 0.76, 0.16, 0.74);
        for (let i = 0; i < 6; i++)
          add(
            'cone',
            gold,
            0.3 * Math.sin((i * tau) / 6),
            2.34,
            0.3 * Math.cos((i * tau) / 6),
            0.17,
            0.32,
            0.17,
          );
      } else if (/pirate|mate|bandit|thief/.test(name)) {
        add('stone', 0x993145, 0, 2.16, 0, 0.74, 0.32, 0.71);
        add('box', ink, -0.11, 1.87, 0.29, 0.19, 0.16, 0.05);
        add('box', ink, 0, 1.94, 0.29, 0.56, 0.045, 0.04, 0.49);
      } else if (/farmer|bard/.test(name)) {
        add('drum', 0xeeba65, 0, 2.11, 0, 1.17, 0.09, 1.17);
        add('stone', 0xeeba65, 0, 2.2, 0, 0.72, 0.41, 0.72);
      } else if (type === 'knight') {
        add('stone', c, 0, 2.06, -0.03, 0.74, 0.54, 0.77);
        add('stone', 0xc32c39, 0, 2.35, -0.1, 0.16, 0.42, 0.72);
      } else if (type === 'undead') {
        add('stone', dark, 0, 1.98, -0.14, 0.83, 0.86, 0.65);
        for (let i = 0; i < 3; i++) add('box', ivory, 0, 1.1 + i * 0.12, 0.23, 0.47 + i * 0.06, 0.06, 0.06);
      } else if (type === 'humanoid') {
        add('stone', dark, 0, 2.08, -0.06, 0.72, 0.49, 0.66);
        add('drum', trim, 0, 1.53, 0, 0.85, 0.18, 0.66);
      }
      for (const s of sides) {
        add('box', gold, s * 0.17, 1.31, 0.237, 0.39, 0.055, 0.08, s * 0.59);
        add('stone', trim, s * 0.49, 1.51, 0, 0.39, 0.24, 0.48);
        if (type === 'demon') add('cone', dark, s * 0.61, 1.35, -0.27, 0.66, 1.3, 0.32, -s * 0.54);
      }
      add('gem', trim, 0, 1.21, 0.29, 0.22, 0.31, 0.12);
      if (type === 'wizard') add('gem', 0x50eee4, 0.5, 2.04, 0.35, 0.34, 0.46, 0.34);
      if (type === 'knight') add('box', ink, 0, 1.88, 0.25, 0.54, 0.17, 0.06);
    }
  });
}
