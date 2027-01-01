/**
 * Чистая игровая логика «НейроЭволюции».
 * Никаких обращений к DOM / SDK — только состояние и функции его изменения.
 * Все функции, меняющие состояние, мутируют переданный объект state.
 */
import {
  VERSION, BOARD_SIZE, GEN_CELL, ENERGY_REGEN_MS, ENERGY_PACK_COST, ENERGY_PACK_SIZE, ENERGY_PER_AD,
  BRAIN_MAX_LEVEL, ITEM_BY_TIER, ITEMS, MAX_TIER, GENERATOR_LEVELS, MAX_GENERATOR_LEVEL, generatorConfig,
  brainXpNeed, brainCoinMult, brainLevelRewardCoins, ORDER_SLOTS, ORDER_DOUBLE_WINDOW_MS, ORDER_MAX_TIER,
  orderReward, START_COINS, START_ENERGY, milestoneReward, ACHIEVEMENTS, ACHIEVEMENT_BY_ID,
  DAILY_REWARDS, DAILY_CYCLE_DAYS,
  PRESTIGE_MIN_BRAIN_LEVEL, PRESTIGE_LEVELS_PER_POINT, PRESTIGE_COIN_BONUS_PER_POINT,
  LUCKY_EVERY, LUCKY_COIN_BONUS, LUCKY_ENERGY_BONUS, RETURN_THRESHOLD_MS,
  MASCOT_STAGE_LEVELS, MASCOT_STAGES,
} from './config.js';

/** @typedef {{ uid: number, tier: number }} CellItem */

