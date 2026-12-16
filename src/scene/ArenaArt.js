import * as T from 'three';
import { detail } from './Art.js';

const jade = 0x247367,
  brass = 0xd59540,
  linen = 0xffebb5,
  ink = 0x343651;
const tau = Math.PI * 2;

// Flat tesserae keep both the hero and the enemy standing on the sand plane.
function compass(arena) {
  const vertices = [],
    colours = [];
  function triangle(c, a, b, d) {
    const colour = new T.Color(c);
    for (const [x, z] of [a, b, d]) {
      vertices.push(x, 0.145, z);
      colours.push(colour.r, colour.g, colour.b);
    }
  }
  const polar = (a, r) => [Math.cos(a) * r, Math.sin(a) * r];
  for (let i = 0; i < 24; i++) {
    const a = (i * tau) / 24,
      b = ((i + 1) * tau) / 24;
    for (const [r, w, c] of [
      [0.45, 0.13, brass],
      [1.12, 0.056, jade],
      [3.68, 0.06, brass],
      [5.69, 0.08, jade],
    ]) {
      triangle(c, polar(a, r), polar(a, r + w), polar(b, r + w));
      triangle(c, polar(a, r), polar(b, r), polar(b, r + w));
    }
    triangle(i % 2 ? jade : ink, [0, 0], polar(a, 0.45), polar(b, 0.45));
    const tip = polar((a + b) / 2, 4.39),
      end = polar((a + b) / 2, 5);
    triangle(i % 2 ? jade : brass, polar(a + 0.045, 4.72), tip, end);
    triangle(linen, polar(b - 0.045, 4.72), tip, end);
  }
  for (let i = 0; i < 12; i++) {
    const a = (i * tau) / 12,
      tip = polar(a, i % 2 || i === 0 ? 1.31 : 1.91);
    triangle(brass, polar(a - 0.23, 0.59), polar(a, 0.59), tip);
    triangle(linen, polar(a + 0.23, 0.59), polar(a, 0.59), tip);
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
  geo.setAttribute('color', new T.Float32BufferAttribute(colours, 3));
  geo.computeVertexNormals();
  const mesh = new T.Mesh(
    geo,
    new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.95 }),
  );
  mesh.receiveShadow = true;
  arena.add(mesh);
}

