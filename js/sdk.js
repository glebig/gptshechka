/**
 * Адаптер Yandex Games SDK (актуальный SDK: /sdk.js, YaGames.init()).
 *
 * Реализовано по официальной документации:
 *  - инициализация:  https://yandex.ru/dev/games/doc/ru/sdk/sdk-about
 *  - LoadingAPI/GameplayAPI: https://yandex.ru/dev/games/doc/ru/sdk/sdk-game-events
 *  - события паузы:  https://yandex.ru/dev/games/doc/ru/sdk/sdk-events
 *  - игрок и данные: https://yandex.ru/dev/games/doc/ru/sdk/sdk-player
 *  - реклама:        https://yandex.ru/dev/games/doc/ru/sdk/sdk-adv
 *  - лидерборды:     https://yandex.ru/dev/games/doc/ru/sdk/sdk-leaderboard
 *
 * Вне площадки Яндекс Игр (локальная разработка) автоматически включается mock-режим,
 * чтобы можно было проверить рекламу, облачные сохранения и рейтинг.
 * Отключить mock: ?sdk=off. Включить принудительно: ?sdk=mock.
 */
import {
  LEADERBOARD_NAME, FULLSCREEN_AD_COOLDOWN_MS, FULLSCREEN_AD_MIN_SESSION_MS,
} from './config.js';

const INIT_TIMEOUT_MS = 6000;
const CALL_TIMEOUT_MS = 5000;
const STATE_KEY = 'save';

function withTimeout(promise, ms, onTimeout) {
  return new Promise((resolve) => {
    let done = false;
    const timer = setTimeout(() => {
      if (done) return;
      done = true;
      resolve(onTimeout);
    }, ms);
    Promise.resolve(promise).then(
      (v) => { if (!done) { done = true; clearTimeout(timer); resolve(v); } },
      (e) => { if (!done) { done = true; clearTimeout(timer); resolve(onTimeout); console.warn('[SDK] call failed:', e); } },
    );
  });
}

function isLocalHost() {
  try {
    const h = window.location.hostname;
    return h === 'localhost' || h === '127.0.0.1' || h === '0.0.0.0' || h === '[::1]' || h === '';
  } catch { return false; }
}

/** Mock SDK для локальной разработки (не попадает в продакшн-поток на площадке). */
function createMockSdk(mock) {
  const listeners = {};
  const emit = (name) => { if (listeners[name]) listeners[name](); };
  let storedPlayerName = 'Test Player';
  const readCloud = () => {
    try { return JSON.parse(window.localStorage.getItem('neuro-mock-cloud') || '{}'); } catch { return {}; }
  };
  const writeCloud = (obj) => {
    try { window.localStorage.setItem('neuro-mock-cloud', JSON.stringify(obj)); } catch { /* ignore */ }
  };
  return {
    __mock: true,
    environment: { i18n: { lang: (typeof navigator !== 'undefined' && navigator.language) || 'ru' } },
    features: {
      LoadingAPI: { ready: () => mock.log('LoadingAPI.ready()') },
      GameplayAPI: { start: () => mock.log('GameplayAPI.start()'), stop: () => mock.log('GameplayAPI.stop()') },
    },
    on: (event, cb) => { listeners[event] = cb; return () => { delete listeners[event]; }; },
    off: (event, cb) => { if (listeners[event] === cb) delete listeners[event]; },
    EVENTS: { ACCOUNT_SELECTION_DIALOG_CLOSED: 'ACCOUNT_SELECTION_DIALOG_CLOSED' },
    emit,
    async isAvailableMethod() { return true; },
    async getPlayer() {
      return {
        isAuthorized: () => true,
        getUniqueID: () => 'mock-user-1',
        getName: () => storedPlayerName,
        getMode: () => 'full',
        async getData(keys) {
          const all = readCloud();
          if (!keys) return all;
          const out = {};
          for (const k of keys) if (k in all) out[k] = all[k];
          return out;
        },
        async setData(data) {
          writeCloud({ ...readCloud(), ...data });
          mock.log('player.setData() — mock cloud saved');
        },
        setStats: async () => {},
        getStats: async () => ({}),
        incrementStats: async () => ({}),
      };
    },
    adv: {
      showRewardedVideo({ callbacks = {} } = {}) {
        setTimeout(() => callbacks.onOpen && callbacks.onOpen(), 60);
        setTimeout(() => callbacks.onRewarded && callbacks.onRewarded(), 700);
        setTimeout(() => callbacks.onClose && callbacks.onClose(true), 1100);
      },
      showFullscreenAdv({ callbacks = {} } = {}) {
        setTimeout(() => callbacks.onOpen && callbacks.onOpen(), 60);
        setTimeout(() => callbacks.onClose && callbacks.onClose(true), 1000);
      },
      async getBannerAdvStatus() { return { stickyAdvIsShowing: false, reason: 'ADV_IS_NOT_CONNECTED' }; },
    },
    leaderboards: {
      async setScore(name, score) { mock.log(`leaderboards.setScore(${name}, ${score})`); },
      async getEntries() {
        return {
          userRank: 4,
          entries: [
            { rank: 1, score: 17, player: { publicName: 'НейроМастер', uniqueID: 'u1', getAvatarSrc: () => '' } },
            { rank: 2, score: 12, player: { publicName: 'AI_Wizard', uniqueID: 'u2', getAvatarSrc: () => '' } },
            { rank: 3, score: 9, player: { publicName: 'DataMiner', uniqueID: 'u3', getAvatarSrc: () => '' } },
            { rank: 4, score: 5, player: { publicName: 'Test Player', uniqueID: 'mock-user-1', getAvatarSrc: () => '' } },
          ],
        };
      },
      async getDescription() { return { name: LEADERBOARD_NAME, title: { ru: 'ИИ-мозг', en: 'AI Brain' } }; },
    },
  };
}

