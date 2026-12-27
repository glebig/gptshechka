import test from 'node:test';
import assert from 'node:assert/strict';
import { parseSave, mergeSaves, snapshotSave, createStorage, SAVE_KEY } from '../js/save.js';
import { sanitizeState, createRng, createInitialState } from '../js/logic.js';
import { SAVE_KEY as CFG_SAVE_KEY, BOARD_SIZE } from '../js/config.js';

const NOW = 1_800_000_000_000;

test('SAVE_KEY совпадает с конфигом', () => {
  assert.equal(SAVE_KEY, CFG_SAVE_KEY);
});

test('parseSave: строка, объект, мусор', () => {
  assert.deepEqual(parseSave('{"a":1}'), { a: 1 });
  assert.deepEqual(parseSave({ a: 2 }), { a: 2 });
  assert.equal(parseSave('not-json'), null);
  assert.equal(parseSave(''), null);
  assert.equal(parseSave(null), null);
  assert.equal(parseSave('123'), null);
  assert.equal(parseSave([1, 2]), null);
});

test('mergeSaves: локальное и облачное — побеждает более свежее', () => {
  const rng = createRng(7);
  const base = createInitialState(NOW - 10_000, createRng(1));
  const local = { ...base, coins: 111, updatedAt: NOW - 5_000 };
  const cloudNewer = { ...base, coins: 222, updatedAt: NOW - 1_000 };
  const cloudOlder = { ...base, coins: 333, updatedAt: NOW - 9_000 };

  const a = mergeSaves({ local, cloud: cloudNewer, sanitize: sanitizeState, now: NOW, rng });
  assert.equal(a.source, 'cloud');
  assert.equal(a.state.coins, 222);
  assert.equal(a.pushCloud, false);

  const b = mergeSaves({ local, cloud: cloudOlder, sanitize: sanitizeState, now: NOW, rng });
  assert.equal(b.source, 'local');
  assert.equal(b.state.coins, 111);
  assert.equal(b.pushCloud, true);

  const c = mergeSaves({ local: null, cloud: cloudNewer, sanitize: sanitizeState, now: NOW, rng });
  assert.equal(c.source, 'cloud');
  assert.equal(c.pushCloud, false);

  const d = mergeSaves({ local, cloud: null, sanitize: sanitizeState, now: NOW, rng });
  assert.equal(d.source, 'local');
  assert.equal(d.pushCloud, true);

  const e = mergeSaves({ local: null, cloud: null, sanitize: sanitizeState, now: NOW, rng });
  assert.equal(e.source, 'none');
  assert.equal(e.state, null);
});

test('mergeSaves: битые данные с одной стороны не мешают второй', () => {
  const rng = createRng(3);
  const cloud = createInitialState(NOW - 1000, rng);
  cloud.coins = 500;
  const res = mergeSaves({ local: 'garbage', cloud, sanitize: sanitizeState, now: NOW, rng });
  assert.equal(res.source, 'cloud');
  assert.equal(res.state.coins, 500);
});

test('snapshotSave: глубокая копия без разделяемых ссылок', () => {
  const s = createInitialState(NOW, createRng(5));
  s.board[0] = { uid: 1, tier: 2 };
  const snap = snapshotSave(s);
  assert.deepEqual(snap, s);
  snap.board[0].tier = 12;
  snap.coins = 999999;
  assert.equal(s.board[0].tier, 2);
  assert.equal(s.coins, 0);
  assert.equal(snap.board.length, BOARD_SIZE);
});

test('санитизация сохранения не падает на частичных данных', () => {
  const now = NOW + 5000;
  const s = sanitizeState({ coins: 10, energy: 5 }, now, createRng(2));
  assert.ok(s);
  assert.equal(s.coins, 10);
  assert.equal(s.board.length, BOARD_SIZE);
  assert.equal(s.orders.length, 3);
  assert.equal(s.tutorial, 0);
  assert.equal(s.updatedAt, now);
});

function memoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => { map.set(k, String(v)); },
    removeItem: (k) => { map.delete(k); },
  };
}

test('createStorage: ждёт Promise ysdk.getStorage() и зеркалит в localStorage', async () => {
  const safe = memoryStorage();
  const local = memoryStorage();
  const realWindow = globalThis.window;
  globalThis.window = { localStorage: local };
  try {
    const storage = await createStorage({ getStorage: async () => safe });
    assert.equal(storage.kind, 'safe');
    storage.setItem('k', 'v1');
    assert.equal(storage.getItem('k'), 'v1');
    assert.equal(safe.getItem('k'), 'v1');
    assert.equal(local.getItem('k'), 'v1');

    // Синхронный getStorage() тоже поддерживается.
    const syncSafe = memoryStorage();
    const syncStorage = await createStorage({ getStorage: () => syncSafe });
    assert.equal(syncStorage.kind, 'safe');
    syncStorage.setItem('x', '1');
    assert.equal(syncSafe.getItem('x'), '1');

    // Ошибка getStorage() не ломает хранилище: остаётся зеркало localStorage.
    const fallback = await createStorage({ getStorage: async () => { throw new Error('denied'); } });
    assert.equal(fallback.kind, 'local');
    fallback.setItem('y', '2');
    assert.equal(fallback.getItem('y'), '2');
    fallback.removeItem('y');
    assert.equal(fallback.getItem('y'), null);
  } finally {
    if (realWindow === undefined) delete globalThis.window;
    else globalThis.window = realWindow;
  }
});

test('createStorage: без window и SDK не падает (memory)', async () => {
  const realWindow = globalThis.window;
  delete globalThis.window;
  try {
    const storage = await createStorage(null);
    assert.equal(storage.kind, 'memory');
    assert.equal(storage.getItem('missing'), null);
    assert.equal(storage.setItem('a', 'b'), false);
    storage.removeItem('a');
  } finally {
    if (realWindow !== undefined) globalThis.window = realWindow;
  }
});
