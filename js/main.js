/**
 * Точка входа «НейроЭволюции»: связывает логику, UI, звук, эффекты, сохранения и Yandex Games SDK.
 */
import {
  SAVE_FLUSH_DEBOUNCE_MS, ORDER_DOUBLE_WINDOW_MS, MAX_TIER,
} from './config.js';
import {
  createRng, createInitialState, sanitizeState, applyEnergyRegen, energyNextInMs, getMaxEnergy,
  trySpawn, tryMove, sellItem, upgradeGenerator, buyEnergy, grantAdEnergy, claimOrder, doubleOrder,
  replaceOrder, expireClaimedOrders, getLeaderboardScore, checkAchievements, claimDailyReward, getDailyStatus,
  prestigeReset, shouldShowReturnSummary, getReturnSummary,
} from './logic.js';
import { setLang, getLang, t, formatNumber, itemName } from './i18n.js';
import { sdk } from './sdk.js';
import { audio } from './audio.js';
import { fx } from './fx.js';
import { ambient } from './ambient.js';
import { UI } from './ui.js';
import {
  createStorage, readLocalSave, writeLocalSave, snapshotSave, mergeSaves,
} from './save.js';

const APP_VERSION = '1.0.0';
const ACCOUNT_SWITCH_KEY = 'neuro-account-switch';

/** @type {ReturnType<typeof createInitialState>|null} */
let state = null;
let rng = null;
let storage = null;
/** @type {UI|null} */
let ui = null;
let started = false;

// ─── Пауза ───────────────────────────────────────────────────────────────────

/** Причины паузы: platform (события SDK), ad (реклама), modal (модалка), hidden (вкладка скрыта). */
const pauses = new Set();
let gameplayRunning = false;

function isPaused() {
  return pauses.size > 0;
}

function applyPauseState() {
  const paused = pauses.size > 0;
  document.body.classList.toggle('is-paused', paused);
  audio.setPaused(paused);
  fx.setPaused(paused);
  ambient.setPaused(paused);
  ui?.setPaused?.(paused);
  if (paused) {
    if (gameplayRunning) {
      sdk.gameplayStop();
      gameplayRunning = false;
    }
  } else if (started && !gameplayRunning) {
    sdk.gameplayStart();
    gameplayRunning = true;
  }
}

function pause(reason) {
  if (pauses.has(reason)) return;
  pauses.add(reason);
  applyPauseState();
}

function resume(reason) {
  if (!pauses.delete(reason)) return;
  applyPauseState();
  if (!pauses.size && started) onResumed();
}

function onResumed() {
  if (!state) return;
  const before = state.energy;
  applyEnergyRegen(state, Date.now());
  if (state.energy !== before) {
    ui.renderHud();
    ui.renderShop();
    ui.renderBoard();
  }
}

// ─── Сохранение ──────────────────────────────────────────────────────────────

let cloudTimer = 0;
let cloudFirstPending = 0;
let cloudDirty = false;
let cloudInFlight = false;
let cloudSynced = false;
let cloudSuspended = false;
let cloudFailures = 0;
let hadLocalSave = false;
let preferCloudOnBoot = false;
let lastPeriodicSave = 0;

function saveLocal() {
  if (!state || !storage) return;
  writeLocalSave(storage, state);
}

/** Фиксирует действие игрока: обновляет отметку времени, пишет локально и планирует облако. */
function commit() {
  if (!state) return;
  state.updatedAt = Date.now();
  state.lastSeenAt = state.updatedAt;
  saveLocal();
  scheduleCloudSave();
}

function scheduleCloudSave() {
  if (!sdk.player || cloudSuspended) return;
  cloudDirty = true;
  if (!cloudSynced) return;
  const now = Date.now();
  if (!cloudFirstPending) cloudFirstPending = now;
  clearTimeout(cloudTimer);
  // Дебаунс 0.8 с, но не реже одного облачного сохранения в 5 с при непрерывных действиях.
  const delay = Math.max(0, Math.min(SAVE_FLUSH_DEBOUNCE_MS, cloudFirstPending + 5000 - now));
  cloudTimer = setTimeout(pushCloudNow, delay);
}

