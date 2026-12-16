import * as T from 'three';

export class SpeechBubble {
  constructor(scene) {
    this.canvas = document.createElement('canvas');
    this.ctx = this.canvas.getContext('2d');
    this.map = new T.CanvasTexture(this.canvas);
    this.map.colorSpace = T.SRGBColorSpace;
    this.map.minFilter = T.LinearFilter;
    this.map.generateMipmaps = false;
    this.sprite = new T.Sprite(
      new T.SpriteMaterial({
        map: this.map,
        depthTest: false,
        depthWrite: false,
        transparent: true,
        fog: false,
        toneMapped: false,
      }),
    );
    this.sprite.name = 'Villager speech';
    this.sprite.raycast = () => {};
    this.sprite.renderOrder = 2000;
    this.sprite.frustumCulled = false;
    this.anchor = new T.Vector3();
    scene.add(this.sprite);
    this.hide();
  }

  show(root, name, text, duration = 4.5) {
    if (!root || !text) return this.hide();
    const ctx = this.ctx;
    const font = '600 14px "Trebuchet MS", sans-serif';
    const max = Math.max(128, Math.min(240, window.innerWidth - 60));
    ctx.font = font;
    const lines = [];
    let line = '';
    for (const word of String(text).trim().split(/\s+/)) {
      const next = line ? line + ' ' + word : word;
      if (ctx.measureText(next).width <= max) {
        line = next;
        continue;
      }
      if (line) lines.push(line);
      line = '';
      for (const c of word) {
        if (ctx.measureText(line + c).width > max) {
          lines.push(line);
          line = '';
        }
        line += c;
      }
    }
    lines.push(line);
    const widths = lines.map((s) => ctx.measureText(s).width);
    ctx.font = 'bold 15px Georgia, serif';
    const w = (this.width =
      Math.ceil(Math.min(max, Math.max(86, ctx.measureText(name).width, ...widths))) + 36);
    const h = (this.height = 54 + lines.length * 18);
    if (this.canvas.width !== w * 2 || this.canvas.height !== h * 2) this.map.dispose();
    this.canvas.width = w * 2;
    this.canvas.height = h * 2;
    ctx.scale(2, 2);
    ctx.fillStyle = '#543627';
    ctx.beginPath();
    ctx.roundRect(1, 3, w - 2, h - 15, 14);
    ctx.fill();
    ctx.fillStyle = '#fff4d7';
    ctx.strokeStyle = '#ad7640';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(2, 1, w - 4, h - 16, 13);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(w / 2 - 10, h - 16);
    ctx.lineTo(w / 2, h - 3);
    ctx.lineTo(w / 2 + 10, h - 16);
    ctx.fill();
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.font = 'bold 15px Georgia, serif';
    ctx.fillStyle = '#21594a';
    ctx.fillText(name, w / 2, 22, w - 30);
    ctx.font = font;
    ctx.fillStyle = '#422a20';
    lines.forEach((s, i) => ctx.fillText(s, w / 2, 42 + i * 18));
    this.map.needsUpdate = true;
    this.root = root;
    this.duration = this.remaining = Math.max(0.25, duration);
  }

  reserve(occupied) {
    if (this.sprite.visible && this.rect) occupied.push(this.rect);
  }

  update(dt, camera, bounds, occupied = []) {
    if (!this.root) return;
    this.remaining -= dt;
    if (this.remaining <= 0) return this.hide();
    camera.updateWorldMatrix(true, false);
    this.root.updateWorldMatrix(true, false);
    const pt = this.anchor.set(0, this.heightOffset || 2.6, 0).applyMatrix4(this.root.matrixWorld);
    const distance = -pt.applyMatrix4(camera.matrixWorldInverse).z;
    pt.applyMatrix4(camera.projectionMatrix);
    this.sprite.visible =
      this.root.visible &&
      distance > camera.near &&
      distance < camera.far &&
      Math.abs(pt.x) < 1 &&
      Math.abs(pt.y) < 1;
    if (!this.sprite.visible) return;
    // Project and unproject through the actual shifted camera frustum.
    const w = window.innerWidth,
      h = window.innerHeight;
    const left = bounds?.left ?? 0,
      right = bounds?.right ?? w;
    const anchorX = ((pt.x + 1) * w) / 2;
    if ((1-pt.y)*h/2 > (bounds?.bottom ?? h) || anchorX < left || anchorX > right || right - left < 40 || h < 108) {
      this.sprite.visible = false;
      return;
    }
    const scale = Math.min(1, (right - left - 16) / this.width, (h - 96) / this.height);
    const sx = (this.width * scale) / w,
      sy = (this.height * scale) / h;
    pt.x = T.MathUtils.clamp(pt.x, -1 + sx + (left * 2 + 14) / w, -1 - sx + (right * 2 - 14) / w);
    pt.y = T.MathUtils.clamp(pt.y + sy, -1 + sy + 14 / h, 1 - sy - 152 / h);
    let x = ((1 + pt.x) * w) / 2,
      halfWidth = (sx * w) / 2,
      halfHeight = (sy * h) / 2;
    let y = ((1 - pt.y) * h) / 2;
    for (const box of [...occupied].sort((a, b) => b.y - a.y)) {
      if (
        Math.abs(x - box.x) < halfWidth + box.halfWidth + 4 &&
        Math.abs(y - box.y) < halfHeight + box.halfHeight + 4
      ) {
        const above = box.y - box.halfHeight - halfHeight - 5;
        const side = box.halfWidth + halfWidth + 6;
        if (above - halfHeight >= 75) y = above;
        else if (box.x - side - halfWidth > left) x = box.x - side;
        else if (box.x + side + halfWidth < right) x = box.x + side;
        else y = box.y + box.halfHeight + halfHeight + 5;
      }
    }
    pt.x = (2 * x) / w - 1;
    if (y - halfHeight < 70 || y + halfHeight > (bounds?.bottom ?? h) - 5) {
      this.sprite.visible = false;
      return;
    }
    pt.y = 1 - (2 * y) / h;
    this.rect = { x, y, halfWidth, halfHeight };
    this.reserve(occupied);
    this.sprite.position.copy(pt).unproject(camera);
    const projection = camera.projectionMatrix.elements;
    this.sprite.scale.set((2 * sx * distance) / projection[0], (2 * sy * distance) / projection[5], 1);
    this.sprite.material.opacity = Math.min(
      1,
      (this.duration - this.remaining) / 0.14,
      this.remaining / 0.34,
    );
  }

  hide() {
    this.root = null;
    this.sprite.visible = false;
  }

  dispose() {
    this.hide();
    this.sprite.removeFromParent();
    this.sprite.material.dispose();
    this.map.dispose();
  }
}
