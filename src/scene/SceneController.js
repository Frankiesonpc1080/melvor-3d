import { WorldGames, walkGreen } from './WorldGames.js';
import { updatePeerCombat, clearPeerCombat } from './PeerCombat.js';
import { PeerSkills } from './PeerSkills.js';
import { fairRoute, fairHeight, onFairground } from './Fairground.js';
import { perform as playSport, stow, times } from './WinterSports.js';
import { direct } from './SkillCamera.js';
import { cursorFor } from '../ui/Cursors.js';
import { SnowDay, rides, snowyPlay } from './SnowDay.js';
import { solsticeTree } from './SolsticeTree.js';
import { Playground } from './Playground.js';
import { meadowTrees } from './Meadow.js';
import { WorkLife } from './WorkLife.js';
import { StationGrowth } from './StationGrowth.js';
import { professions, workTier } from '../data/workLevels.js';
import { Construction, siteRoute } from './Construction.js';
import { workRoute, observatoryHeight } from './WorkRoutes.js';
import { agilityHeight } from './AgilityCourse.js';
import { impacts } from './SkillMotion.js';
import { TownView } from './TownView.js';
import { townHit } from './Workshops.js';
import { walkTown, townExit } from './TownPlan.js';
import { LevelFestival } from './LevelFestival.js';
import { footShadows } from './IslandFinish.js';
import { SpeechBubble } from './SpeechBubble.js';
import { Handwork } from './Handwork.js';
import { climate } from './Climate.js';
import { SkillEffects } from './SkillEffects.js';
import { CombatEffects } from './CombatEffects.js';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import {
  CAMERA_PRESETS,
  ENEMY_SPAWN_POS,
  HERO_COMBAT_POS,
  WorldBuilder,
  ZONE_SPOTS,
} from './WorldBuilder.js';
import { CharacterBuilder } from './CharacterBuilder.js';
import { EnemyBuilder } from './EnemyBuilder.js';
import { EffectsManager } from './EffectsManager.js';

export class SceneController {
  constructor(canvas, tooltipEl, onWorldInteract) {
    this.canvas = canvas;
    this.tooltipEl = tooltipEl;
    this.onWorldInteract = onWorldInteract;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xffe1be);
    this.scene.fog = new THREE.FogExp2(0xffe1be, 0.0064);

    const w = canvas.clientWidth || window.innerWidth;
    const h = canvas.clientHeight || window.innerHeight;

    this.camera = new THREE.PerspectiveCamera(46, w / h, 0.5, 2200);
    this.camera.position.copy(CAMERA_PRESETS.overview.pos);

    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setSize(w, h, false);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;

    this.controls = new OrbitControls(this.camera, this.canvas);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.07;
    this.controls.minDistance = 8;
    this.controls.maxDistance = 80;
    this.controls.minPolarAngle = 0.2;
    this.controls.maxPolarAngle = Math.PI / 2 - 0.1;
    this.controls.target.copy(CAMERA_PRESETS.overview.target);

    this.camFlight = null;
    this.controls.addEventListener('start', () => {
      this.town.map = false;
      this.camFlight = null;
      this.userOrbit = true;
    });

    this.world = new WorldBuilder(this.scene);
    this.world.focus = this.controls.target;
    this.treeLights = solsticeTree(this.world);
    this.world.playground = new Playground(this.world);
    this.snowDay = new SnowDay(this);
    this.town = new TownView(this);
    this.site = new Construction(this.scene);
    this.growth = new StationGrowth(this.scene, this.world);
    this.updateClimate = climate(this.scene, this.world, this.renderer);
    this.hero = new CharacterBuilder(this.scene, false);
    this.handwork = new Handwork(this.hero);
    this.messages = new Map();
    this.pendingPoses = [];
    this.keys = new Set();
    this.motion = new THREE.Vector3();
    this.focus = new THREE.Vector3();
    this.focusOffset = new THREE.Vector3();
    this.orbit = new THREE.Spherical();
    this.travel = new THREE.Spherical();
    this.view = new THREE.Vector3();
    this.nearbyTrees = meadowTrees;
    this.reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.enemy = new EnemyBuilder(this.scene);
    this.updateFootShadows = footShadows(this.scene, this.hero, this.enemy, this.world.residents);
    this.effects = new EffectsManager(this.scene);
    this.workLife = new WorkLife(this);
    this.festival = new LevelFestival(this.scene, this.hero);
    this.skillFx = new SkillEffects(this.scene, this.world);
    this.combatFx = new CombatEffects(this.scene);
    this.remotePlayers = new Map();
    this.worldGames = new WorldGames(this);
    this.world.playground.peers = this.remotePlayers;

    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this.pointerDownPos = { x: 0, y: 0 };
    this.elapsedTime = 0;
    try {
      this.characterLock = localStorage.getItem('melvor3d_char_lock') === '1';
    } catch {
      this.characterLock = false;
    }
    this.controls.enablePan = !this.characterLock;