export function createRng(seed) {
  // mulberry32 — быстрый детерминированный PRNG (удобно для тестов)
  let a = seed >>> 0;
  return function rng() {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function pickWeighted(weights, rng) {
  // weights: [[value, weight], ...]
  let total = 0;
  for (const w of weights) total += Math.max(0, w[1]);
  let r = rng() * total;
  for (const w of weights) {
    r -= Math.max(0, w[1]);
    if (r < 0) return w[0];
  }
  return weights[weights.length - 1][0];
}

// ─── Производные величины ────────────────────────────────────────────────────

/** Начисляет монеты и ведёт суммарный счётчик заработанного (для статистики и достижений). */
export function earnCoins(state, amount) {
  const n = Math.max(0, Math.floor(Number(amount) || 0));
  if (!n) return 0;
  state.coins += n;
  state.stats.coinsEarned = (state.stats.coinsEarned || 0) + n;
  return n;
}

/**
 * Выдаёт разовые награды за вехи впервые открытых тиров (2..MAX_TIER).
 * Возвращает список выданных вех: [{ tier, coins }].
 */
export function grantMilestones(state) {
  const granted = [];
  const top = Math.min(state.maxTier, MAX_TIER);
  for (let tier = 2; tier <= top; tier++) {
    if (state.milestones.includes(tier)) continue;
    const coins = milestoneReward(tier);
    if (!coins) continue;
    state.milestones.push(tier);
    earnCoins(state, coins);
    granted.push({ tier, coins });
  }
  if (granted.length > 1) state.milestones.sort((a, b) => a - b);
  return granted;
}

function achievementValueRaw(state, ach) {
  if (ach.metric === 'milestones') return (state.milestones || []).length;
  if (state.stats && typeof state.stats[ach.metric] === 'number') return state.stats[ach.metric];
  const v = state[ach.metric];
  return typeof v === 'number' ? v : 0;
}

/** Текущее значение метрики достижения (для прогресса в UI). */
export function achievementValue(state, ach) {
  return achievementValueRaw(state, ach);
}

/** Прогресс достижения: [0..target]. */
export function achievementProgress(state, ach) {
  return Math.min(ach.target, Math.max(0, achievementValueRaw(state, ach)));
}

/**
 * Проверяет все достижения и выдаёт награды за новые. Идемпотентна.
 * Повторяет проход, пока награды за монеты не откроют достижение по coinsEarned.
 * Возвращает список новых достижений: [{ id, reward }].
 */
export function checkAchievements(state) {
  if (!Array.isArray(state.achievements)) state.achievements = [];
  const unlocked = [];
  let changed = true;
  while (changed) {
    changed = false;
    for (const a of ACHIEVEMENTS) {
      if (state.achievements.includes(a.id)) continue;
      if (achievementValueRaw(state, a) < a.target) continue;
      state.achievements.push(a.id);
      earnCoins(state, a.reward);
      unlocked.push({ id: a.id, reward: a.reward });
      changed = true;
    }
  }
  return unlocked;
}

/** Сколько открытых достижений игрок ещё не видел в альбоме (для бейджа и ленты NEW). */
export function getUnseenAchievementsCount(state) {
  const seen = new Set(Array.isArray(state && state.achSeen) ? state.achSeen : []);
  return (state && Array.isArray(state.achievements) ? state.achievements : []).filter((id) => !seen.has(id)).length;
}

/** Помечает все текущие достижения просмотренными. Возвращает, сколько отмечено впервые. */
export function markAchievementsSeen(state) {
  if (!Array.isArray(state.achSeen)) state.achSeen = [];
  const seen = new Set(state.achSeen);
  let marked = 0;
  for (const id of state.achievements || []) {
    if (!seen.has(id) && ACHIEVEMENT_BY_ID[id]) {
      seen.add(id);
      state.achSeen.push(id);
      marked++;
    }
  }
  return marked;
}

/** Кольцо удачи: прогресс до следующего 10-го слияния и размер бонуса. */
export function getLuckyStatus(state) {
  const merges = Math.max(0, Math.floor(Number(state && state.stats && state.stats.merges) || 0));
  const progress = merges % LUCKY_EVERY;
  return {
    every: LUCKY_EVERY,
    merges,
    progress,
    remaining: LUCKY_EVERY - progress,
    bonusCoins: LUCKY_COIN_BONUS,
    bonusEnergy: LUCKY_ENERGY_BONUS,
  };
}

/** Порог «Пока тебя не было»: не меньше 30 минут отсутствия. */
export function shouldShowReturnSummary(awayMs) {
  return isFiniteNum(awayMs) && awayMs >= RETURN_THRESHOLD_MS;
}

/** Компактная сводка возвращения: восстановленная энергия, готовые заказы, прогресс к цели. */
export function getReturnSummary(state, awayMs, energyGained = 0) {
  const away = isFiniteNum(awayMs) ? Math.max(0, awayMs) : 0;
  return {
    show: shouldShowReturnSummary(away),
    awayMs: away,
    energyGained: Math.max(0, Math.floor(Number(energyGained) || 0)),
    energy: state.energy,
    maxEnergy: getMaxEnergy(state),
    readyOrders: getReadyOrdersCount(state),
    brainLevel: state.brainLevel,
    goal: nextGoal(state),
  };
}

/** Стадия эволюции маскота «Битик» (1..5) по уровню ИИ-мозга. */
export function getMascotStage(brainLevel) {
  const lvl = Number(brainLevel) || 1;
  let stage = 1;
  for (let i = 0; i < MASCOT_STAGE_LEVELS.length; i++) {
    if (lvl >= MASCOT_STAGE_LEVELS[i]) stage = i + 1;
  }
  return Math.min(MASCOT_STAGES, Math.max(1, stage));
}

/** Ближайшая незакрытая цель: достижение с минимальным остатком действий, затем следующая веха. */
export function nextGoal(state) {
  const unlocked = new Set(Array.isArray(state && state.achievements) ? state.achievements : []);
  let best = null;
  for (const a of ACHIEVEMENTS) {
    if (unlocked.has(a.id)) continue;
    const value = achievementValueRaw(state, a);
    const remaining = Math.max(0, a.target - value);
    if (!best || remaining < best.remaining) {
      best = {
        type: 'achievement',
        id: a.id,
        icon: a.icon,
        metric: a.metric,
        value,
        progress: Math.min(a.target, Math.max(0, value)),
        target: a.target,
        remaining,
      };
    }
  }
  if (best) return best;
  const maxTier = Math.max(1, Math.min(MAX_TIER, Number(state && state.maxTier) || 1));
  if (maxTier < MAX_TIER) {
    return { type: 'milestone', tier: maxTier + 1, value: 0, progress: 0, target: 1, remaining: 1 };
  }
  return { type: 'complete', value: 1, progress: 1, target: 1, remaining: 0 };
}

// ─── Ежедневная награда и серия ──────────────────────────────────────────────

const DAY_MS = 86_400_000;

/** Локальная дата в формате YYYY-MM-DD (граница дня — местная полночь). */
export function dayKey(ts) {
  const d = new Date(ts);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Номер календарного дня для ключа YYYY-MM-DD; null — если ключ некорректен. */
function dayIndex(key) {
  if (typeof key !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(key)) return null;
  const [y, m, d] = key.split('-').map(Number);
  const ms = Date.UTC(y, m - 1, d);
  const dt = new Date(ms);
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) return null;
  return Math.floor(ms / DAY_MS);
}

/** Сколько миллисекунд осталось до следующей локальной полуночи. */
export function msUntilNextDay(now) {
  const d = new Date(now);
  const next = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1);
  return Math.max(0, next.getTime() - now);
}

/**
 * Статус ежедневной награды: можно ли забрать сегодня, какой день цикла 1..7,
 * сколько дней цикла уже закрыто и сколько осталось до следующей награды.
 */
export function getDailyStatus(state, now) {
  const daily = state.daily && typeof state.daily === 'object' ? state.daily : { lastClaim: null, streak: 0 };
  const todayIdx = dayIndex(dayKey(now));
  const lastIdx = dayIndex(daily.lastClaim);
  const rawStreak = isFiniteNum(daily.streak) ? Math.max(0, Math.floor(daily.streak)) : 0;
  const base = { nextInMs: msUntilNextDay(now), today: dayKey(now) };

  if (lastIdx === null || rawStreak < 1) {
    return { ...base, canClaim: true, claimedToday: false, day: 1, daysDone: 0, streak: 0, reward: DAILY_REWARDS[0] };
  }
  const diff = todayIdx - lastIdx;
  if (diff <= 0) {
    // Уже получено сегодня (или часы переведены назад) — не даём фармить.
    const day = ((rawStreak - 1) % DAILY_CYCLE_DAYS) + 1;
    return {
      ...base, canClaim: false, claimedToday: diff === 0, day, daysDone: day, streak: rawStreak,
      reward: DAILY_REWARDS[day - 1],
    };
  }
  if (diff === 1) {
    const day = (rawStreak % DAILY_CYCLE_DAYS) + 1;
    return {
      ...base, canClaim: true, claimedToday: false, day, daysDone: day - 1, streak: rawStreak,
      reward: DAILY_REWARDS[day - 1],
    };
  }
  // Пропущен хотя бы один день — серия начинается заново.
  return { ...base, canClaim: true, claimedToday: false, day: 1, daysDone: 0, streak: 0, reward: DAILY_REWARDS[0] };
}

/** Забирает ежедневную награду. Повторный вызов в тот же день возвращает { ok: false }. */
export function claimDailyReward(state, now) {
  const status = getDailyStatus(state, now);
  if (!status.canClaim) return { ok: false, reason: status.claimedToday ? 'already' : 'clock', status };
  const streak = status.streak + 1;
  const day = ((streak - 1) % DAILY_CYCLE_DAYS) + 1;
  const reward = DAILY_REWARDS[day - 1];
  state.daily = { lastClaim: dayKey(now), streak };
  earnCoins(state, reward);
  const achievements = checkAchievements(state);
  return { ok: true, day, streak, reward, achievements, nextInMs: msUntilNextDay(now) };
}

export function getMaxEnergy(state) {
  return generatorConfig(state.generatorLevel).maxEnergy;
}

export function getGenerator(state) {
  return generatorConfig(state.generatorLevel);
}

export function getNextGeneratorLevel(state) {
  if (state.generatorLevel >= MAX_GENERATOR_LEVEL) return null;
  return GENERATOR_LEVELS[state.generatorLevel]; // следующий уровень (индексация с 0)
}

export function getBrainNeed(state) {
  if (state.brainLevel >= BRAIN_MAX_LEVEL) return 0;
  return brainXpNeed(state.brainLevel);
}

export function getCoinMult(state) {
  const mult = brainCoinMult(state.brainLevel) * getPrestigeBonus(state);
  return Math.round(mult * 10000) / 10000;
}

// ─── Престиж ─────────────────────────────────────────────────────────────────

/** Сколько очков престижа даст перезапуск при текущем уровне ИИ-мозга (0 — рано). */
export function prestigeGain(state) {
  const lvl = isFiniteNum(state && state.brainLevel) ? state.brainLevel : 1;
  if (lvl < PRESTIGE_MIN_BRAIN_LEVEL) return 0;
  return Math.floor((lvl - PRESTIGE_MIN_BRAIN_LEVEL) / PRESTIGE_LEVELS_PER_POINT) + 1;
}

/** Постоянный множитель монет от очков престижа (1 + 10% за очко). */
export function getPrestigeBonus(state) {
  const points = state && state.prestige && isFiniteNum(state.prestige.points) ? Math.max(0, state.prestige.points) : 0;
  return 1 + points * PRESTIGE_COIN_BONUS_PER_POINT;
}

/**
 * Перезапуск симуляции за очки престижа.
 * Сбрасывает текущий забег (монеты, энергия, поле, заказы, мозг, Дата-центр),
 * сохраняет мета-прогресс (престиж, древо эволюции, статистика, достижения, вехи, награда дня).
 */
export function prestigeReset(state, now, rng) {
  const gain = prestigeGain(state);
  if (gain <= 0) return { ok: false, reason: 'level' };
  if (!state.prestige || typeof state.prestige !== 'object') state.prestige = { points: 0, runs: 0 };
  state.prestige.points = Math.max(0, Math.floor(state.prestige.points || 0)) + gain;
  state.prestige.runs = Math.max(0, Math.floor(state.prestige.runs || 0)) + 1;
  if (state.stats) state.stats.bestBrainLevel = Math.max(1, state.stats.bestBrainLevel || 0, state.brainLevel || 1);

  state.coins = START_COINS;
  state.generatorLevel = 1;
  state.brainLevel = 1;
  state.brainXp = 0;
  state.runMaxTier = 1;
  state.board = new Array(BOARD_SIZE).fill(null);
  state.energy = getMaxEnergy(state);
  state.lastEnergyTs = now;
  state.orders = createOrders(state, rng, now);
  state.lastSeenAt = now;
  state.updatedAt = now;
  return {
    ok: true,
    gain,
    points: state.prestige.points,
    bonusPercent: Math.round((getPrestigeBonus(state) - 1) * 100),
  };
}

export function getFreeCells(state) {
  const out = [];
  for (let i = 0; i < BOARD_SIZE; i++) {
    if (i !== GEN_CELL && state.board[i] == null) out.push(i);
  }
  return out;
}

export function countTier(state, tier) {
  let n = 0;
  for (const c of state.board) if (c && c.tier === tier) n++;
  return n;
}

// ─── Энергия ─────────────────────────────────────────────────────────────────

/** Начисляет накопившуюся энергию по таймстампам. Возвращает { gained }. */
export function applyEnergyRegen(state, now) {
  const max = getMaxEnergy(state);
  if (state.energy >= max) {
    state.energy = max;
    state.lastEnergyTs = now;
    return { gained: 0 };
  }
  const elapsed = Math.max(0, now - state.lastEnergyTs);
  const ticks = Math.floor(elapsed / ENERGY_REGEN_MS);
  if (ticks <= 0) return { gained: 0 };
  const before = state.energy;
  state.energy = Math.min(max, state.energy + ticks);
  if (state.energy >= max) {
    state.lastEnergyTs = now;
  } else {
    state.lastEnergyTs += ticks * ENERGY_REGEN_MS;
  }
  return { gained: state.energy - before };
}

/** Через сколько мс начислится следующая единица энергии (0 — уже максимум). */
export function energyNextInMs(state, now) {
  if (state.energy >= getMaxEnergy(state)) return 0;
  return Math.max(0, ENERGY_REGEN_MS - (now - state.lastEnergyTs));
}

export function addEnergy(state, amount, now) {
  const max = getMaxEnergy(state);
  const before = state.energy;
  state.energy = Math.min(max, state.energy + Math.max(0, amount));
  if (state.energy >= max) state.lastEnergyTs = now;
  return state.energy - before;
}

/** Тратит энергию. Если энергия была полной — запускает таймер регенерации. */
export function consumeEnergy(state, amount, now) {
  const wasFull = state.energy >= getMaxEnergy(state);
  state.energy = Math.max(0, state.energy - amount);
  if (wasFull) state.lastEnergyTs = now;
  return state.energy;
}

export function grantAdEnergy(state, now) {
  return addEnergy(state, ENERGY_PER_AD, now);
}

export function buyEnergy(state, now) {
  if (state.energy >= getMaxEnergy(state)) return { ok: false, reason: 'full' };
  if (state.coins < ENERGY_PACK_COST) return { ok: false, reason: 'coins' };
  state.coins -= ENERGY_PACK_COST;
  const gained = addEnergy(state, ENERGY_PACK_SIZE, now);
  return { ok: true, coins: -ENERGY_PACK_COST, energy: gained };
}

// ─── Опыт и уровень ИИ-мозга ─────────────────────────────────────────────────

/**
 * Добавляет XP мозгу. Возвращает массив взятых уровней: [{ level, coins }].
 * За каждый новый уровень: награда монетами и полное восстановление энергии.
 */
export function addXp(state, xp, now) {
  const levels = [];
  if (xp <= 0) return levels;
  state.brainXp += xp;
  while (state.brainLevel < BRAIN_MAX_LEVEL) {
    const need = brainXpNeed(state.brainLevel);
    if (state.brainXp < need) break;
    state.brainXp -= need;
    state.brainLevel++;
    state.stats.bestBrainLevel = Math.max(state.stats.bestBrainLevel || 0, state.brainLevel);
    const coins = brainLevelRewardCoins(state.brainLevel);
    earnCoins(state, coins);
    addEnergy(state, getMaxEnergy(state), now);
    levels.push({ level: state.brainLevel, coins });
  }
  if (state.brainLevel >= BRAIN_MAX_LEVEL) state.brainXp = 0;
  return levels;
}

// ─── Генератор ───────────────────────────────────────────────────────────────

export function rollSpawnTier(generatorLevel, rng) {
  const gen = generatorConfig(generatorLevel);
  const entries = Object.entries(gen.weights).map(([tier, w]) => [Number(tier), w]);
  return pickWeighted(entries, rng);
}

/** Апгрейд генератора за монеты. */
export function upgradeGenerator(state, now) {
  const next = getNextGeneratorLevel(state);
  if (!next) return { ok: false, reason: 'max' };
  if (state.coins < next.upgradeCost) return { ok: false, reason: 'coins', cost: next.upgradeCost };
  state.coins -= next.upgradeCost;
  state.generatorLevel = next.level;
  // При переходе на новый уровень максимальная энергия растёт.
  addEnergy(state, 0, now);
  const achievements = checkAchievements(state);
  return { ok: true, level: next.level, cost: next.upgradeCost, maxEnergy: getMaxEnergy(state), achievements };
}

/**
 * Тап по генератору: тратит 1 энергию и создаёт предмет на случайной свободной клетке.
 * @returns {{ok: true, tier: number, cell: number, uid: number} | {ok: false, reason: 'energy'|'full'}}
 */
export function trySpawn(state, rng, now) {
  if (state.energy < 1) return { ok: false, reason: 'energy' };
  const free = getFreeCells(state);
  if (free.length === 0) return { ok: false, reason: 'full' };

  const tier = rollSpawnTier(state.generatorLevel, rng);
  const cell = free[Math.floor(rng() * free.length) % free.length];
  consumeEnergy(state, 1, now);
  const item = { uid: state.nextUid++, tier };
  state.board[cell] = item;
  if (tier > state.maxTier) state.maxTier = tier;
  state.runMaxTier = Math.max(state.runMaxTier || 1, tier);
  const milestones = grantMilestones(state);
  state.stats.spawns++;
  if (state.tutorial === 0) state.tutorial = 1;
  if (tier > MAX_TIER) throw new Error('Spawned tier beyond MAX_TIER');
  const achievements = checkAchievements(state);
  return { ok: true, tier, cell, uid: item.uid, milestones, achievements };
}

// ─── Действия с предметами ───────────────────────────────────────────────────

/**
 * Перемещение/слияние/обмен.
 * @returns {{ok: boolean, action?: 'move'|'merge'|'swap', reason?: string,
 *   newTier?: number, cell?: number, from?: number, coins?: number, xp?: number,
 *   levels?: Array<{level:number, coins:number}>, src?: object, dst?: object}}
 */
export function tryMove(state, from, to, now) {
  if (!isValidCell(from) || !isValidCell(to) || from === to) return { ok: false, reason: 'invalid' };
  const src = state.board[from];
  const dst = state.board[to];
  if (!src) return { ok: false, reason: 'empty' };

  if (!dst) {
    state.board[to] = src;
    state.board[from] = null;
    return { ok: true, action: 'move', from, to, item: src };
  }
  if (dst.tier !== src.tier) {
    state.board[to] = src;
    state.board[from] = dst;
    return { ok: true, action: 'swap', from, to };
  }
  // Одинаковые предметы
  if (src.tier >= MAX_TIER) return { ok: false, reason: 'max' };

  const newTier = src.tier + 1;
  const def = ITEM_BY_TIER[newTier];
  const merged = { uid: state.nextUid++, tier: newTier };
  state.board[to] = merged;
  state.board[from] = null;

  const coins = Math.round(def.mergeCoins * getCoinMult(state));
  earnCoins(state, coins);
  const xp = def.mergeXp;
  const levels = addXp(state, xp, now);
  const levelCoins = levels.reduce((s, l) => s + l.coins, 0);

  state.stats.merges++;
  // Удачное слияние: каждое 10-е даёт бонус монетами и энергией.
  let lucky = { triggered: false, coins: 0, energy: 0, remaining: getLuckyStatus(state).remaining };
  if (state.stats.merges % LUCKY_EVERY === 0) {
    earnCoins(state, LUCKY_COIN_BONUS);
    const energyGained = addEnergy(state, LUCKY_ENERGY_BONUS, now);
    lucky = { triggered: true, coins: LUCKY_COIN_BONUS, energy: energyGained, remaining: LUCKY_EVERY };
  }
  if (newTier > state.maxTier) state.maxTier = newTier;
  state.runMaxTier = Math.max(state.runMaxTier || 1, newTier);
  const milestones = grantMilestones(state);
  if (newTier === MAX_TIER) state.stats.singularity++;
  if (state.tutorial <= 1) state.tutorial = 2;
  const achievements = checkAchievements(state);

  return {
    ok: true, action: 'merge', from, to, newTier, item: merged,
    coins: coins + levelCoins + lucky.coins, mergeCoins: coins, luckyCoins: lucky.coins, lucky,
    xp, levels, milestones, achievements, src, dst,
  };
}

export function isValidCell(i) {
  return Number.isInteger(i) && i >= 0 && i < BOARD_SIZE && i !== GEN_CELL;
}

export function sellItem(state, cell) {
  if (!isValidCell(cell)) return { ok: false, reason: 'invalid' };
  const item = state.board[cell];
  if (!item) return { ok: false, reason: 'empty' };
  const def = ITEM_BY_TIER[item.tier];
  const coins = Math.round(def.sell * getCoinMult(state));
  state.board[cell] = null;
  earnCoins(state, coins);
  state.stats.sells++;
  const achievements = checkAchievements(state);
  return { ok: true, coins, tier: item.tier, achievements };
}

// ─── Заказы ──────────────────────────────────────────────────────────────────

/** Верхний тир заказов: текущий забег; до первого престижа — общий максимум. */
function orderTopTier(state) {
  const runTop = Math.max(1, Math.min(MAX_TIER, state.runMaxTier || 1));
  if (state.prestige && state.prestige.runs > 0) return runTop;
  return Math.max(runTop, Math.max(1, Math.min(MAX_TIER, state.maxTier || 1)));
}

export function pickOrderTemplate(state, rng) {
  const top = Math.min(orderTopTier(state), ORDER_MAX_TIER);
  const tiers = [];
  for (let t = Math.max(1, top - 2); t <= top; t++) tiers.push(t);
  const tierWeights = tiers.map((t) => {
    const d = top - t;
    return [t, d === 0 ? 0.5 : d === 1 ? 0.3 : 0.2];
  });
  const tier = pickWeighted(tierWeights, rng);

  let count;
  if (tier === 1) count = pickWeighted([[1, 0.25], [2, 0.5], [3, 0.25]], rng);
  else if (tier === 2) count = pickWeighted([[1, 0.55], [2, 0.45]], rng);
  else if (tier <= 4) count = pickWeighted([[1, 0.75], [2, 0.25]], rng);
  else count = 1;

  return { tier, count, reward: orderReward(tier, count) };
}

export function makeOrder(state, rng, now) {
  const tpl = pickOrderTemplate(state, rng);
  return {
    id: state.nextOrderId++,
    tier: tpl.tier,
    count: tpl.count,
    reward: tpl.reward,
    status: 'active',
    createdAt: now,
    claimAt: 0,
    granted: null,
  };
}

export function createOrders(state, rng, now) {
  const orders = [];
  for (let i = 0; i < ORDER_SLOTS; i++) orders.push(makeOrder(state, rng, now));
  return orders;
}

/** Хватает ли на поле предметов для заказа. */
export function canFulfillOrder(state, order) {
  return order.status === 'active' && countTier(state, order.tier) >= order.count;
}

/** Сколько предметов заказа уже есть (для прогресса). */
export function orderProgress(state, order) {
  return Math.min(order.count, countTier(state, order.tier));
}

/** Сколько активных заказов готово к сдаче (для бейджа). */
export function getReadyOrdersCount(state) {
  if (!state || !Array.isArray(state.orders)) return 0;
  let n = 0;
  for (const o of state.orders) if (canFulfillOrder(state, o)) n++;
  return n;
}

/**
 * Сдаёт заказ: списывает предметы, начисляет награду, переводит заказ в статус 'claimed'
 * (в течение ORDER_DOUBLE_WINDOW_MS можно удвоить награду за rewarded-рекламу).
 */
export function claimOrder(state, orderId, now) {
  const order = state.orders.find((o) => o.id === orderId);
  if (!order) return { ok: false, reason: 'missing' };
  if (order.status !== 'active') return { ok: false, reason: 'inactive' };
  if (countTier(state, order.tier) < order.count) return { ok: false, reason: 'notenough' };

  // Списываем предметы (без uid-привязки — просто нужное количество).
  let left = order.count;
  const consumed = [];
  for (let i = 0; i < BOARD_SIZE && left > 0; i++) {
    const it = state.board[i];
    if (it && it.tier === order.tier) {
      consumed.push({ cell: i, tier: it.tier });
      state.board[i] = null;
      left--;
    }
  }

  const mult = getCoinMult(state);
  const coins = Math.round(order.reward.coins * mult);
  const xp = order.reward.xp;
  earnCoins(state, coins);
  const levels = addXp(state, xp, now);
  const levelCoins = levels.reduce((s, l) => s + l.coins, 0);

  order.status = 'claimed';
  order.claimAt = now;
  order.granted = { coins: coins + levelCoins, xp };
  state.stats.ordersDone++;
  if (state.tutorial <= 2) state.tutorial = 3;
  const achievements = checkAchievements(state);

  return {
    ok: true, order, consumed, coins: coins + levelCoins, baseCoins: coins, xp, levels, achievements,
  };
}

/**
 * Удваивает награду за сданный заказ (после успешного rewarded video) и заменяет заказ новым.
 */
export function doubleOrder(state, orderId, rng, now) {
  const idx = state.orders.findIndex((o) => o.id === orderId);
  if (idx < 0) return { ok: false, reason: 'missing' };
  const order = state.orders[idx];
  if (order.status !== 'claimed' || !order.granted) return { ok: false, reason: 'inactive' };

  const bonus = { coins: order.granted.coins, xp: order.granted.xp };
  earnCoins(state, bonus.coins);
  const levels = addXp(state, bonus.xp, now);
  const levelCoins = levels.reduce((s, l) => s + l.coins, 0);
  if (levelCoins) earnCoins(state, levelCoins);

  const fresh = makeOrder(state, rng, now);
  state.orders[idx] = fresh;
  const achievements = checkAchievements(state);
  return {
    ok: true, coins: bonus.coins + levelCoins, xp: bonus.xp, levels, achievements,
    newOrder: fresh, oldOrder: order,
  };
}

/** Заменяет заказ (кнопка «Другой заказ» или истечение окна удвоения). */
export function replaceOrder(state, orderId, rng, now, reason = 'manual') {
  const idx = state.orders.findIndex((o) => o.id === orderId);
  if (idx < 0) return { ok: false, reason: 'missing' };
  const old = state.orders[idx];
  if (reason === 'manual' && old.status === 'claimed') {
    // Ручная замена после сдачи — окно удвоения закрывается.
  }
  const fresh = makeOrder(state, rng, now);
  state.orders[idx] = fresh;
  return { ok: true, newOrder: fresh, oldOrder: old };
}

/** Автоматически заменяет сданные заказы, у которых истекло окно удвоения. */
export function expireClaimedOrders(state, rng, now) {
  const replaced = [];
  for (let i = 0; i < state.orders.length; i++) {
    const o = state.orders[i];
    if (o.status === 'claimed' && now - o.claimAt >= ORDER_DOUBLE_WINDOW_MS) {
      const fresh = makeOrder(state, rng, now);
      state.orders[i] = fresh;
      replaced.push({ oldId: o.id, newOrder: fresh });
    }
  }
  return replaced;
}

// ─── Создание и валидизация состояния ────────────────────────────────────────

export function createInitialState(now, rng) {
  const state = {
    v: VERSION,
    coins: START_COINS,
    energy: START_ENERGY,
    lastEnergyTs: now,
    generatorLevel: 1,
    brainLevel: 1,
    brainXp: 0,
    maxTier: 1,
    runMaxTier: 1,
    board: new Array(BOARD_SIZE).fill(null),
    nextUid: 1,
    orders: [],
    nextOrderId: 1,
    tutorial: 0,
    stats: {
      merges: 0, spawns: 0, sells: 0, ordersDone: 0, adsWatched: 0, singularity: 0, playSec: 0, coinsEarned: 0, bestBrainLevel: 1,
    },
    milestones: [],
    achievements: [],
    achSeen: [],
    daily: { lastClaim: null, streak: 0 },
    prestige: { points: 0, runs: 0 },
    settings: { sound: true },
    lastSeenAt: now,
    updatedAt: now,
  };
  state.orders = createOrders(state, rng, now);
  return state;
}

const isFiniteNum = (n) => typeof n === 'number' && Number.isFinite(n);
const clampInt = (n, min, max, def) => (isFiniteNum(n) ? Math.min(max, Math.max(min, Math.round(n))) : def);

/** Приводит загруженное сохранение к валидному виду. Возвращает null, если данных нет. */
export function sanitizeState(raw, now, rng) {
  if (!raw || typeof raw !== 'object') return null;
  const rawMaxTier = clampInt(raw.maxTier, 1, MAX_TIER, 1);
  const s = {
    v: VERSION,
    coins: Math.max(0, Math.floor(isFiniteNum(raw.coins) ? raw.coins : START_COINS)),
    energy: clampInt(raw.energy, 0, 999, START_ENERGY),
    lastEnergyTs: isFiniteNum(raw.lastEnergyTs) ? Math.min(raw.lastEnergyTs, now) : now,
    generatorLevel: clampInt(raw.generatorLevel, 1, MAX_GENERATOR_LEVEL, 1),
    brainLevel: clampInt(raw.brainLevel, 1, BRAIN_MAX_LEVEL, 1),
    brainXp: Math.max(0, Math.floor(isFiniteNum(raw.brainXp) ? raw.brainXp : 0)),
    maxTier: rawMaxTier,
    runMaxTier: clampInt(raw.runMaxTier, 1, MAX_TIER, rawMaxTier),
    board: new Array(BOARD_SIZE).fill(null),
    nextUid: 1,
    orders: [],
    nextOrderId: 1,
    tutorial: clampInt(raw.tutorial, 0, 3, 0),
    stats: {
      merges: 0, spawns: 0, sells: 0, ordersDone: 0, adsWatched: 0, singularity: 0, playSec: 0, coinsEarned: 0, bestBrainLevel: 1,
    },
    milestones: [],
    achievements: [],
    achSeen: [],
    daily: { lastClaim: null, streak: 0 },
    prestige: { points: 0, runs: 0 },
    settings: { sound: true },
    lastSeenAt: isFiniteNum(raw.lastSeenAt)
      ? Math.max(0, Math.min(raw.lastSeenAt, now))
      : (isFiniteNum(raw.updatedAt) ? Math.max(0, Math.min(raw.updatedAt, now)) : now),
    updatedAt: isFiniteNum(raw.updatedAt) ? raw.updatedAt : now,
  };
  const maxEnergy = getMaxEnergy(s);
  s.energy = Math.min(s.energy, maxEnergy);
  if (s.brainLevel >= BRAIN_MAX_LEVEL) s.brainXp = 0;

  const rawStats = raw.stats && typeof raw.stats === 'object' ? raw.stats : {};
  for (const k of Object.keys(s.stats)) {
    if (k === 'playSec') {
      s.stats.playSec = isFiniteNum(rawStats.playSec) ? Math.max(0, rawStats.playSec) : 0;
    } else if (k === 'coinsEarned') {
      // Старые сохранения без счётчика: считаем заработанным хотя бы текущий баланс.
      s.stats.coinsEarned = Math.max(0, Math.floor(isFiniteNum(rawStats.coinsEarned) ? rawStats.coinsEarned : s.coins));
    } else {
      s.stats[k] = Math.max(0, Math.floor(isFiniteNum(rawStats[k]) ? rawStats[k] : 0));
    }
  }
  s.stats.bestBrainLevel = Math.min(BRAIN_MAX_LEVEL, Math.max(1, s.stats.bestBrainLevel || 0, s.brainLevel));
  if (raw.settings && typeof raw.settings === 'object') {
    s.settings.sound = raw.settings.sound !== false;
  }

  // Престиж: очки и число перезапусков — целые неотрицательные числа.
  const rawPrestige = raw.prestige && typeof raw.prestige === 'object' ? raw.prestige : {};
  const rawPoints = isFiniteNum(rawPrestige.points) ? Math.max(0, Math.floor(rawPrestige.points)) : 0;
  const rawRuns = isFiniteNum(rawPrestige.runs) ? Math.max(0, Math.floor(rawPrestige.runs)) : 0;
  s.prestige = { points: Math.min(100000, rawPoints), runs: Math.min(100000, rawRuns) };
  if (s.prestige.points > 0 && s.prestige.runs === 0) s.prestige.runs = 1;

  // Ежедневная награда: валидная дата последнего получения и серия ≥ 1.
  const rawDaily = raw.daily && typeof raw.daily === 'object' ? raw.daily : {};
  if (dayIndex(rawDaily.lastClaim) !== null) {
    const st = isFiniteNum(rawDaily.streak) ? Math.floor(rawDaily.streak) : 1;
    s.daily = { lastClaim: rawDaily.lastClaim, streak: Math.min(100000, Math.max(1, st)) };
  }

  // Поле
  let maxUid = 0;
  if (Array.isArray(raw.board)) {
    for (let i = 0; i < BOARD_SIZE; i++) {
      const c = raw.board[i];
      if (i === GEN_CELL || !c || typeof c !== 'object') continue;
      const tier = isFiniteNum(c.tier) ? Math.floor(c.tier) : 0;
      if (tier < 1 || tier > MAX_TIER) continue;
      const uid = isFiniteNum(c.uid) ? Math.max(1, Math.floor(c.uid)) : 0;
      s.board[i] = { uid, tier };
      if (uid > maxUid) maxUid = uid;
    }
  }
  // Убираем дубли uid и пустые uid
  const seen = new Set();
  for (let i = 0; i < BOARD_SIZE; i++) {
    const it = s.board[i];
    if (!it) continue;
    if (!it.uid || seen.has(it.uid)) {
      it.uid = maxUid + 1;
      maxUid++;
    }
    seen.add(it.uid);
    if (it.tier > s.maxTier) s.maxTier = it.tier;
    if (it.tier > s.runMaxTier) s.runMaxTier = it.tier;
  }
  s.nextUid = Math.max(
    maxUid + 1,
    isFiniteNum(raw.nextUid) ? Math.floor(raw.nextUid) : 1,
  );
  s.nextOrderId = Math.max(1, isFiniteNum(raw.nextOrderId) ? Math.floor(raw.nextOrderId) : 1);

  // Вехи: сохраняем только валидные тиры не выше открытого.
  // Старые сохранения без поля milestones не получают ретро-награды — уже открытые тиры считаются закрытыми.
  if (Array.isArray(raw.milestones)) {
    const seenMs = new Set();
    for (const t of raw.milestones) {
      const tier = isFiniteNum(t) ? Math.floor(t) : 0;
      if (tier >= 2 && tier <= s.maxTier && tier <= MAX_TIER && !seenMs.has(tier)) {
        seenMs.add(tier);
        s.milestones.push(tier);
      }
    }
    s.milestones.sort((a, b) => a - b);
  } else {
    for (let tier = 2; tier <= s.maxTier && tier <= MAX_TIER; tier++) s.milestones.push(tier);
  }

  // Достижения: оставляем только известные id. Старым сейвам без поля
  // засчитываем уже выполненные достижения без ретро-награды.
  if (Array.isArray(raw.achievements)) {
    const seenAch = new Set();
    for (const id of raw.achievements) {
      if (typeof id === 'string' && ACHIEVEMENT_BY_ID[id] && !seenAch.has(id)) {
        seenAch.add(id);
        s.achievements.push(id);
      }
    }
  } else {
    for (const a of ACHIEVEMENTS) {
      if (achievementValueRaw(s, a) >= a.target) s.achievements.push(a.id);
    }
  }
  // Просмотренные достижения: только среди открытых; старым сейвам без поля
  // считаем уже открытые достижения просмотренными, чтобы не показывать ложные NEW.
  const rawSeen = Array.isArray(raw.achSeen) ? raw.achSeen : s.achievements;
  const seenAch = new Set();
  for (const id of rawSeen) {
    if (typeof id === 'string' && s.achievements.includes(id) && ACHIEVEMENT_BY_ID[id] && !seenAch.has(id)) {
      seenAch.add(id);
      s.achSeen.push(id);
    }
  }

  // Заказы
  const validOrders = [];
  if (Array.isArray(raw.orders)) {
    for (const o of raw.orders) {
      if (!o || typeof o !== 'object') continue;
      if (validOrders.length >= ORDER_SLOTS) break;
      const tier = clampInt(o.tier, 1, MAX_TIER, 0);
      const count = clampInt(o.count, 1, 5, 0);
      if (!tier || !count) continue;
      const base = orderReward(tier, count);
      const id = isFiniteNum(o.id) ? Math.floor(o.id) : s.nextOrderId;
      if (o.id >= s.nextOrderId) s.nextOrderId = id + 1;
      const status = o.status === 'claimed' && o.granted ? 'claimed' : 'active';
      validOrders.push({
        id,
        tier,
        count,
        reward: base,
        status,
        createdAt: isFiniteNum(o.createdAt) ? o.createdAt : now,
        claimAt: isFiniteNum(o.claimAt) ? o.claimAt : 0,
        granted: status === 'claimed' ? {
          coins: Math.max(0, Math.floor(isFiniteNum(o.granted.coins) ? o.granted.coins : base.coins)),
          xp: Math.max(0, Math.floor(isFiniteNum(o.granted.xp) ? o.granted.xp : base.xp)),
        } : null,
      });
    }
  }
  // Уникальность id заказов
  const ids = new Set();
  for (const o of validOrders) {
    if (ids.has(o.id)) o.id = s.nextOrderId++;
    ids.add(o.id);
    if (o.id >= s.nextOrderId) s.nextOrderId = o.id + 1;
  }
  while (validOrders.length < ORDER_SLOTS) validOrders.push(makeOrder(s, rng, now));
  s.orders = validOrders;

  return s;
}

/** Счёт для лидерборда — лучший уровень ИИ-мозга (не падает после престижа). */
export function getLeaderboardScore(state) {
  const best = state.stats && isFiniteNum(state.stats.bestBrainLevel) ? state.stats.bestBrainLevel : 0;
  return Math.max(state.brainLevel || 1, best);
}
