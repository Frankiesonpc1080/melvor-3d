import * as T from 'three';
import { DUNGEONS } from '../data/gameData.js';

const bosses = new Set(DUNGEONS.map((d) => d.monsterIds.at(-1)));
const coin = new T.CylinderGeometry(0.13, 0.13, 0.045, 10);
const column = new T.CylinderGeometry(0.27, 0.34, 1.55, 7);
const crown = new T.CylinderGeometry(0.37, 0.37, 0.13, 7);

const tau = Math.PI * 2;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const palette = { melee: 0xffbd49, magic: 0xbc81ff, ranged: 0x45ffbf };
const ring = new T.RingGeometry(0.935, 1, 48);
const spark = new T.OctahedronGeometry(1);
const core = new T.IcosahedronGeometry(1, 1);

function shape(parent, geometry, color) {
  const mat = new T.MeshBasicMaterial({
    color,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    toneMapped: false,
  });
  const mesh = new T.Mesh(geometry, mat);
  parent.add(mesh);
  return mesh;
}

// A tapered crescent with a fine, bright leading edge.
function crescent(inner, outer) {
  const xyz = [],
    indices = [];
  for (let i = 0; i <= 32; i++) {
    const u = i / 32,
      a = (u - 0.5) * 2.76,
      width = Math.sin(Math.PI * u);
    for (const r of [1 - inner * width, 1 - outer * width]) xyz.push(Math.cos(a) * r, Math.sin(a) * r, 0);
    const k = i * 2;
    if (i) indices.push(k - 2, k - 1, k, k, k - 1, k + 1);
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(xyz, 3));
  geo.setIndex(indices);
  return geo;
}

function aura() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 96;
  const ctx = canvas.getContext('2d'),
    gradient = ctx.createRadialGradient(48, 48, 0, 48, 48, 48);
  gradient.addColorStop(0, 'white');
  gradient.addColorStop(0.22, '#ffffffa8');
  gradient.addColorStop(1, '#ffffff00');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 96, 96);
  return new T.CanvasTexture(canvas);
}
const glowMap = aura();
function glow(parent) {
  const sprite = new T.Sprite(
    new T.SpriteMaterial({
      map: glowMap,
      depthWrite: false,
      blending: T.AdditiveBlending,
      toneMapped: false,
    }),
  );
  parent.add(sprite);
  return sprite;
}

