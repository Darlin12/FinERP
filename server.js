import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { randomBytes, scrypt, scryptSync, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { pathToFileURL } from 'node:url';

const scryptAsync = promisify(scrypt);
const DEMO_EMAIL = 'demo@finerp.example';
const DEMO_PASSWORD = 'FinERP-Demo24';
const sessionMs = 30 * 60_000;
const token = () => randomBytes(32).toString('hex');
const safeEqual = (a, b) => {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const one = Buffer.from(a), two = Buffer.from(b);
  return one.length === two.length && timingSafeEqual(one, two);
};
const assetTypes = {
  '/': ['index.html', 'text/html; charset=utf-8'],
  '/index.html': ['index.html', 'text/html; charset=utf-8'],
  '/styles.css': ['styles.css', 'text/css; charset=utf-8'],
  '/app.js': ['app.js', 'text/javascript; charset=utf-8'],
  '/model.js': ['model.js', 'text/javascript; charset=utf-8']
};
const panel = {
  movimientos: [
    ['12 dic. 2026', 'Cobro de factura', 'Banco operativo', '+ RD$ 48,000'],
    ['11 dic. 2026', 'Pago a proveedor', 'Banco operativo', '− RD$ 23,400'],
    ['10 dic. 2026', 'Cobro de factura', 'Caja general', '+ RD$ 15,600']
  ],
  presupuestos: [
    ['Operaciones', 'RD$ 240,000', 'RD$ 160,000', 'RD$ 80,000'],
    ['Administración', 'RD$ 120,000', 'RD$ 72,000', 'RD$ 48,000']
  ],
  reportes: [
    ['Flujo de caja', 'Diciembre 2026', 'Preliminar'],
    ['Ejecución de presupuesto', 'Diciembre 2026', 'Preliminar']
  ]
};

function reply(res, status, body, headers = {}) {
  res.writeHead(status, {
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    ...(body === undefined ? {} : {'Content-Type': 'application/json; charset=utf-8'}),
    ...headers
  });
  res.end(body === undefined ? undefined : JSON.stringify(body));
}
function cookie(name, value, seconds) {
  return `${name}=${value}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${seconds}`;
}
function readCookies(header = '') {
  return new Map(header.split(';').map(part => {
    const i = part.indexOf('=');
    return i < 0 ? ['', ''] : [part.slice(0, i).trim(), part.slice(i + 1).trim()];
  }));
}
function readJson(req) {
  return new Promise((resolve, reject) => {
    let size = 0, exceeded = false;
    const chunks = [];
    req.on('data', chunk => {
      size += chunk.length;
      if (size > 4096) {
        if (!exceeded) reject(Object.assign(new Error('Payload too large'), {status: 413}));
        exceeded = true;
      } else {
        chunks.push(chunk);
      }
    });
    req.on('end', () => {
      if (exceeded) return;
      try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8'))); }
      catch { reject(Object.assign(new Error('Invalid JSON'), {status: 400})); }
    });
    req.on('error', reject);
  });
}

export function makeServer() {
  const demoSalt = randomBytes(16);
  const demoHash = scryptSync(DEMO_PASSWORD, demoSalt, 64);
  const sessions = new Map();
  let failed = 0, blockedUntil = 0, pending = 0;
  return createServer({ requestTimeout: 10_000 }, async (req, res) => {
    const path = req.url?.split('?')[0] ?? '/';
    const method = req.method;
    const cookies = readCookies(req.headers.cookie);
    const id = cookies.get('finerp_session');
    const now = Date.now();
    if (id && (sessions.get(id) ?? 0) <= now) sessions.delete(id);
    const authorized = Boolean(id && sessions.has(id));
    try {
      if (method === 'GET' && path === '/api/acceso/token') {
        const csrf = token();
        return reply(res, 200, {token: csrf}, {'Set-Cookie': cookie('finerp_csrf', csrf, 300)});
      }
      if (method === 'POST' && (path === '/api/acceso' || path === '/api/salir')) {
        if (!safeEqual(cookies.get('finerp_csrf'), req.headers['x-csrf-token'])) {
          req.resume();
          return reply(res, 403, {error: 'Solicitud no válida.'});
        }
        if (path === '/api/salir') {
          req.resume();
          if (id) sessions.delete(id);
          return reply(res, 204, undefined, {'Set-Cookie': cookie('finerp_session', '', 0)});
        }
        if (!/^application\/json(?:\s*;|$)/i.test(req.headers['content-type'] ?? '')) {
          req.resume();
          return reply(res, 415, {error: 'Datos no válidos.'});
        }
        const data = await readJson(req);
        if (typeof data?.email !== 'string' || data.email.length > 254 || !data.email.trim() ||
            typeof data?.password !== 'string' || !data.password || data.password.length > 128) {
          return reply(res, 400, {error: 'Datos no válidos.'});
        }
        if (blockedUntil > Date.now() || pending >= 4) return reply(res, 401);
        if (blockedUntil) { blockedUntil = 0; failed = 0; }
        pending++;
        let actualHash;
        try { actualHash = await scryptAsync(data.password, demoSalt, 64); }
        finally { pending--; }
        if (blockedUntil > Date.now()) return reply(res, 401);
        if (!timingSafeEqual(actualHash, demoHash) || data.email.trim().toLowerCase() !== DEMO_EMAIL) {
          if (++failed >= 5) blockedUntil = Date.now() + 5 * 60_000;
          return reply(res, 401);
        }
        failed = 0;
        for (const [key, end] of sessions) if (end <= Date.now()) sessions.delete(key);
        if (id) sessions.delete(id);
        if (sessions.size >= 128) sessions.delete(sessions.keys().next().value);
        const session = token();
        sessions.set(session, Date.now() + sessionMs);
        return reply(res, 204, undefined, {'Set-Cookie': cookie('finerp_session', session, sessionMs / 1000)});
      }
      if (method === 'GET' && path === '/api/panel') {
        return authorized ? reply(res, 200, panel) : reply(res, 401);
      }
      if ((method === 'GET' || method === 'HEAD') && Object.hasOwn(assetTypes, path)) {
        const [name, type] = assetTypes[path];
        const content = await readFile(new URL(`./wwwroot/${name}`, import.meta.url));
        res.writeHead(200, {
          'Content-Type': type,
          'X-Content-Type-Options': 'nosniff',
          'Content-Security-Policy': "default-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'"
        });
        return res.end(method === 'GET' ? content : undefined);
      }
      req.resume();
      return reply(res, 404, {error: 'No encontrado.'});
    } catch (error) {
      if (!res.headersSent) reply(res, error.status ?? 500, {error: 'La solicitud no se pudo procesar.'});
      else res.end();
    }
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const port = Number(process.env.PORT ?? 5137);
  makeServer().listen(port, '127.0.0.1', () => {
    console.log(`FinERP: http://127.0.0.1:${port}`);
  });
}
