// Regras de negócio puras: competência das parcelas, totais, metas, pontos, conquistas e níveis.
// Nada aqui mexe na tela — dá para testar isolado.
import { ymOf, addMonths, sameDayIn, norm, localDate, addDays, daysBetween } from './fmt.js';
import { funPointEvents } from './fun.js';

// ---------------------------------------------------------------------------
// Competência: em que mês cada lançamento pesa
// ---------------------------------------------------------------------------
/**
 * Cada entrada tem dois meses:
 * - `ym`: o mês da cobrança. No cartão é o mês da fatura (vencimento), dividido pelas parcelas.
 *   É a identidade da ocorrência (pago, valor ajustado, mês pulado) e o que as faturas e contas usam.
 * - `bym`/`bdate`: o mês e o dia em que o gasto pesa no orçamento. No cartão é o mês da compra
 *   (parcela 2 = mês seguinte à compra…), para o gasto aparecer em Despesas no mês em que aconteceu.
 *   Fora do cartão é igual a `ym`/`date`.
 */
const AUTO_METHODS = new Set(['pix_auto', 'debito_auto']);
export const isAuto = (tx) => AUTO_METHODS.has(tx.paymentMethod);
const dayIn = (ym, day) => sameDayIn(`2000-01-${String(day).padStart(2, '0')}`, ym);

/** Mês da 1ª cobrança de algo mensal (débito/Pix automático ou assinatura no cartão). */
/** Receita fixa que cai todo mês num dia (salário, pensão…). */
export const isRecurringIncome = (tx) => tx.kind === 'income' && tx.recurrence === 'mensal' && !!tx.payDay;

export function monthlyStartYm(tx) {
  const day = isAuto(tx) && tx.autoDay ? tx.autoDay : isRecurringIncome(tx) ? tx.payDay : null;
  if (day) {
    const ym = ymOf(tx.date);
    return dayIn(ym, day) >= tx.date ? ym : addMonths(ym, 1);
  }
  return ymOf(tx.cardDueDate || tx.date);
}

/** Valor de um mês numa cobrança mensal (pode ter sido ajustado só naquele mês). */
export const monthCents = (tx, ym) => (tx.monthAmounts && tx.monthAmounts[ym] != null ? tx.monthAmounts[ym] : tx.amountCents);

export function entriesFor(tx, horizon = null) {
  // Receita fixa "todo dia X": entra todo mês sozinha, da 1ª data até ser encerrada.
  if (isRecurringIncome(tx)) {
    const start = monthlyStartYm(tx);
    const last = tx.endMonth || horizon || addMonths(start, 24);
    const out = [];
    for (let ym = start, i = 0; ym <= last && i < 600; ym = addMonths(ym, 1), i++) {
      if (tx.skipMonths?.includes(ym)) continue;
      out.push({ tx, ym, date: dayIn(ym, tx.payDay), cents: monthCents(tx, ym), inst: i + 1, n: 1, monthly: true, custom: tx.monthAmounts?.[ym] != null });
    }
    return out;
  }
  // Pix/débito automático: desconta todo mês no dia escolhido, da 1ª data até ser encerrado.
  if (tx.kind === 'expense' && isAuto(tx) && tx.autoDay) {
    const start = monthlyStartYm(tx);
    const last = tx.endMonth || horizon || addMonths(start, 24);
    const out = [];
    for (let ym = start, i = 0; ym <= last && i < 600; ym = addMonths(ym, 1), i++) {
      if (tx.skipMonths?.includes(ym)) continue;
      out.push({ tx, ym, date: dayIn(ym, tx.autoDay), cents: monthCents(tx, ym), inst: i + 1, n: 1, monthly: true, custom: tx.monthAmounts?.[ym] != null });
    }
    return out;
  }
  // Assinatura mensal no cartão: o valor se repete em toda fatura, do 1º vencimento até ser encerrada
  // (sem data de fim, gera até o "horizonte": 12 meses à frente de hoje).
  if (tx.kind === 'expense' && tx.paymentMethod === 'credito' && tx.recurrence === 'mensal' && tx.cardDueDate) {
    const start = ymOf(tx.cardDueDate);
    const lag = monthsApart(ymOf(tx.date), start);
    const last = tx.endMonth || horizon || addMonths(start, 24);
    const out = [];
    for (let ym = start, i = 0; ym <= last && i < 600; ym = addMonths(ym, 1), i++) {
      if (tx.skipMonths?.includes(ym)) continue;
      const bym = addMonths(ym, -lag);
      out.push({ tx, ym, date: sameDayIn(tx.cardDueDate, ym), bym, bdate: sameDayIn(tx.date, bym), cents: monthCents(tx, ym), inst: i + 1, n: 1, monthly: true, custom: tx.monthAmounts?.[ym] != null });
    }
    return out;
  }
  if (tx.kind === 'expense' && tx.paymentMethod === 'credito' && tx.cardDueDate) {
    const n = Math.max(1, tx.installments || 1);
    const per = Math.floor(tx.amountCents / n);
    const rest = tx.amountCents - per * n;
    const firstYm = ymOf(tx.cardDueDate);
    const buyYm = ymOf(tx.date);
    return Array.from({ length: n }, (_, i) => {
      const ym = addMonths(firstYm, i);
      const bym = addMonths(buyYm, i);
      return { tx, ym, date: sameDayIn(tx.cardDueDate, ym), bym, bdate: i === 0 ? tx.date : sameDayIn(tx.date, bym), cents: per + (i === 0 ? rest : 0), inst: i + 1, n };
    });
  }
  return [{ tx, ym: ymOf(tx.date), date: tx.date, cents: tx.amountCents, inst: 1, n: 1 }];
}

