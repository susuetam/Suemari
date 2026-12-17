'use strict';
// Ordem dos lançamentos pelo horário do gasto: node --test tests/
const { test } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const load = () => import(pathToFileURL(path.join(__dirname, '../public/assets/js/domain.js')).href);
const local = (h, m) => new Date(2026, 11, 17, h, m).toISOString();
const recent = (m, xs) => [...xs].sort((a, b) => m.whenKey(b.date, b).localeCompare(m.whenKey(a.date, a)) || b.createdAt.localeCompare(a.createdAt));

test('sem time usa a hora local de createdAt', async () => {
  const m = await load();
  assert.equal(m.txClock({ createdAt: local(10, 5) }), '10:05');
  assert.equal(m.txClock({ time: '08:30', createdAt: local(22, 0) }), '08:30');
});

test('gasto lançado depois, mas de mais cedo, fica atrás no mais recente primeiro', async () => {
  const m = await load();
  const tarde = { id: 'a', date: '2026-12-17', createdAt: local(10, 0) };
  const cedo = { id: 'b', date: '2026-12-17', time: '08:30', createdAt: local(22, 0) };
  assert.deepEqual(recent(m, [cedo, tarde]).map((x) => x.id), ['a', 'b']);
});

test('mesmo horário desempata por createdAt', async () => {
  const m = await load();
  const x = { id: 'x', date: '2026-12-17', time: '12:00', createdAt: local(12, 1) };
  const y = { id: 'y', date: '2026-12-17', time: '12:00', createdAt: local(13, 0) };
  assert.deepEqual(recent(m, [x, y]).map((t) => t.id), ['y', 'x']);
});

test('dia diferente vence o horário', async () => {
  const m = await load();
  const ontem = { id: 'o', date: '2026-12-16', time: '23:59', createdAt: local(9, 0) };
  const hoje = { id: 'h', date: '2026-12-17', time: '00:01', createdAt: local(9, 0) };
  assert.deepEqual(recent(m, [ontem, hoje]).map((t) => t.id), ['h', 'o']);
});
