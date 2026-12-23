#!/usr/bin/env node
'use strict';
/**
 * Suemari — servidor HTTP sem dependências (só Node.js >= 18).
 *   node server.js        → http://localhost:3000
 */
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const config = require('./server/config');
const store = require('./server/db');
const auth = require('./server/auth');
const { authRoutes, privateRoutes, HttpError, todayISO } = require('./server/api');
const { runReminders } = require('./server/push');
const logReminders = require('./server/log-reminders');
const { aiRoutes, rateOk: aiRateOk } = require('./server/ai');
const { generateDreamObject } = require('./server/dream-object');
const { patolinoChat } = require('./server/patolino');
const { shopSearchRoute } = require('./server/shop-search');
const { ValidationError } = require('./server/validate');
const { cardsOf } = require('./server/catalog');
const { logoFor } = require('./server/logo');
const { getCdi } = require('./server/cdi');
const { normalizeFun } = require('./server/fun');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.webmanifest': 'application/manifest+json',
  '.txt': 'text/plain; charset=utf-8',
};

const SECURITY_HEADERS = {
  'Content-Security-Policy': [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com",
    "img-src 'self' data:",
    "connect-src 'self'",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "object-src 'none'",
  ].join('; '),
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'same-origin',
  'X-Frame-Options': 'DENY',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
  'Cross-Origin-Opener-Policy': 'same-origin',
};

// Rotas "bonitas" → arquivos em /public
const PAGE_ALIASES = {
  '/': '/index.html',
  '/login': '/login.html',
  '/convite': '/convite.html',
  '/app': '/app/painel.html',
  '/app/': '/app/painel.html',
};

function send(res, status, body, headers = {}) {
  res.writeHead(status, { ...SECURITY_HEADERS, ...headers });
  res.end(body);
}
function sendJson(res, status, obj) {
  send(res, status, JSON.stringify(obj), { 'Content-Type': MIME['.json'], 'Cache-Control': 'no-store' });
}
function redirect(res, to) {
  send(res, 302, '', { Location: to, 'Cache-Control': 'no-store' });
}

function readBody(req) {
  // Sem corpo: não espera nada do fluxo de dados
  const len = req.headers['content-length'];
  if (len === '0' || (len === undefined && !req.headers['transfer-encoding'])) return Promise.resolve({});
  // Na Vercel o corpo costuma chegar já lido em req.body; se não vier, lemos o fluxo normalmente
  if (process.env.VERCEL && req.body !== undefined && req.body !== null) {
    let b = req.body;
    if (Buffer.isBuffer(b)) b = b.toString('utf8');
    if (typeof b === 'string') {
      if (!b.trim()) return Promise.resolve({});
      try { b = JSON.parse(b); } catch { return Promise.reject(new HttpError(400, 'JSON inválido.')); }
    }
    return Promise.resolve(b && typeof b === 'object' ? b : {});
  }
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (c) => {
      size += c.length;
      if (size > 1_000_000) {
        reject(new HttpError(413, 'Requisição grande demais.'));
        req.destroy();
      } else chunks.push(c);
    });
    req.on('end', () => {
      if (!chunks.length) return resolve({});
      try {
        const parsed = JSON.parse(Buffer.concat(chunks).toString('utf8'));
        resolve(parsed && typeof parsed === 'object' ? parsed : {});
      } catch {
        reject(new HttpError(400, 'JSON inválido.'));
      }
    });
    req.on('error', reject);
  });
}

/** Bloqueia requisições de escrita vindas de outro site (CSRF). */
function sameOrigin(req) {
  const origin = req.headers.origin;
  if (!origin) return true; // navegadores sempre mandam Origin em POST/PUT/DELETE cross-site
  try {
    const o = new URL(origin).host;
    // atrás do proxy da hospedagem o Host pode ser interno; o domínio público vem em X-Forwarded-Host
    const fwd = String(req.headers['x-forwarded-host'] || '').split(',')[0].trim();
    return o === req.headers.host || (!!fwd && o === fwd);
  } catch {
    return false;
  }
}

