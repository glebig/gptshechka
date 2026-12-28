/**
 * UI-слой «НейроЭволюции»: рендер HUD, поля, магазина, заказов, модалок, тостов,
 * drag-and-drop (pointer events — мышь + тач), подсказки и эффекты.
 * Не содержит бизнес-логики: вызывает колбэки handlers, переданные из main.js.
 */
import {
  BOARD_COLS, BOARD_ROWS, BOARD_SIZE, GEN_CELL, MAX_TIER, ITEM_BY_TIER, MAX_GENERATOR_LEVEL,
  ENERGY_PACK_COST, BRAIN_MAX_LEVEL, ORDER_DOUBLE_WINDOW_MS, ORDER_SLOTS, generatorConfig,
  brainCoinMult, brainLevelRewardCoins, MILESTONE_TIERS, milestoneReward, ACHIEVEMENTS,
  DAILY_REWARDS, DAILY_CYCLE_DAYS, PRESTIGE_MIN_BRAIN_LEVEL, PRESTIGE_COIN_BONUS_PER_POINT,
} from './config.js';
import { t, itemName, itemDesc, formatNumber, formatTime, formatPlayTime, getLang } from './i18n.js';
import { uiIcon, itemGlyph, generatorGlyph, brainGlyph, tierBand } from './icons.js';
import { fx } from './fx.js';
import { audio } from './audio.js';
import {
  getMaxEnergy, energyNextInMs, getCoinMult, getBrainNeed, getNextGeneratorLevel, countTier,
  achievementProgress, getDailyStatus, prestigeGain, getPrestigeBonus,
} from './logic.js';

const DROP_CLASSES = ['drop-ok', 'drop-merge', 'drop-swap'];

export class UI {
  constructor(handlers) {
    this.handlers = handlers;
    this.state = null;
    this.cells = [];
    this.cellSize = 64;
    this.selectedCell = null;
    this.drag = null;
    this.modal = null; // { options, dismissible, onClose }
    this._hintTimer = 0;
    this._hintDismissed = false;
    this._lastTutorial = -1;
    this._tutorialCells = [];
    this._lbOpen = false;
    this.el = {};
  }

  setGame(state) {
    this.state = state;
    this.selectedCell = null;
  }

  // ─── Инициализация ───────────────────────────────────────────────────────

  init(state) {
    this.state = state;
    const $ = (id) => document.getElementById(id);
    const el = this.el;
    for (const id of [
      'app', 'board', 'boardFrame', 'stage', 'panelShop', 'panelOrders', 'dock', 'tabOrders', 'tabShop',
      'tabOrdersDot', 'tabShopDot', 'tabOrdersLabel', 'tabShopLabel', 'sellBar', 'hintBubble', 'fx',
      'modalRoot', 'toasts', 'pillCoins', 'pillEnergy', 'pillBrain', 'coinsVal', 'energyVal', 'energyTimer',
      'brainLvlVal', 'btnRating', 'btnHelp', 'btnSound', 'boardShake', 'boot', 'energyCells',
    ]) el[id] = $(id);

    fx.attach(el.fx);

    // Статичные иконки
    $('brandMark').innerHTML = `<svg viewBox="0 0 64 64" aria-hidden="true"><rect x="3" y="3" width="58" height="58" fill="#faf5e6" stroke="#2b2620" stroke-width="3"/><rect x="7.5" y="7.5" width="49" height="49" fill="none" stroke="#2b2620" stroke-width="1" stroke-dasharray="3 2"/><path d="M21 46V19h5.5L40 38V19h5v27h-5.5L27 27v19z" fill="#2b2620"/><rect x="14" y="49" width="36" height="4" fill="#b3402a"/></svg>`;
    $('icoCoins').innerHTML = uiIcon('coin');
    $('icoEnergy').innerHTML = uiIcon('bolt');
    $('icoBrain').innerHTML = brainGlyph();
    $('icoRating').innerHTML = uiIcon('trophy');
    $('icoHelp').innerHTML = uiIcon('help');
    $('icoTabOrders').innerHTML = uiIcon('list');
    $('icoTabShop').innerHTML = uiIcon('shop');

    this._buildBoard();
    this._buildShopPanel();
    this._attachEvents();
    this.applyStaticTexts();
    this.setTab(this.el.app.dataset.tab || 'orders', true);
    this.fitBoard();
    this.renderAll();
  }

  applyStaticTexts() {
    document.documentElement.lang = getLang();
    document.title = t('app.title') + ' — ' + t('app.tagline');
    this.el.tabOrdersLabel.textContent = t('tabs.orders');
    this.el.tabShopLabel.textContent = t('tabs.shop');
    this.el.btnRating.setAttribute('aria-label', t('hud.rating'));
    this.el.btnRating.title = t('hud.rating');
    this.el.btnHelp.setAttribute('aria-label', t('hud.help'));
    this.el.btnHelp.title = t('hud.help');
    this.el.pillEnergy.setAttribute('aria-label', t('hud.energy'));
    this.el.pillBrain.title = t('hud.brain');
    this.el.pillCoins.title = t('hud.coins');
  }

  _buildBoard() {
    const board = this.el.board;
    board.innerHTML = '';
    this.cells = [];
    for (let i = 0; i < BOARD_SIZE; i++) {
      const cell = document.createElement('div');
      cell.className = 'cell' + (i === GEN_CELL ? ' is-gen' : '');
      cell.dataset.index = String(i);
      board.appendChild(cell);
      this.cells.push(cell);
    }
  }

  _buildShopPanel() {
    this.el.panelShop.innerHTML = `
      <section class="card brain-card" aria-live="off">
        <div class="card-kicker">${t('brain.kicker')}</div>
        <div class="brain-head">
          <div class="brain-ico" id="brainIco">${brainGlyph()}</div>
          <div class="brain-info">
            <div class="card-title">${t('brain.title')} <span class="lvl-badge" id="brainLvlBadge">${t('common.level')} 1</span></div>
            <div class="xp-bar"><i id="brainXpFill"></i></div>
            <div class="small muted" id="brainXpText" style="margin-top:4px">0 / 60 XP</div>
          </div>
        </div>
        <div class="brain-bonus"><span style="width:14px;height:14px;display:inline-flex;color:var(--red)" id="brainBonusIco"></span><span id="brainBonusText"></span></div>
        <div class="brain-next" id="brainNextText"></div>
        <button class="evo-link evo-link-daily" id="btnDaily" type="button">
          <span class="evo-link-ico">${uiIcon('gift')}</span>
          <span class="evo-link-label">${t('daily.open')}</span>
          <span class="evo-link-count" id="dailyCount">+${formatNumber(DAILY_REWARDS[0])}</span>
        </button>
        <button class="evo-link" id="btnEvoTree" type="button">
          <span class="evo-link-ico">${uiIcon('evolution')}</span>
          <span class="evo-link-label">${t('collection.open')}</span>
          <span class="evo-link-count" id="evoCount">1/${MAX_TIER}</span>
        </button>
        <button class="evo-link" id="btnStats" type="button">
          <span class="evo-link-ico">${uiIcon('chart')}</span>
          <span class="evo-link-label">${t('stats.open')}</span>
          <span class="evo-link-count" id="statsCount">0/${MILESTONE_TIERS.length}</span>
        </button>
        <button class="evo-link" id="btnAchievements" type="button">
          <span class="evo-link-ico">${uiIcon('award')}</span>
          <span class="evo-link-label">${t('ach.open')}</span>
          <span class="evo-link-count" id="achCount">0/${ACHIEVEMENTS.length}</span>
        </button>
        <button class="evo-link evo-link-prestige" id="btnPrestige" type="button">
          <span class="evo-link-ico">${uiIcon('prestige')}</span>
          <span class="evo-link-label">${t('prestige.open')}</span>
          <span class="evo-link-count" id="prestigeCount">+0%</span>
        </button>
      </section>

      <section class="card shop-card gen-card">
        <span class="rivet rivet-tl" aria-hidden="true"></span><span class="rivet rivet-tr" aria-hidden="true"></span><span class="rivet rivet-bl" aria-hidden="true"></span><span class="rivet rivet-br" aria-hidden="true"></span>
        <div class="card-kicker">${t('shop.gen.kicker')}</div>
        <div class="card-head">
          <h3 class="card-title">${t('shop.gen.title')} <span class="lvl-badge" id="genLvlBadge"></span></h3>
        </div>
        <div class="gen-slot-bar" aria-hidden="true"></div>
        <div class="gen-ticks" id="genTicks" aria-hidden="true"></div>
        <div class="chances" id="genChances"></div>
        <div class="chances" id="genNextChances"></div>
        <div class="shop-desc" id="genDesc"></div>
        <div class="shop-actions" style="margin-top:8px">
          <button class="btn btn-primary btn-block" id="btnUpgradeGen" type="button"></button>
        </div>
      </section>

      <section class="card shop-card">
        <div class="card-kicker">${t('shop.energy.kicker')}</div>
        <div class="card-head">
          <h3 class="card-title">${t('shop.energy.title')}</h3>
          <span class="lvl-badge" id="energyBadge">30/30</span>
        </div>
        <div class="shop-desc" id="energyDesc"></div>
        <div class="shop-buttons" style="margin-top:8px">
          <button class="btn btn-gold" id="btnBuyEnergy" type="button"></button>
          <button class="btn btn-ad" id="btnAdEnergy" type="button"></button>
        </div>
      </section>`;
    const $ = (id) => document.getElementById(id);
    this.el.brainLvlBadge = $('brainLvlBadge');
    this.el.brainXpFill = $('brainXpFill');
    this.el.brainXpText = $('brainXpText');
    this.el.brainBonusIco = $('brainBonusIco');
    this.el.brainBonusText = $('brainBonusText');
    this.el.brainNextText = $('brainNextText');
    this.el.genLvlBadge = $('genLvlBadge');
    this.el.genTicks = $('genTicks');
    this.el.genChances = $('genChances');
    this.el.genNextChances = $('genNextChances');
    this.el.genDesc = $('genDesc');
    this.el.btnUpgradeGen = $('btnUpgradeGen');
    this.el.btnDaily = $('btnDaily');
    this.el.dailyCount = $('dailyCount');
    this.el.btnEvoTree = $('btnEvoTree');
    this.el.evoCount = $('evoCount');
    this.el.btnStats = $('btnStats');
    this.el.statsCount = $('statsCount');
    this.el.btnAchievements = $('btnAchievements');
    this.el.achCount = $('achCount');
    this.el.btnPrestige = $('btnPrestige');
    this.el.prestigeCount = $('prestigeCount');
    this.el.energyBadge = $('energyBadge');
    this.el.energyDesc = $('energyDesc');
    this.el.btnBuyEnergy = $('btnBuyEnergy');
    this.el.btnAdEnergy = $('btnAdEnergy');
    this.el.brainBonusIco.innerHTML = uiIcon('star');

    this.el.btnDaily.addEventListener('click', () => this.handlers.onOpenDaily?.());
    this.el.btnUpgradeGen.addEventListener('click', () => this.handlers.onUpgradeGenerator?.());
    this.el.btnEvoTree.addEventListener('click', () => this.handlers.onOpenCollection?.());
    this.el.btnStats.addEventListener('click', () => this.handlers.onOpenStats?.());
    this.el.btnAchievements.addEventListener('click', () => this.handlers.onOpenAchievements?.());
    this.el.btnPrestige.addEventListener('click', () => this.handlers.onOpenPrestige?.());
    this.el.btnBuyEnergy.addEventListener('click', () => this.handlers.onBuyEnergy?.(false));
    this.el.btnAdEnergy.addEventListener('click', () => this.handlers.onAdEnergy?.());
    this.el.panelOrders.innerHTML = `
      <div class="panel-head">
        <div>
          <div class="card-kicker">${t('orders.kicker')}</div>
          <h2 class="card-title">${t('orders.title')}</h2>
        </div>
        <span class="pill pill-soft" id="ordersReadyBadge" hidden></span>
      </div>
      <div class="orders" id="ordersList"></div>`;
    this.el.ordersList = document.getElementById('ordersList');
    this.el.ordersReadyBadge = document.getElementById('ordersReadyBadge');
  }

