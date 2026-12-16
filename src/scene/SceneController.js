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
    });

    this.world = new WorldBuilder(this.scene);
    this.world.focus = this.controls.target;
    this.town = new TownView(this);
    this.updateClimate = climate(this.scene,this.world,this.renderer);
    this.hero = new CharacterBuilder(this.scene, false);
    this.handwork = new Handwork(this.hero);
    this.messages = new Map();
    this.keys = new Set();
    this.motion = new THREE.Vector3();
    this.focus = new THREE.Vector3();
    this.enemy = new EnemyBuilder(this.scene);
    this.updateFootShadows = footShadows(this.scene,this.hero,this.enemy,this.world.residents);
    this.effects = new EffectsManager(this.scene);
    this.festival = new LevelFestival(this.scene, this.hero);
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
    const sidebarEl = document.getElementById('sidebar');
    const panelEl = document.getElementById('action-panel');
    const collapsed = document.body.classList.contains('panel-collapsed');
    this.camera.zoom = 1;
    if (w < 640) {
      const sheet = window.matchMedia('(min-height: 530px)').matches && !collapsed;
      const bottom = sheet ? h - panelEl.offsetHeight - 9 : h;
      this.chatBounds.bottom = bottom;
      this.camera.zoom = sheet ? Math.min(.68,Math.max(.43,w/h*1.12)) : Math.min(1,w/h*1.54);
      this.camera.setViewOffset(w,h,0,sheet?(h-bottom-58)/2:0,w,h);
      if(this.town.map)this.town.fit();
      return;
    }
    const leftW = w <= 920 ? 0 : sidebarEl ? sidebarEl.getBoundingClientRect().width + 14 : 240;
    const rightW = !collapsed && panelEl ? panelEl.getBoundingClientRect().width + 14 : 0;
    if (w - leftW - rightW > 180) this.chatBounds = {left:leftW, right:w-rightW};
    const centerInGap = leftW + (w - leftW - rightW) / 2;
    const offsetX = w / 2 - centerInGap;
    this.camera.setViewOffset(w, h, offsetX, 0, w, h);
    if(this.town.map)this.town.fit();
  }

  bindEvents() {
    window.addEventListener('keydown', e => {
      if (!/^Key[WASD]$/.test(e.code) || e.ctrlKey || e.altKey || e.metaKey ||
          e.target.isContentEditable || e.target.closest?.('input,textarea,select') ||
          document.querySelector('#auth-overlay:not(.hidden),#modal-overlay:not(.hidden)')) return;
      e.preventDefault();
      this.keys.add(e.code);
    });
    window.addEventListener('keyup', e => this.keys.delete(e.code));
    window.addEventListener('blur', () => this.keys.clear());
    document.addEventListener('focusin', e => {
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

  // Prefer a three-quarter view of the hands. Check the sight line once
  // per destination rather than raycasting the whole island every frame.
  clearView(target, pet=false) {
    const offset=new THREE.Vector3();
    const eye=new THREE.Vector3();
    const ray=new THREE.Raycaster();
    const hero=this.hero;
    const direction=hero.lookTarget.clone().sub(hero.targetPos);
    const yaw=pet?Math.PI:Math.atan2(direction.x,direction.z);
    const distance=pet?3.75:6.5;
    // Beside a tall bench, look across the hands from the worker's side.
    const side=hero.mode==='cooking'?1.63:-1.63;
    const angles=pet?[-1.28,1.28,-1.66,1.66]:this.world.stations.has(hero.mode)
      ? [side,-side,-1.97,1.97,-1.32,1.32,-2.28,2.28]
      : [-1.14,1.14,-.74,.74,-1.55,1.55];
    // Keep the awning out of the foreground.
    if (!pet && hero.mode==='thieving') angles.unshift(-2.17);
    const obstacles=this.scene.children.filter(o=>o!==hero.root && o.visible && !o.isLight && !o.isSprite && !o.isPoints);
    this.scene.updateMatrixWorld(true);
    for(const pitch of (pet?[1.65,2.7]:[4.9,6.8])){
      for(const a of angles){
        offset.set(distance*Math.sin(yaw+a),pitch,distance*Math.cos(yaw+a));
        eye.copy(target).add(offset);
        const clear = [0,-.55,.55].every(side=>{
          const aim=target.clone();
          aim.x+=side*Math.cos(yaw+a);
          aim.z-=side*Math.sin(yaw+a);
          ray.far=eye.distanceTo(aim)-(pet ? .45 : .15);
          ray.set(eye,aim.sub(eye).normalize());
          return !ray.intersectObjects(obstacles,true).some(hit=>hit.object.isMesh && hit.object.visible && hit.object.material.opacity>.65);
        });
        if(clear)return eye.clone();
      }
    }
    return target.clone().add(new THREE.Vector3(pet?3:4,pet?3:7,pet?-1:-2));
  }

  setFollow(enabled) {
    this.following = enabled;
    this.framed = null;
    const button = document.getElementById('btn-camera-reset');
    button.title = enabled ? 'Island overview' : 'Follow character · WASD to walk';
    button.setAttribute('aria-label', button.title);
    button.setAttribute('aria-pressed', String(enabled));
    if (enabled) {
      this.town.clear();
      this.atGate = false;
      const target = this.hero.root.position.clone();
      target.y += 1.1;
      this.camFlight = {target, pos: target.clone().add(new THREE.Vector3(5.9,4.2,-4.3))};
    }
  }

  walk(dt) {
    const keys = this.keys;
    if (keys.size && document.querySelector('#auth-overlay:not(.hidden),#modal-overlay:not(.hidden)')) keys.clear();
    const f = keys.has('KeyW') - keys.has('KeyS'), r = keys.has('KeyD') - keys.has('KeyA');
    const hero = this.hero, pos = hero.root.position;
    hero.manual = null;
    if ((!f && !r) || this.combat || this.cue) {
      if (this.world.districts.length && !this.roaming && pos.z > 19.55) {
        hero.manual = townExit(pos, hero.targetPos, this.motion);
      }
      return;
    }
    const angle = this.controls.getAzimuthalAngle();
    const x = Math.cos(angle)*r - Math.sin(angle)*f;
    const z = -Math.sin(angle)*r - Math.cos(angle)*f;
    const next = this.motion.set(x,0,z).normalize().multiplyScalar(6*Math.min(.08,dt)).add(pos);
    walkTown(pos,next,this.world.districts,this.world.occupied);
    for (const {home} of this.world.residents.values()) {
      if (Math.abs(next.x-home.x)<1.72 && Math.abs(next.z-home.z)<1.72) {
        if(Math.abs(pos.x-home.x)>=1.72) next.x=pos.x;
        if(Math.abs(pos.z-home.z)>=1.72) next.z=pos.z;
      }
    }
    const summit = Math.hypot(next.x,next.z+25.5);
    if (summit<7.5) next.y=1.1*THREE.MathUtils.smoothstep(7.5-summit,0,2);
    else if(Math.hypot(next.x+18,next.z+14)<11)next.y=.275;
    else if(Math.hypot(next.x-18,next.z+14)<11)next.y=.355;
    else if(next.z>29 && next.z<40 && Math.abs(next.x+10)<2)next.y=.08;
    else if(next.x<-18 && next.z>16 && Math.abs(next.x+next.z+1)<2)next.y=.52;
    else next.y=.05;
    hero.manual = next;
    if(!this.activity){
      this.roaming = true;
      hero.targetPos.copy(next);
      hero.lookTarget.set(next.x+x,next.y,next.z+z);
    }
  }

  visitHome(skill) {
    this.setFollow(false);
    const cottage = this.world.residents.get(skill).home.root;
    this.atGate = false;
    this.camFlight = {
      pos: cottage.localToWorld(new THREE.Vector3(1, 7.8, 7.6)),
      target: cottage.localToWorld(new THREE.Vector3(0, 1.2, 1))
    };
  }

  flyToPreset(presetKey) {
    if (this.following || this.cue?.pet) return;
    if(presetKey==='township')return this.town.overview();
    this.town.clear();
    const preset = CAMERA_PRESETS[presetKey] || CAMERA_PRESETS.overview;
    this.camFlight = { pos: preset.pos.clone(), target: preset.target.clone() };
    // Include the marshal outside the western gates until the fight begins.
    if (presetKey === 'combat' && !this.combat) {
      this.camFlight.pos.set(13,10,30);
      this.camFlight.target.set(14,1.5,16);
      this.atGate = true;
    } else this.atGate = false;
  }

  preview(pose,game) {
    if(this.combat || this.cue?.pet)return;
    const pet=pose.pet;
    this.cue={...pose,game,account:game.state,instant:true,duration:pet?3.6:1.85,elapsed:0,original:game.state.activeActivity};
    if(pet){
      pet.waiting=true;
      pet.turn=pet.age=0;
      const target=pet.root.position.clone();
      target.y=.93;
      target.z-=.68;
      this.cue.restore={pos:this.camera.position.clone(),target:this.controls.target.clone(),follow:this.following};
      this.setFollow(false);
      this.controls.minDistance=3.2;
      this.camFlight={target,pos:this.clearView(target,true)};
    }
    this.syncState(game);
  }

  endPreview(){
    const cue=this.cue;
    this.cue=null;
    if(cue.pet){
      cue.pet.waiting=false;
      this.hero.nameSprite.visible=true;
      this.controls.minDistance=8;
      if(cue.restore.follow)this.setFollow(true);
      else this.camFlight=cue.restore;
    }
  }

  stroke(cue){
    const {pet,elapsed:t}=cue,h=this.hero;
    pet.age=t;
    pet.turn=THREE.MathUtils.smoothstep(t,0,.58)*(1-THREE.MathUtils.smoothstep(t,3,3.6));
    h.handItemGroup.visible=h.shieldGroup.visible=h.nameSprite.visible=false;
    const contact=THREE.MathUtils.smoothstep(t,.5,1)*(1-THREE.MathUtils.smoothstep(t,2.85,3.25));
    const crouch=contact*Math.max(.05,1.28-(pet.hip+pet.neck+.44)*pet.root.scale.x);
    h.step.position.y=-crouch*.65;
    h.leftLeg.rotation.x=h.rightLeg.rotation.x=-crouch*1.35;
    h.leftKnee.rotation.x=h.rightKnee.rotation.x=crouch*2.7;
    h.torsoGroup.rotation.set(.55*contact,0,0);
    h.headGroup.rotation.x=.18*contact;
    const arm=h.rightArmPivot;
    const point=pet.head.localToWorld(new THREE.Vector3(0,pet.neck+.32,.23+.17*Math.sin(6*t)));
    arm.parent.worldToLocal(point).sub(arm.position);
    const reach=THREE.MathUtils.clamp(point.length(),.08,.61);
    const bend=Math.acos(THREE.MathUtils.clamp((reach*reach-.3*.3-.31*.31)/(.6*.31),-1,1));
    const aim=Math.atan2(point.z,-point.y)-Math.atan2(.31*Math.sin(bend),.3+.31*Math.cos(bend));
    arm.rotation.set(-aim*contact,0,0);
    h.rightElbow.rotation.x=-bend*contact;
    if(t>=1.15&&!cue.rewarded){
      cue.rewarded=true;
      this.onStroke?.(pet.kind);
      const heart=pet.head.getWorldPosition(point);
      heart.y+=pet.root.scale.x*(pet.neck+.63);
      this.effects.spawnText(heart,'♥','#ff98a1',1.4,0);
      this.effects.spawnBurst(pet.head.getWorldPosition(point),0xffca80,12,1.4);
    }
  }

  syncState(game) {
    const s = game.state;
    if(this.cue && (this.cue.original!==s.activeActivity || s!==this.cue.account))this.endPreview();
    const act = this.cue || s.activeActivity;
    this.activity = act;
    if (act) this.roaming = false;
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
    const previousBlocks = this.world.districts.length;
    this.world.syncTownshipBuildings(s.township);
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
    if(this.town.selected>=this.world.occupied.length)this.town.clear();
    this.world.syncBonfire(s.bonfire);

    if (!act) {
      if (!this.roaming) this.hero.setTarget(ZONE_SPOTS.overview, new THREE.Vector3(0, 0, 14), 'idle');
      this.enemy.setEnemy(null);
      this.world.setSelectionTarget(null);
      return;
    }

    if (act.pet) {
      const pos=act.pet.root.position;
      const stand=pos.clone().add(new THREE.Vector3(-.46,0,-(.65*act.pet.root.scale.x+.88)));
      stand.y=0;
      this.hero.setTarget(stand,stand.clone().add(new THREE.Vector3(0,0,1)),'pet');
      this.enemy.setEnemy(null);
      this.world.setSelectionTarget(null);
    } else if (act.type === 'woodcutting') {
      const firstId = act.trees[0]?.id;
      const treeEntry = this.world.treeMeshes.get(firstId);
      if (treeEntry) {
        const tp = treeEntry.basePos;
        const stand = tp.clone().lerp(ZONE_SPOTS.woodcutting, Math.min(1, 1.15 / tp.distanceTo(ZONE_SPOTS.woodcutting)));
        stand.y = 0.275;
        this.hero.setTarget(stand, tp, 'woodcutting');
        this.world.setSelectionTarget(tp);
      }
      this.enemy.setEnemy(null);
    } else if (act.type === 'mining') {
      const oreEntry = this.world.oreMeshes.get(act.oreId);
      if (oreEntry) {
        const op = oreEntry.group.position;
        const stand = op.clone().lerp(ZONE_SPOTS.mining, Math.min(1, 1.29 / op.distanceTo(ZONE_SPOTS.mining)));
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
      const spot = ZONE_SPOTS[act.type] || ZONE_SPOTS.overview;
      const look = this.world.stations.get(act.type) ?? spot.clone().add(new THREE.Vector3(0, 0, -2.5));
      this.hero.setTarget(spot, look, act.type);
      this.world.setSelectionTarget(spot);
      this.enemy.setEnemy(null);
    }
  }

  onActionComplete(payload) {
    if(!this.cue)this.handwork.complete(payload);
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
    entry.char.dispose();
    this.remotePlayers.delete(peerId);
  }

  clearRemotePeers() {
    for (const entry of this.remotePlayers.values()) {
      this.messages.get(entry.char)?.dispose();
      this.messages.delete(entry.char);
      entry.char.dispose();
    }
    this.remotePlayers.clear();
  }

  showPeerChat(peerId, text, isSelf = false) {
    const entry = this.remotePlayers.get(peerId);
    const char = isSelf ? this.hero : entry?.char;
    if (!char || !text?.trim()) return;
    if (!this.messages.has(char)) this.messages.set(char,new SpeechBubble(this.scene));
    const bubble = this.messages.get(char);
    bubble.heightOffset = 3.45;
    bubble.show(char.root,isSelf ? 'You' : entry.name || 'Friend',text,Math.min(12,3+text.length*.055));
  }

  flyToPeer(peerId) {
    const entry = this.remotePlayers.get(peerId);
    if (!entry) return;
    this.setFollow(false);
    const p = entry.char.root.position;
    this.camFlight = {
      pos: new THREE.Vector3(p.x - 5, p.y + 8, p.z + 11),
      target: new THREE.Vector3(p.x, p.y + 1.2, p.z),
    };
  }

  update(dt) {
    this.elapsedTime += dt;

    this.walk(dt);
    if (this.following) {
      const h=this.hero;
      if(h.isMoving && !this.keys.size && !this.roaming)this.framed=null;
      else if(this.framed!==h.mode && !this.keys.size){
        this.framed=h.mode;
        const target=h.root.position.clone();
        target.y+=1.22;
        this.camFlight={target,pos:this.clearView(target)};
      }
      const delta = this.focus.copy(this.hero.root.position);
      delta.y += 1.22;
      if (this.camFlight) {
        delta.sub(this.camFlight.target);
        this.camFlight.target.add(delta);
        this.camFlight.pos.add(delta);
      } else {
        delta.sub(this.controls.target).multiplyScalar(1-Math.exp(-14*dt));
        this.camera.position.add(delta);
        this.controls.target.add(delta);
      }
    }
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
    this.world.update(this.elapsedTime, dt, this.environment, this.camera, this.hero.root.position);
    this.town.update(this.elapsedTime);
    const active = this.combat && !this.combat.respawning ? this.enemy.monster : null;
    this.hero.windup = active ? Math.max(0,1-(this.combatStats.attackSpeed-this.combat.playerTimer)/.36) : 0;
    const action = this.activity?.trees?.[0] ?? this.activity;
    this.hero.skillPhase = action?.duration > 0 ? (action.elapsed / action.duration) % 1 : (this.elapsedTime / 2) % 1;
    this.hero.update(this.elapsedTime, dt);
    this.handwork.update(this.activity,this.elapsedTime,dt);
    if(this.cue && !this.hero.isMoving){
      const cue=this.cue;
      cue.elapsed+=dt;
      if(cue.pet)this.stroke(cue);
      if(cue.elapsed>=cue.duration){
        this.endPreview();
        this.syncState(cue.game);
      }
    }
    this.skillFx.update(this.hero, this.elapsedTime, dt, this.hero.skillPhase, this.hero.isMoving ? 'idle' : this.hero.mode);
    for (const entry of this.remotePlayers.values()) {
      entry.char.update(this.elapsedTime, dt);
    }
    this.enemy.update(this.elapsedTime, dt, active ? active.attackSpeed-this.combat.enemyTimer : Infinity);
    this.combatFx.update(dt,this.elapsedTime,this.enemy,this.combat,this.combatStats);
    this.effects.update(dt);
    if(this.messages.size||this.cue?.pet){
      if(this.chat?.speaker)this.chat.stop();
    }else this.chat?.update(dt);
    const occupied = [];
    for (const [char,bubble] of this.messages) {
      bubble.update(dt,this.camera,this.chatBounds,occupied);
      if (!bubble.root) { bubble.dispose(); this.messages.delete(char); }
    }
    this.updateFootShadows();
    this.festival.update(dt);
    this.renderer.render(this.scene, this.camera);
    this.festival.render(this.renderer, this.chatBounds);
  }
}
