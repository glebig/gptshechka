/**
 * Векторные иконки «Candy Tech Arcade» (inline SVG; предметы — 48×48, UI — 24×24).
 * Стиль: сочная заливка + ink-контур 2.5 px, скруглённые стыки, 2–3 цвета,
 * белый блик-точка сверху-слева. Без тонких линий, градиентов и свечений.
 */

const INK = '#1b1f3b';
const WHITE = '#ffffff';
const CREAM = '#fffdf7';
const CORAL = '#ff4d6d';
const AMBER = '#ffb703';
const COBALT = '#2b59ff';
const LIME = '#7bd932';
const MAGENTA = '#ff4fa3';
const TEAL = '#12b5a5';
const GREEN = '#2fbf71';

/** Контур 2.5 px для 48×48. */
const K = `stroke="${INK}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"`;
/** Контур 2.5 px для 24×24. */
const U = `stroke="${INK}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"`;
/** Белый блик-точка. */
const GLINT = (cx, cy, r = 1.8) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${WHITE}"/>`;
const UGLINT = (cx = 7.5, cy = 6.5, r = 1.25) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${WHITE}"/>`;

const S = (inner, cls = 'item-svg') =>
  `<svg class="${cls}" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">${inner}</svg>`;

/** Глифы предметов основной цепочки (1–12). Каждый — крупный силуэт, читаемый на 20 px. */
const ITEM_GLYPHS = {
  // 1. Бит — синий ромб с цифрой 1
  1: `<path d="M24 5 L42 24 L24 43 L6 24 Z" fill="#9ad5ff" ${K}/>
      <circle cx="24" cy="25" r="8.5" fill="${COBALT}" ${K}/>
      <path d="M22 20 L25.5 18.5 V31 M21 31 H29" fill="none" stroke="${CREAM}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
      ${GLINT(14.5, 17.5, 2.1)}`,
  // 2. Транзистор — янтарный корпус с тремя толстыми ножками
  2: `<rect x="15" y="35" width="5" height="9" rx="2.5" fill="${AMBER}" ${K}/>
      <rect x="21.5" y="35" width="5" height="10" rx="2.5" fill="${AMBER}" ${K}/>
      <rect x="28" y="35" width="5" height="9" rx="2.5" fill="${AMBER}" ${K}/>
      <path d="M11 31 C11 16 37 16 37 31 Z" fill="#ffd95a" ${K}/>
      <rect x="8.5" y="28" width="31" height="7" rx="3.5" fill="${AMBER}" ${K}/>
      ${GLINT(17, 23, 2)}`,
  // 3. Логический вентиль — бирюзовый D-образный ключ с выходами
  3: `<path d="M4 16 H10 M4 32 H10" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>
      <path d="M9 11 H22 C33 11 40 17.5 40 24 C40 30.5 33 37 22 37 H9 Z" fill="#6fe7d2" ${K}/>
      <path d="M39 24 H44" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>
      <circle cx="42" cy="24" r="3.2" fill="${AMBER}" ${K}/>
      <path d="M15 24 H31" fill="none" stroke="${CREAM}" stroke-width="3" stroke-linecap="round"/>
      ${GLINT(15, 16.5, 2)}`,
  // 4. Микросхема — розовый чип с выводами и кристаллом
  4: `<path d="M18 13 V6 M24 13 V6 M30 13 V6 M18 35 V42 M24 35 V42 M30 35 V42 M13 18 H6 M13 24 H6 M13 30 H6 M35 18 H42 M35 24 H42 M35 30 H42" fill="none" stroke="${INK}" stroke-width="3.2" stroke-linecap="round"/>
      <rect x="12" y="12" width="24" height="24" rx="6" fill="#ffa8d0" ${K}/>
      <rect x="18" y="18" width="12" height="12" rx="3" fill="${MAGENTA}" ${K}/>
      ${GLINT(16, 16, 1.9)}`,
  // 5. Процессор — коралловый восьмиугольник с ядром
  5: `<path d="M16 6 H32 L42 16 V32 L32 42 H16 L6 32 V16 Z" fill="#ff8fa3" ${K}/>
      <circle cx="24" cy="24" r="8.5" fill="${CORAL}" ${K}/>
      <path d="M24 18.5 L26.2 22.8 L30.8 23.4 L27.5 26.6 L28.3 31.2 L24 29 Z" fill="${CREAM}"/>
      ${GLINT(14, 13.5, 2.1)}`,
  // 6. Нейрон — лаймовое тело с толстыми отростками-бусинами
  6: `<path d="M18 18 L12 13 M30 18 L36 13 M16 27 L10 29 M32 27 L38 29 M27 33 L31 38" fill="none" stroke="${INK}" stroke-width="4.5" stroke-linecap="round"/>
      <circle cx="10" cy="11" r="4.5" fill="#b8f07f" ${K}/>
      <circle cx="38" cy="11" r="4.5" fill="#b8f07f" ${K}/>
      <circle cx="8" cy="29" r="4.5" fill="#b8f07f" ${K}/>
      <circle cx="40" cy="29" r="4.5" fill="#b8f07f" ${K}/>
      <circle cx="32" cy="40" r="4.5" fill="#b8f07f" ${K}/>
      <circle cx="23" cy="24" r="10.5" fill="${LIME}" ${K}/>
      <circle cx="23" cy="24" r="4.2" fill="${GREEN}" ${K}/>
      ${GLINT(17, 18, 2)}`,
  // 7. Нейросеть — треугольник из трёх крупных узлов
  7: `<path d="M24 11 L11 35 M24 11 L37 35 M11 35 H37" fill="none" stroke="${INK}" stroke-width="4.5" stroke-linecap="round"/>
      <circle cx="24" cy="11" r="7.5" fill="#ffd166" ${K}/>
      <circle cx="11" cy="35" r="7.5" fill="#ffd166" ${K}/>
      <circle cx="37" cy="35" r="7.5" fill="#ffd166" ${K}/>
      ${GLINT(21, 8, 1.8)}${GLINT(8, 32, 1.8)}${GLINT(34, 32, 1.8)}`,
  // 8. Языковая модель — облако-реплика с искрой
  8: `<path d="M10 7 H38 A6 6 0 0 1 44 13 V28 A6 6 0 0 1 38 34 H22 L11 43 V34 H10 A6 6 0 0 1 4 28 V13 A6 6 0 0 1 10 7 Z" fill="#7fd4ff" ${K}/>
      <path d="M11 16 H29 M11 23 H23" fill="none" stroke="${CREAM}" stroke-width="3.6" stroke-linecap="round"/>
      <path d="M35 12 L36.7 16.1 L40.8 17.8 L36.7 19.5 L35 23.6 L33.3 19.5 L29.2 17.8 L33.3 16.1 Z" fill="${AMBER}" ${K}/>
      ${GLINT(11, 11, 1.9)}`,
  // 9. Мультимодальный ИИ — кластер из трёх цветных сенсоров
  9: `<circle cx="24" cy="13.5" r="9.5" fill="${AMBER}" ${K}/>
      <circle cx="13" cy="32.5" r="9.5" fill="${TEAL}" ${K}/>
      <circle cx="35" cy="32.5" r="9.5" fill="${MAGENTA}" ${K}/>
      <circle cx="24" cy="13.5" r="3.4" fill="${CREAM}" ${K}/>
      <circle cx="13" cy="32.5" r="3.4" fill="${CREAM}" ${K}/>
      <circle cx="35" cy="32.5" r="3.4" fill="${CREAM}" ${K}/>
      ${GLINT(20, 9, 1.8)}`,
  // 10. Автономный агент — жёлтый робот с антенной
  10: `<path d="M24 12 V7" fill="none" stroke="${INK}" stroke-width="2.8" stroke-linecap="round"/>
       <circle cx="24" cy="6.5" r="3.2" fill="${CORAL}" ${K}/>
       <rect x="4.5" y="21" width="5.5" height="11" rx="2.5" fill="${AMBER}" ${K}/>
       <rect x="38" y="21" width="5.5" height="11" rx="2.5" fill="${AMBER}" ${K}/>
       <rect x="9" y="12" width="30" height="27" rx="8" fill="#ffe066" ${K}/>
       <rect x="14" y="19" width="20" height="12" rx="4.5" fill="${CREAM}" ${K}/>
       <circle cx="19.5" cy="25" r="2.3" fill="${INK}"/><circle cx="28.5" cy="25" r="2.3" fill="${INK}"/>
       <path d="M19 34 H29" fill="none" stroke="${INK}" stroke-width="2.6" stroke-linecap="round"/>
       ${GLINT(13.5, 16, 1.9)}`,
  // 11. Сверхразум — бирюзовый мозг со стрелкой вверх
  11: `<path d="M24 13 C21 8 12 8.5 11.5 15.5 C6.5 16.5 5.5 24.5 10 27 C9.5 34 16 38 20.5 35 C22.5 37.5 24 36 24 34 Z" fill="#72e3cf" ${K}/>
       <path d="M24 13 C27 8 36 8.5 36.5 15.5 C41.5 16.5 42.5 24.5 38 27 C38.5 34 32 38 27.5 35 C25.5 37.5 24 36 24 34 Z" fill="${TEAL}" ${K}/>
       <path d="M24 31 V18 M18.5 23.5 L24 17.5 L29.5 23.5" fill="none" stroke="${CREAM}" stroke-width="3.8" stroke-linecap="round" stroke-linejoin="round"/>
       ${GLINT(14.5, 17, 1.9)}`,
  // 12. Сингулярность — золотая орбита с короной-звездой
  12: `<ellipse cx="24" cy="24" rx="20" ry="7.5" transform="rotate(-25 24 24)" fill="none" stroke="${INK}" stroke-width="6"/>
       <ellipse cx="24" cy="24" rx="20" ry="7.5" transform="rotate(-25 24 24)" fill="none" stroke="${CORAL}" stroke-width="2.6"/>
       <circle cx="24" cy="24" r="12.5" fill="#ffd84d" ${K}/>
       <path d="M24 15.5 L26.9 21.2 L33.2 22.1 L28.6 26.6 L29.7 32.9 L24 29.9 L18.3 32.9 L19.4 26.6 L14.8 22.1 L21.1 21.2 Z" fill="${CORAL}" ${K}/>
       <circle cx="5" cy="31" r="3.2" fill="${AMBER}" ${K}/>
       <circle cx="43" cy="16" r="3.2" fill="${AMBER}" ${K}/>
       ${GLINT(16, 16.5, 2)}`,
};

