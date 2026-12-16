// Shoulder elevation, elbow bend, wrist roll, body turn and lead stride.
const forms = {
  attack: [0.3, 0.17, 0.71, 0.37, 1.22],
  strength: [1.17, 0.35, 1.13, 0.6, 1.03],
  defence: [0.48, 0.61, 0.39, 0.23, 0.79],
  ranged: [0.18, 0.09, 0.2, 0.31, 0.12],
  magic: [0.87, 0.46, 0.52, 0.27, 0.18],
};
function ease(x) {
  const p = Math.max(0, Math.min(1, x));
  return p * p * (3 - 2 * p);
}
function beat(p, a, b, c) {
  return p <= b ? ease((p - a) / (b - a)) : 1 - ease((p - b) / (c - b));
}
const profiles = new WeakMap();
const fists = { id: 'fists', name: 'Fists' };
function profile(item) {
  if (profiles.has(item)) return profiles.get(item);
  const name = item.name.toLowerCase();
  let hash = 2166136261;
  for (const ch of item.id || name) hash = Math.imul(hash ^ ch.charCodeAt(0), 16777619) >>> 0;
  const p = {
    tempo: (hash >>> 24) / 255,
    heavy: /2h|axe|hammer|maul/.test(name),
    sweep: /scimitar|blade|axe/.test(name),
    short: /dagger|knife|fists/.test(name),
    long: /longbow|staff|2h/.test(name),
    cross: /crossbow/.test(name),
    wand: /wand/.test(name),
    lift: (hash % 13) * 0.031,
    flare: ((hash >>> 5) % 13) * 0.027,
    turn: ((hash >>> 10) % 11) * 0.028,
    wrist: ((hash >>> 15) % 13) * 0.032,
    step: ((hash >>> 21) % 9) * 0.025,
  };
  profiles.set(item, p);
  return p;
}
export function playerMotion(hero, t, phase, weapon, style) {
  const p = profile(weapon || fists);
  const [raise, bend, roll, twist, distance] = forms[style] || forms.attack;
  const ranged = style === 'ranged',
    magic = style === 'magic',
    block = style === 'defence';
  const wind = beat(phase, 0, (p.heavy ? 0.23 : 0.16) + p.tempo * 0.07, 0.38);
  const hit = beat(phase, p.short ? 0.26 : 0.21, 0.38, (p.heavy ? 0.78 : 0.61) + p.tempo * 0.13);
  const recoil = beat(phase, 0.38, 0.49 + p.tempo * 0.14, 1);
  const advance = beat(phase, 0.08, 0.38, 0.97);
  const breath = Math.sin(t * 2.8);
  const stance = block ? 0.28 : magic ? 0.07 : 0.14;
  const turn = (twist + p.turn) * (hit - wind * 0.82) + (p.sweep ? 0.31 : 0) * recoil;
  const pitch =
    stance * 0.43 +
    breath * 0.016 -
    wind * (raise * 0.14 + p.lift * 0.12) +
    hit * (ranged ? 0.02 : 0.16 + p.step * 0.45) +
    recoil * (p.heavy ? 0.21 : -0.04) -
    (hero.recoilImpulse || 0) * 0.25;
  hero.step.position.set(
    0,
    0.18 + Math.sin(advance * Math.PI) * (0.045 + p.step * 0.28),
    advance * (distance + p.step * (ranged || magic ? 0.4 : 1)),
  );
  hero.torsoGroup.rotation.x = pitch;
  hero.torsoGroup.rotation.y = turn + (ranged ? 0.32 : -stance);
  hero.headGroup.rotation.x = -pitch * 0.66 + breath * 0.03;
  hero.leftLeg.rotation.x = -stance - advance * (0.24 + p.step);
  hero.rightLeg.rotation.x = stance * 0.4 + advance * (0.25 + p.step);
  hero.leftKnee.rotation.x = 0.12 + wind * 0.38 + recoil * 0.16;
  hero.rightKnee.rotation.x = 0.11 + hit * 0.32 + wind * 0.13;
  let shoulder = -0.31 - p.lift * 0.51 + breath * 0.04;
  let elbow = -0.54 - bend * 0.49 - p.flare * 0.37;
  let spread = 0.08 + p.flare * 0.51;
  let wrist = 0.41 + p.wrist * 0.56;
  let support = block ? -1.03 : -0.52;
  let supportBend = block ? -1.03 : -0.47;
  if (ranged) {
    shoulder -= 0.36 + wind * (p.cross ? 0.29 : 0.68) + hit * (0.66 + p.lift * 0.44);
    elbow += wind * (p.cross ? 0.18 : 0.37) + hit * 0.46;
    spread += p.flare * wind + 0.13 * recoil;
    wrist += roll * hit + p.wrist * wind - 0.16 * recoil;
    support -= 0.45 + wind * 0.35 + hit * 0.62;
    supportBend -= wind * (p.cross ? 0.19 : 0.88) - hit * 0.25;
  } else if (magic) {
    shoulder -= wind * (raise + p.lift) + hit * (p.wand ? 0.97 : 0.71);
    elbow -= wind * bend - hit * 0.46;
    spread += wind * (0.39 + p.flare) + recoil * 0.19;
    wrist += hit * (roll + p.wrist) - wind * 0.25;
    support -= wind * (p.long ? 0.94 : 0.52) + hit * 0.68;
    supportBend += hit * 0.26;
  } else {
    shoulder += wind * (p.short ? 0.32 : -raise - p.lift) - hit * (0.72 + p.lift * 0.68);
    elbow += -wind * (bend + 0.23) + hit * (0.47 + p.flare * 0.41);
    spread += wind * (p.sweep ? 0.72 : 0.18) + wind * p.flare - hit * (block ? 0.08 : 0.23);
    wrist += hit * (roll + p.wrist * 0.57) + recoil * (p.sweep ? 0.41 : -0.17);
    support += wind * (block ? -0.41 : 0.21) - hit * (p.heavy ? 0.72 : 0.12);
    supportBend -= wind * 0.17 - hit * (p.heavy ? 0.27 : 0.08);
  }
  hero.rightArmPivot.rotation.x = shoulder;
  hero.rightArmPivot.rotation.z = spread + hit * p.flare * 0.72;
  hero.rightElbow.rotation.x = elbow;
  hero.rightWrist.rotation.x = wrist + hit * p.wrist * 0.39;
  hero.leftArmPivot.rotation.x = support;
  hero.leftArmPivot.rotation.z = -0.13 - stance * 0.46 - recoil * 0.19;
  hero.leftElbow.rotation.x = supportBend + hit * p.lift * 0.58;
}
