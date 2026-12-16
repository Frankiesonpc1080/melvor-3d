import * as T from 'three';
import { detail } from './Art.js';
import { districts as plan, districtSize, streetSize, townLots } from './TownPlan.js';

const span = 24,
  capacity = plan.length,
  sides = [-1, 1],
  tau = Math.PI * 2;
const ink = 0x364352,
  slate = 0x6c7683,
  oak = 0x654134,
  cedar = 0xb47643,
  gilt = 0xe8ae54,
  cream = 0xffedc8,
  pine = 0x277369,
  leaf = 0x8baa57,
  red = 0xbc453d;

// One seamless, rotatable cap for all districts. Paving, edging and shadows cost two
// triangles per district, even when the whole town is in view.
function streetMap() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 960;
  const c = canvas.getContext('2d');
  c.translate(480, 480);
  c.scale(40, 40);
  let seed = 1694;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  function rect(colour, x, z, w, h) {
    c.fillStyle = colour;
    c.fillRect(x - w / 2, z - h / 2, w, h);
  }
  function circle(colour, x, z, r) {
    c.fillStyle = colour;
    c.beginPath();
    c.arc(x, z, r, 0, tau);
    c.fill();
  }
  function block(colour, x, z, w, h) {
    c.beginPath();
    c.roundRect(x - w / 2, z - h / 2, w, h, 0.073);
    c.fillStyle = colour;
    c.fill();
  }
  rect('#9eb969', 0, 0, 24, 24);
  for (let j = 0; j < 200; j++) {
    const x = random() * 24 - 12,
      z = random() * 24 - 12;
    const wash = c.createRadialGradient(x, z, 0, x, z, 2.1);
    wash.addColorStop(0, j % 2 ? '#38684b62' : '#f7db733e');
    wash.addColorStop(1, '#648a4d00');
    circle(wash, x, z, 2.1);
  }
  for (let x = -10; x <= 10; x += 4)
    for (let z = -10; z <= 10; z += 4) {
      const centre = Math.abs(x) + Math.abs(z) === 4;
      if (centre) {
        rect('#b48765', x, z, 2.78, 2.78);
        for (let i = -2; i <= 2; i++)
          for (let j = -2; j <= 2; j++)
            block((i + j) % 2 ? '#e0ae7c' : '#e9c48d', x + i * 0.526, z + j * 0.526, 0.507, 0.507);
        circle('#63523675', x, z, 0.98);
        circle('#8caa5a', x, z, 0.87);
      } else {
        for (let i = 0; i < 4; i++) block('#29483213', x, z, 2.59 - i * 0.235, 2.59 - i * 0.235);
        for (let j = 0; j < 80; j++)
          rect(
            j % 2 ? '#e9e58d5c' : '#3360455c',
            x + random() * 2.45 - 1.22,
            z + random() * 2.45 - 1.22,
            0.034 + random() * 0.11,
            0.038,
          );
      }
    }
  for (let k = 0; k < 2; k++) {
    for (let x = -12; x <= 12; x += 4) {
      const avenue = x === 0;
      rect('#997053', x, 0, 1.5, 24);
      for (let j = 0; j < 48; j++) {
        const z = j * 0.5 - 11.75;
        for (let i = -1; i <= 1; i++) {
          const tint = ['#d4a26e', '#deb781', '#e5bd8e', '#d9ae7b', '#edce9e'][Math.floor(random() * 5)];
          const dx = x + i * 0.422,
            dz = z + 0.08 * (i % 2);
          block(tint, dx, dz, 0.402, 0.472);
          rect('#fff2c75c', dx, dz - 0.2, 0.27, 0.03);
        }
        for (const s of sides) rect(avenue ? '#f3d092' : '#ba8865', x + s * 0.69, z, 0.086, 0.46);
      }
    }
    c.rotate(Math.PI / 2);
  }
  for (let x = -12; x <= 12; x += 4)
    for (let z = -12; z <= 12; z += 4) {
      const plaza = !(x || z),
        inner = !x || !z;
      rect('#976e52', x, z, 1.5, 1.5);
      rect('#ecc692', x, z, 1.37, 1.37);
      c.save();
      c.translate(x, z);
      c.rotate(Math.PI / 4);
      rect(inner ? '#bb7548' : '#d59e6e', 0, 0, 0.89, 0.89);
      rect(inner ? '#427973' : '#f2d49c', 0, 0, 0.68, 0.68);
      rect('#ecc17e', 0, 0, 0.27, 0.27);
      c.restore();
      if (plaza) {
        circle('#f7dfaa', 0, 0, 1.37);
        circle('#31685e', 0, 0, 1.27);
        for (let i = 0; i < 16; i++) {
          c.rotate(tau / 16);
          c.fillStyle = i % 2 ? '#e7ad54' : '#fff1c6';
          c.beginPath();
          c.moveTo(-0.18, 0.19);
          c.lineTo(0, i % 2 ? 0.78 : 1.16);
          c.lineTo(0.18, 0.19);
          c.fill();
        }
        circle('#d68446', 0, 0, 0.27);
        circle('#ffe198', 0, 0, 0.16);
      }
    }
  const map = new T.CanvasTexture(canvas);
  map.anisotropy = 4;
  map.colorSpace = T.SRGBColorSpace;
  return map;
}

