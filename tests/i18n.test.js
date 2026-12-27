import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { resolveLang, setLang, getLang, t, itemName, itemDesc, formatNumber, formatTime, formatPlayTime } from '../js/i18n.js';
import { ITEMS, MAX_TIER } from '../js/config.js';
import { itemGlyph, generatorGlyph, brainGlyph, uiIcon, ITEM_ICON_COUNT } from '../js/icons.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

test('определение языка: RU-семейство → ru, остальные → en', () => {
  for (const code of ['ru', 'ru-RU', 'be', 'kk', 'uk', 'uz', 'RU']) assert.equal(resolveLang(code), 'ru', code);
  for (const code of ['en', 'en-US', 'de', 'fr', 'tr', 'zh', '', null, undefined]) assert.equal(resolveLang(code), 'en', String(code));
  setLang('ru');
  assert.equal(getLang(), 'ru');
  setLang('en');
  assert.equal(getLang(), 'en');
  setLang('ru');
});

test('переводы: подстановка параметров и фолбэк на ключ', () => {
  setLang('ru');
  assert.equal(t('common.level'), 'Ур.');
  assert.match(t('orders.readyBadge', { n: 2 }), /2/);
  assert.equal(t('no.such.key'), 'no.such.key');
  setLang('en');
  assert.equal(t('common.level'), 'Lv.');
  assert.equal(t('item.maxHint'), 'Max level — cannot be merged');
  setLang('ru');
});

test('названия и описания всех 12 предметов есть на RU и EN', () => {
  for (const lang of ['ru', 'en']) {
    setLang(lang);
    for (const it of ITEMS) {
      assert.ok(itemName(it.tier).length > 1, `${lang} name tier ${it.tier}`);
      assert.ok(itemDesc(it.tier).length > 10, `${lang} desc tier ${it.tier}`);
    }
    assert.equal(itemName(999), '');
  }
  setLang('ru');
});

test('рейтинг: мягкая подсказка о входе в таблицу RU/EN', () => {
  setLang('ru');
  assert.equal(t('modal.leaderboard.authNote'), 'Войдите, чтобы попасть в таблицу');
  assert.match(t('modal.leaderboard.notAuth', { level: 3 }), /^Войдите, чтобы попасть в таблицу\. .*3/);
  setLang('en');
  assert.equal(t('modal.leaderboard.authNote'), 'Sign in to join the leaderboard');
  assert.match(t('modal.leaderboard.notAuth', { level: 3 }), /^Sign in to join the leaderboard\. .*3/);
  setLang('ru');
});

test('форматирование чисел и времени', () => {
  setLang('ru');
  assert.equal(formatNumber(0), '0');
  assert.equal(formatNumber(1234), '1 234');
  assert.equal(formatNumber(250_000), '250K');
  assert.equal(formatNumber(1_500_000), '1,5M');
  setLang('en');
  assert.equal(formatNumber(1234), '1,234');
  assert.equal(formatNumber(1_500_000), '1.5M');
  setLang('ru');
  assert.equal(formatTime(0), '0:00');
  assert.equal(formatTime(12_000), '0:12');
  assert.equal(formatTime(61_000), '1:01');
  assert.equal(formatTime(59_999), '1:00');
  assert.equal(formatPlayTime(0), '0 с');
  assert.equal(formatPlayTime(45), '45 с');
  assert.equal(formatPlayTime(65), '1 мин 5 с');
  assert.equal(formatPlayTime(60), '1 мин');
  assert.equal(formatPlayTime(3600), '1 ч');
  assert.equal(formatPlayTime(3720), '1 ч 2 мин');
  setLang('en');
  assert.equal(formatPlayTime(45), '45s');
  assert.equal(formatPlayTime(65), '1m 5s');
  assert.equal(formatPlayTime(60), '1m');
  assert.equal(formatPlayTime(3600), '1h');
  assert.equal(formatPlayTime(3720), '1h 2m');
  setLang('ru');
});

test('SVG-иконки: 12 предметов, генератор, мозг и все UI-иконки', () => {
  assert.equal(ITEM_ICON_COUNT, MAX_TIER);
  assert.equal(ITEMS.length, 12);
  for (let tier = 1; tier <= MAX_TIER; tier++) {
    const svg = itemGlyph(tier);
    assert.match(svg, /^<svg /);
    assert.ok(svg.includes('viewBox="0 0 48 48"'));
    assert.ok(!svg.includes('undefined'));
  }
  assert.ok(generatorGlyph().includes('<svg'));
  assert.ok(brainGlyph().includes('<svg'));
  for (const name of ['coin', 'bolt', 'ad', 'soundOn', 'soundOff', 'help', 'trophy', 'close', 'refresh', 'lock', 'star', 'check', 'plus', 'clock', 'arrowUp', 'gift', 'info', 'list', 'shop', 'evolution', 'sparkle', 'chart', 'award', 'flame', 'calendar', 'core', 'prestige']) {
    const svg = uiIcon(name);
    assert.ok(svg.includes('viewBox="0 0 24 24"'), name);
    assert.ok(!svg.includes('undefined'), name);
  }
});

test('все ключи t(...) из js/*.js существуют в RU и EN', () => {
  const dir = path.join(ROOT, 'js');
  const files = fs.readdirSync(dir).filter((f) => f.endsWith('.js') && f !== 'i18n.js');
  const keys = new Set();
  const re = /\bt\(\s*['"]([a-zA-Z0-9_.]+)['"]/g;
  for (const f of files) {
    const src = fs.readFileSync(path.join(dir, f), 'utf8');
    let m;
    while ((m = re.exec(src))) keys.add(m[1]);
  }
  assert.ok(keys.size > 50, `найдено ключей: ${keys.size}`);
  for (const lang of ['ru', 'en']) {
    setLang(lang);
    for (const k of keys) {
      assert.notEqual(t(k), k, `нет перевода [${lang}] для ключа ${k}`);
    }
  }
  setLang('ru');
});
