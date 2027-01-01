#!/usr/bin/env node
/**
 * Экспортирует баланс из js/config.js в docs/balance.json (единый JSON для геймдизайна и проверок).
 * Запуск: npm run balance
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  VERSION, SAVE_KEY, BOARD_COLS, BOARD_ROWS, BOARD_SIZE, GEN_CELL,
  ENERGY_REGEN_MS, ENERGY_PER_AD, ENERGY_PACK_SIZE, ENERGY_PACK_COST,
  BRAIN_MAX_LEVEL, brainXpNeed, brainCoinMult, brainLevelRewardCoins,
  ITEMS, MAX_TIER, GENERATOR_LEVELS, MAX_GENERATOR_LEVEL,
  ORDER_SLOTS, ORDER_DOUBLE_WINDOW_MS, ORDER_REWARD_MULT, ORDER_REWARD_FLAT, ORDER_MAX_TIER,
  START_COINS, START_ENERGY, FULLSCREEN_AD_COOLDOWN_MS, FULLSCREEN_AD_MIN_SESSION_MS,
  LEADERBOARD_NAME, SAVE_FLUSH_DEBOUNCE_MS, generatorConfig, ITEM_BY_TIER,
  MILESTONE_REWARDS, MILESTONE_TIERS, ACHIEVEMENTS, DAILY_REWARDS, DAILY_CYCLE_DAYS,
  PRESTIGE_MIN_BRAIN_LEVEL, PRESTIGE_LEVELS_PER_POINT, PRESTIGE_COIN_BONUS_PER_POINT,
  LUCKY_EVERY, LUCKY_COIN_BONUS, LUCKY_ENERGY_BONUS, RETURN_THRESHOLD_MS,
  MASCOT_STAGE_LEVELS, MASCOT_STAGES,
} from '../js/config.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const brainTable = [];
for (let level = 1; level < BRAIN_MAX_LEVEL; level++) {
  brainTable.push({
    level,
    xpToNext: brainXpNeed(level),
    coinBonusPct: Math.round((brainCoinMult(level) - 1) * 100),
    nextLevelRewardCoins: brainLevelRewardCoins(level + 1),
  });
}

const generatorTable = GENERATOR_LEVELS.map((g) => ({
  level: g.level,
  maxEnergy: g.maxEnergy,
  upgradeCost: g.upgradeCost,
  spawnWeightsPct: Object.fromEntries(
    Object.entries(g.weights).map(([tier, w]) => [
      `tier${tier}`,
      { nameRu: ITEM_BY_TIER[Number(tier)].nameRu, nameEn: ITEM_BY_TIER[Number(tier)].nameEn, pct: Math.round(w * 1000) / 10 },
    ]),
  ),
}));

const ordersTable = [];
for (let tier = 1; tier <= ORDER_MAX_TIER; tier++) {
  const row = { tier, nameRu: ITEM_BY_TIER[tier].nameRu, countWeights: {}, rewards: {} };
  if (tier === 1) row.countWeights = { 1: 0.25, 2: 0.5, 3: 0.25 };
  else if (tier === 2) row.countWeights = { 1: 0.55, 2: 0.45 };
  else if (tier <= 4) row.countWeights = { 1: 0.75, 2: 0.25 };
  else row.countWeights = { 1: 1 };
  for (const c of Object.keys(row.countWeights)) {
    const count = Number(c);
    row.rewards[count] = {
      coins: Math.round(count * ITEM_BY_TIER[tier].sell * ORDER_REWARD_MULT + ORDER_REWARD_FLAT),
      xp: count * tier * 2 + 2,
    };
  }
  ordersTable.push(row);
}

const balance = {
  meta: {
    gameRu: 'НейроЭволюция',
    gameEn: 'NeuroEvolution',
    saveVersion: VERSION,
    source: 'js/config.js',
    exportedBy: 'tools/export-balance.mjs',
  },
  board: { cols: BOARD_COLS, rows: BOARD_ROWS, size: BOARD_SIZE, generatorCell: GEN_CELL },
  energy: {
    start: START_ENERGY,
    regenMs: ENERGY_REGEN_MS,
    perAd: ENERGY_PER_AD,
    packSize: ENERGY_PACK_SIZE,
    packCostCoins: ENERGY_PACK_COST,
  },
  brain: {
    maxLevel: BRAIN_MAX_LEVEL,
    xpNeedFormula: 'round(60 * level^1.35 / 5) * 5',
    coinBonusFormula: '1 + 0.05 * (level - 1)',
    levelUpRewardFormula: '100 * (level - 1) coins + full energy',
    table: brainTable,
  },
  items: ITEMS.map((it) => ({
    tier: it.tier, id: it.id, nameRu: it.nameRu, nameEn: it.nameEn,
    sell: it.sell, mergeCoins: it.mergeCoins, mergeXp: it.mergeXp,
    color: it.color, color2: it.color2, descRu: it.descRu, descEn: it.descEn,
  })),
  maxTier: MAX_TIER,
  milestones: {
    note: 'Разовая награда за первое открытие тира; тир 1 доступен с начала, вехи идут со 2-го по 12-й.',
    tiers: MILESTONE_TIERS,
    totalCoins: MILESTONE_TIERS.reduce((sum, tier) => sum + MILESTONE_REWARDS[tier], 0),
    rewards: MILESTONE_TIERS.map((tier) => ({
      tier,
      nameRu: ITEM_BY_TIER[tier].nameRu,
      nameEn: ITEM_BY_TIER[tier].nameEn,
      coins: MILESTONE_REWARDS[tier],
    })),
  },
  stats: {
    saveFields: ['stats.merges', 'stats.spawns', 'stats.sells', 'stats.ordersDone', 'stats.adsWatched', 'stats.singularity', 'stats.playSec', 'stats.coinsEarned', 'stats.bestBrainLevel'],
    milestoneSaveField: 'milestones (массив открытых вех 2..12)',
    achievementSaveField: 'achievements (массив id открытых достижений)',
  },
  achievements: {
    note: 'Разовые награды монетами за выполнение условий; у старых сохранений выполненные достижения засчитываются без ретро-выплаты.',
    count: ACHIEVEMENTS.length,
    totalCoins: ACHIEVEMENTS.reduce((sum, a) => sum + a.reward, 0),
    list: ACHIEVEMENTS.map((a) => ({ id: a.id, metric: a.metric, target: a.target, reward: a.reward, icon: a.icon })),
  },
  daily: {
    note: 'Награда раз в местные сутки; серия растёт при ежедневном получении и сбрасывается при пропуске дня. После 7-го дня цикл начинается заново.',
    cycleDays: DAILY_CYCLE_DAYS,
    rewards: DAILY_REWARDS.map((coins, i) => ({ day: i + 1, coins })),
    totalCycleCoins: DAILY_REWARDS.reduce((sum, n) => sum + n, 0),
    saveField: 'daily: { lastClaim: YYYY-MM-DD | null, streak }',
  },
  prestige: {
    note: 'Перезапуск забега с 8 уровня ИИ-мозга за постоянные очки престижа; каждое очко даёт +10% к монетам, множитель перемножается с бонусом мозга.',
    minBrainLevel: PRESTIGE_MIN_BRAIN_LEVEL,
    levelsPerPoint: PRESTIGE_LEVELS_PER_POINT,
    coinBonusPerPointPct: Math.round(PRESTIGE_COIN_BONUS_PER_POINT * 100),
    gainFormula: 'brainLevel < 8 ? 0 : floor((brainLevel - 8) / 4) + 1',
    coinMultiplierFormula: 'round4(brainCoinMult(level) * (1 + 0.1 * prestige.points))',
    gainExamples: [8, 12, 16, 20].map((level) => ({
      brainLevel: level,
      points: Math.floor((level - PRESTIGE_MIN_BRAIN_LEVEL) / PRESTIGE_LEVELS_PER_POINT) + 1,
    })),
    resetsRun: ['coins', 'generatorLevel', 'brainLevel', 'brainXp', 'runMaxTier', 'board', 'orders', 'energy'],
    keepsMeta: ['prestige', 'maxTier', 'milestones', 'achievements', 'achSeen', 'stats', 'daily', 'tutorial', 'settings'],
    saveField: 'prestige: { points, runs }; stats.bestBrainLevel; runMaxTier',
  },
  generator: { levels: generatorTable, maxLevel: MAX_GENERATOR_LEVEL },
  orders: {
    slots: ORDER_SLOTS,
    doubleWindowMs: ORDER_DOUBLE_WINDOW_MS,
    rewardMult: ORDER_REWARD_MULT,
    rewardFlat: ORDER_REWARD_FLAT,
    maxTier: ORDER_MAX_TIER,
    tierWeightsWithinTop3: 'top: 0.5, top-1: 0.3, top-2: 0.2',
    topTierSource: 'до первого престижа — max(maxTier, runMaxTier); после — runMaxTier',
    table: ordersTable,
  },
  retention: {
    luckyMerge: {
      note: 'Каждое N-е слияние даёт бонус монетами и +1 энергией (энергия только если шкала не полна).',
      every: LUCKY_EVERY,
      coinBonus: LUCKY_COIN_BONUS,
      energyBonus: LUCKY_ENERGY_BONUS,
      expectedCoinsPerMerge: Math.round((LUCKY_COIN_BONUS / LUCKY_EVERY) * 100) / 100,
    },
    returnSummaryThresholdMs: RETURN_THRESHOLD_MS,
    returnSummaryNote: 'После отсутствия ≥30 минут показывается сводка «Пока тебя не было» (энергия, готовые заказы, цель).',
    mascot: {
      name: 'Битик',
      stages: MASCOT_STAGES,
      stageBrainLevels: MASCOT_STAGE_LEVELS,
      speechThrottleMs: 40_000,
    },
    saveFields: ['achSeen (массив id просмотренных достижений)', 'lastSeenAt (timestamp последнего присутствия)'],
  },
  ads: {
    fullscreenCooldownMs: FULLSCREEN_AD_COOLDOWN_MS,
    fullscreenMinSessionMs: FULLSCREEN_AD_MIN_SESSION_MS,
    rewardedPlacements: [
      { id: 'energy', reward: `+${ENERGY_PER_AD} энергии` },
      { id: 'doubleOrder', reward: '×2 награда сданного заказа (окно 25 с)' },
    ],
    fullscreenPlacement: 'Закрытие окна повышения уровня ИИ-мозга (кнопка «Продолжить»)',
  },
  sdk: {
    saveKey: SAVE_KEY,
    cloudFlushDebounceMs: SAVE_FLUSH_DEBOUNCE_MS,
    leaderboardName: LEADERBOARD_NAME,
    leaderboardScore: 'max(state.brainLevel, state.stats.bestBrainLevel)',
  },
};

const out = path.join(ROOT, 'docs', 'balance.json');
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, JSON.stringify(balance, null, 2) + '\n', 'utf8');
console.log(`docs/balance.json обновлён: ${balance.items.length} предметов, ${balance.generator.levels.length} уровней генератора, ${brainTable.length} строк таблицы мозга.`);
