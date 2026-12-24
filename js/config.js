/**
 * НейроЭволюция — единственный источник правды по балансу.
 * Файл не зависит от DOM и работает как в браузере, так и в Node (тесты, экспорт JSON).
 */

export const VERSION = 1;
export const SAVE_KEY = 'neuro-evolution-save-v1';

// ─── Поле ────────────────────────────────────────────────────────────────────
export const BOARD_COLS = 5;
export const BOARD_ROWS = 7;
export const BOARD_SIZE = BOARD_COLS * BOARD_ROWS; // 35
/** Дата-центр (генератор) закреплён в центре поля: колонка 2, строка 3. */
export const GEN_CELL = 3 * BOARD_COLS + 2; // 17

// ─── Энергия ─────────────────────────────────────────────────────────────────
export const ENERGY_REGEN_MS = 12_000;
export const ENERGY_PER_AD = 10;
export const ENERGY_PACK_SIZE = 10;
export const ENERGY_PACK_COST = 80;

// ─── ИИ-мозг ─────────────────────────────────────────────────────────────────
export const BRAIN_MAX_LEVEL = 20;
/** Сколько XP нужно, чтобы перейти с уровня L на L+1. */
export function brainXpNeed(level) {
  return Math.round((60 * Math.pow(level, 1.35)) / 5) * 5;
}
/** Бонус к монетам: +5% за каждый уровень мозга выше первого. */
export function brainCoinMult(level) {
  return 1 + 0.05 * Math.max(0, level - 1);
}
/** Награда за достижение уровня L (монеты). */
export function brainLevelRewardCoins(level) {
  return 100 * Math.max(0, level - 1);
}

// ─── Цепочка предметов (12 уровней) ──────────────────────────────────────────
// sell — цена продажи, mergeCoins — монеты за слияние в этот уровень,
// mergeXp — опыт мозга за слияние в этот уровень.
export const ITEMS = [
  {
    tier: 1, id: 'bit', nameRu: 'Бит', nameEn: 'Bit', sell: 1, mergeCoins: 0, mergeXp: 0,
    color: '#7dd3fc', color2: '#0ea5e9',
    descRu: 'Простейшая единица информации. Начало любой нейросети.',
    descEn: 'The simplest unit of information. Where every neural network begins.',
  },
  {
    tier: 2, id: 'transistor', nameRu: 'Транзистор', nameEn: 'Transistor', sell: 3, mergeCoins: 2, mergeXp: 1,
    color: '#86efac', color2: '#16a34a',
    descRu: 'Крошечный переключатель, открывший эру вычислений.',
    descEn: 'A tiny switch that opened the era of computing.',
  },
  {
    tier: 3, id: 'gate', nameRu: 'Логический вентиль', nameEn: 'Logic Gate', sell: 8, mergeCoins: 6, mergeXp: 2,
    color: '#5eead4', color2: '#0d9488',
    descRu: 'И, ИЛИ, НЕ — из простых правил рождается логика.',
    descEn: 'AND, OR, NOT — simple rules give birth to logic.',
  },
  {
    tier: 4, id: 'chip', nameRu: 'Микросхема', nameEn: 'Microchip', sell: 20, mergeCoins: 15, mergeXp: 3,
    color: '#93c5fd', color2: '#2563eb',
    descRu: 'Тысячи вентилей на одном кристалле кремния.',
    descEn: 'Thousands of gates on a single silicon die.',
  },
  {
    tier: 5, id: 'cpu', nameRu: 'Процессор', nameEn: 'Processor', sell: 50, mergeCoins: 38, mergeXp: 4,
    color: '#a5b4fc', color2: '#4f46e5',
    descRu: 'Сердце компьютера, исполняющее миллиарды операций.',
    descEn: 'The heart of a computer, running billions of operations.',
  },
  {
    tier: 6, id: 'neuron', nameRu: 'Нейрон', nameEn: 'Neuron', sell: 120, mergeCoins: 90, mergeXp: 5,
    color: '#c4b5fd', color2: '#7c3aed',
    descRu: 'Живая искра интеллекта, вдохновившая инженеров.',
    descEn: 'A living spark of intelligence that inspired engineers.',
  },
  {
    tier: 7, id: 'neuralnet', nameRu: 'Нейросеть', nameEn: 'Neural Network', sell: 300, mergeCoins: 225, mergeXp: 6,
    color: '#d8b4fe', color2: '#9333ea',
    descRu: 'Слои связанных нейронов учатся находить закономерности.',
    descEn: 'Layers of connected neurons learn to spot patterns.',
  },
  {
    tier: 8, id: 'llm', nameRu: 'Языковая модель', nameEn: 'Language Model', sell: 750, mergeCoins: 560, mergeXp: 7,
    color: '#f0abfc', color2: '#c026d3',
    descRu: 'Миллиарды параметров, понимающие человеческую речь.',
    descEn: 'Billions of parameters that understand human language.',
  },
  {
    tier: 9, id: 'multimodal', nameRu: 'Мультимодальный ИИ', nameEn: 'Multimodal AI', sell: 1800, mergeCoins: 1350, mergeXp: 8,
    color: '#fda4af', color2: '#e11d48',
    descRu: 'Видит, слышит, читает и рисует — все чувства в одной модели.',
    descEn: 'Sees, hears, reads and draws — all senses in one model.',
  },
  {
    tier: 10, id: 'agent', nameRu: 'Автономный агент', nameEn: 'Autonomous Agent', sell: 4500, mergeCoins: 3400, mergeXp: 9,
    color: '#fdba74', color2: '#ea580c',
    descRu: 'Сам ставит цели, планирует и действует в цифровом мире.',
    descEn: 'Sets goals, plans and acts on its own in the digital world.',
  },
  {
    tier: 11, id: 'agi', nameRu: 'Сверхразум', nameEn: 'Superintelligence', sell: 11000, mergeCoins: 8000, mergeXp: 10,
    color: '#fde047', color2: '#eab308',
    descRu: 'Превосходит человека в любой интеллектуальной задаче.',
    descEn: 'Surpasses humans in every intellectual task.',
  },
  {
    tier: 12, id: 'singularity', nameRu: 'Сингулярность', nameEn: 'Singularity', sell: 30000, mergeCoins: 20000, mergeXp: 11,
    color: '#fef9c3', color2: '#f59e0b',
    descRu: 'Точка, после которой технологии растут неудержимо. Вершина эволюции!',
    descEn: 'The point where technology grows uncontrollably. The pinnacle of evolution!',
  },
];