function lamp(add, x, z, base) {
  add('box', ink, x, base + 0.17, z, 0.284, 0.34, 0.284);
  add('box', oak, x, base + 0.79, z, 0.126, 1.27, 0.126);
  for (const y of [0.39, 1.26]) add('box', gilt, x, base + y, z, 0.19, 0.072, 0.19);
  add('box', ink, x, base + 1.4, z, 0.375, 0.128, 0.375);
  for (const s of sides)
    for (const d of sides) add('box', ink, x + s * 0.137, base + 1.643, z + d * 0.137, 0.027, 0.38, 0.027);
  add('box', gilt, x, base + 1.83, z, 0.375, 0.047, 0.375);
  add('roof', pine, x, base + 1.97, z, 0.53, 0.3, 0.53);
  add('gem', gilt, x, base + 2.12, z, 0.145, 0.183, 0.145);
}

function bridge(add) {
  // The north landing lies on the grass of the original island.
  for (let i = 0; i < 27; i++) {
    const z = 29 + ((i + 0.5) * 11) / 27;
    add('box', [0xa56441, 0xbd8153, 0xad6e45, 0xb87546][i % 4], 0, 0.003, z, 4, 0.154, 0.397);
    for (const s of sides) {
      add('box', ink, s * 1.49, 0.084, z, 0.063, 0.014, 0.065);
      if (i % 3 === 0) add('box', 0x905437, s * 0.8, 0.082, z + 0.088, 0.72, 0.006, 0.022);
    }
  }
  for (const s of sides) {
    const x = s * 1.784;
    add('box', oak, s * 1.37, -0.207, 34.5, 0.33, 0.33, 11);
    for (const y of [0.39, 0.88]) add('box', y > 0.5 ? cedar : oak, x, y, 34.5, 0.16, 0.123, 10.9);
    for (let j = 0; j <= 6; j++) {
      const z = 29.18 + j * 1.77;
      add('box', oak, x, 0.45, z, 0.228, 1.12, 0.228);
      add('box', gilt, x, 0.926, z, 0.284, 0.077, 0.284);
      if (j % 3) add('roof', pine, x, 1.106, z, 0.355, 0.245, 0.355);
      if (j > 0) {
        for (const d of sides) add('box', oak, x, 0.633, z - 0.885, 0.078, 0.073, 1.834, 0, 0, d * 0.27);
      }
      if (j >= 3 && j % 2 === 1) {
        add('box', slate, x, -1.16, z, 0.57, 2.35, 0.61);
        for (const y of [-0.27, -1.31]) add('box', ink, x, y, z, 0.66, 0.168, 0.72);
        for (const d of sides) add('box', oak, x, -0.66, z + d * 0.55, 0.236, 0.224, 1.74, 0, 0, -d * 0.76);
      }
    }
  }
  for (const z of [34.49, 38.03]) add('box', ink, 0, -0.31, z, 4.18, 0.36, 0.49);
}

