/**
 * Векторные иконки «НейроЭволюции» (inline SVG; предметы — viewBox 48×48, UI — 24×24).
 * Стиль «ретро-лаборатория»: плотный контур currentColor, полупрозрачная заливка,
 * без неоновых градиентов — иконки наследуют цвет плитки/панели и читаются на 4K.
 */

const S = (inner, cls = 'ico') =>
  `<svg class="${cls}" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">${inner}</svg>`;

const L = 'stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"';
const LM = 'stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"';
const F = 'fill="currentColor" fill-opacity=".16"';

/** Глифы предметов основной цепочки (1–12). */
const ITEM_GLYPHS = {
  // 1. Бит — капсула с «01»
  1: `<rect x="5" y="13" width="38" height="22" rx="6" ${F} ${L}/>
      <ellipse cx="16.5" cy="24" rx="4.4" ry="6.2" ${L} stroke-width="2.6"/>
      <path d="M29.5 18.2 L33 15.6 V32 M29 32 H37.5" ${L} stroke-width="2.6"/>
      <path d="M5 20 H2.6 M5 28 H2.6 M43 20 H45.4 M43 28 H45.4" ${LM}/>`,
  // 2. Транзистор — корпус с тремя ножками
  2: `<circle cx="24" cy="16" r="9.5" ${F} ${L}/>
      <path d="M20 15.4 C22 13.2 26 13.2 28 15.4" ${L} stroke-width="2.2"/>
      <path d="M24 25.5 V40 M15.8 24.8 L12.4 38.6 M32.2 24.8 L35.6 38.6" ${LM}/>
      <circle cx="24" cy="41.5" r="2.2" fill="currentColor"/>
      <circle cx="12" cy="40.2" r="2.2" fill="currentColor"/>
      <circle cx="36" cy="40.2" r="2.2" fill="currentColor"/>`,
  // 3. Логический вентиль (AND)
  3: `<path d="M9 12 H22 A12 12 0 0 1 22 36 H9 Z" ${F} ${L}/>
      <path d="M3 18 H9 M3 30 H9 M34 24 H41" ${L}/>
      <circle cx="4" cy="18" r="1.8" fill="currentColor"/>
      <circle cx="4" cy="30" r="1.8" fill="currentColor"/>
      <circle cx="43" cy="24" r="2" fill="currentColor"/>
      <path d="M16 18.5 V29.5" ${LM} opacity=".55"/>`,
  // 4. Микросхема — кристалл с выводами
  4: `<rect x="12" y="12" width="24" height="24" rx="5" ${F} ${L}/>
      <rect x="18" y="18" width="12" height="12" rx="2.5" ${LM}/>
      <circle cx="24" cy="24" r="2.2" fill="currentColor"/>
      <path d="M17 12 V5.5 M24 12 V5.5 M31 12 V5.5 M17 36 V42.5 M24 36 V42.5 M31 36 V42.5 M12 17 H5.5 M12 24 H5.5 M12 31 H5.5 M36 17 H42.5 M36 24 H42.5 M36 31 H42.5" ${LM}/>`,
  // 5. Процессор — корпус с ядром и контактами
  5: `<rect x="12.5" y="12.5" width="23" height="23" rx="5" ${F} ${L}/>
      <rect x="18" y="18" width="12" height="12" rx="2.5" ${LM}/>
      <circle cx="21.3" cy="21.3" r="1.4" fill="currentColor"/>
      <circle cx="26.7" cy="21.3" r="1.4" fill="currentColor"/>
      <circle cx="21.3" cy="26.7" r="1.4" fill="currentColor"/>
      <circle cx="26.7" cy="26.7" r="1.4" fill="currentColor"/>
      <path d="M17.5 12.5 V6 M24 12.5 V6 M30.5 12.5 V6 M17.5 35.5 V42 M24 35.5 V42 M30.5 35.5 V42 M12.5 17.5 H6 M12.5 24 H6 M12.5 30.5 H6 M35.5 17.5 H42 M35.5 24 H42 M35.5 30.5 H42" ${LM}/>`,
  // 6. Нейрон — тело с ядром и отростками
  6: `<circle cx="24" cy="24" r="7.4" ${F} ${L}/>
      <circle cx="24" cy="24" r="2.6" fill="currentColor"/>
      <path d="M17.8 20.2 C13.5 18.6 11.5 14 8 12.5 M15.8 26 C11 26.5 8.5 30 5 31 M19.6 30.2 C17.5 34.4 14.5 36.2 13 40.5 M28.2 19.8 C31 15 34.5 13.6 37 9.5 M30.4 25.2 C35 25 38.5 22 42.5 22 M28.6 30 C31.5 33.2 33 36.8 36.8 39" ${LM}/>
      <circle cx="8" cy="12.5" r="2" fill="currentColor"/>
      <circle cx="5" cy="31" r="2" fill="currentColor"/>
      <circle cx="13" cy="40.5" r="2" fill="currentColor"/>
      <circle cx="37" cy="9.5" r="2" fill="currentColor"/>
      <circle cx="42.5" cy="22" r="2" fill="currentColor"/>
      <circle cx="36.8" cy="39" r="2" fill="currentColor"/>`,
  // 7. Нейросеть — три слоя узлов
  7: `<g stroke="currentColor" stroke-width="1.7" opacity=".65">
        <path d="M10 12 L24 10 M10 12 L24 24 M10 12 L24 38 M10 24 L24 10 M10 24 L24 24 M10 24 L24 38 M10 36 L24 10 M10 36 L24 24 M10 36 L24 38"/>
        <path d="M24 10 L39 17 M24 10 L39 31 M24 24 L39 17 M24 24 L39 31 M24 38 L39 17 M24 38 L39 31"/>
      </g>
      <g fill="currentColor">
        <circle cx="10" cy="12" r="3.4"/><circle cx="10" cy="24" r="3.4"/><circle cx="10" cy="36" r="3.4"/>
        <circle cx="24" cy="10" r="3.6"/><circle cx="24" cy="24" r="3.6"/><circle cx="24" cy="38" r="3.6"/>
        <circle cx="39" cy="17" r="3.8"/><circle cx="39" cy="31" r="3.8"/>
      </g>`,
  // 8. Языковая модель — облачко диалога и искра
  8: `<path d="M8 10 H35 A4.5 4.5 0 0 1 39.5 14.5 V29 A4.5 4.5 0 0 1 35 33.5 H22 L13 41.5 V33.5 H8 A4.5 4.5 0 0 1 3.5 29 V14.5 A4.5 4.5 0 0 1 8 10 Z" ${F} ${L}/>
      <path d="M10.5 18 H29 M10.5 25 H23" ${L} stroke-width="2.6"/>
      <path d="M39.5 3.5 L41 7.3 L44.8 8.8 L41 10.3 L39.5 14.1 L38 10.3 L34.2 8.8 L38 7.3 Z" fill="currentColor"/>`,
  // 9. Мультимодальный ИИ — диаграмма Венна
  9: `<g ${F} ${LM}>
        <circle cx="24" cy="16.5" r="8.6"/><circle cx="16.8" cy="29" r="8.6"/><circle cx="31.2" cy="29" r="8.6"/>
      </g>
      <path d="M24 21.2 L27.4 24.6 L24 28 L20.6 24.6 Z" fill="currentColor"/>
      <circle cx="24" cy="8.5" r="1.6" fill="currentColor"/>
      <circle cx="10" cy="33.5" r="1.6" fill="currentColor"/>
      <circle cx="38" cy="33.5" r="1.6" fill="currentColor"/>`,
  // 10. Автономный агент — робот
  10: `<rect x="10" y="17" width="28" height="22" rx="8" ${F} ${L}/>
       <path d="M24 17 V10" ${L}/><circle cx="24" cy="7.6" r="2.8" fill="currentColor"/>
       <circle cx="18.4" cy="25.6" r="3" fill="currentColor"/><circle cx="29.6" cy="25.6" r="3" fill="currentColor"/>
       <path d="M18.5 32.5 H29.5" ${L} stroke-width="2.4"/>
       <rect x="5" y="22.5" width="4.5" height="9" rx="2" fill="currentColor"/>
       <rect x="38.5" y="22.5" width="4.5" height="9" rx="2" fill="currentColor"/>`,
  // 11. Сверхразум — мозг с лучами
  11: `<path d="M17 6 V9.5 M24 4.5 V8.5 M31 6 V9.5" ${LM}/>
       <path d="M24 13 C19.5 8.5 11 10 10.5 16.5 C6 18.5 6 25.5 10.5 27.5 C10 33.5 16.5 37.5 21 34.5 C22 36.5 26 36.5 27 34.5 C31.5 37.5 38 33.5 37.5 27.5 C42 25.5 42 18.5 37.5 16.5 C37 10 28.5 8.5 24 13 Z" ${F} ${L}/>
       <path d="M24 13 V34.5" ${LM}/>
       <path d="M17.6 17.6 C14.6 20.6 15.6 24 18.6 25 M30.4 17.6 C33.4 20.6 32.4 24 29.4 25 M15.5 29.2 C17.5 31.2 20 31.2 22 29.2 M32.5 29.2 C30.5 31.2 28 31.2 26 29.2" ${LM} stroke-width="2.1"/>
       <circle cx="24" cy="24" r="1.8" fill="currentColor"/>`,
  // 12. Сингулярность — диск и тёмное ядро
  12: `<ellipse cx="24" cy="24" rx="20" ry="7.2" transform="rotate(-20 24 24)" ${LM} opacity=".85"/>
       <circle cx="24" cy="24" r="12.5" ${F} ${LM}/>
       <circle cx="24" cy="24" r="8.4" fill="currentColor"/>
       <path d="M8.5 31.5 C15 30 33 24.5 39.5 16.5" ${L} stroke-width="2.6"/>
       <circle cx="7.5" cy="9.5" r="1.5" fill="currentColor"/><circle cx="41.5" cy="38" r="1.5" fill="currentColor"/>
       <circle cx="40.5" cy="8" r="1.2" fill="currentColor"/><circle cx="7" cy="38.5" r="1.2" fill="currentColor"/>`,
};

