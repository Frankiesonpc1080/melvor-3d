import { townLots, districts, districtCount } from './TownPlan.js';
import { townTerrain } from './TownTerrain.js';
import { townCrowd } from './TownCrowd.js';
import { landmark, turf, water, gardenBed, terrace } from './IslandFinish.js';
import { skyLife } from './SkyLife.js';
import { seaLife, wave } from './SeaLife.js';
import { gardenPaths } from './GardenPaths.js';
import { arenaArt } from './ArenaArt.js';
import { stock, settleTown, cullTown } from './Workshops.js';
import { relic } from './Relics.js';
import { winter } from './Winter.js';
import { meadow } from './Meadow.js';
import { villagers } from './Villagers.js';
import { landscape, foliage, dress, detail } from './Art.js';
import * as THREE from 'three';
import { MINING_ORES, TREES } from '../data/gameData.js';

function flatMat(color, opts = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: opts.roughness ?? 0.85,
    metalness: opts.metalness ?? 0.05,
    flatShading: true,
    emissive: opts.emissive ?? 0x000000,
    emissiveIntensity: opts.emissiveIntensity ?? 0,
    transparent: opts.transparent ?? false,
    opacity: opts.opacity ?? 1,
  });
}

function tagInteractable(obj, meta) {
  obj.userData.interact = meta;
  obj.traverse((child) => {
    if (child.isMesh) child.userData.interact = meta;
  });
}

export const ZONE_SPOTS = {
  overview:     new THREE.Vector3(0, 0, 8.5),
  woodcutting:  new THREE.Vector3(-16.0, 0, -11.0),
  mining:       new THREE.Vector3(16.0, 0, -11.0),
  fishing:      new THREE.Vector3(-22.2, 0.52, 20.6),
  cooking:      new THREE.Vector3(-3.0, 0, 6.2),
  firemaking:   new THREE.Vector3(-6.2, 0, 6.2),
  smithing:     new THREE.Vector3(3.6, 0, 6.65),
  fletching:    new THREE.Vector3(7.5, 0, 6.2),
  crafting:     new THREE.Vector3(5.65, 0, 9),
  bank:         new THREE.Vector3(-2.0, 0, 13.0),
  shop:         new THREE.Vector3(2.2, 0, 13.0),
  thieving:     new THREE.Vector3(-7.2, 0, 16.58),
  farming:      new THREE.Vector3(-22, 0, 1.1),
  runecrafting: new THREE.Vector3(-2.42, 0, -15.38),
  prayer:       new THREE.Vector3(2.6, 0, -15.77),
  herblore:     new THREE.Vector3(19.95, 0, 4.24),
  summoning:    new THREE.Vector3(20.85, 0, -2.1),
  astrology:    new THREE.Vector3(0.42, 1.1, -23.35),
  agility:      new THREE.Vector3(-25.5, 0, -3.5),
  township:     new THREE.Vector3(-9.5, 0, 21.5),
  combat:       new THREE.Vector3(15.5, 0, 16.0),
};

export const HERO_COMBAT_POS = new THREE.Vector3(15.5, 0, 16.0);
export const ENEMY_SPAWN_POS = new THREE.Vector3(20.5, 0, 16.0);

export const CAMERA_PRESETS = {
  overview:     { pos: new THREE.Vector3(0, 45, 58),       target: new THREE.Vector3(0, 1.0, 2.5) },
  woodcutting:  { pos: new THREE.Vector3(-30, 23, 6),      target: new THREE.Vector3(-17, 2.2, -13) },
  mining:       { pos: new THREE.Vector3(31, 19, 6),       target: new THREE.Vector3(17.5, 2.0, -13) },
  fishing:      { pos: new THREE.Vector3(-32, 11, 30),     target: new THREE.Vector3(-20, 1.0, 19) },
  cooking:      { pos: new THREE.Vector3(-10, 8.5, 16),    target: new THREE.Vector3(-4.2, 1.2, 5.2) },
  firemaking:   { pos: new THREE.Vector3(-12, 8.5, 16),    target: new THREE.Vector3(-6.2, 1.2, 5.2) },
  smithing:     { pos: new THREE.Vector3(12, 8.5, 16),     target: new THREE.Vector3(5.6, 1.2, 5.8) },
  fletching:    { pos: new THREE.Vector3(14, 8.5, 16),     target: new THREE.Vector3(7.5, 1.2, 5.8) },
  crafting:     { pos: new THREE.Vector3(13, 8.5, 17),     target: new THREE.Vector3(6.5, 1.2, 8.2) },
  bank:         { pos: new THREE.Vector3(0, 10, 24),       target: new THREE.Vector3(-1, 1.4, 14) },
  shop:         { pos: new THREE.Vector3(0, 10, 24),       target: new THREE.Vector3(1, 1.4, 14) },
  thieving:     { pos: new THREE.Vector3(-12, 9.5, 24),    target: new THREE.Vector3(-6.5, 1.4, 14.5) },
  farming:      { pos: new THREE.Vector3(-32, 13, 10),     target: new THREE.Vector3(-22, 1.0, 1.0) },
  runecrafting: { pos: new THREE.Vector3(-7, 11, -3),      target: new THREE.Vector3(-2.5, 1.8, -16.5) },
  prayer:       { pos: new THREE.Vector3(7, 11, -3),       target: new THREE.Vector3(2.5, 1.8, -16.5) },
  herblore:     { pos: new THREE.Vector3(31, 11, 10),      target: new THREE.Vector3(21, 1.4, 0) },
  summoning:    { pos: new THREE.Vector3(32, 11, 7),       target: new THREE.Vector3(22.5, 1.4, -2) },
  astrology:    { pos: new THREE.Vector3(0, 14, -10),      target: new THREE.Vector3(0, 2.5, -25) },
  agility:      { pos: new THREE.Vector3(-36, 12, 6),      target: new THREE.Vector3(-26, 1.5, -3) },
  township:     { pos: new THREE.Vector3(-14, 14, 34),     target: new THREE.Vector3(-10, 1.5, 22) },
  equipment:    { pos: new THREE.Vector3(0, 28, 38),       target: new THREE.Vector3(0, 1.2, 3) },
  combat:       { pos: new THREE.Vector3(14.8, 8.6, 28.1), target: new THREE.Vector3(18.25, 1.55, 16.0) },
};