/** Генератор / СПАВН — чип с плюсом и искрой (cobalt + amber). */
const GENERATOR_GLYPH = `<path d="M17 12 V5 M24 12 V5 M31 12 V5 M17 36 V43 M24 36 V43 M31 36 V43 M12 17 H5 M12 24 H5 M12 31 H5 M36 17 H43 M36 24 H43 M36 31 H43" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>
  <rect x="10" y="10" width="28" height="28" rx="8" fill="${COBALT}" ${K}/>
  <path d="M24 17 V31 M17 24 H31" fill="none" stroke="${AMBER}" stroke-width="5.5" stroke-linecap="round"/>
  <path d="M40 3.5 L41.7 8.3 L46.5 10 L41.7 11.7 L40 16.5 L38.3 11.7 L33.5 10 L38.3 8.3 Z" fill="${AMBER}" ${K}/>
  ${GLINT(15, 15, 2.1)}`;

/** ИИ-мозг — розовый мозг со стрелкой вверх (magenta). */
const BRAIN_GLYPH = `<path d="M24 14 C20.5 8 11 9 10.5 16 C5 17 4.5 25.5 9.5 28 C9 35 16 39.5 21 36 C23 38.5 24 37 24 35 Z" fill="#ff8fc7" ${K}/>
  <path d="M24 14 C27.5 8 37 9 37.5 16 C43 17 43.5 25.5 38.5 28 C39 35 32 39.5 27 36 C25 38.5 24 37 24 35 Z" fill="${MAGENTA}" ${K}/>
  <path d="M24 33 V17 M18 23 L24 16.5 L30 23" fill="none" stroke="${CREAM}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
  ${GLINT(14.5, 17.5, 2.1)}`;

