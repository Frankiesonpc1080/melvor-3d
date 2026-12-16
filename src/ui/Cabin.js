import * as T from 'three';
import { detail } from '../scene/Art.js';
import { furniture, wallArt } from './CottageArt.js';
import { companion, pets } from './CottagePets.js';
import { displayLight, disposeArt } from './Turntable.js';
export { updateCompanion } from './CottagePets.js';

const defaults = [[4, 1], null, [3, 0], [0, 1], [1, 0], [0, 3], [2, 0], [5, 0], null];
const valid = (table, i) => Number.isInteger(i) && i >= 0 && i < table.length;
const positions = [
  'Back left',
  'Back',
  'Back right',
  'Left',
  'Centre',
  'Right',
  'Front left',
  'Front',
  'Front right',
];

export function record(game) {
  const h = (game.state.holidays ??= {});
  if (!h.house || typeof h.house !== 'object' || Array.isArray(h.house)) h.house = {};
  const { house } = h;
  if (!Array.isArray(house.floor)) house.floor = defaults;
  if (!Array.isArray(house.owned)) house.owned = [];
  if (!Array.isArray(h.pets)) h.pets = [];
  house.owned = house.owned.filter((i) => valid(furniture, i));
  h.pets = h.pets.filter((i) => valid(pets, i));
  for (const [i, item] of furniture.entries())
    if (!item.cost && !house.owned.includes(i)) house.owned.push(i);
  if (!h.pets.includes(0)) h.pets.unshift(0);
  if (!h.pets.includes(h.companion)) h.companion = null;
  house.floor = positions.map((_, n) => {
    const slot = house.floor[n];
    return Array.isArray(slot) && house.owned.includes(slot[0])
      ? [slot[0], (Number(slot[1]) || 0) & 3]
      : null;
  });
  return h;
}

export function holidayPrize(ui, type) {
  const h = record(ui.game);
  const [table, owned] = type === 'pet' ? [pets, h.pets] : [furniture, h.house.owned];
  const id = table.findIndex((entry, i) => !owned.includes(i));
  if (id < 0) return null;
  owned.push(id);
  ui.game.save();
  return table[id].name;
}

