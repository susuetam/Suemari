'use strict';
// Busca e filtros do Painel: node --test tests/
const { test } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const load = () => import(pathToFileURL(path.join(__dirname, '../public/assets/js/pfilter.js')).href);

const CATS = { mercado: 'Alimentação', luz: 'Moradia' };
const ctx = { category: (_k, key) => ({ label: CATS[key] || key }), ownerName: (o) => ({ a: 'Matheus', b: 'Sue', casal: 'Casal' })[o] || '?' };
const mk = (over = {}, cents = 10000) => ({
  tx: { id: 't', kind: 'expense', name: 'Almoço no Açaí', merchant: 'Padaria Pão Quente', description: 'domingo em família', category: 'mercado', owner: 'a', type: 'variavel', paymentMethod: 'pix', card: '', precision: 'exato', status: 'pago', recurrence: '', ...over },
  cents,
});

test('contagem de filtros ignora a busca por texto', async () => {
  const { EMPTY_TX, EMPTY_BILL, countActive, isFiltering } = await load();
  assert.equal(countActive(EMPTY_TX), 0);
  assert.equal(countActive({ ...EMPTY_TX, q: 'x', type: 'fixo', min: '10' }), 2);
  assert.equal(isFiltering(EMPTY_BILL), false);
  assert.equal(isFiltering({ ...EMPTY_BILL, q: ' pão ' }), true);
  assert.equal(isFiltering({ ...EMPTY_BILL, status: 'pagas' }), true);
});

test('lançamentos: sem filtro passa tudo', async () => {
  const { EMPTY_TX, txMatches } = await load();
  assert.ok(txMatches(mk(), EMPTY_TX, ctx));
});

test('lançamentos: busca por todas as palavras, sem acento e em qualquer campo', async () => {
  const { EMPTY_TX, txMatches } = await load();
  const f = (q) => ({ ...EMPTY_TX, q });
  assert.ok(txMatches(mk(), f('acai'), ctx));
  assert.ok(txMatches(mk(), f('ALMOCO acai'), ctx));
  assert.ok(txMatches(mk(), f('padaria pao'), ctx)); // estabelecimento
  assert.ok(txMatches(mk(), f('familia'), ctx)); // descrição
  assert.ok(txMatches(mk(), f('alimentacao'), ctx)); // categoria
  assert.ok(txMatches(mk(), f('matheus'), ctx)); // pessoa
  assert.ok(!txMatches(mk(), f('almoço pizza'), ctx)); // todas as palavras
  assert.ok(txMatches(mk(), f('   '), ctx));
});

test('lançamentos: categoria, fixo/variável e pessoa', async () => {
  const { EMPTY_TX, txMatches } = await load();
  assert.ok(txMatches(mk(), { ...EMPTY_TX, category: 'mercado' }, ctx));
  assert.ok(!txMatches(mk(), { ...EMPTY_TX, category: 'luz' }, ctx));
  assert.ok(txMatches(mk({ type: 'fixo' }), { ...EMPTY_TX, type: 'fixo' }, ctx));
  assert.ok(!txMatches(mk(), { ...EMPTY_TX, type: 'fixo' }, ctx));
  assert.ok(txMatches(mk(), { ...EMPTY_TX, owner: 'a' }, ctx));
  assert.ok(!txMatches(mk(), { ...EMPTY_TX, owner: 'b' }, ctx));
  assert.ok(txMatches(mk({ owner: 'casal' }), { ...EMPTY_TX, owner: 'casal' }, ctx));
});

test('lançamentos: forma de pagamento, cartão, status e precisão', async () => {
  const { EMPTY_TX, txMatches } = await load();
  assert.ok(txMatches(mk(), { ...EMPTY_TX, method: 'pix' }, ctx));
  assert.ok(!txMatches(mk(), { ...EMPTY_TX, method: 'credito' }, ctx));
  const cc = mk({ paymentMethod: 'credito', card: 'nubank' });
  assert.ok(txMatches(cc, { ...EMPTY_TX, method: 'credito', card: 'nubank' }, ctx));
  assert.ok(!txMatches(cc, { ...EMPTY_TX, card: 'itau' }, ctx));
  assert.ok(txMatches(mk({ recurrence: 'mensal' }), { ...EMPTY_TX, card: 'mensal' }, ctx));
  assert.ok(!txMatches(mk(), { ...EMPTY_TX, card: 'mensal' }, ctx));
  assert.ok(txMatches(mk({ status: 'pendente' }), { ...EMPTY_TX, status: 'pendente' }, ctx));
  assert.ok(!txMatches(mk(), { ...EMPTY_TX, status: 'pendente' }, ctx));
  assert.ok(!txMatches(mk({ kind: 'income', status: 'pago' }), { ...EMPTY_TX, status: 'pago' }, ctx)); // status só vale para gastos
  assert.ok(txMatches(mk({ precision: 'estimado' }), { ...EMPTY_TX, precision: 'estimado' }, ctx));
  assert.ok(!txMatches(mk(), { ...EMPTY_TX, precision: 'estimado' }, ctx));
});