/** Meses entre dois 'AAAA-MM' (b − a). */
function monthsApart(a, b) {
  const [ya, ma] = a.split('-').map(Number);
  const [yb, mb] = b.split('-').map(Number);
  return Math.max(0, (yb - ya) * 12 + (mb - ma));
}
/** Mês e dia em que a entrada pesa no orçamento (cartão: mês da compra). */
export const budgetYm = (e) => e.bym || e.ym;
export const budgetDate = (e) => e.bdate || e.date;

export const isMonthly = (tx) => tx.recurrence === 'mensal' && (isAuto(tx) || tx.paymentMethod === 'credito' || isRecurringIncome(tx));
/** Cobrança mensal (assinatura no cartão ou automática) ainda valendo no mês informado. */
export const monthlyActiveIn = (tx, ym) => isMonthly(tx) && monthlyStartYm(tx) <= ym && (!tx.endMonth || tx.endMonth >= ym) && !tx.skipMonths?.includes(ym);

/** Próximos descontos automáticos (Pix/débito) entre hoje e N dias. */
export function upcomingAuto(state, days = 15) {
  const limit = addDays(state.today, days);
  return allEntries(state)
    .filter((e) => e.tx.kind === 'expense' && isAuto(e.tx) && e.date >= state.today && e.date <= limit)
    .sort((a, b) => a.date.localeCompare(b.date));
}

export function allEntries(state) {
  if (state._entriesCache?.src === state.transactions) return state._entriesCache.list;
  const horizon = addMonths(ymOf(state.today), 12);
  const list = state.transactions.flatMap((tx) => entriesFor(tx, horizon));
  state._entriesCache = { src: state.transactions, list };
  return list;
}

/** Lançamentos que pesam no orçamento do mês (no cartão, pelo mês da compra). */
export const monthEntries = (state, ym, kind) =>
  allEntries(state).filter((e) => budgetYm(e) === ym && (!kind || e.tx.kind === kind));

/** Cobranças do mês (no cartão, pelo mês da fatura): base das contas a pagar. */
export const dueEntries = (state, ym, kind) =>
  allEntries(state).filter((e) => e.ym === ym && (!kind || e.tx.kind === kind));

export function totals(entries) {
  let income = 0, expense = 0, estimated = 0;
  for (const e of entries) {
    if (e.tx.kind === 'income') income += e.cents;
    else {
      expense += e.cents;
      if (e.tx.precision === 'estimado') estimated += e.cents;
    }
  }
  return { income, expense, balance: income - expense, estimated, savingsRate: income > 0 ? (income - expense) / income : 0 };
}

export function sumBy(entries, keyFn) {
  const map = new Map();
  for (const e of entries) {
    const k = keyFn(e);
    map.set(k, (map.get(k) || 0) + e.cents);
  }
  return [...map.entries()].map(([key, cents]) => ({ key, cents })).sort((a, b) => b.cents - a.cents);
}

export const monthsWithData = (state) => [...new Set(allEntries(state).map(budgetYm))].sort();

// ---------------------------------------------------------------------------
// Metas
// ---------------------------------------------------------------------------
export const isClosed = (ym, today) => ym < ymOf(today);

export function matchesDuel(tx, goal) {
  if (tx.kind !== 'expense') return false;
  if (goal.category && tx.category !== goal.category) return false;
  if (goal.keyword) {
    const hay = norm(`${tx.name} ${tx.merchant} ${tx.description}`);
    if (!hay.includes(norm(goal.keyword))) return false;
  }
  return true;
}

