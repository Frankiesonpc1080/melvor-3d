import * as T from 'three';
import { SKILLS_META, MAX_LEVEL } from '../data/gameData.js';
import { landmark } from './IslandFinish.js';

const tau = 2 * Math.PI;
const clamp = (x) => Math.min(1, Math.max(0, x));
const ease = (x) => 1 - (1 - clamp(x)) ** 3;

function canvasPlane(w, h, scale = 2) {
  const canvas = document.createElement('canvas');
  canvas.width = w * scale;
  canvas.height = h * scale;
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  const mesh = new T.Mesh(
    new T.PlaneGeometry(w, h),
    new T.MeshBasicMaterial({
      transparent: true,
      depthWrite: false,
      toneMapped: false,
      map,
    }),
  );
  const c = canvas.getContext('2d');
  c.scale(scale, scale);
  return [mesh, c];
}

function star(c, x, y, r, colour) {
  c.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i * tau) / 8,
      d = i % 2 ? r * 0.34 : r;
    c.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d);
  }
  c.fillStyle = colour;
  c.fill();
}

// Paint only on a changed digit. The medal itself turns independently of its backdrop.
function inscription(c, event, value) {
  const { name, color } = SKILLS_META[event.skillId];
  const { previous, level, milestone } = event;
  c.clearRect(0, 0, 408, 146);
  c.save();
  const gold = c.createLinearGradient(0, 22, 0, 122);
  ['#fff0a8', '#edac50', '#98562b', '#f5c574'].forEach((s, i) => gold.addColorStop(i / 3, s));
  const enamel = c.createLinearGradient(0, 25, 0, 125);
  enamel.addColorStop(0, milestone ? '#562e51' : '#244c48');
  enamel.addColorStop(1, milestone ? '#311e39' : '#132d31');
  function plaque(d, r, fill) {
    c.beginPath();
    c.roundRect(31 + d, 24 + d, 361 - 2 * d, 98 - 2 * d, [43 - d, r, r, 43 - d]);
    c.fillStyle = fill;
    c.fill();
  }
  c.shadowColor = '#25161daa';
  c.shadowBlur = 20;
  c.shadowOffsetY = 7;
  plaque(0, 20, '#482a25');
  c.shadowColor = 'transparent';
  plaque(2, 18, gold);
  plaque(5, 15, enamel);
  c.strokeStyle = '#ffd77c72';
  c.lineWidth = 1;
  c.beginPath();
  c.roundRect(40, 33, 343, 80, [34, 12, 12, 34]);
  c.stroke();
  for (const y of [39, 107]) star(c, 376, y, 4, '#ffdc7b');
  const halo = c.createRadialGradient(71, 67, 17, 71, 67, 71);
  halo.addColorStop(0, '#ffe283af');
  halo.addColorStop(0.56, color + '44');
  halo.addColorStop(1, color + '00');
  c.fillStyle = halo;
  c.fillRect(0, 0, 145, 146);
  c.translate(71, 67);
  for (let i = 0; i < 24; i++) {
    c.rotate(tau / 24);
    c.beginPath();
    c.moveTo(-4, 25);
    c.lineTo(0, i % 2 ? 51 : 66);
    c.lineTo(4, 25);
    c.fillStyle = '#fff9aa40';
    c.fill();
  }
  c.restore();
  c.save();
  c.font = 'bold 13px Georgia, serif';
  c.letterSpacing = '2px';
  c.fillStyle = '#ffe080';
  c.fillText(level === MAX_LEVEL ? 'MAX LEVEL' : milestone ? 'MILESTONE' : 'LEVEL UP', 132, 62);
  c.letterSpacing = '0px';
  c.fillStyle = '#fff5dc';
  c.font = 'bold 25px Georgia, serif';
  c.fillText(name, 131, 93, 143);
  c.textAlign = 'center';
  c.font = 'bold 16px Georgia, serif';
  c.fillStyle = '#f8eac9';
  c.fillText('Lv ' + previous, 323, 59);
  c.fillRect(289, 68, 69, 1);
  star(c, 323, 68, 5, '#ffd77c');
  c.fillStyle = '#ffda79';
  c.font = 'bold 32px Georgia, serif';
  c.fillText(value, 323, 100);
  for (const x of [292, 354]) star(c, x, 53, 3, '#ffcf69');
  c.restore();
}

