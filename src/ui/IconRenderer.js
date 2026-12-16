import * as items from '../../sprites/items.js';
import * as monsters from '../../sprites/monsters.js';

function atlas(sheet, name) {
  const url = new URL('../../sprites/' + name + '.png', import.meta.url);
  url.searchParams.set('v', new URL(import.meta.url).searchParams.get('v') || '20261216r');
  const tiles = sheet.tiles;
  const index = new Map(sheet.ids.map((id,i)=>[id,i]));
  return (id,size) => {
    const i = index.get(id);
    if (i == null) return '';
    const x = i % tiles, y = Math.floor(i / tiles);
    return `<span aria-hidden="true" class="island-sprite" style="width:${size}px;height:${size}px;background-image:url('${url}');background-size:${tiles*size}px auto;background-position:${-x*size}px ${-y*size}px"></span>`;
  };
}
const itemTile = atlas(items, 'items');
const creatureTile = atlas(monsters, 'monsters');
export const monsterIcon = (monster, size = 32) => creatureTile(monster.id + ':' + monster.level, size) || svgIcon('skull','#ef6444',size);

// Pure inline SVG icon generator (zero OS emoji font dependencies / zero tofu boxes)

const PATHS = {
  coin: '<circle cx="12" cy="12" r="9" fill="COLOR" stroke="#92400e" stroke-width="1.8"/><circle cx="12" cy="12" r="5.5" fill="none" stroke="#fef3c7" stroke-width="1.2" opacity="0.65"/>',
  slayerCoin: '<polygon points="12,2 20,7 20,17 12,22 4,17 4,7" fill="COLOR" stroke="#1e293b" stroke-width="1.5"/><circle cx="12" cy="12" r="4" fill="#0f172a"/>',
  prayer: '<polygon points="12,2 14.8,8.5 22,9.3 16.5,14 18.2,21 12,17.2 5.8,21 7.5,14 2,9.3 9.2,8.5" fill="COLOR"/>',
  sword: '<path d="M19 3L9 13l-2-2-2 2 2 2-3 3 2 2 3-3 2 2 2-2-2-2 10-10V3h-2z" fill="COLOR"/>',
  strength: '<path d="M6 14c0-4 3-7 7-7 2 0 4 1 5 3l-2 2c-.7-1-1.7-1.5-3-1.5-2.2 0-3.5 1.5-3.5 3.5v4h7v3H6v-7z" fill="COLOR"/>',
  shield: '<path d="M12 2L4 5v6c0 5.2 3.4 10 8 11 4.6-1 8-5.8 8-11V5l-8-3z" fill="COLOR" stroke="#0f172a" stroke-width="1.3"/>',
  heart: '<path d="M12 21s-7.5-4.7-9.5-9.2C1.2 8.7 3.2 5 6.8 5c2 0 3.7 1 5.2 2.8C13.5 6 15.2 5 17.2 5c3.6 0 5.6 3.7 4.3 6.8C19.5 16.3 12 21 12 21z" fill="COLOR"/>',
  bow: '<path d="M5 4c6 2 10 6 10 8s-4 6-10 8" fill="none" stroke="COLOR" stroke-width="2.5" stroke-linecap="round"/><line x1="5" y1="4" x2="5" y2="20" stroke="#cbd5e1" stroke-width="1.3"/><line x1="4" y1="12" x2="20" y2="12" stroke="#f59e0b" stroke-width="2"/>',
  magic: '<path d="M12 2l2 5 5 2-5 2-2 5-2-5-5-2 5-2 2-5z" fill="COLOR"/><circle cx="18" cy="18" r="2.5" fill="COLOR" opacity="0.8"/>',
  skull: '<path d="M12 3c-4.4 0-8 3.2-8 7.2 0 2.5 1.4 4.7 3.5 6V19h9v-2.8c2.1-1.3 3.5-3.5 3.5-6C20 6.2 16.4 3 12 3z" fill="COLOR"/><circle cx="9" cy="10.5" r="1.5" fill="#0f172a"/><circle cx="15" cy="10.5" r="1.5" fill="#0f172a"/>',
  axe: '<path d="M14 4l6 4-4 6-4-3-6 9-2-1.5 6-9-2-1.5 6-4z" fill="COLOR"/>',
  tree: '<polygon points="12,2 19,11 15,11 18,16 6,16 9,11 5,11" fill="COLOR"/><rect x="10.5" y="16" width="3" height="6" fill="#7c4a21"/>',
  logs: '<rect x="3" y="8" width="18" height="4" rx="2" fill="COLOR"/><rect x="5" y="13" width="16" height="4" rx="2" fill="COLOR" opacity="0.85"/>',
  pickaxe: '<path d="M4 8c4-4 12-4 16 0l-2 2c-3-2.5-9-2.5-12 0L4 8z" fill="COLOR"/><rect x="11" y="7" width="2.4" height="14" rx="1" fill="#7c4a21"/>',
  rock: '<polygon points="7,4 16,3 21,10 18,19 6,20 3,12" fill="COLOR"/>',
  bar: '<polygon points="4,15 7,8 17,8 20,15 17,18 7,18" fill="COLOR"/>',
  fish: '<path d="M2 12c3-4 8-5 13-3l5-3v12l-5-3c-5 2-10 1-13-3z" fill="COLOR"/><circle cx="7" cy="11" r="1.2" fill="#0f172a"/>',
  fire: '<path d="M12 2c2 4 6 6 6 11a6 6 0 11-12 0c0-3 2-5.5 3.5-7.5C10 7.5 11.5 5 12 2z" fill="COLOR"/>',
  cooking: '<path d="M4 11h16v3c0 3.5-3.5 6-8 6s-8-2.5-8-6v-3z" fill="COLOR"/><path d="M7 7c0-1.5 1-2.5 1-4M12 7c0-1.5 1-2.5 1-4M17 7c0-1.5 1-2.5 1-4" stroke="#fb923c" stroke-width="1.8" stroke-linecap="round"/>',
  anvil: '<path d="M3 8h13l5 3h-5v4l2 4H6l2-4v-3H4L3 8z" fill="COLOR"/>',
  arrow: '<line x1="4" y1="20" x2="18" y2="6" stroke="#85582f" stroke-width="2.2"/><polygon points="20,4 13,5 19,11" fill="COLOR"/>',
  gem: '<polygon points="12,2 20,8 17,20 7,20 4,8" fill="COLOR" stroke="#e2e8f0" stroke-width="1"/>',
  rune: '<ellipse cx="12" cy="12" rx="7" ry="9" fill="#475569" stroke="COLOR" stroke-width="2"/><path d="M12 6v12M8 10l4-4 4 4" stroke="COLOR" stroke-width="1.8" fill="none"/>',
  potion: '<path d="M9 3h6v3l4 6.5c1.5 2.5-.2 6.5-3.5 6.5H8.5C5.2 19 3.5 15 5 12.5L9 6V3z" fill="COLOR"/>',
  thieving: '<path d="M12 3l6 4v5c0 4-6 8-6 8s-6-4-6-8V7l6-4z" fill="COLOR"/><rect x="7" y="9" width="10" height="3" rx="1" fill="#0f172a"/>',
  farming: '<path d="M12 20V10M12 12c0-4 4-7 7-7 0 4-3 7-7 7zM12 14c0-3.5-3.5-6-6.5-6 0 3.5 2.8 6 6.5 6z" stroke="COLOR" stroke-width="2" fill="COLOR"/>',
  agility: '<path d="M4 17l5-5 3 2 5-7 3 2" fill="none" stroke="COLOR" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><circle cx="17" cy="5" r="2" fill="COLOR"/>',
  summoning: '<circle cx="12" cy="12" r="8" fill="none" stroke="COLOR" stroke-width="2"/><polygon points="12,5 17,15 7,15" fill="COLOR" opacity="0.85"/>',
  star: '<polygon points="12,2 14.5,9 22,9.5 16.2,14.2 18,21.5 12,17.5 6,21.5 7.8,14.2 2,9.5 9.5,9" fill="COLOR"/>',
  town: '<path d="M3 11l9-7 9 7v9H3v-9z" fill="COLOR"/><rect x="9.5" y="13" width="5" height="7" fill="#0f172a"/>',
  island: '<path d="M3 16c3-3 15-3 18 0v3H3v-3z" fill="#e7cf9b"/><path d="M5 15c2-4 12-4 14 0" fill="#22c55e"/><circle cx="17" cy="6" r="3" fill="#fbbf24"/>',
  bank: '<rect x="3" y="9" width="18" height="11" rx="2" fill="#7c4a21"/><path d="M3 10l9-5 9 5" fill="#925829"/><rect x="10" y="11" width="4" height="5" rx="1" fill="COLOR"/>',
  shop: '<path d="M4 9h16l-1.5 11h-13L4 9z" fill="COLOR"/><path d="M8 9V6a4 4 0 018 0v3" fill="none" stroke="#f8fafc" stroke-width="2"/>',
  chest: '<rect x="3" y="8" width="18" height="12" rx="2" fill="#7c4a21" stroke="COLOR" stroke-width="1.5"/><rect x="10" y="8" width="4" height="12" fill="COLOR"/>',
  bone: '<path d="M6 6a2.5 2.5 0 113 3l6 6a2.5 2.5 0 11-3 3l-6-6a2.5 2.5 0 110-6z" fill="COLOR"/>',
  helmet: '<path d="M5 13a7 7 0 0114 0v5H5v-5z" fill="COLOR"/><rect x="8" y="12" width="8" height="2" fill="#0f172a"/>',
  body: '<path d="M6 5l4-2h4l4 2 2 5-3 2v9H7v-9l-3-2 2-5z" fill="COLOR"/>',
  soundOn: '<polygon points="4,9 9,9 14,5 14,19 9,15 4,15" fill="COLOR"/><path d="M17 8a5 5 0 010 8" fill="none" stroke="COLOR" stroke-width="2" stroke-linecap="round"/>',
  soundOff: '<polygon points="4,9 9,9 14,5 14,19 9,15 4,15" fill="COLOR"/><line x1="17" y1="9" x2="21" y2="15" stroke="#ef4444" stroke-width="2"/><line x1="21" y1="9" x2="17" y2="15" stroke="#ef4444" stroke-width="2"/>',
  camera: '<rect x="3" y="7" width="14" height="10" rx="2" fill="COLOR"/><polygon points="17,10 22,7 22,17 17,14" fill="COLOR"/>',
  save: '<path d="M4 4h13l3 3v13H4V4z" fill="COLOR"/><rect x="7" y="4" width="8" height="5" fill="#0f172a"/><rect x="7" y="13" width="10" height="5" fill="#e2e8f0"/>',
  settings: '<circle cx="12" cy="12" r="3.5" fill="none" stroke="COLOR" stroke-width="2.5"/><circle cx="12" cy="12" r="8" fill="none" stroke="COLOR" stroke-width="2" stroke-dasharray="3 3"/>',
  users: '<circle cx="9" cy="8" r="3.5" fill="COLOR"/><path d="M2.5 19c0-3 3-5 6.5-5s6.5 2 6.5 5" fill="COLOR"/><circle cx="17" cy="9" r="2.6" fill="COLOR" opacity="0.78"/><path d="M15.5 14.5c2.8.3 5 2 5 4.5" fill="none" stroke="COLOR" stroke-width="2.2" stroke-linecap="round"/>',
};