export function goalStatus(state, goal) {
  const entries = monthEntries(state, goal.month);
  const closed = isClosed(goal.month, state.today);

  if (goal.kind === 'teto') {
    const spent = entries
      .filter((e) => e.tx.kind === 'expense')
      .filter((e) => !goal.category || e.tx.category === goal.category)
      .filter((e) => goal.owner === 'casal' || e.tx.owner === goal.owner)
      .reduce((s, e) => s + e.cents, 0);
    const ratio = goal.limitCents ? spent / goal.limitCents : 0;
    const status = ratio > 1 ? 'estourou' : ratio >= 0.8 ? 'atencao' : 'ok';
    return { kind: 'teto', spent, limit: goal.limitCents, ratio, status, closed, success: closed && ratio <= 1 };
  }

  if (goal.kind === 'economia') {
    const t = totals(entries);
    const saved = t.balance;
    const ratio = goal.targetCents ? Math.max(0, saved) / goal.targetCents : 0;
    return { kind: 'economia', saved, target: goal.targetCents, ratio, status: ratio >= 1 ? 'ok' : ratio >= 0.5 ? 'atencao' : 'estourou', closed, success: closed && ratio >= 1 };
  }

  // duelo: quem gasta MENOS ganha
  const sums = Object.fromEntries(state.users.map((u) => [u.email, 0]));
  for (const e of entries) if (matchesDuel(e.tx, goal) && e.tx.owner in sums) sums[e.tx.owner] += e.cents;
  const [a, b] = state.users.map((u) => u.email);
  const leader = sums[a] === sums[b] ? 'empate' : sums[a] < sums[b] ? a : b;
  return { kind: 'duelo', sums, leader, closed };
}

// ---------------------------------------------------------------------------
// Pontos
// ---------------------------------------------------------------------------
export const RULES = [
  { emoji: '📝', label: 'Registrar um lançamento (até 50 por mês)', pts: '+2' },
  { emoji: '⏰', label: 'Marcar uma conta como paga até o vencimento', pts: '+5' },
  { emoji: '⚔️', label: 'Vencer um duelo do mês (empate: +25 cada)', pts: '+50' },
  { emoji: '🎯', label: 'Respeitar seu teto individual no mês', pts: '+30' },
  { emoji: '🤝', label: 'Teto do casal respeitado (cada um)', pts: '+20' },
  { emoji: '🐷', label: 'Meta de economia do mês batida (cada um)', pts: '+40' },
  { emoji: '🏁', label: 'Completar um desafio da semana', pts: '+8 a +15' },
  { emoji: '🫙', label: 'Guardar num cofrinho de sonho (até 10 por mês)', pts: '+3' },
  { emoji: '🌈', label: 'Realizar um sonho (cada um)', pts: '+30' },
  { emoji: '🎲', label: 'Vencer a aposta do mês', pts: '+20' },
];

/** Lista de eventos de pontuação {email, ym, pts, emoji, label}. */
export function pointEvents(state) {
  if (state._pointsCache?.tx === state.transactions && state._pointsCache?.goals === state.goals && state._pointsCache?.cards === state.cards && state._pointsCache?.fun === state.fun) return state._pointsCache.list;
  const events = [];
  const emails = state.users.map((u) => u.email);

  // registros (+2, máx. 50/mês por pessoa)
  const count = {};
  const sorted = [...state.transactions].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  for (const tx of sorted) {
    if (!emails.includes(tx.createdBy) || tx.overrideOf) continue;
    const ym = ymOf(localDate(tx.createdAt));
    const k = `${tx.createdBy}|${ym}`;
    count[k] = (count[k] || 0) + 1;
    if (count[k] <= 50) events.push({ email: tx.createdBy, ym, pts: 2, emoji: '📝', label: 'Lançamentos registrados', type: 'registro' });
  }
  // contas pagas em dia ou adiantadas (+5) — inclusive as mensais, mês a mês
  for (const tx of state.transactions) {
    if (tx.paidOnTime && tx.paidAt && emails.includes(tx.paidBy)) {
      events.push({ email: tx.paidBy, ym: ymOf(tx.paidAt), pts: 5, emoji: '⏰', label: 'Contas pagas em dia', type: 'pontual' });
    }
    for (const info of Object.values(tx.paidMonths || {})) {
      if (info.onTime && info.paidAt && emails.includes(info.paidBy)) {
        events.push({ email: info.paidBy, ym: ymOf(info.paidAt), pts: 5, emoji: '⏰', label: 'Contas pagas em dia', type: 'pontual' });
      }
    }
  }
  // metas de meses fechados
  for (const g of state.goals) {
    if (!isClosed(g.month, state.today)) continue;
    const st = goalStatus(state, g);
    if (g.kind === 'duelo') {
      if (st.leader === 'empate') emails.forEach((email) => events.push({ email, ym: g.month, pts: 25, emoji: '🤝', label: `Empate: ${g.title}`, type: 'duelo-empate' }));
      else events.push({ email: st.leader, ym: g.month, pts: 50, emoji: '⚔️', label: `Venceu: ${g.title}`, type: 'duelo' });
    } else if (g.kind === 'teto' && st.success) {
      if (g.owner === 'casal') emails.forEach((email) => events.push({ email, ym: g.month, pts: 20, emoji: '🤝', label: `Teto do casal: ${g.title}`, type: 'teto-casal' }));
      else if (emails.includes(g.owner)) events.push({ email: g.owner, ym: g.month, pts: 30, emoji: '🎯', label: `Teto respeitado: ${g.title}`, type: 'teto' });
    } else if (g.kind === 'economia' && st.success) {
      emails.forEach((email) => events.push({ email, ym: g.month, pts: 40, emoji: '🐷', label: `Economia batida: ${g.title}`, type: 'economia' }));
    }
  }
  // faturas do cartão pagas até o vencimento (+5)
  for (const card of Object.values(state.cards || {})) {
    for (const info of Object.values(card.paidInvoices || {})) {
      if (info.onTime && info.paidAt && emails.includes(info.paidBy)) {
        events.push({ email: info.paidBy, ym: ymOf(info.paidAt), pts: 5, emoji: '💳', label: 'Faturas pagas em dia', type: 'pontual' });
      }
    }
  }
  events.push(...funPointEvents(state, [...events]));
  state._pointsCache = { tx: state.transactions, goals: state.goals, cards: state.cards, fun: state.fun, list: events };
  return events;
}

