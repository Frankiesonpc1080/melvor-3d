import * as T from 'three';
import { detail } from './Art.js';

// Each flock follows an ellipse beyond the busy centre of the island.
const routes = [
  // x, z, radii, height, period, bearing, count
  [-20, 16, 12, 8, 5.3, 31, 0.7, 5],
  [16, -13, 13, 9, 8.8, 38, -0.4, 4],
  [-15, -14, 11, 8, 7.5, 26, 1.4, 5],
  [11, 20, 14, 7, 6.4, 36, -1, 4],
];

function batch(scene, count, draw) {
  const template = detail(new T.Group(), draw);
  const mesh = new T.InstancedMesh(template.geometry, template.material, count);
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  mesh.frustumCulled = false;
  scene.add(mesh);
  return mesh;
}

export function skyLife(scene) {
  const count = routes.reduce((n, r) => n + r[7], 0);
  const pearl = 0xfff4d6,
    charcoal = 0x29344c;
  const bodies = batch(scene, count, (add) => {
    add('stone', pearl, 0, 0, 0, 0.34, 0.32, 0.78);
    add('gem', 0x718ca6, 0, .104, -.105, .31, .165, .66);
    add('stone', pearl, 0, 0.105, 0.31, 0.29, 0.29, 0.31);
    add('cone', 0xf4a32d, 0, 0.083, 0.527, 0.115, 0.25, 0.135, 0, 0, Math.PI / 2);
    add('gem', 0xc66e32, 0, .044, .502, .108, .057, .229);
    for (const s of [-1, 1]) {
      add('gem', 0x586881, s * .119, .145, .317, .072, .058, .193, 0, -.09 * s);
      add('stone', charcoal, s * 0.125, 0.139, 0.377, 0.05, 0.057, 0.056);
      add('gem', 0xfffdcc, s * .149, .15, .384, .02, .028, .025);
      add('stone', charcoal, s * 0.073, 0.045, -0.38, 0.16, 0.085, 0.44, 0, -s * 0.34);
      add('stone', pearl, s * 0.042, 0.061, -0.323, 0.13, 0.075, 0.33, 0, -s * 0.28);
      add('gem', 0xd68932, s * .066, -.119, -.245, .052, .027, .209);
    }
  });
  const wings = batch(scene, count * 2, (add) => {
    add('stone', 0xc8d5df, 0.27, 0, 0, 0.72, 0.112, 0.43, 0, -0.14);
    add('gem', pearl, .267, .013, .087, .684, .119, .234, 0, -.11);
    for (let i = 0; i < 4; i++) {
      add('gem', i % 2 ? 0xdde6ec : pearl, .18 + i * .083, .004, -.151, .173, .095, .334, 0, -.42);
      add(
        'gem',
        i < 2 ? 0xc9d7e5 : charcoal,
        0.57 + i * 0.053,
        -0.01,
        -0.14 + i * 0.081,
        0.45 + i * 0.055,
        0.075,
        0.13,
        0,
        0.55 - i * 0.08,
      );
    }
  });
  const flock = [];
  for (const [x, z, rx, rz, h, period, heading, n] of routes) {
    const seabird = z > 0;
    for (let i = 0; i < n; i++) {
      const index = flock.length;
      const colour = new T.Color(seabird ? 0xffffff : [0x986143, 0x53738d, 0xc38757][i % 3]);
      bodies.setColorAt(index, colour);
      wings.setColorAt(index * 2, colour);
      wings.setColorAt(index * 2 + 1, colour);
      flock.push({ x, z, rx, rz, h, period, heading, i, seabird });
    }
  }
  const pose = new T.Object3D(),
    shoulder = new T.Object3D();
  bodies.name = 'Birds';
  let shelter=0;
  function update(t,env,dt=.016) {
    shelter=T.MathUtils.clamp(shelter+(env?.storm>.2?dt:-dt)*.25,0,1);
    bodies.visible=wings.visible=shelter<1;
    if(!bodies.visible)return;
    for (let index = 0; index < count; index++) {
      const { x, z, rx, rz, h, period, heading, i, seabird } = flock[index];
      const side = i % 2 ? 1 : -1,
        rank = Math.ceil(i / 2);
      const a = heading + (t * 2 * Math.PI) / period - rank * 0.176 - i * 0.019;
      const r = side * rank * 0.95;
      const v = t * 0.68 + index * 1.3;
      const size = (seabird ? 0.52 : 0.36) + 0.055 * (index % 3);
      pose.position.set(
        x + (rx + r) * Math.cos(a),
        h + 0.54 * Math.sin(v) + 0.22 * rank,
        z + (rz + r) * Math.sin(a),
      );
      const yaw = Math.atan2(-(rx + r) * Math.sin(a), (rz + r) * Math.cos(a));
      pose.rotation.set(-0.1 * Math.cos(v), yaw, 0.29 + 0.18 * Math.sin(a * 2), 'YXZ');
      if(shelter>0){
        const u=T.MathUtils.smoothstep(shelter,0,1);
        const nest=x>0?1:-1;
        pose.position.x+=(18*nest-pose.position.x)*u;
        pose.position.z+=(-14-pose.position.z)*u;
        pose.position.y+=(2-pose.position.y)*u;
        const turn=Math.atan2(18*nest-pose.position.x,-14-pose.position.z)-yaw;
        pose.rotation.y+=Math.atan2(Math.sin(turn),Math.cos(turn))*T.MathUtils.smoothstep(shelter,0,.2);
      }
      pose.scale.setScalar(size);
      pose.updateMatrix();
      bodies.setMatrixAt(index, pose.matrix);
      const flap =
        0.14 +
        Math.sin(t * (seabird ? 6.2 : 9.4) + index) *
          (0.07 + 0.61 * T.MathUtils.smoothstep(Math.sin(v), -0.3, 0.55));
      for (let j = 0; j < 2; j++) {
        const s = j ? 1 : -1;
        shoulder.position.set(0.097 * s, 0.066, 0);
        shoulder.rotation.set(.19 * Math.cos(t * (seabird ? 6.2 : 9.4) + index), 0, s * flap);
        shoulder.scale.set(s, s, 1);
        shoulder.updateMatrix();
        wings.setMatrixAt(index * 2 + j, shoulder.matrix.premultiply(pose.matrix));
      }
    }
    wings.instanceMatrix.needsUpdate = bodies.instanceMatrix.needsUpdate = true;
  }
  update(0);
  return update;
}
