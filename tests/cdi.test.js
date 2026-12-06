'use strict';
// CDI do Banco Central: consulta injetada, cache e último valor salvo (node --test tests/)
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { getCdi, _resetCache } = require('../server/cdi');

const okFetch = (valor = '14.90', data = '05/12/2026') => async () => ({ ok: true, json: async () => [{ data, valor }] });
const badFetch = async () => { throw new Error('sem rede'); };

test('getCdi: devolve o valor consultado e guarda em fun.cdi', async () => {
  _resetCache();
  const fun = {};
  const r = await getCdi(okFetch(), 1_000, fun);
  assert.deepEqual(r, { annualPct: 14.9, asOf: '2026-12-05', stale: false });
  assert.equal(fun.cdi.annualPct, 14.9);
});
test('getCdi: cache de 24 h evita nova consulta', async () => {
  _resetCache();
  let n = 0;
  const f = async () => { n++; return { ok: true, json: async () => [{ data: '05/12/2026', valor: '14.90' }] }; };
  await getCdi(f, 1_000, {});
  await getCdi(f, 1_000 + 3600_000, {});
  assert.equal(n, 1);
  await getCdi(f, 1_000 + 25 * 3600_000, {});
  assert.equal(n, 2);
});
test('getCdi: falha com valor salvo devolve stale', async () => {
  _resetCache();
  const fun = { cdi: { annualPct: 13.5, asOf: '2026-11-01' } };
  const r = await getCdi(badFetch, 1_000, fun);
  assert.deepEqual(r, { annualPct: 13.5, asOf: '2026-11-01', stale: true });
});
test('getCdi: resposta inválida conta como falha', async () => {
  _resetCache();
  await assert.rejects(getCdi(okFetch('abc'), 1_000, {}));
  _resetCache();
  await assert.rejects(getCdi(okFetch('0'), 1_000, {}));
  _resetCache();
  await assert.rejects(getCdi(async () => ({ ok: false, status: 500, json: async () => [] }), 1_000, {}));
});
test('getCdi: falha sem nada salvo lança erro', async () => {
  _resetCache();
  await assert.rejects(getCdi(badFetch, 1_000, {}), /CDI/);
});
