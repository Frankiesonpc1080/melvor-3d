import * as T from 'three';

// Rigid attachments keep the hard edges of the painted, faceted meshes.
export function rigCreature(model, kind) {
  const bones = new Map();
  const dragon = kind === 'dragon';
  function joint(name, x, y, z, parent = model) {
    if (bones.has(name)) return bones.get(name);
    const bone = new T.Bone();
    bone.name = name;
    bone.position.set(x, y, z).sub(parent.userData.origin || new T.Vector3());
    bone.userData.origin = new T.Vector3(x, y, z);
    parent.add(bone);
    bones.set(name, bone);
    return bone;
  }
  const body = joint('spine', 0, 0.54, 0);
  function bind(x, y, z, shape) {
    kind = model.userData.kind || kind;
    const bat = kind === 'bat';
    const s = x < 0 ? -1 : 1,
      a = Math.abs(x);
    if (shape === 'wing')
      return joint('wing' + s, s * (bat ? 0.174 : 0.26), bat ? 1.104 : 1.44, bat ? 0.194 : 0.29, body);
    switch (kind) {
      case 'dragon':
      case 'beast':
        if (y < 0.7)
          return joint(
            'hip' + (z > 0 ? 'front' : 'back') + s,
            s * (dragon ? 0.43 : 0.3),
            dragon ? 0.96 : 0.52,
            z,
          );
        if (z < -0.67 && a < 0.1) {
          const base = joint('tail', 0, dragon ? 1.15 : 0.81, dragon ? -0.68 : -0.51, body);
          return z < (dragon ? -1.38 : -0.88)
            ? joint('tip', 0, dragon ? 1.27 : 0.94, dragon ? -1.38 : -0.88, base)
            : base;
        }
        if (dragon && y > 1.78 && z > 0.7) {
          const neck = joint('neck', 0, 1.45, 0.65, body);
          return y > 2.05 ? joint('head', 0, 2.16, 1, neck) : neck;
        }
        if (!dragon && z > 0.6) return joint('head', 0, 0.95, 0.5, body);
        return body;
      case 'bird':
        if (y < 0.28) return joint('hip' + s, s * 0.15, 0.29, 0);
        if (a > 0.24) return joint('wing' + s, s * 0.26, 0.68, 0, body);
        return y > 0.7 && z > 0 ? joint('head', 0, 0.73, 0.24, body) : body;
      case 'bat':
        return y > 1.16 ? joint('head', 0, 1.2, 0.1, body) : body;
      case 'eye':
        return z > 0.65 ? joint('gaze', 0, 1.35, 0.3, body) : body;
      case 'slime':
        return body;
      case 'kraken':
        if (y < 0.82) {
          const i = Math.round(
            ((Math.atan2(x, z) - (0.08 * (Math.hypot(x, z) - 0.41)) / 0.22) * 4) / Math.PI,
          );
          return joint(
            'tendril' + ((i + 8) % 8),
            0.41 * Math.sin((i * Math.PI) / 4),
            0.5,
            0.41 * Math.cos((i * Math.PI) / 4),
            body,
          );
        }
        return body;
      case 'plant':
      case 'snake':
        return y > 0.84 ? joint('neck', 0, 0.82, 0, body) : model;
      case 'crab':
        if (y < 0.45) return joint('leg' + s + ':' + Math.round(z * 4), s * 0.54, 0.47, z);
        return a > 0.65 ? joint('arm' + s, s * 0.65, 0.63, 0.42, body) : body;
      case 'spider':
        return a > 0.68 ? joint('leg' + s + ':' + Math.round(z * 3), s * 0.47, 0.58, z, body) : body;
      case 'golem':
        if (y < 0.65) return joint('hip' + s, s * 0.46, 0.91, 0);
        return a > 0.86 ? joint('arm' + s, s * 0.89, 1.72, 0, body) : body;
      default:
        if (y < 0.68) return joint('hip' + s, s * 0.18, 0.67, 0);
        if (a > 0.41) return joint('arm' + s, s * 0.46, 1.45, 0, body);
        return y > 1.56 ? joint('head', 0, 1.55, 0, body) : body;
    }
  }
  model.userData.bindPart = bind;
  return {
    finish() {
      delete model.userData.bindPart;
      for (const mesh of [...model.children]) {
        if (!mesh.isMesh) continue;
        const parent = bind(...mesh.position.toArray());
        if (parent === model) continue;
        mesh.position.sub(parent.userData.origin);
        parent.add(mesh);
      }
    },
    pose(t, attack, hit) {
      const bat = kind === 'bat';
      const breath = Math.sin(t * 2.7);
      body.rotation.x = attack * 0.15 - hit * 0.13 + breath * 0.022;
      body.scale.y = 1 + breath * (kind === 'slime' ? 0.14 : 0.023);
      if (kind === 'slime') body.position.y = 0.54 * body.scale.y;
      for (const [name, bone] of bones) {
        const side = name.endsWith('-1') ? -1 : 1;
        if (name === 'head') bone.rotation.set(breath * 0.055 + attack * 0.14, Math.sin(t * 1.4) * 0.14, 0);
        if (name === 'gaze') bone.rotation.y = Math.sin(t * 1.67) * 0.25;
        if (name === 'neck') bone.rotation.z = Math.sin(t * 2) * 0.09;
        if (name === 'tail' || name === 'tip')
          bone.rotation.y = Math.sin(t * 2.8 - (name === 'tip' ? 1 : 0)) * 0.22;
        if (name.startsWith('hip')) bone.rotation.x = attack * side * (name.includes('back') ? 0.36 : -0.46);
        if (name.startsWith('arm'))
          bone.rotation.x = -0.13 + side * breath * 0.09 - attack * (side > 0 ? 1.1 : 0.38);
        if (name.startsWith('wing'))
          bone.rotation.z = side * Math.sin(t * (bat ? 11 : 4)) * (bat ? 0.66 : 0.24);
        if (name.startsWith('leg')) bone.rotation.y = Math.sin(t * 5 + bone.position.z * 6) * 0.105;
        if (name.startsWith('tendril')) bone.rotation.x = Math.sin(t * 3 + Number(name.at(-1))) * 0.19;
      }
    },
  };
}
