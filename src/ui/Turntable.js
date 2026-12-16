import * as T from 'three';
import { CharacterBuilder } from '../scene/CharacterBuilder.js';
import { itemModel } from '../scene/ItemModels.js';
import { ITEMS } from '../data/gameData.js';
import { itemIconHtml, tradeIcon } from './IconRenderer.js';

export function disposeArt(root) {
  root.traverse((m) => {
    m.geometry?.dispose();
    if (m.isSprite) m.material.map?.dispose();
    m.material?.dispose();
  });
  root.clear();
}

export function displayLight(scene) {
  const light = new T.DirectionalLight(0xffeede, 2.35);
  light.position.set(4, 6, 5);
  const rim = new T.DirectionalLight(0xffb06f, 1.72);
  rim.position.set(-4, 4, -2);
  scene.add(light, rim, new T.HemisphereLight(0xfff9ff, 0xffc0aa, 1.45));
}

const tools = { axe: '#bd6c35', pickaxe: '#b37756' };
const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

// One reusable preview for both gear and bank, independent of the field character.
export class Turntable {
  constructor() {
    const renderer = (this.renderer = new T.WebGLRenderer({ alpha: true, antialias: true }));
    const scene = (this.scene = new T.Scene());
    const camera = (this.camera = new T.PerspectiveCamera(29, 1.2, 0.1, 40));
    camera.position.set(0, 1.72, 5.89);
    camera.lookAt(0, 1.14, 0);
    displayLight(scene);
    this.pivot = new T.Group();
    scene.add(this.pivot);
    const base = new T.Mesh(
      new T.CylinderGeometry(0.85, 0.92, 0.1, 24),
      new T.MeshStandardMaterial({ color: 0x9f622f }),
    );
    base.position.y = -0.07;
    const top = new T.Mesh(
      new T.CylinderGeometry(0.8, 0.87, 0.06, 24),
      new T.MeshStandardMaterial({ color: 0x348178 }),
    );
    top.position.y = -0.035;
    scene.add(base, top);
    const avatar = (this.avatar = new CharacterBuilder(this.pivot));
    avatar.nameSprite.visible = false;
    avatar.root.position.set(0, 0, 0);
    avatar.targetPos.set(0, 0, 0);
    const canvas = renderer.domElement;
    canvas.tabIndex = 0;
    canvas.setAttribute('aria-label', '3D preview. Drag or use the left and right arrow keys to turn.');
    canvas.onpointerdown = (e) => {
      this.drag = e.clientX;
      canvas.setPointerCapture(e.pointerId);
    };
    canvas.onpointermove = (e) => {
      if (this.drag == null) return;
      this.pivot.rotation.y += (e.clientX - this.drag) * 0.024;
      this.drag = e.clientX;
      this.hold = performance.now() + 2200;
    };
    canvas.onlostpointercapture = () => (this.drag = null);
    canvas.onkeydown = (e) => {
      if (['ArrowLeft', 'ArrowRight'].includes(e.key)) {
        this.pivot.rotation.y += e.key === 'ArrowRight' ? 0.27 : -0.27;
        this.hold = performance.now() + 3400;
        e.preventDefault();
      }
    };
    this.angle = -0.44;
    this.pivot.rotation.y = this.angle;
    this.hold = 0;
    this.visible = new IntersectionObserver((entries) => (this.onScreen = entries.at(-1).isIntersecting));
    this.visible.observe(canvas);
  }
  show(host, state, item = null, fitting = false) {
    host.prepend(this.renderer.domElement);
    const gear = !item || fitting;
    this.avatar.root.visible = gear;
    if (this.prop && (gear || this.entry !== item)) {
      this.pivot.remove(this.prop);
      disposeArt(this.prop);
      this.prop = null;
    }
    if (this.entry !== item || fitting !== this.fitting) {
      this.entry = item;
      this.fitting = fitting;
      this.pivot.rotation.y = this.angle;
    }
    if (gear) {
      const equipment = { ...state.equipment };
      if (item) equipment[item.slot] = item.id;
      this.avatar.syncAppearance(equipment, null, tools, state.combatStyle);
    } else if (!this.prop) {
      const model = (this.prop = itemModel(item));
      const sphere = new T.Box3().setFromObject(model, true).getBoundingSphere(new T.Sphere());
      const k = 1.17 / Math.max(0.01, sphere.radius);
      model.scale.multiplyScalar(k);
      model.position.sub(sphere.center.multiplyScalar(k));
      model.position.y += 1.25;
      this.pivot.add(model);
    }
    this.onScreen = true;
    this.last = performance.now();
    this.update(this.last, true);
  }
  update = (now, force = false) => {
    cancelAnimationFrame(this.frame);
    const canvas = this.renderer.domElement;
    if (!canvas.isConnected) return;
    this.frame = requestAnimationFrame(this.update);
    const elapsed = now - this.last;
    if (!force && (!this.onScreen || elapsed < 32)) return;
    this.last = now;
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    const aspect = w / h;
    if (aspect !== this.camera.aspect || canvas.width !== w * 2) {
      this.camera.aspect = aspect;
      this.camera.zoom = Math.min(1, aspect);
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w * 2, h * 2, false);
    }
    const dt = Math.min(elapsed, 0.1 * 1000) * 0.001;
    if (!reduce() && this.drag == null && now > this.hold)
      this.pivot.rotation.y += dt * (this.prop ? 0.86 : 0.46);
    if (this.avatar.root.visible) this.avatar.update(reduce() ? 0 : now * 0.001, dt);
    this.renderer.render(this.scene, this.camera);
  };
}

