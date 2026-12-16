import {regalia} from './Regalia.js';
import {animalDetails} from './AnimalDetails.js';
import { rigCreature } from './CreatureRig.js';
import { fauna, wings } from './Fauna.js';
import { creature } from './Art.js';
import * as THREE from 'three';
import { MONSTERS } from '../data/gameData.js';
import { ENEMY_SPAWN_POS } from './WorldBuilder.js';

function flatMat(color, opts = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: opts.roughness ?? 0.75,
    metalness: opts.metalness ?? 0.1,
    flatShading: true,
    emissive: opts.emissive ?? 0x000000,
    emissiveIntensity: opts.emissiveIntensity ?? 0,
  });
}

function sculpt(w,h,d) {
  const geo = new THREE.BoxGeometry(w,h,d,3,3,3);
  const pos = geo.attributes.position;
  const radius = Math.min(w,h,d)*.23;
  const extent = new THREE.Vector3(w,h,d).multiplyScalar(.5).addScalar(-radius);
  const min = extent.clone().negate();
  const v = new THREE.Vector3(), inner = new THREE.Vector3();
  for(let i=0;i<pos.count;i++) {
    v.fromBufferAttribute(pos,i);
    inner.copy(v).clamp(min,extent);
    if(v.distanceToSquared(inner)>0) v.sub(inner).setLength(radius).add(inner);
    pos.setXYZ(i,v.x,v.y,v.z);
  }
  geo.computeVertexNormals();
  return geo;
}

function hashColor(str) {
  const palette = {green:0x3d995b,blue:0x3372c4,red:0xb6373a,black:0x333549,purple:0x8c57cf,ice:0x95dafa,frozen:0x92ccde,fire:0xcf542f,crimson:0xbe2d47,earth:0x98705a,moss:0x60944e};
  const shade = palette[str.toLowerCase().split(' ')[0]];
  if(shade) return shade;
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const hue = Math.abs(h % 360) / 360;
  return new THREE.Color().setHSL(hue, 0.62, 0.48).getHex();
}

function classifyMonster(monster) {
  const low = monster.name.toLowerCase();
  if (/chicken|chick|bird|seagull|penguin|eagle|griffin|phoenix/.test(low)) return 'bird';
  if (/dragon|wyvern|drake|malcs/.test(low)) return 'dragon';
  if (/spider|scorpion|crab|beetle|crawler/.test(low)) return 'spider';
  if (/golem|elemental|rock|stone|titan|colossus/.test(low)) return 'golem';
  if (/demon|imp|devil|fiend|malice|bane|herald/.test(low)) return 'demon';
  if (/skeleton|ghost|zombie|mummy|lich|ghoul|wraith|spirit|undead|vampire/.test(low)) return 'undead';
  if (/cow|wolf|bear|hound|mammoth|behemoth|beast|shark|cerberus|manticore|pegasus|croc|toad/.test(low)) return 'beast';
  if (/golbin|goblin|orc|troll/.test(low)) return 'goblin';
  if (/wizard|mage|necromancer|acolyte|priest|cultist|witch/.test(low) || monster.attackStyle === 'magic') return 'wizard';
  if (/knight|guard|paladin|giant|warrior|king|queen|gladiator|archer|ranger/.test(low)) return 'knight';
  return 'humanoid';
}

export class EnemyBuilder {
  constructor(scene) {
    this.scene = scene;
    this.root = new THREE.Group();
    this.root.position.copy(ENEMY_SPAWN_POS);
    this.root.rotation.y = -Math.PI / 2;
    this.scene.add(this.root);

    this.currentMonsterId = null;
    this.lunge = 0;
    this.flash = 0;
    this.dead = false;
    this.meshParts = [];
  }

