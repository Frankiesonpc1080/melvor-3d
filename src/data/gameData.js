import { WIKI_DATA } from './wikiData.js';

export const MAX_LEVEL = 120;

export const ADMIN_ALLOWED_NAMES = ['frankiesonpc1080', 'frankie', 'berty', 'brett0x0'];

export const DIFFICULTY_MODES = {
  easy: {
    id: 'easy',
    name: 'Easy',
    short: 'Easy 3×',
    xpMult: 3.0,
    masteryMult: 2.0,
    color: '#22c55e',
    desc: 'Fast progression — 3× Skill XP & 2× Mastery XP',
  },
  medium: {
    id: 'medium',
    name: 'Medium',
    short: 'Med 1×',
    xpMult: 1.0,
    masteryMult: 1.0,
    color: '#f59e0b',
    desc: 'Balanced Melvor rates — 1× Skill XP & 1× Mastery XP',
  },
  hard: {
    id: 'hard',
    name: 'Hard',
    short: 'Hard 0.5×',
    xpMult: 0.5,
    masteryMult: 0.75,
    color: '#ef4444',
    desc: 'Hardcore grind — 0.5× Skill XP & 0.75× Mastery XP',
  },
};

export const XP_TABLE = (() => {
  const table = [0, 0];
  let points = 0;
  for (let lvl = 1; lvl < MAX_LEVEL; lvl++) {
    points += Math.floor(lvl + 300 * Math.pow(2, lvl / 7));
    table.push(Math.floor(points / 4));
  }
  return table;
})();

export function xpForLevel(level) {
  const clamped = Math.max(1, Math.min(MAX_LEVEL, level));
  return XP_TABLE[clamped];
}

export function levelForXp(xp) {
  for (let lvl = MAX_LEVEL; lvl >= 1; lvl--) {
    if (xp >= XP_TABLE[lvl]) return lvl;
  }
  return 1;
}

export const TIER_COLORS = {
  bronze: '#cd7f32',
  iron: '#9ca3af',
  steel: '#cbd5e1',
  mithril: '#3b82f6',
  adamant: '#10b981',
  rune: '#06b6d4',
  dragon: '#dc2626',
  ancient: '#a855f7',
};

export const SKILLS_META = {
  // Combat (8)
  attack:       { id: 'attack',       name: 'Attack',       category: 'combat',    zone: 'combat',       color: '#ef4444', iconKey: 'sword' },
  strength:     { id: 'strength',     name: 'Strength',     category: 'combat',    zone: 'combat',       color: '#f97316', iconKey: 'strength' },
  defence:      { id: 'defence',      name: 'Defence',      category: 'combat',    zone: 'combat',       color: '#60a5fa', iconKey: 'shield' },
  hitpoints:    { id: 'hitpoints',    name: 'Hitpoints',    category: 'combat',    zone: 'combat',       color: '#ec4899', iconKey: 'heart' },
  ranged:       { id: 'ranged',       name: 'Ranged',       category: 'combat',    zone: 'combat',       color: '#22c55e', iconKey: 'bow' },
  magic:        { id: 'magic',        name: 'Magic',        category: 'combat',    zone: 'combat',       color: '#a855f7', iconKey: 'magic' },
  prayer:       { id: 'prayer',       name: 'Prayer',       category: 'combat',    zone: 'prayer',       color: '#fde047', iconKey: 'prayer' },
  slayer:       { id: 'slayer',       name: 'Slayer',       category: 'combat',    zone: 'combat',       color: '#cbd5e1', iconKey: 'skull' },
  // Gathering (4 + Thieving/Farming)
  woodcutting:  { id: 'woodcutting',  name: 'Woodcutting',  category: 'gathering', zone: 'woodcutting',  color: '#22c55e', iconKey: 'axe' },
  fishing:      { id: 'fishing',      name: 'Fishing',      category: 'gathering', zone: 'fishing',      color: '#38bdf8', iconKey: 'fish' },
  mining:       { id: 'mining',       name: 'Mining',       category: 'gathering', zone: 'mining',       color: '#f59e0b', iconKey: 'pickaxe' },
  thieving:     { id: 'thieving',     name: 'Thieving',     category: 'gathering', zone: 'thieving',     color: '#a78bfa', iconKey: 'thieving' },
  farming:      { id: 'farming',      name: 'Farming',      category: 'gathering', zone: 'farming',      color: '#84cc16', iconKey: 'farming' },
  // Artisan (7)
  firemaking:   { id: 'firemaking',   name: 'Firemaking',   category: 'artisan',   zone: 'firemaking',   color: '#f97316', iconKey: 'fire' },
  cooking:      { id: 'cooking',      name: 'Cooking',      category: 'artisan',   zone: 'cooking',      color: '#fb923c', iconKey: 'cooking' },
  smithing:     { id: 'smithing',     name: 'Smithing',     category: 'artisan',   zone: 'smithing',     color: '#94a3b8', iconKey: 'anvil' },
  fletching:    { id: 'fletching',    name: 'Fletching',    category: 'artisan',   zone: 'fletching',    color: '#10b981', iconKey: 'arrow' },
  crafting:     { id: 'crafting',     name: 'Crafting',     category: 'artisan',   zone: 'crafting',     color: '#eab308', iconKey: 'gem' },
  runecrafting: { id: 'runecrafting', name: 'Runecrafting', category: 'artisan',   zone: 'runecrafting', color: '#818cf8', iconKey: 'rune' },
  herblore:     { id: 'herblore',     name: 'Herblore',     category: 'artisan',   zone: 'herblore',     color: '#34d399', iconKey: 'potion' },
  // Support / Passive (4)
  agility:      { id: 'agility',      name: 'Agility',      category: 'support',   zone: 'agility',      color: '#38bdf8', iconKey: 'agility' },
  summoning:    { id: 'summoning',    name: 'Summoning',    category: 'support',   zone: 'summoning',    color: '#fb7185', iconKey: 'summoning' },
  astrology:    { id: 'astrology',    name: 'Astrology',    category: 'support',   zone: 'astrology',    color: '#c084fc', iconKey: 'star' },
  township:     { id: 'township',     name: 'Township',     category: 'support',   zone: 'township',     color: '#fbbf24', iconKey: 'town' },
};

