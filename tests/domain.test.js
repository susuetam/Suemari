'use strict';
// Regras puras (parcelas, metas, pontos): node --test tests/
const { test } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const load = () => import(pathToFileURL(path.join(__dirname, '../public/assets/js/domain.js')).href);
const A = 'a@x.com', B = 'b@x.com';
const base = (o) => ({ id: Math.random().toString(36), kind: 'expense', name: 'x', category: 'outros', amountCents: 1000, precision: 'exato', type: 'variavel', date: '2026-10-05', owner: A, description: '', merchant: '', paymentMethod: 'pix', dueDate: null, status: 'pago', installments: 1, cardDueDate: null, paidOnTime: false, createdBy: A, createdAt: '2026-10-05T15:00:00Z', ...o });

test('parcelas entram no mês de cada fatura e somam o total', async () => {
  const { entriesFor } = await load();
  const e = entriesFor(base({ amountCents: 1000, paymentMethod: 'credito', installments: 3, cardDueDate: '2026-11-10' }));
  assert.deepEqual(e.map((x) => x.ym), ['2026-11', '2026-12', '2027-01']);
  assert.equal(e.reduce((s, x) => s + x.cents, 0), 1000);
  assert.deepEqual(e.map((x) => x.cents), [334, 333, 333]);
});

test('duelo: vence quem gasta menos; meses fechados dão pontos', async () => {
  const { goalStatus, pointEvents } = await load();
  const state = {
    today: '2026-11-25',
    users: [{ email: A }, { email: B }],
    transactions: [
      base({ name: 'iFood', amountCents: 5000, owner: A }),
      base({ name: 'iFood', amountCents: 9000, owner: B, createdBy: B }),
      base({ name: 'iFood', amountCents: 99999, owner: 'casal' }),
    ],
    goals: [{ id: 'g', kind: 'duelo', month: '2026-10', title: 'iFood', keyword: 'IFOOD', category: null, owner: 'casal' }],
  };
  const s = goalStatus(state, state.goals[0]);
  assert.equal(s.leader, A);
  assert.equal(s.sums[B], 9000);
  const ev = pointEvents(state);
  assert.ok(ev.some((e) => e.email === A && e.type === 'duelo' && e.pts === 50));
  assert.equal(ev.filter((e) => e.type === 'registro' && e.email === A).length, 2, 'gasto do casal criado por A pontua para A');
});

test('teto do casal estourado não pontua; economia batida pontua os dois', async () => {
  const { pointEvents } = await load();
  const state = {
    today: '2026-11-25', users: [{ email: A }, { email: B }],
    transactions: [base({ amountCents: 200000, category: 'mercado', owner: 'casal' }), base({ kind: 'income', category: 'salario', amountCents: 600000 })],
    goals: [
      { id: 't', kind: 'teto', month: '2026-10', title: 'Mercado', category: 'mercado', owner: 'casal', limitCents: 150000 },
      { id: 'e', kind: 'economia', month: '2026-10', title: 'Guardar', targetCents: 300000 },
    ],
  };
  const ev = pointEvents(state);
  assert.equal(ev.filter((e) => e.type.startsWith('teto')).length, 0);
  assert.equal(ev.filter((e) => e.type === 'economia').length, 2);
});

test('níveis e ofensiva', async () => {
  const { level, streak } = await load();
  assert.equal(level(0).n, 1);
  assert.equal(level(130).name, 'Caça-ofertas');
  const mk = (d) => base({ createdAt: `${d}T15:00:00Z` });
  const s = streak({ today: '2026-11-25', transactions: [mk('2026-11-25'), mk('2026-11-24'), mk('2026-11-23'), mk('2026-11-20')] }, A);
  assert.equal(s.current, 3);
  assert.equal(s.best, 3);
});

test('assinatura mensal entra em toda fatura até ser encerrada', async () => {
  const { entriesFor, monthlyActiveIn, fixedToCopy } = await load();
  const sub = base({ category: 'assinaturas', amountCents: 5590, paymentMethod: 'credito', recurrence: 'mensal', card: 'itau', cardDueDate: '2026-11-10', type: 'fixo' });
  const open = entriesFor(sub, '2027-03');
  assert.deepEqual(open.map((e) => e.ym), ['2026-11', '2026-12', '2027-01', '2027-02', '2027-03']);
  assert.ok(open.every((e) => e.cents === 5590 && e.monthly));
  const ended = entriesFor({ ...sub, endMonth: '2026-12' }, '2027-03');
  assert.deepEqual(ended.map((e) => e.ym), ['2026-11', '2026-12']);
  assert.equal(monthlyActiveIn({ ...sub, endMonth: '2026-12' }, '2027-01'), false);
  assert.equal(monthlyActiveIn(sub, '2027-01'), true);
  // não é duplicada pelo "lançar fixos do mês passado"
  assert.equal(fixedToCopy({ transactions: [{ ...sub, date: '2026-10-12' }] }, '2026-10', '2026-11').length, 0);
});

