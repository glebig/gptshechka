import test, { beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { sdk } from '../js/sdk.js';
import { LEADERBOARD_NAME } from '../js/config.js';

const realWindow = globalThis.window;
const realWarn = console.warn;
const realInfo = console.info;

function memoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => { map.set(k, String(v)); },
    removeItem: (k) => { map.delete(k); },
  };
}

function resetSdk() {
  if (sdk._scoreTimer) clearTimeout(sdk._scoreTimer);
  sdk.ysdk = null;
  sdk.player = null;
  sdk.available = false;
  sdk.isMock = false;
  sdk.playerAuthorized = false;
  sdk.lang = null;
  sdk.hooks = {};
  sdk.sessionStart = Date.now();
  sdk.lastFullscreenAt = 0;
  sdk._rewardBusy = false;
  sdk._fullscreenBusy = false;
  sdk._lastScoreAt = 0;
  sdk._lastScoreValue = -1;
  sdk._scorePending = null;
  sdk._scoreTimer = 0;
  sdk._scoreInFlight = false;
  sdk._methodCache.clear();
  sdk._readySent = false;
  sdk._log = [];
}

function restoreWindow() {
  if (realWindow === undefined) delete globalThis.window;
  else globalThis.window = realWindow;
}

function makePlayer(overrides = {}) {
  return {
    isAuthorized: () => true,
    getUniqueID: () => 'me',
    getName: () => 'Player',
    getData: async () => ({}),
    setData: async () => {},
    ...overrides,
  };
}

function makeYandex(overrides = {}) {
  const listeners = new Map();
  return {
    environment: { i18n: { lang: 'ru' } },
    features: {
      LoadingAPI: { ready: () => {} },
      GameplayAPI: { start: () => {}, stop: () => {} },
    },
    EVENTS: {
      ACCOUNT_SELECTION_DIALOG_OPENED: 'ACCOUNT_SELECTION_DIALOG_OPENED',
      ACCOUNT_SELECTION_DIALOG_CLOSED: 'ACCOUNT_SELECTION_DIALOG_CLOSED',
    },
    on(event, cb) { listeners.set(event, cb); return () => listeners.delete(event); },
    off(event) { listeners.delete(event); },
    emit(event) { listeners.get(event)?.(); },
    async isAvailableMethod() { return true; },
    async getPlayer() { return makePlayer(); },
    ...overrides,
  };
}

async function flushAsync() {
  await new Promise((resolve) => setImmediate(resolve));
  await Promise.resolve();
}

beforeEach(() => {
  resetSdk();
  console.warn = () => {};
  console.info = () => {};
});

afterEach(() => {
  resetSdk();
  restoreWindow();
  console.warn = realWarn;
  console.info = realInfo;
});

test('init: mock-режим, ready один раз, события паузы и аккаунта', async () => {
  const store = memoryStorage();
  globalThis.window = {
    location: { search: '?sdk=mock', hostname: 'localhost' },
    localStorage: store,
  };
  const events = [];
  const res = await sdk.init({
    onPause: (src) => events.push(['pause', src]),
    onResume: (src) => events.push(['resume', src]),
    onAccountDialogOpen: () => events.push(['accountOpen']),
    onAccountSwitch: () => events.push(['accountSwitch']),
  });
  assert.equal(res.available, true);
  assert.equal(res.isMock, true);
  assert.equal(sdk.playerAuthorized, true);
  assert.ok(sdk.ysdk?.__mock);

  let readyCalls = 0;
  sdk.ysdk.features.LoadingAPI.ready = () => { readyCalls++; };
  sdk.ready();
  sdk.ready();
  assert.equal(readyCalls, 1);

  sdk._methodCache.set('leaderboards.setScore', true);
  sdk.ysdk.emit('game_api_pause');
  sdk.ysdk.emit('game_api_resume');
  sdk.ysdk.emit('ACCOUNT_SELECTION_DIALOG_OPENED');
  assert.equal(sdk._methodCache.size, 0);
  sdk.ysdk.emit('ACCOUNT_SELECTION_DIALOG_CLOSED');
  assert.deepEqual(events, [
    ['pause', 'platform'],
    ['resume', 'platform'],
    ['accountOpen'],
    ['accountSwitch'],
  ]);
});

