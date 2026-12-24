# Промпты для арта «НейроЭволюция» (Midjourney v6 / Stable Diffusion SDXL)

Игра сейчас работает на инлайн-SVG (см. `js/icons.js`), поэтому арт не обязателен для запуска. Этот файл нужен, если вы хотите заменить векторные глифы на растровый арт в едином стиле или подготовить обложку/иконку для страницы игры в Яндекс Играх.

## Единый стиль

**Style suffix** (добавляйте в конец каждого промпта):

```text
2D isometric vector game asset, clean thick dark outlines, soft cel shading, glossy highlights, neon rim light, dark deep-navy background, vibrant cyan-magenta-violet palette, high contrast, centered composition, no text, no watermark, game UI icon style, crisp edges, 4k
```

**Negative prompt** (для SD/SDXL; в MJ используйте `--no text, watermark, letters, blurry, photorealistic, 3d render, low contrast, extra objects, cropped, frame, logo`):

```text
text, letters, watermark, signature, logo, photorealistic, 3D render, blurry, low contrast, noisy, jpeg artifacts, cropped, cut off, busy background, human face, hands, extra limbs, ugly, deformed, multiple objects
```

**Параметры Midjourney v6:** `--ar 1:1 --style raw --stylize 180 --v 6` (для фонов и обложки `--ar` меняется). Для SDXL: `steps 30, CFG 6.5, sampler DPM++ 2M Karras, 1024×1024`, затем апскейл до 512×512 (иконки) или 1024×1024 (крупные ассеты).

> Совет: генерируйте все предметы одним батчем с одинаковым seed и style suffix — так цепочка выглядит серийной. Фон под предметами делайте прозрачным (в MJ: `--no background` или вырезайте в Photoshop/Figma; в SD — через `rembg`).

---

## 1. 12 предметов цепочки (иконки 256×256, экспорт WebP)

Все промпты уже включают тему и стиль; `--ar 1:1` и общий suffix можно добавлять автоматически.

| Тир | Предмет | Промпт |
|---|---|---|
| 1 | Бит | `glowing cyan data bit, tiny luminous cube with binary sparkles, core of information, cute isometric icon, 2D isometric vector game asset, clean thick dark outlines, soft cel shading, neon rim light, dark deep-navy background, centered` |
| 2 | Транзистор | `retro transistor component with three metal legs, glowing green indicator, isometric icon, 2D isometric vector game asset, clean thick dark outlines, soft cel shading, neon rim light, dark deep-navy background, centered` |
| 3 | Логический вентиль | `logic gate microchip shaped like abstract AND/OR symbol, teal glowing circuit traces, isometric icon, 2D isometric vector game asset, clean thick dark outlines, soft cel shading, neon rim light, dark deep-navy background, centered` |
| 4 | Микросхема | `silicon microchip with golden pins and glowing blue core, isometric icon, 2D isometric vector game asset, clean thick dark outlines, soft cel shading, neon rim light, dark deep-navy background, centered` |
| 5 | Процессор | `powerful CPU processor with heatsink and purple neon energy flowing through circuits, isometric icon, 2D isometric vector game asset, clean thick dark outlines, soft cel shading, neon rim light, dark deep-navy background, centered` |
| 6 | Нейрон | `stylized biological neuron with glowing violet synapses and dendrites, isometric icon, 2D isometric vector game asset, clean thick dark outlines, soft cel shading, neon rim light, dark deep-navy background, centered` |
| 7 | Нейросеть | `neural network cube of connected glowing nodes and layers, purple magenta energy lines, isometric icon, 2D isometric vector game asset, clean thick dark outlines, soft cel shading, neon rim light, dark deep-navy background, centered` |
| 8 | Языковая модель | `futuristic holographic language model sphere made of floating words and speech bubbles, magenta glowing core, isometric icon, 2D isometric vector game asset, clean thick dark outlines, soft cel shading, neon rim light, dark deep-navy background, centered` |
| 9 | Мультимодальный ИИ | `multimodal AI orb with eye, sound waves, text and image symbols orbiting, pink-magenta glow, isometric icon, 2D isometric vector game asset, clean thick dark outlines, soft cel shading, neon rim light, dark deep-navy background, centered` |
| 10 | Автономный агент | `autonomous AI agent robot assistant holding glowing holographic map, orange neon accents, isometric icon, 2D isometric vector game asset, clean thick dark outlines, soft cel shading, neon rim light, dark deep-navy background, centered` |
| 11 | Сверхинтеллект | `superintelligence golden cosmic brain surrounded by orbiting rings of light and data streams, yellow-gold glow, isometric icon, 2D isometric vector game asset, clean thick dark outlines, soft cel shading, neon rim light, dark deep-navy background, centered` |
| 12 | Сингулярность | `technological singularity event, radiant golden-white cybernetic spiral galaxy with infinite data streams and god-rays, epic centerpiece, isometric icon, 2D isometric vector game asset, clean thick dark outlines, soft cel shading, neon rim light, dark deep-navy background, centered` |

