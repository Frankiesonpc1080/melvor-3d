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

    this.camera = new THREE.PerspectiveCamera(46, w / h, 0.5, 300);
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
      this.camFlight = null;
    });

    this.world = new WorldBuilder(this.scene);
    this.updateClimate = climate(this.scene,this.world,this.renderer);
    this.hero = new CharacterBuilder(this.scene, false);
    this.enemy = new EnemyBuilder(this.scene);
    this.effects = new EffectsManager(this.scene);
    this.skillFx = new SkillEffects(this.scene);
    this.combatFx = new CombatEffects(this.scene);
    this.remotePlayers = new Map();

    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this.pointerDownPos = { x: 0, y: 0 };
    this.elapsedTime = 0;

    this.updateViewOffset();
    this.bindEvents();
  }

  // Center the 3D focal point in the visible gap between left sidebar & right panel!
  updateViewOffset() {
    const w = this.canvas.clientWidth || window.innerWidth;
    const h = this.canvas.clientHeight || window.innerHeight;
    this.chatBounds = { left: 0, right: w };
    if (w < 640) {
      this.camera.clearViewOffset();
      return;
    }
    const sidebarEl = document.getElementById('sidebar');
    const panelEl = document.getElementById('action-panel');
    const leftW = w <= 920 ? 0 : sidebarEl ? sidebarEl.getBoundingClientRect().width + 14 : 240;
    const collapsed = document.body.classList.contains('panel-collapsed');
    const rightW = !collapsed && panelEl ? panelEl.getBoundingClientRect().width + 14 : 0;
    if (w - leftW - rightW > 180) this.chatBounds = {left:leftW, right:w-rightW};
    const centerInGap = leftW + (w - leftW - rightW) / 2;
    const offsetX = w / 2 - centerInGap;
    this.camera.setViewOffset(w, h, offsetX, 0, w, h);
  }

  bindEvents() {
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
    const rect = this.canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    this.pointer.x = (mx / rect.width) * 2 - 1;
    this.pointer.y = -(my / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointer, this.camera);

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
      while(parent && parent.visible)parent=parent.parent;
      if (!parent && h.object.userData.interact) return h.object.userData.interact;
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
    this.canvas.style.cursor = 'pointer';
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

  visitHome(skill) {
    const cottage = this.world.residents.get(skill).home.root;
    this.atGate = false;
    this.camFlight = {
      pos: cottage.localToWorld(new THREE.Vector3(1, 7.8, 7.6)),
      target: cottage.localToWorld(new THREE.Vector3(0, 1.2, 1))
    };
  }

  flyToPreset(presetKey) {
    const preset = CAMERA_PRESETS[presetKey] || CAMERA_PRESETS.overview;
    this.camFlight = { pos: preset.pos.clone(), target: preset.target.clone() };
    // Include the marshal outside the western gates until the fight begins.
    if (presetKey === 'combat' && !this.combat) {
      this.camFlight.pos.set(13,10,30);
      this.camFlight.target.set(14,1.5,16);
      this.atGate = true;
    } else this.atGate = false;
  }

  syncState(game) {
    const s = game.state;
    const act = s.activeActivity;
    this.activity = act;
    this.activitySpell = s.activeSpell;
    this.combat = act?.type === 'combat' ? s.combat : null;
    this.combatStats = this.combat ? game.getCombatStats() : null;
    if (this.atGate && this.combat) this.flyToPreset('combat');

    this.hero.syncAppearance(
      s.equipment,
      act,
      { axe: game.getToolColor('axe'), pickaxe: game.getToolColor('pickaxe') },
      s.combatStyle
    );

    this.world.syncMiningRocks(s.miningRocks);
    this.world.syncFarmingPlots(s.farmingPlots);
    this.world.syncTownshipBuildings(s.township);
    this.world.syncBonfire(s.bonfire);

    if (!act) {
      this.hero.setTarget(ZONE_SPOTS.overview, new THREE.Vector3(0, 0, 14), 'idle');
      this.enemy.setEnemy(null);
      this.world.setSelectionTarget(null);
      return;
    }

    if (act.type === 'woodcutting') {
      const firstId = act.trees[0]?.id;
      const treeEntry = this.world.treeMeshes.get(firstId);
      if (treeEntry) {
        const tp = treeEntry.basePos;
        const stand = tp.clone().lerp(ZONE_SPOTS.woodcutting, 0.42);
        stand.y = 0.2;
        this.hero.setTarget(stand, tp, 'woodcutting');
        this.world.setSelectionTarget(tp);
      }
      this.enemy.setEnemy(null);
    } else if (act.type === 'mining') {
      const oreEntry = this.world.oreMeshes.get(act.oreId);
      if (oreEntry) {
        const op = oreEntry.group.position;
        const stand = op.clone().lerp(ZONE_SPOTS.mining, 0.45);
        stand.y = 0.34;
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
      const spot = ZONE_SPOTS[act.type] || ZONE_SPOTS.overview;
      const look = spot.clone().add(new THREE.Vector3(0, 0, -2.5));
      this.hero.setTarget(spot, look, act.type);
      this.world.setSelectionTarget(spot);
      this.enemy.setEnemy(null);
    }
  }

  onActionComplete(payload) {
    if (payload.skill === 'woodcutting') {
      const entry = this.world.treeMeshes.get(payload.targetId);
      const pos = entry ? entry.basePos : this.hero.root.position;
      this.world.triggerTreeWobble(payload.targetId);
      this.effects.spawnBurst(pos, 0x8b5a2b, 8, 3.2);
      this.effects.spawnText(pos, `+${payload.qty} Log +${payload.xp} XP`, '#86efac');
    } else if (payload.skill === 'mining') {
      const entry = this.world.oreMeshes.get(payload.targetId);
      const pos = entry ? entry.group.position : this.hero.root.position;
      this.world.triggerOreWobble(payload.targetId);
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

  onCombatHit({attacker,damage,combatType}) {
    const player = attacker === 'player';
    const mode = player ? combatType : this.enemy.monster?.attackStyle || 'melee';
    const target = player ? ENEMY_SPAWN_POS : HERO_COMBAT_POS;
    const height = player ? this.enemy.height || 2 : 2;
    if(player) {
      this.hero.triggerSwing();
      if(damage) this.enemy.triggerHit();
    } else {
      this.enemy.triggerLunge();
      if(damage) this.hero.triggerHitRecoil();
    }
    const fx = player ? this.combatFx.hero : this.combatFx.enemy;
    fx.strike(mode, !damage, target.x, Math.min(2.6,Math.max(.68,height*.51)));
    const label = damage ? '−'+damage : player ? 'Miss' : 'Blocked';
    const color = damage ? player ? '#fff3b6' : '#ff9077' : '#a9ebff';
    const at = target.clone();
    at.x += player ? .55 : -.55;
    at.y = Math.max(1.38,height-.61);
    this.effects.spawnText(at,label,color,damage?1.35:1.05);
  }

  onEnemyDefeated(payload) {
    this.enemy.setRespawning(true);
    this.effects.spawnBurst(ENEMY_SPAWN_POS, 0xfbbf24, 14, 4.5);
    this.effects.spawnText(ENEMY_SPAWN_POS, `+${payload.gpEarned} GP`, '#fde047', 1.15);
  }

  onLevelUp() {
    this.effects.spawnLevelUp(this.hero.root.position);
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
      entry = { char, appearKey: '', data: peer };
      this.remotePlayers.set(peer.id, entry);
    }
    entry.data = peer;

    // Slight separation if standing on exact same coordinates as local hero
    let tx = Number(peer.x ?? 0);
    const ty = Number(peer.y ?? 0);
    let tz = Number(peer.z ?? 8.5);
    const hPos = this.hero.root.position;
    if (Math.hypot(tx - hPos.x, tz - hPos.z) < 0.9) {
      tx += 1.15;
      tz += 0.35;
    }

    const yaw = Number(peer.yaw ?? 0);
    const look = new THREE.Vector3(tx + Math.sin(yaw) * 3, ty, tz + Math.cos(yaw) * 3);
    entry.char.setTarget(new THREE.Vector3(tx, ty, tz), look, peer.mode || 'idle');

    const eq = peer.equipment || {};
    const toolCols = peer.toolColors || { axe: '#cd7f32', pickaxe: '#cd7f32' };
    const appearKey = JSON.stringify([eq, peer.mode, peer.combatStyle, toolCols]);
    if (appearKey !== entry.appearKey) {
      entry.appearKey = appearKey;
      entry.char.syncAppearance(
        eq,
        peer.mode && peer.mode !== 'idle' ? { type: peer.mode } : null,
        toolCols,
        peer.combatStyle || 'attack'
      );
    }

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
    entry.char.dispose();
    this.remotePlayers.delete(peerId);
  }

  clearRemotePeers() {
    for (const entry of this.remotePlayers.values()) {
      entry.char.dispose();
    }
    this.remotePlayers.clear();
  }

  showPeerChat(peerId, text, isSelf = false) {
    const pos = isSelf
      ? this.hero.root.position
      : (this.remotePlayers.get(peerId)?.char.root.position || null);
    if (!pos) return;
    this.effects.spawnText(
      new THREE.Vector3(pos.x, pos.y + 1.35, pos.z),
      text.slice(0, 36),
      isSelf ? '#fde68a' : '#7dd3fc',
      0.95
    );
  }

  flyToPeer(peerId) {
    const entry = this.remotePlayers.get(peerId);
    if (!entry) return;
    const p = entry.char.root.position;
    this.camFlight = {
      pos: new THREE.Vector3(p.x - 5, p.y + 8, p.z + 11),
      target: new THREE.Vector3(p.x, p.y + 1.2, p.z),
    };
  }

  update(dt) {
    this.elapsedTime += dt;

    if (this.camFlight) {
      const alpha = Math.min(1, dt * 4.5);
      this.camera.position.lerp(this.camFlight.pos, alpha);
      this.controls.target.lerp(this.camFlight.target, alpha);
      if (
        this.camera.position.distanceTo(this.camFlight.pos) < 0.08 &&
        this.controls.target.distanceTo(this.camFlight.target) < 0.08
      ) {
        this.camFlight = null;
      }
    }

    this.controls.update();
    this.environment = this.updateClimate(this.elapsedTime, this.camera);
    this.world.update(this.elapsedTime, dt, this.environment);
    const active = this.combat && !this.combat.respawning ? this.enemy.monster : null;
    this.hero.windup = active ? Math.max(0,1-(this.combatStats.attackSpeed-this.combat.playerTimer)/.36) : 0;
    const action = this.activity?.trees?.[0] ?? this.activity;
    this.hero.skillPhase = action?.duration > 0 ? (action.elapsed / action.duration) % 1 : (this.elapsedTime / 2) % 1;
    this.hero.update(this.elapsedTime, dt);
    this.skillFx.update(this.hero, this.elapsedTime, dt, this.hero.skillPhase, this.hero.isMoving ? 'idle' : this.hero.mode);
    for (const entry of this.remotePlayers.values()) {
      entry.char.update(this.elapsedTime, dt);
    }
    this.enemy.update(this.elapsedTime, dt, active ? active.attackSpeed-this.combat.enemyTimer : Infinity);
    this.combatFx.update(dt,this.elapsedTime,this.enemy,this.combat,this.combatStats);
    this.effects.update(dt);
    this.chat?.update(dt);
    this.renderer.render(this.scene, this.camera);
  }
}
