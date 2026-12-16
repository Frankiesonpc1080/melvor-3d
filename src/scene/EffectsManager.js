import * as THREE from 'three';

export class EffectsManager {
  constructor(scene) {
    this.scene = scene;
    this.particles = [];
    this.popups = [];
    this.pillars = [];
    this.boxGeo = new THREE.BoxGeometry(0.16, 0.16, 0.16);
  }

  spawnBurst(pos, colorHex, count = 10, speed = 3.6) {
    const mat = new THREE.MeshBasicMaterial({ color: colorHex });
    mat.userData.remaining = count;
    for (let i = 0; i < count; i++) {
      const mesh = new THREE.Mesh(this.boxGeo, mat);
      mesh.position.set(
        pos.x + (Math.random() - 0.5) * 0.5,
        pos.y + 0.8 + Math.random() * 0.5,
        pos.z + (Math.random() - 0.5) * 0.5
      );
      const ang = Math.random() * Math.PI * 2;
      const spd = (0.4 + Math.random() * 0.6) * speed;
      const vel = new THREE.Vector3(Math.cos(ang) * spd, 1.8 + Math.random() * 2.5, Math.sin(ang) * spd);
      this.scene.add(mesh);
      this.particles.push({ mesh, vel, life: 0.75 + Math.random() * 0.35, maxLife: 1.0 });
    }
  }

  spawnText(pos, text, color = '#ffffff', scale = 1.0, height = 2.35) {
    const canvas = document.createElement('canvas');
    canvas.width = 320;
    canvas.height = 80;
    const ctx = canvas.getContext('2d');
    ctx.font = 'bold 34px Segoe UI, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 6;
    ctx.strokeStyle = 'rgba(10, 14, 22, 0.92)';
    ctx.strokeText(text, 160, 40);
    ctx.fillStyle = color;
    ctx.fillText(text, 160, 40);

    const tex = new THREE.CanvasTexture(canvas);
    const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
    const sprite = new THREE.Sprite(mat);
    sprite.position.set(
      pos.x + (Math.random() - 0.5) * 0.5,
      pos.y + height,
      pos.z + (Math.random() - 0.5) * 0.5
    );
    sprite.scale.set(3.2 * scale, 0.8 * scale, 1);
    sprite.renderOrder = 10;
    this.scene.add(sprite);
    this.popups.push({ sprite, tex, mat, life: 1.25, maxLife: 1.25 });
  }

  spawnLevelUp(pos) {
    const geo = new THREE.CylinderGeometry(0.95, 1.15, 9, 14, 1, true);
    const mat = new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const pillar = new THREE.Mesh(geo, mat);
    pillar.position.set(pos.x, 4.5, pos.z);
    this.scene.add(pillar);
    this.pillars.push({ mesh: pillar, mat, geo, life: 1.8, maxLife: 1.8 });
    this.spawnBurst(pos, 0xfbbf24, 18, 5.2);
    this.spawnText(new THREE.Vector3(pos.x, pos.y + 1.0, pos.z), 'LEVEL UP!', '#fde047', 1.35);
  }

  update(dt) {
    // Particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.scene.remove(p.mesh);
        if (--p.mesh.material.userData.remaining === 0) p.mesh.material.dispose();
        this.particles.splice(i, 1);
        continue;
      }
      p.vel.y -= 9.5 * dt;
      p.mesh.position.addScaledVector(p.vel, dt);
      p.mesh.rotation.x += dt * 6;
      p.mesh.rotation.y += dt * 5;
      const s = Math.max(0.05, p.life / p.maxLife);
      p.mesh.scale.setScalar(s);
    }

    // Popups
    for (let i = this.popups.length - 1; i >= 0; i--) {
      const pop = this.popups[i];
      pop.life -= dt;
      if (pop.life <= 0) {
        this.scene.remove(pop.sprite);
        pop.tex.dispose();
        pop.mat.dispose();
        this.popups.splice(i, 1);
        continue;
      }
      pop.sprite.position.y += dt * 1.45;
      pop.mat.opacity = Math.min(1, (pop.life / pop.maxLife) * 1.5);
    }

    // Level-up pillars
    for (let i = this.pillars.length - 1; i >= 0; i--) {
      const pl = this.pillars[i];
      pl.life -= dt;
      if (pl.life <= 0) {
        this.scene.remove(pl.mesh);
        pl.geo.dispose();
        pl.mat.dispose();
        this.pillars.splice(i, 1);
        continue;
      }
      const ratio = pl.life / pl.maxLife;
      pl.mat.opacity = ratio * 0.55;
      pl.mesh.rotation.y += dt * 2.5;
      pl.mesh.scale.set(1 + (1 - ratio) * 0.6, 1, 1 + (1 - ratio) * 0.6);
    }
  }
}