test('lançamentos: faixa de valor mínimo e máximo (centavos)', async () => {
  const { EMPTY_TX, txMatches } = await load();
  const e = mk({}, 15050); // R$ 150,50
  assert.ok(txMatches(e, { ...EMPTY_TX, min: '100' }, ctx));
  assert.ok(!txMatches(e, { ...EMPTY_TX, min: '150,51' }, ctx));
  assert.ok(txMatches(e, { ...EMPTY_TX, min: '150,50', max: '150,50' }, ctx));
  assert.ok(!txMatches(e, { ...EMPTY_TX, max: '100' }, ctx));
  assert.ok(txMatches(e, { ...EMPTY_TX, min: '100', max: '200' }, ctx));
  assert.ok(txMatches(e, { ...EMPTY_TX, min: 'abc' }, ctx)); // valor inválido é ignorado
});

test('lançamentos: filtros combinados (todos precisam passar)', async () => {
  const { EMPTY_TX, txMatches } = await load();
  const f = { ...EMPTY_TX, q: 'padaria', category: 'mercado', owner: 'a', method: 'pix', min: '50', max: '150' };
  assert.ok(txMatches(mk(), f, ctx));
  assert.ok(!txMatches(mk({ owner: 'b' }), f, ctx));
  assert.ok(!txMatches(mk(), { ...f, q: 'farmacia' }, ctx));
  assert.ok(!txMatches(mk({}, 20000), f, ctx));
});

const TODAY = '2026-12-10';
const bill = (over = {}, tx = {}) => ({
  tx: { id: 'b', name: 'Conta de luz', merchant: 'Light', category: 'luz', type: 'fixo', ...tx },
  cents: 20000, paid: false, late: false, dueToday: false, confirm: false, due: '2026-12-25', ...over,
});

test('contas: busca por nome e estabelecimento', async () => {
  const { EMPTY_BILL, billMatches } = await load();
  const f = (q) => ({ ...EMPTY_BILL, q });
  assert.ok(billMatches(bill(), f('LUZ'), { today: TODAY }));
  assert.ok(billMatches(bill(), f('light conta'), { today: TODAY }));
  assert.ok(!billMatches(bill(), f('aluguel'), { today: TODAY }));
  assert.ok(billMatches(bill({}, { name: 'Água' }), f('agua'), { today: TODAY }));
});

test('contas: categoria e fixa/variável', async () => {
  const { EMPTY_BILL, billMatches } = await load();
  assert.ok(billMatches(bill(), { ...EMPTY_BILL, category: 'luz' }, { today: TODAY }));
  assert.ok(!billMatches(bill(), { ...EMPTY_BILL, category: 'mercado' }, { today: TODAY }));
  assert.ok(billMatches(bill(), { ...EMPTY_BILL, type: 'fixo' }, { today: TODAY }));
  assert.ok(!billMatches(bill(), { ...EMPTY_BILL, type: 'variavel' }, { today: TODAY }));
});

test('contas: cada status', async () => {
  const { EMPTY_BILL, billMatches } = await load();
  const st = (status, b) => billMatches(b, { ...EMPTY_BILL, status }, { today: TODAY });
  const paga = bill({ paid: true });
  const aPagar = bill();
  const atrasada = bill({ late: true, due: '2026-12-01' });
  const em3 = bill({ due: '2026-12-13' });
  const em7 = bill({ due: '2026-12-17' });
  const em8 = bill({ due: '2026-12-18' });
  const hoje = bill({ dueToday: true, due: TODAY });
  const semData = bill({ due: null });

  assert.ok(st('pagas', paga) && !st('pagas', aPagar));
  assert.ok(st('apagar', aPagar) && st('apagar', atrasada) && !st('apagar', paga));
  assert.ok(st('atrasadas', atrasada) && !st('atrasadas', aPagar) && !st('atrasadas', paga));
  assert.ok(st('semana', em3) && st('semana', em7));
  assert.ok(!st('semana', em8) && !st('semana', paga) && !st('semana', atrasada) && !st('semana', hoje) && !st('semana', semData));
  assert.ok(st('', paga) && st('', atrasada));
});

