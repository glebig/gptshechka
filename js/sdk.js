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
const CLOUD_TIMEOUT_MS = 8000;
const SCORE_COOLDOWN_MS = 1100;
const STATE_KEY = 'save';
const TIMEOUT = Symbol('timeout');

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
    EVENTS: {
      ACCOUNT_SELECTION_DIALOG_OPENED: 'ACCOUNT_SELECTION_DIALOG_OPENED',
      ACCOUNT_SELECTION_DIALOG_CLOSED: 'ACCOUNT_SELECTION_DIALOG_CLOSED',
    },
    emit,
    async isAvailableMethod() { return true; },
    async getStorage() {
      return {
        getItem: (k) => window.localStorage.getItem(k),
        setItem: (k, v) => window.localStorage.setItem(k, v),
        removeItem: (k) => window.localStorage.removeItem(k),
      };
    },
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
  /** @type {{onAdOpen?: Function, onAdClose?: Function, onPause?: Function, onResume?: Function, onAccountDialogOpen?: Function, onAccountSwitch?: Function}} */
  hooks: {},
  sessionStart: Date.now(),
  lastFullscreenAt: 0,
  _rewardBusy: false,
  _fullscreenBusy: false,
  _lastScoreAt: 0,
  _lastScoreValue: -1,
  _scorePending: null,
  _scoreTimer: 0,
  _scoreInFlight: false,
  _methodCache: new Map(),
  _readySent: false,
  _log: [],

  log(msg) {
    this._log.push(`[${new Date().toISOString().slice(11, 19)}] ${msg}`);
    if (this._log.length > 60) this._log.shift();
    if (this.isMock) console.info('[mock-sdk]', msg);
  },

  /** Инициализация SDK. Никогда не бросает исключение — при любой ошибке возвращает управление игре. */
  async init(hooks = {}) {
    this.hooks = hooks || {};
    this.sessionStart = Date.now();
    this.ysdk = null;
    this.player = null;
    this.available = false;
    this.isMock = false;
    this.playerAuthorized = false;
    this.lang = null;
    this.lastFullscreenAt = 0;
    this._rewardBusy = false;
    this._fullscreenBusy = false;
    this._lastScoreAt = 0;
    this._lastScoreValue = -1;
    this._scorePending = null;
    if (this._scoreTimer) { clearTimeout(this._scoreTimer); this._scoreTimer = 0; }
    this._scoreInFlight = false;
    this._methodCache.clear();
    this._readySent = false;
    this._log = [];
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
      // Диалог выбора прогресса: на открытии останавливаем синхронизацию,
      // после закрытия перезагружаем игру и заново читаем выбранный прогресс.
      const accOpenEvent = y.EVENTS?.ACCOUNT_SELECTION_DIALOG_OPENED || 'ACCOUNT_SELECTION_DIALOG_OPENED';
      y.on?.(accOpenEvent, () => {
        this.log('event ACCOUNT_SELECTION_DIALOG_OPENED');
        this._methodCache.clear();
        this.hooks.onAccountDialogOpen?.();
      });
      const accCloseEvent = y.EVENTS?.ACCOUNT_SELECTION_DIALOG_CLOSED || 'ACCOUNT_SELECTION_DIALOG_CLOSED';
      y.on?.(accCloseEvent, () => {
        this.log('event ACCOUNT_SELECTION_DIALOG_CLOSED');
        this._methodCache.clear();
        this.hooks.onAccountSwitch?.();
      });
    } catch (e) {
      console.warn('[SDK] _bindEvents failed:', e);
    }
  },

  /** Game Ready: вызывается, когда игра полностью готова к взаимодействию. */
  ready() {
    if (this._readySent) return;
    this._readySent = true;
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
    if (this._methodCache.get(name) === true) return true;
    let ok = false;
    try {
      ok = !!(await withTimeout(this.ysdk.isAvailableMethod(name), 2500, false));
    } catch { ok = false; }
    // Кешируем только успех: временная ошибка/таймаут не должны блокировать метод до конца сессии.
    if (ok) this._methodCache.set(name, true);
    return ok;
  },

  // ─── Облачные сохранения ───────────────────────────────────────────────────

  /**
   * Читает облачное сохранение.
   * @returns {Promise<{ok: true, save: object|null} | {ok: false, reason: string}>}
   *   ok=false при ошибке/таймауте — вызывающий код не должен перезаписывать облако, не прочитав его.
   */
  async loadCloud() {
    if (!this.player) return { ok: false, reason: 'noPlayer' };
    try {
      const data = await withTimeout(this.player.getData([STATE_KEY]), CLOUD_TIMEOUT_MS, TIMEOUT);
      if (data === TIMEOUT) {
        this.log('cloud load failed: timeout/error');
        return { ok: false, reason: 'timeout' };
      }
      if (!data || typeof data !== 'object') return { ok: true, save: null };
      const save = data[STATE_KEY];
      if (save && typeof save === 'object') {
        this.log('cloud save loaded');
        return { ok: true, save };
      }
      return { ok: true, save: null };
    } catch (e) {
      console.warn('[SDK] loadCloud failed:', e);
      return { ok: false, reason: 'error' };
    }
  },

  /** Пишет сохранение в облако (flush=true — немедленная отправка). false — ошибка или таймаут. */
  async saveCloud(state) {
    if (!this.player) return false;
    try {
      const ok = await withTimeout(
        Promise.resolve(this.player.setData({ [STATE_KEY]: state }, true)).then(() => true),
        CLOUD_TIMEOUT_MS,
        false,
      );
      if (!ok) {
        this.log('cloud save failed: timeout/error');
        return false;
      }
      this.log('cloud save written');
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
      let opened = false;
      let watchdog = null;
      const open = () => {
        if (opened) return;
        opened = true;
        this._adOpen();
      };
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
      open();
      try {
        this.ysdk.adv.showRewardedVideo({
          callbacks: {
            onOpen: open,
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
      let opened = false;
      let watchdog = null;
      const open = () => {
        if (opened) return;
        opened = true;
        this._adOpen();
      };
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
      open();
      try {
        this.ysdk.adv.showFullscreenAdv({
          callbacks: {
            onOpen: open,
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

  /**
   * Отправляет результат (уровень ИИ-мозга) в лидерборд. Тихо игнорирует ошибки/лимиты.
   * При троттлинге/параллельной отправке запоминает лучший результат и отправляет его после паузы.
   */
  async submitScore(score) {
    if (!this.ysdk?.leaderboards?.setScore) return { ok: false, reason: 'unavailable' };
    if (!Number.isFinite(score) || score <= 0) return { ok: false, reason: 'badscore' };
    // Для неавторизованного игрока не вызываем setScore и не копим очередь на отправку.
    if (!this.playerAuthorized) return { ok: false, reason: 'notAuth' };
    const value = Math.floor(score);
    if (value <= this._lastScoreValue) return { ok: false, reason: 'notimproved' };
    if (this._scorePending == null || value > this._scorePending) this._scorePending = value;
    if (this._scoreInFlight) return { ok: false, reason: 'queued', queued: true };
    const wait = Math.max(0, SCORE_COOLDOWN_MS - (Date.now() - this._lastScoreAt));
    if (wait > 0) {
      if (!this._scoreTimer) {
        this._scoreTimer = setTimeout(() => {
          this._scoreTimer = 0;
          this._drainScoreQueue().catch(() => {});
        }, wait);
      }
      return { ok: false, reason: 'throttle', queued: true };
    }
    return this._drainScoreQueue();
  },

  async _drainScoreQueue() {
    if (this._scoreInFlight || this._scoreTimer) return { ok: false, reason: 'queued' };
    if (!this.playerAuthorized) {
      this._scorePending = null;
      return { ok: false, reason: 'notAuth' };
    }
    const value = this._scorePending;
    if (value == null) return { ok: false, reason: 'notimproved' };
    this._scorePending = null;
    if (value <= this._lastScoreValue) return { ok: false, reason: 'notimproved' };
    this._scoreInFlight = true;
    let result;
    try {
      const available = await this.isMethodAvailable('leaderboards.setScore');
      if (!available) {
        result = { ok: false, reason: this.playerAuthorized ? 'unavailable' : 'notAuth' };
      } else {
        this._lastScoreAt = Date.now();
        const sent = await withTimeout(
          Promise.resolve(this.ysdk.leaderboards.setScore(LEADERBOARD_NAME, value)).then(() => true),
          CALL_TIMEOUT_MS,
          false,
        );
        if (sent) {
          this._lastScoreValue = value;
          this.log(`leaderboard score submitted: ${value}`);
          result = { ok: true };
        } else {
          result = { ok: false, reason: 'error' };
        }
      }
    } catch (e) {
      console.warn('[SDK] setScore failed:', e);
      result = { ok: false, reason: 'error' };
    }
    this._scoreInFlight = false;
    if (this._scorePending != null && this._scorePending > this._lastScoreValue) {
      const wait = Math.max(0, SCORE_COOLDOWN_MS - (Date.now() - this._lastScoreAt));
      if (wait > 0) {
        if (!this._scoreTimer) {
          this._scoreTimer = setTimeout(() => {
            this._scoreTimer = 0;
            this._drainScoreQueue().catch(() => {});
          }, wait);
        }
      } else {
        this._drainScoreQueue().catch(() => {});
      }
    }
    return result;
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
