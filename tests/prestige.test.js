import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createInitialState, createRng, prestigeGain, getPrestigeBonus, getCoinMult, prestigeReset,
  getLeaderboardScore, sanitizeState, makeOrder, sellItem, addXp, getMaxEnergy,
} from '../js/logic.js';
import {
  PRESTIGE_MIN_BRAIN_LEVEL, PRESTIGE_LEVELS_PER_POINT, PRESTIGE_COIN_BONUS_PER_POINT,
  brainCoinMult, brainXpNeed, MAX_TIER, ORDER_SLOTS,
} from '../js/config.js';
import { setLang, t } from '../js/i18n.js';

const NOW = new Date(2026, 0, 10, 12, 0, 0).getTime();
const mk = (seed = 42) => createInitialState(NOW, createRng(seed));

test('конфиг престижа и стартовые поля состояния', () => {
  assert.equal(PRESTIGE_MIN_BRAIN_LEVEL, 8);
  assert.equal(PRESTIGE_LEVELS_PER_POINT, 4);
  assert.equal(PRESTIGE_COIN_BONUS_PER_POINT, 0.1);
  const s = mk();
  assert.deepEqual(s.prestige, { points: 0, runs: 0 });
  assert.equal(s.stats.bestBrainLevel, 1);
  assert.equal(s.runMaxTier, 1);
  assert.equal(getPrestigeBonus(s), 1);
  assert.equal(getCoinMult(s), brainCoinMult(1));
});

test('очки престижа: порог 8 уровня и +1 очко за каждые 4 уровня', () => {
  const s = mk();
  for (let lvl = 1; lvl <= 20; lvl++) {
    s.brainLevel = lvl;
    const expected = lvl < 8 ? 0 : Math.floor((lvl - 8) / 4) + 1;
    assert.equal(prestigeGain(s), expected, `уровень ${lvl}`);
  }
  s.brainLevel = 7; assert.equal(prestigeGain(s), 0);
  s.brainLevel = 8; assert.equal(prestigeGain(s), 1);
  s.brainLevel = 12; assert.equal(prestigeGain(s), 2);
  s.brainLevel = 16; assert.equal(prestigeGain(s), 3);
  s.brainLevel = 20; assert.equal(prestigeGain(s), 4);
});

test('бонус престижа: +10% к монетам за очко, множитель округляется до 4 знаков', () => {
  const s = mk();
  s.brainLevel = 20;
  s.prestige = { points: 3, runs: 1 };
  assert.equal(getPrestigeBonus(s), 1.3);
  assert.equal(getCoinMult(s), 2.535);

  // Продажа учитывает сумму бонусов мозга и престижа: 3 монеты * 1.2 = 3.6 -> 4
  const s2 = mk();
  s2.prestige = { points: 2, runs: 1 };
  s2.board[0] = { uid: 1, tier: 2 };
  const sold = sellItem(s2, 0);
  assert.equal(getCoinMult(s2), 1.2);
  assert.equal(sold.coins, 4);
  assert.equal(s2.coins, 4);
});

test('prestigeReset до 8 уровня запрещён и не меняет состояние', () => {
  const s = mk();
  s.brainLevel = 7;
  s.coins = 123;
  s.generatorLevel = 2;
  s.board[0] = { uid: 1, tier: 3 };
  const before = JSON.stringify(s);
  const res = prestigeReset(s, NOW + 5000, createRng(1));
  assert.deepEqual(res, { ok: false, reason: 'level' });
  assert.equal(JSON.stringify(s), before);
});

