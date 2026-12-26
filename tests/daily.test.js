import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createInitialState, createRng, sanitizeState, getDailyStatus, claimDailyReward,
  dayKey, msUntilNextDay, checkAchievements,
} from '../js/logic.js';
import { DAILY_REWARDS, DAILY_CYCLE_DAYS, ACHIEVEMENT_BY_ID } from '../js/config.js';
import { setLang, t } from '../js/i18n.js';

const NOW = new Date(2026, 0, 10, 12, 0, 0).getTime();
const mk = (seed = 42) => createInitialState(NOW, createRng(seed));
const at = (y, m, d, h = 12, min = 0, s = 0) => new Date(y, m - 1, d, h, min, s).getTime();
const DAY = 86_400_000;

test('ежедневная награда: конфиг из 7 растущих наград', () => {
  assert.equal(DAILY_CYCLE_DAYS, 7);
  assert.equal(DAILY_REWARDS.length, 7);
  for (let i = 0; i < DAILY_REWARDS.length; i++) {
    assert.ok(Number.isInteger(DAILY_REWARDS[i]) && DAILY_REWARDS[i] > 0, `day ${i + 1}`);
    if (i > 0) assert.ok(DAILY_REWARDS[i] > DAILY_REWARDS[i - 1], `day ${i + 1} растёт`);
  }
  const s = mk();
  assert.deepEqual(s.daily, { lastClaim: null, streak: 0 });
});

test('первый заход: доступен день 1, награда выдаётся один раз в сутки', () => {
  const s = mk();
  const st = getDailyStatus(s, NOW);
  assert.equal(st.canClaim, true);
  assert.equal(st.claimedToday, false);
  assert.equal(st.day, 1);
  assert.equal(st.daysDone, 0);
  assert.equal(st.streak, 0);
  assert.equal(st.reward, DAILY_REWARDS[0]);
  assert.ok(st.nextInMs > 0 && st.nextInMs <= DAY);

  const r = claimDailyReward(s, NOW);
  assert.equal(r.ok, true);
  assert.equal(r.day, 1);
  assert.equal(r.streak, 1);
  assert.equal(r.reward, DAILY_REWARDS[0]);
  assert.deepEqual(r.achievements, []);
  assert.equal(s.coins, DAILY_REWARDS[0]);
  assert.equal(s.stats.coinsEarned, DAILY_REWARDS[0]);
  assert.deepEqual(s.daily, { lastClaim: dayKey(NOW), streak: 1 });

  const st2 = getDailyStatus(s, NOW + 60_000);
  assert.equal(st2.canClaim, false);
  assert.equal(st2.claimedToday, true);
  assert.equal(st2.day, 1);
  assert.equal(st2.daysDone, 1);
  assert.equal(st2.streak, 1);

  const again = claimDailyReward(s, NOW + 60_000);
  assert.equal(again.ok, false);
  assert.equal(again.reason, 'already');
  assert.equal(s.coins, DAILY_REWARDS[0]);
});

test('серия растёт по дням и после 7-го дня цикл начинается заново', () => {
  const s = mk();
  const total = DAILY_REWARDS.reduce((a, b) => a + b, 0);
  for (let i = 0; i < 9; i++) {
    const now = NOW + i * DAY;
    const st = getDailyStatus(s, now);
    assert.equal(st.canClaim, true, `день ${i + 1}`);
    const r = claimDailyReward(s, now);
    assert.equal(r.ok, true);
    assert.equal(r.streak, i + 1);
    assert.equal(r.day, (i % 7) + 1);
    assert.equal(r.reward, DAILY_REWARDS[i % 7]);
  }
  assert.equal(s.daily.streak, 9);
  assert.equal(s.coins, total + DAILY_REWARDS[0] + DAILY_REWARDS[1]);
  // На 9-й день статус «получено» показывает 2-й день цикла
  const st = getDailyStatus(s, NOW + 8 * DAY);
  assert.equal(st.claimedToday, true);
  assert.equal(st.day, 2);
  assert.equal(st.daysDone, 2);
});

test('на следующий день серия продолжается, при пропуске — сбрасывается', () => {
  const s = mk();
  claimDailyReward(s, NOW);
  const tomorrow = NOW + DAY;
  const st = getDailyStatus(s, tomorrow);
  assert.equal(st.canClaim, true);
  assert.equal(st.day, 2);
  assert.equal(st.daysDone, 1);
  assert.equal(st.streak, 1);
  assert.equal(st.reward, DAILY_REWARDS[1]);
  const r = claimDailyReward(s, tomorrow);
  assert.equal(r.day, 2);
  assert.equal(r.streak, 2);

  // Пропускаем один день
  const afterGap = tomorrow + 2 * DAY;
  const stGap = getDailyStatus(s, afterGap);
  assert.equal(stGap.canClaim, true);
  assert.equal(stGap.day, 1);
  assert.equal(stGap.daysDone, 0);
  assert.equal(stGap.streak, 0);
  assert.equal(stGap.reward, DAILY_REWARDS[0]);
  const rGap = claimDailyReward(s, afterGap);
  assert.equal(rGap.day, 1);
  assert.equal(rGap.streak, 1);
});