async function pushCloudNow() {
  clearTimeout(cloudTimer);
  cloudFirstPending = 0;
  if (!sdk.player || !cloudDirty || !state || !cloudSynced || cloudSuspended) return;
  if (cloudInFlight) {
    cloudTimer = setTimeout(pushCloudNow, 400);
    return;
  }
  cloudDirty = false;
  cloudInFlight = true;
  let ok = false;
  try {
    ok = await sdk.saveCloud(snapshotSave(state));
  } finally {
    cloudInFlight = false;
  }
  if (!ok) {
    cloudDirty = true;
    cloudFailures++;
    if (cloudFailures <= 3 && cloudSynced && !cloudSuspended) {
      cloudTimer = setTimeout(pushCloudNow, 5000 * cloudFailures);
    }
    return;
  }
  cloudFailures = 0;
  if (cloudDirty) scheduleCloudSave();
}

/** Немедленная запись везде (пауза платформы, сворачивание вкладки, pagehide). */
function flushSave() {
  if (!state) return;
  saveLocal();
  if (sdk.player && cloudSynced && !cloudSuspended) {
    cloudDirty = true;
    pushCloudNow();
  }
}

// ─── Уровни ИИ-мозга ─────────────────────────────────────────────────────────

/** @type {Array<{level:number, coins:number}>} */
const pendingLevelUps = [];
let levelUpTimer = 0;

function queueLevelUps(levels) {
  if (!levels || !levels.length) return;
  for (const l of levels) pendingLevelUps.push(l);
  sdk.submitScore(getLeaderboardScore(state));
  clearTimeout(levelUpTimer);
  levelUpTimer = setTimeout(processLevelUps, 560);
}

function processLevelUps() {
  if (!pendingLevelUps.length) return;
  if (ui.isModalOpen || sdk.adBusy) {
    levelUpTimer = setTimeout(processLevelUps, 350);
    return;
  }
  const next = pendingLevelUps.shift();
  audio.play('levelup');
  ui.showLevelUp(next.level, next.coins, () => {
    if (pendingLevelUps.length) {
      levelUpTimer = setTimeout(processLevelUps, 300);
    }
  });
}

/** Закрылась модалка: если это был последний уровень — пробуем полноэкранную рекламу (естественная пауза). */
function onModalClosed(kind) {
  resume('modal');
  if (kind !== 'levelup') return;
  if (pendingLevelUps.length) return;
  if (sdk.canShowFullscreen()) {
    // Реклама показывается после действия игрока (закрытие окна «Продолжить»), награда не нужна.
    sdk.showFullscreen();
  }
}

// ─── Обработчики действий ────────────────────────────────────────────────────

function haptic(ms) {
  try {
    // userActivation.hasBeenActive — «залипшая» активация после первого реального касания;
    // до неё Chrome ругается в консоль на вызов vibrate (например, при синтетических кликах QA).
    if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return;
    navigator.vibrate?.(ms);
  } catch { /* ignore */ }
}

/** Показывает тост о выданных вехах и эффект над клеткой; возвращает true, если вехи были. */
function notifyMilestones(milestones, cellIndex) {
  if (!milestones || !milestones.length) return false;
  const total = milestones.reduce((sum, m) => sum + m.coins, 0);
  if (milestones.length === 1) {
    ui.toast(t('toast.milestone', { name: itemName(milestones[0].tier), coins: formatNumber(total) }), 'success', 3200);
  } else {
    ui.toast(t('toast.milestones', { n: milestones.length, coins: formatNumber(total) }), 'success', 3200);
  }
  if (cellIndex != null) ui.fxMilestone(cellIndex, total);
  ui.setMascotMood('happy');
  ui.sayMascot('newTier');
  return true;
}

/** Показывает тост об открытых достижениях; возвращает true, если они были. */
function notifyAchievements(unlocked) {
  if (!unlocked || !unlocked.length) return false;
  const total = unlocked.reduce((sum, a) => sum + a.reward, 0);
  if (unlocked.length === 1) {
    ui.toast(t('toast.achievement', { name: t(`ach.${unlocked[0].id}.title`), coins: formatNumber(total) }), 'success', 3200);
  } else {
    ui.toast(t('toast.achievements', { n: unlocked.length, coins: formatNumber(total) }), 'success', 3200);
  }
  ui.setMascotMood('happy');
  ui.sayMascot('ach');
  return true;
}