test('init: ошибка SDK на внешнем хосте — standalone, ?sdk=off — без mock', async () => {
  globalThis.window = {
    location: { search: '', hostname: 'games.example.com' },
    YaGames: { init: async () => { throw new Error('network'); } },
  };
  const res = await sdk.init({});
  assert.equal(res.available, false);
  assert.equal(sdk.ysdk, null);
  assert.equal(res.isMock, false);

  globalThis.window = { location: { search: '?sdk=off', hostname: 'localhost' } };
  const off = await sdk.init({});
  assert.equal(off.available, false);
  assert.equal(off.isMock, false);
  assert.equal(sdk.ysdk, null);
});

test('init: getPlayer недоступен — адаптер продолжает работать без игрока', async () => {
  globalThis.window = {
    location: { search: '', hostname: 'games.example.com' },
    YaGames: {
      init: async () => makeYandex({
        environment: { i18n: { lang: 'en' } },
        getPlayer: async () => { throw new Error('player failed'); },
      }),
    },
  };
  const res = await sdk.init({});
  assert.equal(res.available, true);
  assert.equal(res.lang, 'en');
  assert.equal(sdk.player, null);
  assert.equal(sdk.playerAuthorized, false);
  assert.deepEqual(await sdk.loadCloud(), { ok: false, reason: 'noPlayer' });
  assert.equal(await sdk.saveCloud({ coins: 1 }), false);
});

test('showRewarded: награда только в onRewarded, busy, один onAdOpen/onAdClose', async () => {
  let cbs = null;
  sdk.ysdk = { adv: { showRewardedVideo: ({ callbacks }) => { cbs = callbacks; } } };
  let opens = 0;
  let closes = 0;
  sdk.hooks = { onAdOpen: () => { opens++; }, onAdClose: () => { closes++; } };

  const p = sdk.showRewarded();
  assert.equal(sdk.adBusy, true);
  assert.equal(opens, 1);
  assert.deepEqual(await sdk.showRewarded(), { status: 'busy' });
  cbs.onOpen();
  assert.equal(opens, 1);
  cbs.onRewarded();
  cbs.onClose(true);
  assert.deepEqual(await p, { status: 'rewarded' });
  assert.equal(closes, 1);
  assert.equal(sdk.adBusy, false);

  // Закрытие без onRewarded — без награды.
  const p2 = sdk.showRewarded();
  cbs.onClose(true);
  assert.deepEqual(await p2, { status: 'closed' });

  // onRewarded + onClose(false) — награда остаётся, повторные колбэки игнорируются.
  const p3 = sdk.showRewarded();
  cbs.onRewarded();
  cbs.onClose(false);
  cbs.onError({ code: 'late' });
  assert.deepEqual(await p3, { status: 'rewarded' });
  assert.equal(closes, 3);
  assert.equal(sdk.adBusy, false);

  // Ошибка / закрытие без показа.
  const p4 = sdk.showRewarded();
  cbs.onClose(false);
  assert.deepEqual(await p4, { status: 'error' });

  const p5 = sdk.showRewarded();
  cbs.onError({ code: 'ERR' });
  assert.deepEqual(await p5, { status: 'error' });
  assert.equal(closes, 5);
});