test('граница суток локальная, серия переживает смену года и месяца', () => {
  const s = mk();
  const late = at(2026, 12, 31, 23, 59, 30);
  assert.equal(msUntilNextDay(late), 30_000);
  const r1 = claimDailyReward(s, late);
  assert.equal(r1.ok, true);
  assert.equal(getDailyStatus(s, late + 29_000).canClaim, false);
  const nextYear = at(2027, 1, 1, 0, 0, 1);
  const r2 = claimDailyReward(s, nextYear);
  assert.equal(r2.ok, true);
  assert.equal(r2.day, 2);
  assert.equal(r2.streak, 2);
  assert.equal(r2.reward, DAILY_REWARDS[1]);
});

test('перевод часов назад не позволяет забрать награду повторно', () => {
  const s = mk();
  s.daily = { lastClaim: dayKey(NOW + DAY), streak: 3 };
  const st = getDailyStatus(s, NOW);
  assert.equal(st.canClaim, false);
  const r = claimDailyReward(s, NOW);
  assert.equal(r.ok, false);
  assert.equal(r.reason, 'clock');
  assert.equal(s.coins, 0);
});

test('награда за ежедневный вход учитывается в coinsEarned и открывает достижение', () => {
  const s = mk();
  s.stats.coinsEarned = 10_000 - DAILY_REWARDS[0];
  const r = claimDailyReward(s, NOW);
  assert.equal(r.ok, true);
  const ids = r.achievements.map((a) => a.id);
  assert.ok(ids.includes('coins_10k'), 'coins_10k');
  assert.equal(s.stats.coinsEarned, 10_000 + ACHIEVEMENT_BY_ID.coins_10k.reward);
  assert.equal(s.coins, DAILY_REWARDS[0] + ACHIEVEMENT_BY_ID.coins_10k.reward);
  assert.deepEqual(checkAchievements(s), []);
});

test('миграция и санитизация daily: старые сейвы получают день 1, мусор отбрасывается', () => {
  const old = sanitizeState({ coins: 10, maxTier: 1 }, NOW, createRng(1));
  assert.deepEqual(old.daily, { lastClaim: null, streak: 0 });
  assert.equal(getDailyStatus(old, NOW).canClaim, true);

  const valid = sanitizeState({ coins: 10, daily: { lastClaim: dayKey(NOW), streak: 3 } }, NOW, createRng(2));
  assert.deepEqual(valid.daily, { lastClaim: dayKey(NOW), streak: 3 });
  assert.equal(getDailyStatus(valid, NOW).claimedToday, true);
  assert.equal(getDailyStatus(valid, NOW).day, 3);

  for (const bad of ['2026-02-31', 'garbage', '', null, 123, undefined]) {
    const s = sanitizeState({ daily: { lastClaim: bad, streak: 5 } }, NOW, createRng(3));
    assert.deepEqual(s.daily, { lastClaim: null, streak: 0 }, `lastClaim=${String(bad)}`);
  }
  const zeroStreak = sanitizeState({ daily: { lastClaim: dayKey(NOW), streak: 0 } }, NOW, createRng(4));
  assert.deepEqual(zeroStreak.daily, { lastClaim: dayKey(NOW), streak: 1 });
  const badStreak = sanitizeState({ daily: { lastClaim: dayKey(NOW), streak: -7 } }, NOW, createRng(5));
  assert.equal(badStreak.daily.streak, 1);
  const huge = sanitizeState({ daily: { lastClaim: dayKey(NOW), streak: 1e9 } }, NOW, createRng(6));
  assert.equal(huge.daily.streak, 100000);
  const frac = sanitizeState({ daily: { lastClaim: dayKey(NOW), streak: 2.9 } }, NOW, createRng(7));
  assert.equal(frac.daily.streak, 2);
});

test('i18n: ключи ежедневной награды есть в RU и EN', () => {
  const keys = [
    'daily.open', 'daily.title', 'daily.subtitleReady', 'daily.subtitleDone', 'daily.dayShort',
    'daily.day', 'daily.streak', 'daily.claim', 'daily.claimed', 'daily.ok', 'daily.nextIn',
    'daily.hint', 'toast.dailyClaimed',
  ];
  for (const lang of ['ru', 'en']) {
    setLang(lang);
    for (const k of keys) assert.notEqual(t(k), k, `[${lang}] ${k}`);
    assert.match(t('daily.claim', { coins: 50 }), /50/);
    assert.match(t('toast.dailyClaimed', { day: 2, coins: 100 }), /2/);
  }
  setLang('ru');
});