function onSpawn() {
  if (isPaused() || ui.isModalOpen || sdk.adBusy) return;
  const now = Date.now();
  applyEnergyRegen(state, now);
  const prevMax = state.maxTier;
  const res = trySpawn(state, rng, now);
  if (!res.ok) {
    audio.play('error');
    if (res.reason === 'energy') {
      ui.renderHud();
      ui.renderShop();
      ui.renderBoard();
      ui.showNoEnergy({
        nextInMs: energyNextInMs(state, now),
        onAd: onAdEnergy,
        onBuy: onBuyEnergy,
      });
    } else if (res.reason === 'full') {
      ui.shakeBoard();
      ui.showBoardFull();
    }
    return;
  }
  ui.renderAll({ spawnCell: res.cell });
  ui.fxSpawn(res.cell, res.tier);
  ui.bumpGenerator();
  audio.play('spawn');
  haptic(6);
  const hasMs = notifyMilestones(res.milestones, res.cell);
  if (state.maxTier > prevMax && state.maxTier < MAX_TIER && !hasMs) {
    ui.fxNewTier();
    audio.play('jingle');
    ui.toast(t('toast.newTech', { name: itemName(state.maxTier) }), 'success', 2600);
    ui.setMascotMood('wow');
    ui.sayMascot('newTier');
  }
  notifyAchievements(res.achievements);
  commit();
}

function onMove(from, to) {
  if (isPaused() || ui.isModalOpen || sdk.adBusy) return;
  const now = Date.now();
  const prevMax = state.maxTier;
  const res = tryMove(state, from, to, now);
  if (!res.ok) {
    if (res.reason === 'max') {
      const tile = ui.cells[from]?.firstElementChild;
      if (tile) {
        tile.classList.add('wiggle');
        setTimeout(() => tile.classList.remove('wiggle'), 380);
      }
      audio.play('error');
      ui.toast(t('toast.maxTier'), 'warn');
    }
    ui.renderBoard();
    return;
  }
  if (res.action === 'merge') {
    ui.clearSelection();
    ui.renderAll({ mergeCell: res.to });
    ui.fxMerge(res.to, res.newTier, res);
    audio.play('merge', { tier: res.newTier });
    haptic(res.newTier >= 8 ? 22 : 9);
    ui.setMascotMood('happy');
    ui.sayMascot('merge');
    if (res.lucky && res.lucky.triggered) {
      ui.fxLucky(res.to);
      ui.bumpCoins();
      audio.play('lucky');
      ui.toast(res.lucky.energy > 0
        ? t('toast.lucky', { coins: res.lucky.coins, energy: res.lucky.energy })
        : t('toast.luckyFull', { coins: res.lucky.coins }), 'success', 3000);
    }
    commit();
    const msHit = res.milestones && res.milestones.some((m) => m.tier === res.newTier);
    if (state.maxTier > prevMax && res.newTier < MAX_TIER && !msHit) {
      ui.fxNewTier();
      audio.play('jingle');
      ui.toast(t('toast.newTech', { name: itemName(res.newTier) }), 'success', 2600);
      ui.setMascotMood('wow');
      ui.sayMascot('newTier');
    }
    notifyMilestones(res.milestones, res.to);
    notifyAchievements(res.achievements);
    if (res.newTier === MAX_TIER) {
      ui.showSingularity({ count: state.stats.singularity });
      ui.setMascotMood('wow');
    }
    if (res.levels.length) queueLevelUps(res.levels);
  } else if (res.action === 'swap') {
    ui.clearSelection();
    ui.renderAll();
    audio.play('swap');
    haptic(5);
    commit();
  } else if (res.action === 'move') {
    ui.clearSelection();
    ui.renderAll();
    audio.play('drop');
    commit();
  } else {
    ui.renderBoard();
  }
}

function onSell() {
  if (isPaused() || ui.isModalOpen || sdk.adBusy) return;
  const cell = ui.selectedCell;
  if (cell === null) return;
  const res = sellItem(state, cell);
  if (!res.ok) {
    ui.renderSellBar();
    return;
  }
  ui.clearSelection();
  ui.renderAll();
  ui.fxSell(cell, res.coins);
  ui.bumpCoins();
  audio.play('sell');
  haptic(8);
  notifyAchievements(res.achievements);
  commit();
}

function onUpgradeGenerator() {
  if (isPaused() || ui.isModalOpen || sdk.adBusy) return;
  const now = Date.now();
  const res = upgradeGenerator(state, now);
  if (!res.ok) {
    audio.play('error');
    ui.toast(res.reason === 'coins' ? t('toast.notEnoughCoins') : t('shop.gen.max'), 'warn');
    return;
  }
  ui.bumpCoins();
  ui.renderAll();
  ui.bumpGenerator();
  audio.play('buy');
  const c = fx.constructor.centerOf(ui.cells[17]);
  fx.ring(c.x, c.y, '#2b59ff', 38);
  fx.burst(c.x, c.y, { colors: ['#2b59ff', '#ffb703', '#ff4d6d', '#7bd932', '#ff4fa3', '#12b5a5', '#fffdf7'], count: 16, speed: 160, size: 5 });
  ui.setMascotMood('happy');
  ui.toast(t('toast.generatorUp', { level: res.level }), 'success');
  notifyAchievements(res.achievements);
  commit();
}

