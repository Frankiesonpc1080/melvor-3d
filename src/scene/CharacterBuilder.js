import { playerMotion } from './PlayerMotion.js';
import { skillMotion } from './SkillMotion.js';
import { ITEMS } from '../data/gameData.js';
import { adventurer } from './Art.js';
import * as THREE from 'three';
import { outfit, clearGear } from './GearArt.js';

function flatMat(color, opts = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: opts.roughness ?? 0.65,
    metalness: opts.metalness ?? 0.15,
    flatShading: true,
    emissive: opts.emissive ?? 0x000000,
    emissiveIntensity: opts.emissiveIntensity ?? 0,
  });
}

export class CharacterBuilder {
  constructor(scene, isRemote = false) {
    this.scene = scene;
    this.isRemote = isRemote;
    this.root = new THREE.Group();
    this.root.position.set(0, 0, 8.5);
    scene.add(this.root);

    this.targetPos = this.root.position.clone();
    this.lookTarget = new THREE.Vector3(0, 0, 14);
    this.mode = 'idle';
    this.swingImpulse = 0;
    this.recoilImpulse = 0;
    this.isMoving = false;
    this.gait = 0;
    this.nameplateKey = '';

    this.buildBody();
    this.joints = [this.headGroup, this.torsoGroup, this.leftLeg, this.rightLeg,
      this.leftKnee, this.rightKnee, this.leftArmPivot, this.rightArmPivot, this.leftElbow,
      this.rightElbow, this.leftWrist, this.rightWrist];
    adventurer(this);
    this.buildGearSlots();
    // Keep footwork local to the rig, without moving the network position.
    this.step = new THREE.Group();
    this.step.add(this.leftLeg,this.rightLeg,this.torsoGroup);
    this.root.add(this.step);
    this.buildNameplate();

    if (this.isRemote) {
      const hitGeo = new THREE.CylinderGeometry(1.05, 1.05, 3.4, 10);
      const hitMat = new THREE.MeshBasicMaterial({
        transparent: true,
        opacity: 0,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      this.hitboxMesh = new THREE.Mesh(hitGeo, hitMat);
      this.hitboxMesh.position.set(0, 1.7, 0);
      this.root.add(this.hitboxMesh);
    }
  }

  buildBody() {
    // Rigid bone parenting keeps the faceted clothing and rigid accessories in sync.
    const bone = (parent, name, x, y) => {
      const joint = new THREE.Bone();
      joint.name = name;
      joint.position.set(x, y, 0);
      parent.add(joint);
      return joint;
    };
    const limb = (parent, length, radius, mat) => {
      const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius * .9, length + .08, 8), mat);
      mesh.position.y = -length / 2;
      mesh.castShadow = true;
      parent.add(mesh);
    };
    this.torsoGroup = bone(this.root, 'Spine', 0, .72);
    const pants = flatMat(0x38445a), sleeve = flatMat(0x246669);
    for (const side of ['left', 'right']) {
      const sign = side === 'left' ? -1 : 1;
      const hip = bone(this.root, side + 'Hip', sign * .18, .72);
      const knee = bone(hip, side + 'Knee', 0, -.36);
      const shoulder = bone(this.torsoGroup, side + 'Shoulder', sign * .46, .68);
      const elbow = bone(shoulder, side + 'Elbow', 0, -.3);
      const wrist = bone(elbow, side + 'Wrist', 0, -.31);
      limb(hip, .36, .166, pants);
      limb(knee, .31, .144, pants);
      limb(shoulder, .3, .143, sleeve);
      limb(elbow, .27, .127, sleeve);
      this[side + 'Leg'] = hip;
      this[side + 'Knee'] = knee;
      this[side + 'ArmPivot'] = shoulder;
      this[side + 'Elbow'] = elbow;
      this[side + 'Wrist'] = wrist;
    }

    this.headGroup = new THREE.Group();
    this.headGroup.position.set(0, 0.82, 0);
    this.torsoGroup.add(this.headGroup);

  }

  buildGearSlots() {
    this.shieldGroup = new THREE.Group();
    this.shieldGroup.position.set(-0.21, -0.13, 0.12);
    this.leftElbow.add(this.shieldGroup);

    this.handItemGroup = new THREE.Group();
    this.handItemGroup.position.set(0, 0, 0.08);
    this.rightWrist.add(this.handItemGroup);
  }

  syncAppearance(equipment, activeActivity, toolColors, combatStyle = 'attack') {
    this.weapon = ITEMS[equipment.weapon] || null;
    this.combatStyle = combatStyle;
    outfit(this, equipment, activeActivity?.type || 'idle', toolColors, combatStyle);
  }

  setTarget(pos, lookPos, mode) {
    this.targetPos.copy(pos);
    if (lookPos) this.lookTarget.copy(lookPos);
    this.mode = mode;
  }

  triggerSwing() {
    this.swingImpulse = 1.0;
  }

  triggerHitRecoil() {
    this.recoilImpulse = 1.0;
  }

