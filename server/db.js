'use strict';
const { canonicalMerchant, renamedName } = require('./merchants');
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
  return { version: 1, createdAt: new Date().toISOString(), users: {}, transactions: [], goals: [] };
}

// Cartões que já existiam no espaço original (antes de cada espaço cadastrar os seus).
const LEGACY_CARDS = {
  itau: { label: 'Itaú', bank: 'itau', closingDay: 3, dueDay: 10 },
  picpay: { label: 'PicPay', bank: 'picpay', closingDay: 8, dueDay: 15 },
  bb: { label: 'Banco do Brasil', bank: 'bb', closingDay: 5, dueDay: 12 },
};

/** Completa um ESPAÇO (dados financeiros de uma pessoa ou de um casal). */
function normalize(data, { legacy = false } = {}) {
  const d = data && typeof data === 'object' ? data : emptyDb();
  d.users ||= {};
  if (legacy) {
    // instalação antiga: os dois e-mails fixos da configuração
    for (const u of USERS) {
      if (!d.users[u.email]) d.users[u.email] = { email: u.email, name: u.name, avatar: u.avatar, color: u.color, pass: null, createdAt: new Date().toISOString() };
    }
  }
  d.transactions ||= [];
  d.goals ||= [];
  d.cards ||= {};
  if (legacy) for (const [key, def] of Object.entries(LEGACY_CARDS)) d.cards[key] ||= { limitCents: null, owner: null, ...def };
  for (const [key, c] of Object.entries(d.cards)) {
    const def = LEGACY_CARDS[key] || {};
    d.cards[key] = { limitCents: null, owner: null, closingDay: 5, dueDay: 12, label: def.label || key, bank: def.bank || null, color: null, ...c, paidInvoices: c.paidInvoices || {}, advances: c.advances || [] };
  }
  d.merchants ||= {};
  d.merchants.hidden = Array.isArray(d.merchants.hidden) ? d.merchants.hidden : [];
  d.aliases ||= {}; // o que foi aprendido com as notas (server/learn.js); não vai para o navegador
  d.aliases.stores ||= {};
  d.aliases.items ||= {};
  for (const t of d.transactions) {
    if (t.merchant) { const c = canonicalMerchant(t.merchant); if (c !== t.merchant) t.merchant = c; }
    { const r = renamedName(t.name); if (r && t.name !== r) t.name = r; }
    // conta do casal ainda não paga não tem "quem pagou"
    if (t.kind === 'expense' && t.status === 'pendente' && t.recurrence !== 'mensal' && t.payer) t.payer = null;
  }
  return d;
}

/** Diretório: contas, senhas, sessões, convites, código de acesso e a lista de espaços. */
function emptyDir() {
  return { version: 1, createdAt: new Date().toISOString(), accounts: {}, sessions: {}, invites: {}, resets: {}, spaces: {}, security: {}, access: null };
}
function normalizeDir(d) {
  const x = d && typeof d === 'object' ? d : emptyDir();
  for (const k of ['accounts', 'sessions', 'invites', 'resets', 'spaces', 'security']) x[k] ||= {};
  const now = Date.now();
  for (const [k, s] of Object.entries(x.sessions)) if (s.exp < now) delete x.sessions[k];
  for (const [k, i] of Object.entries(x.invites)) if (i.exp < now - 30 * 864e5) delete x.invites[k];
  for (const [k, r] of Object.entries(x.resets)) if (r.exp < now) delete x.resets[k];
  return x;
}

const sha = (t) => crypto.createHash('sha256').update(String(t)).digest('hex');

// ---------------------------------------------------------------------------
// Linhas (rows): 'dir' = diretório; 'main' = espaço original; 'sp_…' = demais espaços.
// Cada linha tem versão própria (controle otimista). Uma requisição carrega o diretório
// e, se houver sessão, o espaço da pessoa. `save()` grava só as linhas que mudaram.
// ---------------------------------------------------------------------------
const { AsyncLocalStorage } = require('node:async_hooks');
const als = new AsyncLocalStorage();

// ---- motor ARQUIVO (um arquivo por linha; 'main' continua sendo data/db.json) ----
const rowFile = (id) => (id === 'main' ? path.join(DATA_DIR, 'db.json') : id === 'dir' ? path.join(DATA_DIR, 'directory.json') : path.join(DATA_DIR, 'spaces', `${id}.json`));
const fileRows = new Map(); // id -> { data, version }
let writing = Promise.resolve();

