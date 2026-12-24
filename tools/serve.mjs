#!/usr/bin/env node
/**
 * Локальный статический сервер без зависимостей: `npm start`.
 * Раздаёт файлы игры из корня репозитория с no-cache и заглушкой /sdk.js
 * (на платформе Яндекс Игр этот путь обслуживает сам Яндекс).
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = Number(process.env.PORT || 5173);
const HOST = process.env.HOST || '0.0.0.0';

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
  '.mp3': 'audio/mpeg',
  '.ogg': 'audio/ogg',
  '.wav': 'audio/wav',
  '.woff2': 'font/woff2',
};

const SDK_STUB = `/* Локальная заглушка /sdk.js: вне площадки Яндекс Игр SDK недоступен.
   Игра автоматически включает mock-режим (см. js/sdk.js). */
`;

const server = http.createServer((req, res) => {
  try {
    const method = (req.method || 'GET').toUpperCase();
    if (method !== 'GET' && method !== 'HEAD') {
      res.writeHead(405, { 'Content-Type': 'text/plain; charset=utf-8', Allow: 'GET, HEAD' });
      res.end('Method Not Allowed');
      return;
    }
    let pathname;
    try {
      pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    } catch {
      res.writeHead(400); res.end('Bad Request'); return;
    }
    if (pathname === '/sdk.js') {
      res.writeHead(200, { 'Content-Type': 'text/javascript; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(method === 'HEAD' ? undefined : SDK_STUB);
      return;
    }
    if (pathname === '/favicon.ico') {
      res.writeHead(204); res.end(); return;
    }
    if (pathname.endsWith('/')) pathname += 'index.html';
    const filePath = path.resolve(ROOT, '.' + pathname);
    if (filePath !== ROOT && !filePath.startsWith(ROOT + path.sep)) {
      res.writeHead(403); res.end('Forbidden'); return;
    }
    let stat;
    try { stat = fs.statSync(filePath); } catch { stat = null; }
    let target = filePath;
    if (stat && stat.isDirectory()) target = path.join(filePath, 'index.html');
    let data;
    try { data = fs.readFileSync(target); } catch {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end('404 Not Found: ' + pathname);
      return;
    }
    const ext = path.extname(target).toLowerCase();
    res.writeHead(200, {
      'Content-Type': MIME[ext] || 'application/octet-stream',
      'Content-Length': data.length,
      'Cache-Control': 'no-store, no-cache, must-revalidate',
      'X-Content-Type-Options': 'nosniff',
    });
    res.end(method === 'HEAD' ? undefined : data);
  } catch (e) {
    console.error('[serve] error:', e);
    try { res.writeHead(500); res.end('Internal Server Error'); } catch { /* ignore */ }
  }
});

server.on('error', (e) => {
  if (e.code === 'EADDRINUSE') {
    console.error(`Порт ${PORT} занят. Запусти с другим портом: PORT=5174 npm start`);
    process.exit(1);
  }
  throw e;
});

server.listen(PORT, HOST, () => {
  console.log('НейроЭволюция — локальный сервер запущен:');
  console.log(`  → http://localhost:${PORT}/`);
  const nets = os.networkInterfaces();
  for (const list of Object.values(nets)) {
    for (const net of list || []) {
      if (net.family === 'IPv4' && !net.internal) {
        console.log(`  → http://${net.address}:${PORT}/  (для проверки на телефоне в той же Wi-Fi сети)`);
      }
    }
  }
  console.log('Параметры отладки: ?sdk=mock (принудительно mock), ?sdk=off (без SDK).');
});