function onBuyEnergy() {
  if (sdk.adBusy) return;
  const now = Date.now();
  applyEnergyRegen(state, now);
  const res = buyEnergy(state, now);
  if (!res.ok) {
    audio.play('error');
    ui.toast(res.reason === 'full' ? t('toast.energyFull') : t('toast.notEnoughCoins'), 'warn');
    return;
  }
  audio.play('buy');
  ui.bumpCoins();
  ui.renderAll();
  const c = fx.constructor.centerOf(ui.el.pillEnergy);
  fx.ring(c.x, c.y, '#12b5a5', 30);
  fx.burst(c.x, c.y, { colors: ['#12b5a5', '#2b59ff', '#ffb703', '#7bd932', '#fffdf7'], count: 12, speed: 140, size: 4.5 });
  fx.floatText(c.x, c.y - 10, `+${res.energy}`, { color: '#2b59ff', size: 18 });
  ui.toast(t('toast.energyBought'), 'success');
  commit();
}

async function onAdEnergy() {
  if (sdk.adBusy || isPaused()) return;
  const now0 = Date.now();
  applyEnergyRegen(state, now0);
  if (state.energy >= getMaxEnergy(state)) {
    ui.toast(t('toast.energyFull'), 'warn');
    return;
  }
  audio.play('click');
  const res = await sdk.showRewarded();
  if (res.status === 'rewarded') {
    const gained = grantAdEnergy(state, Date.now());
    state.stats.adsWatched++;
    const unlocked = checkAchievements(state);
    audio.play('adReward');
    ui.renderAll();
    if (gained > 0) {
      const c = fx.constructor.centerOf(ui.el.pillEnergy);
      fx.ring(c.x, c.y, '#12b5a5', 32);
      fx.burst(c.x, c.y, { colors: ['#12b5a5', '#2b59ff', '#ffb703', '#7bd932', '#fffdf7'], count: 14, speed: 150, size: 4.5 });
      fx.floatText(c.x, c.y - 10, `+${gained}`, { color: '#2b59ff', size: 19 });
      ui.toast(t('toast.adEnergyGot', { n: gained }), 'success');
    } else {
      ui.toast(t('toast.energyFull'), 'info');
    }
    notifyAchievements(unlocked);
    commit();
  } else if (res.status === 'closed') {
    ui.toast(t('toast.adNoReward'), 'warn');
  } else if (res.status !== 'busy') {
    ui.toast(t('toast.adUnavailable'), 'warn');
  }
}

function onClaimOrder(orderId) {
  if (isPaused() || ui.isModalOpen || sdk.adBusy) return;
  const now = Date.now();
  const res = claimOrder(state, orderId, now);
  if (!res.ok) {
    audio.play('error');
    ui.renderOrders();
    return;
  }
  ui.clearSelection();
  ui.renderAll();
  ui.fxOrder(orderId, res.coins, res.xp);
  ui.bumpCoins();
  audio.play('order');
  haptic(12);
  ui.setMascotMood('happy');
  ui.toast(t('toast.orderDone', { coins: formatNumber(res.coins), xp: res.xp }), 'success');
  notifyAchievements(res.achievements);
  commit();
  if (res.levels.length) queueLevelUps(res.levels);
}

async function onDoubleOrder(orderId) {
  if (sdk.adBusy || isPaused() || ui.isModalOpen) return;
  const order = state.orders.find((o) => o.id === orderId);
  if (!order || order.status !== 'claimed') {
    ui.renderOrders();
    return;
  }
  if (Date.now() - order.claimAt >= ORDER_DOUBLE_WINDOW_MS) {
    const replaced = expireClaimedOrders(state, rng, Date.now());
    ui.renderOrders();
    if (replaced.length) commit();
    return;
  }
  audio.play('click');
  const res = await sdk.showRewarded();
  if (res.status === 'rewarded') {
    const r = doubleOrder(state, orderId, rng, Date.now());
    if (!r.ok) {
      ui.renderOrders();
      return;
    }
    state.stats.adsWatched++;
    const unlocked = (r.achievements || []).concat(checkAchievements(state));
    ui.clearSelection();
    ui.renderAll();
    ui.fxOrder(r.newOrder.id, r.coins, r.xp);
    ui.bumpCoins();
    audio.play('adReward');
    haptic(14);
    ui.setMascotMood('happy');
    ui.toast(t('toast.orderDoubled', { coins: formatNumber(r.coins) }), 'success');
    notifyAchievements(unlocked);
    commit();
    if (r.levels.length) queueLevelUps(r.levels);
  } else if (res.status === 'closed') {
    ui.toast(t('toast.adNoReward'), 'warn');
  } else if (res.status !== 'busy') {
    ui.toast(t('toast.adUnavailable'), 'warn');
  }
}

