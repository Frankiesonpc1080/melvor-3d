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
    this.nameplateKey = '';

    this.buildBody();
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

    this.baseTorso = new THREE.Mesh(
      new THREE.BoxGeometry(0.68, 0.76, 0.38),
      flatMat(this.isRemote ? 0x0284c7 : 0x17787e)
    );
    this.baseTorso.position.y = 0.38;
    this.baseTorso.castShadow = true;
    this.torsoGroup.add(this.baseTorso);

    this.headGroup = new THREE.Group();
    this.headGroup.position.set(0, 0.82, 0);
    const headMesh = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.5), flatMat(0xf5c89b, { roughness: 0.75 }));
    headMesh.position.y = 0.25;
    headMesh.castShadow = true;
    this.headGroup.add(headMesh);

    const eyeMat = flatMat(0x111827);
    const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.08, 0.04), eyeMat);
    eyeL.position.set(-0.11, 0.28, 0.26);
    const eyeR = eyeL.clone();
    eyeR.position.x = 0.11;
    this.headGroup.add(eyeL, eyeR);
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
    this.step.position.set(0,0,0);
    const dx = this.targetPos.x - this.root.position.x;
    const dz = this.targetPos.z - this.root.position.z;
    const dist = Math.hypot(dx, dz);

    if (dist > 0.14) {
      this.isMoving = true;
      const speed = Math.min(dist / dt, 13.0);
      const step = Math.min(dist, speed * dt);
      this.root.position.x += (dx / dist) * step;
      this.root.position.z += (dz / dist) * step;
      this.root.position.y = THREE.MathUtils.lerp(this.root.position.y, this.targetPos.y, Math.min(1, dt * 8));
      this.root.rotation.y = Math.atan2(dx, dz);

      this.torsoGroup.rotation.set(.11, .09 * Math.sin(t * 14), 0);
      this.headGroup.rotation.x = -.08;
      this.leftArmPivot.rotation.z = this.rightArmPivot.rotation.z = 0;
      this.leftElbow.rotation.x = this.rightElbow.rotation.x = -.52;
      this.rightWrist.rotation.x = .35;
      this.leftKnee.rotation.x = .09 + .99 * Math.max(0, -Math.cos(t * 14));
      this.rightKnee.rotation.x = .09 + .99 * Math.max(0, Math.cos(t * 14));
      const stride = Math.sin(t * 14) * 0.65;
      this.leftLeg.rotation.x = stride;
      this.rightLeg.rotation.x = -stride;
      this.leftArmPivot.rotation.x = -stride * 0.6;
      this.rightArmPivot.rotation.x = stride * 0.6;
      this.torsoGroup.position.y = 0.72 + Math.abs(Math.sin(t * 14)) * 0.06;
      return;
    }

    this.isMoving = false;
    const jumpY = this.mode === 'agility' ? Math.abs(Math.sin(t * 5.5)) * 0.65 : 0;
    this.root.position.y = THREE.MathUtils.lerp(this.root.position.y, this.targetPos.y + jumpY, Math.min(1, dt * 12));
    this.leftLeg.rotation.x = THREE.MathUtils.lerp(this.leftLeg.rotation.x, 0, dt * 10);
    this.rightLeg.rotation.x = THREE.MathUtils.lerp(this.rightLeg.rotation.x, 0, dt * 10);

    const ldx = this.lookTarget.x - this.root.position.x;
    const ldz = this.lookTarget.z - this.root.position.z;
    if (Math.hypot(ldx, ldz) > 0.05) {
      const desiredYaw = Math.atan2(ldx, ldz);
      let diff = desiredYaw - this.root.rotation.y;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.root.rotation.y += diff * Math.min(1, dt * 10);
    }

    if (this.swingImpulse > 0) this.swingImpulse = Math.max(0, this.swingImpulse - dt * 4.0);
    if (this.recoilImpulse > 0) this.recoilImpulse = Math.max(0, this.recoilImpulse - dt * 4.5);

    const breath = Math.sin(t * 2.5);
    this.leftKnee.rotation.x = this.rightKnee.rotation.x = .06 + jumpY;
    this.rightArmPivot.rotation.z = this.leftArmPivot.rotation.z = 0;
    this.leftElbow.rotation.x = -.21 + breath * .05;
    this.rightElbow.rotation.x = -.24 - breath * .05;
    this.rightWrist.rotation.x = .17;
    this.headGroup.rotation.x = .045 * breath;
    this.torsoGroup.rotation.y = 0;
    this.torsoGroup.rotation.x = -this.recoilImpulse * 0.25;
    this.torsoGroup.position.y = 0.72 + Math.sin(t * 2.5) * 0.025;

    if (this.mode === 'woodcutting' || this.mode === 'mining' || this.mode === 'smithing' || this.mode === 'crafting') {
      const swing = Math.sin(t * 8.0);
      this.rightArmPivot.rotation.x = -.61 + swing * .55;
      this.rightElbow.rotation.x = -.55 + swing * .36;
      this.rightWrist.rotation.x = .5 + swing * .11;
      this.torsoGroup.rotation.x += .17 + swing * .13;
      this.headGroup.rotation.x = .12;
      this.rightArmPivot.rotation.z = -0.25;
      this.leftArmPivot.rotation.x = -0.35;
      this.torsoGroup.rotation.y = swing * 0.15;
    } else if (this.mode === 'fishing') {
      this.rightArmPivot.rotation.x = -.36;
      this.leftArmPivot.rotation.x = -.17;
      this.leftElbow.rotation.x = -.76;
      this.rightElbow.rotation.x = -.62 + breath * .085;
      this.rightWrist.rotation.x = .93;
      this.headGroup.rotation.x = .17;
    } else if (this.mode === 'combat') {
      const draw = this.windup || 0;
      const follow = this.swingImpulse;
      const magic = this.attackStyle === 'magic';
      const ranged = this.attackStyle === 'ranged';
      const stride = follow || draw ** 3;
      this.step.position.z = (magic || ranged ? .17 : 1.19)*stride;
      this.step.position.y = .18 + Math.sin(stride*Math.PI)*.083;
      this.leftLeg.rotation.x = -.28*stride;
      this.rightLeg.rotation.x = .26*stride;
      this.torsoGroup.rotation.x += .19*follow - .11*draw;
      this.rightArmPivot.rotation.x = magic ? -.52-1.6*draw-.92*follow : -.46-1.31*draw-.71*follow;
      this.rightElbow.rotation.x = -.68-.59*draw+.55*follow;
      this.leftElbow.rotation.x = ranged ? -.34 : -.65;
      this.rightWrist.rotation.x = .55 + .88*follow;
      this.rightArmPivot.rotation.z = -.39*draw + .17*follow;
      this.leftArmPivot.rotation.x = -.67 - (magic||ranged ? .81*(draw+follow) : 0);
      this.torsoGroup.rotation.y = -.46*draw+.47*follow;
    } else if (this.mode === 'astrology' || this.mode === 'runecrafting' || this.mode === 'summoning') {
      this.rightWrist.rotation.x = .77;
      this.rightArmPivot.rotation.x = -1.35 + Math.sin(t * 3.5) * 0.2;
      this.leftArmPivot.rotation.x = -1.1 + Math.cos(t * 3.5) * 0.2;
      this.torsoGroup.rotation.y = 0;
    } else if (this.mode === 'agility') {
      this.rightArmPivot.rotation.x = Math.sin(t * 11) * 0.8;
      this.leftArmPivot.rotation.x = -Math.sin(t * 11) * 0.8;
      this.leftLeg.rotation.x = -Math.sin(t * 11) * 0.7;
      this.rightLeg.rotation.x = Math.sin(t * 11) * 0.7;
    } else if (this.mode !== 'idle') {
      this.rightElbow.rotation.x = -.57 + .16 * Math.cos(t * 4.5);
      this.leftElbow.rotation.x = -.75;
      this.rightWrist.rotation.x = 1.08;
      this.headGroup.rotation.x = .24;
      this.rightArmPivot.rotation.x = -0.75 + Math.sin(t * 4.5) * 0.22;
      this.leftArmPivot.rotation.x = -0.3;
      this.torsoGroup.rotation.y = Math.sin(t * 2.5) * 0.1;
    } else {
      this.rightArmPivot.rotation.x = Math.sin(t * 2.5) * 0.06;
      this.leftArmPivot.rotation.x = -Math.sin(t * 2.5) * 0.06;
      this.torsoGroup.rotation.y = 0;
    }
  }

  buildNameplate() {
    this.nameCanvas = document.createElement('canvas');
    this.nameCanvas.width = 384;
    this.nameCanvas.height = 112;
    this.nameCtx = this.nameCanvas.getContext('2d');
    this.nameTex = new THREE.CanvasTexture(this.nameCanvas);
    this.nameTex.minFilter = THREE.LinearFilter;
    const mat = new THREE.SpriteMaterial({
      map: this.nameTex,
      transparent: true,
      depthTest: false,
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
    const fillColor = ratio > 0.5 ? '#22c55e' : (ratio > 0.25 ? '#f59e0b' : '#ef4444');

    ctx.fillStyle = 'rgba(10, 15, 24, 0.88)';
    ctx.beginPath();
    ctx.roundRect(barX, barY, barW, barH, 6);
    ctx.fill();

    if (ratio > 0) {
      ctx.fillStyle = fillColor;
      ctx.beginPath();
      ctx.roundRect(barX + 2, barY + 2, Math.max(6, (barW - 4) * ratio), barH - 4, 4);
      ctx.fill();
    }

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(barX, barY, barW, barH, 6);
    ctx.stroke();

    ctx.font = 'bold 13px Segoe UI, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.85)';
    ctx.strokeText(`${safeHp} / ${safeMax}`, W / 2, barY + barH / 2 + 0.5);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(`${safeHp} / ${safeMax}`, W / 2, barY + barH / 2 + 0.5);

    // 2. Nametag Pill directly BELOW Health Bar (with red [ADMIN] tag when enabled)
    ctx.font = 'bold 17px Segoe UI, sans-serif';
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

    ctx.fillStyle = 'rgba(12, 18, 28, 0.92)';
    ctx.beginPath();
    ctx.roundRect(pillX, pillY, pillW, pillH, 9);
    ctx.fill();

    ctx.strokeStyle = adminFlag ? '#ef4444' : (isLocal ? '#f59e0b' : '#38bdf8');
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(pillX, pillY, pillW, pillH, 9);
    ctx.stroke();

    ctx.textAlign = 'left';
    let curX = (W - totalTextW) / 2;
    const textY = pillY + pillH / 2 + 0.5;
    ctx.fillStyle = isLocal ? '#fef3c7' : '#e0f2fe';
    ctx.fillText(nameStr, curX, textY);
    curX += wName;

    if (adminFlag) {
      ctx.fillStyle = '#ef4444';
      ctx.fillText(adminStr, curX, textY);
      curX += wAdmin;
    }

    ctx.fillStyle = '#94a3b8';
    ctx.fillText(cbStr, curX, textY);

    // 3. Activity Subtitle below Nametag
    if (actText && actText !== 'Idle') {
      ctx.textAlign = 'center';
      ctx.font = '600 13px Segoe UI, sans-serif';
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.85)';
      ctx.strokeText(actText, W / 2, 81);
      ctx.fillStyle = '#86efac';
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
