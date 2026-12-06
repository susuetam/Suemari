'use strict';
/**
 * Lembrete de lançar gasto, por regras de cada pessoa (Ajustes → Notificações).
 * As funções dueRules / hasLoggedToday / validateConfig são puras (testadas em tests/log-reminders.test.js).
 * O Supabase (pg_cron) chama POST /api/cron/reminders-tick a cada 5 minutos; quem decide é este módulo.
 */
const store = require('./db');

const TZ = 'America/Sao_Paulo';
const WINDOW = 5 * 60_000;
const MAX_RULES = 10;
const DEFAULT_QUIET = { from: '22:00', to: '07:00' };
const MESSAGE = { title: 'Quack! Já lançou os gastos de hoje?', body: 'Já lançou os gastos de hoje? Leva um minutinho!', url: '/app/painel', tag: 'lancar-gasto' };

const fmt = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' });
function parts(ms) {
  const o = {};
  for (const p of fmt.formatToParts(new Date(ms))) o[p.type] = p.value;
  return { date: `${o.year}-${o.month}-${o.day}`, h: Number(o.hour), min: Number(o.minute), sec: Number(o.second) };
}
const HHMM = /^([01]\d|2[0-3]):([0-5]\d)$/;
const toMin = (s) => { const m = HHMM.exec(s); return m ? Number(m[1]) * 60 + Number(m[2]) : NaN; };
const dayNum = (iso) => Date.parse(`${iso}T00:00:00Z`) / 864e5;

function inQuiet(q, m) {
  const f = toMin(q?.from), t = toMin(q?.to);
  if (!Number.isFinite(f) || !Number.isFinite(t) || f === t) return false;
  return f < t ? m >= f && m < t : m >= f || m < t;
}

/** Regras que vencem agora (janela de 5 minutos, fuso de Brasília). */
function dueRules(cfg, nowMs) {
  const rules = Array.isArray(cfg?.rules) ? cfg.rules : [];
  const lastSent = cfg?.lastSent || {};
  const p = parts(nowMs);
  const m = p.h * 60 + p.min;
  if (inQuiet(cfg?.quiet, m)) return [];
  const intoMin = (p.sec * 1000) + (nowMs % 1000 + 1000) % 1000; // ms dentro do minuto
  const out = [];
  for (const r of rules) {
    if (!r || r.on !== true) continue;
    const last = lastSent[r.id] ? Date.parse(lastSent[r.id]) : NaN;
    const hasLast = Number.isFinite(last);
    if (r.kind === 'everyHours') {
      // tolerância de meia janela: o tick nunca cai exatamente no milissegundo
      if (!hasLast || nowMs - last >= r.n * 3600_000 - WINDOW / 2) out.push(r);
    } else if (r.kind === 'dailyAt' || r.kind === 'everyDays' || r.kind === 'hourlyAt') {
      const period = r.kind === 'hourlyAt' ? 60 : 1440;
      const anchor = r.kind === 'hourlyAt' ? r.minute : toMin(r.at);
      const into = (((r.kind === 'hourlyAt' ? p.min : m) - anchor) % period + period) % period;
      if (into >= WINDOW / 60_000) continue;
      const start = nowMs - (into * 60_000 + intoMin);
      if (hasLast && last >= start) continue; // já avisou nesta janela
      if (r.kind === 'everyDays' && hasLast && dayNum(p.date) - dayNum(parts(last).date) < r.n) continue;
      out.push(r);
    }
  }
  return out;
}

/** A própria pessoa já lançou algum gasto hoje (dia de Brasília)? */
function hasLoggedToday(txs, email, nowMs) {
  if (!Array.isArray(txs)) return false;
  const today = parts(nowMs).date;
  return txs.some((t) => {
    if (!t || t.createdBy !== email || t.kind === 'income') return false;
    const at = Date.parse(t.createdAt);
    return Number.isFinite(at) && parts(at).date === today;
  });
}

// ---------------------------------------------------------------------------
// Validação rígida do que a pessoa envia
// ---------------------------------------------------------------------------
class ConfigError extends Error {}
const isObj = (x) => x && typeof x === 'object' && !Array.isArray(x);
const int = (x, min, max, what) => {
  if (typeof x !== 'number' || !Number.isInteger(x) || x < min || x > max) throw new ConfigError(`${what}: escolha um número inteiro de ${min} a ${max}.`);
  return x;
};
const time = (x, what) => {
  if (typeof x !== 'string' || !HHMM.test(x)) throw new ConfigError(`${what}: use o formato HH:MM.`);
  return x;
};