  update(t, dt) {
    for (const joint of this.joints) joint.rotation.set(0, 0, 0);
    this.step.position.set(0, 0, 0);
    if (this.mode !== 'combat') this.swingImpulse = 0;
    this.recoilImpulse = Math.max(0, this.recoilImpulse - dt * 4.5);
    const target = this.manual || this.targetPos;
    const dx = target.x - this.root.position.x;
    const dz = target.z - this.root.position.z;
    const dist = Math.hypot(dx, dz);

    if (dist > (this.manual ? .00001 : .14)) {
      this.swingImpulse = 0;
      this.isMoving = true;
      // Slow into the final stance, keeping footfalls in sync around corners.
      const approach = this.manual ? 1 : THREE.MathUtils.smoothstep(dist, 0, 2.4);
      const step = Math.min(dist, (5 + 8 * approach) * dt);
      this.gait = (this.gait + step * 1.76) % (Math.PI * 2);
      this.root.position.x += (dx / dist) * step;
      this.root.position.z += (dz / dist) * step;
      this.root.position.y = THREE.MathUtils.lerp(this.root.position.y, target.y, Math.max(step / dist, 1 - Math.exp(-10 * dt)));
      const turn = Math.atan2(dx, dz) - this.root.rotation.y;
      this.root.rotation.y += Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-22 * dt));

