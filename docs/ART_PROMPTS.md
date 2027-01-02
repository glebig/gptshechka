# Промпты для арта «НейроЭволюция» (Midjourney v6 / Stable Diffusion SDXL)

Игра работает на инлайн-SVG (см. `js/icons.js`) в стиле **«Candy Tech Arcade»** — солнечная яркая лаборатория-игрушка: сочные цвета, толстые ink-обводки 3 px, скруглённые формы, наклейки и пружинящие анимации. Небо `#4cc9f0 → #a8e6cf` с мягкими холмами, карточки `#fffdf7`, ink `#1b1f3b` (вторичный `#5a6180`), акценты: coral `#ff4d6d`, amber `#ffb703`, cobalt `#2b59ff`, lime `#7bd932`, magenta `#ff4fa3`, teal `#12b5a5`. Этот файл нужен, если вы хотите заменить векторные глифы на растровый арт в том же стиле или подготовить обложку/иконку/скриншоты для страницы игры в Яндекс Играх.

## Единый стиль

**Style suffix** (добавляйте в конец каждого промпта):

```text
2D flat vector game asset, bright candy tech arcade style, cheerful toy laboratory, thick dark ink #1b1f3b outlines 3px, saturated coral #ff4d6d amber #ffb703 cobalt #2b59ff lime #7bd932 magenta #ff4fa3 teal #12b5a5 fills, white sticker highlight dot, rounded corners, hard offset shadow rgba(27,31,59,0.22) no blur, clean bold silhouette readable at 20px, centered composition, no text, no watermark, game UI icon style, crisp edges, 4k
```

**Negative prompt** (для SD/SDXL; в MJ используйте `--no text, watermark, letters, blurry, photorealistic, 3d render, neon, glow, glass, thin lines, dark background, gradient`):

```text
text, letters, watermark, signature, logo, photorealistic, 3D render, blurry, glow, neon, glassmorphism, translucent panels, dark background, black background, cyberpunk, thin hairline strokes, paper texture, grunge, stamps, perforation, gradient text, human face, hands, extra limbs, ugly, deformed, multiple objects, cropped, cut off, busy background
```

**Параметры Midjourney v6:** `--ar 1:1 --style raw --stylize 150 --v 6` (для фонов и обложки `--ar` меняется). Для SDXL: `steps 30, CFG 6.5, sampler DPM++ 2M Karras, 1024×1024`, затем апскейл до 512×512 (иконки) или 1024×1024 (крупные ассеты).

> Совет: генерируйте все предметы одним батчем с одинаковым seed и style suffix — так цепочка выглядит серийной. Фон под предметами делайте прозрачным (в MJ: `--no background` или вырезайте в Photoshop/Figma; в SD — через `rembg`).

---

## 1. 12 предметов цепочки (иконки 256×256, экспорт WebP)

Все промпты уже включают тему и стиль; `--ar 1:1` и общий suffix можно добавлять автоматически.

