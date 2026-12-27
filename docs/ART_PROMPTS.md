# Промпты для арта «НейроЭволюция» (Midjourney v6 / Stable Diffusion SDXL)

Игра работает на инлайн-SVG (см. `js/icons.js`) в стиле **«тёплая ретро-лаборатория»**: графит `#1e1e24`, янтарь `#ffb347`, латунь `#d4af37`, приглушённый зелёный `#8fae86`, кремовый `#f0e6d2`. Этот файл нужен, если вы хотите заменить векторные глифы на растровый арт в том же стиле или подготовить обложку/иконку/скриншоты для страницы игры в Яндекс Играх.

## Единый стиль

**Style suffix** (добавляйте в конец каждого промпта):

```text
2D flat vector game asset, warm retro-futuristic laboratory style, graphite charcoal background, amber and brass highlights, muted sage green accents, cream details, clean bold outlines, matte shading, subtle paper grain, centered composition, no text, no watermark, game UI icon style, crisp edges, 4k
```

**Negative prompt** (для SD/SDXL; в MJ используйте `--no text, watermark, letters, blurry, photorealistic, 3d render, neon, glass, cyberpunk, glossy, low contrast, extra objects, cropped, frame, logo`):

```text
text, letters, watermark, signature, logo, photorealistic, 3D render, blurry, low contrast, noisy, jpeg artifacts, cropped, cut off, busy background, neon, glowing glass, glassmorphism, cyberpunk, human face, hands, extra limbs, ugly, deformed, multiple objects
```

**Параметры Midjourney v6:** `--ar 1:1 --style raw --stylize 150 --v 6` (для фонов и обложки `--ar` меняется). Для SDXL: `steps 30, CFG 6.5, sampler DPM++ 2M Karras, 1024×1024`, затем апскейл до 512×512 (иконки) или 1024×1024 (крупные ассеты).

> Совет: генерируйте все предметы одним батчем с одинаковым seed и style suffix — так цепочка выглядит серийной. Фон под предметами делайте прозрачным (в MJ: `--no background` или вырезайте в Photoshop/Figma; в SD — через `rembg`).

---

## 1. 12 предметов цепочки (иконки 256×256, экспорт WebP)

Все промпты уже включают тему и стиль; `--ar 1:1` и общий suffix можно добавлять автоматически.

| Тир | Предмет | Промпт |
|---|---|---|
| 1 | Бит | `small brass data bit cube with engraved binary marks, warm amber indicator, matte metal, retro laboratory instrument, isometric icon, 2D flat vector game asset, warm retro-futuristic laboratory style, graphite background, amber highlights, muted sage accents, clean bold outlines, centered` |
| 2 | Транзистор | `retro transistor component with three brass legs and warm amber status lamp, vintage lab component, isometric icon, 2D flat vector game asset, warm retro-futuristic laboratory style, graphite background, amber and brass highlights, clean bold outlines, centered` |
| 3 | Логический вентиль | `logic gate module shaped like abstract AND symbol, brass frame, muted sage green indicator lines, retro laboratory hardware, isometric icon, 2D flat vector game asset, warm retro-futuristic laboratory style, graphite background, clean bold outlines, centered` |
| 4 | Микросхема | `silicon microchip with brass pins and warm amber core, vintage laboratory component, isometric icon, 2D flat vector game asset, warm retro-futuristic laboratory style, graphite background, amber and brass highlights, clean bold outlines, centered` |
| 5 | Процессор | `powerful CPU processor with brass heatsink and muted sage green circuit traces, retro computing hardware, isometric icon, 2D flat vector game asset, warm retro-futuristic laboratory style, graphite background, amber highlights, clean bold outlines, centered` |
| 6 | Нейрон | `stylized neuron with warm amber synapses and cream dendrites, vintage anatomy model look, isometric icon, 2D flat vector game asset, warm retro-futuristic laboratory style, graphite background, amber and brass highlights, clean bold outlines, centered` |
| 7 | Нейросеть | `neural network cube of connected brass nodes and warm cream wire lines, retro laboratory sculpture, isometric icon, 2D flat vector game asset, warm retro-futuristic laboratory style, graphite background, amber highlights, clean bold outlines, centered` |
| 8 | Языковая модель | `vintage brass phonograph horn combined with index cards of words, warm amber details, retro language laboratory, isometric icon, 2D flat vector game asset, warm retro-futuristic laboratory style, graphite background, cream accents, clean bold outlines, centered` |
| 9 | Мультимодальный ИИ | `warm brass orb with small eye, sound wave and picture symbols orbiting, amber and muted sage details, retro-futuristic laboratory instrument, isometric icon, 2D flat vector game asset, warm retro-futuristic laboratory style, graphite background, cream accents, clean bold outlines, centered` |
| 10 | Автономный агент | `small brass clockwork robot assistant holding a cream blueprint map, warm amber gears, retro laboratory automaton, isometric icon, 2D flat vector game asset, warm retro-futuristic laboratory style, graphite background, muted sage accents, clean bold outlines, centered` |
| 11 | Сверхразум | `brass and amber mechanical brain with orbiting brass rings and cream data ribbon, warm laboratory centerpiece, isometric icon, 2D flat vector game asset, warm retro-futuristic laboratory style, graphite background, amber and brass highlights, clean bold outlines, centered` |
| 12 | Сингулярность | `radiant brass spiral mechanism opening into warm amber light, cream and gold rays, retro laboratory singularity device, epic centerpiece, isometric icon, 2D flat vector game asset, warm retro-futuristic laboratory style, graphite background, amber and brass highlights, clean bold outlines, centered` |

