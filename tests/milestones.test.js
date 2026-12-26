import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createInitialState, createRng, tryMove, trySpawn, sellItem, claimOrder, doubleOrder,
  buyEnergy, upgradeGenerator, addXp, grantMilestones, sanitizeState, earnCoins,
} from '../js/logic.js';
import {
  BOARD_SIZE, MAX_TIER, MILESTONE_TIERS, MILESTONE_REWARDS, milestoneReward,
  brainXpNeed, brainCoinMult, orderReward, generatorConfig, ACHIEVEMENT_BY_ID,
} from '../js/config.js';

const NOW = 1_700_000_000_000;
const mk = (seed = 42) => createInitialState(NOW, createRng(seed));

test('вехи: конфиг покрывает тиры 2–12 положительными наградами', () => {
  assert.deepEqual(MILESTONE_TIERS, [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
  assert.equal(milestoneReward(1), 0);
  for (const tier of MILESTONE_TIERS) {
    assert.ok(Number.isInteger(MILESTONE_REWARDS[tier]) && MILESTONE_REWARDS[tier] > 0, `tier ${tier}`);
  }
});

test('первое открытие тира даёт веху один раз (+монеты и coinsEarned)', () => {
  const s = mk();
  assert.deepEqual(s.milestones, []);
  assert.equal(s.stats.coinsEarned, 0);
  // Два Бита → Транзистор (тир 2)
  s.board[0] = { uid: s.nextUid++, tier: 1 };
  s.board[1] = { uid: s.nextUid++, tier: 1 };
  const r = tryMove(s, 0, 1, NOW);
  assert.equal(r.ok, true);
  assert.equal(r.newTier, 2);
  assert.deepEqual(r.milestones, [{ tier: 2, coins: MILESTONE_REWARDS[2] }]);
  assert.deepEqual(s.milestones, [2]);
  const mergeCoins = Math.round(2 * brainCoinMult(1));
  const achCoins = ACHIEVEMENT_BY_ID.first_merge.reward;
  assert.equal(r.mergeCoins, mergeCoins);
  assert.deepEqual(r.achievements, [{ id: 'first_merge', reward: achCoins }]);
  assert.equal(s.coins, mergeCoins + MILESTONE_REWARDS[2] + achCoins);
  assert.equal(s.stats.coinsEarned, mergeCoins + MILESTONE_REWARDS[2] + achCoins);

  // Второе слияние в тот же тир — без повторной вехи и без повторного достижения
  s.board[2] = { uid: s.nextUid++, tier: 1 };
  s.board[3] = { uid: s.nextUid++, tier: 1 };
  const r2 = tryMove(s, 2, 3, NOW);
  assert.equal(r2.ok, true);
  assert.deepEqual(r2.milestones, []);
  assert.deepEqual(r2.achievements, []);
  assert.deepEqual(s.milestones, [2]);
  assert.equal(s.coins, mergeCoins * 2 + MILESTONE_REWARDS[2] + achCoins);
  assert.equal(s.stats.coinsEarned, mergeCoins * 2 + MILESTONE_REWARDS[2] + achCoins);
});

test('веха за тир 12 выдаётся при создании Сингулярности', () => {
  const s = mk();
  s.maxTier = 11;
  s.milestones = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
  s.board[0] = { uid: s.nextUid++, tier: 11 };
  s.board[1] = { uid: s.nextUid++, tier: 11 };
  const before = s.coins;
  const r = tryMove(s, 0, 1, NOW);
  assert.equal(r.ok, true);
  assert.equal(r.newTier, MAX_TIER);
  assert.deepEqual(r.milestones, [{ tier: 12, coins: MILESTONE_REWARDS[12] }]);
  assert.ok(s.milestones.includes(12));
  assert.equal(s.milestones.length, 11);
  assert.equal(s.stats.singularity, 1);
  const achIds = r.achievements.map((a) => a.id);
  for (const id of ['first_merge', 'tier_5', 'tier_8', 'tier_10', 'coins_10k', 'milestones_11', 'singularity']) {
    assert.ok(achIds.includes(id), id);
  }
  const achCoins = r.achievements.reduce((sum, a) => sum + a.reward, 0);
  assert.equal(s.coins, before + r.mergeCoins + MILESTONE_REWARDS[12] + achCoins);
});

test('веха за тир 2 при первом спавне с прокачанного генератора', () => {
  const s = mk();
  s.generatorLevel = 2;
  const w = generatorConfig(2).weights;
  // rng = 0.9 попадает в диапазон тира 2 (0.85..1.0)
  assert.ok(0.9 > w[1]);
  const rng = () => 0.9;
  const r = trySpawn(s, rng, NOW);
  assert.equal(r.ok, true);
  assert.equal(r.tier, 2);
  assert.deepEqual(r.milestones, [{ tier: 2, coins: MILESTONE_REWARDS[2] }]);
  assert.equal(s.maxTier, 2);
  assert.equal(s.coins, MILESTONE_REWARDS[2]);
  assert.equal(s.stats.coinsEarned, MILESTONE_REWARDS[2]);
});

test('grantMilestones идемпотентна и выдаёт все пропущенные вехи разом', () => {
  const s = mk();
  s.maxTier = 4;
  const g1 = grantMilestones(s);
  assert.deepEqual(g1.map((m) => m.tier), [2, 3, 4]);
  const total = MILESTONE_REWARDS[2] + MILESTONE_REWARDS[3] + MILESTONE_REWARDS[4];
  assert.equal(g1.reduce((sum, m) => sum + m.coins, 0), total);
  assert.deepEqual(s.milestones, [2, 3, 4]);
  const coins = s.coins;
  const g2 = grantMilestones(s);
  assert.deepEqual(g2, []);
  assert.equal(s.coins, coins);
  assert.equal(s.stats.coinsEarned, total);
});

test('статистика coinsEarned: доходы растут, траты не уменьшают', () => {
  const s = mk();
  // Уровень мозга: +100 монет
  const lv = addXp(s, brainXpNeed(1), NOW);
  assert.equal(lv.length, 1);
  assert.equal(s.stats.coinsEarned, 100);
  assert.equal(s.coins, 100);

  // Продажа
  s.board[5] = { uid: s.nextUid++, tier: 2 };
  const sale = sellItem(s, 5);
  assert.equal(sale.ok, true);
  const afterSale = s.stats.coinsEarned;
  assert.equal(afterSale, 100 + sale.coins);

  // Сдача заказа (без левел-апа: XP заказа 4 < порога уровня 2)
  const order = s.orders[0];
  order.tier = 1;
  order.count = 1;
  order.reward = orderReward(1, 1);
  s.board[6] = { uid: s.nextUid++, tier: 1 };
  const claim = claimOrder(s, order.id, NOW);
  assert.equal(claim.ok, true);
  assert.equal(claim.levels.length, 0);
  assert.equal(s.stats.coinsEarned, afterSale + claim.coins);

  // Удвоение заказа за рекламу
  const afterClaim = s.stats.coinsEarned;
  const dbl = doubleOrder(s, order.id, createRng(9), NOW + 1000);
  assert.equal(dbl.ok, true);
  assert.equal(s.stats.coinsEarned, afterClaim + dbl.coins);

  // Траты: покупка энергии и апгрейд генератора
  const earnedBeforeSpend = s.stats.coinsEarned;
  s.energy = 0;
  s.coins = 500;
  assert.equal(buyEnergy(s, NOW).ok, true);
  assert.equal(upgradeGenerator(s, NOW).ok, true);
  assert.equal(s.stats.coinsEarned, earnedBeforeSpend);
  assert.ok(s.coins < 500);

  // earnCoins игнорирует отрицательные и нулевые начисления
  const coins = s.coins;
  earnCoins(s, -10);
  earnCoins(s, 0);
  assert.equal(s.coins, coins);
  assert.equal(s.stats.coinsEarned, earnedBeforeSpend);
});

test('миграция сохранения: старые сейвы без milestones/coinsEarned не получают ретро-награду', () => {
  const s = sanitizeState({
    coins: 40, energy: 10, maxTier: 5,
    stats: { merges: 7, spawns: 3, playSec: 12.5 },
  }, NOW, createRng(5));
  assert.deepEqual(s.milestones, [2, 3, 4, 5]);
  assert.equal(s.coins, 40);
  assert.equal(s.stats.coinsEarned, 40);
  assert.equal(s.stats.merges, 7);
  assert.equal(s.stats.playSec, 12.5);
  // Первое же действие не выдаёт повторных вех за уже открытые тиры
  assert.deepEqual(grantMilestones(s), []);
  assert.equal(s.coins, 40);
});

test('санитизация milestones: дубли, мусор и тиры выше открытого отбрасываются', () => {
  const s = sanitizeState({
    coins: 5, maxTier: 4,
    milestones: [2, 2, 4, 5, 99, 1, 'x', null, 3.7],
    stats: { coinsEarned: 123 },
  }, NOW, createRng(6));
  assert.equal(s.maxTier, 4);
  assert.deepEqual(s.milestones, [2, 3, 4]);
  assert.equal(s.stats.coinsEarned, 123);
  assert.equal(s.board.length, BOARD_SIZE);
});
