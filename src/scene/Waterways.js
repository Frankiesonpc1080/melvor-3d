import * as T from 'three';
import { detail } from './Art.js';

const { hypot, sin, cos, PI } = Math;
const { lerp } = T.MathUtils;
// Centre line, water level, half width. At each lip the channel widens
// before the vertical drop and the splash pool fans back out at the foot.
const courses = [
  [
    [-8.34, -23.8, 2.3, 0.57],
    [-8.27, -24.86, 2.3, 0.69],
    [-8.19, -25.12, 2.19, 0.74],
    [-8.09, -25.38, 0.33, 0.67],
    [-8.07, -25.59, 0.199, 1],
    [-8.36, -26.41, 0.192, 1.31],
    [-8.73, -27.46, 0.18, 0.966],
    [-8.78, -28.36, 0.164, 0.766],
    [-8.43, -29.53, 0.154, 0.89],
    [-8.316, -30.26, 0.142, 0.776],
    [-8.45, -31.04, 0.121, 0.72],
    [-9.48, -32.49, 0.115, 0.909],
    [-9.78, -33.89, 0.104, 1.204],
    [-9.76, -34.52, 0.078, 0.947],
    [-9.84, -34.879, 0.038, 0.85],
    [-10.08, -35.84, -0.082, 0.875],
    [-10.17, -36.572, -1.36, 0.846],
    [-10.24, -37.041, -1.371, 1.235],
    [-10.6, -38.622, -1.68, 1.817],
  ],
  [
    [-31.72, -0.78, 1.14, 0.512],
    [-31.75, 0.077, 1.093, 0.575],
    [-31.827, 0.33, 0.991, 0.551],
    [-31.93, 0.572, 0.179, 0.571],
    [-32.026, 1.136, 0.141, 0.748],
    [-32.308, 1.8, 0.127, 0.695],
    [-32.98, 2.386, 0.111, 0.764],
    [-33.81, 2.894, 0.076, 0.842],
    [-34.69, 3.153, 0.054, 0.752],
    [-35.58, 3.694, 0.019, 0.714],
    [-36.3, 4, -0.022, 0.637],
    [-36.991, 4.117, -0.139, 0.685],
    [-37.62, 4.23, -1.415, 0.624],
    [-38.037, 4.36, -1.382, 1.12],
    [-39.45, 4.45, -1.674, 1.84],
  ],
];

function banks(add, x, y, z, dx, dz, w, i) {
  for (const s of [-1, 1]) {
    const r = 0.53 + 0.57 * sin(i * 6.231 + s) ** 2;
    const a = x + s * dx * (w + 0.142);
    const b = z + s * dz * (w + 0.142);
    const h = Math.max(0.255, y + 0.145) + 0.24 * r;
    add(
      'stone',
      i % 2 ? 0x72818a : 0x535969,
      a,
      y + 0.062 - 0.25 * Math.min(h, 0.84),
      b,
      r * 0.83,
      Math.min(h, 0.84),
      0.785,
      i * 0.0094,
      i,
    );
    if (y < 0 || y > 0.5 || i % 3 === 0) continue;
    add('stone', 0x518563, a, y + 0.081 + 0.054 * r, b, 0.695, 0.262, 0.571);
    if (i % 2) continue;
    for (let j = 0; j < 4; j++) {
      const k = 0.365 + 0.513 * sin(j + i) ** 2;
      const tx = a + dx * 0.088 * j,
        tz = b + dz * 0.081 * j;
      add('gem', j % 2 ? 0x779d50 : 0x437761, tx, y + k * 0.56, tz, 0.185, k, 0.103, 0.511 * sin(j + i));
      if (j === 0) {
        add('drum', 0x8f8538, tx, y + 0.551, tz, 0.023, 0.95, 0.025);
        add('drum', 0x9b5631, tx, y + 0.949, tz, 0.081, 0.206, 0.081);
      }
    }
  }
}