function validateConfig(body) {
  if (!isObj(body)) throw new ConfigError('Dados inválidos.');
  const quiet = body.quiet === undefined ? { ...DEFAULT_QUIET } : (() => {
    if (!isObj(body.quiet)) throw new ConfigError('Horário de silêncio inválido.');
    return { from: time(body.quiet.from, 'Início do silêncio'), to: time(body.quiet.to, 'Fim do silêncio') };
  })();
  if (!Array.isArray(body.rules)) throw new ConfigError('A lista de regras é inválida.');
  if (body.rules.length > MAX_RULES) throw new ConfigError(`No máximo ${MAX_RULES} regras.`);
  const seen = new Set();
  const rules = body.rules.map((r) => {
    if (!isObj(r)) throw new ConfigError('Regra inválida.');
    if (typeof r.on !== 'boolean') throw new ConfigError('Regra: ligada ou desligada?');
    let id = r.id;
    if (id === undefined) id = store.id('lr');
    if (typeof id !== 'string' || !/^[\w-]{1,40}$/.test(id) || seen.has(id)) throw new ConfigError('Regra com identificador inválido.');
    seen.add(id);
    const base = { id, on: r.on };
    if (r.kind === 'everyHours') return { ...base, kind: r.kind, n: int(r.n, 1, 72, 'A cada quantas horas') };
    if (r.kind === 'everyDays') return { ...base, kind: r.kind, n: int(r.n, 1, 30, 'A cada quantos dias'), at: time(r.at, 'Horário') };
    if (r.kind === 'dailyAt') return { ...base, kind: r.kind, at: time(r.at, 'Horário') };
    if (r.kind === 'hourlyAt') return { ...base, kind: r.kind, minute: int(r.minute, 0, 59, 'Minuto') };
    throw new ConfigError('Tipo de regra desconhecido.');
  });
  return { quiet, rules };
}

const sameRule = (a, b) => !!a && !!b && JSON.stringify({ ...a, on: 0 }) === JSON.stringify({ ...b, on: 0 });

/** Config salva da pessoa (com o padrão de silêncio quando ainda não existe). */
function configOf(db, email) {
  const c = db.fun?.logReminders?.[email];
  return c ? { quiet: c.quiet || { ...DEFAULT_QUIET }, rules: c.rules || [], lastSent: c.lastSent || {} } : { quiet: { ...DEFAULT_QUIET }, rules: [], lastSent: {} };
}

/** Grava a config nova; regra mexida (ou nova) começa sem histórico de envio. */
function saveConfig(db, email, body) {
  const next = validateConfig(body);
  const old = configOf(db, email);
  const lastSent = {};
  for (const r of next.rules) {
    const prev = old.rules.find((x) => x.id === r.id);
    if (sameRule(prev, r) && old.lastSent[r.id]) lastSent[r.id] = old.lastSent[r.id];
  }
  db.fun ||= {};
  db.fun.logReminders ||= {};
  db.fun.logReminders[email] = { ...next, lastSent };
  return db.fun.logReminders[email];
}

/** Um tick (do espaço já carregado): avisa quem tem regra vencida e ainda não lançou hoje. */
async function runTick(nowMs, send = require('./push').sendTo) {
  const db = store.get();
  const subs = require('./push').subscribedEmails();
  const out = { checked: 0, sent: 0 };
  let dirty = false;
  for (const email of subs) {
    const c = db.fun?.logReminders?.[email];
    if (!c || !Array.isArray(c.rules) || !c.rules.length) continue;
    out.checked++;
    const due = dueRules(c, nowMs);
    if (!due.length || hasLoggedToday(db.transactions, email, nowMs)) continue;
    const r = await send(email, MESSAGE);
    if (r.sent > 0) {
      c.lastSent ||= {};
      for (const x of due) c.lastSent[x.id] = new Date(nowMs).toISOString();
      out.sent++;
    }
    dirty = true;
  }
  if (dirty) await store.save();
  return out;
}

module.exports = { dueRules, hasLoggedToday, validateConfig, ConfigError, configOf, saveConfig, runTick, MESSAGE, DEFAULT_QUIET };
