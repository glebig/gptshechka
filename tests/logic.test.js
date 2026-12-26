import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createInitialState, createRng, applyEnergyRegen, energyNextInMs, addEnergy, consumeEnergy,
  buyEnergy, grantAdEnergy, addXp, rollSpawnTier, upgradeGenerator, trySpawn, tryMove, sellItem,
  makeOrder, createOrders, canFulfillOrder, claimOrder, doubleOrder, replaceOrder,
  expireClaimedOrders, sanitizeState, countTier, getFreeCells, getNextGeneratorLevel,
} from '../js/logic.js';
import {
  BOARD_SIZE, GEN_CELL, ENERGY_REGEN_MS, ENERGY_PACK_COST, MAX_TIER, BRAIN_MAX_LEVEL,
  ORDER_DOUBLE_WINDOW_MS, ORDER_SLOTS, brainXpNeed, brainCoinMult, generatorConfig,
  orderReward, brainLevelRewardCoins, GENERATOR_LEVELS, ITEMS, ITEM_BY_TIER,
  MILESTONE_REWARDS, ACHIEVEMENT_BY_ID,
} from '../js/config.js';

const NOW = 1_700_000_000_000;
const mk = (seed = 42) => createInitialState(NOW, createRng(seed));

test('стартовое состояние корректно', () => {
  const s = mk();
  assert.equal(s.board.length, BOARD_SIZE);
  assert.equal(s.board.filter(Boolean).length, 0);
  assert.equal(s.energy, 30);
  assert.equal(s.generatorLevel, 1);
  assert.equal(s.brainLevel, 1);
  assert.equal(s.orders.length, ORDER_SLOTS);
  assert.ok(s.orders.every((o) => o.status === 'active' && o.tier >= 1 && o.count >= 1));
  assert.ok(s.orders.every((o) => o.reward.coins > 0 && o.reward.xp > 0));
  assert.equal(GEN_CELL, 17);
  assert.equal(getFreeCells(s).length, BOARD_SIZE - 1);
});

test('регенерация энергии по таймстампам', () => {
  const s = mk();
  s.energy = 10;
  s.lastEnergyTs = NOW;
  applyEnergyRegen(s, NOW + ENERGY_REGEN_MS * 3 + 500);
  assert.equal(s.energy, 13);
  assert.equal(s.lastEnergyTs, NOW + ENERGY_REGEN_MS * 3);
  assert.equal(energyNextInMs(s, NOW + ENERGY_REGEN_MS * 3 + 500), ENERGY_REGEN_MS - 500);
  // Догоняем до максимума
  applyEnergyRegen(s, NOW + ENERGY_REGEN_MS * 100);
  assert.equal(s.energy, 30);
  assert.equal(energyNextInMs(s, NOW + ENERGY_REGEN_MS * 100), 0);
  const r = applyEnergyRegen(s, NOW + ENERGY_REGEN_MS * 200);
  assert.equal(r.gained, 0);
  assert.equal(s.energy, 30);
  assert.equal(s.lastEnergyTs, NOW + ENERGY_REGEN_MS * 200);
});

test('трата энергии запускает таймер только если энергия была полной', () => {
  const s = mk();
  s.energy = 30;
  s.lastEnergyTs = NOW - 5000;
  consumeEnergy(s, 1, NOW);
  assert.equal(s.energy, 29);
  assert.equal(s.lastEnergyTs, NOW);

  s.lastEnergyTs = NOW - 6000;
  consumeEnergy(s, 1, NOW);
  assert.equal(s.energy, 28);
  assert.equal(s.lastEnergyTs, NOW - 6000);
});

