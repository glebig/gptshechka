import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';
import { UI_ICON_NAMES, uiIcon } from '../js/icons.js';

const MAX_IOU = 0.80;
const SIZES = [20, 24];

function findChrome() {
  if (process.env.CHROME_PATH) {
    return fs.existsSync(process.env.CHROME_PATH) ? process.env.CHROME_PATH : null;
  }
  const candidates = [
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
    path.join(process.env.LOCALAPPDATA || '', 'Google/Chrome/Application/chrome.exe'),
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
  ].filter(Boolean);
  return candidates.find((p) => fs.existsSync(p)) || null;
}

/** Канонические UI-иконки: без алиасов, рендерящих ту же картинку. */
function canonicalIcons() {
  const seen = new Map();
  for (const name of UI_ICON_NAMES) {
    const svg = uiIcon(name);
    const key = svg.match(/ui-ico-([\w-]+)/)[1];
    if (!seen.has(key)) seen.set(key, svg.replace('<svg ', '<svg width="24" height="24" '));
  }
  return [...seen].map(([name, svg]) => ({ name, svg }));
}

test('силуэты UI-иконок в 1-битной маске 20 и 24px: попарный IoU ≤ 0.80', (t) => {
  const chrome = findChrome();
  if (!chrome) {
    const testsDir = path.dirname(fileURLToPath(import.meta.url));
    const chromeTests = fs.readdirSync(testsDir)
      .filter((f) => f.endsWith('.test.js'))
      .filter((f) => /function findChrome\(/.test(fs.readFileSync(path.join(testsDir, f), 'utf8')))
      .length;
    console.log(`skipped: ${chromeTests} (Chrome не найден, задайте CHROME_PATH)`);
    return t.skip('Chrome не найден (задайте CHROME_PATH)');
  }
  const icons = canonicalIcons();
  assert.ok(icons.length >= 32, `канонических иконок ${icons.length}`);

  const html = `<!doctype html><meta charset="utf-8"><pre id="sil-result">pending</pre><script>
(async () => {
  const icons = ${JSON.stringify(icons)};
  try {
    const imgs = await Promise.all(icons.map(({ name, svg }) => new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve({ name, img });
      img.onerror = () => reject(new Error('load ' + name));
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    })));
    const out = {};
    for (const size of ${JSON.stringify(SIZES)}) {
      const masks = imgs.map(({ name, img }) => {
        const c = document.createElement('canvas'); c.width = size; c.height = size;
        const ctx = c.getContext('2d', { willReadFrequently: true });
        ctx.drawImage(img, 0, 0, size, size);
        const d = ctx.getImageData(0, 0, size, size).data;
        const bits = new Uint8Array(size * size);
        let count = 0;
        for (let i = 0; i < bits.length; i++) if (d[i * 4 + 3] >= 128) { bits[i] = 1; count++; }
        return { name, bits, count };
      });
      const pairs = [];
      for (let i = 0; i < masks.length; i++) for (let j = i + 1; j < masks.length; j++) {
        const a = masks[i], b = masks[j];
        let inter = 0;
        for (let k = 0; k < a.bits.length; k++) if (a.bits[k] && b.bits[k]) inter++;
        const union = a.count + b.count - inter;
        pairs.push([a.name, b.name, +(union ? inter / union : 0).toFixed(4)]);
      }
      out[size] = pairs;
    }
    document.getElementById('sil-result').textContent = JSON.stringify(out);
  } catch (e) {
    document.getElementById('sil-result').textContent = JSON.stringify({ error: String(e) });
  }
})();
</script>`;

  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'neuro-sil-'));
  try {
    const htmlPath = path.join(dir, 'sil.html');
    fs.writeFileSync(htmlPath, html);
    const r = spawnSync(chrome, [
      '--headless=new', '--disable-gpu', '--no-sandbox', '--hide-scrollbars',
      '--force-device-scale-factor=1', '--virtual-time-budget=4000',
      '--user-data-dir=' + path.join(dir, 'profile'),
      '--dump-dom', pathToFileURL(htmlPath).href,
    ], { encoding: 'utf8', timeout: 30000, maxBuffer: 10 * 1024 * 1024 });
    const m = (r.stdout || '').match(/<pre id="sil-result">([\s\S]*?)<\/pre>/);
    assert.ok(m, `headless Chrome не вернул результат: ${r.error?.message || r.stderr?.slice(0, 300)}`);
    const out = JSON.parse(m[1]);
    assert.ok(!out.error, `ошибка растеризации: ${out.error}`);
    for (const size of SIZES) {
      const bad = out[size].filter(([, , iou]) => iou > MAX_IOU);
      assert.deepEqual(
        bad.map(([a, b, iou]) => `${a}/${b}=${iou}`),
        [],
        `${size}px: сливающиеся силуэты IoU > ${MAX_IOU}: ${bad.map(([a, b, iou]) => `${a}/${b}=${iou}`).join(', ')}`,
      );
      assert.equal(out[size].length, (icons.length * (icons.length - 1)) / 2, `${size}px: проверены все пары`);
    }
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
