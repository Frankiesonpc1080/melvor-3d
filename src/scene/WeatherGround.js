import * as T from 'three';
import { onStreet } from './IslandStreets.js';
import { lamps } from './GardenPaths.js';
import { detail } from './Art.js';

const { sin, cos, abs, hypot } = Math;

// One shared planar image for every puddle and wet street. Reflect just
// the island silhouettes, lamps and moving figures, never the water pass.
function reflections(world, uniforms) {
  const scene = world.scene;
  const target = new T.WebGLRenderTarget(384, 216);
  target.texture.name = 'Rain reflections';
  const mirrored = new T.Scene();
  mirrored.background = new T.Color();
  const mirrorMatrix = new T.Matrix4().makeScale(1, -1, 1).setPosition(0, 0.164, 0);
  const matte = new T.MeshBasicMaterial({ vertexColors: true });
  const bright = new T.MeshBasicMaterial({ color: 0xffc458 });
  const white = new T.Color(0xffffff);
  const pairs = [];
  function add(mesh, lit = false) {
    if (!mesh.isMesh || mesh.isInstancedMesh || !mesh.geometry.attributes.color) return;
    const proxy = new T.Mesh(mesh.geometry, lit ? bright : matte);
    proxy.matrixAutoUpdate = false;
    mirrored.add(proxy);
    pairs.push([mesh, proxy]);
  }
  for (const { home, head, torso } of world.residents.values()) {
    for (const mesh of home.root.children) add(mesh, mesh.material?.emissive?.getHex() === 0xff8936);
    add(head);
    add(torso);
  }
  for (const { group } of world.forest) add(group.children[0]);
  detail(mirrored, (draw) => {
    for (const [x, z] of lamps) {
      draw('drum', 0x4d3126, x, -0.58, z, 0.16, 1.562, 0.16);
      draw('box', 0xffca66, x, -1.39, z, 0.487, 0.533, 0.487);
    }
  }).material = matte;
  const { mirror, projection } = uniforms;
  mirror.value = target.texture;
  let last = -1;
  const hook = scene.onBeforeRender;
  scene.onBeforeRender = function (renderer, source, camera, previous) {
    hook.call(this, renderer, source, camera, previous);
    if (uniforms.wet.value < 0.013 || uniforms.clock.value - last < 0.081) return;
    if (last === -1) {
      scene.traverse((m) => {
        if (m.name === 'Rain puddle') {
          m.material.uniforms.mirror = mirror;
          m.material.uniforms.mirrored = projection;
        }
        if (m.name === 'The Wish Tree') m.children.forEach((o) => add(o));
        if (m.name === 'Spine' && m.isBone) m.children.forEach((o) => add(o));
      });
    }
    last = uniforms.clock.value;
    if (source.background?.isColor) mirrored.background.copy(source.background);
    else mirrored.background.setHex(0x7fa1ad);
    matte.color.copy(mirrored.background).lerp(white, 0.35);
    projection.value.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    for (const [m, proxy] of pairs) {
      proxy.visible = m.visible;
      let ancestor = m;
      while (ancestor.parent && proxy.visible) {
        ancestor = ancestor.parent;
        proxy.visible = ancestor.visible;
      }
      if (ancestor !== source) proxy.visible = false;
      if (proxy.visible) proxy.matrix.multiplyMatrices(mirrorMatrix, m.matrixWorld);
    }
    renderer.setRenderTarget(target);
    try {
      renderer.render(mirrored, camera);
    } finally {
      renderer.setRenderTarget(previous);
    }
  };
}

