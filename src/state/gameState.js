import { SaveStore, parseSave } from './SaveStore.js';
import { buildingOrder } from '../scene/TownPlan.js';
import { errands } from '../data/VillageErrands.js';
import { tastes, giftPoints } from '../data/VillageGifts.js';
import { perks } from '../data/VillagePerks.js';
import { quests } from '../data/VillageQuests.js';
import { stories } from '../data/VillageStories.js';
import {
  ADMIN_ALLOWED_NAMES,
  AGILITY_OBSTACLES,
  ASTROLOGY_CONSTELLATIONS,
  BONES,
  COMBAT_AREAS,
  COOKING_RECIPES,
  CRAFTING_RECIPES,
  DIFFICULTY_MODES,
  DUNGEONS,
  FARMING_CROPS,
  FIREMAKING_LOGS,
  FISH_LIST,
  FISHING_AREAS,
  FLETCHING_RECIPES,
  HERBLORE_POTIONS,
  ITEMS,
  MAX_LEVEL,
  MINING_GEMS,
  MINING_ORES,
  MONSTERS,
  PRAYERS,
  RUNECRAFTING_RECIPES,
  SHOP_UPGRADES,
  SKILLS_META,
  SLAYER_AREAS,
  SMITHING_RECIPES,
  SPELLS,
  SUMMONING_FAMILIARS,
  THIEVING_NPCS,
  TOWNSHIP_BUILDINGS,
  TREES,
  XP_TABLE,
  levelForXp,
  xpForLevel,
} from '../data/gameData.js';

const SAVE_KEY = 'melvor3d_save_v2';
const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];

const questGivers = Object.create(null);
const chains = Object.create(null);
for (const [skill, first] of Object.entries(quests)) {
  chains[skill] = [first, ...errands[skill]];
  for (const {task} of chains[skill]) (questGivers[task] ??= new Set()).add(skill);
}

function points(f) {
  const done = f.questIndex + Number(f.status === 'claimed');
  return Math.min(100, f.giftPoints + 20 * f.choices.length + (done ? 40 + 10 * (done - 1) : 0));
}

function loadFriends(saved) {
  const friends = {};
  for (const [skill, chain] of Object.entries(chains)) {
    const raw = saved?.[skill];
    const integer = v => Number.isSafeInteger(v) && v > 0 ? v : 0;
    let questIndex = Math.min(chain.length - 1, integer(raw?.questIndex));
    let status = ['active', 'ready', 'claimed'].includes(raw?.status) ? raw.status : 'new';
    // Legacy saves recorded the first quest as claimed without a chain index.
    if (status === 'claimed' && questIndex < chain.length - 1) {
      questIndex++;
      status = 'new';
    }
    const {count} = chain[questIndex];
    const progress = status === 'new' ? 0 : status === 'active' ? Math.min(count - 1, integer(raw.progress)) : count;
    const choices = [];
    for (const topic of stories[skill]) {
      const pick = raw?.choices?.[choices.length];
      if (!Number.isInteger(pick) || !topic.choices[pick] || (choices.length === 2 && !questIndex)) break;
      choices.push(pick);
    }
    const gifts = integer(raw?.gifts);
    friends[skill] = { status, progress, choices, questIndex, gifts, giftPoints:Math.min(100, gifts*10, integer(raw?.giftPoints)) };
  }
  return friends;
}

function createInitialState() {
  const skills = {};
  for (const id of Object.keys(SKILLS_META)) {
    skills[id] = id === 'hitpoints' ? xpForLevel(10) : 0;
  }

  const miningRocks = {};
  for (const ore of MINING_ORES) {
    miningRocks[ore.id] = {
      hp: ore.rockHp,
      maxHp: ore.rockHp,
      depleted: false,
      respawnRemaining: 0,
    };
  }

  const farmingPlots = [
    { type: 'allotment', cropId: null, elapsed: 0, duration: 30, ready: false },
    { type: 'allotment', cropId: null, elapsed: 0, duration: 30, ready: false },
    { type: 'herb',      cropId: null, elapsed: 0, duration: 40, ready: false },
    { type: 'herb',      cropId: null, elapsed: 0, duration: 40, ready: false },
    { type: 'tree',      cropId: null, elapsed: 0, duration: 60, ready: false },
    { type: 'tree',      cropId: null, elapsed: 0, duration: 60, ready: false },
  ];

  return {
    version: 2,
    accountCreated: false,
    playerName: '',
    difficulty: 'medium',
    isAdmin: false,
    gp: 75,
    slayerCoins: 0,
    prayerPoints: 15,
    stardust: 0,
    goldenStardust: 0,
    maxBankSlots: 60,
    overflow: {},
    collectionLog: {},
    quiverQty: 0,
    skills,
    friendships: loadFriends(),
    mastery: {},
    masteryPool: {},
    bank: {
      shrimp: 5,
      potato_seeds: 3,
      air_rune: 30,
      mind_rune: 20,
    },
    equipment: {
      helmet: null,
      body: null,
      legs: null,
      boots: null,
      gloves: null,
      cape: null,
      amulet: null,
      ring: null,
      weapon: null,
      shield: null,
      quiver: null,
    },
    upgrades: {
      axeTier: 0,
      pickaxeTier: 0,
      rodTier: 0,
      fireTier: 0,
      autoEatTier: 0,
      multiTree: false,
    },
    combatStyle: 'attack', // attack | strength | defence | ranged | magic
    selectedFoodId: 'shrimp',
    activeSpell: 'wind_strike',
    activePrayers: [],
    activePotion: null, // { itemId, charges }
    activeFamiliar: null,
    playerHp: 100,
    regenTimer: 0,
    activeActivity: null,
    combat: null,
    bonfire: null, // { logId, remaining, bonus }
    farmingPlots,
    agilityCourse: new Array(Math.max(...AGILITY_OBSTACLES.map(o => o.slot))).fill(null),
    summoningMarks: {},
    astrologyMods: {}, // { constId: { stdLevel, uniLevel } }
    slayerTask: null,  // { monsterId, remaining, total, tier }
    autoSlayer: false,
    township: {
      population: 18,
      happiness: 85,
      education: 12,
      seasonIdx: 0,
      seasonTimer: 0,
      taxTimer: 0,
      pendingGp: 0,
      buildings: {
        basic_shelter: 2,
      },
    },
    dungeonCounts: {},
    miningRocks,
    stats: {
      totalKills: 0,
      totalActions: 0,
      totalDungeons: 0,
    },
    holidays: {},
    stationStock: {},
    animalBoostUntil: 0,
    lastSavedAt: Date.now(),
  };
}

export class GameState {
  constructor() {
    this.listeners = new Map();
    this.state = createInitialState();
    this.saveAccumulator = 0;
    this.saveKey = null;
    this.accountRole = 'player';
  }

  on(event, fn) {
    if (!this.listeners.has(event)) this.listeners.set(event, new Set());
    this.listeners.get(event).add(fn);
    return () => this.listeners.get(event)?.delete(fn);
  }

  emit(event, payload) {
    const set = this.listeners.get(event);
    if (!set) return;
    for (const fn of set) fn(payload);
  }

  friend(skill) {
    if (!Object.hasOwn(quests, skill)) return null;
    const f = this.state.friendships[skill];
    return { ...f, choices: [...f.choices], points: points(f) };
  }

  quests(skill) {
    return chains[skill];
  }

  quest(skill) {
    return chains[skill][this.state.friendships[skill].questIndex];
  }

  perk(skill, effect) {
    const list = perks[skill];
    if (!list) return 0;
    const bonus = list.find(entry => entry.effect === effect);
    return bonus && points(this.state.friendships[skill]) >= bonus.points ? bonus.value : 0;
  }

  giftTaste(skill, itemId) {
    const t = tastes[skill];
    if (t.loves.includes(itemId)) return 'loved';
    if (t.likes.includes(itemId)) return 'liked';
    if (t.dislikes.includes(itemId)) return 'disliked';
    return 'neutral';
  }

  giveGift(skill, itemId) {
    const before = this.friend(skill);
    if (!before || typeof itemId !== 'string' || !Object.hasOwn(ITEMS, itemId) ||
        !(this.state.bank[itemId] >= 1) || !this.removeItem(itemId, 1)) {
      return {ok:false, message:'Choose an item you have in the bank.'};
    }
    const taste = this.giftTaste(skill, itemId);
    const f = this.state.friendships[skill];
    f.gifts++;
    f.giftPoints += Math.min(100 - before.points, giftPoints[taste]);
    this.saveFriendship(skill, before.points);
    return {ok:true, message:tastes[skill][taste]};
  }

  saveFriendship(skill, previous) {
    const current = points(this.state.friendships[skill]);
    for (const bonus of perks[skill]) {
      if (previous < bonus.points && current >= bonus.points)
        this.emit('toast', { text: 'Friendship perk unlocked · ' + bonus.name, kind: 'levelup' });
    }
    this.save();
    this.emit('state_changed');
    return true;
  }

  answerFriend(skill, index) {
    const f = this.friend(skill);
    if (!f || !Number.isInteger(index)) return false;
    const topic = stories[skill][f.choices.length];
    if ((f.choices.length === 2 && !f.questIndex) || !topic?.choices[index] || f.points < [0, 20, 60][f.choices.length]) return false;
    this.state.friendships[skill].choices.push(index);
    return this.saveFriendship(skill, f.points);
  }

  acceptQuest(skill) {
    const f = this.friend(skill);
    if (f?.status !== 'new' || f.points < [0,60,80][f.questIndex]) return false;
    this.state.friendships[skill].status = 'active';
    return this.saveFriendship(skill, f.points);
  }

  advanceQuest(task, amount = 1, silent = false) {
    for (const skill of questGivers[task] || []) {
      const f = this.state.friendships[skill];
      if (f.status !== 'active') continue;
      const quest = this.quest(skill);
      if (quest.task !== task) continue;
      f.progress = Math.min(quest.count, f.progress + amount);
      if (f.progress === quest.count) {
        f.status = 'ready';
        if (!silent) this.emit('toast', { text: quest.title + ' complete! Collect your reward in Villagers.', kind: 'levelup' });
      }
      if (!silent) this.emit('quest_progress', skill);
    }
  }

  claimQuest(skill) {
    const f = this.friend(skill);
    if (f?.status !== 'ready') return false;
    const { item, qty, gp } = this.quest(skill);
    if (!this.addItem(item, qty)) return false;
    const record = this.state.friendships[skill];
    if (record.questIndex + 1 < chains[skill].length) {
      record.questIndex++;
      record.status = 'new';
      record.progress = 0;
    } else record.status = 'claimed';
    this.state.gp += gp;
    return this.saveFriendship(skill, f.points);
  }

  completeAction(action, silent) {
    if (!action.burnt) {
      const stock = this.state.stationStock;
      stock[action.skill] = Math.min(5, (stock[action.skill] || 0) + 1);
      this.advanceQuest(action.skill, 1, silent);
    }
    if (!silent) this.emit('action_complete', action);
  }

  getSkillLevel(skillId) {
    return levelForXp(this.state.skills[skillId] || 0);
  }

  getTotalLevel() {
    let total = 0;
    for (const id of Object.keys(SKILLS_META)) {
      total += this.getSkillLevel(id);
    }
    return total;
  }

  getSkillProgress(skillId) {
    const xp = this.state.skills[skillId] || 0;
    const level = levelForXp(xp);
    if (level >= MAX_LEVEL) {
      return { level, xp, nextXp: XP_TABLE[MAX_LEVEL], pct: 100 };
    }
    const curFloor = xpForLevel(level);
    const nextXp = xpForLevel(level + 1);
    const pct = Math.max(0, Math.min(100, ((xp - curFloor) / (nextXp - curFloor)) * 100));
    return { level, xp, nextXp, pct };
  }

  getMasteryLevel(key) {
    return Math.min(99, levelForXp(this.state.mastery[key] || 0));
  }

