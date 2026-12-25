import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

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

test('сборка включает assets и исключает корневой sdk.js', () => {
  const build = read('tools/build.mjs');
  assert.match(build, /INCLUDE\s*=\s*\[[^\]]*'assets'[^\]]*\]/);
  assert.ok(!fs.existsSync(path.join(ROOT, 'sdk.js')), 'в корне не должно быть sdk.js');
});
