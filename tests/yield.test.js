'use strict';
// Rendimento do cofrinho: simulação pura (node --test tests/)
const { test } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const load = () => import(pathToFileURL(path.join(__dirname, '..', 'public', 'assets', 'js', 'yield.js')).href);

test('simulateYield: 10% ao ano em 1 ano rende ~10%', async () => {
  const { simulateYield: s } = await load();
  const r = s([{ amountCents: 100000, date: '2026-01-01' }], 10, '2027-01-01');
  assert.ok(Math.abs(r - 10000) <= 1, String(r));
});
test('simulateYield: depósito de hoje ou futuro não rende', async () => {
  const { simulateYield: s } = await load();
  assert.equal(s([{ amountCents: 5000, date: '2026-12-06' }], 12, '2026-12-06'), 0);
  assert.equal(s([{ amountCents: 5000, date: '2027-01-01' }], 12, '2026-12-06'), 0);
  const r = s([{ amountCents: 100000, date: '2026-01-01' }, { amountCents: 999999, date: '2030-01-01' }], 10, '2027-01-01');
  assert.ok(Math.abs(r - 10000) <= 1);
});
test('simulateYield: lista vazia, taxa 0, negativa ou inválida dão 0', async () => {
  const { simulateYield: s } = await load();
  const d = [{ amountCents: 100000, date: '2026-01-01' }];
  assert.equal(s([], 10, '2027-01-01'), 0);
  assert.equal(s(undefined, 10, '2027-01-01'), 0);
  assert.equal(s(d, 0, '2027-01-01'), 0);
  assert.equal(s(d, -5, '2027-01-01'), 0);
  assert.equal(s(d, NaN, '2027-01-01'), 0);
  assert.equal(s(d, Infinity, '2027-01-01'), 0);
});
test('simulateYield: saque reduz o rendimento e nunca fica negativo', async () => {
  const { simulateYield: s } = await load();
  const dep = { amountCents: 100000, date: '2026-01-01' };
  const sq = { amountCents: -100000, date: '2026-07-01' };
  const r = s([dep, sq], 10, '2027-01-01');
  assert.ok(r > 0 && r < 10000);
  assert.equal(s([{ amountCents: 1000, date: '2026-12-01' }, { amountCents: -1000, date: '2026-01-01' }], 10, '2027-01-01'), 0);
});
test('simulateYield: data inválida é ignorada', async () => {
  const { simulateYield: s } = await load();
  assert.equal(s([{ amountCents: 100000, date: 'xx' }], 10, '2027-01-01'), 0);
});