function surfaces(world, u) {
  const seen = new Set();
  function dust(mesh, kind = 'prop') {
    if (!mesh.isMesh || !mesh.material.isMeshStandardMaterial || seen.has(mesh.material)) return;
    const mat = mesh.material;
    seen.add(mat);
    const base = mat.onBeforeCompile;
    const key = mat.customProgramCacheKey();
    mat.customProgramCacheKey = () => key + ' snow ' + kind;
    mat.onBeforeCompile = function (shader, renderer) {
      base.call(this, shader, renderer);
      Object.assign(shader.uniforms, {
        packedSnow: u.snow,
        dampness: u.wet,
        rainMirror: u.mirror,
        rainProjection: u.projection,
        waterTime: u.clock,
      });
      const street = kind === 'road';
      shader.vertexShader =
        'varying vec3 landscapePos; varying float exposureUp;\n' +
        shader.vertexShader.replace(
          '#include <project_vertex>',
          `
       landscapePos=(modelMatrix*vec4(transformed,1.)).xyz;
       exposureUp=(mat3(modelMatrix)*normal).y;
       #include <project_vertex>`,
        );
      shader.fragmentShader =
        `
       varying vec3 landscapePos; varying float exposureUp;
       uniform float packedSnow, dampness, waterTime;
       uniform mat4 rainProjection;
       uniform sampler2D rainMirror;
       ` +
        shader.fragmentShader.replace(
          '#include <color_fragment>',
          `
       #include <color_fragment>
       vec2 q=landscapePos.xz;
       float deposit=.58+.122*sin(q.x*6.+sin(q.y*13.))+.156*sin(q.y*5.+q.x*3.)+.13*cos(q.x*1.7+q.y);
       float powder=smoothstep(.01,.24,packedSnow)*smoothstep(.89,1.61,deposit+packedSnow)*smoothstep(.31,.856,exposureUp);
       diffuseColor.rgb*=1.-dampness*.129;
       diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.765,.894,.999),powder*${street ? '.29' : kind === 'grass' ? '.59' : '.93'});
       `,
        );
      if (street)
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <opaque_fragment>',
          `
       if(dampness>.012){
         vec4 p=rainProjection*vec4(landscapePos,1.);
         vec2 uv=p.xy/p.w*.5+.5;
         float ripple=.002*sin(landscapePos.z*46.+waterTime*3.);
         vec3 mirrored=texture2D(rainMirror,uv+vec2(ripple,-ripple)).rgb;
         outgoingLight=mix(outgoingLight,mirrored,dampness*(.124+.308*smoothstep(.29,.91,deposit)));
       }
       #include <opaque_fragment>`,
        );
    };
  }
  const street = world.scene.getObjectByName('Island streets');
  dust(street, 'road');
  dust(world.grass, 'grass');
  for (const { home } of world.residents.values()) home.root.children.forEach((mesh) => dust(mesh));
  for (const { group } of world.forest) group.children.forEach((mesh) => dust(mesh));
  for (const { rockBody } of world.oreMeshes.values()) rockBody.traverse((mesh) => dust(mesh));
  for (const mesh of world.scene.children)
    if (mesh.isMesh && !mesh.isInstancedMesh && mesh.geometry?.attributes.color) dust(mesh);
  return street.material;
}

// Firm heel and ball with a clear gap at the instep, even at normal play zoom.
function prints(scene, u) {
  const capacity = 176,
    canvas = document.createElement('canvas');
  canvas.width = 32;
  canvas.height = 48;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.ellipse(16, 14, 12, 13, 0, 0, 2 * Math.PI);
  ctx.ellipse(16, 37, 10, 8, 0, 0, 2 * Math.PI);
  ctx.fill();
  const mesh = new T.InstancedMesh(
    new T.PlaneGeometry(0.23, 0.354).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({
      map: new T.CanvasTexture(canvas),
      transparent: true,
      depthWrite: false,
      opacity: 0.68,
    }),
    capacity,
  );
  mesh.name = 'Footsteps';
  mesh.frustumCulled = false;
  const entries = Array.from({ length: capacity }, () => ({ born: -99, colour: 0, anchor: new T.Vector3() }));
  let next = 0,
    latest = 0;
  scene.add(mesh);
  const boot = new T.Object3D(),
    tint = new T.Color(),
    history = new Map();
  function step(key, pos, t, visible, hero) {
    let h = history.get(key);
    if (!h) {
      history.set(key, { last: pos.clone(), side: 1, distance: 0 });
      return;
    }
    const dx = pos.x - h.last.x,
      dz = pos.z - h.last.z;
    const moved = hypot(dx, dz);
    h.last.copy(pos);
    if (!visible || moved > 1.2 || pos.y > 0.42 || hypot(pos.x, pos.z) > 32) {
      h.distance = 0;
      return;
    }
    h.distance += moved;
    if (!moved || h.distance < (hero ? 0.63 : 0.536)) return;
    h.distance = 0;
    const yaw = Math.atan2(dx, dz);
    const x = pos.x + cos(yaw) * h.side * 0.114,
      z = pos.z - sin(yaw) * h.side * 0.114;
    h.side *= -1;
    const focus = u.steps.value[latest];
    latest = (latest + 1) % u.steps.value.length;
    focus.set(x, z, t);
    const paved = onStreet(x, z);
    const kind = u.snow.value > 0.207 ? 'snow' : u.wet.value > 0.16 ? (paved ? 'wet' : 'mud') : null;
    if (!kind) return;
    const track = entries[next];
    next = (next + 1) % capacity;
    track.anchor.set(x, Math.max(0.05, pos.y) + (paved ? 0.034 : 0.009), z);
    track.yaw = yaw;
    track.kind = kind;
    track.born = t;
    track.colour = kind === 'snow' ? 0x63778d : kind === 'mud' ? 0x523923 : 0x503b34;
  }
  function draw(t) {
    let count = 0;
    for (const e of entries) {
      const age = t - e.born;
      const life = e.kind === 'snow' ? 11 : e.kind === 'mud' ? 7 : 4;
      if (age > life) continue;
      boot.position.copy(e.anchor);
      boot.rotation.y = e.yaw;
      boot.scale.setScalar(1 - T.MathUtils.smoothstep(age, life * 0.7, life));
      boot.updateMatrix();
      mesh.setMatrixAt(count, boot.matrix);
      mesh.setColorAt(count++, tint.setHex(e.colour));
    }
    mesh.count = count;
    if (!count) return;
    mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true;
  }
  return { mesh, entries, step, draw };
}

