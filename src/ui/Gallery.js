import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { ITEMS, MONSTERS, SHOP_UPGRADES } from '../data/gameData.js';
import { EnemyBuilder } from '../scene/EnemyBuilder.js';
import { itemModel } from '../scene/ItemModels.js';
import { itemIconHtml, monsterIcon } from './IconRenderer.js';

const tools = ['axes', 'pickaxes', 'rods', 'fires'].flatMap((category) =>
  SHOP_UPGRADES[category].map((tool) => ({ ...tool, category })),
);
const items = [...Object.values(ITEMS), ...tools];


function label(entry) {
  return entry.level ? entry.name + ' · Lv ' + entry.level : entry.name;
}

export function openGallery() {
  const dialog = document.createElement('dialog');
  dialog.className = 'gallery';
  dialog.setAttribute('aria-label', 'Island collection');
  dialog.innerHTML = `<header><h2>Island collection</h2><button aria-label="Close gallery">×</button></header>
 <div class="gallery-view"><canvas width="300" height="240"></canvas>
 <strong></strong><button class="preview-attack" hidden>Preview attack</button><small>Drag to rotate · Scroll to zoom</small></div>
 <div class="gallery-filter"><select aria-label="Collection"><option>Items</option><option>Creatures</option></select>
 <input type="search" placeholder="Search by name…" aria-label="Search collection"></div>
 <div class="gallery-grid"></div>`;
  document.body.append(dialog);
  const $ = (selector) => dialog.querySelector(selector);
  const grid = $('.gallery-grid'),
    search = $('input'),
    type = $('select'),
    canvas = $('canvas');
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setSize(600, 480, false);
  const camera = new T.PerspectiveCamera(36, 1.25, 0.01, 50);
  const controls = new OrbitControls(camera, canvas);
  controls.enablePan = false;
  controls.minDistance = 1.3;
  controls.maxDistance = 6;
  controls.autoRotateSpeed = 6;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const stage = new T.Scene(),
    mount = new T.Group();
  const sun = new T.DirectionalLight(0xfff1d8, 2.1);
  sun.position.set(-4, 6, 5);
  const rim = new T.DirectionalLight(0xffbe82, 2);
  rim.position.set(3, 4, -2);
  stage.add(new T.HemisphereLight(0xfffaff, 0xe9bbcc, 1.55), sun, rim, mount);
  const enemy = new EnemyBuilder(new T.Scene());
  let prop = null,
    frame = 0;
  function clear() {
    cancelAnimationFrame(frame);
    mount.clear();
    if (prop)
      prop.traverse((m) => {
        if (m.isMesh) {
          m.material.dispose();
          m.geometry.dispose();
        }
      });
    prop = null;
    enemy.setEnemy(null);
  }
  const preview = $('.preview-attack');
  preview.onclick = () => enemy.triggerLunge(true);
  function display(entry) {
    clear();
    const mob = type.selectedIndex === 1;
    preview.hidden = !mob;
    let model;
    if (mob) {
      enemy.setEnemy(entry.id, entry);
      model = enemy.root.children[0];
    } else model = prop = itemModel(entry);
    mount.add(model);
    mount.scale.setScalar(1);
    mount.position.set(0, 0, 0);
    // Refresh the parent transform before measuring the next preview.
    mount.updateMatrixWorld(true);
    const box = new T.Box3().setFromObject(model, true);
    const center = box.getCenter(new T.Vector3());
    const vertex = new T.Vector3();
    let radius = 0;
    model.traverse(part => {
      if (!part.isMesh) return;
      const pos = part.geometry.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        vertex.fromBufferAttribute(pos, i).applyMatrix4(part.matrixWorld);
        radius = Math.max(radius, vertex.distanceTo(center));
      }
    });
    const scale = (mob ? .73 : .83) / radius;
    mount.scale.setScalar(scale);
    mount.position.copy(center).multiplyScalar(-scale);
    camera.position.set(-1.04, 0.94, 2.85);
    controls.autoRotate = !mob && !motion.matches;
    controls.update(0);
    $('strong').textContent = label(entry);
    let last = performance.now();
    const animate = (t) => {
      const dt = Math.min(.08, (t - last) * .001);
      if (mob) enemy.update(t * .001, dt);
      last = t;
      if (dt && controls.autoRotate) controls.update(dt);
      else renderer.render(stage, camera);
      if (mob || controls.autoRotate) frame = requestAnimationFrame(animate);
    };
    animate(performance.now());
  }
  function refresh() {
    const mob = type.selectedIndex === 1;
    const matches = (mob ? MONSTERS : items).filter((e) =>
      e.name.toLowerCase().includes(search.value.trim().toLowerCase()),
    );
    grid.replaceChildren();
    grid.scrollTop = 0;
    for (const entry of matches) {
      const button = document.createElement('button');
      button.title = label(entry);
      button.setAttribute('aria-label', label(entry));
      button.innerHTML = mob ? monsterIcon(entry, 42) : itemIconHtml(entry, 42);
      button.onclick = () => {
        grid.querySelector('.chosen')?.classList.remove('chosen');
        button.classList.add('chosen');
        display(entry);
      };
      grid.append(button);
    }
    if (matches.length) grid.firstChild.click();
    else {
      clear();
      renderer.clear();
      preview.hidden = true;
      $('strong').textContent = '';
      grid.textContent = 'No matches';
    }
  }
  type.onchange = () => {
    search.value = '';
    refresh();
  };
  search.oninput = refresh;
  $('header button').onclick = () => dialog.close();
  dialog.onclose = () => {
    clear();
    controls.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
    dialog.remove();
  };
  controls.addEventListener('change', () => renderer.render(stage, camera));
  dialog.showModal();
  refresh();
}