export class WorldBuilder {
  constructor(scene) {
    this.scene = scene;
    this.interactables = [];
    this.stations = new Map();
    this.treeMeshes = new Map();
    this.oreMeshes = new Map();
    this.farmingPlotMeshes = [];
    this.townBuildingGroup = new THREE.Group();
    this.occupied = [];
    this.districts = [];
    this.bonfireGroup = null;
    this.bonfireFlames = [];

    this.clouds = [];
    this.flames = [];
    this.fireLights = [];
    this.floaters = [];
    this.ripples = [];
    this.rowboat = null;
    this.oceanGeo = null;
    this.oceanBaseY = null;
    this.selectionRing = null;

    this.buildSkyAndOcean();
    this.buildIslandBase();
    this.animateLandscape = landscape(scene);
    this.animateGarden = gardenPaths(scene);
    this.animateSky = skyLife(scene);
    this.animateSea = seaLife(scene);
    this.buildForestZone();
    this.buildMiningZone();
    stock(scene, 'mine');
    stock(scene, 'lumber');
    this.buildFishingZone();
    this.buildHearthAndBonfire();
    this.buildWorkshopZone();
    this.buildMarketAndThieving();
    this.buildFarmingTerrace();
    this.buildArcaneAndPrayer();
    this.buildHerbloreAndSummoning();
    this.buildObservatory();
    this.buildAgilityCourse();
    this.buildTownshipVista();
    this.animateTown = townTerrain(scene);
    this.animateCrowd = townCrowd(scene);
    this.buildCombatArena();
    // Workers face the station itself, including after a layout change.
    for (const obj of this.interactables) {
      const meta = obj.userData.interact;
      if (meta?.kind === 'zone' && !this.stations.has(meta.skill)) this.stations.set(meta.skill, obj.position);
    }
    this.residents = new Map();
    this.animateVillagers = villagers(scene, this.residents, this.interactables);
    turf(this.grass,'grass',32.5,this.residents.values());
    this.tide=water(scene,this.ocean);
    this.animateMeadow = meadow(scene,this.interactables);
    this.animateSnow = winter(scene);
    this.buildDecor();
    this.buildSelectionRing();
  }

  buildSkyAndOcean() {
    const geo = new THREE.PlaneGeometry(600, 600, 96, 96);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    // Keep the wave spacing by the quays, extending just the outer rim to the horizon.
    for (let i = 0; i < pos.count; i++) {
      if (Math.abs(pos.getX(i)) === 300) pos.setX(i, pos.getX(i) * 9);
      if (Math.abs(pos.getZ(i)) === 300) pos.setZ(i, pos.getZ(i) * 9);
    }
    this.oceanBaseY = new Float32Array(pos.count);
    for (let i = 0; i < pos.count; i++) this.oceanBaseY[i] = pos.getY(i);
    this.oceanGeo = geo;

    const ocean = new THREE.Mesh(
      geo,
      new THREE.MeshStandardMaterial({ color: 0x1585a3, roughness: 0.25, metalness: 0.15, flatShading: true })
    );
    this.ocean = ocean;
    ocean.position.y = -1.7;
    ocean.receiveShadow = true;
    this.scene.add(ocean);

    const shallow = new THREE.Mesh(
      new THREE.CylinderGeometry(39, 42, 0.25, 40),
      flatMat(0x2ab7ca, { roughness: 0.35, transparent: true, opacity: 0.5 })
    );
    shallow.position.y = -1.52;
    this.scene.add(shallow);
  }

  buildIslandBase() {
    const cliff = new THREE.Mesh(
      new THREE.CylinderGeometry(36.5, 31, 3.6, 28),
      flatMat(0x6e6259, { roughness: 0.95 })
    );
    cliff.position.y = -2.3;
    cliff.receiveShadow = true;
    this.scene.add(cliff);

    const beach = new THREE.Mesh(
      new THREE.CylinderGeometry(35.8, 37.5, 1.3, 32),
      flatMat(0xe7cf9b, { roughness: 0.92 })
    );
    beach.position.y = -0.7;
    beach.receiveShadow = true;
    this.scene.add(beach);

    const grass = new THREE.Mesh(
      new THREE.CylinderGeometry(32.5, 34.0, 0.8, 32),
      flatMat(0x84b755, { roughness: 0.88 })
    );
    this.grass = grass;
    grass.position.y = -0.35;
    grass.receiveShadow = true;
    this.scene.add(grass);

    // Forest mound
    const fm = new THREE.Mesh(new THREE.CylinderGeometry(11, 13, 0.45, 14), flatMat(0x498450));
    fm.position.set(-18, 0.05, -14);
    turf(fm,'forest',11);
    fm.receiveShadow = true;
    this.scene.add(fm);

    // Quarry plateau
    const qp = new THREE.Mesh(new THREE.CylinderGeometry(11, 13, 0.55, 10), flatMat(0x6d747d));
    qp.position.set(18, 0.08, -14);
    turf(qp,'stone',11);
    qp.receiveShadow = true;
    this.scene.add(qp);

    // Observatory hill
    const oh = new THREE.Mesh(new THREE.CylinderGeometry(5.5, 7.25, 1.2, 12), flatMat(0x4b5563));
    oh.position.set(0, 0.5, -25.5);
    turf(oh,'stone',5.5);
    oh.receiveShadow = true;
    this.scene.add(oh);
  }