/** UI-иконки 24×24: заливка + ink-контур 2.5 px, 2–3 цвета, белый блик. */
const UI = {
  coin: `<circle cx="9.4" cy="8.8" r="6.3" fill="#ffd95a" ${U}/>
    <circle cx="14.2" cy="14.8" r="6.3" fill="${AMBER}" ${U}/>
    <circle cx="14.2" cy="14.8" r="3.4" fill="none" stroke="${CREAM}" stroke-width="2"/>
    <path d="M14.2 12.2 L15.2 13.8 L17.1 14.1 L15.7 15.5 L16 17.4 L14.2 16.5 L12.4 17.4 L12.7 15.5 L11.3 14.1 L13.2 13.8 Z" fill="${CREAM}"/>
    ${UGLINT(7.2, 6.6, 1.05)}`,
  bolt: `<path d="M13.8 2.8 L5 13.5 H10.6 L9.6 21.2 L19 10.2 H13 Z" fill="${AMBER}" ${U}/>
    <path d="M12 8 L9.6 11.4" fill="none" stroke="${CREAM}" stroke-width="2" stroke-linecap="round"/>
    ${UGLINT(8.6, 9.5, 1.1)}`,
  ad: `<path d="M6.2 13.2 H9.8 V19.4 Q9.8 21.4 8 21.4 Q6.2 21.4 6.2 19.4 Z" fill="${AMBER}" ${U}/>
    <path d="M3 8.6 H7.4 L20.2 3.4 V18.6 L7.4 13.4 H3 Z" fill="${CORAL}" ${U}/>
    <path d="M15.4 6.6 V15.4" fill="none" stroke="${CREAM}" stroke-width="2.4" stroke-linecap="round"/>
    ${UGLINT(5.8, 10.2, 1.05)}`,
  soundOn: `<path d="M3.4 9.3 H7.2 L12 5.4 V18.6 L7.2 14.7 H3.4 Z" fill="${LIME}" ${U}/>
    <path d="M15.2 8.8 C17 10.7 17 13.3 15.2 15.2 M17.8 6.2 C21.2 9.6 21.2 14.4 17.8 17.8" fill="none" ${U}/>
    ${UGLINT(6, 10.2, 1.05)}`,
  soundOff: `<path d="M3.4 9.3 H7.2 L12 5.4 V18.6 L7.2 14.7 H3.4 Z" fill="${CORAL}" ${U}/>
    <path d="M4 4.2 L20.4 19.8" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>
    ${UGLINT(6, 10.2, 1.05)}`,
  help: `<path d="M8.4 9.2 C8.4 5.2 10.4 3 12.8 3 C15.6 3 17.6 5 17.6 8 C17.6 10.4 16.2 11.6 14.6 12.6 C13.8 13.1 13.4 13.6 13.4 14.8 H10.4 C10.4 12.4 11.2 11.2 12.8 10.2 C14 9.4 14.4 8.8 14.4 8 C14.4 7 13.8 6.2 12.8 6.2 C11.8 6.2 11.2 7 11.2 8.2 Z" fill="${AMBER}" ${U}/>
    <circle cx="11.9" cy="18.4" r="2.4" fill="${AMBER}" ${U}/>
    <circle cx="10.4" cy="6.4" r="1.1" fill="${WHITE}"/>`,
  trophy: `<path d="M6.6 5.2 H4.6 C3.2 5.2 2.4 6.2 2.4 7.6 V8.2 C2.4 10.6 4.4 12 6.8 12.4" fill="none" stroke="${INK}" stroke-width="4.6" stroke-linecap="round"/>
    <path d="M6.6 5.2 H4.6 C3.2 5.2 2.4 6.2 2.4 7.6 V8.2 C2.4 10.6 4.4 12 6.8 12.4" fill="none" stroke="${CORAL}" stroke-width="2.2" stroke-linecap="round"/>
    <path d="M17.4 5.2 H19.4 C20.8 5.2 21.6 6.2 21.6 7.6 V8.2 C21.6 10.6 19.6 12 17.2 12.4" fill="none" stroke="${INK}" stroke-width="4.6" stroke-linecap="round"/>
    <path d="M17.4 5.2 H19.4 C20.8 5.2 21.6 6.2 21.6 7.6 V8.2 C21.6 10.6 19.6 12 17.2 12.4" fill="none" stroke="${CORAL}" stroke-width="2.2" stroke-linecap="round"/>
    <path d="M6.4 3.4 H17.6 V8.2 C17.6 11.6 15.2 14 12 14 C8.8 14 6.4 11.6 6.4 8.2 Z" fill="${AMBER}" ${U}/>
    <path d="M12 5.6 L13 7.8 L15.4 8.1 L13.7 9.8 L14.1 12.2 L12 11 L9.9 12.2 L10.3 9.8 L8.6 8.1 L11 7.8 Z" fill="${CREAM}"/>
    <rect x="10.2" y="13.4" width="3.6" height="4.4" rx="1.4" fill="${AMBER}" ${U}/>
    <rect x="6" y="17.4" width="12" height="4.2" rx="2.1" fill="${CORAL}" ${U}/>
    ${UGLINT(8.2, 5.6, 1.05)}`,
  close: `<path d="M3.5 6.9 L17.1 20.5 A2.4 2.4 0 0 0 20.5 17.1 L6.9 3.5 A2.4 2.4 0 0 0 3.5 6.9 Z" fill="${CORAL}" ${U}/>
    <path d="M6.9 20.5 L20.5 6.9 A2.4 2.4 0 0 0 17.1 3.5 L3.5 17.1 A2.4 2.4 0 0 0 6.9 20.5 Z" fill="${CORAL}" ${U}/>
    <circle cx="8.2" cy="7.2" r="1.1" fill="${WHITE}"/>`,
  refresh: `<path d="M19.2 12 A7.2 7.2 0 1 1 16.8 6.6" fill="none" stroke="${INK}" stroke-width="5.2" stroke-linecap="round"/>
    <path d="M19.2 12 A7.2 7.2 0 1 1 16.8 6.6" fill="none" stroke="${COBALT}" stroke-width="2.4" stroke-linecap="round"/>
    <path d="M12.6 2.7 L18.2 5.6 L14.5 10.4 Z" fill="${COBALT}" ${U}/>
    ${UGLINT(5.6, 12, 1.05)}`,
  lock: `<rect x="4.6" y="10" width="14.8" height="11.2" rx="4" fill="${AMBER}" ${U}/>
    <path d="M8.2 10 V8 A3.8 3.8 0 0 1 15.8 8 V10" fill="none" stroke="${INK}" stroke-width="2.8" stroke-linecap="round"/>
    <circle cx="12" cy="14.8" r="1.8" fill="${INK}"/>
    <path d="M12 15.8 V17.8" fill="none" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/>
    ${UGLINT(7, 12.4, 1)}`,
  star: `<path d="M12 2.6 L14.9 8.4 L21.4 9.3 L16.7 13.8 L17.8 20.2 L12 17.2 L6.2 20.2 L7.3 13.8 L2.6 9.3 L9.1 8.4 Z" fill="${AMBER}" ${U}/>
    ${UGLINT(9.2, 7.4, 1.15)}`,
  check: `<path d="M8.4 4.4 H15.6 A2.4 2.4 0 0 1 18 6.8 V13.2 C18 17.2 15.4 19.8 12 21.4 C8.6 19.8 6 17.2 6 13.2 V6.8 A2.4 2.4 0 0 1 8.4 4.4 Z" fill="${GREEN}" ${U}/>
    <path d="M8.6 13 L11.4 15.8 L20.6 3.4" fill="none" stroke="${INK}" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M8.6 13 L11.4 15.8 L20.6 3.4" fill="none" stroke="${CREAM}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
    ${UGLINT(8.4, 7.4, 1.05)}`,
  plus: `<path d="M9.8 4.2 H14.2 Q15.8 4.2 15.8 5.8 V9.8 H18.2 Q19.8 9.8 19.8 11.4 V12.6 Q19.8 14.2 18.2 14.2 H15.8 V18.2 Q15.8 19.8 14.2 19.8 H9.8 Q8.2 19.8 8.2 18.2 V14.2 H5.8 Q4.2 14.2 4.2 12.6 V11.4 Q4.2 9.8 5.8 9.8 H8.2 V5.8 Q8.2 4.2 9.8 4.2 Z" fill="${COBALT}" ${U}/>
    ${UGLINT(10.6, 7.2, 0.95)}`,
  clock: `<path d="M4.2 7.4 C4.2 4.8 6 3.2 8.4 3.2 L9.4 5.6 C7.8 5.8 6.8 6.6 6.6 8.2 Z" fill="${AMBER}" ${U}/>
    <path d="M19.8 7.4 C19.8 4.8 18 3.2 15.6 3.2 L14.6 5.6 C16.2 5.8 17.2 6.6 17.4 8.2 Z" fill="${AMBER}" ${U}/>
    <path d="M8.2 18 L5 21.4 M15.8 18 L19 21.4" fill="none" stroke="${INK}" stroke-width="3.4" stroke-linecap="round"/>
    <circle cx="12" cy="13.2" r="6" fill="${TEAL}" ${U}/>
    <circle cx="12" cy="13.2" r="3.7" fill="${CREAM}" ${U}/>
    <path d="M12 10.6 V13.2 L14.2 14.8" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linecap="round"/>
    ${UGLINT(7.4, 9.8, 0.95)}`,
  arrowUp: `<path d="M12 20.4 V4.6 M5.6 11 L12 4.6 L18.4 11" fill="none" stroke="${INK}" stroke-width="5.6" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M12 19 V5.2 M6.4 11 L12 5.4 L17.6 11" fill="none" stroke="${LIME}" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="9.2" cy="9" r="1.1" fill="${WHITE}"/>`,
  // Ежедневный подарок — коробка с пышным бантом (coral + amber), покачивается при готовности
  gift: `<rect x="6.4" y="11.8" width="11.2" height="8.2" rx="2.6" fill="${CORAL}" ${U}/>
    <rect x="4.8" y="8.2" width="14.4" height="4.6" rx="2.2" fill="#ff8fa3" ${U}/>
    <path d="M12 8.4 V19.8" fill="none" stroke="${AMBER}" stroke-width="2.6" stroke-linecap="round"/>
    <path d="M12 8.2 C8.8 8.2 4.2 8 3 5.2 C2.2 2.6 5.6 2.2 7.8 3.6 C10 5 11.2 6.6 12 8.2 Z" fill="${AMBER}" ${U}/>
    <path d="M12 8.2 C15.2 8.2 19.8 8 21 5.2 C21.8 2.6 18.4 2.2 16.2 3.6 C14 5 12.8 6.6 12 8.2 Z" fill="${AMBER}" ${U}/>
    ${UGLINT(8, 13.2, 1)}`,
  info: `<path d="M7.2 3.2 H16.8 A4.6 4.6 0 0 1 21.4 7.8 V12.6 A4.6 4.6 0 0 1 16.8 17.2 H10.8 L5.2 21.2 V17.2 H7.2 A4.6 4.6 0 0 1 2.6 12.6 V7.8 A4.6 4.6 0 0 1 7.2 3.2 Z" fill="${COBALT}" ${U}/>
    <path d="M12 9.2 V14.2" fill="none" stroke="${CREAM}" stroke-width="2.8" stroke-linecap="round"/>
    <circle cx="12" cy="7" r="1.4" fill="${CREAM}"/>
    ${UGLINT(6.6, 6.2, 1.05)}`,
  // Заказы — подарочная коробка с лентой и галочкой готовности (coral)
  orders: `<path d="M5.6 6.6 H18.4 A2.8 2.8 0 0 1 21.2 9.4 V10.4 A2.2 2.2 0 0 0 21.2 14.6 V15.6 A2.8 2.8 0 0 1 18.4 18.4 H5.6 A2.8 2.8 0 0 1 2.8 15.6 V14.6 A2.2 2.2 0 0 0 2.8 10.4 V9.4 A2.8 2.8 0 0 1 5.6 6.6 Z" fill="${CORAL}" ${U}/>
    <path d="M6.8 12.5 L8.8 14.5 L12.2 10.2" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M6.8 12.5 L8.8 14.5 L12.2 10.2" fill="none" stroke="${LIME}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M14 10.4 H18.2 M14 13.6 H17.2" fill="none" stroke="${CREAM}" stroke-width="2.2" stroke-linecap="round"/>
    ${UGLINT(5.4, 8.4, 0.95)}`,
  // Магазин — коралловая тележка с колёсами (coral + cobalt)
  shop: `<path d="M2.4 4.2 H5.4 L8 16.2" fill="none" stroke="${INK}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M6.2 9 H21 L18.8 16.2 H8.8 Z" fill="${CORAL}" ${U}/>
    <circle cx="10" cy="20" r="1.7" fill="${COBALT}" stroke="${INK}" stroke-width="2.4"/><circle cx="17.4" cy="20" r="1.7" fill="${COBALT}" stroke="${INK}" stroke-width="2.4"/>
    <path d="M9.4 12 H17.8" fill="none" stroke="${CREAM}" stroke-width="2" stroke-linecap="round"/>
    ${UGLINT(8.4, 10.6, 1.05)}`,
  // Древо эволюции — три узла и восходящая ветка со стрелкой (lime)
  evolution: `<path d="M6 18.6 L12 12.8 L18.4 5.2" fill="none" stroke="${INK}" stroke-width="5.2" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M6 18.6 L12 12.8 L18.4 5.2" fill="none" stroke="${LIME}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M14.2 5.4 H18.8 V10" fill="none" stroke="${INK}" stroke-width="5.2" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M15 5.6 H18.6 V9.2" fill="none" stroke="${LIME}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="6" cy="18.6" r="3.4" fill="${AMBER}" ${U}/>
    <circle cx="12" cy="12.8" r="3.3" fill="${COBALT}" ${U}/>
    ${UGLINT(5.2, 17.6, 0.85)}`,
  sparkle: `<path d="M10.4 3.2 L12.7 8.9 L18.4 11.2 L12.7 13.5 L10.4 19.2 L8.1 13.5 L2.4 11.2 L8.1 8.9 Z" fill="${AMBER}" ${U}/>
    <path d="M18.4 2.6 L19.4 5 L21.8 6 L19.4 7 L18.4 9.4 L17.4 7 L15 6 L17.4 5 Z" fill="${MAGENTA}" ${U}/>
    ${UGLINT(8, 8.2, 1.05)}`,
  // Статистика — три растущих столбика с искрой (teal)
  chart: `<rect x="3.2" y="13.4" width="4.8" height="7.2" rx="1.6" fill="${TEAL}" ${U}/>
    <rect x="9.6" y="9.6" width="4.8" height="11" rx="1.6" fill="${TEAL}" ${U}/>
    <rect x="16" y="5.8" width="4.8" height="14.8" rx="1.6" fill="${TEAL}" ${U}/>
    <path d="M19.2 2.4 L20 4.4 L22 5.2 L20 6 L19.2 8 L18.4 6 L16.4 5.2 L18.4 4.4 Z" fill="${AMBER}" ${U}/>
    ${UGLINT(5, 15.2, 0.85)}${UGLINT(11.4, 11.4, 0.85)}${UGLINT(17.8, 7.6, 0.85)}`,
  // Достижения — медаль-звезда с ленточкой (gold)
  award: `<path d="M8.6 13.8 L6.2 21.4 L12 18.8 L17.8 21.4 L15.4 13.8 Z" fill="${CORAL}" ${U}/>
    <circle cx="12" cy="9.6" r="6.8" fill="${AMBER}" ${U}/>
    <path d="M12 5.8 L13.3 8.4 L16.1 8.8 L14.1 10.8 L14.6 13.6 L12 12.2 L9.4 13.6 L9.9 10.8 L7.9 8.8 L10.7 8.4 Z" fill="${CREAM}"/>
    ${UGLINT(8.2, 6.2, 1.05)}`,
  flame: `<path d="M12.4 2.8 C13 6.2 9.2 7.6 9.2 11.8 A4.6 4.6 0 0 0 13.6 16.4 C15.4 16.4 16.8 15.4 17.4 14 C17.2 16.2 16 17.8 14.8 19 C15.6 16.2 15 12.8 12.4 10.6 C12.4 12 11.6 12.8 10.8 13.4 C11.2 10 10.6 6.2 12.4 2.8 Z" fill="${CORAL}" ${U}/>
    <path d="M12 21.8 C7.6 21.8 4.6 18.6 4.6 14.4 C4.6 12.4 5.2 11 6.2 9.8 M19.8 9.8 C20.6 11 21.2 12.8 21.2 14.6 C21.2 18.6 18 21.8 13.8 21.8" fill="none" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/>
    ${UGLINT(11.2, 7.4, 0.95)}`,
  calendar: `<path d="M6.8 7.2 H17.2 A3.2 3.2 0 0 1 20.4 10.4 V16.4 L16.2 21.2 H6.8 A3.2 3.2 0 0 1 3.6 18 V10.4 A3.2 3.2 0 0 1 6.8 7.2 Z" fill="${CREAM}" ${U}/>
    <path d="M4.2 11.2 V10.6 A2.9 2.9 0 0 1 7.1 7.7 H16.9 A2.9 2.9 0 0 1 19.8 10.6 V11.2 Z" fill="${CORAL}" ${U}/>
    <path d="M8.2 2.6 V8.8 M15.8 2.6 V8.8" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>
    <circle cx="8.2" cy="14.2" r="1.35" fill="${INK}"/><circle cx="12" cy="14.2" r="1.35" fill="${INK}"/><circle cx="15.8" cy="14.2" r="1.35" fill="${INK}"/>
    <circle cx="8.2" cy="17.8" r="1.35" fill="${INK}"/><circle cx="12" cy="17.8" r="1.35" fill="${INK}"/>
    ${UGLINT(6.2, 9.2, 0.95)}`,
  // ИИ-мозг (мини): розовый мозг со стрелкой вверх
  core: `<path d="M12 6.6 C10.2 4 5.8 4.4 5.6 7.6 C3.2 8 2.8 11.8 5 13 C4.8 16.2 8 18 10.2 16.6 C11.2 17.8 12 17.2 12 16.2 Z" fill="#ff8fc7" ${U}/>
    <path d="M12 6.6 C13.8 4 18.2 4.4 18.4 7.6 C20.8 8 21.2 11.8 19 13 C19.2 16.2 16 18 13.8 16.6 C12.8 17.8 12 17.2 12 16.2 Z" fill="${MAGENTA}" ${U}/>
    <path d="M12 15.6 V8 M9.4 10.8 L12 8 L14.6 10.8" fill="none" stroke="${CREAM}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
    ${UGLINT(6.6, 8.4, 0.95)}`,
  // Престиж / Новая игра+ — корона с тремя зубцами и звездой (magenta + amber)
  prestige: `<path d="M3.8 19 L2.2 5.2 Q2 3 4 4.2 L7.4 7.4 L12 2.8 L16.6 7.4 L20 4.2 Q22 3 21.8 5.2 L20.2 19 Z" fill="${MAGENTA}" ${U}/>
    <rect x="3.4" y="17.2" width="17.2" height="4" rx="2" fill="${AMBER}" ${U}/>
    <path d="M12 11 L13 13.4 L15.6 13.7 L13.7 15.5 L14.2 18 L12 16.7 L9.8 18 L10.3 15.5 L8.4 13.7 L11 13.4 Z" fill="${CREAM}"/>
    ${UGLINT(6, 16.6, 1)}`,
  // Продажа — монета со стрелкой вниз-вправо (amber)
  sell: `<circle cx="10.6" cy="10.6" r="7.6" fill="${AMBER}" ${U}/>
    <circle cx="10.6" cy="10.6" r="3.6" fill="none" stroke="${CREAM}" stroke-width="2"/>
    <path d="M12.8 13.4 L20.2 20.8 M14.4 20.8 H20.2 V15" fill="none" stroke="${INK}" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>
    ${UGLINT(6.4, 6.6, 1.05)}`,
  // Генератор — чип с плюсом и искрой (cobalt + amber)
  generator: `<rect x="6.6" y="7.6" width="11.8" height="11.8" rx="3.6" fill="${COBALT}" ${U}/>
    <path d="M12.5 10.2 V16.8 M9.2 13.5 H15.8" fill="none" stroke="${AMBER}" stroke-width="2.8" stroke-linecap="round"/>
    <path d="M19 2.4 L19.8 4.6 L22 5.4 L19.8 6.2 L19 8.4 L18.2 6.2 L16 5.4 L18.2 4.6 Z" fill="${AMBER}" ${U}/>
    ${UGLINT(8.6, 9.6, 0.95)}`,
  // Язык — две перекрывающиеся плашки-пузыря с буквой A (amber + cobalt)
  language: `<rect x="8.8" y="2.6" width="12.6" height="10.2" rx="3.6" fill="${AMBER}" ${U}/>
    <path d="M7 8.8 H12.4 A3.6 3.6 0 0 1 16 12.4 V15.8 A3.6 3.6 0 0 1 12.4 19.4 H11.2 L7.8 21.6 V19.4 H7 A3.6 3.6 0 0 1 3.4 15.8 V12.4 A3.6 3.6 0 0 1 7 8.8 Z" fill="${COBALT}" ${U}/>
    <path d="M7.2 16.8 L9.4 11.8 L11.6 16.8 M8 15.2 H10.8" fill="none" stroke="${CREAM}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
    ${UGLINT(18, 5.2, 1)}`,
  // Глобус на дуге-подставке с основанием (cobalt + amber)
  globe: `<path d="M4.6 12.2 C4.6 17.2 7.8 19.4 12 19.4 C16.2 19.4 19.4 17.2 19.4 12.2" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>
    <path d="M4.6 12.2 C4.6 17.2 7.8 19.4 12 19.4 C16.2 19.4 19.4 17.2 19.4 12.2" fill="none" stroke="${AMBER}" stroke-width="2" stroke-linecap="round"/>
    <circle cx="12" cy="7.8" r="5.6" fill="${COBALT}" ${U}/>
    <ellipse cx="12" cy="7.8" rx="2.2" ry="5.2" fill="none" stroke="${CREAM}" stroke-width="2"/>
    <path d="M6.6 7.8 H17.4" fill="none" stroke="${CREAM}" stroke-width="2" stroke-linecap="round"/>
    <rect x="7.8" y="18.6" width="8.4" height="3" rx="1.5" fill="${AMBER}" ${U}/>
    ${UGLINT(8.9, 5.4, 1)}`,
  lantern: `<path d="M12 2.8 C13.4 7 16 8.6 16 12.6 A4 4 0 0 1 8 12.6 C8 8.6 10.6 7 12 2.8 Z" fill="${AMBER}" ${U}/>${UGLINT(10.4, 9.6, 0.9)}`,
};