| Тир | Предмет | Промпт |
|---|---|---|
| 1 | Бит | `tiny cheerful candy-like data cube with two button eyes, thick ink outline, coral and amber fills, white highlight dot, 2D flat vector game asset, Candy Tech Arcade style, centered` |
| 2 | Транзистор | `chunky toy transistor with three rounded legs and a smiling face, thick ink outline, cobalt and amber candy fills, white highlight dot, 2D flat vector game asset, Candy Tech Arcade style, centered` |
| 3 | Логический вентиль | `plump rounded logic gate module shaped like a smiling candy chip with two input pins, thick ink outline, teal and lime fills, white highlight dot, 2D flat vector game asset, Candy Tech Arcade style, centered` |
| 4 | Микросхема | `chubby microchip with rounded pins and a cheerful face, thick ink outline, cobalt and amber fills, white highlight dot, 2D flat vector game asset, Candy Tech Arcade style, centered` |
| 5 | Процессор | `bubbly toy CPU processor with rounded fin heatsink and happy eyes, thick ink outline, coral and amber fills, white highlight dot, 2D flat vector game asset, Candy Tech Arcade style, centered` |
| 6 | Нейрон | `friendly cartoon neuron cell with round nucleus and bouncy dendrites, thick ink outline, magenta and amber fills, white highlight dot, 2D flat vector game asset, Candy Tech Arcade style, centered` |
| 7 | Нейросеть | `cheerful neural network cloud of connected round nodes with glowing-free candy colors, thick ink outline, cobalt and magenta fills, white highlight dot, 2D flat vector game asset, Candy Tech Arcade style, centered` |
| 8 | Языковая модель | `playful toy speech device with rounded horn and chunky cards, thick ink outline, teal and coral fills, white highlight dot, 2D flat vector game asset, Candy Tech Arcade style, centered` |
| 9 | Мультимодальный ИИ | `happy round robot face with one big eye, sound wave and picture card toys orbiting, thick ink outline, lime and magenta fills, white highlight dot, 2D flat vector game asset, Candy Tech Arcade style, centered` |
| 10 | Автономный агент | `bouncy wind-up robot assistant holding a small map, thick ink outline, cobalt and amber fills, white highlight dot, 2D flat vector game asset, Candy Tech Arcade style, centered` |
| 11 | Сверхразум | `big bubbly mechanical brain with orbiting candy rings and a crown, thick ink outline, magenta and amber fills, white highlight dot, 2D flat vector game asset, Candy Tech Arcade style, centered` |
| 12 | Сингулярность | `radiant cheerful swirl singularity emblem with rounded rays and a star core, thick ink outline, magenta and amber fills, white highlight dot, 2D flat vector game asset, Candy Tech Arcade style, centered` |

---

## 2. Дата-центр (генератор)

- **Базовая иконка (256×256):** `cute rounded toy chip with a bold plus sign and a sparkle, thick ink outline, cobalt body with amber spark, white highlight dot, 2D flat vector game asset, Candy Tech Arcade style, centered --ar 1:1`
- **Апгрейды (опционально, 5 уровней):** добавьте в конец `level 2: extra antenna`, `level 3: little dial gauge`, `level 4: glowing-free energy core window`, `level 5: crowned chip with tiny stars`.

## 3. ИИ-мозг (иконка HUD 128×128)

```text
happy cartoon AI brain with a bold upward arrow inside, thick ink outline, magenta fill with amber arrow and white highlight dot, compact HUD icon, 2D flat vector game asset, Candy Tech Arcade style, centered --ar 1:1
```

## 4. Фоны

- **Портретный фон (поле и панели), 1080×1920:** `bright vertical sky gradient from #4cc9f0 to #a8e6cf, soft rounded rolling hills at the bottom in mint and lime, a few tiny floating bubbles and fluffy clouds at low opacity, empty center space for game board, flat vector illustration, Candy Tech Arcade style, no characters, no text --ar 9:16`
- **Ландшафтный фон (десктоп), 1920×1080:** `bright vertical sky gradient from #4cc9f0 to #a8e6cf, soft rounded rolling hills along the bottom edge, tiny floating bubbles and clouds near edges at low opacity, empty center for game board, flat vector illustration, Candy Tech Arcade style, no characters, no text --ar 16:9`

## 5. UI-кит

- **Панель:** `chunky rounded game UI card #fffdf7, thick dark ink #1b1f3b border 3px, corner radius 18px, hard offset shadow 0 5px 0 rgba(27,31,59,0.22) no blur, 2D flat vector game UI asset, Candy Tech Arcade style, no text --ar 3:4`
- **Кнопка:** `squishy candy arcade button with thick dark ink border 3px, rounded corners, hard offset shadow 5px below, coral or amber or cobalt or lime or magenta fill, white highlight dot, 2D flat vector game UI asset, no text --ar 3:1`
- **Рамка поля:** `rounded sunny game board frame #fffdf7 with thick dark ink border 3px, soft rounded cells with pastel inner borders, no blur, 2D flat vector game UI asset, no text --ar 5:7`
- **Частицы:** `set of round bouncy confetti pieces, candy dots, little stars and coins in coral amber cobalt lime magenta teal on transparent background, 2D flat vector game asset, Candy Tech Arcade style`

