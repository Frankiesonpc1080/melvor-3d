import { Group } from 'three';
import { EnemyBuilder } from './EnemyBuilder.js';
import { CombatEffects } from './CombatEffects.js';
import { HERO_COMBAT_POS } from './WorldBuilder.js';

// EnemyBuilder and CombatEffects use the local arena coordinates. Translate
// their whole scene together so neighboring fights retain separate targets.
function createFight(sc, hero) {
  const arena = new Group();
  sc.scene.add(arena);
  const offset = (p) => p.clone().add(arena.position);
  return {
    arena,
    hero,
    enemy: new EnemyBuilder(arena),
    combatFx: new CombatEffects(arena),
    effects: {
      spawnText: (p, ...args) => sc.effects.spawnText(offset(p), ...args),
      spawnBurst: (p, ...args) => sc.effects.spawnBurst(offset(p), ...args),
    },
  };
}

export function clearPeerCombat(entry) {
  const fight = entry.fight;
  if (!fight) return;
  entry.char.windup = 0;
  fight.enemy.setEnemy(null);
  fight.enemy.root.removeFromParent();
  fight.arena.removeFromParent();
  fight.combatFx.tag.material.map.dispose();
  fight.arena.traverse((o) => {
    // CombatEffects shares primitives and glow textures across channels.
    if (o.geometry?.type === 'BufferGeometry') o.geometry.dispose();
    o.material?.dispose();
  });
  entry.fight = null;
}

export function updatePeerCombat(sc, entry, dt, events = entry.events ?? []) {
  const { data, char } = entry;
  const age = Math.min(.45, sc.elapsedTime - entry.received);
  const combat = data.combat && {
    ...data.combat,
    playerTimer: data.combat.playerTimer + age,
    enemyTimer: data.combat.enemyTimer + age,
  };
  const id = combat?.monsterId ?? data.monsterId;
  const active = data.mode === 'combat' && !data.moving && !data.play && typeof id === 'string';
  if (!active && !entry.fight) return;
  const fight = entry.fight ??= createFight(sc, char);
  const { arena, enemy, combatFx } = fight;
  arena.position.subVectors(char.root.position, HERO_COMBAT_POS);

  // Use the same hit and death choreography as the local player. Never
  // simulate damage or infer hits from timer resets.
  for (const event of events) {
    if (event.kind !== 'combat_hit' && event.kind !== 'enemy_defeated') continue;
    // A dungeon can advance to the next monster in the killing hit's packet.
    if (event.monsterId && event.monsterId !== enemy.currentMonsterId && event.monsterId !== id) continue;
    if (active && (!enemy.monster || event.monsterId === id) && enemy.currentMonsterId !== id)
      enemy.setEnemy(id);
    if (!enemy.monster) continue;
    if (event.kind === 'combat_hit' && Number.isFinite(event.damage)) {
      sc.onCombatHit.call(fight, event);
      if (event.attacker === 'player') char.swingImpulse = Math.max(0, 1 - (event.age || 0) / .52);
      else enemy.attackAge += event.age || 0;
    }
    if (event.kind === 'enemy_defeated' && Number.isFinite(event.gpEarned)) {
      sc.onEnemyDefeated.call(fight, event);
    }
  }
  if (!active) return clearPeerCombat(entry);
  if (enemy.currentMonsterId !== id) enemy.setEnemy(id);
  if (!enemy.monster) return clearPeerCombat(entry);
  if (enemy.currentMonsterId !== id) enemy.setEnemy(id);
  if (!enemy.monster) return clearPeerCombat(entry);
  const time = entry.clock ?? sc.elapsedTime;
  const stats = { attackSpeed: data.attackSpeed, combatType: data.combatType };
  enemy.setRespawning(!!combat?.respawning);
  const ready = combat && !enemy.dead;
  char.windup = ready && Number.isFinite(stats.attackSpeed - combat.playerTimer)
    ? Math.max(0, Math.min(1, 1 - (stats.attackSpeed - combat.playerTimer) / .36)) : 0;
  enemy.update(time, dt, ready ? enemy.monster.attackSpeed - combat.enemyTimer : Infinity);
  combatFx.update(dt, time, enemy, combat, stats);
}