function onRefreshOrder(orderId) {
  if (isPaused() || ui.isModalOpen || sdk.adBusy) return;
  const res = replaceOrder(state, orderId, rng, Date.now(), 'manual');
  if (!res.ok) return;
  audio.play('click');
  ui.renderOrders();
  commit();
}

function onEnergyPill() {
  if (isPaused() || ui.isModalOpen) return;
  const now = Date.now();
  applyEnergyRegen(state, now);
  if (state.energy < 1) {
    audio.play('click');
    ui.showNoEnergy({
      nextInMs: energyNextInMs(state, now),
      onAd: onAdEnergy,
      onBuy: onBuyEnergy,
    });
  } else {
    ui.toast(t('shop.energy.desc'), 'info', 2200);
  }
}

function onToggleSound() {
  state.settings.sound = state.settings.sound === false;
  audio.setMuted(!state.settings.sound);
  if (state.settings.sound) {
    audio.play('click');
    ui.pulseSound();
  }
  ui.renderHud();
  commit();
}

function onToggleLang() {
  if (isPaused() || ui.isModalOpen) return;
  const next = getLang() === 'ru' ? 'en' : 'ru';
  setLang(next);
  audio.play('language');
  ui.applyStaticTexts();
  ui.renderAll();
  ui.toast(t('language.changed', { lang: next === 'ru' ? 'Русский' : 'English' }), 'info', 2200);
}

function onOpenHelp() {
  if (isPaused() || ui.isModalOpen) return;
  audio.play('click');
  ui.showHelp({ version: APP_VERSION, onReset: resetProgress });
}

function onOpenCollection() {
  if (isPaused() || ui.isModalOpen) return;
  audio.play('click');
  ui.openCollection();
}

function onOpenStats() {
  if (isPaused() || ui.isModalOpen) return;
  audio.play('click');
  ui.showStats();
}

function onOpenAchievements() {
  if (isPaused() || ui.isModalOpen) return;
  audio.play('click');
  ui.showAchievements();
}

function onOpenDaily() {
  if (isPaused() || ui.isModalOpen) return;
  audio.play('click');
  ui.showDaily();
}

function onOpenPrestige() {
  if (isPaused() || ui.isModalOpen) return;
  audio.play('click');
  ui.showPrestige();
}

/** Подтверждённый перезапуск престижа (модалка уже закрыта). */
function onPrestigeReset() {
  if (!state) return;
  const res = prestigeReset(state, Date.now(), rng);
  if (!res.ok) {
    ui.showPrestige();
    return;
  }
  pendingLevelUps.length = 0;
  clearTimeout(levelUpTimer);
  ui.clearSelection();
  ui.renderAll();
  audio.play('jingle');
  fx.confetti(140);
  ui.setMascotMood('wow');
  ui.toast(t('toast.prestigeDone', {
    gain: res.gain, points: res.points, bonus: res.bonusPercent,
  }), 'success', 3400);
  commit();
  sdk.submitScore(getLeaderboardScore(state));
}

/** Нажатие «Забрать» в модалке ежедневной награды (модалка уже на паузе). */
function onClaimDaily() {
  if (!state) return;
  const res = claimDailyReward(state, Date.now());
  if (!res.ok) {
    ui.showDaily();
    return;
  }
  ui.renderAll();
  ui.bumpCoins();
  audio.play('bonus');
  fx.confetti(70);
  ui.setMascotMood('happy');
  ui.toast(t('toast.dailyClaimed', { day: res.day, coins: formatNumber(res.reward) }), 'success', 3000);
  notifyAchievements(res.achievements);
  commit();
  ui.showDaily();
}

