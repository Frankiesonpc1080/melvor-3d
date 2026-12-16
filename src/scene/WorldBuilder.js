import { skyLife } from './SkyLife.js';
import { seaLife, wave } from './SeaLife.js';
import { gardenPaths } from './GardenPaths.js';
import { arenaArt } from './ArenaArt.js';
import { stock } from './Workshops.js';
import { winter } from './Winter.js';
import { meadow } from './Meadow.js';
import { villagers } from './Villagers.js';
import { landscape, foliage, dress } from './Art.js';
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
  obj.traverse((child) => {
    if (child.isMesh) child.userData.interact = meta;
  });
}

export const ZONE_SPOTS = {
  overview:     new THREE.Vector3(0, 0, 8.5),
  woodcutting:  new THREE.Vector3(-16.0, 0, -11.0),
  mining:       new THREE.Vector3(16.0, 0, -11.0),
  fishing:      new THREE.Vector3(-22.2, 0.45, 20.6),
  cooking:      new THREE.Vector3(-3.0, 0, 6.2),
  firemaking:   new THREE.Vector3(-6.2, 0, 6.2),
  smithing:     new THREE.Vector3(4.0, 0, 5.5),
  fletching:    new THREE.Vector3(7.5, 0, 6.2),
  crafting:     new THREE.Vector3(6.2, 0, 8.8),
  bank:         new THREE.Vector3(-2.0, 0, 13.0),
  shop:         new THREE.Vector3(2.2, 0, 13.0),
  thieving:     new THREE.Vector3(-6.0, 0, 14.5),
  farming:      new THREE.Vector3(-21.0, 0, 1.5),
  runecrafting: new THREE.Vector3(-2.5, 0, -15.5),
  prayer:       new THREE.Vector3(2.5, 0, -15.5),
  herblore:     new THREE.Vector3(19.5, 0, 1.5),
  summoning:    new THREE.Vector3(22.5, 0, -2.5),
  astrology:    new THREE.Vector3(0, 1.0, -23.5),
  agility:      new THREE.Vector3(-25.5, 0, -3.5),
  township:     new THREE.Vector3(-9.5, 0, 21.5),
  combat:       new THREE.Vector3(15.5, 0, 16.0),
};

export const HERO_COMBAT_POS = new THREE.Vector3(15.5, 0, 16.0);
export const ENEMY_SPAWN_POS = new THREE.Vector3(20.5, 0, 16.0);

export const CAMERA_PRESETS = {
  overview:     { pos: new THREE.Vector3(0, 38, 52),       target: new THREE.Vector3(0, 1.0, 1.5) },
  woodcutting:  { pos: new THREE.Vector3(-28, 15, 4),      target: new THREE.Vector3(-17, 2.2, -13) },
  mining:       { pos: new THREE.Vector3(29, 15, 4),       target: new THREE.Vector3(17.5, 2.0, -13) },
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
  combat:       { pos: new THREE.Vector3(18, 7.85, 27.4),  target: new THREE.Vector3(18, 1.8, 16.0) },
};

export class WorldBuilder {
  constructor(scene) {
    this.scene = scene;
    this.interactables = [];
    this.treeMeshes = new Map();
    this.oreMeshes = new Map();
    this.farmingPlotMeshes = [];
    this.townBuildingGroup = new THREE.Group();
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
    this.buildCombatArena();
    this.residents = new Map();
    this.animateVillagers = villagers(scene, this.residents, this.interactables);
    this.animateMeadow = meadow(scene,this.interactables);
    this.animateSnow = winter(scene);
    this.buildDecor();
    this.buildSelectionRing();
  }