      this.torsoGroup.rotation.set(.11, .09 * Math.sin(this.gait), 0);
      this.headGroup.rotation.x = -.08;
      this.leftArmPivot.rotation.z = this.rightArmPivot.rotation.z = 0;
      this.leftElbow.rotation.x = this.rightElbow.rotation.x = -.52;
      this.rightWrist.rotation.x = .35;
      this.leftKnee.rotation.x = .09 + .99 * Math.max(0, -Math.cos(this.gait));
      this.rightKnee.rotation.x = .09 + .99 * Math.max(0, Math.cos(this.gait));
      const stride = Math.sin(this.gait) * (0.28 + approach * 0.37);
      this.leftLeg.rotation.x = stride;
      this.rightLeg.rotation.x = -stride;
      this.leftArmPivot.rotation.x = -stride * 0.6;
      this.rightArmPivot.rotation.x = stride * 0.6;
      this.torsoGroup.position.y = 0.72 + Math.abs(Math.sin(this.gait)) * 0.06;
      return;
    }

    this.isMoving = false;
    this.root.position.x = target.x;
    this.root.position.z = target.z;
    this.root.position.y = THREE.MathUtils.lerp(this.root.position.y, this.targetPos.y, Math.min(1, dt * 12));

    const ldx = this.lookTarget.x - this.root.position.x;
    const ldz = this.lookTarget.z - this.root.position.z;
    if (Math.hypot(ldx, ldz) > 0.05) {
      const desiredYaw = Math.atan2(ldx, ldz);
      const diff = desiredYaw - this.root.rotation.y;
      this.root.rotation.y += Math.atan2(Math.sin(diff), Math.cos(diff)) * Math.min(1, dt * 15);
    }

    this.torsoGroup.position.y = .72;
    if (this.mode === 'combat') {
      const phase = this.isRemote ? (t % 2.4) / .9
        : this.swingImpulse > 0 ? 1 - .62 * this.swingImpulse
        : this.windup > 0 ? .38 * this.windup : -1;
      playerMotion(this, t, phase, this.weapon, this.combatStyle);
      this.swingImpulse = Math.max(0, this.swingImpulse - dt / .52);
      return;
    }
    if (this.mode !== 'idle' && skillMotion(this, t, this.skillPhase ?? (t / 2) % 1, this.mode)) return;

    const breath = Math.sin(t * 2.5);
    this.leftKnee.rotation.x = this.rightKnee.rotation.x = .06;
    this.rightArmPivot.rotation.z = this.leftArmPivot.rotation.z = 0;
    this.leftElbow.rotation.x = -.21 + breath * .05;
    this.rightElbow.rotation.x = -.24 - breath * .05;
    this.rightWrist.rotation.x = .17;
    this.headGroup.rotation.x = .045 * breath;
    this.torsoGroup.rotation.y = 0;
    this.torsoGroup.rotation.x = -this.recoilImpulse * 0.25;
    this.torsoGroup.position.y = 0.72 + Math.sin(t * 2.5) * 0.025;

    this.rightArmPivot.rotation.x = breath * .06;
    this.leftArmPivot.rotation.x = -breath * .06;
  }

  buildNameplate() {
    this.nameCanvas = document.createElement('canvas');
    this.nameCanvas.width = 384;
    this.nameCanvas.height = 112;
    this.nameCtx = this.nameCanvas.getContext('2d');
    this.nameTex = new THREE.CanvasTexture(this.nameCanvas);
    this.nameTex.colorSpace = THREE.SRGBColorSpace;
    this.nameTex.minFilter = THREE.LinearFilter;
    const mat = new THREE.SpriteMaterial({
      map: this.nameTex,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
      fog: false,
    });
    this.nameSprite = new THREE.Sprite(mat);
    this.nameSprite.position.set(0, 2.75, 0);
    this.nameSprite.scale.set(4.0, 1.17, 1);
    this.nameSprite.renderOrder = 12;
    this.step.add(this.nameSprite);
  }

  updateNameplate({ name = 'Hero', hp = 100, maxHp = 100, combatLvl = 3, activity = 'Idle', isLocal = true, isAdmin = false }) {
    const safeMax = Math.max(1, Number(maxHp) || 100);
    const safeHp = Math.max(0, Math.min(safeMax, Math.round(Number(hp) ?? safeMax)));
    const safeName = String(name || 'Hero').slice(0, 16);
    const actText = String(activity || 'Idle').slice(0, 18);
    const adminFlag = Boolean(isAdmin);
    const key = `${safeName}|${safeHp}|${safeMax}|${combatLvl}|${actText}|${isLocal}|${adminFlag}`;
    if (key === this.nameplateKey) return;
    this.nameplateKey = key;

    const ctx = this.nameCtx;
    const W = 384;
    const H = 112;
    ctx.clearRect(0, 0, W, H);

    // 1. Health Bar ABOVE the Nametag
    const barW = 220;
    const barH = 20;
    const barX = (W - barW) / 2;
    const barY = 8;
    const ratio = safeHp / safeMax;
    const fillColor = ratio > 0.5 ? '#49aa86' : (ratio > 0.25 ? '#d98326' : '#bf3e55');

    ctx.fillStyle = '#352832';
    ctx.beginPath();
    ctx.roundRect(barX, barY, barW, barH, 6);
    ctx.fill();

    if (ratio > 0) {
      ctx.fillStyle = fillColor;
      ctx.beginPath();
      ctx.roundRect(barX + 2, barY + 2, Math.max(6, (barW - 4) * ratio), barH - 4, 4);
      ctx.fill();
    }

    ctx.strokeStyle = '#ffdb97';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(barX, barY, barW, barH, 6);
    ctx.stroke();

    ctx.font = 'bold 15px Trebuchet MS, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.85)';
    ctx.strokeText(`${safeHp} / ${safeMax}`, W / 2, barY + barH / 2 + 0.5);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(`${safeHp} / ${safeMax}`, W / 2, barY + barH / 2 + 0.5);

    // 2. Nametag Pill directly BELOW Health Bar (with red [ADMIN] tag when enabled)
    ctx.font = 'bold 18px Georgia, serif';
    const nameStr = `${safeName} `;
    const adminStr = adminFlag ? '[ADMIN] ' : '';
    const cbStr = `[CB ${combatLvl}]`;
    const wName = ctx.measureText(nameStr).width;
    const wAdmin = adminFlag ? ctx.measureText(adminStr).width : 0;
    const wCb = ctx.measureText(cbStr).width;
    const totalTextW = wName + wAdmin + wCb;
    const pillW = Math.min(368, totalTextW + 26);
    const pillX = (W - pillW) / 2;
    const pillY = 35;
    const pillH = 30;

    ctx.fillStyle = isLocal ? '#173e39' : '#323455';
    ctx.beginPath();
    ctx.roundRect(pillX, pillY, pillW, pillH, 9);
    ctx.fill();

    ctx.strokeStyle = adminFlag ? '#ff8d75' : (isLocal ? '#ffc071' : '#8bdbec');
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(pillX, pillY, pillW, pillH, 9);
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.save();
    ctx.translate(W / 2, 0);
    ctx.scale(Math.min(1, (pillW - 18) / totalTextW), 1);
    let curX = -totalTextW / 2;
    const textY = pillY + pillH / 2 + 0.5;
    ctx.fillStyle = isLocal ? '#fef3c7' : '#e0f2fe';
    ctx.fillText(nameStr, curX, textY);
    curX += wName;

    if (adminFlag) {
      ctx.fillStyle = '#ff9784';
      ctx.fillText(adminStr, curX, textY);
      curX += wAdmin;
    }

    ctx.fillStyle = '#f5cc87';
    ctx.fillText(cbStr, curX, textY);
    ctx.restore();

    // 3. Activity Subtitle below Nametag
    if (actText && actText !== 'Idle') {
      ctx.textAlign = 'center';
      ctx.font = 'bold 16px Trebuchet MS, sans-serif';
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.85)';
      ctx.strokeText(actText, W / 2, 81);
      ctx.fillStyle = '#fff1c4';
      ctx.fillText(actText, W / 2, 81);
    }

    this.nameTex.needsUpdate = true;
  }

  dispose() {
    clearGear(this);
    this.root.traverse(part => {
      if (!part.isMesh) return;
      part.geometry.dispose();
      part.material.dispose();
    });
    if (this.nameTex) this.nameTex.dispose();
    if (this.nameSprite?.material) this.nameSprite.material.dispose();
    if (this.root && this.scene) this.scene.remove(this.root);
  }
}