test('покупка и реклама энергии', () => {
  const s = mk();
  s.coins = 100;
  s.energy = 25;
  const r = buyEnergy(s, NOW);
  assert.equal(r.ok, true);
  assert.equal(s.coins, 100 - ENERGY_PACK_COST);
  assert.equal(s.energy, 30); // 25 + 10, ограничено максимумом
  assert.equal(buyEnergy(s, NOW).reason, 'full');
  s.energy = 5;
  s.coins = 0;
  assert.equal(buyEnergy(s, NOW).reason, 'coins');
  const gained = grantAdEnergy(s, NOW);
  assert.equal(gained, 10);
  assert.equal(s.energy, 15);
});

test('спавн: расход энергии, размещение на свободной клетке, не на генераторе', () => {
  const s = mk();
  const rng = createRng(7);
  for (let i = 0; i < 10; i++) {
    const r = trySpawn(s, rng, NOW + i);
    assert.equal(r.ok, true);
    assert.equal(s.board[r.cell].tier, r.tier);
    assert.notEqual(r.cell, GEN_CELL);
    assert.equal(r.tier, 1); // на 1 уровне генератора выпадают только биты
  }
  assert.equal(s.energy, 20);
  assert.equal(s.board.filter(Boolean).length, 10);
  assert.equal(s.tutorial, 1);
});

test('спавн: нет энергии и полное поле', () => {
  const s = mk();
  s.energy = 0;
  const rng = createRng(1);
  assert.deepEqual(trySpawn(s, rng, NOW), { ok: false, reason: 'energy' });
  s.energy = 100;
  for (let i = 0; i < BOARD_SIZE; i++) {
    if (i !== GEN_CELL) s.board[i] = { uid: s.nextUid++, tier: 1 };
  }
  s.energy = 10;
  assert.deepEqual(trySpawn(s, rng, NOW), { ok: false, reason: 'full' });
  assert.equal(s.energy, 10); // энергия не списана
});

test('распределение уровней генератора', () => {
  const rng = createRng(123);
  const counts = { 1: 0, 2: 0, 3: 0 };
  const N = 20000;
  for (let i = 0; i < N; i++) counts[rollSpawnTier(5, rng)]++;
  const weights = generatorConfig(5).weights;
  assert.ok(Math.abs(counts[1] / N - weights[1]) < 0.02);
  assert.ok(Math.abs(counts[2] / N - weights[2]) < 0.02);
  assert.ok(Math.abs(counts[3] / N - weights[3]) < 0.02);
  // На 1 уровне — всегда 1
  for (let i = 0; i < 50; i++) assert.equal(rollSpawnTier(1, rng), 1);
});

test('перемещение на пустую клетку и обмен предметов', () => {
  const s = mk();
  s.board[0] = { uid: 1, tier: 1 };
  s.board[1] = { uid: 2, tier: 2 };
  const mv = tryMove(s, 0, 5, NOW);
  assert.equal(mv.action, 'move');
  assert.equal(s.board[5].uid, 1);
  assert.equal(s.board[0], null);
  const sw = tryMove(s, 5, 1, NOW);
  assert.equal(sw.action, 'swap');
  assert.equal(s.board[1].uid, 1);
  assert.equal(s.board[5].uid, 2);
  // нельзя двигать в клетку генератора
  assert.equal(tryMove(s, 1, GEN_CELL, NOW).ok, false);
});

test('слияние: награды, опыт, обновление maxTier', () => {
  const s = mk();
  s.board[0] = { uid: 1, tier: 1 };
  s.board[1] = { uid: 2, tier: 1 };
  const r = tryMove(s, 0, 1, NOW);
  assert.equal(r.action, 'merge');
  assert.equal(r.newTier, 2);
  assert.equal(s.board[1].tier, 2);
  assert.equal(s.board[0], null);
  assert.equal(r.coins, 2);
  assert.equal(r.xp, 1);
  // 2 монеты за слияние + 10 за веху тира 2 + 10 за достижение «Первый шаг»
  assert.deepEqual(r.achievements, [{ id: 'first_merge', reward: ACHIEVEMENT_BY_ID.first_merge.reward }]);
  assert.equal(s.coins, 2 + MILESTONE_REWARDS[2] + ACHIEVEMENT_BY_ID.first_merge.reward);
  assert.equal(s.brainXp, 1);
  assert.equal(s.maxTier, 2);
  assert.equal(s.stats.merges, 1);
  assert.equal(s.tutorial, 2);
});

