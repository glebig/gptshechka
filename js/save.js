/**
 * Сохранения: локальное хранилище (safeStorage Яндекса на iOS / localStorage)
 * + слияние с облачным сохранением игрока по updatedAt (побеждает более свежее).
 * Требования Яндекс Игр 1.9: прогресс сохраняется сразу после действий и работает
 * в том числе для неавторизованных пользователей.
 */
import { SAVE_KEY } from './config.js';

const SAFE_STORAGE_TIMEOUT_MS = 2500;

/** Ждёт промис safeStorage не дольше таймаута; при ошибке/таймауте возвращает null. */
function resolveStorage(value, ms) {
  return new Promise((resolve) => {
    let done = false;
    const timer = setTimeout(() => {
      if (done) return;
      done = true;
      resolve(null);
    }, ms);
    Promise.resolve(value).then(
      (v) => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        resolve(v);
      },
      () => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        resolve(null);
      },
    );
  });
}

/**
 * Оборачивает хранилище: safeStorage из SDK (если доступно) + зеркало в localStorage.
 * ysdk.getStorage() может вернуть объект или Promise — поддерживаются оба варианта.
 * Никогда не бросает исключение (приватный режим, переполнение и т.п.).
 * @param {any} ysdk
 */
export async function createStorage(ysdk) {
  let safe = null;
  try {
    if (ysdk && typeof ysdk.getStorage === 'function') {
      const s = await resolveStorage(ysdk.getStorage(), SAFE_STORAGE_TIMEOUT_MS);
      if (s && typeof s.getItem === 'function' && typeof s.setItem === 'function') safe = s;
    }
  } catch { safe = null; }

  let local = null;
  try {
    if (typeof window !== 'undefined' && window.localStorage) local = window.localStorage;
  } catch { local = null; }

  return {
    kind: safe ? 'safe' : (local ? 'local' : 'memory'),
    getItem(key) {
      if (safe) {
        try { const v = safe.getItem(key); if (v != null) return v; } catch { /* ignore */ }
      }
      if (local) {
        try { const v = local.getItem(key); if (v != null) return v; } catch { /* ignore */ }
      }
      return null;
    },
    setItem(key, value) {
      let ok = false;
      if (safe) {
        try { safe.setItem(key, value); ok = true; } catch { /* ignore */ }
      }
      if (local) {
        try { local.setItem(key, value); ok = true; } catch { /* ignore */ }
      }
      return ok;
    },
    removeItem(key) {
      if (safe) { try { safe.removeItem(key); } catch { /* ignore */ } }
      if (local) { try { local.removeItem(key); } catch { /* ignore */ } }
    },
  };
}

/** Разбирает строку или объект в сырое сохранение (или null). */
export function parseSave(raw) {
  if (raw == null) return null;
  if (Array.isArray(raw)) return null;
  if (typeof raw === 'object') return raw;
  if (typeof raw !== 'string' || raw.length === 0) return null;
  try {
    const obj = JSON.parse(raw);
    return obj && typeof obj === 'object' && !Array.isArray(obj) ? obj : null;
  } catch {
    return null;
  }
}

export function readLocalSave(storage) {
  try {
    return parseSave(storage.getItem(SAVE_KEY));
  } catch {
    return null;
  }
}

export function writeLocalSave(storage, state) {
  const json = JSON.stringify(state);
  return storage.setItem(SAVE_KEY, json);
}

export function clearLocalSave(storage) {
  try { storage.removeItem(SAVE_KEY); } catch { /* ignore */ }
}

/**
 * Выбирает более свежее сохранение между локальным и облачным.
 * @param {{ local?: any, cloud?: any, sanitize: Function, now: number, rng: Function }} p
 * @returns {{ state: any|null, source: 'none'|'local'|'cloud'|'new', pushCloud: boolean }}
 */
export function mergeSaves({ local, cloud, sanitize, now, rng }) {
  const l = local ? sanitize(local, now, rng) : null;
  const c = cloud ? sanitize(cloud, now, rng) : null;
  if (!l && !c) return { state: null, source: 'none', pushCloud: false };
  if (l && !c) return { state: l, source: 'local', pushCloud: true };
  if (!l && c) return { state: c, source: 'cloud', pushCloud: false };
  const lu = Number(l.updatedAt) || 0;
  const cu = Number(c.updatedAt) || 0;
  if (cu > lu) return { state: c, source: 'cloud', pushCloud: false };
  if (lu > cu) return { state: l, source: 'local', pushCloud: true };
  return { state: l, source: 'local', pushCloud: false };
}

/** Локальная копия состояния для передачи в облако (без разделяемых ссылок). */
export function snapshotSave(state) {
  return JSON.parse(JSON.stringify(state));
}

export { SAVE_KEY };