// Each strip occupies only the outside half of a boundary street. Omit shared edges.
function quay(add) {
  add('box', slate, 0, -1.11, 0.328, 4, 2.29, 0.656);
  add('box', 0xc39470, 0, -0.033, 0.376, 4, 0.166, 0.77);
  add('box', ink, 0, -0.37, 0.6, 4, 0.17, 0.36);
  for (let j = 0; j < 7; j++) {
    const x = ((j - 3) * 4) / 7;
    add('box', j % 3 ? 0xe0b57e : 0xd7a771, x, 0.031, 0.272, 0.546, 0.037, 0.496);
    add('box', j % 2 ? 0x847c7d : 0x918887, x, -0.77, 0.626, 0.567, 0.616, 0.21);
    add('box', j % 2 ? 0x645f69 : 0x77747b, x, -1.295, 0.626, 0.567, 0.42, 0.24);
  }
  for (const s of sides) {
    const x = s * 1.52;
    add('box', oak, x, -0.685, 0.789, 0.212, 2.22, 0.225);
    add('box', gilt, x, 0.292, 0.792, 0.237, 0.114, 0.246);
    add('box', 0xa9784e, x, 0.432, 0.791, 0.263, 0.097, 0.266);
    add('box', 0xd9b878, s * 0.76, 0.219, 0.79, 1.554, 0.04, 0.039, s * 0.126);
  }
  for (const s of sides) add('box', 0xd9b878, 1.76 * s, 0.319, 0.79, 0.48, 0.04, 0.04);
  add('stone', 0x515669, -0.63, -1.54, 0.947, 1.45, 0.89, 1.05);
  add('stone', 0x827c80, 0.08, -1.64, 0.99, 0.91, 0.75, 0.85);
}

const trees = [
  [0x2f7352, 0x659644, 0x9cbd57, 0xf04d32], // apples
  [0x9e4e52, 0xe78583, 0xffc3b9, 0xffe0cb], // blossom
  [0x964d36, 0xd98133, 0xf7ba54, 0xffdb70], // autumn
  [0x206257, 0x428759, 0x91b955, 0xc0d96b], // willow
];

function orchardTree(add, x, z, species, base) {
  const [dark, mid, top, fruit] = trees[species];
  const willow = species === 3;
  add('drum', oak, x, base + 0.9, z, 0.26, 1.81, 0.26);
  for (let i = 0; i < 5; i++) {
    const a = (i * tau) / 5,
      dx = Math.cos(a),
      dz = Math.sin(a),
      y = base + 1.65 + 0.25 * (i % 2);
    add('box', cedar, x + dx * 0.22, base + 1.25, z + dz * 0.22, 0.136, 0.98, 0.133, -0.67, -a);
    add('stone', i % 2 ? dark : mid, x + dx * 0.53, y, z + dz * 0.53, 1.06, 1.12, 1.09);
    if (willow) {
      for (const v of [-0.28, 0.08, 0.39]) {
        const h = 1.1 + Math.sin(i - v * 4) * 0.43;
        add(
          'gem',
          v < 0 ? dark : v > 0.2 ? mid : top,
          x + Math.cos(a + v) * 0.851,
          y - h * 0.31,
          z + Math.sin(a + v) * 0.851,
          0.52,
          h,
          0.5,
        );
      }
    } else {
      for (const v of [-0.23, 0.2]) {
        const px = x + Math.cos(a + v) * 0.984,
          pz = z + Math.sin(a + v) * 0.984;
        add('gem', fruit, px, y - v, pz, 0.225, 0.254, 0.22);
        if (species === 0) add('gem', top, px + 0.047, y - v + 0.131, pz, 0.139, 0.07, 0.072, 0.52);
      }
    }
  }
  add('stone', top, x, base + 2.15, z, 1.68, 1.22, 1.54);
  add('stone', mid, x + 0.39, base + 2.15, z - 0.34, 0.99, 1.14, 0.89);
}

// A lot remains a garden until its building is placed. Scatter the beds away
// from the centre to break up the street grid without obscuring the paths.
function green(add, style) {
  const tree = style < trees.length;
  if (tree) orchardTree(add, -0.05, -0.15, style, 0.05);
  const blooms = [0xffd058, 0xffeec2, 0xd44b5f, 0x9a83d1, 0xd54b4a, 0xffb054];
  add('drum', 0x67844c, 0, 0.054, 0, 1.78, 0.012, 1.87);
  if (!tree)
    for (let j = 0; j < 5; j++) {
      const a = (j * tau) / 5,
        p = Math.cos(a) * 0.45,
        q = Math.sin(a) * 0.45;
      add('stone', j % 2 ? pine : 0x458450, p, 0.397, q, 0.925, 0.65 + (j % 3) * 0.152, 1.04);
      add('gem', blooms[style], p, 0.77 + (j % 3) * 0.072, q, 0.2, 0.185, 0.207);
    }
  for (let i = 0; i < 7; i++) {
    const a = i * 2.399,
      r = i % 2 ? 0.91 : 0.72,
      x = r * Math.cos(a),
      z = r * Math.sin(a),
      h = 0.21 + 0.08 * (i % 3);
    if (i === 3) {
      add('stone', slate, x, 0.166, z, 0.57, 0.437, 0.495);
      add('stone', 0xb8a78a, x - 0.23, 0.123, z + 0.136, 0.27, 0.24, 0.314);
    } else {
      add('gem', i % 2 ? pine : 0x42864b, x, 0.19, z, 0.574, 0.533, 0.51, 0.42, -a);
      add('gem', leaf, x + 0.109, 0.225, z + 0.158, 0.364, 0.45, 0.35, -0.49, a);
      add('box', pine, x, h + 0.073, z, 0.046, h * 1.83, 0.043);
      add('gem', i % 3 ? blooms[style] : cream, x, 0.09 + h * 2, z, 0.218, 0.243, 0.217);
      add('gem', gilt, x, 0.193 + h * 2, z, 0.119, 0.074, 0.119);
    }
  }
}

