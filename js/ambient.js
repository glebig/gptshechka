/**
 * Фон «Candy Tech Arcade»: медленно дрейфующие пузырьки и облака.
 * Canvas лежит за интерфейсом, не перехватывает события, встаёт на паузу
 * вместе с игрой и рисует статичный кадр при prefers-reduced-motion.
 * Видимая плотность — CSS opacity 8% (≤8%).
 */
const BUBBLES = ['#ffffff', '#e8fbff', '#fff7d6', '#ffe6ef'];

class AmbientSketches {
  constructor() {
    /** @type {HTMLCanvasElement|null} */ this.canvas = null;
    /** @type {CanvasRenderingContext2D|null} */ this.ctx = null;
    this.w = 0;
    this.h = 0;
    this.dpr = 1;
    this.items = [];
    this.raf = 0;
    this.running = false;
    this.paused = false;
    this.reduced = false;
    this.last = 0;
    this._resizeTimer = 0;
    this._frame = this._frame.bind(this);
  }

  attach(canvas) {
    if (!canvas) return;
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: true });
    if (!this.ctx) return;
    try {
      const mql = window.matchMedia('(prefers-reduced-motion: reduce)');
      this.reduced = !!mql.matches;
      mql.addEventListener?.('change', (e) => this._setReduced(e.matches));
    } catch { this.reduced = false; }
    this.resize();
    window.addEventListener('resize', () => {
      clearTimeout(this._resizeTimer);
      this._resizeTimer = setTimeout(() => this.resize(), 120);
    });
  }

  resize() {
    if (!this.canvas || !this.ctx) return;
    this.dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    this.w = window.innerWidth;
    this.h = window.innerHeight;
    this.canvas.width = Math.max(1, Math.round(this.w * this.dpr));
    this.canvas.height = Math.max(1, Math.round(this.h * this.dpr));
    this.canvas.style.width = this.w + 'px';
    this.canvas.style.height = this.h + 'px';
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this._seed();
    if (this.reduced || this.paused) this._draw();
    else this.start();
  }

  _seed() {
    const area = Math.max(1, this.w * this.h);
    const count = Math.max(10, Math.min(24, Math.round(area / 68000)));
    const items = [];
    for (let i = 0; i < count; i++) {
      const cloud = i % 4 === 0;
      const r = cloud ? 34 + Math.random() * 42 : 6 + Math.random() * 15;
      const speed = cloud ? 3 + Math.random() * 4 : 5 + Math.random() * 9;
      const angle = cloud ? (Math.random() - 0.5) * 0.35 : (Math.random() - 0.5) * 0.9;
      items.push({
        kind: cloud ? 'cloud' : 'bubble',
        x: Math.random() * this.w,
        y: Math.random() * this.h,
        vx: Math.cos(angle) * speed + (cloud ? 2 : 0),
        vy: cloud ? Math.sin(angle) * speed : -speed,
        r,
        color: BUBBLES[i % BUBBLES.length],
        wobble: Math.random() * Math.PI * 2,
        alpha: cloud ? 0.75 : 0.55 + Math.random() * 0.35,
      });
    }
    this.items = items;
  }

  _setReduced(reduced) {
    this.reduced = !!reduced;
    if (!this.ctx) return;
    if (this.reduced) {
      this.stop();
      this._draw();
    } else if (!this.paused) {
      this.start();
    }
  }

  setPaused(paused) {
    this.paused = !!paused;
    if (!this.ctx) return;
    if (this.paused) this.stop();
    else if (!this.reduced) {
      this.last = performance.now();
      this.start();
    }
  }

  start() {
    if (this.running || this.reduced || this.paused || !this.ctx) return;
    this.running = true;
    this.last = performance.now();
    this.raf = requestAnimationFrame(this._frame);
  }

  stop() {
    this.running = false;
    if (this.raf) cancelAnimationFrame(this.raf);
    this.raf = 0;
  }

  _frame(t) {
    if (!this.running) return;
    const elapsed = t - this.last;
    if (elapsed < 32) {
      this.raf = requestAnimationFrame(this._frame);
      return;
    }
    const dt = Math.min(0.08, Math.max(0.001, elapsed / 1000));
    this.last = t;
    const pad = 110;
    for (const s of this.items) {
      s.x += (s.vx + Math.sin(t / 2600 + s.wobble) * 4) * dt;
      s.y += s.vy * dt;
      if (s.x < -pad) s.x = this.w + pad;
      else if (s.x > this.w + pad) s.x = -pad;
      if (s.y < -pad) { s.y = this.h + pad; s.x = Math.random() * this.w; }
      else if (s.y > this.h + pad) s.y = -pad;
    }
    this._draw();
    this.raf = requestAnimationFrame(this._frame);
  }

  _draw() {
    const c = this.ctx;
    if (!c) return;
    c.clearRect(0, 0, this.w, this.h);
    for (const s of this.items) {
      c.save();
      c.globalAlpha = s.alpha;
      if (s.kind === 'cloud') {
        c.fillStyle = '#ffffff';
        const r = s.r;
        c.beginPath();
        c.arc(s.x, s.y, r * 0.62, 0, Math.PI * 2);
        c.arc(s.x - r * 0.7, s.y + r * 0.18, r * 0.46, 0, Math.PI * 2);
        c.arc(s.x + r * 0.72, s.y + r * 0.14, r * 0.52, 0, Math.PI * 2);
        c.arc(s.x + r * 0.25, s.y - r * 0.34, r * 0.42, 0, Math.PI * 2);
        c.fill();
      } else {
        c.strokeStyle = s.color;
        c.lineWidth = Math.max(2, s.r * 0.18);
        c.beginPath();
        c.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        c.stroke();
        c.fillStyle = 'rgba(255,255,255,.28)';
        c.fill();
        c.fillStyle = '#ffffff';
        c.beginPath();
        c.arc(s.x - s.r * 0.34, s.y - s.r * 0.36, Math.max(1.4, s.r * 0.18), 0, Math.PI * 2);
        c.fill();
      }
      c.restore();
    }
    c.globalAlpha = 1;
  }
}

export const ambient = new AmbientSketches();
