import { villageVoices, localSpeech } from './VillageVoices.js';
import { SPELLS } from '../data/gameData.js';
import { music } from './Music.js';
import { ambience } from './Ambience.js';
import { effects } from './Effects.js';

const defaults = { music: 48, ambience: 75, effects: 56, voices: 80 };
const key = 'melvor3d.audio.v1';

export class SoundEngine {
  constructor() {
    this.levels = { ...defaults };
    this.muted = false;
    this.readAloud = false;
    this.zone = 'overview';
    this.nextStep = 0;
    try {
      const saved = JSON.parse(localStorage.getItem(key));
      this.muted = saved?.muted === true;
      this.readAloud = saved?.readAloud === true;
      for (const name of Object.keys(defaults)) {
        const value = saved?.[name];
        if (Number.isFinite(value)) this.levels[name] = Math.min(100, Math.max(0, value));
      }
    } catch {
      /* Browser storage may be disabled. */
    }
    window.speechSynthesis?.getVoices();
    const unlock = () => {
      if (!this.muted && this.ctx?.state !== 'running') this.start();
    };
    for (const event of ['pointerdown', 'keydown', 'click']) document.addEventListener(event, unlock, true);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        this.stopSpeech();
        this.ctx?.suspend().catch(() => {});
      } else if (this.ctx && !this.muted) unlock();
    });
    document.addEventListener(
      'click',
      (e) => {
        if (e.target.closest('button:not(#btn-sound):not(:disabled)')) this.play('click');
      },
      true,
    );
  }

  start() {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio || document.hidden) return;
    if (!this.ctx) {
      try {
        this.ctx = new Audio();
      } catch {
        return;
      }
      const ctx = this.ctx;
      const master = (this.master = ctx.createGain());
      const limiter = ctx.createDynamicsCompressor();
      limiter.threshold.value = -10;
      limiter.ratio.value = 8;
      limiter.attack.value = 0.004;
      limiter.release.value = 0.24;
      master.gain.value = 0;
      master.connect(limiter).connect(ctx.destination);
      this.buses = {};
      for (const [name, level] of Object.entries(this.levels)) {
        const bus = (this.buses[name] = ctx.createGain());
        bus.gain.value = level / 100;
        bus.connect(master);
      }
      this.chatter = villageVoices(ctx, this.buses.voices);
      this.score = music(ctx, this.buses.music);
      this.background = ambience(ctx, this.buses.ambience);
      this.cue = effects(ctx, this.buses.effects);
      // Schedule against audio time even when rendering an expensive frame.
      const pump = () => {
        if (ctx.state !== 'running' || document.hidden || this.muted) return;
        this.score(this.env, this.inCombat ? 'combat' : 'peaceful', this.titleScene);
        this.background(this.env, this.zone);
      };
      ctx.onstatechange = pump;
      setInterval(pump, 90);
      pump();
    }
    if (this.ctx.state !== 'running') this.ctx.resume().catch(() => {});
    this.master.gain.setTargetAtTime(1, this.ctx.currentTime, 0.035);
  }

  save() {
    try {
      localStorage.setItem(
        key,
        JSON.stringify({ ...this.levels, muted: this.muted, readAloud: this.readAloud }),
      );
    } catch {}
  }

  setLevel(name, value) {
    if (!Object.hasOwn(defaults, name) || !Number.isFinite(value)) return;
    if (name === 'voices') this.stopSpeech();
    this.levels[name] = Math.max(0, Math.min(100, value));
    this.buses?.[name].gain.setTargetAtTime(this.levels[name] / 100, this.ctx.currentTime, 0.025);
    this.save();
  }

  toggleMute() {
    this.stopSpeech();
    this.muted = !this.muted;
    if (!this.muted) this.start();
    else if (this.ctx) {
      this.master.gain.setTargetAtTime(0, this.ctx.currentTime, 0.012);
      setTimeout(() => {
        if (this.muted) this.ctx.suspend().catch(() => {});
      }, 120);
    }
    this.save();
    return this.muted;
  }

  play(event, detail) {
    if (!this.muted && !document.hidden && this.ctx?.state === 'running' && this.levels.effects)
      this.cue(event, detail);
  }

  stopSpeech() {
    if (this.utterance) {
      const line = this.utterance;
      this.utterance = null;
      line.onerror = line.onend = null;
      window.speechSynthesis.cancel();
    }
  }

  speak(skill, text, pan) {
    if (this.muted || document.hidden || this.ctx?.state !== 'running' || !this.levels.voices) return;
    this.stopSpeech();
    const line = this.readAloud && localSpeech(skill, text, this.levels.voices);
    if (!line) return this.chatter(skill, text, pan);
    this.utterance = line;
    line.onend = () => {
      this.utterance = null;
    };
    line.onerror = () => {
      this.utterance = null;
      if (!this.muted && !document.hidden) this.chatter(skill, text, pan);
    };
    window.speechSynthesis.speak(line);
  }

  combatCue(event, scene, payload) {
    const monster = scene.enemy.monster;
    const combatType = payload.attacker === 'player' ? scene.combatStats?.combatType : monster?.attackStyle;
    const spell =
      combatType === 'magic' && payload.attacker === 'player'
        ? SPELLS.find((s) => s.id === scene.activitySpell)
        : null;
    this.play(event, { weapon: scene.hero.weapon, monster, combatType, spell, ...payload });
  }

  update(scene, zone) {
    this.env = scene.environment;
    this.titleScene = scene.login ? (scene.activity?.type || 'tree') : null;
    this.zone = this.titleScene || zone;
    const { combat, combatStats, hero, enemy } = scene;
    this.inCombat = !!combat;
    if (!this.ctx || this.muted || document.hidden) return;
    if (zone === 'fishing' && scene.world.fishLanded) this.play('splash');
    const now = this.ctx.currentTime;
    if (hero.isMoving && now >= this.nextStep) {
      this.play('step');
      this.nextStep = now + 0.225;
    }
    const fighting = combat && !combat.respawning && enemy.monster;
    if (this.target !== fighting || this.encounter !== combat) {
      this.target = fighting;
      this.encounter = combat;
      this.playerWindup = this.enemyWindup = false;
      this.nextIdle = now + 0.28;
    }
    if (
      fighting &&
      now >= this.nextIdle &&
      combatStats.attackSpeed - combat.playerTimer > 0.7 &&
      enemy.monster.attackSpeed - combat.enemyTimer > 0.7
    ) {
      this.play('monsterIdle', { monster: enemy.monster });
      this.nextIdle = now + 5 + Math.random() * 4;
    }
    const player = fighting && combatStats.attackSpeed - combat.playerTimer < 0.19;
    const foe = fighting && enemy.monster.attackSpeed - combat.enemyTimer < 0.23;
    if (player && !this.playerWindup) this.combatCue('swing', scene, { attacker: 'player' });
    if (foe && !this.enemyWindup) this.combatCue('swing', scene, { attacker: 'enemy' });
    this.playerWindup = player;
    this.enemyWindup = foe;
  }
}