export function scoreboard(state, ym) {
  const ev = pointEvents(state);
  const out = {};
  for (const u of state.users) {
    const mine = ev.filter((e) => e.email === u.email);
    const month = mine.filter((e) => e.ym === ym);
    const breakdown = new Map();
    for (const e of month) {
      const key = e.type.startsWith('duelo') || e.type.startsWith('teto') || e.type === 'economia' ? e.label : e.label;
      const b = breakdown.get(key) || { emoji: e.emoji, label: e.label, pts: 0, n: 0 };
      b.pts += e.pts;
      b.n += 1;
      breakdown.set(key, b);
    }
    out[u.email] = {
      month: month.reduce((s, e) => s + e.pts, 0),
      total: mine.reduce((s, e) => s + e.pts, 0),
      breakdown: [...breakdown.values()].sort((a, b) => b.pts - a.pts),
    };
  }
  return out;
}

/** Campeões dos meses fechados (mais pontos no mês). */
export function champions(state) {
  const ev = pointEvents(state);
  const months = [...new Set(ev.map((e) => e.ym))].filter((m) => isClosed(m, state.today)).sort().reverse();
  return months.map((ym) => {
    const s = Object.fromEntries(state.users.map((u) => [u.email, 0]));
    for (const e of ev) if (e.ym === ym && e.email in s) s[e.email] += e.pts;
    const [a, b] = state.users.map((u) => u.email);
    return { ym, scores: s, winner: s[a] === s[b] ? 'empate' : s[a] > s[b] ? a : b };
  });
}

// ---------------------------------------------------------------------------
// Níveis
// ---------------------------------------------------------------------------
const LEVELS = [
  [0, 'Cofrinho de barro', '🏺'],
  [40, 'Aprendiz do Pix', '⚡'],
  [120, 'Caça-ofertas', '🏷️'],
  [250, 'Planilheiro(a)', '📊'],
  [450, 'Guardião(ã) do cofre', '🛡️'],
  [700, 'Estrategista do lar', '♟️'],
  [1000, 'Mestre das finanças', '🧠'],
  [1400, 'Lenda do orçamento', '🌟'],
  [2000, 'Magnata do cofre', '💎'],
];
export function level(points) {
  let i = 0;
  while (i + 1 < LEVELS.length && points >= LEVELS[i + 1][0]) i++;
  const [min, name, emoji] = LEVELS[i];
  const next = LEVELS[i + 1]?.[0] ?? null;
  return { n: i + 1, name, emoji, min, next, ratio: next ? (points - min) / (next - min) : 1, toNext: next ? next - points : 0 };
}

