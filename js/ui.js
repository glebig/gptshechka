/**
 * UI-слой «НейроЭволюции» (Candy Tech Arcade): рендер HUD, поля, магазина,
 * заказов, модалок, тостов, подсказок, маскота «Битик» и эффектов.
 * Не содержит бизнес-логики: вызывает колбэки handlers, переданные из main.js.
 */
import {
  BOARD_COLS, BOARD_ROWS, BOARD_SIZE, GEN_CELL, MAX_TIER, ITEM_BY_TIER, MAX_GENERATOR_LEVEL,
  ENERGY_PACK_COST, BRAIN_MAX_LEVEL, ORDER_DOUBLE_WINDOW_MS, generatorConfig,
  brainCoinMult, brainLevelRewardCoins, MILESTONE_TIERS, milestoneReward, ACHIEVEMENTS,
  DAILY_REWARDS, DAILY_CYCLE_DAYS, PRESTIGE_MIN_BRAIN_LEVEL, PRESTIGE_COIN_BONUS_PER_POINT,
  MASCOT_STAGE_LEVELS, MASCOT_STAGES,
} from './config.js';
import { t, itemName, itemDesc, formatNumber, formatTime, formatPlayTime, getLang } from './i18n.js';
import { uiIcon, itemGlyph, generatorGlyph, brainGlyph, tierBand, mascotGlyph } from './icons.js';
import { fx } from './fx.js';
import { audio } from './audio.js';
import {
  getMaxEnergy, energyNextInMs, getCoinMult, getBrainNeed, getNextGeneratorLevel, countTier,
  achievementProgress, getDailyStatus, prestigeGain, getPrestigeBonus,
  getUnseenAchievementsCount, markAchievementsSeen, getLuckyStatus, getMascotStage, nextGoal,
  getReadyOrdersCount,
} from './logic.js';

const DROP_CLASSES = ['drop-ok', 'drop-merge', 'drop-swap'];
const MASCOT_COOLDOWN_MS = 40_000;
const CANDY = ['#ff4d6d', '#ffb703', '#2b59ff', '#7bd932', '#ff4fa3', '#12b5a5', '#fffdf7'];
const INK = '#1b1f3b';
const BRAND_SVG = `<svg viewBox="0 0 64 64" aria-hidden="true"><rect x="4" y="4" width="56" height="56" rx="16" fill="#2b59ff" stroke="#1b1f3b" stroke-width="4"/><path d="M32 18v28M18 32h28" fill="none" stroke="#ffb703" stroke-width="8" stroke-linecap="round"/><circle cx="19" cy="19" r="4" fill="#ffffff"/><path d="M47 12l2.2 5.3L54.5 19.5l-5.3 2.2L47 27l-2.2-5.3L39.5 19.5l5.3-2.2z" fill="#ff4d6d" stroke="#1b1f3b" stroke-width="2.4" stroke-linejoin="round"/></svg>`;