  getMasteryPoolCap(skillId) {
    const counts = {
      woodcutting: TREES.length,
      mining: MINING_ORES.length,
      fishing: FISH_LIST.length,
      firemaking: FIREMAKING_LOGS.length,
      cooking: COOKING_RECIPES.length,
      smithing: SMITHING_RECIPES.length,
      fletching: FLETCHING_RECIPES.length,
      crafting: CRAFTING_RECIPES.length,
      runecrafting: RUNECRAFTING_RECIPES.length,
      herblore: HERBLORE_POTIONS.length,
      thieving: THIEVING_NPCS.length,
      farming: FARMING_CROPS.length,
      agility: AGILITY_OBSTACLES.length,
      summoning: SUMMONING_FAMILIARS.length,
      astrology: ASTROLOGY_CONSTELLATIONS.length,
    };
    return Math.max(40000, (counts[skillId] || 10) * 8000);
  }

  getMasteryPoolInfo(skillId) {
    const cap = this.getMasteryPoolCap(skillId);
    const pool = Math.min(cap, this.state.masteryPool[skillId] || 0);
    const pct = (pool / cap) * 100;
    return {
      pool: Math.floor(pool),
      cap,
      pct,
      c10: pct >= 10,
      c25: pct >= 25,
      c50: pct >= 50,
      c95: pct >= 95,
    };
  }

  spendMasteryPool(skillId, actionId) {
    const key = `${skillId}:${actionId}`;
    const curLvl = this.getMasteryLevel(key);
    if (curLvl >= 99) return;
    const needed = xpForLevel(curLvl + 1) - (this.state.mastery[key] || 0);
    const pool = this.state.masteryPool[skillId] || 0;
    if (pool < needed) {
      this.emit('toast', { text: `Need ${needed.toLocaleString()} Pool XP for next Mastery level.`, kind: 'warn' });
      return;
    }
    this.state.masteryPool[skillId] = pool - needed;
    this.state.mastery[key] = (this.state.mastery[key] || 0) + needed;
    this.emit('toast', { text: `Upgraded Mastery to Lv ${curLvl + 1}!`, kind: 'info' });
    this.emit('state_changed');
  }

  getAgilityBonuses() {
    let gpMult = 0;
    let speedMult = 0;
    for (const obsId of this.state.agilityCourse) {
      if (!obsId) continue;
      const obs = AGILITY_OBSTACLES.find((o) => o.id === obsId);
      if (!obs) continue;
      if (/GP/i.test(obs.bonuses)) gpMult += 0.03;
      if (/Interval/i.test(obs.bonuses)) speedMult += 0.02;
    }
    return { gpMult, speedMult };
  }

  getAstrologyBonusCount() {
    let std = 0;
    let uni = 0;
    for (const mod of Object.values(this.state.astrologyMods)) {
      std += mod.stdLevel || 0;
      uni += mod.uniLevel || 0;
    }
    return { std, uni };
  }

  getPlayerMaxHp() {
    return this.getSkillLevel('hitpoints') * 10;
  }

  getBankUsedSlots() {
    return Object.keys(this.state.bank).filter((k) => this.state.bank[k] > 0).length;
  }

  getToolColor(kind) {
    const tier = kind === 'axe' ? this.state.upgrades.axeTier : this.state.upgrades.pickaxeTier;
    const keys = ['bronze', 'iron', 'steel', 'mithril', 'adamant', 'rune', 'dragon'];
    const map = {
      bronze: '#cd7f32', iron: '#9ca3af', steel: '#cbd5e1',
      mithril: '#3b82f6', adamant: '#10b981', rune: '#06b6d4', dragon: '#dc2626',
    };
    return map[keys[Math.min(keys.length - 1, tier)]] || '#cd7f32';
  }

  getMaxRockHp(ore) {
    const pick = SHOP_UPGRADES.pickaxes[this.state.upgrades.pickaxeTier - 1];
    return ore.rockHp + (pick ? pick.bonusHp : 0);
  }

  getCombatType() {
    if (this.state.combatStyle === 'ranged') return 'ranged';
    if (this.state.combatStyle === 'magic') return 'magic';
    return 'melee';
  }

  getCombatTriangleMod(playerType, enemyType) {
    if (playerType === enemyType) return { dmgMult: 1.0, drOffset: 0, label: 'Neutral' };
    const wins =
      (playerType === 'melee' && enemyType === 'ranged') ||
      (playerType === 'ranged' && enemyType === 'magic') ||
      (playerType === 'magic' && enemyType === 'melee');
    if (wins) return { dmgMult: 1.15, drOffset: 0.12, label: 'Advantage (+15%)' };
    return { dmgMult: 0.85, drOffset: -0.10, label: 'Disadvantage (-15%)' };
  }

  getCombatStats() {
    const atkLvl = this.getSkillLevel('attack');
    const strLvl = this.getSkillLevel('strength');
    const defLvl = this.getSkillLevel('defence');
    const rngLvl = this.getSkillLevel('ranged');
    const magLvl = this.getSkillLevel('magic');
    const prayLvl = this.getSkillLevel('prayer');

    let atkBonus = 0;
    let strBonus = 0;
    let defBonus = 0;
    let rngBonus = 0;
    let magBonus = 0;
    let damageReduction = 0;
    let attackSpeed = 2.4;

    for (const slot of Object.keys(this.state.equipment)) {
      const itemId = this.state.equipment[slot];
      const item = itemId ? ITEMS[itemId] : null;
      if (!item) continue;
      atkBonus += item.attackBonus || 0;
      strBonus += item.strengthBonus || 0;
      defBonus += item.defenceBonus || 0;
      rngBonus += item.rangedBonus || 0;
      magBonus += item.magicBonus || 0;
      damageReduction += item.damageReduction || 0;
      if (slot === 'weapon' && item.attackSpeed) {
        attackSpeed = item.attackSpeed;
      }
    }

    // Active Prayers
    let prayAccMult = 1;
    let prayStrMult = 1;
    let prayDefMult = 1;
    for (const pid of this.state.activePrayers) {
      const p = PRAYERS.find((x) => x.id === pid);
      if (!p) continue;
      if (/Accuracy/i.test(p.effects)) prayAccMult += 0.12;
      if (/Maximum Hit|Strength/i.test(p.effects)) prayStrMult += 0.10;
      if (/Evasion|Protect/i.test(p.effects)) prayDefMult += 0.15;
    }

    const cType = this.getCombatType();
    let accuracyRating = 640;
    let maxHit = 5;

    if (cType === 'ranged') {
      const effRng = rngLvl + 3;
      accuracyRating = (effRng + 8) * (rngBonus + 64) * prayAccMult;
      maxHit = Math.max(4, Math.floor((2.5 + (effRng * (rngBonus + strBonus + 44)) / 40) * prayStrMult));
    } else if (cType === 'magic') {
      const spell = SPELLS.find((s) => s.id === this.state.activeSpell) || SPELLS[0];
      const effMag = magLvl + 3;
      accuracyRating = (effMag + 8) * (magBonus + 64) * prayAccMult;
      const spellBase = spell ? spell.maxHit : 20;
      maxHit = Math.max(5, Math.floor(spellBase * (1 + magBonus * 0.008) * prayStrMult));
    } else {
      const effAtk = atkLvl + (this.state.combatStyle === 'attack' ? 3 : 0);
      const effStr = strLvl + (this.state.combatStyle === 'strength' ? 3 : 0);
      accuracyRating = (effAtk + 8) * (atkBonus + 64) * prayAccMult;
      maxHit = Math.max(3, Math.floor((2.4 + (effStr * (strBonus + 44)) / 40) * prayStrMult));
    }

    const effDef = defLvl + (this.state.combatStyle === 'defence' ? 3 : 0);
    const defenceRating = (effDef + 8) * (defBonus + 64) * prayDefMult;
    const highestOff = Math.max(atkLvl + strLvl, rngLvl * 1.5, magLvl * 1.5);
    const combatLevel = Math.floor(
      0.25 * (defLvl + this.getSkillLevel('hitpoints') + Math.floor(prayLvl / 2)) + 0.325 * highestOff
    );

    return {
      atkLvl, strLvl, defLvl, rngLvl, magLvl,
      atkBonus, strBonus, defBonus, rngBonus, magBonus,
      damageReduction: Math.min(0.75, damageReduction),
      attackSpeed,
      accuracyRating: accuracyRating * (1 + this.perk('combat', 'accuracy')),
      defenceRating,
      maxHit,
      combatLevel,
      combatType: cType,
    };
  }

  getPreservationChance(skillId) {
    const pool = this.getMasteryPoolInfo(skillId);
    const astro = this.getAstrologyBonusCount();
    let chance = (pool.c25 ? 0.05 : 0) + Math.min(0.10, astro.std * 0.005);
    if (this.state.activePotion?.itemId?.includes('preservation')) chance += 0.10;
    return Math.min(0.80, chance + this.perk(skillId, 'save'));
  }

  getDoubleChance(skillId, targetId) {
    const pool = this.getMasteryPoolInfo(skillId);
    const mLvl = this.getMasteryLevel(`${skillId}:${targetId}`);
    let chance = Math.min(0.25, (mLvl - 1) * 0.0025) + (pool.c95 ? 0.05 : 0);
    if (skillId === 'fishing') {
      const rod = SHOP_UPGRADES.rods[this.state.upgrades.rodTier - 1];
      if (rod) chance += rod.doubleChance;
    }
    return Math.min(0.80, chance + this.perk(skillId, 'double'));
  }

  getActionDuration(skillId, targetId) {
    const masteryBonus = Math.min(0.18, (this.getMasteryLevel(`${skillId}:${targetId}`) - 1) * 0.0018);
    const pool = this.getMasteryPoolInfo(skillId);
    const agi = this.getAgilityBonuses();
    let speedMult = 1 - masteryBonus - (pool.c50 ? 0.05 : 0) - agi.speedMult;

    let base = 3.0;
    if (skillId === 'woodcutting') {
      base = TREES.find((t) => t.id === targetId)?.interval || 3.0;
      const axe = SHOP_UPGRADES.axes[this.state.upgrades.axeTier - 1];
      if (axe) speedMult -= axe.speedBonus;
    } else if (skillId === 'mining') {
      base = MINING_ORES.find((o) => o.id === targetId)?.interval || 3.0;
      const pick = SHOP_UPGRADES.pickaxes[this.state.upgrades.pickaxeTier - 1];
      if (pick) speedMult -= pick.speedBonus;
    } else if (skillId === 'fishing') {
      base = FISH_LIST.find((f) => f.id === targetId)?.interval || 5.0;
      const rod = SHOP_UPGRADES.rods[this.state.upgrades.rodTier - 1];
      if (rod) speedMult -= rod.speedBonus;
    } else if (skillId === 'firemaking') {
      base = FIREMAKING_LOGS.find((l) => l.id === targetId)?.interval || 2.0;
    } else if (skillId === 'cooking') {
      base = COOKING_RECIPES.find((c) => c.id === targetId)?.interval || 2.5;
      const fire = SHOP_UPGRADES.fires[this.state.upgrades.fireTier - 1];
      if (fire) speedMult -= fire.speedBonus;
    } else if (skillId === 'smithing') {
      base = SMITHING_RECIPES.find((r) => r.id === targetId)?.interval || 2.2;
    } else if (skillId === 'fletching') {
      base = FLETCHING_RECIPES.find((r) => r.id === targetId)?.interval || 2.2;
    } else if (skillId === 'crafting') {
      base = CRAFTING_RECIPES.find((r) => r.id === targetId)?.interval || 2.4;
    } else if (skillId === 'runecrafting') {
      base = RUNECRAFTING_RECIPES.find((r) => r.id === targetId)?.interval || 2.2;
    } else if (skillId === 'herblore') {
      base = HERBLORE_POTIONS.find((r) => r.id === targetId)?.interval || 2.4;
    } else if (skillId === 'thieving') {
      base = THIEVING_NPCS.find((n) => n.id === targetId)?.interval || 3.0;
    } else if (skillId === 'summoning') {
      base = SUMMONING_FAMILIARS.find((f) => f.id === targetId)?.interval || 4.0;
    } else if (skillId === 'astrology') {
      base = ASTROLOGY_CONSTELLATIONS.find((c) => c.id === targetId)?.interval || 3.0;
    }
    base *= 1 - (skillId === 'woodcutting' ? this.perk('township', 'timber') : this.perk(skillId, 'speed'));
    return Math.max(0.7, base * Math.max(0.30, speedMult));
  }