async function handleApi(req, res, url) {
  const method = req.method;
  // Ícone oficial de uma loja da lista (público, sem banco, guardado em cache pela CDN)
  if ((method === 'GET' || method === 'HEAD') && url.pathname.startsWith('/api/logo/')) {
    let key;
    try { key = decodeURIComponent(url.pathname.slice(10)); } catch { return send(res, 404, '', { 'Content-Type': 'text/plain; charset=utf-8' }); }
    const r = await logoFor(key);
    if (r.status !== 200) return send(res, 404, '', { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=86400, s-maxage=604800' });
    return send(res, 200, method === 'HEAD' ? '' : r.buf, {
      'Content-Type': r.type,
      'Cache-Control': 'public, max-age=604800, s-maxage=2592000, stale-while-revalidate=604800',
      'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; img-src data:",
      'Cross-Origin-Resource-Policy': 'same-origin',
    });
  }
  // Tick do lembrete de lançar gasto (chamado pelo Supabase a cada 5 min). Sem sessão e sem checagem de
  // Origin: só o segredo x-cron-secret protege; vem antes da checagem de origem de propósito.
  if (method === 'POST' && url.pathname === '/api/cron/reminders-tick') {
    const got = String(req.headers['x-cron-secret'] || '');
    if (!got || !(await store.cronOk(got))) throw new HttpError(401, 'Não autorizado.');
    if (config.DEMO) return sendJson(res, 200, { demo: true, sent: 0 });
    const nowMs = Date.now();
    const ids = await store.exclusive(async () => Object.keys((await store.loadDir()).spaces));
    const out = {};
    for (const id of ids) {
      out[id] = await store.exclusive(async () => { await store.loadDir(); await store.useSpace(id); return logReminders.runTick(nowMs); })
        .catch((e) => ({ error: e.message }));
    }
    return sendJson(res, 200, out);
  }
  if (method !== 'GET' && method !== 'HEAD') {
    if (!sameOrigin(req)) throw new HttpError(403, 'Origem não permitida.');
    const ct = req.headers['content-type'] || '';
    if (req.headers['content-length'] !== '0' && ct && !ct.includes('application/json')) {
      throw new HttpError(415, 'Use application/json.');
    }
  }
  const body = method === 'GET' ? {} : await readBody(req);
  // na Vercel, x-real-ip / x-vercel-forwarded-for são preenchidos pela própria plataforma (não dá para forjar)
  // (x-forwarded-for: vale o ÚLTIMO item, o que o proxy acrescentou; o primeiro vem do cliente e pode ser forjado)
  const ip = (config.HOSTED && String(req.headers['x-vercel-forwarded-for'] || req.headers['x-real-ip'] || req.headers['x-forwarded-for'] || '').split(',').pop().trim()) || req.socket.remoteAddress;

  // Lembrete diário (Cron da Vercel). Só aceita o segredo CRON_SECRET que a própria Vercel envia.
  if (method === 'GET' && url.pathname === '/api/cron/reminders') {
    const secret = process.env.CRON_SECRET || '';
    if (!secret || !auth.safeEqual(String(req.headers.authorization || ''), `Bearer ${secret}`)) throw new HttpError(401, 'Não autorizado.');
    // um espaço de cada vez (cada um tem suas contas, aparelhos e preferências)
    const ids = await store.exclusive(async () => Object.keys((await store.loadDir()).spaces));
    const out = {};
    for (const id of ids) {
      out[id] = await store.exclusive(async () => { await store.loadDir(); await store.useSpace(id); return runReminders(todayISO); })
        .catch((e) => ({ error: e.message }));
    }
    return sendJson(res, 200, out);
  }

  // Leitura de comprovante/fatura por IA: não grava nada, roda fora da trava do banco.
  // rotas sem gravação: só confere a sessão e lê o que precisam do espaço
  const quickSession = () => store.scope(async () => {
    await store.loadDir();
    const s = auth.sessionFrom(req);
    if (!s?.spaceId) return s;
    await store.useSpace(s.spaceId);
    const db = store.get();
    return { ...s, user: db.users[s.email], cards: cardsOf(db), aliases: db.aliases, couple: store.members().length >= 2, users: store.members().map((e) => ({ email: e, name: db.users[e]?.name })) };
  });
  // Objeto do sonho (Casinha do Patolino): a IA demora, então roda fora da trava; só a gravação entra nela.
  if (method === 'POST' && url.pathname === '/api/ai/dream-object') {
    const session = await quickSession();
    if (!session) throw new HttpError(401, 'Faça login para continuar.');
    const jarId = String(body.jarId || '');
    if (!/^[\w-]{1,64}$/.test(jarId)) throw new HttpError(400, 'Cofrinho inválido.');
    const findJar = () => normalizeFun(store.get()).jars.find((j) => j.id === jarId);
    const info = await store.scope(async () => {
      await store.loadDir();
      await store.useSpace(session.spaceId);
      const j = findJar();
      return j ? { name: j.name, saved: !!j.objectSvg, jar: j } : null;
    });
    if (!info) throw new HttpError(404, 'Cofrinho não encontrado.');
    if (info.saved && body.regenerate !== true) return sendJson(res, 200, { jar: info.jar });
    const gen = await generateDreamObject(req, info.name, { rateOk: () => aiRateOk(session.email) });
    if (gen.error) throw new HttpError(gen.status || 503, gen.error);
    for (let attempt = 0; ; attempt++) {
      try {
        const jar = await store.exclusive(async () => {
          await store.loadDir();
          await store.useSpace(session.spaceId);
          const j = findJar();
          if (!j) throw new HttpError(404, 'Cofrinho não encontrado.');
          j.objectSvg = gen.svg; // só o servidor grava, e já validado
          await store.save();
          return j;
        });
        return sendJson(res, 200, { jar });
      } catch (err) {
        if (!err.conflict || attempt >= 8) throw err;
        await new Promise((r) => setTimeout(r, 15 + Math.random() * 60 * (attempt + 1)));
      }
    }
  }
  if (url.pathname.startsWith('/api/ai/')) {
    const session = await quickSession();
    if (!session) throw new HttpError(401, 'Faça login para continuar.');
    const out = await aiRoutes({ method, path: url.pathname, body, req }, session, HttpError);
    if (out === undefined) throw new HttpError(404, 'Rota não encontrada.');
    return sendJson(res, 200, out);
  }

  // Chat do Patolino: não mexe no banco, então roda fora da trava de gravação.
  if (method === 'POST' && url.pathname === '/api/patolino/chat') {
    const session = await quickSession();
    if (!session) throw new HttpError(401, 'Faça login para continuar.');
    return sendJson(res, 200, await patolinoChat({ req, body }, session));
  }

  // Busca de produtos da lista de compras: chama a IA e confere links (demora), então roda fora da trava.
  if (method === 'POST' && url.pathname === '/api/shop/search') {
    const session = await quickSession();
    if (!session) throw new HttpError(401, 'Faça login para continuar.');
    return sendJson(res, 200, await shopSearchRoute({ req, body }, session, HttpError));
  }

  // No modo Supabase, se outra gravação acontecer ao mesmo tempo, refaz sobre os dados novos.
  for (let attempt = 0; ; attempt++) {
    try {
      return await store.exclusive(async () => {
        await store.loadDir();
        return runApi(req, res, url, method, structuredClone(body), ip);
      });
    } catch (err) {
      if (!err.conflict || attempt >= 8) throw err;
      await new Promise((r) => setTimeout(r, 15 + Math.random() * 60 * (attempt + 1)));
    }
  }
}

async function runApi(req, res, url, method, body, ip) {
  const ctx = { req, res, method, path: url.pathname.replace(/\/+$/, ''), body, ip };

  if (ctx.path.startsWith('/api/auth/')) {
    const out = await authRoutes(ctx);
    if (out === undefined) throw new HttpError(404, 'Rota não encontrada.');
    return sendJson(res, 200, out);
  }

  const session = auth.sessionFrom(req);
  if (!session) throw new HttpError(401, 'Faça login para continuar.');
  if (!session.spaceId) throw new HttpError(409, 'Sua conta não está ligada a nenhum espaço.');
  await store.useSpace(session.spaceId);
  session.user = store.get().users[session.email];
  if (!session.user) throw new HttpError(409, 'Sua conta não está ligada a este espaço.');
  if (method === 'GET' && ctx.path === '/api/cdi') {
    // CDI para a simulação do cofrinho; na demonstração a taxa é fixa e o cliente nem chama a rede
    if (config.DEMO) return sendJson(res, 200, { annualPct: 12, asOf: todayISO(), stale: false });
    const fun = normalizeFun(store.get());
    try {
      const cdi = await getCdi(fetch, Date.now(), fun);
      if (!cdi.stale) await store.save();
      return sendJson(res, 200, cdi);
    } catch {
      throw new HttpError(503, 'Não consegui buscar o CDI agora.');
    }
  }
  const out = await privateRoutes(ctx, session);
  if (out === undefined) throw new HttpError(404, 'Rota não encontrada.');
  return sendJson(res, 200, out);
}

function serveStatic(req, res, url) {
  let pathname;
  try { pathname = decodeURIComponent(url.pathname); } catch { return send(res, 400, 'Requisição inválida'); }
  pathname = PAGE_ALIASES[pathname] || pathname;
  // /app/historico → /app/historico.html
  if (!path.extname(pathname)) pathname += '.html';

  const file = path.normalize(path.join(config.PUBLIC_DIR, pathname));
  if (!file.startsWith(config.PUBLIC_DIR + path.sep)) return send(res, 403, 'Proibido');

  const isAppPage = pathname.startsWith('/app/') && pathname.endsWith('.html');
  const session = auth.sessionFrom(req);
  // Páginas internas só com sessão
  if (isAppPage && !session) return redirect(res, `/login?next=${encodeURIComponent(url.pathname)}`);
  // Quem já está logado e abre o login vai direto para o painel
  if (pathname === '/login.html' && session) return redirect(res, '/app/painel');
  // conta nova: primeiro escolhe Solo ou Casal
  const mode = session && store.dir()?.spaces?.[session.spaceId]?.mode;
  if (isAppPage && session && !mode && pathname !== '/app/boasvindas.html') return redirect(res, '/app/boasvindas');

  return sendFile(req, res, file);
}

async function sendFile(req, res, file) {
  let data;
  try {
    data = await fs.promises.readFile(file);
  } catch {
    const html = await fs.promises.readFile(path.join(config.PUBLIC_DIR, '404.html')).catch(() => 'Não encontrado');
    return send(res, 404, html, { 'Content-Type': MIME['.html'] });
  }
  const ext = path.extname(file).toLowerCase();
  res.writeHead(200, {
    ...SECURITY_HEADERS,
    'Content-Type': MIME[ext] || 'application/octet-stream',
    'Cache-Control': cacheControl(ext),
  });
  res.end(req.method === 'HEAD' ? undefined : data);
}

/**
 * Cache por tipo de arquivo. Os módulos JS importam uns aos outros sem versão no
 * endereço, então JS/CSS/JSON precisam revalidar sempre (no-cache) para o
 * navegador não misturar arquivos de versões diferentes.
 */
function cacheControl(ext) {
  if (ext === '.html') return 'no-store';
  if (['.js', '.css', '.json', '.webmanifest'].includes(ext)) return 'no-cache';
  return 'public, max-age=300';
}

/** Trata uma requisição (usado pelo servidor local e pela função da Vercel). */
async function handler(req, res) {
  const url = new URL(req.url, 'http://localhost');
  try {
    if (url.pathname.startsWith('/api/')) return await handleApi(req, res, url);
    if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, 'Método não permitido');
    // Páginas precisam saber se há sessão; arquivos de estilo/script/imagem não.
    const ext = path.extname(url.pathname);
    if (!ext || ext === '.html') {
      return await store.exclusive(async () => {
        await store.loadDir();
        return serveStatic(req, res, url);
      });
    }
    return serveStatic(req, res, url);
  } catch (err) {
    const known = err instanceof HttpError || err instanceof ValidationError || err.conflict || err.expose;
    const status = known ? err.status : 500;
    if (status === 500) console.error(err);
    if (!res.headersSent) {
      sendJson(res, status, { error: status === 500 ? 'Erro inesperado no servidor.' : err.message, field: err.field });
    }
  }
}

function createServer() {
  return http.createServer(handler);
}

async function start() {
  await store.load();
  const server = createServer();
  server.listen(config.PORT, config.HOST, () => {
    const line = '─'.repeat(58);
    console.log(`\n${line}`);
    console.log('  💚 Suemari no ar!');
    console.log(config.HOSTED ? `  ➜  ${config.HOST}:${config.PORT} (hospedado${process.env.RAILWAY_PUBLIC_DOMAIN ? ` em https://${process.env.RAILWAY_PUBLIC_DOMAIN}` : ''})` : `  ➜  http://localhost:${config.PORT}`);
    console.log(`  📁 Dados: ${store.DB_FILE}`);
    if (config.HOSTED && store.MODE === 'file' && store.DB_FILE.startsWith(config.ROOT)) {
      console.log('\n  ⚠️  ATENÇÃO: nenhum volume persistente detectado. Os dados vão sumir a cada deploy!');
      console.log('     Monte um volume em /data (ou defina SUEMARI_DATA_DIR) e faça o deploy de novo.');
    }
    console.log(`\n  🔑 Código de acesso para criar contas: ${auth.setupCode || '(definido no app)'}`);
    console.log(`${line}\n`);
  });
  return server;
}

if (require.main === module) {
  start().catch((e) => {
    console.error('\n  ❌ Não consegui iniciar o Suemari:', e.message, '\n');
    process.exit(1);
  });
}

module.exports = { createServer, start, handler };