## 6. Обложка и иконка для каталога Яндекс Игр

**Финальные материалы (пакет N)** уже собраны из реальных элементов игры через headless Chrome в палитре и стиле игры — это основные файлы для карточки, ИИ-генерация не требуется:

- `store/icon-512.png` (512×512): маскот Битик на светлом диске с ink-обводкой, вокруг — круговая стрелка эволюции (amber с ink-контуром и белым бликом), небо-градиент и мягкие холмы; без текста, читается на 64 px.
- `store/cover-800x470.png` (800×470): небо-градиент с облаками и холмами, заголовок «НейроЭволюция», игровое поле с тирами 5–8, готовая карточка заказа, кнопка «Подарок дня» с капсулами серии, Битик happy и наклейка «Создай Сингулярность»; без UI-хрома модалок, отладочных и mock-надписей.
- `store/screens/16x9/01.png`, `02.png` и `store/screens/9x16/01.png`, `02.png` — реальные скриншоты игры на `?sdk=off` с mid-game состоянием: поле с тирами 5–8, готовые заказы, подарок дня, полоска цели, альбом достижений с лентой NEW.

Промпты ниже — запасной вариант, если понадобится перегенерировать растровые обложку/иконку сторонним генератором; держите те же палитру, ink-обводки и композицию.

- **Обложка 800×470:** `key art for merge puzzle game Neuro Evolution, Candy Tech Arcade style, sunny toy laboratory under a bright sky gradient #4cc9f0 to #a8e6cf with soft green hills, a smiling round robot mascot Bitik waving next to a glossy toy evolution chain from a tiny data cube to a big cheerful brain and swirling singularity, thick dark ink #1b1f3b outlines 3px, coral #ff4d6d amber #ffb703 cobalt #2b59ff lime #7bd932 magenta #ff4fa3 accents, white sticker highlights, hard offset shadows, 2D flat vector illustration, dynamic composition, no neon, no glow, no glass, no text, no logo --ar 800:470 --style raw --v 6`
- **Иконка 512×512:** `app icon for merge puzzle game Neuro Evolution, happy round robot mascot Bitik in Candy Tech Arcade style, thick dark ink #1b1f3b outlines 3px, magenta and amber body, white highlight dot, bright sky blue #4cc9f0 background with soft cloud, hard offset shadow, 2D flat vector game icon, no neon, no glow, no glass, bold silhouette, centered, no text --ar 1:1 --style raw --v 6`

> Для скриншотов используйте реальные кадры игры (десктоп 16:9 и мобильные 9:16), сделанные в актуальной палитре — солнечное небо, сочные candy-карточки, толстые ink-обводки; без неона, стекла, blur и тёмных фонов. Готовые файлы и их размеры — в `store/meta.md`.

---

## 7. Как подключать готовый арт

1. Экспортируйте иконки в **WebP** (256×256, quality 85, alpha quality 90) или в один **атлас** `items.webp` 4×3 (1024×768) + JSON с координатами; для UI используйте SVG или 2× PNG/WebP.
2. Замените вызовы `itemGlyph(tier)` в `js/ui.js` на `<img class="tile-img" src="assets/items/t{tier}.webp" alt="" loading="lazy">`; цвета рамок (`--c1/--c2`) остаются из `js/config.js`.
3. Генератор, мозг и маскот — `generatorGlyph()`, `brainGlyph()`, `mascotGlyph(stage)` в `js/ui.js`; обложка и иконка — в настройках игры в Консоли разработчика (не в архиве).
4. Фоны подключайте через CSS `background-image` с `image-set()` и WebP; для портрета и ландшафта — разные файлы через `@media (orientation: ...)`.
5. Проверьте суммарный вес ассетов (цель ≤ 1–2 МБ) и отсутствие внешних CDN-ссылок — все файлы должны лежать в архиве.
