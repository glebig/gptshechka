#!/usr/bin/env node
/**
 * Сборка архива для загрузки в Консоль разработчика Яндекс Игр: `npm run build`.
 * Zero-dependency ZIP (deflate через встроенный node:zlib).
 *
 * В архив попадают только файлы игры: index.html, css/, js/, assets/.
 * Материалы карточки store/, документация и тесты в ZIP не входят (исключены явно).
 * Файл sdk.js НЕ включается: на платформе путь /sdk.js обслуживает сам Яндекс
 * (подключение <script src="/sdk.js"> остаётся в index.html).
 * assets/fonts/ — self-hosted WOFF2 (Nunito 400–900) и лицензия OFL: без CDN-запросов.
 *
 * Результат: dist/neuro-evolution-v<version>.zip
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
const INCLUDE = ['index.html', 'css', 'js', 'assets'];
const EXCLUDE_EXT = new Set(['.map']);
const EXCLUDE_TOP = new Set(['store']); // материалы карточки — вне ZIP
const DIST = path.join(ROOT, 'dist');
const OUT = path.join(DIST, `neuro-evolution-v${pkg.version}.zip`);

// ─── CRC32 ───────────────────────────────────────────────────────────────────
const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function dosDateTime(d) {
  const time = ((d.getHours() & 0x1f) << 11) | ((d.getMinutes() & 0x3f) << 5) | ((d.getSeconds() >> 1) & 0x1f);
  const date = (((d.getFullYear() - 1980) & 0x7f) << 9) | (((d.getMonth() + 1) & 0x0f) << 5) | (d.getDate() & 0x1f);
  return { time, date };
}

function collectFiles() {
  const out = [];
  const walk = (abs, rel) => {
    const stat = fs.statSync(abs);
    if (stat.isDirectory()) {
      for (const name of fs.readdirSync(abs).sort()) {
        if (name.startsWith('.')) continue;
        walk(path.join(abs, name), rel ? `${rel}/${name}` : name);
      }
    } else if (stat.isFile()) {
      if (EXCLUDE_EXT.has(path.extname(abs).toLowerCase())) return;
      // Исключаем только заглушку /sdk.js в корне (её отдаёт площадка), но не модуль js/sdk.js.
      if (rel.toLowerCase() === 'sdk.js') return;
      if (EXCLUDE_TOP.has(rel.split('/')[0].toLowerCase())) return;
      out.push({ abs, rel });
    }
  };
  for (const entry of INCLUDE) {
    const abs = path.join(ROOT, entry);
    if (!fs.existsSync(abs)) throw new Error(`Не найден обязательный файл/папка: ${entry}`);
    walk(abs, entry);
  }
  return out;
}

function verifyListing(files) {
  const bad = files.filter((f) => {
    const rel = f.rel.toLowerCase();
    return rel === 'sdk.js' || EXCLUDE_TOP.has(rel.split('/')[0]);
  });
  if (bad.length) throw new Error(`Лишние файлы в архиве: ${bad.map((f) => f.rel).join(', ')}`);
}

function buildZip(files) {
  const now = new Date();
  const { time, date } = dosDateTime(now);
  const localParts = [];
  const centralParts = [];
  let offset = 0;

  for (const f of files) {
    const raw = fs.readFileSync(f.abs);
    const comp = zlib.deflateRawSync(raw, { level: 9 });
    const crc = crc32(raw);
    const name = Buffer.from(f.rel, 'utf8');

    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);   // signature
    local.writeUInt16LE(20, 4);           // version needed
    local.writeUInt16LE(0x0800, 6);       // UTF-8 names
    local.writeUInt16LE(8, 8);            // deflate
    local.writeUInt16LE(time, 10);
    local.writeUInt16LE(date, 12);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(comp.length, 18);
    local.writeUInt32LE(raw.length, 22);
    local.writeUInt16LE(name.length, 26);
    local.writeUInt16LE(0, 28);           // extra len
    localParts.push(local, name, comp);

    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0); // signature
    central.writeUInt16LE(20, 4);         // version made by
    central.writeUInt16LE(20, 6);         // version needed
    central.writeUInt16LE(0x0800, 8);
    central.writeUInt16LE(8, 10);
    central.writeUInt16LE(time, 12);
    central.writeUInt16LE(date, 14);
    central.writeUInt32LE(crc, 16);
    central.writeUInt32LE(comp.length, 20);
    central.writeUInt32LE(raw.length, 24);
    central.writeUInt16LE(name.length, 28);
    central.writeUInt16LE(0, 30);         // extra
    central.writeUInt16LE(0, 32);         // comment
    central.writeUInt16LE(0, 34);         // disk
    central.writeUInt16LE(0, 36);         // internal attrs
    central.writeUInt32LE(0, 38);         // external attrs
    central.writeUInt32LE(offset, 42);    // local header offset
    centralParts.push(central, name);

    offset += local.length + name.length + comp.length;
  }

  const centralBuf = Buffer.concat(centralParts);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(files.length, 8);
  eocd.writeUInt16LE(files.length, 10);
  eocd.writeUInt32LE(centralBuf.length, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);
  return Buffer.concat([...localParts, centralBuf, eocd]);
}

const files = collectFiles();
verifyListing(files);
const zip = buildZip(files);
fs.mkdirSync(DIST, { recursive: true });
fs.writeFileSync(OUT, zip);

let rawTotal = 0;
for (const f of files) rawTotal += fs.statSync(f.abs).size;
console.log(`Архив собран: ${path.relative(ROOT, OUT)}`);
console.log(`Файлов: ${files.length}, исходный размер: ${(rawTotal / 1024).toFixed(1)} КБ, архив: ${(zip.length / 1024).toFixed(1)} КБ`);
console.log('Содержимое:');
for (const f of files) console.log('  ' + f.rel);
console.log('Проверка листинга: OK (store/ и корневой sdk.js отсутствуют)');
console.log('\nЗагрузите этот ZIP в Консоль разработчика Яндекс Игр (Черновик → Загрузить архив).');