// Four small gardens leave the cross streets, their crossings and all sightlines open.
function garden(add, species) {
  function bed(x, z) {
    add('box', oak, x, 0.177, z, 1.91, 0.26, 1.91);
    add('box', 0xbb8056, x, 0.331, z, 2, 0.086, 2);
    add('box', 0x5d8b50, x, 0.384, z, 1.79, 0.068, 1.79);
    for (let j = 0; j < 8; j++) {
      const a = (j * tau) / 8,
        px = x + Math.cos(a) * 0.79,
        pz = z + Math.sin(a) * 0.79;
      add('gem', j % 2 ? leaf : pine, px, 0.54, pz, 0.58, 0.58, 0.5);
      add('gem', j % 3 ? cream : red, px, 0.79, pz, 0.17, 0.23, 0.17);
    }
  }
  bed(-2, 2);
  orchardTree(add, -2, 2, species, 0.415);
  bed(2, -2);
  for (let j = 0; j < 6; j++) {
    const a = j * 2.4,
      x = 2 + 0.45 * Math.sin(a),
      z = -2 + 0.45 * Math.cos(a),
      h = 0.7 + j * 0.043;
    add('box', pine, x, 0.69, z, 0.046, h, 0.046);
    add('gem', j % 2 ? red : gilt, x, 0.74 + h * 0.5, z, 0.35, 0.5, 0.34, 0.28, -a);
  }
  for (const s of sides) {
    add('box', ink, 2 + s * 0.65, 0.31, 2, 0.14, 0.49, 0.64);
    add('box', cedar, 2, 0.575, 2 + s * 0.143, 1.92, 0.126, 0.25);
    add('box', oak, 2 + s * 0.69, 0.798, 2.31, 0.112, 0.96, 0.107);
    add('box', cedar, 2, 0.975 + s * 0.13, 2.31, 1.99, 0.221, 0.14);
    add('gem', gilt, 2 + s * 0.69, 1.31, 2.31, 0.17, 0.2, 0.17);
  }
}

function centrepiece(add, style) {
  const disk = (colour, y, w, h) => add('drum', colour, 0, y, 0, w, h, w);
  disk(ink, 0.17, 2.31, 0.24);
  disk(cream, 0.328, 2.21, 0.095);
  if (style === 0) {
    // Stepped fountain with a brass finial and four small cascades.
    disk(0x47bdb3, 0.395, 1.92, 0.057);
    disk(slate, 0.802, 0.45, 0.84);
    disk(ink, 1.183, 1.32, 0.16);
    disk(0x75dad2, 1.28, 1.22, 0.079);
    for (let j = 0; j < 4; j++) {
      const a = (j * tau) / 4;
      add('box', 0x91ddd6, 0.727 * Math.sin(a), 0.84, 0.727 * Math.cos(a), 0.17, 0.88, 0.069, 0, a);
      add('gem', cream, 0.727 * Math.sin(a), 0.442, 0.727 * Math.cos(a), 0.36, 0.26, 0.33);
    }
    add('gem', gilt, 0, 1.74, 0, 0.62, 1.12, 0.62);
  } else if (style === 1) {
    // Bell shelter.
    for (const s of sides)
      for (const d of sides) {
        add('box', oak, s * 0.56, 1.12, d * 0.56, 0.13, 1.55, 0.13);
        add('box', gilt, s * 0.56, 1.72, d * 0.56, 0.21, 0.103, 0.21);
      }
    add('box', cedar, 0, 1.904, 0, 1.68, 0.147, 1.69);
    add('roof', pine, 0, 2.327, 0, 2.19, 0.813, 2.19);
    disk(oak, 1.59, 0.136, 0.76);
    add('cone', gilt, 0, 1.207, 0, 0.791, 0.873, 0.788);
    disk(gilt, 0.847, 0.94, 0.12);
    add('gem', cream, 0, 2.79, 0, 0.203, 0.41, 0.206);
  } else {
    // Copper orrery.
    disk(slate, 0.647, 0.61, 0.69);
    disk(gilt, 0.982, 1.05, 0.128);
    add('stone', pine, 0, 1.51, 0, 0.892, 0.892, 0.892);
    for (let i = 0; i < 18; i++) {
      const a = (i * tau) / 18;
      add('box', gilt, 0.76 * Math.cos(a), 1.587 + 0.76 * Math.sin(a), 0, 0.083, 0.29, 0.094, a);
      add('box', cedar, 0.91 * Math.cos(a), 1.6, 0.91 * Math.sin(a), 0.075, 0.077, 0.333, 0, -a);
    }
    add('stone', cream, 0.91, 1.6, 0, 0.275, 0.27, 0.27);
  }
}

