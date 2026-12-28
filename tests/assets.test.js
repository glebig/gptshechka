import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { fx } from '../js/fx.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const CSS_FILES = ['css/style.css', 'css/overlays.css', 'css/modals.css'];
const allCss = () => CSS_FILES.map(read).join('\n');

test('шрифты self-hosted: Russo One + IBM Plex Mono (WOFF2 ≤120 КБ), без CDN', () => {
  const css = read('css/style.css');
  const fonts = [
    'russo-cyrillic.woff2', 'russo-latin.woff2',
    'plex-400-cyrillic.woff2', 'plex-400-latin.woff2',
    'plex-600-cyrillic.woff2', 'plex-600-latin.woff2',
  ];
  let total = 0;
  for (const name of fonts) {
    const buf = fs.readFileSync(path.join(ROOT, 'assets/fonts', name));
    total += buf.length;
    assert.equal(buf.subarray(0, 4).toString('ascii'), 'wOF2', name);
    assert.ok(css.includes(`../assets/fonts/${name}`), `CSS не ссылается на ${name}`);
  }
  assert.ok(total <= 120 * 1024, `шрифты тяжелее 120 КБ: ${total}`);
  assert.ok(css.includes('Russo One') && css.includes('IBM Plex Mono'));
  for (const old of ['Unbounded', 'Manrope', 'Inter', 'Outfit', 'Space Mono']) {
    assert.ok(!css.includes(old), `старый шрифт ${old} в CSS`);
  }
  const fontDir = fs.readdirSync(path.join(ROOT, 'assets/fonts')).map((f) => f.toLowerCase());
  assert.ok(!fontDir.some((f) => /unbounded|manrope/.test(f)), 'старые шрифты остались в assets/fonts');
  assert.ok(!/@import\s+url\(\s*['"]?https?:/i.test(css), 'внешний @import в CSS');
  assert.ok(!/url\(\s*['"]?https?:/i.test(css), 'внешний url() в CSS');
  const html = read('index.html');
  assert.ok(!/(src|href)="https?:/i.test(html), 'внешний ресурс в index.html');
  assert.ok(html.includes('<script src="/sdk.js">'), 'подключение /sdk.js должно остаться');
  assert.ok(html.includes('assets/fonts/'), 'preload шрифтов в index.html');
  for (const f of ['css/style.css', 'css/overlays.css', 'css/modals.css']) {
    assert.ok(html.includes(f), `index.html не подключает ${f}`);
  }
});

test('арт-дирекшн «Бумажный НИИ»: бумага, чернила, штампы; без blur/glow/неона', () => {
  const css = allCss();
  for (const token of [
    '--paper: #f2ead8', '--paper-panel: #faf5e6', '--ink: #2b2620', '--ink-muted: #6b5f4d',
    '--red: #b3402a', '--blue: #2f5d8a', '--green: #3e7a4e', '--marker: #e8b23a',
  ]) assert.ok(css.includes(token), `нет токена ${token}`);
  assert.ok(css.includes('feTurbulence'), 'зерно бумаги через feTurbulence');
  assert.ok(/repeating-linear-gradient\(\s*45deg/.test(css), 'штриховка 45°');
  assert.ok(/prefers-reduced-motion:\s*reduce/.test(css));
  assert.ok(/body\.is-paused\s+\.tile\.gen/.test(css), 'пауза должна останавливать анимации');
  for (const bad of [/backdrop-filter/i, /blur\(/i, /drop-shadow/i, /text-shadow/i, /glow/i, /background-clip:\s*text/i]) {
    assert.ok(!bad.test(css), `запрещённый приём: ${bad}`);
  }
  for (const neon of ['#67e8f9', '#818cf8', '#a78bfa', '#f0abfc', '#fde047', '#22d3ee', '#06b6d4', '#7c3aed']) {
    assert.ok(!css.toLowerCase().includes(neon), `неоновый/фиолетовый цвет ${neon}`);
  }
  for (const r of ['12px', '14px', '16px']) {
    assert.ok(!new RegExp(`border-radius:\\s*${r}`).test(css), `слишком крупный радиус ${r}`);
  }
  const js = ['js/ui.js', 'js/fx.js', 'js/ambient.js'].map(read).join('\n');
  assert.ok(!/tile-glow|tile-shine|levelup-glow|singularity-glow/.test(js), 'старые glow-элементы в JS');
  assert.ok(!/glow/i.test(js), 'glow в JS');
});

test('safe-area, хит-зона закрытия модалок и reduced-motion', () => {
  const css = allCss();
  const modalRoot = css.match(/\.modal-root\s*\{[^}]*\}/)?.[0] || '';
  for (const side of ['safe-top', 'safe-right', 'safe-bottom', 'safe-left']) {
    assert.ok(modalRoot.includes(`var(--${side})`), `modal-root без ${side}`);
  }
  assert.ok(modalRoot.includes('calc(16px + var(--safe-bottom))'));
  const app = read('css/style.css').match(/\.app\s*\{[^}]*\}/)?.[0] || '';
  assert.ok(app.includes('var(--safe-bottom)'), 'нижние панели без safe-bottom');
  assert.ok(/\.modal-x\s*\{[^}]*width:\s*34px/.test(css));
  assert.ok(/\.modal-x::before\s*\{[^}]*inset:\s*-6px/.test(css), 'хит-зона .modal-x < 44px');
  const reduced = css.slice(css.indexOf('@media (prefers-reduced-motion: reduce)'));
  assert.match(reduced, /\*,\s*\*::before,\s*\*::after\s*\{[^}]*animation:\s*none\s*!important/);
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