/** Алиасы по карте кнопок: функция → образ. */
const UI_ALIASES = {
  list: 'orders',
  achievements: 'award',
  daily: 'gift',
  stats: 'chart',
  tree: 'evolution',
  prestigeStar: 'prestige',
  brain: 'core',
  sellItem: 'sell',
  ordersReady: 'orders',
};

export function itemGlyph(tier) {
  return S(ITEM_GLYPHS[tier] || ITEM_GLYPHS[1]);
}

export function generatorGlyph() {
  return S(GENERATOR_GLYPH, 'item-svg gen-svg');
}

export function brainGlyph() {
  return S(BRAIN_GLYPH, 'brain-svg');
}

export function uiIcon(name) {
  const key = UI_ALIASES[name] || name;
  const inner = UI[key] || UI.star;
  return `<svg class="ui-ico ui-ico-${key}" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">${inner}</svg>`;
}

/** Имена всех UI-иконок (для тестов и контактного листа). */
export const UI_ICON_NAMES = [...Object.keys(UI), ...Object.keys(UI_ALIASES)];

export const ITEM_ICON_COUNT = Object.keys(ITEM_GLYPHS).length;

/** Цветовая группа плитки по тиру: 1–4 базовая, 5–8 синяя, 9–11 коралловая, 12 — золотая. */
export function tierBand(tier) {
  if (tier >= 12) return 4;
  if (tier >= 9) return 3;
  if (tier >= 5) return 2;
  return 1;
}

