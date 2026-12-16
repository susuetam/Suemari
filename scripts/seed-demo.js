#!/usr/bin/env node
'use strict';
/**
 * Gera um banco de DEMONSTRAÇÃO em ./data-demo (nunca mexe em ./data).
 *   npm run demo   → cria os dados e sobe o servidor com eles
 * Senha dos dois usuários na demo: demo123
 */
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const ROOT = path.resolve(__dirname, '..');
const DIR = process.env.SUEMARI_DATA_DIR ? path.resolve(process.env.SUEMARI_DATA_DIR) : path.join(ROOT, 'data-demo');
const { USERS } = require('../server/config');
const [SUE, MARI] = USERS.map((u) => u.email);
const [N1] = USERS.map((u) => u.name);

const pad = (n) => String(n).padStart(2, '0');
const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date());
const [TY, TM, TD] = today.split('-').map(Number);
const ym = (offset) => { const t = TY * 12 + TM - 1 + offset; return `${Math.floor(t / 12)}-${pad((t % 12) + 1)}`; };
const dim = (m) => { const [y, mo] = m.split('-').map(Number); return new Date(Date.UTC(y, mo, 0)).getUTCDate(); };
const day = (m, d) => `${m}-${pad(Math.min(d, dim(m)))}`;
const iso = (date, h = 12) => new Date(`${date}T${pad(h)}:00:00-03:00`).toISOString();
const rid = (p) => `${p}_${crypto.randomBytes(8).toString('hex')}`;
let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

function hash(pw) {
  const salt = crypto.randomBytes(16).toString('hex');
  return { salt, hash: crypto.scryptSync(pw, salt, 64).toString('hex') };
}

const txs = [];
function tx(o) {
  const date = o.date;
  const createdBy = o.createdBy || (o.owner === 'casal' ? (rnd() > 0.5 ? SUE : MARI) : o.owner);
  const created = date > today ? today : date;
  const t = {
    id: rid('tx'), kind: 'expense', precision: 'exato', type: 'variavel', description: '', merchant: '',
    paymentMethod: 'pix', dueDate: null, status: 'pago', installments: 1, cardDueDate: null,
    paidAt: null, paidBy: null, paidOnTime: false, createdBy, createdAt: iso(created, 9 + Math.floor(rnd() * 12)), ...o,
  };
  t.updatedAt = t.createdAt;
  if (t.kind === 'expense' && t.owner === 'casal') t.payer ||= createdBy;
  if (rnd() > 0.85) t.reactions = { [t.createdBy === SUE ? MARI : SUE]: ['😂', '❤️', '🤨', '🤔 precisava?'][Math.floor(rnd() * 4)] };
  if (t.kind === 'income') Object.assign(t, { paymentMethod: null, merchant: '' });
  if (t.paymentMethod === 'credito') { t.card ||= ['itau', 'picpay', 'bb'][Math.floor(rnd() * 3)]; t.recurrence ||= 'parcelado'; t.endMonth ??= null; }
  else if (!t.autoDay) Object.assign(t, { card: null, recurrence: null, endMonth: null, autoDay: null });
  else Object.assign(t, { card: null, endMonth: t.endMonth ?? null, status: 'pago', dueDate: null });
  txs.push(t);
}

