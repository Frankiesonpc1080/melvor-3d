import * as D from '../data/gameData.js';

const targets = {
  mining: [D.MINING_ORES, 'oreId', 'Mining'],
  fishing: [D.FISH_LIST, 'fishId', 'Fishing for'],
  firemaking: [D.FIREMAKING_LOGS, 'logId', 'Burning'],
  cooking: [D.COOKING_RECIPES, 'recipeId', 'Cooking'],
  smithing: [D.SMITHING_RECIPES, 'recipeId', 'Smithing'],
  crafting: [D.CRAFTING_RECIPES, 'recipeId', 'Crafting'],
  fletching: [D.FLETCHING_RECIPES, 'recipeId', 'Fletching'],
  herblore: [D.HERBLORE_POTIONS, 'recipeId', 'Brewing'],
  runecrafting: [D.RUNECRAFTING_RECIPES, 'recipeId', 'Runecrafting'],
  summoning: [D.SUMMONING_FAMILIARS, 'recipeId', 'Summoning'],
  astrology: [D.ASTROLOGY_CONSTELLATIONS, 'constId', 'Studying'],
  agility: [D.AGILITY_OBSTACLES, 'obsId', 'Training on'],
  thieving: [D.THIEVING_NPCS, 'npcId', 'Pickpocketing'],
  township: [D.TOWNSHIP_BUILDINGS, 'buildingId', 'Building'],
  farming: [D.FARMING_CROPS, 'cropId', 'Harvesting'],
};
const play = {
  throw: 'Throwing a snowball', snowman: 'Building a snowman', angel: 'Making a snow angel',
  skate: 'Ice skating', sled: 'Sledding', dance: 'Festival dancing', camp: 'Campfire supper',
  market: 'Visiting the Christmas market', swing: 'Swinging', slide: 'Sliding',
  seesaw: 'Riding the seesaw', hopscotch: 'Playing hopscotch',
};
const name = (table, id) => table.find(row => row.id === id)?.name;

function describe(act, combat) {
  if (act.play) return play[act.play] || 'Playing';
  if (act.pet) return 'Stroking a ' + act.pet.kind;
  if (act.type === 'combat') {
    const enemy = name(D.MONSTERS, combat?.monsterId ?? act.monsterId) || 'monster';
    if (combat?.respawning) return 'Waiting for ' + enemy;
    return 'Fighting ' + enemy + (combat?.enemyMaxHp ? ' · ' + combat.enemyHp + '/' + combat.enemyMaxHp + ' HP' : '');
  }
  if (act.type === 'woodcutting') return 'Chopping ' + act.trees.map(t => name(D.TREES, t.id)).join(' & ');
  if (act.type === 'prayer') return D.ITEMS[act.propId] ? 'Offering ' + D.ITEMS[act.propId].name : 'Praying';
  const target = targets[act.type];
  const label = target && name(target[0], act[target[1]]);
  if (!label) return D.SKILLS_META[act.type]?.name || 'Exploring';
  const verb = act.plant ? 'Planting' : act.building ? 'Building' : act.bonfire ? 'Lighting a bonfire with' : target[2];
  return verb + ' ' + label;
}

export function peerDetail(sc, game) {
  const act = sc.cue || game.state.activeActivity;
  if (!act) return sc.hero.isMoving ? 'Exploring the island' : 'Idle';
  return (sc.hero.isMoving ? 'On the way · ' : '') + describe(act, game.state.combat);
}
