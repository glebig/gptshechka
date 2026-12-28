# Промпты для арта «НейроЭволюция» (Midjourney v6 / Stable Diffusion SDXL)

Игра работает на инлайн-SVG (см. `js/icons.js`) в стиле **«Бумажный НИИ»**: светлая бумага `#f2ead8` и панель `#faf5e6`, чернила `#2b2620` (вторичные `#6b5f4d`), сигнальный красный `#b3402a`, чертёжный синий `#2f5d8a`, зелёный «ПРИНЯТО» `#3e7a4e`, маркер-жёлтый `#e8b23a` (только как текстовыделитель, не свечение). Это лабораторный журнал советского НИИ: миллиметровка, чернильные чертежи, штампы, перфокарты. Этот файл нужен, если вы хотите заменить векторные глифы на растровый арт в том же стиле или подготовить обложку/иконку/скриншоты для страницы игры в Яндекс Играх.

## Единый стиль

**Style suffix** (добавляйте в конец каждого промпта):

```text
2D flat vector game asset, paper research institute style, vintage soviet lab journal aesthetic, light cream paper #f2ead8, dark ink #2b2620 outlines 2px, signal red #b3402a, blueprint blue #2f5d8a, stamp green #3e7a4e, marker yellow #e8b23a, flat fills, 45-degree ink hatching, hard offset shadow, stencil stamp details, subtle paper grain, centered composition, no text, no watermark, game UI icon style, crisp edges, 4k
```

**Negative prompt** (для SD/SDXL; в MJ используйте `--no text, watermark, letters, blurry, photorealistic, 3d render, neon, glow, glass, cyberpunk, glossy, gradient, dark background, purple, cyan, extra objects, cropped, frame, logo`):

```text
text, letters, watermark, signature, logo, photorealistic, 3D render, blurry, glow, neon, gradient, glassmorphism, glass, translucent panels, dark background, black background, cyberpunk, glossy plastic, purple, magenta, cyan, human face, hands, extra limbs, ugly, deformed, multiple objects, cropped, cut off, busy background
```

**Параметры Midjourney v6:** `--ar 1:1 --style raw --stylize 150 --v 6` (для фонов и обложки `--ar` меняется). Для SDXL: `steps 30, CFG 6.5, sampler DPM++ 2M Karras, 1024×1024`, затем апскейл до 512×512 (иконки) или 1024×1024 (крупные ассеты).

> Совет: генерируйте все предметы одним батчем с одинаковым seed и style suffix — так цепочка выглядит серийной. Фон под предметами делайте прозрачным (в MJ: `--no background` или вырезайте в Photoshop/Figma; в SD — через `rembg`).

---

## 1. 12 предметов цепочки (иконки 256×256, экспорт WebP)

Все промпты уже включают тему и стиль; `--ar 1:1` и общий suffix можно добавлять автоматически.

| Тир | Предмет | Промпт |
|---|---|---|
| 1 | Бит | `small ink-drawn data bit cube with binary marks, flat paper cutout look, dark ink outline, single 45-degree hatch tone, 2D flat vector game asset, paper research institute style, centered` |
| 2 | Транзистор | `stylized transistor component with three legs and a tiny paper label tag, dark ink outline 2px, flat fills with 45-degree hatch, 2D flat vector game asset, paper research institute style, centered` |
| 3 | Логический вентиль | `logic gate module shaped like an abstract AND symbol, ink schematic lines, flat paper face with blue hatch accent, 2D flat vector game asset, paper research institute style, centered` |
| 4 | Микросхема | `microchip with pins and stencil-stamped core mark, dark ink outline, flat colours with blueprint blue and paper cream, 2D flat vector game asset, paper research institute style, centered` |
| 5 | Процессор | `CPU processor with heat sink fins, dark ink outline, blueprint blue hatching and paper panel, stencil-stamp details, 2D flat vector game asset, paper research institute style, centered` |
| 6 | Нейрон | `stylized neuron cell like a vintage anatomy chart, dark ink outline, flat paper fill with blueprint blue nucleus and 45-degree hatch, 2D flat vector game asset, paper research institute style, centered` |
| 7 | Нейросеть | `neural network of connected nodes and ink wires, blueprint blue nodes on paper background, flat fills with hatching, 2D flat vector game asset, paper research institute style, centered` |
| 8 | Языковая модель | `vintage phonograph horn combined with index cards, dark ink outline, flat paper and blueprint blue details, 2D flat vector game asset, paper research institute style, centered` |
| 9 | Мультимодальный ИИ | `stencil-stamped round device with a small eye, sound wave and picture card orbiting, dark ink outline, flat colours plus blueprint blue hatch, 2D flat vector game asset, paper research institute style, centered` |
| 10 | Автономный агент | `small wind-up robot assistant holding a blueprint map, dark ink outline, flat paper fill with blueprint blue hatching and a stamp red accent, 2D flat vector game asset, paper research institute style, centered` |
| 11 | Сверхразум | `large ink-drawn mechanical brain with orbiting rings and paper tape, signal red accents, flat fills with 45-degree hatch, 2D flat vector game asset, paper research institute style, centered` |
| 12 | Сингулярность | `double round stencil stamp emblem enclosing a spiral singularity, signal red stamp ink on cream paper, flat fills, 45-degree hatching, 2D flat vector game asset, paper research institute style, centered` |