// One set of reusable meshes per side, including simultaneous strikes.
function channel(scene, dir) {
  const wind = new T.Group(),
    impact = new T.Group();
  scene.add(wind, impact);
  wind.visible = impact.visible = false;
  const telegraph = shape(wind, ring, 0xffffff);
  telegraph.rotation.x = -Math.PI / 2;
  const runes = Array.from({ length: 8 }, () => shape(wind, spark, 0xf9d678));
  const orb = shape(wind, core, 0xfff7d6),
    halo = glow(wind);
  const trail = Array.from({ length: 7 }, () => shape(wind, spark, 0xffffff));
  const waves = [shape(impact, ring, 0xffffff), shape(impact, ring, 0xfff3bd)];
  const arc = shape(impact, crescent(0, 0.29), 0xffffff);
  const edge = shape(impact, crescent(0.014, 0.071), 0xffffff);
  for (const mesh of [arc, edge]) {
    mesh.material.depthTest = false;
    mesh.renderOrder = mesh === arc ? 3 : 4;
  }
  const flare = glow(impact);
  const rays = Array.from({ length: 14 }, () => shape(impact, spark, 0xffffff));
  const axis = new T.Vector3(0, 1, 0),
    velocity = new T.Vector3();
  let age = 1,
    style = 'melee',
    blocked = false;
  function charge(seconds, mode, x, y, targetX, targetY, time) {
    const magic = mode === 'magic',
      melee = mode === 'melee';
    const duration = melee ? 0.29 : magic ? 0.49 : 0.38;
    wind.visible = seconds > 0 && seconds < duration && !reduced.matches;
    if (!wind.visible) return;
    const f = 1 - seconds / duration,
      color = palette[mode];
    telegraph.position.set(x, 0.226, 16);
    telegraph.scale.setScalar(0.65 + f * 0.49);
    telegraph.material.color.setHex(color);
    telegraph.material.opacity = 0.76 * Math.sin(f * Math.PI);
    runes.forEach((m, i) => {
      m.visible = magic;
      if (!magic) return;
      const a = (i * tau) / 8 + time * 1.5;
      m.position.copy(telegraph.position);
      m.position.x += Math.cos(a) * (0.66 + f * 0.49);
      m.position.z += Math.sin(a) * (0.66 + f * 0.49);
      m.scale.set(0.066, 0.11 + f * 0.18, 0.066);
      m.material.opacity = telegraph.material.opacity;
    });
    const flight = melee ? 0 : Math.max(0, (f - 0.36) / 0.64);
    const from = x + dir * 0.6;
    function position(mesh, p) {
      mesh.position.set(
        from + (targetX - from) * p,
        y + (targetY - y) * p + Math.sin(p * Math.PI) * (magic ? 0.84 : 0.3),
        16.12,
      );
    }
    position(orb, flight);
    orb.scale.setScalar((magic ? 0.22 : 0.105) * Math.min(1, f * 4));
    if (mode === 'ranged' && flight > 0) orb.scale.set(0.38, 0.061, 0.061);
    halo.position.copy(orb.position);
    halo.scale.setScalar(magic ? 1.69 : 0.97);
    halo.material.color.setHex(color);
    halo.material.opacity = Math.min(1, f * 4);
    trail.forEach((mesh, i) => {
      const u = (i + 1) / 8;
      mesh.material.color.setHex(color);
      mesh.material.opacity = (1 - u * 0.74) * Math.min(1, f * 5);
      if (flight > 0) {
        position(mesh, Math.max(0, flight - u * 0.31));
        mesh.scale.set(0.25, 0.12, 0.12).multiplyScalar((1 - u * 0.78) * (magic ? 1.3 : 0.64));
      } else {
        const a = u * tau + time * 6,
          r = 0.44 * (1 - f);
        mesh.position.copy(orb.position);
        mesh.position.y += r * Math.cos(a);
        mesh.position.z += r * Math.sin(a);
        mesh.scale.setScalar((melee ? 0.029 : 0.075) * f * 2);
      }
    });
  }
  function strike(mode, miss, x, y) {
    style = mode;
    blocked = miss;
    age = 0;
    wind.visible = false;
    impact.visible = true;
    impact.position.set(x - dir * 0.36, y, 16.73);
    const color = miss ? 0x82d9ff : mode === 'melee' && dir < 0 ? 0xff754f : palette[mode];
    arc.material.color.setHex(color);
    flare.material.color.setHex(color);
    waves[0].material.color.setHex(color);
    rays.forEach((m, i) => m.material.color.setHex(i % 3 ? color : 0xfff3c9));
  }
  function update(dt) {
    if (!impact.visible) return;
    const f = age / 0.54;
    age += dt;
    if (f >= 1) {
      impact.visible = false;
      return;
    }
    const ease = 1 - (1 - f) ** 3;
    const quiet = reduced.matches;
    const sweep = style === 'melee' && !blocked && !quiet;
    for (const m of [arc, edge]) {
      m.visible = sweep;
      m.rotation.set(-0.73, 0.26 * dir, (dir < 0 ? Math.PI : 0) + dir * (0.74 - ease * 1.26));
      m.position.set(-dir * 1.33, 0.24 - 0.58 * ease, 0.29);
      m.scale.setScalar(1.74 + 0.32 * ease);
      m.material.opacity = Math.max(0, 1 - f * 1.55) * (m === arc ? 0.85 : 1);
    }
    flare.visible = !quiet;
    flare.scale.setScalar((blocked ? 1.63 : 2.36) * (1 - f));
    flare.material.opacity = Math.max(0, 1 - f * 2.2);
    waves.forEach((m, i) => {
      const ground = !blocked && i === 0;
      m.position.y = ground ? 0.23 - impact.position.y : 0;
      m.position.z = ground ? -0.73 : 0;
      m.rotation.set(ground ? -Math.PI / 2 : 0, blocked ? dir * 0.74 : 0, 0);
      m.scale.setScalar((0.21 + ease * (blocked ? 0.72 : 1.34)) * (i ? 0.73 : 1));
      m.material.opacity = (1 - f) * (quiet ? 0.48 : 0.89);
    });
    rays.forEach((m, i) => {
      m.visible = !quiet;
      const a = i * 2.4;
      velocity.set(Math.cos(a) * 1.45, Math.sin(a) * 1.33 + 0.48, Math.sin(i * 3.71) * 0.87);
      m.position.copy(velocity).multiplyScalar(ease * (0.53 + 0.17 * (i % 4)));
      m.position.y -= f * f * 0.88;
      m.quaternion.setFromUnitVectors(axis, velocity.normalize());
      m.scale.set(0.048, 0.32, 0.052).multiplyScalar((1 - f) * (i % 2 ? 1 : 0.67));
      m.material.opacity = 1 - f * f;
    });
  }
  return { charge, strike, update };
}