// The arch and the sigil below an arriving opponent share one clock.
function stargate(arena, portal) {
  const clock = { value: 0 };
  const arch = new T.Shape();
  arch.moveTo(-1.08, .05);
  arch.lineTo(1.08, .05);
  arch.absarc(0, 1.74, 1.08, 0, Math.PI, false);
  arch.closePath();
  function surface(parent, geometry, name, fragment) {
    const mesh = new T.Mesh(geometry, new T.ShaderMaterial({
      uniforms: { clock },
      side: T.DoubleSide,
      vertexShader: `
        varying vec2 coord;
        void main(){
          coord=position.xy;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader: `
        varying vec2 coord;
        uniform float clock;
        float stroke(float d, float width) {
          float aa=max(.001,fwidth(d)*.65);
          return 1.-smoothstep(width-aa,width+aa,abs(d));
        }
        ${fragment}
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        }`,
    }));
    mesh.name = name;
    parent.add(mesh);
    return mesh;
  }
  const vortex = surface(portal, new T.ShapeGeometry(arch, 24), 'The star well', `
    float hash(vec2 p) {
      vec3 h=fract(p.xyx*vec3(.1031,.103,.0973));
      h+=dot(h,h.yzx+33.33);
      return fract((h.x+h.y)*h.z);
    }
    float stars(vec2 p){
      vec2 cell=floor(p);
      float seed=hash(cell);
      vec2 d=abs(fract(p)-.18-.64*vec2(seed,hash(cell+91.)));
      float size=.05+.052*seed;
      float sparkle=.45+.55*pow(.5+.5*sin(clock*2.65+seed*65.),3.);
      float core=1.-smoothstep(.0,size+.022,length(d));
      float rays=exp(-10.*max(d.x,d.y)-51.*min(d.x,d.y));
      return (core+rays*step(.76,seed)*2.)*sparkle;
    }
    void main(){
      vec2 p=vec2(coord.x,(coord.y-1.43)*.81);
      float r=length(p);
      float a=atan(p.y,p.x+.00001);
      float t=.84*clock;
      float edge=min(coord.y-.05,1.08-length(vec2(coord.x,max(coord.y-1.74,0.))));
      // Three folded curtains of indigo light running towards the centre.
      float phase=3.*a+14.*r-t+1.26*sin(2.*a+r*3.+t*.49);
      float fold=.5+.5*sin(phase);
      float cloud=.5+.5*cos(a-7.*r+t*.46+sin(phase)*.58);
      vec3 colour=vec3(.011,.009,.064);
      colour+=vec3(.165,.024,.405)*fold*fold;
      colour+=vec3(.046,.14,.306)*cloud;
      colour+=vec3(.086,.68,.96)*pow(fold,9.)*cloud;
      colour+=vec3(.59,.18,.66)*pow(cloud,6.)*(1.-fold);
      colour*=smoothstep(.016,.55,r)*(.54+.46*smoothstep(0.,.42,edge));
      vec2 orbit=vec2(cos(a+t*.115-r),sin(a+t*.115-r))*r;
      colour+=vec3(1.8,1.65,1.45)*(stars(p*5.2)+.92*stars(orbit*3.5));
      colour+=vec3(.44,.5,1.1)*exp(-12.*max(0.,edge));
      colour+=vec3(.42,.26,.9)*stroke(edge-.067,.011);
      float eye=r-.126-.013*sin(t*2.1);
      colour+=vec3(.12,.38,.72)*exp(-abs(eye)*19.)*(.44+.56*fold);
      colour+=vec3(.6,.29,.99)*exp(-r*32.);
      gl_FragColor=vec4(colour,1.);
  `);
  vortex.position.z = .16;
  const seal = surface(arena, new T.CircleGeometry(1.16, 64), 'Arrival seal', `
    void main(){
      float r=length(coord);
      float a=atan(coord.y,coord.x+.00001);
      float c=cos(8.*a);
      float gleam=.5+.5*cos(3.*a-clock*.89);
      vec3 lapis=vec3(.055,.04,.098);
      vec3 gilt=vec3(.89,.5,.13);
      vec3 pearl=vec3(.5,.34,.87)+vec3(.61,.52,.5)*gleam;
      vec3 colour=mix(lapis,vec3(.25,.135,.36),smoothstep(.16,.88,r));
      colour=mix(colour,gilt,stroke(r-1.111,.042)+stroke(r-.78,.022));
      colour=mix(colour,pearl,stroke(r-.864,.019)+stroke(r-.31,.022));
      // Eight lancets and a ring of tiny enamel lozenges.
      float ray=(1.-c)*.57+abs(r-.453)*3.03;
      colour=mix(colour,gilt,(1.-smoothstep(.76,.88,ray))*(.69+.31*step(0.,sin(a*8.))));
      float lozenge=abs(r-.978)+.136*(1.-cos(16.*a));
      colour=mix(colour,pearl,1.-smoothstep(.061,.086,lozenge));
      gl_FragColor=vec4(colour,1.);
  `);
  seal.rotation.x = -Math.PI / 2;
  seal.position.set(2.5, .158, 0);
  return clock;
}

export function arenaArt(arena, portal, lamps) {
  compass(arena);
  const clock = stargate(arena, portal);
  const reduced = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  const fires = [];
  detail(arena, (add) => {
    for (const i of [0, 3, 8, 9, 10]) {
      const a = (i * tau) / 12,
        x = 6 * Math.cos(a),
        z = 6 * Math.sin(a);
      const rear = z < -0.1,
        h = rear ? 3.6 : 1.3;
      if (rear) {
        // Gilt piping, hanging finials and a two-tone north star on each banner.
        for (const s of [-1, 1]) {
          add('box', brass, x + s * 0.358, 2.23, z + 0.57, 0.059, 1.94, 0.03);
          add('gem', brass, x + s * 0.36, 1.2, z + 0.57, 0.12, 0.32, 0.13);
          add('box', linen, x + s * 0.16, 1.61, z + 0.58, 0.43, 0.073, 0.04, s * 0.58);
        }
        add('box', brass, x, 3.21, z + 0.55, 1.13, 0.1, 0.13);
        add('gem', linen, x, 2.43, z + 0.59, 0.55, 1.13, 0.09);
        add('gem', brass, x, 2.43, z + 0.64, 0.76, 0.41, 0.08);
        add('gem', jade, x, 2.43, z + 0.69, 0.23, 0.33, 0.07);
      }
      add('drum', ink, x, h + 0.1, z, 0.66, 0.15, 0.66);
      add('cone', 0x844533, x, h + 0.26, z, 0.97, 0.49, 0.97, Math.PI);
      add('drum', brass, x, h + 0.51, z, 1.04, 0.083, 1.04);
      fires.push([x, h + 0.5, z]);
    }
    // Broken masonry follows the rear arc only.
    for (let i = 0; i < 8; i++) {
      const a = ((7.54 + i * 0.245) * tau) / 12;
      for (let j = 0; j < 2 + (i % 3); j++) {
        const b = a + 0.019 * (j % 2);
        add(
          'box',
          j % 2 ? 0x788499 : 0x647488,
          6.37 * Math.cos(b),
          0.22 + 0.4 * j,
          6.37 * Math.sin(b),
          0.68,
          0.38,
          0.79,
          0,
          -b,
        );
      }
    }
  });
  const glow = detail(arena, (add) => {
    for (const [x, y, z] of fires) {
      add('stone', 0xff7e1b, x, y, z, 0.92, 0.32, 0.91);
      for (const s of [-1, 1])
        add('cone', 0xffc450, x + s * 0.12, y + 0.29, z, 0.39, s > 0 ? 0.64 : 0.87, 0.44, s * 0.24);
    }
  });
  glow.material.emissive.setHex(0xff6b13);
  glow.castShadow = false;
  const pos = new T.BufferAttribute(new Float32Array(fires.length * 6 * 3), 3);
  pos.setUsage(T.DynamicDrawUsage);
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', pos);
  const sparks = new T.Points(
    geo,
    new T.PointsMaterial({
      color: 0xffda7c,
      size: 0.065,
      transparent: true,
      opacity: 0.84,
      depthWrite: false,
    }),
  );
  sparks.frustumCulled = false;
  arena.add(sparks);
  function update(t) {
    clock.value = reduced?.matches ? 4 : t;
    lamps.emissiveIntensity = 1.24 + .21 * Math.sin(2.3 * t);
    glow.material.emissiveIntensity = 0.97 + 0.22 * Math.sin(8 * t) + 0.15 * Math.sin(13 * t);
    for (let i = 0; i < pos.count; i++) {
      const [x, y, z] = fires[i % fires.length],
        f = (t * 0.79 + i * 0.618) % 1;
      pos.setXYZ(
        i,
        x + 0.24 * Math.sin(4 * f + i) + f * f * 0.29,
        y + f * 1.37,
        z + 0.19 * Math.cos(i * 7 + f * 4),
      );
    }
    pos.needsUpdate = true;
  }
  update(0);
  return update;
}