test('слияние максимального уровня запрещено', () => {
  const s = mk();
  s.board[3] = { uid: 1, tier: MAX_TIER };
  s.board[4] = { uid: 2, tier: MAX_TIER };
  const r = tryMove(s, 3, 4, NOW);
  assert.equal(r.ok, false);
  assert.equal(r.reason, 'max');
  assert.equal(s.board[3].tier, MAX_TIER);
});

test('бонус мозга увеличивает монеты за слияние и продажу', () => {
  const s = mk();
  s.brainLevel = 5; // +20%
  s.board[0] = { uid: 1, tier: 5 };
  s.board[1] = { uid: 2, tier: 5 };
  const r = tryMove(s, 0, 1, NOW); // слияние создаёт «Нейрон» (6 тир, mergeCoins = 90)
  assert.equal(s.board[1].tier, 6);
  assert.equal(r.mergeCoins, Math.round(ITEM_BY_TIER[6].mergeCoins * 1.2)); // 108
  assert.equal(r.coins, r.mergeCoins); // уровень мозга не повысился
  const coinsBefore = s.coins;
  s.board[2] = { uid: 3, tier: 4 };
  const sold = sellItem(s, 2);
  assert.equal(sold.coins, Math.round(20 * 1.2));
  assert.equal(s.coins, coinsBefore + sold.coins);
  assert.equal(s.board[2], null);
  assert.equal(brainCoinMult(5), 1.2);
});

test('повышение уровня мозга: награда, полная энергия, несколько уровней сразу', () => {
  const s = mk();
  s.energy = 3;
  s.board[0] = { uid: 1, tier: 1 };
  s.board[1] = { uid: 2, tier: 1 };
  // need(1) = 60, слияние даёт 1 xp — недостаточно
  tryMove(s, 0, 1, NOW);
  assert.equal(s.brainLevel, 1);
  assert.equal(s.brainXp, 1);

  const need1 = brainXpNeed(1);
  const need2 = brainXpNeed(2);
  const levels = addXp(s, need1 - 1 + need2 + 5, NOW);
  assert.equal(levels.length, 2);
  assert.equal(s.brainLevel, 3);
  assert.equal(s.brainXp, 5);
  assert.equal(levels[0].coins, brainLevelRewardCoins(2));
  assert.equal(levels[1].coins, brainLevelRewardCoins(3));
  assert.equal(s.energy, 30); // энергия восстановлена
});

test('мозг не превышает максимальный уровень', () => {
  const s = mk();
  const levels = addXp(s, 10_000_000, NOW);
  assert.equal(s.brainLevel, BRAIN_MAX_LEVEL);
  assert.equal(s.brainXp, 0);
  assert.equal(levels.length, BRAIN_MAX_LEVEL - 1);
});

test('улучшение генератора', () => {
  const s = mk();
  const next = getNextGeneratorLevel(s);
  assert.equal(next.level, 2);
  assert.equal(next.upgradeCost, GENERATOR_LEVELS[1].upgradeCost);
  assert.equal(upgradeGenerator(s, NOW).reason, 'coins');
  s.coins = 10_000;
  const r = upgradeGenerator(s, NOW);
  assert.equal(r.ok, true);
  assert.equal(s.generatorLevel, 2);
  assert.equal(s.coins, 10_000 - next.upgradeCost);
  assert.equal(generatorConfig(s.generatorLevel).maxEnergy, 35);
  // до максимума
  while (getNextGeneratorLevel(s)) {
    s.coins += getNextGeneratorLevel(s).upgradeCost;
    assert.equal(upgradeGenerator(s, NOW).ok, true);
  }
  assert.equal(s.generatorLevel, 5);
  assert.equal(upgradeGenerator(s, NOW).reason, 'max');
  assert.equal(getNextGeneratorLevel(s), null);
});