// ---------------------------------------------------------------------------
// Ofensiva (dias seguidos registrando)
// ---------------------------------------------------------------------------
export function streak(state, email) {
  const days = new Set(state.transactions.filter((t) => t.createdBy === email).map((t) => localDate(t.createdAt)));
  const today = state.today;
  let cur = 0;
  let d = days.has(today) ? today : addDays(today, -1);
  while (days.has(d)) { cur++; d = addDays(d, -1); }
  let best = 0;
  for (const day of days) {
    if (days.has(addDays(day, -1))) continue;
    let n = 0, x = day;
    while (days.has(x)) { n++; x = addDays(x, 1); }
    best = Math.max(best, n);
  }
  return { current: cur, best, today: days.has(today) };
}

// ---------------------------------------------------------------------------
// Conquistas (medalhas)
// ---------------------------------------------------------------------------
export function achievements(state, email) {
  const txs = state.transactions;
  const mineCreated = txs.filter((t) => t.createdBy === email);
  const paidOnTime = txs.filter((t) => t.paidOnTime && t.paidBy === email).length
    + txs.reduce((n, t) => n + Object.values(t.paidMonths || {}).filter((i) => i.onTime && i.paidBy === email).length, 0);
  const exactExpenses = mineCreated.filter((t) => t.kind === 'expense' && t.precision === 'exato').length;
  const ev = pointEvents(state).filter((e) => e.email === email);
  const duelWins = ev.filter((e) => e.type === 'duelo').length;
  const tetos = ev.filter((e) => e.type === 'teto' || e.type === 'teto-casal').length;
  const savings = ev.filter((e) => e.type === 'economia').length;
  const st = streak(state, email);

  const closedMonths = monthsWithData(state).filter((m) => isClosed(m, state.today));
  const blueMonths = closedMonths.filter((m) => { const t = totals(monthEntries(state, m)); return t.income > 0 && t.balance > 0; }).length;

  // Chef em casa: dias desde o último delivery dessa pessoa (contando desde o 1º registro)
  const firstUse = mineCreated.length ? mineCreated.map((t) => localDate(t.createdAt)).sort()[0] : null;
  const deliveries = txs.filter((t) => t.owner === email && t.kind === 'expense' && (t.category === 'delivery' || /ifood|rappi|delivery|ze delivery/.test(norm(`${t.name} ${t.merchant}`)))).map((t) => t.date).sort();
  const since = deliveries.length ? deliveries[deliveries.length - 1] : firstUse;
  const chefDays = since ? Math.max(0, daysBetween(since, state.today)) : 0;

  const fixedCount = mineCreated.filter((t) => t.type === 'fixo').length;
  const list = [
    ['primeiro', '🌱', 'Primeiro passo', 'Registrou o primeiro lançamento', mineCreated.length, 1],
    ['caderninho', '📒', 'Caderninho em dia', '30 lançamentos registrados', mineCreated.length, 30],
    ['arquivista', '🏛️', 'Arquivista', '100 lançamentos registrados', mineCreated.length, 100],
    ['fixos', '🧱', 'Casa organizada', 'Cadastrou 5 gastos/receitas fixos', fixedCount, 5],
    ['pontual', '⏰', 'Pontualidade britânica', '5 contas pagas até o vencimento', paidOnTime, 5],
    ['ofensiva', '🔥', 'Ofensiva de 7 dias', 'Registrou algo 7 dias seguidos', st.best, 7],
    ['centavo', '🔍', 'Olho no centavo', '20 gastos com valor exato', exactExpenses, 20],
    ['duelista', '⚔️', 'Duelista', 'Venceu o primeiro duelo', duelWins, 1],
    ['imbativel', '👑', 'Imbatível', 'Venceu 3 duelos', duelWins, 3],
    ['alvo', '🎯', 'No alvo', 'Respeitou 3 tetos de gasto', tetos, 3],
    ['cofrinho', '🐷', 'Cofrinho cheio', 'Bateu uma meta de economia', savings, 1],
    ['azul', '💚', 'Mês no azul', 'Fechou um mês com saldo positivo', blueMonths, 1],
    ['chef', '🍳', 'Chef em casa', '14 dias sem delivery', chefDays, 14],
    ['desafiante', '🏁', 'Topa tudo', 'Completou 3 desafios da semana', ev.filter((e) => e.type === 'desafio').length, 3],
    ['sonhador', '🌈', 'Sonho realizado', 'Encheu um cofrinho de sonho', ev.filter((e) => e.type === 'sonho').length, 1],
    ['apostador', '🎲', 'Sortudo(a)', 'Venceu uma aposta do mês', ev.filter((e) => e.type === 'aposta').length, 1],
  ];
  // no Solo não há duelos nem apostas (são entre duas pessoas)
  const solo = (state.users?.length || 0) < 2;
  return list.filter(([key]) => !solo || !['duelista', 'imbativel', 'apostador'].includes(key)).map(([key, emoji, title, desc, value, goal]) => ({
    key, emoji, title, desc, value: Math.min(value, goal), goal, unlocked: value >= goal, ratio: Math.min(1, value / goal),
  }));
}

