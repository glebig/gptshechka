import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { fx } from '../js/fx.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

test('шрифты self-hosted: WOFF2 на месте, подключены в CSS, без CDN', () => {
  const css = read('css/style.css');
  const fonts = [
    'unbounded-cyrillic.woff2', 'unbounded-latin.woff2',
    'manrope-cyrillic.woff2', 'manrope-latin.woff2',
  ];
  for (const name of fonts) {
    const buf = fs.readFileSync(path.join(ROOT, 'assets/fonts', name));
    assert.equal(buf.subarray(0, 4).toString('ascii'), 'wOF2', name);
    assert.ok(css.includes(`../assets/fonts/${name}`), `CSS не ссылается на ${name}`);
  }
  assert.ok(!/@import\s+url\(\s*['"]?https?:/i.test(css), 'внешний @import в CSS');
  assert.ok(!/url\(\s*['"]?https?:/i.test(css), 'внешний url() в CSS');
  const html = read('index.html');
  assert.ok(!/(src|href)="https?:/i.test(html), 'внешний ресурс в index.html');
  assert.ok(html.includes('<script src="/sdk.js">'), 'подключение /sdk.js должно остаться');
  assert.ok(html.includes('assets/fonts/'), 'preload шрифтов в index.html');
});

test('арт-дирекшн: тёплые токены, без blur/glassmorphism, шум через feTurbulence', () => {
  const css = read('css/style.css');
  assert.ok(css.includes('--bg: #1e1e24'));
  assert.ok(css.includes('--amber: #ffb347'));
  assert.ok(css.includes('feTurbulence'));
  assert.ok(!/backdrop-filter/i.test(css), 'backdrop-filter должен быть убран');
  for (const neon of ['#67e8f9', '#818cf8', '#a78bfa', '#f0abfc', '#fde047', '#22d3ee']) {
    assert.ok(!css.includes(neon), `остался неоновый цвет ${neon}`);
  }
  assert.ok(/prefers-reduced-motion:\s*reduce/.test(css));
  assert.ok(/body\.is-paused\s+\.orb/.test(css));
});

test('safe-area, хит-зона закрытия модалок и reduced-motion', () => {
  const css = read('css/style.css');
  const modalRoot = css.match(/\.modal-root\s*\{[^}]*\}/)?.[0] || '';
  for (const side of ['safe-top', 'safe-right', 'safe-bottom', 'safe-left']) {
    assert.ok(modalRoot.includes(`var(--${side})`), `modal-root без ${side}`);
  }
  assert.ok(modalRoot.includes('calc(16px + var(--safe-bottom))'));
  const app = css.match(/\.app\s*\{[^}]*\}/)?.[0] || '';
  assert.ok(app.includes('var(--safe-bottom)'), 'нижние панели без safe-bottom');
  assert.ok(/\.modal-x\s*\{[^}]*width:\s*34px/.test(css));
  assert.ok(/\.modal-x::before\s*\{[^}]*inset:\s*-6px/.test(css), 'хит-зона .modal-x < 44px');
  const reduced = css.slice(css.indexOf('@media (prefers-reduced-motion: reduce)'));
  assert.match(reduced, /\*,\s*\*::before,\s*\*::after\s*\{[^}]*animation:\s*none\s*!important/);
  assert.match(reduced, /\.tile-shine\s*\{[^}]*display:\s*none\s*!important/);
  assert.match(read('js/ambient.js'), /addEventListener\?\.\('change',[^\n]*_setReduced/);
  assert.match(read('js/fx.js'), /addEventListener\?\.\('change',[^\n]*_setReduced/);
});

test('FX отключён при prefers-reduced-motion', () => {
  fx.parts.length = 0;
  fx.texts.length = 0;
  fx.reduced = true;
  fx.burst(10, 10);
  fx.ring(10, 10);
  fx.confetti(10);
  fx.floatText(10, 10, '+1');
  assert.equal(fx.parts.length, 0);
  assert.equal(fx.texts.length, 0);
});

test('сборка включает assets и исключает корневой sdk.js', () => {
  const build = read('tools/build.mjs');
  assert.match(build, /INCLUDE\s*=\s*\[[^\]]*'assets'[^\]]*\]/);
  assert.ok(!fs.existsSync(path.join(ROOT, 'sdk.js')), 'в корне не должно быть sdk.js');
});
