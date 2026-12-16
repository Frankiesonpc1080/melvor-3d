import {regalia} from './Regalia.js';
import {animalDetails} from './AnimalDetails.js';
import { rigCreature } from './CreatureRig.js';
import { fauna, wings, specialFauna } from './Fauna.js';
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
  // Dyed wool and enamel. Keep the same named coat across locations.
  const dyes = [0x326c6b,0x39798e,0x994455,0xb85c34,0x844965,0x644f8d,0x637c41,0x305887,0xa37938,0x437b56];
  return dyes[(h >>> 0) % dyes.length];
}

function classifyMonster(monster) {
  const low = monster.name.toLowerCase();
  if (/chicken|chick|bird|seagull|penguin|eagle|griffin|phoenix|cockatrice|razortalon|kongamato|swooper/.test(low)) return 'bird';
  if (/dragon|wyvern|drake|malcs/.test(low)) return 'dragon';
  if (/spider|scorpion|crab|beetle|crawler|wallclimber|tangled weaver/.test(low)) return 'spider';
  if (/golem|elemental\b|rock|stone|titan|colossus|statue|granite|^(air|earth|fire|water|ice) monster$|^ice$/.test(low)) return 'golem';
  if (/demon|imp|devil|fiend|malice|bane|herald/.test(low)) return 'demon';
  if (/cow|wolf|bear|hound|mammoth|behemoth|beast|shark|cerberus|manticore|pegasus|croc|toad|monkey|shadowfang|starfang/.test(low)) return 'beast';
  if (/skeleton|ghost|zombie|mummy|lich|ghoul|wraith|spirit|undead|vampire|banshee|phantom|spectre|specter|revenant|wight|poltergeist/.test(low)) return 'undead';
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
    this.attackAge = -1;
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
    this.monster = null;
    this.attackAge = -1;
    this.flash = 0;
    this.fall = 0;
    this.root.rotation.z = 0;
    this.root.clear();
    this.meshParts = [];
    this.dead = false;
    this.root.scale.set(1, 1, 1);

    if (!monsterId) return;
    const monster = record ?? MONSTERS.find((m) => m.id === monsterId);
    if (!monster) return;

    const model = this.buildModel(monster);
    this.monster = monster;
    this.attackDuration = Math.min(1.42, Math.max(.84, monster.attackSpeed*.42));
    this.rig.finish(monster);
    const scaleBoost = Math.min(1.85, 0.92 + monster.level / 220);
    model.scale.setScalar(scaleBoost);
    this.height = new THREE.Box3().setFromObject(model,true).max.y;
    model.traverse((c) => {
      if (c.isMesh) {
        c.castShadow = true;
        c.userData.baseIntensity = c.material.emissiveIntensity;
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

    if (specialFauna(g, monster.name.toLowerCase(), col)) return g;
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
      g.add(body);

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
      wizard: 0xe7a57e,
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

  triggerLunge(preview = false) {
    this.attackAge = preview ? 0 : .38 * this.attackDuration;
  }

  triggerHit() {
    this.flash = 1;
  }

  setRespawning(dead) {
    if (dead && !this.dead) this.fall = .42;
    if (dead) this.attackAge = -1;
    this.dead = dead;
  }

  update(t, dt, untilHit = Infinity) {
    this.root.visible = !!this.monster && (!this.dead || this.fall > 0);
    if (!this.root.visible) return;

    // The game clock owns impact. Wind up before it and recover after it.
    const duration = this.attackDuration;
    let phase = -1;
    if (this.attackAge >= 0) {
      phase = this.attackAge / duration;
      this.attackAge += dt;
      if (this.attackAge >= duration) this.attackAge = -1;
    } else if (!this.dead && untilHit < duration * .38) {
      phase = Math.min(.38, .38 - untilHit / duration);
    }
    this.flash = Math.max(0,this.flash - dt*4.6);
    const reach = this.monster.attackStyle === 'melee' ? Math.max(.92,2.2-this.height*.23) : .22;
    const advance = Math.exp(-(((phase-.38)/.155)**2));
    this.root.position.x = ENEMY_SPAWN_POS.x - advance*reach + this.flash*.17;
    this.root.position.y = .18;
    if (this.dead) this.fall = Math.max(0,this.fall-dt);
    const fade = this.dead ? this.fall/.42 : 1;
    this.root.scale.setScalar(fade);
    this.root.rotation.z = (1-fade)*.86;
    this.rig.pose(t,phase,this.flash);
    for(const mesh of this.meshParts){
      const mat = mesh.material;
      mat.emissive.setHex(this.flash ? 0xffc295 : mesh.userData.origEmissive);
      mat.emissiveIntensity = this.flash ? this.flash*.51 : mesh.userData.baseIntensity;
    }
  }
}
