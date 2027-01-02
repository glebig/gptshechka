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
    // Без software-композитинга headless не крутит rAF/WAAPI и кадры анимации замирают.
    '--disable-gpu',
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
    if (hit && hit.closest && hit.closest('#mascotChip, .mascot-chip, .toast, #toasts')) {
      blockedByFx.push(`${desc(el)} -> ${desc(hit)}`);
    }
    if (!hit || !(hit === el || el.contains(hit))) {
      mismatched.push(`${desc(el)} -> ${hit ? desc(hit) : 'null'}`);
    }
  }

  const chip = document.getElementById('mascotChip');
  const chipText = document.getElementById('mascotChipText');
  const chr = chip ? chip.getBoundingClientRect() : null;
  const ccs = chip ? getComputedStyle(chip) : null;
  const tcs = chipText ? getComputedStyle(chipText) : null;
  const hudEl = document.querySelector('.hud');
  const topEl = document.querySelector('.topline');
  const goalEl = document.querySelector('.goal-bar');
  const hudR = hudEl ? hudEl.getBoundingClientRect() : null;
  const topR = topEl ? topEl.getBoundingClientRect() : null;
  const goalR = goalEl ? goalEl.getBoundingClientRect() : null;
  const frameEl = document.getElementById('boardFrame');
  const boardEl = document.getElementById('board');
  const fr = frameEl ? frameEl.getBoundingClientRect() : null;
  const brd = boardEl ? boardEl.getBoundingClientRect() : null;
  const overlapArea = (a, b) => {
    if (!a || !b) return 0;
    const w = Math.min(a.right, b.right) - Math.max(a.left, b.left);
    const h = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
    return w > 0 && h > 0 ? w * h : 0;
  };
  const modalRoot = document.getElementById('modalRoot');
  const modalCs = modalRoot ? getComputedStyle(modalRoot) : null;

  return {
    vw: innerWidth,
    vh: innerHeight,
    cell: Math.round(Math.min(cr.width, cr.height) * 10) / 10,
    cellRect: [Math.round(cr.width * 10) / 10, Math.round(cr.height * 10) / 10],
    overflow: [overflowX, overflowY],
    hudHeight: hudR ? Math.round(hudR.height * 100) / 100 : 0,
    toplineHeight: topR ? Math.round(topR.height * 100) / 100 : 0,
    goalHeight: goalR ? Math.round(goalR.height * 100) / 100 : 0,
    hitZones,
    smallHit,
    blockedByFx,
    mismatched,
    modalOpen,
    legacyOverlay: document.querySelectorAll('#mascotBubble, .mascot-bubble, #mascotTicker, .mascot-ticker').length,
    chip: chip ? {
      exists: true,
      visible: vis(chip) && parseFloat(ccs.opacity) > 0.5,
      opacity: Number(ccs.opacity),
      display: ccs.display,
      pointerEvents: ccs.pointerEvents,
      height: chr ? Math.round(chr.height * 10) / 10 : 0,
      width: chr ? Math.round(chr.width * 10) / 10 : 0,
      slotHeight: chip.offsetHeight,
      slotLeft: chip.offsetLeft,
      slotTop: chip.offsetTop,
      inView: !!chr && chr.left >= -0.5 && chr.top >= -0.5 && chr.right <= innerWidth + 0.5 && chr.bottom <= innerHeight + 0.5,
      inHud: !!(chr && hudR) && chr.left >= hudR.left - 0.5 && chr.right <= hudR.right + 0.5 && chr.top >= hudR.top - 0.5 && chr.bottom <= hudR.bottom + 0.5,
      rect: chr ? [chr.left, chr.top, chr.right, chr.bottom].map((v) => Math.round(v * 10) / 10) : null,
      text: (chipText || chip).textContent,
      whiteSpace: tcs ? tcs.whiteSpace : null,
      overflow: tcs ? tcs.overflow : null,
      textOverflow: tcs ? tcs.textOverflow : null,
      transform: ccs ? ccs.transform : null,
      transitionDuration: ccs ? ccs.transitionDuration : null,
      animationName: ccs ? ccs.animationName : null,
      willChange: ccs ? ccs.willChange : null,
      animations: chip ? chip.getAnimations().length : 0,
      boardOverlap: overlapArea(chr, brd),
      frameOverlap: overlapArea(chr, fr),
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

test('раскладка: клетка ≥34px, чип маскота не пересекает поле, без переполнений и перекрытий на 7 разрешениях', async (t) => {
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
        u._hideMascotBubble(true);
        D.setState(${JSON.stringify(RICH)});
        u._hideMascotBubble(true);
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
      if (base.legacyOverlay) fail(`${prefix} idle: остался плавающий пузырь/тикер (${base.legacyOverlay})`);
      if (!base.chip.exists) {
        fail(`${prefix} idle: нет чипа маскота #mascotChip`);
      } else {
        if (!(base.chip.height > 0)) fail(`${prefix} idle: слот чипа не зарезервирован (height=${base.chip.height})`);
        if (base.chip.text !== '') fail(`${prefix} idle: чип не пуст в покое: ${JSON.stringify(base.chip.text)}`);
        if (base.chip.opacity > 0.01) fail(`${prefix} idle: пустой чип не скрыт прозрачностью (opacity=${base.chip.opacity})`);
        if (base.chip.pointerEvents !== 'none') fail(`${prefix} idle: pointer-events=${base.chip.pointerEvents}, нужен none`);
      }
      const baseChipH = base.chip.exists ? base.chip.height : 0;

      const checkState = (label, data, { modal = false } = {}) => {
        if (data.overflow[0] > 0 || data.overflow[1] > 0) {
          fail(`${prefix} ${label}: переполнение документа ${JSON.stringify(data.overflow)}`);
        }
        if (data.cell < 34) fail(`${prefix} ${label}: клетка ${data.cell} < 34`);
        if (Math.abs(data.cell - base.cell) > 0.01) {
          fail(`${prefix} ${label}: клетка изменилась ${base.cell} -> ${data.cell}`);
        }
        if (data.smallHit.length) fail(`${prefix} ${label}: хит-зоны <44px ${JSON.stringify(data.smallHit)}`);
        if (data.blockedByFx.length) fail(`${prefix} ${label}: интерактив перекрыт чипом/тостом ${data.blockedByFx.join(', ')}`);
        if (data.mismatched.length) fail(`${prefix} ${label}: elementFromPoint не попадает в кнопку ${data.mismatched.join(', ')}`);
        if (data.legacyOverlay) fail(`${prefix} ${label}: остался плавающий пузырь/тикер (${data.legacyOverlay})`);
        if (!(data.goalHeight > 0)) fail(`${prefix} ${label}: полоска цели отсутствует`);
        if (!data.chip.exists) {
          fail(`${prefix} ${label}: нет чипа маскота #mascotChip`);
        } else {
          if (Math.abs(data.chip.height - baseChipH) > 0.01) {
            fail(`${prefix} ${label}: высота слота чипа изменилась ${baseChipH} -> ${data.chip.height}`);
          }
          if (data.chip.pointerEvents !== 'none') fail(`${prefix} ${label}: pointer-events=${data.chip.pointerEvents}, нужен none`);
          if (data.chip.boardOverlap > 0) {
            fail(`${prefix} ${label}: чип пересекает поле на ${data.chip.boardOverlap.toFixed(2)} px² ${JSON.stringify(data.chip.rect)}`);
          }
          if (data.chip.frameOverlap > 0) {
            fail(`${prefix} ${label}: чип пересекает рамку поля на ${data.chip.frameOverlap.toFixed(2)} px² ${JSON.stringify(data.chip.rect)}`);
          }
          if (modal && (data.chip.visible || data.chip.text)) {
            fail(`${prefix} ${label}: чип виден поверх модалки`);
          }
        }
        if (modal) {
          if (!data.modalOpen || data.modalCount < 1) fail(`${prefix} ${label}: модалка не открыта`);
          for (const m of data.modals) {
            if (!m.inView) fail(`${prefix} ${label}: модалка вне вьюпорта ${JSON.stringify(m)}`);
            if (!m.scrollable) fail(`${prefix} ${label}: модалка не скроллится ${JSON.stringify(m)}`);
          }
        }
      };
      checkState('idle', base);

      // 1. Активная реплика маскота: чип, пружинная анимация и замеры на ~60/~150 мс.
      const anim = await page.evaluate(`(async () => {
        const u = __NEURO_DEBUG__.ui;
        u._hideMascotBubble(true);
        u._lastMascotSay = 0;
        const t0 = performance.now();
        const said = u.sayMascot('hello');
        const wait = (ms) => new Promise((r) => setTimeout(r, ms));
        await wait(60);
        const s60 = window.__layoutInspect();
        const t60 = performance.now() - t0;
        await wait(90);
        const s150 = window.__layoutInspect();
        const t150 = performance.now() - t0;
        await wait(200);
        const final = window.__layoutInspect();
        return { said, s60, s150, final, t60, t150 };
      })()`);
      if (!anim.said) fail(`${prefix} speech: sayMascot не сработал`);
      const checkAnimLayout = (label, data, t) => {
        if (data.overflow[0] > 0 || data.overflow[1] > 0) fail(`${prefix} ${label}: переполнение документа ${JSON.stringify(data.overflow)}`);
        if (Math.abs(data.cell - base.cell) > 0.01) fail(`${prefix} ${label}: клетка изменилась ${base.cell} -> ${data.cell}`);
        if (Math.abs(data.hudHeight - base.hudHeight) > 0.01) fail(`${prefix} ${label}: HUD изменил высоту ${base.hudHeight} -> ${data.hudHeight}`);
        if (Math.abs(data.chip.slotHeight - base.chip.slotHeight) > 0.01) fail(`${prefix} ${label}: слот чипа изменил высоту ${base.chip.slotHeight} -> ${data.chip.slotHeight}`);
        if (data.chip.slotLeft !== base.chip.slotLeft || data.chip.slotTop !== base.chip.slotTop) {
          fail(`${prefix} ${label}: слот чипа сместился (${base.chip.slotLeft};${base.chip.slotTop}) -> (${data.chip.slotLeft};${data.chip.slotTop})`);
        }
        if (Math.abs(data.toplineHeight - base.toplineHeight) > 0.01) fail(`${prefix} ${label}: topline изменил высоту ${base.toplineHeight} -> ${data.toplineHeight}`);
        if (Math.abs(data.goalHeight - base.goalHeight) > 0.01) fail(`${prefix} ${label}: полоска цели изменила высоту ${base.goalHeight} -> ${data.goalHeight}`);
        if (data.chip.boardOverlap > 0 || data.chip.frameOverlap > 0) {
          fail(`${prefix} ${label}: чип пересекает поле во время анимации ${data.chip.boardOverlap.toFixed(2)}/${data.chip.frameOverlap.toFixed(2)} px²`);
        }
        if (data.chip.transform === 'none') fail(`${prefix} ${label}: transform не анимируется на ~${Math.round(t)} мс`);
        if (!/transform/.test(data.chip.willChange)) fail(`${prefix} ${label}: will-change не выставлен (${data.chip.willChange})`);
        if (!(data.chip.animations >= 1)) fail(`${prefix} ${label}: нет активной анимации чипа`);
      };
      checkAnimLayout('anim60', anim.s60, anim.t60);
      checkAnimLayout('anim150', anim.s150, anim.t150);
      const speechState = anim.final;
      {
        const c = speechState.chip;
        if (!c.exists || !c.visible) fail(`${prefix} speech: чип маскота не виден`);
        if (!c.text || /mascot\./.test(c.text)) fail(`${prefix} speech: плохой текст чипа ${JSON.stringify(c.text)}`);
        if (!c.inView) fail(`${prefix} speech: чип вне вьюпорта ${JSON.stringify(c.rect)}`);
        if (!c.inHud) fail(`${prefix} speech: чип вне HUD ${JSON.stringify(c.rect)}`);
        if (c.whiteSpace !== 'nowrap' || c.overflow !== 'hidden' || c.textOverflow !== 'ellipsis') {
          fail(`${prefix} speech: чип не однострочный с ellipsis ${JSON.stringify(c)}`);
        }
        if (Math.abs(speechState.hudHeight - base.hudHeight) > 0.01) {
          fail(`${prefix} speech: HUD изменил высоту ${base.hudHeight} -> ${speechState.hudHeight}`);
        }
        if (Math.abs(speechState.toplineHeight - base.toplineHeight) > 0.01) {
          fail(`${prefix} speech: полоска цели изменила высоту ${base.toplineHeight} -> ${speechState.toplineHeight}`);
        }
        if (Math.abs(speechState.goalHeight - base.goalHeight) > 0.01) {
          fail(`${prefix} speech: цель изменила высоту ${base.goalHeight} -> ${speechState.goalHeight}`);
        }
        if (c.transform !== 'none' || c.willChange !== 'auto' || c.animations !== 0) {
          fail(`${prefix} speech: анимация не очищена ${JSON.stringify({ transform: c.transform, willChange: c.willChange, animations: c.animations })}`);
        }
      }
      checkState('speech', speechState);

      if (vp.w === 360 && vp.h === 568) {
        await sleep(4100);
        const gone = await inspect();
        if (gone.chip.visible || gone.chip.text) {
          fail(`${prefix} speech: чип не скрылся за ≤4 с ${JSON.stringify({ visible: gone.chip.visible, text: gone.chip.text, opacity: gone.chip.opacity })}`);
        }
        if (Math.abs(gone.hudHeight - base.hudHeight) > 0.01) fail(`${prefix} autoHide: HUD изменил высоту`);
        if (Math.abs(gone.toplineHeight - base.toplineHeight) > 0.01) fail(`${prefix} autoHide: полоска цели изменила высоту`);
        if (gone.chip.animations !== 0 || gone.chip.willChange !== 'auto') fail(`${prefix} autoHide: следы анимации ${JSON.stringify({ animations: gone.chip.animations, willChange: gone.chip.willChange })}`);
        checkState('autoHide', gone);
      }
      await page.evaluate(`(() => { const u = __NEURO_DEBUG__.ui; u._hideMascotBubble(); u._lastMascotSay = Date.now(); })()`);
      await sleep(220);
      const afterSpeech = await inspect();
      if (afterSpeech.chip.visible || afterSpeech.chip.text) {
        fail(`${prefix} afterSpeech: чип не скрыт ${JSON.stringify({ visible: afterSpeech.chip.visible, text: afterSpeech.chip.text, opacity: afterSpeech.chip.opacity })}`);
      }
      if (Math.abs(afterSpeech.hudHeight - base.hudHeight) > 0.01) fail(`${prefix} afterSpeech: HUD изменил высоту`);
      if (Math.abs(afterSpeech.toplineHeight - base.toplineHeight) > 0.01) fail(`${prefix} afterSpeech: полоска цели изменила высоту`);
      if (Math.abs(afterSpeech.goalHeight - base.goalHeight) > 0.01) fail(`${prefix} afterSpeech: цель изменила высоту`);
      if (afterSpeech.chip.animations !== 0 || afterSpeech.chip.willChange !== 'auto' || afterSpeech.chip.transform !== 'none') {
        fail(`${prefix} afterSpeech: следы анимации ${JSON.stringify({ animations: afterSpeech.chip.animations, willChange: afterSpeech.chip.willChange, transform: afterSpeech.chip.transform })}`);
      }
      checkState('afterSpeech', afterSpeech);

      if (vp.w === 360 && vp.h === 568) {
        // 20 быстрых sayMascot подряд: один таймер, один чип, чистое завершение.
        const rapid = await page.evaluate(`(async () => {
          const u = __NEURO_DEBUG__.ui;
          const chip = u.el.mascotChip;
          const origSet = window.setTimeout;
          const origClear = window.clearTimeout;
          const active = new Set();
          window.setTimeout = function (fn, ms, ...args) {
            const tracked = ms === 3800;
            const id = origSet.call(window, (...a) => {
              if (tracked) active.delete(id);
              return typeof fn === 'function' ? fn(...a) : undefined;
            }, ms, ...args);
            if (tracked) active.add(id);
            return id;
          };
          window.clearTimeout = function (id) {
            active.delete(id);
            return origClear.call(window, id);
          };
          u._hideMascotBubble(true);
          let said = 0;
          for (let i = 0; i < 20; i++) {
            u._lastMascotSay = 0;
            if (u.sayMascot('merge')) said++;
          }
          const rightAfter = {
            said,
            activeTimers: active.size,
            bubbleTimer: u._bubbleTimer,
            animations: chip.getAnimations().length,
            chips: document.querySelectorAll('#mascotChip').length,
          };
          await new Promise((r) => origSet.call(window, r, 300));
          const settled = {
            visible: [...document.querySelectorAll('.mascot-chip')].filter((el) => parseFloat(getComputedStyle(el).opacity) > 0.5).length,
            animations: chip.getAnimations().length,
            willChange: getComputedStyle(chip).willChange,
            transform: getComputedStyle(chip).transform,
          };
          u._hideMascotBubble(true);
          const cleaned = {
            activeTimers: active.size,
            bubbleTimer: u._bubbleTimer,
            animations: chip.getAnimations().length,
            willChange: getComputedStyle(chip).willChange,
            empty: chip.classList.contains('is-empty'),
            text: u.el.mascotChipText.textContent,
          };
          window.setTimeout = origSet;
          window.clearTimeout = origClear;
          return { rightAfter, settled, cleaned };
        })()`);
        if (rapid.rightAfter.said !== 20) fail(`${prefix} rapid: sayMascot сработал ${rapid.rightAfter.said}/20`);
        if (rapid.rightAfter.activeTimers !== 1 || !rapid.rightAfter.bubbleTimer) fail(`${prefix} rapid: активных таймеров ${rapid.rightAfter.activeTimers}`);
        if (rapid.rightAfter.animations !== 1) fail(`${prefix} rapid: активных анимаций ${rapid.rightAfter.animations}`);
        if (rapid.rightAfter.chips !== 1) fail(`${prefix} rapid: чипов в DOM ${rapid.rightAfter.chips}`);
        if (rapid.settled.visible !== 1) fail(`${prefix} rapid: видимых чипов ${rapid.settled.visible}`);
        if (rapid.settled.animations !== 0 || rapid.settled.willChange !== 'auto' || rapid.settled.transform !== 'none') fail(`${prefix} rapid: анимация не завершена ${JSON.stringify(rapid.settled)}`);
        if (rapid.cleaned.activeTimers !== 0 || rapid.cleaned.bubbleTimer !== 0 || rapid.cleaned.animations !== 0) fail(`${prefix} rapid: остались таймеры/анимации ${JSON.stringify(rapid.cleaned)}`);
        if (!rapid.cleaned.empty || rapid.cleaned.text !== '') fail(`${prefix} rapid: чип не очищен ${JSON.stringify(rapid.cleaned)}`);

        // Пауза: мгновенное скрытие без exit-анимации и без доживания.
        await page.evaluate(`(() => {
          const u = __NEURO_DEBUG__.ui;
          u._hideMascotBubble(true);
          u._lastMascotSay = 0;
          u.setMascotMood('idle');
          u.sayMascot('merge');
        })()`);
        await sleep(60);
        const pauseSnap = await page.evaluate(`(() => {
          const u = __NEURO_DEBUG__.ui;
          u.setPaused(true);
          const chip = u.el.mascotChip;
          const cs = getComputedStyle(chip);
          const snap = {
            empty: chip.classList.contains('is-empty'),
            opacity: Number(cs.opacity),
            transform: cs.transform,
            willChange: cs.willChange,
            animations: chip.getAnimations().length,
            text: u.el.mascotChipText.textContent,
            timer: u._bubbleTimer,
          };
          u.setPaused(false);
          u._lastMascotSay = Date.now();
          return snap;
        })()`);
        if (!pauseSnap.empty || pauseSnap.opacity !== 0 || pauseSnap.transform !== 'none' || pauseSnap.willChange !== 'auto' || pauseSnap.animations !== 0 || pauseSnap.text !== '' || pauseSnap.timer !== 0) {
          fail(`${prefix} pause: чип не скрыт мгновенно ${JSON.stringify(pauseSnap)}`);
        }

        // prefers-reduced-motion: мгновенная opacity-смена без transform/transition/WAAPI.
        await page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
        const rm = await page.evaluate(`(async () => {
          const u = __NEURO_DEBUG__.ui;
          u._hideMascotBubble(true);
          u._lastMascotSay = 0;
          const said = u.sayMascot('hello');
          const chip = u.el.mascotChip;
          const cs = getComputedStyle(chip);
          await new Promise((r) => setTimeout(r, 60));
          const cs2 = getComputedStyle(chip);
          const out = {
            said,
            opacity: Number(cs2.opacity),
            transform: cs.transform,
            transitionDuration: cs2.transitionDuration,
            animationName: cs2.animationName,
            animations: chip.getAnimations().length,
            willChange: cs.willChange,
            slotHeight: chip.offsetHeight,
          };
          u._hideMascotBubble(true);
          return out;
        })()`);
        await page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }] });
        if (!rm.said || rm.opacity !== 1) fail(`${prefix} reducedMotion: чип не показан мгновенно ${JSON.stringify(rm)}`);
        if (rm.transform !== 'none') fail(`${prefix} reducedMotion: transform активен (${rm.transform})`);
        if (rm.transitionDuration !== '0s') fail(`${prefix} reducedMotion: transition активен (${rm.transitionDuration})`);
        if (rm.animationName !== 'none') fail(`${prefix} reducedMotion: CSS-анимация активна (${rm.animationName})`);
        if (rm.animations !== 0) fail(`${prefix} reducedMotion: WAAPI активен (${rm.animations})`);
        if (rm.willChange !== 'auto') fail(`${prefix} reducedMotion: will-change не снят (${rm.willChange})`);
        if (Math.abs(rm.slotHeight - baseChipH) > 0.01) fail(`${prefix} reducedMotion: высота слота изменилась`);

        // Звук: существующий pop только для happy/wow, idle молчит, mute глушит.
        const sound = await page.evaluate(`(async () => {
          const { audio } = await import('/js/audio.js');
          const u = __NEURO_DEBUG__.ui;
          const tones = [];
          const origTone = audio.tone;
          audio.tone = function (opts) { tones.push(opts && opts.freq); };
          const run = (mood) => {
            tones.length = 0;
            u._hideMascotBubble(true);
            u._lastMascotSay = 0;
            u.setMascotMood(mood);
            const said = u.sayMascot('hello');
            return { said, tones: tones.slice() };
          };
          const idle = run('idle');
          const happy = run('happy');
          const wow = run('wow');
          const btn = document.getElementById('btnSound');
          btn.click();
          const mutedNow = audio.muted;
          const happyMuted = run('happy');
          btn.click();
          const restoredMuted = audio.muted;
          audio.tone = origTone;
          clearTimeout(u._moodTimer);
          u.setMascotMood('idle');
          u._hideMascotBubble(true);
          u._lastMascotSay = Date.now();
          return { idle, happy, wow, mutedNow, happyMuted, restoredMuted };
        })()`);
        if (!sound.idle.said || sound.idle.tones.length !== 0) fail(`${prefix} sound: idle не должен звучать ${JSON.stringify(sound.idle)}`);
        if (!sound.happy.said || sound.happy.tones.length !== 1) fail(`${prefix} sound: happy должен играть один короткий pop ${JSON.stringify(sound.happy)}`);
        if (!sound.wow.said || sound.wow.tones.length !== 1) fail(`${prefix} sound: wow должен играть один короткий pop ${JSON.stringify(sound.wow)}`);
        if (!sound.mutedNow || sound.happyMuted.tones.length !== 0) fail(`${prefix} sound: mute не глушит pop ${JSON.stringify(sound)}`);
        if (sound.restoredMuted) fail(`${prefix} sound: звук не восстановлен после mute`);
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

      // 5. Бейджи и лента NEW в альбоме достижений; открытая модалка прячет чип.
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
