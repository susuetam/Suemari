'use strict';
// Lembrete de lançar gasto: regras puras (dueRules, hasLoggedToday) e validação (node --test tests/)
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { dueRules, hasLoggedToday, validateConfig } = require('../server/log-reminders');

// America/Sao_Paulo é UTC-3 (sem horário de verão). Helper: hora de Brasília -> ms.
const brt = (iso) => Date.parse(`${iso}-03:00`);
const NOQUIET = { from: '00:00', to: '00:00' };
const cfg = (rules, extra = {}) => ({ quiet: NOQUIET, rules, lastSent: {}, ...extra });
const ids = (r) => r.map((x) => x.id);

test('dailyAt 09:00 vence às 09:00 e 09:04, não às 09:05 nem 08:59', () => {
  const c = cfg([{ id: 'a', on: true, kind: 'dailyAt', at: '09:00' }]);
  assert.deepEqual(ids(dueRules(c, brt('2026-12-06T09:00:00'))), ['a']);
  assert.deepEqual(ids(dueRules(c, brt('2026-12-06T09:04:59'))), ['a']);
  assert.deepEqual(dueRules(c, brt('2026-12-06T09:05:00')), []);
  assert.deepEqual(dueRules(c, brt('2026-12-06T08:59:59')), []);
});

test('dailyAt 00:00 funciona (meia-noite de Brasília)', () => {
  const c = cfg([{ id: 'm', on: true, kind: 'dailyAt', at: '00:00' }]);
  assert.deepEqual(ids(dueRules(c, brt('2026-12-07T00:02:00'))), ['m']);
  assert.deepEqual(dueRules(c, brt('2026-12-06T23:59:00')), []);
});

test('hourlyAt 30 vence em qualquer hora no minuto 30', () => {
  const c = cfg([{ id: 'h', on: true, kind: 'hourlyAt', minute: 30 }]);
  for (const h of ['00', '07', '13', '23']) assert.deepEqual(ids(dueRules(c, brt(`2026-12-06T${h}:30:10`))), ['h'], h);
  assert.deepEqual(dueRules(c, brt('2026-12-06T13:35:00')), []);
  assert.deepEqual(dueRules(c, brt('2026-12-06T13:29:59')), []);
});

test('everyHours 3 conta desde o lastSent; primeira vez vence na primeira janela', () => {
  const rule = { id: 'e', on: true, kind: 'everyHours', n: 3 };
  assert.deepEqual(ids(dueRules(cfg([rule]), brt('2026-12-06T10:00:00'))), ['e']);
  const sent = new Date(brt('2026-12-06T10:00:00')).toISOString();
  const c = cfg([rule], { lastSent: { e: sent } });
  assert.deepEqual(dueRules(c, brt('2026-12-06T11:00:00')), []);
  assert.deepEqual(dueRules(c, brt('2026-12-06T12:55:00')), []);
  assert.deepEqual(ids(dueRules(c, brt('2026-12-06T13:00:00'))), ['e']);
  assert.deepEqual(ids(dueRules(c, brt('2026-12-06T13:05:00'))), ['e']);
});

test('everyDays 2 às 20:00 vence a cada 2 dias', () => {
  const rule = { id: 'd', on: true, kind: 'everyDays', n: 2, at: '20:00' };
  assert.deepEqual(ids(dueRules(cfg([rule]), brt('2026-12-06T20:01:00'))), ['d']);
  const c = cfg([rule], { lastSent: { d: new Date(brt('2026-12-06T20:01:00')).toISOString() } });
  assert.deepEqual(dueRules(c, brt('2026-12-07T20:01:00')), []);
  assert.deepEqual(ids(dueRules(c, brt('2026-12-08T20:01:00'))), ['d']);
  assert.deepEqual(dueRules(c, brt('2026-12-08T19:00:00')), []);
});

test('silêncio 22:00 a 07:00 bloqueia 23:30 e 06:59 e libera 07:00', () => {
  const quiet = { from: '22:00', to: '07:00' };
  const c = { quiet, lastSent: {}, rules: [{ id: 'h', on: true, kind: 'hourlyAt', minute: 0 }, { id: 'x', on: true, kind: 'dailyAt', at: '23:30' }, { id: 'y', on: true, kind: 'dailyAt', at: '06:50' }, { id: 'z', on: true, kind: 'everyHours', n: 1 }] };
  assert.deepEqual(dueRules(c, brt('2026-12-06T23:30:00')), []);
  assert.deepEqual(dueRules(c, brt('2026-12-07T06:59:00')), []);
  assert.deepEqual(ids(dueRules(c, brt('2026-12-07T07:00:00'))), ['h', 'z']);
  assert.deepEqual(ids(dueRules(c, brt('2026-12-06T21:59:00'))), ['z']);
});

test('segundo tick na mesma janela não repete', () => {
  const rule = { id: 'a', on: true, kind: 'dailyAt', at: '09:00' };
  const c = cfg([rule], { lastSent: { a: new Date(brt('2026-12-06T09:01:00')).toISOString() } });
  assert.deepEqual(dueRules(c, brt('2026-12-06T09:03:00')), []);
  assert.deepEqual(ids(dueRules(c, brt('2026-12-07T09:01:00'))), ['a']);
  const h = cfg([{ id: 'h', on: true, kind: 'hourlyAt', minute: 30 }], { lastSent: { h: new Date(brt('2026-12-06T10:31:00')).toISOString() } });
  assert.deepEqual(dueRules(h, brt('2026-12-06T10:33:00')), []);
  assert.deepEqual(ids(dueRules(h, brt('2026-12-06T11:31:00'))), ['h']);
});