  getCookingBurnChance(recipe) {
    const cookLvl = this.getSkillLevel('cooking');
    const mastery = this.getMasteryLevel(`cooking:${recipe.id}`);
    const fire = SHOP_UPGRADES.fires[this.state.upgrades.fireTier - 1];
    const fireReduce = fire ? fire.burnReduce : 0;
    const levelDelta = Math.max(0, cookLvl - recipe.level) * 0.004;
    const masteryReduce = mastery * 0.006;
    return Math.max(0, recipe.baseBurn - this.perk('cooking', 'burn') - fireReduce - levelDelta - masteryReduce);
  }

  hasIngredients(ingredients) {
    if (!ingredients) return true;
    for (const [itemId, qty] of Object.entries(ingredients)) {
      if ((this.state.bank[itemId] || 0) < qty) return false;
    }
    return true;
  }

  consumeIngredients(ingredients, skillId = null) {
    if (!ingredients) return;
    if (skillId && Math.random() < this.getPreservationChance(skillId)) {
      return; // Preserved!
    }
    for (const [itemId, qty] of Object.entries(ingredients)) {
      this.removeItem(itemId, qty);
    }
  }

  addItem(itemId, qty = 1, silent = false) {
    if (qty <= 0 || !ITEMS[itemId]) return true;
    const existing = this.state.bank[itemId] || 0;
    if (existing === 0 && this.getBankUsedSlots() >= this.state.maxBankSlots) {
      if (!silent) this.emit('toast', { text: 'Bank is full! Sell items or buy more slots.', kind: 'warn' });
      return false;
    }
    this.state.bank[itemId] = existing + qty;
    return true;
  }

  // Earned outputs must survive a full bank, including after consuming inputs.
  grantItem(itemId, qty, silent = false, summary = null) {
    if (!ITEMS[itemId] || !(qty > 0)) return false;
    this.storeItem(itemId, qty, silent);
    const log = this.state.collectionLog;
    log[itemId] = (log[itemId] || 0) + qty;
    if (summary) summary.items[itemId] = (summary.items[itemId] || 0) + qty;
    return true;
  }

  storeItem(itemId, qty, silent = false) {
    if (!this.addItem(itemId, qty, true)) {
      const pending = this.state.overflow;
      if (!silent && !pending[itemId]) {
        this.emit('toast', { text: 'Bank full. Rewards will transfer from overflow when space opens.', kind: 'warn' });
      }
      pending[itemId] = (pending[itemId] || 0) + qty;
    }
  }

  collectOverflow() {
    const pending = this.state.overflow;
    if (this.checkedOverflow === pending && this.checkedSlots === this.state.maxBankSlots) return false;
    this.checkedOverflow = pending;
    this.checkedSlots = this.state.maxBankSlots;
    let moved = false;
    for (const id of Object.keys(pending)) {
      if (this.addItem(id, pending[id], true)) {
        delete pending[id];
        moved = true;
      }
    }
    return moved;
  }

  removeItem(itemId, qty = 1) {
    const cur = this.state.bank[itemId] || 0;
    if (cur < qty) return false;
    const next = cur - qty;
    if (next <= 0) {
      delete this.state.bank[itemId];
      this.checkedOverflow = null;
    }
    else this.state.bank[itemId] = next;
    return true;
  }

  getDifficultyConfig() {
    return DIFFICULTY_MODES[this.state.difficulty] || DIFFICULTY_MODES.medium;
  }

  isAdminAuthorized() {
    return this.accountRole === 'admin';
  }

  setAccountRole(role) {
    this.accountRole = role === 'admin' ? 'admin' : 'player';
    if (this.accountRole !== 'admin') {
      this.state.isAdmin = false;
    }
    this.save();
    this.emit('state_changed');
  }

  executeTrade({ giveItems = {}, giveGp = 0, receiveItems = {}, receiveGp = 0 } = {}) {
    const cleanGiveGp = Math.max(0, Math.floor(Number(giveGp) || 0));
    const cleanReceiveGp = Math.max(0, Math.floor(Number(receiveGp) || 0));
    if (this.state.gp < cleanGiveGp) {
      return { ok: false, error: 'Insufficient GP for this trade.' };
    }

    const giveEntries = Object.entries(giveItems || {})
      .map(([id, q]) => [id, Math.max(0, Math.floor(Number(q) || 0))])
      .filter(([, q]) => q > 0);
    for (const [itemId, qty] of giveEntries) {
      if ((this.state.bank[itemId] || 0) < qty) {
        return { ok: false, error: 'Insufficient items in bank for this trade.' };
      }
    }

    this.state.gp -= cleanGiveGp;
    for (const [itemId, qty] of giveEntries) {
      this.removeItem(itemId, qty);
    }

    this.state.gp += cleanReceiveGp;
    for (const [itemId, rawQty] of Object.entries(receiveItems || {})) {
      const qty = Math.max(0, Math.floor(Number(rawQty) || 0));
      if (qty > 0 && ITEMS[itemId]) {
        this.state.bank[itemId] = (this.state.bank[itemId] || 0) + qty;
      }
    }
    this.state.maxBankSlots = Math.max(this.state.maxBankSlots, this.getBankUsedSlots());
    this.checkedOverflow = null;

    this.save();
    this.emit('state_changed');
    return { ok: true };
  }

  setPlayerName(name) {
    const cleanName = String(name || '').trim().slice(0, 16) || 'Adventurer';
    this.state.playerName = cleanName;
    this.save();
    this.emit('state_changed');
  }

  completeAccountSetup(name, difficulty) {
    const cleanName = String(name || '').trim().slice(0, 16) || 'Adventurer';
    const diff = DIFFICULTY_MODES[difficulty] ? difficulty : 'medium';
    this.state.playerName = cleanName;
    this.state.difficulty = diff;
    this.state.accountCreated = true;
    if (!this.isAdminAuthorized(cleanName)) {
      this.state.isAdmin = false;
    }
    this.save();
    this.emit('account_created', { name: cleanName, difficulty: diff });
    this.emit('state_changed');
  }

  setDifficulty(difficulty) {
    if (!DIFFICULTY_MODES[difficulty]) return;
    this.state.difficulty = difficulty;
    const cfg = DIFFICULTY_MODES[difficulty];
    this.save();
    this.emit('toast', { text: `XP Rate set to ${cfg.short} (${cfg.name})`, kind: 'info' });
    this.emit('state_changed');
  }

  toggleAdmin() {
    if (!this.isAdminAuthorized()) {
      this.state.isAdmin = false;
      this.emit('state_changed');
      return false;
    }
    this.state.isAdmin = !this.state.isAdmin;
    this.save();
    this.emit('toast', {
      text: this.state.isAdmin ? '[ADMIN] Mode Enabled!' : 'Admin Mode Disabled.',
      kind: this.state.isAdmin ? 'levelup' : 'info',
    });
    this.emit('state_changed');
    return this.state.isAdmin;
  }

  adminSetSkillLevel(skillId, level) {
    if (!this.isAdminAuthorized() || !SKILLS_META[skillId]) return;
    const lvl = Math.max(1, Math.min(MAX_LEVEL, Math.floor(Number(level) || 1)));
    this.state.skills[skillId] = xpForLevel(lvl);
    if (skillId === 'hitpoints') {
      this.state.playerHp = this.getPlayerMaxHp();
    }
    this.save();
    this.emit('toast', { text: `Set ${SKILLS_META[skillId].name} to Lv ${lvl}`, kind: 'info' });
    this.emit('state_changed');
  }

  adminMaxAllSkills(level = 99) {
    if (!this.isAdminAuthorized()) return;
    const lvl = Math.max(1, Math.min(MAX_LEVEL, Math.floor(Number(level) || 99)));
    const xp = xpForLevel(lvl);
    for (const id of Object.keys(SKILLS_META)) {
      this.state.skills[id] = xp;
    }
    this.state.playerHp = this.getPlayerMaxHp();
    this.save();
    this.emit('toast', { text: `All 24 skills set to Level ${lvl}!`, kind: 'levelup' });
    this.emit('state_changed');
  }

  adminResetAllStats(hitpointsLevel = 1) {
    if (!this.isAdminAuthorized()) return;
    const hpLvl = Math.max(1, Math.min(MAX_LEVEL, Math.floor(Number(hitpointsLevel) || 1)));
    for (const id of Object.keys(SKILLS_META)) {
      this.state.skills[id] = id === 'hitpoints' ? xpForLevel(hpLvl) : 0;
    }
    this.state.playerHp = this.getPlayerMaxHp();
    this.state.activeActivity = null;
    this.state.combat = null;
    this.save();
    this.emit('toast', {
      text: hpLvl === 1 ? 'All 24 stats reset to Level 1!' : `All stats reset to Lv 1 (Hitpoints Lv ${hpLvl})!`,
      kind: 'warn',
    });
    this.emit('state_changed');
  }

  adminSetCurrency(key, val) {
    if (!this.isAdminAuthorized()) return;
    const allowed = ['gp', 'slayerCoins', 'prayerPoints', 'stardust', 'goldenStardust'];
    if (!allowed.includes(key)) return;
    this.state[key] = Math.max(0, Math.floor(Number(val) || 0));
    this.save();
    this.emit('state_changed');
  }

  adminAddCurrency(key, delta) {
    if (!this.isAdminAuthorized()) return;
    const allowed = ['gp', 'slayerCoins', 'prayerPoints', 'stardust', 'goldenStardust'];
    if (!allowed.includes(key)) return;
    this.state[key] = Math.max(0, (this.state[key] || 0) + Math.floor(Number(delta) || 0));
    this.save();
    this.emit('toast', { text: `+${Number(delta).toLocaleString()} ${key}`, kind: 'gp' });
    this.emit('state_changed');
  }

  adminUnlockAllUpgrades() {
    if (!this.isAdminAuthorized()) return;
    this.state.upgrades.axeTier = SHOP_UPGRADES.axes.length;
    this.state.upgrades.pickaxeTier = SHOP_UPGRADES.pickaxes.length;
    this.state.upgrades.rodTier = SHOP_UPGRADES.rods.length;
    this.state.upgrades.fireTier = SHOP_UPGRADES.fires.length;
    this.state.upgrades.autoEatTier = SHOP_UPGRADES.autoEat.length;
    this.state.upgrades.multiTree = true;
    this.state.maxBankSlots = Math.max(120, this.state.maxBankSlots);
    this.save();
    this.emit('equipment_changed');
    this.emit('toast', { text: 'All Tools & Upgrades Unlocked!', kind: 'levelup' });
    this.emit('state_changed');
  }

  adminSpawnItem(itemId, qty = 1, autoEquip = false) {
    if (!this.isAdminAuthorized()) return;
    const item = ITEMS[itemId];
    const count = Math.max(1, Math.floor(Number(qty) || 1));
    if (!item) return;
    if (!this.state.bank[itemId] && this.getBankUsedSlots() >= this.state.maxBankSlots) {
      this.state.maxBankSlots += 24;
    }
    this.state.bank[itemId] = (this.state.bank[itemId] || 0) + count;
    if (autoEquip && item.category === 'equipment' && item.slot) {
      this.equipItem(itemId);
      this.emit('toast', { text: `Spawned & Equipped ${item.name}!`, kind: 'gp' });
      return;
    }
    this.save();
    this.emit('toast', { text: `Spawned ${count.toLocaleString()}× ${item.name}`, kind: 'gp' });
    this.emit('state_changed');
  }

  addXp(skillId, amount, silent = false, summary = null) {
    if (amount <= 0) return 0;
    const boosted = this.state.animalBoostUntil > (this.offlineAt ?? Date.now());
    const mult = this.getDifficultyConfig().xpMult * (boosted ? 1.1 : 1);
    const scaled = Math.max(1, Math.round(amount * mult * (1 + this.perk(skillId, 'xp'))));
    if (summary) summary.xp += scaled;
    const oldLevel = this.getSkillLevel(skillId);
    this.state.skills[skillId] = (this.state.skills[skillId] || 0) + scaled;
    const newLevel = this.getSkillLevel(skillId);
    if (newLevel > oldLevel) {
      if (skillId === 'hitpoints') {
        this.state.playerHp = Math.min(this.getPlayerMaxHp(), this.state.playerHp + (newLevel - oldLevel) * 10);
      }
      if (!silent) this.emit('level_up', { skillId, previous: oldLevel, level: newLevel });
    }
    return scaled;
  }

