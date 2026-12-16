// Radians in local joint space. The strike apex coincides with combat contact.
const styles = {
  // resting pitch, arm lift, shoulder spread, strike inclination, torso turn
  humanoid: [0.04, 0.22, 0.08, 0.24, 0.43],
  knight: [-0.04, 0.57, 0.13, 0.19, 0.49],
  golem: [0.03, 0.12, 0.14, 0.17, 0.24],
  wizard: [-0.06, 0.43, 0.22, 0.17, 0.16],
  demon: [0.11, 0.31, 0.41, 0.32, 0.38],
  goblin: [0.18, 0.45, 0.27, 0.36, 0.48],
  undead: [0.14, 0.81, 0.16, 0.26, 0.26],
};
function pulse(p, start, peak, end) {
  if (p <= start || p >= end) return 0;
  const x = p < peak ? (p - start) / (peak - start) : (end - p) / (end - peak);
  return x * x * (3 - 2 * x);
}
export function humanoidMotion(monster, kind, bones) {
  if (!Object.hasOwn(styles, kind)) return () => {};
  const [rest, lift, spread, lean, turn] = styles[kind];
  const name = monster.name.toLowerCase();
  let key = 2166136261;
  for (const ch of monster.id + ':' + monster.level) key = Math.imul(key ^ ch.charCodeAt(0), 16777619) >>> 0;
  const hand = kind === 'wizard' ? 1 : key & 1 ? 1 : -1;
  const guard = 0.07 * ((key >>> 1) % 6) + (key >>> 26) * 0.0016,
    stance = 0.046 * ((key >>> 4) % 6);
  const arc = 0.11 * ((key >>> 7) % 6),
    recoil = 0.036 * ((key >>> 10) % 7);
  const tilt = 0.026 * (((key >>> 13) % 7) - 3),
    shift = 0.016 * ((key >>> 17) % 6);
  const cast = kind === 'wizard' || monster.attackStyle === 'magic';
  const heavy = kind === 'golem' || /giant|titan|king|colossus/.test(name);
  const flight = /angel|fairy|valkyrie|phantom|ghost|specter/.test(name);
  const gait = (key >>> 20) % 5;
  const move = heavy
    ? 'slam'
    : cast
      ? 'channel'
      : monster.attackStyle === 'ranged'
        ? 'draw'
        : kind === 'undead'
          ? 'grasp'
          : kind === 'demon'
            ? 'sweep'
            : ['drive', 'sweep', 'feint', 'slam'][(key >>> 24) & 3];
  const spine = bones.get('spine'),
    head = bones.get('head');
  const limbs = [1, -1].map((dir) => {
    const side = dir * hand;
    return { side, lead: dir === 1, arm: bones.get('arm' + side), hip: bones.get('hip' + side) };
  });
  return (t, phase) => {
    const prep = pulse(phase, 0, 0.21, 0.38),
      strike = pulse(phase, 0.21, 0.38, 0.78),
      settle = pulse(phase, 0.38, 0.59, 1);
    const rhythm = t * (heavy ? 1.55 : kind === 'goblin' ? 3.85 : 2.37);
    const breath = Math.sin(rhythm),
      sway = Math.sin(rhythm * 0.61),
      look = Math.sin(rhythm * 0.39);
    const gesture = [
      breath * sway,
      Math.max(0, look) ** 4,
      Math.min(0, breath) ** 2,
      Math.sin(rhythm * 1.5),
      sway * look,
    ][gait];
    const pitch =
      rest +
      tilt * 0.4 +
      breath * (0.018 + shift * 0.22) -
      prep * (0.12 + recoil) +
      strike * (lean + recoil * 0.36) +
      settle * 0.08;
    const yaw =
      hand * (stance * 0.43 + shift * sway + prep * turn - strike * (turn + arc * 0.24) + settle * recoil);
    spine?.rotation.set(pitch, yaw, hand * (tilt + shift * gesture + prep * 0.065 - strike * stance * 0.46));
    head?.rotation.set(
      -pitch * 0.6 + 0.07 * gesture - strike * 0.09,
      -yaw * 0.56 + look * (0.08 + stance),
      tilt * 1.37 + breath * shift,
    );
    for (const { side, lead, arm, hip } of limbs) {
      const weight = lead ? 1 : -1;
      let raise = lift + (lead ? guard : stance) + gesture * (0.09 + shift) * weight;
      let open = spread + stance * 0.45 + breath * 0.052 + (flight ? 0.64 + 0.36 * sway : 0);
      let cross = 0;
      switch (move) {
        case 'slam':
          raise += (1.96 + arc) * prep + (1.17 + arc * 0.36) * strike - 0.11 * settle;
          open += prep * (0.15 + stance);
          break;
        case 'channel':
          raise += (lead ? 0.6 : 0.19) + (lead ? 0.97 : 0.55) * prep + (0.74 + arc * 0.47) * strike;
          open += 0.18 * weight * gesture + prep * (0.41 + arc) - strike * 0.13;
          break;
        case 'draw':
          raise += lead
            ? 0.53 + 0.54 * prep + 0.66 * strike
            : 0.28 + 0.37 * prep + (0.9 + arc * 0.42) * strike;
          cross = side * (lead ? 0.61 * prep : 0.24 * strike);
          open += lead ? arc * prep : 0.11 * settle;
          break;
        case 'grasp':
          raise += weight * (0.2 * gesture - 0.39 * prep) + (0.46 + arc * 0.35) * strike;
          open += 0.32 * prep + settle * recoil;
          break;
        case 'sweep':
          raise += lead ? 0.77 * prep + (0.95 + arc * 0.29) * strike : 0.26 * prep - 0.16 * strike;
          open += lead ? (0.7 + arc * 0.45) * prep + 0.22 * settle : 0.3 * strike;
          cross = side * (lead ? -0.37 * strike : 0.2 * prep);
          break;
        case 'feint':
          raise += lead ? -0.35 * prep + (1 + arc * 0.49) * strike : 0.7 * prep + 0.16 * settle;
          open += 0.21 * prep + 0.18 * settle;
          break;
        default:
          raise += lead ? -0.49 * prep + (1.05 + arc * 0.51) * strike : 0.3 * prep - 0.19 * strike;
          open += lead ? 0.21 * prep : 0.37 * strike;
      }
      arm?.rotation.set(-raise, cross, side * open);
      hip?.rotation.set(
        weight * (0.038 * gesture - stance * 0.25 + prep * 0.18 - strike * (0.24 + recoil)),
        side * 0.065,
        side * (0.05 + shift),
      );
    }
  };
}