// ---------------------------------------------------------------------------
// Contas a vencer e fixos para repetir
// ---------------------------------------------------------------------------
export function upcomingBills(state, days = 15) {
  const limit = addDays(state.today, days);
  return state.transactions
    .filter((t) => t.kind === 'expense' && t.status === 'pendente' && t.dueDate && t.dueDate <= limit)
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
}

/** Lançamentos fixos de `from` que ainda não existem em `to` (compara nome + tipo + dono). */
export function fixedToCopy(state, from, to) {
  const key = (t) => `${t.kind}|${norm(t.name)}|${t.owner}`;
  const inTarget = new Set(state.transactions.filter((t) => t.type === 'fixo' && ymOf(t.date) === to).map(key));
  return state.transactions.filter(
    (t) => t.type === 'fixo' && ymOf(t.date) === from && !(t.paymentMethod === 'credito' && t.installments > 1) && !isMonthly(t) && !t.overrideOf && !inTarget.has(key(t)),
  );
}

// ---------------------------------------------------------------------------
// "Paguei": situação de cada conta no mês
// ---------------------------------------------------------------------------
/** Situação de uma ocorrência (mensal: por mês; avulsa: pelo status do lançamento). */
export function occurrence(tx, entry, today) {
  const monthly = isMonthly(tx);
  const due = monthly ? entry?.date || null : tx.dueDate || null;
  const info = monthly
    ? (entry ? tx.paidMonths?.[entry.ym] : null) || null
    : tx.status === 'pago' ? { paidAt: tx.paidAt, paidBy: tx.paidBy, onTime: tx.paidOnTime } : null;
  const paid = !!info;
  const early = paid && info.paidAt && due && info.paidAt < due ? daysBetween(info.paidAt, due) : 0;
  return {
    monthly, due, paid,
    paidAt: info?.paidAt || null, paidBy: info?.paidBy || null, onTime: !!info?.onTime, early,
    // automático com data passada: o dinheiro já saiu sozinho — só falta confirmar (não é atraso)
    late: !paid && !!due && due < today && !isAuto(tx),
    confirm: !paid && !!due && due <= today && isAuto(tx),
    dueToday: !paid && due === today && !isAuto(tx),
  };
}

/** Lista de contas do mês: todas as fixas (qualquer forma de pagamento) + contas com vencimento. */
export function monthBills(state, ym) {
  const seen = new Set();
  const out = [];
  for (const e of dueEntries(state, ym, 'expense')) {
    const tx = e.tx;
    if (tx.type !== 'fixo' && !tx.dueDate) continue;
    if (!isMonthly(tx) && tx.dueDate) continue; // contas com vencimento entram pelo mês do vencimento (abaixo)
    // parcelas de compra fixa no crédito: uma linha por lançamento no mês
    if (!isMonthly(tx)) { if (seen.has(tx.id)) continue; seen.add(tx.id); }
    out.push({ tx, entry: e, cents: e.cents, ...occurrence(tx, e, state.today) });
  }
  // contas avulsas com vencimento: aparecem no mês em que vencem
  for (const tx of state.transactions) {
    if (tx.kind !== 'expense' || isMonthly(tx) || !tx.dueDate || seen.has(tx.id)) continue;
    if (ymOf(tx.dueDate) !== ym) continue;
    seen.add(tx.id);
    const entry = entriesFor(tx)[0];
    out.push({ tx, entry, cents: entry ? entry.cents : tx.amountCents, ...occurrence(tx, entry, state.today) });
  }
  // no mês atual, traz também contas avulsas atrasadas de meses anteriores
  if (ym === ymOf(state.today)) {
    for (const tx of state.transactions) {
      if (tx.kind !== 'expense' || isMonthly(tx) || seen.has(tx.id)) continue;
      if (tx.status === 'pendente' && tx.dueDate && tx.dueDate < `${ym}-01`) {
        seen.add(tx.id);
        out.push({ tx, entry: null, cents: tx.amountCents, ...occurrence(tx, null, state.today), carried: true });
      }
    }
  }
  const rank = (b) => (b.paid ? 2 : b.late ? 0 : 1);
  return out.sort((a, b) => rank(a) - rank(b) || (a.due || '9999').localeCompare(b.due || '9999') || a.tx.name.localeCompare(b.tx.name));
}

// ---------------------------------------------------------------------------
// Cartões: fatura certa pelo fechamento, uso do limite, faturas e dicas
// ---------------------------------------------------------------------------
/** Cartões cadastrados no espaço (cada pessoa/casal tem os seus). */
export const cardKeys = (st) => Object.keys(st?.cards || {});

