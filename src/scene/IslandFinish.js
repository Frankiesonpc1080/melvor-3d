import { detail } from './Art.js';
import * as T from 'three';
import { landmarks, pigments } from './LandmarkData.js';

const palette = pigments.map((c) => new T.Color('#' + c));

// Two draws per landmark. Keep the lamps separate so twilight can warm the glass.
export function landmark(parent, name) {
  const [xyz, faces] = landmarks[name];
  const colours = [],
    panels = [],
    glass = [];
  for (let i = 0; i < faces.length; i += 4) {
    const c = faces[i + 3];
    for (let j = i; j < i + 3; j++) {
      const k = 3 * faces[j];
      (c === 15 ? glass : panels).push(xyz[k] / 1000, xyz[k + 1] / 1000, xyz[k + 2] / 1000);
      if (c !== 15) colours.push(...palette[c].toArray());
    }
  }
  function batch(positions, material, colors) {
    const geometry = new T.BufferGeometry();
    geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
    if (colors) geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
    geometry.computeVertexNormals();
    const mesh = new T.Mesh(geometry, material);
    mesh.name = name;
    mesh.castShadow = mesh.receiveShadow = !!colors;
    parent.add(mesh);
  }
  batch(
    panels,
    new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, side: T.DoubleSide }),
    colours,
  );
  if (!glass.length) return null;
  const lamp = new T.MeshStandardMaterial({ color: 0xffce62, emissive: 0xff932c, side: T.DoubleSide });
  batch(glass, lamp);
  return lamp;
}

function paint(size, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  let seed = 84729;
  draw(ctx, () => (seed = (seed * 16807) % 2147483647) / 2147483647);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

// Map cap UVs in island coordinates so worn areas and footings line up with buildings.
export function turf(mesh, kind, radius, homes = []) {
  const { position, uv, normal } = mesh.geometry.attributes;
  for (let i = 0; i < position.count; i++)
    if (normal.getY(i) > 0.9)
      uv.setXY(i, 0.5 + position.getX(i) / (2 * radius), 0.5 - position.getZ(i) / (2 * radius));
  const stone = kind === 'stone';
  mesh.material.color.setHex(0xffffff);
  mesh.material.map = paint(radius > 20 ? 1536 : 512, (c, rand) => {
    const size = c.canvas.width;
    const base = { grass: '#91b66a', stone: '#87838a', forest: '#639064' };
    c.fillStyle = base[kind];
    c.fillRect(0, 0, size, size);
    c.translate(size / 2, size / 2);
    c.scale(size / (2 * radius), size / (2 * radius));
    function wash(x, z, r, color) {
      const g = c.createRadialGradient(x, z, 0, x, z, r);
      g.addColorStop(0, color);
      g.addColorStop(1, color.slice(0, 7) + '00');
      c.fillStyle = g;
      c.fillRect(x - r, z - r, r * 2, r * 2);
    }
    const palette = stone ? ['#49415b', '#ffe6c2', '#6d6782'] : ['#346954', '#ffe28b', '#44704b'];
    for (let i = 0; i < radius * radius * 0.58; i++) {
      const x = (rand() * 2 - 1) * radius,
        z = (rand() * 2 - 1) * radius;
      wash(x, z, 1.8 + rand() * 4, palette[i % 3] + '4c');
    }
    for (let i = 0; i < radius * radius * 39; i++) {
      const x = (rand() * 2 - 1) * radius,
        z = (rand() * 2 - 1) * radius;
      c.fillStyle = palette[i % 3] + (i % 4 ? '32' : '65');
      c.beginPath();
      c.ellipse(x, z, 0.035 + rand() * 0.13, 0.015 + rand() * 0.042, rand() * 1.8, 0, Math.PI * 2);
      c.fill();
    }
    for (const { home } of homes) {
      wash(home.x, home.z, 3.45, '#273f34ea');
      wash(...home.porch, 1.45, '#997342b3');
    }
    if (kind === 'grass') {
      for (const [x, z, r] of [
        [-16, 3, 4],
        [-3, 5, 3],
        [4, 5, 4],
        [-2, 11, 3],
        [1, 13, 3],
        [19, 1, 3],
        [-22, 7, 3],
        [-10, 17, 4],
      ])
        wash(x, z, r, '#384631c2');
    }
    const shade = c.createRadialGradient(0, 0, radius * 0.8, 0, 0, radius);
    shade.addColorStop(0, 'transparent');
    shade.addColorStop(1, stone ? '#40354780' : '#2b543b73');
    c.fillStyle = shade;
    c.fillRect(-radius, -radius, 2 * radius, 2 * radius);
  });
}

// A tinted, stippled depth falloff and broken reflected light across the water.
export function water(scene, ocean) {
  const lake = new T.Mesh(
    new T.CircleGeometry(1, 10),
    new T.MeshStandardMaterial({ roughness: 0.31, metalness: 0.06 }),
  );
  lake.rotation.x = -Math.PI / 2;
  lake.rotation.z = Math.PI / 2;
  lake.scale.set(4.36, 4.85, 1);
  lake.position.set(-23, 0.196, 20);
  lake.receiveShadow = true;
  scene.add(lake);
  const clock = { value: 0 };
  for (const surface of [lake, ocean]) {
    const pond = surface === lake;
    surface.material.color.setHex(0xffffff);
    surface.material.onBeforeCompile = (shader) => {
      shader.uniforms.tideTime = clock;
      shader.vertexShader =
        'varying vec2 seaUV;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\nseaUV=(modelMatrix*vec4(position,1.0)).xz;',
        );
      shader.fragmentShader =
        'varying vec2 seaUV; uniform float tideTime;\n' +
        shader.fragmentShader.replace(
          '#include <color_fragment>',
          `#include <color_fragment>
        vec2 q=seaUV;
        float t=tideTime;
        float band=sin(3.2*q.y+sin(q.x*1.3+t*.71)+t*.9)+sin(q.x*.87-q.y*1.6+t*.73);
        float shore=${pond ? 'length((q+vec2(23.,-20.))/vec2(4.85,4.36))' : 'length(q)'};
        float mixDepth=${pond ? 'smoothstep(.36,1.,shore+band*.043)' : '1.-smoothstep(34.,52.,shore+band*.46)'};
        vec3 waterTint=mix(vec3(.012,.166,.237),vec3(.084,.586,.535),mixDepth);
        float glint=sin(q.y*11.+sin(q.x*2.-t)+t*1.8)+sin(q.x*1.4+q.y*6.5-t*.92)+band*.5;
        waterTint+=vec3(.46,.8,.76)*smoothstep(2.34,2.78,glint);
        diffuseColor.rgb=waterTint*(1.+band*.04);
      `,
        );
    };
    surface.material.customProgramCacheKey = () => (pond ? 'trout-pool' : 'open-water');
  }
  return (t) => {
    clock.value = t;
  };
}