export const MAX_TIER = ITEMS.length;
export const ITEM_BY_TIER = Object.fromEntries(ITEMS.map((it) => [it.tier, it]));

// ─── Генератор (Дата-центр) ──────────────────────────────────────────────────
// weights — шансы выпадения предмета соответствующего уровня за 1 энергию.
export const GENERATOR_LEVELS = [
  { level: 1, maxEnergy: 30, upgradeCost: 0,    weights: { 1: 1 } },
  { level: 2, maxEnergy: 35, upgradeCost: 250,  weights: { 1: 0.85, 2: 0.15 } },
  { level: 3, maxEnergy: 40, upgradeCost: 1000, weights: { 1: 0.70, 2: 0.25, 3: 0.05 } },
  { level: 4, maxEnergy: 45, upgradeCost: 3000, weights: { 1: 0.55, 2: 0.35, 3: 0.10 } },
  { level: 5, maxEnergy: 50, upgradeCost: 9000, weights: { 1: 0.40, 2: 0.45, 3: 0.15 } },
];
export const MAX_GENERATOR_LEVEL = GENERATOR_LEVELS.length;

export function generatorConfig(level) {
  return GENERATOR_LEVELS[Math.min(Math.max(level, 1), MAX_GENERATOR_LEVEL) - 1];
}

// ─── Заказы ──────────────────────────────────────────────────────────────────
export const ORDER_SLOTS = 3;
export const ORDER_DOUBLE_WINDOW_MS = 25_000;
export const ORDER_MAX_TIER = 10; // выше 10-го уровня заказы не просим
export const ORDER_REWARD_MULT = 3;
export const ORDER_REWARD_FLAT = 10;

export function orderReward(tier, count) {
  const item = ITEM_BY_TIER[tier];
  if (!item) throw new Error('Unknown tier: ' + tier);
  return {
    coins: Math.round(count * item.sell * ORDER_REWARD_MULT + ORDER_REWARD_FLAT),
    xp: count * tier * 2 + 2,
  };
}

// ─── Стартовые значения ──────────────────────────────────────────────────────
export const START_COINS = 0;
export const START_ENERGY = 30;

// ─── Реклама ─────────────────────────────────────────────────────────────────
/** Минимальный интервал между полноэкранными показами (мс). */
export const FULLSCREEN_AD_COOLDOWN_MS = 120_000;
/** Не показывать полноэкранную рекламу в первые секунды сессии. */
export const FULLSCREEN_AD_MIN_SESSION_MS = 60_000;

// ─── SDK ─────────────────────────────────────────────────────────────────────
export const LEADERBOARD_NAME = 'brainLevel';
export const SAVE_FLUSH_DEBOUNCE_MS = 800;
