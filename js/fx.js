/**
 * Визуальные эффекты на одном полноэкранном canvas: частицы, конфетти, всплывающие подписи.
 * Canvas перекрывает весь экран (pointer-events: none), масштабируется по devicePixelRatio.
 */
class FxLayer {
  constructor() {
    /** @type {HTMLCanvasElement|null} */ this.canvas = null;
    /** @type {CanvasRenderingContext2D|null} */ this.ctx = null;
    this.parts = [];
    this.texts = [];
    this.raf = 0;
    this.last = 0;
    this.dpr = 1;
    this.w = 0;
    this.h = 0;
    this.running = false;
    this.paused = false;
    this.reduced = false;
  }

  attach(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    try {
      const mql = window.matchMedia('(prefers-reduced-motion: reduce)');
      this.reduced = !!mql.matches;
      mql.addEventListener?.('change', (e) => this._setReduced(e.matches));
    } catch { this.reduced = false; }
    this.resize();
    window.addEventListener('resize', () => this.resize());
  }

  _setReduced(reduced) {
    this.reduced = !!reduced;
    if (!this.reduced) return;
    this.parts.length = 0;
    this.texts.length = 0;
    this.running = false;
    if (this.raf) cancelAnimationFrame(this.raf);
    this.raf = 0;
    this._draw();
  }

  resize() {
    if (!this.canvas) return;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.w = window.innerWidth;
    this.h = window.innerHeight;
    this.canvas.width = Math.round(this.w * this.dpr);
    this.canvas.height = Math.round(this.h * this.dpr);
    this.canvas.style.width = this.w + 'px';
    this.canvas.style.height = this.h + 'px';
    if (this.ctx) this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  setPaused(paused) {
    this.paused = !!paused;
    if (!this.paused) {
      this.last = performance.now();
      if (!this.running) this._loop(this.last);
    }
  }

  _schedule() {
    if (this.reduced || this.running || this.paused) return;
    if (this.parts.length === 0 && this.texts.length === 0) return;
    this.running = true;
    this.last = performance.now();
    this.raf = requestAnimationFrame((t) => this._loop(t));
  }

  _loop(t) {
    this.running = true;
    const dt = Math.min(0.05, Math.max(0, (t - this.last) / 1000));
    this.last = t;
    if (!this.paused) this._step(dt);
    this._draw();
    if (!this.paused && (this.parts.length > 0 || this.texts.length > 0)) {
      this.raf = requestAnimationFrame((tt) => this._loop(tt));
    } else {
      this.running = false;
      if (this.paused && (this.parts.length > 0 || this.texts.length > 0)) {
        // поставлено на паузу — продолжим после setPaused(false)
      }
    }
  }

  _step(dt) {
    const parts = this.parts;
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      p.life -= dt;
      if (p.life <= 0) { parts.splice(i, 1); continue; }
      p.vy += (p.gravity ?? 520) * dt;
      p.vx *= 1 - (p.drag ?? 1.2) * dt;
      p.vy *= 1 - (p.drag ?? 1.2) * dt * 0.35;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot = (p.rot || 0) + (p.vr || 0) * dt;
    }
    const texts = this.texts;
    for (let i = texts.length - 1; i >= 0; i--) {
      const tx = texts[i];
      tx.life -= dt;
      if (tx.life <= 0) { texts.splice(i, 1); continue; }
      tx.y += tx.vy * dt;
      tx.vy *= 1 - 1.6 * dt;
    }
  }

