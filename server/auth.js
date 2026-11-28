'use strict';
/**
 * Autenticação exclusiva para os dois e-mails do casal.
 * - Senhas com scrypt + salt, comparação em tempo constante.
 * - Sessão em cookie HttpOnly + SameSite=Lax (token aleatório de 256 bits).
 * - Primeiro acesso / redefinição exigem o "código de acesso" mostrado no terminal do servidor,
 *   assim ninguém que só saiba o e-mail consegue criar a senha antes do casal.
 * - Limite de tentativas para frear força bruta.
 */
const crypto = require('node:crypto');
const store = require('./db');
const { USERS, SETUP_CODE, SESSION_DAYS, COOKIE_NAME, SECURE_COOKIE, DEMO } = require('./config');

// Em modo sem servidor (Vercel) o código precisa vir da variável SUEMARI_SETUP_CODE,
// porque cada instância geraria um código aleatório diferente.
const SERVERLESS = !!process.env.VERCEL;
const setupCode = SETUP_CODE ? SETUP_CODE.trim() : SERVERLESS ? null : crypto.randomInt(0, 1e6).toString().padStart(6, '0');

const isAllowed = (email) => USERS.some((u) => u.email === normalizeEmail(email));
const normalizeEmail = (e) => String(e || '').trim().toLowerCase();

function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return { salt, hash };
}

function verifyPassword(password, pass) {
  if (!pass) return false;
  const { hash } = hashPassword(password, pass.salt);
  return crypto.timingSafeEqual(Buffer.from(hash, 'hex'), Buffer.from(pass.hash, 'hex'));
}

function safeEqual(a, b) {
  const ha = crypto.createHash('sha256').update(String(a)).digest();
  const hb = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(ha, hb);
}

// ---------- limite de tentativas ----------
// Fica gravado no banco (não só na memória): na Vercel cada requisição pode cair numa instância
// nova, e um contador em memória zerava a cada tentativa. As chaves são guardadas como hash.
const WINDOW = 15 * 60 * 1000;
const MAX_FAILS = 8;
const hkey = (key) => crypto.createHash('sha256').update(String(key)).digest('hex').slice(0, 32);
function bucket() {
  const db = store.get();
  db.security ||= {};
  const f = (db.security.fails ||= {});
  const now = Date.now();
  for (const [k, a] of Object.entries(f)) if (!a || a.until < now) delete f[k];
  return f;
}
function limited(key, max = MAX_FAILS) {
  const a = bucket()[hkey(key)];
  return !!a && a.n >= max && a.until > Date.now();
}
/** Conta uma falha e grava (await antes de responder o erro). */
async function fail(key) {
  const f = bucket();
  const k = hkey(key);
  const a = f[k];
  if (!a || a.until < Date.now()) f[k] = { n: 1, until: Date.now() + WINDOW };
  else { a.n += 1; if (a.n >= MAX_FAILS) a.until = Date.now() + WINDOW; }
  try { await store.save(); } catch { /* não derruba a resposta de erro */ }
}
const clearFails = (key) => { delete bucket()[hkey(key)]; };

// ---------- sessões ----------
function createSession(email) {
  const db = store.get();
  const idx = USERS.findIndex((u) => u.email === email);
  const token = DEMO ? `demo_${idx}_${crypto.randomBytes(16).toString('hex')}` : crypto.randomBytes(32).toString('hex');
  db.sessions[token] = { email, exp: Date.now() + SESSION_DAYS * 864e5, createdAt: Date.now() };
  return token; // quem chama grava com await store.save()
}

function parseCookies(header = '') {
  const out = {};
  for (const part of header.split(';')) {
    const i = part.indexOf('=');
    if (i > 0) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  }
  return out;
}

function sessionFrom(req) {
  const token = parseCookies(req.headers.cookie)[COOKIE_NAME];
  if (!token) return null;
  const db = store.get();
  let s = db.sessions[token];
  // Na demo pública a sessão vale em qualquer instância do servidor (o token diz quem é).
  if (!s && DEMO) { const m = /^demo_(\d)_[a-f0-9]{16,}$/.exec(token); const u = m && USERS[Number(m[1])]; if (u && db.users[u.email]) s = { email: u.email, exp: Date.now() + 864e5 }; }
  if (!s || s.exp < Date.now() || !isAllowed(s.email)) return null;
  return { token, email: s.email, user: db.users[s.email] };
}

function cookieHeader(token, maxAgeSec) {
  return [
    `${COOKIE_NAME}=${token}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${maxAgeSec}`,
    SECURE_COOKIE ? 'Secure' : '',
  ].filter(Boolean).join('; ');
}

function destroySession(token) {
  const db = store.get();
  delete db.sessions[token];
}

module.exports = {
  setupCode,
  isAllowed,
  normalizeEmail,
  hashPassword,
  verifyPassword,
  safeEqual,
  limited,
  fail,
  clearFails,
  createSession,
  sessionFrom,
  cookieHeader,
  destroySession,
};