// The same cross sections drive the river mesh, bank dressing and collision.
function river(draw, line, vertices, uv, foam, obstacles) {
  const [sx, sz, sy] = line[0];
  const forward = Math.sign(line[1][1] - sz);
  draw('stone', 0x596175, sx, sy * 0.218, sz - 0.113 * forward, 3.55, sy * 1.516, 2.097);
  draw('stone', 0x496464, sx + 0.273, sy * 0.747, sz + 0.146 * forward, 2.23, sy * 0.482, 1.276);
  for (let i = 0; i < 5; i++) {
    const x = sx + (i - 2) * 0.82,
      y = sy * (1.46 - 0.177 * Math.abs(i - 2)),
      z = sz - 1.07 * forward + 0.235 * cos(i * 2.4);
    draw('stone', 0x576276, x, y * 0.32, z, 1.661, y * 1.412, 1.774, 0, i);
    draw('stone', 0x9daa93, x, y * 0.911, z, 1.296, y * 0.314, 1.554, 0, i);
    draw('stone', 0x508765, x, y * 1.015, z, 1.156, 0.293, 1.343, 0, i);
  }
  let prev,
    length = 0;
  for (let i = 0; i < line.length; i++) {
    const [x, z, y, w] = line[i];
    const [a, b] = line[i - 1] || line[i];
    const [c, d] = line[i + 1] || line[i];
    const dl = hypot(c - a, d - b);
    const dx = (d - b) / dl,
      dz = (a - c) / dl;
    const start = length;
    const row = [];
    if (i) length += hypot(x - a, z - b, y - line[i - 1][2]);
    for (let j = 0; j <= 4; j++) {
      const f = j * 0.5 - 1;
      row.push([x + dx * w * f, y + 0.014 * cos(j * 2.434 + i), z + dz * w * f]);
      if (prev && j) {
        const lo = j - 1;
        for (const [points, l, k] of [
          [prev, start, lo],
          [row, length, lo],
          [prev, start, j],
          [row, length, j],
          [prev, start, j],
          [row, length, lo],
        ]) {
          vertices.push(...points[k]);
          uv.push(k * 0.25, l);
        }
      }
    }
    if (hypot(x, z) < 33) obstacles.push([x, z, i === 0 ? 1.91 : w + 0.546]);
    if (i === 3 || i === line.length - 3) foam.push({ x, y: y - 0.02, z, dx, dz, w });
    if (prev) {
      const amount = Math.max(1, Math.ceil((length - start) / 0.463));
      for (let j = 0; j < amount; j++) {
        const k = j / amount;
        const cx = lerp(a, x, k),
          cz = lerp(b, z, k),
          cy = lerp(line[i - 1][2], y, k);
        banks(draw, cx, cy, cz, dx, dz, lerp(line[i - 1][3], w, k), i * 5 + j);
        if (cy > 0.28) draw('stone', 0x4c5367, cx, cy * 0.29, cz - forward * 0.425, 2.08, cy * 1.127, 0.793);
      }
    }
    prev = row;
  }
}