  buildForestZone() {
    // Open the centre onto the forest trail. Smaller trees frame the front edge.
    const grove = {
      normal: [-17.8,-7.3, 0x45874d,.76],
      oak: [-19.1,-10.9, 0x68933c,.91],
      willow: [-21.5,-6.9, 0x87ab50,.83],
      teak: [-11.6,-11.6, 0x99923c,.86],
      unholy: [-25.3,-9, 0x663459,.82],
      maple: [-14.4,-6.6, 0xe87325,.8],
      mahogany: [-22.7,-10.9, 0x426952,.92],
      yew: [-26.7,-12.5, 0x216352,.96],
      cursed: [-15.3,-14.3, 0x873a53,.81],
      magic: [-11.1,-15.3, 0x855ad7,.86],
      redwood: [-20,-22.1, 0x245c52,1.29],
      spruce: [-16.3,-22.6, 0x39756b,1.18],
      hornbeam: [-19.3,-14.8, 0xabc351,.94],
      grove: [-23.1,-14.7, 0x49ac88,.86],
      linden: [-26.5,-16.4, 0x9fb04e,.87],
      elderwood: [-23.2,-19.1, 0x9996d6,1.03],
      red_oak: [-19.4,-18.4, 0xae4529,.98],
      revenant: [-15.5,-18.3, 0x44bcae,.95],
      mystic: [-11.3,-19.6, 0x4a96c7,.93],
      carrion: [-12.3,-22.5, 0x974452,.88],
    };
    this.forest = TREES.map((tree, i) => {
      const species = tree.id.replace(/_tree$/, '');
      const [x,z,canopy,scale] = grove[species];
      const group = new THREE.Group();
      group.position.set(x,.275,z);
      group.name = tree.name;
      foliage(group, {species, canopy, scale}, i, ZONE_SPOTS.woodcutting);
      tagInteractable(group, {
        kind: 'tree', skill: 'woodcutting', id: tree.id, label: tree.name,
        sub: `Lv ${tree.level} • Click to Chop`,
      });
      this.interactables.push(group);
      this.scene.add(group);
      const entry = {group, wobble:0, basePos:group.position.clone()};
      this.treeMeshes.set(tree.id, entry);
      return entry;
    });
  }

  buildMiningZone() {
    // Keep the tunnel entrance in front of the cliff and the rail bed clear.
    detail(this.scene, add => {
      for(let j=0;j<12;j++){
        const x=8.1+j*1.68, h=2.8+2.7*Math.sin(j*2.5)**2;
        const z=-21.8+.55*Math.sin(j);
        add('stone',j%2?0x61566a:0x545667,x,h*.34,z,3.5,h,3.8,0,j);
        add('stone',0x797782,x+.12,h*.72,z-.15,2.65,h*.37,2.85,0,j);
        if(h>4.4)add('stone',0xece7d7,x+.07,h*.87,z-.16,1.86,.41,2.02,0,j);
      }
      for(const s of [-1,1]){
        add('stone',0x575562,17.3+s*2.91,1.55,-20.3,2.3,4,2.6);
        add('stone',0x87787b,17.3+s*1.15,3.94,-20.2,3,1.84,2.3);
      }
    });

    // The centre lane and the tram tracks to the north stay open.
    const veins = {
      rune_essence: [18.2,-5.3,0xb98bf1,'shard'],
      copper: [15.3,-5.6,0xe98742,'slab'],
      tin: [21.3,-5.8,0xd3e0e2,'nugget'],
      iron: [19.6,-8.4,0xbc7253,'slab'],
      coal: [16.4,-8.3,0x272033,'nugget'],
      silver: [23,-8.6,0xe2ecff,'prism'],
      gold: [12.2,-7.1,0xffbe35,'nugget'],
      crystal: [9.7,-10,0x85dcf8,'shard'],
      mithril: [13,-11,0x4785eb,'prism'],
      adamantite: [19.1,-11.6,0x43b86d,'slab'],
      runite: [22.3,-11.8,0x32d6d1,'shard'],
      pure_crystal: [25.6,-10.7,0xccfffa,'shard'],
      dragonite: [26.5,-14,0xe7473b,'prism'],
      pure_essence: [9,-13.5,0xf8edff,'prism'],
      corundumite: [12,-14.2,0xff84bb,'slab'],
      onyx: [14.8,-13.8,0x2b2635,'prism'],
      iridium: [20.5,-14.7,0x9167cd,'shard'],
      palladium: [23.5,-14.7,0xe4c7a4,'nugget'],
      augite: [10.4,-16.9,0x605399,'prism'],
      oricha: [13.6,-17.3,0x73bd91,'slab'],
      meteorite: [20.4,-17.5,0xff7542,'nugget'],
      divinite: [23.3,-17.5,0xffe784,'shard'],
      cerulean: [26.4,-17.2,0x46b1ff,'slab'],
    };
    const ground = .355;
    detail(this.scene, add => {
      for (const [x,z] of Object.values(veins)) {
        add('drum',0x484959,x,ground+.026,z,1.91,.075,1.67,0,x);
        for (let j=0;j<7;j++) {
          const a = x+j*2.4;
          add('stone',j%2?0x807a78:0x5e5861,x+.82*Math.cos(a),ground+.1,z+.76*Math.sin(a),.38,.22,.28,0,a);
        }
      }
    });
    MINING_ORES.forEach((ore,i) => {
      const [x,z,colour,form] = veins[ore.id];
      const group = new THREE.Group();
      group.position.set(x,ground,z);
      group.name = ore.name;
      const rockBody = detail(group, add => {
        const shell = [0x504753,0x655965,0x465567,0x574e4b][i%4];
        const height = .84 + (i%5)*.1;
        const sides = 3 + (i%4);
        const light = new THREE.Color(colour).lerp(new THREE.Color(0xfff5e4),.25);
        add('stone',shell,0,.42,0,1.64,height,1.46,.11,i);
        for(let j=0;j<sides;j++){
          const a = i + j*Math.PI*2/sides, dx = Math.cos(a), dz = Math.sin(a);
          const lean = -.24 - .32*Math.cos(j+i)**2;
          const length = height*(.83+.55*Math.sin(i+j)**2);
          add('stone',shell,.51*dx,.31,.51*dz,.77,.77,.77,0,-a);
          const tint = j%3 ? colour : light;
          if(form==='slab'){
            add('box',tint,.53*dx,.69,.53*dz,.29,length*.7,.46,lean,-a);
            add('box',light,.66*dx,.55,.66*dz,.23,.49,.11,-.8,-a);
          } else if(form==='nugget'){
            add('stone',tint,.54*dx,.73,.54*dz,.5,length*.51,.56,lean,-a);
            add('gem',colour,.77*dx,.45,.77*dz,.29,.38,.25,lean,-a);
          } else {
            const prism = form==='prism';
            add(prism?'drum':'gem',tint,.5*dx,.92,.5*dz,.39,prism?length*.68:length,.42,lean,-a);
            if(prism) {
              const r = .5 - Math.sin(lean)*length*.42;
              add('cone',light,r*dx,.92+Math.cos(lean)*length*.42,r*dz,.39,.26*length,.42,lean,-a);
            }
          }
        }
        add(form==='nugget'?'stone':'gem',colour,0,.91,0,.76,form==='shard'?height*1.86:height*.81,.78,.12,i);
      });
      rockBody.material.metalness = .19;
      rockBody.material.roughness = .53;
      tagInteractable(group, {
        kind: 'ore', skill:'mining', id:ore.id, label:ore.name,
        sub:`Lv ${ore.level} • Click to Mine`,
      });
      this.interactables.push(group);
      this.scene.add(group);
      this.oreMeshes.set(ore.id, {group, rockBody, wobble:0});
    });
  }