function resetProgress() {
  const sound = state.settings.sound !== false;
  pendingLevelUps.length = 0;
  clearTimeout(levelUpTimer);
  state = createInitialState(Date.now(), rng);
  state.settings.sound = sound;
  audio.setMuted(!sound);
  ui.setGame(state);
  ui.clearSelection();
  ui.renderAll();
  writeLocalSave(storage, state);
  cloudDirty = true;
  cloudFailures = 0;
  pushCloudNow();
  ui.toast(t('toast.restart'), 'info');
}

async function onOpenLeaderboard() {
  if (isPaused() || ui.isModalOpen) return;
  audio.play('click');
  ui.openLeaderboard();
  sdk.submitScore(getLeaderboardScore(state));
  const res = await sdk.getLeaderboard();
  ui.renderLeaderboard(res, getLeaderboardScore(state));
}

const handlers = {
  onUserGesture: () => { audio.unlock(); },
  onSpawn,
  onMove,
  onSell,
  onUpgradeGenerator,
  onBuyEnergy,
  onAdEnergy,
  onClaimOrder,
  onDoubleOrder,
  onRefreshOrder,
  onToggleSound,
  onToggleLang,
  onOpenHelp,
  onOpenCollection,
  onOpenStats,
  onOpenAchievements,
  onOpenDaily,
  onClaimDaily,
  onOpenPrestige,
  onPrestigeReset,
  onOpenLeaderboard,
  onEnergyPill,
  onCoinPill: () => {},
  onModalOpen: () => pause('modal'),
  onModalClose: onModalClosed,
  onAchievementsSeen: () => {
    ui.renderHud();
    ui.renderBrain();
    commit();
  },
};

// ─── Игровой цикл ────────────────────────────────────────────────────────────

let lastTickAt = Date.now();
let lastSeenBeat = Date.now();

function gameTick() {
  if (!state || document.hidden) return;
  const now = Date.now();
  const dt = Math.min(2, Math.max(0, (now - lastTickAt) / 1000));
  lastTickAt = now;
  // Отметка присутствия: пока вкладка открыта, отсутствием это не считается.
  if (now - lastSeenBeat >= 30_000) {
    lastSeenBeat = now;
    state.lastSeenAt = now;
  }

  if (!isPaused()) {
    state.stats.playSec += dt;
    const before = state.energy;
    applyEnergyRegen(state, now);
    const replaced = expireClaimedOrders(state, rng, now);
    if (replaced.length) ui.renderOrders();
    if (state.energy !== before) {
      ui.renderHud();
      ui.renderShop();
      ui.renderBoard();
    }
    const unlocked = checkAchievements(state);
    if (unlocked.length) {
      ui.renderHud();
      ui.renderBrain();
      ui.renderShop();
      notifyAchievements(unlocked);
      commit();
    }
  }
  ui.tick(now);

  if (now - lastPeriodicSave > 8000) {
    lastPeriodicSave = now;
    saveLocal();
  }
}

// ─── Облачная синхронизация при старте ───────────────────────────────────────

function adoptState(cs, fromCloud) {
  state = cs;
  pendingLevelUps.length = 0;
  clearTimeout(levelUpTimer);
  applyEnergyRegen(state, Date.now());
  audio.setMuted(state.settings.sound === false);
  ui.setGame(state);
  ui.renderAll();
  saveLocal();
  if (fromCloud) {
    ui.toast(t('toast.cloudLoaded'), 'success');
    sdk.submitScore(getLeaderboardScore(state));
  }
}

async function syncCloudOnBoot(attempt = 0) {
  if (!sdk.player || cloudSuspended) return;
  const res = await sdk.loadCloud();
  const now = Date.now();
  if (!res || !res.ok) {
    // Не перезаписываем облако, пока не прочитали его: ошибка сети/таймаут могут скрывать свежий прогресс.
    console.warn('[cloud] load failed:', res && res.reason);
    if (attempt < 2 && !cloudSuspended) {
      setTimeout(() => {
        syncCloudOnBoot(attempt + 1).catch((e) => console.warn('[cloud] sync failed:', e));
      }, 5000 * (attempt + 1));
    }
    return;
  }
  cloudSynced = true;
  cloudFailures = 0;
  if (preferCloudOnBoot) {
    // После диалога выбора аккаунта доверяем выбранному облачному прогрессу, даже если локальный новее.
    preferCloudOnBoot = false;
    try { sessionStorage.removeItem(ACCOUNT_SWITCH_KEY); } catch { /* ignore */ }
    const cs = res.save ? sanitizeState(res.save, now, rng) : null;
    if (cs) {
      adoptState(cs, true);
      return;
    }
  }
  const merged = mergeSaves({
    local: hadLocalSave ? state : null,
    cloud: res.save,
    sanitize: (raw) => sanitizeState(raw, now, rng),
    now,
    rng,
  });
  if (merged.source === 'cloud' && merged.state) {
    // Облако свежее (например, игрок играл с другого устройства) — принимаем его.
    adoptState(merged.state, true);
    return;
  }
  if (merged.source === 'none' || merged.pushCloud) cloudDirty = true;
  if (cloudDirty) pushCloudNow();
  sdk.submitScore(getLeaderboardScore(state));
}

