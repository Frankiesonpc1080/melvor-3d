// Lightweight procedural Web Audio API sound effects (zero external assets)

export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  ensureCtx() {
    if (this.muted) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  playTone(freq, endFreq, dur, type = 'sine', gainVal = 0.08) {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + dur);
    }
    gain.gain.setValueAtTime(gainVal, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + dur);
  }

  playChop() {
    this.playTone(150, 75, 0.09, 'triangle', 0.09);
  }

  playMine() {
    this.playTone(720, 420, 0.08, 'square', 0.04);
  }

  playFish() {
    this.playTone(320, 580, 0.14, 'sine', 0.06);
  }

  playCook() {
    this.playTone(260, 340, 0.11, 'triangle', 0.05);
  }

  playSmith() {
    this.playTone(880, 560, 0.14, 'triangle', 0.07);
  }

  playHit(style = 'melee', landed = true) {
    if (!landed) {
      this.playTone(880, 635, .14, 'sine', .045);
      this.playTone(1318, 1245, .18, 'sine', .023);
      return;
    }
    this.playTone(168, 59, .13, 'triangle', .08);
    if (style === 'magic') {
      this.playTone(523, 1046, .27, 'sine', .052);
      this.playTone(784, 1568, .22, 'sine', .035);
    } else if (style === 'ranged') {
      this.playTone(650, 170, .09, 'triangle', .06);
    } else {
      this.playTone(211, 85, .09, 'sawtooth', .034);
    }
  }

  playCoin() {
    this.playTone(987, 1318, 0.12, 'sine', 0.06);
  }

  playLevelUp() {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      setTimeout(() => this.playTone(n, n, 0.22, 'triangle', 0.08), idx * 95);
    });
  }
}