  buildSkyAndOcean() {
    const geo = new THREE.PlaneGeometry(300, 300, 48, 48);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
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
    const meadow = new Uint8Array(256 * 256 * 4);
    for (let i = 0; i < meadow.length; i += 4) {
      const x = (i / 4) % 256, z = Math.floor(i / 1024);
      const patch = Math.sin(x * .18 + Math.cos(z * .31)) * Math.cos(z * .23 + Math.sin(x * .13));
      const fleck = Math.sin(i * 13.131 + x * z) * 8;
      meadow.set([218 + patch * 29 + fleck, 233 + patch * 14 + fleck, 219 - patch * 20, 255], i);
    }
    const map = new THREE.DataTexture(meadow, 256, 256);
    map.magFilter = THREE.LinearFilter;
    map.minFilter = THREE.LinearMipmapLinearFilter;
    map.generateMipmaps = true;
    map.needsUpdate = true;
    grass.material.map = map;
    grass.position.y = -0.35;
    grass.receiveShadow = true;
    this.scene.add(grass);

    // Forest mound
    const fm = new THREE.Mesh(new THREE.CylinderGeometry(11, 13, 0.45, 14), flatMat(0x498450));
    fm.position.set(-18, 0.05, -14);
    fm.receiveShadow = true;
    this.scene.add(fm);

    // Quarry plateau
    const qp = new THREE.Mesh(new THREE.CylinderGeometry(11, 13, 0.55, 10), flatMat(0x6d747d));
    qp.position.set(18, 0.08, -14);
    qp.receiveShadow = true;
    this.scene.add(qp);

    // Observatory hill
    const oh = new THREE.Mesh(new THREE.CylinderGeometry(5.5, 7.5, 1.2, 12), flatMat(0x4b5563));
    oh.position.set(0, 0.5, -25.5);
    oh.receiveShadow = true;
    this.scene.add(oh);
  }

  buildForestZone() {
    const spots = [
      [-15, -7], [-20, -9], [-24, -13], [-21, -18],
      [-15, -20], [-10, -17], [-11, -11], [-17, -13.5],
    ];
    const styles = [
      { trunk: 0x6b4423, canopy: 0x3a8c47, scale: 1.0, magic: false },
      { trunk: 0x5c3a1e, canopy: 0x2f7a3e, scale: 1.15, magic: false },
      { trunk: 0x594a34, canopy: 0x6ba34a, scale: 1.2, magic: false },
      { trunk: 0x543320, canopy: 0xd96b27, scale: 1.25, magic: false },
      { trunk: 0x3b2517, canopy: 0x1f4f32, scale: 1.35, magic: false },
      { trunk: 0x412b5e, canopy: 0x7e3af2, scale: 1.4, magic: true },
      { trunk: 0x7c2d12, canopy: 0xb91c1c, scale: 1.5, magic: false },
      { trunk: 0x312e81, canopy: 0x38bdf8, scale: 1.45, magic: true },
    ];

    const props = [];
    for (let i = 0; i < spots.length; i++) {
      const [x, z] = spots[i];
      const st = styles[i];
      const g = new THREE.Group();
      g.position.set(x, 0.2, z);
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.28 * st.scale, 0.45 * st.scale, 2.2 * st.scale, 7), flatMat(st.trunk));
      trunk.position.y = 1.1 * st.scale;
      trunk.castShadow = true;
      g.add(trunk);