---

## 2. Дата-центр (генератор)

- **Базовая иконка (256×256):** `futuristic server data center building with glowing cyan racks and small antenna, isometric game building, 2D isometric vector game asset, clean thick dark outlines, soft cel shading, neon rim light, dark deep-navy background, centered --ar 1:1`
- **Апгрейды (опционально, 5 уровней):** добавьте в конец `level 2: extra glowing rack`, `level 3: holographic shield ring`, `level 4: quantum core glow`, `level 5: full quantum data center with orbiting energy rings`.

## 3. ИИ-мозг (иконка HUD 128×128)

```text
glowing cybernetic AI brain with circuit board patterns and neural sparks, cyan and magenta neon, compact HUD icon, 2D isometric vector game asset, clean thick dark outlines, soft cel shading, neon rim light, dark deep-navy background, centered --ar 1:1
```

## 4. Фоны

- **Портретный фон (поле и панели), 1080×1920:** `dark futuristic neural network laboratory background, deep navy and violet gradient, subtle glowing circuit lines and floating particles, soft bokeh, empty center space for game board, 2D vector illustration, clean thick outlines, neon accents, no characters, no text --ar 9:16`
- **Ландшафтный фон (десктоп), 1920×1080:** `dark futuristic neural network laboratory background, deep navy and violet gradient, glowing circuit lines, holographic data streams on the sides, empty center for game board, 2D vector illustration, clean outlines, neon accents, no characters, no text --ar 16:9`

## 5. UI-кит

- **Панель/стекло:** `glassy dark neon game UI panel, rounded corners, thin cyan-violet border, translucent deep-navy fill, subtle inner glow, 2D vector game UI asset, no text --ar 3:4`
- **Кнопка основная:** `rounded neon game button, cyan-to-violet gradient, glass highlight, subtle glow, 2D vector game UI asset, no text --ar 3:1`
- **Рамка поля:** `ornate sci-fi game board frame with glowing cyan corner brackets and soft circuit details, 2D vector game UI asset, no text --ar 5:7`
- **Звёзды/частицы:** `set of small glowing particles, stars and plus-shaped sparkles, cyan magenta yellow, scattered on transparent black background, 2D vector game asset`

## 6. Обложка и иконка для каталога Яндекс Игр

- **Обложка 800×470:** `key art for merge puzzle game Neuro Evolution, in the center a glowing golden AI brain evolving from small cyan data bit through transistor, microchip, neural network to cosmic singularity, upward spiral of glowing icons, dark navy neon background, vibrant cyan-magenta-gold palette, 2D isometric vector game style, clean thick outlines, dynamic composition, no text, no logo --ar 800:470 --style raw --v 6`
- **Иконка 512×512:** `app icon for merge puzzle game Neuro Evolution, big glowing AI brain with circuit patterns and a small golden singularity spark, cyan-magenta neon on deep navy rounded-square background, 2D vector game icon, thick outlines, glossy, centered, no text --ar 1:1 --style raw --v 6`

---

## 7. Как подключать готовый арт

1. Экспортируйте иконки в **WebP** (256×256, quality 85, alpha quality 90) или в один **атлас** `items.webp` 4×3 (1024×768) + JSON с координатами; для UI используйте SVG или 2× PNG/WebP.
2. Замените вызовы `itemGlyph(tier)` в `js/ui.js` на `<img class="tile-img" src="assets/items/t{tier}.webp" alt="" loading="lazy">`; цвета рамок/свечения остаются из `js/config.js`.
3. Генератор и мозг — `generatorGlyph()` / `brainGlyph()` в `js/ui.js`, обложка — в настройках игры в Консоли разработчика (не в архиве).
4. Фоны подключайте через CSS `background-image` с `image-set()` и WebP; для портрета и ландшафта — разные файлы через `@media (orientation: ...)`.
5. Проверьте суммарный вес ассетов (цель ≤ 1–2 МБ) и отсутствие внешних CDN-ссылок — все файлы должны лежать в архиве.