export const sdk = {
  /** @type {any} */ ysdk: null,
  /** @type {any} */ player: null,
  available: false,
  isMock: false,
  playerAuthorized: false,
  lang: null,
  /** @type {{onAdOpen?: Function, onAdClose?: Function, onPause?: Function, onResume?: Function, onAccountSwitch?: Function}} */
  hooks: {},
  sessionStart: Date.now(),
  lastFullscreenAt: 0,
  _rewardBusy: false,
  _fullscreenBusy: false,
  _lastScoreAt: 0,
  _lastScoreValue: -1,
  _methodCache: new Map(),
  _log: [],

  log(msg) {
    this._log.push(`[${new Date().toISOString().slice(11, 19)}] ${msg}`);
    if (this._log.length > 60) this._log.shift();
    if (this.isMock) console.info('[mock-sdk]', msg);
  },

  /** Инициализация SDK. Никогда не бросает исключение — при любой ошибке возвращает управление игре. */
  async init(hooks = {}) {
    this.hooks = hooks;
    this.sessionStart = Date.now();
    const params = new URLSearchParams(window.location.search);
    const forceOff = params.get('sdk') === 'off';
    const forceMock = params.get('sdk') === 'mock';

    if (!forceOff && forceMock) {
      this.ysdk = createMockSdk(this);
      this.isMock = true;
    } else if (!forceOff && typeof window.YaGames !== 'undefined') {
      try {
        this.ysdk = await withTimeout(window.YaGames.init(), INIT_TIMEOUT_MS, null);
      } catch (e) {
        console.warn('[SDK] YaGames.init() failed:', e);
        this.ysdk = null;
      }
    }
    if (!this.ysdk && !forceOff && isLocalHost()) {
      // Локальная разработка: SDK-скрипт недоступен → включаем mock, чтобы проверить все интеграции.
      this.ysdk = createMockSdk(this);
      this.isMock = true;
    }

    if (this.ysdk) {
      this.available = true;
      this.log(this.isMock ? 'Mock SDK active' : 'Yandex Games SDK initialized');
      this._bindEvents();
      try {
        this.lang = this.ysdk.environment?.i18n?.lang || null;
      } catch { this.lang = null; }
      this.player = await withTimeout(this.ysdk.getPlayer({ scopes: false }), CALL_TIMEOUT_MS, null);
      try {
        this.playerAuthorized = !!(this.player && this.player.isAuthorized && this.player.isAuthorized());
      } catch { this.playerAuthorized = false; }
    } else {
      this.log('SDK unavailable — running in standalone mode');
    }
    return { available: this.available, lang: this.lang, isMock: this.isMock };
  },

  _bindEvents() {
    const y = this.ysdk;
    try {
      // События паузы/возобновления (в т.ч. стартовая реклама, показ нашей рекламы, сворачивание вкладки).
      // ВАЖНО: у части версий SDK метод называется ysdk.on / ysdk.off; события — строки из документации.
      y.on?.('game_api_pause', () => {
        this.log('event game_api_pause');
        this.hooks.onPause?.('platform');
      });
      y.on?.('game_api_resume', () => {
        this.log('event game_api_resume');
        this.hooks.onResume?.('platform');
      });
      // Смена аккаунта через диалог выбора прогресса — перезагружаем игру и заново читаем данные.
      const accEvent = y.EVENTS?.ACCOUNT_SELECTION_DIALOG_CLOSED;
      if (accEvent) {
        y.on?.(accEvent, () => {
          this.log('event ACCOUNT_SELECTION_DIALOG_CLOSED');
          this.hooks.onAccountSwitch?.();
        });
      }
    } catch (e) {
      console.warn('[SDK] _bindEvents failed:', e);
    }
  },

  /** Game Ready: вызывается, когда игра полностью готова к взаимодействию. */
  ready() {
    try {
      this.ysdk?.features?.LoadingAPI?.ready?.();
      if (!this.isMock) this.log('LoadingAPI.ready()');
    } catch (e) { console.warn('[SDK] LoadingAPI.ready failed:', e); }
  },

  gameplayStart() {
    try { this.ysdk?.features?.GameplayAPI?.start?.(); } catch { /* ignore */ }
  },

  gameplayStop() {
    try { this.ysdk?.features?.GameplayAPI?.stop?.(); } catch { /* ignore */ }
  },

  async isMethodAvailable(name) {
    if (!this.ysdk) return false;
    if (this._methodCache.has(name)) return this._methodCache.get(name);
    let ok = false;
    try {
      ok = !!(await withTimeout(this.ysdk.isAvailableMethod(name), 2500, false));
    } catch { ok = false; }
    this._methodCache.set(name, ok);
    return ok;
  },

  // ─── Облачные сохранения ───────────────────────────────────────────────────

  /** Читает облачное сохранение. Возвращает { save } или null. */
  async loadCloud() {
    if (!this.player) return null;
    try {
      const data = await withTimeout(this.player.getData([STATE_KEY]), CALL_TIMEOUT_MS, null);
      if (!data || typeof data !== 'object') return null;
      const save = data[STATE_KEY];
      if (save && typeof save === 'object') {
        this.log('cloud save loaded');
        return save;
      }
    } catch (e) {
      console.warn('[SDK] loadCloud failed:', e);
    }
    return null;
  },

  /** Пишет сохранение в облако (flush=true — немедленная отправка). */
  async saveCloud(state) {
    if (!this.player) return false;
    try {
      await this.player.setData({ [STATE_KEY]: state }, true);
      return true;
    } catch (e) {
      console.warn('[SDK] saveCloud failed:', e);
      return false;
    }
  },

  // ─── Реклама ───────────────────────────────────────────────────────────────

  get adBusy() {
    return this._rewardBusy || this._fullscreenBusy;
  },

  _adOpen() {
    try { this.hooks.onAdOpen?.(); } catch (e) { console.warn(e); }
  },

  _adClose() {
    try { this.hooks.onAdClose?.(); } catch (e) { console.warn(e); }
  },

  /**
   * Rewarded video. Промис резолвится после закрытия рекламы:
   *  'rewarded' — просмотр засчитан (onRewarded), 'closed' — закрыта без награды, 'error' — ошибка/недоступна, 'busy' — уже идёт показ.
   */
  showRewarded() {
    if (this._rewardBusy) return Promise.resolve({ status: 'busy' });
    if (!this.ysdk?.adv?.showRewardedVideo) return Promise.resolve({ status: 'error' });
    this._rewardBusy = true;
    return new Promise((resolve) => {
      let rewarded = false;
      let finished = false;
      let watchdog = null;
      const finish = (status) => {
        if (finished) return;
        finished = true;
        clearTimeout(watchdog);
        this._rewardBusy = false;
        this._adClose();
        this.log(`rewarded finished: ${status}`);
        resolve({ status });
      };
      watchdog = setTimeout(() => finish('error'), 180_000);
      this._adOpen();
      try {
        this.ysdk.adv.showRewardedVideo({
          callbacks: {
            onOpen: () => { this._adOpen(); },
            onRewarded: () => { rewarded = true; this.log('rewarded: onRewarded'); },
            onClose: (wasShown) => finish(rewarded ? 'rewarded' : (wasShown ? 'closed' : 'error')),
            onError: (err) => { this.log('rewarded error: ' + JSON.stringify(err || {})); finish('error'); },
          },
        });
      } catch (e) {
        console.warn('[SDK] showRewardedVideo threw:', e);
        finish('error');
      }
    });
  },

  /** Можно ли сейчас показать полноэкранную рекламу (кулдаун + минимальное время сессии). */
  canShowFullscreen(now = Date.now()) {
    if (!this.ysdk?.adv?.showFullscreenAdv) return false;
    if (this.adBusy) return false;
    if (now - this.sessionStart < FULLSCREEN_AD_MIN_SESSION_MS) return false;
    if (now - this.lastFullscreenAt < FULLSCREEN_AD_COOLDOWN_MS) return false;
    return true;
  },

  /** Полноэкранная реклама. Резолвится { shown: boolean }. */
  showFullscreen() {
    if (!this.ysdk?.adv?.showFullscreenAdv) return Promise.resolve({ shown: false });
    if (this._fullscreenBusy) return Promise.resolve({ shown: false });
    if (!this.canShowFullscreen()) return Promise.resolve({ shown: false });
    this._fullscreenBusy = true;
    this.lastFullscreenAt = Date.now();
    return new Promise((resolve) => {
      let finished = false;
      let watchdog = null;
      const finish = (shown) => {
        if (finished) return;
        finished = true;
        clearTimeout(watchdog);
        this._fullscreenBusy = false;
        this._adClose();
        this.log(`fullscreen finished: shown=${shown}`);
        resolve({ shown });
      };
      watchdog = setTimeout(() => finish(false), 120_000);
      this._adOpen();
      try {
        this.ysdk.adv.showFullscreenAdv({
          callbacks: {
            onOpen: () => { this._adOpen(); },
            onClose: (wasShown) => finish(!!wasShown),
            onError: (err) => { this.log('fullscreen error: ' + JSON.stringify(err || {})); finish(false); },
          },
        });
      } catch (e) {
        console.warn('[SDK] showFullscreenAdv threw:', e);
        finish(false);
      }
    });
  },

  // ─── Лидерборды ────────────────────────────────────────────────────────────

  /** Отправляет результат (уровень ИИ-мозга) в лидерборд. Тихо игнорирует ошибки/лимиты. */
  async submitScore(score) {
    if (!this.ysdk?.leaderboards?.setScore) return { ok: false, reason: 'unavailable' };
    if (!Number.isFinite(score) || score <= 0) return { ok: false, reason: 'badscore' };
    const now = Date.now();
    if (now - this._lastScoreAt < 1100) return { ok: false, reason: 'throttle' };
    if (score <= this._lastScoreValue) return { ok: false, reason: 'notimproved' };
    const available = await this.isMethodAvailable('leaderboards.setScore');
    if (!available) return { ok: false, reason: this.playerAuthorized ? 'unavailable' : 'notAuth' };
    this._lastScoreAt = Date.now();
    try {
      await this.ysdk.leaderboards.setScore(LEADERBOARD_NAME, Math.floor(score));
      this._lastScoreValue = score;
      this.log(`leaderboard score submitted: ${score}`);
      return { ok: true };
    } catch (e) {
      console.warn('[SDK] setScore failed:', e);
      return { ok: false, reason: 'error' };
    }
  },

  /**
   * Загружает рейтинг. Возвращает:
   *  { ok: true, entries, userRank, authorized } | { ok: false, reason: 'notAuth'|'unavailable' }
   */
  async getLeaderboard() {
    if (!this.ysdk?.leaderboards?.getEntries) return { ok: false, reason: 'unavailable' };
    const authorized = !!this.playerAuthorized;
    if (!authorized) return { ok: false, reason: 'notAuth', authorized: false };
    const available = await this.isMethodAvailable('leaderboards.getEntries');
    if (!available) return { ok: false, reason: 'unavailable', authorized };
    try {
      const res = await withTimeout(
        this.ysdk.leaderboards.getEntries(LEADERBOARD_NAME, {
          quantityTop: 10,
          includeUser: authorized,
          quantityAround: 3,
        }),
        6000,
        null,
      );
      if (!res || !Array.isArray(res.entries)) return { ok: false, reason: 'unavailable' };
      let myId = '';
      try { myId = this.player?.getUniqueID?.() || ''; } catch { myId = ''; }
      const entries = res.entries.map((e) => ({
        rank: e.rank,
        score: e.score,
        name: e.player?.publicName || '',
        avatar: (() => { try { return e.player?.getAvatarSrc?.('small') || ''; } catch { return ''; } })(),
        isMe: !!myId && e.player?.uniqueID === myId,
      }));
      return { ok: true, entries, userRank: res.userRank || 0, authorized };
    } catch (e) {
      console.warn('[SDK] getEntries failed:', e);
      return { ok: false, reason: 'unavailable' };
    }
  },
};

/** Диагностика для QA: window.__NEURO_DEBUG__.sdkLog() */
export function sdkLog() {
  return sdk._log.slice();
}
