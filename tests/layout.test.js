import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8',
  '.png': 'image/png', '.svg': 'image/svg+xml',
};
const VIEWPORTS = [
  { w: 360, h: 568, mobile: true },
  { w: 375, h: 667, mobile: true },
  { w: 390, h: 844, mobile: true },
  { w: 414, h: 896, mobile: true },
  { w: 740, h: 360, mobile: true },
  { w: 1024, h: 576, mobile: false },
  { w: 1440, h: 900, mobile: false },
];
const ALL_ACH = [
  'first_merge', 'spawns_100', 'sells_50', 'orders_10', 'brain_5', 'tier_5',
  'ads_10', 'time_30m', 'coins_10k', 'gen_5', 'merges_100', 'tier_8',
  'brain_15', 'orders_100', 'merges_1000', 'tier_10', 'milestones_11', 'singularity',
];
const RICH = {
  coins: 18450, energy: 14, lastEnergyTs: Date.now(),
  brainLevel: 9, brainXp: 120, generatorLevel: 4, maxTier: 12, tutorial: 4,
  board: (() => {
    const tiers = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 1];
    const cells = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27];
    const board = Array(35).fill(null);
    cells.forEach((c, i) => { board[c] = { tier: tiers[i], uid: 100 + i }; });
    return board;
  })(),
  stats: {
    merges: 9, spawns: 4, sells: 2, ordersDone: 1, adsWatched: 0,
    singularity: 0, playSec: 130, coinsEarned: 5250, bestBrainLevel: 9,
  },
  achievements: ['first_merge', 'brain_5', 'tier_5', 'tier_8', 'tier_10', 'singularity'],
  achSeen: ['first_merge'],
  daily: { lastClaim: '2020-01-01', streak: 3 },
  orders: [
    { id: 1, tier: 1, count: 2, reward: { coins: 22, xp: 6 }, status: 'active', createdAt: Date.now(), claimAt: 0, granted: null },
    { id: 2, tier: 8, count: 1, reward: { coins: 16000, xp: 18 }, status: 'active', createdAt: Date.now(), claimAt: 0, granted: null },
    { id: 3, tier: 1, count: 3, reward: { coins: 27, xp: 8 }, status: 'active', createdAt: Date.now(), claimAt: 0, granted: null },
  ],
  nextOrderId: 4,
};

