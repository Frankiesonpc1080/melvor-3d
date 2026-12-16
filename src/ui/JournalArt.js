// Ink-and-wash vignettes. Match the quest author's neighbourhood.
export function postcard(skill) {
  const night = ['astrology', 'summoning', 'prayer', 'runecrafting'].includes(skill);
  const lake = ['fishing', 'cooking', 'agility'].includes(skill);
  const orchard = ['farming', 'crafting', 'herblore', 'shop'].includes(skill);
  const smith = ['smithing', 'firemaking', 'mining'].includes(skill);
  const tint = night ? '#f7e2aa' : '#ffebb9';
  const sky = night ? '#294767' : lake ? '#a8d9d9' : orchard ? '#f8d6ad' : '#d7e1c9';
  const ink = night ? '#222f4b' : '#583a34';
  const house = (x, y, k, roof) => `<g transform="translate(${x},${y}) scale(${k})">
    <path fill="#ecc286" d="M-16 0v-19L0-34l17 15V0z"/><path d="M8-23v-10h6v16" fill="#bf6943"/>
    <path fill="${roof}" d="M-21-18 0-38l22 20-4 4L0-30l-18 16Z"/>
    <path fill="#723f36" d="M-9 0v-11h6V0z"/><path fill="#ffe380" d="M3-12h10v8H3zM3-8h10m-5 4v-8"/>
    <circle fill="#fbd981" cy="-21" r="3"/>
    <path d="M12-35q7-3 0-6t10-4" fill="none" stroke="${tint}" stroke-width="2"/>
  </g>`;
  const tree = (x, y, k) => `<g transform="translate(${x},${y}) scale(${k})">
    <path d="M0 0V-9" stroke-width="3"/>
    <path d="M-10-5l6-10h-4L0-34l8 19H4l7 10Z" fill="${night ? '#26545c' : '#387560'}"/>
    <path d="M-5-22 0-34l6 14-5-3Z" stroke="none" fill="#fffae2"/>
  </g>`;
  const flowers = Array.from(
    { length: 12 },
    (_, i) =>
      `<path d="M${8 + i * 27} 66l3 -9l-1 5l6 -4"/><circle cx="${11 + i * 27}" cy="${57 - (i % 3)}" r="3" fill="${i % 2 ? '#b83144' : '#ffcc52'}"/>`,
  ).join('');
  return `<svg class="ink-postcard" aria-hidden="true" viewBox="0 0 320 66" xmlns="http://www.w3.org/2000/svg">
   <rect width="320" height="66" fill="${sky}"/>
   <circle cx="232" cy="20" r="15" fill="${tint}"/>
   ${night ? '<circle cx="238" cy="15" r="14" fill="#294767"/><path fill="none" stroke="#ffe6a8" d="m60 16 18-7 9 12 19-9 8 7"/><path fill="#fff3cf" d="m50 6 1 4 5 1-5 1-1 4-1-4-5-1 5-1Zm80 6 2 6 6 2-6 1-2 6-2-6-6-1 6-2Z"/>' : '<path fill="none" stroke="#5c4640" d="M52 14q7 0 9 6 3-6 9-6m6-6q6 1 8 4 2-4 6-5"/>'}
   <g stroke="${ink}" stroke-width="1.1" stroke-linejoin="round" stroke-linecap="round">
   <path d="M-2 42 28 14 68 39 93 17 110 29 143 7 182 38 200 26 235 40 278 11 322 43v28H-2Z" fill="${night ? '#646184' : '#8da5a4'}"/>
   <path d="M118 24 143 7 160 21l-12-3-4 4-7-5ZM259 24l19-13 15 11-12-3-3 4-5-4Z" fill="#fffaeb" stroke="none"/>
   <path d="M-10 34Q80 60 182 40T332 37v32H-10z" fill="${night ? '#3c5964' : '#94ac70'}"/>
   ${tree(9, 55, 1.65) + tree(24, 54, 1.1) + tree(96, 53, 0.9) + tree(190, 48, 0.8) + tree(299, 54, 1.38) + tree(312, 53, 1.85)}
   ${lake ? '<path fill="#549698" d="M0 56Q87 62 132 47T320 53v22H0Z"/><path fill="#bd6845" d="M149 47h37l-7 6h-24Z"/><path fill="#ffe3ae" d="M164 46V21l16 23Z"/><path stroke="#ffdeaa" d="M117 54h23m20 3h13m19-4h13m26 6h22M56 63h28"/>' : '<path d="M124 50q38 6 13 18h41q2-12-36-18" stroke="none" fill="#e9ca92"/>'}
   ${house(62, 53, 1.1, '#a74845') + house(276, 50, 0.76, '#3c6070') + house(217, 51, 0.9, night ? '#774979' : '#bb6f37')}
   ${smith ? '<path d="M140 54V12h13v42" fill="#965546"/><path d="M132 54V37h30v17" fill="#a05245"/><path d="M137 54q10-24 20 0Z" fill="#ffbe55"/><path fill="none" stroke="#fcf4d4" stroke-width="3" d="M147 8q8-3 22-1t33-5"/>' : ''}
   ${orchard ? flowers : tree(36, 69, 0.85) + tree(288, 67, 1) + tree(260, 63, 0.87)}
   </g></svg>`;
}