export function inspect(ui, id) {
  const item = ITEMS[id];
  if (!item) return;
  const dialog = document.createElement('dialog');
  dialog.className = 'trinket-view';
  dialog.setAttribute('aria-label', item.name);
  const gear = item.category === 'equipment';
  const equipped = ui.game.state.equipment[item.slot] === id;
  const canWear = gear && !equipped && ui.game.state.bank[id] > 0;
  dialog.innerHTML = `<button class="cozy-close" aria-label="Close">×</button>
  <h2>${item.name}</h2>
  <div class="dressing-room"><small>Drag to rotate</small></div>
  <p>${gear ? item.slot + ' · Level ' + (item.reqLevel || 1) + ' · ' : ''}${ui.game.saleValue(item).toLocaleString()} GP each</p>
  ${gear ? '<button class="btn try-piece">Try on</button>' : ''}
  ${canWear ? '<button class="btn btn-primary wear-piece">Equip</button>' : ''}`;
  document.body.append(dialog);
  const turn = (ui.turntable ??= new Turntable());
  let worn = false;
  const show = () => turn.show(dialog.querySelector('.dressing-room'), ui.game.state, item, worn);
  dialog.querySelector('.cozy-close').onclick = () => dialog.close();
  if (gear)
    dialog.querySelector('.try-piece').onclick = (e) => {
      worn = !worn;
      e.currentTarget.textContent = worn ? 'View item' : 'Try on';
      show();
    };
  if (canWear)
    dialog.querySelector('.wear-piece').onclick = () => {
      dialog.close();
      ui.game.equipItem(id);
    };
  dialog.onkeydown = (e) => e.stopPropagation();
  dialog.onclose = () => {
    dialog.remove();
    if (ui.currentView === 'equipment') ui.mountOutfit();
  };
  dialog.showModal();
  show();
}

export function itemButton(item) {
  if (!item) return '<div class="card-icon">' + itemIconHtml(null, 24) + '</div>';
  return `<button class="card-icon inspect-item" data-action="inspect" data-id="${item.id}" title="Inspect ${item.name} in 3D" aria-label="Inspect ${item.name} in 3D">${itemIconHtml(item, 24)}</button>`;
}

// Announce successful awards only. Offline rewards already have their own summary.
export function celebrateFinds(ui) {
  let timer;
  function reveal(art, title, name) {
    if (ui.sceneCtrl.login) return;
    document.querySelector('.find-banner')?.remove();
    clearTimeout(timer);
    const ribbon = document.createElement('div');
    ribbon.className = 'find-banner';
    ribbon.setAttribute('role', 'status');
    ribbon.innerHTML = `<span>${art}</span><div><b>${title}</b><strong>${name}</strong></div>`;
    document.getElementById('app').append(ribbon);
    timer = setTimeout(() => ribbon.remove(), 3700);
  }
  ui.game.on('action_complete', ({ rare, goldenDust }) => {
    if (rare && ITEMS[rare]) reveal(itemIconHtml(ITEMS[rare], 43), 'Rare find', ITEMS[rare].name);
    if (goldenDust) reveal(tradeIcon('astrology'), 'A golden star', 'Golden Stardust ×' + goldenDust);
  });
  ui.game.on('mark_found', (id) => reveal(tradeIcon('summoning'), 'New mark', id.replaceAll('_', ' ')));
}