// ─── Маскот «Битик» ──────────────────────────────────────────────────────────
const MASCOT_OUT = `stroke="${INK}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"`;

/** Глаза и рот для всех настроений: CSS показывает нужную группу по data-mood. */
function mascotFace(cx = 32, ey = 33, my = 41) {
  const l = cx - 7;
  const r = cx + 7;
  return `
    <g class="m-eye m-eye-idle">
      <circle cx="${l}" cy="${ey}" r="3.4" fill="${INK}"/><circle cx="${r}" cy="${ey}" r="3.4" fill="${INK}"/>
      <circle cx="${l - 1}" cy="${ey - 1.2}" r="1.1" fill="${WHITE}"/><circle cx="${r - 1}" cy="${ey - 1.2}" r="1.1" fill="${WHITE}"/>
    </g>
    <g class="m-eye m-eye-happy" fill="none" stroke="${INK}" stroke-width="3.2" stroke-linecap="round">
      <path d="M${l - 4} ${ey + 1.5} Q${l} ${ey - 4} ${l + 4} ${ey + 1.5}"/>
      <path d="M${r - 4} ${ey + 1.5} Q${r} ${ey - 4} ${r + 4} ${ey + 1.5}"/>
    </g>
    <g class="m-eye m-eye-sleep" fill="none" stroke="${INK}" stroke-width="3.2" stroke-linecap="round">
      <path d="M${l - 4} ${ey} Q${l} ${ey + 3.5} ${l + 4} ${ey}"/>
      <path d="M${r - 4} ${ey} Q${r} ${ey + 3.5} ${r + 4} ${ey}"/>
    </g>
    <g class="m-eye m-eye-wow">
      <circle cx="${l}" cy="${ey}" r="5" fill="${CREAM}" ${MASCOT_OUT}/><circle cx="${r}" cy="${ey}" r="5" fill="${CREAM}" ${MASCOT_OUT}/>
      <circle cx="${l}" cy="${ey}" r="2.2" fill="${INK}"/><circle cx="${r}" cy="${ey}" r="2.2" fill="${INK}"/>
    </g>
    <path class="m-mouth m-mouth-idle" d="M${cx - 4} ${my} Q${cx} ${my + 4} ${cx + 4} ${my}" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>
    <path class="m-mouth m-mouth-happy" d="M${cx - 5.5} ${my - 1} Q${cx} ${my + 6.5} ${cx + 5.5} ${my - 1}" fill="${INK}" stroke="${INK}" stroke-width="2.6" stroke-linecap="round"/>
    <path class="m-mouth m-mouth-sleep" d="M${cx - 2.5} ${my + 1} Q${cx} ${my + 2.5} ${cx + 2.5} ${my + 1}" fill="none" stroke="${INK}" stroke-width="2.8" stroke-linecap="round"/>
    <circle class="m-mouth m-mouth-wow" cx="${cx}" cy="${my + 1.5}" r="3.4" fill="${INK}"/>
    <g class="m-zzz" fill="${COBALT}" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round">
      <path d="M47 8 H53 L47 15 H53 V8 Z" transform="translate(1 -3) scale(0.7)"/>
      <path d="M49 4 H54 L49 10 H54 V4 Z" transform="translate(4 -2) scale(0.55)"/>
    </g>`;
}