    this.updateViewOffset();
    this.bindEvents();
    this.syncCharacterLockUI();
  }

  // Center the 3D focal point in the visible gap between left sidebar & right panel!
  updateViewOffset() {
    const w = this.canvas.clientWidth || window.innerWidth;
    const h = this.canvas.clientHeight || window.innerHeight;
    this.chatBounds = { left: 0, right: w };
    const sidebarEl = document.getElementById('sidebar');
    const panelEl = document.getElementById('action-panel');
    const collapsed = document.body.classList.contains('panel-collapsed');
    this.camera.zoom = 1;
    if (this.lens) {
      this.camera.zoom = this.lens === 'film' ? Math.min(1, (w * 1.42) / h) : 1;
      this.camera.clearViewOffset();
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      return;
    }
    if (this.login) {
      const phone = w < 800;
      this.camera.setViewOffset(w, h, phone ? 0 : w * 0.218, phone ? h * 0.305 : -h * 0.027, w, h);
      return;
    }
    if (w < 640) {
      const sheet = window.matchMedia('(min-height: 530px)').matches && !collapsed && !this.fair?.outing;
      const bottom = sheet ? h - panelEl.offsetHeight - 9 : h;
      this.chatBounds.bottom = bottom;
      // Keep the full-height skyline shot above the open action sheet.
      this.camera.zoom = sheet
        ? Math.max(0.3, (Math.min(w, bottom - 58) * 1.12) / h)
        : Math.min(1, (w / h) * (this.cue?.play === 'skate' ? 1.03 : 1.54));
      this.camera.setViewOffset(w, h, 0, sheet ? (h - bottom - 58) / 2 : 0, w, h);
      if (this.town.map) this.town.fit();
      return;
    }
    const leftW = w <= 920 ? 0 : sidebarEl ? sidebarEl.getBoundingClientRect().width + 14 : 240;
    const rightW = !collapsed && panelEl ? panelEl.getBoundingClientRect().width + 14 : 0;
    if (w - leftW - rightW > 180) this.chatBounds = { left: leftW, right: w - rightW };
    // Make room for the entire agility run and both sides of the arena on
    // narrow tablets, where the skill and action panels share the screen.
    this.camera.zoom = Math.min(1, ((this.chatBounds.right - this.chatBounds.left) * 1.28) / h);
    const centerInGap = leftW + (w - leftW - rightW) / 2;
    const offsetX = w / 2 - centerInGap;
    this.camera.setViewOffset(w, h, offsetX, 0, w, h);
    if (this.town.map) this.town.fit();
  }

  bindEvents() {
    window.addEventListener('keydown', (e) => {
      if (
        !/^Key[WASD]$/.test(e.code) ||
        e.ctrlKey ||
        e.altKey ||
        e.metaKey ||
        e.target.isContentEditable ||
        e.target.closest?.('input,textarea,select') ||
        document.querySelector('dialog[open],#auth-overlay:not(.hidden),#modal-overlay:not(.hidden)')
      )
        return;
      e.preventDefault();
      if (!this.keys.has(e.code)) this.onWalk?.();
      this.keys.add(e.code);
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.code));
    window.addEventListener('blur', () => this.keys.clear());
    document.addEventListener('focusin', (e) => {
      if (e.target.matches('input,textarea,select,[contenteditable]')) this.keys.clear();
    });
    window.addEventListener('resize', () => this.onResize());

    this.canvas.addEventListener('pointerdown', (e) => {
      this.pointerDownPos = { x: e.clientX, y: e.clientY };
    });

    this.canvas.addEventListener('pointermove', (e) => this.updateHover(e));
    this.canvas.addEventListener('pointerleave', () => {
      this.tooltipEl.classList.add('hidden');
      this.canvas.style.cursor = 'grab';
    });

    this.canvas.addEventListener('pointerup', (e) => {
      if (e.button !== 0) return;
      const moved = Math.hypot(e.clientX - this.pointerDownPos.x, e.clientY - this.pointerDownPos.y);
      if (moved > 10) return;
      const hitMeta = this.pickInteractable(e);
      if (hitMeta && this.onWorldInteract) this.onWorldInteract(hitMeta);
    });
  }

  buildPeerInteractMeta(peerId, entry) {
    const p = entry.data || {};
    const isAdmin = Boolean(p.isAdmin || p.accountRole === 'admin');
    return {
      kind: 'player',
      peerId,
      label: `${isAdmin ? '[ADMIN] ' : ''}${p.name || 'Friend'}`,
      sub: `CB ${p.combatLvl || 3} • HP ${p.hp ?? 100}/${p.maxHp ?? 100} • Click to Trade / Interact`,
    };
  }

  pickInteractable(e) {
    if (this.lens) return null;
    const rect = this.canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    this.pointer.x = (mx / rect.width) * 2 - 1;
    this.pointer.y = -(my / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointer, this.camera);

    const player = this.worldGames.pick(this.raycaster);
    if (this.remotePlayers.has(player)) return this.buildPeerInteractMeta(player, this.remotePlayers.get(player));
    let closestPeerId = null;
    let closestEntry = null;
    let closestDist = Infinity;
    for (const [peerId, entry] of this.remotePlayers.entries()) {
      const peerHits = this.raycaster.intersectObject(entry.char.root, true);
      if (peerHits.length > 0 && peerHits[0].distance < closestDist) {
        closestDist = peerHits[0].distance;
        closestPeerId = peerId;
        closestEntry = entry;
      }
    }
    if (closestPeerId && closestEntry) {
      return this.buildPeerInteractMeta(closestPeerId, closestEntry);
    }

    // Fallback screen-space projection on overhead nameplate & body center so distant players stay easy to click
    let projBestId = null;
    let projBestEntry = null;
    let projBestScore = Infinity;
    const probe = new THREE.Vector3();
    for (const [peerId, entry] of this.remotePlayers.entries()) {
      const base = entry.char.root.position;
      probe.set(base.x, base.y + 2.75, base.z).project(this.camera);
      if (probe.z >= -1 && probe.z <= 1) {
        const sx = (probe.x + 1) * 0.5 * rect.width;
        const sy = (-probe.y + 1) * 0.5 * rect.height;
        if (Math.abs(mx - sx) <= 68 && Math.abs(my - sy) <= 26) {
          const score = Math.hypot(mx - sx, my - sy);
          if (score < projBestScore) {
            projBestScore = score;
            projBestId = peerId;
            projBestEntry = entry;
          }
        }
      }
      probe.set(base.x, base.y + 1.3, base.z).project(this.camera);
      if (probe.z >= -1 && probe.z <= 1) {
        const bx = (probe.x + 1) * 0.5 * rect.width;
        const by = (-probe.y + 1) * 0.5 * rect.height;
        const dist = Math.hypot(mx - bx, my - by);
        if (dist <= 26 && dist < projBestScore) {
          projBestScore = dist;
          projBestId = peerId;
          projBestEntry = entry;
        }
      }
    }
    if (projBestId && projBestEntry) {
      return this.buildPeerInteractMeta(projBestId, projBestEntry);
    }

    const hits = this.raycaster.intersectObjects(this.world.interactables, true);
    for (const h of hits) {
      let parent = h.object;
      while (parent && parent.visible) parent = parent.parent;
      if (parent) continue;
      const meta = townHit(h) || h.object.userData.interact;
      if (meta) return meta;
    }
    return null;
  }

  updateHover(e) {
    const meta = this.pickInteractable(e);
    if (!meta) {
      this.tooltipEl.classList.add('hidden');
      this.canvas.style.cursor = 'grab';
      return;
    }
    this.canvas.style.cursor = cursorFor(meta);
    const strongEl = document.createElement('strong');
    strongEl.textContent = meta.label;
    const subEl = document.createElement('span');
    subEl.style.color = '#94a3b8';
    subEl.textContent = meta.sub;
    this.tooltipEl.replaceChildren(strongEl, document.createElement('br'), subEl);
    this.tooltipEl.style.left = `${e.clientX + 14}px`;
    this.tooltipEl.style.top = `${e.clientY + 14}px`;
    this.tooltipEl.classList.remove('hidden');
  }

  onResize() {
    const w = this.canvas.clientWidth || window.innerWidth;
    const h = this.canvas.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
    this.updateViewOffset();
  }

  // Prefer a three-quarter view of the hands. Check the sight line once
  // per destination rather than raycasting the whole island every frame.
  clearView(target, pet = false) {
    const offset = new THREE.Vector3();
    const eye = new THREE.Vector3();
    const ray = new THREE.Raycaster();
    ray.camera = this.camera;
    const hero = this.hero;
    const direction = hero.lookTarget.clone().sub(hero.targetPos);
    const yaw = pet ? Math.PI : Math.atan2(direction.x, direction.z);
    const grove = !pet && hero.mode === 'woodcutting';
    const gathering = grove || (!pet && hero.mode === 'mining');
    const selected = grove
      ? this.world.treeMeshes.get(this.tree)
      : this.world.oreMeshes.get(this.activity?.oreId);
    const distance = pet ? 3.75 : gathering ? 4.52 : 5.25;
    // Beside a tall bench, look across the hands from the worker's side.
    const side = hero.mode === 'cooking' ? 1.63 : -1.63;
    const angles = pet
      ? [-1.28, 1.28, -1.66, 1.66]
      : gathering
        ? [grove ? 1.37 : 1.12, -1.37, 1.58, -1.58, -1.84, 1.84, -2.04, 2.04, -1.12, grove ? 1.12 : 1.37]
        : this.world.stations.has(hero.mode)
          ? [side, -side, -1.97, 1.97, -1.32, 1.32, -2.28, 2.28]
          : [-1.14, 1.14, -0.74, 0.74, -1.55, 1.55];
    // Keep the awning out of the foreground.
    if (!pet && hero.mode === 'thieving') angles.unshift(-2.17);
    const obstacles = this.scene.children.filter(
      (o) =>
        o !== hero.root && o !== selected?.group && o.visible && !o.isLight && !o.isSprite && !o.isPoints,
    );
    this.scene.updateMatrixWorld(true);
    for (const pitch of pet
      ? [1.65, 2.7]
      : grove
        ? [1, 0.56, 1.95]
        : gathering
          ? [1.64, 2.42, 3.35, 4.9]
          : [3.15, 4.9, 6.8]) {
      for (const a of angles) {
        offset.set(distance * Math.sin(yaw + a), pitch, distance * Math.cos(yaw + a));
        eye.copy(target).add(offset);
        if (gathering && !grove && Math.hypot(eye.x, eye.z) > 30.4) continue;
        const clear = (gathering ? [0, -0.69, 0.69, 1, -1] : [0, -0.55, 0.55]).every((side) => {
          const aim = target.clone();
          if (Math.abs(side) === 1) aim.y += 0.65;
          aim.x += side * Math.cos(yaw + a);
          aim.z -= side * Math.sin(yaw + a);
          ray.far = eye.distanceTo(aim) - (pet ? 0.45 : 0.15);
          if (gathering) ray.set(aim, eye.clone().sub(aim).normalize());
          else ray.set(eye, aim.sub(eye).normalize());
          return !ray
            .intersectObjects(obstacles, true)
            .some(
              (hit) =>
                hit.object.isMesh &&
                hit.object.visible &&
                (hit.object.material.opacity > 0.65 || hit.object.parent?.userData.interact?.kind === 'tree'),
            );
        });
        if (clear) return eye.clone();
      }
    }
    if (grove)
      return target.clone().add(new THREE.Vector3(-4.55 * Math.cos(yaw), 0.63, 4.55 * Math.sin(yaw)));
    return target.clone().add(new THREE.Vector3(pet ? 3 : 4, pet ? 3 : 7, pet ? -1 : -2));
  }

  syncCharacterLockUI() {
    const btn = document.getElementById('btn-char-lock');
    if (!btn) return;
    const on = Boolean(this.characterLock);
    btn.setAttribute('aria-pressed', String(on));
    btn.classList.toggle('active', on);
    btn.title = on
      ? 'Character Lock: ON — Camera stays locked on your character for WASD walking'
      : 'Character Lock: OFF — Click to lock camera on your character for WASD walking';
    const labelEl = btn.querySelector('.char-lock-label');
    if (labelEl) labelEl.textContent = on ? 'Character Lock: ON' : 'Character Lock';
  }

  setCharacterLock(enabled, { flyOverview = false } = {}) {
    this.characterLock = Boolean(enabled);
    try {
      localStorage.setItem('melvor3d_char_lock', this.characterLock ? '1' : '0');
    } catch {}
    this.controls.enablePan = !this.characterLock;
    this.syncCharacterLockUI();
    if (this.characterLock) {
      if (!this.login) this.setFollow(true);
    } else {
      this.setFollow(false);
      if (flyOverview && !this.login) this.flyToPreset('overview');
    }
    return this.characterLock;
  }

  setFollow(enabled) {
    const wantFollow = Boolean(enabled) || (this.characterLock && !this.login && !this.cue?.pet);
    this.following = wantFollow;
    this.controls.minDistance = wantFollow ? 4.5 : 8;
    this.framed = null;
    const button = document.getElementById('btn-camera-reset');
    if (button) {
      button.title = wantFollow ? 'Island overview' : 'Follow character · WASD to walk';
      button.setAttribute('aria-label', button.title);
      button.setAttribute('aria-pressed', String(wantFollow));
    }
    if (wantFollow) {
      this.town.clear();
      this.atGate = false;
      this.camFlight = null;
    }
  }

  walk(dt) {
    const keys = this.keys;
    if (keys.size && document.querySelector('dialog[open],#auth-overlay:not(.hidden),#modal-overlay:not(.hidden)'))
      keys.clear();
    const f = keys.has('KeyW') - keys.has('KeyS'),
      r = keys.has('KeyD') - keys.has('KeyA');
    const hero = this.hero,
      pos = hero.root.position;
    hero.manual = null;
    if ((f || r) && (this.activity || this.combat)) this.onWalk?.();
    if ((!f && !r) || this.combat || this.cue) {
      if (this.roaming || Math.hypot(pos.x - hero.targetPos.x, pos.z - hero.targetPos.z) < 0.14) return;
      if (this.world.districts.length && pos.z >= 26 && hero.targetPos.z < 40) {
        hero.manual = townExit(pos, hero.targetPos, this.motion);
        this.routeTarget = null;
        if (hero.manual) return;
      }
      if (!this.routeTarget?.equals(hero.targetPos)) {
        this.routeTarget = hero.targetPos.clone();
        this.route = fairRoute(
          this.world,
          pos,
          hero.targetPos,
          hero.targetPos.z >= 40 ? siteRoute : workRoute,
        );
      }
      while (this.route.length) {
        const next = this.route[0];
        if (Math.hypot(pos.x - next.x, pos.z - next.z) > 0.06) {
          hero.manual = next;
          break;
        }
        this.route.shift();
      }
      return;
    }
    this.routeTarget = null;
    const angle = this.controls.getAzimuthalAngle();
    const x = Math.cos(angle) * r - Math.sin(angle) * f;
    const z = -Math.sin(angle) * r - Math.cos(angle) * f;
    const next = this.motion
      .set(x, 0, z)
      .normalize()
      .multiplyScalar(6 * Math.min(0.08, dt))
      .add(pos);
    const onGreen = walkGreen(pos, next);
    if (!onGreen && !onFairground(pos, next)) walkTown(pos, next, this.world.districts, this.world.occupied);
    this.world.playground.avoid(pos, next);
    this.world.streams.avoid(pos, next);
    const radius = Math.hypot(next.x, next.z);
    if (radius < 2.08 && radius > 0 && Math.hypot(pos.x, pos.z) >= 2.079) {
      next.x *= 2.08 / radius;
      next.z *= 2.08 / radius;
    }
    for (const { home } of this.world.residents.values()) {
      if (Math.abs(next.x - home.x) < 1.72 && Math.abs(next.z - home.z) < 1.72) {
        if (Math.abs(pos.x - home.x) >= 1.72) next.x = pos.x;
        if (Math.abs(pos.z - home.z) >= 1.72) next.z = pos.z;
      }
    }
    const summit = Math.hypot(next.x, next.z + 25.5);
    const raised = observatoryHeight(next.x, next.z) ?? agilityHeight(next.x, next.z);
    if (onGreen) next.y = .15;
    else if (next.x > 31 && next.z < 14 && next.z > -13) next.y = fairHeight(next.x, next.z);
    else if (raised != null) next.y = raised;
    else if (summit < 7.5) next.y = 1.1 * THREE.MathUtils.smoothstep(7.5 - summit, 0, 2);
    else if (Math.hypot(next.x + 18, next.z + 14) < 11) next.y = 0.275;
    else if (Math.hypot(next.x - 18, next.z + 14) < 11) next.y = 0.355;
    else if (next.z > 29 && next.z < 40 && Math.abs(next.x + 10) < 2) next.y = 0.08;
    else if (next.x < -18 && next.z > 16 && Math.abs(next.x + next.z + 1) < 2) next.y = 0.52;
    else next.y = 0.05;
    hero.manual = next;
    if (!this.activity) {
      this.roaming = true;
      hero.targetPos.copy(next);
      hero.lookTarget.set(next.x + x, next.y, next.z + z);
    }
  }

  visitHome(skill) {
    if (this.characterLock) this.setCharacterLock(false);
    else this.setFollow(false);
    const cottage = this.world.residents.get(skill).home.root;
    this.atGate = false;
    this.camFlight = {
      pos: cottage.localToWorld(new THREE.Vector3(1, 7.8, 7.6)),
      target: cottage.localToWorld(new THREE.Vector3(0, 1.2, 1)),
    };
  }

  flyToPreset(presetKey) {
    if (this.cue?.pet) return;
    if (this.characterLock && !this.login) return;
    if (this.following) {
      if (this.cue || presetKey === this.activity?.type || !CAMERA_PRESETS[presetKey]) return;
      this.setFollow(false);
    }
    if (presetKey === 'township') return this.town.overview();
    this.town.clear();
    const preset = CAMERA_PRESETS[presetKey] || CAMERA_PRESETS.overview;
    this.camFlight = { pos: preset.pos.clone(), target: preset.target.clone() };
    // Include the marshal outside the western gates until the fight begins.
    if (presetKey === 'combat' && !this.combat) {
      this.camFlight.pos.set(13, 10, 30);
      this.camFlight.target.set(14, 1.5, 16);
      this.atGate = true;
    } else this.atGate = false;
  }

  play(id, game, peerId) {
    if (this.combat || this.cue || this.login) return false;
    const park = this.world.playground;
    const ride = Object.hasOwn(rides, id);
    if (!ride && !Object.hasOwn(snowyPlay, id)) return false;
    if (ride) park.reserve(id);
    const view = ride
      ? { stand: park.stand(id), look: park.look(id), shot: park.shot(id) }
      : this.snowDay.start(id, peerId);
    this.preview({ type: 'play', play: id, peerId, ride, ...view }, game);
    return true;
  }

  preview(pose, game) {
    const pet = pose.pet;
    // Combat prayers take effect in the arena.
    if ((this.combat || game.state.combat) && (pose.type === 'prayer' || pet)) {
      if (!pet) {
        this.effects.spawnBurst(
          this.hero.root.position.clone().add(new THREE.Vector3(0, 1.2, 0)),
          0xffda77,
          12,
          1.4,
        );
        game.emit('skill_cue', pose.type);
      }
      return;
    }
    if (pose.offer) pose.deferred = true;
    const cue = {
      ...pose,
      game,
      account: game.state,
      instant: true,
      duration: pose.play
        ? rides[pose.play] || snowyPlay[pose.play] || times[pose.play]
        : pet
          ? 3.6
          : pose.buildingId
            ? 3.35
            : 1.85,
      elapsed: 0,
      original: game.state.activeActivity,
    };
    if (this.cue) {
      if (!pet) this.pendingPoses.push(cue);
      return;
    }
    this.cue = cue;
    if (pet) {
      pet.waiting = true;
      pet.turn = pet.age = 0;
      const target = pet.root.position.clone();
      target.y = 0.93;
      target.z -= 0.68;
      this.cue.restore = {
        pos: this.camera.position.clone(),
        target: this.controls.target.clone(),
        follow: this.following,
      };
      this.setFollow(false);
      this.controls.minDistance = 3.2;
      cue.shot = { target, pos: this.clearView(target, true) };
      this.camFlight = null;
      this.framed = null;
    }
    this.syncState(game, true);
  }

  readyFor(act) {
    if (this.cue || act !== this.activity) return false;
    const h = this.hero;
    return (
      !h.isMoving &&
      (this.combat || !this.keys.size) &&
      Math.hypot(h.root.position.x - h.targetPos.x, h.root.position.z - h.targetPos.z) <= 0.15
    );
  }

  advancePreview(dt) {
    const cue = this.cue;
    if (!cue || this.hero.isMoving) return;
    cue.elapsed = Math.min(cue.duration, cue.elapsed + dt);
    const phase = cue.elapsed / cue.duration;
    if (cue.play) {
      const h = this.hero;
      h.handItemGroup.visible = h.shieldGroup.visible = false;
      if (cue.fair) this.fair.perform(cue, phase);
      else if (cue.ride) this.world.playground.ride(h, cue.play, phase, this.elapsedTime);
      else this.snowDay.perform(cue, phase);
    } else if (cue.pet) this.stroke(cue);
    else {
      if (cue.type === 'farming') this.world.farmGesture(cue, phase, this.effects);
      if (!cue.applied && phase >= (cue.impact ?? 0.57)) {
        cue.applied = true;
        if (cue.offer) {
          if (!cue.offer()) {
            this.flushRewards(cue);
            return;
          }
          cue.game.emit('state_changed');
        }
        if (cue.buildingId) {
          this.syncState(cue.game);
          // Mark the new building without interrupting follow or a manual orbit.
          this.town.locate(cue.lot, false);
        }
        if (cue.building) {
          this.world.syncAgility(cue.obsId);
          this.effects.spawnBurst(this.hero.lookTarget, 0xffcd78, 25, 2.4);
        }
        if (cue.bonfire) this.world.syncBonfire(cue.account.bonfire);
        this.workLife.complete({ skill: cue.type });
        this.growth.fill(cue.type, true);
        cue.game.emit('skill_cue', cue.type);
        this.flushRewards(cue);
      }
    }
    if (phase >= 1) {
      this.endPreview();
      this.cue = this.pendingPoses.shift() || null;
      const resume = cue.game.state.activeActivity;
      this.syncState(cue.game, !!this.cue || !!resume);
    }
  }

  flushRewards(cue) {
    if (cue.account !== cue.game.state) return;
    for (const deliver of cue.rewards || []) deliver();
    cue.rewards = [];
  }

  afterImpact(skill, deliver) {
    const pose = this.pendingPoses.at(-1) || this.cue;
    if (skill && pose?.type === skill && !pose.applied) (pose.rewards ??= []).push(deliver);
    else deliver();
  }

  endPreview() {
    const cue = this.cue;
    this.cue = null;
    if (cue.fair) this.fair.end(cue);
    else if (cue.play) {
      this.world.playground.reserve(null);
      this.snowDay.end(cue);
      this.hero.step.rotation.set(0, 0, 0);
    }
    if (cue.pet) {
      cue.pet.waiting = false;
      this.hero.nameSprite.visible = true;
      this.controls.minDistance = 8;
      if (cue.restore.follow || this.characterLock) this.setFollow(true);
      else this.camFlight = cue.restore;
    }
  }

  stroke(cue) {
    const { pet, elapsed: t } = cue,
      h = this.hero;
    pet.age = t;
    pet.turn = THREE.MathUtils.smoothstep(t, 0, 0.58) * (1 - THREE.MathUtils.smoothstep(t, 3, 3.6));
    h.handItemGroup.visible = h.shieldGroup.visible = h.nameSprite.visible = false;
    const contact = THREE.MathUtils.smoothstep(t, 0.5, 1) * (1 - THREE.MathUtils.smoothstep(t, 2.85, 3.25));
    const crouch = contact * Math.max(0.05, 1.28 - (pet.hip + pet.neck + 0.44) * pet.root.scale.x);
    h.step.position.y = -crouch * 0.65;
    h.leftLeg.rotation.x = h.rightLeg.rotation.x = -crouch * 1.35;
    h.leftKnee.rotation.x = h.rightKnee.rotation.x = crouch * 2.7;
    h.torsoGroup.rotation.set(0.55 * contact, 0, 0);
    h.headGroup.rotation.x = 0.18 * contact;
    const arm = h.rightArmPivot;
    const point = pet.head.localToWorld(new THREE.Vector3(0, pet.neck + 0.32, 0.23 + 0.17 * Math.sin(6 * t)));
    arm.parent.worldToLocal(point).sub(arm.position);
    const reach = THREE.MathUtils.clamp(point.length(), 0.08, 0.61);
    const bend = Math.acos(
      THREE.MathUtils.clamp((reach * reach - 0.3 * 0.3 - 0.31 * 0.31) / (0.6 * 0.31), -1, 1),
    );
    const aim =
      Math.atan2(point.z, -point.y) - Math.atan2(0.31 * Math.sin(bend), 0.3 + 0.31 * Math.cos(bend));
    arm.rotation.set(-aim * contact, 0, 0);
    h.rightElbow.rotation.x = -bend * contact;
    if (t >= 1.15 && !cue.rewarded) {
      cue.rewarded = true;
      this.onStroke?.(pet.kind);
      const heart = pet.head.getWorldPosition(point);
      heart.y += pet.root.scale.x * (pet.neck + 0.63);
      this.effects.spawnText(heart, '♥', '#ff98a1', 1.4, 0);
      this.effects.spawnBurst(pet.head.getWorldPosition(point), 0xffca80, 12, 1.4);
    }
  }

  syncState(game, followAction = false) {
    const s = game.state;
    if (
      this.cue &&
      (s !== this.cue.account ||
        (this.cue.original !== s.activeActivity && (this.cue.pet || this.cue.play || s.combat)))
    ) {
      for (const cue of [this.cue, ...this.pendingPoses]) {
        if (s.combat && cue.account === s && !cue.applied && cue.offer) cue.offer();
        this.flushRewards(cue);
      }
      this.pendingPoses.length = 0;
      this.endPreview();
    }
    const act = this.cue || s.activeActivity;
    const tree = act?.trees?.[0]?.id;
    const changed = act !== this.activity || tree !== this.tree;
    this.tree = tree;
    if (changed && act?.type !== this.activity?.type) this.workLife.change(act);
    if (changed && !act?.pet) {
      this.framed = null;
      this.handwork.finish = null;
      if (followAction && act) this.setFollow(true);
      if (!act && this.activity && !this.activity.pet && this.account === s) {
        // Let the player stay at the last station when a job ends.
        this.roaming = true;
        if (this.following && !this.hero.isMoving) this.framed = 'idle';
      }
    }
    if (this.characterLock && !this.login && !this.following && !this.cue?.pet) {
      this.setFollow(true);
    }
    if (this.account !== s) {
      this.roaming = false;
      this.world.syncAgility(s.agilityCourse.find(Boolean) ?? null);
      this.account = s;
    }
    this.activity = act;
    this.growth.sync(game);
    this.world.trades.sync(act);
    this.world.observatory.setLevel(game.getSkillLevel('astrology'));
    if (act) this.roaming = false;
    this.activitySpell = s.activeSpell;
    this.combat = act?.type === 'combat' ? s.combat : null;
    this.combatStats = this.combat ? game.getCombatStats() : null;
    if (this.atGate && this.combat) this.flyToPreset('combat');

    this.hero.syncAppearance(
      s.equipment,
      act?.building ? { type: 'township' } : act,
      {
        axe: game.getToolColor('axe'),
        pickaxe: game.getToolColor('pickaxe'),
        workTier: professions[act?.type] ? workTier(game.getSkillLevel(act.type)) : 0,
      },
      s.combatStyle,
    );

    if (act?.type === 'agility' && !act.building) this.world.syncAgility(act.obsId);
    this.world.syncMiningRocks(s.miningRocks);
    const poses = this.cue ? [this.cue, ...this.pendingPoses] : [];
    this.world.syncFarmingPlots(s.farmingPlots, poses);
    const previousBlocks = this.world.districts.length;
    const builds = poses.filter((p) => p.buildingId && !p.applied);
    if (builds.length) {
      const buildings = { ...s.township.buildings };
      for (const p of builds) buildings[p.buildingId]--;
      this.world.syncTownshipBuildings(
        { buildings, order: s.township.order },
        !!act?.buildingId && !act.applied,
      );
    } else this.world.syncTownshipBuildings(s.township);
    // A reset or imported save can remove the ground under the previous player.
    if (previousBlocks > this.world.districts.length) {
      this.town.clear();
      if (this.hero.root.position.z > 29) {
        this.roaming = false;
        this.hero.root.position.copy(ZONE_SPOTS.township);
      }
      if (this.controls.target.z > 29 && !this.following) this.town.overview();
    }
    this.controls.maxDistance = this.world.districts.length ? 1800 : 80;
    if (this.town.selected >= this.world.occupied.length) this.town.clear();
    if (!poses.some((p) => p.bonfire && !p.applied)) this.world.syncBonfire(s.bonfire);

    const site = this.site.sync(act);
    if (!act) {
      if (this.roaming) this.hero.setTarget(this.hero.root.position, this.hero.lookTarget, 'idle');
      else this.hero.setTarget(ZONE_SPOTS.overview, new THREE.Vector3(0, 0, 14), 'idle');
      this.enemy.setEnemy(null);
      this.world.setSelectionTarget(null);
      return;
    }

    if (act.play) {
      this.hero.setTarget(act.stand, act.look, 'play');
      this.world.setSelectionTarget(null);
      this.enemy.setEnemy(null);
    } else if (act.pet) {
      const pos = act.pet.root.position;
      const stand = pos.clone().add(new THREE.Vector3(-0.46, 0, -(0.65 * act.pet.root.scale.x + 0.88)));
      stand.y = 0;
      this.hero.setTarget(stand, stand.clone().add(new THREE.Vector3(0, 0, 1)), 'pet');
      this.enemy.setEnemy(null);
      this.world.setSelectionTarget(null);
    } else if (act.buildingId) {
      if (site) this.hero.setTarget(site.stand, site.focus, 'township');
      this.world.setSelectionTarget(null);
      this.enemy.setEnemy(null);
    } else if (act.type === 'farming' && this.world.farmingPlotMeshes[act.plotIdx]) {
      const { stand, focus } = this.world.farmingPlotMeshes[act.plotIdx];
      this.hero.setTarget(stand, focus, 'farming');
      this.world.setSelectionTarget(focus);
      this.enemy.setEnemy(null);
    } else if (act.type === 'woodcutting') {
      const firstId = act.trees[0]?.id;
      const treeEntry = this.world.treeMeshes.get(firstId);
      if (treeEntry) {
        const tp = treeEntry.basePos;
        const stand = tp
          .clone()
          .lerp(ZONE_SPOTS.woodcutting, Math.min(1, 1.27 / tp.distanceTo(ZONE_SPOTS.woodcutting)));
        stand.y = 0.275;
        this.hero.setTarget(stand, tp, 'woodcutting');
        this.world.setSelectionTarget(tp);
      }
      this.enemy.setEnemy(null);
    } else if (act.type === 'mining') {
      const oreEntry = this.world.oreMeshes.get(act.oreId);
      if (oreEntry) {
        const op = oreEntry.group.position;
        const stand = op
          .clone()
          .lerp(ZONE_SPOTS.mining, Math.min(1, 1.81 / op.distanceTo(ZONE_SPOTS.mining)));
        stand.y = 0.355;
        this.hero.setTarget(stand, op, 'mining');
        this.world.setSelectionTarget(op);
      }
      this.enemy.setEnemy(null);
    } else if (act.type === 'fishing') {
      this.hero.setTarget(ZONE_SPOTS.fishing, new THREE.Vector3(-25.5, -1.2, 22.8), 'fishing');
      this.world.setSelectionTarget(ZONE_SPOTS.fishing);
      this.enemy.setEnemy(null);
    } else if (act.type === 'combat' && s.combat) {
      this.hero.setTarget(HERO_COMBAT_POS, ENEMY_SPAWN_POS, 'combat');
      this.enemy.setEnemy(s.combat.monsterId);
      this.enemy.setRespawning(s.combat.respawning);
      this.world.setSelectionTarget(null);
    } else {
      const thief = act.type === 'thieving' && this.world.rituals;
      const spot = thief ? thief.stand(act) : ZONE_SPOTS[act.type] || ZONE_SPOTS.overview;
      const look = thief
        ? thief.focus(act)
        : (this.world.stations.get(act.type) ?? spot.clone().add(new THREE.Vector3(0, 0, -2.5)));
      this.hero.setTarget(spot, look, act.type);
      this.world.setSelectionTarget(spot);
      this.enemy.setEnemy(null);
    }
  }

  onActionComplete(payload) {
    this.workLife.complete(payload);
    this.growth.fill(payload.skill);
    if (!this.cue) this.handwork.complete(payload);
    if (payload.skill === 'astrology') this.world.observatory.reward(payload);
    if (payload.skill === 'thieving') this.world.rituals.theft(true);
    if (payload.skill === 'woodcutting') {
      const entry = this.world.treeMeshes.get(payload.targetId);
      const pos = entry ? entry.basePos : this.hero.root.position;
      this.effects.spawnBurst(pos, 0x8b5a2b, 8, 3.2);
      this.effects.spawnText(pos, `+${payload.qty} Log +${payload.xp} XP`, '#86efac');
    } else if (payload.skill === 'mining') {
      const entry = this.world.oreMeshes.get(payload.targetId);
      const pos = entry ? entry.group.position : this.hero.root.position;
      this.effects.spawnBurst(pos, 0xfbbf24, 9, 3.8);
      this.effects.spawnText(pos, `+${payload.qty} Ore +${payload.xp} XP`, '#fde047');
    } else if (payload.skill === 'thieving' || payload.skill === 'agility') {
      const pos = this.hero.root.position;
      this.effects.spawnBurst(pos, 0xfbbf24, 7, 3.2);
      this.effects.spawnText(pos, `+${payload.qty} GP +${payload.xp} XP`, '#fde047');
    } else {
      const pos = this.hero.root.position;
      this.effects.spawnBurst(pos, 0x38bdf8, 8, 3.0);
      this.effects.spawnText(pos, `+${payload.xp} XP`, '#a5f3fc');
    }
  }

  onCombatHit({ attacker, damage, combatType, critical }) {
    const player = attacker === 'player';
    const mode = player ? combatType : this.enemy.monster?.attackStyle || 'melee';
    const target = player ? ENEMY_SPAWN_POS : HERO_COMBAT_POS;
    const height = player ? this.enemy.height || 2 : 2;
    if (player) {
      this.hero.triggerSwing();
      if (damage) this.enemy.triggerHit();
    } else {
      this.enemy.triggerLunge();
      if (damage) this.hero.triggerHitRecoil();
    }
    const fx = player ? this.combatFx.hero : this.combatFx.enemy;
    if (critical) {
      this.combatFx.critical();
      if (this.camera && this.following && !this.reducedMotion && !this.spectate?.peerId)
        this.impactPulse = .24;
    }
    fx.strike(mode, !damage, target.x, Math.min(2.6, Math.max(0.68, height * 0.51)));
    const label = damage ? (critical ? 'Max! −' : '−') + damage : player ? 'Miss' : 'Blocked';
    const color = damage ? (player ? '#fff3b6' : '#ff9077') : '#a9ebff';
    const at = target.clone();
    at.x += player ? 0.55 : -0.55;
    at.y = Math.max(1.38, height - 0.61);
    this.effects.spawnText(at, label, color, damage ? 1.35 : 1.05);
  }

  onEnemyDefeated(payload) {
    this.combatFx.victory(payload.gpEarned);
    this.enemy.setRespawning(true);
    this.effects.spawnBurst(ENEMY_SPAWN_POS, 0xfbbf24, 14, 4.5);
    this.effects.spawnText(ENEMY_SPAWN_POS, `+${payload.gpEarned} GP`, '#fde047', 1.15);
  }

  onLevelUp(event) {
    this.festival.enqueue(event);
  }

  syncLocalNameplate(info) {
    this.hero.updateNameplate({ ...info, isLocal: true });
  }

  syncRemotePeer(peer) {
    if (!peer || !peer.id) return;
    let entry = this.remotePlayers.get(peer.id);
    if (!entry) {
      const char = new CharacterBuilder(this.scene, true);
      char.root.position.set(peer.x ?? 0, peer.y ?? 0, peer.z ?? 8.5);
      entry = { char, appearKey: '', data: peer, events: [], lastSeq: 0 };
      entry.skills = new PeerSkills(this, entry);
      this.remotePlayers.set(peer.id, entry);
    }
    entry.data = peer;
    entry.received = this.elapsedTime;
    entry.char.liveCombat = Number.isFinite(peer.clock);
    // Snapshots repeat recent events to recover dropped packets. Consume each once.
    if (Array.isArray(peer.events)) {
      for (const event of peer.events) {
        if (!Number.isSafeInteger(event?.seq) || event.seq <= entry.lastSeq) continue;
        entry.lastSeq = event.seq;
        if (event.age >= 0 && event.age < 2 && entry.events.length < 64) entry.events.push(event);
      }
    }

    // Slight separation if standing on exact same coordinates as local hero
    let tx = Number(peer.x ?? 0);
    const ty = Number(peer.y ?? 0);
    let tz = Number(peer.z ?? 8.5);
    const hPos = this.hero.root.position;
    const fighting = peer.mode === 'combat' && !peer.moving;
    if (fighting) {
      // Keep simultaneous fights in stable parallel lanes, reserving center for local combat.
      if (!entry.lane) {
        const taken = new Set(Array.from(this.remotePlayers.values(), e => e.lane));
        let lane = 1;
        while (taken.has(lane)) lane = lane > 0 ? -lane : 1 - lane;
        entry.lane = lane;
      }
      tz += 2.4 * entry.lane;
    } else {
      entry.lane = 0;
      if (!peer.play && Math.hypot(tx - hPos.x, tz - hPos.z) < 0.9) {
        tx += 1.15;
        tz += 0.35;
      }
    }
    const yaw = Number(peer.yaw ?? 0);
    const look = new THREE.Vector3(tx + Math.sin(yaw) * 3, ty, tz + Math.cos(yaw) * 3);
    if (!fighting && Array.isArray(peer.look) && peer.look.length === 3 && peer.look.every(Number.isFinite))
      look.fromArray(peer.look);
    const pos = new THREE.Vector3(tx, ty, tz);
    if (!peer.moving && (fighting || entry.char.root.position.distanceTo(pos) > 3))
      entry.char.root.position.copy(pos);
    entry.char.setTarget(pos, look, peer.heroMode || peer.mode || 'idle');

    const eq = peer.equipment || {};
    const toolCols = peer.toolColors || { axe: '#cd7f32', pickaxe: '#cd7f32' };
    const appearKey = JSON.stringify([eq, entry.char.mode, peer.act?.plant, peer.combatStyle, toolCols]);
    if (appearKey !== entry.appearKey) {
      entry.appearKey = appearKey;
      entry.char.syncAppearance(
        eq,
        entry.char.mode !== 'idle' ? { ...peer.act, type: entry.char.mode } : null,
        toolCols,
        peer.combatStyle || 'attack',
      );
    }

    entry.name = peer.name;
    entry.char.updateNameplate({
      name: peer.name || 'Friend',
      hp: peer.hp ?? 100,
      maxHp: peer.maxHp ?? 100,
      combatLvl: peer.combatLvl ?? 3,
      activity: peer.activity || 'Idle',
      isLocal: false,
      isAdmin: Boolean(peer.isAdmin),
    });
  }

  removeRemotePeer(peerId) {
    const entry = this.remotePlayers.get(peerId);
    if (!entry) return;
    this.messages.get(entry.char)?.dispose();
    this.messages.delete(entry.char);
    clearPeerCombat(entry);
    entry.skills.dispose();
    entry.char.dispose();
    this.remotePlayers.delete(peerId);
  }

  clearRemotePeers() {
    for (const id of this.remotePlayers.keys()) this.removeRemotePeer(id);
  }

  showPeerChat(peerId, text, isSelf = false) {
    const entry = this.remotePlayers.get(peerId);
    const char = isSelf ? this.hero : entry?.char;
    if (!char || !text?.trim()) return;
    if (!this.messages.has(char)) this.messages.set(char, new SpeechBubble(this.scene));
    const bubble = this.messages.get(char);
    bubble.heightOffset = 3.45;
    bubble.show(
      char.root,
      isSelf ? 'You' : entry.name || 'Friend',
      text,
      Math.min(12, 3 + text.length * 0.055),
    );
  }

  flyToPeer(peerId) {
    if(this.characterLock)this.setCharacterLock(false);
    this.spectate.start(peerId);
  }

  // Frame the destination once, so the approach and the action use the same angle.
  workShot(h, mode) {
    const offset = this.focusOffset.set(0, 1.22, 0);
    if (mode !== 'idle' && mode !== 'combat') {
      offset
        .subVectors(h.lookTarget, h.targetPos)
        .setY(0)
        .setLength(mode === 'fishing' ? 1.97 : mode === 'mining' ? 0.83 : mode === 'thieving' ? 0.9 : 0.45);
      offset.y = mode === 'fishing' ? 0.59 : mode === 'farming' ? 0.88 : 1.15;
    }
    if (mode === 'township' && this.activity?.buildingId)
      offset.subVectors(h.lookTarget, h.targetPos).multiplyScalar(0.71).setY(1.05);
    if (mode === 'combat') offset.subVectors(CAMERA_PRESETS.combat.target, HERO_COMBAT_POS);
    if (mode === 'astrology') offset.set(0, 2.35, -1.55);
    if (mode === 'summoning') offset.set(1.28, 1.25, -0.55);
    if (mode === 'agility') offset.set(0, 1.4, -2.5);
    if (mode === 'fletching') offset.set(0.5, 1.08, -0.06);
    if (mode === 'pet' || mode === 'play') offset.subVectors(this.cue.shot.target, h.targetPos);
    const target = h.targetPos.clone().add(offset);
    let pos;
    if (mode === 'idle')
      pos = target.clone().add(this.view.setFromSphericalCoords(8.6, 0.8, this.controls.getAzimuthalAngle()));
    else if (mode === 'pet' || mode === 'play') pos = this.cue.shot.pos;
    else if (mode === 'fletching') pos = target.clone().add(new THREE.Vector3(3.9, 2.45, -2.3));
    else if (mode === 'township' && this.activity?.buildingId) pos = this.site.shot(h, target, this.activity);
    else if (mode === 'combat') pos = CAMERA_PRESETS.combat.pos;
    else if (mode === 'agility') pos = target.clone().add(new THREE.Vector3(7.9, 3.9, 2.9));
    else if (mode === 'fishing') pos = target.clone().add(new THREE.Vector3(-2.98, 4.06, 7.23));
    else if (mode === 'astrology') pos = target.clone().add(new THREE.Vector3(-4.9, 2.45, 6.9));
    else if (mode === 'farming')
      pos = target
        .clone()
        .add(
          new THREE.Vector3(
            2.35 * Math.sign(h.lookTarget.x - h.targetPos.x),
            2.91,
            h.targetPos.z > 1 ? -4.2 : 4.2,
          ),
        );
    else if (this.world.trades.camera[mode]) pos = target.clone().add(this.world.trades.camera[mode]);
    else pos = this.world.rituals.shot(mode, target) ?? this.clearView(target);
    const orbit = new THREE.Spherical().setFromVector3(this.view.subVectors(pos, target));
    const route = h.targetPos.clone().sub(h.root.position).setY(0);
    const length = route.length();
    route.normalize();
    const from = this.controls.getAzimuthalAngle();
    // Look down the road from one shoulder. Keep that side through the
    // bends, favouring the shortest turn into the destination framing.
    const back = Math.atan2(-route.x, -route.z);
    const arc = (a) => Math.atan2(Math.sin(a), Math.cos(a));
    let heading = orbit.theta,
      cost = Infinity;
    if (length > 4)
      for (const side of [-1, 1]) {
        const angle = back + side * 0.92;
        const score = Math.abs(arc(angle - from)) + 1.28 * Math.abs(arc(orbit.theta - angle));
        if (score < cost) {
          cost = score;
          heading = angle;
        }
      }
    return {
      mode,
      route,
      length,
      heading,
      age: 0,
      stand: h.targetPos.clone(),
      look: h.lookTarget.clone(),
      orbit,
    };
  }

  glide(target, goal, dt, follow) {
    const { lerp, clamp } = THREE.MathUtils;
    const center = this.controls.target;
    if (this.reducedMotion && (!follow || !this.userOrbit)) {
      center.copy(target);
      this.camera.position.setFromSpherical(goal).add(center);
      return;
    }
    const orbit = this.orbit.setFromVector3(this.view.subVectors(this.camera.position, center));
    if (!follow || !this.userOrbit) {
      const arc = goal.theta - orbit.theta;
      const alpha = 1 - Math.exp(-(follow ? 10.5 : 5.5) * dt);
      const turn = Math.atan2(Math.sin(arc), Math.cos(arc));
      const maxTurn = (follow ? 3.7 : 4.6) * dt;
      orbit.theta += clamp(turn * alpha, -maxTurn, maxTurn);
      orbit.phi = lerp(orbit.phi, goal.phi, alpha);
      orbit.radius = lerp(orbit.radius, goal.radius, alpha);
    }
    // Travel begins with a broader pan from the skill preview. Tighten the
    // tracking only once the character is in frame, avoiding a first-frame snap.
    const rate = follow ? 7 + 10 * THREE.MathUtils.smoothstep(this.shot.age, 0, 0.45) : 5.5;
    center.lerp(target, 1 - Math.exp(-rate * dt));
    this.camera.position.setFromSpherical(orbit).add(center);
  }

  // Rise briefly over roofs and trees that lie between the lens and the
  // runner. Check the short sightline using footprints, without per-frame raycasts.
  travelCover(p, theta) {
    const sx = Math.sin(theta),
      sz = Math.cos(theta);
    let lift = 0;
    function cover(x, z, r) {
      const dx = x - p.x,
        dz = z - p.z;
      const along = dx * sx + dz * sz;
      if (along < 0 || along > 6) return;
      const across = Math.abs(dx * sz - dz * sx);
      if (across > r + 0.7) return;
      lift = Math.max(
        lift,
        (1 - THREE.MathUtils.smoothstep(across, r - 0.18, r + 0.7)) *
          (1 - THREE.MathUtils.smoothstep(along, 2.4, 5.6)),
      );
    }
    for (const { home } of this.world.residents.values()) cover(home.x, home.z, 1.78);
    for (const { basePos } of this.world.treeMeshes.values()) cover(basePos.x, basePos.z, 1.38);
    for (const [x, z, k] of meadowTrees) cover(x, z, 2.15 * k);
    cover(0, 0, 1.97);
    for (const x of [2.7, 6.5, 10.3]) cover(x, 3.13, 0.46);
    cover(-10, 17.7, 1.95);
    cover(-16, 4, 1.69);
    cover(-2.4, 12.05, 1.87);
    cover(5.2, 4.5, 1.44);
    if (p.z >= 18)
      for (const [x, z, k] of this.world.occupied) {
        if (Math.abs(p.z - z) < 6 && Math.abs(p.x - x) < 6) cover(x, z, k);
      }
    return lift;
  }

  trackWork(dt) {
    const h = this.hero;
    const mode = h.mode;
    const shot = this.shot;
    if (this.cue?.fair && this.cue.started && shot?.mode === 'play') {
      const target = this.cue.shot.target;
      if (this.cue.play === 'sled') target.copy(h.root.position).add(this.view.set(-0.65, 1, 0));
      this.glide(target, shot.orbit, dt, true);
      return;
    }
    if (
      !this.framed ||
      shot?.mode !== mode ||
      (mode !== 'idle' && (!shot.stand.equals(h.targetPos) || !shot.look.equals(h.lookTarget)))
    ) {
      this.userOrbit = false;
      this.shot = this.workShot(h, mode);
    }
    const p = h.root.position;
    const distance = Math.hypot(p.x - h.targetPos.x, p.z - h.targetPos.z);
    this.framed = h.isMoving || distance > 0.15 ? 'travel' : mode;
    const { route, length, heading, orbit } = this.shot;
    this.shot.age += dt;
    const manual = this.keys.size && !this.cue && !this.combat;
    const moving = manual || distance > 0.15;
    const progress = manual ? 0 : 1 - THREE.MathUtils.smoothstep(distance, 0.34, 10.8);
    const turn = orbit.theta - heading;
    const theta =
      manual || (this.characterLock && mode === 'idle')
        ? this.controls.getAzimuthalAngle()
        : heading + Math.atan2(Math.sin(turn), Math.cos(turn)) * progress;
    if (this.characterLock && mode === 'idle') this.shot.orbit.theta = theta;
    const preview = moving
      ? (1 - THREE.MathUtils.smoothstep(this.shot.age, 0, 0.54)) * Math.min(6, length * 0.32)
      : 0;
    const cover = moving ? this.travelCover(p, this.controls.getAzimuthalAngle()) : 0;
    const lift = cover * (manual ? 1 : THREE.MathUtils.smoothstep(distance, 0.62, 4.7));
    const pitch = THREE.MathUtils.lerp(0.91, orbit.phi, progress);
    this.travel.set(
      THREE.MathUtils.lerp(9.35 + preview, orbit.radius, progress),
      THREE.MathUtils.lerp(pitch, 0.5, lift),
      theta,
    );
    const target = this.focus.set(0, 1.13, 0).lerp(this.focusOffset, progress).add(p);
    if (!manual) target.addScaledVector(route, 1.52 * (1 - progress));
    if (mode === 'astrology') target.y += 0.38 * (this.world.observatory.rise || 0);
    direct(this, dt, progress, moving);
    this.glide(target, this.travel, dt, true);
  }

  // A steep view cannot see through overlapping tree crowns in the grove.
  // Fade only the foreground tree and restore it as the sightline clears.
  clearCanopy(dt) {
    const watched = this.spectate?.character;
    const p = this.spectate?.matchTarget || (watched || this.hero).root.position;
    const lens = this.camera.position;
    const dx = lens.x - p.x,
      dz = lens.z - p.z;
    const span = Math.max(0.01, Math.hypot(dx, dz));
    const selected = this.world.treeMeshes.get(this.tree);
    const { smoothstep, damp } = THREE.MathUtils;
    const alongTree = -(p.x * dx + p.z * dz) / span;
    const acrossTree = Math.abs(p.x * dz - p.z * dx) / span;
    const heightTree = 1.1 + ((lens.y - p.y - 1.1) * alongTree) / span;
    const cover =
      (watched || this.following) && !this.login && alongTree > 0 && alongTree < span + 1.7
        ? (1 - smoothstep(acrossTree, 1.22, 2.32)) * (1 - smoothstep(heightTree, 5.25, 7.42))
        : 0;
    this.treeLights.clearView(cover, dt);
    for (const entry of this.world.forest) {
      const material = entry.group.children[0].material;
      let opacity = 1;
      if (watched || (this.following && (entry !== selected || this.hero.isMoving))) {
        const x = entry.basePos.x - p.x,
          z = entry.basePos.z - p.z;
        const along = (x * dx + z * dz) / span;
        const across = Math.abs(x * dz - z * dx) / span;
        if (along > 0 && along < span + 1 && across < 2.3) {
          const height = ((lens.y - p.y - 1.2) * along) / span;
          const obstruction =
            smoothstep(along, 0, 0.74) *
            (1 - smoothstep(across, 1.27, 2.3)) *
            (1 - smoothstep(height, 3.1, 4.5));
          opacity = 1 - 0.976 * obstruction;
        }
      }
      if (opacity === 1 && !material.transparent) continue;
      const a = damp(material.opacity, opacity, opacity < material.opacity ? 32 : 14, dt);
      material.opacity = a > 0.995 ? 1 : a;
      if (material.transparent !== material.opacity < 1) {
        material.transparent = material.opacity < 1;
        material.needsUpdate = true;
      }
    }
  }

  renderLandscape() {
    const hidden = [];
    this.scene.traverseVisible((o) => {
      if (
        o === this.world.selectionRing ||
        (o.isSprite && (!o.material.depthTest || o === this.hero.nameSprite))
      ) {
        hidden.push(o);
        o.visible = false;
      }
    });
    try {
      this.renderer.render(this.scene, this.camera);
    } finally {
      for (const item of hidden) item.visible = true;
    }
  }

  showTitle(visible) {
    if (!!this.login === visible) return;
    this.login = visible;
    this.updateViewOffset();
    this.hero.root.visible = !visible;
    if (visible) {
      this.setFollow(false);
      this.camFlight = null;
      this.updateClimate.force('Snow');
      this.controls.minDistance = 3;
      this.tour?.start();
    } else {
      this.tour?.stop();
      this.hero.root.visible = true;
      this.controls.minDistance = this.characterLock ? 4.5 : 8;
      this.updateClimate.force(null);
      if (this.characterLock) this.setFollow(true);
      else if (!this.following && !this.camFlight) this.flyToPreset('overview');
    }
  }

  updateCamera(dt) {
    if (this.spectate?.peerId && !this.login) return;
    if (this.login) {
      if (this.tour?.shot) {
        this.controls.target.copy(this.tour.shot.target);
        this.camera.position.copy(this.tour.shot.pos);
        this.controls.update();
        return;
      }
      const angle = 0.045 + 0.108 * Math.sin(this.elapsedTime * 0.109);
      const dist = this.canvas.clientWidth < 800 ? 36.5 : 12.94;
      this.controls.target.set(0, 3.58, 0);
      this.camera.position.set(Math.sin(angle) * dist, 4.66, Math.cos(angle) * dist);
      this.controls.update();
      return;
    }
    if (this.lens === 'photo') {
      this.controls.update();
      return;
    }
    if (this.following || this.cue?.pet) this.trackWork(dt);
    else if (this.camFlight) {
      const flight = this.camFlight;
      flight.orbit ??= new THREE.Spherical().setFromVector3(this.view.subVectors(flight.pos, flight.target));
      this.glide(flight.target, flight.orbit, dt, false);
      if (
        this.camera.position.distanceTo(flight.pos) < 0.05 &&
        this.controls.target.distanceTo(flight.target) < 0.05
      ) {
        this.camera.position.copy(flight.pos);
        this.controls.target.copy(flight.target);
        this.camFlight = null;
      }
    }
    this.controls.update();
  }

  update(dt) {
    this.elapsedTime += dt;
    if (this.login) this.tour?.update(dt);

    this.walk(dt);
    this.hero.nameSprite.visible =
      !this.bellsOpen &&
      !this.cue?.pet &&
      (!this.following || !this.activity || (this.combat != null && !this.hero.isMoving));
    // Map culling needs the new view immediately. During travel use the
    // character’s final step and stair height from this same frame instead.
    const tracking = this.following || this.cue?.pet;
    if (!tracking) this.updateCamera(dt);
    this.environment = this.updateClimate(
      this.elapsedTime,
      this.camera,
      this.login ? (this.tour?.seconds ?? 562) : undefined,
    );
    this.treeLights.update(this.elapsedTime, this.environment, this.camera);
    this.world.update(this.elapsedTime, dt, this.environment, this.camera, this.hero.root.position);
    if (this.login) this.tour?.afterWorld?.();
    this.world.playground.update(this.elapsedTime, dt, this.environment);
    this.snowDay.update(this.elapsedTime, dt, this.environment);
    this.town.update(this.elapsedTime);
    this.fair?.update();
    this.growth.update(this.environment?.night);
    const active = this.combat && !this.combat.respawning ? this.enemy.monster : null;
    this.hero.windup = active
      ? Math.max(0, 1 - (this.combatStats.attackSpeed - this.combat.playerTimer) / 0.36)
      : 0;
    const action = this.activity?.trees?.[0] ?? this.activity;
    const lastPhase = this.hero.skillPhase;
    this.hero.skillImpact = this.activity?.impact;
    this.hero.skillPhase = this.cue
      ? Math.min(0.999, (this.cue.elapsed + dt) / this.cue.duration)
      : action?.duration > 0
        ? (this.hero.mode === 'woodcutting'
          ? ((action.elapsed / action.duration) * Math.max(1, Math.round(action.duration / 2.2))) % 1
          : (action.elapsed / action.duration) % 1)
        : (this.elapsedTime / 2) % 1;
    const depleted =
      this.hero.mode === 'mining' &&
      !this.handwork.finish &&
      !this.world.oreMeshes.get(this.activity?.oreId)?.rockBody.visible;
    const mode = this.hero.mode;
    if (depleted) this.hero.mode = 'idle';
    this.hero.step.rotation.set(0, 0, 0);
    this.hero.update(this.elapsedTime, dt);
    if (!this.hero.isMoving) {
      if (mode === 'agility') this.world.runAgility(this.hero, this.hero.skillPhase, this.activity);
      if (!depleted && (mode === 'woodcutting' || mode === 'mining')) {
        if (impacts[mode].some((at) => lastPhase < at && this.hero.skillPhase >= at)) {
          if (mode === 'woodcutting') this.world.triggerTreeWobble(this.tree);
          else this.world.triggerOreWobble(this.activity.oreId);
        }
      }
    }
    this.handwork.update(this.activity, this.elapsedTime, dt);
    this.world.trades.update(this.hero, this.activity, this.handwork, this.elapsedTime, dt);
    this.world.rituals.update(this.activity, this.hero, this.handwork, this.elapsedTime, dt);
    if (this.activity?.type === 'astrology' || !Array.from(this.remotePlayers.values()).some(
      e => e.data.mode === 'astrology' && !e.data.moving && !e.char.isMoving
    )) this.world.observatory.update(
      this.hero,
      this.activity,
      this.elapsedTime,
      dt,
      this.environment,
      this.handwork,
      this.account,
    );
    this.site.update(this.hero, this.activity, this.handwork, this.elapsedTime, this.effects);
    this.workLife.update(this.hero, dt, this.elapsedTime);
    this.skillFx.update(
      this.hero,
      this.elapsedTime,
      dt,
      this.hero.skillPhase,
      this.hero.isMoving ? 'idle' : this.hero.mode,
    );
    if (depleted) this.hero.mode = mode;
    if (tracking) this.updateCamera(dt);

    this.advancePreview(dt);
    for (const entry of this.remotePlayers.values()) {
      const h = entry.char;
      entry.frameDebt = (entry.frameDebt || 0) + dt;
      if (this.peerRange && !entry.events.length && h !== this.spectate?.character &&
          h.root.position.distanceToSquared(this.camera.position) > this.peerRange ** 2 &&
          entry.frameDebt < .1) continue;
      const peerDt = entry.frameDebt;
      entry.frameDebt = 0;
      h.step.rotation.set(0, 0, 0);
      const data = entry.data;
      if (!data.play) stow(h);
      const age = Math.min(0.45, this.elapsedTime - entry.received);
      entry.clock = Number.isFinite(data.clock) ? data.clock + age : this.elapsedTime;
      h.skillImpact = data.skillImpact;
      const advance = !data.moving && data.duration > 0 ? age / data.duration : 0;
      const phase = data.phase + advance;
      h.skillPhase = Number.isFinite(phase) ? (data.cue ? Math.min(1, phase) : phase % 1) : undefined;
      updatePeerCombat(this, entry, peerDt);
      h.update(entry.clock, peerDt);
      entry.skills.update(peerDt);
      entry.events.length = 0;
      const play = entry.data.play;
      if (play && Object.hasOwn(times, play.id) && Number.isFinite(play.p)) {
        playSport(
          h,
          play.id,
          THREE.MathUtils.clamp(play.p, 0, 1),
          Number.isFinite(play.jump) ? play.jump : 0,
          play.season ?? 3,
        );
        if (play.id === 'skate' || play.id === 'sled') h.targetPos.copy(h.root.position);
      } else if (play && !h.isMoving && Number.isFinite(play.p)) {
        const phase = THREE.MathUtils.clamp(play.p, 0, 1);
        if (Object.hasOwn(rides, play.id)) this.world.playground.ride(h, play.id, phase);
        else this.snowDay.remote(h, play.id, phase);
      }
    }
    this.enemy.update(this.elapsedTime, dt, active ? active.attackSpeed - this.combat.enemyTimer : Infinity);
    this.social?.update(dt);
    this.worldGames.update(dt);
    this.spectate?.update(dt);
    this.clearCanopy(dt);
    this.combatFx.update(dt, this.elapsedTime, this.enemy, this.combat, this.combatStats);
    this.effects.update(dt);
    if (this.login || this.messages.size || this.cue?.pet) {
      if (this.chat?.speaker) this.chat.stop();
    } else this.chat?.update(dt);
    const occupied = [];
    for (const [char, bubble] of this.messages) {
      bubble.update(dt, this.camera, this.chatBounds, occupied);
      if (!bubble.root) {
        bubble.dispose();
        this.messages.delete(char);
      }
    }
    this.updateFootShadows();
    this.festival.update(dt);
    const zoom = this.camera.zoom;
    if (this.impactPulse > 0) {
      this.impactPulse = Math.max(0, this.impactPulse - dt);
      if (!this.reducedMotion && this.combat && !this.lens && !this.spectate?.peerId) {
        this.camera.zoom *= 1 + .028 * Math.sin(Math.PI * this.impactPulse / .24);
        this.camera.updateProjectionMatrix();
      }
    }
    if (this.lens) this.renderLandscape();
    else {
      if (this.spectate?.matchTarget) this.worldGames.renderMatch(this.spectate.matchTarget);
      else this.renderer.render(this.scene, this.camera);
      this.festival.render(this.renderer, this.chatBounds);
    }
    if (zoom !== this.camera.zoom) {
      this.camera.zoom = zoom;
      this.camera.updateProjectionMatrix();
    }
    if (!this.rendered) {
      document.body.classList.remove('booting');
      this.rendered = true;
    }
  }
}
