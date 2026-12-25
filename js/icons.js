/**
 * Векторные иконки игры (inline SVG, viewBox 48×48 для предметов).
 * Не требуют загрузки файлов, идеально масштабируются до 4K и весят меньше килобайта каждая.
 * Стиль: «2D flat / rounded outline», белая графика на цветном градиенте тира.
 */

const S = (inner, cls = 'ico') =>
  `<svg class="${cls}" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">${inner}</svg>`;

const stroke = 'stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"';

/** Глифы предметов основной цепочки (1–12). */
const ITEM_GLYPHS = {
  // 1. Бит — «01» в капсуле
  1: `<rect x="4" y="12" width="40" height="24" rx="8" fill="rgba(255,255,255,.18)" ${stroke}/>
      <ellipse cx="16.5" cy="24" rx="4.6" ry="6.6" ${stroke} stroke-width="2.8"/>
      <path d="M28.5 18.2 L32 15.2 V31.4 M28 31.4 H36.4" ${stroke} stroke-width="2.8"/>`,
  // 2. Транзистор — корпус с тремя ножками
  2: `<circle cx="24" cy="16.5" r="10" fill="rgba(255,255,255,.18)" ${stroke}/>
      <path d="M20.5 15 C22 13.2 26 13.2 27.5 15" ${stroke} stroke-width="2"/>
      <path d="M15.5 25.5 L12.5 39 M24 27.2 V41 M32.5 25.5 L35.5 39" ${stroke} stroke-width="2.8"/>
      <circle cx="12.5" cy="39.5" r="2.4" fill="currentColor"/>
      <circle cx="24" cy="41.5" r="2.4" fill="currentColor"/>
      <circle cx="35.5" cy="39.5" r="2.4" fill="currentColor"/>`,
  // 3. Логический вентиль (AND)
  3: `<path d="M10 12 H22 A12 12 0 0 1 22 36 H10 Z" fill="rgba(255,255,255,.16)" ${stroke} stroke-width="2.8"/>
      <path d="M3 18 H10 M3 30 H10 M34 24 H43" ${stroke} stroke-width="2.8"/>
      <circle cx="44" cy="24" r="2.4" fill="currentColor"/>
      <path d="M16 19 V29" ${stroke} stroke-width="2" opacity=".55"/>`,
  // 4. Микросхема
  4: `<rect x="12" y="12" width="24" height="24" rx="5" fill="rgba(255,255,255,.16)" ${stroke}/>
      <circle cx="24" cy="24" r="5" fill="currentColor" opacity=".9"/>
      <path d="M18 12 V6 M24 12 V6 M30 12 V6 M18 36 V42 M24 36 V42 M30 36 V42 M12 18 H6 M12 24 H6 M12 30 H6 M36 18 H42 M36 24 H42 M36 30 H42" ${stroke} stroke-width="2.5"/>`,
  // 5. Процессор
  5: `<rect x="12" y="12" width="24" height="24" rx="5" fill="rgba(255,255,255,.16)" ${stroke} stroke-width="2.8"/>
      <rect x="18" y="18" width="12" height="12" rx="2.5" ${stroke} stroke-width="2.2"/>
      <circle cx="21.2" cy="21.2" r="1.4" fill="currentColor"/><circle cx="26.8" cy="21.2" r="1.4" fill="currentColor"/>
      <circle cx="21.2" cy="26.8" r="1.4" fill="currentColor"/><circle cx="26.8" cy="26.8" r="1.4" fill="currentColor"/>
      <path d="M16 12 V5 M21.3 12 V5 M26.7 12 V5 M32 12 V5 M16 36 V43 M21.3 36 V43 M26.7 36 V43 M32 36 V43 M12 16 H5 M12 21.3 H5 M12 26.7 H5 M12 32 H5 M36 16 H43 M36 21.3 H43 M36 26.7 H43 M36 32 H43" ${stroke} stroke-width="2.4"/>`,
  // 6. Нейрон
  6: `<circle cx="24" cy="24" r="7.2" fill="rgba(255,255,255,.22)" ${stroke}/>
      <circle cx="24" cy="24" r="2.6" fill="currentColor"/>
      <path d="M17.5 20.5 C13 18.5 11.5 13.5 7.5 12.5 M15.5 26 C10.5 26.5 8 30.5 4.5 31 M19.5 30 C17.5 34.5 14 36.5 12.5 41.5 M28 19.5 C31 14.5 34.5 13.5 37.5 8.5 M30.5 25 C35.5 25 38.5 22 43.5 22 M28.5 30 C31.5 33.5 33 37.5 37.5 39.5" ${stroke} stroke-width="2.4"/>
      <circle cx="7.5" cy="12.5" r="2.1" fill="currentColor"/><circle cx="4.5" cy="31" r="2.1" fill="currentColor"/>
      <circle cx="12.5" cy="41.5" r="2.1" fill="currentColor"/><circle cx="37.5" cy="8.5" r="2.1" fill="currentColor"/>
      <circle cx="43.5" cy="22" r="2.1" fill="currentColor"/><circle cx="37.5" cy="39.5" r="2.1" fill="currentColor"/>`,
  // 7. Нейросеть — три слоя узлов
  7: `<g stroke="currentColor" stroke-width="1.9" opacity=".8">
        <path d="M10 12 L24 10 M10 12 L24 24 M10 12 L24 38 M10 24 L24 10 M10 24 L24 24 M10 24 L24 38 M10 36 L24 10 M10 36 L24 24 M10 36 L24 38"/>
        <path d="M24 10 L39 18 M24 10 L39 30 M24 24 L39 18 M24 24 L39 30 M24 38 L39 18 M24 38 L39 30"/>
      </g>
      <g fill="currentColor">
        <circle cx="10" cy="12" r="3.4"/><circle cx="10" cy="24" r="3.4"/><circle cx="10" cy="36" r="3.4"/>
        <circle cx="24" cy="10" r="3.6"/><circle cx="24" cy="24" r="3.6"/><circle cx="24" cy="38" r="3.6"/>
        <circle cx="39" cy="18" r="3.8"/><circle cx="39" cy="30" r="3.8"/>
      </g>`,
  // 8. Языковая модель — облачко диалога и искра
  8: `<path d="M8 10 H35 A4.5 4.5 0 0 1 39.5 14.5 V29 A4.5 4.5 0 0 1 35 33.5 H22 L13 41.5 V33.5 H8 A4.5 4.5 0 0 1 3.5 29 V14.5 A4.5 4.5 0 0 1 8 10 Z" fill="rgba(255,255,255,.16)" ${stroke} stroke-linejoin="round"/>
      <path d="M10.5 18 H29 M10.5 25 H23" ${stroke} stroke-width="2.8"/>
      <path d="M39.5 3.5 L41 7.3 L44.8 8.8 L41 10.3 L39.5 14.1 L38 10.3 L34.2 8.8 L38 7.3 Z" fill="currentColor"/>`,
  // 9. Мультимодальный ИИ — три модальности в диаграмме Венна
  9: `<g fill="rgba(255,255,255,.12)" ${stroke} stroke-width="2.3">
        <circle cx="24" cy="16.5" r="8.6"/><circle cx="16.8" cy="29" r="8.6"/><circle cx="31.2" cy="29" r="8.6"/>
      </g>
      <path d="M24 21.2 L27.4 24.6 L24 28 L20.6 24.6 Z" fill="currentColor"/>
      <circle cx="24" cy="8.5" r="1.6" fill="currentColor"/><circle cx="10" cy="33.5" r="1.6" fill="currentColor"/><circle cx="38" cy="33.5" r="1.6" fill="currentColor"/>`,
  // 10. Автономный агент — робот
  10: `<rect x="10.5" y="16.5" width="27" height="22" rx="7.5" fill="rgba(255,255,255,.16)" ${stroke}/>
       <path d="M24 16.5 V9.5" ${stroke}/><circle cx="24" cy="7.2" r="2.7" fill="currentColor"/>
       <circle cx="18.6" cy="25.5" r="2.9" fill="currentColor"/><circle cx="29.4" cy="25.5" r="2.9" fill="currentColor"/>
       <path d="M18.5 32.5 H29.5" ${stroke} stroke-width="2.5"/>
       <path d="M6.5 24 V30 M41.5 24 V30" ${stroke} stroke-width="3.4"/>`,
  // 11. Сверхразум — мозг с лучами
  11: `<path d="M17 5.5 V10 M24 3.5 V9 M31 5.5 V10" ${stroke} stroke-width="2.3" opacity=".9"/>
       <path d="M24 13 C20 9 12.5 10 11.5 16.5 C7 18 6.5 25.5 10.5 27.5 C9.5 33.5 15 37.5 20 35 C22 37.2 26 37.2 28 35 C33 37.5 38.5 33.5 37.5 27.5 C41.5 25.5 41 18 36.5 16.5 C35.5 10 28 9 24 13 Z" fill="rgba(255,255,255,.18)" ${stroke} stroke-width="2.5"/>
       <path d="M24 13 V35 M17.5 17.5 C14.5 20.5 15.5 24 18.5 25 M30.5 17.5 C33.5 20.5 32.5 24 29.5 25 M15.5 29.5 C17.5 31.5 20 31.5 22 29.5 M32.5 29.5 C30.5 31.5 28 31.5 26 29.5" ${stroke} stroke-width="2.2"/>`,
  // 12. Сингулярность — чёрная дыра с аккреционным диском
  12: `<ellipse cx="24" cy="24" rx="21" ry="7.5" transform="rotate(-18 24 24)" ${stroke} stroke-width="2.4" opacity=".9"/>
       <circle cx="24" cy="24" r="12.5" ${stroke} stroke-width="1.6" opacity=".45"/>
       <circle cx="24" cy="24" r="8.6" fill="currentColor"/>
       <path d="M9.5 31.5 C15 30 33 24.5 39 16.5" ${stroke} stroke-width="2.6"/>
       <circle cx="7.5" cy="9.5" r="1.5" fill="currentColor"/><circle cx="41.5" cy="38" r="1.5" fill="currentColor"/>
       <circle cx="40.5" cy="8" r="1.2" fill="currentColor"/><circle cx="7" cy="38.5" r="1.2" fill="currentColor"/>`,
};

