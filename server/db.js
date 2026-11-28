'use strict';
const { canonicalMerchant } = require('./merchants');
/**
 * Persistência do Suemari, com dois "motores":
 *
 * 1) ARQUIVO (padrão, para rodar no computador ou numa hospedagem com disco):
 *    data/db.json com escrita atômica, fila de gravações e backup diário em data/backups/.
 *
 * 2) SUPABASE (para hospedagem gratuita sem disco, como a Vercel):
 *    ativado quando SUPABASE_URL, SUPABASE_KEY e SUEMARI_DB_SECRET estão definidos.
 *    Todo o banco fica numa linha JSON da tabela `suemari_store`, com controle de versão
 *    otimista: se duas gravações acontecerem ao mesmo tempo, a segunda é refeita sobre
 *    os dados atualizados — nada é sobrescrito sem querer. Backup diário na mesma tabela.
 */
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { DATA_DIR, USERS } = require('./config');

const SUPABASE_URL = (process.env.SUPABASE_URL || '').replace(/\/+$/, '');
const SUPABASE_KEY = process.env.SUPABASE_KEY || process.env.SUPABASE_PUBLISHABLE_KEY || process.env.SUPABASE_ANON_KEY || '';
const DB_SECRET = process.env.SUEMARI_DB_SECRET || '';
const MODE = SUPABASE_URL && SUPABASE_KEY && DB_SECRET ? 'supabase' : 'file';
const TABLE = 'suemari_store';
const ROW = 'main';

const DB_FILE = MODE === 'file' ? path.join(DATA_DIR, 'db.json') : `${SUPABASE_URL} (tabela ${TABLE})`;
const BACKUP_DIR = path.join(DATA_DIR, 'backups');

class ConflictError extends Error {
  constructor() {
    super('Os dados mudaram enquanto você salvava. Tente de novo.');
    this.status = 409;
    this.conflict = true;
  }
}

function emptyDb() {
  return { version: 1, createdAt: new Date().toISOString(), users: {}, sessions: {}, transactions: [], goals: [] };
}

let db = null;
let rowVersion = 0;

/** Completa o banco: perfis autorizados, listas e limpeza de sessões vencidas. */
function normalize(data) {
  const d = data && typeof data === 'object' ? data : emptyDb();
  d.users ||= {};
  for (const u of USERS) {
    if (!d.users[u.email]) {
      d.users[u.email] = { email: u.email, name: u.name, avatar: u.avatar, color: u.color, pass: null, createdAt: new Date().toISOString() };
    }
  }
  for (const email of Object.keys(d.users)) if (!USERS.some((u) => u.email === email)) delete d.users[email];
  d.transactions ||= [];
  d.goals ||= [];
  // cartões do casal: limite, fechamento, vencimento e faturas pagas
  d.cards ||= {};
  const CARD_DEFAULTS = { itau: { closingDay: 3, dueDay: 10 }, picpay: { closingDay: 8, dueDay: 15 }, bb: { closingDay: 5, dueDay: 12 } };
  for (const [key, def] of Object.entries(CARD_DEFAULTS)) {
    d.cards[key] = { limitCents: null, owner: null, ...def, paidInvoices: {}, ...(d.cards[key] || {}) };
    d.cards[key].paidInvoices ||= {};
    d.cards[key].advances ||= [];
  }
  // estabelecimentos: grafia oficial/padronizada e os que foram tirados da lista
  d.merchants ||= {};
  d.merchants.hidden = Array.isArray(d.merchants.hidden) ? d.merchants.hidden : [];
  for (const t of d.transactions) if (t.merchant) { const c = canonicalMerchant(t.merchant); if (c !== t.merchant) t.merchant = c; }
  d.sessions ||= {};
  const now = Date.now();
  for (const [k, s] of Object.entries(d.sessions)) if (s.exp < now) delete d.sessions[k];
  return d;
}

// ---------------------------------------------------------------------------
// Motor ARQUIVO
// ---------------------------------------------------------------------------
let writing = Promise.resolve();

function fileLoad() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const raw = fs.existsSync(DB_FILE) ? JSON.parse(fs.readFileSync(DB_FILE, 'utf8')) : null;
  db = normalize(raw);
  const tmp = DB_FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(db, null, 2));
  fs.renameSync(tmp, DB_FILE);
}

function fileBackup() {
  try {
    fs.mkdirSync(BACKUP_DIR, { recursive: true });
    const file = path.join(BACKUP_DIR, `db-${new Date().toISOString().slice(0, 10)}.json`);
    if (!fs.existsSync(file) && fs.existsSync(DB_FILE)) fs.copyFileSync(DB_FILE, file);
    const all = fs.readdirSync(BACKUP_DIR).filter((f) => f.startsWith('db-')).sort();
    for (const f of all.slice(0, Math.max(0, all.length - 14))) fs.unlinkSync(path.join(BACKUP_DIR, f));
  } catch (e) {
    console.warn('[db] backup falhou:', e.message);
  }
}

