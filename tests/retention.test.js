import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
import {
  createInitialState, createRng, sanitizeState, tryMove, getMaxEnergy, applyEnergyRegen,
  getLuckyStatus, shouldShowReturnSummary, getReturnSummary, getMascotStage, nextGoal,
  getUnseenAchievementsCount, markAchievementsSeen, getDailyStatus, claimDailyReward, dayKey,
  msUntilNextDay,
} from '../js/logic.js';
import {
  LUCKY_EVERY, LUCKY_COIN_BONUS, LUCKY_ENERGY_BONUS, RETURN_THRESHOLD_MS,
  MASCOT_STAGE_LEVELS, MASCOT_STAGES, ACHIEVEMENTS, ITEM_BY_TIER, DAILY_CYCLE_DAYS,
} from '../js/config.js';
import { setLang, t } from '../js/i18n.js';

const NOW = new Date(2026, 0, 10, 12, 0, 0).getTime();
const MIN = 60_000;
const mk = (seed = 7) => createInitialState(NOW, createRng(seed));

/** Готовит состояние к чистому слиянию двух единиц: без вех и чужих наград. */
function mergePair(state, { merges = 0, energy = 10 } = {}) {
  state.maxTier = 2;
  state.runMaxTier = 2;
  state.milestones = [2];
  state.achievements = ['first_merge'];
  state.achSeen = ['first_merge'];
  state.stats.merges = merges;
  state.stats.coinsEarned = 0;
  state.coins = 0;
  state.energy = energy;
  state.lastEnergyTs = NOW;
  state.board = new Array(state.board.length).fill(null);
  state.board[1] = { uid: 101, tier: 1 };
  state.board[2] = { uid: 102, tier: 1 };
}

test('удачное слияние: каждое 10-е даёт +25 монет и +1 энергию', () => {
  assert.equal(LUCKY_EVERY, 10);
  assert.equal(LUCKY_COIN_BONUS, 25);
  assert.equal(LUCKY_ENERGY_BONUS, 1);

  const s = mk();
  assert.deepEqual(getLuckyStatus(s), {
    every: 10, merges: 0, progress: 0, remaining: 10, bonusCoins: 25, bonusEnergy: 1,
  });
  s.stats.merges = 9;
  assert.equal(getLuckyStatus(s).remaining, 1);
  assert.equal(getLuckyStatus(s).progress, 9);

  mergePair(s, { merges: 9, energy: 10 });
  const res = tryMove(s, 1, 2, NOW);
  assert.equal(res.ok, true);
  assert.equal(res.action, 'merge');
  assert.equal(res.lucky.triggered, true);
  assert.equal(res.lucky.coins, 25);
  assert.equal(res.lucky.energy, 1);
  assert.equal(res.lucky.remaining, 10);
  const baseCoins = ITEM_BY_TIER[2].mergeCoins;
  assert.equal(s.stats.merges, 10);
  assert.equal(res.mergeCoins, baseCoins);
  assert.equal(res.coins, baseCoins + 25);
  assert.equal(s.coins, baseCoins + 25);
  assert.equal(s.stats.coinsEarned, baseCoins + 25);
  assert.equal(s.energy, 11);
  assert.deepEqual(getLuckyStatus(s), {
    every: 10, merges: 10, progress: 0, remaining: 10, bonusCoins: 25, bonusEnergy: 1,
  });

  // 11-е слияние — обычное.
  mergePair(s, { merges: 10, energy: 10 });
  const plain = tryMove(s, 1, 2, NOW);
  assert.equal(plain.ok, true);
  assert.equal(plain.lucky.triggered, false);
  assert.equal(plain.lucky.coins, 0);
  assert.equal(plain.lucky.remaining, 9);
  assert.equal(plain.coins, baseCoins);
  assert.equal(s.energy, 10);
  assert.equal(getLuckyStatus(s).remaining, 9);
});

test('удачное слияние при полной энергии даёт только монеты', () => {
  const s = mk();
  const max = getMaxEnergy(s);
  mergePair(s, { merges: 19, energy: max });
  const res = tryMove(s, 1, 2, NOW);
  assert.equal(res.ok, true);
  assert.equal(res.lucky.triggered, true);
  assert.equal(res.lucky.coins, 25);
  assert.equal(res.lucky.energy, 0);
  assert.equal(s.energy, max);
  assert.equal(s.stats.merges, 20);
  assert.equal(res.lucky.remaining, 10);
});

