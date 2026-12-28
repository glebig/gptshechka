/**
 * Векторные иконки «НейроЭволюции» (inline SVG; предметы — viewBox 48×48, UI — 24×24).
 * Стиль «Бумажный НИИ»: заливка-силуэт, чернильный контур 2 px, 2–3 плоских цвета,
 * штриховка 45° для энергии; без градиентов, свечений и полупрозрачных заливок.
 */

const INK = '#2b2620';
const PAPER = '#faf5e6';
const PAPER_D = '#f2ead8';
const RED = '#b3402a';
const BLUE = '#2f5d8a';
const GREEN = '#3e7a4e';
const MARK = '#e8b23a';

const S = (inner, cls = 'ico') =>
  `<svg class="${cls}" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">${inner}</svg>`;

/** Контур 2 px, скруглённые стыки. */
const K = `stroke="${INK}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"`;
/** Штриховка 45°. */
const H = `stroke="${INK}" stroke-width="1.4" stroke-linecap="round"`;
const U = 'stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"';

/** Глифы предметов основной цепочки (1–12). */
const ITEM_GLYPHS = {
  // 1. Бит — перфокарта с «1» и штриховкой
  1: `<rect x="5" y="11" width="38" height="26" rx="1" fill="${PAPER}" ${K}/>
      <path d="M5 17 H43" stroke="${INK}" stroke-width="2"/>
      <circle cx="9" cy="14" r="1.2" fill="${INK}"/><circle cx="39" cy="14" r="1.2" fill="${INK}"/>
      <circle cx="16" cy="25.5" r="4.2" fill="none" stroke="${INK}" stroke-width="2.2"/>
      <path d="M27.5 21 L30.5 19 V32 M27.5 32 H33.5" fill="none" stroke="${INK}" stroke-width="2.4"/>
      <path d="M33 30 L40 23 M36 32.5 L41.5 27" fill="none" ${H}/>
      <path d="M10 32.5 H21" fill="none" ${H}/>`,
  // 2. Транзистор — корпус-«шапка» и три ножки
  2: `<path d="M14 26 A10 10 0 0 1 34 26 V31 H14 Z" fill="${MARK}" ${K}/>
      <path d="M18 23 L25 16 M23 25 L29 19" fill="none" ${H}/>
      <path d="M18 31 V40 M24 31 V42 M30 31 V40" fill="none" stroke="${INK}" stroke-width="2.2"/>
      <circle cx="18" cy="41" r="2.2" fill="${INK}"/><circle cx="24" cy="43" r="2.2" fill="${INK}"/><circle cx="30" cy="41" r="2.2" fill="${INK}"/>
      <path d="M14 37 H34" fill="none" stroke="${INK}" stroke-width="1.4" stroke-dasharray="2 3"/>`,
  // 3. Логический вентиль (AND) — D-образный силуэт
  3: `<path d="M10 12 H23 A12 12 0 0 1 23 36 H10 Z" fill="${PAPER}" ${K}/>
      <path d="M14 24.5 H21 M21 24.5 L38 24.5" fill="none" stroke="${INK}" stroke-width="2"/>
      <path d="M3 17 H10 M3 31 H10" fill="none" stroke="${INK}" stroke-width="2.2"/>
      <circle cx="3" cy="17" r="2" fill="${MARK}" ${K}/>
      <circle cx="3" cy="31" r="2" fill="${MARK}" ${K}/>
      <circle cx="41" cy="24.5" r="2.6" fill="${MARK}" ${K}/>
      <path d="M14 29 L19 24 M17 32 L22 27" fill="none" ${H}/>`,
  // 4. Микросхема — корпус с выводами и кристаллом
  4: `<rect x="12" y="12" width="24" height="24" rx="1" fill="${PAPER}" ${K}/>
      <rect x="18" y="18" width="12" height="12" rx="1" fill="${MARK}" ${K}/>
      <path d="M17 12 V6 M24 12 V6 M31 12 V6 M17 36 V42 M24 36 V42 M31 36 V42 M12 17 H6 M12 24 H6 M12 31 H6 M36 17 H42 M36 24 H42 M36 31 H42" fill="none" stroke="${INK}" stroke-width="2"/>
      <path d="M19.5 24 L24 19.5 M24 28.5 L28.5 24" fill="none" ${H}/>
      <circle cx="24" cy="24" r="1.8" fill="${INK}"/>`,
  // 5. Процессор — синий корпус, ядро и контакты
  5: `<rect x="12" y="12" width="24" height="24" rx="1" fill="${BLUE}" ${K}/>
      <rect x="18" y="18" width="12" height="12" rx="1" fill="${PAPER}" ${K}/>
      <circle cx="21.5" cy="21.5" r="1.5" fill="${INK}"/><circle cx="26.5" cy="21.5" r="1.5" fill="${INK}"/>
      <circle cx="21.5" cy="26.5" r="1.5" fill="${INK}"/><circle cx="26.5" cy="26.5" r="1.5" fill="${INK}"/>
      <path d="M17 12 V6 M24 12 V6 M31 12 V6 M17 36 V42 M24 36 V42 M31 36 V42 M12 17 H6 M12 24 H6 M12 31 H6 M36 17 H42 M36 24 H42 M36 31 H42" fill="none" stroke="${INK}" stroke-width="2.2"/>
      <path d="M14 17 L17 14 M14 22 L19 17" fill="none" stroke="${PAPER}" stroke-width="1.3"/>`,
  // 6. Нейрон — тело с ядром и отростками
  6: `<path d="M17 19 C13 17 11 13 8 11 M15 26 C10 26 8 29 5 30 M19 31 C17 35 14 37 13 41 M28 19 C31 15 34 14 37 10 M31 25 C35 25 38 22 42 22 M28 31 C31 34 33 37 37 39" fill="none" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/>
      <circle cx="8" cy="11" r="2.6" fill="${BLUE}" ${K}/><circle cx="5" cy="30" r="2.6" fill="${BLUE}" ${K}/>
      <circle cx="13" cy="41" r="2.6" fill="${BLUE}" ${K}/><circle cx="37" cy="10" r="2.6" fill="${BLUE}" ${K}/>
      <circle cx="42" cy="22" r="2.6" fill="${BLUE}" ${K}/><circle cx="37" cy="39" r="2.6" fill="${BLUE}" ${K}/>
      <circle cx="24" cy="25" r="9.5" fill="${BLUE}" ${K}/>
      <circle cx="24" cy="25" r="4.2" fill="${MARK}" ${K}/>
      <path d="M18.5 21 L21 18.5 M19 29.5 L21.5 27" fill="none" stroke="${PAPER}" stroke-width="1.4"/>`,
  // 7. Нейросеть — три слоя узлов
  7: `<path d="M11 13 L24 10 M11 13 L24 24 M11 13 L24 38 M11 24 L24 10 M11 24 L24 24 M11 24 L24 38 M11 35 L24 10 M11 35 L24 24 M11 35 L24 38 M24 10 L38 17 M24 10 L38 31 M24 24 L38 17 M24 24 L38 31 M24 38 L38 17 M24 38 L38 31" fill="none" stroke="${INK}" stroke-width="1.6"/>
      <g fill="${PAPER}" ${K}><circle cx="11" cy="13" r="4"/><circle cx="11" cy="24" r="4"/><circle cx="11" cy="35" r="4"/></g>
      <g fill="${BLUE}" ${K}><circle cx="24" cy="10" r="4.2"/><circle cx="24" cy="24" r="4.2"/><circle cx="24" cy="38" r="4.2"/></g>
      <g fill="${MARK}" ${K}><circle cx="38" cy="17" r="4.4"/><circle cx="38" cy="31" r="4.4"/></g>
      <path d="M22 22 L24 20 M22 36 L24 34" fill="none" stroke="${PAPER}" stroke-width="1.3"/>`,
  // 8. Языковая модель — синее облако диалога с курсором и искрой
  8: `<path d="M8 9 H37 A4 4 0 0 1 41 13 V29 A4 4 0 0 1 37 33 H22 L12 41 V33 H8 A4 4 0 0 1 4 29 V13 A4 4 0 0 1 8 9 Z" fill="${BLUE}" ${K}/>
      <path d="M10 16 H30 M10 22 H24" fill="none" stroke="${PAPER}" stroke-width="2.4" stroke-linecap="round"/>
      <rect x="27" y="19.5" width="5" height="5" fill="${MARK}" stroke="${INK}" stroke-width="1.6"/>
      <path d="M31 30 L38 26 M33 32 L40 28" fill="none" stroke="${PAPER}" stroke-width="1.3"/>
      <path d="M39 4 L40.4 7.6 L44 9 L40.4 10.4 L39 14 L37.6 10.4 L34 9 L37.6 7.6 Z" fill="${MARK}" ${K}/>`,
  // 9. Мультимодальный ИИ — три модальности (красный/жёлтый/синий) с общей связью
  9: `<path d="M24 22 V25 M18 31 L15 34 M30 31 L33 34" fill="none" stroke="${INK}" stroke-width="2.2"/>
      <circle cx="24" cy="15" r="8.5" fill="${RED}" ${K}/>
      <circle cx="15" cy="32" r="7.5" fill="${MARK}" ${K}/>
      <circle cx="33" cy="32" r="7.5" fill="${BLUE}" ${K}/>
      <circle cx="24" cy="15" r="3" fill="${PAPER}" ${K}/>
      <path d="M12 35 L15 32 L18 35 L15 38 Z" fill="${INK}"/>
      <path d="M30 32 H36 M33 29 V35" fill="none" stroke="${PAPER}" stroke-width="2"/>`,
  // 10. Автономный агент — красно-жёлтый робот
  10: `<path d="M24 14 V8" fill="none" stroke="${INK}" stroke-width="2.2"/>
       <circle cx="24" cy="6.5" r="3" fill="${MARK}" ${K}/>
       <rect x="8" y="14" width="32" height="24" rx="4" fill="${RED}" ${K}/>
       <rect x="4" y="22" width="5" height="10" rx="1" fill="${MARK}" ${K}/>
       <rect x="39" y="22" width="5" height="10" rx="1" fill="${MARK}" ${K}/>
       <circle cx="18" cy="25" r="4.6" fill="${PAPER}" ${K}/><circle cx="30" cy="25" r="4.6" fill="${PAPER}" ${K}/>
       <circle cx="18" cy="25" r="2" fill="${INK}"/><circle cx="30" cy="25" r="2" fill="${INK}"/>
       <path d="M18 33 H30" fill="none" stroke="${PAPER}" stroke-width="2.6" stroke-linecap="round"/>
       <path d="M12 18 L16 15 M13 21 L18 17" fill="none" stroke="${INK}" stroke-width="1.3"/>`,
  // 11. Сверхразум — красный мозг с лучами
  11: `<path d="M17 5 V9 M24 3.5 V8 M31 5 V9" fill="none" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/>
       <path d="M24 13 C20 8.5 11.5 10 11 16.5 C6.5 18.5 6.5 25.5 10.5 27.5 C10 33.5 16.5 37.5 21 34.5 C22 36.5 24 36 24 34 Z" fill="${RED}" ${K}/>
       <path d="M24 13 C28 8.5 36.5 10 37 16.5 C41.5 18.5 41.5 25.5 37.5 27.5 C38 33.5 31.5 37.5 27 34.5 C26 36.5 24 36 24 34 Z" fill="${MARK}" ${K}/>
       <path d="M24 13 V34" fill="none" stroke="${INK}" stroke-width="2"/>
       <path d="M17 20 C14.5 22.5 15.5 25.5 18 26 M31 20 C33.5 22.5 32.5 25.5 30 26" fill="none" stroke="${INK}" stroke-width="1.6"/>
       <circle cx="19.5" cy="30.5" r="1.8" fill="${INK}"/><circle cx="28.5" cy="30.5" r="1.8" fill="${INK}"/>`,
  // 12. Сингулярность — двойной круглый штамп с орбитой
  12: `<circle cx="24" cy="24" r="19" fill="${PAPER}" ${K}/>
       <circle cx="24" cy="24" r="15.5" fill="none" stroke="${RED}" stroke-width="2.6"/>
       <circle cx="24" cy="24" r="8.5" fill="${INK}"/>
       <circle cx="24" cy="24" r="3.4" fill="${MARK}"/>
       <ellipse cx="24" cy="24" rx="19" ry="7" transform="rotate(-24 24 24)" fill="none" stroke="${INK}" stroke-width="1.8"/>
       <circle cx="8.5" cy="31" r="2.6" fill="${MARK}" ${K}/>
       <path d="M13 13 L17 10 M30 38 L35 35" fill="none" stroke="${RED}" stroke-width="1.6"/>`,
};