---

## 2. Дата-центр (генератор)

- **Базовая иконка (256×256):** `retro laboratory mainframe cabinet with brass racks and warm amber indicator lamps, small antenna, isometric game building, 2D flat vector game asset, warm retro-futuristic laboratory style, graphite background, amber and brass highlights, clean bold outlines, centered --ar 1:1`
- **Апгрейды (опционально, 5 уровней):** добавьте в конец `level 2: extra brass rack with sage green lamps`, `level 3: cream gauge dials and paper tape`, `level 4: warm amber core chamber`, `level 5: full brass mainframe with rotating cream rings`.

## 3. ИИ-мозг (иконка HUD 128×128)

```text
brass and amber mechanical brain with engraved circuit traces and warm cream neural sparks, compact HUD icon, 2D flat vector game asset, warm retro-futuristic laboratory style, graphite background, amber and brass highlights, clean bold outlines, centered --ar 1:1
```

## 4. Фоны

- **Портретный фон (поле и панели), 1080×1920:** `warm retro-futuristic laboratory wall background, charcoal graphite panels with subtle paper grain, thin brass pipes and warm amber lamps at edges, muted sage green accents, empty center space for game board, 2D flat vector illustration, clean outlines, subtle grain, no characters, no text --ar 9:16`
- **Ландшафтный фон (десктоп), 1920×1080:** `warm retro-futuristic laboratory wall background, charcoal graphite panels with subtle paper grain, brass pipes and warm amber lamps on the sides, muted sage green details, empty center for game board, 2D flat vector illustration, clean outlines, subtle grain, no characters, no text --ar 16:9`

## 5. UI-кит

- **Панель:** `matte graphite game UI panel, rounded corners, thin brass border, solid fill, hard drop shadow, subtle paper grain, 2D flat vector game UI asset, no text --ar 3:4`
- **Кнопка основная:** `retro laboratory game button, warm amber fill, dark graphite text area, brass border, hard bottom shadow, 2D flat vector game UI asset, no text --ar 3:1`
- **Рамка поля:** `retro laboratory game board frame with brass corner brackets and muted sage green details, matte graphite fill, 2D flat vector game UI asset, no text --ar 5:7`
- **Частицы:** `set of small warm cream and amber geometric sparkles and brass dots, scattered on transparent background, 2D flat vector game asset`

## 6. Обложка и иконка для каталога Яндекс Игр

- **Обложка 800×470:** `key art for merge puzzle game Neuro Evolution, warm retro-futuristic laboratory, center brass and amber mechanical AI brain evolving from small brass data bit through transistor, microchip, neural network to golden singularity spiral, graphite charcoal background, amber #ffb347, brass #d4af37, muted sage #8fae86 and cream palette, 2D flat vector game style, clean bold outlines, subtle paper grain, dynamic composition, no text, no logo --ar 800:470 --style raw --v 6`
- **Иконка 512×512:** `app icon for merge puzzle game Neuro Evolution, brass and amber mechanical AI brain with engraved circuit patterns and a small warm golden singularity spark, graphite rounded-square background, warm retro-futuristic laboratory style, 2D flat vector game icon, bold outlines, centered, no text --ar 1:1 --style raw --v 6`

> Для скриншотов используйте реальные кадры игры (десктоп 16:9 и мобильные 9:16), сделанные в актуальной палитре — без неона, стекла и blur-эффектов.

---

## 7. Как подключать готовый арт

1. Экспортируйте иконки в **WebP** (256×256, quality 85, alpha quality 90) или в один **атлас** `items.webp` 4×3 (1024×768) + JSON с координатами; для UI используйте SVG или 2× PNG/WebP.
2. Замените вызовы `itemGlyph(tier)` в `js/ui.js` на `<img class="tile-img" src="assets/items/t{tier}.webp" alt="" loading="lazy">`; цвета рамок/подсветки остаются из `js/config.js`.
3. Генератор и мозг — `generatorGlyph()` / `brainGlyph()` в `js/ui.js`, обложка и иконка — в настройках игры в Консоли разработчика (не в архиве).
4. Фоны подключайте через CSS `background-image` с `image-set()` и WebP; для портрета и ландшафта — разные файлы через `@media (orientation: ...)`.
5. Проверьте суммарный вес ассетов (цель ≤ 1–2 МБ) и отсутствие внешних CDN-ссылок — все файлы должны лежать в архиве.