function fileSave() {
  writing = writing
    .then(async () => {
      fileBackup();
      const tmp = DB_FILE + '.tmp';
      await fs.promises.writeFile(tmp, JSON.stringify(db, null, 2));
      await fs.promises.rename(tmp, DB_FILE);
    })
    .catch((e) => console.error('[db] erro ao salvar:', e));
  return writing;
}

// ---------------------------------------------------------------------------
// Motor SUPABASE (funções RPC protegidas por segredo, sem bibliotecas)
// A tabela não é acessível diretamente: só pelas funções suemari_read/init/write,
// que exigem o SUEMARI_DB_SECRET. Assim basta a chave pública (publishable) do projeto.
// ---------------------------------------------------------------------------
async function rpc(fn, args) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${fn}`, {
    method: 'POST',
    headers: {
      apikey: SUPABASE_KEY,
      // chaves novas (sb_…) vão só no apikey; as antigas (JWT) também no Authorization
      ...(SUPABASE_KEY.startsWith('eyJ') ? { Authorization: `Bearer ${SUPABASE_KEY}` } : {}),
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ p_secret: DB_SECRET, ...args }),
  });
  const text = await res.text();
  if (!res.ok) {
    const hint = /could not find|does not exist|schema cache|PGRST202/i.test(text)
      ? ' — rode o arquivo supabase/schema.sql no SQL Editor do Supabase.'
      : /acesso negado/i.test(text) ? ' — o SUEMARI_DB_SECRET não confere com o do banco.'
      : res.status === 401 ? ' — confira a SUPABASE_KEY.' : '';
    throw new Error(`[supabase] ${res.status} ${text.slice(0, 200)}${hint}`);
  }
  return text ? JSON.parse(text) : null;
}

async function supaLoad() {
  let rows = await rpc('suemari_read', { p_id: ROW });
  if (!rows || !rows.length) {
    await rpc('suemari_init', { p_id: ROW, p_data: emptyDb(), p_version: 0 });
    rows = await rpc('suemari_read', { p_id: ROW });
  }
  db = normalize(rows[0].data);
  rowVersion = Number(rows[0].version) || 0;
}

let lastBackupDay = null;
async function supaSave() {
  const v = await rpc('suemari_write', { p_id: ROW, p_data: db, p_expected: rowVersion });
  if (v === null || v === undefined) throw new ConflictError();
  rowVersion = Number(v);
  const day = new Date().toISOString().slice(0, 10);
  if (lastBackupDay !== day) {
    lastBackupDay = day;
    rpc('suemari_init', { p_id: `backup-${day}`, p_data: db, p_version: rowVersion }).catch((e) => console.warn('[db] backup falhou:', e.message));
  }
}

// ---------------------------------------------------------------------------
// Interface comum
// ---------------------------------------------------------------------------
/** Carrega o banco (na inicialização). */
async function load() {
  if (MODE === 'file') fileLoad();
  else await supaLoad();
  return db;
}

/** No Supabase, relê os dados no começo de cada requisição (vários servidores podem estar no ar). */
async function refresh() {
  if (MODE === 'supabase' || !db) await load();
}

/** Grava. No Supabase pode lançar ConflictError (a requisição é refeita automaticamente). */
function save() {
  return MODE === 'file' ? fileSave() : supaSave();
}

// Uma requisição por vez dentro do mesmo servidor no modo Supabase (o estado fica consistente).
let lock = Promise.resolve();
function exclusive(fn) {
  if (MODE === 'file') return fn();
  const run = lock.then(fn, fn);
  lock = run.catch(() => {});
  return run;
}

/**
 * Contador compartilhado entre servidores (ex.: limite diário do chat do Patolino).
 * No Supabase usa uma linha própria (`rowId`) com a mesma versão otimista do banco;
 * no modo arquivo há um servidor só, então basta a memória. Devolve o valor já somado.
 */
const memCounters = new Map();
async function bump(rowId, field) {
  if (MODE === 'file') {
    const k = `${rowId}|${field}`;
    const n = (memCounters.get(k) || 0) + 1;
    memCounters.set(k, n);
    return n;
  }
  for (let attempt = 0; attempt < 4; attempt++) {
    let rows = await rpc('suemari_read', { p_id: rowId });
    if (!rows || !rows.length) {
      await rpc('suemari_init', { p_id: rowId, p_data: {}, p_version: 0 });
      rows = await rpc('suemari_read', { p_id: rowId });
    }
    const data = rows[0].data || {};
    const n = (Number(data[field]) || 0) + 1;
    const v = await rpc('suemari_write', { p_id: rowId, p_data: { ...data, [field]: n }, p_expected: Number(rows[0].version) || 0 });
    if (v !== null && v !== undefined) return n;
  }
  throw new ConflictError();
}

const id = (prefix) => `${prefix}_${crypto.randomBytes(8).toString('hex')}`;

module.exports = { load, refresh, save, exclusive, bump, get: () => db, id, DB_FILE, MODE, ConflictError };