  addMasteryXp(skillId, targetId, amount) {
    const scaled = Math.max(1, Math.round(amount * this.getDifficultyConfig().masteryMult * (1 + this.perk(skillId, 'mastery'))));
    const key = `${skillId}:${targetId}`;
    this.state.mastery[key] = (this.state.mastery[key] || 0) + scaled;
    const poolInfo = this.getMasteryPoolInfo(skillId);
    const poolGain = scaled * (poolInfo.c10 ? 0.30 : 0.25);
    this.state.masteryPool[skillId] = Math.min(
      this.getMasteryPoolCap(skillId),
      (this.state.masteryPool[skillId] || 0) + poolGain
    );
  }

  maybeDiscoverMark(skillName, silent = false) {
    const matching = SUMMONING_FAMILIARS.filter(
      (f) =>
        this.getSkillLevel('summoning') >= f.level &&
        (f.discoveredIn.toLowerCase().includes(skillName.toLowerCase()) || f.discoveredIn === 'All Skills')
    );
    if (matching.length === 0) return;
    if (Math.random() < 0.08) {
      const fam = matching[Math.floor(Math.random() * matching.length)];
      this.state.summoningMarks[fam.id] = (this.state.summoningMarks[fam.id] || 0) + 1;
      if (!silent) {
        this.emit('mark_found', fam.id);
        this.emit('toast', { text: `Discovered Mark of the ${fam.name}!`, kind: 'info' });
      }
    }
  }

  // --- Skill Starters ---

  startWoodcutting(treeId) {
    const tree = TREES.find((t) => t.id === treeId);
    if (!tree) return;
    if (this.getSkillLevel('woodcutting') < tree.level) {
      this.emit('toast', { text: `Requires Woodcutting Level ${tree.level}.`, kind: 'warn' });
      return;
    }
    const act = this.state.activeActivity;
    if (act && act.type === 'woodcutting' && this.state.upgrades.multiTree) {
      const idx = act.trees.findIndex((t) => t.id === treeId);
      if (idx >= 0) {
        if (act.trees.length === 1) {
          this.stopActivity();
          return;
        }
        act.trees.splice(idx, 1);
      } else {
        if (act.trees.length >= 2) act.trees.shift();
        act.trees.push({ id: treeId, elapsed: 0, duration: this.getActionDuration('woodcutting', treeId) });
      }
      this.state.combat = null;
      this.emit('state_changed');
      return;
    }
    if (act && act.type === 'woodcutting' && act.trees[0]?.id === treeId) {
      this.stopActivity();
      return;
    }
    this.state.combat = null;
    this.state.activeActivity = {
      type: 'woodcutting',
      trees: [{ id: treeId, elapsed: 0, duration: this.getActionDuration('woodcutting', treeId) }],
    };
    this.emit('state_changed');
  }

  startMining(oreId) {
    const ore = MINING_ORES.find((o) => o.id === oreId);
    if (!ore) return;
    if (this.getSkillLevel('mining') < ore.level) {
      this.emit('toast', { text: `Requires Mining Level ${ore.level}.`, kind: 'warn' });
      return;
    }
    if (this.state.activeActivity?.type === 'mining' && this.state.activeActivity.oreId === oreId) {
      this.stopActivity();
      return;
    }
    this.state.combat = null;
    this.state.activeActivity = {
      type: 'mining',
      oreId,
      elapsed: 0,
      duration: this.getActionDuration('mining', oreId),
    };
    this.emit('state_changed');
  }

  startFishing(fishId) {
    const fish = FISH_LIST.find((f) => f.id === fishId);
    if (!fish) return;
    if (this.getSkillLevel('fishing') < fish.level) {
      this.emit('toast', { text: `Requires Fishing Level ${fish.level}.`, kind: 'warn' });
      return;
    }
    if (this.state.activeActivity?.type === 'fishing' && this.state.activeActivity.fishId === fishId) {
      this.stopActivity();
      return;
    }
    this.state.combat = null;
    this.state.activeActivity = {
      type: 'fishing',
      fishId,
      elapsed: 0,
      duration: this.getActionDuration('fishing', fishId),
    };
    this.emit('state_changed');
  }

  startFiremaking(logId) {
    const log = FIREMAKING_LOGS.find((l) => l.id === logId);
    if (!log) return;
    if (this.getSkillLevel('firemaking') < log.level) {
      this.emit('toast', { text: `Requires Firemaking Level ${log.level}.`, kind: 'warn' });
      return;
    }
    if ((this.state.bank[log.itemId] || 0) < 1) {
      this.emit('toast', { text: `Need ${log.name} in Bank.`, kind: 'warn' });
      return;
    }
    if (this.state.activeActivity?.type === 'firemaking' && this.state.activeActivity.logId === logId) {
      this.stopActivity();
      return;
    }
    this.state.combat = null;
    this.state.activeActivity = {
      type: 'firemaking',
      logId,
      elapsed: 0,
      duration: this.getActionDuration('firemaking', logId),
    };
    this.emit('state_changed');
  }

  lightBonfire(logId) {
    const log = FIREMAKING_LOGS.find((l) => l.id === logId);
    if (!log) return;
    if (this.getSkillLevel('firemaking') < log.level) {
      this.emit('toast', { text: `Requires Firemaking Level ${log.level}.`, kind: 'warn' });
      return;
    }
    if ((this.state.bank[log.itemId] || 0) < 10) {
      this.emit('toast', { text: `Lighting a Bonfire requires 10× ${log.name}.`, kind: 'warn' });
      return;
    }
    this.removeItem(log.itemId, 10);
    this.emit('skill_pose', {type:'firemaking',logId,bonfire:true,impact:.72});
    this.state.bonfire = {
      logId,
      remaining: log.bonfireDuration * 4 * (1 + this.perk('firemaking', 'bonfire')),
      duration: log.bonfireDuration * 4 * (1 + this.perk('firemaking', 'bonfire')),
      bonus: log.bonfireBonus,
    };
    this.emit('toast', { skill: 'firemaking', text: `Lit ${log.name} Bonfire (+${Math.round(log.bonfireBonus * 100)}% FM XP)!`, kind: 'info' });
    this.emit('state_changed');
  }

  startCooking(recipeId) {
    const rec = COOKING_RECIPES.find((c) => c.id === recipeId);
    if (!rec) return;
    if (this.getSkillLevel('cooking') < rec.level) {
      this.emit('toast', { text: `Requires Cooking Level ${rec.level}.`, kind: 'warn' });
      return;
    }
    if (!this.hasIngredients(rec.ingredients)) {
      this.emit('toast', { text: 'Missing raw ingredients.', kind: 'warn' });
      return;
    }
    if (this.state.activeActivity?.type === 'cooking' && this.state.activeActivity.recipeId === recipeId) {
      this.stopActivity();
      return;
    }
    this.state.combat = null;
    this.state.activeActivity = {
      type: 'cooking',
      recipeId,
      elapsed: 0,
      duration: this.getActionDuration('cooking', recipeId),
    };
    this.emit('state_changed');
  }

  startArtisan(skillId, recipeId) {
    const table = {
      smithing: SMITHING_RECIPES,
      fletching: FLETCHING_RECIPES,
      crafting: CRAFTING_RECIPES,
      runecrafting: RUNECRAFTING_RECIPES,
      herblore: HERBLORE_POTIONS,
      summoning: SUMMONING_FAMILIARS,
    }[skillId];
    if (!table) return;
    const rec = table.find((r) => r.id === recipeId);
    if (!rec) return;
    if (this.getSkillLevel(skillId) < rec.level) {
      this.emit('toast', { text: `Requires ${SKILLS_META[skillId].name} Level ${rec.level}.`, kind: 'warn' });
      return;
    }
    if (skillId === 'summoning' && (this.state.summoningMarks[rec.id] || 0) < 1) {
      // Allow crafting once discovered or grant 1 starter mark on Lv1 Ent
      if (rec.id !== 'ent') {
        this.emit('toast', { text: `Discover a Mark of ${rec.name} by training ${rec.discoveredIn} first!`, kind: 'warn' });
        return;
      }
    }
    if (!this.hasIngredients(rec.ingredients)) {
      this.emit('toast', { text: 'Missing required materials.', kind: 'warn' });
      return;
    }
    if (this.state.activeActivity?.type === skillId && this.state.activeActivity.recipeId === recipeId) {
      this.stopActivity();
      return;
    }
    this.state.combat = null;
    this.state.activeActivity = {
      type: skillId,
      recipeId,
      elapsed: 0,
      duration: this.getActionDuration(skillId, recipeId),
    };
    this.emit('state_changed');
  }

  startThieving(npcId) {
    const npc = THIEVING_NPCS.find((n) => n.id === npcId);
    if (!npc) return;
    if (this.getSkillLevel('thieving') < npc.level) {
      this.emit('toast', { text: `Requires Thieving Level ${npc.level}.`, kind: 'warn' });
      return;
    }
    if (this.state.activeActivity?.type === 'thieving' && this.state.activeActivity.npcId === npcId) {
      this.stopActivity();
      return;
    }
    this.state.combat = null;
    this.state.activeActivity = {
      type: 'thieving',
      npcId,
      elapsed: 0,
      duration: this.getActionDuration('thieving', npcId),
    };
    this.emit('state_changed');
  }

  startAstrology(constId) {
    const c = ASTROLOGY_CONSTELLATIONS.find((x) => x.id === constId);
    if (!c) return;
    if (this.getSkillLevel('astrology') < c.level) {
      this.emit('toast', { text: `Requires Astrology Level ${c.level}.`, kind: 'warn' });
      return;
    }
    if (this.state.activeActivity?.type === 'astrology' && this.state.activeActivity.constId === constId) {
      this.stopActivity();
      return;
    }
    this.state.combat = null;
    this.state.activeActivity = {
      type: 'astrology',
      constId,
      elapsed: 0,
      duration: this.getActionDuration('astrology', constId),
    };
    this.emit('state_changed');
  }

  upgradeAstrologyMod(constId, kind) {
    const mod = this.state.astrologyMods[constId] || { stdLevel: 0, uniLevel: 0 };
    if (kind === 'std') {
      if (mod.stdLevel >= 5) return;
      const cost = (mod.stdLevel + 1) * 15;
      if (this.state.stardust < cost) {
        this.emit('toast', { text: `Need ${cost} Stardust.`, kind: 'warn' });
        return;
      }
      this.state.stardust -= cost;
      mod.stdLevel += 1;
    } else {
      if (mod.uniLevel >= 5) return;
      const cost = (mod.uniLevel + 1) * 10;
      if (this.state.goldenStardust < cost) {
        this.emit('toast', { text: `Need ${cost} Golden Stardust.`, kind: 'warn' });
        return;
      }
      this.state.goldenStardust -= cost;
      mod.uniLevel += 1;
    }
    this.state.astrologyMods[constId] = mod;
    this.emit('skill_pose', {type:'astrology', constId});
    this.emit('toast', { skill: 'astrology', text: 'Astrology Star Modifier upgraded!', kind: 'info' });
    this.emit('state_changed');
  }

  buildAgilityObstacle(slotIdx, obsId) {
    const obs = AGILITY_OBSTACLES.find((o) => o.id === obsId);
    if (!obs || obs.slot !== slotIdx + 1 || this.state.agilityCourse[slotIdx] === obsId) return;
    if (this.getSkillLevel('agility') < obs.level) {
      this.emit('toast', { text: `Requires Agility Level ${obs.level}.`, kind: 'warn' });
      return;
    }
    if (this.state.gp < obs.cost) {
      this.emit('toast', { text: `Need ${obs.cost.toLocaleString()} GP to build ${obs.name}.`, kind: 'warn' });
      return;
    }
    this.state.gp -= obs.cost;
    const course = this.state.agilityCourse;
    const active = this.state.activeActivity;
    const replacing = course[slotIdx] === active?.obsId;
    course[slotIdx] = obsId;
    if (active?.type === 'agility') {
      if (replacing) Object.assign(active, {obsId, elapsed: 0, duration: obs.interval});
      active.stepIdx = Math.max(0, course.filter(Boolean).indexOf(active.obsId));
    }
    this.emit('skill_pose', {type:'agility', obsId, building:true, impact:.62});
    this.emit('toast', { skill: 'agility', text: `Built ${obs.name} in Course Slot ${slotIdx + 1}!`, kind: 'gp' });
    this.emit('state_changed');
  }

