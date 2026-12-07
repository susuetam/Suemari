'use strict';
/**
 * Autenticação do Suemari (contas no diretório; cada conta pertence a um espaço Solo ou Casal).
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
  const db = store.dir();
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

// ---------- código de acesso (libera a criação de contas) ----------
// Fica no diretório (o administrador troca pelo app). Enquanto não for trocado, vale SUEMARI_SETUP_CODE.
function accessCodeOk(code) {
  const c = String(code || '').trim();
  if (!c) return false;
  const a = store.dir()?.access;
  if (a?.hash) return safeEqual(crypto.scryptSync(c.toLowerCase(), a.salt, 32).toString('hex'), a.hash);
  return !!setupCode && safeEqual(c, setupCode);
}
// Chave da cópia cifrada do código (para o administrador poder rever o código no app).
function codeKey() {
  const secret = process.env.SUEMARI_CODE_KEY || process.env.SUEMARI_DB_SECRET;
  if (secret) return crypto.createHash('sha256').update('suemari:access-code:' + secret).digest();
  const dir = store.dir();
  dir.security ||= {};
  if (!dir.security.codeKey) dir.security.codeKey = crypto.randomBytes(32).toString('hex');
  return crypto.createHash('sha256').update('suemari:access-code:' + dir.security.codeKey).digest();
}
function encryptCode(code) {
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv('aes-256-gcm', codeKey(), iv);
  const data = Buffer.concat([c.update(code, 'utf8'), c.final()]);
  return { iv: iv.toString('base64'), tag: c.getAuthTag().toString('base64'), data: data.toString('base64') };
}
function setAccessCode(code, by) {
  const salt = crypto.randomBytes(16).toString('hex');
  const typed = String(code).trim();
  store.dir().access = { salt, hash: crypto.scryptSync(typed.toLowerCase(), salt, 32).toString('hex'), enc: encryptCode(typed), updatedAt: new Date().toISOString(), by };
}
function revealAccessCode() {
  const a = store.dir()?.access;
  if (a?.enc) {
    try {
      const d = crypto.createDecipheriv('aes-256-gcm', codeKey(), Buffer.from(a.enc.iv, 'base64'));
      d.setAuthTag(Buffer.from(a.enc.tag, 'base64'));
      const code = Buffer.concat([d.update(Buffer.from(a.enc.data, 'base64')), d.final()]).toString('utf8');
      return { code, source: 'app' };
    } catch { return { code: null, source: 'locked' }; }
  }
  if (a?.hash) return { code: null, source: 'locked' };
  if (setupCode) return { code: setupCode, source: 'env' };
  return { code: null, source: 'none' };
}
const hasAccessCode = () => !!(store.dir()?.access?.hash || setupCode);

// ---------- administradores ----------
// SUEMARI_ADMINS=email1,email2 manda. Sem ela, vale a lista `dir.admins`, criada UMA vez com
// quem estava no espaço original (main) e que não muda quando alguém sai ou entra no main.
function ensureAdmins() {
  const dir = store.dir();
  if (!dir) return [];
  if (!Array.isArray(dir.admins)) dir.admins = [...(dir.spaces?.main?.members || [])];
  return dir.admins;
}
function isAdmin(email) {
  const env = String(process.env.SUEMARI_ADMINS || '').split(',').map(normalizeEmail).filter(Boolean);
  if (env.length) return env.includes(email);
  return ensureAdmins().includes(email);
}

// ---------- sessões ----------
// No diretório fica só o hash do token (quem ler o banco não consegue se passar por ninguém).
function createSession(email, spaceId) {
  const db = store.dir();
  const idx = USERS.findIndex((u) => u.email === email);
  const token = DEMO && idx >= 0 ? `demo_${idx}_${crypto.randomBytes(16).toString('hex')}` : crypto.randomBytes(32).toString('hex');
  db.sessions[store.sha(token)] = { email, spaceId, exp: Date.now() + SESSION_DAYS * 864e5, createdAt: Date.now() };
  return token; // quem chama grava com await store.save()
}

function parseCookies(header = '') {
  const out = {};
  for (const part of header.split(';')) {
    const i = part.indexOf('=');
    if (i > 0) {
      const raw = part.slice(i + 1).trim();
      let v = raw;
      try { v = decodeURIComponent(raw); } catch { /* mantém o valor cru */ }
      out[part.slice(0, i).trim()] = v;
    }
  }
  return out;
}

/** Sessão da requisição (precisa do diretório carregado). Não abre o espaço. */
function sessionFrom(req) {
  const token = parseCookies(req.headers.cookie)[COOKIE_NAME];
  if (!token) return null;
  const db = store.dir();
  if (!db) return null;
  let s = db.sessions[store.sha(token)];
  // Na demo pública a sessão vale em qualquer instância do servidor (o token diz quem é).
  if (!s && DEMO) { const m = /^demo_(\d)_[a-f0-9]{16,}$/.exec(token); const u = m && USERS[Number(m[1])]; if (u && db.accounts[u.email]) s = { email: u.email, spaceId: db.accounts[u.email].spaceId, exp: Date.now() + 864e5 }; }
  if (!s || s.exp < Date.now()) return null;
  const account = db.accounts[s.email];
  if (!account) return null;
  // se a pessoa mudou de espaço (aceitou um convite, desvinculou), a sessão segue a conta
  return { token, email: s.email, spaceId: account.spaceId, account };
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
  delete store.dir().sessions[store.sha(token)];
}
function destroyAllSessions(email, keepToken = null) {
  const db = store.dir();
  const keep = keepToken && store.sha(keepToken);
  for (const [k, s] of Object.entries(db.sessions)) if (s.email === email && k !== keep) delete db.sessions[k];
}

module.exports = {
  setupCode,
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
  destroyAllSessions,
  accessCodeOk,
  setAccessCode,
  revealAccessCode,
  hasAccessCode,
  isAdmin,
  ensureAdmins,
};