function findChrome() {
  if (process.env.CHROME_PATH) {
    return fs.existsSync(process.env.CHROME_PATH) ? process.env.CHROME_PATH : null;
  }
  const candidates = [
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
    path.join(process.env.LOCALAPPDATA || '', 'Google/Chrome/Application/chrome.exe'),
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
  ].filter(Boolean);
  return candidates.find((p) => fs.existsSync(p)) || null;
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function startServer() {
  const server = http.createServer((req, res) => {
    try {
      const url = new URL(req.url, 'http://127.0.0.1');
      if (url.pathname === '/sdk.js') {
        res.writeHead(200, { 'Content-Type': 'text/javascript; charset=utf-8' });
        res.end('/* test stub */');
        return;
      }
      let pathname = decodeURIComponent(url.pathname);
      if (pathname.endsWith('/')) pathname += 'index.html';
      const filePath = path.resolve(ROOT, '.' + pathname);
      if (filePath !== ROOT && !filePath.startsWith(ROOT + path.sep)) {
        res.writeHead(403); res.end(); return;
      }
      let data;
      try { data = fs.readFileSync(filePath); } catch {
        res.writeHead(404); res.end(); return;
      }
      res.writeHead(200, {
        'Content-Type': MIME[path.extname(filePath)] || 'application/octet-stream',
        'Cache-Control': 'no-store',
      });
      res.end(data);
    } catch {
      res.writeHead(500); res.end();
    }
  });
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  return { server, baseUrl: `http://127.0.0.1:${server.address().port}` };
}

async function launchChrome(chrome, dir) {
  const userDataDir = path.join(dir, 'profile');
  const proc = spawn(chrome, [
    '--headless=new', '--remote-debugging-port=0', `--user-data-dir=${userDataDir}`,
    '--window-size=1440,900', '--no-first-run', '--no-default-browser-check',
    '--disable-extensions', '--disable-background-networking', '--disable-component-update',
    '--disable-sync', '--metrics-recording-only', '--mute-audio', '--no-sandbox',
    'about:blank',
  ], { stdio: ['ignore', 'ignore', 'pipe'] });
  let stderr = '';
  proc.stderr.on('data', (d) => { stderr = (stderr + d).slice(-2000); });
  const portFile = path.join(userDataDir, 'DevToolsActivePort');
  let port = 0;
  for (let i = 0; i < 120; i++) {
    try {
      const line = fs.readFileSync(portFile, 'utf8').split(/\r?\n/)[0].trim();
      if (line) { port = Number(line); if (port) break; }
    } catch { /* not ready */ }
    await sleep(100);
  }
  if (!port) {
    proc.kill();
    throw new Error('headless Chrome не запустился: ' + stderr.slice(-300));
  }
  for (let i = 0; i < 60; i++) {
    try {
      const r = await fetch(`http://127.0.0.1:${port}/json/version`);
      if (r.ok) break;
    } catch { /* not ready */ }
    await sleep(100);
  }
  return { proc, port };
}

async function openCdp(port) {
  const res = await fetch(`http://127.0.0.1:${port}/json/new?${encodeURIComponent('about:blank')}`, { method: 'PUT' });
  const target = await res.json();
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    ws.addEventListener('open', resolve, { once: true });
    ws.addEventListener('error', reject, { once: true });
  });
  let nextId = 1;
  const pending = new Map();
  const listeners = new Map();
  ws.addEventListener('message', (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id) {
      const p = pending.get(msg.id);
      if (!p) return;
      pending.delete(msg.id);
      if (msg.error) p.reject(new Error(msg.error.message));
      else p.resolve(msg.result);
      return;
    }
    for (const cb of listeners.get(msg.method) || []) cb(msg.params);
  });
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const id = nextId++;
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });
  const on = (method, cb) => {
    if (!listeners.has(method)) listeners.set(method, []);
    listeners.get(method).push(cb);
  };
  const evaluate = async (expression) => {
    const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) {
      throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
    }
    return r.result?.value;
  };
  return { send, on, evaluate, close: () => { try { ws.close(); } catch { /* ignore */ } } };
}