  startAgilityCourse() {
    const built = this.state.agilityCourse.filter(Boolean);
    if (built.length === 0) {
      this.emit('toast', { text: 'Build an obstacle before running the course.', kind: 'warn' });
      return;
    }
    if (this.state.activeActivity?.type === 'agility') {
      this.stopActivity();
      return;
    }
    const firstId = built[0];
    const obs = AGILITY_OBSTACLES.find((o) => o.id === firstId);
    this.state.combat = null;
    this.state.activeActivity = {
      type: 'agility',
      stepIdx: 0,
      obsId: firstId,
      elapsed: 0,
      duration: obs ? obs.interval : 4.0,
    };
    this.emit('state_changed');
  }

  // --- Farming (Passive Background Plots) ---

  plantCrop(plotIdx, cropId) {
    const plot = this.state.farmingPlots[plotIdx];
    const crop = FARMING_CROPS.find((c) => c.id === cropId);
    if (!plot || !crop || plot.cropId) return;
    if (crop.plotType !== plot.type) return;
    if (this.getSkillLevel('farming') < crop.level) {
      this.emit('toast', { text: `Requires Farming Level ${crop.level}.`, kind: 'warn' });
      return;
    }
    if ((this.state.bank[crop.seedId] || 0) < 1) {
      this.emit('toast', { text: `Need 1× ${crop.seedName}. Buy seeds in Shop!`, kind: 'warn' });
      return;
    }
    this.emit('skill_pose', {
      type: 'farming', plotIdx, cropId, plant: true, propId: crop.seedId, impact: .58,
    });
    this.removeItem(crop.seedId, 1);
    this.advanceQuest('plant');
    plot.cropId = crop.id;
    plot.elapsed = 0;
    plot.duration = crop.growSec * (1 - this.perk('farming', 'grow'));
    plot.ready = false;
    this.emit('state_changed');
  }

  harvestPlot(plotIdx) {
    const plot = this.state.farmingPlots[plotIdx];
    if (!plot || !plot.cropId || !plot.ready) return;
    const crop = FARMING_CROPS.find((c) => c.id === plot.cropId);
    if (crop) {
      const qty = 3 + this.perk('farming', 'harvest') + Math.floor(this.getSkillLevel('farming') / 15);
      this.emit('skill_pose', {
        type: 'farming', plotIdx, cropId: crop.id, plant: false, propId: crop.produceId,
        impact: .5, qty, xp: crop.xp,
      });
      this.grantItem(crop.produceId, qty);
      this.addXp('farming', crop.xp);
      this.advanceQuest('harvest');
      this.addMasteryXp('farming', crop.id, 15 + crop.level);
      this.emit('toast', { skill: 'farming', text: `Harvested ${qty}× ${crop.name}!`, kind: 'info' });
    }
    plot.cropId = null;
    plot.elapsed = 0;
    plot.ready = false;
    this.emit('state_changed');
  }

  // --- Township ---

  buildTownBuilding(buildingId) {
    const b = TOWNSHIP_BUILDINGS.find((x) => x.id === buildingId);
    if (!b) return;
    if (this.getSkillLevel('township') < b.level) {
      this.emit('toast', { text: `Requires Township Level ${b.level}.`, kind: 'warn' });
      return;
    }
    const cur = this.state.township.buildings[b.id] || 0;
    if (cur >= b.maxBuilt) return;
    if (this.state.gp < b.costGp) {
      this.emit('toast', { text: `Need ${b.costGp.toLocaleString()} GP.`, kind: 'warn' });
      return;
    }
    this.state.gp -= b.costGp;
    const town = this.state.township;
    town.order = buildingOrder(town.buildings, town.order);
    town.order.push(b.id);
    town.buildings[b.id] = cur + 1;
    this.state.township.population += 6;
    this.emit('skill_pose', {type:'township', buildingId:b.id, lot:town.order.length-1, impact:.78});
    this.state.township.happiness = Math.min(100, this.state.township.happiness + 1);
    this.addXp('township', 40 + b.level * 12);
    this.emit('toast', { skill: 'township', text: `Constructed ${b.name} in Melvor Town!`, kind: 'gp' });
    this.emit('state_changed');
  }

  collectTownTaxes() {
    const gp = Math.floor(this.state.township.pendingGp);
    if (gp <= 0) return;
    this.state.gp += gp;
    this.state.township.pendingGp = 0;
    this.addXp('township', Math.max(10, Math.floor(gp * 0.25)));
    this.emit('toast', { text: `Collected ${gp.toLocaleString()} GP in Township Taxes!`, kind: 'gp' });
    this.emit('state_changed');
  }

  // --- Combat / Slayer / Dungeons / Prayer / Magic ---

  startCombat(monsterId) {
    const monster = MONSTERS.find((m) => m.id === monsterId);
    if (!monster) return;
    if (this.state.activeActivity?.type === 'combat' && this.state.combat?.monsterId === monsterId && !this.state.combat.dungeonId) {
      this.stopActivity();
      return;
    }
    this.state.activeActivity = { type: 'combat', monsterId };
    this.state.combat = {
      monsterId,
      dungeonId: null,
      waveIdx: 0,
      waveTotal: 1,
      enemyHp: monster.maxHp,
      enemyMaxHp: monster.maxHp,
      playerTimer: 0,
      enemyTimer: 0,
      respawning: false,
      respawnTimer: 0,
    };
    this.emit('state_changed');
  }

  startDungeon(dungeonId) {
    const dg = DUNGEONS.find((d) => d.id === dungeonId);
    if (!dg || !dg.monsterIds.length) return;
    const firstId = dg.monsterIds[0];
    const monster = MONSTERS.find((m) => m.id === firstId);
    if (!monster) return;
    this.state.activeActivity = { type: 'combat', monsterId: firstId, dungeonId };
    this.state.combat = {
      monsterId: firstId,
      dungeonId,
      waveIdx: 0,
      waveTotal: dg.monsterIds.length,
      enemyHp: monster.maxHp,
      enemyMaxHp: monster.maxHp,
      playerTimer: 0,
      enemyTimer: 0,
      respawning: false,
      respawnTimer: 0,
    };
    this.emit('state_changed');
  }

  rollSlayerTask(tier = 'easy') {
    const ranges = { easy: [1, 25], normal: [20, 65], hard: [55, 130], elite: [100, 350] };
    const [minL, maxL] = ranges[tier] || ranges.easy;
    const pool = MONSTERS.filter((m) => m.level >= minL && m.level <= maxL);
    const chosen = (pool.length ? pool : MONSTERS)[Math.floor(Math.random() * (pool.length || MONSTERS.length))];
    const count = 10 + Math.floor(Math.random() * 15);
    this.state.slayerTask = { monsterId: chosen.id, remaining: count, total: count, tier };
    this.emit('toast', { text: `New Slayer Task: Defeat ${count}× ${chosen.name}!`, kind: 'info' });
    this.emit('state_changed');
  }

  togglePrayer(prayerId) {
    const p = PRAYERS.find((x) => x.id === prayerId);
    if (!p) return;
    if (this.getSkillLevel('prayer') < p.level) {
      this.emit('toast', { text: `Requires Prayer Level ${p.level}.`, kind: 'warn' });
      return;
    }
    const idx = this.state.activePrayers.indexOf(prayerId);
    if (idx >= 0) {
      this.state.activePrayers.splice(idx, 1);
    } else {
      if (this.state.activePrayers.length >= 2) this.state.activePrayers.shift();
      this.state.activePrayers.push(prayerId);
      this.advanceQuest('prayer');
    }
    this.emit('skill_pose', {type:'prayer'});
    this.emit('state_changed');
  }

  buryBones(itemId, qty = 1) {
    const item = ITEMS[itemId];
    if (!item?.prayerPoints) return;
    // Keep queued offerings out of the save. Until contact, a reload leaves the bones intact.
    const account = this.state;
    if (this.offerings?.account !== account) this.offerings = { account, held: new Map() };
    const { held } = this.offerings;
    const reserved = held.get(itemId) || 0;
    const count = Math.min((account.bank[itemId] || 0) - reserved, Math.floor(qty));
    if (!(count > 0)) return;
    held.set(itemId, reserved + count);
    let open = true;
    const offer = () => {
      if (!open || this.state !== account) return false;
      open = false;
      held.set(itemId, held.get(itemId) - count);
      if (!this.removeItem(itemId, count)) {
        this.emit('toast', { text: 'Those bones are no longer in your bank.', kind: 'warn' });
        return false;
      }
      const pts = (item.prayerPoints + this.perk('prayer', 'bones')) * count;
      account.prayerPoints += pts;
      this.addXp('prayer', pts * 3);
      this.advanceQuest('prayer');
      this.emit('toast', { skill: 'prayer', text: `Buried ${count}× ${item.name} (+${pts} Prayer Points)!`, kind: 'info' });
      return true;
    };
    const pose = { type: 'prayer', propId: itemId, impact: 0.5, offer };
    this.emit('skill_pose', pose);
    // Combat and headless play have no trip to the altar.
    if (!pose.deferred && offer()) this.emit('state_changed');
  }

  openChest(itemId, qty = 1) {
    const item = ITEMS[itemId];
    const have = this.state.bank[itemId] || 0;
    const count = Math.min(have, qty);
    if (!item || item.category !== 'chest' || count <= 0) return;
    this.removeItem(itemId, count);
    let totalGp = 0;
    const gearPool = Object.values(ITEMS).filter((x) => x.category === 'equipment');
    for (let i = 0; i < count; i++) {
      totalGp += Math.round(item.value * (0.6 + Math.random() * 0.9));
      if (Math.random() < 0.45 && gearPool.length) {
        const reward = gearPool[Math.floor(Math.random() * gearPool.length)];
        this.grantItem(reward.id, 1);
      }
    }
    totalGp += Math.round(totalGp * this.perk('bank', 'chest'));
    this.state.gp += totalGp;
    this.emit('toast', { text: `Opened ${count}× ${item.name} (+${totalGp.toLocaleString()} GP)!`, kind: 'gp' });
    this.emit('state_changed');
  }

  drinkPotion(itemId) {
    const item = ITEMS[itemId];
    if (!item || item.category !== 'potion' || (this.state.bank[itemId] || 0) < 1) return;
    this.removeItem(itemId, 1);
    this.state.activePotion = { itemId, charges: item.charges || 20 };
    this.emit('toast', { text: `Active Potion: ${item.name} (${this.state.activePotion.charges} charges)`, kind: 'info' });
    this.emit('state_changed');
  }

  equipFamiliar(itemId) {
    const item = ITEMS[itemId];
    if (!item || item.category !== 'familiar' || (this.state.bank[itemId] || 0) < 1) return;
    this.state.activeFamiliar = itemId;
    this.emit('toast', { text: `Summoned ${item.name}!`, kind: 'info' });
    this.emit('state_changed');
  }

  setActiveSpell(spellId) {
    const s = SPELLS.find((x) => x.id === spellId);
    if (!s) return;
    if (this.getSkillLevel('magic') < s.level) {
      this.emit('toast', { text: `Requires Magic Level ${s.level}.`, kind: 'warn' });
      return;
    }
    this.state.activeSpell = spellId;
    this.state.combatStyle = 'magic';
    this.emit('state_changed');
  }

  stopActivity() {
    this.state.activeActivity = null;
    this.state.combat = null;
    this.emit('state_changed');
  }

  setCombatStyle(style) {
    if (!['attack', 'strength', 'defence', 'ranged', 'magic'].includes(style)) return;
    this.state.combatStyle = style;
    this.emit('state_changed');
  }

  setSelectedFood(itemId) {
    this.state.selectedFoodId = itemId;
    this.emit('state_changed');
  }

  eatFood(itemId = this.state.selectedFoodId, isAuto = false, silent = false) {
    if (!itemId) return false;
    const item = ITEMS[itemId];
    if (!item || !item.heal || (this.state.bank[itemId] || 0) < 1) return false;
    const maxHp = this.getPlayerMaxHp();
    if (this.state.playerHp >= maxHp) {
      if (!isAuto && !silent) this.emit('toast', { text: 'Already at full Hitpoints.', kind: 'info' });
      return false;
    }
    this.removeItem(itemId, 1);
    const healed = Math.min(item.heal, maxHp - this.state.playerHp);
    this.state.playerHp += healed;
    if (!silent) {
      this.emit('player_healed', { amount: healed, isAuto });
      this.emit('state_changed');
    }
    return true;
  }

