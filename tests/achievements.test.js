import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createInitialState, createRng, tryMove, trySpawn, sellItem, claimOrder, upgradeGenerator,
  checkAchievements, achievementValue, achievementProgress, sanitizeState,
} from '../js/logic.js';
import {
  ACHIEVEMENTS, ACHIEVEMENT_BY_ID, ITEM_BY_TIER, MILESTONE_REWARDS, brainXpNeed, orderReward,
} from '../js/config.js';
import { setLang, t } from '../js/i18n.js';
import { uiIcon } from '../js/icons.js';

const NOW = 1_700_000_000_000;
const mk = (seed = 42) => createInitialState(NOW, createRng(seed));

test('достижения: конфиг без дублей, положительные награды и валидные иконки', () => {
  assert.ok(ACHIEVEMENTS.length >= 12);
  const ids = new Set();
  for (const a of ACHIEVEMENTS) {
    assert.ok(!ids.has(a.id), `дубль id: ${a.id}`);
    ids.add(a.id);
    assert.ok(Number.isInteger(a.target) && a.target > 0, a.id);
    assert.ok(Number.isInteger(a.reward) && a.reward > 0, a.id);
    const [kind, value] = a.icon.split(':');
    if (kind === 'tier') {
      assert.ok(ITEM_BY_TIER[Number(value)], `${a.id}: tier ${value}`);
    } else {
      assert.equal(kind, 'ui', a.id);
      const svg = uiIcon(value);
      const inner = svg.replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '').trim();
      assert.ok(inner.length > 10, `${a.id}: пустая иконка ${value}`);
    }
  }
  assert.deepEqual(mk().achievements, []);
});

test('достижения: переводы title/desc и UI-ключи есть в RU и EN', () => {
  for (const lang of ['ru', 'en']) {
    setLang(lang);
    for (const a of ACHIEVEMENTS) {
      const tk = `ach.${a.id}.title`;
      const dk = `ach.${a.id}.desc`;
      assert.notEqual(t(tk), tk, `[${lang}] ${tk}`);
      assert.notEqual(t(dk), dk, `[${lang}] ${dk}`);
    }
    for (const k of ['ach.open', 'ach.title', 'ach.subtitle', 'ach.done', 'toast.achievement', 'toast.achievements']) {
      assert.notEqual(t(k), k, `[${lang}] ${k}`);
    }
  }
  setLang('ru');
});

test('первое слияние открывает достижение один раз и начисляет награду', () => {
  const s = mk();
  s.board[0] = { uid: s.nextUid++, tier: 1 };
  s.board[1] = { uid: s.nextUid++, tier: 1 };
  const r = tryMove(s, 0, 1, NOW);
  assert.deepEqual(r.achievements, [{ id: 'first_merge', reward: ACHIEVEMENT_BY_ID.first_merge.reward }]);
  const expected = Math.round(2) + MILESTONE_REWARDS[2] + ACHIEVEMENT_BY_ID.first_merge.reward;
  assert.equal(s.coins, expected);
  assert.equal(s.stats.coinsEarned, expected);
  assert.deepEqual(s.achievements, ['first_merge']);

  s.board[2] = { uid: s.nextUid++, tier: 1 };
  s.board[3] = { uid: s.nextUid++, tier: 1 };
  const r2 = tryMove(s, 2, 3, NOW);
  assert.deepEqual(r2.achievements, []);
  assert.equal(s.achievements.filter((id) => id === 'first_merge').length, 1);
});

test('достижение за 100 созданных предметов открывается на спавне', () => {
  const s = mk();
  s.stats.spawns = 99;
  const r = trySpawn(s, createRng(3), NOW);
  assert.equal(r.ok, true);
  assert.deepEqual(r.achievements.map((a) => a.id), ['spawns_100']);
  assert.equal(s.coins, ACHIEVEMENT_BY_ID.spawns_100.reward);
  assert.equal(s.stats.coinsEarned, ACHIEVEMENT_BY_ID.spawns_100.reward);
});

test('достижение за 50 продаж открывается в sellItem', () => {
  const s = mk();
  s.stats.sells = 49;
  s.board[5] = { uid: s.nextUid++, tier: 2 };
  const sale = sellItem(s, 5);
  assert.equal(sale.ok, true);
  assert.deepEqual(sale.achievements.map((a) => a.id), ['sells_50']);
  assert.equal(s.coins, sale.coins + ACHIEVEMENT_BY_ID.sells_50.reward);
});