function inspectPage() {
  const vis = (el) => {
    if (!el) return false;
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    return r.width > 0.5 && r.height > 0.5 && cs.display !== 'none' && cs.visibility !== 'hidden' && el.getClientRects().length > 0;
  };
  const desc = (el) => el.id ? '#' + el.id : (typeof el.className === 'string' && el.className ? '.' + el.className.split(/\s+/)[0] : el.tagName);
  const clippedByAncestor = (el, cx, cy) => {
    for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
      const cs = getComputedStyle(p);
      if (/(hidden|auto|scroll|clip)/.test(cs.overflow + cs.overflowX + cs.overflowY)) {
        const pr = p.getBoundingClientRect();
        if (cx < pr.left || cx > pr.right || cy < pr.top || cy > pr.bottom) return true;
      }
    }
    return false;
  };
  const cell = document.querySelector('.cell');
  const cr = cell ? cell.getBoundingClientRect() : { width: 0, height: 0 };
  const de = document.documentElement;
  const bd = document.body;
  const overflowX = Math.max(0, de.scrollWidth - innerWidth, bd.scrollWidth - innerWidth);
  const overflowY = Math.max(0, de.scrollHeight - innerHeight, bd.scrollHeight - innerHeight);

  const modalOpen = !!document.querySelector('.modal');
  const hudButtons = [...document.querySelectorAll('.hud button, .dock button')].filter(vis);
  const hitZones = hudButtons.map((el) => {
    const r = el.getBoundingClientRect();
    return { id: desc(el), w: Math.round(r.width * 10) / 10, h: Math.round(r.height * 10) / 10 };
  });
  const smallHit = hitZones.filter((z) => z.w < 43.5 || z.h < 43.5);

  const allInteractive = [...document.querySelectorAll('.hud button, .dock button, .panel button, .modal button')].filter(vis);
  const targets = modalOpen
    ? [...document.querySelectorAll('.modal button')].filter(vis)
    : allInteractive.filter((el) => !el.closest('.modal'));
  const blockedByFx = [];
  const mismatched = [];
  for (const el of targets) {
    const r = el.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    if (cx < 0 || cy < 0 || cx > innerWidth || cy > innerHeight) continue;
    if (clippedByAncestor(el, cx, cy)) continue;
    const hit = document.elementFromPoint(cx, cy);
    if (hit && hit.closest && hit.closest('#mascotBubble, #mascotTicker, .toast, #toasts')) {
      blockedByFx.push(`${desc(el)} -> ${desc(hit)}`);
    }
    if (!hit || !(hit === el || el.contains(hit))) {
      mismatched.push(`${desc(el)} -> ${hit ? desc(hit) : 'null'}`);
    }
  }

  const bubble = document.getElementById('mascotBubble');
  const ticker = document.getElementById('mascotTicker');
  const br = bubble ? bubble.getBoundingClientRect() : null;
  const bcs = bubble ? getComputedStyle(bubble) : null;
  const tr = ticker ? ticker.getBoundingClientRect() : null;
  const tcs = ticker ? getComputedStyle(ticker) : null;
  const parseMax = (v) => {
    const n = parseFloat(v);
    return Number.isFinite(n) ? n : null;
  };
  const modalRoot = document.getElementById('modalRoot');
  const modalCs = modalRoot ? getComputedStyle(modalRoot) : null;

  return {
    vw: innerWidth,
    vh: innerHeight,
    compact: matchMedia('(max-height: 420px) and (orientation: landscape)').matches,
    cell: Math.round(Math.min(cr.width, cr.height) * 10) / 10,
    cellRect: [Math.round(cr.width * 10) / 10, Math.round(cr.height * 10) / 10],
    overflow: [overflowX, overflowY],
    hitZones,
    smallHit,
    blockedByFx,
    mismatched,
    modalOpen,
    bubble: bubble ? {
      exists: true,
      hidden: bubble.hidden,
      visible: vis(bubble),
      display: bcs.display,
      position: bcs.position,
      pointerEvents: bcs.pointerEvents,
      zIndex: bcs.zIndex,
      maxWidth: parseMax(bcs.maxWidth),
      inView: !!br && br.left >= -0.5 && br.top >= -0.5 && br.right <= innerWidth + 0.5 && br.bottom <= innerHeight + 0.5,
      rect: br ? [br.left, br.top, br.right, br.bottom].map((v) => Math.round(v * 10) / 10) : null,
      text: bubble.textContent,
    } : { exists: false },
    ticker: ticker ? {
      exists: true,
      display: tcs.display,
      visible: vis(ticker),
      height: tr ? Math.round(tr.height * 10) / 10 : 0,
      text: ticker.textContent,
      overflow: tcs.overflow,
      whiteSpace: tcs.whiteSpace,
      textOverflow: tcs.textOverflow,
      pointerEvents: tcs.pointerEvents,
    } : { exists: false },
    modalRootZ: modalCs ? modalCs.zIndex : null,
    toasts: document.querySelectorAll('.toast').length,
    modalCount: document.querySelectorAll('.modal').length,
    modals: [...document.querySelectorAll('.modal')].map((m) => {
      const r = m.getBoundingClientRect();
      const cs = getComputedStyle(m);
      return {
        inView: r.left >= -0.5 && r.top >= -0.5 && r.right <= innerWidth + 0.5 && r.bottom <= innerHeight + 0.5,
        scrollable: m.scrollHeight <= m.clientHeight + 1 || ['auto', 'scroll'].includes(cs.overflowY),
        rect: [r.left, r.top, r.right, r.bottom].map((v) => Math.round(v)),
      };
    }),
    readyCta: (() => {
      const el = document.querySelector('#panelOrders .order-card.is-ready .btn-primary');
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return {
        visible: vis(el) && r.left >= -0.5 && r.top >= -0.5 && r.right <= innerWidth + 0.5 && r.bottom <= innerHeight + 0.5,
        text: el.textContent.trim(),
      };
    })(),
    newRibbons: [...document.querySelectorAll('.ach-new')].filter(vis).length,
    badges: {
      ach: !document.getElementById('badgeAch')?.hidden,
      achText: document.getElementById('badgeAch')?.textContent || '',
      ordersReady: !document.getElementById('ordersReadyBadge')?.hidden,
      ordersCount: document.getElementById('tabOrdersCount')?.hidden ? '' : (document.getElementById('tabOrdersCount')?.textContent || ''),
      shopCount: document.getElementById('tabShopCount')?.hidden ? '' : (document.getElementById('tabShopCount')?.textContent || ''),
    },
    goalText: document.getElementById('goalText')?.textContent || '',
    goalLeft: document.getElementById('goalLeft')?.textContent || '',
    energyTimer: document.getElementById('energyTimer')?.textContent || '',
  };
}