test('порог «Пока тебя не было»: ровно ≥30 минут, мусор отбрасывается', () => {
  assert.equal(RETURN_THRESHOLD_MS, 30 * MIN);
  assert.equal(shouldShowReturnSummary(30 * MIN - 1), false);
  assert.equal(shouldShowReturnSummary(30 * MIN), true);
  assert.equal(shouldShowReturnSummary(31 * MIN), true);
  assert.equal(shouldShowReturnSummary(0), false);
  assert.equal(shouldShowReturnSummary(-1), false);
  assert.equal(shouldShowReturnSummary(NaN), false);
  assert.equal(shouldShowReturnSummary(Infinity), false);
  assert.equal(shouldShowReturnSummary('1800000'), false);
});

test('сводка возвращения: энергия, готовые заказы, прогресс к цели', () => {
  const s = mk();
  s.energy = 5;
  s.lastEnergyTs = NOW - 30 * MIN;
  const before = s.energy;
  applyEnergyRegen(s, NOW);
  const gained = s.energy - before;
  assert.ok(gained > 0);
  // Первый заказ готов (2 предмета 3-го тира), второй — нет.
  s.orders = [
    { id: 1, tier: 3, count: 2, status: 'active' },
    { id: 2, tier: 4, count: 3, status: 'active' },
  ];
  s.board = new Array(s.board.length).fill(null);
  s.board[1] = { uid: 1, tier: 3 };
  s.board[2] = { uid: 2, tier: 3 };
  s.board[4] = { uid: 4, tier: 1 };
  const summary = getReturnSummary(s, 45 * MIN, gained);
  assert.equal(summary.show, true);
  assert.equal(summary.awayMs, 45 * MIN);
  assert.equal(summary.energyGained, gained);
  assert.equal(summary.energy, s.energy);
  assert.equal(summary.maxEnergy, getMaxEnergy(s));
  assert.equal(summary.readyOrders, 1);
  assert.equal(summary.brainLevel, s.brainLevel);
  assert.equal(summary.goal.type, 'achievement');
  assert.equal(summary.goal.id, nextGoal(s).id);

  const short = getReturnSummary(s, 10 * MIN, gained);
  assert.equal(short.show, false);
  const junk = getReturnSummary(s, -5000, -3);
  assert.equal(junk.show, false);
  assert.equal(junk.awayMs, 0);
  assert.equal(junk.energyGained, 0);
});

test('ежедневка: переход через полночь и сброс таймера', () => {
  const late = new Date(2026, 0, 10, 23, 59, 30).getTime();
  const s = createInitialState(late, createRng(3));
  const r = claimDailyReward(s, late);
  assert.equal(r.ok, true);
  assert.equal(r.nextInMs, 30_000);
  const st = getDailyStatus(s, late + 10_000);
  assert.equal(st.canClaim, false);
  assert.equal(st.nextInMs, 20_000);
  const again = claimDailyReward(s, late + 10_000);
  assert.equal(again.ok, false);
  assert.equal(again.reason, 'already');

  const afterMidnight = new Date(2026, 0, 11, 0, 0, 1).getTime();
  const next = getDailyStatus(s, afterMidnight);
  assert.equal(next.canClaim, true);
  assert.equal(next.day, 2);
  assert.equal(next.today, '2026-01-11');
  assert.equal(next.nextInMs, msUntilNextDay(afterMidnight));
  assert.ok(next.nextInMs > 23 * 60 * MIN);
  const r2 = claimDailyReward(s, afterMidnight);
  assert.equal(r2.ok, true);
  assert.equal(r2.day, 2);
  assert.equal(r2.streak, 2);
  assert.equal(getDailyStatus(s, afterMidnight + 60_000).canClaim, false);
  // Перевод часов назад не даёт фармить.
  const rolledBack = getDailyStatus(s, late);
  assert.equal(rolledBack.canClaim, false);
  assert.equal(claimDailyReward(s, late).reason, 'clock');
});

