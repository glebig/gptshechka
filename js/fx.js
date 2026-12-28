/**
 * Визуальные эффекты «Бумажного НИИ» на одном полноэкранном canvas:
 * бумажные обрезки, оттиски штампов и всплывающие ярлыки-штампы.
 * Canvas перекрывает весь экран (pointer-events: none), масштабируется по devicePixelRatio.
 */
const INK = '#2b2620';
const PAPER = '#faf5e6';
const SCRAP_COLORS = [PAPER, '#e8b23a', '#b3402a', '#2f5d8a', '#2b2620', '#e6dcc5'];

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
      const maxLife = p.maxLife || p.life || 1;
      const k = Math.min(1, Math.max(0, p.life / maxLife));
      const alpha = Math.min(1, p.life / (p.fade ?? 0.35));
      c.save();
      c.globalAlpha = alpha;
      if (p.shape === 'rect' || p.shape === 'paper') {
        c.translate(p.x, p.y);
        c.rotate(p.rot || 0);
        const w = p.size;
        const h = p.size * (p.aspect || 0.55);
        c.fillStyle = p.color;
        c.fillRect(-w / 2, -h / 2, w, h);
        c.lineWidth = 1.2;
        c.strokeStyle = INK;
        c.strokeRect(-w / 2, -h / 2, w, h);
        // Чернильная строка на бумажной обрезке
        if (p.ruled && w > 9) {
          c.beginPath();
          c.moveTo(-w / 2 + 2, 0);
          c.lineTo(w / 2 - 2, 0);
          c.lineWidth = 1;
          c.stroke();
        }
      } else if (p.shape === 'ring' || p.shape === 'stamp') {
        c.translate(p.x, p.y);
        c.rotate((p.rot || 0) * 0.4);
        const grow = 1.4 - 0.7 * k;
        const r = Math.max(4, p.size * grow * (p.shape === 'stamp' ? 0.55 : 0.8));
        c.strokeStyle = p.color || INK;
        c.lineWidth = 2.4;
        c.beginPath();
        c.arc(0, 0, r, 0, Math.PI * 2);
        c.stroke();
        c.lineWidth = 1.2;
        c.setLineDash([3, 3]);
        c.beginPath();
        c.arc(0, 0, Math.max(2, r * 0.74), 0, Math.PI * 2);
        c.stroke();
        c.setLineDash([]);
        c.beginPath();
        c.moveTo(-r, 0); c.lineTo(r, 0);
        c.moveTo(0, -r); c.lineTo(0, r);
        c.lineWidth = 1.1;
        c.stroke();
      } else {
        c.fillStyle = p.color;
        c.beginPath();
        c.arc(p.x, p.y, p.size * (p.shrink ? Math.min(1, p.life / 0.3) : 1), 0, Math.PI * 2);
        c.fill();
      }
      c.restore();
    }
    c.globalAlpha = 1;
    for (const tx of this.texts) {
      const k = Math.min(1, tx.life / 0.3);
      const size = tx.size || 20;
      c.save();
      c.globalAlpha = Math.min(1, k);
      c.font = `600 ${size}px "IBM Plex Mono", "Courier New", monospace`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      const w = c.measureText(tx.text).width;
      const bw = w + size * 0.9;
      const bh = size * 1.45;
      const dy = tx.y + (1 - k) * -8;
      c.translate(tx.x, dy);
      c.rotate(-0.025);
      // Жёсткая офсетная тень
      c.fillStyle = INK;
      c.fillRect(-bw / 2 + 3, -bh / 2 + 3, bw, bh);
      c.fillStyle = PAPER;
      c.fillRect(-bw / 2, -bh / 2, bw, bh);
      c.lineWidth = 2;
      c.strokeStyle = INK;
      c.strokeRect(-bw / 2, -bh / 2, bw, bh);
      c.fillStyle = tx.color || INK;
      c.fillText(tx.text, 0, size * 0.06);
      c.restore();
    }
    c.globalAlpha = 1;
  }

  /** Взрыв бумажных обрезков из точки (координаты окна). */
  burst(x, y, opts = {}) {
    if (this.reduced) return;
    const count = opts.count ?? 12;
    const colors = opts.colors || SCRAP_COLORS;
    const speed = opts.speed ?? 170;
    const life = opts.life ?? 0.55;
    const shape = opts.shape || 'paper';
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
        shape,
        aspect: 0.55,
        ruled: Math.random() < 0.3,
        rot: Math.random() * Math.PI,
        vr: (Math.random() - 0.5) * 12,
        shrink: opts.shrink ?? true,
      });
      if (this.parts.length > 420) this.parts.shift();
    }
    this._schedule();
  }

  /** Оттиск круглого штампа (например, при слиянии). */
  ring(x, y, color = INK, size = 34) {
    if (this.reduced) return;
    this.parts.push({
      x, y, vx: 0, vy: 0, gravity: 0, drag: 0, life: 0.42, maxLife: 0.42,
      size, color, shape: 'ring', rot: Math.random() * Math.PI,
    });
    this._schedule();
  }

  /** Конфетти: бумажные обрезки и оттиски штампов в палитре «Бумажного НИИ». */
  confetti(count = 70) {
    if (this.reduced) return;
    const colors = SCRAP_COLORS;
    for (let i = 0; i < count; i++) {
      const stamp = i % 7 === 0;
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
        size: stamp ? 11 + Math.random() * 6 : 7 + Math.random() * 7,
        aspect: 0.5 + Math.random() * 0.25,
        ruled: Math.random() < 0.35,
        color: stamp ? ['#b3402a', '#2f5d8a', '#2b2620'][i % 3] : colors[Math.floor(Math.random() * colors.length)],
        shape: stamp ? 'stamp' : 'rect',
        rot: Math.random() * Math.PI,
        vr: (Math.random() - 0.5) * 9,
      });
    }
    if (this.parts.length > 420) this.parts.splice(0, this.parts.length - 420);
    this._schedule();
  }

  /** Всплывающий ярлык-штамп (координаты окна). */
  floatText(x, y, text, opts = {}) {
    if (this.reduced) return;
    this.texts.push({
      x, y, text,
      vy: opts.vy ?? -52,
      life: opts.life ?? 0.95,
      size: opts.size ?? 18,
      color: opts.color || INK,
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