export function terrace(obs) {
  detail(obs, (add) => {
    const brass = 0xd5a452,
      slate = 0x514561;
    for (let i = 0; i < 48; i++) {
      const a = (Math.PI * i) / 24,
        x = Math.sin(a),
        z = Math.cos(a);
      for (const r of [2.32, 3.42]) {
        add('box', brass, x * r, 0.028, z * r, r * 0.134, 0.024, 0.042, 0, a);
      }
      add(
        'box',
        i % 4 === 0 ? brass : 0xb9a9ab,
        x * 3.24,
        0.029,
        z * 3.24,
        i % 4 === 0 ? 0.083 : 0.044,
        0.03,
        i % 4 === 0 ? 0.32 : 0.15,
        0,
        a,
      );
      if (z > 0.91) continue;
      add('box', i % 2 ? 0x746781 : 0x81738a, x * 5.08, -0.08, z * 5.08, 0.64, 0.51, 0.4, 0, a);
      add('box', slate, x * 5.08, 0.21, z * 5.08, 0.67, 0.086, 0.51, 0, a);
      if (i % 6 === 0) {
        add('drum', slate, x * 5.08, 0.46, z * 5.08, 0.52, 0.47, 0.52);
        add('gem', brass, x * 5.08, 0.89, z * 5.08, 0.33, 0.64, 0.33);
      }
      if (i % 4 === 0) {
        add('gem', brass, x * 2.82, 0.04, z * 2.82, 0.28, 0.052, 0.79, 0, a);
        add('gem', 0xfff0b5, x * 2.82, 0.042, z * 2.82, 0.56, 0.06, 0.2, 0, a);
      }
    }
    for (const s of [-1, 1]) {
      for (let i = 0; i < 9; i++) {
        const a = 0.32 + i * 0.11,
          x = s * 4.51 * Math.sin(a),
          z = 4.51 * Math.cos(a);
        add('stone', i % 2 ? 0x276054 : 0x457c55, x, 0.26, z, 0.77, 0.5 + 0.29 * Math.sin(i), 0.76);
        for (let k = 0; k < 3; k++)
          add(
            'stone',
            k === 1 ? 0xffb750 : 0xe3cbff,
            x + 0.21 * Math.sin(2 * k),
            0.54 + 0.17 * Math.sin(i),
            z + 0.18 * Math.cos(2 * k),
            0.17,
            0.18,
            0.17,
          );
      }
    }
  });
}