/** Fatura em que uma compra cai: antes do fechamento entra na fatura que fecha neste mês. */
export function cardInvoiceDue(card, purchaseDate) {
  const ym = ymOf(purchaseDate);
  const closingThis = dayIn(ym, card.closingDay);
  const closingYm = purchaseDate < closingThis ? ym : addMonths(ym, 1);
  const dueYm = card.dueDay > card.closingDay ? closingYm : addMonths(closingYm, 1);
  return dayIn(dueYm, card.dueDay);
}
const invoiceClosing = (card, ym) => dayIn(card.dueDay > card.closingDay ? ym : addMonths(ym, -1), card.closingDay);

export function cardInvoices(state, key, fromYm, count) {
  const card = state.cards?.[key];
  if (!card) return [];
  const todayYm = ymOf(state.today);
  const openYm = ymOf(cardInvoiceDue(card, state.today));
  const entries = allEntries(state).filter((e) => e.tx.kind === 'expense' && e.tx.paymentMethod === 'credito' && e.tx.card === key);
  return Array.from({ length: count }, (_, i) => {
    const ym = addMonths(fromYm, i);
    const items = entries.filter((e) => e.ym === ym).sort((a, b) => b.cents - a.cents);
    const total = items.reduce((s, e) => s + e.cents, 0);
    const due = dayIn(ym, card.dueDay);
    const closing = invoiceClosing(card, ym);
    const paid = card.paidInvoices?.[ym] || null;
    const advances = (card.advances || []).filter((a) => a.ym === ym).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    const advanced = advances.reduce((s, a) => s + a.amountCents, 0);
    const remaining = paid ? 0 : Math.max(0, total - advanced);
    const status = paid ? 'paga'
      : total > 0 && advanced >= total ? 'quitada'
      : state.today > due ? (total ? 'atrasada' : 'vazia')
      : state.today >= closing ? 'fechada'
      : ym === openYm ? 'aberta' : 'futura';
    return { ym, due, closing, items, total, paid, advances, advanced, remaining, status, isOpen: ym === openYm, isCurrentMonth: ym === todayYm };
  });
}

/**
 * Cartões nas Despesas do mês (pelo mês da compra), descontando o que já foi pago:
 * adiantamentos de uma fatura (ou a fatura marcada como paga) abatem das compras daquela fatura,
 * na proporção do que cada mês de compra pesa nela.
 * → { cards:[{ key, bought, paid, pending, items }], bought, paid, pending }
 */
export function cardSplit(state, ym) {
  const mine = monthEntries(state, ym, 'expense').filter((e) => e.tx.paymentMethod === 'credito' && e.tx.card);
  const keys = [...new Set(mine.map((e) => e.tx.card))];
  const cards = keys.map((key) => {
    const card = state.cards?.[key] || {};
    const items = mine.filter((e) => e.tx.card === key);
    const bought = items.reduce((s, e) => s + e.cents, 0);
    let paid = 0;
    for (const inv of new Set(items.map((e) => e.ym))) {
      const all = allEntries(state).filter((e) => e.tx.kind === 'expense' && e.tx.paymentMethod === 'credito' && e.tx.card === key && e.ym === inv);
      const total = all.reduce((s, e) => s + e.cents, 0);
      if (!total) continue;
      const adv = (card.advances || []).filter((a) => a.ym === inv).reduce((s, a) => s + a.amountCents, 0);
      const covered = card.paidInvoices?.[inv] ? total : Math.min(total, adv);
      const here = items.filter((e) => e.ym === inv).reduce((s, e) => s + e.cents, 0);
      paid += Math.round((covered * here) / total);
    }
    paid = Math.min(paid, bought);
    return { key, bought, paid, pending: bought - paid, items };
  }).sort((a, b) => b.bought - a.bought);
  const add = (k) => cards.reduce((s, c) => s + c[k], 0);
  return { cards, bought: add('bought'), paid: add('paid'), pending: add('pending') };
}

export function cardUsage(state, key) {
  const card = state.cards?.[key];
  if (!card) return null;
  const openYm = ymOf(cardInvoiceDue(card, state.today));
  const minYm = addMonths(ymOf(state.today), -1);
  const byYm = {};
  for (const e of allEntries(state)) {
    const t = e.tx;
    if (t.kind !== 'expense' || t.paymentMethod !== 'credito' || t.card !== key) continue;
    if (e.ym < minYm || card.paidInvoices?.[e.ym]) continue;
    if (e.monthly && e.ym > openYm) continue; // assinatura só ocupa o limite da fatura aberta
    byYm[e.ym] = (byYm[e.ym] || 0) + e.cents;
  }
  // adiantamentos liberam limite (até o valor daquela fatura)
  let used = 0;
  let advanced = 0;
  for (const [ym, v] of Object.entries(byYm)) {
    const adv = Math.min(v, (card.advances || []).filter((a) => a.ym === ym).reduce((s, a) => s + a.amountCents, 0));
    used += v - adv;
    advanced += adv;
  }
  const limit = card.limitCents || 0;
  return { limit, used, advanced, available: limit ? limit - used : null, ratio: limit ? used / limit : 0, openYm, nextDue: cardInvoiceDue(card, state.today) };
}