export function svgIcon(key, color = '#f59e0b', size = 18) {
  const body = (PATHS[key] || PATHS.star).replace(/COLOR/g, color);
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true" style="display:inline-block;vertical-align:middle;flex-shrink:0">${body}</svg>`;
}

// Silhouette, lit facet and inset ornament in a shared 24-unit grid.
const designs = {
  gem: ['M2 9 7 3H17L22 9 12 22Z','M2 9 7 3H12L8 9 12 22Z','M2 9H22L12 22 16 9 12 3 8 9'],
  logs:['M3 13 13 3Q22 1 22 11L11 21Z','M5 14 16 3 19 4 8 16Z','M4 13C10 10 16 18 10 22 4 24 0 17 4 13M6 15Q12 16 8 20L6 18'],
  ore:['M2 18 5 9 10 6 16 6 22 15 19 21H6Z','M2 18 5 9 10 6 13 12Z','M6 14 7 7 11 3 13 9ZM14 16 17 9 20 12Z'],
  bar:['M2 12 14 4 21 6 23 13 11 21 1 18Z','M2 12 14 4 21 6 10 15Z','M1 18 2 12 10 15 11 21Z'],
  raw_fish:['M2 12Q10 2 17 10L22 6 21 17 17 14Q8 22 2 12','M3 13Q11 12 16 14Q9 20 3 13','M8 8 12 4 15 8M9 12 14 11 11 15Z'],
  food:['M3 16Q2 5 15 4Q24 3 21 14Q16 23 6 20Z','M3 16Q13 20 21 10Q19 21 6 20Z','M7 11 10 7M11 13 15 7M15 14 18 10'],
  herb:['M11 20Q0 17 2 7Q12 7 11 20M12 17Q9 4 22 2Q23 14 12 17','M12 17 20 5Q22 14 12 17','M11 22 13 15 18 8M12 19 6 12'],
  seed:['M4 17 9 8 6 3 17 3 15 8Q26 22 13 22Q3 22 4 17','M6 18 10 9H12L9 20Z','M8 8H16M12 18Q10 13 16 12Q17 17 12 18'],
  potion:['M9 5H15V9C25 15 19 22 12 22S0 15 9 9Z','M5 13Q12 10 19 13L15 9V5H9V9Z','M8 2H16V6H8ZM8 14V17'],
  chest:['M2 20V8Q2 4 7 4H17Q22 4 22 8V20Z','M2 10V7Q2 4 7 4H17Q22 4 22 7V10Z','M2 11H22M6 5V20M18 5V20M10 10H14V14H10Z'],
  rune:['M2 13 6 4 16 2 22 12 17 21 6 22Z','M2 13 6 4 16 2 9 8 6 22Z','M12 18 8 11 13 6 16 12 12 14Z'],
  bone:['M3 16Q0 11 6 12L12 6Q11 0 17 3Q22 0 21 6Q24 11 18 11L11 18Q13 24 7 21Q0 23 3 16','M4 16 16 4 17 6 5 18Z',''],
  body:['M2 9 4 4 9 3Q12 9 15 3L20 4 22 9 18 11 17 21H7L6 11Z','M4 4 12 9V20H7L6 11 2 9Z','M6 10 12 14 18 10M7 18H17'],
  helmet:['M3 19V11C3 0 21 0 21 11V19L15 22V16H9V22Z','M3 12Q3 3 12 3V10Z','M3 12 12 10 21 12M12 3V16'],
  shield:['M3 6 12 2 21 6Q21 18 12 22Q3 18 3 6','M3 6 12 2V22Q3 18 3 6','M12 6 16 11 12 17 8 11Z'],
  legs:['M5 3H19L21 21H14L12 10 10 21H3Z','M6 5H10L7 21H3Z','M5 6H19M4 16H10M14 16H20'],
  cape:['M8 3H16L22 20 14 18 10 22 2 20Z','M8 3H12L7 21 2 20Z','M7 6H17L12 10Z'],
  boots:['M9 3H20L18 21H3Q1 16 9 14Z','M10 6H14L12 16 3 19 9 14Z','M8 4H21V7H8ZM8 14 18 15'],
  gloves:['M7 22 6 16 2 11 4 9 8 11V4L18 3 20 11 17 17V22Z','M8 4H13L11 16 8 11Z','M7 17H17M11 4V9M15 4V9'],
  ring:['M12 5a8 8 0 1 0 .01 0M12 9a4 4 0 1 0 .01 0','M5 13Q5 6 12 6L9 9Z','M7 5 12 1 17 5 12 10Z'],
  amulet:['M2 2 12 11 22 2 12 15Z','M2 2 12 11V15Z','M6 15 12 9 18 15 12 22Z'],
  weapon:['M6 14 16 3 22 2 21 8 10 18Z','M6 14 16 3 22 2 8 16Z','M3 12 12 21M8 16 3 21'],
  quiver:['M2 22 15 7 13 5 22 2 19 11 17 9Z','M2 22 15 7 22 2Z','M3 20V15L8 11V16H13L8 21Z'],
  bow:['M3 3Q25 1 21 21L18 13 11 6Z','M3 3Q25 1 21 21L16 8Z','M3 3 21 21M4 20 18 6'],
  staff:['M2 21 15 5 19 9 4 23Z','M2 21 15 5 16 7Z','M11 6 17 1 23 6 17 12Z'],
  axes:['M8 4 21 15Q22 7 16 4Z','M16 4 21 15 19 8Z','M3 21 16 4'],
  pickaxes:['M3 3Q20 1 21 21L15 9Z','M3 3Q18 1 20 15L15 7Z','M3 21 16 4'],
  rods:['M2 21Q7 5 21 3L11 10 5 22Z','M2 21 10 9 21 3Z','M21 3 20 17Q17 22 15 16'],
};