export function gardenBed(group, id) {
  const seed = [...id].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 0);
  const fruit = {
    carrot: 0xf68129,
    tomatoes: 0xf03722,
    strawberries: 0xed3349,
    cherry: 0xc51a36,
    ancient_wildberry: 0x694a96,
    pumpkin: 0xff8024,
    cabbage: 0x7fc450,
    watermelons: 0x39833c,
    onions: 0xf4e4cc,
    potatoes: 0xc99555,
    chilli: 0xd8261b,
    ancient_carrot: 0xe06544,
  };
  detail(group, (add) => {
    if (/logs|apple|bananas/.test(id)) {
      const canopy = { apple: 0x699e43, maple_logs: 0xe65528, magic_logs: 0x7659ac, carrion_logs: 0x673463 };
      add('drum', 0x744023, 0, 0.57, 0, 0.24, 1.12, 0.24);
      for (let j = 0; j < 6; j++) {
        const a = j * 1.047,
          x = Math.cos(a) * 0.41,
          z = Math.sin(a) * 0.41;
        add('stone', canopy[id] || 0x38884a, x, 1.21 + 0.1 * Math.sin(j * 4), z, 0.93, 1.04, 0.96);
        if (id === 'apple' || id === 'bananas')
          add('stone', id === 'apple' ? 0xdc3144 : 0xffde44, x * 1.8, 1.18, z * 1.8, 0.25, 0.29, 0.25);
      }
      add('stone', 0x89af47, 0, 1.66, 0, 1.27, 0.93, 1.24);
      return;
    }
    const herb = id.endsWith('_herb') || id === 'snape_grass';
    for (let i = 0; i < 6; i++) {
      const x = ((i % 3) - 1) * 0.63,
        z = i < 3 ? 0.44 : -0.44,
        h = 0.5 + 0.1 * Math.sin(seed + i);
      if (id === 'mushrooms') {
        add('drum', 0xffe2b0, x, 0.15, z, 0.13, 0.29, 0.13);
        add('stone', 0xd35432, x, 0.34, z, 0.54, 0.31, 0.54);
        continue;
      }
      const tall = /corn|starfruit/.test(id);
      const r = /pumpkin|watermelons|cabbage/.test(id) ? 0.51 : 0.3;
      const y = tall ? h + 0.36 : herb ? h + 0.1 : r > 0.4 ? 0.25 : 0.19;
      add('drum', 0x416432, x, y * 0.5, z, 0.056, y, 0.056);
      for (let j = 0; j < 4; j++) {
        const a = i + j * 1.57;
        add(
          'gem',
          j % 2 ? 0x77b645 : 0x3b833f,
          x + 0.15 * Math.sin(a),
          y * 0.51 + 0.06,
          z + 0.15 * Math.cos(a),
          0.16,
          tall ? 0.67 : 0.42,
          0.13,
          0,
          a,
          0.9,
        );
      }
      if (herb) {
        for (let j = 0; j < 3; j++)
          add(
            'stone',
            [0xb277ee, 0xf8858f, 0x8ed3ff, 0xffcc44][seed % 4],
            x,
            y + j * 0.106,
            z,
            0.27 - 0.04 * j,
            0.24,
            0.24 - 0.03 * j,
          );
      } else add('stone', fruit[id] || 0xffd152, x, y, z, r, tall ? 0.56 : r, r);
    }
  });
}

// Preserve a soft footing in mist and at dusk, when directional shadows fade.
export function footShadows(scene, hero, enemy, residents) {
  const actors = [hero, enemy, ...residents.values()];
  const map = paint(64, (c) => {
    const g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
    for (const [r, color] of [
      [0, '#1b0f25a4'],
      [0.44, '#1b0f2559'],
      [1, '#1b0f2500'],
    ])
      g.addColorStop(r, color);
    c.fillStyle = g;
    c.fillRect(0, 0, 64, 64);
  });
  const patch = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }),
    actors.length,
  );
  patch.frustumCulled = false;
  patch.raycast = () => {};
  patch.instanceMatrix.setUsage(T.DynamicDrawUsage);
  scene.add(patch);
  const temp = new T.Object3D();
  return () => {
    patch.count = 0;
    for (const actor of actors) {
      if (!actor.root.visible) continue;
      // Agility uses local rig motion while the network anchor stays at the start line.
      if (actor === hero && hero.mode === 'agility' && !hero.isMoving) {
        hero.step.getWorldPosition(temp.position);
        temp.position.y = hero.root.position.y;
      } else actor.root.getWorldPosition(temp.position);
      const { x, z } = temp.position;
      const arena = (x - 18) ** 2 + (z - 16) ** 2 < 36;
      temp.position.y = arena ? 0.169 : Math.max(0.121, temp.position.y + 0.022);
      const span = actor === enemy ? 2.6 : 1.6;
      temp.scale.set(span, 1, span * 0.73);
      temp.updateMatrix();
      patch.setMatrixAt(patch.count++, temp.matrix);
    }
    patch.instanceMatrix.needsUpdate = true;
  };
}