export class UI {
  constructor(handlers) {
    this.handlers = handlers;
    this.state = null;
    this.cells = [];
    this.cellSize = 64;
    this.selectedCell = null;
    this.drag = null;
    this.modal = null; // { options, dismissible, kind }
    this._hintTimer = 0;
    this._hintDismissed = false;
    this._lastTutorial = -1;
    this._tutorialCells = [];
    this._lbOpen = false;
    this._paused = false;
    this._lastMascotSay = 0;
    this._bubbleTimer = 0;
    this._moodTimer = 0;
    this._mascotStage = 0;
    this._dailySig = '';
    this._dailyCanClaim = null;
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
      'boot', 'app', 'board', 'boardFrame', 'boardShake', 'stage', 'panelShop', 'panelOrders', 'dock',
      'tabOrders', 'tabShop', 'tabOrdersCount', 'tabShopCount', 'tabOrdersLabel', 'tabShopLabel',
      'sellBar', 'hintBubble', 'fx', 'modalRoot', 'toasts', 'pillCoins', 'pillEnergy', 'pillBrain',
      'coinsVal', 'energyVal', 'energyTimer', 'brainLvlVal', 'brainLvlLabel', 'btnRating', 'btnHelp',
      'btnSound', 'btnLang', 'langLabel', 'lblRating', 'lblHelp', 'energyCells', 'brandMark', 'brandName',
      'goalBar', 'goalIco', 'goalLabel', 'goalText', 'goalFill', 'goalLeft',
      'luckyRing', 'luckyNum', 'luckyText', 'mascotWrap', 'mascot', 'mascotSvg', 'mascotBubble',
      'mascotTicker', 'topline',
    ]) el[id] = $(id);

    fx.attach(el.fx);

    // Статичные иконки
    if (el.brandMark) el.brandMark.innerHTML = BRAND_SVG;
    $('icoCoins').innerHTML = uiIcon('coin');
    $('icoEnergy').innerHTML = uiIcon('bolt');
    $('icoBrain').innerHTML = brainGlyph();
    $('icoRating').innerHTML = uiIcon('trophy');
    $('icoHelp').innerHTML = uiIcon('help');
    $('icoLang').innerHTML = uiIcon('language');
    $('icoTabOrders').innerHTML = uiIcon('orders');
    $('icoTabShop').innerHTML = uiIcon('shop');

    this._buildBoard();
    this._attachEvents();
    this.applyStaticTexts();
    this.setTab(el.app.dataset.tab || 'orders', true);
    this.fitBoard();
    this.updateMascot();
    this.renderAll();
    setTimeout(() => this.sayMascot('hello'), 1800);
  }

  applyStaticTexts() {
    document.documentElement.lang = getLang();
    document.title = t('app.title') + ' — ' + t('app.tagline');
    if (this.el.brandName) this.el.brandName.textContent = t('app.title');
    this.el.tabOrdersLabel.textContent = t('tabs.orders');
    this.el.tabShopLabel.textContent = t('tabs.shop');
    this.el.lblRating.textContent = t('hud.rating');
    this.el.lblHelp.textContent = t('hud.help');
    this.el.langLabel.textContent = getLang().toUpperCase();
    this.el.btnRating.setAttribute('aria-label', t('hud.rating'));
    this.el.btnRating.title = t('hud.rating');
    this.el.btnHelp.setAttribute('aria-label', t('hud.help'));
    this.el.btnHelp.title = t('hud.help');
    this.el.pillEnergy.setAttribute('aria-label', t('hud.energy'));
    this.el.pillCoins.setAttribute('aria-label', t('hud.coins'));
    const lang = getLang();
    const next = lang === 'ru' ? 'EN' : 'RU';
    const langAria = t('hud.langAria', { lang: lang.toUpperCase(), next });
    this.el.btnLang.setAttribute('aria-label', langAria);
    this.el.btnLang.title = langAria;
    this.el.goalLabel.textContent = t('goal.label');
    this._dailySig = '';
    this._buildShopPanel();
    if (this.el.mascotBubble) { this.el.mascotBubble.hidden = true; this.el.mascotBubble.textContent = ''; }
    if (this.el.mascotTicker) this.el.mascotTicker.textContent = '';
    this.fitBoard();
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

  _sheetCloseHTML() {
    return `<button class="sheet-close" data-sheet-close type="button" aria-label="${t('common.close')}" title="${t('common.close')}"><span>${uiIcon('close')}</span></button>`;
  }

  _buildShopPanel() {
    this.el.panelShop.innerHTML = `
      ${this._sheetCloseHTML()}
      <section class="card brain-card" aria-live="off">
        <div class="brain-head">
          <div class="brain-ico">${brainGlyph()}</div>
          <div class="brain-info">
            <div class="card-title">${t('brain.title')} <span class="lvl-badge" id="brainLvlBadge">${t('common.level')} 1</span></div>
            <div class="xp-bar"><i id="brainXpFill"></i></div>
            <div class="small muted" id="brainXpText" style="margin-top:4px">0 / 60 XP</div>
          </div>
        </div>
        <div class="brain-bonus"><span class="brain-bonus-ico" id="brainBonusIco"></span><span id="brainBonusText"></span></div>
        <div class="brain-next muted" id="brainNextText"></div>
        <div class="menu-list">
          <button class="menu-btn menu-btn-daily" id="btnDaily" type="button">
            <span class="menu-ico">${uiIcon('gift')}</span>
            <span class="menu-body">
              <span class="menu-label">${t('daily.open')}</span>
              <span class="daily-caps" id="dailyCaps" aria-hidden="true"></span>
            </span>
            <span class="menu-meta">
              <span class="menu-count" id="dailyCount"></span>
              <span class="menu-timer" id="dailyTimer"></span>
            </span>
          </button>
          <button class="menu-btn menu-btn-evo" id="btnEvoTree" type="button">
            <span class="menu-ico">${uiIcon('evolution')}</span>
            <span class="menu-body"><span class="menu-label">${t('collection.open')}</span></span>
            <span class="menu-meta"><span class="menu-count" id="evoCount">1/${MAX_TIER}</span></span>
          </button>
          <button class="menu-btn menu-btn-stats" id="btnStats" type="button">
            <span class="menu-ico">${uiIcon('chart')}</span>
            <span class="menu-body"><span class="menu-label">${t('stats.open')}</span></span>
            <span class="menu-meta"><span class="menu-count" id="statsCount">0/${MILESTONE_TIERS.length}</span></span>
          </button>
          <button class="menu-btn menu-btn-ach" id="btnAchievements" type="button">
            <span class="menu-ico">${uiIcon('award')}</span>
            <span class="menu-body"><span class="menu-label">${t('ach.open')}</span></span>
            <span class="menu-meta">
              <span class="badge" id="badgeAch" hidden></span>
              <span class="menu-count" id="achCount">0/${ACHIEVEMENTS.length}</span>
            </span>
          </button>
          <button class="menu-btn menu-btn-prestige" id="btnPrestige" type="button">
            <span class="menu-ico">${uiIcon('prestige')}</span>
            <span class="menu-body"><span class="menu-label">${t('prestige.open')}</span></span>
            <span class="menu-meta">
              <span class="badge badge-prestige" id="prestigeBadge" hidden>${t('prestige.readyBadge')}</span>
              <span class="menu-count" id="prestigeCount">+0%</span>
            </span>
          </button>
        </div>
      </section>

      <section class="card shop-card gen-card">
        <div class="card-head">
          <h3 class="card-title">${uiIcon('generator')}${t('shop.gen.title')} <span class="lvl-badge" id="genLvlBadge"></span></h3>
        </div>
        <div class="gen-ticks" id="genTicks" aria-hidden="true"></div>
        <div class="chances" id="genChances"></div>
        <div class="chances" id="genNextChances"></div>
        <div class="shop-desc muted" id="genDesc"></div>
        <div class="shop-actions">
          <button class="btn btn-primary btn-block" id="btnUpgradeGen" type="button"></button>
        </div>
      </section>

      <section class="card shop-card">
        <div class="card-head">
          <h3 class="card-title">${uiIcon('bolt')}${t('shop.energy.title')}</h3>
          <span class="lvl-badge" id="energyBadge">30/30</span>
        </div>
        <div class="shop-desc muted" id="energyDesc"></div>
        <div class="shop-buttons">
          <button class="btn btn-gold" id="btnBuyEnergy" type="button"></button>
          <button class="btn btn-ad" id="btnAdEnergy" type="button"></button>
        </div>
      </section>`;

    this.el.panelOrders.innerHTML = `
      ${this._sheetCloseHTML()}
      <div class="panel-head">
        <h2 class="card-title">${uiIcon('orders')}${t('orders.title')}</h2>
        <span class="pill pill-soft" id="ordersReadyBadge" hidden></span>
      </div>
      <div class="orders" id="ordersList"></div>`;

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
    this.el.dailyTimer = $('dailyTimer');
    this.el.dailyCaps = $('dailyCaps');
    this.el.btnEvoTree = $('btnEvoTree');
    this.el.evoCount = $('evoCount');
    this.el.btnStats = $('btnStats');
    this.el.statsCount = $('statsCount');
    this.el.btnAchievements = $('btnAchievements');
    this.el.badgeAch = $('badgeAch');
    this.el.achCount = $('achCount');
    this.el.btnPrestige = $('btnPrestige');
    this.el.prestigeBadge = $('prestigeBadge');
    this.el.prestigeCount = $('prestigeCount');
    this.el.energyBadge = $('energyBadge');
    this.el.energyDesc = $('energyDesc');
    this.el.btnBuyEnergy = $('btnBuyEnergy');
    this.el.btnAdEnergy = $('btnAdEnergy');
    this.el.ordersList = $('ordersList');
    this.el.ordersReadyBadge = $('ordersReadyBadge');
    this.el.brainBonusIco.innerHTML = uiIcon('star');

    this.el.btnDaily.addEventListener('click', () => this.handlers.onOpenDaily?.());
    this.el.btnUpgradeGen.addEventListener('click', () => this.handlers.onUpgradeGenerator?.());
    this.el.btnEvoTree.addEventListener('click', () => this.handlers.onOpenCollection?.());
    this.el.btnStats.addEventListener('click', () => this.handlers.onOpenStats?.());
    this.el.btnAchievements.addEventListener('click', () => this.handlers.onOpenAchievements?.());
    this.el.btnPrestige.addEventListener('click', () => this.handlers.onOpenPrestige?.());
    this.el.btnBuyEnergy.addEventListener('click', () => this.handlers.onBuyEnergy?.(false));
    this.el.btnAdEnergy.addEventListener('click', () => this.handlers.onAdEnergy?.());
    this.el.ordersList.addEventListener('click', (e) => {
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
    el.btnLang.addEventListener('click', () => this.handlers.onToggleLang?.());
    el.btnHelp.addEventListener('click', () => this.handlers.onOpenHelp?.());
    el.btnRating.addEventListener('click', () => this.handlers.onOpenLeaderboard?.());
    el.pillEnergy.addEventListener('click', () => this.handlers.onEnergyPill?.());
    el.pillBrain.addEventListener('click', () => this.handlers.onOpenCollection?.());
    el.pillCoins.addEventListener('click', () => this.handlers.onCoinPill?.());
    el.mascot.addEventListener('click', () => this._onMascotClick());

    // Док-табы и шторки (мобильная раскладка)
    el.dock.addEventListener('click', (e) => {
      const tab = e.target.closest('.dock-tab');
      if (!tab) return;
      const name = tab.dataset.tab;
      if (el.app.classList.contains('panel-open') && el.app.dataset.tab === name) {
        this.closePanel();
        audio.play('click');
      } else {
        this.openPanel(name);
      }
    });
    for (const panel of [el.panelShop, el.panelOrders]) {
      panel.addEventListener('click', (e) => {
        if (e.target.closest('.sheet-close')) {
          audio.play('click');
          this.closePanel();
        }
      });
    }

    // Модалка: клик по фону и кнопкам
    el.modalRoot.addEventListener('click', (e) => {
      if (e.target === el.modalRoot) {
        if (this.modal && this.modal.dismissible) this.closeModal();
        return;
      }
      const x = e.target.closest('.modal-x');
      if (x) { audio.play('click'); this.closeModal(); return; }
      const act = e.target.closest('[data-modal-action]');
      if (act) this._onModalAction(act);
    });

    // Ресайз
    const onViewport = () => { this.fitBoard(); this._syncMascotSpeech(); };
    const ro = new ResizeObserver(() => this.fitBoard());
    ro.observe(el.stage);
    window.addEventListener('resize', onViewport);
    window.addEventListener('orientationchange', () => setTimeout(onViewport, 120));

    // Клавиатура: Escape закрывает модалки и шторки
    window.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      if (this.modal && this.modal.dismissible) this.closeModal();
      else if (el.app.classList.contains('panel-open')) this.closePanel();
    });

    // Продажа
    el.sellBar.addEventListener('click', (e) => {
      if (e.target.closest('[data-sell]')) this.handlers.onSell?.();
      else if (e.target.closest('[data-sell-close]')) this._deselect();
    });
  }

  // ─── Табы и мобильная шторка ─────────────────────────────────────────────
  setTab(tab, silent = false) {
    if (tab !== 'orders' && tab !== 'shop') tab = 'orders';
    const app = this.el.app;
    const changed = app.dataset.tab !== tab;
    app.dataset.tab = tab;
    if (!silent && changed) audio.play('click');
    this.el.tabOrders.classList.toggle('is-active', tab === 'orders');
    this.el.tabShop.classList.toggle('is-active', tab === 'shop');
  }

  openPanel(tab) {
    this.setTab(tab);
    this.el.app.classList.add('panel-open');
  }

  closePanel() {
    this.el.app.classList.remove('panel-open');
  }

  // ─── Размер поля ─────────────────────────────────────────────────────────
  fitBoard() {
    const stage = this.el.stage;
    const rect = stage.getBoundingClientRect();
    if (rect.width < 10 || rect.height < 10) return;
    const fcs = getComputedStyle(this.el.boardFrame);
    const bcs = getComputedStyle(this.el.board);
    const px = (v) => parseFloat(v) || 0;
    const gapX = px(bcs.columnGap) * (BOARD_COLS - 1);
    const gapY = px(bcs.rowGap) * (BOARD_ROWS - 1);
    const frameW = px(fcs.paddingLeft) + px(fcs.paddingRight) + px(fcs.borderLeftWidth) + px(fcs.borderRightWidth);
    const frameH = px(fcs.paddingTop) + px(fcs.paddingBottom) + px(fcs.borderTopWidth) + px(fcs.borderBottomWidth);
    const availW = rect.width - frameW - gapX;
    const availH = rect.height - frameH - gapY;
    let cell = Math.floor(Math.min(availW / BOARD_COLS, availH / BOARD_ROWS, 132));
    cell = Math.max(20, cell);
    this.cellSize = cell;
    const w = cell * BOARD_COLS + gapX;
    const h = cell * BOARD_ROWS + gapY;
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
    return `<div class="tile${bandClass}"${uid != null ? ` data-uid="${uid}"` : ''} data-tier="${tier}" style="--c1:${def.color};--c2:${def.color2}">${itemGlyph(tier)}<span class="tile-tier">${tier}</span></div>`;
  }

  genTileHTML(level = 1) {
    const pips = Array.from({ length: MAX_GENERATOR_LEVEL }, (_, i) =>
      `<i${i < level ? ' class="on"' : ''}></i>`).join('');
    return `<div class="tile gen" data-gen="1" data-lvl="${level}" role="button" aria-label="${t('generator.label')}">${generatorGlyph()}<span class="gen-pips" aria-hidden="true">${pips}</span><span class="gen-cost">${uiIcon('bolt')}1</span></div>`;
  }

  renderBoard(opts = {}) {
    const s = this.state;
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
        setTimeout(() => tile.classList.remove(animClass), 480);
      }
    }
  }

  // ─── Drag & Drop ─────────────────────────────────────────────────────────
  _onPointerDown(e) {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (this.modal || this._paused) return;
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
    const now = Date.now();
    const max = getMaxEnergy(s);
    this.el.coinsVal.textContent = formatNumber(s.coins);
    this.el.energyVal.textContent = `${s.energy}/${max}`;
    if (this.el.energyCells) {
      const cells = 6;
      const lit = s.energy <= 0 ? 0 : Math.max(1, Math.round((s.energy / max) * cells));
      let cellsHtml = '';
      for (let i = 0; i < cells; i++) cellsHtml += `<i${i < lit ? ' class="on"' : ''}></i>`;
      this.el.energyCells.innerHTML = cellsHtml;
    }
    if (s.energy >= max) this.el.energyTimer.textContent = '';
    else {
      const ms = energyNextInMs(s, now);
      this.el.energyTimer.textContent = ms > 0 ? t('hud.energyNext', { time: formatTime(ms) }) : '';
    }
    this.el.brainLvlVal.textContent = String(s.brainLevel);
    this.el.brainLvlLabel.textContent = t('common.level');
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
    this._renderDockBadges(now);
  }

  _renderDockBadges(now = Date.now()) {
    const s = this.state;
    if (!s) return;
    const ready = getReadyOrdersCount(s);
    if (this.el.tabOrdersCount) {
      this.el.tabOrdersCount.hidden = ready === 0;
      if (ready > 0) this.el.tabOrdersCount.textContent = t('orders.readyShort', { n: ready });
    }
    this.el.tabOrders.classList.toggle('has-ready', ready > 0);
    const daily = getDailyStatus(s, now);
    const next = getNextGeneratorLevel(s);
    const shopReady = daily.canClaim || !!(next && s.coins >= next.upgradeCost) || prestigeGain(s) > 0;
    if (this.el.tabShopCount) {
      this.el.tabShopCount.hidden = !shopReady;
      this.el.tabShopCount.textContent = shopReady ? '!' : '';
    }
    this.el.tabShop.classList.toggle('has-ready', shopReady);
  }

  bumpCoins() {
    const p = this.el.pillCoins;
    p.classList.remove('is-bump');
    void p.offsetWidth;
    p.classList.add('is-bump');
    setTimeout(() => p.classList.remove('is-bump'), 450);
  }

  pulseSound() {
    const btn = this.el.btnSound;
    if (!btn) return;
    btn.classList.remove('is-pulse');
    void btn.offsetWidth;
    btn.classList.add('is-pulse');
    setTimeout(() => btn.classList.remove('is-pulse'), 520);
  }

  // ─── Цель, удача, подарок дня ────────────────────────────────────────────
  _goalInfo(goal) {
    if (!goal) return { title: '', left: '', pct: 0, icon: uiIcon('star') };
    if (goal.type === 'complete') {
      return { title: t('goal.complete'), left: '', pct: 100, icon: uiIcon('check') };
    }
    const left = t('goal.left', { n: formatNumber(goal.remaining) });
    const pct = goal.target > 0 ? Math.max(0, Math.min(100, (goal.progress / goal.target) * 100)) : 0;
    if (goal.type === 'milestone') {
      return {
        title: t('goal.milestone', { name: itemName(goal.tier) }),
        left, pct, icon: itemGlyph(goal.tier),
      };
    }
    let icon = uiIcon('star');
    const [kind, value] = String(goal.icon || '').split(':');
    if (kind === 'tier' && ITEM_BY_TIER[Number(value)]) icon = itemGlyph(Number(value));
    else if (kind === 'ui' && value) icon = uiIcon(value);
    return { title: t(`ach.${goal.id}.title`), left, pct, icon };
  }

  renderGoal() {
    const g = nextGoal(this.state);
    const info = this._goalInfo(g);
    this.el.goalIco.innerHTML = info.icon;
    this.el.goalText.textContent = info.title;
    this.el.goalText.title = info.title;
    this.el.goalFill.style.width = info.pct.toFixed(1) + '%';
    this.el.goalLeft.hidden = !info.left;
    this.el.goalLeft.textContent = info.left;
    const leftForAria = info.left || t('ach.done');
    this.el.goalBar.setAttribute('aria-label', t('goal.aria', { title: info.title, left: leftForAria }));
  }

  renderLucky() {
    const st = getLuckyStatus(this.state);
    const pct = st.every > 0 ? (st.progress / st.every) * 100 : 0;
    this.el.luckyRing.style.setProperty('--p', pct.toFixed(1));
    this.el.luckyNum.textContent = String(st.remaining);
    const label = t('lucky.label', { n: st.remaining });
    const bonus = t('lucky.bonus', { coins: st.bonusCoins, energy: st.bonusEnergy });
    this.el.luckyRing.setAttribute('aria-label', `${label}. ${bonus}`);
    this.el.luckyRing.title = bonus;
    this.el.luckyText.textContent = t('lucky.left', { n: st.remaining });
    this.el.luckyText.title = bonus;
  }

  _renderDaily(now = Date.now(), status = null) {
    const s = this.state;
    if (!s || !this.el.btnDaily) return;
    const d = status || getDailyStatus(s, now);
    this.el.btnDaily.classList.toggle('is-ready', d.canClaim);
    if (this.el.dailyCount) {
      this.el.dailyCount.textContent = d.canClaim ? `+${formatNumber(d.reward)}` : `${d.day}/${DAILY_CYCLE_DAYS}`;
    }
    if (this.el.dailyTimer) {
      this.el.dailyTimer.textContent = d.canClaim ? '' : t('daily.timer', { time: formatTime(d.nextInMs) });
    }
    const sig = `${d.day}|${d.daysDone}|${d.canClaim ? 1 : 0}`;
    if (this.el.dailyCaps && sig !== this._dailySig) {
      this._dailySig = sig;
      let caps = '';
      for (let day = 1; day <= DAILY_CYCLE_DAYS; day++) {
        const done = day <= d.daysDone;
        const today = day === d.day && !done;
        const cls = [done ? 'is-done' : '', today ? 'is-today' : ''].filter(Boolean).join(' ');
        if (day === DAILY_CYCLE_DAYS) {
          caps += `<i class="cap-prize${cls ? ' ' + cls : ''}" title="${escapeHtml(t('daily.day7'))}">${uiIcon('trophy')}</i>`;
        } else {
          caps += `<i${cls ? ` class="${cls}"` : ''}></i>`;
        }
      }
      this.el.dailyCaps.innerHTML = caps;
    }
    this.el.btnDaily.setAttribute('aria-label', d.canClaim
      ? t('daily.open')
      : t('daily.timerAria', { time: formatTime(d.nextInMs) }));
    this.el.btnDaily.title = d.canClaim ? t('daily.open') : t('daily.timerAria', { time: formatTime(d.nextInMs) });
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
    const prestigeReady = prestigeGain(s) > 0;
    if (this.el.btnPrestige) this.el.btnPrestige.classList.toggle('is-ready', prestigeReady);
    if (this.el.prestigeBadge) this.el.prestigeBadge.hidden = !prestigeReady;
    const found = Math.max(1, Math.min(MAX_TIER, s.maxTier || 1));
    if (this.el.evoCount) this.el.evoCount.textContent = `${found}/${MAX_TIER}`;
    if (this.el.btnEvoTree) this.el.btnEvoTree.classList.toggle('is-full', found >= MAX_TIER);
    if (this.el.statsCount) this.el.statsCount.textContent = `${(s.milestones || []).length}/${MILESTONE_TIERS.length}`;
    if (this.el.achCount) this.el.achCount.textContent = `${(s.achievements || []).length}/${ACHIEVEMENTS.length}`;
    const unseen = getUnseenAchievementsCount(s);
    if (this.el.badgeAch) {
      this.el.badgeAch.hidden = unseen === 0;
      this.el.badgeAch.textContent = String(unseen);
    }
    if (this.el.btnAchievements) this.el.btnAchievements.classList.toggle('has-badge', unseen > 0);
    this._renderDaily(Date.now());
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
      btnUp.innerHTML = `${uiIcon('arrowUp')}<span>${t('shop.gen.upgrade', { cost: formatNumber(next.upgradeCost) })}</span><span class="muted small">${t('shop.gen.maxEnergy')}</span>`;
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
    this._renderDockBadges(Date.now());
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
          <div class="order-top">
            <div class="mini-tile" style="--c1:${def.color};--c2:${def.color2}">${itemGlyph(o.tier)}<span class="mini-tier">${o.tier}</span></div>
            <div class="order-info">
              <div class="order-name">${itemName(o.tier)}${countLabel}</div>
              <div class="order-prog${have >= o.count && !claimed ? ' is-ok' : ''}">${claimed ? t('orders.claimed') : `${have}/${o.count}`}</div>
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
    this._renderDockBadges(Date.now());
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
      <button class="sell-close" data-sell-close type="button" aria-label="${t('common.close')}" title="${t('common.close')}"><span>${uiIcon('close')}</span></button>`;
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

  // ─── Маскот «Битик» ──────────────────────────────────────────────────────
  updateMascot() {
    const s = this.state;
    if (!s) return;
    const stage = getMascotStage(s.brainLevel);
    const prev = this._mascotStage;
    if (stage !== prev && this.el.mascotSvg) {
      this._mascotStage = stage;
      this.el.mascotSvg.innerHTML = mascotGlyph(stage);
    }
    const box = this.el.mascot;
    if (box) {
      const nextLvl = MASCOT_STAGE_LEVELS[stage];
      box.title = stage < MASCOT_STAGES
        ? `${t('mascot.name')} · ${t('mascot.nextStage', { level: nextLvl })}`
        : t('mascot.maxStage');
      box.setAttribute('aria-label', `${t('mascot.aria')} · ${t('mascot.stage', { stage })}`);
    }
    if (prev && stage > prev) {
      this.setMascotMood('happy');
      this.sayMascot('evo', { stage });
    }
  }

  setMascotMood(mood) {
    const box = this.el.mascot;
    if (!box) return;
    clearTimeout(this._moodTimer);
    if (mood === 'sleep') {
      box.dataset.mood = 'sleep';
      return;
    }
    if (this._paused) return;
    box.dataset.mood = mood;
    if (mood !== 'idle') {
      this._moodTimer = setTimeout(() => {
        if (!this._paused && this.el.mascot) this.el.mascot.dataset.mood = 'idle';
      }, 2200);
    }
  }

  _isCompactMascot() {
    return window.matchMedia('(max-height: 420px) and (orientation: landscape)').matches;
  }

  /** Короткая реплика маскота: пузырь-overlay в портрете/планшете, тикер в HUD в компактном ландшафте. */
  sayMascot(key, params) {
    const bubble = this.el.mascotBubble;
    if (!bubble || this.drag) return false;
    const now = Date.now();
    if (now - this._lastMascotSay < MASCOT_COOLDOWN_MS) return false;
    if (this._paused || this.modal || document.hidden) return false;
    this._lastMascotSay = now;
    const fullKey = String(key).startsWith('mascot.') ? key : `mascot.${key}`;
    this._showMascotText(t(fullKey, params));
    clearTimeout(this._bubbleTimer);
    this._bubbleTimer = setTimeout(() => this._hideMascotBubble(), 3800);
    return true;
  }

  _showMascotText(text) {
    const bubble = this.el.mascotBubble;
    const ticker = this.el.mascotTicker;
    if (this._isCompactMascot() && ticker) {
      bubble.hidden = true;
      bubble.textContent = '';
      ticker.textContent = text;
      return;
    }
    if (ticker) ticker.textContent = '';
    bubble.textContent = text;
    bubble.hidden = false;
    this._positionBubble();
  }

  _syncMascotSpeech() {
    const bubble = this.el.mascotBubble;
    const ticker = this.el.mascotTicker;
    if (!bubble) return;
    const text = (ticker && ticker.textContent) || (bubble.hidden ? '' : bubble.textContent);
    if (!text) return;
    this._showMascotText(text);
  }

  /** Ставит пузырь-overlay под HUD над верхним краем поля; при пересечении с интерактивом сдвигает якорь. */
  _positionBubble() {
    const bubble = this.el.mascotBubble;
    const wrap = this.el.mascotWrap;
    const stage = this.el.stage;
    if (!bubble || bubble.hidden || !wrap || !stage || this._isCompactMascot()) return;
    const w = bubble.offsetWidth;
    const h = bubble.offsetHeight;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const pad = 4;
    const wrapRect = wrap.getBoundingClientRect();
    const stageRect = stage.getBoundingClientRect();
    const topLineRect = this.el.topline ? this.el.topline.getBoundingClientRect() : stageRect;
    let left = wrapRect.right - w;
    if (stageRect.width >= w + 2 * pad) left = Math.min(Math.max(left, stageRect.left), stageRect.right - w);
    left = Math.max(pad, Math.min(left, vw - pad - w));
    let top = topLineRect.bottom + 8;
    const obstacles = [...document.querySelectorAll('.hud button:not(#mascot), .hud-stats, .topline, .dock, .dock-tab, .panel button, .sell-bar')]
      .map((el) => el.getBoundingClientRect())
      .filter((r) => r.width > 0 && r.height > 0);
    const overlaps = (l, t) => obstacles.some((r) =>
      l < r.right - 1 && l + w > r.left + 1 && t < r.bottom - 1 && t + h > r.top + 1);
    for (let i = 0; i < 8 && overlaps(left, top); i++) {
      if (left > stageRect.left + 8) left = Math.max(stageRect.left, left - 40);
      else top += 24;
    }
    if (top + h > vh - pad) top = vh - pad - h;
    if (top < pad) top = pad;
    left = Math.max(pad, Math.min(left, vw - pad - w));
    bubble.style.left = Math.round(left - wrapRect.left) + 'px';
    bubble.style.top = Math.round(top - wrapRect.top) + 'px';
    const arrowRight = Math.max(6, Math.min(w - 28, left + w - (wrapRect.left + wrapRect.width / 2) - 6.5));
    bubble.style.setProperty('--bubble-arrow-right', Math.round(arrowRight) + 'px');
  }

  _hideMascotBubble(force = false) {
    const bubble = this.el.mascotBubble;
    const ticker = this.el.mascotTicker;
    if (!bubble) return;
    const active = !bubble.hidden || (ticker && ticker.textContent);
    if (!active) return;
    if (!force && this.drag) {
      clearTimeout(this._bubbleTimer);
      this._bubbleTimer = setTimeout(() => this._hideMascotBubble(), 400);
      return;
    }
    clearTimeout(this._bubbleTimer);
    this._bubbleTimer = 0;
    bubble.hidden = true;
    bubble.textContent = '';
    if (ticker) ticker.textContent = '';
  }

  _onMascotClick() {
    if (this._paused || this.modal) return;
    const s = this.state;
    if (!s) return;
    const key = getDailyStatus(s, Date.now()).canClaim ? 'daily'
      : (getReadyOrdersCount(s) > 0 ? 'orders' : 'merge');
    this.setMascotMood('happy');
    this.sayMascot(key);
  }

  setPaused(paused) {
    this._paused = !!paused;
    if (this._paused) {
      clearTimeout(this._moodTimer);
      this.setMascotMood('sleep');
      this._hideMascotBubble(true);
    } else {
      this.setMascotMood('idle');
    }
  }

  // ─── Общий рендер ────────────────────────────────────────────────────────
  renderAll(opts = {}) {
    this.renderHud();
    this.renderBoard(opts);
    this.renderBrain();
    this.renderShop();
    this.renderOrders();
    this.renderSellBar();
    this.renderGoal();
    this.renderLucky();
    this.updateMascot();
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
      this.el.energyTimer.textContent = ms > 0 ? t('hud.energyNext', { time: formatTime(ms) }) : '';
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
    const daily = getDailyStatus(s, now);
    const before = this._dailyCanClaim;
    this._dailyCanClaim = daily.canClaim;
    this._renderDaily(now, daily);
    if (before !== null && before !== daily.canClaim) {
      this.renderBrain();
      this.renderShop();
      this.renderHud();
      this.renderGoal();
    }
    // Модалка подарка дня: смена суток и живой таймер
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
    const def = ITEM_BY_TIER[tier] || ITEM_BY_TIER[1];
    fx.burst(c.x, c.y, { colors: [def.color, def.color2, '#ffb703', '#ffffff'], count: 8, speed: 130, size: 4.5, life: 0.42 });
  }

  fxMerge(cellIndex, tier, res) {
    const c = this.cellCenter(cellIndex);
    const def = ITEM_BY_TIER[tier] || ITEM_BY_TIER[1];
    fx.ring(c.x, c.y, def.color, Math.max(28, this.cellSize * 0.62));
    fx.burst(c.x, c.y, {
      colors: [def.color, def.color2, '#ffb703', '#ff4d6d', '#2b59ff', '#7bd932', '#ff4fa3', '#12b5a5'],
      count: tier >= 9 ? 30 : 15, speed: 180 + tier * 9, size: 5, life: 0.56,
    });
    const y = c.y - this.cellSize * 0.42;
    if (res.mergeCoins > 0) fx.floatText(c.x, y, `+${formatNumber(res.mergeCoins)}`, { color: INK, size: 20 });
    if (res.xp > 0 && !(res.levels && res.levels.length)) {
      fx.floatText(c.x, y - 22, `+${res.xp} XP`, { color: '#2b59ff', size: 15 });
    }
    if (tier >= MAX_TIER) fx.confetti(110);
  }

  fxCoinsAtCenter(amount, xp = 0) {
    const c = fx.constructor.centerOf(this.el.boardFrame);
    this.fxCoinsAt(c.x, c.y, amount, xp);
  }

  fxCoinsAt(x, y, amount, xp = 0) {
    fx.burst(x, y, { colors: ['#ffb703', '#fffdf7', '#ff4d6d', '#2b59ff'], count: 10, speed: 150, size: 4.5 });
    fx.coinArc(x, y, { to: this.el.pillCoins, count: Math.min(8, Math.max(3, Math.ceil(amount / 40))) });
    fx.floatText(x, y, `+${formatNumber(amount)}`, { color: INK, size: 22 });
    if (xp > 0) fx.floatText(x, y - 22, `+${xp} XP`, { color: '#2b59ff', size: 15 });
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
    fx.burst(c.x, c.y, { colors: ['#ffb703', '#fffdf7', '#ff4d6d', '#2b59ff'], count: 9, speed: 140, size: 4.5 });
    fx.coinArc(c.x, c.y, { to: this.el.pillCoins, count: 5 });
    fx.floatText(c.x, c.y - this.cellSize * 0.32, `+${formatNumber(amount)}`, { color: INK, size: 20 });
  }

  /** Веха открытия тира: янтарное кольцо, искры и сумма награды над клеткой. */
  fxMilestone(cellIndex, amount) {
    const c = this.cellCenter(cellIndex);
    fx.ring(c.x, c.y, '#ffb703', 34);
    fx.burst(c.x, c.y, { colors: CANDY, count: 22, speed: 190, size: 5.5 });
    fx.floatText(c.x, c.y - this.cellSize * 0.72, `+${formatNumber(amount)}`, { color: INK, size: 19 });
  }

  /** Удачное (каждое 10-е) слияние: кольцо удачи пульсирует, бонус всплывает над клеткой. */
  fxLucky(cellIndex) {
    const c = this.cellCenter(cellIndex);
    const st = getLuckyStatus(this.state);
    fx.ring(c.x, c.y, '#ffb703', Math.max(32, this.cellSize * 0.7));
    fx.burst(c.x, c.y, { colors: ['#ffb703', '#ffffff', '#ff4fa3', '#2b59ff'], count: 24, speed: 220, size: 5.5, life: 0.62 });
    fx.floatText(c.x, c.y - this.cellSize * 0.38, `+${st.bonusCoins}`, { color: '#ffb703', size: 24 });
    if (st.bonusEnergy > 0) {
      fx.floatText(c.x, c.y - this.cellSize * 0.38 - 25, `+${st.bonusEnergy}`, { color: '#12b5a5', size: 18 });
    }
    const ring = this.el.luckyRing;
    if (ring) {
      ring.classList.remove('is-pop');
      void ring.offsetWidth;
      ring.classList.add('is-pop');
      setTimeout(() => ring.classList.remove('is-pop'), 540);
    }
  }

  fxNewTier() {
    fx.confetti(120);
  }

  fxLevelUp() {
    fx.confetti(90);
  }

  bumpGenerator() {
    const gen = this.cells[GEN_CELL].firstElementChild;
    if (!gen) return;
    gen.classList.remove('bump');
    void gen.offsetWidth;
    gen.classList.add('bump');
    setTimeout(() => gen.classList.remove('bump'), 400);
  }

  shakeBoard() {
    const frame = this.el.boardFrame;
    frame.classList.remove('shake');
    void frame.offsetWidth;
    frame.classList.add('shake');
    if (this.el.boardShake) {
      this.el.boardShake.classList.remove('is-on');
      void this.el.boardShake.offsetWidth;
      this.el.boardShake.classList.add('is-on');
    }
    setTimeout(() => {
      frame.classList.remove('shake');
      this.el.boardShake?.classList.remove('is-on');
    }, 540);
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

  openModal(opts) {
    if (this.modal) this._hideModal(true);
    const dismissible = opts.dismissible !== false;
    const actions = opts.actions || [];
    const actionsHtml = actions.length
      ? `<div class="modal-actions">${actions.map((a, i) =>
          `<button class="btn ${a.variant || 'btn-primary'}" type="button" data-modal-action="${i}">${a.icon ? uiIcon(a.icon) : ''}<span>${a.label}</span></button>`).join('')}</div>`
      : '';
    const kind = opts.kind || 'modal';
    const root = this.el.modalRoot;
    root.innerHTML = `<div class="modal ${opts.className || ''} modal-kind-${kind}" role="dialog" aria-modal="true">
      ${dismissible ? `<button class="modal-x" type="button" aria-label="${t('common.close')}" title="${t('common.close')}"><span>${uiIcon('close')}</span></button>` : ''}
      ${opts.html}
      ${actionsHtml}
    </div>`;
    root.hidden = false;
    this.modal = { options: opts, actions, dismissible, kind };
    this.el.hintBubble.hidden = true;
    this.el.app.classList.remove('panel-open');
    this.handlers.onModalOpen?.(kind);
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

  /** «Пока тебя не было»: сводка возвращения после ≥30 минут отсутствия. */
  showWelcome(summary) {
    const s = this.state;
    const stage = getMascotStage(s.brainLevel);
    const goal = summary.goal || nextGoal(s);
    const gi = this._goalInfo(goal);
    const rows = [
      `<div class="welcome-row"><span class="w-ico">${uiIcon('bolt')}</span><span>${summary.energyGained > 0 ? t('welcome.energy', { n: summary.energyGained }) : t('welcome.energyFull')}</span></div>`,
      `<div class="welcome-row"><span class="w-ico">${uiIcon('orders')}</span><span>${t('welcome.orders', { n: summary.readyOrders })}</span></div>`,
      `<div class="welcome-row"><span class="w-ico">${gi.icon}</span><span>${t('welcome.goal', { title: gi.title, left: gi.left || t('goal.complete') })}</span></div>`,
    ].join('');
    const html = `
      <div class="welcome">
        <div class="welcome-ico mascot" data-mood="happy" aria-hidden="true">${mascotGlyph(stage)}</div>
        <h2 class="modal-title">${t('welcome.title')}</h2>
        <div class="welcome-away">${uiIcon('clock')}<span>${t('welcome.away', { time: formatPlayTime(summary.awayMs / 1000) })}</span></div>
        <div class="welcome-list">${rows}</div>
      </div>`;
    this.openModal({
      kind: 'welcome',
      html,
      className: 'welcome-modal',
      dismissible: false,
      actions: [{ label: t('welcome.continue'), variant: 'btn-primary', icon: 'check', onClick: () => {} }],
    });
  }

  showLevelUp(level, rewardCoins, onClose) {
    const bonus = Math.round((brainCoinMult(level) - 1) * 100);
    const html = `
      <div class="levelup">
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
      <h2 class="modal-title">${t('modal.help.title')}</h2>
      ${steps}
      <p class="help-tip">${t('modal.help.tip')}</p>
      <div class="help-footer">
        <button class="btn btn-danger btn-sm" type="button" id="btnResetProgress">${t('modal.help.reset')}</button>
      </div>
      <div class="help-version">${t('app.title')} v${version}</div>`;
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
      html: `<div class="modal-ico">${uiIcon('info')}</div>
        <h2 class="modal-title">${t('reset.confirm')}</h2>
        <p class="modal-text">${t('modal.help.resetConfirm')}</p>`,
      actions: [
        { label: t('modal.help.resetYes'), variant: 'btn-danger', onClick: () => { setTimeout(() => onConfirm?.(), 30); } },
        { label: t('common.cancel'), variant: 'btn-ghost', onClick: () => {} },
      ],
    });
  }

  showSingularity({ count = 1 } = {}) {
    // Запускаем до openModal: открытие модалки ставит паузу звуку и FX.
    audio.play('singularity');
    fx.confetti(140);
    const html = `
      <div class="singularity">
        <div class="singularity-orb-wrap">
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
      <h2 class="modal-title">${t('stats.title')}</h2>
      <p class="stats-sub">${t('stats.subtitle')}</p>
      <div class="stats-grid">${cards}${maxCard}</div>
      <div class="ms-section">
        <div class="ms-head">
          <h3 class="ms-title">${t('stats.milestones')}</h3>
          <span class="lvl-badge gold">${claimed.size}/${MILESTONE_TIERS.length}</span>
        </div>
        <div class="ms-grid">${chips}</div>
      </div>`;
    this.openModal({ kind: 'stats', html, className: 'stats-modal' });
  }

  /** Панель достижений с прогрессом, наградами и лентой NEW для новых записей. */
  showAchievements() {
    const s = this.state;
    const unlocked = new Set(s.achievements || []);
    const seen = new Set(Array.isArray(s.achSeen) ? s.achSeen : []);
    const doneCount = ACHIEVEMENTS.reduce((n, a) => n + (unlocked.has(a.id) ? 1 : 0), 0);
    const rows = ACHIEVEMENTS.map((a) => {
      const done = unlocked.has(a.id);
      const fresh = done && !seen.has(a.id);
      const cur = achievementProgress(s, a);
      const pct = Math.min(100, (cur / a.target) * 100);
      const fmt = (v) => (a.metric === 'playSec' ? formatPlayTime(v) : formatNumber(Math.floor(v)));
      const progress = done
        ? `<span class="ach-done-tag">${uiIcon('check')}${t('ach.done')}</span>`
        : `${fmt(cur)} / ${fmt(a.target)}`;
      return `<div class="ach-item${done ? ' is-done' : ' is-locked'}${fresh ? ' is-new' : ''}">
        ${fresh ? `<span class="ach-new">${t('ach.new')}</span>` : ''}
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
      <h2 class="modal-title">${t('ach.title')}</h2>
      <p class="stats-sub">${t('ach.subtitle', { n: doneCount, total: ACHIEVEMENTS.length })}</p>
      <div class="evo-progress"><i style="width:${((doneCount / ACHIEVEMENTS.length) * 100).toFixed(1)}%"></i></div>
      <div class="ach-list">${rows}</div>`;
    this.openModal({
      kind: 'achievements',
      html,
      className: 'ach-modal',
      onOpen: () => {
        // Лента NEW видна при первом открытии, затем достижения считаются просмотренными.
        if (markAchievementsSeen(s) > 0) this.handlers.onAchievementsSeen?.();
      },
    });
  }

  /** Ежедневная награда: 7 клеток цикла, серия и кнопка получения. */
  showDaily() {
    const s = this.state;
    const status = getDailyStatus(s, Date.now());
    const cells = DAILY_REWARDS.map((reward, i) => {
      const d = i + 1;
      const done = d <= status.daysDone;
      const today = d === status.day && !done;
      const prize = i === DAILY_REWARDS.length - 1;
      const cls = 'daily-cell' + (prize ? ' is-prize' : '') + (done ? ' is-done' : today ? ' is-today' : ' is-locked');
      const dayLabel = prize ? t('daily.day7') : t('daily.day', { n: d });
      const icon = prize ? itemGlyph(MAX_TIER) : uiIcon(done ? 'check' : 'coin');
      return `<div class="${cls}" title="${escapeHtml(dayLabel)}" aria-label="${escapeHtml(dayLabel)}">
        <span class="daily-day">${prize ? t('daily.day7Short') : t('daily.dayShort', { n: d })}</span>
        <span class="daily-ico">${icon}</span>
        <span class="daily-reward">${formatNumber(reward)}</span>
      </div>`;
    }).join('');
    const html = `
      <div class="daily-head">
        <div class="daily-gift">${uiIcon('gift')}</div>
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
      <div class="prestige-gain${gain > 0 ? ' is-ready' : ''}">${gainText}</div>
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
      <div class="modal-ico">${uiIcon('prestige')}</div>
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
      html: `<h2 class="modal-title">${t('modal.leaderboard.title')}</h2>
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

/** Иконка достижения: предмет в цветной плитке или UI-иконка в жёлтой розетке. */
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