---

## 2. Дата-центр (генератор)

- **Базовая иконка (256×256):** `instrument rack cabinet labeled data centre, flat ink outline, rivets in corners, punch-card slot, paper panel with blueprint blue hatch, stencil labels, 2D flat vector game asset, paper research institute style, centered --ar 1:1`
- **Апгрейды (опционально, 5 уровней):** добавьте в конец `level 2: extra paper tape reel`, `level 3: gauge dials and ink tick marks`, `level 4: blueprint blue core window`, `level 5: full rack with stencil stamps and punch-card stack`.

## 3. ИИ-мозг (иконка HUD 128×128)

```text
ink-drawn mechanical AI brain with schematic circuit traces and paper tag, signal red accent, flat paper fill with 45-degree blueprint blue hatch, dark ink outline 2px, compact HUD icon, 2D flat vector game asset, paper research institute style, centered --ar 1:1
```

## 4. Фоны

- **Портретный фон (поле и панели), 1080×1920:** `light cream graph paper background #f2ead8, subtle millimeter grid, faint hand-drawn ink sketches of circles, formulas and arrows at the edges, low contrast, empty center space for game board, vintage research journal page, flat vector illustration, subtle paper grain, no characters, no text --ar 9:16`
- **Ландшафтный фон (десктоп), 1920×1080:** `light cream graph paper background #f2ead8, subtle millimeter grid, faint hand-drawn ink sketches of compasses, arrows and formulas along edges, low contrast, empty center for game board, vintage research journal page, flat vector illustration, subtle paper grain, no characters, no text --ar 16:9`

## 5. UI-кит

- **Панель:** `flat cream paper game UI panel #faf5e6, 2px dark ink border, tiny sharp corners, hard offset shadow 3px, subtle paper grain, rivet optional, 2D flat vector game UI asset, no text --ar 3:4`
- **Кнопка-штамп:** `flat rubber-stamp game button, uppercase stencil look, dark ink border 2px, hard offset shadow 3px, signal red or blueprint blue or marker yellow fill, no text --ar 3:1`
- **Рамка поля:** `graph paper game board frame with 2px ink border, punch-card perforation edge, corner rivets, flat vector game UI asset, no text --ar 5:7`
- **Частицы:** `set of small paper scraps, punched confetti and round ink stamp impressions in red, blue and yellow on transparent background, 2D flat vector game asset`

## 6. Обложка и иконка для каталога Яндекс Игр

- **Обложка 800×470:** `key art for merge puzzle game Neuro Evolution, paper research institute style, open soviet laboratory journal on light cream graph paper #f2ead8, hand-drawn ink evolution chain from small data bit through transistor, microchip, neural network to a double red round stamp singularity, ink #2b2620, signal red #b3402a, blueprint blue #2f5d8a, stamp green #3e7a4e, marker yellow #e8b23a flat accents, 2D flat vector illustration, bold ink outlines, subtle paper grain, dynamic composition, no neon, no glow, no glass, no text, no logo --ar 800:470 --style raw --v 6`
- **Иконка 512×512:** `app icon for merge puzzle game Neuro Evolution, ink-drawn mechanical AI brain stamped on a square cream paper card #faf5e6 with 2px dark ink border and hard offset shadow, small red round stamp singularity mark, paper research institute style, 2D flat vector game icon, no neon, no glow, no glass, bold outlines, centered, no text --ar 1:1 --style raw --v 6`

> Для скриншотов используйте реальные кадры игры (десктоп 16:9 и мобильные 9:16), сделанные в актуальной палитре — светлая бумага, чернила, штампы; без неона, стекла, blur и тёмных фонов.

---

## 7. Как подключать готовый арт

1. Экспортируйте иконки в **WebP** (256×256, quality 85, alpha quality 90) или в один **атлас** `items.webp` 4×3 (1024×768) + JSON с координатами; для UI используйте SVG или 2× PNG/WebP.
2. Замените вызовы `itemGlyph(tier)` в `js/ui.js` на `<img class="tile-img" src="assets/items/t{tier}.webp" alt="" loading="lazy">`; цвета рамок (`--c1/--c2`) остаются из `js/config.js`.
3. Генератор и мозг — `generatorGlyph()` / `brainGlyph()` в `js/ui.js`, обложка и иконка — в настройках игры в Консоли разработчика (не в архиве).
4. Фоны подключайте через CSS `background-image` с `image-set()` и WebP; для портрета и ландшафта — разные файлы через `@media (orientation: ...)`.
5. Проверьте суммарный вес ассетов (цель ≤ 1–2 МБ) и отсутствие внешних CDN-ссылок — все файлы должны лежать в архиве.