test('showRewarded: синхронное исключение SDK и watchdog 180 с', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  let closes = 0;
  sdk.hooks = { onAdClose: () => { closes++; } };
  sdk.ysdk = { adv: { showRewardedVideo: () => { throw new Error('boom'); } } };
  assert.deepEqual(await sdk.showRewarded(), { status: 'error' });
  assert.equal(closes, 1);
  assert.equal(sdk.adBusy, false);

  sdk.ysdk = { adv: { showRewardedVideo: () => { /* завис */ } } };
  const p = sdk.showRewarded();
  assert.equal(sdk.adBusy, true);
  t.mock.timers.tick(180_000);
  assert.deepEqual(await p, { status: 'error' });
  assert.equal(sdk.adBusy, false);
  assert.equal(closes, 2);
});

test('showFullscreen: сессия, кулдаун, busy, ошибка и watchdog', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'] });
  t.mock.timers.setTime(1_000_000);
  let cbs = null;
  let calls = 0;
  sdk.ysdk = {
    adv: {
      showFullscreenAdv: ({ callbacks }) => { calls++; cbs = callbacks; },
    },
  };
  let opens = 0;
  let closes = 0;
  sdk.hooks = { onAdOpen: () => { opens++; }, onAdClose: () => { closes++; } };

  sdk.sessionStart = 1_000_000 - 59_000;
  sdk.lastFullscreenAt = 0;
  assert.equal(sdk.canShowFullscreen(), false);
  assert.deepEqual(await sdk.showFullscreen(), { shown: false });
  assert.equal(calls, 0);

  sdk.sessionStart = 1_000_000 - 61_000;
  assert.equal(sdk.canShowFullscreen(), true);
  const p = sdk.showFullscreen();
  assert.equal(sdk.adBusy, true);
  assert.deepEqual(await sdk.showFullscreen(), { shown: false });
  cbs.onOpen();
  cbs.onOpen();
  assert.equal(opens, 1);
  cbs.onClose(true);
  assert.deepEqual(await p, { shown: true });
  assert.equal(closes, 1);
  assert.equal(sdk.adBusy, false);
  assert.equal(sdk.canShowFullscreen(), false);
  assert.equal(calls, 1);

  t.mock.timers.tick(120_001);
  assert.equal(sdk.canShowFullscreen(), true);

  const errorSdk = {
    adv: {
      showFullscreenAdv: ({ callbacks }) => { callbacks.onError({ code: 'ERR' }); },
    },
  };
  sdk.ysdk = errorSdk;
  const pErr = sdk.showFullscreen();
  assert.deepEqual(await pErr, { shown: false });
  assert.equal(sdk.adBusy, false);

  t.mock.timers.tick(120_001);
  sdk.ysdk = { adv: { showFullscreenAdv: () => { /* завис */ } } };
  const pHang = sdk.showFullscreen();
  t.mock.timers.tick(120_000);
  assert.deepEqual(await pHang, { shown: false });
  assert.equal(sdk.adBusy, false);
});

test('isMethodAvailable: успех кешируется, ошибка/недоступность — нет', async () => {
  let count = 0;
  sdk.ysdk = { isAvailableMethod: async () => { count++; return count >= 2; } };
  assert.equal(await sdk.isMethodAvailable('leaderboards.setScore'), false);
  assert.equal(await sdk.isMethodAvailable('leaderboards.setScore'), true);
  assert.equal(await sdk.isMethodAvailable('leaderboards.setScore'), true);
  assert.equal(count, 2);
  assert.equal(sdk._methodCache.get('leaderboards.setScore'), true);

  sdk.ysdk = null;
  assert.equal(await sdk.isMethodAvailable('leaderboards.setScore'), false);
});