  _attachEvents() {
    const el = this.el;
    // Поле: pointer events
    el.board.addEventListener('pointerdown', (e) => this._onPointerDown(e));
    el.board.addEventListener('pointermove', (e) => this._onPointerMove(e));
    el.board.addEventListener('pointerup', (e) => this._onPointerUp(e));
    el.board.addEventListener('pointercancel', (e) => this._onPointerCancel(e));
    el.board.addEventListener('contextmenu', (e) => e.preventDefault());
    el.board.addEventListener('dragstart', (e) => e.preventDefault());

    // HUD
    el.btnSound.addEventListener('click', () => this.handlers.onToggleSound?.());
    el.btnHelp.addEventListener('click', () => this.handlers.onOpenHelp?.());
    el.btnRating.addEventListener('click', () => this.handlers.onOpenLeaderboard?.());
    el.pillEnergy.addEventListener('click', () => this.handlers.onEnergyPill?.());
    el.pillBrain.addEventListener('click', () => this.handlers.onOpenCollection?.());
    el.pillCoins.addEventListener('click', () => this.handlers.onCoinPill?.());

    // Док-табы (мобильная раскладка)
    el.dock.addEventListener('click', (e) => {
      const tab = e.target.closest('.dock-tab');
      if (!tab) return;
      this.setTab(tab.dataset.tab);
    });

    // Заказы (делегирование)
    el.ordersList.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-action]');
      if (!btn) return;
      const card = btn.closest('.order-card');
      if (!card) return;
      const orderId = Number(card.dataset.order);
      const action = btn.dataset.action;
      if (action === 'claim') this.handlers.onClaimOrder?.(orderId);
      else if (action === 'double') this.handlers.onDoubleOrder?.(orderId);
      else if (action === 'refresh') this.handlers.onRefreshOrder?.(orderId);
    });

    // Модалка: клик по фону и кнопкам
    el.modalRoot.addEventListener('click', (e) => {
      if (e.target === el.modalRoot) {
        if (this.modal && this.modal.dismissible) this.closeModal();
        return;
      }
      const x = e.target.closest('.modal-x');
      if (x) { this.closeModal(); return; }
      const act = e.target.closest('[data-modal-action]');
      if (act) this._onModalAction(act);
    });

    // Ресайз
    const ro = new ResizeObserver(() => this.fitBoard());
    ro.observe(el.stage);
    window.addEventListener('resize', () => this.fitBoard());
    window.addEventListener('orientationchange', () => setTimeout(() => this.fitBoard(), 120));

    // Клавиатура: Escape закрывает закрываемые модалки
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.modal && this.modal.dismissible) this.closeModal();
    });

    // Продажа
    el.sellBar.addEventListener('click', (e) => {
      if (e.target.closest('[data-sell]')) this.handlers.onSell?.();
      else if (e.target.closest('[data-sell-close]')) this._deselect();
    });
  }

  // ─── Табы ────────────────────────────────────────────────────────────────
  setTab(tab, silent = false) {
    if (tab !== 'orders' && tab !== 'shop') tab = 'orders';
    const app = this.el.app;
    const changed = app.dataset.tab !== tab;
    app.dataset.tab = tab;
    if (!silent && changed) audio.play('click');
    this.el.tabOrders.classList.toggle('is-active', tab === 'orders');
    this.el.tabShop.classList.toggle('is-active', tab === 'shop');
  }

  // ─── Размер поля ─────────────────────────────────────────────────────────
  fitBoard() {
    const stage = this.el.stage;
    const rect = stage.getBoundingClientRect();
    if (rect.width < 10 || rect.height < 10) return;
    const reserve = 30; // рамка + отступы
    const availW = rect.width - reserve;
    const availH = rect.height - reserve;
    let cell = Math.floor(Math.min(availW / BOARD_COLS, availH / BOARD_ROWS, 132));
    cell = Math.max(30, cell);
    this.cellSize = cell;
    const w = cell * BOARD_COLS;
    const h = cell * BOARD_ROWS;
    this.el.board.style.setProperty('--cell', cell + 'px');
    this.el.board.style.setProperty('--board-w', w + 'px');
    this.el.board.style.setProperty('--board-h', h + 'px');
    this.el.board.style.width = w + 'px';
    this.el.board.style.height = h + 'px';
    this.renderHint();
  }

  // ─── Тайлы ───────────────────────────────────────────────────────────────
  tileHTML(tier, { uid = null } = {}) {
    const def = ITEM_BY_TIER[tier];
    const band = tierBand(tier);
    const bandClass = band === 4 ? ' tier-max' : band === 3 ? ' tier-red' : band === 2 ? ' tier-blue' : '';
    const stamp = tier >= MAX_TIER ? `<span class="tile-stamp">${t('tile.maxStamp')}</span>` : '';
    return `<div class="tile${bandClass}"${uid != null ? ` data-uid="${uid}"` : ''} data-tier="${tier}" style="--c1:${def.color};--c2:${def.color2};--hatch:${tier}"><span class="tile-hatch"></span>${itemGlyph(tier)}<span class="tile-tier">${tier}</span>${stamp}</div>`;
  }

  genTileHTML(level = 1) {
    const pips = Array.from({ length: MAX_GENERATOR_LEVEL }, (_, i) =>
      `<i${i < level ? ' class="on"' : ''}></i>`).join('');
    return `<div class="tile gen" data-gen="1" data-lvl="${level}" role="button" aria-label="${t('generator.label')}"><span class="gen-rivets" aria-hidden="true"><i></i><i></i><i></i><i></i></span><span class="gen-slot" aria-hidden="true"></span>${generatorGlyph()}<span class="gen-pips" aria-hidden="true">${pips}</span><span class="gen-cost">${uiIcon('bolt')}1</span></div>`;
  }

  renderBoard(opts = {}) {
    const s = this.state;
    // Генератор (пересобираем при изменении уровня, чтобы обновить индикаторы прокачки)
    const genCell = this.cells[GEN_CELL];
    const genCur = genCell.firstElementChild;
    if (!genCur || genCur.dataset.lvl !== String(s.generatorLevel)) {
      genCell.innerHTML = this.genTileHTML(s.generatorLevel);
    }
    const genTile = genCell.firstElementChild;
    genTile.classList.toggle('is-empty', s.energy < 1);
    genTile.setAttribute('aria-label', `${t('generator.label')}: ${s.energy}/${getMaxEnergy(s)}`);

    for (let i = 0; i < BOARD_SIZE; i++) {
      if (i === GEN_CELL) continue;
      const cell = this.cells[i];
      const item = s.board[i];
      const cur = cell.firstElementChild;
      if (!item) {
        if (cur) cell.innerHTML = '';
        continue;
      }
      const same = cur && cur.dataset.uid === String(item.uid) && cur.dataset.tier === String(item.tier);
      if (same) {
        cur.classList.toggle('selected', this.selectedCell === i);
        continue;
      }
      cell.innerHTML = this.tileHTML(item.tier, { uid: item.uid });
      const tile = cell.firstElementChild;
      if (this.selectedCell === i) tile.classList.add('selected');
      const animClass = opts.mergeCell === i ? 'merge-pop' : (opts.spawnCell === i ? 'pop-in' : '');
      if (animClass) {
        tile.classList.add(animClass);
        setTimeout(() => tile.classList.remove(animClass), 460);
      }
    }
  }

  // ─── Drag & Drop ─────────────────────────────────────────────────────────
  _onPointerDown(e) {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (this.modal) return;
    this.handlers.onUserGesture?.();
    const cellEl = e.target.closest('.cell');
    if (!cellEl || !this.el.board.contains(cellEl)) return;
    const index = Number(cellEl.dataset.index);
    const tile = cellEl.querySelector('.tile');

    if (index === GEN_CELL) {
      this.drag = { mode: 'gen', pointerId: e.pointerId, startX: e.clientX, startY: e.clientY, from: index };
      this._capture(e);
      e.preventDefault();
      return;
    }
    const item = this.state.board[index];
    if (!item || !tile) {
      this._deselect();
      return;
    }
    this.drag = {
      mode: 'item', pointerId: e.pointerId, from: index,
      startX: e.clientX, startY: e.clientY, started: false,
      pointerType: e.pointerType, ghost: null, target: null, tileEl: tile,
    };
    this._capture(e);
    e.preventDefault();
  }

  _capture(e) {
    try { this.el.board.setPointerCapture(e.pointerId); } catch { /* ignore */ }
  }

  _release(e) {
    try { this.el.board.releasePointerCapture(e.pointerId); } catch { /* ignore */ }
  }

  _onPointerMove(e) {
    const d = this.drag;
    if (!d || e.pointerId !== d.pointerId) return;
    if (d.mode !== 'item') return;
    if (!d.started) {
      if (Math.hypot(e.clientX - d.startX, e.clientY - d.startY) < 7) return;
      this._beginDrag(d);
    }
    e.preventDefault();
    this._moveGhost(d, e);
    this._updateTarget(d, e);
  }

  _beginDrag(d) {
    d.started = true;
    if (this.selectedCell !== null) {
      this.selectedCell = null;
      this.renderBoard();
      this.renderSellBar();
    }
    const size = this.cellSize;
    const ghost = document.createElement('div');
    ghost.className = 'drag-ghost';
    ghost.style.width = size + 'px';
    ghost.style.height = size + 'px';
    ghost.style.setProperty('--ghost-cell', size + 'px');
    ghost.innerHTML = this.tileHTML(this.state.board[d.from].tier);
    const inner = ghost.firstElementChild;
    if (inner) inner.style.padding = '7%';
    document.body.appendChild(ghost);
    d.ghost = ghost;
    d.tileEl.classList.add('is-drag-src');
    try {
      if (!navigator.userActivation || navigator.userActivation.hasBeenActive) navigator.vibrate?.(8);
    } catch { /* ignore */ }
  }

  _moveGhost(d, e) {
    if (!d.ghost) return;
    const size = this.cellSize;
    const lift = d.pointerType === 'touch' ? Math.min(64, size * 0.95) : 0;
    const x = e.clientX - size / 2;
    const y = e.clientY - size / 2 - lift;
    d.ghost.style.transform = `translate3d(${x}px, ${y}px, 0) rotate(-2deg) scale(1.06)`;
  }

  _updateTarget(d, e) {
    const under = document.elementFromPoint(e.clientX, e.clientY);
    const cellEl = under ? under.closest('.cell') : null;
    let target = null;
    if (cellEl && this.el.board.contains(cellEl)) {
      const idx = Number(cellEl.dataset.index);
      if (idx !== GEN_CELL && idx !== d.from) target = idx;
    }
    if (target === d.target) return;
    this._clearHighlights();
    d.target = target;
    if (target === null) return;
    const dst = this.state.board[target];
    const src = this.state.board[d.from];
    const cell = this.cells[target];
    let cls = 'drop-ok';
    let previewTier = 0;
    if (dst) {
      if (dst.tier === src.tier) {
        if (src.tier >= MAX_TIER) {
          cls = 'drop-blocked';
        } else {
          cls = 'drop-merge';
          previewTier = src.tier + 1;
        }
      } else {
        cls = 'drop-swap';
      }
    }
    cell.classList.add(cls);
    if (previewTier) {
      // Живой предпросмотр результата слияния прямо в целевой клетке
      const preview = document.createElement('div');
      preview.className = 'merge-preview';
      preview.innerHTML = this.tileHTML(previewTier);
      cell.appendChild(preview);
    }
  }

  _clearHighlights() {
    for (const c of this.cells) {
      c.classList.remove(...DROP_CLASSES, 'drop-blocked');
      const preview = c.querySelector(':scope > .merge-preview');
      if (preview) preview.remove();
    }
  }

  _onPointerUp(e) {
    const d = this.drag;
    if (!d || e.pointerId !== d.pointerId) return;
    this.drag = null;
    this._release(e);

    if (d.mode === 'gen') {
      const moved = Math.hypot(e.clientX - d.startX, e.clientY - d.startY);
      if (moved < 14) {
        if (!this.modal) this.handlers.onSpawn?.();
      }
      return;
    }
    if (!d.started) {
      // Тап по предмету — выделение / продажа
      if (this.selectedCell === d.from) this._deselect();
      else this._select(d.from);
      return;
    }
    this._clearHighlights();
    if (d.ghost) d.ghost.remove();
    d.tileEl?.classList.remove('is-drag-src');
    if (d.target !== null && d.target !== d.from) {
      this.handlers.onMove?.(d.from, d.target);
    } else {
      this.renderBoard();
    }
  }

  _onPointerCancel(e) {
    const d = this.drag;
    if (!d || e.pointerId !== d.pointerId) return;
    this.drag = null;
    this._release(e);
    this._clearHighlights();
    if (d.ghost) d.ghost.remove();
    d.tileEl?.classList.remove('is-drag-src');
    this.renderBoard();
  }

  _select(index) {
    if (!this.state.board[index]) return;
    this.selectedCell = index;
    audio.play('click');
    this.renderBoard();
    this.renderSellBar();
  }

  _deselect() {
    if (this.selectedCell === null) return;
    this.selectedCell = null;
    this.renderBoard();
    this.renderSellBar();
  }

  clearSelection() {
    this.selectedCell = null;
  }

  // ─── HUD ─────────────────────────────────────────────────────────────────
  renderHud() {
    const s = this.state;
    const max = getMaxEnergy(s);
    this.el.coinsVal.textContent = formatNumber(s.coins);
    this.el.energyVal.textContent = `${s.energy}/${max}`;
    if (this.el.energyCells) {
      const cells = 10;
      const lit = s.energy <= 0 ? 0 : Math.max(1, Math.round((s.energy / max) * cells));
      let cellsHtml = '';
      for (let i = 0; i < cells; i++) cellsHtml += `<i${i < lit ? ' class="on"' : ''}></i>`;
      this.el.energyCells.innerHTML = cellsHtml;
    }
    this.el.brainLvlVal.textContent = String(s.brainLevel);
    const lvlLabel = document.getElementById('brainLvlLabel');
    if (lvlLabel) lvlLabel.textContent = t('common.level');
    this.el.pillEnergy.classList.toggle('is-empty', s.energy < 1);
    const brainMax = s.brainLevel >= BRAIN_MAX_LEVEL;
    const brainTip = brainMax
      ? t('hud.brainTipMax', { name: t('hud.brain'), level: s.brainLevel })
      : t('hud.brainTip', {
        name: t('hud.brain'), level: s.brainLevel,
        xp: formatNumber(s.brainXp), need: formatNumber(getBrainNeed(s)),
      });
    this.el.pillBrain.title = brainTip;
    this.el.pillBrain.setAttribute('aria-label', brainTip);
    const soundOn = s.settings.sound !== false;
    const soundWrap = document.getElementById('icoSound');
    if (soundWrap) soundWrap.innerHTML = uiIcon(soundOn ? 'soundOn' : 'soundOff');
    this.el.btnSound.classList.toggle('is-off', !soundOn);
    this.el.btnSound.setAttribute('aria-label', soundOn ? t('hud.soundOn') : t('hud.soundOff'));
    this.el.btnSound.title = soundOn ? t('hud.soundOn') : t('hud.soundOff');
  }

  bumpCoins() {
    const p = this.el.pillCoins;
    p.classList.remove('is-bump');
    void p.offsetWidth;
    p.classList.add('is-bump');
  }

  // ─── Панель мозга и магазин ──────────────────────────────────────────────
  renderBrain() {
    const s = this.state;
    const maxed = s.brainLevel >= BRAIN_MAX_LEVEL;
    const need = getBrainNeed(s);
    const pct = maxed ? 100 : Math.min(100, (s.brainXp / need) * 100);
    this.el.brainLvlBadge.textContent = `${t('common.level')} ${s.brainLevel}`;
    this.el.brainLvlBadge.classList.toggle('gold', maxed);
    this.el.brainXpFill.style.width = pct.toFixed(1) + '%';
    this.el.brainXpText.textContent = maxed ? t('brain.maxLevel') : t('brain.xp', { xp: formatNumber(s.brainXp), need: formatNumber(need) });
    const bonus = Math.round((getCoinMult(s) - 1) * 100);
    this.el.brainBonusText.textContent = t('brain.bonus', { bonus });
    this.el.brainNextText.textContent = maxed
      ? ''
      : t('brain.nextReward', { level: s.brainLevel + 1, coins: formatNumber(brainLevelRewardCoins(s.brainLevel + 1)) });
    const prestigeBonus = Math.round((getPrestigeBonus(s) - 1) * 100);
    if (this.el.prestigeCount) this.el.prestigeCount.textContent = `+${prestigeBonus}%`;
    if (this.el.btnPrestige) this.el.btnPrestige.classList.toggle('is-ready', prestigeGain(s) > 0);
    const daily = getDailyStatus(s, Date.now());
    if (this.el.dailyCount) this.el.dailyCount.textContent = daily.canClaim ? `+${formatNumber(daily.reward)}` : `${daily.day}/${DAILY_CYCLE_DAYS}`;
    if (this.el.btnDaily) this.el.btnDaily.classList.toggle('is-ready', daily.canClaim);
    const found = Math.max(1, Math.min(MAX_TIER, s.maxTier || 1));
    if (this.el.evoCount) this.el.evoCount.textContent = `${found}/${MAX_TIER}`;
    if (this.el.btnEvoTree) this.el.btnEvoTree.classList.toggle('is-full', found >= MAX_TIER);
    if (this.el.statsCount) this.el.statsCount.textContent = `${(s.milestones || []).length}/${MILESTONE_TIERS.length}`;
    if (this.el.achCount) this.el.achCount.textContent = `${(s.achievements || []).length}/${ACHIEVEMENTS.length}`;
  }

  _chanceChips(weights, isNext = false) {
    return Object.entries(weights)
      .sort((a, b) => Number(a[0]) - Number(b[0]))
      .map(([tier, w]) => {
        const tn = Number(tier);
        const def = ITEM_BY_TIER[tn];
        const pct = Math.round(w * 100);
        return `<span class="chance${isNext ? ' next' : ''}"><span class="mini-dot" style="--c1:${def.color};--c2:${def.color2}">${itemGlyph(tn)}</span>${t('common.level')}${tn} · ${pct}%</span>`;
      })
      .join('');
  }

  renderShop() {
    const s = this.state;
    const gen = generatorConfig(s.generatorLevel);
    const next = getNextGeneratorLevel(s);
    const max = getMaxEnergy(s);

    this.el.genLvlBadge.textContent = `${t('common.level')} ${s.generatorLevel}/${MAX_GENERATOR_LEVEL}`;
    if (this.el.genTicks) {
      this.el.genTicks.innerHTML = Array.from({ length: MAX_GENERATOR_LEVEL }, (_, i) =>
        `<i${i < s.generatorLevel ? ' class="on"' : ''}></i>`).join('');
    }
    this.el.genChances.innerHTML = this._chanceChips(gen.weights, false);
    if (next) {
      this.el.genNextChances.innerHTML = `<span class="small muted" style="width:100%">${t('shop.gen.chancesNext', { chances: '' }).trim()}</span>` + this._chanceChips(next.weights, true);
      this.el.genNextChances.hidden = false;
    } else {
      this.el.genNextChances.hidden = true;
      this.el.genNextChances.innerHTML = '';
    }
    this.el.genDesc.textContent = t('shop.gen.desc', { chances: '' }).replace(/\s*Шансы:\s*$/, '').replace(/\s*Chances:\s*$/, '');

    const btnUp = this.el.btnUpgradeGen;
    btnUp.className = 'btn btn-block ' + (next ? (s.coins >= next.upgradeCost ? 'btn-gold' : 'btn-ghost') : 'btn-ghost');
    if (next) {
      btnUp.disabled = false;
      btnUp.innerHTML = `${uiIcon('arrowUp')}<span>${t('shop.gen.upgrade', { cost: formatNumber(next.upgradeCost) })}</span><span class="muted small">(+5 ⚡)</span>`;
    } else {
      btnUp.disabled = true;
      btnUp.innerHTML = `${uiIcon('check')}<span>${t('shop.gen.max')}</span>`;
    }

    // Энергия
    this.el.energyBadge.textContent = `${s.energy}/${max}`;
    this.el.energyDesc.textContent = t('shop.energy.desc');
    const full = s.energy >= max;
    const buyBtn = this.el.btnBuyEnergy;
    buyBtn.disabled = full;
    buyBtn.innerHTML = `${uiIcon('coin')}<span>${t('shop.energy.buyShort')} · ${formatNumber(ENERGY_PACK_COST)}</span>`;
    const adBtn = this.el.btnAdEnergy;
    adBtn.disabled = full;
    adBtn.innerHTML = `${uiIcon('ad')}<span>${t('shop.energy.ad')}</span>`;

    // Точки-индикаторы на мобильном доке
    this.el.tabShopDot.hidden = !((next && s.coins >= next.upgradeCost) || getDailyStatus(s, Date.now()).canClaim);
  }

  // ─── Заказы ──────────────────────────────────────────────────────────────
  renderOrders() {
    const s = this.state;
    const mult = getCoinMult(s);
    let readyCount = 0;
    let html = '';
    for (const o of s.orders) {
      const def = ITEM_BY_TIER[o.tier];
      const have = Math.min(o.count, countTier(s, o.tier));
      const claimed = o.status === 'claimed';
      const ready = !claimed && have >= o.count;
      if (ready) readyCount++;
      const countLabel = o.count > 1 ? ` ×${o.count}` : '';
      const rewardCoins = Math.round(o.reward.coins * mult);
      let actions;
      if (claimed) {
        const remain = Math.max(0, ORDER_DOUBLE_WINDOW_MS - (Date.now() - o.claimAt));
        const pct = Math.max(0, Math.min(100, (remain / ORDER_DOUBLE_WINDOW_MS) * 100));
        actions = `
          <button class="btn btn-ad btn-sm" data-action="double" type="button">
            ${uiIcon('ad')}
            <span class="btn-label-long">${t('orders.double')}</span>
            <span class="btn-label-short">×2 ${t('orders.doubleShort')}</span>
          </button>
          <div class="order-timer"><i data-timer style="width:${pct.toFixed(1)}%"></i></div>`;
      } else {
        actions = `
          <div class="order-actions">
            <button class="btn ${ready ? 'btn-primary pulse-ok' : 'btn-ghost'} btn-sm" data-action="claim" type="button" ${ready ? '' : 'disabled'}>
              ${uiIcon(ready ? 'check' : 'clock')}
              <span class="btn-label-long">${t('orders.claim')}</span>
              <span class="btn-label-short">${t('orders.done')}</span>
            </button>
            <button class="icon-mini" data-action="refresh" type="button" aria-label="${t('orders.newOrder')}" title="${t('orders.newOrder')}"><span>${uiIcon('refresh')}</span></button>
          </div>`;
      }
      html += `
        <article class="order-card${ready ? ' is-ready' : ''}${claimed ? ' is-claimed' : ''}" data-order="${o.id}">
          <span class="order-kicker">${t('orders.kicker')}</span>
          <div class="order-top">
            <div class="mini-tile" style="--c1:${def.color};--c2:${def.color2}">${itemGlyph(o.tier)}<span class="mini-tier">${o.tier}</span></div>
            <div class="order-info">
              <div class="order-name">${itemName(o.tier)}${countLabel}</div>
              <div class="order-prog${have >= o.count && !claimed ? ' is-ok' : ''}">${claimed ? t('orders.claimed') : `${have}/${o.count}`}</div>
              ${ready || claimed ? `<span class="order-stamp">${t('orders.stampDone')}</span>` : ''}
            </div>
          </div>
          <div class="order-reward">
            <span class="order-coin">${uiIcon('coin')}</span>
            ${claimed
              ? `<span>+${formatNumber(o.granted?.coins ?? rewardCoins)}</span>`
              : `<span>+${formatNumber(rewardCoins)} <span class="coin-word">${t('common.coinsWord')}</span></span><span class="xp">· +${o.reward.xp} XP</span>`}
          </div>
          ${actions}
        </article>`;
    }
    this.el.ordersList.innerHTML = html;
    const badge = this.el.ordersReadyBadge;
    badge.hidden = readyCount === 0;
    badge.textContent = t('orders.readyBadge', { n: readyCount });
    this.el.tabOrdersDot.hidden = readyCount === 0;
    if (readyCount > 0) this.el.tabOrders.classList.add('has-ready');
    else this.el.tabOrders.classList.remove('has-ready');
  }

  orderCardEl(orderId) {
    return this.el.ordersList.querySelector(`.order-card[data-order="${orderId}"]`);
  }

  // ─── Панель продажи ──────────────────────────────────────────────────────
  renderSellBar() {
    const s = this.state;
    const bar = this.el.sellBar;
    if (this.selectedCell === null || !s.board[this.selectedCell]) {
      bar.hidden = true;
      bar.innerHTML = '';
      return;
    }
    const tier = s.board[this.selectedCell].tier;
    const def = ITEM_BY_TIER[tier];
    const price = Math.round(def.sell * getCoinMult(s));
    bar.hidden = false;
    bar.innerHTML = `
      <div class="sell-ico"><div class="tile" style="--c1:${def.color};--c2:${def.color2}">${itemGlyph(tier)}</div></div>
      <div class="sell-info">
        <div class="sell-name">${itemName(tier)} <span class="muted small">${t('common.level')} ${tier}</span></div>
        <div class="sell-sub">${itemDesc(tier)}</div>
      </div>
      <button class="btn btn-gold btn-sm" data-sell type="button">${uiIcon('coin')}<span>${t('item.sellShort')} +${formatNumber(price)}</span></button>
      <button class="sell-close" data-sell-close type="button" aria-label="${t('common.close')}"><span>${uiIcon('close')}</span></button>`;
  }

  // ─── Подсказки ───────────────────────────────────────────────────────────
  /**
   * Подсвечивает целевые клетки обучения: генератор (шаг 0) или пару одинаковых
   * предметов (шаг 1). Возвращает индексы подсвеченных клеток.
   */
  _applyTutorialTargets(step) {
    for (const c of this._tutorialCells) c.classList.remove('tutorial-target');
    this._tutorialCells = [];
    const indices = [];
    if (step === 0) {
      indices.push(GEN_CELL);
    } else if (step === 1) {
      const firstByTier = new Map();
      for (let i = 0; i < BOARD_SIZE && indices.length < 2; i++) {
        const it = this.state.board[i];
        if (!it || it.tier >= MAX_TIER) continue;
        if (firstByTier.has(it.tier)) {
          indices.push(firstByTier.get(it.tier), i);
        } else {
          firstByTier.set(it.tier, i);
        }
      }
    }
    for (const i of indices) {
      const cell = this.cells[i];
      if (!cell) continue;
      cell.classList.add('tutorial-target');
      this._tutorialCells.push(cell);
    }
    return indices;
  }

  renderHint() {
    const s = this.state;
    const bubble = this.el.hintBubble;
    if (!s || !bubble) return;
    if (s.tutorial !== this._lastTutorial) {
      this._lastTutorial = s.tutorial;
      this._hintDismissed = false;
      clearTimeout(this._hintTimer);
      if (s.tutorial === 2) {
        // Подсказка про заказы показывается 10 секунд, чтобы не мешать игре
        this._hintTimer = setTimeout(() => { this._hintDismissed = true; this.renderHint(); }, 10000);
      }
    }
    let text = '';
    let cellIndex = GEN_CELL;
    if (s.tutorial === 0) text = t('hints.spawn');
    else if (s.tutorial === 1) text = t('hints.merge');
    else if (s.tutorial === 2 && !this._hintDismissed) { text = t('hints.order'); cellIndex = 2; }
    const tutCells = this._applyTutorialTargets(text ? s.tutorial : -1);
    if (s.tutorial === 1 && tutCells.length) cellIndex = tutCells[0];
    if (!text || this.modal) {
      bubble.hidden = true;
      return;
    }
    bubble.textContent = text;
    bubble.hidden = false;
    const frame = this.el.boardFrame.getBoundingClientRect();
    const cell = this.cells[cellIndex];
    if (!cell) { bubble.hidden = true; return; }
    const cr = cell.getBoundingClientRect();
    const half = Math.min(130, Math.max(90, frame.width * 0.32));
    let left = cr.left + cr.width / 2 - frame.left;
    left = Math.max(half, Math.min(frame.width - half, left));
    const top = Math.max(46, cr.top - frame.top - 8);
    bubble.style.left = left + 'px';
    bubble.style.top = top + 'px';
  }

  // ─── Общий рендер ────────────────────────────────────────────────────────
  renderAll(opts = {}) {
    this.renderHud();
    this.renderBoard(opts);
    this.renderBrain();
    this.renderShop();
    this.renderOrders();
    this.renderSellBar();
    this.renderHint();
  }

  // ─── Тик (вызывается из main) ────────────────────────────────────────────
  tick(now) {
    const s = this.state;
    if (!s) return;
    // Таймер до следующей энергии
    const max = getMaxEnergy(s);
    if (s.energy < max) {
      const ms = energyNextInMs(s, now);
      this.el.energyTimer.textContent = ms > 0 ? formatTime(ms) : '';
    } else if (this.el.energyTimer.textContent !== '') {
      this.el.energyTimer.textContent = '';
    }
    // Таймеры удвоения сданных заказов
    for (const o of s.orders) {
      if (o.status !== 'claimed') continue;
      const card = this.el.ordersList.querySelector(`.order-card[data-order="${o.id}"]`);
      if (!card) continue;
      const remain = Math.max(0, ORDER_DOUBLE_WINDOW_MS - (now - o.claimAt));
      const bar = card.querySelector('[data-timer]');
      if (bar) bar.style.width = ((remain / ORDER_DOUBLE_WINDOW_MS) * 100).toFixed(1) + '%';
    }
    // Таймер в модалке «Энергия закончилась»
    if (this.modal && this.modal.kind === 'noenergy') {
      const label = this.el.modalRoot.querySelector('[data-noenergy-next]');
      if (label) {
        const ms = energyNextInMs(s, now);
        label.textContent = t('modal.noEnergy.next', { time: formatTime(ms) });
      }
    }
    // Ежедневная награда: индикатор в панели, таймер и смена суток в открытой модалке
    const daily = getDailyStatus(s, now);
    if (daily.canClaim !== this._dailyCanClaim) {
      this._dailyCanClaim = daily.canClaim;
      this.renderBrain();
      this.renderShop();
    }
    if (this.modal && this.modal.kind === 'daily') {
      const grid = this.el.modalRoot.querySelector('.daily-grid');
      if (grid && (grid.dataset.claimable === '1') !== daily.canClaim) {
        this.showDaily();
      } else {
        const note = this.el.modalRoot.querySelector('[data-daily-note]');
        if (note && !daily.canClaim) {
          note.textContent = t('daily.nextIn', { time: formatPlayTime(daily.nextInMs / 1000) });
        }
      }
    }
  }

  // ─── Эффекты ─────────────────────────────────────────────────────────────
  cellCenter(index) {
    return fx.constructor.centerOf(this.cells[index]);
  }

  fxSpawn(cellIndex, tier) {
    const c = this.cellCenter(cellIndex);
    fx.burst(c.x, c.y, { colors: ['#faf5e6', '#e8b23a', '#2f5d8a', '#b3402a', '#2b2620'], count: 7, speed: 120, size: 4, life: 0.4 });
  }

  fxMerge(cellIndex, tier, res) {
    const c = this.cellCenter(cellIndex);
    fx.ring(c.x, c.y, tier >= 9 ? '#b3402a' : '#2b2620', Math.max(26, this.cellSize * 0.6));
    fx.burst(c.x, c.y, {
      colors: ['#faf5e6', '#e8b23a', '#b3402a', '#2f5d8a', '#2b2620'],
      count: tier >= 9 ? 28 : 14, speed: 170 + tier * 9, size: 4.6,
    });
    const y = c.y - this.cellSize * 0.4;
    if (res.mergeCoins > 0) fx.floatText(c.x, y, `+${formatNumber(res.mergeCoins)}`, { color: '#2b2620', size: 20 });
    if (res.xp > 0 && !(res.levels && res.levels.length)) {
      fx.floatText(c.x, y - 21, `+${res.xp} XP`, { color: '#2f5d8a', size: 15 });
    }
    if (tier >= MAX_TIER) fx.confetti(90);
  }

  fxCoinsAtCenter(amount, xp = 0) {
    const c = fx.constructor.centerOf(this.el.boardFrame);
    this.fxCoinsAt(c.x, c.y, amount, xp);
  }

  fxCoinsAt(x, y, amount, xp = 0) {
    fx.burst(x, y, { colors: ['#faf5e6', '#e8b23a', '#2f5d8a', '#b3402a', '#2b2620'], count: 10, speed: 150, size: 4.5 });
    fx.floatText(x, y, `+${formatNumber(amount)}`, { color: '#2b2620', size: 22 });
    if (xp > 0) fx.floatText(x, y - 22, `+${xp} XP`, { color: '#2f5d8a', size: 15 });
  }

  fxOrder(orderId, amount, xp = 0) {
    let el = this.orderCardEl(orderId);
    if (!el || el.offsetParent === null) el = this.el.ordersList;
    if (!el || el.offsetParent === null) el = this.el.boardFrame;
    const c = fx.constructor.centerOf(el);
    this.fxCoinsAt(c.x, c.y, amount, xp);
  }

  fxSell(cellIndex, amount) {
    const c = this.cellCenter(cellIndex);
    fx.burst(c.x, c.y, { colors: ['#faf5e6', '#e8b23a', '#2f5d8a', '#b3402a', '#2b2620'], count: 9, speed: 140, size: 4.5 });
    fx.floatText(c.x, c.y - this.cellSize * 0.3, `+${formatNumber(amount)}`, { color: '#2b2620', size: 20 });
  }

  /** Веха открытия тира: красный штамп-кольцо и сумма награды над клеткой. */
  fxMilestone(cellIndex, amount) {
    const c = this.cellCenter(cellIndex);
    fx.ring(c.x, c.y, '#b3402a', 30);
    fx.floatText(c.x, c.y - this.cellSize * 0.72, `+${formatNumber(amount)}`, { color: '#2b2620', size: 18 });
  }

  fxLevelUp() {
    fx.confetti(80);
  }

  bumpGenerator() {
    const gen = this.cells[GEN_CELL].firstElementChild;
    if (!gen) return;
    gen.classList.remove('bump');
    void gen.offsetWidth;
    gen.classList.add('bump');
    setTimeout(() => gen.classList.remove('bump'), 380);
  }

  shakeBoard() {
    const frame = this.el.boardFrame;
    frame.classList.remove('shake');
    void frame.offsetWidth;
    frame.classList.add('shake');
    setTimeout(() => frame.classList.remove('shake'), 340);
  }

  // ─── Тосты ───────────────────────────────────────────────────────────────
  toast(text, type = 'info', duration = 2400) {
    const wrap = this.el.toasts;
    while (wrap.children.length >= 3) wrap.firstElementChild.remove();
    const node = document.createElement('div');
    node.className = `toast toast-${type}`;
    node.textContent = text;
    wrap.appendChild(node);
    setTimeout(() => {
      node.classList.add('is-out');
      setTimeout(() => node.remove(), 300);
    }, duration);
  }

  // ─── Модальные окна ──────────────────────────────────────────────────────
  get isModalOpen() {
    return !!this.modal;
  }

  /**
   * @param {{ html: string, className?: string, actions?: Array<{label: string, variant?: string, icon?: string, action?: string, onClick?: Function}>, dismissible?: boolean, onOpen?: Function, onClose?: Function, kind?: string }} opts
   */
  openModal(opts) {
    // Если уже открыта другая модалка — закрываем без вызова цепочки (не должно случаться в штатной логике)
    if (this.modal) this._hideModal(true);
    const dismissible = opts.dismissible !== false;
    const actions = opts.actions || [];
    const actionsHtml = actions.length
      ? `<div class="modal-actions">${actions.map((a, i) =>
          `<button class="btn ${a.variant || 'btn-primary'}" type="button" data-modal-action="${i}">${a.icon ? uiIcon(a.icon) : ''}<span>${a.label}</span></button>`).join('')}</div>`
      : '';
    const root = this.el.modalRoot;
    root.innerHTML = `<div class="modal ${opts.className || ''}" role="dialog" aria-modal="true">
      ${dismissible ? `<button class="modal-x" type="button" aria-label="${t('common.close')}"><span>${uiIcon('close')}</span></button>` : ''}
      ${opts.html}
      ${actionsHtml}
    </div>`;
    root.hidden = false;
    this.modal = { options: opts, actions, dismissible, kind: opts.kind || '' };
    this.el.hintBubble.hidden = true;
    this.handlers.onModalOpen?.(opts.kind || 'modal');
    opts.onOpen?.();
  }

  _onModalAction(btn) {
    if (!this.modal) return;
    const idx = Number(btn.dataset.modalAction);
    const action = this.modal.actions[idx];
    if (!action) return;
    audio.play('click');
    const res = action.onClick ? action.onClick() : undefined;
    if (res === false) return;
    this.closeModal();
  }

  _hideModal(silent) {
    const m = this.modal;
    if (!m) return;
    this.modal = null;
    this.el.modalRoot.hidden = true;
    this.el.modalRoot.innerHTML = '';
    if (!silent) {
      this.handlers.onModalClose?.(m.kind || 'modal');
      try { m.options.onClose?.(); } catch (e) { console.error(e); }
      this.renderHint();
    }
  }

  closeModal() {
    this._hideModal(false);
  }

  // Конкретные модалки ──────────────────────────────────────────────────────

  showLevelUp(level, rewardCoins, onClose) {
    const bonus = Math.round((brainCoinMult(level) - 1) * 100);
    const html = `
      <div class="levelup">
        <div class="modal-kicker">${t('modal.levelup.kicker')}</div>
        <div class="levelup-brain">${brainGlyph()}</div>
        <h2 class="levelup-title">${level >= BRAIN_MAX_LEVEL ? t('modal.levelup.max') : t('modal.levelup.title')}</h2>
        <div class="levelup-level">${uiIcon('star')} ${t('modal.levelup.level', { level })}</div>
        <div class="levelup-row">${uiIcon('check')} ${t('modal.levelup.bonus', { bonus })}</div>
        <div class="levelup-reward"><span>${uiIcon('coin')} ${t('modal.levelup.reward', { coins: formatNumber(rewardCoins) })}</span></div>
      </div>`;
    this.openModal({
      html,
      className: 'levelup-modal',
      kind: 'levelup',
      dismissible: false,
      actions: [{ label: t('modal.levelup.continue'), variant: 'btn-primary', icon: 'check', onClick: () => {} }],
      onOpen: () => { this.fxLevelUp(); },
      onClose: () => onClose?.(),
    });
  }

  showNoEnergy({ nextInMs, onAd, onBuy }) {
    const html = `
      <div class="modal-ico">${uiIcon('bolt')}</div>
      <h2 class="modal-title">${t('modal.noEnergy.title')}</h2>
      <p class="modal-text">${t('modal.noEnergy.text')}</p>
      <p class="modal-note" data-noenergy-next>${t('modal.noEnergy.next', { time: formatTime(nextInMs) })}</p>`;
    this.openModal({
      kind: 'noenergy',
      html,
      actions: [
        { label: t('modal.noEnergy.ad'), variant: 'btn-ad', icon: 'ad', onClick: () => { setTimeout(() => onAd?.(), 40); } },
        { label: t('modal.noEnergy.buy', { price: formatNumber(ENERGY_PACK_COST) }), variant: 'btn-gold', icon: 'coin', onClick: () => onBuy?.() },
        { label: t('modal.noEnergy.wait'), variant: 'btn-ghost', onClick: () => {} },
      ],
    });
  }

  showBoardFull() {
    this.openModal({
      kind: 'full',
      html: `<div class="modal-ico">${generatorGlyph()}</div>
        <h2 class="modal-title">${t('modal.full.title')}</h2>
        <p class="modal-text">${t('modal.full.text')}</p>`,
      actions: [{ label: t('modal.full.ok'), variant: 'btn-primary', onClick: () => {} }],
    });
  }

  showHelp({ version = '1.0.0', onReset } = {}) {
    const steps = [1, 2, 3, 4].map((n) =>
      `<div class="help-step"><div class="help-num">${n}</div><div><h3>${t(`modal.help.s${n}.title`)}</h3><p>${t(`modal.help.s${n}.text`)}</p></div></div>`).join('');
    const html = `
      <div class="modal-kicker">${t('modal.help.kicker')}</div>
      <h2 class="modal-title">${t('modal.help.title')}</h2>
      ${steps}
      <p class="help-tip">${t('modal.help.tip')}</p>
      <div class="help-footer">
        <button class="btn btn-danger btn-sm" type="button" id="btnResetProgress">${t('modal.help.reset')}</button>
      </div>
      <div class="help-version">НейроЭволюция v${version}</div>`;
    this.openModal({
      kind: 'help',
      html,
      className: 'help-modal',
      onOpen: () => {
        const btn = document.getElementById('btnResetProgress');
        if (btn) btn.addEventListener('click', () => {
          audio.play('click');
          this.showResetConfirm(() => { onReset?.(); });
        });
      },
    });
  }

  showResetConfirm(onConfirm) {
    this.openModal({
      kind: 'reset',
      html: `<div class="modal-ico red">${uiIcon('info')}</div>
        <h2 class="modal-title">${t('reset.confirm')}</h2>
        <p class="modal-text">${t('modal.help.resetConfirm')}</p>`,
      actions: [
        { label: t('modal.help.resetYes'), variant: 'btn-danger', onClick: () => { setTimeout(() => onConfirm?.(), 30); } },
        { label: t('common.cancel'), variant: 'btn-ghost', onClick: () => {} },
      ],
    });
  }

  showSingularity({ count = 1 } = {}) {
    const def = ITEM_BY_TIER[MAX_TIER];
    // Запускаем до openModal: открытие модалки ставит паузу звуку и FX.
    audio.play('singularity');
    fx.confetti(140);
    const html = `
      <div class="singularity">
        <div class="modal-kicker">${t('modal.singularity.kicker')}</div>
        <div class="singularity-orb-wrap">
          <span class="singularity-ring"></span>
          <div class="singularity-orb">${itemGlyph(MAX_TIER)}</div>
        </div>
        <h2 class="singularity-title">${t('modal.singularity.title')}</h2>
        <p class="singularity-text">${t('modal.singularity.text')}</p>
        <div class="singularity-stat">${uiIcon('sparkle')}<span>${t('modal.singularity.stat', { n: count })}</span></div>
      </div>`;
    this.openModal({
      html,
      className: 'singularity-modal',
      kind: 'singularity',
      dismissible: false,
      actions: [{ label: t('modal.singularity.continue'), variant: 'btn-gold', icon: 'check', onClick: () => {} }],
    });
  }

  /** Древо эволюции: все 12 технологий, открытые — в цвете, закрытые — под замком. */
  openCollection() {
    const found = Math.max(1, Math.min(MAX_TIER, this.state.maxTier || 1));
    const initial = found;
    const cards = [];
    for (let tier = 1; tier <= MAX_TIER; tier++) {
      const def = ITEM_BY_TIER[tier];
      const unlocked = tier <= found;
      const cls = 'evo-card' + (unlocked ? '' : ' is-locked') + (tier === initial ? ' is-selected' : '');
      cards.push(`
        <button class="${cls}" type="button" data-evo-tier="${tier}"${unlocked ? '' : ' disabled aria-disabled="true"'}>
          <span class="evo-tile" style="--c1:${def.color};--c2:${def.color2}">
            ${unlocked ? itemGlyph(tier) : uiIcon('lock')}
            <span class="mini-tier">${tier}</span>
          </span>
          <span class="evo-name">${unlocked ? itemName(tier) : t('collection.lockedName')}</span>
        </button>`);
    }
    const def = ITEM_BY_TIER[initial];
    const html = `
      <div class="modal-kicker">${t('collection.kicker')}</div>
      <h2 class="modal-title">${t('collection.title')}</h2>
      <p class="evo-sub">${t('collection.subtitle', { n: found, total: MAX_TIER })}</p>
      <div class="evo-progress"><i style="width:${((found / MAX_TIER) * 100).toFixed(1)}%"></i></div>
      <div class="evo-grid">${cards.join('')}</div>
      <div class="evo-detail" id="evoDetail" aria-live="polite">
        <div class="evo-detail-tile" style="--c1:${def.color};--c2:${def.color2}">${itemGlyph(initial)}</div>
        <div class="evo-detail-info">
          <div class="evo-detail-name">${itemName(initial)} <span class="muted small">${t('common.level')} ${initial}</span></div>
          <div class="evo-detail-desc">${itemDesc(initial)}</div>
        </div>
      </div>
      <p class="modal-note">${found >= MAX_TIER ? t('collection.maxed') : t('collection.hint')}</p>`;
    this.openModal({
      kind: 'collection',
      html,
      className: 'collection-modal',
      onOpen: () => {
        const grid = this.el.modalRoot.querySelector('.evo-grid');
        if (!grid) return;
        grid.addEventListener('click', (e) => {
          const card = e.target.closest('.evo-card');
          if (!card || card.classList.contains('is-locked')) return;
          const tier = Number(card.dataset.evoTier);
          const item = ITEM_BY_TIER[tier];
          if (!item) return;
          audio.play('click');
          grid.querySelectorAll('.evo-card').forEach((c) => c.classList.toggle('is-selected', c === card));
          const detail = document.getElementById('evoDetail');
          if (!detail) return;
          detail.innerHTML = `
            <div class="evo-detail-tile" style="--c1:${item.color};--c2:${item.color2}">${itemGlyph(tier)}</div>
            <div class="evo-detail-info">
              <div class="evo-detail-name">${itemName(tier)} <span class="muted small">${t('common.level')} ${tier}</span></div>
              <div class="evo-detail-desc">${itemDesc(tier)}</div>
            </div>`;
        });
      },
    });
  }

  /** Панель статистики и вех открытия тиров. */
  showStats() {
    const s = this.state;
    const st = s.stats;
    const claimed = new Set(s.milestones || []);
    const rows = [
      [t('stats.merges'), formatNumber(st.merges)],
      [t('stats.playtime'), formatPlayTime(st.playSec)],
      [t('stats.coinsEarned'), formatNumber(st.coinsEarned || 0)],
      [t('stats.orders'), formatNumber(st.ordersDone)],
      [t('stats.spawns'), formatNumber(st.spawns)],
      [t('stats.sells'), formatNumber(st.sells)],
      [t('stats.ads'), formatNumber(st.adsWatched)],
      [t('stats.singularities'), formatNumber(st.singularity)],
    ];
    const cards = rows.map(([label, value]) =>
      `<div class="stat-card"><span class="stat-label">${label}</span><span class="stat-value">${value}</span></div>`).join('');
    const topTier = Math.max(1, Math.min(MAX_TIER, s.maxTier || 1));
    const topDef = ITEM_BY_TIER[topTier];
    const maxCard = `<div class="stat-card stat-card-wide">
        <span class="stat-label">${t('stats.maxTier')}</span>
        <span class="stat-value stat-value-item"><span class="ms-tile" style="--c1:${topDef.color};--c2:${topDef.color2}">${itemGlyph(topTier)}<span class="mini-tier">${topTier}</span></span>${itemName(topTier)}</span>
      </div>`;
    const chips = MILESTONE_TIERS.map((tier) => {
      const it = ITEM_BY_TIER[tier];
      const done = claimed.has(tier);
      const reward = milestoneReward(tier);
      const label = `${itemName(tier)}: +${formatNumber(reward)}${done ? '' : ' (' + t('stats.milestoneLocked') + ')'}`;
      return `<div class="ms-chip${done ? ' is-done' : ' is-locked'}" title="${escapeHtml(label)}" aria-label="${escapeHtml(label)}">
        <span class="ms-tile" style="--c1:${it.color};--c2:${it.color2}">
          ${done ? itemGlyph(tier) : uiIcon('lock')}
          <span class="mini-tier">${tier}</span>
        </span>
        <span class="ms-reward">${uiIcon('coin')}${formatNumber(reward)}</span>
        ${done ? `<span class="ms-check">${uiIcon('check')}</span>` : ''}
      </div>`;
    }).join('');
    const html = `
      <div class="modal-kicker">${t('stats.kicker')}</div>
      <h2 class="modal-title">${t('stats.title')}</h2>
      <p class="stats-sub">${t('stats.subtitle')}</p>
      <div class="stats-grid">${cards}${maxCard}</div>
      <div class="ms-section">
        <div class="ms-head">
          <h3 class="ms-title">${t('stats.milestones')}</h3>
          <span class="lvl-badge gold">${claimed.size}/${MILESTONE_TIERS.length}</span>
        </div>
        <div class="ms-grid">${chips}</div>
        <p class="modal-note">${t('stats.msHint')}</p>
      </div>`;
    this.openModal({ kind: 'stats', html, className: 'stats-modal' });
  }

  /** Панель достижений с прогрессом и наградами. */
  showAchievements() {
    const s = this.state;
    const unlocked = new Set(s.achievements || []);
    const doneCount = ACHIEVEMENTS.reduce((n, a) => n + (unlocked.has(a.id) ? 1 : 0), 0);
    const rows = ACHIEVEMENTS.map((a) => {
      const done = unlocked.has(a.id);
      const cur = achievementProgress(s, a);
      const pct = Math.min(100, (cur / a.target) * 100);
      const fmt = (v) => (a.metric === 'playSec' ? formatPlayTime(v) : formatNumber(Math.floor(v)));
      const progress = done
        ? `<span class="ach-done-tag">${uiIcon('check')}${t('ach.doneStamp')}</span>`
        : `${fmt(cur)} / ${fmt(a.target)}`;
      return `<div class="ach-item${done ? ' is-done' : ' is-locked'}">
        ${achIcon(a)}
        <div class="ach-main">
          <div class="ach-name">${t(`ach.${a.id}.title`)}</div>
          <div class="ach-desc">${t(`ach.${a.id}.desc`)}</div>
          <div class="ach-prog"><i style="width:${pct.toFixed(1)}%"></i></div>
        </div>
        <div class="ach-meta">
          <span class="ach-reward">${uiIcon('coin')}${formatNumber(a.reward)}</span>
          <span class="ach-progtext">${progress}</span>
        </div>
      </div>`;
    }).join('');
    const html = `
      <div class="modal-kicker">${t('ach.kicker')}</div>
      <h2 class="modal-title">${t('ach.title')}</h2>
      <p class="stats-sub">${t('ach.subtitle', { n: doneCount, total: ACHIEVEMENTS.length })}</p>
      <div class="evo-progress"><i style="width:${((doneCount / ACHIEVEMENTS.length) * 100).toFixed(1)}%"></i></div>
      <div class="ach-list">${rows}</div>`;
    this.openModal({ kind: 'achievements', html, className: 'ach-modal' });
  }

  /** Ежедневная награда: 7 клеток цикла, серия и кнопка получения. */
  showDaily() {
    const s = this.state;
    const status = getDailyStatus(s, Date.now());
    const cells = DAILY_REWARDS.map((reward, i) => {
      const d = i + 1;
      const done = d <= status.daysDone;
      const today = d === status.day && !done;
      const cls = 'daily-cell' + (done ? ' is-done' : today ? ' is-today' : ' is-locked');
      const dayLabel = t('daily.day', { n: d });
      return `<div class="${cls}" title="${escapeHtml(dayLabel)}" aria-label="${escapeHtml(dayLabel)}">
        <span class="daily-day">${t('daily.dayShort', { n: d })}</span>
        <span class="daily-ico">${uiIcon(done ? 'check' : 'coin')}</span>
        <span class="daily-reward">${formatNumber(reward)}</span>
      </div>`;
    }).join('');
    const html = `
      <div class="daily-head">
        <div class="daily-gift">${uiIcon('gift')}</div>
        <div class="modal-kicker">${t('daily.kicker')}</div>
        <h2 class="modal-title">${t('daily.title')}</h2>
        <p class="stats-sub">${status.canClaim ? t('daily.subtitleReady') : t('daily.subtitleDone')}</p>
        ${status.streak > 0 ? `<div class="daily-streak">${uiIcon('flame')}<span>${t('daily.streak', { n: status.streak })}</span></div>` : ''}
      </div>
      <div class="daily-grid" data-claimable="${status.canClaim ? '1' : '0'}">${cells}</div>
      <p class="modal-note" data-daily-note>${status.canClaim ? t('daily.hint') : t('daily.nextIn', { time: formatPlayTime(status.nextInMs / 1000) })}</p>`;
    const actions = status.canClaim
      ? [{
        label: t('daily.claim', { coins: formatNumber(status.reward) }), variant: 'btn-gold', icon: 'gift',
        onClick: () => { this.handlers.onClaimDaily?.(); return false; },
      }]
      : [{ label: t('daily.ok'), variant: 'btn-primary', icon: 'check', onClick: () => {} }];
    this.openModal({ kind: 'daily', html, className: 'daily-modal', actions });
  }

  /** Престиж: текущие очки/бонус, награда за перезапуск и правила сброса. */
  showPrestige() {
    const s = this.state;
    const points = Math.max(0, Math.floor(s.prestige?.points || 0));
    const runs = Math.max(0, Math.floor(s.prestige?.runs || 0));
    const bonus = Math.round((getPrestigeBonus(s) - 1) * 100);
    const gain = prestigeGain(s);
    const perPoint = Math.round(PRESTIGE_COIN_BONUS_PER_POINT * 100);
    const gainText = gain > 0
      ? t('prestige.gainReady', { gain, level: s.brainLevel })
      : t('prestige.gainLocked', { min: PRESTIGE_MIN_BRAIN_LEVEL, level: s.brainLevel });
    const html = `
      <div class="modal-kicker">${t('prestige.kicker')}</div>
      <h2 class="modal-title">${t('prestige.title')}</h2>
      <p class="stats-sub">${t('prestige.subtitle')}</p>
      <div class="prestige-head">
        <div class="prestige-orb">${uiIcon('prestige')}</div>
        <div class="prestige-stats">
          <div class="prestige-stat"><span>${t('prestige.points')}</span><b>${formatNumber(points)}</b></div>
          <div class="prestige-stat"><span>${t('prestige.bonus')}</span><b>+${bonus}%</b></div>
          <div class="prestige-stat"><span>${t('prestige.runs')}</span><b>${formatNumber(runs)}</b></div>
        </div>
      </div>
      <div class="prestige-gain${gain > 0 ? ' is-ready' : ''}">${gain > 0 ? `<span class="prestige-stamp">${t('prestige.stamp')}</span> ` : ''}${gainText}</div>
      <ul class="prestige-rules">
        <li>${t('prestige.ruleBonus', { percent: perPoint, bonus })}</li>
        <li>${t('prestige.ruleReset')}</li>
        <li>${t('prestige.ruleKeep')}</li>
      </ul>`;
    const actions = gain > 0
      ? [
        {
          label: t('prestige.restart', { gain }), variant: 'btn-gold', icon: 'prestige',
          onClick: () => { this.showPrestigeConfirm(); return false; },
        },
        { label: t('common.cancel'), variant: 'btn-ghost', onClick: () => {} },
      ]
      : [{ label: t('prestige.ok'), variant: 'btn-primary', icon: 'check', onClick: () => {} }];
    this.openModal({ kind: 'prestige', html, className: 'prestige-modal', actions });
  }

  /** Подтверждение престижа: показывает итоговые очки и бонус до сброса. */
  showPrestigeConfirm() {
    const s = this.state;
    const gain = prestigeGain(s);
    if (gain <= 0) { this.showPrestige(); return; }
    const points = Math.max(0, Math.floor(s.prestige?.points || 0));
    const total = points + gain;
    const bonus = Math.round(total * PRESTIGE_COIN_BONUS_PER_POINT * 100);
    const html = `
      <div class="modal-kicker">${t('prestige.kicker')}</div>
      <div class="modal-ico red">${uiIcon('prestige')}</div>
      <h2 class="modal-title">${t('prestige.confirmTitle')}</h2>
      <p class="modal-text">${t('prestige.confirmText', { gain, total, bonus })}</p>`;
    this.openModal({
      kind: 'prestige-confirm',
      html,
      className: 'prestige-modal',
      actions: [
        {
          label: t('prestige.confirmYes'), variant: 'btn-gold', icon: 'check',
          onClick: () => { setTimeout(() => this.handlers.onPrestigeReset?.(), 30); },
        },
        { label: t('common.cancel'), variant: 'btn-ghost', onClick: () => {} },
      ],
    });
  }

  openLeaderboard() {
    this._lbOpen = true;
    this.openModal({
      kind: 'leaderboard',
      html: `<div class="modal-kicker">${t('modal.leaderboard.kicker')}</div>
        <h2 class="modal-title">${t('modal.leaderboard.title')}</h2>
        <div id="lbBody" class="lb-state"><div class="spinner"></div>${t('modal.leaderboard.loading')}</div>`,
      onClose: () => { this._lbOpen = false; },
    });
  }

  renderLeaderboard(res, brainLevel) {
    const body = document.getElementById('lbBody');
    if (!body || !this._lbOpen) return;
    if (!res || !res.ok) {
      const key = res && res.reason === 'notAuth' ? 'notAuth' : 'unavailable';
      body.className = 'lb-state';
      body.innerHTML = t(`modal.leaderboard.${key}`, { level: brainLevel });
      return;
    }
    if (!res.entries.length) {
      body.className = 'lb-state';
      body.innerHTML = t('modal.leaderboard.empty');
      return;
    }
    const rows = res.entries.map((e) => {
      const name = e.name || t('modal.leaderboard.hidden');
      const avatar = e.avatar
        ? `<img src="${String(e.avatar).replace(/"/g, '&quot;')}" alt="" loading="lazy" referrerpolicy="no-referrer">`
        : name.slice(0, 1).toUpperCase();
      return `<div class="lb-row${e.isMe ? ' is-me' : ''}">
        <span class="lb-rank">${e.rank}</span>
        <span class="lb-avatar">${avatar}</span>
        <span class="lb-name">${escapeHtml(name)}${e.isMe ? ` · ${t('modal.leaderboard.you')}` : ''}</span>
        <span class="lb-score">${formatNumber(e.score)}</span>
      </div>`;
    }).join('');
    let note = '';
    if (!res.authorized) note = `<p class="modal-note">${t('modal.leaderboard.authNote')}</p>`;
    else if (res.userRank && !res.entries.some((e) => e.isMe)) note = `<p class="modal-note">${t('modal.leaderboard.yourRank', { rank: res.userRank })}</p>`;
    body.className = '';
    body.innerHTML = `<div class="lb-table">
      <div class="lb-head"><span>${t('modal.leaderboard.rank')}</span><span></span><span>${t('modal.leaderboard.player')}</span><span>${t('modal.leaderboard.score')}</span></div>
      ${rows}
    </div>${note}`;
  }
}

/** Иконка достижения: предмет в цветной плитке или UI-иконка в розетке-печати. */
function achIcon(ach) {
  const [kind, value] = String(ach.icon || '').split(':');
  if (kind === 'tier') {
    const tier = Number(value);
    const def = ITEM_BY_TIER[tier];
    if (def) {
      return `<span class="ach-ico ach-ico-item" style="--c1:${def.color};--c2:${def.color2}">${itemGlyph(tier)}</span>`;
    }
  }
  return `<span class="ach-ico ach-ico-ui">${uiIcon(value || 'award')}</span>`;
}

function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