export function cardInsights(state, key) {
  const card = state.cards?.[key];
  if (!card) return [];
  const u = cardUsage(state, key);
  const out = [];
  if (!card.limitCents) out.push({ emoji: '🎯', tone: 'info', text: 'Defina o limite do cartão para acompanhar quanto ainda dá para gastar.' });
  else if (u.ratio >= 0.9) out.push({ emoji: '🚨', tone: 'bad', text: `Limite quase no fim: ${Math.round(u.ratio * 100)}% usado. Segura as compras por enquanto!` });
  else if (u.ratio >= 0.7) out.push({ emoji: '⚠️', tone: 'warn', text: `Já foram ${Math.round(u.ratio * 100)}% do limite. Atenção às próximas compras.` });
  else out.push({ emoji: '💚', tone: 'good', text: `Limite tranquilo: ${Math.round(u.ratio * 100)}% usado.` });

  const ym = ymOf(state.today);
  const bestDate = dayIn(ym, card.closingDay) >= state.today ? dayIn(ym, card.closingDay) : dayIn(addMonths(ym, 1), card.closingDay);
  out.push({ emoji: '🗓️', tone: 'info', text: `Melhor dia para comprar: dia ${card.closingDay}. A compra só vence em ${cardInvoiceDue(card, bestDate).split('-').reverse().slice(0, 2).join('/')}, quase 40 dias depois.` });
  out.push({ emoji: '🛒', tone: 'info', text: `Comprando hoje, entra na fatura que vence em ${u.nextDue.split('-').reverse().slice(0, 2).join('/')}.` });

  const inv = cardInvoices(state, key, u.openYm, 1)[0];
  if (inv?.items.length) {
    const byCat = new Map();
    for (const e of inv.items) byCat.set(e.tx.category, (byCat.get(e.tx.category) || 0) + e.cents);
    const [cat, cents] = [...byCat.entries()].sort((a, b) => b[1] - a[1])[0];
    out.push({ emoji: '📊', tone: 'info', cat, cents, text: `__CAT__ é o que mais pesa na fatura aberta.` });
  }
  const ending = state.transactions.filter((t) => t.paymentMethod === 'credito' && t.card === key && t.recurrence !== 'mensal' && t.installments > 1)
    .map((t) => ({ t, last: addMonths(ymOf(t.cardDueDate), t.installments - 1) }))
    .filter((x) => x.last >= ym && x.last <= addMonths(ym, 3)).sort((a, b) => a.last.localeCompare(b.last));
  if (ending[0]) out.push({ emoji: '🎉', tone: 'good', text: `“${ending[0].t.name}” termina de ser paga em ${ending[0].last.split('-').reverse().join('/')}. Libera ${Math.round(ending[0].t.amountCents / ending[0].t.installments / 100)} reais por mês.` });
  const subs = state.transactions.filter((t) => t.paymentMethod === 'credito' && t.card === key && monthlyActiveIn(t, u.openYm));
  if (subs.length) out.push({ emoji: '🔁', tone: 'info', text: `${subs.length} ${subs.length === 1 ? 'assinatura mensal' : 'assinaturas mensais'} neste cartão somando ${(subs.reduce((s, t) => s + t.amountCents, 0) / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}/mês.` });
  return out;
}

/** Horário do gasto (HH:MM): o informado no formulário ou, nos antigos, a hora local em que foi lançado. */
export const txClock = (tx) => {
  if (tx.time) return tx.time;
  const d = new Date(tx.createdAt);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};
/** Chave comparável "AAAA-MM-DD HH:MM" (data efetiva + horário do gasto). */
export const whenKey = (date, tx) => `${date} ${txClock(tx)}`;

/** Alturas (%) do pódio: o maior vale 100; mínimo 30 para a barra sempre aparecer; tudo zero fica igual. */
export function podiumHeights(values) {
  const v = values.map((x) => Math.max(0, Number(x) || 0));
  const max = Math.max(0, ...v);
  return v.map((x) => (max <= 0 ? 30 : Math.max(30, Math.round((x / max) * 100))));
}