test('submitScore: улучшение, троттлинг и отправка последнего лучшего результата', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'] });
  t.mock.timers.setTime(1_000_000);
  const sent = [];
  sdk.ysdk = {
    isAvailableMethod: async () => true,
    leaderboards: {
      setScore: async (name, score) => { sent.push([name, score]); },
    },
  };
  sdk.playerAuthorized = true;

  assert.deepEqual(await sdk.submitScore(0), { ok: false, reason: 'badscore' });
  assert.deepEqual(await sdk.submitScore(NaN), { ok: false, reason: 'badscore' });
  assert.deepEqual(await sdk.submitScore(5), { ok: true });
  assert.deepEqual(sent, [[LEADERBOARD_NAME, 5]]);

  assert.deepEqual(await sdk.submitScore(6), { ok: false, reason: 'throttle', queued: true });
  assert.deepEqual(await sdk.submitScore(8), { ok: false, reason: 'throttle', queued: true });
  assert.deepEqual(await sdk.submitScore(7), { ok: false, reason: 'throttle', queued: true });
  assert.equal(sent.length, 1);

  t.mock.timers.tick(1099);
  await flushAsync();
  assert.equal(sent.length, 1);
  t.mock.timers.tick(1);
  await flushAsync();
  assert.deepEqual(sent, [[LEADERBOARD_NAME, 5], [LEADERBOARD_NAME, 8]]);
  assert.deepEqual(await sdk.submitScore(8), { ok: false, reason: 'notimproved' });
  assert.deepEqual(await sdk.submitScore(7), { ok: false, reason: 'notimproved' });
});

test('submitScore: результат во время отправки ставится в очередь', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'] });
  t.mock.timers.setTime(2_000_000);
  const sent = [];
  let releaseFirst;
  let first = true;
  sdk.ysdk = {
    isAvailableMethod: async () => true,
    leaderboards: {
      setScore: (name, score) => {
        sent.push([name, score]);
        if (first) {
          first = false;
          return new Promise((resolve) => { releaseFirst = resolve; });
        }
        return Promise.resolve();
      },
    },
  };
  sdk.playerAuthorized = true;

  const p1 = sdk.submitScore(3);
  await flushAsync();
  assert.deepEqual(await sdk.submitScore(9), { ok: false, reason: 'queued', queued: true });
  assert.deepEqual(sent, [[LEADERBOARD_NAME, 3]]);
  releaseFirst();
  assert.deepEqual(await p1, { ok: true });

  t.mock.timers.tick(1100);
  await flushAsync();
  assert.deepEqual(sent, [[LEADERBOARD_NAME, 3], [LEADERBOARD_NAME, 9]]);
});

test('submitScore: недоступность, отсутствие авторизации и ошибка отправки', async () => {
  sdk.ysdk = {
    isAvailableMethod: async () => false,
    leaderboards: { setScore: async () => { throw new Error('must not call'); } },
  };
  sdk.playerAuthorized = true;
  assert.deepEqual(await sdk.submitScore(4), { ok: false, reason: 'unavailable' });
  sdk.playerAuthorized = false;
  assert.deepEqual(await sdk.submitScore(4), { ok: false, reason: 'notAuth' });

  sdk.ysdk = {
    isAvailableMethod: async () => true,
    leaderboards: { setScore: async () => { throw new Error('network'); } },
  };
  sdk.playerAuthorized = true;
  assert.deepEqual(await sdk.submitScore(4), { ok: false, reason: 'error' });
  assert.equal(sdk._lastScoreValue, -1);

  sdk.ysdk = null;
  assert.deepEqual(await sdk.submitScore(4), { ok: false, reason: 'unavailable' });
});

test('submitScore: неавторизованный игрок — setScore не вызывается, очередь пуста', async () => {
  let availabilityCalls = 0;
  let scoreCalls = 0;
  sdk.ysdk = {
    isAvailableMethod: async () => { availabilityCalls++; return true; },
    leaderboards: { setScore: async () => { scoreCalls++; } },
  };
  sdk.playerAuthorized = false;
  assert.deepEqual(await sdk.submitScore(12), { ok: false, reason: 'notAuth' });
  assert.equal(availabilityCalls, 0);
  assert.equal(scoreCalls, 0);
  assert.equal(sdk._scorePending, null);
  assert.equal(sdk._scoreTimer, 0);
  assert.equal(sdk._lastScoreValue, -1);
  assert.equal(sdk._log.some((line) => line.includes('leaderboard score submitted')), false);
});