test('prestigeReset сбрасывает забег, сохраняет мета-прогресс и начисляет очки', () => {
  const s = mk(7);
  s.brainLevel = 12;
  s.brainXp = 50;
  s.coins = 5000;
  s.generatorLevel = 4;
  s.maxTier = 10;
  s.runMaxTier = 8;
  s.energy = 3;
  s.board[5] = { uid: 1, tier: 7 };
  s.stats = {
    merges: 30, spawns: 40, sells: 12, ordersDone: 9, adsWatched: 2,
    singularity: 1, playSec: 120, coinsEarned: 9000, bestBrainLevel: 10,
  };
  s.milestones = [2, 3, 4, 5, 6, 7, 8, 9, 10];
  s.achievements = ['first_merge'];
  s.daily = { lastClaim: '2026-01-10', streak: 4 };
  s.tutorial = 3;
  s.settings = { sound: false };
  s.prestige = { points: 2, runs: 1 };

  const at = NOW + 5000;
  const res = prestigeReset(s, at, createRng(7));
  assert.deepEqual(res, { ok: true, gain: 2, points: 4, bonusPercent: 40 });

  // Сброшенный забег
  assert.equal(s.coins, 0);
  assert.equal(s.generatorLevel, 1);
  assert.equal(s.brainLevel, 1);
  assert.equal(s.brainXp, 0);
  assert.equal(s.runMaxTier, 1);
  assert.ok(s.board.every((c) => c === null));
  assert.equal(s.energy, getMaxEnergy(s));
  assert.equal(s.energy, 30);
  assert.equal(s.lastEnergyTs, at);
  assert.equal(s.orders.length, ORDER_SLOTS);
  for (const o of s.orders) assert.equal(o.tier, 1);
  assert.equal(s.updatedAt, at);

  // Сохранённый мета-прогресс
  assert.deepEqual(s.prestige, { points: 4, runs: 2 });
  assert.equal(s.maxTier, 10);
  assert.equal(s.stats.merges, 30);
  assert.equal(s.stats.coinsEarned, 9000);
  assert.equal(s.stats.playSec, 120);
  assert.equal(s.stats.bestBrainLevel, 12);
  assert.deepEqual(s.milestones, [2, 3, 4, 5, 6, 7, 8, 9, 10]);
  assert.deepEqual(s.achievements, ['first_merge']);
  assert.deepEqual(s.daily, { lastClaim: '2026-01-10', streak: 4 });
  assert.equal(s.tutorial, 3);
  assert.deepEqual(s.settings, { sound: false });
});

test('после престижа заказы снова идут с 1 тира и растут по runMaxTier', () => {
  const rng = createRng(99);
  const s = mk();
  s.maxTier = 12;
  s.runMaxTier = 1;
  s.prestige = { points: 1, runs: 1 };
  for (let i = 0; i < 150; i++) {
    const o = makeOrder(s, rng, NOW);
    assert.equal(o.tier, 1);
    assert.ok(o.count >= 1 && o.count <= 3);
  }
  s.runMaxTier = 5;
  const seen = new Set();
  for (let i = 0; i < 400; i++) {
    const o = makeOrder(s, rng, NOW);
    assert.ok(o.tier >= 3 && o.tier <= 5, `тир ${o.tier}`);
    seen.add(o.tier);
  }
  assert.equal(seen.size, 3);

  // До первого престижа верхний тир заказов ограничен глобальным maxTier
  const s2 = mk();
  s2.maxTier = 12;
  for (let i = 0; i < 150; i++) {
    const o = makeOrder(s2, rng, NOW);
    assert.ok(o.tier >= 8 && o.tier <= 10, `тир ${o.tier}`);
  }
});

test('getLeaderboardScore и bestBrainLevel не падают после престижа', () => {
  const s = mk();
  const levels = addXp(s, brainXpNeed(1) + brainXpNeed(2), NOW);
  assert.equal(levels.length, 2);
  assert.equal(s.brainLevel, 3);
  assert.equal(s.stats.bestBrainLevel, 3);
  assert.equal(getLeaderboardScore(s), 3);

  s.brainLevel = 12;
  s.stats.bestBrainLevel = 12;
  prestigeReset(s, NOW + 1000, createRng(3));
  assert.equal(s.brainLevel, 1);
  assert.equal(s.stats.bestBrainLevel, 12);
  assert.equal(getLeaderboardScore(s), 12);

  // Потеря bestBrainLevel при сбросе не занижает рекорд
  s.brainLevel = 8;
  prestigeReset(s, NOW + 2000, createRng(4));
  assert.equal(getLeaderboardScore(s), 12);
  assert.equal(getLeaderboardScore({ brainLevel: 4 }), 4);
});