  equipItem(itemId) {
    const item = ITEMS[itemId];
    if (!item || item.category !== 'equipment' || !item.slot) return;
    if ((this.state.bank[itemId] || 0) < 1) return;
    const req = item.reqLevel || 1;
    if (!this.state.isAdmin) {
      if (item.slot === 'weapon') {
        const checkSkill = item.combatType === 'ranged' ? 'ranged' : (item.combatType === 'magic' ? 'magic' : 'attack');
        if (this.getSkillLevel(checkSkill) < req) {
          this.emit('toast', { text: `Requires ${SKILLS_META[checkSkill].name} Level ${req}.`, kind: 'warn' });
          return;
        }
      } else if (item.slot !== 'quiver' && this.getSkillLevel('defence') < req) {
        this.emit('toast', { text: `Requires Defence Level ${req}.`, kind: 'warn' });
        return;
      }
    }

    const prev = this.state.equipment[item.slot];
    if (item.slot === 'quiver') {
      const qty = this.state.bank[itemId] || 1;
      this.removeItem(itemId, qty);
      const equipped = prev ? this.state.quiverQty || 1 : 0;
      if (prev && prev !== itemId) this.storeItem(prev, equipped);
      this.state.quiverQty = qty + (prev === itemId ? equipped : 0);
      this.state.equipment.quiver = itemId;
    } else {
      this.removeItem(itemId, 1);
      if (prev) this.storeItem(prev, 1);
      this.state.equipment[item.slot] = itemId;
    }
    if (item.slot === 'weapon') {
      if (item.combatType === 'ranged') this.state.combatStyle = 'ranged';
      else if (item.combatType === 'magic') this.state.combatStyle = 'magic';
      else if (this.state.combatStyle === 'ranged' || this.state.combatStyle === 'magic') this.state.combatStyle = 'attack';
    }
    this.emit('equipment_changed');
    this.emit('state_changed');
  }

  unequipSlot(slot) {
    const itemId = this.state.equipment[slot];
    if (!itemId) return;
    if (!this.addItem(itemId, slot === 'quiver' ? this.state.quiverQty || 1 : 1)) return;
    if (slot === 'quiver') this.state.quiverQty = 0;
    this.state.equipment[slot] = null;
    this.emit('equipment_changed');
    this.emit('state_changed');
  }

  saleValue(item, count = 1) {
    const base = item.value * count;
    return base + Math.floor(base * this.perk('bank', 'sale'));
  }

  packQuantity(pack) {
    return pack.qty + this.perk('shop', 'pack');
  }

  packCost(pack) {
    return Math.max(1, Math.round(pack.cost * (1 - this.perk('shop', 'discount'))));
  }

  sellItem(itemId, qty = 1) {
    const item = ITEMS[itemId];
    const have = this.state.bank[itemId] || 0;
    const count = Math.min(have, qty);
    if (!item || count <= 0) return;
    this.removeItem(itemId, count);
    const earned = this.saleValue(item, count);
    this.state.gp += earned;
    this.advanceQuest('sell', count);
    this.emit('toast', { text: `Sold ${count}× ${item.name} for ${earned.toLocaleString()} GP.`, kind: 'gp' });
    this.emit('state_changed');
  }

  buyUpgrade(category, tier) {
    const list = SHOP_UPGRADES[category];
    if (!list) return;
    const item = list.find((u) => u.tier === tier);
    if (!item) return;
    const keyMap = { axes: 'axeTier', pickaxes: 'pickaxeTier', rods: 'rodTier', fires: 'fireTier', autoEat: 'autoEatTier' };
    const stateKey = keyMap[category];
    if (this.state.upgrades[stateKey] >= tier) return;
    if (tier !== this.state.upgrades[stateKey] + 1) {
      this.emit('toast', { text: 'Purchase the previous tier first.', kind: 'warn' });
      return;
    }
    if (this.state.gp < item.cost) {
      this.emit('toast', { text: 'Not enough GP.', kind: 'warn' });
      return;
    }
    this.state.gp -= item.cost;
    this.state.upgrades[stateKey] = tier;
    this.advanceQuest('buy');
    this.emit('equipment_changed');
    this.emit('toast', { text: `Purchased ${item.name}!`, kind: 'gp' });
    this.emit('state_changed');
  }

  buyMaterialPack(itemId) {
    const pack = SHOP_UPGRADES.materials.find((m) => m.itemId === itemId);
    if (!pack) return;
    if (this.state.gp < this.packCost(pack)) {
      this.emit('toast', { text: 'Not enough GP.', kind: 'warn' });
      return;
    }
    if (!this.addItem(pack.itemId, this.packQuantity(pack))) return;
    this.state.gp -= this.packCost(pack);
    this.advanceQuest('buy');
    this.emit('toast', { text: `Bought ${this.packQuantity(pack)}× ${ITEMS[pack.itemId]?.name || pack.itemId}!`, kind: 'gp' });
    this.emit('state_changed');
  }

  buySlayerItem(id) {
    const item = SHOP_UPGRADES.slayerItems.find((s) => s.id === id);
    if (!item) return;
    if (this.state.slayerCoins < item.costSC) {
      this.emit('toast', { text: `Need ${item.costSC} Slayer Coins.`, kind: 'warn' });
      return;
    }
    this.state.slayerCoins -= item.costSC;
    this.advanceQuest('buy');
    if (item.kind === 'bundle') {
      this.grantItem('lobster', 15);
      this.state.prayerPoints += 30;
    } else {
      this.grantItem(item.itemId, 1);
    }
    this.emit('toast', { text: `Purchased ${item.name}!`, kind: 'gp' });
    this.emit('state_changed');
  }

  buyMultiTree() {
    if (this.state.upgrades.multiTree) return;
    if (this.state.gp < SHOP_UPGRADES.multiTreeCost) {
      this.emit('toast', { text: 'Not enough GP.', kind: 'warn' });
      return;
    }
    this.state.gp -= SHOP_UPGRADES.multiTreeCost;
    this.state.upgrades.multiTree = true;
    this.advanceQuest('buy');
    this.emit('toast', { text: 'Multi-Tree Cutting unlocked!', kind: 'gp' });
    this.emit('state_changed');
  }

  buyBankSlots() {
    if (this.state.gp < SHOP_UPGRADES.bankSlotCost) {
      this.emit('toast', { text: 'Not enough GP.', kind: 'warn' });
      return;
    }
    this.state.gp -= SHOP_UPGRADES.bankSlotCost;
    this.state.maxBankSlots += 12;
    this.advanceQuest('buy');
    this.emit('toast', { text: `Bank expanded to ${this.state.maxBankSlots} slots!`, kind: 'gp' });
    this.emit('state_changed');
  }

  // --- Simulation Tick ---

