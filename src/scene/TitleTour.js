import { Mesh, Vector3, MathUtils, Color } from 'three';
import { SKILLS_META, xpForLevel, FARMING_CROPS } from '../data/gameData.js';
import { GameState } from '../state/gameState.js';
import { ZONE_SPOTS, HERO_COMBAT_POS, ENEMY_SPAWN_POS } from './WorldBuilder.js';

// Same jobs, equipment and rigs as the live world. The title character never
// ticks, saves or joins multiplayer. Only its pose clock advances.
const stops = [
  { type: 'astrology', constId: 'deedree' },
  { type: 'runecrafting', recipeId: 'fire_rune' },
  { type: 'prayer', propId: 'bones', impact: 0.5, instant: true },
  { type: 'mining', oreId: 'crystal' },
  { type: 'summoning', recipeId: 'bear' },
  { type: 'herblore', recipeId: 'bird_nest_potion' },
  { type: 'combat', monsterId: 'blue_dragon' },
  { type: 'fletching', recipeId: 'maple_shortbow' },
  { type: 'crafting', recipeId: 'gold_ruby_ring' },
  { type: 'smithing', recipeId: 'gold_bar' },
  { type: 'cooking', recipeId: 'cook_apple_pie' },
  { type: 'firemaking', logId: 'oak_logs' },
  { type: 'thieving', npcId: 'merchant' },
  { type: 'township', buildingId: 'cottage', lot: 2, impact: 0.78 },
  { type: 'fishing', fishId: 'raw_salmon' },
  { type: 'farming', plotIdx: 0, cropId: 'tomatoes', propId: 'tomatoes', impact: 0.5, instant: true },
  { type: 'agility', obsId: 'rope_swing' },
  { type: 'woodcutting', trees: [{ id: 'oak_tree' }] },
];

// Walk the coast in order. Move the first stop around the ring each visit.
function journey() {
  let visit = Math.floor(Math.random() * stops.length);
  try {
    visit = (Number(localStorage.getItem('isle-tour-visit')) || 0) % stops.length;
    localStorage.setItem('isle-tour-visit', String(visit + 1));
  } catch {
    /* Storage may be disabled. */
  }
  const first = Math.abs(Math.trunc(visit * 7)) % stops.length;
  return [null, ...stops.slice(first), ...stops.slice(0, first)];
}

// Bearings over the rooftops ease the turn before each station comes into view.
const approach = {
  astrology: -0.6,
  runecrafting: -2.2,
  prayer: -1.7,
  mining: -0.3,
  summoning: 0.5,
  herblore: -1.8,
  combat: -0.3,
  fletching: 2.1,
  crafting: 0.5,
  smithing: -2.2,
  cooking: -1.5,
  firemaking: -1.7,
  thieving: -0.1,
  township: -3,
  fishing: -0.4,
  farming: -0.5,
  agility: 1.2,
  woodcutting: -3.1,
};
const turn = (from, to) => Math.atan2(Math.sin(to - from), Math.cos(to - from));
const sun = (job, i) => (job === 'astrology' ? 593 : job ? 213 + (i - 1) * 18 : 562);

const plaza = new Vector3(0, 3.58, 0);
const crossing = 2.05;
const ease = MathUtils.smootherstep;
const lerp = MathUtils.lerp;

function island() {
  const game = new GameState();
  const s = game.state;
  for (const skill of Object.keys(s.skills)) {
    s.skills[skill] = xpForLevel(120);
    s.stationStock[skill] = 5;
  }
  for (const [i, plot] of s.farmingPlots.entries()) {
    const crops = FARMING_CROPS.filter((c) => c.plotType === plot.type);
    plot.cropId = i ? crops[i % crops.length].id : 'tomatoes';
    plot.ready = true;
    plot.elapsed = plot.duration;
  }
  return game;
}