const materials = {
  ruby:'#ef4052', sapphire:'#4779fa', emerald:'#2dc88d', diamond:'#bbf4ff', topaz:'#ffa736',
  bronze:'#ce7841', iron:'#a7b0bc', copper:'#dd7a54', silver:'#dceaf8', gold:'#ffc441',
  mithril:'#568ee3', adamant:'#42ac7a', dragon:'#ef4848', rune:'#4ad2e7', oak:'#bc793d',
  logs:'#b87645', herb:'#73bd43', food:'#ef8655', bone:'#e4dabd', chest:'#ad6534', seed:'#be8049',
};

export function itemIconHtml(item, size = 24) {
  if (!item) return svgIcon('star', '#94a3b8', size);
  const tile = itemTile(item.id ?? item.category + ':' + item.tier, size);
  if (tile) return tile;
  const name = item.name.toLowerCase();
  let key = item.slot || item.category;
  if (/herring|swordfish/.test(name)) key = name.startsWith('raw') ? 'raw_fish' : 'food';
  else if (/bow/.test(name)) key = 'bow';
  else if (/staff|wand/.test(name)) key = 'staff';
  else if (/hammer|axe/.test(name) && key === 'weapon') key = 'axes';
  else if (/blade|sword/.test(name)) key = 'weapon';
  else if (/bag|pouch|purse/.test(name)) key = 'seed';
  else if (key === 'ingredient') key = 'food';
  else if (key === 'familiar') key = 'rune';
  else if (key === 'loot') key = 'chest';
  let hash = 0;
  for (const c of name) hash = (hash * 31 + c.charCodeAt(0)) >>> 0;
  const metal = name.split(' ').find(word => Object.hasOwn(materials, word));
  const color = materials[metal] || item.tierColor || materials[key] || `hsl(${hash%360},68%,60%)`;
  const [outline, light, trim] = designs[key] || designs.gem;
  const accent = item.slot || key === 'chest' ? '#ffcb63' : '#fff1cd';
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true" fill-rule="evenodd" stroke-linejoin="round" stroke-linecap="round">
    <path d="${outline}" fill="${color}" stroke="#151727" stroke-width="1.6"/>
    <path d="${light}" fill="#fff" opacity=".43"/>
    ${trim ? `<path d="${trim}" fill="none" stroke="#302134" stroke-width="2.5"/><path d="${trim}" fill="none" stroke="${accent}" stroke-width="1.25"/>` : ''}
    ${key === 'raw_fish' ? '<circle cx="6" cy="11" r="1" fill="#142033"/>' : ''}
    <circle cx="12" cy="5" r=".85" fill="white" opacity=".85"/>
  </svg>`;
}

const tradeArt = [
  'woodcutting', 'mining', 'fishing', 'farming',
  'thieving', 'combat', 'township', 'astrology',
  'firemaking', 'cooking', 'smithing', 'fletching',
  'crafting', 'runecrafting', 'herblore', 'summoning',
  'overview', 'quests', 'village', 'multiplayer',
  'equipment', 'attack', 'strength', 'defence',
  'hitpoints', 'ranged', 'magic', 'prayer',
  'slayer', 'agility', 'bank', 'shop',
];

export function tradeIcon(id, fallback) {
  const slot = tradeArt.indexOf(id);
  if (slot < 0) return fallback;
  return `<span aria-hidden="true" class="trade-icon${slot >= 16 ? ' guide-icon' : ''}" style="background-position:${slot % 4 * 100 / 3}% ${Math.floor((slot % 16) / 4) * 100 / 3}%"></span>`;
}

const OSRS_SKILL_SVGS = {
  attack: '<path d="M19 3l2 2-9.5 9.5-2-2L19 3z" fill="#e2e8f0" stroke="#14100b" stroke-width="1.2"/><path d="M19 3l-8 8 1 1 8-8z" fill="#fff" opacity=".6"/><path d="M7.5 11.5l5 5-1.6 1.6-1.4-1.4-2.8 2.8 1.2 1.2-1.8 1.8-2.6-2.6 1.8-1.8 1.2 1.2 2.8-2.8-1.4-1.4z" fill="#eab308" stroke="#14100b" stroke-width="1.1"/>',
  strength: '<path d="M7 10V6.5a1.5 1.5 0 013 0V9h1V5.5a1.5 1.5 0 013 0V9h1V6.5a1.5 1.5 0 013 0v5.2c0 2.7-1.6 4.8-3.8 5.8V21H8.2v-3.2C6.8 16.7 6 15 6 13v-2.2c0-.9.4-1.3 1-1.3z" fill="#f1c27d" stroke="#14100b" stroke-width="1.4" stroke-linejoin="round"/><path d="M9.5 11h5.5M6 12.2h3.5" stroke="#854d0e" stroke-width="1.2" stroke-linecap="round"/>',
  defence: '<path d="M12 2.5L4.5 5.5v6.2c0 5 3.2 8.7 7.5 10.3 4.3-1.6 7.5-5.3 7.5-10.3V5.5L12 2.5z" fill="#cbd5e1" stroke="#14100b" stroke-width="1.5" stroke-linejoin="round"/><path d="M12 2.5v19.5c4.3-1.6 7.5-5.3 7.5-10.3V5.5L12 2.5z" fill="#94a3b8" opacity=".45"/><path d="M12 6.5v10.5M7.5 10.8h9" stroke="#14100b" stroke-width="2.4" stroke-linecap="square"/>',
  hitpoints: '<path d="M12 21s-8-4.9-9.5-9.8C1.3 7.6 3.7 4 7.3 4c2.1 0 3.7 1.1 4.7 2.8C13 5.1 14.6 4 16.7 4c3.6 0 6 3.6 4.8 7.2C20 16.1 12 21 12 21z" fill="#dc2626" stroke="#14100b" stroke-width="1.5"/><path d="M6.5 7.2c-1.1.4-1.8 1.5-1.6 2.8" fill="none" stroke="#fca5a5" stroke-width="1.6" stroke-linecap="round"/>',
  ranged: '<path d="M6 3.5c6.5 1.5 10.5 5 10.5 8.5S12.5 19 6 20.5" fill="none" stroke="#854d0e" stroke-width="3" stroke-linecap="round"/><path d="M6 3.5c6.5 1.5 10.5 5 10.5 8.5S12.5 19 6 20.5" fill="none" stroke="#14100b" stroke-width="1" stroke-linecap="round" opacity=".6"/><line x1="6" y1="3.5" x2="6" y2="20.5" stroke="#e2e8f0" stroke-width="1.3"/><line x1="4" y1="12" x2="20" y2="12" stroke="#b45309" stroke-width="2"/><polygon points="21.5,12 17,9.5 17,14.5" fill="#94a3b8" stroke="#14100b" stroke-width="1"/><polygon points="3,12 6.5,9.5 5,12 6.5,14.5" fill="#22c55e" stroke="#14100b" stroke-width=".9"/>',
  prayer: '<path d="M12 2l2.6 6.8L22 12l-7.4 3.2L12 22l-2.6-6.8L2 12l7.4-3.2z" fill="#f8fafc" stroke="#14100b" stroke-width="1.4" stroke-linejoin="round"/><path d="M12 5.2l1.6 4.6L18.8 12l-5.2 2.2L12 18.8V5.2z" fill="#cbd5e1" opacity=".6"/>',
  magic: '<path d="M12 2.5L6.5 15.5l-4 2.5c3.5 2 15.5 2 19 0l-4-2.5L12 2.5z" fill="#2563eb" stroke="#14100b" stroke-width="1.4" stroke-linejoin="round"/><path d="M12 2.5L9 15.5h6L12 2.5z" fill="#3b82f6" opacity=".65"/><path d="M6.4 15.5c3.2 1.2 8 1.2 11.2 0l.7 1.7c-3.8 1.4-8.8 1.4-12.6 0z" fill="#facc15" stroke="#14100b" stroke-width="1"/>',
  runecrafting: '<ellipse cx="12" cy="12" rx="7.8" ry="9" fill="#9ca3af" stroke="#14100b" stroke-width="1.5"/><path d="M12 3c4.3 0 7.8 4 7.8 9s-3.5 9-7.8 9" fill="#6b7280" opacity=".45"/><path d="M12.2 3.2l-2.4 5 4.2 3.6-4.2 4 2.4 5" fill="none" stroke="#ef4444" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M12.2 3.2l-2.4 5 4.2 3.6-4.2 4 2.4 5" fill="none" stroke="#fb923c" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round"/>',
  mining: '<path d="M19.5 19.5l-8.8-8.8" stroke="#854d0e" stroke-width="2.8" stroke-linecap="round"/><path d="M4.5 10.5C6.8 5 12.2 3.2 17 5l-2 2.4c-3.3-.8-6.4.4-8.1 3.7z" fill="#94a3b8" stroke="#14100b" stroke-width="1.4" stroke-linejoin="round"/><rect x="9.5" y="7" width="3.2" height="3.2" transform="rotate(-45 11.1 8.6)" fill="#64748b" stroke="#14100b" stroke-width="1"/>',
  smithing: '<path d="M3.5 8.5h12.5c2 0 4.5 1 5.5 2.5-2 .8-4 1.2-5.5 1.3v4.2l2.5 3.5H5.5L8 16.5v-4.2c-2-.4-3.5-1.5-4.5-3.8z" fill="#475569" stroke="#14100b" stroke-width="1.4" stroke-linejoin="round"/><path d="M4.5 9.2h11.5v1.6H5.2z" fill="#94a3b8" opacity=".6"/>',
  fishing: '<path d="M3.5 13c3-5.2 9-6.2 13.5-2.2L21 7.5v9.8l-4-2.8C12.2 18.8 6.5 17.5 3.5 13z" fill="#60a5fa" stroke="#14100b" stroke-width="1.4" stroke-linejoin="round"/><path d="M10.5 8.2l2.2-3.2 2 3.5" fill="#93c5fd" stroke="#14100b" stroke-width="1.1"/><circle cx="7.2" cy="12" r="1.2" fill="#0f172a"/><path d="M9.8 11c-.4 1.3-.4 2.7 0 4" stroke="#1e3a8a" stroke-width="1.2" fill="none"/>',
  cooking: '<ellipse cx="12" cy="11" rx="7" ry="2.2" fill="#451a03" stroke="#14100b" stroke-width="1.2"/><path d="M5 11v3.8c0 3.6 3.1 6.2 7 6.2s7-2.6 7-6.2V11c-2 1.2-12 1.2-14 0z" fill="#d97706" stroke="#14100b" stroke-width="1.4"/><path d="M4 11h1.5M18.5 11H20" stroke="#92400e" stroke-width="2" stroke-linecap="round"/><path d="M9 7.8c-.8-1.5.8-2.5 0-4.2M14.5 7.5c-.8-1.5.8-2.5 0-4" fill="none" stroke="#f8fafc" stroke-width="1.7" stroke-linecap="round"/>',
  firemaking: '<path d="M5 19l14-4M5 15l14 4" stroke="#78350f" stroke-width="2.8" stroke-linecap="round"/><path d="M12 2.5c2.2 3.8 5.8 5.6 5.8 10.2A5.8 5.8 0 116.2 12.7c0-2.6 1.5-4.7 3-6.4.4 1.2 1.4 1.7 1.4 1.7C10.8 6 11.4 4.2 12 2.5z" fill="#dc2626" stroke="#14100b" stroke-width="1.3"/><path d="M12 7c1.6 2.5 3.6 4 3.6 6.8a3.6 3.6 0 11-7.2 0c0-2 1.5-3.6 3.6-6.8z" fill="#f97316"/><path d="M12 11c1 1.6 1.9 2.5 1.9 4a1.9 1.9 0 11-3.8 0c0-1.3.9-2.5 1.9-4z" fill="#facc15"/>',
  woodcutting: '<rect x="9.6" y="14" width="4.8" height="7" rx="1" fill="#78350f" stroke="#14100b" stroke-width="1.3"/><path d="M12 2.8c2.6 0 4.6 1.5 5 3.6 2 .5 3.2 2.3 2.8 4.4-.3 1.7-1.7 3-3.5 3.2H7.7c-1.8-.2-3.2-1.5-3.5-3.2C3.8 8.7 5 6.9 7 6.4c.4-2.1 2.4-3.6 5-3.6z" fill="#16a34a" stroke="#14100b" stroke-width="1.4" stroke-linejoin="round"/><path d="M9.5 5.5c1.5-.8 3.5-.6 4.8.4" fill="none" stroke="#4ade80" stroke-width="1.4" stroke-linecap="round"/>',
  farming: '<path d="M9.5 9h7.5l1.5 9.5H8z" fill="#94a3b8" stroke="#14100b" stroke-width="1.4" stroke-linejoin="round"/><path d="M17 10.5c2.8 0 3.8 4.5 1.2 5.5" fill="none" stroke="#64748b" stroke-width="2"/><path d="M8.8 14L4 10" stroke="#94a3b8" stroke-width="2.4" stroke-linecap="round"/><circle cx="3.5" cy="9.5" r="1.4" fill="#cbd5e1" stroke="#14100b" stroke-width=".9"/><circle cx="3" cy="14" r="1.2" fill="#38bdf8"/><circle cx="4.5" cy="17" r="1.2" fill="#38bdf8"/>',
  agility: '<g stroke="#d6d3d1" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" opacity=".5"><circle cx="15" cy="5.5" r="2"/><path d="M8.5 10l4-.5 2.5 3.5-2.5 3 4 4.5M12.5 9.5l-2 4.5-4 1M12.5 14l-3 4.5-4-.5"/></g><circle cx="15" cy="5.5" r="2" fill="#111"/><path d="M8.5 10l4-.5 2.5 3.5-2.5 3 4 4.5M12.5 9.5l-2 4.5-4 1M12.5 14l-3 4.5-4-.5" fill="none" stroke="#111" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>',
  herblore: '<path d="M12 20V11" stroke="#15803d" stroke-width="2" stroke-linecap="round"/><path d="M12 13C7 13 4 9.5 4.5 6.5 7.5 6.5 11 9 12 13zM12 13c5 0 8-3.5 7.5-6.5-3 0-6.5 2.5-7.5 6.5zM12 10.5C9.5 7 10 3.5 12 2.5c2 1 2.5 4.5 0 8z" fill="#22c55e" stroke="#14100b" stroke-width="1.3" stroke-linejoin="round"/>',
  thieving: '<path d="M3.5 9.5c2.5-3 14.5-3 17 0l-1 5.5c-2.5 1.5-5 .8-7.5-1.2-2.5 2-5 2.7-7.5 1.2z" fill="#1c1917" stroke="#a8a29e" stroke-width="1.2" stroke-linejoin="round"/><ellipse cx="8.2" cy="11.5" rx="2" ry="1.3" fill="#e7e5e4"/><ellipse cx="15.8" cy="11.5" rx="2" ry="1.3" fill="#e7e5e4"/>',
  crafting: '<path d="M5 19l11-11" stroke="#92400e" stroke-width="2.8" stroke-linecap="round"/><path d="M14.5 4.5l5 5-2 2-5-5z" fill="#94a3b8" stroke="#14100b" stroke-width="1.3"/><path d="M19 19l-7.5-7.5" stroke="#92400e" stroke-width="2.6" stroke-linecap="round"/><path d="M4.5 4.5l4 1.5-2.5 2.5z" fill="#cbd5e1" stroke="#14100b" stroke-width="1.2"/>',
  fletching: '<line x1="4" y1="15.5" x2="15.5" y2="4" stroke="#854d0e" stroke-width="2"/><polygon points="17,2.5 12.5,3.5 16,7" fill="#cbd5e1" stroke="#14100b" stroke-width=".9"/><polygon points="3.5,16 6.5,16.5 5.5,13.5" fill="#22c55e" stroke="#14100b" stroke-width=".8"/><line x1="8.5" y1="20" x2="20" y2="8.5" stroke="#854d0e" stroke-width="2"/><polygon points="21.5,7 17,8 20.5,11.5" fill="#cbd5e1" stroke="#14100b" stroke-width=".9"/><polygon points="8,20.5 11,21 10,18" fill="#22c55e" stroke="#14100b" stroke-width=".8"/>',
  slayer: '<path d="M12 5.5c-4.2 0-7.5 3-7.5 6.8 0 2.3 1.2 4.3 3.2 5.5V20h8.6v-2.2c2-1.2 3.2-3.2 3.2-5.5 0-3.8-3.3-6.8-7.5-6.8z" fill="#f1f5f9" stroke="#14100b" stroke-width="1.4"/><circle cx="9.2" cy="12" r="1.5" fill="#14100b"/><circle cx="14.8" cy="12" r="1.5" fill="#14100b"/><path d="M12 1.5v13" stroke="#94a3b8" stroke-width="2.4"/><path d="M9.2 4.5h5.6" stroke="#eab308" stroke-width="2" stroke-linecap="round"/><circle cx="12" cy="2" r="1.3" fill="#eab308" stroke="#14100b" stroke-width=".8"/>',
  township: '<rect x="5" y="13" width="14" height="5.5" rx="1" fill="#b45309" stroke="#14100b" stroke-width="1.3"/><path d="M4.5 10.5l11.5-5.5 2 3.2L6.5 14z" fill="#cbd5e1" stroke="#14100b" stroke-width="1.2"/><path d="M15.5 4.2l3.8-1.5 1.8 3.2-3.5 1.6z" fill="#92400e" stroke="#14100b" stroke-width="1.2"/>',
  summoning: '<path d="M12 4.5c4 0 7.2 3.2 7.2 7.2S16 19 12 19s-7.2-3.3-7.2-7.3c0-1.9.7-3.6 1.9-4.9C6 9 7.8 11.2 10.5 11.5c1.8.2 3-.8 3.5-2.2-.8-1.8-.5-3.6-2-4.8z" fill="#38bdf8" stroke="#14100b" stroke-width="1.4"/><circle cx="15" cy="9.5" r="1.3" fill="#e0f2fe"/>',
  astrology: '<path d="M15.5 3.8A8.5 8.5 0 1020.2 16 6.8 6.8 0 0115.5 3.8z" fill="#facc15" stroke="#14100b" stroke-width="1.4" stroke-linejoin="round"/><polygon points="17.5,4.5 18.4,6.7 20.6,7.5 18.4,8.3 17.5,10.5 16.6,8.3 14.4,7.5 16.6,6.7" fill="#fef08a" stroke="#14100b" stroke-width=".8"/>',
};

const OSRS_SKILL_COLS = 6;
const OSRS_SKILL_ROWS = 4;
const OSRS_SKILL_ORDER = [
  'attack', 'strength', 'defence', 'hitpoints', 'ranged', 'prayer',
  'magic', 'runecrafting', 'mining', 'smithing', 'fishing', 'cooking',
  'firemaking', 'woodcutting', 'farming', 'agility', 'herblore', 'thieving',
  'crafting', 'fletching', 'slayer', 'township', 'summoning', 'astrology',
];
const osrsSkillIndex = new Map(OSRS_SKILL_ORDER.map((id, i) => [id, i]));
const osrsSkillsUrl = new URL('../../sprites/skills.png', import.meta.url);
osrsSkillsUrl.searchParams.set('v', new URL(import.meta.url).searchParams.get('v') || '20261216af');

export function osrsSkillIcon(skillId, size = 21) {
  const idx = osrsSkillIndex.get(skillId);
  if (idx != null) {
    const col = idx % OSRS_SKILL_COLS;
    const row = Math.floor(idx / OSRS_SKILL_COLS);
    return `<span aria-hidden="true" class="osrs-skill-sprite" style="width:${size}px;height:${size}px;background-image:url('${osrsSkillsUrl}');background-size:${OSRS_SKILL_COLS * size}px ${OSRS_SKILL_ROWS * size}px;background-position:${-col * size}px ${-row * size}px"></span>`;
  }
  const body = OSRS_SKILL_SVGS[skillId] || PATHS.star.replace(/COLOR/g, '#facc15');
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true" style="display:block;flex-shrink:0">${body}</svg>`;
}
