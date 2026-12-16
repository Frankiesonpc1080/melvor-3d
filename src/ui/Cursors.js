// Local vector cursors stay crisp at the same 32 px hotspot on any display.
const draw = (path) =>
  'url("data:image/svg+xml,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32">' +
      '<g stroke="#231c2c" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round" fill="#ffdc92">' +
      path +
      '</g></svg>',
  ) +
  '") 3 3, pointer';

const cursors = {
  gather: draw(
    '<path d="m3 3 11 7-4 1-1 4Z"/><path fill="#70bd81" d="M10 22Q9 9 29 7q-1 20-17 18Z"/><path fill="none" d="M6 29 24 12m-8 8 1-5m2 3h4"/>',
  ),
  mine: draw(
    '<path fill="#ca8259" d="m25 29 4-4L11 5l-5 5Z"/><path fill="#a6d4df" d="M3 3q12 0 21 15L12 11Z"/><path d="m4 17 2 4 4 1-4 2-2 4-1-4-2-2 2-1Z"/>',
  ),
  fish: draw(
    '<path d="m3 3 10 5-4 2-2 5Z"/><path fill="#7aced5" d="M8 19q6-9 15-1l6-5v14l-6-5q-9 8-15-3Z"/><circle fill="#273045" cx="13" cy="18" r="1"/><path fill="none" d="M17 16q3 4 0 7"/>',
  ),
  talk: draw(
    '<path d="M3 3q7 0 10 4h9q8 0 8 8v4q0 7-9 7h-9q-8 0-8-8 0-4 3-8Z"/><path stroke="#257468" stroke-width="3" d="M11 16v.3m6-.3v.3m6-.3v.3"/>',
  ),
  use: draw(
    '<path d="M3 3 27 13l-10 3-4 11Z"/><path fill="#278b76" d="m21 18 1 3 5 1-4 2-1 5-2-5-4-1 4-2Z"/>',
  ),
};
export function cursorFor(meta) {
  if (meta.npc || meta.kind === 'player') return cursors.talk;
  if (meta.skill === 'fishing') return cursors.fish;
  if (meta.kind === 'ore' || meta.skill === 'mining') return cursors.mine;
  if (meta.kind === 'tree' || meta.plotIdx != null || ['woodcutting', 'farming'].includes(meta.skill))
    return cursors.gather;
  return cursors.use;
}