test('débito/Pix automático desconta todo mês no dia escolhido', async () => {
  const { entriesFor, monthlyActiveIn, upcomingAuto } = await load();
  // aderiu dia 20: o dia 5 de novembro já passou, então começa em dezembro
  const pix = base({ category: 'assinaturas', amountCents: 11990, paymentMethod: 'pix_auto', recurrence: 'mensal', autoDay: 5, date: '2026-11-20', type: 'fixo' });
  const e = entriesFor(pix, '2027-02');
  assert.deepEqual(e.map((x) => x.date), ['2026-12-05', '2027-01-05', '2027-02-05']);
  // dia 31 em fevereiro cai no último dia
  const deb = base({ paymentMethod: 'debito_auto', recurrence: 'mensal', autoDay: 31, date: '2027-01-02' });
  assert.deepEqual(entriesFor(deb, '2027-03').map((x) => x.date), ['2027-01-31', '2027-02-28', '2027-03-31']);
  assert.equal(monthlyActiveIn(pix, '2026-11'), false);
  assert.equal(monthlyActiveIn({ ...pix, endMonth: '2027-01' }, '2027-02'), false);
  const up = upcomingAuto({ today: '2026-11-25', transactions: [{ ...pix, date: '2026-11-01', autoDay: 30 }] }, 15);
  assert.deepEqual(up.map((x) => x.date), ['2026-11-30']);
});

test('contas do mês: fixas de qualquer forma de pagamento, com adiantamento', async () => {
  const { monthBills, pointEvents } = await load();
  const state = {
    today: '2026-11-25', users: [{ email: A }, { email: B }],
    transactions: [
      base({ id: 'luz', name: 'Luz', type: 'fixo', paymentMethod: 'boleto', dueDate: '2026-11-28', status: 'pago', paidAt: '2026-11-25', paidBy: A, paidOnTime: true, date: '2026-11-02' }),
      base({ id: 'net', name: 'Net', type: 'fixo', paymentMethod: 'debito_auto', recurrence: 'mensal', autoDay: 30, date: '2026-10-01', paidMonths: { '2026-11': { paidAt: '2026-11-20', paidBy: B, onTime: true } } }),
      base({ id: 'agua', name: 'Água', type: 'fixo', paymentMethod: 'pix', dueDate: '2026-11-10', status: 'pendente', date: '2026-11-01' }),
      base({ id: 'ifood', name: 'iFood', type: 'variavel', date: '2026-11-03' }),
    ],
    goals: [],
  };
  const bills = monthBills(state, '2026-11');
  assert.deepEqual(bills.map((b) => b.tx.id), ['agua', 'luz', 'net'], 'atrasada primeiro, variável fora');
  assert.equal(bills[0].late, true);
  assert.equal(bills[1].early, 3, 'luz adiantada 3 dias');
  assert.equal(bills[2].early, 10, 'net adiantada 10 dias');
  assert.equal(monthBills(state, '2026-12').find((b) => b.tx.id === 'net').paid, false, 'mês seguinte começa desmarcado');
  const pts = pointEvents(state).filter((e) => e.type === 'pontual');
  assert.deepEqual(pts.map((e) => e.email).sort(), [A, B]);
});

test('adiantamento de fatura libera limite e pode quitar a fatura', async () => {
  const { cardUsage, cardInvoices } = await load();
  const card = { limitCents: 100000, closingDay: 3, dueDay: 10, paidInvoices: {}, advances: [] };
  const state = {
    today: '2026-11-26', goals: [], cards: { itau: card },
    transactions: [base({ id: 'tv', name: 'TV', amountCents: 60000, paymentMethod: 'credito', card: 'itau', recurrence: 'parcelado', installments: 1, date: '2026-11-20', cardDueDate: '2026-12-10' })],
  };
  assert.equal(cardUsage(state, 'itau').used, 60000);
  card.advances.push({ id: 'a1', ym: '2026-12', amountCents: 20000, createdAt: '2026-11-26T10:00:00Z' });
  let u = cardUsage(state, 'itau');
  assert.equal(u.used, 40000);
  assert.equal(u.available, 60000);
  let inv = cardInvoices(state, 'itau', '2026-12', 1)[0];
  assert.equal(inv.advanced, 20000);
  assert.equal(inv.remaining, 40000);
  assert.equal(inv.status, 'aberta');
  card.advances.push({ id: 'a2', ym: '2026-12', amountCents: 90000, createdAt: '2026-11-26T11:00:00Z' });
  inv = cardInvoices(state, 'itau', '2026-12', 1)[0];
  assert.equal(inv.status, 'quitada');
  assert.equal(inv.remaining, 0);
  assert.equal(cardUsage(state, 'itau').used, 0, 'adiantar além da fatura não cria limite extra');
});