export class CombatEffects {
  constructor(scene) {
    this.scene = scene;
    this.hero = channel(scene, 1);
    this.enemy = channel(scene, -1);
    this.plate = document.createElement('canvas');
    this.plate.width = 512;
    this.plate.height = 96;
    const map = new T.CanvasTexture(this.plate);
    map.colorSpace = T.SRGBColorSpace;
    this.tag = new T.Sprite(
      new T.SpriteMaterial({
        map,
        transparent: true,
        depthWrite: false,
        depthTest: false,
        toneMapped: false,
      }),
    );
    this.tag.scale.set(3.8, 0.713, 1);
    this.tag.renderOrder = 6;
    this.tag.visible = false;
    scene.add(this.tag);
  }
  critical() {
    this.crit = 0.42;
  }
  victory(gp) {
    this.reward = 1.15;
    this.coins = gp > 0 ? Math.min(8, Math.ceil(Math.log2(gp + 1))) : 0;
  }
  prepareArena() {
    const root = (this.arena = new T.Group());
    root.position.set(20.5, 0.21, 16);
    this.scene.add(root);
    this.warning = shape(root, ring, 0xff8458);
    this.warning.rotation.x = -Math.PI / 2;
    this.warning.position.x = -5;
    this.portal = shape(root, ring, 0x89e1ff);
    this.portal.rotation.x = -Math.PI / 2;
    this.impact = shape(root, ring, 0xffec9b);
    this.impact.rotation.x = -Math.PI / 3;
    this.dungeon = new T.Group();
    root.add(this.dungeon);
    this.lamps = [-5.9, -3.7, -1.5, 0.7].map((x) => {
      shape(this.dungeon, column, 0x413751).position.set(x, 0.65, -1.9);
      shape(this.dungeon, crown, 0xb17c3d).position.set(x, 1.4, -1.9);
      const lamp = shape(this.dungeon, spark, 0x87e7ec);
      lamp.position.set(x, 1.77, -1.9);
      return lamp;
    });
    this.drops = Array.from({ length: 22 }, (_, i) =>
      shape(root, i < 8 ? coin : spark, i < 8 ? 0xffc747 : 0x9de6ff),
    );
  }
  choreography(dt, t, enemy, combat, active, h) {
    if (!combat || !enemy.monster) {
      if (this.arena) this.arena.visible = false;
      this.lastMonster = null;
      this.crit = this.reward = 0;
      return;
    }
    if (!this.arena) this.prepareArena();
    this.arena.visible = true;
    if (active && this.lastMonster !== enemy.monster) this.arrival = 0.55;
    this.lastMonster = active ? enemy.monster : null;
    const quiet = reduced.matches;
    const boss = bosses.has(enemy.monster.id);
    const fraction = combat.enemyHp / Math.max(1, combat.enemyMaxHp);
    this.phase = boss ? (fraction > 0.66 ? 1 : fraction > 0.33 ? 2 : 3) : 0;
    this.dungeon.visible = !!combat.dungeonId;
    if (this.dungeon.visible)
      this.lamps.forEach((lamp, i) => {
        lamp.material.color.setHex([0x87e7ec, 0xefa348, 0xc483fd, 0xff615a][this.phase]);
        lamp.scale.set(0.17, quiet ? 0.27 : 0.28 + 0.065 * Math.sin(t * 6 + i), 0.17);
      });
    const lead = enemy.monster.attackSpeed - combat.enemyTimer;
    const warn = 1 - T.MathUtils.clamp(lead / 0.85, 0, 1);
    this.warning.visible = !!active && warn > 0;
    this.warning.material.opacity = 0.35 + 0.65 * warn;
    this.warning.scale.setScalar(quiet ? 1 : 1.44 - 0.77 * warn);
    this.warning.material.color.setHex(this.phase >= 2 ? 0xff4545 : 0xff9950);
    const u = Math.max(0, (this.arrival || 0) / 0.55);
    this.arrival = Math.max(0, (this.arrival || 0) - dt);
    this.portal.visible = !!active && u > 0;
    this.portal.scale.setScalar(0.45 + 1.08 * (1 - u));
    this.portal.material.opacity = u;
    if (active && u && !quiet) {
      enemy.root.scale.multiplyScalar(1 - 0.76 * u * u);
      enemy.root.position.y += Math.sin(u * Math.PI) * 0.44;
    }
    const flash = (this.crit || 0) / 0.42;
    this.crit = Math.max(0, (this.crit || 0) - dt);
    this.impact.visible = flash > 0;
    this.impact.material.opacity = flash;
    this.impact.scale.setScalar(quiet ? 0.76 : 1.53 - 1.41 * flash);
    this.impact.position.set(enemy.root.position.x - 20.5, h, 0);
    this.reward = Math.max(0, (this.reward || 0) - dt);
    const f = 1 - this.reward / 1.15;
    this.drops.forEach((drop, i) => {
      const money = i < 8;
      drop.visible = f < 1 && (money ? i < this.coins : !quiet);
      if (!drop.visible) return;
      const angle = i * 2.39996;
      const r = quiet ? 0 : Math.sin(f * Math.PI) * (0.44 + 0.15 * (i % 4));
      drop.position.set(
        Math.cos(angle) * r - (money ? 5 * f * f : 0),
        money ? 0.38 + 1.73 * Math.sin(f * Math.PI) : h * (0.24 + (i % 5) * 0.32) + f * 1.42,
        Math.sin(angle) * r,
      );
      drop.rotation.set(quiet ? 1 : f * 8, angle, quiet ? 0 : f * 5);
      drop.scale.setScalar(money ? 1 : 0.125 * (1 - f));
      drop.material.opacity = 1 - f * f;
    });
  }
  status(enemy, combat) {
    this.tag.visible = !!enemy.monster && !!combat && !enemy.dead;
    if (!this.tag.visible) return;
    this.tag.position.set(enemy.root.position.x, enemy.height + 0.86, 16);
    const { enemyHp: hp, enemyMaxHp: max } = combat,
      name = enemy.monster.name + (this.phase ? ' · ' + ['', 'I', 'II', 'III'][this.phase] : '');
    const key = name + ':' + hp + ':' + max;
    if (key === this.key) return;
    this.key = key;
    const ctx = this.plate.getContext('2d');
    ctx.clearRect(0, 0, 512, 96);
    ctx.fillStyle = '#302027ef';
    ctx.strokeStyle = '#ebbd77';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(3, 3, 506, 90, 23);
    ctx.fill();
    ctx.stroke();
    ctx.font = 'bold 31px Georgia';
    ctx.fillStyle = '#fff4d8';
    ctx.fillText(name, 22, 44, 307);
    ctx.textAlign = 'right';
    ctx.font = 'bold 27px sans-serif';
    ctx.fillText(hp + ' / ' + max, 488, 43, 142);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#6a4443';
    ctx.fillRect(22, 59, 468, 15);
    ctx.fillStyle = '#fa8067';
    ctx.fillRect(22, 59, (468 * hp) / Math.max(1, max), 15);
    this.tag.material.map.needsUpdate = true;
  }
  update(dt, t, enemy, combat, stats) {
    const active = combat && enemy.monster && !enemy.dead;
    const h = Math.max(0.68, Math.min(2.6, enemy.height * 0.51));
    this.hero.charge(
      active ? stats.attackSpeed - combat.playerTimer : Infinity,
      stats?.combatType,
      15.5,
      1.37,
      20.5,
      h,
      t,
    );
    this.enemy.charge(
      active ? enemy.monster.attackSpeed - combat.enemyTimer : Infinity,
      enemy.monster?.attackStyle,
      20.5,
      h,
      15.5,
      1.24,
      t,
    );
    this.hero.update(dt);
    this.enemy.update(dt);
    this.choreography(dt, t, enemy, combat, active, h);
    this.status(enemy, combat);
  }
}