function lamplight() {
  const pixels = new Uint8Array(32 * 32 * 4).fill(255);
  for (let i = 0; i < 1024; i++) {
    const d = Math.hypot((i % 32) - 15.5, (i >> 5) - 15.5) / 16;
    pixels[4 * i + 3] = 255 * Math.max(0, 1 - d) ** 2;
  }
  const map = new T.DataTexture(pixels, 32, 32);
  map.magFilter = T.LinearFilter;
  map.needsUpdate = true;
  return new T.MeshBasicMaterial({
    map,
    color: 0xffac49,
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  });
}

function build(scene) {
  const group = new T.Group();
  group.name = 'Town promenades';
  scene.add(group);
  const crossing = detail(group, bridge);
  crossing.position.x = -10;
  crossing.name = 'High Street footbridge';
  const batches = [];
  const matrix = new T.Matrix4();
  function batch(name, source, limit, shadow = true) {
    const mesh = new T.InstancedMesh(source.geometry, source.material, limit);
    mesh.name = name;
    mesh.receiveShadow = true;
    mesh.castShadow = shadow;
    mesh.count = 0;
    group.add(mesh);
    batches.push(mesh);
    return (x, z, angle = 0, y = 0, width = 1, tint) => {
      matrix.makeRotationY(angle);
      matrix.elements[0] *= width;
      matrix.elements[2] *= width;
      matrix.setPosition(x, y, z);
      if (tint) mesh.setColorAt(mesh.count, tint);
      mesh.setMatrixAt(mesh.count++, matrix);
    };
  }
  const baked = (draw) => detail(new T.Group(), draw);
  const street = batch(
    'Town streets',
    {
      geometry: new T.PlaneGeometry(span, span).rotateX(-Math.PI / 2),
      material: new T.MeshStandardMaterial({ map: streetMap(), roughness: 0.97 }),
    },
    capacity,
    false,
  );
  const tones = [0xfff9ed, 0xffe8fe, 0xffe8c5, 0xe1f6ff].map((hex) => new T.Color(hex));
  const parks = trees.map((_, i) =>
    batch(
      'Town gardens',
      baked((add) => garden(add, i)),
      capacity,
    ),
  );
  const greens = ['Apple trees', 'Blossom trees', 'Amber maples', 'Willows', 'Wild berries', 'Marigolds'].map(
    (name, i) =>
      batch(
        name,
        baked((add) => green(add, i)),
        districtSize,
      ),
  );
  const features = ['Fountain', 'Bell house', 'Orrery'].map((name, i) =>
    batch(
      name,
      baked((add) => centrepiece(add, i)),
      capacity,
    ),
  );
  const wall = batch('Sea wall', baked(quay), capacity * 24, false);
  const lanterns = capacity * 8 + 6;
  const post = batch(
    'Town lamps',
    baked((add) => lamp(add, 0, 0, 0)),
    lanterns,
  );
  const glass = new T.MeshStandardMaterial({ color: 0xffde8c, emissive: 0xffb13c });
  const pane = batch(
    'Town lamp glass',
    { geometry: new T.BoxGeometry(0.275, 0.38, 0.275), material: glass },
    lanterns,
    false,
  );
  const glow = lamplight();
  const pool = batch(
    'Town lamp spill',
    { geometry: new T.PlaneGeometry(3.95, 3.95).rotateX(-Math.PI / 2), material: glow },
    lanterns,
    false,
  );
  const halo = glow.clone();
  halo.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace(
      '#include <project_vertex>',
      `
      vec4 mvPosition = modelViewMatrix * instanceMatrix[3];
      mvPosition.xy += position.xy;
      mvPosition.z += .16;
      gl_Position = projectionMatrix * mvPosition;`,
    );
  };
  const aura = batch(
    'Town lamp halos',
    { geometry: new T.PlaneGeometry(1.73, 1.73), material: halo },
    lanterns,
    false,
  );
  group.traverse((m) => {
    if (m.isMesh) m.raycast = () => {};
  });
  function light(x, z, y = 0.05) {
    post(x, z, 0, y);
    pane(x, z, 0, y + 1.643);
    pool(x, z, 0, 0.113);
    aura(x, z, 0, y + 1.643);
  }
  const layout = [];
  let plotCount;
  function arrange(districts, occupied) {
    for (const mesh of batches) mesh.count = 0;
    layout.length = 0;
    plotCount = occupied?.length;
    // TownPlan fills lots in order, so only the newest district has vacant plots.
    const end = streetSize + districts.length * districtSize;
    for (let i = Math.max(plotCount ?? end, end - districtSize); i < end; i++) {
      const [x, z] = townLots[i];
      const seed = Math.abs(Math.sin(x * 1.253 + z * 4.441) * 4125);
      const variant = Math.floor(seed) % 8;
      const kind = variant < 4 ? variant : 4 + (variant % 2);
      greens[kind](x, z, ((seed % 4) * tau) / 4);
    }
    for (const s of sides) for (let j = 0; j <= 6; j += 3) light(-10 + s * 1.784, 29.18 + j * 1.77, 0.94);
    const keys = new Set(districts.map((d) => d.x + ':' + d.z));
    for (const { x, z } of districts) {
      layout.push(x, z);
      const col = (x + 10) / span,
        row = (z - 52) / span;
      const rotation = ((col + row * 3) * tau) / 4;
      const season = T.MathUtils.euclideanModulo(col + row * 2, trees.length);
      street(x, z, rotation, 0.05, 1, tones[season]);
      parks[season](x, z, rotation);
      const dx = Math.cos(rotation),
        dz = Math.sin(rotation);
      const feature = T.MathUtils.euclideanModulo(col + 2 * row, features.length);
      features[feature](x - 2 * (dx + dz), z + 2 * (dz - dx), rotation);
      for (const s of sides) for (const d of sides) light(x + s * 3.16, z + d * 3.16);
      for (let i = 0; i < 4; i++) {
        const a = (i * tau) / 4,
          nx = Math.round(Math.sin(a)),
          nz = Math.round(Math.cos(a));
        if (keys.has(x + nx * span + ':' + (z + nz * span))) continue;
        const landing = x === -10 && z === 52 && nz === -1;
        for (const s of sides)
          for (const slot of [2, 6, 10]) {
            const short = landing && slot === 2,
              along = s * (short ? 3 : slot);
            wall(x + 12 * nx + along * nz, z + 12 * nz - along * nx, a, 0, short ? 0.5 : 1);
          }
        light(x + 12.83 * nx + 4 * nz, z + 12.83 * nz - 4 * nx);
      }
    }
    for (const mesh of batches) {
      mesh.visible = mesh.count > 0;
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      mesh.boundingSphere = null;
    }
  }
  return (districts, night, t, occupied) => {
    group.visible = districts.length > 0;
    if (!group.visible) return;
    if (
      plotCount !== occupied?.length ||
      layout.length !== districts.length * 2 ||
      districts.some(({ x, z }, i) => x !== layout[i * 2] || z !== layout[i * 2 + 1])
    )
      arrange(districts, occupied);
    const dusk = T.MathUtils.smoothstep(night, 0.04, 0.86);
    glass.emissiveIntensity = 0.09 + 1.83 * dusk;
    glow.visible = halo.visible = dusk > 0;
    glow.opacity = 0.58 * dusk;
    halo.opacity = (0.5 + 0.021 * Math.sin(t * 4)) * dusk;
  };
}

export function townTerrain(scene) {
  let update;
  return (districts, night = 0, t = 0, occupied) => {
    if (!update && districts.length) update = build(scene);
    update?.(districts, night, t, occupied);
  };
}