/** Дата-центр (генератор) — приборная стойка. */
const GENERATOR_GLYPH = `<rect x="12" y="6" width="24" height="36" rx="5" ${F} ${L}/>
  <path d="M12 18 H36 M12 30 H36" ${L} stroke-width="2.2"/>
  <circle cx="18" cy="12" r="2" fill="currentColor"/><circle cx="18" cy="24" r="2" fill="currentColor"/><circle cx="18" cy="36" r="2" fill="currentColor"/>
  <path d="M23 12 H30 M23 36 H30" ${LM}/>
  <path d="M29.5 21.5 L25.5 25.2 H28.4 L26.2 28.7" ${LM} stroke-width="2"/>`;

/** ИИ-мозг (крупная иконка для панели и модалок). */
const BRAIN_GLYPH = `<path d="M24 12 C20 7.5 11.5 9 11 15.5 C6.5 17.5 6.5 24.5 10.5 26.5 C10 32.5 16.5 36.5 21 33.5 C22 35.7 26 35.7 27 33.5 C31.5 36.5 38 32.5 37.5 26.5 C41.5 24.5 41.5 17.5 37 15.5 C36.5 9 28 7.5 24 12 Z" ${F} ${L}/>
  <path d="M24 12 V33.5" ${LM}/>
  <path d="M17.6 16.6 C14.6 19.6 15.6 23 18.6 24 M30.4 16.6 C33.4 19.6 32.4 23 29.4 24 M15.5 28.2 C17.5 30.2 20 30.2 22 28.2 M32.5 28.2 C30.5 30.2 28 30.2 26 28.2" ${LM} stroke-width="2.1"/>
  <circle cx="19" cy="21.5" r="1.4" fill="currentColor"/><circle cx="29" cy="21.5" r="1.4" fill="currentColor"/>`;