export const TREES = WIKI_DATA.trees;
export const MINING_ORES = WIKI_DATA.ores;
export const MINING_GEMS = WIKI_DATA.gems;
export const FISHING_AREAS = WIKI_DATA.fishingAreas;
export const FISH_LIST = WIKI_DATA.fish;
export const FIREMAKING_LOGS = WIKI_DATA.firemakingLogs;
export const COOKING_RECIPES = WIKI_DATA.cookingRecipes;
export const SMITHING_RECIPES = WIKI_DATA.smithingRecipes;
export const FLETCHING_RECIPES = WIKI_DATA.fletchingRecipes;
export const CRAFTING_RECIPES = WIKI_DATA.craftingRecipes;
export const RUNECRAFTING_RECIPES = WIKI_DATA.runecraftingRecipes;
export const HERBLORE_POTIONS = WIKI_DATA.herblorePotions;
export const THIEVING_NPCS = WIKI_DATA.thievingNpcs;
export const FARMING_CROPS = WIKI_DATA.farmingCrops;
export const AGILITY_OBSTACLES = WIKI_DATA.agilityObstacles;
export const SUMMONING_FAMILIARS = WIKI_DATA.summoningFamiliars;
export const ASTROLOGY_CONSTELLATIONS = WIKI_DATA.astrologyConstellations;
export const PRAYERS = WIKI_DATA.prayers;
export const BONES = WIKI_DATA.bones;
export const SPELLS = WIKI_DATA.spells;
export const MONSTERS = WIKI_DATA.monsters;
export const COMBAT_AREAS = WIKI_DATA.combatAreas;
export const SLAYER_AREAS = WIKI_DATA.slayerAreas;
export const DUNGEONS = WIKI_DATA.dungeons;
export const TOWNSHIP_BUILDINGS = WIKI_DATA.townshipBuildings;