      const cMat = flatMat(st.canopy, {
        emissive: st.magic ? st.canopy : 0x000000,
        emissiveIntensity: st.magic ? 0.35 : 0,
      });
      const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(1.3 * st.scale, 0), cMat);
      crown.position.y = 2.75 * st.scale;
      crown.castShadow = true;
      g.add(crown);
      foliage(g, st, i);

      if (st.magic) {
        const orb = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.26, 0),
          flatMat(0x38bdf8, { emissive: 0x38bdf8, emissiveIntensity: 0.9 })
        );
        orb.position.set(1.3, 2.9, 0);
        orb.userData.baseY = 2.9;
        orb.userData.phase = i * 1.5;
        g.add(orb);
        this.floaters.push(orb);
      }

      const treeData = TREES[Math.min(TREES.length - 1, i * 2)] || TREES[0];
      tagInteractable(g, {
        kind: 'tree',
        id: treeData.id,
        skill: 'woodcutting',
        label: treeData.name,
        sub: `Lv ${treeData.level} • Click to Chop`,
      });
      this.interactables.push(g);
      this.scene.add(g);
      props.push({ group: g, wobble: 0, basePos: g.position.clone() });
    }

    this.forest = props;
    TREES.forEach((t, idx) => {
      this.treeMeshes.set(t.id, props[idx % props.length]);
    });
  }

  buildMiningZone() {
    const cliff = new THREE.Mesh(new THREE.DodecahedronGeometry(3.8, 0), flatMat(0x4b5563, { roughness: 0.96 }));
    cliff.scale.set(2.4, .73, .85);
    cliff.position.set(19, 1.0, -21);
    cliff.castShadow = true;
    this.scene.add(cliff);

    const oreCoords = [
      [12.5, -15], [15.5, -17.5], [19, -17], [22.5, -15],
      [23.5, -11.5], [20.5, -8.5], [16.5, -8.5], [14, -11.8],
    ];
    const veinColors = [0xa855f7, 0xd97736, 0xcbd5e1, 0x9a5b48, 0x1f2937, 0x3b82f6, 0x10b981, 0x06b6d4];
    const props = [];

    for (let i = 0; i < oreCoords.length; i++) {
      const [x, z] = oreCoords[i];
      const g = new THREE.Group();
      g.position.set(x, 0.34, z);

      const rubble = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.2, 0.25, 7), flatMat(0x3f444c));
      rubble.position.y = 0.1;
      g.add(rubble);

      const rockBody = new THREE.Group();
      const main = new THREE.Mesh(new THREE.DodecahedronGeometry(1.02, 0), flatMat(0x57534e, { roughness: 0.92 }));
      main.scale.set(1.1, 0.85, 1.05);
      main.position.y = 0.68;
      main.castShadow = true;
      rockBody.add(main);

      const vMat = flatMat(veinColors[i], { metalness: 0.4, emissive: veinColors[i], emissiveIntensity: i >= 5 ? 0.25 : 0 });
      for (let j = 0; j < 4; j++) {
        const ang = (j / 4) * Math.PI * 2;
        const v = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), vMat);
        v.position.set(Math.cos(ang) * 0.66, 0.68, Math.sin(ang) * 0.66);
        v.scale.set(1.25, 2.6 + j * .46, 1.25);
        v.position.y = 1.18;
        v.rotation.z = -.48 * Math.cos(ang);
        v.rotation.x = .48 * Math.sin(ang);
        rockBody.add(v);
      }
      g.add(rockBody);

      const oreData = MINING_ORES[Math.min(MINING_ORES.length - 1, i)] || MINING_ORES[0];
      tagInteractable(g, {
        kind: 'ore',
        id: oreData.id,
        skill: 'mining',
        label: oreData.name,
        sub: `Lv ${oreData.level} • Click to Mine`,
      });
      this.interactables.push(g);
      this.scene.add(g);
      props.push({ group: g, rockBody, wobble: 0 });
    }

    MINING_ORES.forEach((o, idx) => {
      this.oreMeshes.set(o.id, props[idx % props.length]);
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
    const glow = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.38, 0.3), flatMat(0x38bdf8, { emissive: 0x38bdf8, emissiveIntensity: 0.9 }));
    glow.position.set(1.2, 2.1, 4.6);
    pier.add(post, glow);
    dress(pier, 'pier');
    stock(pier, 'pier');
    dock.add(pier);

    const boat = new THREE.Group();
    boat.position.set(-25, .29, 19);
    boat.rotation.y = 0.6;
    boat.add(new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.55, 3.0), flatMat(0x8b5a2b)));
    this.rowboat = boat;
    dress(boat, 'boat');
    dock.add(boat);

    for (let i = 0; i < 3; i++) {
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.45, 0.62, 18),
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
    // Cooking hearth (-4, 0, 5)
    const camp = new THREE.Group();
    camp.position.set(-3.8, 0.05, 5.0);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const st = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24, 0), flatMat(0x64748b));
      st.position.set(Math.cos(a) * 0.9, 0.14, Math.sin(a) * 0.9);
      camp.add(st);
    }
    const f1 = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.0, 6), flatMat(0xf97316, { emissive: 0xf97316, emissiveIntensity: 1.1 }));
    f1.position.y = 0.6;
    const pot = new THREE.Mesh(new THREE.SphereGeometry(0.38, 8, 6), flatMat(0x1e293b, { metalness: 0.5 }));
    pot.position.y = 1.15;
    const fLight = new THREE.PointLight(0xff8c2b, 2.0, 12);
    fLight.position.y = 1.5;
    camp.add(f1, pot, fLight);
    this.flames.push(f1);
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
    const bf1 = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.5, 6), flatMat(0xf59e0b, { emissive: 0xf97316, emissiveIntensity: 1.2 }));
    bf1.position.y = 0.85;
    const bf2 = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.0, 5), flatMat(0xfef08a, { emissive: 0xfacc15, emissiveIntensity: 1.4 }));
    bf2.position.y = 0.7;
    bon.add(logs, bf1, bf2);
    this.bonfireGroup = bon;
    this.bonfireFlames = [bf1, bf2];
    this.flames.push(bf1, bf2);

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
    forge.add(body, ember, anvil);
    dress(forge, 'smithing');
    stock(forge, 'smithing');
    tagInteractable(forge, { kind: 'zone', skill: 'smithing', label: 'Blacksmith Forge', sub: 'Open Smithing' });
    this.interactables.push(forge);
    this.scene.add(forge);

    // Fletching Archery Target (8.8, 0, 6.2)
    const fletch = new THREE.Group();
    fletch.position.set(8.8, 0.05, 6.2);
    const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 1.6, 6), flatMat(0x6b4423));
    stand.position.y = 0.8;
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.2, 12), flatMat(0xfef3c7));
    disc.rotation.x = Math.PI / 2;
    disc.position.y = 1.45;
    const bull = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.24, 12), flatMat(0xef4444));
    bull.rotation.x = Math.PI / 2;
    bull.position.y = 1.45;
    fletch.add(stand, disc, bull);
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
    const stall = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.8, 1.3), flatMat(0x312e81));
    stall.position.y = 0.9;
    alley.add(stall);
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
  }

  buildArcaneAndPrayer() {
    // Runecrafting Obelisk (-3, 0, -17)
    const rc = new THREE.Group();
    rc.position.set(-3.2, 0.05, -17.2);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.7, 0.4, 8), flatMat(0x334155));
    base.position.y = 0.2;
    const ob = new THREE.Mesh(new THREE.OctahedronGeometry(0.85, 0), flatMat(0x818cf8, { emissive: 0x6366f1, emissiveIntensity: 0.8 }));
    ob.position.y = 1.9;
    ob.userData.baseY = 1.9;
    ob.userData.phase = 0;
    this.floaters.push(ob);
    rc.add(base, ob);
    dress(rc, 'runecrafting');
    tagInteractable(rc, { kind: 'zone', skill: 'runecrafting', label: 'Runecrafting Altar', sub: 'Open Runecrafting' });
    this.interactables.push(rc);
    this.scene.add(rc);

    // Prayer Shrine (3.2, 0, -17.2)
    const pr = new THREE.Group();
    pr.position.set(3.2, 0.05, -17.2);
    const altar = new THREE.Mesh(new THREE.BoxGeometry(2.0, 1.0, 1.2), flatMat(0xe2e8f0));
    altar.position.y = 0.5;
    const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), flatMat(0xfde047, { emissive: 0xfacc15, emissiveIntensity: 0.9 }));
    star.position.y = 1.75;
    star.userData.baseY = 1.75;
    star.userData.phase = 1.8;
    this.floaters.push(star);
    pr.add(altar, star);
    dress(pr, 'prayer');
    tagInteractable(pr, { kind: 'zone', skill: 'prayer', label: 'Prayer Shrine', sub: 'Open Prayer' });
    this.interactables.push(pr);
    this.scene.add(pr);
  }

  buildHerbloreAndSummoning() {
    // Herblore Apothecary (21, 0, 2)
    const herb = new THREE.Group();
    herb.position.set(21.2, 0.05, 2.0);
    const caul = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.7, 1.1, 10), flatMat(0x1e293b, { metalness: 0.5 }));
    caul.position.y = 0.55;
    const brew = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.82, 0.15, 10), flatMat(0x34d399, { emissive: 0x10b981, emissiveIntensity: 0.9 }));
    brew.position.y = 1.08;
    herb.add(caul, brew);
    dress(herb, 'herblore');
    stock(herb, 'herblore');
    tagInteractable(herb, { kind: 'zone', skill: 'herblore', label: 'Apothecary Cauldron', sub: 'Open Herblore' });
    this.interactables.push(herb);
    this.scene.add(herb);

    // Summoning Circle (23.5, 0, -3)
    const sum = new THREE.Group();
    sum.position.set(23.5, 0.05, -3.2);
    const ring = new THREE.Mesh(new THREE.RingGeometry(1.4, 1.8, 16), new THREE.MeshBasicMaterial({ color: 0xfb7185, side: THREE.DoubleSide }));
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.1;
    const orb = new THREE.Mesh(new THREE.IcosahedronGeometry(0.55, 0), flatMat(0xfb7185, { emissive: 0xf43f5e, emissiveIntensity: 0.8 }));
    orb.position.y = 1.6;
    orb.userData.baseY = 1.6;
    orb.userData.phase = 2.5;
    this.floaters.push(orb);
    sum.add(ring, orb);
    dress(sum, 'summoning');
    tagInteractable(sum, { kind: 'zone', skill: 'summoning', label: 'Summoning Obelisk', sub: 'Open Summoning' });
    this.interactables.push(sum);
    this.scene.add(sum);
  }

  buildObservatory() {
    const obs = new THREE.Group();
    obs.position.set(0, 1.1, -25.5);
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.8, 2.4, 10), flatMat(0xe2e8f0));
    tower.position.y = 1.2;
    const dome = new THREE.Mesh(new THREE.SphereGeometry(1.55, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2), flatMat(0x7c3aed));
    dome.position.y = 2.4;
    const scope = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 1.9, 6), flatMat(0xfbbf24, { metalness: 0.7 }));
    scope.position.set(0, 3.72, 1.43);
    scope.rotation.x = 1.13;
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(.29,.29,.18,10),flatMat(0x43cddd));
    lens.position.y = .94;
    scope.add(lens);
    obs.add(tower, dome, scope);

    for (let i = 0; i < 4; i++) {
      const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), flatMat(0xc084fc, { emissive: 0xc084fc, emissiveIntensity: 1.0 }));
      const a = (i / 4) * Math.PI * 2;
      star.position.set(Math.cos(a) * 2.5, 3.6, Math.sin(a) * 2.5);
      star.userData.baseY = 3.6;
      star.userData.phase = i * 1.2;
      this.floaters.push(star);
      obs.add(star);
    }

    dress(obs, 'astrology');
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
      if (Math.cos(ang) < -0.75) continue;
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

    // Dungeon Portal arch at SE rim
    const portal = new THREE.Mesh(
      new THREE.TorusGeometry(1.3, 0.22, 6, 12, Math.PI),
      flatMat(0x9333ea, { emissive: 0x7e22ce, emissiveIntensity: 0.9 })
    );
    portal.position.set(4.5, 1.2, -3.5);
    portal.rotation.y = -0.6;
    arena.add(portal);

    const spawnPad = new THREE.Mesh(
      new THREE.RingGeometry(0.9, 1.25, 16),
      new THREE.MeshBasicMaterial({ color: 0xef4444, side: THREE.DoubleSide, transparent: true, opacity: 0.65 })
    );
    spawnPad.rotation.x = -Math.PI / 2;
    spawnPad.position.set(2.5, 0.16, 0);
    arena.add(spawnPad);

    dress(arena, 'combat');
    this.animateArena = arenaArt(arena);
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
      new THREE.RingGeometry(1.25, 1.55, 24),
      new THREE.MeshBasicMaterial({ color: 0x22c55e, side: THREE.DoubleSide, transparent: true, opacity: 0.85 })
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
      if (st) entry.rockBody.visible = !st.depleted;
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
        if (slot.cropId) dress(slot.cropGroup, 'crop');
      }
      if (!data || !data.cropId) continue;
      const progress = data.ready ? 1.0 : Math.max(0.25, data.elapsed / data.duration);
      const col = data.ready ? 0xfbbf24 : (data.type === 'herb' ? 0x34d399 : 0x65a30d);
      slot.cropGroup.scale.y = progress;
      slot.cropGroup.children[0].material.color.set(col);
    }
  }

  syncTownshipBuildings(township) {
    const total = Object.values(township.buildings || {}).reduce((a, b) => a + b, 0);
    const count = Math.min(10, Math.max(2, total));
    const group = this.townBuildingGroup;
    group.children.forEach((child,i) => { child.visible = i < count; });
    for (let i = group.children.length; i < count; i++) {
      const col = i % 4;
      const row = Math.floor(i / 4);
      const house = new THREE.Group();
      house.position.set(col * 2.5 - 3.6, 0, row * 2.6 - 2.0);
      dress(house, 'house');
      tagInteractable(house, { kind: 'zone', skill: 'township', label: 'Melvor Township', sub: 'Open Township' });
      this.townBuildingGroup.add(house);
    }
  }

  syncBonfire(bonfire) {
    const scale = bonfire ? 1.55 : 0.75;
    for (const f of this.bonfireFlames) {
      f.userData.baseScale = scale;
    }
  }

  update(t, dt, env) {
    this.animateLandscape(t);
    this.animateGarden(t);
    this.animateSky(t);
    this.fishLanded = this.animateSea(t, dt);
    this.animateVillagers(t,env);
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