// One draw. Blade tips flex under a footfall, then spring back after it has passed.
function grass(world, u) {
  const vertices = [],
    weights = [],
    colors = [],
    tint = new T.Color();
  let seed = 758;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 3800; i++) {
    const a = random() * 6.28,
      r = 31.7 * Math.sqrt(random());
    const x = r * cos(a),
      z = r * sin(a);
    if (
      onStreet(x, z, 0.126) ||
      (abs(x + 22) < 4 && abs(z - 2) < 6) ||
      hypot(x + 23, z - 20) < 5.37 ||
      hypot(x, z + 25.5) < 7.45 ||
      hypot(abs(x) - 18, z + 14) < 12.89 ||
      hypot(x - 18, z - 16) < 6.8 ||
      (x > 3.4 && x < 10.8 && z > 22 && z < 28.4)
    )
      continue;
    let hidden = false;
    for (const { home } of world.residents.values())
      if (abs(x - home.x) < 1.86 && abs(z - home.z) < 1.72) {
        hidden = true;
        break;
      }
    if (hidden) continue;
    const height = 0.099 + 0.162 * random();
    tint.setHex([0x689537, 0x90bf42, 0x8baa42, 0x4e8848, 0xaab853][i % 5]);
    for (let j = -1; j <= 1; j++) {
      const dx = cos(a + j),
        dz = sin(a + j);
      for (let k = -1; k <= 1; k++) {
        const f = j * 0.079 + k * 0.041;
        vertices.push(x + dx * f, 0.049 + (k === 0 ? height : 0), z + dz * f);
        weights.push(k === 0 ? 1 : 0);
        colors.push(tint.r, tint.g, tint.b);
      }
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
  g.setAttribute('tip', new T.Float32BufferAttribute(weights, 1));
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  const mesh = new T.Mesh(
    g,
    new T.ShaderMaterial({
      uniforms: { foot: u.steps, t: u.clock, wind: u.wind, night: u.night, cover: u.snow },
      side: T.DoubleSide,
      vertexColors: true,
      vertexShader: `
     attribute float tip;
     uniform vec3 foot[10];
     uniform float t,wind,night,cover;
     varying vec3 blade;
     void main(){
       vec3 p=position;
       float flatten=0.;
       if(tip>.5){
         p.x+=.034*sin(4.*t+p.z*4.+sin(p.x*3.))+.1*wind;
         for(int i=0;i<10;i++){
           vec2 d=p.xz-foot[i].xy;
           float w=(1.-smoothstep(.0,.64,length(d)))*(1.-smoothstep(.03,.91,t-foot[i].z));
           p.xz+=d*.49*w;
           flatten=max(flatten,w);
         }
         p.y=max(.06,p.y-.202*flatten);
       }
       blade=mix(color,vec3(.74,.87,.96),cover*tip*.59)*(.51+.351*tip)*(1.-.832*night);
       gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
     }`,
      fragmentShader: `
     varying vec3 blade;
     void main(){
       gl_FragColor=vec4(blade,1.);
       #include <tonemapping_fragment>
       #include <colorspace_fragment>
     }`,
    }),
  );
  mesh.name = 'Spring grass';
  world.scene.add(mesh);
}

export function weatherGround(world) {
  const u = {
    clock: { value: 0 },
    snow: { value: 0 },
    wind: { value: 0.12 },
    night: { value: 0 },
    wet: { value: 0 },
    mirror: { value: null },
    projection: { value: new T.Matrix4() },
    steps: { value: Array.from({ length: 10 }, () => new T.Vector3(0, 0, -20)) },
  };
  const street = surfaces(world, u);
  reflections(world, u);
  grass(world, u);
  const tracks = prints(world.scene, u);
  const p = new T.Vector3();
  return {
    u,
    tracks,
    update(t, dt, e = {}, hero) {
      u.clock.value = t;
      u.wind.value = e.wind || 0;
      u.night.value = e.night || 0;
      u.wet.value = T.MathUtils.damp(u.wet.value, e.rain || 0, e.rain > 0.1 ? 1.38 : 0.21, dt);
      const flurry = e.snow || 0;
      u.snow.value = T.MathUtils.damp(
        u.snow.value,
        flurry,
        flurry > 0.2 ? 0.127 : e.rain > 0.18 ? 0.409 : 0.069,
        dt,
      );
      street.roughness = 0.97 - 0.74 * u.wet.value;
      for (const [key, rig] of world.residents) {
        p.copy(rig.root.position).add(rig.root.parent.position);
        tracks.step(key, p, t, rig.root.visible, false);
      }
      if (hero) tracks.step('player', hero, t, true, true);
      tracks.draw(t);
    },
  };
}