// Merge Wiki Items with essential extra items & ensure every referenced ingredient exists
export const ITEMS = {
  ...WIKI_DATA.items,
  burnt_food: { id: 'burnt_food', name: 'Burnt Food', category: 'loot', value: 1 },
  burnt_fish: { id: 'burnt_fish', name: 'Burnt Fish', category: 'loot', value: 1 },
  feathers: { id: 'feathers', name: 'Feathers', category: 'ingredient', value: 3 },
  bowstring: { id: 'bowstring', name: 'Bowstring', category: 'ingredient', value: 6 },
  leather: { id: 'leather', name: 'Leather', category: 'ingredient', value: 15 },
  green_dragonhide: { id: 'green_dragonhide', name: 'Green Dragonhide', category: 'ingredient', value: 60 },
  blue_dragonhide: { id: 'blue_dragonhide', name: 'Blue Dragonhide', category: 'ingredient', value: 90 },
  red_dragonhide: { id: 'red_dragonhide', name: 'Red Dragonhide', category: 'ingredient', value: 130 },
  black_dragonhide: { id: 'black_dragonhide', name: 'Black Dragonhide', category: 'ingredient', value: 180 },
  mirror_shield: {
    id: 'mirror_shield',
    name: 'Mirror Shield',
    category: 'equipment',
    slot: 'shield',
    tier: 'steel',
    tierColor: '#e2e8f0',
    reqLevel: 10,
    defenceBonus: 14,
    damageReduction: 0.03,
    value: 1500,
  },
  slayer_helmet: {
    id: 'slayer_helmet',
    name: 'Slayer Helmet',
    category: 'equipment',
    slot: 'helmet',
    tier: 'ancient',
    tierColor: '#475569',
    reqLevel: 20,
    defenceBonus: 22,
    attackBonus: 12,
    rangedBonus: 12,
    magicBonus: 12,
    damageReduction: 0.05,
    value: 5000,
  },
  max_skillcape: {
    id: 'max_skillcape',
    name: 'Max Skillcape',
    category: 'equipment',
    slot: 'cape',
    tier: 'ancient',
    tierColor: '#f59e0b',
    reqLevel: 99,
    attackBonus: 20,
    strengthBonus: 20,
    defenceBonus: 35,
    rangedBonus: 20,
    magicBonus: 20,
    damageReduction: 0.06,
    value: 500000,
  },
};

// The imported equipment matcher picked up "ring" in herring and "sword" in swordfish.
for (const id of ['raw_herring', 'herring', 'raw_swordfish', 'swordfish']) {
  const { name, value, heal } = ITEMS[id];
  ITEMS[id] = heal ? { id, name, value, category: 'food', heal } : { id, name, value, category: 'raw_fish' };
}

export const MASTERY_CHECKPOINTS = [
  { pct: 10, label: '+5% Mastery XP', bonus: 'masteryXp' },
  { pct: 25, label: '+5% Resource Preservation', bonus: 'preserve' },
  { pct: 50, label: '-5% Skill Interval', bonus: 'speed' },
  { pct: 95, label: '+5% Double Items', bonus: 'double' },
];

