import { Vector3, MathUtils } from 'three';
import { SKILLS_META, xpForLevel, FARMING_CROPS } from '../data/gameData.js';
import { GameState } from '../state/gameState.js';
import { HERO_COMBAT_POS, ENEMY_SPAWN_POS } from './WorldBuilder.js';

// Same jobs, equipment and rigs as the live world. The title character never
// ticks, saves or joins multiplayer. Only its pose clock advances.
const stops = [
  null,
  { type: 'astrology', constId: 'deedree' },
  { type: 'fishing', fishId: 'raw_salmon' },
  { type: 'smithing', recipeId: 'gold_bar' },
  { type: 'herblore', recipeId: 'bird_nest_potion' },
  { type: 'agility', obsId: 'rope_swing' },
  { type: 'woodcutting', trees: [{ id: 'oak_tree' }] },
  { type: 'cooking', recipeId: 'cook_apple_pie' },
  { type: 'summoning', recipeId: 'bear' },
  { type: 'thieving', npcId: 'merchant' },
  { type: 'mining', oreId: 'crystal' },
  { type: 'crafting', recipeId: 'gold_ruby_ring' },
  { type: 'combat', monsterId: 'blue_dragon' },
  { type: 'farming', plotIdx: 0, cropId: 'tomatoes', propId: 'tomatoes', impact: 0.5, instant: true },
  { type: 'fletching', recipeId: 'maple_shortbow' },
  { type: 'runecrafting', recipeId: 'fire_rune' },
  { type: 'firemaking', logId: 'oak_logs' },
  { type: 'township', buildingId: 'cottage', lot: 2, impact: 0.78 },
  { type: 'prayer', propId: 'bones', impact: 0.5, instant: true },
];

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
    this.first = true;
    this.select(0);
    this.update(0);
  }
  select(index) {
    this.index = index;
    this.age = 0;
    const { sc, demo } = this;
    const { hero: h, world } = sc;
    const s = demo.state;
    const act = structuredClone(stops[index]);
    const type = act?.type;
    // Catch first light at the docks and travel towards sunset as the tour
    // moves back to the village. Keep the star map in twilight.
    this.seconds = index < 2 ? 562 : 213 + (index - 2) * 20;
    s.equipment.weapon = type === 'combat' ? 'dragon_sword' : null;
    s.combat = null;
    s.activeActivity = null;
    if (type === 'combat') {
      demo.startCombat(act.monsterId);
      this.swingAt = 0.65;
      this.lungeAt = 1.55;
    } else s.activeActivity = act;
    this.label.textContent = type ? (SKILLS_META[type]?.name ?? 'Combat') : 'Christmas on the isle';
    this.duration = type ? 7.6 : 10;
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
    if (!act) return;
    if (type === 'farming') world.syncFarmingPlots(s.farmingPlots, [act]);
    this.orbit = sc.workShot(h, type).orbit;
    // The pickpocket's lane is reversed. Set its angle before the market
    // actor spawns so the first frame already looks past the awning.
    if (type === 'thieving' && h.lookTarget.x < h.targetPos.x) this.orbit.theta += Math.PI;
    this.shot.target.copy(h.targetPos).add(sc.focusOffset);
    const action = sc.activity.trees?.[0] ?? sc.activity;
    action.duration = this.duration / (act.instant || act.buildingId ? 1 : 2);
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
        this.select((this.index + 1) % stops.length);
      }
    }
    // Fade between distant locations. Keep the scene clear while the tour is held.
    const edge = Math.min(this.first ? 1 : this.time, this.duration - this.time);
    sc.canvas.style.opacity =
      this.paused || edge >= 0.5 ? this.opacity : String(MathUtils.smoothstep(edge, 0, 0.5));
    const phone = sc.canvas.clientWidth < 800;
    const zoom = sc.activity ? (phone ? 0.29 : Math.min(0.86, sc.camera.aspect * 0.63)) : 1;
    if (sc.camera.zoom !== zoom) {
      sc.camera.zoom = zoom;
      sc.camera.updateProjectionMatrix();
    }
    if (!sc.activity) {
      const theta = 0.045 + 0.34 * MathUtils.smootherstep(this.time, 0, this.duration);
      const dist = phone ? 36.5 : 12.94;
      shot.target.set(0, 3.58, 0);
      shot.pos.set(Math.sin(theta) * dist, phone ? 7.3 : 4.66, Math.cos(theta) * dist);
      return;
    }
    const { theta, phi, radius } = this.orbit;
    const pan = MathUtils.smootherstep(this.time, 0, this.duration) - 0.5;
    shot.pos.setFromSphericalCoords(radius - pan * 0.28, phi, theta + pan * 0.134).add(shot.target);
    this.perform();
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
  }
  stop() {
    if (!this.demo) return;
    const { sc } = this;
    const { hero: h } = sc;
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