  setEnemy(monsterId, record) {
    if (this.record === record && this.currentMonsterId === monsterId && this.root.children.length > 0) return;
    this.record = record;
    this.currentMonsterId = monsterId;
    for (const mesh of this.meshParts) {
      mesh.geometry.dispose();
      mesh.material.dispose();
    }
    this.rig = null;
    this.root.clear();
    this.meshParts = [];
    this.dead = false;
    this.root.scale.set(1, 1, 1);

    if (!monsterId) return;
    const monster = record ?? MONSTERS.find((m) => m.id === monsterId);
    if (!monster) return;

    const model = this.buildModel(monster);
    this.rig.finish();
    const scaleBoost = Math.min(1.85, 0.92 + monster.level / 220);
    model.scale.setScalar(scaleBoost);
    model.traverse((c) => {
      if (c.isMesh) {
        c.castShadow = true;
        c.userData.origEmissive = c.material.emissive ? c.material.emissive.getHex() : 0;
        this.meshParts.push(c);
      }
    });
    this.root.add(model);
  }

  buildModel(monster) {
    const type = classifyMonster(monster);
    const col = /cow/i.test(monster.name) ? 0xfff3ce : hashColor(monster.name);
    const plumage = /phoenix/i.test(monster.name) ? 0xff581d :
      /griffin|eagle/i.test(monster.name) ? 0x985639 : /penguin/i.test(monster.name) ? 0x363143 : 0xf8fafc;
    const g = new THREE.Group();
    this.rig = rigCreature(g, type);

    if (type !== 'dragon' && fauna(g,monster.name.toLowerCase(),col)) {
      animalDetails(g,g.userData.kind,monster);
      return g;
    }
    if(['dragon','beast','bird','spider'].includes(type)) animalDetails(g,type,monster);
    else regalia(g,type,monster);
    creature(g, type, col, monster.name.toLowerCase());
    if (type === 'bird') {
      const body = new THREE.Mesh(sculpt(0.65, 0.55, 0.78), flatMat(plumage));
      body.position.y = 0.52;
      const head = new THREE.Mesh(sculpt(0.36, 0.38, 0.36), flatMat(plumage));
      head.position.set(0, 0.92, 0.32);
      const beak = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.22, 4), flatMat(0xf59e0b));
      beak.rotation.x = Math.PI / 2;
      beak.position.set(0, 0.88, 0.56);
      const comb = new THREE.Mesh(sculpt(0.1, 0.16, 0.22), flatMat(0xef4444));
      comb.position.set(0, 1.15, 0.32);
      g.add(body, head, beak, comb);
      return g;
    }

    if (type === 'spider') {
      const body = new THREE.Mesh(new THREE.DodecahedronGeometry(0.65, 0), flatMat(0x1f2937));
      body.position.y = 0.65;
      const eyes = new THREE.Mesh(sculpt(0.35, 0.12, 0.15), flatMat(0xef4444, { emissive: 0xef4444, emissiveIntensity: 0.9 }));
      eyes.position.set(0, 0.72, 0.56);
      g.add(body, eyes);

      return g;
    }

    if (type === 'beast') {
      const body = new THREE.Mesh(sculpt(0.95, 0.75, 1.35), flatMat(col));
      body.position.y = 0.82;
      const head = new THREE.Mesh(sculpt(0.55, 0.52, 0.58), flatMat(col));
      head.position.set(0, 1.05, 0.75);
      for (const [lx, lz] of [[-0.3, -0.45], [0.3, -0.45], [-0.3, 0.45], [0.3, 0.45]]) {
        const leg = new THREE.Mesh(sculpt(0.2, 0.55, 0.2), flatMat(0x334155));
        leg.position.set(lx, 0.28, lz);
        g.add(leg);
      }
      g.add(body, head);
      return g;
    }

    if (type === 'golem') {
      const torso = new THREE.Mesh(new THREE.DodecahedronGeometry(0.95, 0), flatMat(0x475569));
      torso.position.y = 1.45;
      const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), flatMat(col, { emissive: col, emissiveIntensity: 1.0 }));
      core.position.set(0, 1.45, 0.65);
      const armL = new THREE.Mesh(sculpt(0.42, 1.1, 0.42), flatMat(0x334155));
      armL.position.set(-1.1, 1.2, 0);
      const armR = armL.clone();
      armR.position.x = 1.1;
      g.add(torso, core, armL, armR);
      return g;
    }

    if (type === 'dragon') {
      const body = new THREE.Mesh(sculpt(1.1, 0.9, 1.8), flatMat(col));
      body.position.y = 1.15;
      const neck = new THREE.Mesh(sculpt(0.52, 0.9, 0.52), flatMat(col));
      neck.position.set(0, 1.9, 0.8);
      neck.rotation.x = 0.35;
      const head = new THREE.Mesh(sculpt(0.7, 0.52, 0.88), flatMat(col));
      head.position.set(0, 2.32, 1.2);
      wings(g, col, 1.36, 1);
      g.add(body, neck, head);
      return g;
    }

    // Humanoid / Goblin / Knight / Wizard / Undead / Demon
    const skinMap = {
      goblin: 0x4d9c3f,
      undead: 0xe2e8f0,
      demon: 0xdc2626,
      wizard: 0xf0be91,
      knight: 0x64748b,
      humanoid: 0xf0be91,
    };
    const torso = new THREE.Mesh(sculpt(0.72, 0.84, 0.42), flatMat(col));
    torso.position.y = 1.12;
    const head = new THREE.Mesh(sculpt(0.5, 0.5, 0.5), flatMat(skinMap[type] || 0xf0be91));
    head.position.y = 1.84;
    const legL = new THREE.Mesh(sculpt(0.24, 0.68, 0.24), flatMat(0x1e293b));
    legL.position.set(-0.18, 0.34, 0);
    const legR = legL.clone();
    legR.position.x = 0.18;
    const armL = new THREE.Mesh(sculpt(0.22, 0.65, 0.22), flatMat(col));
    armL.position.set(-0.48, 1.12, 0);
    const armR = armL.clone();
    armR.position.x = 0.48;
    g.add(torso, head, legL, legR, armL, armR);

    if (type === 'wizard') {
      const hat = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.65, 6), flatMat(0x6d28d9));
      hat.position.y = 2.35;
      const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.5, 6), flatMat(0x5c3a1e));
      staff.position.set(0.5, 1.1, 0.35);
      g.add(hat, staff);
    } else if (type === 'demon' || type === 'knight') {
      const hornL = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.38, 5), flatMat(type === 'demon' ? 0x111827 : 0xfbbf24));
      hornL.position.set(-0.22, 2.22, 0);
      const hornR = hornL.clone();
      hornR.position.x = 0.22;
      g.add(hornL, hornR);
    }
    return g;
  }

  triggerLunge() {
    this.lunge = 1.0;
  }

  triggerHit() {
    this.flash = 1.0;
  }

  setRespawning(isRespawning) {
    this.dead = isRespawning;
  }

  update(t, dt) {
    if (!this.currentMonsterId) {
      this.root.visible = false;
      return;
    }
    this.root.visible = !this.dead;
    if (this.dead) return;

    if (this.lunge > 0) this.lunge = Math.max(0, this.lunge - dt * 4.5);
    if (this.flash > 0) this.flash = Math.max(0, this.flash - dt * 6.0);

    const lungeOffset = Math.sin(this.lunge * Math.PI) * 0.9;
    this.root.position.x = ENEMY_SPAWN_POS.x - lungeOffset;
    this.root.position.y = .18;
    this.rig?.pose(t, lungeOffset, this.flash);

    for (const m of this.meshParts) {
      if (this.flash > 0) {
        m.material.emissive.setHex(0xffffff);
        m.material.emissiveIntensity = this.flash * 0.75;
      } else {
        m.material.emissive.setHex(m.userData.origEmissive || 0);
        m.material.emissiveIntensity = m.userData.origEmissive ? 0.8 : 0;
      }
    }
  }
}