test('contas: filtros combinados', async () => {
  const { EMPTY_BILL, billMatches } = await load();
  const f = { ...EMPTY_BILL, q: 'luz', status: 'apagar', category: 'luz', type: 'fixo' };
  assert.ok(billMatches(bill(), f, { today: TODAY }));
  assert.ok(!billMatches(bill({ paid: true }), f, { today: TODAY }));
  assert.ok(!billMatches(bill({}, { type: 'variavel' }), f, { today: TODAY }));
});

test('data: um dia, intervalo, from > to e dia vazio (usa bdate || date)', async () => {
  const { EMPTY_TX, txMatches } = await load();
  const e = (date, bdate) => ({ ...mk(), date, ...(bdate ? { bdate } : {}) });
  const f = (from, to) => ({ ...EMPTY_TX, from, to });
  assert.ok(txMatches(e('2026-12-10'), f('2026-12-10', '2026-12-10'), ctx));
  assert.ok(!txMatches(e('2026-12-11'), f('2026-12-10', '2026-12-10'), ctx));
  // cartão: vale o dia da compra (bdate), não o do vencimento da fatura (date)
  assert.ok(txMatches(e('2026-12-25', '2026-12-05'), f('2026-12-05', '2026-12-05'), ctx));
  assert.ok(!txMatches(e('2026-12-25', '2026-12-05'), f('2026-12-25', '2026-12-25'), ctx));
  assert.ok(txMatches(e('2026-12-08'), f('2026-12-05', '2026-12-12'), ctx));
  assert.ok(!txMatches(e('2026-12-13'), f('2026-12-05', '2026-12-12'), ctx));
  assert.ok(txMatches(e('2026-12-08'), f('2026-12-12', '2026-12-05'), ctx)); // from > to é ordenado
  assert.ok(!txMatches(e('2026-12-08'), f('2026-12-20', '2026-12-09'), ctx));
  assert.ok(!txMatches(e('2026-12-08'), f('2026-12-20', '2026-12-20'), ctx)); // dia sem lançamentos
  assert.ok(txMatches(e('2026-12-08'), f('2026-12-01', ''), ctx)); // só início
});

test('data conta como UM filtro', async () => {
  const { EMPTY_TX, countActive, isFiltering } = await load();
  assert.equal(countActive({ ...EMPTY_TX, from: '2026-12-01', to: '2026-12-05' }), 1);
  assert.equal(countActive({ ...EMPTY_TX, from: '2026-12-01', to: '2026-12-01', type: 'fixo' }), 2);
  assert.equal(isFiltering({ ...EMPTY_TX, from: '2026-12-01', to: '2026-12-01' }), true);
});

test('dayCounts ignora só a data e respeita os outros filtros', async () => {
  const { EMPTY_TX, dayCounts } = await load();
  const e = (date, over = {}) => ({ ...mk(over), date });
  const list = [e('2026-12-01'), e('2026-12-01'), e('2026-12-02', { type: 'fixo' }), e('2026-12-03', { category: 'luz' })];
  assert.deepEqual(dayCounts(list, EMPTY_TX, ctx), { '2026-12-01': 2, '2026-12-02': 1, '2026-12-03': 1 });
  assert.deepEqual(dayCounts(list, { ...EMPTY_TX, from: '2026-12-02', to: '2026-12-02' }, ctx), { '2026-12-01': 2, '2026-12-02': 1, '2026-12-03': 1 });
  assert.deepEqual(dayCounts(list, { ...EMPTY_TX, category: 'luz' }, ctx), { '2026-12-03': 1 });
  assert.deepEqual(dayCounts(list, { ...EMPTY_TX, type: 'fixo' }, ctx), { '2026-12-02': 1 });
});

test('pfCalHtml: marcações, seleção e acessibilidade', async () => {
  const { pfCalHtml } = await import(pathToFileURL(path.join(__dirname, '../public/assets/js/pfcal.js')).href);
  const h = pfCalHtml({ month: '2026-12', counts: { '2026-12-10': 3, '2026-12-11': 1 }, from: '2026-12-10', to: '2026-12-12', today: '2026-12-10' });
  assert.match(h, /aria-label="10 de dezembro, 3 lançamentos"/);
  assert.match(h, /aria-label="11 de dezembro, 1 lançamento"/);
  assert.match(h, /aria-label="20 de dezembro, sem lançamentos"/);
  assert.equal((h.match(/aria-pressed="true"/g) || []).length, 3);
  assert.equal((h.match(/ on edge/g) || []).length, 2);
  assert.equal((h.match(/ on mid/g) || []).length, 1);
  assert.match(h, /Limpar datas/);
  assert.doesNotMatch(pfCalHtml({ month: '2026-12' }), /Limpar datas/);
});
