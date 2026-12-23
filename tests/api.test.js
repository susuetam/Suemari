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

// instalação antiga: os dois e-mails fixos, ainda sem senha (vira o primeiro espaço Casal)
fs.writeFileSync(path.join(dir, 'db.json'), JSON.stringify({ version: 1, createdAt: new Date().toISOString(), users: {}, transactions: [], goals: [] }));
const space = (fn) => store.mutate('main', fn);
const directory = (fn) => store.mutate('dir', fn);

before(async () => {
  await store.load();
  server = createServer();
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => { server.close(); fs.rmSync(dir, { recursive: true, force: true }); });

test('e-mail novo só cria conta com o código de acesso', async () => {
  const c = await call('/api/auth/check', { method: 'POST', body: { email: 'Outra@Gmail.com' } });
  assert.equal(c.data.exists, false);
  let r = await call('/api/auth/signup', { method: 'POST', body: { email: 'outra@gmail.com', code: '000000', name: 'Outra', password: 'abcdefgh' } });
  assert.equal(r.status, 401, 'código errado não cria nada');
  assert.equal((await call('/api/auth/check', { method: 'POST', body: { email: 'outra@gmail.com' } })).data.exists, false);
  assert.equal((await call('/api/auth/login', { method: 'POST', body: { email: 'outra@gmail.com', password: 'abcdefgh' } })).status, 401);
  cookie = '';
});

test('primeiro acesso exige o código e cria a senha', async () => {
  let r = await call('/api/auth/signup', { method: 'POST', body: { email: SUE, code: '000000', name: 'Sue', password: 'segredo1' } });
  assert.equal(r.status, 401);
  r = await call('/api/auth/signup', { method: 'POST', body: { email: SUE, code: '424242', name: 'Sue', password: 'segredo1' } });
  assert.equal(r.status, 200);
  assert.ok(cookie.startsWith('suemari_sid='));
  const raw = JSON.parse(fs.readFileSync(path.join(dir, 'directory.json'), 'utf8'));
  assert.ok(raw.accounts[SUE].pass.hash && !JSON.stringify(raw).includes('segredo1'), 'senha não fica em texto puro');
  assert.ok(!JSON.stringify(raw.sessions).includes(cookie.split('=')[1]), 'sessão guardada só como hash');
  assert.equal(raw.accounts[SUE].spaceId, 'main', 'continua no espaço original');
  assert.equal((await call('/api/auth/signup', { method: 'POST', body: { email: SUE, code: '424242', name: 'X', password: 'outrasenha' } })).status, 409, 'não recria conta existente');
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

test('itens da nota ficam um embaixo do outro na descrição', async () => {
  const r = await call('/api/transactions', { method: 'POST', body: {
    kind: 'expense', name: 'Compras', category: 'casa', amount: 30, date: '2026-11-20', owner: 'casal', paymentMethod: 'pix',
    description: 'Caneca\r\n  2x Chocolate \t\n\nPilha AAA',
  } });
  assert.equal(r.status, 200);
  assert.equal(r.data.transaction.description, 'Caneca\n2x Chocolate\nPilha AAA');
});

test('nota lida: salvar ensina, a próxima leitura já vem certa e renomear leva junto', async (t) => {
  const learn = { merchant: 'Sendas Distribuidora', legal: 'Sendas Distribuidora SA', cnpj: '06057223000100', items: [{ raw: 'HAMBURGUER MAT 150G', line: 'Hambúrguer Mate 150g' }] };
  const gasto = { kind: 'expense', name: 'Compras', category: 'mercado', amount: 30, date: '2026-11-20', owner: 'casal', paymentMethod: 'pix', merchant: 'Assaí', description: 'Hambúrguer Maturatta 150g' };
  assert.equal((await call('/api/transactions', { method: 'POST', body: { ...gasto, learn } })).status, 200);
  assert.equal((await call('/api/transactions', { method: 'POST', body: { ...gasto, learn: 'forjado' } })).status, 200);
  let saved;
  await space((db) => { saved = db.aliases; });
  assert.equal(saved.stores['c:06057223000100'].to, 'Assaí');
  const boot = (await call('/api/bootstrap')).data;
  assert.ok(!('aliases' in boot) && !JSON.stringify(boot).includes('c:06057223000100'), 'apelidos não vão para o navegador');

  const real = global.fetch;
  process.env.AI_GATEWAY_API_KEY = 'teste';
  t.after(() => { global.fetch = real; delete process.env.AI_GATEWAY_API_KEY; });
  const ai = { merchant: 'Sendas Distribuidora', cnpj: '06057223000100', amount: 30, items: [{ raw: 'HAMBURGUER MAT 150G', name: 'Hambúrguer Mate 150g', doubt: true }] };
  global.fetch = (url, opts) => (String(url).startsWith('https://ai-gateway.')
    ? Promise.resolve(new Response(JSON.stringify({ choices: [{ message: { content: JSON.stringify(ai) } }] })))
    : real(url, opts));
  const scan = () => call('/api/ai/receipt', { method: 'POST', body: { image: 'data:image/png;base64,AAAA' } });
  let r = (await scan()).data.receipt;
  assert.equal(r.merchant, 'Assaí');
  assert.deepEqual(r.items, ['Hambúrguer Maturatta 150g']);

  assert.equal((await call('/api/merchants', { method: 'PUT', body: { from: 'Assaí', to: 'Assaí Taquara' } })).status, 200);
  r = (await scan()).data.receipt;
  assert.equal(r.merchant, 'Assaí Taquara');
  assert.deepEqual(r.items, ['Hambúrguer Maturatta 150g']);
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
  await call('/api/auth/signup', { method: 'POST', body: { email: MARI, code: '424242', name: 'Mari', password: 'senhaMari' } });
  assert.equal((await call('/api/bootstrap')).data.transactions.find((t) => t.id === secretId).masked, true);
  assert.equal((await call(`/api/transactions/${secretId}/peek`, { method: 'POST', body: { password: 'senhaMari' } })).status, 403, 'a própria senha não abre');
  r = await call(`/api/transactions/${secretId}/peek`, { method: 'POST', body: { password: 'segredo1' } });
  assert.equal(r.data.transaction.name, 'Anel');
  assert.equal((await call('/api/bootstrap')).data.transactions.find((t) => t.id === secretId).masked, true, 'continua secreto depois');
  assert.equal((await call(`/api/transactions/${secretId}/confirm`, { method: 'POST' })).status, 403, 'confirmar não vaza a surpresa');
  assert.equal((await call('/api/fun/challenges/checkin', { method: 'POST', body: { week: '2026-11-23', key: 'cozinhar', date: '2099-01-01' } })).status, 400, 'check-in no futuro é recusado');
  cookie = sueCookie;
});

test('objeto do sonho: objectSvg não vem do corpo e a rota valida o cofrinho', async () => {
  const evil = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><script>1</script></svg>';
  let r = await call('/api/fun/jars', { method: 'POST', body: { name: 'Casa', emoji: '🏠', target: 100, objectSvg: evil } });
  assert.equal(r.status, 200);
  assert.equal(r.data.jar.objectSvg, undefined, 'POST ignora objectSvg');
  const id = r.data.jar.id;
  r = await call(`/api/fun/jars/${id}`, { method: 'PUT', body: { name: 'Casa nova', objectSvg: evil } });
  assert.equal(r.data.jar.objectSvg, undefined, 'PUT ignora objectSvg');
  assert.equal((await call('/api/ai/dream-object', { method: 'POST', body: { jarId: 'jar_inexistente' } })).status, 404);
  assert.equal((await call('/api/ai/dream-object', { method: 'POST', body: { jarId: '../x' } })).status, 400);
  const saved = cookie; cookie = '';
  assert.equal((await call('/api/ai/dream-object', { method: 'POST', body: { jarId: id } })).status, 401);
  cookie = saved;
  // sem credencial de IA no ambiente de teste: erro tratado, nada gravado
  r = await call('/api/ai/dream-object', { method: 'POST', body: { jarId: id } });
  assert.equal(r.status, 503);
  assert.ok(r.data.error);
  // com desenho já salvo e sem regenerate, devolve o salvo sem chamar a IA
  await space((d) => { d.fun.jars.find((j) => j.id === id).objectSvg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="5" cy="5" r="2"/></svg>'; });
  r = await call('/api/ai/dream-object', { method: 'POST', body: { jarId: id } });
  assert.equal(r.status, 200);
  assert.match(r.data.jar.objectSvg, /<circle/);
  r = await call(`/api/fun/jars/${id}`, { method: 'DELETE' });
  assert.ok(!r.data.fun.jars.some((j) => j.id === id), 'apagar remove o cofrinho junto com o desenho');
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
  assert.equal(m.data.exists, true, 'Mari criou a senha no teste da surpresa');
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
  const fails = await directory((d) => d.security?.fails || {});
  assert.ok(Object.keys(fails).length >= 2, 'contadores ficam no banco (sobrevivem a outra instância)');
  assert.ok(!JSON.stringify(fails).includes(MARI), 'chaves guardadas como hash');
});

test('aviso no celular da outra pessoa quando alguém lança', async () => {
  const crypto = require('node:crypto');
  const push = require('../server/push');
  // aparelho fake da Mari
  const ua = crypto.createECDH('prime256v1'); ua.generateKeys();
  const authSecret = crypto.randomBytes(16);
  await space((db) => { db.push ||= {}; db.push.subs = [{ endpoint: 'https://push.example.com/mari', keys: { p256dh: push.b64u(ua.getPublicKey()), auth: push.b64u(authSecret) }, email: MARI }]; });
  const sent = [];
  const realFetch = global.fetch;
  global.fetch = async (url, opts) => {
    if (String(url).startsWith('https://push.example.com/')) { sent.push({ url, opts }); return new Response('', { status: 201 }); }
    return realFetch(url, opts);
  };
  try {
    await directory((d) => { d.security = {}; }); // limpa bloqueios de tentativas de testes anteriores
    cookie = '';
    await call('/api/auth/login', { method: 'POST', body: { email: SUE, password: 'segredo1' } });
    await call('/api/transactions', { method: 'POST', body: { kind: 'expense', name: 'Mercado', category: 'mercado', amount: 234.56, date: '2026-11-27', owner: 'casal', paymentMethod: 'pix' } });
    assert.equal(sent.length, 1, 'Mari recebe um aviso');
    assert.equal(sent[0].opts.headers['Content-Encoding'], 'aes128gcm');
    // surpresa: avisa sem contar o que é
    await call('/api/transactions', { method: 'POST', body: { kind: 'expense', name: 'Anel secreto', category: 'presentes', amount: 900, date: '2026-11-27', owner: 'casal', paymentMethod: 'pix', surpriseUntil: '2099-01-01' } });
    assert.equal(sent.length, 2);
    // Mari desliga o aviso: nada é enviado
    await space((db) => { db.fun.notify = { [MARI]: { partnerTx: false } }; });
    await call('/api/transactions', { method: 'POST', body: { kind: 'expense', name: 'Uber', category: 'transporte', amount: 20, date: '2026-11-27', owner: SUE, paymentMethod: 'pix' } });
    assert.equal(sent.length, 2, 'respeita a preferência');
  } finally { global.fetch = realFetch; await space((db) => { db.fun.notify = {}; db.push.subs = []; }); }
});

test('avisos de mural, curtida, reação e pagamento respeitam cada preferência', async () => {
  const crypto = require('node:crypto');
  const push = require('../server/push');
  const ua = crypto.createECDH('prime256v1'); ua.generateKeys();
  const keys = { p256dh: push.b64u(ua.getPublicKey()), auth: push.b64u(crypto.randomBytes(16)) };
  await space((db) => { db.push ||= {}; db.push.subs = [{ endpoint: 'https://push.example.com/mari', keys, email: MARI }, { endpoint: 'https://push.example.com/sue', keys, email: SUE }]; });
  const sent = [];
  const realFetch = global.fetch;
  global.fetch = async (url, opts) => {
    if (String(url).startsWith('https://push.example.com/')) { sent.push(String(url).split('/').pop()); return new Response('', { status: 201 }); }
    return realFetch(url, opts);
  };
  const login = async (email, password) => { await directory((d) => { d.security = {}; }); cookie = ''; await call('/api/auth/login', { method: 'POST', body: { email, password } }); };
  try {
    await space((db) => { db.fun.notify = {}; });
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
    await space((db) => { db.fun.notify = { [SUE]: { pagamentos: false } }; });
    await call(`/api/transactions/${tx.id}/pay`, { method: 'POST', body: {} });
    assert.equal(sent.length, 2, 'Sue desligou o aviso de pagamentos');
  } finally { global.fetch = realFetch; await space((db) => { db.fun.notify = {}; db.push.subs = []; }); }
});

// ---------------------------------------------------------------------------
// Solo e Casal
// ---------------------------------------------------------------------------
const signup = async (email, name, password = 'senha-forte-1') => {
  await directory((d) => { d.security = {}; });
  cookie = '';
  return call('/api/auth/signup', { method: 'POST', body: { email, code: '424242', name, password } });
};

test('conta Solo nova: espaço próprio, sem enxergar nada de ninguém', async () => {
  const r = await signup('ana@gmail.com', 'Ana');
  assert.equal(r.status, 200);
  assert.equal(r.data.next, '/app/boasvindas');
  const page = await call('/app/painel');
  assert.equal(page.status, 302, 'antes de escolher o modo vai para as boas-vindas');
  assert.match(page.res.headers.get('location'), /boasvindas/);
  let s = await call('/api/space/mode', { method: 'POST', body: { mode: 'solo' } });
  assert.equal(s.data.space.mode, 'solo');
  assert.equal((await call('/app/painel')).status, 200);
  const boot = (await call('/api/bootstrap')).data;
  assert.equal(boot.users.length, 1);
  assert.equal(boot.transactions.length, 0, 'não vê os lançamentos do casal');
  assert.deepEqual(boot.catalog.CARDS, [], 'começa sem cartões');
  // cadastra o próprio cartão
  const c = await call('/api/cards', { method: 'POST', body: { label: 'Nubank', bank: 'nubank', closingDay: 2, dueDay: 9 } });
  assert.equal(c.status, 200);
  // no Solo "do casal" vira da própria pessoa
  const t = await call('/api/transactions', { method: 'POST', body: { kind: 'expense', name: 'Feira', category: 'mercado', amount: 80, date: '2026-11-27', owner: 'casal', paymentMethod: 'credito', card: c.data.key, cardDueDate: '2026-12-09' } });
  assert.equal(t.status, 200);
  assert.equal(t.data.transaction.owner, 'ana@gmail.com');
  assert.equal((await call('/api/transactions', { method: 'POST', body: { kind: 'expense', name: 'X', category: 'mercado', amount: 1, date: '2026-11-27', owner: 'casal', paymentMethod: 'credito', card: 'itau', cardDueDate: '2026-12-09' } })).status, 400, 'cartão de outro espaço não existe aqui');
  // o casal original não vê a Ana
  cookie = '';
  await directory((d) => { d.security = {}; });
  await call('/api/auth/login', { method: 'POST', body: { email: SUE, password: 'segredo1' } });
  const sue = (await call('/api/bootstrap')).data;
  assert.ok(!sue.transactions.some((x) => x.name === 'Feira'));
  assert.equal(sue.users.length, 2);
  assert.equal(sue.space.couple, true);
});

test('convite do modo Casal: link só para o e-mail convidado', async () => {
  await signup('bia@gmail.com', 'Bia');
  const r = await call('/api/space/mode', { method: 'POST', body: { mode: 'casal', partnerEmail: 'caio@gmail.com' } });
  assert.equal(r.status, 200);
  const token = r.data.invite.link.split('#')[1];
  assert.ok(token.length > 20);
  const raw = JSON.parse(fs.readFileSync(path.join(dir, 'directory.json'), 'utf8'));
  assert.ok(!JSON.stringify(raw.invites).includes(token), 'token do convite guardado só como hash');
  await call('/api/transactions', { method: 'POST', body: { kind: 'expense', name: 'Aluguel', category: 'casa', amount: 1500, date: '2026-11-05', owner: 'bia@gmail.com', paymentMethod: 'pix' } });
  cookie = '';
  const info = await call('/api/auth/invite-info', { method: 'POST', body: { token } });
  assert.equal(info.data.email, 'caio@gmail.com');
  assert.equal(info.data.from, 'Bia');
  assert.equal((await call('/api/auth/invite-info', { method: 'POST', body: { token: 'x'.repeat(32) } })).status, 404);
  const j = await call('/api/auth/invite-signup', { method: 'POST', body: { token, name: 'Caio', password: 'senha-do-caio' } });
  assert.equal(j.status, 200);
  const boot = (await call('/api/bootstrap')).data;
  assert.equal(boot.users.length, 2);
  assert.ok(boot.transactions.some((t) => t.name === 'Aluguel'), 'entra no espaço da Bia');
  assert.equal(boot.space.couple, true);
  assert.equal((await call('/api/auth/invite-info', { method: 'POST', body: { token } })).status, 404, 'convite é de uso único');
});

test('conta Solo existente aceita convite e leva os lançamentos', async () => {
  await signup('davi@gmail.com', 'Davi');
  await call('/api/space/mode', { method: 'POST', body: { mode: 'solo' } });
  await call('/api/transactions', { method: 'POST', body: { kind: 'expense', name: 'Barbeiro', category: 'beleza', amount: 40, date: '2026-11-10', owner: 'davi@gmail.com', paymentMethod: 'pix' } });
  const sub = { endpoint: 'https://fcm.googleapis.com/fcm/send/davi', keys: { p256dh: 'p'.repeat(87), auth: 'a'.repeat(22) } };
  assert.equal((await call('/api/push/subscribe', { method: 'POST', body: { subscription: sub } })).status, 200);
  assert.equal((await call('/api/push/subscribe', { method: 'POST', body: { subscription: { ...sub, endpoint: 'https://push.example.com/x' } } })).status, 400, 'endpoint fora da lista');
  const daviSpace = await directory((_, d) => d.accounts['davi@gmail.com'].spaceId);
  await directory((_, d) => { d.invites.pendente = { email: 'zé@gmail.com', spaceId: daviSpace, exp: Date.now() + 1e6, by: 'davi@gmail.com' }; });
  await signup('eva@gmail.com', 'Eva');
  const inv = await call('/api/space/invite', { method: 'POST', body: { email: 'davi@gmail.com' } });
  const token = inv.data.invite.link.split('#')[1];
  // outra conta não consegue usar o convite
  const wrong = await call('/api/space/accept', { method: 'POST', body: { token } });
  assert.equal(wrong.status, 403, 'convite é para o Davi, não para a Eva');
  cookie = '';
  await call('/api/auth/login', { method: 'POST', body: { email: 'ana@gmail.com', password: 'senha-forte-1' } });
  assert.equal((await call('/api/space/accept', { method: 'POST', body: { token } })).status, 403, 'convite de outro e-mail');
  cookie = '';
  await call('/api/auth/login', { method: 'POST', body: { email: 'davi@gmail.com', password: 'senha-forte-1' } });
  assert.equal((await call('/api/space/accept', { method: 'POST', body: { token } })).status, 200);
  const boot = (await call('/api/bootstrap')).data;
  assert.equal(boot.users.length, 2);
  assert.ok(boot.transactions.some((t) => t.name === 'Barbeiro' && t.owner === 'davi@gmail.com'));
  assert.equal(boot.transactions.filter((t) => t.name === 'Barbeiro').length, 1, 'não duplica');
  const after = await directory((_, d) => ({ pend: !!d.invites.pendente, sp: d.accounts['davi@gmail.com'].spaceId }));
  assert.equal(after.pend, false, 'convites pendentes do espaço antigo somem');
  const subs = await store.withSpace(after.sp, () => store.get().push.subs.filter((x) => x.email === 'davi@gmail.com').length);
  const oldSubs = await store.withSpace(daviSpace, () => (store.get().push?.subs || []).filter((x) => x.email === 'davi@gmail.com').length);
  assert.equal(subs, 1, 'aparelho de notificação foi para o casal');
  assert.equal(oldSubs, 0);
});

test('desvincular: cada pessoa fica com uma cópia', async () => {
  cookie = '';
  await directory((d) => { d.security = {}; });
  await call('/api/auth/login', { method: 'POST', body: { email: 'eva@gmail.com', password: 'senha-forte-1' } });
  await call('/api/transactions', { method: 'POST', body: { kind: 'expense', name: 'Mercado juntos', category: 'mercado', amount: 300, date: '2026-11-12', owner: 'casal', paymentMethod: 'pix' } });
  await call('/api/transactions', { method: 'POST', body: { kind: 'expense', name: 'Curso da Eva', category: 'educacao', amount: 200, date: '2026-11-12', owner: 'eva@gmail.com', paymentMethod: 'pix' } });
  assert.equal((await call('/api/space/leave', { method: 'POST', body: {} })).status, 400, 'pede confirmação');
  assert.equal((await call('/api/space/leave', { method: 'POST', body: { confirm: 'DESVINCULAR' } })).status, 200);
  let boot = (await call('/api/bootstrap')).data;
  assert.equal(boot.users.length, 1);
  assert.ok(boot.transactions.some((t) => t.name === 'Mercado juntos' && t.owner === 'eva@gmail.com'));
  assert.ok(boot.transactions.some((t) => t.name === 'Curso da Eva'));
  assert.ok(!boot.transactions.some((t) => t.name === 'Barbeiro'), 'o que era só do Davi não vem');
  cookie = '';
  await call('/api/auth/login', { method: 'POST', body: { email: 'davi@gmail.com', password: 'senha-forte-1' } });
  boot = (await call('/api/bootstrap')).data;
  assert.equal(boot.users.length, 1);
  assert.ok(boot.transactions.some((t) => t.name === 'Mercado juntos' && t.owner === 'davi@gmail.com'));
  assert.ok(!boot.transactions.some((t) => t.name === 'Curso da Eva'));
});

test('administração: trocar o código e gerar link de nova senha', async () => {
  cookie = '';
  await directory((d) => { d.security = {}; });
  await call('/api/auth/login', { method: 'POST', body: { email: 'ana@gmail.com', password: 'senha-forte-1' } });
  assert.equal((await call('/api/admin')).status, 403, 'só quem administra');
  assert.equal((await call('/api/admin/code/reveal', { method: 'POST', body: { password: 'senha-forte-1' } })).status, 403, 'cofre só para admin');
  cookie = '';
  await call('/api/auth/login', { method: 'POST', body: { email: SUE, password: 'segredo1' } });
  const a = await call('/api/admin');
  assert.equal(a.status, 200);
  assert.ok(a.data.accounts.length >= 6);
  assert.equal((await call('/api/admin/code', { method: 'PUT', body: { code: 'Pato-2027' } })).status, 200);
  assert.equal((await call('/api/admin')).data.code.revealable, true, 'código novo fica no cofre');
  assert.equal((await call('/api/admin/code/reveal', { method: 'POST', body: { password: 'errada' } })).status, 401, 'cofre exige a senha certa');
  const cofre = await call('/api/admin/code/reveal', { method: 'POST', body: { password: 'segredo1' } });
  assert.equal(cofre.status, 200);
  assert.equal(cofre.data.code, 'Pato-2027');
  assert.equal(cofre.data.source, 'app');
  const reset = await call('/api/admin/reset', { method: 'POST', body: { email: 'ana@gmail.com' } });
  const rt = reset.data.link.split('#reset=')[1];
  cookie = '';
  assert.equal((await call('/api/auth/signup', { method: 'POST', body: { email: 'novo@gmail.com', code: '424242', name: 'N', password: 'abcdefgh' } })).status, 401, 'código antigo parou de valer');
  assert.equal((await call('/api/auth/signup', { method: 'POST', body: { email: 'novo@gmail.com', code: 'pato-2027', name: 'N', password: 'abcdefgh' } })).status, 200, 'código novo (sem diferenciar maiúsculas)');
  cookie = '';
  assert.equal((await call('/api/auth/reset', { method: 'POST', body: { token: rt, password: 'nova-senha-ana' } })).status, 200);
  assert.equal((await call('/api/auth/reset', { method: 'POST', body: { token: rt, password: 'outra-senha' } })).status, 404, 'link de uso único');
  cookie = '';
  assert.equal((await call('/api/auth/login', { method: 'POST', body: { email: 'ana@gmail.com', password: 'nova-senha-ana' } })).status, 200);
});

test('excluir conta: a própria (com senha) e, pela administração, a de outra pessoa', async () => {
  await directory((d) => { d.security = {}; });
  cookie = '';
  await call('/api/auth/signup', { method: 'POST', body: { email: 'fabi@gmail.com', code: 'Pato-2027', name: 'Fabi', password: 'senha-forte-1' } });
  await call('/api/space/mode', { method: 'POST', body: { mode: 'solo' } });
  await call('/api/transactions', { method: 'POST', body: { kind: 'expense', name: 'Segredo da Fabi', category: 'mercado', amount: 10, date: '2026-11-27', owner: 'fabi@gmail.com', paymentMethod: 'pix' } });
  assert.equal((await call('/api/space/delete-account', { method: 'POST', body: { password: 'senha-forte-1' } })).status, 400, 'pede EXCLUIR');
  assert.equal((await call('/api/space/delete-account', { method: 'POST', body: { password: 'errada', confirm: 'EXCLUIR' } })).status, 401, 'pede a senha certa');
  assert.equal((await call('/api/space/delete-account', { method: 'POST', body: { password: 'senha-forte-1', confirm: 'excluir' } })).status, 200);
  assert.equal((await call('/api/bootstrap')).status, 401, 'sai da conta');
  assert.equal((await call('/api/auth/check', { method: 'POST', body: { email: 'fabi@gmail.com' } })).data.exists, false);
  const raw = fs.readdirSync(path.join(dir, 'spaces')).map((f) => fs.readFileSync(path.join(dir, 'spaces', f), 'utf8')).join('');
  assert.ok(!raw.includes('Segredo da Fabi'), 'dados apagados');
  // casal: administrador exclui a Bia; o Caio fica com o espaço, agora Solo
  cookie = '';
  await directory((d) => { d.security = {}; });
  await call('/api/auth/login', { method: 'POST', body: { email: SUE, password: 'segredo1' } });
  assert.equal((await call(`/api/admin/accounts/${encodeURIComponent(SUE)}`, { method: 'DELETE' })).status, 400, 'não se exclui por aqui');
  assert.equal((await call(`/api/admin/accounts/${encodeURIComponent('bia@gmail.com')}`, { method: 'DELETE' })).status, 200);
  cookie = '';
  await call('/api/auth/login', { method: 'POST', body: { email: 'caio@gmail.com', password: 'senha-do-caio' } });
  const boot = (await call('/api/bootstrap')).data;
  assert.equal(boot.users.length, 1);
  assert.ok(!boot.transactions.some((t) => t.name === 'Aluguel'), 'o que era só da Bia saiu');
  cookie = '';
  assert.equal((await call('/api/auth/login', { method: 'POST', body: { email: 'bia@gmail.com', password: 'senha-forte-1' } })).status, 401);
});

test('ações em lote: pagar, desmarcar e excluir vários de uma vez', async () => {
  cookie = '';
  await directory((d) => { d.security = {}; });
  await call('/api/auth/login', { method: 'POST', body: { email: SUE, password: 'segredo1' } });
  const mk = (name, extra = {}) => call('/api/transactions', { method: 'POST', body: { kind: 'expense', name, category: 'contas', amount: 50, date: '2026-11-20', dueDate: '2026-12-20', status: 'pendente', owner: 'casal', paymentMethod: 'boleto', ...extra } }).then((r) => r.data.transaction);
  const a = await mk('Lote A'), b = await mk('Lote B');
  const auto = (await call('/api/transactions', { method: 'POST', body: { kind: 'expense', name: 'Lote auto', category: 'contas', amount: 30, date: '2026-11-01', owner: 'casal', paymentMethod: 'debito_auto', autoDay: 28 } })).data.transaction;
  let r = await call('/api/transactions/bulk-action', { method: 'POST', body: { action: 'pay', items: [{ id: a.id }, { id: b.id }, { id: auto.id, month: '2026-12' }, { id: 'tx_nao_existe' }] } });
  assert.equal(r.status, 200);
  assert.equal(r.data.done, 3);
  assert.equal(r.data.skipped, 1);
  const get = (id) => r.data.transactions.find((t) => t.id === id);
  assert.equal(get(a.id).status, 'pago');
  assert.ok(get(auto.id).paidMonths['2026-12']);
  r = await call('/api/transactions/bulk-action', { method: 'POST', body: { action: 'unpay', items: [{ id: a.id }] } });
  assert.equal(r.data.transactions.find((t) => t.id === a.id).status, 'pendente');
  r = await call('/api/transactions/bulk-action', { method: 'POST', body: { action: 'delete', items: [{ id: a.id }, { id: b.id }] } });
  assert.equal(r.data.done, 2);
  assert.equal(r.data.deleted.length, 2);
  assert.ok(!r.data.transactions.some((t) => t.id === a.id || t.id === b.id));
});

test('ícone de loja: só sites da lista e mede o tamanho real', async () => {
  const { measure, allowlist } = require('../server/logo');
  assert.deepEqual(allowlist().get('supermarketrj.com.br'), ['supermarketrj.com.br', 'redesupermarket.com.br']);
  assert.ok(allowlist().has('cityfarma.com.br'));
  const png = Buffer.alloc(32); png.writeUInt32BE(0x89504e47, 0); png.writeUInt32BE(180, 16); png.writeUInt32BE(180, 20);
  assert.equal(measure(png, 'image/png').px, 180);
  const ico = Buffer.alloc(40); ico.writeUInt16LE(1, 2); ico.writeUInt16LE(2, 4); ico[6] = 16; ico[22] = 32;
  assert.equal(measure(ico, '').px, 32);
  assert.equal(measure(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>'), '').type, 'image/svg+xml');
  const r = await call('/api/logo/exemplo-qualquer.com');
  assert.equal(r.status, 404);
});

test('páginas pré-carregam todos os módulos que usam (modulepreload em dia)', () => {
  const r = require('node:child_process').spawnSync(process.execPath, [require('node:path').join(__dirname, '..', 'scripts', 'preload.js'), '--check'], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
});