export const SHOP_UPGRADES = {
  axes: [
    { tier: 1, name: 'Iron Axe',    cost: 120,    speedBonus: 0.10, color: TIER_COLORS.iron,    desc: '+10% Woodcutting speed' },
    { tier: 2, name: 'Steel Axe',   cost: 550,    speedBonus: 0.18, color: TIER_COLORS.steel,   desc: '+18% Woodcutting speed' },
    { tier: 3, name: 'Mithril Axe', cost: 2400,   speedBonus: 0.26, color: TIER_COLORS.mithril, desc: '+26% Woodcutting speed' },
    { tier: 4, name: 'Adamant Axe', cost: 9500,   speedBonus: 0.34, color: TIER_COLORS.adamant, desc: '+34% Woodcutting speed' },
    { tier: 5, name: 'Rune Axe',    cost: 32000,  speedBonus: 0.42, color: TIER_COLORS.rune,    desc: '+42% Woodcutting speed' },
    { tier: 6, name: 'Dragon Axe',  cost: 125000, speedBonus: 0.50, color: TIER_COLORS.dragon,  desc: '+50% Woodcutting speed' },
  ],
  pickaxes: [
    { tier: 1, name: 'Iron Pickaxe',    cost: 150,    speedBonus: 0.10, bonusHp: 1, color: TIER_COLORS.iron,    desc: '+10% Mining speed, +1 Rock HP' },
    { tier: 2, name: 'Steel Pickaxe',   cost: 650,    speedBonus: 0.18, bonusHp: 2, color: TIER_COLORS.steel,   desc: '+18% Mining speed, +2 Rock HP' },
    { tier: 3, name: 'Mithril Pickaxe', cost: 2800,   speedBonus: 0.26, bonusHp: 3, color: TIER_COLORS.mithril, desc: '+26% Mining speed, +3 Rock HP' },
    { tier: 4, name: 'Adamant Pickaxe', cost: 11000,  speedBonus: 0.34, bonusHp: 4, color: TIER_COLORS.adamant, desc: '+34% Mining speed, +4 Rock HP' },
    { tier: 5, name: 'Rune Pickaxe',    cost: 36000,  speedBonus: 0.42, bonusHp: 6, color: TIER_COLORS.rune,    desc: '+42% Mining speed, +6 Rock HP' },
    { tier: 6, name: 'Dragon Pickaxe',  cost: 140000, speedBonus: 0.50, bonusHp: 8, color: TIER_COLORS.dragon,  desc: '+50% Mining speed, +8 Rock HP' },
  ],
  rods: [
    { tier: 1, name: 'Oak Fishing Rod',    cost: 140,   speedBonus: 0.12, doubleChance: 0.05, desc: '+12% Fishing speed, 5% double catch' },
    { tier: 2, name: 'Willow Fishing Rod', cost: 700,   speedBonus: 0.24, doubleChance: 0.10, desc: '+24% Fishing speed, 10% double catch' },
    { tier: 3, name: 'Maple Fishing Rod',  cost: 3200,  speedBonus: 0.35, doubleChance: 0.15, desc: '+35% Fishing speed, 15% double catch' },
    { tier: 4, name: 'Dragon Fishing Rod', cost: 18000, speedBonus: 0.48, doubleChance: 0.22, desc: '+48% Fishing speed, 22% double catch' },
  ],
  fires: [
    { tier: 1, name: 'Oak Fire',     cost: 250,   speedBonus: 0.10, burnReduce: 0.06, desc: '+10% Cooking speed, -6% burn chance' },
    { tier: 2, name: 'Maple Range',  cost: 1800,  speedBonus: 0.22, burnReduce: 0.12, desc: '+22% Cooking speed, -12% burn chance' },
    { tier: 3, name: 'Magic Oven',   cost: 12000, speedBonus: 0.36, burnReduce: 0.20, desc: '+36% Cooking speed, -20% burn chance' },
  ],
  autoEat: [
    { tier: 1, name: 'Auto-Eat Tier I',   cost: 800,   threshold: 0.20, desc: 'Auto-eats food below 20% HP' },
    { tier: 2, name: 'Auto-Eat Tier II',  cost: 4500,  threshold: 0.30, desc: 'Auto-eats food below 30% HP' },
    { tier: 3, name: 'Auto-Eat Tier III', cost: 18000, threshold: 0.40, desc: 'Auto-eats food below 40% HP' },
  ],
  multiTreeCost: 1500,
  bankSlotCost: 400,
  materials: [
    { itemId: 'bowstring',             qty: 25, cost: 100, desc: 'Used to string Shortbows & Longbows' },
    { itemId: 'feathers',              qty: 50, cost: 120, desc: 'Used to fletch Arrows' },
    { itemId: 'leather',               qty: 10, cost: 140, desc: 'Used in Crafting armor' },
    { itemId: 'potato_seeds',          qty: 5,  cost: 40,  desc: 'Lv 1 Farming Allotment seed' },
    { itemId: 'garum_seeds',           qty: 5,  cost: 80,  desc: 'Lv 5 Farming Herb seed' },
    { itemId: 'oak_tree_seeds',        qty: 3,  cost: 150, desc: 'Lv 15 Farming Tree seed' },
    { itemId: 'summoning_shard_green',  qty: 25, cost: 250, desc: 'Required for Tier 1 Summoning Tablets' },
    { itemId: 'summoning_shard_silver', qty: 25, cost: 400, desc: 'Required for Tier 2 Summoning Tablets' },
    { itemId: 'summoning_shard_black',  qty: 25, cost: 600, desc: 'Required for Tier 3 Summoning Tablets' },
  ],
  slayerItems: [
    { id: 'slayer_resupply', name: 'Slayer Resupply Pack', costSC: 25,  kind: 'bundle', desc: '+15 Cooked Lobster & +30 Prayer Points' },
    { id: 'mirror_shield',   name: 'Mirror Shield',        costSC: 60,  kind: 'item',   itemId: 'mirror_shield', desc: 'Required for Strange Cave Slayer Area' },
    { id: 'slayer_helmet',   name: 'Slayer Helmet',        costSC: 250, kind: 'item',   itemId: 'slayer_helmet', desc: '+12 All Atk bonuses & 5% DR' },
  ],
};