  tick(rawDt, silent = false, offlineSummary = null) {
    if (!Number.isFinite(rawDt)) return;
    if (!silent && rawDt > 1) {
      const summary = this.catchUp(rawDt, Date.now() - rawDt * 1000);
      this.save();
      this.emit('state_changed');
      return summary;
    }
    if (!silent && rawDt > .1) {
      const steps = Math.ceil(rawDt * 10);
      for (let i = 0; i < steps; i++) this.tick(rawDt / steps);
      return;
    }
    const dt = rawDt;
    if (dt <= 0) return;

    let dirty = this.collectOverflow();

    // 1. Mining rock respawns
    for (const ore of MINING_ORES) {
      const rock = this.state.miningRocks[ore.id];
      if (!rock) continue;
      if (rock.depleted) {
        rock.respawnRemaining -= dt;
        if (rock.respawnRemaining <= 0) {
          rock.depleted = false;
          rock.respawnRemaining = 0;
          rock.hp = this.getMaxRockHp(ore);
          rock.maxHp = rock.hp;
          dirty = true;
          if (!silent) this.emit('rock_respawned', { oreId: ore.id });
        }
      }
    }

    // 2. Bonfire timer
    if (this.state.bonfire) {
      this.state.bonfire.remaining -= dt;
      if (this.state.bonfire.remaining <= 0) {
        this.state.bonfire = null;
        dirty = true;
      }
    }

    // 3. Farming background plots
    for (const plot of this.state.farmingPlots) {
      if (plot.cropId && !plot.ready) {
        plot.elapsed += dt;
        if (plot.elapsed >= plot.duration) {
          plot.elapsed = plot.duration;
          plot.ready = true;
          dirty = true;
          if (!silent) this.emit('toast', { text: 'A Farming plot is ready to harvest!', kind: 'info' });
        }
      }
    }

    // 4. Township passive taxes & season cycle
    const town = this.state.township;
    town.taxTimer += dt;
    if (town.taxTimer >= 10) {
      town.taxTimer -= 10;
      const gpTick = Math.max(2, Math.round(town.population * (town.happiness / 100) * 0.4));
      town.pendingGp += gpTick + this.perk('township', 'tax');
      dirty = true;
    }
    town.seasonTimer += dt;
    if (town.seasonTimer >= 180) {
      town.seasonTimer -= 180;
      town.seasonIdx = (town.seasonIdx + 1) % SEASONS.length;
      dirty = true;
    }

    // 5. Out-of-combat Hitpoints regen
    const maxHp = this.getPlayerMaxHp();
    if (this.state.activeActivity?.type !== 'combat' && this.state.playerHp < maxHp) {
      this.state.regenTimer += dt;
      if (this.state.regenTimer >= 2.0) {
        this.state.regenTimer -= 2.0;
        const regen = Math.max(1, Math.round(maxHp * 0.02));
        this.state.playerHp = Math.min(maxHp, this.state.playerHp + regen);
        dirty = true;
      }
    }

    // Only live, active work waits for the player's arrival. Background
    // growth, upkeep and offline simulation are independent of the camera.
    const act = this.state.activeActivity;
    if (act && (silent || !this.canWork || this.canWork(act))) {
      if (act.type === 'woodcutting') {
        for (const tState of act.trees) {
          tState.duration = this.getActionDuration('woodcutting', tState.id);
          tState.elapsed += dt;
          if (tState.elapsed >= tState.duration) {
            tState.elapsed -= tState.duration;
            const tree = TREES.find((t) => t.id === tState.id);
            const qty = Math.random() < this.getDoubleChance('woodcutting', tree.id) ? 2 : 1;
            this.grantItem(tree.itemId, qty, silent, offlineSummary);
            const gainedXp = this.addXp('woodcutting', tree.xp, silent, offlineSummary);
            this.addMasteryXp('woodcutting', tree.id, 12 + tree.level);
            this.maybeDiscoverMark('Woodcutting', silent);
            this.state.stats.totalActions += 1;
            dirty = true;
            this.completeAction({ skill: 'woodcutting', targetId: tree.id, qty, perfect: qty > 1, xp: gainedXp }, silent);
          }
        }
      } else if (act.type === 'mining') {
        const ore = MINING_ORES.find((o) => o.id === act.oreId);
        const rock = this.state.miningRocks[ore.id];
        if (!rock.depleted) {
          act.duration = this.getActionDuration('mining', ore.id);
          act.elapsed += dt;
          if (act.elapsed >= act.duration) {
            act.elapsed -= act.duration;
            const mult = Math.random() < this.getDoubleChance('mining', ore.id) ? 2 : 1;
            const qty = (ore.qty || 1) * mult;
            this.grantItem(ore.itemId, qty, silent, offlineSummary);
            const gainedXp = this.addXp('mining', ore.xp, silent, offlineSummary);
            this.addMasteryXp('mining', ore.id, 12 + ore.level);
            this.maybeDiscoverMark('Mining', silent);
            this.state.stats.totalActions += 1;

            let rare = null;
            if (Math.random() < 0.04 && MINING_GEMS.length) {
              const g = MINING_GEMS[Math.floor(Math.random() * MINING_GEMS.length)];
              if (this.grantItem(g.itemId, 1, silent, offlineSummary)) rare = g.itemId;
            }

            rock.hp -= 1;
            if (rock.hp <= 0) {
              rock.hp = 0;
              rock.depleted = true;
              rock.respawnRemaining = ore.respawnSec;
              if (!silent) this.emit('rock_depleted', { oreId: ore.id });
            }
            dirty = true;
            this.completeAction({ skill: 'mining', targetId: ore.id, qty, rare, perfect: mult > 1, xp: gainedXp }, silent);
          }
        }
      } else if (act.type === 'fishing') {
        const fish = FISH_LIST.find((f) => f.id === act.fishId);
        act.duration = this.getActionDuration('fishing', fish.id);
        act.elapsed += dt;
        if (act.elapsed >= act.duration) {
          act.elapsed -= act.duration;
          const qty = Math.random() < this.getDoubleChance('fishing', fish.id) ? 2 : 1;
          this.grantItem(fish.itemId, qty, silent, offlineSummary);
          if (fish.id.includes('skeleton')) {
            this.state.prayerPoints += 3 * qty;
          }
          const gainedXp = this.addXp('fishing', fish.xp, silent, offlineSummary);
          this.addMasteryXp('fishing', fish.id, 14 + fish.level);
          this.maybeDiscoverMark('Fishing', silent);
          this.state.stats.totalActions += 1;
          dirty = true;
          this.completeAction({ skill: 'fishing', targetId: fish.id, qty, perfect: qty > 1, xp: gainedXp }, silent);
        }
      } else if (act.type === 'firemaking') {
        const log = FIREMAKING_LOGS.find((l) => l.id === act.logId);
        if ((this.state.bank[log.itemId] || 0) < 1) {
          if (silent || !this.showingResult?.(act)) {
            this.state.activeActivity = null;
            dirty = true;
          }
        } else {
          act.duration = this.getActionDuration('firemaking', log.id);
          act.elapsed += dt;
          if (act.elapsed >= act.duration) {
            act.elapsed -= act.duration;
            this.consumeIngredients({ [log.itemId]: 1 }, 'firemaking');
            if (Math.random() < 0.40) this.grantItem('coal_ore', 1, silent, offlineSummary);
            const bonBonus = this.state.bonfire ? this.state.bonfire.bonus : 0;
            const xp = Math.round(log.xp * (1 + bonBonus));
            const gainedXp = this.addXp('firemaking', xp, silent, offlineSummary);
            this.addMasteryXp('firemaking', log.id, 12 + log.level);
            this.maybeDiscoverMark('Firemaking', silent);
            this.state.stats.totalActions += 1;
            dirty = true;
            this.completeAction({ skill: 'firemaking', targetId: log.id, qty: 1, xp: gainedXp }, silent);
          }
        }
      } else if (act.type === 'cooking') {
        const rec = COOKING_RECIPES.find((c) => c.id === act.recipeId);
        if (!this.hasIngredients(rec.ingredients)) {
          if (silent || !this.showingResult?.(act)) {
            this.state.activeActivity = null;
            dirty = true;
          }
        } else {
          act.duration = this.getActionDuration('cooking', rec.id);
          act.elapsed += dt;
          if (act.elapsed >= act.duration) {
            act.elapsed -= act.duration;
            this.consumeIngredients(rec.ingredients, 'cooking');
            const burnt = Math.random() < this.getCookingBurnChance(rec);
            const raw = Object.keys(rec.ingredients);
            const seafood = raw.length === 1 && FISH_LIST.some(fish => fish.itemId === raw[0]);
            const outId = burnt ? (seafood ? 'burnt_fish' : 'burnt_food') : rec.itemId;
            const qty = !burnt && Math.random() < this.getDoubleChance('cooking', rec.id) ? 2 : 1;
            this.grantItem(outId, qty, silent, offlineSummary);
            const xp = burnt ? Math.round(rec.xp * 0.25) : rec.xp;
            const gainedXp = this.addXp('cooking', xp, silent, offlineSummary);
            this.addMasteryXp('cooking', rec.id, 12 + rec.level);
            this.maybeDiscoverMark('Cooking', silent);
            this.state.stats.totalActions += 1;
            dirty = true;
            this.completeAction({ skill: 'cooking', targetId: rec.id, outId, qty, xp: gainedXp, perfect: !burnt && qty > 1, burnt }, silent);
          }
        }
      } else if (['smithing', 'fletching', 'crafting', 'runecrafting', 'herblore', 'summoning'].includes(act.type)) {
        const table = {
          smithing: SMITHING_RECIPES,
          fletching: FLETCHING_RECIPES,
          crafting: CRAFTING_RECIPES,
          runecrafting: RUNECRAFTING_RECIPES,
          herblore: HERBLORE_POTIONS,
          summoning: SUMMONING_FAMILIARS,
        }[act.type];
        const rec = table.find((r) => r.id === act.recipeId);
        if (!rec || !this.hasIngredients(rec.ingredients)) {
          if (silent || !this.showingResult?.(act)) {
            this.state.activeActivity = null;
            dirty = true;
          }
        } else {
          act.duration = this.getActionDuration(act.type, rec.id);
          act.elapsed += dt;
          if (act.elapsed >= act.duration) {
            act.elapsed -= act.duration;
            this.consumeIngredients(rec.ingredients, act.type);
            const mult = Math.random() < this.getDoubleChance(act.type, rec.id) ? 2 : 1;
            const qty = (rec.qty || 1) * mult + this.perk(act.type, 'rune');
            this.grantItem(rec.itemId, qty, silent, offlineSummary);
            const gainedXp = this.addXp(act.type, rec.xp, silent, offlineSummary);
            this.addMasteryXp(act.type, rec.id, 14 + rec.level);
            this.maybeDiscoverMark(SKILLS_META[act.type].name, silent);
            this.state.stats.totalActions += 1;
            dirty = true;
            this.completeAction({ skill: act.type, targetId: rec.id, qty, perfect: mult > 1, xp: gainedXp }, silent);
          }
        }
      } else if (act.type === 'thieving') {
        const npc = THIEVING_NPCS.find((n) => n.id === act.npcId);
        act.duration = this.getActionDuration('thieving', npc.id);
        act.elapsed += dt;
        if (act.elapsed >= act.duration) {
          act.elapsed -= act.duration;
          const stealth = this.perk('thieving', 'stealth') + this.getSkillLevel('thieving') * 4 + this.getMasteryLevel(`thieving:${npc.id}`) * 2 + 100;
          const successRate = Math.max(0.35, Math.min(0.98, stealth / (stealth + npc.perception * 0.45)));
          if (Math.random() < successRate) {
            const gp = this.perk('thieving', 'loot') + npc.gpMin + Math.floor(Math.random() * (npc.gpMax - npc.gpMin + 1));
            this.state.gp += gp;
            if (offlineSummary) offlineSummary.gp += gp;
            const rare = npc.uniqueDrop && Math.random() < 0.08 && this.grantItem(npc.uniqueDrop, 1, silent, offlineSummary)
              ? npc.uniqueDrop : null;
            const gainedXp = this.addXp('thieving', npc.xp, silent, offlineSummary);
            this.addMasteryXp('thieving', npc.id, 14 + npc.level);
            this.maybeDiscoverMark('Thieving', silent);
            this.completeAction({ skill: 'thieving', targetId: npc.id, qty: gp, rare, xp: gainedXp }, silent);
          } else {
            const dmg = Math.max(1, Math.round(npc.maxHit * 0.15));
            this.state.playerHp = Math.max(1, this.state.playerHp - dmg);
            if (!silent) this.emit('theft_failed', npc.id);
            if (!silent) this.emit('toast', { text: `Caught by ${npc.name}! (-${dmg} HP)`, kind: 'warn' });
          }
          dirty = true;
        }
      } else if (act.type === 'astrology') {
        const c = ASTROLOGY_CONSTELLATIONS.find((x) => x.id === act.constId);
        act.duration = this.getActionDuration('astrology', c.id);
        act.elapsed += dt;
        if (act.elapsed >= act.duration) {
          act.elapsed -= act.duration;
          const gainedXp = this.addXp('astrology', c.xp, silent, offlineSummary);
          this.addMasteryXp('astrology', c.id, 12 + c.level);
          const dust = Math.random() < 0.35 ? 2 + this.perk('astrology', 'dust') : 0;
          const goldenDust = Math.random() < 0.12 ? 1 : 0;
          this.state.stardust += dust;
          this.state.goldenStardust += goldenDust;
          this.maybeDiscoverMark('Astrology', silent);
          dirty = true;
          this.completeAction({ skill: 'astrology', targetId: c.id, qty: 1, dust, goldenDust, xp: gainedXp }, silent);
        }
      } else if (act.type === 'agility') {
        const obs = AGILITY_OBSTACLES.find((o) => o.id === act.obsId);
        act.elapsed += dt;
        if (act.elapsed >= act.duration) {
          act.elapsed -= act.duration;
          if (obs) {
            const raceGp = obs.gp + this.perk('agility', 'race');
            this.state.gp += raceGp;
            if (offlineSummary) offlineSummary.gp += raceGp;
            const gainedXp = this.addXp('agility', obs.xp, silent, offlineSummary);
            this.addMasteryXp('agility', obs.id, 12 + obs.level);
            this.completeAction({ skill: 'agility', targetId: obs.id, qty: raceGp, xp: gainedXp }, silent);
          }
          const built = this.state.agilityCourse.filter(Boolean);
          if (built.length > 0) {
            act.stepIdx = (act.stepIdx + 1) % built.length;
            act.obsId = built[act.stepIdx];
            const nextObs = AGILITY_OBSTACLES.find((o) => o.id === act.obsId);
            act.duration = nextObs ? nextObs.interval : 4.0;
          }
          dirty = true;
        }
      } else if (act.type === 'combat' && this.state.combat) {
        if (this.tickCombat(dt, silent, offlineSummary)) dirty = true;
      }
    }

    if (!silent) {
      this.saveAccumulator += dt;
      if (this.saveAccumulator >= 15) {
        this.saveAccumulator = 0;
        this.save();
      }
      if (dirty) this.emit('state_changed');
      else this.emit('bars_tick');
    }
  }

  tickCombat(dt, silent, offlineSummary) {
    const c = this.state.combat;
    const monster = MONSTERS.find((m) => m.id === c.monsterId);
    if (!monster) return false;
    let dirty = false;

    if (c.respawning) {
      c.respawnTimer -= dt;
      if (c.respawnTimer <= 0) {
        c.respawning = false;
        c.respawnTimer = 0;
        c.enemyHp = monster.maxHp;
        c.enemyMaxHp = monster.maxHp;
        c.playerTimer = 0;
        c.enemyTimer = 0;
        dirty = true;
      }
      return dirty;
    }

    const pStats = this.getCombatStats();
    const tri = this.getCombatTriangleMod(pStats.combatType, monster.attackStyle);

    c.playerTimer += dt;
    c.enemyTimer += dt;

    if (c.playerTimer >= pStats.attackSpeed) {
      c.playerTimer -= pStats.attackSpeed;

      // Consume runes if magic
      let magicOk = true;
      if (pStats.combatType === 'magic') {
        const spell = SPELLS.find((s) => s.id === this.state.activeSpell);
        if (spell && this.hasIngredients(spell.runes)) {
          this.consumeIngredients(spell.runes);
        } else {
          magicOk = false;
        }
      }

      const enemyDefRating = (monster.level + 8) * 64;
      const hitChance = Math.max(0.28, Math.min(0.96, pStats.accuracyRating / (pStats.accuracyRating + enemyDefRating * 0.65)));
      const hit = Math.random() < hitChance;
      const effMaxHit = Math.max(2, Math.round((magicOk ? pStats.maxHit : 6) * tri.dmgMult));
      const dmg = hit ? Math.max(1, Math.floor(Math.random() * effMaxHit) + 1) : 0;

      // Prayer drain & XP
      if (this.state.activePrayers.length > 0) {
        if (this.state.prayerPoints > 0) {
          this.state.prayerPoints = Math.max(0, this.state.prayerPoints - this.state.activePrayers.length);
          this.addXp('prayer', Math.max(1, Math.round(dmg * 0.25)), silent, offlineSummary);
        } else {
          this.state.activePrayers = [];
        }
      }

      c.enemyHp = Math.max(0, c.enemyHp - dmg);
      if (dmg > 0) {
        const mainSkill = pStats.combatType === 'ranged' ? 'ranged' : (pStats.combatType === 'magic' ? 'magic' : this.state.combatStyle);
        this.addXp(mainSkill, Math.round(dmg * 4), silent, offlineSummary);
        this.addXp('hitpoints', Math.round(dmg * 1.33), silent, offlineSummary);
      }

      if (!silent) this.emit('combat_hit', { attacker: 'player', damage: dmg, critical: dmg === effMaxHit, combatType: pStats.combatType, lethal: c.enemyHp === 0 });
      dirty = true;

      if (c.enemyHp <= 0) {
        this.handleMonsterDefeated(monster, silent, offlineSummary);
        return true;
      }
    }

    if (c.enemyTimer >= monster.attackSpeed && c.enemyHp > 0) {
      c.enemyTimer -= monster.attackSpeed;
      const enemyAtkRating = (monster.level + 8) * 64;
      const hitChance = Math.max(0.12, Math.min(0.9, enemyAtkRating / (enemyAtkRating + pStats.defenceRating * 0.85)));
      const hit = Math.random() < hitChance;
      let dmg = hit ? Math.max(1, Math.floor(Math.random() * monster.maxHit) + 1) : 0;
      const effDr = Math.max(0, Math.min(0.85, pStats.damageReduction + tri.drOffset));
      if (dmg > 0) dmg = Math.max(1, Math.round(dmg * (1 - effDr)));

      this.state.playerHp = Math.max(0, this.state.playerHp - dmg);
      if (!silent) this.emit('combat_hit', { attacker: 'enemy', damage: dmg });
      dirty = true;

      if (this.state.playerHp > 0 && this.state.upgrades.autoEatTier > 0) {
        const tierObj = SHOP_UPGRADES.autoEat[this.state.upgrades.autoEatTier - 1];
        if (tierObj && this.state.playerHp < this.getPlayerMaxHp() * tierObj.threshold) {
          this.eatFood(this.state.selectedFoodId, true, silent);
        }
      }

      if (this.state.playerHp <= 0) {
        this.state.playerHp = this.getPlayerMaxHp();
        this.state.activeActivity = null;
        this.state.combat = null;
        if (!silent) this.emit('toast', { text: 'Defeated! You retreated safely to camp.', kind: 'warn', cue: 'death' });
        return true;
      }
    }
    return dirty;
  }