function fileRead(id) {
  if (fileRows.has(id)) return fileRows.get(id);
  const f = rowFile(id);
  if (!fs.existsSync(f)) return null;
  const row = { data: JSON.parse(fs.readFileSync(f, 'utf8')), version: 1 };
  fileRows.set(id, row);
  return row;
}
function fileBackup(id) {
  try {
    fs.mkdirSync(BACKUP_DIR, { recursive: true });
    const tag = id === 'main' ? 'db' : id;
    const file = path.join(BACKUP_DIR, `${tag}-${new Date().toISOString().slice(0, 10)}.json`);
    if (!fs.existsSync(file) && fs.existsSync(rowFile(id))) fs.copyFileSync(rowFile(id), file);
    const all = fs.readdirSync(BACKUP_DIR).filter((f) => f.startsWith(`${tag}-`)).sort();
    for (const f of all.slice(0, Math.max(0, all.length - 14))) fs.unlinkSync(path.join(BACKUP_DIR, f));
  } catch (e) {
    console.warn('[db] backup falhou:', e.message);
  }
}
function fileWrite(id, data, expected) {
  const cur = fileRows.get(id);
  if (cur && expected !== null && cur.version !== expected) throw new ConflictError();
  const row = { data, version: (cur?.version || 0) + 1 };
  fileRows.set(id, row);
  const json = JSON.stringify(data, null, 2);
  writing = writing
    .then(async () => {
      const f = rowFile(id);
      await fs.promises.mkdir(path.dirname(f), { recursive: true });
      if (id === 'main' || id === 'dir') fileBackup(id);
      await fs.promises.writeFile(f + '.tmp', json);
      await fs.promises.rename(f + '.tmp', f);
    })
    .catch((e) => console.error('[db] erro ao salvar:', e));
  return row.version;
}