export class TitleTour {
  constructor(sc) {
    this.sc = sc;
    this.label = document.getElementById('tour-name');
    this.button = document.getElementById('tour-pause');
    this.button.addEventListener('click', () => this.pause(!this.paused));
    this.overlay = document.getElementById('auth-overlay');
    this.watch = document.createElement('button');
    this.watch.type = 'button';
    this.watch.id = 'tour-watch';
    this.watch.textContent = 'Watch the village';
    this.watch.setAttribute('aria-pressed', 'false');
    this.label.parentElement.after(this.watch);
    this.watch.addEventListener('click', () => this.watchOnly(!this.watching));
    this.overlay.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.watching) {
        this.watchOnly(false);
        this.watch.focus();
      }
    });
    this.focus = new Vector3();
    this.flyover = new Vector3();
  }
  watchOnly(visible) {
    this.watching = visible;
    this.overlay.classList.toggle('village-view', visible);
    this.watch.setAttribute('aria-pressed', String(visible));
    this.watch.textContent = visible ? 'Back to login' : 'Watch the village';
    this.overlay.scrollTop = 0;
    this.sc.updateViewOffset();
  }
  // Transfer the real resident's head to the full arm rig. Geometry and
  // materials stay shared, leaving the resident's schedule intact.
  cast(type) {
    const { hero: h, world } = this.sc;
    if (this.actor) {
      this.costume.removeFromParent();
      for (const [mat, color] of this.palms) mat.color.copy(color);
      for (const part of this.hidden) part.visible = true;
      this.actor.root.visible = this.wasVisible;
      this.actor = null;
    }
    if (!type) return;
    const skill = type === 'woodcutting' ? 'shop' : type === 'mining' ? 'bank' : type;
    this.actor = world.residents.get(skill);
    this.wasVisible = this.actor.root.visible;
    this.hidden = h.headGroup.children.filter((child) => child.visible);
    for (const part of this.hidden) part.visible = false;
    const { head } = this.actor;
    const complexion = new Color().fromBufferAttribute(head.geometry.attributes.color, 0);
    const neutral = new Color(0xf1ad78);
    const tint = new Color(complexion.r / neutral.r, complexion.g / neutral.g, complexion.b / neutral.b);
    this.palms = new Map();
    for (const wrist of [h.leftWrist, h.rightWrist]) {
      const mat = wrist.children.find((mesh) => mesh.isMesh).material;
      this.palms.set(mat, mat.color.clone());
      mat.color.copy(tint);
    }
    if (type === 'crafting') {
      const mat = world.trades.digits.material;
      this.palms.set(mat, mat.color.clone());
      mat.color.copy(complexion);
    }
    this.costume = new Mesh(head.geometry, head.material);
    this.costume.scale.setScalar(0.904);
    this.costume.name = head.userData.interact.label;
    h.headGroup.add(this.costume);
    this.label.textContent = this.costume.name + ' · ' + this.label.textContent;
  }
  pause(paused) {
    this.paused = paused;
    this.button.setAttribute('aria-pressed', String(paused));
    this.button.title = paused ? 'Resume island tour' : 'Pause island tour';
    this.button.setAttribute('aria-label', this.button.title);
  }
  start() {
    if (this.demo) return;
    this.pause(matchMedia('(prefers-reduced-motion: reduce)').matches);
    const { hero, canvas } = this.sc;
    this.home = hero.root.position.clone();
    this.yaw = hero.root.rotation.y;
    this.opacity = canvas.style.opacity;
    this.demo = island();
    this.shot = { pos: new Vector3(), target: new Vector3() };
    this.time = 0;
    this.route = journey();
    this.arc = stops.indexOf(this.route[1]) % 2 === 0 ? 1 : -1;
    this.first = true;
    this.select(0);
    this.update(0);
  }
  select(index) {
    this.cast(null);
    this.index = index;
    this.age = 0;
    const { sc, demo } = this;
    const { hero: h, world } = sc;
    const s = demo.state;
    const act = structuredClone(this.route[index]);
    const type = act?.type;
    this.sun = sun(type, index);
    s.equipment.weapon = type === 'combat' ? 'dragon_sword' : null;
    s.combat = null;
    s.activeActivity = null;
    if (type === 'combat') {
      demo.startCombat(act.monsterId);
      this.swingAt = 0.65;
      this.lungeAt = 1.55;
    } else s.activeActivity = act;
    this.label.textContent = type ? (SKILLS_META[type]?.name ?? 'Combat') : 'Christmas on the isle';
    this.duration = type ? 7.6 + crossing * 2 : 10;
    sc.syncState(demo);
    sc.workLife.disposeTool();
    world.setSelectionTarget(null);
    h.root.visible = !!act;
    h.root.position.copy(h.targetPos);
    h.root.rotation.y = Math.atan2(h.lookTarget.x - h.targetPos.x, h.lookTarget.z - h.targetPos.z);
    h.isMoving = false;
    h.manual = null;
    h.skillPhase = 0;
    sc.routeTarget = null;
    if (!act) {
      this.focus.copy(plaza);
      return;
    }
    this.cast(type);
    if (type === 'farming') world.syncFarmingPlots(s.farmingPlots, [act]);
    this.orbit = sc.workShot(h, type).orbit;
    // The pickpocket's lane is reversed. Set its angle before the market
    // actor spawns so the first frame already looks past the awning.
    if (type === 'thieving' && h.lookTarget.x < h.targetPos.x) this.orbit.theta += Math.PI;
    this.focus.copy(h.targetPos).add(sc.focusOffset);
    const action = sc.activity.trees?.[0] ?? sc.activity;
    action.duration = (this.duration - crossing) / (act.instant || act.buildingId ? 1 : 2);
    action.elapsed = 0;
  }
  update(dt) {
    const { sc, shot } = this;
    this.age += dt;
    if (!this.paused) {
      this.time += dt;
      if (this.time >= this.duration) {
        this.time -= this.duration;
        this.first = false;
        this.select((this.index + 1) % this.route.length);
      }
    }
    if (this.watching && sc.camera.view?.enabled) sc.camera.clearViewOffset();
    const phone = sc.canvas.clientWidth < 800;
    const narrow = phone && !this.watching;
    const pan = ease(this.time, this.first ? 0 : crossing, this.duration - crossing) - 0.5;
    let yaw, phi, distance, zoom;
    if (sc.activity) {
      yaw = this.orbit.theta + pan * 0.134;
      phi = this.orbit.phi;
      distance = this.orbit.radius - pan * 0.28;
      zoom = narrow ? 0.29 : Math.min(0.89, sc.camera.aspect * (this.watching ? 1.15 : 0.63));
      this.perform();
    } else {
      yaw = this.arc * (0.045 + 0.27 * (pan + 0.5));
      distance = narrow ? 36.5 : 12.94;
      phi = Math.acos((narrow ? 3.72 : 1.33) / distance);
      zoom = this.watching && phone ? 0.61 : 1;
    }

    // Both legs meet at the same raised vantage. The actor changes there
    // while the camera, lens and sun continue smoothly over the rooftops.
    const left = this.duration - this.time;
    const leaving = left <= crossing;
    if (leaving) {
      const nextIndex = (this.index + 1) % this.route.length;
      const next = this.route[nextIndex];
      const point = next ? ZONE_SPOTS[next.type] : plaza;
      this.flyover.lerpVectors(this.focus, point, 0.5).setY(2);
      this.altitude = 12 + Math.min(9, this.focus.distanceTo(point) * 0.34);
      this.bearing = yaw + turn(yaw, next ? approach[next.type] : this.arc * 0.045) / 2;
      const incoming = sun(next?.type, nextIndex);
      this.light = (incoming + this.sun) / 2;
    }
    const progress = leaving
      ? 1 - ease(left, 0, crossing)
      : this.first
        ? 0
        : 1 - ease(this.time, 0, crossing);
    this.seconds = lerp(this.sun, this.light ?? this.sun, progress);
    shot.target.copy(this.focus);
    if (progress > 0) {
      yaw += turn(yaw, this.bearing) * progress;
      phi = lerp(phi, 0.56, progress);
      distance = lerp(distance, this.altitude, progress);
      zoom = lerp(zoom, narrow ? 0.48 : 0.84, progress);
      shot.target.lerp(this.flyover, progress ** 1.38);
    }
    shot.pos.setFromSphericalCoords(distance, phi, yaw).add(shot.target);
    if (sc.camera.zoom !== zoom) {
      sc.camera.zoom = zoom;
      sc.camera.updateProjectionMatrix();
    }
  }
  perform() {
    const { sc } = this;
    const act = sc.activity;
    const action = act.trees?.[0] ?? act;
    const before = action.elapsed / action.duration;
    action.elapsed = this.age % action.duration;
    const phase = action.elapsed / action.duration;
    if (act.type === 'combat') {
      const c = sc.combat;
      if (this.age >= this.swingAt) {
        this.swingAt += 1.9;
        c.enemyHp = c.enemyHp > 180 ? c.enemyHp - 180 : c.enemyMaxHp;
        sc.hero.triggerSwing();
        sc.enemy.triggerHit();
        sc.combatFx.hero.strike('melee', false, ENEMY_SPAWN_POS.x, 1.25);
      } else if (this.age >= this.lungeAt) {
        this.lungeAt += 3.8;
        sc.enemy.triggerLunge();
        sc.hero.triggerHitRecoil();
        sc.combatFx.enemy.strike(sc.enemy.monster.attackStyle, false, HERO_COMBAT_POS.x, 1);
      }
      c.playerTimer = Math.max(0, sc.combatStats.attackSpeed + this.age - this.swingAt);
      c.enemyTimer = Math.max(0, sc.enemy.monster.attackSpeed + this.age - this.lungeAt);
      return;
    }
    if (act.type === 'farming') sc.world.farmGesture(act, phase, sc.effects);
    const built = phase >= act.impact;
    if (act.buildingId && !!act.applied !== built) {
      act.applied = built;
      act.topped = act.applied;
      const { township } = this.demo.state;
      sc.world.syncTownshipBuildings(
        act.applied ? { buildings: { ...township.buildings, [act.buildingId]: 1 } } : township,
      );
    }
    if (before < 0.84 && phase >= 0.84) {
      if (act.type === 'astrology') sc.world.observatory.reward({ dust: 3, goldenDust: 1 });
      if (act.type === 'thieving') sc.world.rituals.theft(true);
    }
    if (phase < before) {
      const targetId = act.recipeId ?? act.fishId ?? act.oreId ?? act.logId ?? action.id;
      if (targetId) sc.handwork.complete({ skill: act.type, targetId });
    }
  }
  afterWorld() {
    this.sc.hero.nameSprite.visible = false;
    if (this.actor) this.actor.root.visible = false;
  }
  stop() {
    if (!this.demo) return;
    const { sc } = this;
    const { hero: h } = sc;
    this.cast(null);
    if (this.watching) this.watchOnly(false);
    this.shot = null;
    this.demo = null;
    sc.canvas.style.opacity = this.opacity;
    sc.syncState(new GameState());
    sc.workLife.disposeTool();
    sc.routeTarget = null;
    h.root.position.copy(this.home);
    h.root.rotation.y = this.yaw;
    h.step.position.set(0, 0, 0);
    h.step.rotation.set(0, 0, 0);
    h.root.visible = h.nameSprite.visible = true;
    h.recoilImpulse = h.swingImpulse = h.skillPhase = 0;
    sc.handwork.root.visible = false;
    sc.combatFx.update(1, sc.elapsedTime, sc.enemy, null, null);
  }
}