/** Дата-центр (генератор) — серверная стойка. */
const GENERATOR_GLYPH = `<rect x="11" y="6.5" width="26" height="35" rx="6" fill="rgba(255,255,255,.16)" ${stroke}/>
  <path d="M11 18.2 H37 M11 29.4 H37" ${stroke} stroke-width="2.2"/>
  <circle cx="17" cy="12.4" r="1.9" fill="currentColor"/><circle cx="17" cy="23.8" r="1.9" fill="currentColor"/><circle cx="17" cy="35.2" r="1.9" fill="currentColor"/>
  <path d="M22 12.4 H31 M22 35.2 H31" ${stroke} stroke-width="2.4"/>
  <path d="M27.2 20.2 L23.6 24.1 H26.4 L24.2 27.6" ${stroke} stroke-width="2.1"/>`;

/** ИИ-мозг (крупная иконка для панели). */
const BRAIN_GLYPH = `<path d="M24 11 C20 7 12 8 11 14.5 C6.5 16 6 23 10 25 C9 31 14.5 35 19.5 32.5 C21.5 34.7 26.5 34.7 28.5 32.5 C33.5 35 39 31 38 25 C42 23 41.5 16 37 14.5 C36 8 28 7 24 11 Z" fill="rgba(255,255,255,.16)" ${stroke} stroke-width="2.6"/>
  <path d="M24 11 V33 M17.5 15.5 C14.5 18.5 15.5 22 18.5 23 M30.5 15.5 C33.5 18.5 32.5 22 29.5 23 M15.5 27.5 C17.5 29.5 20 29.5 22 27.5 M32.5 27.5 C30.5 29.5 28 29.5 26 27.5" ${stroke} stroke-width="2.2"/>
  <circle cx="17" cy="19" r="1.6" fill="currentColor"/><circle cx="31" cy="19" r="1.6" fill="currentColor"/><circle cx="24" cy="24" r="1.8" fill="currentColor"/>`;