for (let off = -3; off <= 0; off++) {
  const m = ym(off);
  const cur = off === 0;
  const upto = cur ? TD : dim(m);
  const nextM = ym(off + 1);
  // receitas
  tx({ kind: 'income', name: 'Salário', category: 'salario', type: 'fixo', owner: SUE, date: day(m, 5), amountCents: 540000 });
  tx({ kind: 'income', name: 'Salário', category: 'salario', type: 'fixo', owner: MARI, date: day(m, 5), amountCents: 610000 });
  tx({ kind: 'income', name: 'Vale-alimentação', category: 'beneficio', type: 'fixo', owner: MARI, date: day(m, 1), amountCents: 90000 });
  if (off % 2 === 0) tx({ kind: 'income', name: 'Freela de design', category: 'freela', owner: SUE, date: day(m, 18), amountCents: 120000 + Math.round(rnd() * 80000), precision: off === 0 ? 'estimado' : 'exato' });

  // fixos
  const fixedPaid = (name, category, cents, dueDay, owner = 'casal', extra = {}) => {
    const due = day(m, dueDay);
    const paid = !cur || due < today || dueDay <= TD - 2;
    tx({ name, category, type: 'fixo', owner, date: day(m, Math.max(1, dueDay - 3)), dueDate: due, amountCents: cents, paymentMethod: 'boleto',
      status: paid ? 'pago' : 'pendente', paidAt: paid ? (due < today ? day(m, name === 'Aluguel' ? dueDay - 4 : dueDay) : null) : null, paidBy: paid ? (rnd() > .5 ? SUE : MARI) : null, paidOnTime: paid, ...extra });
  };
  fixedPaid('Aluguel', 'casa', 220000, 10);
  fixedPaid('Condomínio', 'casa', 48000, 10);
  fixedPaid('Conta de luz', 'contas', 18000 + Math.round(rnd() * 8000), 15, 'casal', { precision: cur ? 'estimado' : 'exato' });
  fixedPaid('Internet fibra', 'contas', 11990, 20);
  fixedPaid('Plano de saúde', 'saude', 68000, 25);
  if (off === -3) {
    // assinaturas mensais: cadastradas uma vez, entram sozinhas em toda fatura
    tx({ name: 'Netflix', category: 'assinaturas', type: 'fixo', owner: 'casal', date: day(m, 12), amountCents: 5990, paymentMethod: 'credito', card: 'itau', recurrence: 'mensal', cardDueDate: day(nextM, 10), merchant: 'Netflix' });
    tx({ name: 'Spotify Duo', category: 'assinaturas', type: 'fixo', owner: SUE, date: day(m, 3), amountCents: 2790, paymentMethod: 'credito', card: 'picpay', recurrence: 'mensal', cardDueDate: day(nextM, 15), merchant: 'Spotify' });
    tx({ name: 'Plano de celular', category: 'contas', type: 'fixo', owner: 'casal', date: day(m, 2), amountCents: 8990, paymentMethod: 'debito_auto', recurrence: 'mensal', autoDay: Math.min(28, TD + 3), merchant: 'Vivo' });
    tx({ name: 'Claude Pro', category: 'assinaturas', type: 'fixo', owner: SUE, date: day(m, 6), amountCents: 11000, paymentMethod: 'credito', card: 'itau', recurrence: 'mensal', cardDueDate: day(nextM, 10), merchant: 'Claude' });
    tx({ name: 'Disney+', category: 'assinaturas', type: 'fixo', owner: 'casal', date: day(m, 8), amountCents: 4390, paymentMethod: 'credito', card: 'bb', recurrence: 'mensal', cardDueDate: day(nextM, 20), merchant: 'Disney+' });
    tx({ name: 'Academia', category: 'assinaturas', type: 'fixo', owner: MARI, date: day(m, 4), amountCents: 11990, paymentMethod: 'pix_auto', recurrence: 'mensal', autoDay: 5 });
    tx({ name: 'Academia app', category: 'assinaturas', type: 'fixo', owner: MARI, date: day(m, 5), amountCents: 4990, paymentMethod: 'credito', card: 'itau', recurrence: 'mensal', cardDueDate: day(nextM, 10), endMonth: ym(-1) });
  }
  tx({ name: 'Remédio contínuo', category: 'saude', type: 'fixo', owner: MARI, date: day(m, 8), amountCents: 8900, paymentMethod: 'debito', merchant: 'Farmácia' });

  // variáveis
  const v = (n, f) => { for (let i = 0; i < n; i++) f(i); };
  v(cur ? 2 : 3, (i) => tx({ name: 'Mercado do mês', category: 'mercado', owner: 'casal', date: day(m, 4 + i * 9), amountCents: 38000 + Math.round(rnd() * 30000), merchant: 'Assaí', paymentMethod: i % 2 ? 'vale' : 'pix' }));
  v(Math.round(3 + rnd() * 5), () => tx({ name: 'iFood', category: 'delivery', owner: SUE, date: day(m, 1 + Math.floor(rnd() * (upto - 1))), amountCents: 3500 + Math.round(rnd() * 5000), merchant: 'iFood', paymentMethod: 'credito', cardDueDate: day(nextM, 10) }));
  v(Math.round(2 + rnd() * 4), () => tx({ name: 'iFood', category: 'delivery', owner: MARI, date: day(m, 1 + Math.floor(rnd() * (upto - 1))), amountCents: 3000 + Math.round(rnd() * 4500), merchant: 'iFood', paymentMethod: 'pix' }));
  v(3, () => tx({ name: 'Uber', category: 'transporte', owner: rnd() > .5 ? SUE : MARI, date: day(m, 1 + Math.floor(rnd() * (upto - 1))), amountCents: 1800 + Math.round(rnd() * 3000), merchant: 'Uber' }));
  tx({ name: 'Cinema + pipoca', category: 'lazer', owner: 'casal', date: day(m, Math.min(upto, 14)), amountCents: 9800, paymentMethod: 'debito' });
  tx({ name: 'Blusinha nova', category: 'roupas', owner: MARI, date: day(m, Math.min(upto, 16)), amountCents: 8900 + Math.round(rnd() * 9000), merchant: 'Shein', paymentMethod: 'credito', cardDueDate: day(nextM, 10) });
  if (off === -2) tx({ name: 'Tênis de corrida', category: 'roupas', owner: SUE, date: day(m, 20), amountCents: 59990, installments: 5, merchant: 'Centauro', paymentMethod: 'credito', cardDueDate: day(nextM, 10) });
  if (off === -1) tx({ name: 'Geladeira nova', category: 'casa', owner: 'casal', date: day(m, 22), amountCents: 389900, installments: 10, paymentMethod: 'credito', cardDueDate: day(nextM, 10), description: 'A antiga pifou 😭' });
  tx({ name: 'Ração da Pipoca', category: 'pets', owner: 'casal', date: day(m, Math.min(upto, 7)), amountCents: 15900, merchant: 'Petz', paymentMethod: 'debito' });
}
// registros dos últimos dias para dar ofensiva
for (let i = 0; i < 6; i++) {
  const t = txs.filter((x) => x.createdBy === SUE).slice(-1 - i)[0];
  if (t) {
    const d = new Date(Date.UTC(TY, TM - 1, TD - i));
    t.createdAt = iso(d.toISOString().slice(0, 10), 20);
  }
}

