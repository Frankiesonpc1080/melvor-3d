import * as THREE from 'three';
import { ITEMS } from '../data/gameData.js';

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
    this.buildGearSlots();
    this.buildNameplate();
  }

  buildBody() {
    const legGeo = new THREE.BoxGeometry(0.28, 0.72, 0.28);
    const pantsMat = flatMat(0x334155);
    this.leftLeg = new THREE.Mesh(legGeo, pantsMat);
    this.leftLeg.position.set(-0.18, 0.36, 0);
    this.leftLeg.castShadow = true;

    this.rightLeg = new THREE.Mesh(legGeo, pantsMat);
    this.rightLeg.position.set(0.18, 0.36, 0);
    this.rightLeg.castShadow = true;

    this.torsoGroup = new THREE.Group();
    this.torsoGroup.position.set(0, 0.72, 0);

    this.baseTorso = new THREE.Mesh(
      new THREE.BoxGeometry(0.68, 0.76, 0.38),
      flatMat(this.isRemote ? 0x0284c7 : 0x2563eb)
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

    const armGeo = new THREE.BoxGeometry(0.22, 0.66, 0.22);
    const sleeveMat = flatMat(0x1d4ed8);

    this.leftArmPivot = new THREE.Group();
    this.leftArmPivot.position.set(-0.46, 0.68, 0);
    const leftArm = new THREE.Mesh(armGeo, sleeveMat);
    leftArm.position.y = -0.26;
    leftArm.castShadow = true;
    this.leftArmPivot.add(leftArm);

    this.rightArmPivot = new THREE.Group();
    this.rightArmPivot.position.set(0.46, 0.68, 0);
    const rightArm = new THREE.Mesh(armGeo, sleeveMat);
    rightArm.position.y = -0.26;
    rightArm.castShadow = true;
    this.rightArmPivot.add(rightArm);

    this.torsoGroup.add(this.leftArmPivot, this.rightArmPivot);
    this.root.add(this.leftLeg, this.rightLeg, this.torsoGroup);
  }

  buildGearSlots() {
    this.helmetGroup = new THREE.Group();
    this.headGroup.add(this.helmetGroup);

    this.platebodyGroup = new THREE.Group();
    this.torsoGroup.add(this.platebodyGroup);

    this.capeGroup = new THREE.Group();
    this.torsoGroup.add(this.capeGroup);

    this.shieldGroup = new THREE.Group();
    this.shieldGroup.position.set(-0.16, -0.34, 0.12);
    this.leftArmPivot.add(this.shieldGroup);

    this.handItemGroup = new THREE.Group();
    this.handItemGroup.position.set(0, -0.54, 0.14);
    this.rightArmPivot.add(this.handItemGroup);
  }

  syncAppearance(equipment, activeActivity, toolColors, combatStyle = 'attack') {
    this.helmetGroup.clear();
    const helm = equipment.helmet ? ITEMS[equipment.helmet] : null;
    if (helm) {
      const cap = new THREE.Mesh(
        new THREE.BoxGeometry(0.56, 0.28, 0.56),
        flatMat(helm.tierColor || '#94a3b8', { metalness: 0.55, roughness: 0.35 })
      );
      cap.position.y = 0.42;
      cap.castShadow = true;
      this.helmetGroup.add(cap);
    } else {
      const hair = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.15, 0.52), flatMat(0x5c3a1e));
      hair.position.y = 0.48;
      this.helmetGroup.add(hair);
    }

    this.platebodyGroup.clear();
    const body = equipment.body ? ITEMS[equipment.body] : null;
    if (body) {
      const armor = new THREE.Mesh(
        new THREE.BoxGeometry(0.76, 0.72, 0.46),
        flatMat(body.tierColor || '#94a3b8', { metalness: 0.55, roughness: 0.35 })
      );
      armor.position.y = 0.38;
      armor.castShadow = true;
      this.platebodyGroup.add(armor);
    }

    this.capeGroup.clear();
    const cape = equipment.cape ? ITEMS[equipment.cape] : null;
    if (cape) {
      const cloak = new THREE.Mesh(
        new THREE.BoxGeometry(0.62, 0.85, 0.08),
        flatMat(cape.tierColor || '#dc2626')
      );
      cloak.position.set(0, 0.3, -0.26);
      cloak.rotation.x = 0.12;
      this.capeGroup.add(cloak);
    }

    this.shieldGroup.clear();
    const shield = equipment.shield ? ITEMS[equipment.shield] : null;
    if (shield) {
      const board = new THREE.Mesh(
        new THREE.BoxGeometry(0.12, 0.66, 0.52),
        flatMat(shield.tierColor || '#94a3b8', { metalness: 0.55, roughness: 0.35 })
      );
      this.shieldGroup.add(board);
    }

    this.handItemGroup.clear();
    const actType = activeActivity?.type || 'idle';

    if (actType === 'woodcutting') {
      const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.9, 6), flatMat(0x6b4423));
      handle.rotation.x = Math.PI / 2;
      handle.position.z = 0.28;
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.34, 0.26), flatMat(toolColors.axe, { metalness: 0.65 }));
      blade.position.set(0, 0.12, 0.62);
      this.handItemGroup.add(handle, blade);
    } else if (actType === 'mining') {
      const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.95, 6), flatMat(0x6b4423));
      handle.rotation.x = Math.PI / 2;
      handle.position.z = 0.3;
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.12, 0.12), flatMat(toolColors.pickaxe, { metalness: 0.65 }));
      head.position.set(0, 0, 0.68);
      this.handItemGroup.add(handle, head);
    } else if (actType === 'fishing') {
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.04, 1.85, 6), flatMat(0x8b5a2b));
      rod.rotation.x = Math.PI / 2.3;
      rod.position.set(0, 0.35, 0.75);
      const bobber = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 6), flatMat(0xef4444));
      bobber.position.set(0, -0.7, 1.48);
      this.handItemGroup.add(rod, bobber);
    } else if (actType === 'smithing' || actType === 'crafting') {
      const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.65, 6), flatMat(0x6b4423));
      handle.rotation.x = Math.PI / 2;
      handle.position.z = 0.22;
      const hammer = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.22, 0.36), flatMat(0x64748b, { metalness: 0.75 }));
      hammer.position.set(0, 0, 0.5);
      this.handItemGroup.add(handle, hammer);
    } else if (actType === 'herblore') {
      const flask = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, 0.38, 7), flatMat(0x34d399, { emissive: 0x10b981, emissiveIntensity: 0.6 }));
      flask.position.z = 0.22;
      this.handItemGroup.add(flask);
    } else if (actType === 'runecrafting' || actType === 'summoning' || (actType === 'combat' && combatStyle === 'magic')) {
      const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.4, 6), flatMat(0x5c3a1e));
      staff.rotation.x = Math.PI / 2;
      staff.position.z = 0.45;
      const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), flatMat(0xa855f7, { emissive: 0xa855f7, emissiveIntensity: 0.9 }));
      orb.position.z = 1.15;
      this.handItemGroup.add(staff, orb);
    } else if (actType === 'fletching' || (actType === 'combat' && combatStyle === 'ranged')) {
      const bow = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.04, 5, 10, Math.PI), flatMat(0x85582f));
      bow.rotation.y = Math.PI / 2;
      bow.position.z = 0.32;
      this.handItemGroup.add(bow);
    } else {
      const weapon = equipment.weapon ? ITEMS[equipment.weapon] : null;
      if (weapon) {
        const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.28, 6), flatMat(0x451a03));
        handle.rotation.x = Math.PI / 2;
        handle.position.z = 0.08;
        const blade = new THREE.Mesh(
          new THREE.BoxGeometry(0.11, 0.06, 0.92),
          flatMat(weapon.tierColor || '#cbd5e1', { metalness: 0.7, roughness: 0.25 })
        );
        blade.position.z = 0.68;
        this.handItemGroup.add(handle, blade);
      }
    }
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

    this.torsoGroup.rotation.x = -this.recoilImpulse * 0.25;
    this.torsoGroup.position.y = 0.72 + Math.sin(t * 2.5) * 0.025;

    if (this.mode === 'woodcutting' || this.mode === 'mining' || this.mode === 'smithing') {
      const swing = Math.sin(t * 8.0);
      this.rightArmPivot.rotation.x = -1.0 + swing * 0.95;
      this.rightArmPivot.rotation.z = -0.25;
      this.leftArmPivot.rotation.x = -0.35;
      this.torsoGroup.rotation.y = swing * 0.15;
    } else if (this.mode === 'combat') {
      const slash = Math.sin(this.swingImpulse * Math.PI);
      this.rightArmPivot.rotation.x = -0.55 - slash * 1.4;
      this.rightArmPivot.rotation.z = -slash * 0.35;
      this.leftArmPivot.rotation.x = -0.65;
      this.torsoGroup.rotation.y = slash * 0.35;
    } else if (this.mode === 'astrology' || this.mode === 'runecrafting' || this.mode === 'summoning') {
      this.rightArmPivot.rotation.x = -1.35 + Math.sin(t * 3.5) * 0.2;
      this.leftArmPivot.rotation.x = -1.1 + Math.cos(t * 3.5) * 0.2;
      this.torsoGroup.rotation.y = 0;
    } else if (this.mode === 'agility') {
      this.rightArmPivot.rotation.x = Math.sin(t * 11) * 0.8;
      this.leftArmPivot.rotation.x = -Math.sin(t * 11) * 0.8;
      this.leftLeg.rotation.x = -Math.sin(t * 11) * 0.7;
      this.rightLeg.rotation.x = Math.sin(t * 11) * 0.7;
    } else if (this.mode !== 'idle') {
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
    this.root.add(this.nameSprite);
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
    if (this.nameTex) this.nameTex.dispose();
    if (this.nameSprite?.material) this.nameSprite.material.dispose();
    if (this.root && this.scene) this.scene.remove(this.root);
  }
}