/** Мелкие UI-иконки (viewBox 24×24). */
const UI = {
  coin: `<circle cx="12" cy="12" r="9.2" fill="currentColor" opacity=".16"/><circle cx="12" cy="12" r="8.4" stroke="currentColor" stroke-width="2"/><path d="M12 7.2 L14.3 12 L12 16.8 L9.7 12 Z" fill="currentColor"/>`,
  bolt: `<path d="M13.2 2 L4.8 13.4 H10.8 L9.6 22 L18.6 10.2 H12.6 Z" fill="currentColor"/>`,
  ad: `<rect x="2.5" y="4.5" width="19" height="15" rx="3.5" stroke="currentColor" stroke-width="2"/><path d="M10 8.6 L15.6 12 L10 15.4 Z" fill="currentColor"/>`,
  soundOn: `<path d="M4 9.5 H7.5 L12 6 V18 L7.5 14.5 H4 Z" fill="currentColor"/><path d="M15.5 9 C17 10.7 17 13.3 15.5 15 M18 6.5 C21.5 9.7 21.5 14.3 18 17.5" stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none"/>`,
  soundOff: `<path d="M4 9.5 H7.5 L12 6 V18 L7.5 14.5 H4 Z" fill="currentColor"/><path d="M15.5 9.5 L20.5 14.5 M20.5 9.5 L15.5 14.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>`,
  help: `<circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="2"/><path d="M9.4 9.4 C9.6 7.4 11 6.4 12.5 6.5 C14.3 6.6 15.4 7.9 15.2 9.4 C15 11.1 13 11.6 12.4 13.2 V14" stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none"/><circle cx="12.3" cy="17.2" r="1.3" fill="currentColor"/>`,
  trophy: `<path d="M7 4 H17 V10 C17 13.3 14.8 15.5 12 15.5 C9.2 15.5 7 13.3 7 10 Z" stroke="currentColor" stroke-width="2" fill="none"/><path d="M7 6 H4 V8.5 C4 10.5 5.5 11.5 7.3 11.5 M17 6 H20 V8.5 C20 10.5 18.5 11.5 16.7 11.5 M12 15.5 V19 M8.5 20 H15.5" stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none"/>`,
  close: `<path d="M6 6 L18 18 M18 6 L6 18" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>`,
  refresh: `<path d="M19 12 A7 7 0 1 1 16.5 6.5 M17 3 V7 H13" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`,
  lock: `<rect x="5.5" y="10.5" width="13" height="9.5" rx="2.5" stroke="currentColor" stroke-width="2"/><path d="M8.5 10.5 V8 A3.5 3.5 0 0 1 15.5 8 V10.5" stroke="currentColor" stroke-width="2" fill="none"/>`,
  star: `<path d="M12 2.8 L14.7 8.6 L21 9.4 L16.4 13.8 L17.6 20.2 L12 17.1 L6.4 20.2 L7.6 13.8 L3 9.4 L9.3 8.6 Z" fill="currentColor"/>`,
  check: `<path d="M5 12.5 L10 17.5 L19 7" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`,
  plus: `<path d="M12 5 V19 M5 12 H19" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>`,
  clock: `<circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="2" fill="none"/><path d="M12 7 V12 L15.5 14" stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none"/>`,
  arrowUp: `<path d="M12 19 V5 M6 11 L12 5 L18 11" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`,
  gift: `<rect x="3.5" y="9" width="17" height="4" rx="1.2" stroke="currentColor" stroke-width="2" fill="none"/><path d="M5 13 V20 H19 V13 M12 9 V20 M12 9 C9 9 7 7.8 7 6.2 C7 4.8 8.2 4 9.4 4.4 C10.8 4.9 12 7 12 9 Z M12 9 C15 9 17 7.8 17 6.2 C17 4.8 15.8 4 14.6 4.4 C13.2 4.9 12 7 12 9 Z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`,
  info: `<circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="2" fill="none"/><path d="M12 11 V17" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><circle cx="12" cy="7.6" r="1.3" fill="currentColor"/>`,
  list: `<path d="M8 6.5 H20 M8 12 H20 M8 17.5 H20" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><circle cx="4.5" cy="6.5" r="1.4" fill="currentColor"/><circle cx="4.5" cy="12" r="1.4" fill="currentColor"/><circle cx="4.5" cy="17.5" r="1.4" fill="currentColor"/>`,
  shop: `<path d="M4 8 H20 L18.6 19.2 A2 2 0 0 1 16.6 21 H7.4 A2 2 0 0 1 5.4 19.2 Z" stroke="currentColor" stroke-width="2" stroke-linejoin="round" fill="none"/><path d="M8.5 8 V6.8 A3.5 3.5 0 0 1 15.5 6.8 V8" stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none"/><path d="M9 12 V15.5 M15 12 V15.5" stroke="currentColor" stroke-width="2" stroke-linecap="round" opacity=".55"/>`,
  evolution: `<circle cx="12" cy="4.6" r="2.3" fill="currentColor"/><circle cx="12" cy="12" r="2.3" fill="currentColor"/><circle cx="5.4" cy="19.4" r="2.3" fill="currentColor"/><circle cx="18.6" cy="19.4" r="2.3" fill="currentColor"/><path d="M12 7 V9.6 M10.3 13.7 L6.9 17.6 M13.7 13.7 L17.1 17.6" stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none"/>`,
  sparkle: `<path d="M12 2.4 L14.2 9.8 L21.6 12 L14.2 14.2 L12 21.6 L9.8 14.2 L2.4 12 L9.8 9.8 Z" fill="currentColor"/><circle cx="19.2" cy="4.8" r="1.4" fill="currentColor" opacity=".75"/>`,
};

export function itemGlyph(tier) {
  return S(ITEM_GLYPHS[tier] || ITEM_GLYPHS[1], 'item-svg');
}

export function generatorGlyph() {
  return S(GENERATOR_GLYPH, 'item-svg gen-svg');
}

export function brainGlyph() {
  return S(BRAIN_GLYPH, 'brain-svg');
}

export function uiIcon(name) {
  const inner = UI[name] || '';
  return `<svg class="ui-ico" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">${inner}</svg>`;
}

export const ITEM_ICON_COUNT = Object.keys(ITEM_GLYPHS).length;