const goals = [];
for (let off = -2; off <= 0; off++) {
  const m = ym(off);
  const g = (o) => goals.push({ id: rid('goal'), month: m, category: null, keyword: '', owner: 'casal', limitCents: null, targetCents: null, createdBy: SUE, createdAt: iso(day(m, 1)), ...o });
  g({ kind: 'duelo', title: 'Duelo do iFood', emoji: '🛵', keyword: 'ifood' });
  g({ kind: 'teto', title: 'Teto do mercado', emoji: '🛒', category: 'mercado', limitCents: 110000 });
  g({ kind: 'economia', title: 'Guardar R$ 2.500', emoji: '🐷', targetCents: 250000 });
  g({ kind: 'teto', title: 'Meu delivery', emoji: '🍕', category: 'delivery', owner: MARI, limitCents: 25000, createdBy: MARI });
  if (off === 0) g({ kind: 'duelo', title: 'Duelo das comprinhas', emoji: '👗', category: 'roupas', createdBy: MARI });
}

const users = {};
for (const u of USERS) users[u.email] = { email: u.email, name: u.name, avatar: u.avatar, color: u.color, pass: hash('demo123'), createdAt: new Date().toISOString() };

fs.mkdirSync(DIR, { recursive: true });
// surpresa da Mari (presente de Natal) e dados divertidos
tx({ name: `Presente de Natal da ${N1}`, category: 'presentes', owner: MARI, date: today, amountCents: 34990, paymentMethod: 'pix', surpriseUntil: `${TY}-12-25`, createdBy: MARI });
const dep = (amount, by, date, note = '') => ({ id: rid('dep'), amountCents: amount, by, date, note, createdAt: iso(date) });
const fun = {
  pet: { name: 'Patolino', accessory: 'bone' },
  jars: [
    { id: rid('jar'), name: 'Viagem pra Gramado', emoji: '🏔️', targetCents: 450000, color: '#4cc9f0', photo: null, createdBy: SUE, createdAt: iso(day(ym(-2), 3)), doneAt: null,
      deposits: [dep(50000, SUE, day(ym(-2), 6), 'começando!'), dep(80000, MARI, day(ym(-1), 7)), dep(30000, SUE, day(ym(0), Math.max(1, TD - 2)), 'sobrou do freela')] },
    { id: rid('jar'), name: 'Sofá novo', emoji: '🛋️', targetCents: 300000, color: '#c6f432', photo: null, createdBy: MARI, createdAt: iso(day(ym(-1), 2)), doneAt: null,
      deposits: [dep(120000, MARI, day(ym(-1), 10))] },
  ],
  challenges: {},
  shopping: { items: [
    { id: rid('shop'), name: 'Arroz', category: 'mercado', qty: '5 kg', priceCents: 3290, url: '', done: false, by: SUE, createdAt: iso(today, 9), boughtAt: null },
    { id: rid('shop'), name: 'Leite', category: 'mercado', qty: '6', priceCents: 3480, url: '', done: false, by: MARI, createdAt: iso(today, 9), boughtAt: null },
    { id: rid('shop'), name: 'Café', category: 'mercado', qty: '2', priceCents: 4590, url: '', done: true, by: SUE, createdAt: iso(today, 8), boughtAt: today },
    { id: rid('shop'), name: 'Macarrão', category: 'mercado', qty: '3', priceCents: 1170, url: '', done: false, by: MARI, createdAt: iso(today, 8), boughtAt: null },
    { id: rid('shop'), name: 'Azeite', category: 'mercado', qty: '', priceCents: null, url: '', done: false, by: SUE, createdAt: iso(today, 7), boughtAt: null },
    { id: rid('shop'), name: 'Dipirona', category: 'farmacia', qty: '1', priceCents: 1290, url: '', done: false, by: SUE, createdAt: iso(today, 9), boughtAt: null },
    { id: rid('shop'), name: 'Protetor solar', category: 'farmacia', qty: '', priceCents: 5990, url: '', done: true, by: MARI, createdAt: iso(today, 8), boughtAt: today },
    { id: rid('shop'), name: 'Band-aid', category: 'farmacia', qty: '', priceCents: 890, url: '', done: false, by: MARI, createdAt: iso(today, 7), boughtAt: null },
    { id: rid('shop'), name: 'Banana', category: 'hortifruti', qty: '1 dúzia', priceCents: 790, url: '', done: false, by: MARI, createdAt: iso(today, 9), boughtAt: null },
    { id: rid('shop'), name: 'Tomate', category: 'hortifruti', qty: '1 kg', priceCents: 850, url: '', done: false, by: SUE, createdAt: iso(today, 8), boughtAt: null },
    { id: rid('shop'), name: 'Alface', category: 'hortifruti', qty: '2', priceCents: 640, url: '', done: true, by: SUE, createdAt: iso(today, 7), boughtAt: today },
    { id: rid('shop'), name: 'Detergente', category: 'casa', qty: '4', priceCents: 1160, url: '', done: false, by: SUE, createdAt: iso(today, 9), boughtAt: null },
    { id: rid('shop'), name: 'Lâmpada de LED', category: 'casa', qty: '2', priceCents: 2380, url: 'https://exemplo.com/lampada', done: false, by: MARI, createdAt: iso(today, 8), boughtAt: null },
    { id: rid('shop'), name: 'Ração do Thor', category: 'pet', qty: '10 kg', priceCents: 18900, url: '', done: false, by: MARI, createdAt: iso(today, 9), boughtAt: null },
    { id: rid('shop'), name: 'Pilhas AA', category: 'outros', qty: '4', priceCents: 2290, url: '', done: false, by: SUE, createdAt: iso(today, 9), boughtAt: null },
  ] },
  bets: { [ym(-1)]: { prize: 'Quem perder paga o açaí 🍧', criteria: 'menos-gasto', createdBy: SUE, createdAt: iso(day(ym(-1), 1)) }, [ym(0)]: { prize: 'Vencedor escolhe o filme 🎬', criteria: 'mais-pontos', createdBy: MARI, createdAt: iso(day(ym(0), 1)) } },
  notes: [
    { id: rid('note'), text: 'Comprei o presente da sua mãe, NÃO abre o histórico 🤫', color: 'pink', by: MARI, createdAt: iso(today, 9), likes: [SUE] },
    { id: rid('note'), text: 'Semana que vem é semana sem iFood, combinado? 🍳', color: 'lime', by: SUE, createdAt: iso(day(ym(0), Math.max(1, TD - 1)), 20), likes: [] },
  ],
  settlements: [],
};
// recomeça do zero: o diretório (contas/sessões) é recriado a partir deste banco na primeira requisição
for (const f of ['directory.json']) fs.rmSync(path.join(DIR, f), { force: true });
fs.rmSync(path.join(DIR, 'spaces'), { recursive: true, force: true });
fs.writeFileSync(path.join(DIR, 'db.json'), JSON.stringify({ version: 1, createdAt: new Date().toISOString(), users, sessions: {}, transactions: txs, goals, cards: { itau: { owner: SUE, limitCents: 800000, closingDay: 3, dueDay: 10, paidInvoices: {} }, picpay: { owner: MARI, limitCents: 450000, closingDay: 8, dueDay: 15, paidInvoices: {} }, bb: { owner: 'casal', limitCents: 600000, closingDay: 5, dueDay: 12, paidInvoices: {} } }, fun }, null, 2));
console.log(`✔ Demo criada em ${DIR}: ${txs.length} lançamentos, ${goals.length} metas. Senha dos dois: demo123`);
