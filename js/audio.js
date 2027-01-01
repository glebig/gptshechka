/**
 * Звуковой движок: все SFX синтезируются WebAudio на лету — ноль килобайт ассетов.
 * AudioContext создаётся лениво после первого жеста пользователя (политика браузеров).
 */
class AudioEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.paused = false; // пауза от SDK (реклама / сворачивание вкладки) — требование 1.3 «звук вне игры»
  }

  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      try {
        this.ctx = new AC();
        this.master = this.ctx.createGain();
        this.master.gain.value = this.muted ? 0 : 0.24;
        this.master.connect(this.ctx.destination);
      } catch (e) {
        this.ctx = null;
        return;
      }
    }
    // На iOS resume() должен вызываться синхронно из жеста; звук всё равно заглушён флагом paused.
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
  }

  setMuted(muted) {
    this.muted = !!muted;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(this.muted ? 0 : 0.24, this.ctx.currentTime, 0.02);
    }
  }

  setPaused(paused) {
    this.paused = !!paused;
    if (!this.ctx) return;
    try {
      if (this.paused) this.ctx.suspend()?.catch?.(() => {});
      else this.ctx.resume()?.catch?.(() => {});
    } catch { /* ignore */ }
  }

  /** Один тон с огибающей. */
  tone({ freq = 440, endFreq = null, dur = 0.15, type = 'sine', gain = 0.5, delay = 0, attack = 0.008 }) {
    if (!this.ctx || !this.master) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (endFreq) osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), t0 + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.03);
  }

  play(name, opts = {}) {
    if (this.muted || this.paused) return;
    this.unlock();
    if (!this.ctx) return;
    const tier = opts.tier || 0;
    const p = Math.pow(1.075, Math.max(0, tier - 1)); // чем выше тир — тем выше и «богаче» звук
    switch (name) {
      case 'click':
        this.tone({ freq: 620, endFreq: 520, dur: 0.06, type: 'triangle', gain: 0.35 });
        break;
      case 'spawn':
        this.tone({ freq: 360, endFreq: 640, dur: 0.11, type: 'sine', gain: 0.55 });
        this.tone({ freq: 720, endFreq: 980, dur: 0.07, type: 'triangle', gain: 0.18, delay: 0.03 });
        break;
      case 'merge':
        this.tone({ freq: 440 * p, endFreq: 660 * p, dur: 0.16, type: 'triangle', gain: 0.6 });
        this.tone({ freq: 660 * p, endFreq: 880 * p, dur: 0.2, type: 'sine', gain: 0.36, delay: 0.06 });
        if (tier >= 8) this.tone({ freq: 1320 * p, dur: 0.28, type: 'sine', gain: 0.2, delay: 0.11 });
        if (tier >= 11) this.tone({ freq: 1760 * p, dur: 0.35, type: 'sine', gain: 0.16, delay: 0.16 });
        break;
      case 'swap':
        this.tone({ freq: 300, endFreq: 260, dur: 0.06, type: 'triangle', gain: 0.25 });
        break;
      case 'drop':
        this.tone({ freq: 240, endFreq: 200, dur: 0.07, type: 'sine', gain: 0.3 });
        break;
      case 'sell':
        this.tone({ freq: 880, dur: 0.08, type: 'triangle', gain: 0.45 });
        this.tone({ freq: 1320, dur: 0.14, type: 'triangle', gain: 0.4, delay: 0.06 });
        break;
      case 'buy':
        this.tone({ freq: 520, dur: 0.07, type: 'square', gain: 0.22 });
        this.tone({ freq: 780, dur: 0.12, type: 'square', gain: 0.22, delay: 0.06 });
        break;
      case 'order':
        [523.25, 659.25, 783.99, 1046.5].forEach((f, i) =>
          this.tone({ freq: f, dur: 0.2, type: 'triangle', gain: 0.5, delay: i * 0.075 }));
        break;
      case 'levelup':
        [392, 523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) =>
          this.tone({ freq: f, dur: 0.3, type: 'triangle', gain: 0.5, delay: i * 0.085 }));
        [523.25, 659.25, 783.99].forEach((f) =>
          this.tone({ freq: f, dur: 0.65, type: 'sine', gain: 0.26, delay: 0.58 }));
        break;
      case 'adReward':
        [659.25, 880, 1108.7, 1318.5].forEach((f, i) =>
          this.tone({ freq: f, dur: 0.22, type: 'sine', gain: 0.45, delay: i * 0.07 }));
        break;
      case 'singularity':
        this.tone({ freq: 110, endFreq: 55, dur: 0.9, type: 'sine', gain: 0.85 });
        [523.25, 659.25, 783.99, 1046.5, 1318.5, 1568, 2093].forEach((f, i) =>
          this.tone({ freq: f, dur: 0.38, type: 'triangle', gain: 0.4, delay: 0.12 + i * 0.085 }));
        [1046.5, 1318.5, 1568].forEach((f) =>
          this.tone({ freq: f, dur: 1.25, type: 'sine', gain: 0.2, delay: 0.86 }));
        break;
      case 'error':
        this.tone({ freq: 170, endFreq: 120, dur: 0.16, type: 'sawtooth', gain: 0.22 });
        break;
      case 'pop':
        this.tone({ freq: 520, endFreq: 760, dur: 0.08, type: 'sine', gain: 0.4 });
        break;
      case 'lucky':
        [659.25, 880, 1174.7, 1568].forEach((f, i) =>
          this.tone({ freq: f, dur: 0.2, type: 'triangle', gain: 0.5, delay: i * 0.06 }));
        this.tone({ freq: 1318.5, dur: 0.4, type: 'sine', gain: 0.24, delay: 0.24 });
        break;
      case 'bonus':
        [880, 1108.7, 1318.5].forEach((f, i) =>
          this.tone({ freq: f, dur: 0.16, type: 'sine', gain: 0.44, delay: i * 0.055 }));
        break;
      case 'jingle':
        [783.99, 1046.5, 1318.5].forEach((f, i) =>
          this.tone({ freq: f, dur: 0.18, type: 'triangle', gain: 0.42, delay: i * 0.055 }));
        break;
      case 'language':
        this.tone({ freq: 520, endFreq: 700, dur: 0.09, type: 'triangle', gain: 0.4 });
        break;
      default:
        this.tone({ freq: 440, dur: 0.08, type: 'sine', gain: 0.3 });
    }
  }
}

export const audio = new AudioEngine();
