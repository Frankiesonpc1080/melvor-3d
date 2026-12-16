// Each bonus is read from the current save. Loading a save never reapplies a reward.
const pair = (first, second) =>
  [first, second].map(([name, description, effect, value], i) => ({
    points: i ? 80 : 30,
    name,
    description,
    effect,
    value,
  }));
export const perks = {
  firemaking: pair(
    ['Dry Kindling', '5% shorter Firemaking actions.', 'speed', 0.05],
    ['Lasting Embers', 'New bonfires last 25% longer.', 'bonfire', 0.25],
  ),
  cooking: pair(
    ['Steady Simmer', 'Burn chance drops by 5 percentage points.', 'burn', 0.05],
    ['Family Recipes', '10% more Cooking XP.', 'xp', 0.1],
  ),
  smithing: pair(
    ['Clean Cast', '5 extra percentage points of ingredient preservation in Smithing.', 'save', 0.05],
    ['Journeyman', '15% more Smithing mastery XP.', 'mastery', 0.15],
  ),
  fletching: pair(
    ['Feather Guide', '5% shorter Fletching actions.', 'speed', 0.05],
    ['Matched Pair', '8 extra percentage points of double Fletching output.', 'double', 0.08],
  ),
  crafting: pair(
    ['Fine Stitch', '8% more Crafting XP.', 'xp', 0.08],
    ['Offcuts', '10 extra percentage points of ingredient preservation in Crafting.', 'save', 0.1],
  ),
  shop: pair(
    ['Market Sample', 'One extra item in each material pack.', 'pack', 1],
    ['Market Regular', '10% off material packs, rounded to the nearest GP.', 'discount', 0.1],
  ),
  bank: pair(
    ['Fair Appraisal', '5% more GP from bank sales, rounded down.', 'sale', 0.05],
    ['Hidden Pockets', '15% more GP from opening containers.', 'chest', 0.15],
  ),
  thieving: pair(
    ['Soft Soles', 'Gain 15 stealth while Thieving.', 'stealth', 15],
    ['Loose Change', 'Earn 2 extra GP per successful theft.', 'loot', 2],
  ),
  fishing: pair(
    ['Twin Hooks', '5 extra percentage points of double catches.', 'double', 0.05],
    ['Reading Tides', '8% shorter Fishing actions.', 'speed', 0.08],
  ),
  township: pair(
    ['Civic Pride', '1 extra GP each township tax tick.', 'tax', 1],
    ['Timber Guild', '8% shorter Woodcutting actions.', 'timber', 0.08],
  ),
  farming: pair(
    ['Early Shoots', 'New crops grow in 10% less time.', 'grow', 0.1],
    ['Full Basket', 'Harvest one extra crop per plot.', 'harvest', 1],
  ),
  agility: pair(
    ['Light Landing', '8% more Agility XP.', 'xp', 0.08],
    ['Grandstand', 'Earn 3 extra GP per obstacle.', 'race', 3],
  ),
  runecrafting: pair(
    ['Echo Stone', '5 extra percentage points of ingredient preservation in Runecrafting.', 'save', 0.05],
    ['Rune Chorus', 'One extra rune per Runecrafting action.', 'rune', 1],
  ),
  astrology: pair(
    ['Clear Skies', '6% shorter Astrology observations.', 'speed', 0.06],
    ['Comet Trail', 'One extra stardust when an observation yields normal stardust.', 'dust', 1],
  ),
  prayer: pair(
    ['Quiet Reflection', '10% more Prayer XP.', 'xp', 0.1],
    ['Blessed Bones', 'One extra prayer point per bone buried.', 'bones', 1],
  ),
  herblore: pair(
    ['Second Bottle', '6 extra percentage points of double Herblore output.', 'double', 0.06],
    ['Fresh Sprigs', '9 extra percentage points of ingredient preservation in Herblore.', 'save', 0.09],
  ),
  summoning: pair(
    ['Familiar Rhythm', '6% shorter Summoning actions.', 'speed', 0.06],
    ['Kindred Spirits', '8 extra percentage points of double Summoning output.', 'double', 0.08],
  ),
  combat: pair(
    ['Prize Purse', '2 extra GP per monster defeated.', 'bounty', 2],
    ['Sparring Partner', '5% higher combat accuracy rating.', 'accuracy', 0.05],
  ),
};