// ---- motor SUPABASE (funções RPC protegidas por segredo, sem bibliotecas) ----
// A tabela não é acessível diretamente: só pelas funções suemari_read/init/write,
// que exigem o SUEMARI_DB_SECRET. Assim basta a chave pública (publishable) do projeto.
async function rpc(fn, args, { url = SUPABASE_URL, key = SUPABASE_KEY } = {}) {
  const res = await fetch(`${url}/rest/v1/rpc/${fn}`, {
    method: 'POST',
    headers: {
      apikey: key,
      // chaves novas (sb_…) vão só no apikey; as antigas (JWT) também no Authorization
      ...(key.startsWith('eyJ') ? { Authorization: `Bearer ${key}` } : {}),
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

// Confere o segredo do agendador (cabeçalho x-cron-secret). Com Supabase quem confere é o banco
// (função suemari_cron_ok, segredo no Vault); em modo arquivo vale SUEMARI_CRON_SECRET.
// `opts` existe para teste (modo e rpc injetados). Qualquer falha vira false, sem detalhe.
async function cronOk(header, opts = {}) {
  const mode = opts.mode || MODE;
  const got = typeof header === 'string' ? header : '';
  if (!got) return false;
  if (mode === 'supabase') {
    try { return (await (opts.rpc || rpc)('suemari_cron_ok', { p_cron: got })) === true; } catch { return false; }
  }
  const secret = process.env.SUEMARI_CRON_SECRET || '';
  if (!secret) return false;
  const h = (v) => crypto.createHash('sha256').update(String(v)).digest();
  return crypto.timingSafeEqual(h(got), h(secret));
}

// Mudança de banco (ex.: para São Paulo): com SUPABASE_OLD_URL/KEY definidos, na primeira leitura
// o diretório, o 'main' e todos os espaços são copiados do banco antigo para o novo, com as mesmas
// versões. O diretório vai por último: se ele já existe no novo, a cópia terminou.
const OLD = { url: (process.env.SUPABASE_OLD_URL || '').replace(/\/+$/, ''), key: process.env.SUPABASE_OLD_KEY || '' };
let moving = null;
function moved() {
  if (MODE !== 'supabase' || !OLD.url || !OLD.key || OLD.url === SUPABASE_URL) return null;
  moving ||= (async () => {
    const here = await rpc('suemari_read', { p_id: 'dir' });
    if (here && here.length) return;
    const read = async (id) => { const r = await rpc('suemari_read', { p_id: id }, OLD); return r && r.length ? r[0] : null; };
    const dir = await read('dir');
    if (!dir) return; // banco antigo sem diretório: nada a trazer
    const ids = [...new Set(['main', ...Object.keys(dir.data?.spaces || {})])];
    for (const id of ids) {
      const r = await read(id);
      if (r) await rpc('suemari_init', { p_id: id, p_data: r.data, p_version: Number(r.version) });
    }
    await rpc('suemari_init', { p_id: 'dir', p_data: dir.data, p_version: Number(dir.version) });
    console.log(`[db] dados trazidos do banco antigo: ${ids.length} espaço(s) + diretório`);
  })().catch((e) => { moving = null; throw e; });
  return moving;
}

const lastBackup = {};
async function readRow(id) {
  if (MODE === 'file') { const r = fileRead(id); return r && { data: structuredClone(r.data), version: r.version }; }
  await moved();
  const rows = await rpc('suemari_read', { p_id: id });
  return rows && rows.length ? { data: rows[0].data, version: Number(rows[0].version) || 0 } : null;
}
/** Grava; `expected === null` cria a linha (falha com conflito se ela já existir). */
async function writeRow(id, data, expected) {
  if (MODE === 'file') {
    if (expected === null && fileRead(id)) throw new ConflictError();
    const v = fileWrite(id, structuredClone(data), expected);
    await writing; // responde só depois de gravar no disco
    return v;
  }
  if (expected === null) {
    await rpc('suemari_init', { p_id: id, p_data: data, p_version: 1 });
    const back = await readRow(id);
    if (!back || back.version !== 1 || back.data?.createdAt !== data.createdAt) throw new ConflictError();
    return 1;
  }
  const v = await rpc('suemari_write', { p_id: id, p_data: data, p_expected: expected });
  if (v === null || v === undefined) throw new ConflictError();
  // backup diário do diretório e de cada espaço (o original mantém o nome antigo backup-AAAA-MM-DD)
  const day = new Date().toISOString().slice(0, 10);
  if (lastBackup[id] !== day) {
    lastBackup[id] = day;
    const tag = id === 'main' ? `backup-${day}` : `backup-${id}-${day}`;
    rpc('suemari_init', { p_id: tag, p_data: data, p_version: Number(v) }).catch((e) => console.warn('[db] backup falhou:', e.message));
  }
  return Number(v);
}

// ---------------------------------------------------------------------------
// Migração: a instalação antiga (um casal fixo, tudo em 'main') vira o primeiro espaço Casal.
// Senhas e sessões passam para o diretório; os dados financeiros continuam em 'main'.
// ---------------------------------------------------------------------------
function migrateLegacy(mainData) {
  const dir = emptyDir();
  const main = normalize(mainData, { legacy: true });
  const members = Object.keys(main.users);
  for (const email of members) {
    const u = main.users[email];
    dir.accounts[email] = { email, name: u.name, avatar: u.avatar, color: u.color, pass: u.pass || null, spaceId: 'main', createdAt: u.createdAt || new Date().toISOString() };
    delete u.pass;
  }
  for (const [token, sess] of Object.entries(main.sessions || {})) {
    if (members.includes(sess.email)) dir.sessions[sha(token)] = { email: sess.email, spaceId: 'main', exp: sess.exp, createdAt: sess.createdAt || Date.now() };
  }
  dir.security = main.security || {};
  if (main.push?.vapid) dir.vapid = main.push.vapid;
  delete main.sessions;
  delete main.security;
  dir.spaces.main = { mode: members.length >= 2 ? 'casal' : 'solo', members, createdAt: main.createdAt || new Date().toISOString() };
  return { dir, main };
}

// ---------------------------------------------------------------------------
// Estado da requisição
// ---------------------------------------------------------------------------
const ctx = () => als.getStore() || fallback;
let fallback = { rows: {} }; // fora de uma requisição (testes, scripts, servidor local)

/** Roda `fn` com um contexto próprio (cada requisição enxerga as suas linhas). */
function scope(fn) {
  return als.run({ rows: {} }, fn);
}

async function loadRow(id, { create } = {}) {
  const c = ctx();
  const r = await readRow(id);
  if (!r) {
    if (!create) return null;
    c.rows[id] = { data: create(), version: null, snap: null };
  } else {
    c.rows[id] = { data: r.data, version: r.version, snap: JSON.stringify(r.data) };
  }
  return c.rows[id];
}

/** Carrega (ou cria/migra) o diretório da requisição. */
async function loadDir() {
  const c = ctx();
  const row = await loadRow('dir');
  if (row) { row.data = normalizeDir(row.data); return row.data; }
  // ainda não existe: migra a instalação antiga, se houver
  const main = await readRow('main');
  if (main && main.data) {
    const before = JSON.stringify(main.data);
    const { dir, main: m } = migrateLegacy(main.data);
    // diretório primeiro: se outra instância migrar ao mesmo tempo, a criação dá conflito e nada muda
    const v = await writeRow('dir', dir, null);
    c.rows.dir = { data: dir, version: v, snap: JSON.stringify(dir) };
    c.rows.main = { data: m, version: main.version, snap: before, fresh: true };
    await save();
    return c.rows.dir.data;
  }
  c.rows.dir = { data: normalizeDir(null), version: null, snap: null };
  return c.rows.dir.data;
}

/** Abre um espaço para esta requisição (store.get() passa a devolvê-lo). */
async function useSpace(id) {
  const c = ctx();
  if (!(c.rows[id] && c.rows[id].fresh)) {
    const row = await loadRow(id);
    if (!row) throw Object.assign(new Error('Espaço não encontrado.'), { status: 404, expose: true });
    row.data = normalize(row.data, { legacy: false });
    row.fresh = true;
  }
  c.spaceId = id;
  return c.rows[id].data;
}

/** Cria um espaço novo (gravado no próximo save()). */
function createSpace(seed = {}) {
  const c = ctx();
  const id = `sp_${crypto.randomBytes(9).toString('hex')}`;
  c.rows[id] = { data: normalize({ ...emptyDb(), ...seed }), version: null, snap: null, fresh: true };
  return id;
}

/** Grava as linhas que mudaram. Espaços primeiro, diretório por último (ele aponta para os espaços). */
async function save() {
  const c = ctx();
  const ids = Object.keys(c.rows).sort((a, b) => (a === 'dir') - (b === 'dir'));
  for (const id of ids) {
    const row = c.rows[id];
    const json = JSON.stringify(row.data);
    if (json === row.snap) continue;
    row.version = await writeRow(id, row.data, row.version);
    row.snap = json;
  }
}

const dir = () => ctx().rows.dir?.data || null;
const get = () => {
  const c = ctx();
  const row = c.spaceId && c.rows[c.spaceId];
  return row ? row.data : null;
};
const spaceId = () => ctx().spaceId || null;
/** Membros do espaço aberto, na ordem do diretório. */
function members() {
  const d = dir();
  const id = spaceId();
  const list = (d && id && d.spaces[id]?.members) || Object.keys(get()?.users || {});
  return list.filter((e) => get()?.users?.[e]);
}

// Compatibilidade: na inicialização do servidor local só garante o diretório.
async function load() {
  fallback = { rows: {} };
  return scope(async () => { await loadDir(); });
}
async function refresh() { /* cada requisição já carrega o que precisa em loadDir/useSpace */ }

// Uma requisição por vez dentro do mesmo servidor (o estado fica consistente).
let lock = Promise.resolve();
function exclusive(fn) {
  const run = lock.then(() => scope(fn), () => scope(fn));
  lock = run.catch(() => {});
  return run;
}

const id = (prefix) => `${prefix}_${crypto.randomBytes(8).toString('hex')}`;

/** Abre diretório + espaço fora de uma requisição (cron, testes, scripts). */
function withSpace(spaceId, fn) {
  return scope(async () => { await loadDir(); if (spaceId) await useSpace(spaceId); return fn(); });
}
/** Altera uma linha direto (testes/scripts), com gravação. */
function mutate(rowId, fn) {
  return scope(async () => {
    await loadDir();
    if (rowId !== 'dir') await useSpace(rowId);
    const out = await fn(rowId === 'dir' ? dir() : get(), dir());
    await save();
    return out;
  });
}

module.exports = {
  withSpace, mutate,
  load, refresh, save, exclusive, scope, loadDir, useSpace, createSpace, readRow,
  get, dir, spaceId, members, id, sha, normalize, normalizeDir, emptyDb, LEGACY_CARDS,
  DB_FILE, MODE, ConflictError, cronOk, rpc,
};