function mascotWrap(body) {
  return `<svg class="mascot-svg" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">${body}</svg>`;
}

const MASCOT_BODIES = {
  // Стадия 1 — Битик-искорка (голубой кубик с антенной)
  1: mascotWrap(`
    <path d="M32 18 V11" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>
    <circle cx="32" cy="9" r="4.2" fill="${AMBER}" ${MASCOT_OUT}/>
    <rect x="16" y="18" width="32" height="32" rx="11" fill="#9ad5ff" ${MASCOT_OUT}/>
    <rect x="25" y="21" width="14" height="5" rx="2.5" fill="${COBALT}" stroke="${INK}" stroke-width="2.4"/>
    ${mascotFace(32, 35, 42)}
    <circle cx="21" cy="25" r="2" fill="${WHITE}"/>`),
  // Стадия 2 — Байтик (бирюзовый с ушками-наушниками)
  2: mascotWrap(`
    <path d="M32 17 V10" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>
    <circle cx="32" cy="8" r="4.2" fill="${CORAL}" ${MASCOT_OUT}/>
    <rect x="9" y="29" width="8" height="13" rx="4" fill="${AMBER}" ${MASCOT_OUT}/>
    <rect x="47" y="29" width="8" height="13" rx="4" fill="${AMBER}" ${MASCOT_OUT}/>
    <rect x="14" y="17" width="36" height="35" rx="14" fill="#6fe7d2" ${MASCOT_OUT}/>
    <rect x="22" y="20" width="20" height="5" rx="2.5" fill="${COBALT}" stroke="${INK}" stroke-width="2.4"/>
    ${mascotFace(32, 34, 41)}
    <circle cx="19" cy="24" r="2" fill="${WHITE}"/>`),
  // Стадия 3 — Нейрончик (янтарный с коралловым хохолком)
  3: mascotWrap(`
    <path d="M26 16 L22 8 L30 12 L32 5 L35 12 L42 8 L38 17 Z" fill="${CORAL}" ${MASCOT_OUT}/>
    <circle cx="11" cy="35" r="5.5" fill="${COBALT}" ${MASCOT_OUT}/>
    <circle cx="53" cy="35" r="5.5" fill="${COBALT}" ${MASCOT_OUT}/>
    <path d="M16 29 C16 15 48 15 48 29 V39 C48 48 42 53 32 53 C22 53 16 48 16 39 Z" fill="#ffd166" ${MASCOT_OUT}/>
    <path d="M21 27 H43" fill="none" stroke="${COBALT}" stroke-width="5" stroke-linecap="round"/>
    ${mascotFace(32, 34, 42)}
    <circle cx="21.5" cy="26" r="2" fill="${WHITE}"/>`),
  // Стадия 4 — Кибер-Битик (розовый с кобальтовыми ушками и визором)
  4: mascotWrap(`
    <path d="M32 16 V9" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>
    <path d="M32 5 L34 8 L37 8.5 L34.8 10.8 L35.3 13.8 L32 12.2 L28.7 13.8 L29.2 10.8 L27 8.5 L30 8 Z" fill="${AMBER}" ${MASCOT_OUT}/>
    <rect x="8" y="28" width="9" height="16" rx="4.5" fill="${COBALT}" ${MASCOT_OUT}/>
    <rect x="47" y="28" width="9" height="16" rx="4.5" fill="${COBALT}" ${MASCOT_OUT}/>
    <rect x="13" y="17" width="38" height="36" rx="13" fill="${MAGENTA}" ${MASCOT_OUT}/>
    <rect x="18" y="22" width="28" height="8" rx="4" fill="${COBALT}" stroke="${INK}" stroke-width="2.6"/>
    ${mascotFace(32, 34, 43)}
    <circle cx="19.5" cy="25" r="2" fill="${WHITE}"/>`),
  // Стадия 5 — Мега-Битик (золотая звезда с короной и крыльями)
  5: mascotWrap(`
    <path d="M18 14 L14 6 L24 10 L32 3 L40 10 L50 6 L46 14 Z" fill="${AMBER}" ${MASCOT_OUT}/>
    <path d="M12 30 L4 25 L7 38 L14 41 Z" fill="${CORAL}" ${MASCOT_OUT}/>
    <path d="M52 30 L60 25 L57 38 L50 41 Z" fill="${CORAL}" ${MASCOT_OUT}/>
    <path d="M16 27 C16 15 48 15 48 27 V39 C48 49 41 54 32 54 C23 54 16 49 16 39 Z" fill="#ffd84d" ${MASCOT_OUT}/>
    <rect x="21" y="21" width="22" height="6" rx="3" fill="${COBALT}" stroke="${INK}" stroke-width="2.4"/>
    ${mascotFace(32, 35, 43)}
    <circle cx="20.5" cy="25" r="2.1" fill="${WHITE}"/>`),
};

/** SVG маскота «Битик» для стадии 1..5. Настроение задаётся атрибутом data-mood у контейнера. */
export function mascotGlyph(stage = 1) {
  const s = Math.min(5, Math.max(1, Math.round(Number(stage) || 1)));
  return MASCOT_BODIES[s];
}

export const MASCOT_STAGE_COUNT = Object.keys(MASCOT_BODIES).length;
