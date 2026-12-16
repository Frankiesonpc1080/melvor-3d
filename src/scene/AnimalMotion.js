const { sin, cos, PI } = Math;
function pulse(time, center, width) {
  const delta = Math.abs(time - center) / width;
  return delta < 1 ? 0.5 + 0.5 * cos(PI * delta) : 0;
}

// Motion traits stay stable across respawns. Reach, stance and lateral arcs
// change independently so even relatives have different silhouettes in motion.
export function animalMotion(monster, kind, bones) {
  const name = monster.name.toLowerCase();
  const hash = Array.from(monster.id).reduce(
    (n, c) => Math.imul(n ^ c.charCodeAt(0), 16777619) >>> 0,
    2166136261,
  );
  const trait = (i) => ((hash >>> i) & 31) / 31;
  const side = hash & 1 ? 1 : -1,
    lean = side * (0.11 + 0.31 * trait(1));
  const reach = 0.71 + 0.46 * trait(6);
  const height = 0.68 + 0.6 * trait(11);
  const curl = 0.38 + 0.64 * trait(16);
  const gait = 0.85 + trait(21) * 0.42;
  const ranged = monster.attackStyle === 'ranged',
    caster = monster.attackStyle === 'magic';
  const heavy = /giant|greater|elder|mammoth|bear|king|guardian|basher|big|behemoth/.test(name);
  const flutter = /moth|chick|seagull/.test(name);
  const dive = /hunting|eagle|bat|viper|hound|scouter|wolf|crawler/.test(name);
  const spine = bones.get('spine');
  const head = bones.get('head');
  const neck = bones.get('neck');
  const gaze = bones.get('gaze');
  const joints = Array.from(bones, ([key, b]) => ({
    key,
    b,
    s: key.startsWith('leg') ? (key.startsWith('leg-') ? -1 : 1) : key.endsWith('-1') ? -1 : 1,
  }));
  return (t, phase) => {
    const u = t * gait * (heavy ? 1.46 : 2.18);
    const breathe = sin(u) + 0.18 * curl * sin(u * 2);
    const glance = sin(0.63 * u) * cos(0.34 * u);
    const prep = pulse(phase, 0.19, 0.19);
    const strike = pulse(phase, 0.38, heavy ? 0.18 : 0.135);
    const settle = pulse(phase, 0.64, 0.3);
    const snap = reach * (strike - 0.59 * prep - 0.19 * settle);
    const twist = lean * (strike - 0.82 * prep + 0.23 * settle);
    const flare = height * (prep + 0.61 * strike + 0.3 * settle);
    const yaw = lean * 0.23 * glance + twist * 0.49;
    spine.rotation.set(
      0.026 * height * breathe + snap * (caster ? -0.07 : 0.12),
      yaw,
      lean * (0.086 * cos(u) + 0.2 * settle),
    );
    spine.scale.y = 1 + 0.025 * height * breathe + 0.07 * flare - 0.045 * snap;
    if (head) {
      const peck = kind === 'bird' ? pulse(u % 10, 4, 0.45) * 0.43 : 0;
      head.rotation.set(
        peck + 0.071 * breathe * height + snap * (dive ? 0.66 : caster ? -0.33 : 0.39),
        glance * lean + 0.35 * twist,
        0.12 * curl * sin(u * 0.41) + twist * 0.53,
      );
    }
    if (neck) {
      const bend = kind === 'dragon' ? 0.24 : 0.49;
      neck.rotation.set(
        0.046 * breathe + snap * bend,
        glance * lean + twist,
        0.17 * curl * sin(u) + twist * 0.55,
      );
      neck.scale.y = 1 + 0.045 * breathe + 0.19 * snap;
    }
    if (gaze) {
      gaze.rotation.set(0.26 * height * sin(u * 0.79) - 0.31 * snap, lean * sin(u) + 0.63 * twist, 0);
      gaze.scale.set(1 + 0.26 * flare, 1 - 0.81 * pulse(u % 9, 5, 0.22) + 0.27 * snap, 1 + 0.23 * strike);
    }
    if (kind === 'slime') {
      const stretch = 0.13 * height * breathe + 0.33 * snap - 0.12 * prep;
      const width = 1 / Math.sqrt(1 + stretch);
      spine.scale.set(width, 1 + stretch, width);
      spine.rotation.z = lean * (0.31 * sin(u * 2) + snap);
      spine.rotation.x = reach * (0.12 * sin(u) + 0.39 * snap);
    }
    for (const { key, b, s } of joints) {
      if (key.startsWith('wing')) {
        const beat = sin(u * (kind === 'bat' ? 4.9 : flutter ? 3 : 1.36));
        const lift = kind === 'dragon' ? 0.31 : kind === 'bat' ? 0.63 : 0.24;
        b.rotation.z = s * (beat * lift * height + 0.53 * prep - (dive ? 0.75 : 0.43) * snap) + 0.55 * twist;
        b.rotation.y = s * (curl * 0.16 * cos(u) + 0.35 * flare);
      } else if (key === 'tail' || key === 'tip') {
        const wave = u * (heavy ? 0.51 : 1.24) - (key === 'tip' ? 0.83 : 0);
        b.rotation.set(0.13 * height * cos(wave) + 0.21 * flare, 0.35 * curl * sin(wave) + twist * 1.29, 0);
      } else if (key.startsWith('hip')) {
        const diagonal = key.includes('back') ? -s : s;
        b.rotation.x = diagonal * (0.04 * curl * sin(u) + snap * (heavy ? 0.23 : 0.44));
        b.rotation.z = s * (0.024 * height * cos(u) + 0.093 * prep);
      } else if (key.startsWith('arm')) {
        b.rotation.set(
          -0.18 + 0.15 * curl * sin(u * s) - 0.67 * snap,
          s * (0.21 * breathe + 0.53 * flare),
          s * 0.27 * prep + twist,
        );
      } else if (key.startsWith('leg')) {
        const wave = sin(u * 2.5 + b.position.z * 6 + s * 1.57);
        b.rotation.y = s * (wave * 0.16 * curl + 0.23 * snap);
        b.rotation.z = s * (Math.max(0, wave) * 0.078 * height + 0.18 * flare);
      } else if (key.startsWith('tendril')) {
        const a = (Number(key.at(-1)) * PI) / 4;
        const wave = sin(u + side * a) * curl * 0.27 + flare * 0.44;
        b.rotation.set(-cos(a) * wave, twist * 0.71, sin(a) * wave);
      }
    }
    if (ranged) spine.scale.z = 1 + 0.08 * prep + 0.13 * strike;
  };
}
