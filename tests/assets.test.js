import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { fx } from '../js/fx.js';
import {
  UI_ICON_NAMES, ITEM_ICON_COUNT, itemGlyph, uiIcon, generatorGlyph, brainGlyph,
  mascotGlyph, MASCOT_STAGE_COUNT, tierBand,
} from '../js/icons.js';
import { MAX_TIER, MASCOT_STAGES, MASCOT_STAGE_LEVELS } from '../js/config.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const CSS_FILES = ['css/style.css', 'css/overlays.css', 'css/modals.css'];
const allCss = () => CSS_FILES.map(read).join('\n');
const allJs = () => ['js/ui.js', 'js/main.js', 'js/fx.js', 'js/ambient.js', 'js/icons.js', 'js/i18n.js']
  .map(read).join('\n');

function hexes(svg) {
  return [...new Set((svg.match(/#[0-9a-fA-F]{6}/g) || []).map((x) => x.toLowerCase()))];
}

/** Геометрический отпечаток: только фигуры и их координаты, без цветов/обводок. */
function geometryFingerprint(svg) {
  const tags = svg.match(/<(?:path|circle|rect|ellipse|polygon|polyline)\b[^>]*>/g) || [];
  return tags
    .map((tag) => tag.replace(/\s(?:fill|stroke|stroke-width|stroke-linecap|stroke-linejoin|opacity|class)="[^"]*"/g, '').replace(/\s+/g, ' ').trim())
    .join('|');
}

/** Проверяет, что геометрия UI-иконки 24×24 уложена в safe-margin 2 px. */
function assertSafeMargin(svg, label) {
  const tags = svg.match(/<(?:path|circle|rect|ellipse)\b[^>]*>/g) || [];
  assert.ok(tags.length > 0, `${label}: нет фигур`);
  for (const tag of tags) {
    const kind = tag.match(/^<(\w+)/)[1];
    const attrs = Object.fromEntries([...tag.matchAll(/([\w-]+)="([^"]*)"/g)].map((m) => [m[1], m[2]]));
    assert.ok(!attrs.transform, `${label}: transform ломает проверку полей`);
    if (kind === 'rect') {
      const x = Number(attrs.x); const y = Number(attrs.y);
      const w = Number(attrs.width); const h = Number(attrs.height);
      assert.ok(x >= 2 && y >= 2 && x + w <= 22.001 && y + h <= 22.001,
        `${label}: rect вне safe-margin (${x},${y},${w},${h})`);
    } else if (kind === 'circle') {
      const cx = Number(attrs.cx); const cy = Number(attrs.cy); const r = Number(attrs.r);
      assert.ok(cx - r >= 1.999 && cx + r <= 22.001 && cy - r >= 1.999 && cy + r <= 22.001,
        `${label}: circle вне safe-margin (${cx},${cy},r${r})`);
    } else if (kind === 'ellipse') {
      const cx = Number(attrs.cx); const cy = Number(attrs.cy);
      const rx = Number(attrs.rx); const ry = Number(attrs.ry);
      assert.ok(cx - rx >= 1.999 && cx + rx <= 22.001 && cy - ry >= 1.999 && cy + ry <= 22.001,
        `${label}: ellipse вне safe-margin`);
    } else if (kind === 'path') {
      const d = attrs.d;
      assert.ok(!/[a-z]/.test(d), `${label}: относительные команды в path`);
      for (const n of (d.match(/-?\d+(?:\.\d+)?/g) || []).map(Number)) {
        // 0 и 1 — флаги дуг (large-arc/sweep), а не координаты.
        assert.ok(n === 0 || n === 1 || (n >= 2 && n <= 22),
          `${label}: координата ${n} вне safe-margin в «${d}»`);
      }
    }
  }
}

test('шрифты self-hosted: Nunito 400–900 (WOFF2 ≤120 КБ) + OFL, без старых шрифтов и CDN', () => {
  const css = read('css/style.css');
  const fonts = ['nunito-cyrillic.woff2', 'nunito-latin.woff2'];
  let total = 0;
  for (const name of fonts) {
    const buf = fs.readFileSync(path.join(ROOT, 'assets/fonts', name));
    total += buf.length;
    assert.equal(buf.subarray(0, 4).toString('ascii'), 'wOF2', name);
    assert.ok(css.includes(`../assets/fonts/${name}`), `CSS не ссылается на ${name}`);
  }
  assert.ok(total <= 120 * 1024, `шрифты тяжелее 120 КБ: ${total}`);
  assert.equal((css.match(/font-weight:\s*400 900/g) || []).length, 2, 'вариативный диапазон 400–900');
  assert.equal((css.match(/unicode-range:/g) || []).length, 2);
  assert.ok(css.includes('font-family: "Nunito"'));
  assert.ok(fs.existsSync(path.join(ROOT, 'assets/fonts/OFL-Nunito.txt')));
  assert.match(read('assets/fonts/OFL-Nunito.txt'), /SIL OPEN FONT LICENSE/i);

  const fontDir = fs.readdirSync(path.join(ROOT, 'assets/fonts')).map((f) => f.toLowerCase());
  const oldFontFile = /russo|plex|unbounded|manrope|inter|outfit|space.?mono|ofl-(russo|ibm)/;
  assert.ok(!fontDir.some((f) => oldFontFile.test(f)), `старые шрифты остались: ${fontDir.join(', ')}`);
  const textFiles = ['css/style.css', 'css/overlays.css', 'css/modals.css', 'index.html', 'js/ui.js', 'js/main.js'];
  const oldNames = [/Russo One/i, /IBM Plex Mono/i, /\bUnbounded\b/i, /\bManrope\b/i, /\bSpace Mono\b/i, /\bOutfit\b/i];
  for (const f of textFiles) {
    const src = read(f);
    for (const re of oldNames) assert.ok(!re.test(src), `${f}: старый шрифт ${re}`);
    assert.ok(!/\bInter\b/.test(src), `${f}: старый шрифт Inter`);
  }
  assert.ok(!/@import\s+url\(\s*['"]?https?:/i.test(css), 'внешний @import в CSS');
  assert.ok(!/url\(\s*['"]?https?:/i.test(css), 'внешний url() в CSS');
  const html = read('index.html');
  assert.ok(!/(src|href)="https?:/i.test(html), 'внешний ресурс в index.html');
  assert.ok(html.includes('<script src="/sdk.js">'), 'подключение /sdk.js должно остаться');
  for (const f of fonts) assert.ok(html.includes(`assets/fonts/${f}`), `нет preload ${f}`);
  for (const f of CSS_FILES) assert.ok(html.includes(f), `index.html не подключает ${f}`);
});

test('арт-дирекшн «Candy Tech Arcade»: токены, обводки, жёсткие тени, без blur/glow/старых штампов', () => {
  const css = allCss();
  for (const token of [
    '--ink: #1b1f3b', '--ink-muted: #5a6180', '--surface: #fffdf7', '--overlay: #ffffff',
    '--scrim: rgba(27, 31, 59, 0.55)', '--coral: #ff4d6d', '--amber: #ffb703', '--cobalt: #2b59ff',
    '--lime: #7bd932', '--magenta: #ff4fa3', '--teal: #12b5a5',
    '--success: #2fbf71', '--warning: #ffb703', '--danger: #ff4d6d', '--info: #2b59ff',
    '--sky-top: #4cc9f0', '--sky-bottom: #a8e6cf',
  ]) assert.ok(css.includes(token), `нет токена ${token}`);
  assert.ok(css.includes('--line: 3px solid var(--ink)'), 'обводка 3px ink');
  for (const r of ['--radius-sm: 16px', '--radius: 18px', '--radius-lg: 22px']) {
    assert.ok(css.includes(r), `нет радиуса ${r}`);
  }
  assert.ok(css.includes('--shadow: 0 5px 0 rgba(27, 31, 59, 0.22)'), 'жёсткая тень 0 5px 0 без blur');
  assert.match(css, /\.btn:hover:not\(:disabled\)\s*\{\s*transform:\s*scale\(1\.04\)\s*rotate\(-1\.5deg\)/);
  assert.match(css, /\.btn:active:not\(:disabled\)\s*\{[^}]*translateY\(4px\)/);
  assert.match(css, /\.pill:hover\s*\{\s*transform:\s*scale\(1\.04\)\s*rotate\(-1\.5deg\)/);
  assert.match(css, /\.menu-btn:hover\s*\{\s*transform:\s*scale\(1\.04\)\s*rotate\(-1\.5deg\)/);
  assert.ok(/font-weight:\s*900/.test(css), 'заголовки/цифры 900');
  assert.ok(css.includes('--font: "Nunito"'));
  assert.match(css, /\.bg-sky\s*\{[^}]*opacity:\s*0?\.08/);
  assert.match(css, /scrollbar-color:\s*var\(--cobalt\)/);
  assert.match(css, /::-webkit-scrollbar-thumb\s*\{[^}]*background:\s*var\(--cobalt\)/);
  assert.match(css, /body\.is-paused[\s\S]{0,600}animation-play-state:\s*paused/);

  const cssJsHtml = [css, allJs(), read('index.html')].join('\n');
  for (const bad of [
    /feTurbulence/i, /repeating-linear-gradient/i, /backdrop-filter/i, /background-clip:\s*text/i,
    /drop-shadow/i, /text-shadow/i, /blur\(/i, /\bglow\b/i, /\bneon\b/i, /glassmorphism/i,
  ]) assert.ok(!bad.test(cssJsHtml), `запрещённый приём: ${bad}`);
  for (const old of [
    '#f2ead8', '#faf5e6', '#2b2620', '#6b5f4d', '#b3402a', '#2f5d8a', '#3e7a4e', '#e8b23a',
    '#67e8f9', '#818cf8', '#a78bfa', '#f0abfc', '#7c3aed',
  ]) assert.ok(!cssJsHtml.toLowerCase().includes(old), `старый цвет ${old}`);
  for (const oldClass of [
    'tile-glow', 'tile-shine', 'levelup-glow', 'singularity-glow',
    'tile-hatch', 'tile-stamp', 'order-kicker', 'order-stamp', 'card-kicker', 'modal-kicker',
    'gen-slot', 'gen-rivets', 'singularity-ring', 'prestige-stamp', 'kicker',
  ]) assert.ok(!cssJsHtml.includes(oldClass), `старый класс ${oldClass}`);

  // Запрещённые тексты/штампы (в исходниках i18n, UI, CSS и HTML).
  const sourceText = [allJs(), css, read('index.html')].join('\n');
  for (const word of ['ПРИНЯТО', 'ДОПУЩЕНО', 'НАРЯД-ЗАКАЗ', 'ГРАМОТЫ', 'ПРОТОКОЛ', 'перфорац', 'штамп']) {
    assert.ok(!sourceText.toLowerCase().includes(word.toLowerCase()), `старый штамп/слово «${word}»`);
  }
});

test('safe-area, хит-зоны ≥44px, скроллбары и reduced-motion', () => {
  const css = allCss();
  const style = read('css/style.css');
  const overlay = read('css/overlays.css');
  const modals = read('css/modals.css');
  const modalRoot = modals.match(/\.modal-root\s*\{[^}]*\}/)?.[0] || '';
  for (const side of ['safe-top', 'safe-right', 'safe-bottom', 'safe-left']) {
    assert.ok(modalRoot.includes(`var(--${side})`), `modal-root без ${side}`);
  }
  assert.ok(modalRoot.includes('calc(16px + var(--safe-bottom))'));
  const app = style.match(/\.app\s*\{[^}]*\}/)?.[0] || '';
  assert.ok(app.includes('var(--safe-bottom)'), 'нижние панели без safe-bottom');
  const modalX = modals.match(/\.modal-x\s*\{[^}]*\}/)?.[0] || '';
  assert.match(modalX, /width:\s*44px/);
  assert.match(modalX, /height:\s*44px/);
  const btn = overlay.match(/\.btn\s*\{[^}]*\}/)?.[0] || '';
  assert.match(btn, /min-height:\s*44px/, 'кнопка ниже 44px');
  assert.match(overlay.match(/\.btn-sm\s*\{[^}]*\}/)?.[0] || '', /min-height:\s*44px/);
  assert.match(overlay.match(/\.menu-btn\s*\{[^}]*\}/)?.[0] || '', /min-height:\s*44px/);
  assert.match(overlay.match(/\.panel > \.sheet-close\s*\{[^}]*\}/)?.[0] || '', /width:\s*44px/);
  assert.match(overlay.match(/\.icon-mini\s*\{[^}]*\}/)?.[0] || '', /min-height:\s*44px/);
  assert.match(overlay.match(/\.sell-close\s*\{[^}]*\}/)?.[0] || '', /width:\s*44px/);
  assert.match(style.match(/\.icon-btn\s*\{[^}]*\}/)?.[0] || '', /min-height:\s*44px/);
  assert.match(style.match(/\.pill\s*\{[^}]*\}/)?.[0] || '', /min-height:\s*44px/);
  assert.ok(overlay.includes('.app.panel-open[data-tab="orders"] .panel-right'), 'мобильная шторка заказов');
  assert.ok(overlay.includes('.app.panel-open[data-tab="shop"] .panel-left'), 'мобильная шторка магазина');

  // Reduced-motion блок должен быть в конце style.css и глушить все анимации.
  const idx = style.indexOf('@media (prefers-reduced-motion: reduce)');
  assert.ok(idx > style.length - 600, 'reduced-motion блок не в конце style.css');
  const reduced = style.slice(idx);
  assert.match(reduced, /\*,\s*\*::before,\s*\*::after\s*\{[^}]*animation:\s*none\s*!important/);
  assert.match(reduced, /transition:\s*none\s*!important/);
  assert.match(read('js/ambient.js'), /addEventListener\?\.\('change',[^\n]*_setReduced/);
  assert.match(read('js/fx.js'), /addEventListener\?\.\('change',[^\n]*_setReduced/);
  assert.match(read('js/ambient.js'), /prefers-reduced-motion/);
});

test('иконки кнопок 24×24: заливка + ink-контур 2.5px + белый блик, силуэты уникальны и в safe-margin', () => {
  assert.ok(UI_ICON_NAMES.length >= 28, `UI-иконок должно быть ≥28: ${UI_ICON_NAMES.length}`);
  assert.equal(new Set(UI_ICON_NAMES).size, UI_ICON_NAMES.length, 'дубли имён иконок');
  const fingerprints = new Map();
  for (const name of UI_ICON_NAMES) {
    const svg = uiIcon(name);
    assert.match(svg, /<svg class="ui-ico[^"]*" viewBox="0 0 24 24"/, `${name}: сетка 24×24`);
    assert.ok(svg.includes('stroke="#1b1f3b"'), `${name}: нет ink-контура`);
    const inkStrokes = [...svg.matchAll(/stroke="#1b1f3b"[^>]*stroke-width="([\d.]+)"/g)].map((m) => Number(m[1]));
    assert.ok(inkStrokes.some((w) => w >= 2.4), `${name}: ink-контур тоньше 2.5px`);
    const strokes = [...svg.matchAll(/stroke-width="([\d.]+)"/g)].map((m) => Number(m[1]));
    assert.ok(strokes.every((w) => w >= 2), `${name}: тонкая линия ${Math.min(...strokes)}`);
    assert.ok(svg.includes('#ffffff'), `${name}: нет белого блика`);
    const colors = hexes(svg);
    assert.ok(colors.length >= 3 && colors.length <= 6, `${name}: цветов ${colors.length}`);
    assert.ok(/fill="#(?!none)[0-9a-f]{6}"/i.test(svg), `${name}: нет цветной заливки`);
    assertSafeMargin(svg, name);
    const fp = geometryFingerprint(svg);
    const key = svg.match(/ui-ico-([\w-]+)/)[1];
    if (fingerprints.has(fp)) {
      // Алиас по карте кнопок рендерит ту же каноническую иконку.
      assert.equal(fingerprints.get(fp).key, key, `${name}: силуэт совпадает с ${fingerprints.get(fp).name}`);
    } else {
      fingerprints.set(fp, { name, key });
    }
  }
  assert.ok(fingerprints.size >= 28, `уникальных иконок ${fingerprints.size}`);
  // Алиасы карты кнопок указывают на реальные иконки.
  for (const alias of ['list', 'achievements', 'daily', 'stats', 'tree', 'prestigeStar', 'brain', 'sellItem', 'ordersReady']) {
    assert.ok(UI_ICON_NAMES.includes(alias));
    assert.ok(uiIcon(alias).includes('viewBox="0 0 24 24"'), alias);
  }
});

test('иконки предметов 48×48 (12 тиров) и маскот «Битик» (5 стадий)', () => {
  assert.equal(ITEM_ICON_COUNT, 12);
  assert.equal(MAX_TIER, 12);
  const seen = new Map();
  for (let tier = 1; tier <= MAX_TIER; tier++) {
    const svg = itemGlyph(tier);
    assert.match(svg, /<svg class="item-svg" viewBox="0 0 48 48"/, `тир ${tier}: сетка 48×48`);
    assert.ok(svg.includes('#1b1f3b'), `тир ${tier}: ink-контур`);
    assert.ok(svg.includes('#ffffff'), `тир ${tier}: белый блик`);
    assert.ok(/fill="#[0-9a-f]{6}"/i.test(svg), `тир ${tier}: заливка`);
    const fp = geometryFingerprint(svg);
    assert.ok(!seen.has(fp), `тир ${tier}: силуэт совпадает с тиром ${seen.get(fp)}`);
    seen.set(fp, tier);
  }
  assert.equal(new Set(Array.from({ length: 12 }, (_, i) => tierBand(i + 1))).size, 4, '4 цветовые группы тиров');
  for (const glyph of [generatorGlyph(), brainGlyph()]) {
    assert.match(glyph, /viewBox="0 0 48 48"/);
    assert.ok(glyph.includes('#1b1f3b') && glyph.includes('#ffffff'));
  }

  assert.equal(MASCOT_STAGE_COUNT, 5);
  assert.equal(MASCOT_STAGES, 5);
  assert.equal(MASCOT_STAGE_LEVELS.length, 5);
  const bodies = new Set();
  for (let s = 1; s <= 5; s++) {
    const svg = mascotGlyph(s);
    assert.match(svg, /^<svg class="mascot-svg" viewBox="0 0 64 64"/, `стадия ${s}`);
    for (const mood of ['idle', 'happy', 'sleep', 'wow']) {
      assert.ok(svg.includes(`m-eye-${mood}`), `стадия ${s}: нет глаз ${mood}`);
      assert.ok(svg.includes(`m-mouth-${mood}`), `стадия ${s}: нет рта ${mood}`);
    }
    bodies.add(geometryFingerprint(svg));
  }
  assert.equal(bodies.size, 5, 'стадии маскота должны отличаться силуэтом');
  assert.equal(mascotGlyph(0), mascotGlyph(1));
  assert.equal(mascotGlyph(99), mascotGlyph(5));
});

test('FX отключён при prefers-reduced-motion (включая coinArc)', () => {
  fx.parts.length = 0;
  fx.texts.length = 0;
  fx.reduced = true;
  fx.burst(10, 10);
  fx.ring(10, 10);
  fx.confetti(10);
  fx.floatText(10, 10, '+1');
  fx.coinArc(10, 10, { to: { x: 0, y: 0 }, count: 5 });
  assert.equal(fx.parts.length, 0);
  assert.equal(fx.texts.length, 0);
});

test('сборка включает assets и исключает корневой sdk.js и store/', () => {
  const build = read('tools/build.mjs');
  assert.match(build, /INCLUDE\s*=\s*\[[^\]]*'assets'[^\]]*\]/);
  assert.ok(!/INCLUDE\s*=\s*\[[^\]]*'store'/.test(build), 'store/ не должен входить в INCLUDE');
  assert.match(build, /EXCLUDE_TOP\s*=\s*new Set\(\[[^\]]*'store'/, 'store/ должен быть исключён явно');
  assert.match(build, /verifyListing\(files\)/, 'нужна проверка листинга ZIP');
  assert.ok(!fs.existsSync(path.join(ROOT, 'sdk.js')), 'в корне не должно быть sdk.js');
  assert.ok(!/Russo|Plex/.test(build), 'в build.mjs остались старые шрифты');
});