test('receita todo dia X entra em todos os meses', async () => {
  const { monthEntries, totals } = await load();
  const sal = base({ id: 's', kind: 'income', category: 'salario', type: 'fixo', payDay: 5, recurrence: 'mensal', amountCents: 300000, date: '2026-10-05', paymentMethod: null, monthAmounts: { '2026-12': 350000 }, skipMonths: ['2027-02'] });
  const state = { today: '2026-11-26', goals: [], transactions: [sal] };
  const inc = (ym) => monthEntries(state, ym, 'income').reduce((s, e) => s + e.cents, 0);
  assert.equal(inc('2026-10'), 300000);
  assert.equal(inc('2026-11'), 300000);
  assert.equal(inc('2026-12'), 350000, 'valor ajustado só em dezembro');
  assert.equal(inc('2027-01'), 300000);
  assert.equal(inc('2027-02'), 0, 'mês pulado');
  assert.equal(monthEntries(state, '2026-12', 'income')[0].date, '2026-12-05');
  void totals;
});

test('cartão pesa nas Despesas no mês da compra; contas e faturas seguem o vencimento', async () => {
  const { monthEntries, dueEntries, totals, cardInvoices } = await load();
  const card = { limitCents: 500000, closingDay: 3, dueDay: 10, paidInvoices: {}, advances: [] };
  const state = {
    today: '2026-11-26', goals: [], cards: { itau: card },
    transactions: [
      base({ id: 'tv', amountCents: 90000, paymentMethod: 'credito', card: 'itau', installments: 3, date: '2026-11-20', cardDueDate: '2026-12-10' }),
      base({ id: 'nf', amountCents: 5590, paymentMethod: 'credito', card: 'itau', recurrence: 'mensal', type: 'fixo', date: '2026-11-12', cardDueDate: '2026-12-10' }),
      base({ id: 'pix', amountCents: 1000, date: '2026-11-05' }),
    ],
  };
  const exp = (ym) => totals(monthEntries(state, ym)).expense;
  assert.equal(exp('2026-11'), 1000 + 30000 + 5590, 'compra de novembro conta em novembro');
  assert.equal(exp('2026-12'), 30000 + 5590);
  assert.equal(exp('2027-01'), 30000 + 5590);
  assert.equal(monthEntries(state, '2026-11').find((e) => e.tx.id === 'tv').bdate, '2026-11-20');
  assert.equal(monthEntries(state, '2026-12').find((e) => e.tx.id === 'tv').bdate, '2026-12-20');
  assert.equal(dueEntries(state, '2026-11', 'expense').length, 1, 'a fatura de dezembro não vence em novembro');
  assert.equal(cardInvoices(state, 'itau', '2026-12', 1)[0].total, 30000 + 5590, 'fatura continua pelo vencimento');
});

test('adiantamento abate do cartão nas Despesas, sem mudar o total do mês', async () => {
  const { cardSplit, monthEntries, totals } = await load();
  const card = { closingDay: 3, dueDay: 10, paidInvoices: {}, advances: [{ id: 'a', ym: '2026-12', amountCents: 11100, date: '2026-11-28', createdAt: '2026-11-28T10:00:00Z' }] };
  const state = {
    today: '2026-11-29', goals: [], cards: { picpay: card },
    transactions: [
      base({ id: 'x', amountCents: 20000, paymentMethod: 'credito', card: 'picpay', date: '2026-11-10', cardDueDate: '2026-12-10' }),
      base({ id: 'y', amountCents: 12000, paymentMethod: 'credito', card: 'picpay', date: '2026-11-20', cardDueDate: '2026-12-10' }),
    ],
  };
  const sp = cardSplit(state, '2026-11');
  assert.equal(sp.bought, 32000);
  assert.equal(sp.paid, 11100);
  assert.equal(sp.pending, 20900);
  assert.equal(totals(monthEntries(state, '2026-11')).expense, 32000, 'o total gasto não muda');
  card.paidInvoices['2026-12'] = { at: '2026-12-10' };
  assert.equal(cardSplit(state, '2026-11').pending, 0, 'fatura paga: nada falta');
});

test('parseMoney: ponto de milhar sem vírgula', async () => {
  const { parseMoney } = await import(pathToFileURL(path.join(__dirname, '../public/assets/js/fmt.js')).href);
  assert.equal(parseMoney('1.234'), 123400);
  assert.equal(parseMoney('1.234.567'), 123456700);
  assert.equal(parseMoney('1234.56'), 123456);
  assert.equal(parseMoney('12'), 1200);
  assert.equal(parseMoney('1.234,5'), 123450);
});

test('podiumHeights', async () => {
  const { podiumHeights } = await load();
  assert.deepEqual(podiumHeights([0, 0]), [30, 30]);
  assert.deepEqual(podiumHeights([10, 5]), [100, 50]);
  assert.deepEqual(podiumHeights([10, 1]), [100, 30]);
  assert.deepEqual(podiumHeights([4, 4]), [100, 100]);
  assert.deepEqual(podiumHeights([-3, 6]), [30, 100]);
});