test('санитизация: миграция старых сейвов и защита полей престижа', () => {
  const old = sanitizeState({ coins: 10, maxTier: 7, brainLevel: 5 }, NOW, createRng(1));
  assert.deepEqual(old.prestige, { points: 0, runs: 0 });
  assert.equal(old.stats.bestBrainLevel, 5);
  assert.equal(old.runMaxTier, 7);

  const fresh = sanitizeState({ coins: 10 }, NOW, createRng(2));
  assert.equal(fresh.stats.bestBrainLevel, 1);
  assert.equal(fresh.runMaxTier, 1);
  assert.equal(getLeaderboardScore(fresh), 1);

  // Сохранение после престижа хранит runMaxTier отдельно от глобального maxTier
  const after = sanitizeState({
    maxTier: 12, runMaxTier: 1, brainLevel: 1, prestige: { points: 2, runs: 1 },
    stats: { bestBrainLevel: 12 }, board: new Array(35).fill(null),
  }, NOW, createRng(3));
  assert.equal(after.maxTier, 12);
  assert.equal(after.runMaxTier, 1);
  assert.equal(after.stats.bestBrainLevel, 12);
  assert.equal(getLeaderboardScore(after), 12);

  // Предмет на поле поднимает runMaxTier
  const board = new Array(35).fill(null);
  board[0] = { uid: 1, tier: 6 };
  board[1] = { uid: 2, tier: 9 };
  const withItem = sanitizeState({ maxTier: 12, runMaxTier: 1, board }, NOW, createRng(4));
  assert.equal(withItem.maxTier, 12);
  assert.equal(withItem.runMaxTier, 9);

  // Мусорные значения престижа
  const bad = sanitizeState({ prestige: { points: -5, runs: 'x' } }, NOW, createRng(5));
  assert.deepEqual(bad.prestige, { points: 0, runs: 0 });
  const frac = sanitizeState({ prestige: { points: 3.7, runs: 2.9 } }, NOW, createRng(6));
  assert.deepEqual(frac.prestige, { points: 3, runs: 2 });
  const huge = sanitizeState({ prestige: { points: 1e9, runs: 1e9 } }, NOW, createRng(7));
  assert.deepEqual(huge.prestige, { points: 100000, runs: 100000 });
  const pointsOnly = sanitizeState({ prestige: { points: 2, runs: 0 } }, NOW, createRng(8));
  assert.deepEqual(pointsOnly.prestige, { points: 2, runs: 1 });
  const badBest = sanitizeState({
    brainLevel: 4, stats: { bestBrainLevel: 999 }, maxTier: MAX_TIER, runMaxTier: 'oops',
  }, NOW, createRng(9));
  assert.equal(badBest.stats.bestBrainLevel, 20);
  assert.equal(badBest.runMaxTier, MAX_TIER);
});

test('i18n: ключи престижа есть в RU и EN', () => {
  const keys = [
    'prestige.open', 'prestige.title', 'prestige.subtitle', 'prestige.points', 'prestige.bonus',
    'prestige.runs', 'prestige.gainReady', 'prestige.gainLocked', 'prestige.ruleBonus',
    'prestige.ruleReset', 'prestige.ruleKeep', 'prestige.restart', 'prestige.ok',
    'prestige.confirmTitle', 'prestige.confirmText', 'prestige.confirmYes', 'toast.prestigeDone',
  ];
  for (const lang of ['ru', 'en']) {
    setLang(lang);
    for (const k of keys) assert.notEqual(t(k), k, `[${lang}] ${k}`);
    assert.match(t('prestige.gainReady', { gain: 2, level: 12 }), /2/);
    assert.match(t('prestige.confirmText', { gain: 2, total: 4, bonus: 40 }), /40/);
    assert.match(t('toast.prestigeDone', { gain: 2, points: 4, bonus: 40 }), /4/);
  }
  setLang('ru');
});