export function waterways(scene) {
  const vertices = [],
    uv = [],
    foam = [],
    obstacles = [];
  detail(scene, (draw) => {
    for (const line of courses) {
      river(draw, line, vertices, uv, foam, obstacles);
      // Layer slate shelves down the sand face at either side of the outlet.
      const [x, z] = line.at(-4);
      const d = hypot(x, z),
        dx = x / d,
        dz = z / d;
      for (const side of [-1, 1])
        for (let i = 0; i < 7; i++) {
          const a = side * (1.46 + 0.514 * i);
          const h = 0.523 + 0.684 * sin(i * 7.456 + side) ** 2;
          const px = dx * 36.69 - dz * a,
            pz = dz * 36.69 + dx * a;
          draw('stone', i % 2 ? 0x928372 : 0x98785d, px, -0.71, pz, 1.261, h + 1.06, 1.362, 0.094, i);
          draw('stone', 0xbfac8e, px, -0.394 + h * 0.291, pz, 1.428, 0.618, 1.392, 0.068, i);
          draw('stone', 0x917659, px + dx, -1.404, pz + dz, 0.836, 0.55, 0.921, 0.092, i);
        }
    }
    // Mussel-coloured stones, tidal plants, driftwood and rock pools.
    for (let i = 0; i < 86; i++) {
      const a = i * 2.39996,
        x = cos(a),
        z = sin(a);
      if (
        z < -0.58 ||
        (z > 0.74 && Math.abs(36 * x + 10) < 3) ||
        (x > 0.84 && z > -0.22 && z < 0.37) ||
        (x < -0.86 && z > -0.093 && z < 0.22)
      )
        continue;
      const r = 34.8 + 0.438 * cos(i * 1.7),
        px = r * x,
        pz = r * z;
      for (let k = 0; k < 7; k++) {
        const j = 0.19 * (k - 3),
          w = 0.191 + 0.194 * cos(k * 3.8 + i) ** 2;
        draw(
          'stone',
          [0x867678, 0xe2af79, 0xf3dca5, 0x918a7b][k % 4],
          px + z * j,
          -0.069,
          pz - x * j,
          w,
          0.176,
          0.27,
          i,
          k,
        );
      }
      if (i % 5 === 0) {
        draw('drum', 0x906147, px, 0.053, pz, 0.209, 1.548, 0.223, PI / 2, -a);
        draw('drum', 0xbb935f, px + 0.32, 0.101, pz - 0.145, 0.121, 0.843, 0.127, 1.04, -a - 0.42);
      } else if (i % 3 === 0) {
        draw('drum', 0x3a9b99, px, -0.051, pz, 0.781, 0.023, 1.415, 0, -a);
        for (let k = 0; k < 6; k++)
          draw(
            'gem',
            k % 2 ? 0x509371 : 0x80a645,
            px + 0.3 * x,
            0.046,
            pz - 0.325 * z,
            0.086,
            0.477,
            0.108,
            k * 0.53,
            -a,
          );
      }
    }
  });
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  const time = { value: 0 },
    night = { value: 0 };
  const mesh = new T.Mesh(
    g,
    new T.ShaderMaterial({
      uniforms: { time, night },
      side: T.DoubleSide,
      vertexShader: `
    varying vec2 flow;
    void main(){
       flow=uv;
       gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
      fragmentShader: `
    varying vec2 flow;
    uniform float time,night;
    void main(){
      float q=flow.y-time*1.43;
      float foam=sin(q*2.7+sin(flow.x*41.)+sin(flow.x*6.+q*2.));
      float curl=sin(q*7.+sin(flow.x*19.+sin(time*3.)+q));
      float rim=smoothstep(.23,.5,abs(flow.x-.5));
      float stripe=.5+.5*sin(flow.x*37.+.248*sin(q*3.));
      vec3 colour=mix(vec3(.024,.27,.35),vec3(.079,.544,.517),rim+.167*curl);
      colour+=vec3(.333,.355,.427)*smoothstep(1.21,1.74,foam+curl*.89);
      colour+=.196*rim+.104*stripe*stripe;
      gl_FragColor=vec4(colour*(1.-.728*night),1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
    }),
  );
  mesh.name = 'Spring runs and waterfalls';
  scene.add(mesh);
  const spray = new T.InstancedMesh(
    new T.IcosahedronGeometry(0.121),
    new T.MeshStandardMaterial({ color: 0xbaeff3, flatShading: true }),
    foam.length * 34,
  );
  spray.name = 'Waterfall foam';
  spray.frustumCulled = false;
  const pivot = new T.Object3D();
  scene.add(spray);
  return {
    obstacles,
    avoid(pos, next) {
      for (const [x, z, r] of obstacles) {
        const dx = next.x - x,
          dz = next.z - z,
          d = hypot(dx, dz);
        if (d >= r || !d || d > hypot(pos.x - x, pos.z - z)) continue;
        next.x = x + (dx * r) / d;
        next.z = z + (dz * r) / d;
      }
    },
    update(t, e) {
      time.value = t;
      night.value = e?.night || 0;
      for (let i = 0; i < spray.count; i++) {
        const { x, y, z, dx, dz, w } = foam[i % foam.length];
        const f = (i * 0.618 + t * (1.73 + 0.218 * cos(i))) % 1;
        const s = sin(i * 2.418) * w;
        const d = 0.248 + 0.451 * f;
        pivot.position.set(
          x + dx * s - dz * d,
          y + 0.336 * 4 * f * (1 - f) * sin(i) ** 2,
          z + dz * s + dx * d,
        );
        pivot.rotation.set(i, t * 1.2, i + t);
        pivot.scale.setScalar(0.384 + sin(f * PI) * 0.886);
        pivot.updateMatrix();
        spray.setMatrixAt(i, pivot.matrix);
      }
      spray.instanceMatrix.needsUpdate = true;
    },
  };
}