test('раскладка: клетка ≥34px во всех состояниях, без переполнений и перекрытий на 7 разрешениях', async (t) => {
  const chrome = findChrome();
  if (!chrome) return t.skip('Chrome не найден (задайте CHROME_PATH, см. README)');
  if (typeof WebSocket === 'undefined') return t.skip('нужен Node.js 22+ с глобальным WebSocket для CDP');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'neuro-layout-'));
  let server = null;
  let chromeProc = null;
  let page = null;
  const failures = [];
  const consoleErrors = [];
  const fail = (msg) => failures.push(msg);
  try {
    const srv = await startServer();
    server = srv.server;
    const launched = await launchChrome(chrome, dir);
    chromeProc = launched.proc;
    page = await openCdp(launched.port);
    page.on('Runtime.consoleAPICalled', (p) => {
      if (p.type === 'error') consoleErrors.push(p.args.map((a) => a.value ?? a.description ?? '').join(' '));
    });
    page.on('Runtime.exceptionThrown', (p) => {
      consoleErrors.push(p.exceptionDetails.exception?.description || p.exceptionDetails.text);
    });
    await page.send('Page.enable');
    await page.send('Runtime.enable');
    await page.send('Page.addScriptToEvaluateOnNewDocument', {
      source: `(() => {
        try { localStorage.clear(); sessionStorage.clear(); } catch (e) {}
        try {
          Object.defineProperty(navigator, 'language', { get: () => 'en-US', configurable: true });
          Object.defineProperty(navigator, 'languages', { get: () => ['en-US', 'en'], configurable: true });
        } catch (e) {}
      })();`,
    });

    const load = async ({ w, h, mobile }) => {
      await page.send('Emulation.setDeviceMetricsOverride', {
        width: w, height: h, deviceScaleFactor: 1, mobile, screenWidth: w, screenHeight: h,
      });
      await page.send('Emulation.setEmulatedMedia', {
        features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }],
      });
      await page.send('Page.navigate', { url: `${srv.baseUrl}/?sdk=off` });
      let ready = false;
      for (let i = 0; i < 160; i++) {
        ready = await page.evaluate(`!!(window.__NEURO_DEBUG__ && document.getElementById('app') && !document.getElementById('app').hidden)`).catch(() => false);
        if (ready) break;
        await sleep(80);
      }
      if (!ready) throw new Error(`игра не загрузилась на ${w}x${h}`);
      await page.evaluate(`document.fonts && document.fonts.ready ? document.fonts.ready.then(() => true) : true`);
      await page.evaluate(`(() => {
        const u = __NEURO_DEBUG__.ui;
        if (u.isModalOpen) u.closeModal();
        document.querySelectorAll('.toast').forEach((n) => n.remove());
      })()`);
      await sleep(120);
      await page.evaluate(`window.__layoutInspect = ${inspectPage.toString()};`);
    };
    const inspect = () => page.evaluate(`window.__layoutInspect()`);
    const resetRich = async () => {
      await page.evaluate(`(() => {
        const D = __NEURO_DEBUG__, u = D.ui;
        if (u.isModalOpen) u.closeModal();
        if (document.getElementById('app').classList.contains('panel-open')) u.closePanel();
        u._hideMascotBubble();
        D.setState(${JSON.stringify(RICH)});
        u._hideMascotBubble();
        u._lastMascotSay = Date.now();
        document.querySelectorAll('.toast').forEach((n) => n.remove());
      })()`);
      await sleep(160);
    };

    for (const vp of VIEWPORTS) {
      const key = `${vp.w}x${vp.h}`;
      await load(vp);
      await resetRich();
      const base = await inspect();
      const prefix = `[${key}]`;

      if (base.overflow[0] > 0 || base.overflow[1] > 0) {
        fail(`${prefix} idle: переполнение документа ${JSON.stringify(base.overflow)}`);
      }
      if (base.cell < 34) fail(`${prefix} idle: клетка ${base.cell} < 34`);
      if (base.smallHit.length) fail(`${prefix} idle: хит-зоны <44px ${JSON.stringify(base.smallHit)}`);
      if (base.blockedByFx.length) fail(`${prefix} idle: интерактив перекрыт ${base.blockedByFx.join(', ')}`);
      if (base.mismatched.length) fail(`${prefix} idle: elementFromPoint не попадает в кнопку ${base.mismatched.join(', ')}`);
      if (base.modalOpen) fail(`${prefix} idle: модалка не закрыта`);
      if (!base.badges.ach) fail(`${prefix} idle: бейдж достижений скрыт`);
      if (!base.badges.ordersReady) fail(`${prefix} idle: бейдж готовых заказов скрыт`);
      if (base.compact) {
        if (!base.ticker.exists) fail(`${prefix} idle: нет слота тикера #mascotTicker`);
        else {
          if (!(base.ticker.height > 0)) fail(`${prefix} idle: слот тикера не зарезервирован (height=${base.ticker.height})`);
          if (base.ticker.text !== '') fail(`${prefix} idle: тикер не пуст в покое: ${JSON.stringify(base.ticker.text)}`);
        }
      }
      const baseTickerH = base.ticker.exists ? base.ticker.height : null;

      const checkState = (label, data, { modal = false } = {}) => {
        if (data.overflow[0] > 0 || data.overflow[1] > 0) {
          fail(`${prefix} ${label}: переполнение документа ${JSON.stringify(data.overflow)}`);
        }
        if (data.cell < 34) fail(`${prefix} ${label}: клетка ${data.cell} < 34`);
        if (Math.abs(data.cell - base.cell) > 0.01) {
          fail(`${prefix} ${label}: клетка изменилась ${base.cell} -> ${data.cell}`);
        }
        if (data.smallHit.length) fail(`${prefix} ${label}: хит-зоны <44px ${JSON.stringify(data.smallHit)}`);
        if (data.blockedByFx.length) fail(`${prefix} ${label}: интерактив перекрыт пузырём/тостом ${data.blockedByFx.join(', ')}`);
        if (data.mismatched.length) fail(`${prefix} ${label}: elementFromPoint не попадает в кнопку ${data.mismatched.join(', ')}`);
        if (modal) {
          if (!data.modalOpen || data.modalCount < 1) fail(`${prefix} ${label}: модалка не открыта`);
          for (const m of data.modals) {
            if (!m.inView) fail(`${prefix} ${label}: модалка вне вьюпорта ${JSON.stringify(m)}`);
            if (!m.scrollable) fail(`${prefix} ${label}: модалка не скроллится ${JSON.stringify(m)}`);
          }
          if (data.bubble.visible) fail(`${prefix} ${label}: пузырь виден поверх модалки`);
          if (data.ticker.visible && data.ticker.text) fail(`${prefix} ${label}: тикер виден поверх модалки`);
        }
      };

      // 1. Пузырь маскота / тикер (принудительно через состояние).
      await page.evaluate(`(() => {
        const u = __NEURO_DEBUG__.ui;
        u._hideMascotBubble();
        u._lastMascotSay = 0;
        window.__layoutSaid = u.sayMascot('hello');
      })()`);
      await sleep(340);
      const bubbleState = await inspect();
      const said = await page.evaluate(`window.__layoutSaid`);
      if (!said) fail(`${prefix} bubble: sayMascot не сработал`);
      if (bubbleState.compact) {
        if (bubbleState.bubble.visible) fail(`${prefix} bubble: в компактном ландшафте виден пузырь вместо тикера`);
        if (!bubbleState.ticker.exists || !bubbleState.ticker.visible) fail(`${prefix} bubble: тикер не виден в компактном ландшафте`);
        if (!bubbleState.ticker.text) fail(`${prefix} bubble: тикер пуст`);
        if (Math.abs(bubbleState.ticker.height - baseTickerH) > 0.01) {
          fail(`${prefix} bubble: высота слота тикера изменилась ${baseTickerH} -> ${bubbleState.ticker.height}`);
        }
        if (bubbleState.ticker.whiteSpace !== 'nowrap' || bubbleState.ticker.overflow !== 'hidden' || bubbleState.ticker.textOverflow !== 'ellipsis') {
          fail(`${prefix} bubble: тикер не однострочный с ellipsis ${JSON.stringify(bubbleState.ticker)}`);
        }
      } else {
        const b = bubbleState.bubble;
        if (!b.exists || !b.visible) fail(`${prefix} bubble: пузырь не виден`);
        if (b.position !== 'absolute') fail(`${prefix} bubble: position=${b.position}, нужен absolute`);
        if (b.pointerEvents !== 'none') fail(`${prefix} bubble: pointer-events=${b.pointerEvents}, нужен none`);
        if (!(b.maxWidth <= 240)) fail(`${prefix} bubble: max-width=${b.maxWidth}, нужен ≤240`);
        if (!b.inView) fail(`${prefix} bubble: пузырь вне вьюпорта ${JSON.stringify(b.rect)}`);
        if (!b.text || /mascot\./.test(b.text)) fail(`${prefix} bubble: плохой текст ${JSON.stringify(b.text)}`);
        const bz = parseInt(b.zIndex, 10) || 0;
        const mz = parseInt(bubbleState.modalRootZ, 10) || 0;
        if (!(bz > 0 && bz < mz)) fail(`${prefix} bubble: z-index ${b.zIndex} должен быть выше поля и ниже модалок (${bubbleState.modalRootZ})`);
        if (bubbleState.ticker.exists && bubbleState.ticker.visible) fail(`${prefix} bubble: тикер виден в портрете/планшете`);
        const overlap = await page.evaluate(`(() => {
          const b = document.getElementById('mascotBubble');
          const br = b.getBoundingClientRect();
          const inter = (r) => !(br.right <= r.left || br.left >= r.right || br.bottom <= r.top || br.top >= r.bottom);
          const bad = [];
          for (const [name, sel] of [['hud', '.hud'], ['topline', '.topline'], ['dock', '.dock']]) {
            const el = document.querySelector(sel);
            if (!el) continue;
            const r = el.getBoundingClientRect();
            if (r.width > 0 && inter(r)) bad.push(name);
          }
          for (const el of document.querySelectorAll('.hud button:not(#mascot), .dock button, .panel button')) {
            const r = el.getBoundingClientRect();
            if (r.width > 0 && inter(r)) bad.push(el.id || el.className);
          }
          const cell = document.querySelector('.cell');
          if (cell) {
            const cr = cell.getBoundingClientRect();
            const hit = document.elementFromPoint(cr.left + cr.width / 2, cr.top + cr.height / 2);
            if (hit && hit.closest('#mascotBubble, #mascotTicker')) bad.push('cell blocked by bubble');
          }
          return bad;
        })()`);
        if (overlap.length) fail(`${prefix} bubble: перекрывает интерактив/HUD ${overlap.join(', ')}`);
      }
      checkState('bubble', bubbleState);

      if (vp.w === 360 && vp.h === 568) {
        await sleep(4100);
        const gone = await inspect();
        if (gone.bubble.visible) fail(`${prefix} bubble: не скрылся за ≤4 с`);
        if (gone.compact && gone.ticker.text) fail(`${prefix} bubble: текст тикера не очищен`);
      }
      await page.evaluate(`(() => { const u = __NEURO_DEBUG__.ui; u._hideMascotBubble(); u._lastMascotSay = Date.now(); })()`);
      await sleep(80);
      const afterBubble = await inspect();
      if (afterBubble.compact && afterBubble.ticker.exists) {
        if (Math.abs(afterBubble.ticker.height - baseTickerH) > 0.01) {
          fail(`${prefix} afterBubble: слот тикера изменил высоту ${baseTickerH} -> ${afterBubble.ticker.height}`);
        }
        if (afterBubble.ticker.text !== '') fail(`${prefix} afterBubble: текст тикера не очищен`);
      }

      // 2. Тост ачивки.
      await page.evaluate(`__NEURO_DEBUG__.ui.toast('Achievement: Dedicated Researcher — +150 coins', 'success', 8000)`);
      await sleep(100);
      const toastState = await inspect();
      if (!(toastState.toasts > 0)) fail(`${prefix} toast: тост не показан`);
      checkState('achievementToast', toastState);
      await page.evaluate(`document.querySelectorAll('.toast').forEach((n) => n.remove())`);

      // 3. Конфетти и частицы слияния.
      await page.evaluate(`(() => {
        const u = __NEURO_DEBUG__.ui;
        u.fxMerge(20, 5, { mergeCoins: 10, xp: 2 });
        u.fxNewTier();
        u.setMascotMood('happy');
      })()`);
      await sleep(90);
      const fxState = await inspect();
      checkState('mergeFx', fxState);

      // 4. Готовый заказ с CTA (на мобильных открываем шторку заказов).
      await page.evaluate(`(() => {
        const tab = document.getElementById('tabOrders');
        const app = document.getElementById('app');
        if (tab && tab.getBoundingClientRect().width > 0 && !app.classList.contains('panel-open')) tab.click();
      })()`);
      await sleep(160);
      const orderState = await inspect();
      if (!orderState.readyCta || !orderState.readyCta.visible) {
        fail(`${prefix} readyOrder: готовый заказ с CTA не виден ${JSON.stringify(orderState.readyCta)}`);
      }
      checkState('readyOrder', orderState);
      await page.evaluate(`(() => {
        const app = document.getElementById('app');
        if (app.classList.contains('panel-open')) __NEURO_DEBUG__.ui.closePanel();
      })()`);
      await sleep(60);

      // 5. Бейджи и лента NEW в альбоме достижений; открытая модалка прячет пузырь/тикер.
      await page.evaluate(`(() => {
        const u = __NEURO_DEBUG__.ui;
        u._lastMascotSay = 0;
        u.sayMascot('hello');
        __NEURO_DEBUG__.openModal('ach');
      })()`);
      await sleep(160);
      const badgesState = await inspect();
      if (!(badgesState.newRibbons > 0)) fail(`${prefix} badgesNew: нет лент NEW в альбоме`);
      checkState('badgesNew', badgesState, { modal: true });
      await page.evaluate(`__NEURO_DEBUG__.ui.closeModal()`);
      await sleep(100);

      // 6. Таймер энергии.
      await page.evaluate(`(() => {
        __NEURO_DEBUG__.setState({ energy: 5, lastEnergyTs: Date.now() - 3000 });
      })()`);
      await sleep(120);
      const energyState = await inspect();
      if (!/[0-9]/.test(energyState.energyTimer)) fail(`${prefix} energyTimer: таймер не виден: ${JSON.stringify(energyState.energyTimer)}`);
      checkState('energyTimer', energyState);

      // 7. Полоска цели с длинным EN-текстом.
      await page.evaluate(`(() => {
        __NEURO_DEBUG__.setState({
          maxTier: 9,
          achievements: ${JSON.stringify(ALL_ACH.filter((id) => id !== 'tier_10'))},
          achSeen: ${JSON.stringify(ALL_ACH.filter((id) => id !== 'tier_10'))},
        });
      })()`);
      await sleep(120);
      const goalState = await inspect();
      if (!/Autonomous Agent/.test(goalState.goalText)) {
        fail(`${prefix} longGoal: ожидался длинный EN-текст цели, получено ${JSON.stringify(goalState.goalText)}`);
      }
      checkState('longGoal', goalState);

      // 8. Сводка «Пока тебя не было».
      await page.evaluate(`__NEURO_DEBUG__.showWelcomeFor(31 * 60 * 1000)`);
      await sleep(160);
      const welcomeState = await inspect();
      checkState('welcomeSummary', welcomeState, { modal: true });
      await page.evaluate(`(() => { const u = __NEURO_DEBUG__.ui; if (u.isModalOpen) u.closeModal(); })()`);
      await sleep(100);
    }
    if (consoleErrors.length) fail('ошибки консоли/исключения: ' + consoleErrors.join(' | '));
  } finally {
    try { page?.close(); } catch { /* ignore */ }
    try { if (chromeProc) chromeProc.kill(); } catch { /* ignore */ }
    try { if (server) await new Promise((r) => server.close(r)); } catch { /* ignore */ }
    for (let i = 0; i < 20; i++) {
      try { fs.rmSync(dir, { recursive: true, force: true }); break; } catch { await sleep(150); }
    }
  }
  assert.deepEqual(failures, [], failures.join('\n'));
});