test('заказы: генерация в пределах открытых уровней и адекватная награда', () => {
  const rng = createRng(99);
  const s = mk();
  s.maxTier = 1;
  for (let i = 0; i < 200; i++) {
    const o = makeOrder(s, rng, NOW);
    assert.equal(o.tier, 1);
    assert.ok(o.count >= 1 && o.count <= 3);
    assert.deepEqual(o.reward, orderReward(1, o.count));
  }
  s.maxTier = 6;
  const seen = new Set();
  for (let i = 0; i < 500; i++) {
    const o = makeOrder(s, rng, NOW);
    assert.ok(o.tier >= 4 && o.tier <= 6, 'тир заказа в диапазоне maxTier-2..maxTier');
    seen.add(o.tier);
  }
  assert.equal(seen.size, 3);
  s.maxTier = 12;
  for (let i = 0; i < 100; i++) assert.ok(makeOrder(s, rng, NOW).tier <= 10);
});

test('сдача заказа: списание предметов, награда, окно удвоения', () => {
  const s = mk();
  s.orders = createOrders(s, createRng(5), NOW);
  const order = s.orders[0];
  // подготовим нужное количество предметов + лишний
  for (let i = 0; i < order.count; i++) s.board[i] = { uid: s.nextUid++, tier: order.tier };
  s.board[20] = { uid: s.nextUid++, tier: order.tier };
  assert.equal(canFulfillOrder(s, order), true);
  const coinsBefore = s.coins;
  const r = claimOrder(s, order.id, NOW);
  assert.equal(r.ok, true);
  assert.equal(countTier(s, order.tier), 1); // лишний предмет остался
  assert.equal(r.xp, order.reward.xp);
  assert.equal(s.coins, coinsBefore + r.coins);
  assert.equal(order.status, 'claimed');
  assert.equal(s.stats.ordersDone, 1);
  assert.equal(canFulfillOrder(s, order), false);
  assert.equal(claimOrder(s, order.id, NOW).ok, false);

  // Удвоение
  const coinsBeforeDouble = s.coins;
  const d = doubleOrder(s, order.id, createRng(6), NOW + 1000);
  assert.equal(d.ok, true);
  assert.equal(s.coins, coinsBeforeDouble + d.coins);
  assert.equal(s.orders[0].status, 'active');
  assert.notEqual(s.orders[0].id, order.id);
  // Повторно удвоить нельзя
  assert.equal(doubleOrder(s, order.id, createRng(6), NOW + 2000).ok, false);
});

test('заказ нельзя сдать без нужного количества предметов', () => {
  const s = mk();
  const order = s.orders[0];
  s.board[0] = { uid: s.nextUid++, tier: order.tier };
  if (order.count > 1) {
    // не хватает
    assert.equal(claimOrder(s, order.id, NOW).ok, false);
  }
  assert.equal(claimOrder(s, 999999, NOW).reason, 'missing');
});

test('истечение окна удвоения и ручная замена заказа', () => {
  const s = mk();
  const rng = createRng(11);
  const order = s.orders[0];
  for (let i = 0; i < order.count; i++) s.board[i] = { uid: s.nextUid++, tier: order.tier };
  claimOrder(s, order.id, NOW);
  assert.equal(expireClaimedOrders(s, rng, NOW + ORDER_DOUBLE_WINDOW_MS - 1).length, 0);
  const replaced = expireClaimedOrders(s, rng, NOW + ORDER_DOUBLE_WINDOW_MS);
  assert.equal(replaced.length, 1);
  assert.equal(s.orders[0].status, 'active');
  assert.equal(s.orders[0].id, replaced[0].newOrder.id);

  const oldId = s.orders[1].id;
  const rr = replaceOrder(s, oldId, rng, NOW, 'manual');
  assert.equal(rr.ok, true);
  assert.notEqual(s.orders[1].id, oldId);
});

