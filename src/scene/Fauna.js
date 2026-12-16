import * as T from 'three';
import { detail } from './Art.js';

const charcoal = 0x222338,
  bone = 0xffeac0,
  amber = 0xffab32;
const sides = [-1, 1];

// Paired, ridged membranes with scalloped trailing edges.
export function wings(parent, color, y, size) {
  for (const side of sides) {
    const pivot = parent.userData.bindPart(side, y, 0, 'wing');
    const origin = pivot.userData.origin;
    const vertices = [],
      colors = [];
    const shoulder = [0.26, 0.08, 0.29],
      wrist = [1.14, 1.01, 0.19];
    const edge = [
      [2.25, 0.64, -0.44],
      [1.76, 0.47, -0.36],
      [1.69, 0.26, -0.98],
      [1.31, 0.26, -0.69],
      [1.09, 0.05, -1.15],
      [0.77, 0.13, -0.82],
      [0.39, 0.05, -0.91],
      shoulder,
    ];
    for (let i = 1; i < edge.length; i++) {
      const tint = new T.Color(color).multiplyScalar(i % 2 ? 0.56 : 0.86);
      for (const [x, h, z] of [wrist, edge[i - 1], edge[i]]) {
        vertices.push(x * side * size - origin.x, h * size + y - origin.y, z * size - origin.z);
        colors.push(tint.r, tint.g, tint.b);
      }
    }
    for (const [a, b] of [
      [shoulder, wrist],
      [wrist, edge[0]],
      [wrist, edge[2]],
      [wrist, edge[4]],
    ]) {
      const pts = [a, b].map(([x, h, z]) =>
        new T.Vector3(x * side * size, h * size + y, z * size).sub(origin),
      );
      const line = new T.LineCurve3(...pts);
      pivot.add(
        new T.Mesh(
          new T.TubeGeometry(line, 1, 0.038 * size, 5),
          new T.MeshStandardMaterial({ color: charcoal }),
        ),
      );
    }
    const geometry = new T.BufferGeometry();
    geometry.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
    geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
    geometry.computeVertexNormals();
    pivot.add(new T.Mesh(geometry, new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide })));
  }
}
export function fauna(parent, name, c) {
  const kind = [
    [/bat\b|\bmoth\b|shadewing|dreadwing/, 'bat'],
    [/eye|gazer/, 'eye'],
    [/goo|slime/, 'slime'],
    [/kraken|octopus|tentacle|tendril/, 'kraken'],
    [/crab|red claw/, 'crab'],
    [/snake|serpent|leech|viper|wurm|basilisk|hydra/, 'snake'],
    [/plant|bloom|thorns|sprig|treant/, 'plant'],
  ].find(([pattern]) => pattern.test(name))?.[1];
  if (!kind) return false;
  parent.userData.kind = kind;
  if (kind === 'bat') wings(parent, c, 1.05, 0.67);
  detail(parent, (add) => {
    const oval = (...p) => add('stone', ...p);
    function eyes(y, z, x, r) {
      for (const s of sides) {
        oval(bone, s * x, y, z, r, r * 1.17, r);
        oval(charcoal, s * x, y, z + 0.39 * r, r * 0.55, r * 0.72, r * 0.43);
      }
    }
    switch (kind) {
      case 'bat':
        oval(charcoal, 0, 0.98, 0, 0.68, 1, 0.61);
        oval(c, 0, 1.4, 0.13, 0.75, 0.59, 0.68);
        eyes(1.44, 0.4, 0.17, 0.18);
        for (const s of sides) {
          add('cone', c, s * 0.23, 1.76, 0.1, 0.28, 0.49, 0.22, -s * 0.32);
          add('cone', bone, s * 0.09, 1.19, 0.4, 0.07, 0.21, 0.07, Math.PI);
        }
        break;
      case 'eye':
        oval(c, 0, 1.35, 0, 1.94, 1.91, 1.92);
        oval(bone, 0, 1.35, 0.48, 1.66, 1.6, 1.16);
        oval(amber, 0, 1.35, 0.93, 0.98, 1, 0.39);
        oval(charcoal, 0, 1.35, 1.09, 0.29, 0.8, 0.2);
        oval(bone, 0.18, 1.57, 1.16, 0.16, 0.16, 0.15);
        for (let i = 0; i < 10; i++) {
          const a = (i * Math.PI) / 5;
          add('cone', charcoal, Math.sin(a), 1.35 + Math.cos(a), 0, 0.28, 0.61, 0.27, -a);
        }
        break;
      case 'slime':
        oval(c, 0, 0.58, 0, 1.72, 1.38, 1.57);
        for (let i = 0; i < 7; i++) oval(c, 0.67 * Math.sin(i), 0.21, 0.67 * Math.cos(i), 0.66, 0.49, 0.6);
        eyes(0.68, 0.69, 0.28, 0.24);
        oval(bone, 0.33, 1.1, 0.31, 0.28, 0.1, 0.16);
        break;
      case 'kraken':
        oval(c, 0, 1.36, 0, 1.7, 2, 1.61);
        eyes(1.46, 0.71, 0.32, 0.39);
        for (let i = 0; i < 8; i++) {
          const a = (i * Math.PI) / 4;
          for (let j = 0; j < 6; j++) {
            const r = 0.41 + j * 0.22,
              w = 0.57 - j * 0.067;
            oval(
              c,
              r * Math.sin(a + j * 0.08),
              0.24 + 0.077 * (j - 2.6) ** 2,
              r * Math.cos(a + j * 0.08),
              w,
              w,
              w,
            );
          }
        }
        break;
      case 'crab':
        oval(c, 0, 0.59, 0, 1.71, 0.89, 1.26);
        eyes(1, 0.39, 0.31, 0.26);
        for (const s of sides) {
          for (let i = 0; i < 4; i++)
            add('drum', c, s * 0.88, 0.31, i * 0.32 - 0.48, 0.15, 0.99, 0.14, s * 0.98);
          oval(c, s * 0.96, 0.79, 0.65, 0.66, 0.62, 0.54);
          for (const t of sides) add('cone', c, s * 0.96 + t * 0.18, 1.09, 0.65, 0.25, 0.55, 0.3, -t * 0.21);
        }
        break;
      case 'snake':
        for (let i = 0; i < 19; i++) {
          const a = i * 0.52,
            r = Math.max(0.17, 0.95 - i * 0.052);
          oval(
            i % 4 ? c : amber,
            Math.cos(a) * r,
            0.25 + i * 0.041 + Math.max(0, i - 12) * 0.147,
            Math.sin(a) * r,
            0.62,
            0.56,
            0.66,
          );
        }
        oval(c, -0.16, 1.9, 0.23, 0.92, 0.63, 1);
        for (const s of sides) {
          oval(amber, -0.16 + s * 0.34, 2, 0.48, 0.17, 0.19, 0.17);
          add('cone', bone, -0.16 + s * 0.21, 1.66, 0.56, 0.1, 0.32, 0.1, Math.PI);
        }
        break;
      case 'plant':
        add('drum', 0x31884a, 0, 0.78, 0, 0.24, 1.56, 0.26);
        for (let i = 0; i < 8; i++) {
          const a = (i * Math.PI) / 4;
          oval(c, 0.58 * Math.sin(a), 1.68 + 0.58 * Math.cos(a), 0, 0.44, 0.74, 0.29, -a);
          oval(0x68ab3e, 0.38 * Math.sin(a), 0.36, 0.38 * Math.cos(a), 0.42, 1.18, 0.42, -1.18, -a);
        }
        oval(amber, 0, 1.68, 0.16, 1, 1, 0.76);
        eyes(1.72, 0.48, 0.18, 0.2);
    }
  });
  return true;
}