test('сдача заказа открывает orders_10 и brain_5 одним действием', () => {
  const s = mk();
  s.stats.ordersDone = 9;
  s.brainLevel = 4;
  s.brainXp = brainXpNeed(4) - 4; // заказ даёт ровно 4 XP до 5-го уровня
  const order = s.orders[0];
  order.tier = 1;
  order.count = 1;
  order.reward = orderReward(1, 1);
  s.board[0] = { uid: s.nextUid++, tier: 1 };
  const r = claimOrder(s, order.id, NOW);
  assert.equal(r.ok, true);
  assert.equal(s.brainLevel, 5);
  const ids = r.achievements.map((a) => a.id);
  assert.ok(ids.includes('orders_10'), 'orders_10');
  assert.ok(ids.includes('brain_5'), 'brain_5');
  const achSum = r.achievements.reduce((sum, a) => sum + a.reward, 0);
  // Множитель монет берётся до повышения уровня мозга (уровень 4 → +15%)
  const baseOrderCoins = Math.round(orderReward(1, 1).coins * 1.15);
  const orderCoins = baseOrderCoins + 100 * (5 - 1);
  assert.equal(r.coins, orderCoins);
  assert.equal(s.coins, orderCoins + achSum);
  // Повторная проверка ничего не выдаёт
  assert.deepEqual(checkAchievements(s), []);
});

test('улучшение Дата-центра до 5 уровня открывает gen_5', () => {
  const s = mk();
  s.coins = 100_000;
  let r = null;
  for (let level = 2; level <= 5; level++) {
    r = upgradeGenerator(s, NOW);
    assert.equal(r.ok, true);
    if (level < 5) assert.deepEqual(r.achievements, []);
  }
  assert.equal(s.generatorLevel, 5);
  assert.deepEqual(r.achievements.map((a) => a.id), ['gen_5']);
  assert.ok(s.achievements.includes('gen_5'));
});

test('метрики и прогресс: время в игре, вехи и достижение по coinsEarned', () => {
  const s = mk();
  const timeAch = ACHIEVEMENT_BY_ID.time_30m;
  assert.equal(achievementValue(s, timeAch), 0);
  assert.equal(achievementProgress(s, timeAch), 0);
  s.stats.playSec = 60.4;
  assert.equal(achievementValue(s, timeAch), 60.4);
  assert.equal(achievementProgress(s, timeAch), 60.4);
  s.stats.playSec = 5000;
  assert.equal(achievementProgress(s, timeAch), timeAch.target);
  assert.deepEqual(checkAchievements(s).map((a) => a.id), ['time_30m']);
  assert.equal(s.coins, timeAch.reward);

  // Цепочка за тиры и вехи: coins_10k открывается после награды за singularity на втором проходе
  const s2 = mk();
  s2.maxTier = 12;
  s2.milestones = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
  s2.stats.coinsEarned = 5000;
  const unlocked = checkAchievements(s2);
  const ids = unlocked.map((a) => a.id);
  for (const id of ['tier_5', 'tier_8', 'tier_10', 'milestones_11', 'singularity', 'coins_10k']) {
    assert.ok(ids.includes(id), id);
  }
  const rewardSum = unlocked.reduce((sum, a) => sum + a.reward, 0);
  assert.equal(rewardSum, 100 + 500 + 1500 + 1000 + 3000 + 300);
  assert.equal(s2.coins, rewardSum);
  assert.equal(s2.stats.coinsEarned, 5000 + rewardSum);
  assert.equal(achievementValue(s2, ACHIEVEMENT_BY_ID.milestones_11), 11);
  assert.deepEqual(checkAchievements(s2), []);
});

test('миграция сохранения: старые сейвы получают выполненные достижения без ретро-награды', () => {
  const s = sanitizeState({
    coins: 40, energy: 10, maxTier: 6, generatorLevel: 5, brainLevel: 5,
    stats: { merges: 1, ordersDone: 10, adsWatched: 10 },
  }, NOW, createRng(5));
  assert.deepEqual(s.achievements, ['first_merge', 'orders_10', 'brain_5', 'tier_5', 'ads_10', 'gen_5']);
  assert.equal(s.coins, 40);
  assert.equal(s.stats.coinsEarned, 40);
  // Следующая проверка не выдаёт уже зачтённые достижения и не платит ретро-награды
  assert.deepEqual(checkAchievements(s), []);
  assert.equal(s.coins, 40);
});

test('санитизация achievements: дубли и мусор отбрасываются, недостающие не выдаются на загрузке', () => {
  const s = sanitizeState({
    coins: 5, maxTier: 12, stats: { merges: 500 },
    achievements: ['first_merge', 'first_merge', 'unknown', 42, null, 'tier_5'],
  }, NOW, createRng(6));
  assert.equal(s.maxTier, 12);
  assert.deepEqual(s.achievements, ['first_merge', 'tier_5']);
  const unlocked = checkAchievements(s);
  const ids = unlocked.map((a) => a.id);
  assert.ok(ids.includes('merges_100'));
  assert.ok(ids.includes('tier_8'));
  assert.ok(ids.includes('tier_10'));
  assert.ok(ids.includes('milestones_11'));
  assert.ok(ids.includes('singularity'));
  assert.ok(!ids.includes('first_merge'));
  assert.equal(s.achievements.filter((id) => id === 'first_merge').length, 1);
});
