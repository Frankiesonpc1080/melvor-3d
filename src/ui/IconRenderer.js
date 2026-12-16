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

export function itemIconHtml(item, size = 18) {
  if (!item) return svgIcon('star', '#94a3b8', size);
  const col = item.tierColor || '#94a3b8';
  const cat = item.category;
  const low = (item.name || '').toLowerCase();

  if (cat === 'logs') return svgIcon('logs', '#a16207', size);
  if (cat === 'ore') return svgIcon('rock', '#94a3b8', size);
  if (cat === 'bar') return svgIcon('bar', item.tierColor || '#cbd5e1', size);
  if (cat === 'gem') return svgIcon('gem', '#38bdf8', size);
  if (cat === 'raw_fish') return svgIcon('fish', '#38bdf8', size);
  if (cat === 'food') return svgIcon('cooking', '#fb923c', size);
  if (cat === 'herb') return svgIcon('farming', '#22c55e', size);
  if (cat === 'seed') return svgIcon('farming', '#84cc16', size);
  if (cat === 'rune') return svgIcon('rune', '#818cf8', size);
  if (cat === 'potion') return svgIcon('potion', '#34d399', size);
  if (cat === 'bone') return svgIcon('bone', '#e2e8f0', size);
  if (cat === 'chest') return svgIcon('chest', '#fbbf24', size);
  if (cat === 'familiar' || cat === 'shard') return svgIcon('summoning', '#fb7185', size);
  if (cat === 'equipment') {
    if (item.slot === 'helmet') return svgIcon('helmet', col, size);
    if (item.slot === 'body' || item.slot === 'legs') return svgIcon('body', col, size);
    if (item.slot === 'shield') return svgIcon('shield', col, size);
    if (item.slot === 'quiver') return svgIcon('arrow', col, size);
    if (low.includes('bow')) return svgIcon('bow', col, size);
    if (low.includes('staff') || low.includes('wand')) return svgIcon('magic', col, size);
    return svgIcon('sword', col, size);
  }
  return svgIcon('gem', '#cbd5e1', size);
}