  handleMonsterDefeated(monster, silent, offlineSummary) {
    this.advanceQuest('kill', 1, silent);
    const c = this.state.combat;
    this.state.stats.totalKills += 1;

    const agi = this.getAgilityBonuses();
    const rawGp = monster.gpMin + Math.floor(Math.random() * (Math.max(0, monster.gpMax - monster.gpMin) + 1));
    const gpEarned = this.perk('combat', 'bounty') + Math.round(rawGp * (1 + agi.gpMult));
    this.state.gp += gpEarned;

    if (monster.boneId && ITEMS[monster.boneId]) {
      this.grantItem(monster.boneId, 1, silent, offlineSummary);
    }

    // Slayer Task check
    if (this.state.slayerTask && this.state.slayerTask.monsterId === monster.id) {
      this.state.slayerTask.remaining -= 1;
      const sc = Math.max(2, Math.round(monster.level * 0.8));
      this.state.slayerCoins += sc;
      this.addXp('slayer', Math.max(10, monster.maxHp * 0.4), silent, offlineSummary);
      if (this.state.slayerTask.remaining <= 0) {
        const bonusSc = 15 + monster.level;
        this.state.slayerCoins += bonusSc;
        if (!silent) this.emit('toast', { text: `Slayer Task Complete! +${bonusSc} Slayer Coins!`, kind: 'gp' });
        this.state.slayerTask = null;
        if (this.state.autoSlayer) this.rollSlayerTask('easy');
      }
    }

    if (offlineSummary) {
      offlineSummary.kills += 1;
      offlineSummary.gp += gpEarned;
    }

    // Dungeon wave progression
    if (c.dungeonId) {
      const dg = DUNGEONS.find((d) => d.id === c.dungeonId);
      if (dg && c.waveIdx + 1 < dg.monsterIds.length) {
        c.waveIdx += 1;
        c.monsterId = dg.monsterIds[c.waveIdx];
        const nextMon = MONSTERS.find((m) => m.id === c.monsterId);
        this.state.activeActivity.monsterId = c.monsterId;
        c.enemyHp = nextMon ? nextMon.maxHp : 50;
        c.enemyMaxHp = c.enemyHp;
        c.playerTimer = 0;
        c.enemyTimer = 0;
        if (!silent) this.emit('enemy_defeated', { monster, gpEarned });
        return;
      } else if (dg) {
        // Dungeon cleared!
        this.state.dungeonCounts[dg.id] = (this.state.dungeonCounts[dg.id] || 0) + 1;
        this.state.stats.totalDungeons += 1;
        if (dg.rewardItemId) this.grantItem(dg.rewardItemId, 1, silent, offlineSummary);
        if (!silent) this.emit('toast', { text: `${dg.name} Cleared! Received ${ITEMS[dg.rewardItemId]?.name || 'Loot'}!`, kind: 'levelup' });
        // Restart dungeon loop automatically
        c.waveIdx = 0;
        c.monsterId = dg.monsterIds[0];
        const firstMon = MONSTERS.find((m) => m.id === c.monsterId);
        this.state.activeActivity.monsterId = c.monsterId;
        c.enemyHp = firstMon ? firstMon.maxHp : 50;
        c.enemyMaxHp = c.enemyHp;
        c.respawning = true;
        c.respawnTimer = 2.0;
        if (!silent) this.emit('enemy_defeated', { monster, gpEarned });
        return;
      }
    }

    c.respawning = true;
    c.respawnTimer = 2.0;
    if (!silent) this.emit('enemy_defeated', { monster, gpEarned });
  }

  save(forceBackup = false) {
    if (!this.store || this.loadingSave || (this.store.damaged && !forceBackup)) return false;
    return this.store.write(this.state, forceBackup);
  }

  listBackups() {
    return this.store?.backups() || [];
  }

  loadForAccount(account, saveKey) {
    this.store?.close();
    this.saveKey = saveKey;
    this.accountRole = account?.role === 'admin' ? 'admin' : 'player';
    const store = this.store = new SaveStore(saveKey, (kind, message) =>
      this.emit('save_status', {kind, message}));
    const fresh = createInitialState();
    fresh.accountCreated = true;
    fresh.playerName = account.username;
    fresh.difficulty = DIFFICULTY_MODES[account.difficulty] ? account.difficulty : 'medium';
    this.state = fresh;
    let summary = null;
    try {
      store.raw = localStorage.getItem(saveKey);
      const backups = this.listBackups();
      if (store.raw !== null) {
        try { store.previousTime = Math.min(Date.now(), parseSave(store.raw).lastSavedAt || 0); }
        catch { store.damaged = true; }
      }
      if (store.raw === null && !backups.length) {
        this.save();
      } else {
        let restored = false;
        for (const raw of [store.raw, ...backups.map(b => b.raw)]) {
          if (raw === null) continue;
          try {
            this.loadingSave = true;
            summary = this.applyLoadedData(parseSave(raw));
            restored = true;
            break;
          } catch {
            this.state = fresh;
            store.damaged = true;
          } finally {
            this.loadingSave = false;
          }
        }
        if (!restored) {
          store.report('corrupt','Cannot read this save. The original is untouched. Import a valid save to resume saving.');
        } else if (store.damaged || store.raw === null) {
          if (this.save(true)) store.report('recovered','Recovered the latest readable backup.');
        } else if (summary || this.state.lastSavedAt !== JSON.parse(store.raw).lastSavedAt) this.save();
        else store.report('saved','Loaded on this device');
      }
    } catch {
      store.report('error','Browser storage is unavailable. Progress cannot be saved. Reload after restoring access.');
    }
    this.emit('equipment_changed');
    this.emit('state_changed');
    return summary;
  }

  unloadForLogout() {
    this.save();
    this.store?.close();
    this.store = null;
    this.saveKey = null;
    this.accountRole = 'player';
    this.state = createInitialState();
    this.emit('save_status', {kind:'logout'});
    this.emit('equipment_changed');
    this.emit('state_changed');
  }

  load() {
    if (!this.store || this.store.blocked || this.store.damaged || !this.store.raw) return null;
    return this.applyLoadedData(parseSave(this.store.raw));
  }

  applyLoadedData(parsed) {
    const fresh = createInitialState();
    this.state = {
      ...fresh,
      ...parsed,
      holidays: parsed.holidays && typeof parsed.holidays==='object' && !Array.isArray(parsed.holidays) ? {...parsed.holidays} : {},
      friendships: loadFriends(parsed.friendships),
      accountCreated: true,
      difficulty: DIFFICULTY_MODES[parsed.difficulty] ? parsed.difficulty : 'medium',
      skills: { ...fresh.skills, ...(parsed.skills || {}) },
      mastery: { ...(parsed.mastery || {}) },
      masteryPool: { ...(parsed.masteryPool || {}) },
      bank: { ...(parsed.bank || {}) },
      quiverQty: parsed.equipment?.quiver ? parsed.quiverQty || 1 : 0,
      equipment: { ...fresh.equipment, ...(parsed.equipment || {}) },
      upgrades: { ...fresh.upgrades, ...(parsed.upgrades || {}) },
      agilityCourse: fresh.agilityCourse.map((_, i) => parsed.agilityCourse?.[i] ?? null),
      miningRocks: { ...fresh.miningRocks, ...(parsed.miningRocks || {}) },
      township: { ...fresh.township, ...(parsed.township || {}) },
      stats: { ...fresh.stats, ...(parsed.stats || {}) },
      stationStock: Object.fromEntries(Object.keys(fresh.skills).map(id =>
        [id, Math.min(5,Math.max(0,Math.floor(Number(parsed.stationStock?.[id]) || 0)))])),
    };
    if (!this.isAdminAuthorized()) {
      this.state.isAdmin = false;
    }

    const now = Date.now();
    // Return fish previously misclassified as rings and weapons, even if the bank is full.
    for (const slot of ['ring', 'weapon']) {
      const id = this.state.equipment[slot];
      if (['food', 'raw_fish'].includes(ITEMS[id]?.category)) {
        this.state.equipment[slot] = null;
        this.state.bank[id] = (this.state.bank[id] || 0) + 1;
      }
    }
    const elapsed = (now - (parsed.lastSavedAt || now)) / 1000;
    if (elapsed < 1) return null;
    const training = Boolean(this.state.activeActivity);
    const summary = this.catchUp(elapsed, parsed.lastSavedAt);
    this.state.lastSavedAt = now;
    return training && elapsed >= 15 ? summary : null;
  }

  // Use the same bounded simulation for a suspended tab and a restored account.
  catchUp(seconds, start) {
    const duration = Math.min(8 * 3600, Math.max(0, seconds));
    const summary = { elapsedSec: Math.floor(duration), gp: 0, xp: 0, kills: 0, items: {} };
    const pending = this.state.township.pendingGp;
    try {
      for (let elapsed = 0; elapsed < duration;) {
        const step = Math.min(.5, duration - elapsed);
        elapsed += step;
        this.offlineAt = start + elapsed * 1000;
        this.tick(step, true, summary);
      }
    } finally {
      this.offlineAt = null;
    }
    summary.taxes = this.state.township.pendingGp - pending;
    return summary;
  }

  exportSave() {
    this.save();
    return JSON.stringify(this.state);
  }

  replaceSave(parsed) {
    const old = this.state;
    if (old.tradeEscrow) throw new Error('Resolve the pending trade before replacing this save.');
    parsed.tradeEscrow = null;
    parsed.tradeReceipts = old.tradeReceipts || [];
    try {
      this.loadingSave = true;
      this.applyLoadedData(parsed);
      this.loadingSave = false;
      if (this.store && !this.save(true)) throw new Error('Could not persist replacement');
    } catch (error) {
      this.state = old;
      throw error;
    } finally {
      this.loadingSave = false;
    }
    this.emit('equipment_changed');
    this.emit('state_changed');
    return true;
  }

  importSave(jsonStr) {
    return this.replaceSave(parseSave(jsonStr));
  }

  resetSave(newDifficulty = null) {
    const fresh = createInitialState();
    fresh.playerName = this.state.playerName || 'Adventurer';
    fresh.difficulty = DIFFICULTY_MODES[newDifficulty] ? newDifficulty : this.state.difficulty || 'medium';
    try { return this.replaceSave(fresh); } catch { return false; }
  }
}