test('getLeaderboard: notAuth, unavailable, маппинг записей и ошибки', async () => {
  const calls = [];
  sdk.ysdk = {
    isAvailableMethod: async () => true,
    leaderboards: {
      getEntries: async (...args) => {
        calls.push(args);
        return {
          userRank: 2,
          entries: [
            { rank: 1, score: 12, player: { publicName: 'Top', uniqueID: 'u1', getAvatarSrc: () => 'a.png' } },
            { rank: 2, score: 7, player: { publicName: 'Me', uniqueID: 'me', getAvatarSrc: () => { throw new Error('no avatar'); } } },
          ],
        };
      },
    },
  };
  sdk.player = makePlayer({ getUniqueID: () => 'me' });

  assert.deepEqual(await sdk.getLeaderboard(), { ok: false, reason: 'notAuth', authorized: false });
  assert.equal(calls.length, 0);

  sdk.playerAuthorized = true;
  const res = await sdk.getLeaderboard();
  assert.equal(res.ok, true);
  assert.equal(res.authorized, true);
  assert.equal(res.userRank, 2);
  assert.deepEqual(res.entries, [
    { rank: 1, score: 12, name: 'Top', avatar: 'a.png', isMe: false },
    { rank: 2, score: 7, name: 'Me', avatar: '', isMe: true },
  ]);
  assert.deepEqual(calls[0], [LEADERBOARD_NAME, { quantityTop: 10, includeUser: true, quantityAround: 3 }]);

  sdk._methodCache.clear();
  sdk.ysdk.isAvailableMethod = async () => false;
  assert.deepEqual(await sdk.getLeaderboard(), { ok: false, reason: 'unavailable', authorized: true });

  sdk.ysdk.isAvailableMethod = async () => true;
  sdk.ysdk.leaderboards.getEntries = async () => { throw new Error('network'); };
  assert.deepEqual(await sdk.getLeaderboard(), { ok: false, reason: 'unavailable' });

  sdk.ysdk.leaderboards.getEntries = async () => ({ entries: null });
  assert.deepEqual(await sdk.getLeaderboard(), { ok: false, reason: 'unavailable' });
});

test('loadCloud/saveCloud: успех, ошибки и таймауты', async (t) => {
  let setArgs = null;
  sdk.player = makePlayer({
    getData: async (keys) => ({ save: { coins: 42, keys } }),
    setData: async (data, flush) => { setArgs = [data, flush]; },
  });
  const loaded = await sdk.loadCloud();
  assert.equal(loaded.ok, true);
  assert.equal(loaded.save.coins, 42);
  assert.deepEqual(loaded.save.keys, ['save']);
  assert.equal(await sdk.saveCloud({ coins: 42 }), true);
  assert.deepEqual(setArgs, [{ save: { coins: 42 } }, true]);

  sdk.player = makePlayer({ getData: async () => ({}) });
  assert.deepEqual(await sdk.loadCloud(), { ok: true, save: null });
  sdk.player = makePlayer({ getData: async () => { throw new Error('network'); } });
  assert.equal((await sdk.loadCloud()).ok, false);
  sdk.player = makePlayer({ setData: async () => { throw new Error('quota'); } });
  assert.equal(await sdk.saveCloud({ coins: 1 }), false);

  t.mock.timers.enable({ apis: ['setTimeout'] });
  sdk.player = makePlayer({
    getData: () => new Promise(() => {}),
    setData: () => new Promise(() => {}),
  });
  const pLoad = sdk.loadCloud();
  t.mock.timers.tick(8000);
  assert.deepEqual(await pLoad, { ok: false, reason: 'timeout' });

  const pSave = sdk.saveCloud({ coins: 9 });
  t.mock.timers.tick(8000);
  assert.equal(await pSave, false);
  assert.equal(sdk._log.some((line) => line.endsWith('cloud save failed: timeout/error')), true);
});