// ─── Запуск ──────────────────────────────────────────────────────────────────

function showFatal(message) {
  const note = document.getElementById('bootNote');
  if (note) note.textContent = message;
  console.error('[NeuroEvolution]', message);
}

async function boot() {
  try {
    setLang((typeof navigator !== 'undefined' && navigator.language) || 'ru');

    // 1. Yandex Games SDK (не дольше таймаута; при недоступности — локальный режим / mock на localhost).
    await sdk.init({
      onPause: () => {
        pause('platform');
        flushSave();
      },
      onResume: () => resume('platform'),
      onAdOpen: () => pause('ad'),
      onAdClose: () => resume('ad'),
      onAccountDialogOpen: () => {
        cloudSuspended = true;
        clearTimeout(cloudTimer);
        pause('account');
      },
      onAccountSwitch: () => {
        // Не пишем старый прогресс в облако после выбора аккаунта: перезагружаемся и читаем выбранный.
        cloudSuspended = true;
        clearTimeout(cloudTimer);
        try { sessionStorage.setItem(ACCOUNT_SWITCH_KEY, '1'); } catch { /* ignore */ }
        window.location.reload();
      },
    });
    setLang(sdk.lang || (typeof navigator !== 'undefined' && navigator.language) || 'ru');

    // 2. Хранилище и сохранение.
    storage = await createStorage(sdk.ysdk);
    rng = createRng(((Date.now() & 0xffffffff) ^ Math.floor(Math.random() * 0xffffffff)) >>> 0);
    try {
      preferCloudOnBoot = sessionStorage.getItem(ACCOUNT_SWITCH_KEY) === '1';
    } catch { preferCloudOnBoot = false; }
    const now = Date.now();
    const rawLocal = readLocalSave(storage);
    const local = rawLocal ? sanitizeState(rawLocal, now, rng) : null;
    hadLocalSave = !!local;
    let offlineGain = 0;
    let offlineElapsed = 0;
    let returnSummary = null;
    if (local) {
      state = local;
      const before = state.energy;
      applyEnergyRegen(state, now);
      offlineGain = state.energy - before;
      const lastSeen = Number(state.lastSeenAt) || Number(state.updatedAt) || now;
      offlineElapsed = Math.max(0, now - lastSeen);
      returnSummary = getReturnSummary(state, offlineElapsed, offlineGain);
    } else {
      state = createInitialState(now, rng);
      state.updatedAt = now;
    }
    const showWelcome = !!(returnSummary && returnSummary.show && hadLocalSave);
    audio.setMuted(state.settings.sound === false);

    // 3. UI и живой нейронный фон.
    ambient.attach(document.getElementById('bgCanvas'));
    ui = new UI(handlers);
    ui.init(state);
    ui.el.boot?.classList.add('is-hide');
    ui.el.app.hidden = false;
    started = true;
    lastTickAt = Date.now();
    lastPeriodicSave = Date.now();

    // 4. Игра готова к взаимодействию — сообщаем платформе.
    sdk.ready();
    // Сводка возвращения важнее автопоказа подарка дня: она не должна открываться поверх.
    if (showWelcome) ui.showWelcome(returnSummary);
    else if (getDailyStatus(state, Date.now()).canClaim) ui.showDaily();
    applyPauseState();
    saveLocal();
    lastSeenBeat = Date.now();
    setInterval(gameTick, 250);

    if (!showWelcome && offlineGain > 0 && offlineElapsed > 30_000) {
      setTimeout(() => ui.toast(t('toast.offlineEnergy', { n: offlineGain }), 'success', 3000), 500);
    }

    // 5. Синхронизация с облаком и рейтингом — в фоне, не блокируя старт.
    syncCloudOnBoot().catch((e) => console.warn('[cloud] sync failed:', e));

    // Отладочные хуки для QA (не влияют на игру).
    window.__NEURO_DEBUG__ = {
      getState: () => snapshotSave(state),
      /** Быстро подменить часть состояния (для проверки сценариев QA). */
      setState: (patch = {}) => {
        const nowPatch = Date.now();
        const merged = { ...snapshotSave(state), ...patch, updatedAt: nowPatch };
        const cs = sanitizeState(merged, nowPatch, rng);
        if (!cs) return false;
        state = cs;
        applyEnergyRegen(state, Date.now());
        audio.setMuted(state.settings.sound === false);
        ui.setGame(state);
        ui.renderAll();
        commit();
        return true;
      },
      getSdkLog: () => sdk._log.slice(),
      isPaused: () => isPaused(),
      sdk,
      ui,
      /** Открыть любую модалку для QA-скриншотов. */
      openModal: (kind) => {
        if (!ui || !state) return false;
        if (ui.isModalOpen) ui.closeModal();
        const now = Date.now();
        if (kind === 'ach' || kind === 'achievements') ui.showAchievements();
        else if (kind === 'collection' || kind === 'evo') ui.openCollection();
        else if (kind === 'stats') ui.showStats();
        else if (kind === 'daily') ui.showDaily();
        else if (kind === 'prestige') ui.showPrestige();
        else if (kind === 'prestige-confirm') ui.showPrestigeConfirm();
        else if (kind === 'help') ui.showHelp({ version: APP_VERSION, onReset: resetProgress });
        else if (kind === 'reset') ui.showResetConfirm(() => {});
        else if (kind === 'leaderboard') {
          ui.openLeaderboard();
          sdk.getLeaderboard().then((r) => ui.renderLeaderboard(r, getLeaderboardScore(state)));
        } else if (kind === 'noenergy') {
          ui.showNoEnergy({ nextInMs: energyNextInMs(state, now), onAd: onAdEnergy, onBuy: onBuyEnergy });
        } else if (kind === 'full') ui.showBoardFull();
        else if (kind === 'levelup') ui.showLevelUp(Math.min(state.brainLevel + 1, 99), 100);
        else if (kind === 'singularity') ui.showSingularity({ count: 1 });
        else if (kind === 'welcome') ui.showWelcome(getReturnSummary(state, 31 * 60 * 1000, 3));
        else return false;
        return true;
      },
      /** Показать сводку возвращения с заданным временем отсутствия (мс). */
      showWelcomeFor: (ms) => {
        if (!ui || !state) return null;
        const summary = getReturnSummary(state, Math.max(0, Number(ms) || 0), 0);
        if (ui.isModalOpen) ui.closeModal();
        ui.showWelcome(summary);
        return summary;
      },
    };
  } catch (e) {
    console.error('[NeuroEvolution] boot failed:', e);
    showFatal('Ошибка запуска: ' + (e && e.message ? e.message : String(e)));
    try { sdk.ready(); } catch { /* ignore */ }
  }
}

