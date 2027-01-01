/**
 * Визуальные эффекты «Candy Tech Arcade» на одном полноэкранном canvas:
 * сочные частицы, кольца, конфетти, всплывающие ярлыки и монеты,
 * летящие по дуге в счётчик HUD. Canvas перекрывает весь экран (pointer-events: none).
 */
const INK = '#1b1f3b';
const CREAM = '#fffdf7';
const AMBER = '#ffb703';
const CANDY_COLORS = ['#ff4d6d', '#ffb703', '#2b59ff', '#7bd932', '#ff4fa3', '#12b5a5', '#fffdf7'];

function starPath(c, r) {
  c.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (Math.PI / 4) * i - Math.PI / 2;
    const rr = i % 2 === 0 ? r : r * 0.42;
    const x = Math.cos(a) * rr;
    const y = Math.sin(a) * rr;
    if (i === 0) c.moveTo(x, y);
    else c.lineTo(x, y);
  }
  c.closePath();
}

function quadAt(p, t) {
  const u = 1 - t;
  return {
    x: u * u * p.sx + 2 * u * t * p.cx + t * t * p.tx,
    y: u * u * p.sy + 2 * u * t * p.cy + t * t * p.ty,
  };
}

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
      if (!this.running && (this.parts.length || this.texts.length)) this._loop(this.last);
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
    }
  }

  _step(dt) {
    const parts = this.parts;
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      if (p.arc) {
        p.t = (p.t || 0) + dt / p.dur;
        if (p.t >= 1) { parts.splice(i, 1); continue; }
        continue;
      }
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
      if (p.arc) {
        const pos = quadAt(p, p.t || 0);
        const pop = Math.min(1, (p.t || 0) * 5) * Math.min(1, (1 - (p.t || 0)) * 6);
        const r = Math.max(1, p.size * (0.5 + 0.5 * pop));
        c.save();
        c.translate(pos.x, pos.y);
        c.rotate((p.t || 0) * 9);
        c.beginPath(); c.arc(0, 0, r, 0, Math.PI * 2);
        c.fillStyle = AMBER; c.fill();
        c.lineWidth = 2.2; c.strokeStyle = INK; c.stroke();
        c.beginPath(); c.arc(0, 0, r * 0.48, 0, Math.PI * 2);
        c.fillStyle = CREAM; c.fill();
        c.beginPath(); c.arc(-r * 0.32, -r * 0.34, r * 0.18, 0, Math.PI * 2);
        c.fillStyle = '#ffffff'; c.fill();
        c.restore();
        continue;
      }
      const maxLife = p.maxLife || p.life || 1;
      const k = Math.min(1, Math.max(0, p.life / maxLife));
      const alpha = Math.min(1, p.life / (p.fade ?? 0.35));
      c.save();
      c.globalAlpha = alpha;
      if (p.shape === 'ring') {
        c.translate(p.x, p.y);
        const grow = 1.35 - 0.55 * k;
        const r = Math.max(4, p.size * grow);
        c.beginPath(); c.arc(0, 0, r, 0, Math.PI * 2);
        c.strokeStyle = INK; c.lineWidth = p.size * 0.24 + 3; c.stroke();
        c.beginPath(); c.arc(0, 0, r, 0, Math.PI * 2);
        c.strokeStyle = p.color || AMBER; c.lineWidth = p.size * 0.24; c.stroke();
      } else if (p.shape === 'rect') {
        c.translate(p.x, p.y);
        c.rotate(p.rot || 0);
        const w = p.size;
        const h = p.size * (p.aspect || 0.62);
        const r = Math.min(w, h) * 0.32;
        c.fillStyle = p.color;
        c.beginPath();
        c.roundRect(-w / 2, -h / 2, w, h, r);
        c.fill();
        c.lineWidth = 1.6; c.strokeStyle = INK; c.stroke();
      } else if (p.shape === 'spark') {
        c.translate(p.x, p.y);
        c.rotate((p.rot || 0) * 0.5);
        const r = p.size * (p.shrink ? Math.min(1, p.life / 0.3) : 1);
        starPath(c, r);
        c.fillStyle = p.color; c.fill();
        c.lineWidth = 1.6; c.strokeStyle = INK; c.stroke();
      } else {
        const r = p.size * (p.shrink ? Math.min(1, p.life / 0.3) : 1);
        c.fillStyle = p.color;
        c.beginPath(); c.arc(p.x, p.y, r, 0, Math.PI * 2); c.fill();
        if (p.outline !== false) {
          c.lineWidth = 1.6; c.strokeStyle = INK; c.stroke();
        }
        if (p.glint) {
          c.fillStyle = '#ffffff';
          c.beginPath(); c.arc(p.x - r * 0.32, p.y - r * 0.34, r * 0.24, 0, Math.PI * 2); c.fill();
        }
      }
      c.restore();
    }
    c.globalAlpha = 1;
    for (const tx of this.texts) {
      const k = Math.min(1, tx.life / 0.3);
      const size = tx.size || 20;
      c.save();
      c.globalAlpha = Math.min(1, k);
      c.font = `900 ${size}px "Nunito", "Arial Rounded MT Bold", sans-serif`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      const w = c.measureText(tx.text).width;
      const bw = w + size * 0.9;
      const bh = size * 1.45;
      const dy = tx.y + (1 - k) * -8;
      c.translate(tx.x, dy);
      c.rotate(-0.03);
      c.fillStyle = 'rgba(27,31,59,.22)';
      c.beginPath(); c.roundRect(-bw / 2, -bh / 2 + 4, bw, bh, bh / 2); c.fill();
      c.fillStyle = CREAM;
      c.beginPath(); c.roundRect(-bw / 2, -bh / 2, bw, bh, bh / 2); c.fill();
      c.lineWidth = 2.5;
      c.strokeStyle = INK;
      c.stroke();
      c.fillStyle = tx.color || INK;
      c.fillText(tx.text, 0, size * 0.06);
      c.restore();
    }
    c.globalAlpha = 1;
  }

  /** Взрыв сочных частиц из точки (координаты окна). */
  burst(x, y, opts = {}) {
    if (this.reduced) return;
    const count = opts.count ?? 12;
    const colors = opts.colors || CANDY_COLORS;
    const speed = opts.speed ?? 190;
    const life = opts.life ?? 0.55;
    const shape = opts.shape || 'dot';
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = speed * (0.32 + Math.random() * 0.88);
      this.parts.push({
        x, y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v - (opts.up ?? 80),
        gravity: opts.gravity ?? 480,
        drag: opts.drag ?? 1.4,
        life: life * (0.65 + Math.random() * 0.6),
        maxLife: life,
        size: (opts.size ?? 5.5) * (0.55 + Math.random() * 0.9),
        color: colors[Math.floor(Math.random() * colors.length)],
        shape,
        aspect: 0.55,
        rot: Math.random() * Math.PI,
        vr: (Math.random() - 0.5) * 12,
        shrink: opts.shrink ?? true,
        glint: opts.glint ?? (i % 3 === 0),
      });
      if (this.parts.length > 420) this.parts.shift();
    }
    this._schedule();
  }

  /** Сочное кольцо (при слиянии, покупке, удачном слиянии). */
  ring(x, y, color = AMBER, size = 34) {
    if (this.reduced) return;
    this.parts.push({
      x, y, vx: 0, vy: 0, gravity: 0, drag: 0, life: 0.42, maxLife: 0.42,
      size, color, shape: 'ring', rot: 0,
    });
    this._schedule();
  }

  /** Конфетти в палитре Candy Tech. */
  confetti(count = 70) {
    if (this.reduced) return;
    const colors = CANDY_COLORS;
    for (let i = 0; i < count; i++) {
      const star = i % 6 === 0;
      this.parts.push({
        x: Math.random() * this.w,
        y: -20 - Math.random() * this.h * 0.25,
        vx: (Math.random() - 0.5) * 150,
        vy: 90 + Math.random() * 170,
        gravity: 190,
        drag: 0.3,
        life: 2.2 + Math.random() * 0.9,
        maxLife: 3,
        fade: 0.7,
        size: star ? 9 + Math.random() * 5 : 7 + Math.random() * 8,
        aspect: 0.5 + Math.random() * 0.25,
        color: colors[Math.floor(Math.random() * colors.length)],
        shape: star ? 'spark' : 'rect',
        rot: Math.random() * Math.PI,
        vr: (Math.random() - 0.5) * 9,
      });
    }
    if (this.parts.length > 420) this.parts.splice(0, this.parts.length - 420);
    this._schedule();
  }

  /** Всплывающий ярлык-пилюля (координаты окна). */
  floatText(x, y, text, opts = {}) {
    if (this.reduced) return;
    this.texts.push({
      x, y, text,
      vy: opts.vy ?? -56,
      life: opts.life ?? 0.95,
      size: opts.size ?? 18,
      color: opts.color || INK,
    });
    if (this.texts.length > 24) this.texts.shift();
    this._schedule();
  }

  /**
   * Монеты летят по дуге из точки (x, y) к элементу HUD (например, счётчику монет).
   * opts.to — DOM-элемент или {x, y}; opts.count — количество монет.
   */
  coinArc(x, y, opts = {}) {
    if (this.reduced) return;
    let tx = this.w / 2;
    let ty = 24;
    if (opts.to) {
      if (typeof opts.to.getBoundingClientRect === 'function') {
        const r = opts.to.getBoundingClientRect();
        tx = r.left + r.width / 2;
        ty = r.top + r.height / 2;
      } else if (Number.isFinite(opts.to.x) && Number.isFinite(opts.to.y)) {
        tx = opts.to.x;
        ty = opts.to.y;
      }
    }
    const count = Math.max(1, Math.min(12, opts.count ?? 5));
    const size = opts.size ?? 9;
    for (let i = 0; i < count; i++) {
      const sx = x + (Math.random() - 0.5) * 22;
      const sy = y + (Math.random() - 0.5) * 16;
      const lift = 50 + Math.random() * 70 - Math.min(30, i * 5);
      const dur = (opts.life ?? 0.62) * (0.82 + Math.random() * 0.36) + i * 0.035;
      this.parts.push({
        shape: 'coin',
        arc: true,
        sx, sy, tx, ty,
        cx: (sx + tx) / 2 + (Math.random() - 0.5) * 56,
        cy: Math.min(sy, ty) - lift,
        t: 0, dur,
        size: size * (0.85 + Math.random() * 0.3),
      });
      if (this.parts.length > 420) this.parts.shift();
    }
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