  _draw() {
    const c = this.ctx;
    if (!c) return;
    c.clearRect(0, 0, this.w, this.h);
    for (const p of this.parts) {
      const alpha = Math.min(1, p.life / (p.fade ?? 0.35));
      c.globalAlpha = alpha;
      c.fillStyle = p.color;
      if (p.shape === 'rect') {
        c.save();
        c.translate(p.x, p.y);
        c.rotate(p.rot || 0);
        c.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * (p.aspect || 0.55));
        c.restore();
      } else if (p.shape === 'ring') {
        c.strokeStyle = p.color;
        c.lineWidth = p.size * 0.28;
        c.beginPath();
        c.arc(p.x, p.y, p.size * (1.6 - p.life / (p.maxLife || p.life)), 0, Math.PI * 2);
        c.stroke();
      } else {
        c.beginPath();
        c.arc(p.x, p.y, p.size * (p.shrink ? Math.min(1, p.life / 0.3) : 1), 0, Math.PI * 2);
        c.fill();
      }
    }
    c.globalAlpha = 1;
    for (const tx of this.texts) {
      const k = Math.min(1, tx.life / 0.35);
      c.globalAlpha = k;
      c.font = `800 ${tx.size || 20}px "Segoe UI", system-ui, -apple-system, sans-serif`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.lineWidth = 4;
      c.strokeStyle = 'rgba(5, 10, 25, 0.55)';
      c.strokeText(tx.text, tx.x, tx.y);
      c.fillStyle = tx.color || '#ffffff';
      c.fillText(tx.text, tx.x, tx.y);
    }
    c.globalAlpha = 1;
  }

  /** Взрыв частиц из точки (координаты окна). */
  burst(x, y, opts = {}) {
    if (this.reduced) return;
    const count = opts.count ?? 12;
    const colors = opts.colors || ['#ffb347', '#d4af37', '#f0e6d2', '#8fae86'];
    const speed = opts.speed ?? 170;
    const life = opts.life ?? 0.55;
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = speed * (0.35 + Math.random() * 0.85);
      this.parts.push({
        x, y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v - (opts.up ?? 70),
        gravity: opts.gravity ?? 420,
        drag: opts.drag ?? 1.4,
        life: life * (0.65 + Math.random() * 0.6),
        maxLife: life,
        size: (opts.size ?? 5) * (0.55 + Math.random() * 0.9),
        color: colors[Math.floor(Math.random() * colors.length)],
        shape: opts.shape || 'circle',
        rot: Math.random() * Math.PI,
        vr: (Math.random() - 0.5) * 12,
        shrink: opts.shrink ?? true,
      });
      if (this.parts.length > 420) this.parts.shift();
    }
    this._schedule();
  }

  /** Кольцо-вспышка (например, при слиянии). */
  ring(x, y, color = '#ffb347', size = 34) {
    if (this.reduced) return;
    this.parts.push({
      x, y, vx: 0, vy: 0, gravity: 0, drag: 0, life: 0.4, maxLife: 0.4,
      size, color, shape: 'ring',
    });
    this._schedule();
  }

  /** Конфетти на весь экран (повышение уровня мозга, крупные события). */
  confetti(count = 70) {
    if (this.reduced) return;
    const colors = ['#ffb347', '#d4af37', '#8fae86', '#f0e6d2', '#c98f5a', '#d97363'];
    for (let i = 0; i < count; i++) {
      this.parts.push({
        x: Math.random() * this.w,
        y: -20 - Math.random() * this.h * 0.25,
        vx: (Math.random() - 0.5) * 140,
        vy: 80 + Math.random() * 160,
        gravity: 170,
        drag: 0.3,
        life: 2.2 + Math.random() * 0.9,
        maxLife: 3,
        fade: 0.7,
        size: 7 + Math.random() * 7,
        aspect: 0.5,
        color: colors[Math.floor(Math.random() * colors.length)],
        shape: 'rect',
        rot: Math.random() * Math.PI,
        vr: (Math.random() - 0.5) * 9,
      });
    }
    if (this.parts.length > 420) this.parts.splice(0, this.parts.length - 420);
    this._schedule();
  }

  /** Всплывающая надпись (координаты окна). */
  floatText(x, y, text, opts = {}) {
    if (this.reduced) return;
    this.texts.push({
      x, y, text,
      vy: opts.vy ?? -52,
      life: opts.life ?? 0.95,
      size: opts.size ?? 20,
      color: opts.color || '#ffffff',
    });
    if (this.texts.length > 24) this.texts.shift();
    this._schedule();
  }

  /** Координаты элемента относительно окна. */
  static centerOf(el) {
    if (!el) return { x: window.innerWidth / 2, y: window.innerHeight / 2 };
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  }

  pause() { this.setPaused(true); }
  resume() { this.setPaused(false); }
}

export const fx = new FxLayer();
