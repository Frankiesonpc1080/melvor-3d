import * as THREE from 'three';

export class EffectsManager {
  constructor(scene) {
    this.scene = scene;
    this.particles = [];
    this.free = [];
    this.limit = 240;
    this.popups = [];
    this.boxGeo = new THREE.BoxGeometry(0.16, 0.16, 0.16);
  }

  spawnBurst(pos, colorHex, count = 10, speed = 3.6) {
    const available = Math.min(count, this.limit - this.particles.length);
    for (let i = 0; i < available; i++) {
      const particle = this.free.pop() || {
        mesh: new THREE.Mesh(this.boxGeo, new THREE.MeshBasicMaterial()),
        vel: new THREE.Vector3(), maxLife: 1,
      };
      const { mesh, vel } = particle;
      mesh.material.color.set(colorHex);
      mesh.scale.setScalar(1);
      particle.life = .75 + Math.random() * .35;
      mesh.position.set(
        pos.x + (Math.random() - 0.5) * 0.5,
        pos.y + 0.8 + Math.random() * 0.5,
        pos.z + (Math.random() - 0.5) * 0.5
      );
      const ang = Math.random() * Math.PI * 2;
      const spd = (0.4 + Math.random() * 0.6) * speed;
      vel.set(Math.cos(ang) * spd, 1.8 + Math.random() * 2.5, Math.sin(ang) * spd);
      this.scene.add(mesh);
      this.particles.push(particle);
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

  update(dt) {
    // Particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.scene.remove(p.mesh);
        this.free.push(p);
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
  }
}