test('regras desligadas são ignoradas', () => {
  const c = cfg([{ id: 'a', on: false, kind: 'dailyAt', at: '09:00' }]);
  assert.deepEqual(dueRules(c, brt('2026-12-06T09:00:00')), []);
});

test('hasLoggedToday: só gasto da própria pessoa, hoje em Brasília', () => {
  const now = brt('2026-12-06T10:00:00');
  const tx = (o) => ({ kind: 'expense', createdBy: 'a@x.com', createdAt: new Date(brt('2026-12-06T08:00:00')).toISOString(), ...o });
  assert.equal(hasLoggedToday([tx({})], 'a@x.com', now), true);
  assert.equal(hasLoggedToday([tx({ createdBy: 'b@x.com' })], 'a@x.com', now), false);
  assert.equal(hasLoggedToday([tx({ createdAt: new Date(brt('2026-12-05T23:59:00')).toISOString() })], 'a@x.com', now), false);
  assert.equal(hasLoggedToday([tx({ kind: 'income' })], 'a@x.com', now), false);
  // 01:00 UTC do dia 7 ainda é dia 6 em Brasília
  assert.equal(hasLoggedToday([tx({ createdAt: '2026-12-07T01:00:00.000Z' })], 'a@x.com', now), true);
  assert.equal(hasLoggedToday([], 'a@x.com', now), false);
  assert.equal(hasLoggedToday(undefined, 'a@x.com', now), false);
});

test('validateConfig: aceita regras boas e rejeita tipos e limites ruins', () => {
  const ok = validateConfig({ quiet: { from: '22:00', to: '07:00' }, rules: [{ id: 'r1', on: true, kind: 'everyHours', n: 3 }, { kind: 'hourlyAt', minute: 0, on: false }] });
  assert.equal(ok.rules.length, 2);
  assert.ok(ok.rules[1].id);
  const bad = (b) => assert.throws(() => validateConfig(b), /./);
  bad({ rules: 'x' });
  bad({ rules: [null] });
  bad({ rules: [{ id: 'a', on: 'sim', kind: 'dailyAt', at: '09:00' }] });
  bad({ rules: [{ id: 'a', on: true, kind: 'dailyAt', at: '9:00' }] });
  bad({ rules: [{ id: 'a', on: true, kind: 'dailyAt', at: '24:00' }] });
  bad({ rules: [{ id: 'a', on: true, kind: 'everyHours', n: 0 }] });
  bad({ rules: [{ id: 'a', on: true, kind: 'everyHours', n: 1.5 }] });
  bad({ rules: [{ id: 'a', on: true, kind: 'everyHours', n: '3' }] });
  bad({ rules: [{ id: 'a', on: true, kind: 'everyDays', n: 31, at: '10:00' }] });
  bad({ rules: [{ id: 'a', on: true, kind: 'hourlyAt', minute: 60 }] });
  bad({ rules: [{ id: 'a', on: true, kind: 'outra' }] });
  bad({ rules: [{ id: 'a', on: true, kind: 'hourlyAt', minute: 1 }, { id: 'a', on: true, kind: 'hourlyAt', minute: 2 }] });
  bad({ quiet: { from: '25:00', to: '07:00' }, rules: [] });
  bad({ rules: Array.from({ length: 11 }, (_, i) => ({ id: `r${i}`, on: true, kind: 'hourlyAt', minute: i })) });
  assert.equal(validateConfig({ rules: Array.from({ length: 10 }, (_, i) => ({ id: `r${i}`, on: true, kind: 'hourlyAt', minute: i })) }).rules.length, 10);
});

// ---- cronOk: segredo do agendador ----
const { cronOk } = require('../server/db');
const S = 'a'.repeat(40);
test('cronOk em modo arquivo: sem variável, errado e certo', async () => {
  const old = process.env.SUEMARI_CRON_SECRET;
  try {
    delete process.env.SUEMARI_CRON_SECRET;
    assert.equal(await cronOk(S, { mode: 'file' }), false);
    process.env.SUEMARI_CRON_SECRET = S;
    assert.equal(await cronOk('b'.repeat(40), { mode: 'file' }), false);
    assert.equal(await cronOk('', { mode: 'file' }), false);
    assert.equal(await cronOk(S, { mode: 'file' }), true);
  } finally { if (old === undefined) delete process.env.SUEMARI_CRON_SECRET; else process.env.SUEMARI_CRON_SECRET = old; }
});

test('cronOk em modo supabase: true, false, erro HTTP e rede', async () => {
  const { rpc } = require('../server/db');
  const real = global.fetch;
  const run = (fake) => { global.fetch = fake; return cronOk(S, { mode: 'supabase', rpc: (fn, a) => rpc(fn, a, { url: 'http://x.test', key: 'sb_k' }) }); };
  try {
    let seen;
    assert.equal(await run(async (u, o) => { seen = { u, b: JSON.parse(o.body) }; return new Response('true'); }), true);
    assert.match(seen.u, /rpc\/suemari_cron_ok$/);
    assert.equal(seen.b.p_cron, S);
    assert.equal(await run(async () => new Response('false')), false);
    assert.equal(await run(async () => new Response('boom', { status: 500 })), false);
    assert.equal(await run(async () => new Response('"true"')), false);
    assert.equal(await run(async () => { throw new Error('rede'); }), false);
  } finally { global.fetch = real; }
});
