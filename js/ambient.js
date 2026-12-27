/**
 * «Живой» нейронный фон: медленно дрейфующие узлы и связи на отдельном canvas.
 * Рисуется за интерфейсом (z-index 0), не перехватывает события, ставится на паузу
 * вместе с игрой и отключает анимацию при prefers-reduced-motion.
 */
const PALETTE = ['#ffb347', '#d4af37', '#8fae86', '#c98f5a'];

class AmbientNeural {
  constructor() {
    /** @type {HTMLCanvasElement|null} */ this.canvas = null;
    /** @type {CanvasRenderingContext2D|null} */ this.ctx = null;
    this.w = 0;
    this.h = 0;
    this.dpr = 1;
    this.nodes = [];
    this.linkDist = 150;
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
    const count = Math.max(16, Math.min(46, Math.round(area / 36000)));
    this.linkDist = Math.min(190, Math.max(112, Math.sqrt(area) * 0.115));
    const nodes = [];
    for (let i = 0; i < count; i++) {
      nodes.push({
        x: Math.random() * this.w,
        y: Math.random() * this.h,
        vx: (Math.random() - 0.5) * 15,
        vy: (Math.random() - 0.5) * 15,
        r: 1.1 + Math.random() * 1.8,
        color: PALETTE[i % PALETTE.length],
        phase: Math.random() * Math.PI * 2,
      });
    }
    this.nodes = nodes;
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
    else if (!this.reduced) this.start();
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
      // ~30 кадров/с — плавно для фона и экономно для батареи
      this.raf = requestAnimationFrame(this._frame);
      return;
    }
    const dt = Math.min(0.06, Math.max(0.001, elapsed / 1000));
    this.last = t;
    const w = this.w;
    const h = this.h;
    const pad = 24;
    for (const n of this.nodes) {
      n.x += n.vx * dt;
      n.y += n.vy * dt;
      n.phase += dt * 0.9;
      if (n.x < -pad) n.x = w + pad;
      else if (n.x > w + pad) n.x = -pad;
      if (n.y < -pad) n.y = h + pad;
      else if (n.y > h + pad) n.y = -pad;
    }
    this._draw();
    this.raf = requestAnimationFrame(this._frame);
  }

  _draw() {
    const c = this.ctx;
    if (!c) return;
    c.clearRect(0, 0, this.w, this.h);
    const nodes = this.nodes;
    const link = this.linkDist;
    const link2 = link * link;

    // Связи между близкими узлами
    for (let i = 0; i < nodes.length; i++) {
      const a = nodes[i];
      for (let j = i + 1; j < nodes.length; j++) {
        const b = nodes[j];
        const dx = a.x - b.x;
        const dy = a.y - b.y;
        const d2 = dx * dx + dy * dy;
        if (d2 >= link2) continue;
        const k = 1 - Math.sqrt(d2) / link;
        c.globalAlpha = k * k * 0.32;
        c.strokeStyle = a.color;
        c.lineWidth = 1;
        c.beginPath();
        c.moveTo(a.x, a.y);
        c.lineTo(b.x, b.y);
        c.stroke();
      }
    }

    // Светящиеся узлы
    for (const n of nodes) {
      const pulse = 0.72 + 0.28 * Math.sin(n.phase);
      c.fillStyle = n.color;
      c.globalAlpha = 0.13 * pulse;
      c.beginPath();
      c.arc(n.x, n.y, n.r * 4.2, 0, Math.PI * 2);
      c.fill();
      c.globalAlpha = 0.82 * pulse;
      c.beginPath();
      c.arc(n.x, n.y, n.r, 0, Math.PI * 2);
      c.fill();
    }
    c.globalAlpha = 1;
  }
}

export const ambient = new AmbientNeural();