/** Мелкие UI-иконки (viewBox 24×24). */
const UI = {
  coin: `<circle cx="12" cy="12" r="9.2" fill="currentColor" fill-opacity=".14"/><circle cx="12" cy="12" r="8.4" stroke="currentColor" stroke-width="2"/><path d="M12 7.2 L14.3 12 L12 16.8 L9.7 12 Z" fill="currentColor"/>`,
  bolt: `<path d="M13.2 2 L4.8 13.4 H10.8 L9.6 22 L18.6 10.2 H12.6 Z" fill="currentColor"/>`,
  ad: `<rect x="2.5" y="4.5" width="19" height="15" rx="3.5" stroke="currentColor" stroke-width="2"/><path d="M10 8.6 L15.6 12 L10 15.4 Z" fill="currentColor"/>`,
  soundOn: `<path d="M4 9.5 H7.5 L12 6 V18 L7.5 14.5 H4 Z" fill="currentColor"/><path d="M15.5 9 C17 10.7 17 13.3 15.5 15 M18 6.5 C21.5 9.7 21.5 14.3 18 17.5" stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none"/>`,
  soundOff: `<path d="M4 9.5 H7.5 L12 6 V18 L7.5 14.5 H4 Z" fill="currentColor"/><path d="M15.5 9.5 L20.5 14.5 M20.5 9.5 L15.5 14.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>`,
  help: `<circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="2"/><path d="M9.4 9.4 C9.6 7.4 11 6.4 12.5 6.5 C14.3 6.6 15.4 7.9 15.2 9.4 C15 11.1 13 11.6 12.4 13.2 V14" stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none"/><circle cx="12.3" cy="17.2" r="1.3" fill="currentColor"/>`,
  trophy: `<path d="M7 4 H17 V10 C17 13.3 14.8 15.5 12 15.5 C9.2 15.5 7 13.3 7 10 Z" stroke="currentColor" stroke-width="2" fill="currentColor" fill-opacity=".14"/><path d="M7 6 H4 V8.5 C4 10.5 5.5 11.5 7.3 11.5 M17 6 H20 V8.5 C20 10.5 18.5 11.5 16.7 11.5 M12 15.5 V19 M8.5 20 H15.5" stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none"/>`,
  close: `<path d="M6 6 L18 18 M18 6 L6 18" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>`,
  refresh: `<path d="M19 12 A7 7 0 1 1 16.5 6.5 M17 3 V7 H13" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`,
  lock: `<rect x="5.5" y="10.5" width="13" height="9.5" rx="2.5" stroke="currentColor" stroke-width="2" fill="currentColor" fill-opacity=".14"/><path d="M8.5 10.5 V8 A3.5 3.5 0 0 1 15.5 8 V10.5" stroke="currentColor" stroke-width="2" fill="none"/>`,
  star: `<path d="M12 2.8 L14.7 8.6 L21 9.4 L16.4 13.8 L17.6 20.2 L12 17.1 L6.4 20.2 L7.6 13.8 L3 9.4 L9.3 8.6 Z" fill="currentColor"/>`,
  check: `<path d="M5 12.5 L10 17.5 L19 7" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`,
  plus: `<path d="M12 5 V19 M5 12 H19" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>`,
  clock: `<circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="2" fill="none"/><path d="M12 7 V12 L15.5 14" stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none"/>`,
  arrowUp: `<path d="M12 19 V5 M6 11 L12 5 L18 11" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`,
  gift: `<rect x="3.5" y="9" width="17" height="4" rx="1.2" stroke="currentColor" stroke-width="2" fill="currentColor" fill-opacity=".14"/><path d="M5 13 V20 H19 V13 M12 9 V20 M12 9 C9 9 7 7.8 7 6.2 C7 4.8 8.2 4 9.4 4.4 C10.8 4.9 12 7 12 9 Z M12 9 C15 9 17 7.8 17 6.2 C17 4.8 15.8 4 14.6 4.4 C13.2 4.9 12 7 12 9 Z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`,
  info: `<circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="2" fill="none"/><path d="M12 11 V17" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><circle cx="12" cy="7.6" r="1.3" fill="currentColor"/>`,
  list: `<path d="M8 6.5 H20 M8 12 H20 M8 17.5 H20" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><circle cx="4.5" cy="6.5" r="1.4" fill="currentColor"/><circle cx="4.5" cy="12" r="1.4" fill="currentColor"/><circle cx="4.5" cy="17.5" r="1.4" fill="currentColor"/>`,
  shop: `<path d="M4 8 H20 L18.6 19.2 A2 2 0 0 1 16.6 21 H7.4 A2 2 0 0 1 5.4 19.2 Z" stroke="currentColor" stroke-width="2" stroke-linejoin="round" fill="currentColor" fill-opacity=".12"/><path d="M8.5 8 V6.8 A3.5 3.5 0 0 1 15.5 6.8 V8" stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none"/><path d="M9 12 V15.5 M15 12 V15.5" stroke="currentColor" stroke-width="2" stroke-linecap="round" opacity=".55"/>`,
  evolution: `<circle cx="12" cy="4.6" r="2.3" fill="currentColor"/><circle cx="12" cy="12" r="2.3" fill="currentColor"/><circle cx="5.4" cy="19.4" r="2.3" fill="currentColor"/><circle cx="18.6" cy="19.4" r="2.3" fill="currentColor"/><path d="M12 7 V9.6 M10.3 13.7 L6.9 17.6 M13.7 13.7 L17.1 17.6" stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none"/>`,
  sparkle: `<path d="M12 2.4 L14.2 9.8 L21.6 12 L14.2 14.2 L12 21.6 L9.8 14.2 L2.4 12 L9.8 9.8 Z" fill="currentColor"/><circle cx="19.2" cy="4.8" r="1.4" fill="currentColor" opacity=".75"/>`,
  chart: `<path d="M4 4 V20 H21" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" fill="none"/><rect x="7" y="12.5" width="3.2" height="5" rx="1" fill="currentColor"/><rect x="12" y="9" width="3.2" height="8.5" rx="1" fill="currentColor"/><rect x="17" y="5.5" width="3.2" height="12" rx="1" fill="currentColor"/>`,
  award: `<circle cx="12" cy="8.6" r="5.6" stroke="currentColor" stroke-width="2" fill="currentColor" fill-opacity=".14"/><circle cx="12" cy="8.6" r="2.1" fill="currentColor"/><path d="M8.4 13.4 L6.6 21 L12 18.4 L17.4 21 L15.6 13.4" stroke="currentColor" stroke-width="2" stroke-linejoin="round" fill="none"/>`,
  flame: `<path d="M12.4 2.6 C12.8 6 8.8 7.4 8.8 11.8 A4.6 4.6 0 0 0 13.4 16.4 C15 16.4 16.2 15.7 17 14.7 C16.6 16.2 15.7 17.3 14.5 18.1 C15.2 15.4 14.6 12.1 12.4 9.9 C12.4 11 11.6 11.8 10.8 12.3 C11.2 9.4 10.6 5.8 12.4 2.6 Z" fill="currentColor"/><path d="M12 21.6 C7.8 21.6 4.6 18.6 4.6 14.4 C4.6 12.4 5.2 10.9 6.2 9.6" stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none"/><path d="M19.8 9.6 C20.6 10.9 21.2 12.6 21.2 14.4 C21.2 18.6 18 21.6 13.8 21.6" stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none"/>`,
  calendar: `<rect x="3.5" y="5" width="17" height="15.5" rx="3" stroke="currentColor" stroke-width="2" fill="currentColor" fill-opacity=".12"/><path d="M3.5 10 H20.5 M8 3 V6.5 M16 3 V6.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="8" cy="14" r="1.3" fill="currentColor"/><circle cx="12" cy="14" r="1.3" fill="currentColor"/><circle cx="16" cy="14" r="1.3" fill="currentColor"/><circle cx="8" cy="17.4" r="1.3" fill="currentColor"/><circle cx="12" cy="17.4" r="1.3" fill="currentColor"/>`,
  core: `<circle cx="12" cy="12" r="2.6" fill="currentColor"/><ellipse cx="12" cy="12" rx="9" ry="3.8" stroke="currentColor" stroke-width="1.9" fill="none"/><ellipse cx="12" cy="12" rx="9" ry="3.8" transform="rotate(60 12 12)" stroke="currentColor" stroke-width="1.9" fill="none"/><ellipse cx="12" cy="12" rx="9" ry="3.8" transform="rotate(-60 12 12)" stroke="currentColor" stroke-width="1.9" fill="none"/>`,
  prestige: `<path d="M20 12 A8 8 0 1 1 17.6 6.3 M20 4 V8.5 H15.5" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" fill="none"/><path d="M12 8.2 L13.3 10.8 L16.2 11.2 L14.1 13.2 L14.6 16 L12 14.6 L9.4 16 L9.9 13.2 L7.8 11.2 L10.7 10.8 Z" fill="currentColor"/>`,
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
