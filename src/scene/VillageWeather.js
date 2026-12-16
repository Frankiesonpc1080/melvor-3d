import * as T from 'three';
import { detail } from './Art.js';

const gold = 0xfcc75c,
  cream = 0xffecc4;
const palette = [0xb94149, 0x217a74, 0x5342a0, 0xd47631, 0x2f69a1, 0xb04772];
const arc = Math.PI / 4;

function umbrella(tint, tall) {
  const grip = new T.Group(),
    fabric = new T.Group();
  const height = tall ? 1.91 : 1.65;
  const cx = 0.3,
    cz = -0.33;
  fabric.position.set(cx, height, cz);
  grip.add(fabric);
  detail(grip, (add) => {
    add('drum', 0x522e28, 0, 0.39, 0, 0.05, 0.99, 0.05);
    add('drum', gold, 0, -0.13, 0, 0.086, 0.12, 0.086);
    const delta = new T.Vector3(cx, height - 0.84, cz);
    const rot = new T.Euler().setFromQuaternion(
      new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), delta.clone().normalize()),
    );
    add('drum', gold, cx / 2, 0.84 + delta.y / 2, cz / 2, 0.045, delta.length(), 0.045, rot.z, rot.y, rot.x);
  });
  const verts = [],
    colors = [];
  function point(a, r, h) {
    return [r * Math.cos(a), h, r * Math.sin(a)];
  }
  for (let i = 0; i < 8; i++) {
    const a = arc * i,
      b = a + arc;
    const hue = new T.Color(i % 2 ? cream : tint);
    function facet(...vertices) {
      for (const v of vertices) {
        verts.push(...v);
        colors.push(hue.r, hue.g, hue.b);
      }
    }
    const top = [0, 0, 0],
      l = point(a, 0.63, -0.13),
      r = point(b, 0.63, -0.13);
    const edge = point(a, 1.01, -0.44),
      end = point(b, 1.01, -0.44);
    facet(top, r, l);
    facet(l, r, end);
    facet(end, edge, l);
    facet(edge, end, point(a + arc / 2, 0.95, -0.55));
  }
  const cloth = new T.BufferGeometry();
  cloth.setAttribute('position', new T.Float32BufferAttribute(verts, 3));
  cloth.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  cloth.computeVertexNormals();
  const cover = new T.Mesh(
    cloth,
    new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, flatShading: true }),
  );
  cover.castShadow = true;
  fabric.add(cover);
  detail(fabric, (add) => {
    add('gem', gold, 0, 0.055, 0, 0.16, 0.23, 0.16);
    for (let i = 0; i < 8; i++) {
      const a = i * arc;
      add('stone', gold, ...point(a, 1.01, -0.44), 0.083, 0.12, 0.083);
      add('drum', 0x583422, ...point(a, 0.49, -0.32), 0.028, 1, 0.028, -1.8, -a);
    }
  });
  return { grip, fabric };
}

// Called after villageMotion resets the walking and working pose.
export function villageWeather(rig, skill) {
  const seed = Array.from(skill).reduce((sum, c) => sum * 31 + c.charCodeAt(0), 7) >>> 0;
  const tint = palette[seed % palette.length];
  const { grip, fabric } = umbrella(tint, ['summoning', 'astrology', 'herblore'].includes(skill));
  grip.name = 'Umbrella';
  rig.torso.add(grip);
  const scarf = detail(rig.torso, (add) => {
    add('drum', tint, 0, 0.666, 0, 0.81, 0.186, 0.75);
    add('drum', cream, 0, 0.704, 0, 0.82, 0.033, 0.76);
    add('stone', tint, 0.21, 0.625, 0.304, 0.235, 0.2, 0.19);
  });
  const ends = detail(scarf, (add) => {
    add('box', tint, 0, -0.21, 0, 0.164, 0.44, 0.064);
    for (const y of [-0.29, -0.36]) add('box', cream, 0, y, 0, 0.169, 0.037, 0.07);
    for (const x of [-0.066, -0.022, 0.022, 0.066]) add('box', gold, x, -0.457, 0, 0.027, 0.081, 0.051);
  });
  ends.position.set(0.21, 0.624, 0.36);
  for (const prop of [grip, scarf]) {
    prop.visible = false;
    prop.traverse((o) => {
      o.raycast = () => {};
    });
  }
  const palm = new T.Vector3();
  return (t, env, place) => {
    const inside = place === 'home';
    const wet = inside ? 0 : env.rain || 0,
      cold = inside ? 0 : env.snow || 0;
    const gust = inside ? 0 : (env.wind || 0) * (0.72 + 0.28 * Math.sin(2.3 * t + (seed % 21)));
    grip.visible = wet > 0.12;
    scarf.visible = cold > 0.1;
    if (inside) return;
    const shiver = cold * 0.018 * Math.sin(t * 17 + (seed % 13));
    rig.torso.rotation.x += gust * 0.077 + cold * 0.047 + shiver;
    rig.head.rotation.x += wet * 0.084 + cold * 0.09;
    rig.head.rotation.z += shiver - gust * 0.04;
    if (grip.visible) {
      rig.left.rotation.set(-1.31 + 0.04 * Math.sin(t * 2.5), 0, -0.15);
      palm.set(-0.065, -0.4, 0.08).applyQuaternion(rig.left.quaternion).add(rig.left.position);
      grip.position.copy(palm);
      grip.rotation.set(-rig.torso.rotation.x * 0.58, 0, -rig.torso.rotation.z * 0.65 + gust * 0.075);
      fabric.rotation.y = 0.09 * Math.sin(t * 1.7 + (seed % 7));
      fabric.rotation.x = 0.07 * gust;
    }
    if (scarf.visible) {
      ends.rotation.z = 0.12 + gust * (0.49 + 0.17 * Math.sin(t * 5));
      ends.rotation.x = -0.14 - 0.16 * gust;
      if (!grip.visible) rig.left.rotation.x -= cold * 0.36;
    }
  };
}
