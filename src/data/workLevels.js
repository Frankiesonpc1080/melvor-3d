// Cosmetic milestones follow the saved skill level, including imported saves.
export const milestones = [1, 25, 50, 75, 99, 120];
export const workTier = (level) => milestones.reduce((rank, at) => rank + Number(level >= at), 0);

export const professions = {
  woodcutting: ['Forester', 0x316149, 0xf6ba69, 'knit'],
  mining: ['Prospector', 0x40536b, 0xffb542, 'lamp'],
  fishing: ['Angler', 0x1c767e, 0xf6c26d, 'bucket'],
  firemaking: ['Firekeeper', 0x9f382a, 0xff9e44, 'band'],
  cooking: ['Chef', 0xf9e4bf, 0xcb4242, 'toque'],
  smithing: ['Blacksmith', 0x683d32, 0xde904d, 'goggles'],
  crafting: ['Artisan', 0x9b5474, 0xf2c7a6, 'beret'],
  fletching: ['Fletcher', 0x476036, 0xffc965, 'feather'],
  runecrafting: ['Runesmith', 0x374f98, 0x90faff, 'circlet'],
  herblore: ['Herbalist', 0x438574, 0xe3a9e9, 'herbs'],
  summoning: ['Summoner', 0x713f8e, 0xff96bb, 'horns'],
  astrology: ['Stargazer', 0x333778, 0xfee18a, 'stars'],
  thieving: ['Rogue', 0x463955, 0xa28dcf, 'hood'],
  agility: ['Runner', 0x247991, 0xa6ebca, 'ribbon'],
  farming: ['Gardener', 0x527843, 0xeaba59, 'straw'],
  township: ['Builder', 0xa54935, 0xf9c263, 'hardhat'],
  prayer: ['Keeper', 0xf1daac, 0x478db2, 'veil'],
};