  buildFishingZone() {
    const dock = new THREE.Group();
    const wood = flatMat(0x7c502b);
    const dark = flatMat(0x52341b);
    const pier = new THREE.Group();
    pier.position.set(-19, 0.3, 18);
    pier.rotation.y = -Math.PI * 0.25;

    for (let i = 0; i < 11; i++) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.14, 0.64), wood);
      p.position.set(0, 0.15, i * 0.72 - 2.6);
      p.castShadow = true;
      pier.add(p);
    }
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 2.0, 6), dark);
    post.position.set(1.2, 1.1, 4.6);
    const glow = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.38, 0.3), flatMat(0xffda86, { emissive: 0xff9a31, emissiveIntensity: 1.3 }));
    glow.position.set(1.2, 2.1, 4.6);
    pier.add(post, glow);
    dress(pier, 'pier');
    stock(pier, 'pier');
    dock.add(pier);

    const boat = new THREE.Group();
    boat.position.set(-25, .29, 19);
    boat.rotation.y = 0.6;
    this.boatLight=landmark(boat,'sloop');
    this.rowboat = boat;
    dock.add(boat);

    for (let i = 0; i < 3; i++) {
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.51, 0.57, 32),
        new THREE.MeshBasicMaterial({ color: 0xe0f2fe, side: THREE.DoubleSide, transparent: true, opacity: 0.6 })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(-25.5 + i * 1.1, .23, 22.8 - i * 0.9);
      ring.userData.phase = i * 2.1;
      dock.add(ring);
      this.ripples.push(ring);
    }

    tagInteractable(dock, { kind: 'zone', skill: 'fishing', label: 'Crystal Dock', sub: 'Open Fishing' });
    this.interactables.push(dock);
    this.scene.add(dock);
  }

  buildHearthAndBonfire() {
    // Layered tongues share the existing fire clock. A broad foot stays buried in the coals.
    const fire = (parent, height, spread) => {
      const vertices = [], colors = [];
      const tiers = [[0,.68,0xef3212],[.19,1,0xff7812],[.48,.73,0xffc532],[.72,.41,0xff7411],[1,0,0xf04308]];
      for (let j = 0; j < 9; j++) {
        const angle = j * 2.4;
        const r = j ? spread * (.25 + .55 * (j % 3) / 2) : 0;
        const h = height * (j ? .42 + .39 * Math.sin(j * 7.1) ** 2 : 1);
        const rings = tiers.map(([f,width,tint],k) => {
          const bend = Math.sin(f * 6 + j) * f * .19;
          const x = Math.cos(angle) * r + bend;
          const z = Math.sin(angle) * (r + f * .14);
          const color = new THREE.Color(j%3===1 && k===2 ? 0xffe66a : tint).multiplyScalar(k===2 ? 1.42 : 1.17);
          return Array.from({length:7}, (_,i) => {
            const a = i * Math.PI * 2 / 7;
            const radius = spread * (j ? .37 : .67) * width;
            return [x + radius * Math.cos(a), f * h, z + radius * Math.sin(a), color];
          });
        });
        for (let k = 1; k < rings.length; k++) {
          const lo = rings[k-1], hi = rings[k];
          for (let i = 0; i < 7; i++) {
            const n = (i+1)%7;
            for (const [x,y,z,c] of [lo[i],hi[i],lo[n],lo[n],hi[i],hi[n]]) {
              vertices.push(x,y,z);
              colors.push(c.r,c.g,c.b);
            }
          }
        }
      }
      const shape = new THREE.BufferGeometry();
      shape.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
      shape.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
      const mat = new THREE.MeshBasicMaterial({vertexColors:true});
      const clock = {value:0};
      mat.onBeforeCompile = shader => {
        shader.uniforms.fireTime = clock;
        shader.vertexShader = 'uniform float fireTime;\n' + shader.vertexShader.replace('#include <begin_vertex>', `
          #include <begin_vertex>
          float q=fireTime*4.+position.z*6.-position.y*4.;
          transformed.x+=.107*sin(q)*position.y;
          transformed.z+=.068*sin(q*.73+position.x*6.)*position.y;
          transformed.y*=1.+.11*sin(fireTime*5.+position.x*7.+position.z*9.);
        `);
      };
      const flame = new THREE.Mesh(shape,mat);
      flame.position.y = .19;
      flame.onBeforeRender = () => {clock.value = flame.rotation.y;};
      parent.add(flame);
      this.flames.push(flame);
      return flame;
    };
    // Cooking hearth (-4, 0, 5)
    const camp = new THREE.Group();
    camp.position.set(-3.8, 0.05, 5.0);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const st = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24, 0), flatMat(0x64748b));
      st.position.set(Math.cos(a) * 0.9, 0.14, Math.sin(a) * 0.9);
      camp.add(st);
    }
    fire(camp, .94, .48);
    const pot = new THREE.Mesh(new THREE.SphereGeometry(0.38, 8, 6), flatMat(0x1e293b, { metalness: 0.5 }));
    pot.position.y = 1.15;
    const fLight = new THREE.PointLight(0xff8c2b, 2.0, 12);
    fLight.position.y = 1.5;
    camp.add(pot, fLight);
    this.fireLights.push(fLight);

    dress(camp, 'cooking');
    tagInteractable(camp, { kind: 'zone', skill: 'cooking', label: 'Cooking Hearth', sub: 'Open Cooking' });
    this.interactables.push(camp);
    this.scene.add(camp);

    // Firemaking Bonfire (-7.2, 0, 5.2)
    const bon = new THREE.Group();
    bon.position.set(-7.2, 0.05, 5.2);
    const logs = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.25, 1.5, 6), flatMat(0x5c3a1e));
    logs.rotation.z = Math.PI / 2;
    logs.position.y = 0.2;
    bon.add(logs);
    this.bonfireGroup = bon;
    this.bonfireFlames = [fire(bon,1.74,.55)];

    dress(bon, 'firemaking');
    tagInteractable(bon, { kind: 'zone', skill: 'firemaking', label: 'Bonfire Pit', sub: 'Open Firemaking' });
    this.interactables.push(bon);
    this.scene.add(bon);
  }

  buildWorkshopZone() {
    // Smithing Forge (5, 0, 4.5)
    const forge = new THREE.Group();
    forge.position.set(5.2, 0.05, 4.5);
    const body = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.7, 1.7), flatMat(0x475569));
    body.position.y = 0.85;
    body.castShadow = true;
    const ember = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.65, 0.25), flatMat(0xef4444, { emissive: 0xf97316, emissiveIntensity: 1.3 }));
    ember.position.set(0, 0.55, 0.82);
    const anvil = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.65, 0.52), flatMat(0x334155, { metalness: 0.7 }));
    anvil.position.set(-1.5, 0.35, 1.2);
    this.stations.set('smithing', forge.position.clone().add(anvil.position));
    forge.add(body, ember, anvil);
    dress(forge, 'smithing');
    stock(forge, 'smithing');
    tagInteractable(forge, { kind: 'zone', skill: 'smithing', label: 'Blacksmith Forge', sub: 'Open Smithing' });
    this.interactables.push(forge);
    this.scene.add(forge);

    // Fletching Archery Target (8.8, 0, 6.2)
    const fletch = new THREE.Group();
    fletch.position.set(8.8, 0.05, 6.2);
    const bale = new THREE.CylinderGeometry(.804,.804,.32,48);
    const disc = new THREE.Mesh(bale, flatMat(0xc48a48));
    disc.rotation.x = Math.PI * .5;
    disc.position.y = 1.45;
    fletch.add(disc);
    // Each pair of score bands shares a pigment. The reverse exposes the coiled straw.
    const bands = new THREE.RingGeometry(.001,.74,64,20).toNonIndexed();
    const paint = [];
    const ink = [0xffbf2b,0xc63b33,0x2183ab,0x273145,0xffeed1];
    for (const side of [1,-1]) {
      const geometry = side > 0 ? bands : bands.clone();
      paint.length = 0;
      for (let j=0; j<20; j++) {
        const tint = new THREE.Color(side>0 ? ink[Math.floor(j/4)] : j%2 ? 0xb0773b : 0xd99749);
        for (let i=0; i<64; i++) {
          const shade = .94 + .05*Math.sin(i*1.81+j);
          for (const edge of [0,0,1,0,1,1]) {
            const f = shade * (edge && j%2 ? .7 : 1);
            paint.push(tint.r*f,tint.g*f,tint.b*f);
          }
        }
      }
      geometry.setAttribute('color',new THREE.Float32BufferAttribute(paint,3));
      const face = new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({vertexColors:true}));
      face.rotation.y = side>0 ? 0 : Math.PI;
      face.position.set(0,1.45,.164*side);
      fletch.add(face);
    }
    dress(fletch, 'fletching');
    tagInteractable(fletch, { kind: 'zone', skill: 'fletching', label: 'Fletching Range', sub: 'Open Fletching' });
    this.interactables.push(fletch);
    this.scene.add(fletch);

    // Crafting Bench (7.2, 0, 9.2)
    const craft = new THREE.Group();
    craft.position.set(7.2, 0.05, 9.2);
    const table = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.9, 1.0), flatMat(0x8b5a2b));
    table.position.y = 0.45;
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), flatMat(0x38bdf8, { emissive: 0x38bdf8, emissiveIntensity: 0.4 }));
    gem.position.set(0, 1.25, 0);
    gem.userData.baseY = 1.25;
    gem.userData.phase = 0.8;
    this.floaters.push(gem);
    craft.add(table, gem);
    dress(craft, 'crafting');
    tagInteractable(craft, { kind: 'zone', skill: 'crafting', label: 'Crafting Bench', sub: 'Open Crafting' });
    this.interactables.push(craft);
    this.scene.add(craft);
  }

  buildMarketAndThieving() {
    // Bank (-2.4, 0, 14.2)
    const bank = new THREE.Group();
    bank.position.set(-2.4, 0.05, 14.2);
    const chest = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.9, 1.1), flatMat(0x7c4a21));
    chest.position.y = 0.45;
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.95, 1.15), flatMat(0xfbbf24, { metalness: 0.7 }));
    band.position.y = 0.48;
    bank.add(chest, band);
    dress(bank, 'bank');
    tagInteractable(bank, { kind: 'zone', skill: 'bank', label: 'Island Bank', sub: 'Open Bank' });
    this.interactables.push(bank);
    this.scene.add(bank);

    // Shop (2.4, 0, 14.2)
    const shop = new THREE.Group();
    shop.position.set(2.4, 0.05, 14.2);
    const counter = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.9, 1.1), flatMat(0x8b5a2b));
    counter.position.y = 0.45;
    const awning = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.22, 1.55), flatMat(0xdc2626));
    awning.position.set(0, 2.15, 0.1);
    awning.rotation.x = 0.18;
    shop.add(counter, awning);
    dress(shop, 'shop');
    stock(shop, 'shop');
    tagInteractable(shop, { kind: 'zone', skill: 'shop', label: 'Market Shop', sub: 'Open Shop' });
    this.interactables.push(shop);
    this.scene.add(shop);

    // Thieving Alley (-7.2, 0, 15.0)
    const alley = new THREE.Group();
    alley.position.set(-7.2, 0.05, 15.0);
    dress(alley, 'thieving');
    tagInteractable(alley, { kind: 'zone', skill: 'thieving', label: 'Thieving Alley', sub: 'Open Thieving' });
    this.interactables.push(alley);
    this.scene.add(alley);
  }

  buildFarmingTerrace() {
    const farm = new THREE.Group();
    farm.position.set(-22, 0.05, 1.2);
    for (let i = 0; i < 6; i++) {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const plot = new THREE.Group();
      plot.position.set(col * 3.0 - 1.5, 0, row * 2.8 - 2.8);

      const soil = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.22, 2.0), flatMat(0x5c3a1e));
      soil.position.y = 0.11;
      soil.receiveShadow = true;
      const cropGroup = new THREE.Group();
      cropGroup.position.y = 0.24;
      plot.add(soil, cropGroup);
      dress(plot, 'plot');
      farm.add(plot);
      this.farmingPlotMeshes.push({ plot, cropGroup });
    }
    dress(farm, 'farming');
    tagInteractable(farm, { kind: 'zone', skill: 'farming', label: 'Farming Terrace', sub: 'Open Farming' });
    this.interactables.push(farm);
    this.scene.add(farm);
    this.stations.set('farming', this.farmingPlotMeshes[2].plot.getWorldPosition(new THREE.Vector3()));
  }

  buildArcaneAndPrayer() {
    // Runecrafting Obelisk (-3, 0, -17)
    const rc = new THREE.Group();
    rc.position.set(-3.2, 0.05, -17.2);
    relic(rc, 'runecrafting', this.floaters);
    dress(rc, 'runecrafting');
    tagInteractable(rc, { kind: 'zone', skill: 'runecrafting', label: 'Runecrafting Altar', sub: 'Open Runecrafting' });
    this.interactables.push(rc);
    this.scene.add(rc);

    // Prayer Shrine (3.2, 0, -17.2)
    const pr = new THREE.Group();
    pr.position.set(3.2, 0.05, -17.2);
    relic(pr, 'prayer', this.floaters);
    dress(pr, 'prayer');
    tagInteractable(pr, { kind: 'zone', skill: 'prayer', label: 'Prayer Shrine', sub: 'Open Prayer' });
    this.interactables.push(pr);
    this.scene.add(pr);
  }

  buildHerbloreAndSummoning() {
    // Herblore Apothecary (21, 0, 2)
    const herb = new THREE.Group();
    herb.position.set(21.2, 0.05, 2.0);
    relic(herb, 'herblore', this.floaters);
    dress(herb, 'herblore');
    stock(herb, 'herblore');
    tagInteractable(herb, { kind: 'zone', skill: 'herblore', label: 'Apothecary Cauldron', sub: 'Open Herblore' });
    this.interactables.push(herb);
    this.scene.add(herb);

    // Summoning Circle (23.5, 0, -3)
    const sum = new THREE.Group();
    sum.position.set(23.5, 0.05, -3.2);
    relic(sum, 'summoning', this.floaters);
    dress(sum, 'summoning');
    tagInteractable(sum, { kind: 'zone', skill: 'summoning', label: 'Summoning Obelisk', sub: 'Open Summoning' });
    this.interactables.push(sum);
    this.scene.add(sum);
  }

  buildObservatory() {
    const obs = new THREE.Group();
    obs.position.set(0, 1.1, -25.5);
    this.towerLights=landmark(obs,'observatory');
    terrace(obs);
    for (let i = 0; i < 4; i++) {
      const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), flatMat(0xffcb68, { emissive: 0xffcb68, emissiveIntensity: 1.0 }));
      const a = (i / 4) * Math.PI * 2;
      star.position.set(Math.cos(a) * 2.5, 3.6, Math.sin(a) * 2.5);
      star.userData.baseY = 3.6;
      star.userData.phase = i * 1.2;
      this.floaters.push(star);
      obs.add(star);
    }


    tagInteractable(obs, { kind: 'zone', skill: 'astrology', label: 'Observatory', sub: 'Open Astrology' });
    this.interactables.push(obs);
    this.scene.add(obs);
  }

  buildAgilityCourse() {
    const agi = new THREE.Group();
    agi.position.set(-26.5, 0.05, -4.0);
    const wood = flatMat(0xa16207);
    for (let i = 0; i < 3; i++) {
      const hurdle = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.25, 0.25), wood);
      hurdle.position.set(0, 0.75, i * 2.4 - 2.4);
      const pL = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.9, 0.2), wood);
      pL.position.set(-0.9, 0.45, i * 2.4 - 2.4);
      const pR = pL.clone();
      pR.position.x = 0.9;
      agi.add(hurdle, pL, pR);
    }
    dress(agi, 'agility');
    tagInteractable(agi, { kind: 'zone', skill: 'agility', label: 'Agility Ridge', sub: 'Open Agility' });
    this.interactables.push(agi);
    this.scene.add(agi);
  }

  buildTownshipVista() {
    const town = new THREE.Group();
    town.position.set(-10, 0.05, 22.5);
    town.add(this.townBuildingGroup);
    dress(town, 'township');
    tagInteractable(town, { kind: 'zone', skill: 'township', label: 'Melvor Township', sub: 'Open Township' });
    this.interactables.push(town);
    this.scene.add(town);
  }

  buildCombatArena() {
    const arena = new THREE.Group();
    arena.position.set(18.0, 0.04, 16.0);
    const sand = new THREE.Mesh(new THREE.CylinderGeometry(6.0, 6.2, 0.18, 24), flatMat(0xd9b882, { roughness: 0.95 }));
    sand.position.y = 0.05;
    sand.receiveShadow = true;
    arena.add(sand);

    const pMat = flatMat(0x64748b);
    for (let i = 0; i < 12; i++) {
      const ang = (i / 12) * Math.PI * 2;
      if (i === 11 || Math.cos(ang) < -0.75) continue;
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.85, 1.3, 0.85), pMat);
      pillar.position.set(Math.cos(ang) * 6.0, 0.65, Math.sin(ang) * 6.0);
      pillar.rotation.y = ang;
      pillar.castShadow = true;
      arena.add(pillar);
      if (i % 3 === 0) {
        const fl = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.65, 5), flatMat(0xf97316, { emissive: 0xf97316, emissiveIntensity: 1.1 }));
        fl.position.set(Math.cos(ang) * 6.0, 1.6, Math.sin(ang) * 6.0);
        arena.add(fl);
        this.flames.push(fl);
      }
    }

    const portal = new THREE.Group();
    portal.name = 'Dungeon gate';
    portal.position.set(3 * Math.sqrt(3), .1, -3);
    portal.rotation.y = -Math.PI / 3;
    const lamps = landmark(portal, 'gate');
    arena.add(portal);

    dress(arena, 'combat');
    this.animateArena = arenaArt(arena, portal, lamps);
    tagInteractable(arena, { kind: 'zone', skill: 'combat', label: 'Combat Colosseum', sub: 'Open Combat & Dungeons' });
    this.interactables.push(arena);
    this.scene.add(arena);
  }

  buildDecor() {
    const cloudMat = this.cloudMaterial = flatMat(0xf8fafc, { roughness: 1.0 });
    const spots = [[-22, 20, -20], [18, 22, -18], [26, 19, 16], [-24, 21, 14]];
    for (let i = 0; i < spots.length; i++) {
      const cg = new THREE.Group();
      cg.position.set(...spots[i]);
      for (let j = 0; j < 3; j++) {
        const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(1.6 - j * 0.25, 0), cloudMat);
        puff.position.set((j - 1) * 1.4, (j % 2) * 0.3, 0);
        puff.scale.set(1.2, 0.65, 0.9);
        cg.add(puff);
      }
      cg.userData.speed = 0.35 + i * 0.08;
      this.clouds.push(cg);
      this.scene.add(cg);
    }
  }

  buildSelectionRing() {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(1.34, 1.43, 48),
      new THREE.MeshBasicMaterial({ color: 0xffdd84, side: THREE.DoubleSide, transparent: true, opacity: 0.85 })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.14;
    ring.visible = false;
    this.selectionRing = ring;
    this.scene.add(ring);
  }

  setSelectionTarget(pos) {
    if (!pos) {
      this.selectionRing.visible = false;
      return;
    }
    this.selectionRing.visible = true;
    this.selectionRing.position.set(pos.x, Math.max(0.14, pos.y + 0.14), pos.z);
  }

  triggerTreeWobble(treeId) {
    const e = this.treeMeshes.get(treeId);
    if (e) e.wobble = 1.0;
  }

  triggerOreWobble(oreId) {
    const e = this.oreMeshes.get(oreId);
    if (e) e.wobble = 1.0;
  }

  syncMiningRocks(miningRocks) {
    for (const [oreId, entry] of this.oreMeshes.entries()) {
      const st = miningRocks[oreId];
      entry.rockBody.visible = !st?.depleted;
    }
  }

  syncFarmingPlots(plots) {
    for (let i = 0; i < this.farmingPlotMeshes.length; i++) {
      const slot = this.farmingPlotMeshes[i];
      const data = plots[i];
      if (slot.cropId !== data?.cropId) {
        slot.cropGroup.children.forEach(m => { m.geometry.dispose(); m.material.dispose(); });
        slot.cropGroup.clear();
        slot.cropId = data?.cropId;
        if (slot.cropId) {
          gardenBed(slot.cropGroup, slot.cropId);
          tagInteractable(slot.cropGroup, slot.plot.children[0].userData.interact);
        }
      }
      if (!data || !data.cropId) continue;
      const progress = data.ready ? 1.0 : Math.max(0.25, data.elapsed / data.duration);
      const fullness = .48 + .52*progress;
      slot.cropGroup.scale.set(fullness,progress,fullness);
      slot.cropGroup.children[0].material.color.setHex(data.ready ? 0xffffff : 0xc7ddaf);
    }
  }

  syncTownshipBuildings(township) {
    const group = this.townBuildingGroup;
    settleTown(group, township.buildings, township.order);
    const count = group.userData.ids.length;
    if (count === this.occupied.length) return;
    this.occupied = townLots.slice(0, count);
    const n = districtCount(count);
    if (n !== this.districts.length) this.districts = districts.slice(0, n);
  }

  syncBonfire(bonfire) {
    const scale = bonfire ? 1.55 : 0.75;
    for (const f of this.bonfireFlames) {
      f.userData.baseScale = scale;
    }
  }

  update(t, dt, env, camera, heroPosition) {
    if (camera) cullTown(this.townBuildingGroup,camera,env?.sunDir);
    this.animateTown(this.districts, env?.night ?? 0, t, this.occupied);
    if (camera) this.animateCrowd(t, dt, env, camera, this.districts, this.occupied, heroPosition);
    this.animateLandscape(t);
    this.animateGarden(t);
    this.animateSky(t);
    this.fishLanded = this.animateSea(t, dt);
    this.animateVillagers(t,env);
    this.tide(t);
    this.towerLights.emissiveIntensity=this.boatLight.emissiveIntensity=.18+1.9*(env?.night??0);
    this.animateMeadow(t,env);
    this.animateSnow(t, env);
    this.animateArena(t);
    if (this.oceanGeo) {
      const pos = this.oceanGeo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        const z = pos.getZ(i);
        pos.setY(i, this.oceanBaseY[i] + wave(x, z, t));
      }
      pos.needsUpdate = true;
    }

    for (let i = 0; i < this.flames.length; i++) {
      const f = this.flames[i];
      const base = f.userData.baseScale || 1;
      const s = base * (0.88 + Math.sin(t * 14 + i * 2.1) * 0.16);
      f.scale.set(base, s, base);
      f.rotation.y = t * 2 + i;
    }
    for (let i = 0; i < this.fireLights.length; i++) {
      this.fireLights[i].intensity = 1.85 + (env?.night ?? 0) * 4 + Math.sin(t * 11 + i) * 0.35;
    }
    for (const f of this.floaters) {
      f.position.y = f.userData.baseY + Math.sin(t * 2.2 + f.userData.phase) * 0.24;
      f.rotation.y += dt * 1.3;
    }
    if (this.rowboat) {
      this.rowboat.position.y = .29 + Math.sin(t * 1.8) * 0.11;
      this.rowboat.rotation.z = Math.sin(t * 1.4) * 0.06;
    }
    for (const r of this.ripples) {
      const cycle = (t * 0.55 + r.userData.phase) % 1;
      const s = 0.6 + cycle * 2.1;
      r.scale.set(s, s, 1);
      r.material.opacity = (1 - cycle) * 0.55;
    }
    for (const c of this.clouds) {
      c.position.x += c.userData.speed * dt * (1 + (env?.wind ?? 0));
      if (c.position.x > 45) c.position.x = -45;
    }
    if (this.selectionRing.visible) {
      const s = 1 + Math.sin(t * 4) * 0.08;
      this.selectionRing.scale.set(s, s, 1);
    }
    for (const entry of this.forest) {
      const phase = t * 1.4 + entry.basePos.x * .26 + entry.basePos.z * .18;
      entry.wobble = Math.max(0, entry.wobble - dt * 4.5);
      const chop = Math.sin(entry.wobble * Math.PI * 3) * .07 * entry.wobble;
      entry.group.rotation.z = chop - .029 * (1 + (env?.wind ?? 0)) * (Math.sin(phase) + .34 * Math.sin(phase * 2.2));
      entry.group.rotation.x = .015 * Math.cos(phase);
    }
    for (const entry of this.oreMeshes.values()) {
      if (entry.wobble > 0) {
        entry.wobble = Math.max(0, entry.wobble - dt * 5.0);
        const s = 1 + Math.sin(entry.wobble * Math.PI * 2) * 0.06 * entry.wobble;
        entry.group.scale.set(s, 1 / s, s);
      } else {
        entry.group.scale.set(1, 1, 1);
      }
    }
  }
}
