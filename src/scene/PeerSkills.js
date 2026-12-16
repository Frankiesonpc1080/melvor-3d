import { Group } from 'three';
import { Handwork, prop } from './Handwork.js';
import { SkillEffects } from './SkillEffects.js';
import { impacts } from './SkillMotion.js';
import { Trades, tradeNames } from './Trades.js';
import { Rituals } from './Rituals.js';
import { Construction } from './Construction.js';
import { townLots } from './TownPlan.js';
import { THIEVING_NPCS, TOWNSHIP_BUILDINGS } from '../data/gameData.js';

const rituals = new Set(['thieving', 'summoning', 'prayer', 'runecrafting']);
const skills = new Set([
  ...rituals,
  ...tradeNames,
  'woodcutting',
  'mining',
  'fishing',
  'farming',
  'fletching',
  'agility',
  'township',
  'astrology',
]);

function release(root) {
  root?.removeFromParent();
  root?.traverse((o) => {
    o.geometry?.dispose();
    o.material?.dispose();
    if (o.isInstancedMesh) o.dispose();
  });
}

// Keep tools, hands, workpieces and particle pools independent. Static stations
// belong to the island, so prefer the local recipe when two players share one.
export class PeerSkills {
  constructor(sc, entry) {
    this.sc = sc;
    this.entry = entry;
  }