export function cabinScene(canvas, onPick, estate = false) {
  const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true });
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-5, 5, 5, -5, 0.1, 80);
  displayLight(scene);
  const flicker = wallArt(scene);
  const room = new T.Group();
  const ring = new T.Mesh(new T.RingGeometry(0.806, 0.879, 32), new T.MeshBasicMaterial({ color: 0xffd43b }));
  ring.rotation.x = -Math.PI / 2;
  scene.add(room, ring);
  const centre = new T.Vector3(),
    eye = new T.Vector3(),
    target = new T.Vector3(),
    view = new T.Vector3();
  const raycaster = new T.Raycaster(),
    pointer = new T.Vector2(),
    floor = new T.Plane(new T.Vector3(0, 1, 0), -0.05);
  const point = new T.Vector3();
  const slotXY = (i) => [((i % 3) - 1) * 2.12, Math.floor(i / 3) * 1.95 - 1.586];
  let friend = null,
    preview = false,
    frame = 0,
    width = 0,
    height = 0,
    joy = 0,
    zoom = 0,
    first = true;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  canvas.onclick = (e) => {
    if (preview) return;
    const rect = canvas.getBoundingClientRect();
    pointer.set(
      (2 * (e.clientX - rect.left)) / rect.width - 1,
      1 - (2 * (e.clientY - rect.top)) / rect.height,
    );
    raycaster.setFromCamera(pointer, camera);
    const hit = raycaster.intersectObjects(room.children, false)[0];
    if (hit) return onPick(hit.object.userData.slot);
    if (!raycaster.ray.intersectPlane(floor, point)) return;
    for (let i = 0; i < 9; i++) {
      const [x, z] = slotXY(i);
      if (Math.abs(point.x - x) < 1.04 && Math.abs(point.z - z) < 0.975) return onPick(i);
    }
  };
  function draw(h, selected, pet, ghost) {
    preview = pet != null;
    canvas.style.cursor = preview ? 'default' : 'pointer';
    disposeArt(room);
    ring.visible = !preview;
    const [x, z] = slotXY(selected);
    ring.position.set(x, 0.082, z);
    for (const [i, stored] of h.house.floor.entries()) {
      const slot = ghost != null && i === selected ? [ghost, 0] : stored;
      if (!slot || (preview && i !== 0 && i !== 2)) continue;
      const [x, z] = slotXY(i);
      const art = detail(room, furniture[slot[0]].make);
      art.position.set(x, 0.05, z);
      art.rotation.y = (slot[1] * Math.PI) / 2;
      art.userData.slot = i;
      if (slot !== stored) {
        art.material.emissive.setHex(0x612d07);
        art.material.emissiveIntensity = 0.77;
      }
      const shade = new T.Mesh(
        new T.CircleGeometry(0.74, 24),
        new T.MeshBasicMaterial({ color: 0x411919, transparent: true, opacity: 0.23, depthWrite: false }),
      );
      shade.rotation.x = -Math.PI / 2;
      shade.position.set(x, 0.049, z);
      shade.userData.slot = i;
      room.add(shade);
    }
    if (friend) {
      scene.remove(friend.root);
      disposeArt(friend.root);
      friend = null;
    }
    const id = preview ? pet : h.companion;
    if (id != null) {
      friend = companion(id);
      friend.root.position.set(preview ? 0 : 1.06, 0.084, preview ? 0.51 : 1.368);
      friend.root.rotation.y = preview ? -0.22 : 0.478;
      friend.root.scale.setScalar(preview ? 1.628 : 0.812);
      scene.add(friend.root);
    }
    target.set(0, preview ? 1.209 : 1.229, preview ? 0.303 : 0);
    view.set(preview ? 1.72 : 8.76, preview ? 4.449 : 9.716, preview ? 10.24 : 11.82);
    if (first || reduced.matches) {
      centre.copy(target);
      eye.copy(view);
      zoom = preview ? 1 : 0;
      first = false;
    }
  }
  let last = 0;
  function animate(time) {
    frame = requestAnimationFrame(animate);
    if (time - last < 32) return;
    last = time;
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    if (w !== width || h !== height) {
      renderer.setSize(w * 2, h * 2, false);
      width = w;
      height = h;
    }
    const ratio = w / h;
    zoom += ((preview ? 1 : 0) - zoom) * 0.19;
    const r = T.MathUtils.lerp(Math.max(estate ? 5.32 : 4.71, (estate ? 6.18 : 5.52) / ratio), Math.max(2.01, 2.11 / ratio), zoom);
    camera.left = -r * ratio;
    camera.right = r * ratio;
    camera.top = r;
    camera.bottom = -r;
    camera.position.copy(eye.lerp(view, 0.19));
    camera.lookAt(centre.lerp(target, 0.19));
    camera.updateProjectionMatrix();
    const t = reduced.matches ? 0 : time / 1000;
    flicker(t);
    if (estate) estate.animate?.(t);
    if (friend) friend.animate(t, false, reduced.matches ? 0 : Math.max(0, (joy - time) / 1400));
    renderer.render(scene, camera);
  }
  frame = requestAnimationFrame(animate);
  return {
    draw,
    room, ring, scene,
    greet() {
      joy = performance.now() + 1400;
    },
    close() {
      cancelAnimationFrame(frame);
      disposeArt(scene);
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}

const tokens = [
  '#b13c45',
  '#9a5632',
  '#297a66',
  '#1a5937',
  '#843e27',
  '#b53446',
  '#604046',
  '#d58e91',
  '#be791c',
  '#324a86',
  '#32253e',
];
export function openCabin(ui, tab) {
  if (document.querySelector('.cabin-dialog[open]')) return;
  const { game } = ui,
    h = record(game),
    { house } = h;
  let previewItem = false,
    tile = 4,
    item = house.floor[tile]?.[0] ?? 0,
    pet = h.companion ?? 0;
  const dialog = document.createElement('dialog');
  dialog.className = 'cabin-dialog';
  dialog.setAttribute('aria-labelledby', 'cabin-title');
  dialog.innerHTML = `<button class="cozy-close" data-do="close" aria-label="Close">×</button>
    <h2 id="cabin-title">${ui.esc(game.state.playerName || 'My')}${game.state.playerName ? '’s' : ''} cottage</h2>
    <div class="cabin-tabs">
      <button data-do="house">Decorate</button>
      <button data-do="pets">Companions</button>
      ${ui.openEstate ? '<button data-do="estate">Estate</button>' : ''}
    </div>
    <div class="cabin-layout">
      <section class="cabin-view"><canvas aria-label="Cottage interior"></canvas><div class="floor-tools"></div></section>
      <div class="cabin-edit"></div>
    </div><output role="status"></output>`;
  document.body.append(dialog);
  const $ = (s) => dialog.querySelector(s);
  const scene = cabinScene($('canvas'), pick);
  const speak = (text) => ($('output').textContent = text);
  function pick(n) {
    tile = n;
    previewItem = false;
    item = house.floor[n]?.[0] ?? item;
    render();
  }
  function save(text) {
    game.save();
    ui.gpEl.textContent = game.state.gp.toLocaleString();
    ui.sound.play('equip');
    render(text);
  }
  function render(message = '') {
    const friends = tab === 'pets';
    const [table, owned, id] = friends ? [pets, h.pets, pet] : [furniture, house.owned, item];
    const current = table[id];
    for (const b of dialog.querySelectorAll('.cabin-tabs button'))
      b.setAttribute('aria-pressed', String(b.dataset.do === tab));
    const tools = $('.floor-tools');
    tools.innerHTML = friends
      ? `<div class="friend-bio"><b>${current.name} the ${current.kind}</b><p>${current.personality}</p></div>`
      : `<div class="tile-chooser">${positions.map((name, i) => `<button data-tile="${i}" aria-label="${name} — ${furniture[house.floor[i]?.[0]]?.name || 'Empty'}" aria-pressed="${i === tile}" style="--wood:${tokens[house.floor[i]?.[0]] || 'transparent'}">${i + 1}</button>`).join('')}</div>
    <section><b>${tile + 1}. ${positions[tile]}</b> · ${furniture[house.floor[tile]?.[0]]?.name || 'Empty'}
    <div class="furniture-tools"><button data-do="turn" ${!house.floor[tile] ? 'disabled' : ''}>Rotate</button>
    <button data-do="store" ${!house.floor[tile] ? 'disabled' : ''}>Store</button></div></section>`;
    const following = h.companion === pet;
    const action = !owned.includes(id)
      ? `<button class="primary" data-do="buy">${friends ? 'Adopt' : 'Unlock'} ${current.name} · ${current.cost} GP</button>`
      : friends
        ? `<button data-do="pat">Pet ${current.name}</button><button class="primary" data-do="follow">${following ? 'Stay home' : 'Follow me'}</button>`
        : `<button class="primary" data-do="place">Place ${current.name} in ${tile + 1}</button>`;
    $('.cabin-edit').innerHTML =
      `<header><b>${friends ? 'Adopted' : 'Furnishings'} · ${owned.length}/${table.length}</b><small>${game.state.gp.toLocaleString()} GP</small></header>
    <div class="cabin-list">${table.map((entry, i) => `<button data-choice="${i}" aria-pressed="${i === id}" style="--wood:${friends ? '#' + entry.color.toString(16) : tokens[i]}">${entry.name}<small>${!owned.includes(i) ? entry.cost + ' GP' : friends ? (h.companion === i ? 'Walking' : entry.kind) : 'Owned'}</small></button>`).join('')}</div>
    <div class="furniture-tools">${action}</div>`;
    speak(
      message ||
        (friends
          ? 'Select a companion. One can walk beside you at a time.'
          : 'Pick a spot on the floor or a number. Unlocked pieces can be placed as often as you like.'),
    );
    const ghost = previewItem && !friends && house.floor[tile]?.[0] !== item;
    if (ghost && !message)
      speak(
        'Preview · ' +
          furniture[item].name +
          '. ' +
          (house.owned.includes(item)
            ? 'Place to keep this arrangement.'
            : 'Unlock this design to place it.'),
      );
    scene.draw(h, tile, friends ? pet : null, ghost ? item : null);
  }
  dialog.onkeydown = (e) => e.stopPropagation();
  dialog.onclick = (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.tile != null) return pick(Number(b.dataset.tile));
    if (b.dataset.choice != null) {
      if (tab === 'pets') pet = Number(b.dataset.choice);
      else {
        item = Number(b.dataset.choice);
        previewItem = true;
      }
      render();
      $('[data-choice="' + b.dataset.choice + '"]').focus({ preventScroll: true });
      return;
    }
    switch (b.dataset.do) {
      case 'close':
        dialog.close();
        break;
      case 'house':
      case 'pets':
        tab = b.dataset.do;
        render();
        break;
      case 'estate':
        dialog.close();
        ui.openEstate();
        break;
      case 'place':
        previewItem = false;
        house.floor[tile] = [item, 0];
        save(furniture[item].name + ' placed.');
        break;
      case 'turn':
        previewItem = false;
        house.floor[tile][1] = (house.floor[tile][1] + 1) % 4;
        save('Turned a quarter turn.');
        break;
      case 'store':
        previewItem = false;
        house.floor[tile] = null;
        save('Returned to the cupboard.');
        break;
      case 'buy': {
        const adopting = tab === 'pets';
        const [table, owned, id] = adopting ? [pets, h.pets, pet] : [furniture, house.owned, item];
        const { name, cost } = table[id];
        if (owned.includes(id)) return render();
        if (game.state.gp < cost) return speak('You need ' + (cost - game.state.gp) + ' more GP.');
        game.state.gp -= cost;
        owned.push(id);
        save(adopting ? name + ' has moved in!' : name + ' unlocked. Choose a spot and place it.');
        break;
      }
      case 'follow':
        h.companion = h.companion === pet ? null : pet;
        save(
          h.companion == null
            ? pets[pet].name + ' will wait at home.'
            : pets[pet].name + ' will follow you outdoors.',
        );
        break;
      case 'pat':
        scene.greet();
        speak(pets[pet].greet);
        break;
    }
  };
  dialog.onclose = () => {
    scene.close();
    dialog.remove();
  };
  dialog.showModal();
  render();
}
