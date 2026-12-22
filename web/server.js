/* DinoMuseum web — сервер веб-версии (без внешних зависимостей, только Node.js >= 18).
 *
 * Запуск:  node server.js        (или: npm start из папки web/)
 * Открыть: http://localhost:3000
 *
 * Сервер раздаёт статические файлы веб-приложения и предоставляет простое
 * API на /api/* . Данные хранятся в web/data.json (создаётся при первом
 * запуске из стартовых данных js/seed.js — тех же, что сидят в WPF-приложении).
 *
 * API:
 *   GET    /api/state           — всё состояние {exhibits, tours, staff, routes, attendances}
 *   POST   /api/reset           — пересоздать данные из сида
 *   POST   /api/exhibits        — добавить экспонат
 *   PATCH  /api/exhibits/:id    — изменить экспонат (например, статус)
 *   DELETE /api/exhibits/:id    — удалить экспонат
 *   POST   /api/tours           — добавить экскурсию
 *   DELETE /api/tours/:id       — удалить экскурсию
 */
'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');
const { buildSeedData } = require('./js/seed.js');

const ROOT = __dirname;
const DATA_FILE = path.join(ROOT, 'data.json');
const PORT = process.env.PORT || 3000;
const HOST = process.env.HOST || '0.0.0.0';
const MAX_BODY = 20 * 1024 * 1024; // 20 МБ — с запасом под фото экспонатов (data URL)

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.md': 'text/plain; charset=utf-8'
};

/* ---------------- хранение ---------------- */

let state = null;

function loadState() {
  try {
    if (fs.existsSync(DATA_FILE)) {
      state = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
      if (state && Array.isArray(state.exhibits)) return;
    }
  } catch (e) {
    console.error('Не удалось прочитать data.json, пересоздаю:', e.message);
  }
  state = buildSeedData();
  saveState();
}

function saveState() {
  const tmp = DATA_FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(state, null, 2), 'utf8');
  fs.renameSync(tmp, DATA_FILE);
}

function nextId(coll) {
  return coll.reduce((max, x) => Math.max(max, x.id || 0), 0) + 1;
}

/* ---------------- HTTP-утилиты ---------------- */

function sendJson(res, status, obj) {
  const body = obj === undefined ? '' : JSON.stringify(obj);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body)
  });
  res.end(body);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY) {
        reject(new Error('Слишком большой запрос'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8');
      if (!raw) return resolve({});
      try { resolve(JSON.parse(raw)); }
      catch (e) { reject(new Error('Некорректный JSON')); }
    });
    req.on('error', reject);
  });
}

/* ---------------- API ---------------- */

async function handleApi(req, res, urlPath) {
  const method = req.method || 'GET';
  const mExhibit = urlPath.match(/^\/api\/exhibits\/(\d+)$/);
  const mTour = urlPath.match(/^\/api\/tours\/(\d+)$/);

  try {
    if (method === 'GET' && urlPath === '/api/state') {
      return sendJson(res, 200, state);
    }

    if (method === 'POST' && urlPath === '/api/reset') {
      state = buildSeedData();
      saveState();
      return sendJson(res, 200, state);
    }

    if (method === 'POST' && urlPath === '/api/exhibits') {
      const body = await readBody(req);
      body.id = nextId(state.exhibits);
      if (!body.acquisitionDate) body.acquisitionDate = new Date().toISOString();
      state.exhibits.push(body);
      saveState();
      return sendJson(res, 201, body);
    }

    if (method === 'PATCH' && mExhibit) {
      const body = await readBody(req);
      const exhibit = state.exhibits.find((x) => x.id === +mExhibit[1]);
      if (!exhibit) return sendJson(res, 404, { error: 'Экспонат не найден' });
      delete body.id;
      Object.assign(exhibit, body);
      saveState();
      return sendJson(res, 200, exhibit);
    }

    if (method === 'DELETE' && mExhibit) {
      const before = state.exhibits.length;
      state.exhibits = state.exhibits.filter((x) => x.id !== +mExhibit[1]);
      if (state.exhibits.length === before) return sendJson(res, 404, { error: 'Экспонат не найден' });
      saveState();
      return sendJson(res, 200, { ok: true });
    }

    if (method === 'POST' && urlPath === '/api/tours') {
      const body = await readBody(req);
      body.id = nextId(state.tours);
      state.tours.push(body);
      saveState();
      return sendJson(res, 201, body);
    }

    if (method === 'DELETE' && mTour) {
      const before = state.tours.length;
      state.tours = state.tours.filter((x) => x.id !== +mTour[1]);
      if (state.tours.length === before) return sendJson(res, 404, { error: 'Экскурсия не найдена' });
      saveState();
      return sendJson(res, 200, { ok: true });
    }

    return sendJson(res, 404, { error: 'Неизвестный API-запрос' });
  } catch (e) {
    return sendJson(res, 400, { error: e.message });
  }
}

/* ---------------- статика ---------------- */

function handleStatic(req, res, urlPath) {
  let rel = decodeURIComponent(urlPath);
  if (rel === '/' || rel === '') rel = '/index.html';

  const filePath = path.normalize(path.join(ROOT, rel));
  if (!filePath.startsWith(ROOT)) {
    res.writeHead(403); return res.end('Forbidden');
  }
  if (filePath === DATA_FILE || filePath.endsWith('.tmp')) {
    res.writeHead(404); return res.end('Not found');
  }

  fs.stat(filePath, (err, stats) => {
    if (err || !stats.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end('Not found');
    }
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, {
      'Content-Type': MIME[ext] || 'application/octet-stream',
      'Content-Length': stats.size,
      // Код и разметку не кешируем (удобно при разработке), картинки — можно.
      'Cache-Control': (ext === '.jpg' || ext === '.jpeg' || ext === '.png')
        ? 'public, max-age=86400'
        : 'no-store'
    });
    fs.createReadStream(filePath).pipe(res);
  });
}

/* ---------------- запуск ---------------- */

loadState();

const server = http.createServer((req, res) => {
  let urlPath;
  try {
    urlPath = new URL(req.url, 'http://localhost').pathname;
  } catch (e) {
    res.writeHead(400); return res.end('Bad request');
  }
  if (urlPath.startsWith('/api/')) {
    handleApi(req, res, urlPath);
  } else if (req.method === 'GET' || req.method === 'HEAD') {
    handleStatic(req, res, urlPath);
  } else {
    res.writeHead(405); res.end('Method not allowed');
  }
});

server.listen(PORT, HOST, () => {
  console.log('DinoMuseum (web) запущен: http://localhost:' + PORT);
  console.log('Данные:', DATA_FILE);
});
