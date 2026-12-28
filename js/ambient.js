/**
 * Фон «Бумажного НИИ»: медленно дрейфующие чертёжные наброски чернилами на бумаге
 * (штриховые окружности, формулы, стрелки, засечки). Canvas лежит за интерфейсом,
 * не перехватывает события, встаёт на паузу вместе с игрой и рисует статичный кадр
 * при prefers-reduced-motion. Видимая плотность — CSS opacity 6% (≤6% поверх бумаги).
 */
const INK = '#2b2620';
const FORMULAS = [
  'E = mc²',
  'f(x) = σ(Wx + b)',
  '∂L/∂w = 0',
  'y = kx + b',
  'x ∈ ℝⁿ',
  'Δv = a·t',
  'argmax p(y|x)',
  'λ = 1/√n',
  'Σ wᵢxᵢ',
  'n → ∞',
];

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
    const count = Math.max(8, Math.min(18, Math.round(area / 90000)));
    const kinds = ['circle', 'formula', 'arrow', 'compass', 'ruler', 'formula'];
    const items = [];
    for (let i = 0; i < count; i++) {
      const kind = kinds[i % kinds.length];
      // Медленный дрейф: 2–7 px/с, чтобы наброски «плыли» по листу, а не мелькали
      const speed = 2 + Math.random() * 5;
      const dir = Math.random() * Math.PI * 2;
      items.push({
        kind,
        x: Math.random() * this.w,
        y: Math.random() * this.h,
        vx: Math.cos(dir) * speed,
        vy: Math.sin(dir) * speed,
        r: 22 + Math.random() * 46,
        scale: 0.75 + Math.random() * 0.6,
        rot: (Math.random() - 0.5) * 0.9,
        text: FORMULAS[Math.floor(Math.random() * FORMULAS.length)],
        alpha: 0.55 + Math.random() * 0.35,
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
      // ~30 кадров/с — плавно для фона и экономно для батареи
      this.raf = requestAnimationFrame(this._frame);
      return;
    }
    const dt = Math.min(0.08, Math.max(0.001, elapsed / 1000));
    this.last = t;
    const pad = 90;
    for (const s of this.items) {
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      if (s.x < -pad) s.x = this.w + pad;
      else if (s.x > this.w + pad) s.x = -pad;
      if (s.y < -pad) s.y = this.h + pad;
      else if (s.y > this.h + pad) s.y = -pad;
    }
    this._draw();
    this.raf = requestAnimationFrame(this._frame);
  }

  _draw() {
    const c = this.ctx;
    if (!c) return;
    c.clearRect(0, 0, this.w, this.h);
    c.strokeStyle = INK;
    c.fillStyle = INK;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    for (const s of this.items) {
      c.save();
      c.translate(s.x, s.y);
      c.rotate(s.rot);
      c.scale(s.scale, s.scale);
      c.globalAlpha = s.alpha;
      c.lineWidth = 1.6;
      if (s.kind === 'circle') {
        c.setLineDash([7, 5]);
        c.beginPath();
        c.arc(0, 0, s.r, 0, Math.PI * 2);
        c.stroke();
        c.setLineDash([]);
        c.beginPath();
        c.moveTo(-s.r * 1.15, 0); c.lineTo(s.r * 1.15, 0);
        c.moveTo(0, -s.r * 1.15); c.lineTo(0, s.r * 1.15);
        c.stroke();
        c.beginPath();
        c.arc(0, 0, 3, 0, Math.PI * 2);
        c.fill();
        // штриховка сектора 45°
        c.lineWidth = 1.2;
        for (let k = 0; k < 4; k++) {
          const a = -0.9 + k * 0.22;
          c.beginPath();
          c.moveTo(Math.cos(a) * s.r * 0.55, Math.sin(a) * s.r * 0.55);
          c.lineTo(Math.cos(a) * s.r * 1.02, Math.sin(a) * s.r * 1.02);
          c.stroke();
        }
      } else if (s.kind === 'formula') {
        c.font = '600 18px "IBM Plex Mono", "Courier New", monospace';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillText(s.text, 0, 0);
        c.beginPath();
        c.moveTo(-52, 14); c.lineTo(52, 14);
        c.stroke();
      } else if (s.kind === 'arrow') {
        const len = s.r * 1.7;
        c.beginPath();
        c.moveTo(-len / 2, 0); c.lineTo(len / 2, 0);
        c.moveTo(len / 2 - 10, -6); c.lineTo(len / 2, 0); c.lineTo(len / 2 - 10, 6);
        c.stroke();
        c.setLineDash([3, 4]);
        c.beginPath();
        c.moveTo(-len / 2, 0); c.lineTo(-len / 2, -s.r * 0.9);
        c.moveTo(-len / 2, 0); c.lineTo(-len / 2 + s.r * 0.9, 0);
        c.stroke();
        c.setLineDash([]);
      } else if (s.kind === 'compass') {
        c.beginPath();
        c.arc(0, 0, s.r, Math.PI * 1.05, Math.PI * 1.85);
        c.stroke();
        c.setLineDash([5, 4]);
        c.beginPath();
        c.arc(0, 0, s.r * 0.72, Math.PI * 1.05, Math.PI * 1.85);
        c.stroke();
        c.setLineDash([]);
        c.beginPath();
        c.moveTo(0, 0); c.lineTo(Math.cos(Math.PI * 1.05) * s.r, Math.sin(Math.PI * 1.05) * s.r);
        c.moveTo(0, 0); c.lineTo(Math.cos(Math.PI * 1.85) * s.r, Math.sin(Math.PI * 1.85) * s.r);
        c.stroke();
        c.beginPath();
        c.arc(0, 0, 2.6, 0, Math.PI * 2);
        c.fill();
      } else if (s.kind === 'ruler') {
        const w = s.r * 2.2;
        c.beginPath();
        c.moveTo(-w / 2, 0); c.lineTo(w / 2, 0);
        for (let k = 0; k <= 10; k++) {
          const x = -w / 2 + (w * k) / 10;
          const tick = k % 5 === 0 ? 12 : 7;
          c.moveTo(x, 0); c.lineTo(x, -tick);
        }
        c.stroke();
      }
      c.restore();
    }
    c.globalAlpha = 1;
    c.setLineDash([]);
  }
}

export const ambient = new AmbientSketches();