test('заказ с несколькими предметами списывает именно нужный тир', () => {
  const s = mk();
  const order = s.orders[0];
  order.tier = 3;
  order.count = 2;
  order.reward = orderReward(3, 2);
  s.board[10] = { uid: 1, tier: 3 };
  s.board[11] = { uid: 2, tier: 3 };
  s.board[12] = { uid: 3, tier: 3 };
  s.board[13] = { uid: 4, tier: 4 };
  const r = claimOrder(s, order.id, NOW);
  assert.equal(r.ok, true);
  assert.equal(countTier(s, 3), 1);
  assert.equal(countTier(s, 4), 1);
  assert.equal(r.consumed.length, 2);
});

test('санитизация сохранения: мусор, дубли, неверные размеры', () => {
  const rng = createRng(3);
  assert.equal(sanitizeState(null, NOW, rng), null);
  assert.equal(sanitizeState('junk', NOW, rng), null);
  const rawBoard = new Array(BOARD_SIZE).fill(null);
  rawBoard[0] = { uid: 1, tier: 2 };
  rawBoard[1] = { uid: 1, tier: 2 }; // дубль uid
  rawBoard[2] = { tier: 99 }; // несуществующий тир — отбрасываем
  rawBoard[17] = { uid: 4, tier: 7 }; // клетка генератора — предмет не допускается
  rawBoard[18] = { uid: 5, tier: 4 };
  const s = sanitizeState({
    coins: -50, energy: 9999, generatorLevel: 99, brainLevel: 0, brainXp: -5, maxTier: 100,
    board: rawBoard,
    orders: [{ id: 1, tier: 3, count: 2, status: 'claimed', granted: { coins: 50, xp: 5 } }, { id: 1, tier: -1 }],
    stats: { merges: 4, spawns: 'oops' },
    settings: { sound: false },
    updatedAt: NOW - 1000,
  }, NOW, rng);
  assert.equal(s.coins, 0);
  assert.equal(s.energy, 50);
  assert.equal(s.generatorLevel, 5);
  assert.equal(s.brainLevel, 1);
  assert.equal(s.brainXp, 0);
  assert.equal(s.maxTier, 12);
  assert.equal(s.board[17], null); // генератор не может быть предметом
  assert.equal(s.board[0].tier, 2);
  assert.equal(s.board[1].tier, 2);
  assert.notEqual(s.board[0].uid, s.board[1].uid);
  assert.equal(s.board[2], null);
  assert.equal(s.board[18].tier, 4);
  assert.equal(s.orders.length, ORDER_SLOTS);
  assert.equal(s.orders[0].status, 'claimed');
  assert.equal(s.orders[0].granted.coins, 50);
  assert.equal(s.orders[1].status, 'active');
  assert.equal(new Set(s.orders.map((o) => o.id)).size, ORDER_SLOTS);
  assert.equal(s.stats.merges, 4);
  assert.equal(s.stats.spawns, 0);
  assert.equal(s.settings.sound, false);
  assert.ok(s.nextUid > 5);
});

test('целостность таблицы предметов', () => {
  assert.equal(ITEMS.length, 12);
  for (let i = 0; i < ITEMS.length; i++) {
    const it = ITEMS[i];
    assert.equal(it.tier, i + 1);
    assert.ok(it.sell > 0);
    assert.ok(it.nameRu && it.nameEn && it.descRu && it.descEn);
    if (i > 0) {
      assert.ok(it.sell > ITEMS[i - 1].sell);
      assert.equal(it.mergeXp, it.tier - 1);
    }
  }
});

test('детерминированность PRNG', () => {
  const a = createRng(42);
  const b = createRng(42);
  for (let i = 0; i < 20; i++) assert.equal(a(), b());
});