  update(dt) {
    const { char: h, data, events, clock: t } = this.entry;
    const { world, scene, effects } = this.sc;
    const mode =
      !data.play &&
      !data.moving &&
      !h.isMoving &&
      h.mode === data.mode &&
      Number.isFinite(h.skillPhase) &&
      skills.has(h.mode)
        ? h.mode
        : null;
    const p = h.skillPhase;
    const raw = data.act || {};
    const key = [mode, raw.recipeId, raw.npcId, raw.lot, raw.buildingId, raw.plotIdx, raw.plant].join(':');
    if (this.key !== key) {
      release(this.finishedLot);
      this.finishedLot = null;
      this.key = key;
      this.previous = p;
      this.act = {};
      if (this.site) this.site.root.visible = false;
      if (this.trades) this.trades.group.visible = false;
      if (this.ritual) {
        this.ritual.market.stop();
        this.ritual.summon.visible = this.ritual.rune.visible = false;
      }
      h.workshopActive = false;
    }
    for (const e of events || []) {
      if (e.kind === 'level_up' && Number.isFinite(e.level)) {
        effects.spawnBurst(h.root.position, 0xffdf86, 30, 3);
        effects.spawnText(h.root.position, 'Level ' + e.level, '#ffdf86');
      } else if (e.kind === 'mark_found') {
        effects.spawnBurst(h.root.position, 0xd3acff, 16, 2.5);
        effects.spawnText(h.root.position, 'Mark found', '#d3acff');
      } else if (e.kind === 'skill_cue' && e.skill === 'agility') {
        effects.spawnBurst(h.lookTarget, 0xffcd78, 25, 2.4);
      }
    }
    if (!mode) {
      if (this.active) {
        this.work.root.visible = false;
        this.work.finish = h.workpiece = null;
        h.shieldGroup.visible = h.mode === 'idle' || h.mode === 'combat';
        h.handItemGroup.visible = !data.play;
        this.active = false;
      }
      if (this.fx?.mode || this.fx?.marks.chunks.count) this.fx.update(h, t, dt, p, 'idle');
      return;
    }

    this.active = true;
    this.work ??= new Handwork(h);
    this.fx ??= new SkillEffects(scene, world);
    const act = Object.assign(this.act, raw, { type: mode });
    if (!Array.isArray(act.trees)) delete act.trees;
    if (!data.act) act.propId = data.productId;
    const work = this.work;
    for (const e of events || []) {
      if (e.kind === 'theft_failed') this.ritual?.theft(false);
      if (e.kind !== 'action_complete' || e.skill !== mode) continue;
      if (!data.cue) work.complete(e);
      if (mode === 'astrology') world.observatory.reward(e);
      if (mode === 'thieving') this.ritual?.theft(true);
      const tree = mode === 'woodcutting',
        ore = mode === 'mining';
      const unit = tree ? 'Log' : ore ? 'Ore' : ['thieving', 'agility'].includes(mode) ? 'GP' : '';
      const pos = tree || ore ? h.lookTarget : h.root.position;
      effects.spawnBurst(pos, tree ? 0x8b5a2b : unit ? 0xfbbf24 : 0x38bdf8, ore ? 9 : 8, ore ? 3.8 : 3.2);
      if (Number.isFinite(e.xp)) {
        const label = unit && Number.isFinite(e.qty) ? '+' + e.qty + ' ' + unit + ' ' : '';
        effects.spawnText(pos, label + '+' + e.xp + ' XP', tree ? '#86efac' : unit ? '#fde047' : '#a5f3fc');
      }
    }
    if (mode === 'agility' && (this.sc.activity?.type !== mode || this.sc.activity.obsId === act.obsId))
      world.runAgility(h, p, act);
    if (
      (mode === 'woodcutting' || mode === 'mining') &&
      impacts[mode].some((at) => this.previous < at && p >= at)
    ) {
      if (mode === 'woodcutting') world.triggerTreeWobble(act.trees?.[0]?.id);
      else world.triggerOreWobble(act.oreId);
    }
    if (mode === 'farming' && this.previous < act.impact && p >= act.impact) {
      const spot = world.farmingPlotMeshes[act.plotIdx]?.contact;
      if (spot) effects.spawnBurst(spot, act.plant ? 0xb77c48 : 0xaad75b, 7, 1.65);
    }
    this.previous = p;
    work.update(act, t, dt);
    if (tradeNames.has(mode)) {
      if (!this.trades) {
        const { camp, brew, flame, crucible } = world.trades;
        this.trades = Object.assign(new Trades(), { camp, brew, flame, crucible });
      }
      if (this.trades.activity !== act) {
        const { crucible, camp } = world.trades;
        const tilt = crucible.rotation.z,
          visible = camp.visible,
          scale = camp.userData.baseScale;
        this.trades.sync(act);
        crucible.rotation.z = tilt;
        if (this.sc.activity?.type === 'cooking') {
          camp.visible = visible;
          camp.userData.baseScale = scale;
        }
      }
      if (world.trades.variants[mode] && this.sc.activity?.type !== mode)
        world.trades.select(mode, this.trades.kind);
      this.trades.update(h, act, work, t);
    }
    if (
      rituals.has(mode) &&
      work.root.visible &&
      work.product &&
      (mode !== 'thieving' || THIEVING_NPCS.some((n) => n.id === act.npcId))
    ) {
      if (!this.ritual) {
        const group = new Group();
        this.ritual = new Rituals({ scene: group, stations: world.stations });
        // Reuse existing altar and carving block. Only attach dynamic props.
        this.ritual.summon.removeFromParent();
        release(group);
        this.ritual.shrine = world.rituals.shrine;
        this.ritual.market.scene = scene;
        scene.add(this.ritual.summon);
      }
      if (mode !== 'prayer' && this.sc.activity?.type === 'prayer') this.ritual.shrine = { update() {} };
      else this.ritual.shrine = world.rituals.shrine;
      this.ritual.update(act, h, work, t, dt);
    }
    if (mode === 'astrology' && this.sc.activity?.type !== mode)
      world.observatory.update(h, act, t, dt, this.sc.environment, work);
    if (
      mode === 'township' &&
      Number.isInteger(act.lot) &&
      townLots[act.lot] &&
      TOWNSHIP_BUILDINGS.some((b) => b.id === act.buildingId)
    ) {
      this.site ??= new Construction(scene);
      this.site.sync(act);
      this.site.update(h, act, work, t, effects);
      if (act.applied && !this.finishedLot && !world.townBuildingGroup.userData.ids?.[act.lot]) {
        this.finishedLot = prop(act.buildingId, true);
        this.finishedLot.scale.copy(this.site.root.scale);
        this.finishedLot.position.copy(this.site.root.position);
        const bounds = this.finishedLot.userData;
        this.finishedLot.position.y += (bounds.extent.y * this.finishedLot.scale.y) / (2 * bounds.unit);
        this.finishedLot.rotation.y = this.site.root.rotation.y;
        scene.add(this.finishedLot);
      }
    }
    this.fx.update(h, t, dt, p, mode);
  }

  dispose() {
    release(this.finishedLot);
    release(this.work?.root);
    release(this.site?.root);
    release(this.trades?.group);
    release(this.fx?.mesh);
    release(this.fx?.ripple);
    release(this.fx?.marks?.chunks);
    release(this.fx?.marks?.mark?.mesh);
    if (this.ritual) {
      release(this.ritual.rune);
      for (const actor of this.ritual.market.visitors.values()) release(actor.root);
      for (const spirit of this.ritual.spirits.values()) release(spirit.root);
      release(this.ritual.summon);
    }
  }
}