test('ежедневка и смена таймзоны: локальная дата, без двойного клейма и с локальной полуночью', () => {
  const logicUrl = pathToFileURL(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../js/logic.js')).href;
  const script = `
    import { createInitialState, createRng, claimDailyReward, getDailyStatus, dayKey, msUntilNextDay } from ${JSON.stringify(logicUrl)};
    const t0 = Date.parse('2026-01-10T14:30:00Z');
    const s = createInitialState(t0, createRng(1));
    const r = claimDailyReward(s, t0);
    const same = getDailyStatus(s, t0 + 1);
    const again = claimDailyReward(s, t0 + 1);
    const later = t0 + 12 * 3600 * 1000;
    const laterStatus = getDailyStatus(s, later);
    const nextDay = t0 + 24 * 3600 * 1000;
    const nextStatus = getDailyStatus(s, nextDay);
    console.log(JSON.stringify({
      tz: Intl.DateTimeFormat().resolvedOptions().timeZone,
      key: dayKey(t0),
      claimed: r.ok,
      sameCanClaim: same.canClaim,
      againOk: again.ok,
      againReason: again.reason,
      midnight: msUntilNextDay(t0),
      localMidnightDiff: new Date(new Date(t0).getFullYear(), new Date(t0).getMonth(), new Date(t0).getDate() + 1).getTime() - t0,
      laterCanClaim: laterStatus.canClaim,
      nextCanClaim: nextStatus.canClaim,
      nextDay: nextStatus.day,
    }));
  `;
  const run = (TZ) => JSON.parse(execFileSync(process.execPath, ['--input-type=module', '-e', script], {
    env: { ...process.env, TZ }, encoding: 'utf8',
  }).trim().split('\n').pop());
  const ny = run('America/New_York');
  const vl = run('Asia/Vladivostok');

  assert.equal(ny.key, '2026-01-10');
  assert.equal(vl.key, '2026-01-11');
  for (const r of [ny, vl]) {
    assert.equal(r.claimed, true);
    assert.equal(r.sameCanClaim, false, `${r.tz}: повторный клейм в тот же день`);
    assert.equal(r.againOk, false);
    assert.equal(r.midnight, r.localMidnightDiff, `${r.tz}: таймер не до локальной полуночи`);
    assert.ok(r.midnight > 0);
    assert.equal(r.laterCanClaim, false, `${r.tz}: 12 часов спустя ещё тот же день`);
    assert.equal(r.nextCanClaim, true);
    assert.equal(r.nextDay, 2);
  }
  // В Нью-Йорке в этот момент 09:30, во Владивостоке 00:30 — до полуночи разное время.
  assert.ok(ny.midnight < 15 * 60 * MIN);
  assert.ok(vl.midnight > 23 * 60 * MIN);
});

test('цель «Следующая цель»: ближайшее достижение → веха → всё выполнено', () => {
  const s = mk();
  const g1 = nextGoal(s);
  assert.equal(g1.type, 'achievement');
  assert.equal(g1.id, 'first_merge');
  assert.equal(g1.remaining, 1);
  assert.equal(g1.progress, 0);
  assert.equal(g1.target, 1);

  s.achievements = ACHIEVEMENTS.filter((a) => a.id !== 'spawns_100').map((a) => a.id);
  s.stats.spawns = 95;
  const g2 = nextGoal(s);
  assert.equal(g2.type, 'achievement');
  assert.equal(g2.id, 'spawns_100');
  assert.equal(g2.remaining, 5);
  assert.equal(g2.progress, 95);
  assert.equal(g2.target, 100);

  s.achievements = ACHIEVEMENTS.map((a) => a.id);
  s.maxTier = 4;
  const g3 = nextGoal(s);
  assert.equal(g3.type, 'milestone');
  assert.equal(g3.tier, 5);
  assert.equal(g3.remaining, 1);

  s.maxTier = 12;
  const g4 = nextGoal(s);
  assert.equal(g4.type, 'complete');
  assert.equal(g4.remaining, 0);
  assert.ok(g4.progress > 0);
});

test('бейдж достижений: непросмотренные и лента NEW', () => {
  const s = mk();
  s.achievements = ['first_merge', 'brain_5'];
  s.achSeen = [];
  assert.equal(getUnseenAchievementsCount(s), 2);
  assert.equal(markAchievementsSeen(s), 2);
  assert.deepEqual(s.achSeen.sort(), ['brain_5', 'first_merge']);
  assert.equal(getUnseenAchievementsCount(s), 0);
  assert.equal(markAchievementsSeen(s), 0);

  s.achievements.push('tier_5');
  assert.equal(getUnseenAchievementsCount(s), 1);
  assert.equal(markAchievementsSeen(s), 1);
  assert.equal(getUnseenAchievementsCount(s), 0);
});

test('стадии маскота «Битик» по уровню ИИ-мозга', () => {
  assert.equal(MASCOT_STAGES, 5);
  assert.deepEqual(MASCOT_STAGE_LEVELS, [1, 5, 9, 13, 17]);
  const cases = [
    [1, 1], [4, 1], [5, 2], [8, 2], [9, 3], [12, 3], [13, 4], [16, 4], [17, 5], [20, 5],
    [0, 1], [-3, 1], [999, 5],
  ];
  for (const [lvl, stage] of cases) assert.equal(getMascotStage(lvl), stage, `уровень ${lvl}`);
  assert.equal(getMascotStage(undefined), 1);
  assert.equal(getMascotStage('abc'), 1);
});

test('миграция и санитизация полей удержания: achSeen и lastSeenAt', () => {
  const now = NOW + 10 * MIN;
  // Старый сейв без новых полей: открытые достижения считаются просмотренными, lastSeenAt из updatedAt.
  const old = sanitizeState({ updatedAt: NOW, achievements: ['first_merge'], coins: 5 }, now, createRng(1));
  assert.deepEqual(old.achSeen, ['first_merge']);
  assert.equal(getUnseenAchievementsCount(old), 0);
  assert.equal(old.lastSeenAt, NOW);

  // Мусор в achSeen и неизвестные id отбрасываются.
  const dirty = sanitizeState({
    updatedAt: NOW,
    achievements: ['first_merge', 'unknown', 'brain_5'],
    achSeen: ['first_merge', 'unknown', 'tier_8', 42, null],
    lastSeenAt: NOW - 5 * MIN,
  }, now, createRng(2));
  assert.deepEqual(dirty.achievements.sort(), ['brain_5', 'first_merge']);
  assert.deepEqual(dirty.achSeen, ['first_merge']);
  assert.equal(getUnseenAchievementsCount(dirty), 1);
  assert.equal(dirty.lastSeenAt, NOW - 5 * MIN);

  // Будущий lastSeenAt обрезается до now; мусорный — фолбэк на updatedAt.
  const future = sanitizeState({ updatedAt: NOW - 1000, lastSeenAt: now + 999999 }, now, createRng(3));
  assert.equal(future.lastSeenAt, now);
  for (const bad of [NaN, Infinity, 'yesterday', null, undefined]) {
    const s = sanitizeState({ updatedAt: NOW - 2000, lastSeenAt: bad }, now, createRng(4));
    assert.equal(s.lastSeenAt, NOW - 2000, `lastSeenAt=${String(bad)}`);
  }
  const negative = sanitizeState({ updatedAt: NOW - 2000, lastSeenAt: -5 }, now, createRng(4));
  assert.equal(negative.lastSeenAt, 0, 'отрицательный timestamp прижимается к 0');
  const noDates = sanitizeState({ coins: 1 }, now, createRng(5));
  assert.equal(noDates.lastSeenAt, now);
  assert.deepEqual(noDates.achSeen, []);
});

test('i18n: ключи удержания, маскота и целей есть в RU и EN', () => {
  const keys = [
    'goal.label', 'goal.left', 'goal.aria', 'goal.milestone', 'goal.complete',
    'lucky.label', 'lucky.left', 'lucky.bonus', 'toast.lucky', 'toast.luckyFull',
    'hud.language', 'hud.langAria', 'hud.energyNext', 'hud.soundOn', 'hud.soundOff',
    'daily.timer', 'daily.timerAria', 'daily.day7', 'daily.day7Short',
    'welcome.title', 'welcome.away', 'welcome.energy', 'welcome.energyFull',
    'welcome.orders', 'welcome.goal', 'welcome.continue',
    'ach.new', 'prestige.readyBadge', 'orders.readyShort', 'language.changed',
    'mascot.name', 'mascot.aria', 'mascot.stage', 'mascot.nextStage', 'mascot.maxStage',
    'mascot.hello', 'mascot.merge', 'mascot.orders', 'mascot.goal', 'mascot.daily',
    'mascot.sleep', 'mascot.newTier', 'mascot.ach', 'mascot.evo',
  ];
  for (const lang of ['ru', 'en']) {
    setLang(lang);
    for (const k of keys) assert.notEqual(t(k), k, `[${lang}] ${k}`);
    assert.match(t('goal.left', { n: 5 }), /5/);
    assert.match(t('lucky.label', { n: 5 }), /5/);
    assert.match(t('welcome.goal', { title: 'X', left: 'Y' }), /X.*Y/);
  }
  setLang('ru');
  assert.equal(DAILY_CYCLE_DAYS, 7);
});