function seal() {
  const [ring, c] = canvasPlane(256, 256);
  c.translate(128, 128);
  const glow = c.createRadialGradient(0, 0, 20, 0, 0, 128);
  glow.addColorStop(0, '#fff09700');
  glow.addColorStop(0.7, '#ffbc5144');
  glow.addColorStop(1, '#fff09700');
  c.fillStyle = glow;
  c.fillRect(-128, -128, 256, 256);
  c.strokeStyle = '#fff1a5';
  for (const r of [74, 97, 106]) {
    c.lineWidth = r === 97 ? 3 : 1.5;
    c.beginPath();
    c.arc(0, 0, r, 0, tau);
    c.stroke();
  }
  for (let i = 0; i < 32; i++) {
    star(c, 0, 86, i % 4 ? 3 : 11, '#fff4aa');
    if (i % 4 === 0) star(c, 0, 108, 16, '#ffce60');
    c.rotate(tau / 32);
  }
  ring.rotation.x = -Math.PI / 2;
  ring.material.side = T.DoubleSide;
  return ring;
}

export class LevelFestival {
  constructor(scene, hero) {
    this.scene = scene;
    this.hero = hero;
    this.queue = [];
    this.reduced = matchMedia('(prefers-reduced-motion: reduce)');
  }

  // Lazy, reusable resources. Idle frames have no extra pass or allocations.
  build() {
    this.hud = new T.Scene();
    this.camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 800);
    this.camera.position.z = 400;
    this.ribbon = new T.Group();
    const sun = new T.DirectionalLight(0xffedd4, 2.65);
    sun.position.set(-2, 4, 4);
    this.hud.add(this.ribbon, sun, new T.HemisphereLight(0xfff5e8, 0xffc696, 1.65));
    [this.sign, this.ctx] = canvasPlane(408, 146);
    this.sign.position.z = -50;
    this.sign.renderOrder = -1;
    this.medal = new T.Group();
    landmark(this.medal, 'compass');
    this.metal = this.medal.children[0].material;
    Object.assign(this.metal, { transparent: true, forceSinglePass: true, metalness: 0.12, roughness: 0.43 });
    this.ribbon.add(this.sign, this.medal);
    this.aura = new T.Group();
    this.seal = seal();
    this.seal.position.y = 0.2;
    this.pin = new T.Object3D();
    this.sparks = new T.InstancedMesh(
      new T.OctahedronGeometry(1),
      new T.MeshBasicMaterial({
        transparent: true,
        depthWrite: false,
        toneMapped: false,
      }),
      88,
    );
    this.sparks.instanceMatrix.setUsage(T.DynamicDrawUsage);
    this.sparks.frustumCulled = false;
    // Exclude temporary particles from the follow camera’s visibility checks.
    this.seal.raycast = this.sparks.raycast = () => {};
    this.aura.add(this.seal, this.sparks);
    this.scene.add(this.aura);
  }

  enqueue({ skillId, previous, level }) {
    const same = this.queue.find((e) => e.skillId === skillId);
    if (same) same.level = level;
    else this.queue.push({ skillId, previous, level });
  }

  start() {
    if (!this.hud) this.build();
    const e = (this.current = this.queue.shift());
    e.milestone = e.level % 10 === 0 || e.level === 99 || e.level === MAX_LEVEL;
    this.age = 0;
    this.value = null;
    this.duration = this.reduced.matches ? 2.5 : e.milestone ? 3.9 : 3.15;
    const { name, color } = SKILLS_META[e.skillId];
    document.getElementById('level-status').textContent = name + ' reached Level ' + e.level + '!';
    this.sparks.count = e.milestone ? 88 : 48;
    const shades = [0xffc14a, 0xfff9ca, color, 0xffec72].map((c) => new T.Color(c));
    for (let i = 0; i < this.sparks.count; i++) this.sparks.setColorAt(i, shades[i % 4]);
    this.sparks.instanceColor.needsUpdate = true;
  }

  update(dt) {
    if (this.current && this.age + dt >= this.duration) {
      this.current = null;
      this.aura.visible = false;
      document.getElementById('level-status').textContent = '';
    }
    if (!this.current) {
      if (!this.queue.length) return;
      this.start();
    }
    const { previous, level, milestone } = this.current;
    this.age += dt;
    const still = this.reduced.matches,
      t = still ? 1 : this.age;
    const out = still ? 0 : clamp(1 - (this.duration - t) / 0.38);
    const alpha = clamp(t * 5) * (1 - out);
    const next = previous + Math.round((level - previous) * ease((t - 0.22) / 0.68));
    if (next !== this.value) {
      this.value = next;
      inscription(this.ctx, this.current, next);
      this.sign.material.map.needsUpdate = true;
    }
    this.sign.material.opacity = this.metal.opacity = alpha;
    this.lift = still ? 0 : -22 * (1 - ease(t / 0.45)) + out * out * 30;
    const bounce = still ? 0 : Math.sin(12 * t - 1.55) * Math.exp(-5 * t);
    this.medal.position.set(-133, 6 + (still ? 0 : 2 * Math.sin(t * 3)), 0);
    this.medal.scale.setScalar(35 * (1 + 0.74 * bounce));
    this.medal.rotation.set(
      0.065,
      still ? 0 : (1 - ease(t / 0.65)) * (-tau + 0.9) + 0.24 * Math.sin(t * 3),
      0.18 * bounce,
    );
    this.metal.emissive.setHex(0xffcd50);
    this.metal.emissiveIntensity = still ? 0 : 0.44 * Math.exp(-90 * (t - 0.56) ** 2);
    this.aura.visible = !still;
    if (still) return;
    this.aura.position.copy(this.hero.root.position);
    this.seal.rotation.z = t * 0.63;
    this.seal.scale.setScalar(((milestone ? 5.1 : 4.25) * ease(t / 0.77)) / 256);
    this.seal.material.opacity = alpha * clamp((this.duration - 0.22 - t) * 1.3);
    this.sparks.material.opacity = alpha;
    // A spiral of gold and skill-coloured sparks, then a second shower on milestones.
    for (let i = 0; i < this.sparks.count; i++) {
      const shower = i >= 48;
      const u = clamp((t - (shower ? 1.16 : 0) - (i % 13) * 0.051) / (shower ? 1.85 : 2.17));
      const a = i * 2.4 + u * (shower ? 1 : 3.5);
      const r = shower ? 2.65 * ease(u) : (0.6 + 1.3 * Math.sin(u * 3.65)) * (0.65 + (i % 8) * 0.062);
      const size = (0.033 + 0.009 * (i % 6)) * Math.sin(u * Math.PI);
      const y = shower ? 3.45 + 2.1 * u - 5.2 * u * u : 0.1 + u * (4 + (i % 5) * 0.28);
      this.pin.position.set(r * Math.cos(a), y, r * Math.sin(a));
      this.pin.rotation.set(0.14 * Math.cos(a), i + t * 4, shower ? u * 5 : Math.sin(a) * 0.25);
      this.pin.scale.set(size, size * (1.95 + Math.sin(u * 13 + i)), size);
      this.pin.updateMatrix();
      this.sparks.setMatrixAt(i, this.pin.matrix);
    }
    this.sparks.instanceMatrix.needsUpdate = true;
  }

  render(renderer, { left, right, bottom }) {
    if (!this.current) return;
    const w = renderer.domElement.clientWidth,
      h = renderer.domElement.clientHeight;
    const scale = Math.min(1.16, (right - left) / 408);
    this.camera.right = w;
    this.camera.left = this.camera.bottom = 0;
    this.camera.top = h;
    this.camera.updateProjectionMatrix();
    this.ribbon.scale.setScalar(scale);
    const y = Math.min((bottom ?? h) * 0.3, 88 + 60 * scale);
    this.ribbon.position.set((left + right) / 2, h - y + this.lift, 0);
    const clear = renderer.autoClear;
    renderer.autoClear = false;
    renderer.clearDepth();
    renderer.render(this.hud, this.camera);
    renderer.autoClear = clear;
  }
}