/** Дата-центр (генератор) — приборная стойка. */
const GENERATOR_GLYPH = `<rect x="10" y="5" width="28" height="38" rx="1" fill="${PAPER}" ${K}/>
  <rect x="13" y="8" width="22" height="9" fill="${BLUE}" stroke="${INK}" stroke-width="1.6"/>
  <circle cx="17" cy="12.5" r="1.8" fill="${MARK}"/><path d="M22 10.5 H31 M22 14.5 H28" fill="none" stroke="${PAPER}" stroke-width="1.6"/>
  <rect x="13" y="19" width="22" height="9" fill="${PAPER}" stroke="${INK}" stroke-width="1.6"/>
  <path d="M17 26 L25 20 M21 27 L29 21 M26 27 L32 22" fill="none" stroke="${INK}" stroke-width="1.3"/>
  <rect x="13" y="30" width="22" height="9" fill="${MARK}" stroke="${INK}" stroke-width="1.6"/>
  <path d="M25.5 32 L21 35.5 H24 L22.5 37.8 L27 34.4 H24 Z" fill="${INK}"/>
  <circle cx="16.5" cy="37.5" r="1.4" fill="${RED}"/>
  <path d="M7 43 H41" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linecap="round"/>`;

/** ИИ-мозг — двухцветный силуэт с чернильным контуром. */
const BRAIN_GLYPH = `<path d="M24 12 C20 7.5 11.5 9 11 15.5 C6.5 17.5 6.5 24.5 10.5 26.5 C10 32.5 16.5 36.5 21 33.5 C22 35.7 24 35.4 24 33 Z" fill="${MARK}" ${K}/>
  <path d="M24 12 C28 7.5 36.5 9 37 15.5 C41.5 17.5 41.5 24.5 37.5 26.5 C38 32.5 31.5 36.5 27 33.5 C26 35.7 24 35.4 24 33 Z" fill="${BLUE}" ${K}/>
  <path d="M24 12 V33.5" fill="none" stroke="${INK}" stroke-width="2"/>
  <path d="M17 19 C14.5 21.5 15.5 24.5 18 25 M31 19 C33.5 21.5 32.5 24.5 30 25 M15 29 C17 31 19.5 31 21.5 29 M33 29 C31 31 28.5 31 26.5 29" fill="none" stroke="${INK}" stroke-width="1.7" stroke-linecap="round"/>
  <circle cx="18.5" cy="17" r="1.6" fill="${INK}"/><circle cx="29.5" cy="17" r="1.6" fill="${INK}"/>`;

