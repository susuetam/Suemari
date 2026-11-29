'use strict';
// Testes de ponta a ponta da API: node --test tests/
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'suemari-test-'));
process.env.SUEMARI_DATA_DIR = dir;
process.env.SUEMARI_SETUP_CODE = '424242';
const store = require('../server/db');
const { createServer } = require('../server');

let server, base, cookie = '';
const SUE = 'sue@exemplo.com';
const MARI = 'mari@exemplo.com';

async function call(p, { method = 'GET', body, headers = {}, auth = true } = {}) {
  const res = await fetch(base + p, {
    method,
    redirect: 'manual',
    headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...(auth && cookie ? { Cookie: cookie } : {}), ...headers },
    body: body ? JSON.stringify(body) : undefined,
  });
  const setC = res.headers.get('set-cookie');
  if (setC) cookie = setC.split(';')[0];
  let data = null;
  try { data = await res.json(); } catch { /* html */ }
  return { status: res.status, data, res };
}

before(async () => {
  await store.load();
  server = createServer();
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => { server.close(); fs.rmSync(dir, { recursive: true, force: true }); });

test('só os dois e-mails do casal podem entrar', async () => {
  const r = await call('/api/auth/setup', { method: 'POST', body: { email: 'outra@gmail.com', code: '424242', password: 'abcdef' } });
  assert.equal(r.status, 403);
  const c = await call('/api/auth/check', { method: 'POST', body: { email: 'Outra@Gmail.com' } });
  assert.equal(c.data.allowed, false);
});

test('primeiro acesso exige o código e cria a senha', async () => {
  let r = await call('/api/auth/setup', { method: 'POST', body: { email: SUE, code: '000000', password: 'segredo1' } });
  assert.equal(r.status, 401);
  r = await call('/api/auth/setup', { method: 'POST', body: { email: SUE, code: '424242', password: 'segredo1' } });
  assert.equal(r.status, 200);
  assert.ok(cookie.startsWith('suemari_sid='));
  const raw = JSON.parse(fs.readFileSync(path.join(dir, 'db.json'), 'utf8'));
  assert.ok(raw.users[SUE].pass.hash && !JSON.stringify(raw).includes('segredo1'), 'senha não fica em texto puro');
});

test('páginas e API internas exigem login', async () => {
  const saved = cookie; cookie = '';
  assert.equal((await call('/api/bootstrap')).status, 401);
  const page = await call('/app/painel');
  assert.equal(page.status, 302);
  assert.match(page.res.headers.get('location'), /^\/login/);
  cookie = saved;
  assert.equal((await call('/api/bootstrap')).status, 200);
});

test('cadastra gasto completo com parcelamento no cartão', async () => {
  const r = await call('/api/transactions', { method: 'POST', body: {
    kind: 'expense', name: 'Geladeira', category: 'casa', amount: '3.899,00', precision: 'exato', type: 'variavel',
    paymentMethod: 'credito', card: 'itau', installments: 10, cardDueDate: '2026-12-10', date: '2026-11-20', dueDate: null,
    owner: 'casal', merchant: 'Magalu', description: 'pifou', hacker: 'ignorado',
  } });
  assert.equal(r.status, 200);
  assert.equal(r.data.transaction.amountCents, 389900);
  assert.equal(r.data.transaction.installments, 10);
  assert.equal(r.data.transaction.createdBy, SUE);
  assert.equal(r.data.transaction.hacker, undefined);
});

test('cartão: exige Itaú ou PicPay e aceita assinatura mensal', async () => {
  const base = { kind: 'expense', name: 'Netflix', category: 'assinaturas', amount: 55.9, date: '2026-11-12', owner: 'casal', paymentMethod: 'credito', cardDueDate: '2026-12-10' };
  assert.equal((await call('/api/transactions', { method: 'POST', body: base })).status, 400, 'sem cartão');
  assert.equal((await call('/api/transactions', { method: 'POST', body: { ...base, card: 'nubank' } })).status, 400, 'cartão desconhecido');
  assert.equal((await call('/api/transactions', { method: 'POST', body: { ...base, card: 'itau', recurrence: 'mensal', category: 'mercado' } })).status, 400, 'mensal fora de assinaturas');
  const r = await call('/api/transactions', { method: 'POST', body: { ...base, card: 'picpay', recurrence: 'mensal', installments: 7 } });
  assert.equal(r.status, 200);
  const t = r.data.transaction;
  assert.equal(t.recurrence, 'mensal');
  assert.equal(t.installments, 1, 'mensal não tem parcelas');
  assert.equal(t.type, 'fixo');
  assert.equal(t.card, 'picpay');
  // encerrar e reativar
  let u = await call(`/api/transactions/${t.id}`, { method: 'PUT', body: { endMonth: '2027-02' } });
  assert.equal(u.data.transaction.endMonth, '2027-02');
  assert.equal(u.data.transaction.amountCents, 5590);
  assert.equal((await call(`/api/transactions/${t.id}`, { method: 'PUT', body: { endMonth: '2026-10' } })).status, 400, 'não termina antes de começar');
  u = await call(`/api/transactions/${t.id}`, { method: 'PUT', body: { endMonth: null } });
  assert.equal(u.data.transaction.endMonth, null);
  // trocar para Pix limpa os dados do cartão
  u = await call(`/api/transactions/${t.id}`, { method: 'PUT', body: { paymentMethod: 'pix' } });
  assert.equal(u.data.transaction.card, null);
  assert.equal(u.data.transaction.recurrence, null);
});

test('Pix/débito automático: exige o dia e vira cobrança mensal', async () => {
  const base = { kind: 'expense', name: 'Academia', category: 'assinaturas', amount: 119.9, date: '2026-11-20', owner: 'casal', paymentMethod: 'pix_auto' };
  assert.equal((await call('/api/transactions', { method: 'POST', body: base })).status, 400, 'sem dia');
  assert.equal((await call('/api/transactions', { method: 'POST', body: { ...base, autoDay: 32 } })).status, 400, 'dia 32');
  const r = await call('/api/transactions', { method: 'POST', body: { ...base, autoDay: 5, dueDate: '2026-12-01', status: 'pendente', card: 'itau' } });
  assert.equal(r.status, 200);
  const t = r.data.transaction;
  assert.equal(t.autoDay, 5);
  assert.equal(t.recurrence, 'mensal');
  assert.equal(t.status, 'pago', 'automático não fica pendente');
  assert.equal(t.dueDate, null);
  assert.equal(t.card, null);
  const d = await call('/api/transactions', { method: 'POST', body: { ...base, category: 'contas', paymentMethod: 'debito_auto', autoDay: 31 } });
  assert.equal(d.status, 200, 'débito automático vale para qualquer categoria');
  const u = await call(`/api/transactions/${t.id}`, { method: 'PUT', body: { endMonth: '2027-01' } });
  assert.equal(u.data.transaction.endMonth, '2027-01');
  assert.equal(u.data.transaction.autoDay, 5);
});

test('"Paguei" mês a mês nas contas mensais', async () => {
  const r = await call('/api/transactions', { method: 'POST', body: { kind: 'expense', name: 'Internet', category: 'contas', amount: 99.9, date: '2026-11-01', owner: 'casal', paymentMethod: 'debito_auto', autoDay: 28 } });
  const id = r.data.transaction.id;
  assert.equal((await call(`/api/transactions/${id}/pay`, { method: 'POST', body: { paid: true } })).status, 400, 'mensal exige o mês');
  assert.equal((await call(`/api/transactions/${id}/pay`, { method: 'POST', body: { paid: true, month: '2026-10' } })).status, 400, 'antes de começar');
  let p = await call(`/api/transactions/${id}/pay`, { method: 'POST', body: { paid: true, month: '2099-01' } });
  assert.equal(p.status, 200);
  assert.equal(p.data.transaction.paidMonths['2099-01'].onTime, true, 'adiantada conta como em dia');
  assert.equal(p.data.transaction.paidMonths['2099-01'].paidBy, SUE);
  p = await call(`/api/transactions/${id}/pay`, { method: 'POST', body: { paid: false, month: '2099-01' } });
  assert.equal(p.data.transaction.paidMonths['2099-01'], undefined);
  // conta fixa avulsa sem vencimento também pode ser marcada
  const f = await call('/api/transactions', { method: 'POST', body: { kind: 'expense', name: 'Faxina', category: 'casa', amount: 150, date: '2026-11-03', owner: 'casal', paymentMethod: 'pix', type: 'fixo', status: 'pendente' } });
  p = await call(`/api/transactions/${f.data.transaction.id}/pay`, { method: 'POST', body: { paid: true } });
  assert.equal(p.data.transaction.status, 'pago');
});

test('gasto fixo: "vence todo dia X"', async () => {
  const base = { kind: 'expense', name: 'Aluguel', category: 'casa', amount: 2200, date: '2026-11-25', owner: 'casal', paymentMethod: 'boleto', type: 'fixo', status: 'pendente' };
  let r = await call('/api/transactions', { method: 'POST', body: { ...base, dueDay: 10 } });
  assert.equal(r.data.transaction.dueDay, 10);
  assert.equal(r.data.transaction.dueDate, '2026-12-10', 'dia 10 já passou em novembro: próximo é dezembro');
  r = await call('/api/transactions', { method: 'POST', body: { ...base, dueDay: 30, date: '2027-02-01' } });
  assert.equal(r.data.transaction.dueDate, '2027-02-28', 'fevereiro: cai no último dia');
  assert.equal((await call('/api/transactions', { method: 'POST', body: { ...base, dueDay: 0 } })).status, 400);
  r = await call('/api/transactions', { method: 'POST', body: { ...base, type: 'variavel', dueDay: 10 } });
  assert.equal(r.data.transaction.dueDay, null, 'variável não usa "todo dia"');
  r = await call('/api/transactions', { method: 'POST', body: { ...base, paymentMethod: 'debito_auto', autoDay: 5, dueDay: 10 } });
  assert.equal(r.data.transaction.dueDay, null, 'automático usa o dia do desconto');
});

test('cartões: dono e adiantamento de fatura', async () => {
  let r = await call('/api/cards/itau', { method: 'PUT', body: { limit: 5000, closingDay: 3, dueDay: 10, owner: 'casal' } });
  assert.equal(r.status, 200);
  assert.equal(r.data.card.owner, 'casal');
  assert.equal((await call('/api/cards/itau', { method: 'PUT', body: { closingDay: 3, dueDay: 10, owner: 'alguem@x.com' } })).status, 400);
  r = await call('/api/cards/itau/advances', { method: 'POST', body: { month: '2026-12', amount: 150.5, note: '13º' } });
  assert.equal(r.status, 200);
  assert.equal(r.data.advance.amountCents, 15050);
  assert.equal(r.data.cards.itau.advances.length, 1);
  assert.equal((await call('/api/cards/itau/advances', { method: 'POST', body: { month: '2026-12', amount: 0 } })).status, 400);
  assert.equal((await call('/api/cards/itau/advances', { method: 'POST', body: { month: 'xx', amount: 10 } })).status, 400);
  r = await call(`/api/cards/itau/advances/${r.data.advance.id}`, { method: 'DELETE' });
  assert.equal(r.data.cards.itau.advances.length, 0);
  assert.equal((await call('/api/cards/itau/advances/adv_nada', { method: 'DELETE' })).status, 404);
});

test('conta mensal: valor diferente só num mês', async () => {
  let r = await call('/api/transactions', { method: 'POST', body: { kind: 'expense', name: 'Luz', category: 'contas', amount: 100, date: '2026-11-05', owner: 'casal', paymentMethod: 'debito_auto', autoDay: 5 } });
  const id = r.data.transaction.id;
  r = await call(`/api/transactions/${id}/month`, { method: 'POST', body: { month: '2027-01', amount: 180.4 } });
  assert.equal(r.status, 200);
  assert.equal(r.data.transaction.monthAmounts['2027-01'], 18040);
  assert.equal(r.data.transaction.amountCents, 10000, 'os outros meses não mudam');
  r = await call(`/api/transactions/${id}/month`, { method: 'POST', body: { month: '2027-01', amount: null } });
  assert.equal(r.data.transaction.monthAmounts['2027-01'], undefined);
  assert.equal((await call(`/api/transactions/${id}/month`, { method: 'POST', body: { month: '2026-01', amount: 5 } })).status, 400, 'antes de começar');
  assert.equal((await call('/api/cards/bb', { method: 'PUT', body: { closingDay: 5, dueDay: 12, owner: 'casal' } })).status, 200, 'Banco do Brasil existe');
});

test('receita fixa "todo dia X" se repete todo mês', async () => {
  const body = { kind: 'income', name: 'Salário', category: 'salario', amount: 3000, date: '2026-11-20', owner: 'casal', type: 'fixo', payDay: 5 };
  let r = await call('/api/transactions', { method: 'POST', body });
  assert.equal(r.status, 200);
  assert.equal(r.data.transaction.payDay, 5);
  assert.equal(r.data.transaction.recurrence, 'mensal');
  r = await call(`/api/transactions/${r.data.transaction.id}/month`, { method: 'POST', body: { month: '2026-12', amount: 3500 } });
  assert.equal(r.status, 200, 'dia 5 já passou em novembro: começa em dezembro');
  r = await call('/api/transactions', { method: 'POST', body: { ...body, type: 'variavel' } });
  assert.equal(r.data.transaction.payDay, null, 'variável não repete');
  assert.equal((await call('/api/transactions', { method: 'POST', body: { ...body, payDay: 40 } })).status, 400);
  r = await call('/api/transactions', { method: 'POST', body: { ...body, category: 'pensao' } });
  assert.equal(r.data.transaction.category, 'pensao');
});

test('diversão: cofrinho, mural, aposta e surpresa', async () => {
  let r = await call('/api/fun/jars', { method: 'POST', body: { name: 'Viagem', emoji: '✈️', target: 100 } });
  assert.equal(r.status, 200);
  const jar = r.data.jar;
  r = await call(`/api/fun/jars/${jar.id}/deposits`, { method: 'POST', body: { amount: 100 } });
  assert.equal(r.data.justDone, true, 'encheu o cofrinho');
  assert.equal((await call(`/api/fun/jars/${jar.id}/deposits`, { method: 'POST', body: { amount: 500, kind: 'saque' } })).status, 400, 'não tira mais do que tem');
  r = await call('/api/fun/notes', { method: 'POST', body: { text: 'oi amor', color: 'pink' } });
  assert.equal(r.data.fun.notes[0].text, 'oi amor');
  r = await call('/api/fun/bets/2026-11', { method: 'PUT', body: { prize: 'açaí', criteria: 'menos-gasto' } });
  assert.equal(r.data.fun.bets['2026-11'].prize, 'açaí');
  assert.equal((await call('/api/fun/bets/2026-11', { method: 'PUT', body: { prize: 'x', criteria: 'sorte' } })).status, 400);
  r = await call('/api/fun/pet', { method: 'PUT', body: { name: 'Quack', accessory: 'coroa' } });
  assert.equal(r.data.fun.pet.name, 'Quack');
  // surpresa: quem lançou vê normal
  r = await call('/api/transactions', { method: 'POST', body: { kind: 'expense', name: 'Anel', category: 'presentes', amount: 900, date: '2026-11-20', owner: 'casal', paymentMethod: 'pix', surpriseUntil: '2099-12-25' } });
  assert.equal(r.data.transaction.surpriseUntil, '2099-12-25');
  assert.ok(r.data.transaction.payer, 'gasto do casal guarda quem pagou');
  const boot = await call('/api/bootstrap');
  assert.equal(boot.data.transactions.find((t) => t.id === r.data.transaction.id).name, 'Anel');
  const secretId = r.data.transaction.id;
  r = await call(`/api/transactions/${secretId}/react`, { method: 'POST', body: { emoji: '❤️' } });
  assert.equal(Object.values(r.data.transaction.reactions)[0], '❤️');
  // a outra pessoa só vê o segredo com a senha de quem lançou (e nada fica salvo)
  const sueCookie = cookie;
  cookie = '';
  await call('/api/auth/setup', { method: 'POST', body: { email: MARI, code: '424242', password: 'senhaMari' } });
  assert.equal((await call('/api/bootstrap')).data.transactions.find((t) => t.id === secretId).masked, true);
  assert.equal((await call(`/api/transactions/${secretId}/peek`, { method: 'POST', body: { password: 'senhaMari' } })).status, 403, 'a própria senha não abre');
  r = await call(`/api/transactions/${secretId}/peek`, { method: 'POST', body: { password: 'segredo1' } });
  assert.equal(r.data.transaction.name, 'Anel');
  assert.equal((await call('/api/bootstrap')).data.transactions.find((t) => t.id === secretId).masked, true, 'continua secreto depois');
  assert.equal((await call(`/api/transactions/${secretId}/confirm`, { method: 'POST' })).status, 403, 'confirmar não vaza a surpresa');
  assert.equal((await call('/api/fun/challenges/checkin', { method: 'POST', body: { week: '2026-11-23', key: 'cozinhar', date: '2099-01-01' } })).status, 400, 'check-in no futuro é recusado');
  cookie = sueCookie;
});

test('rejeita dados inválidos', async () => {
  const bad = [
    { kind: 'expense', name: '', amount: 10, date: '2026-11-01', owner: 'casal', paymentMethod: 'pix' },
    { kind: 'expense', name: 'x', amount: -5, date: '2026-11-01', owner: 'casal', paymentMethod: 'pix' },
    { kind: 'expense', name: 'x', amount: 5, date: '2026-02-30', owner: 'casal', paymentMethod: 'pix' },
    { kind: 'expense', name: 'x', amount: 5, date: '2026-11-01', owner: 'vizinho@x.com', paymentMethod: 'pix' },
    { kind: 'expense', name: 'x', amount: 5, date: '2026-11-01', owner: 'casal', paymentMethod: 'credito' },
    { kind: 'expense', name: 'x', amount: 5, date: '2026-11-01', owner: 'casal', paymentMethod: 'bitcoin' },
  ];
  for (const body of bad) assert.equal((await call('/api/transactions', { method: 'POST', body })).status, 400, JSON.stringify(body));
});

test('editar, pagar e excluir', async () => {
  const { data } = await call('/api/transactions', { method: 'POST', body: { kind: 'expense', name: 'Luz', category: 'contas', amount: 150, precision: 'estimado', type: 'fixo', paymentMethod: 'boleto', date: '2026-11-01', dueDate: '2099-12-10', status: 'pendente', owner: 'casal' } });
  const id = data.transaction.id;
  let r = await call(`/api/transactions/${id}`, { method: 'PUT', body: { amount: 163.4, precision: 'exato' } });
  assert.equal(r.data.transaction.amountCents, 16340);
  assert.equal(r.data.transaction.name, 'Luz');
  r = await call(`/api/transactions/${id}/pay`, { method: 'POST', body: { paid: true } });
  assert.equal(r.data.transaction.status, 'pago');
  assert.equal(r.data.transaction.paidOnTime, true);
  r = await call(`/api/transactions/${id}`, { method: 'DELETE' });
  assert.equal(r.status, 200);
  assert.equal((await call(`/api/transactions/${id}`, { method: 'DELETE' })).status, 404);
});

test('metas: teto, economia e duelo', async () => {
  assert.equal((await call('/api/goals', { method: 'POST', body: { kind: 'duelo', month: '2026-11', title: 'iFood' } })).status, 400);
  for (const body of [
    { kind: 'duelo', month: '2026-11', title: 'Duelo do iFood', keyword: 'ifood' },
    { kind: 'teto', month: '2026-11', title: 'Mercado', category: 'mercado', limit: 1200, owner: 'casal' },
    { kind: 'economia', month: '2026-11', title: 'Guardar', target: '1.000,00' },
  ]) assert.equal((await call('/api/goals', { method: 'POST', body })).status, 200);
  const r = await call('/api/goals/copy', { method: 'POST', body: { from: '2026-11', to: '2026-12' } });
  assert.equal(r.data.goals.length, 3);
  const again = await call('/api/goals/copy', { method: 'POST', body: { from: '2026-11', to: '2026-12' } });
  assert.equal(again.data.goals.length, 0, 'não duplica');
});

test('bloqueia escrita vinda de outro site (CSRF)', async () => {
  const r = await call('/api/transactions', { method: 'POST', headers: { Origin: 'https://site-malicioso.com' }, body: { kind: 'expense' } });
  assert.equal(r.status, 403);
});

test('não serve arquivos fora de /public', async () => {
  const r = await fetch(base + '/..%2fserver.js');
  assert.notEqual(r.status, 200);
  const r2 = await fetch(base + '/assets/../../data/db.json');
  assert.notEqual(r2.status, 200);
});

test('logout encerra a sessão', async () => {
  await call('/api/auth/logout', { method: 'POST' });
  assert.equal((await call('/api/bootstrap')).status, 401);
  const m = await call('/api/auth/check', { method: 'POST', body: { email: MARI } });
  assert.equal(m.data.hasPassword, true, 'Mari criou a senha no teste da surpresa');
});

test('conta do casal ainda não paga não tem "quem pagou"', async () => {
  cookie = '';
  await call('/api/auth/login', { method: 'POST', body: { email: SUE, password: 'segredo1' } });
  let r = await call('/api/transactions', { method: 'POST', body: { kind: 'expense', name: 'Luz', category: 'contas', amount: 120, date: '2026-11-26', dueDate: '2026-12-30', status: 'pendente', owner: 'casal', paymentMethod: 'boleto', payer: SUE } });
  assert.equal(r.status, 200);
  assert.equal(r.data.transaction.payer, null, 'pendente: ninguém pagou ainda');
  const id = r.data.transaction.id;
  r = await call(`/api/transactions/${id}/pay`, { method: 'POST', body: { paid: true } });
  assert.equal(r.data.transaction.payer, SUE, 'quem tocou em Paguei vira quem pagou');
  r = await call(`/api/transactions/${id}/pay`, { method: 'POST', body: { paid: false } });
  assert.equal(r.data.transaction.payer, null, 'desmarcar limpa quem pagou');
});

test('força bruta: limite gravado no banco e por conta', async () => {
  cookie = '';
  let last;
  for (let i = 0; i < 9; i++) last = await call('/api/auth/login', { method: 'POST', body: { email: MARI, password: `errada-${i}` } });
  assert.equal(last.status, 429, 'bloqueia depois de várias senhas erradas');
  assert.equal((await call('/api/auth/login', { method: 'POST', body: { email: MARI, password: 'senhaMari' } })).status, 429, 'nem a senha certa passa durante o bloqueio');
  const fails = store.get().security?.fails || {};
  assert.ok(Object.keys(fails).length >= 2, 'contadores ficam no banco (sobrevivem a outra instância)');
  assert.ok(!JSON.stringify(fails).includes(MARI), 'chaves guardadas como hash');
});

test('aviso no celular da outra pessoa quando alguém lança', async () => {
  const crypto = require('node:crypto');
  const push = require('../server/push');
  // aparelho fake da Mari
  const ua = crypto.createECDH('prime256v1'); ua.generateKeys();
  const authSecret = crypto.randomBytes(16);
  const db = store.get();
  db.push ||= {}; db.push.subs = [{ endpoint: 'https://push.example.com/mari', keys: { p256dh: push.b64u(ua.getPublicKey()), auth: push.b64u(authSecret) }, email: MARI }];
  const sent = [];
  const realFetch = global.fetch;
  global.fetch = async (url, opts) => {
    if (String(url).startsWith('https://push.example.com/')) { sent.push({ url, opts }); return new Response('', { status: 201 }); }
    return realFetch(url, opts);
  };
  try {
    db.security = {}; // limpa bloqueios de tentativas de testes anteriores
    cookie = '';
    await call('/api/auth/login', { method: 'POST', body: { email: SUE, password: 'segredo1' } });
    await call('/api/transactions', { method: 'POST', body: { kind: 'expense', name: 'Mercado', category: 'mercado', amount: 234.56, date: '2026-11-27', owner: 'casal', paymentMethod: 'pix' } });
    assert.equal(sent.length, 1, 'Mari recebe um aviso');
    assert.equal(sent[0].opts.headers['Content-Encoding'], 'aes128gcm');
    // surpresa: avisa sem contar o que é
    await call('/api/transactions', { method: 'POST', body: { kind: 'expense', name: 'Anel secreto', category: 'presentes', amount: 900, date: '2026-11-27', owner: 'casal', paymentMethod: 'pix', surpriseUntil: '2099-01-01' } });
    assert.equal(sent.length, 2);
    // Mari desliga o aviso: nada é enviado
    db.fun.notify = { [MARI]: { partnerTx: false } };
    await call('/api/transactions', { method: 'POST', body: { kind: 'expense', name: 'Uber', category: 'transporte', amount: 20, date: '2026-11-27', owner: SUE, paymentMethod: 'pix' } });
    assert.equal(sent.length, 2, 'respeita a preferência');
  } finally { global.fetch = realFetch; db.fun.notify = {}; db.push.subs = []; }
});

test('avisos de mural, curtida, reação e pagamento respeitam cada preferência', async () => {
  const crypto = require('node:crypto');
  const push = require('../server/push');
  const ua = crypto.createECDH('prime256v1'); ua.generateKeys();
  const keys = { p256dh: push.b64u(ua.getPublicKey()), auth: push.b64u(crypto.randomBytes(16)) };
  const db = store.get();
  db.push ||= {};
  db.push.subs = [{ endpoint: 'https://push.example.com/mari', keys, email: MARI }, { endpoint: 'https://push.example.com/sue', keys, email: SUE }];
  const sent = [];
  const realFetch = global.fetch;
  global.fetch = async (url, opts) => {
    if (String(url).startsWith('https://push.example.com/')) { sent.push(String(url).split('/').pop()); return new Response('', { status: 201 }); }
    return realFetch(url, opts);
  };
  const login = async (email, password) => { db.security = {}; cookie = ''; await call('/api/auth/login', { method: 'POST', body: { email, password } }); };
  try {
    db.fun.notify = {};
    await login(SUE, 'segredo1');
    const note = (await call('/api/fun/notes', { method: 'POST', body: { text: 'te amo, não esquece o pão', color: 'pink' } })).data.note;
    assert.deepEqual(sent, ['mari'], 'Mari sabe do recado novo');
    const tx = (await call('/api/transactions', { method: 'POST', body: { kind: 'expense', name: 'Luz', category: 'casa', amount: 150, date: '2026-11-27', owner: 'casal', paymentMethod: 'pix', status: 'pendente' } })).data.transaction;
    sent.length = 0;
    await login(MARI, 'senhaMari');
    await call(`/api/fun/notes/${note.id}/like`, { method: 'POST' });
    assert.deepEqual(sent, ['sue'], 'Sue sabe da curtida');
    await call(`/api/fun/notes/${note.id}/like`, { method: 'POST' }); // descurtir não avisa
    assert.equal(sent.length, 1);
    await call(`/api/transactions/${tx.id}/react`, { method: 'POST', body: { emoji: '😍' } });
    assert.deepEqual(sent, ['sue', 'sue'], 'Sue sabe da reação');
    db.fun.notify = { [SUE]: { pagamentos: false } };
    await call(`/api/transactions/${tx.id}/pay`, { method: 'POST', body: {} });
    assert.equal(sent.length, 2, 'Sue desligou o aviso de pagamentos');
  } finally { global.fetch = realFetch; db.fun.notify = {}; db.push.subs = []; }
});