// ─── Глобальные события жизненного цикла ────────────────────────────────────

let hiddenAt = 0;

function onVisibilityChange() {
  if (!state) return;
  if (document.hidden) {
    hiddenAt = Date.now();
    state.lastSeenAt = hiddenAt;
    pause('hidden');
    // Требование 1.9: сохраняем прогресс при сворачивании/смене ориентации.
    flushSave();
  } else {
    const now = Date.now();
    const awayMs = hiddenAt ? Math.max(0, now - hiddenAt) : 0;
    hiddenAt = 0;
    lastSeenBeat = now;
    const before = state.energy;
    resume('hidden');
    applyEnergyRegen(state, now);
    const gained = state.energy - before;
    lastTickAt = now;
    ui.renderAll();
    ui.tick(now);
    const summary = getReturnSummary(state, awayMs, gained);
    if (summary.show && !ui.isModalOpen) {
      ui.showWelcome(summary);
      flushSave();
    } else if (!summary.show && gained > 0 && awayMs > 15_000) {
      ui.toast(t('toast.offlineEnergy', { n: gained }), 'success');
    }
  }
}

document.addEventListener('visibilitychange', onVisibilityChange);
window.addEventListener('pagehide', () => {
  if (state) flushSave();
});
// Первый pointerdown в любом месте интерфейса синхронно разблокирует WebAudio (iOS Safari).
window.addEventListener('pointerdown', () => { audio.unlock(); }, { capture: true, passive: true });

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot);
} else {
  boot();
}

function getStateForTests() { return state; }

export { boot, handlers, pause, resume, isPaused, getStateForTests };