/** Мелкие UI-иконки (viewBox 24×24): силуэт + контур 2 px + плоские акценты. */
const UI = {
  coin: `<circle cx="12" cy="12" r="9" fill="${MARK}" ${U}/><path d="M12 6.6 L14.6 12 L12 17.4 L9.4 12 Z" fill="currentColor"/>`,
  bolt: `<path d="M13.4 2 L4.6 13.6 H10.6 L9.4 22 L19.4 9.8 H12.8 Z" fill="${BLUE}" ${U}/><path d="M11.4 7.4 L8.4 11.4 M13.6 12.8 L10.8 16.4" fill="none" stroke="${INK}" stroke-width="1.3" stroke-linecap="round"/>`,
  ad: `<rect x="2.5" y="4.5" width="19" height="15" rx="1" fill="${MARK}" ${U}/><path d="M10 8.4 L15.8 12 L10 15.6 Z" fill="currentColor"/>`,
  soundOn: `<path d="M3.5 9.5 H7.2 L12 6 V18 L7.2 14.5 H3.5 Z" fill="currentColor" ${U}/><path d="M15.5 9 C17 10.7 17 13.3 15.5 15 M18 6.5 C21.5 9.7 21.5 14.3 18 17.5" fill="none" ${U}/>`,
  soundOff: `<path d="M3.5 9.5 H7.2 L12 6 V18 L7.2 14.5 H3.5 Z" fill="currentColor" ${U}/><path d="M15.5 9.5 L20.5 14.5 M20.5 9.5 L15.5 14.5" fill="none" ${U}/>`,
  help: `<circle cx="12" cy="12" r="9" fill="${MARK}" ${U}/><path d="M9.2 9.4 C9.4 7.4 10.8 6.4 12.4 6.5 C14.2 6.6 15.3 7.9 15.1 9.4 C14.9 11.1 12.9 11.6 12.3 13.2 V14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><circle cx="12.3" cy="17.4" r="1.4" fill="currentColor"/>`,
  trophy: `<path d="M7 4 H17 V10 C17 13.3 14.8 15.5 12 15.5 C9.2 15.5 7 13.3 7 10 Z" fill="${MARK}" ${U}/><path d="M7 6 H4 V8.5 C4 10.5 5.5 11.5 7.3 11.5 M17 6 H20 V8.5 C20 10.5 18.5 11.5 16.7 11.5" fill="none" ${U}/><path d="M12 15.5 V19 M8 20.5 H16" fill="none" ${U}/>`,
  close: `<path d="M6 6 L18 18 M18 6 L6 18" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"/>`,
  refresh: `<path d="M19.5 12 A7.5 7.5 0 1 1 17 6.4" fill="none" ${U}/><path d="M17.6 2.6 V7 H13.2 Z" fill="currentColor"/>`,
  lock: `<rect x="5.5" y="10.5" width="13" height="9.5" rx="1" fill="${MARK}" ${U}/><path d="M8.5 10.5 V8 A3.5 3.5 0 0 1 15.5 8 V10.5" fill="none" ${U}/><circle cx="12" cy="14.6" r="1.5" fill="currentColor"/><path d="M12 15.4 V17.4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>`,
  star: `<path d="M12 2.8 L14.7 8.6 L21 9.4 L16.4 13.8 L17.6 20.2 L12 17.1 L6.4 20.2 L7.6 13.8 L3 9.4 L9.3 8.6 Z" fill="${MARK}" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>`,
  check: `<path d="M5 12.5 L10 17.5 L19 7" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>`,
  plus: `<path d="M12 5 V19 M5 12 H19" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>`,
  clock: `<circle cx="12" cy="12" r="9" fill="${MARK}" ${U}/><path d="M12 7 V12 L15.5 14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>`,
  arrowUp: `<path d="M12 19 V5 M6 11 L12 5 L18 11" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`,
  gift: `<rect x="3.5" y="9" width="17" height="4" fill="${MARK}" ${U}/><path d="M5 13 V20 H19 V13 Z" fill="${PAPER_D}" ${U}/><path d="M12 9 V20 M12 9 C9 9 7 7.8 7 6.2 C7 4.8 8.2 4 9.4 4.4 C10.8 4.9 12 7 12 9 Z M12 9 C15 9 17 7.8 17 6.2 C17 4.8 15.8 4 14.6 4.4 C13.2 4.9 12 7 12 9 Z" fill="${RED}" ${U}/>`,
  info: `<circle cx="12" cy="12" r="9" fill="currentColor" ${U}/><path d="M12 11 V17" fill="none" stroke="${PAPER}" stroke-width="2.4" stroke-linecap="round"/><circle cx="12" cy="7.6" r="1.4" fill="${PAPER}"/>`,
  list: `<rect x="5" y="3.5" width="14" height="17" rx="1" fill="${PAPER}" ${U}/><path d="M8.5 8.5 H15.5 M8.5 12 H15.5 M8.5 15.5 H13" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/><circle cx="16.5" cy="17.5" r="2.4" fill="${RED}" stroke="currentColor" stroke-width="1.2"/>`,
  shop: `<path d="M4 8 H20 L18.6 20 A1 1 0 0 1 17.6 21 H6.4 A1 1 0 0 1 5.4 20 Z" fill="${MARK}" ${U}/><path d="M8.5 8 V6.8 A3.5 3.5 0 0 1 15.5 6.8 V8" fill="none" ${U}/><rect x="9.5" y="11.5" width="5" height="5" fill="${BLUE}" stroke="currentColor" stroke-width="1.5"/>`,
  evolution: `<path d="M12 7 V9.6 M10.3 13.7 L6.9 17.6 M13.7 13.7 L17.1 17.6" fill="none" ${U}/><circle cx="12" cy="4.6" r="2.5" fill="${BLUE}" ${U}/><circle cx="12" cy="12" r="2.5" fill="${BLUE}" ${U}/><circle cx="5.4" cy="19.4" r="2.5" fill="${MARK}" ${U}/><circle cx="18.6" cy="19.4" r="2.5" fill="${MARK}" ${U}/>`,
  sparkle: `<path d="M11 2.6 L13.2 8.8 L19.4 11 L13.2 13.2 L11 19.4 L8.8 13.2 L2.6 11 L8.8 8.8 Z" fill="${MARK}" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><circle cx="19.2" cy="4.8" r="1.7" fill="${BLUE}"/>`,
  chart: `<path d="M4 4 V20 H21" fill="none" ${U}/><rect x="7" y="12.5" width="3.4" height="5.5" fill="${MARK}" stroke="currentColor" stroke-width="1.5"/><rect x="12" y="9" width="3.4" height="9" fill="${BLUE}" stroke="currentColor" stroke-width="1.5"/><rect x="17" y="5.5" width="3.4" height="12.5" fill="${RED}" stroke="currentColor" stroke-width="1.5"/>`,
  award: `<circle cx="12" cy="8.6" r="5.6" fill="${RED}" ${U}/><circle cx="12" cy="8.6" r="2.4" fill="${MARK}" stroke="currentColor" stroke-width="1.3"/><path d="M8.4 13.4 L6.6 21 L12 18.4 L17.4 21 L15.6 13.4 Z" fill="${MARK}" ${U}/>`,
  flame: `<path d="M12.6 2.6 C13 6 9 7.4 9 11.8 A4.8 4.8 0 0 0 13.8 16.6 C15.4 16.6 16.8 15.8 17.6 14.6 C17.2 16.4 16.2 17.6 15 18.6 C15.6 15.6 15 12.2 12.6 10 C12.6 11.2 11.8 12 11 12.6 C11.4 9.6 10.8 5.8 12.6 2.6 Z" fill="${RED}" ${U}/><path d="M12.2 22 C7.8 22 4.6 18.8 4.6 14.6 C4.6 12.6 5.2 11 6.2 9.8 M19.8 9.8 C20.6 11 21.2 12.8 21.2 14.6 C21.2 18.8 18 22 13.8 22" fill="none" ${U}/>`,
  calendar: `<rect x="3.5" y="5" width="17" height="15.5" rx="1" fill="${PAPER}" ${U}/><path d="M3.5 10 H20.5" fill="none" ${U}/><rect x="3.5" y="5" width="17" height="5" fill="${RED}" stroke="currentColor" stroke-width="2"/><path d="M8 3 V6.5 M16 3 V6.5" fill="none" ${U}/><circle cx="8" cy="14" r="1.4" fill="currentColor"/><circle cx="12" cy="14" r="1.4" fill="currentColor"/><circle cx="16" cy="14" r="1.4" fill="currentColor"/><circle cx="8" cy="17.4" r="1.4" fill="currentColor"/><circle cx="12" cy="17.4" r="1.4" fill="currentColor"/>`,
  core: `<circle cx="12" cy="12" r="3" fill="${RED}" ${U}/><ellipse cx="12" cy="12" rx="9" ry="3.8" fill="none" stroke="currentColor" stroke-width="2"/><ellipse cx="12" cy="12" rx="9" ry="3.8" transform="rotate(60 12 12)" fill="none" stroke="currentColor" stroke-width="2"/><ellipse cx="12" cy="12" rx="9" ry="3.8" transform="rotate(-60 12 12)" fill="none" stroke="currentColor" stroke-width="2"/>`,
  prestige: `<path d="M20 12 A8 8 0 1 1 17.6 6.3" fill="none" ${U}/><path d="M20.4 3.6 V8.4 H15.6 Z" fill="currentColor"/><path d="M12 8.2 L13.3 10.8 L16.2 11.2 L14.1 13.2 L14.6 16 L12 14.6 L9.4 16 L9.9 13.2 L7.8 11.2 L10.7 10.8 Z" fill="${MARK}" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/>`,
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

/** Класс цветовой группы плитки по тиру: 1–4 чернила, 5–8 синий, 9–11 красный, 12 — штамп. */
export function tierBand(tier) {
  if (tier >= 12) return 4;
  if (tier >= 9) return 3;
  if (tier >= 5) return 2;
  return 1;
}
