// Regras dos recursos divertidos: pato, cofrinhos, desafios, aposta, acerto, previsão,
// "dá pra comprar?", assinaturas esquecidas, calendário de calor e retrospectiva.
import {
  allEntries, monthEntries, budgetDate, totals, sumBy, goalStatus, scoreboard, level, pointEvents, isMonthly, monthlyActiveIn,
  monthlyStartYm, cardUsage, cardInvoiceDue, streak, fixedToCopy, achievements,
} from './domain.js';
import { ymOf, addMonths, addDays, daysInMonth, daysBetween, localDate, norm } from './fmt.js';
import { normalizeOutfit, isUnlocked, DUCK_COLORS, ITEMS } from './pet.js';

const fun = (state) => ({ pet: { name: 'Patolino', accessory: 'nenhum' }, jars: [], challenges: {}, bets: {}, notes: [], settlements: [], wishes: [], split: { mode: 'igual', share: {} }, reminders: { daysBefore: 2 }, ...(state.fun || {}) });

/** % que cada pessoa banca nos gastos do casal (padrão 50/50). */
export function splitShare(state) {
  const [a, b] = state.users.map((u) => u.email);
  const sp = fun(state).split;
  const pa = sp?.mode === 'proporcional' && Number.isFinite(sp.share?.[a]) ? sp.share[a] : 50;
  return { [a]: pa, [b]: 100 - pa, mode: pa === 50 ? 'igual' : 'proporcional' };
}
const isMine = (tx, email) => tx.owner === email || (tx.owner === 'casal' && tx.createdBy === email);
const weekday = (d) => new Date(`${d}T12:00:00Z`).getUTCDay();
export const WEEKDAYS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];

// ---------------------------------------------------------------------------
// Semana (segunda a domingo)
// ---------------------------------------------------------------------------
export function weekStart(date) {
  const wd = weekday(date);
  return addDays(date, wd === 0 ? -6 : 1 - wd);
}
const weekIndex = (ws) => Math.floor(daysBetween('2024-01-01', ws) / 7);

// ---------------------------------------------------------------------------
// Desafios da semana
// ---------------------------------------------------------------------------
const POOL = {
  'sem-delivery': { emoji: '🛵', title: 'Semana sem delivery', desc: 'Nenhum iFood, Rappi ou delivery até domingo.', pts: 15, kind: 'evitar', test: (tx) => tx.category === 'delivery' || /ifood|rappi|delivery|ze delivery|aiqfome/.test(norm(`${tx.name} ${tx.merchant}`)) },
  'sem-roupas': { emoji: '👗', title: 'Semana sem comprar roupa', desc: 'Nada de roupas, sapatos ou acessórios até domingo.', pts: 10, kind: 'evitar', test: (tx) => tx.category === 'roupas' },
  'dias-sem-gasto': { emoji: '🧘', title: '3 dias sem gastar', desc: 'Três dias da semana sem nenhum gasto variável.', pts: 12, kind: 'auto', goal: 3 },
  cozinhar: { emoji: '🍳', title: 'Cozinhar 4 vezes', desc: 'Marque cada vez que cozinhar em vez de pedir.', pts: 10, kind: 'manual', goal: 4 },
  marmita: { emoji: '🍱', title: 'Levar marmita 3 vezes', desc: 'Marque cada dia que levou marmita.', pts: 10, kind: 'manual', goal: 3 },
  'cafe-casa': { emoji: '☕', title: 'Café em casa 5 vezes', desc: 'Nada de cafeteria: o cafezinho é de casa.', pts: 8, kind: 'manual', goal: 5 },
  caminhar: { emoji: '🚶', title: 'Trocar o Uber 3 vezes', desc: 'Ir a pé, de bike ou de ônibus em vez de app.', pts: 8, kind: 'manual', goal: 3 },
  registrar: { emoji: '📝', title: 'Registrar em 5 dias', desc: 'Lançar alguma coisa em 5 dias diferentes.', pts: 10, kind: 'auto', goal: 5 },
  cofrinho: { emoji: '🫙', title: 'Guardar no cofrinho 2 vezes', desc: 'Dois depósitos em qualquer cofrinho de sonho.', pts: 10, kind: 'auto', goal: 2 },
};
const GROUPS = [['sem-delivery', 'dias-sem-gasto', 'sem-roupas'], ['cozinhar', 'marmita', 'cafe-casa', 'caminhar'], ['registrar', 'cofrinho']];
export const challengeKeys = (ws) => { const i = weekIndex(ws); return GROUPS.map((g) => g[((i % g.length) + g.length) % g.length]); };

/** Desafios de uma semana, com o progresso de cada um. */
export function challenges(state, ws = weekStart(state.today)) {
  const we = addDays(ws, 6);
  const today = state.today;
  const ended = today > we;
  const f = fun(state);
  const inWeek = (d) => d >= ws && d <= we;
  return challengeKeys(ws).map((key) => {
    const c = POOL[key];
    const people = state.users.map((u) => {
      const email = u.email;
      let value = 0;
      let goal = c.goal || 1;
      let done = false;
      let failed = false;
      if (c.kind === 'evitar') {
        const hit = state.transactions.some((t) => t.kind === 'expense' && isMine(t, email) && inWeek(t.date) && c.test(t));
        failed = hit;
        const lastDay = ended ? we : today;
        value = hit ? 0 : Math.max(0, daysBetween(ws, lastDay) + 1);
        goal = 7;
        done = !hit && ended;
      } else if (key === 'dias-sem-gasto') {
        const spentDays = new Set(state.transactions.filter((t) => t.kind === 'expense' && t.type === 'variavel' && !isMonthly(t) && isMine(t, email) && inWeek(t.date)).map((t) => t.date));
        for (let d = ws; d <= we && d <= today; d = addDays(d, 1)) if (!spentDays.has(d)) value++;
        done = value >= goal;
      } else if (key === 'registrar') {
        value = new Set(state.transactions.filter((t) => t.createdBy === email && inWeek(localDate(t.createdAt))).map((t) => localDate(t.createdAt))).size;
        done = value >= goal;
      } else if (key === 'cofrinho') {
        value = f.jars.flatMap((j) => j.deposits).filter((d) => d.by === email && d.amountCents > 0 && inWeek(d.date)).length;
        done = value >= goal;
      } else {
        value = (f.challenges[ws]?.checkins?.[key]?.[email] || []).filter(inWeek).length;
        done = value >= goal;
      }
      const checkedToday = c.kind === 'manual' && (f.challenges[ws]?.checkins?.[key]?.[email] || []).includes(today);
      return { email, value: Math.min(value, goal), goal, done, failed, checkedToday };
    });
    return { key, ...c, ws, we, ended, people };
  });
}

function challengePointEvents(state) {
  const out = [];
  const first = state.transactions.length ? state.transactions.map((t) => t.date).sort()[0] : state.today;
  let ws = weekStart(first < addDays(state.today, -120) ? addDays(state.today, -120) : first);
  const cur = weekStart(state.today);
  for (; ws <= cur; ws = addDays(ws, 7)) {
    for (const c of challenges(state, ws)) {
      for (const p of c.people) {
        if (p.done) out.push({ email: p.email, ym: ymOf(ws), pts: c.pts, emoji: c.emoji, label: `Desafio: ${c.title}`, type: 'desafio' });
      }
    }
  }
  return out;
}

/** Pontos extras dos recursos divertidos (somados no placar). */
export function funPointEvents(state, baseEvents = []) {
  const f = fun(state);
  const out = challengePointEvents(state);
  // cofrinhos: +3 por depósito (até 10 por mês) e +30 quando o sonho se realiza
  const count = {};
  for (const j of f.jars) {
    for (const d of j.deposits) {
      if (d.amountCents <= 0) continue;
      const k = `${d.by}|${ymOf(d.date)}`;
      count[k] = (count[k] || 0) + 1;
      if (count[k] <= 10) out.push({ email: d.by, ym: ymOf(d.date), pts: 3, emoji: '🫙', label: 'Depósitos nos cofrinhos', type: 'cofrinho' });
    }
    if (j.doneAt) state.users.forEach((u) => out.push({ email: u.email, ym: ymOf(j.doneAt), pts: 30, emoji: '🌈', label: `Sonho realizado: ${j.name}`, type: 'sonho' }));
  }
  // aposta: quem ganhou leva +20
  for (const [ym, bet] of Object.entries(f.bets)) {
    const r = betResult(state, ym, bet, baseEvents);
    if (r.final && r.winner && r.winner !== 'empate') out.push({ email: r.winner, ym, pts: 20, emoji: '🎲', label: `Venceu a aposta: ${bet.prize}`, type: 'aposta' });
  }
  return out;
}

// ---------------------------------------------------------------------------
// Pato de estimação
// ---------------------------------------------------------------------------
/** O que está liberado para quem está vendo: nível do casal + medalhas próprias. */
export function petUnlockCtx(state, lvl) {
  const me = state.me?.email;
  const ach = new Set(me ? achievements(state, me).filter((x) => x.unlocked).map((x) => x.key) : []);
  return { level: lvl.n, achievements: ach };
}

export function petState(state, ym = ymOf(state.today)) {
  const f = fun(state);
  const sb = scoreboard(state, ym);
  const couplePts = Object.values(sb).reduce((s, x) => s + x.total, 0);
  const lvl = level(Math.round(couplePts / 2));
  const t = totals(monthEntries(state, ym));
  const goals = state.goals.filter((g) => g.month === ym && g.kind === 'teto').map((g) => goalStatus(state, g));
  const busted = goals.filter((g) => g.status === 'estourou').length;
  const recentDone = f.jars.some((j) => j.doneAt && daysBetween(j.doneAt, state.today) <= 7);
  const daysIdle = (() => {
    const last = state.transactions.map((x) => localDate(x.createdAt)).sort().pop();
    return last ? daysBetween(last, state.today) : 99;
  })();
  let mood = 'feliz';
  let msg = 'Tá tudo nos trilhos! Quack quack 💚';
  if (recentDone) { mood = 'festa'; msg = 'Um sonho realizado! Bora comemorar! 🎉'; }
  else if (daysIdle >= 4) { mood = 'sono'; msg = `Zzz… faz ${daysIdle} dias que ninguém lança nada.`; }
  else if (t.income && t.balance < 0) { mood = 'triste'; msg = 'Gastamos mais do que entrou… me ajuda a voltar pro azul? 🥺'; }
  else if (busted) { mood = 'preocupado'; msg = `${busted} meta${busted > 1 ? 's' : ''} estourada${busted > 1 ? 's' : ''}. Segura a onda!`; }
  else if (t.income && t.balance / t.income >= 0.25) { mood = 'radiante'; msg = `Guardando ${Math.round((t.balance / t.income) * 100)}% da renda. Que orgulho! ✨`; }
  const ctx = petUnlockCtx(state, lvl);
  const outfit = normalizeOutfit(f.pet);
  // peça bloqueada (ex.: medalha que só o outro tem) aparece como a padrão
  if (!isUnlocked(DUCK_COLORS[outfit.color]?.need, ctx)) outfit.color = 'amarelo';
  for (const [slot, list] of Object.entries(ITEMS)) {
    const it = list.find(([k]) => k === outfit[slot]);
    if (!it || !isUnlocked(it[2], ctx)) outfit[slot] = 'nenhum';
  }
  return { name: f.pet.name, outfit, mood, msg, level: lvl, ctx, couplePts };
}

// ---------------------------------------------------------------------------
// Aposta do mês
// ---------------------------------------------------------------------------
export function personalSpend(state, ym, email) {
  return monthEntries(state, ym, 'expense').reduce((s, e) => s + (e.tx.owner === email ? e.cents : e.tx.owner === 'casal' ? e.cents / 2 : 0), 0);
}
export function betResult(state, ym, bet = fun(state).bets[ym], events = null) {
  if (!bet) return null;
  const [a, b] = state.users.map((u) => u.email);
  const final = ym < ymOf(state.today);
  let scores;
  let winner;
  if (bet.criteria === 'mais-pontos') {
    if (events) {
      const sum = (em) => events.filter((e) => e.email === em && e.ym === ym).reduce((x, e) => x + e.pts, 0);
      scores = { [a]: sum(a), [b]: sum(b) };
    } else {
      const sb = scoreboard(state, ym);
      scores = { [a]: sb[a]?.month || 0, [b]: sb[b]?.month || 0 };
    }
    winner = scores[a] === scores[b] ? 'empate' : scores[a] > scores[b] ? a : b;
  } else {
    scores = { [a]: personalSpend(state, ym, a), [b]: personalSpend(state, ym, b) };
    winner = Math.abs(scores[a] - scores[b]) < 100 ? 'empate' : scores[a] < scores[b] ? a : b;
  }
  return { bet, ym, final, scores, winner, leader: winner };
}

// ---------------------------------------------------------------------------
// Quem paga? (gastos do casal)
// ---------------------------------------------------------------------------
export function splitBalance(state) {
  const [a, b] = state.users.map((u) => u.email);
  const paid = { [a]: 0, [b]: 0 };
  const items = [];
  for (const e of allEntries(state)) {
    const t = e.tx;
    if (t.kind !== 'expense' || t.owner !== 'casal' || !t.payer || !(t.payer in paid) || e.date > state.today) continue;
    paid[t.payer] += e.cents;
    items.push(e);
  }
  // quanto "a" tem a receber de "b"
  // cada um deveria bancar a sua % do total; a diferença é o que um deve ao outro
  const share = splitShare(state);
  let owedToA = paid[a] - ((paid[a] + paid[b]) * share[a]) / 100;
  for (const s of fun(state).settlements) {
    if (s.from === b && s.to === a) owedToA -= s.amountCents;
    if (s.from === a && s.to === b) owedToA += s.amountCents;
  }
  owedToA = Math.round(owedToA);
  const debtor = owedToA > 0 ? b : owedToA < 0 ? a : null;
  const creditor = owedToA > 0 ? a : owedToA < 0 ? b : null;
  return { paid, amount: Math.abs(owedToA), debtor, creditor, items: items.length, share };
}

// ---------------------------------------------------------------------------
// Previsão do mês
// ---------------------------------------------------------------------------
export function forecast(state, ym = ymOf(state.today)) {
  const today = state.today;
  const dim = daysInMonth(ym);
  const isCur = ym === ymOf(today);
  const elapsed = isCur ? Number(today.slice(8, 10)) : ym > ymOf(today) ? 0 : dim;
  const left = dim - elapsed;
  const all = monthEntries(state, ym);
  const t = totals(all);
  // mês futuro: os fixos de agora (salário, aluguel…) que ainda não foram lançados lá entram como estimativa
  const curYm = ymOf(today);
  let estFixed = { income: 0, expense: 0 };
  if (ym > curYm) {
    for (const tx of fixedToCopy(state, curYm, ym)) estFixed[tx.kind === 'income' ? 'income' : 'expense'] += tx.amountCents;
    t.income += estFixed.income;
    t.expense += estFixed.expense;
  }
  const variableSoFar = all.filter((e) => e.tx.kind === 'expense' && e.date <= today && e.tx.type === 'variavel' && !isMonthly(e.tx) && !(e.n > 1)).reduce((s, e) => s + e.cents, 0);
  // ritmo: média do mês atual, suavizada com a média dos 3 meses anteriores
  const prevAvg = [1, 2, 3].map((k) => {
    const m = addMonths(ym, -k);
    return monthEntries(state, m, 'expense').filter((e) => e.tx.type === 'variavel' && !isMonthly(e.tx) && !(e.n > 1)).reduce((s, e) => s + e.cents, 0) / daysInMonth(m);
  }).filter((x) => x > 0);
  const histDaily = prevAvg.length ? prevAvg.reduce((s, x) => s + x, 0) / prevAvg.length : 0;
  const curDaily = elapsed ? variableSoFar / elapsed : 0;
  const daily = elapsed >= 10 || !histDaily ? curDaily : (curDaily * elapsed + histDaily * (10 - elapsed)) / 10;
  const projectedVariable = Math.round(daily * left);
  const projected = t.income - t.expense - projectedVariable;
  const perDay = left > 0 ? Math.max(0, Math.floor((t.income - t.expense) / left)) : 0;
  return { ym, income: t.income, committed: t.expense, projectedVariable, projected, daily: Math.round(daily), perDay, left, elapsed, dim, estFixed };
}

// ---------------------------------------------------------------------------
// "Dá pra comprar?"
// ---------------------------------------------------------------------------
export function canAfford(state, { amountCents, category = null, method = 'pix', card = null, owner = null }) {
  const reasons = [];
  let level = 0; // 0 verde, 1 amarelo, 2 vermelho
  const bump = (l) => { level = Math.max(level, l); };
  let ym = ymOf(state.today);
  let cardInfo = null;
  if (method === 'credito' && card && state.cards?.[card]) {
    const due = cardInvoiceDue(state.cards[card], state.today);
    ym = ymOf(due);
    const u = cardUsage(state, card);
    cardInfo = { due, usage: u };
    if (u.limit) {
      if (amountCents > u.available) { bump(2); reasons.push({ tone: 'bad', text: `Não cabe no limite do cartão: sobram só ${fmtMoney(u.available)}.` }); }
      else if ((u.used + amountCents) / u.limit > 0.85) { bump(1); reasons.push({ tone: 'warn', text: `O cartão fica com ${Math.round(((u.used + amountCents) / u.limit) * 100)}% do limite usado.` }); }
      else reasons.push({ tone: 'good', text: `Cabe no limite: sobram ${fmtMoney(u.available - amountCents)} depois.` });
    }
    // fechamento chegando: comprar depois empurra para a fatura seguinte
    const closing = state.cards[card].closingDay;
    const todayDay = Number(state.today.slice(8, 10));
    const daysToClose = closing > todayDay ? closing - todayDay : null;
    if (daysToClose && daysToClose <= 5) {
      const later = cardInvoiceDue(state.cards[card], addDays(state.today, daysToClose));
      reasons.push({ tone: 'info', text: `Se esperar ${daysToClose} dia${daysToClose > 1 ? 's' : ''} (fechamento dia ${closing}), a compra só vence em ${later.split('-').reverse().slice(0, 2).join('/')}.` });
    }
  }
  const fc = forecast(state, ym);
  const after = fc.projected - amountCents;
  const monthWord = ym === ymOf(state.today) ? 'este mês' : `o mês da fatura (${ym.slice(5)}/${ym.slice(2, 4)})`;
  if (after < 0) { bump(2); reasons.push({ tone: 'bad', text: `A previsão para ${monthWord} fica no vermelho: ${fmtMoney(after)}.` }); }
  else if (fc.income && after < fc.income * 0.08) { bump(1); reasons.push({ tone: 'warn', text: `Cabe, mas ${monthWord} termina com pouca folga: ${fmtMoney(after)}.` }); }
  else reasons.push({ tone: 'good', text: `A previsão para ${monthWord} continua no azul: ${fmtMoney(after)}.` });
  // metas de teto do mês
  for (const g of state.goals.filter((x) => x.month === ym && x.kind === 'teto')) {
    if (g.category && category && g.category !== category) continue;
    if (g.owner !== 'casal' && owner && owner !== 'casal' && g.owner !== owner) continue;
    if (g.category && !category) continue;
    const st = goalStatus(state, g);
    const newSpent = st.spent + amountCents;
    if (newSpent > st.limit) { bump(Math.max(1, level)); reasons.push({ tone: 'warn', text: `Estoura a meta “${g.title}” (${fmtMoney(newSpent)} de ${fmtMoney(st.limit)}).` }); }
    else if (newSpent / st.limit > 0.85) reasons.push({ tone: 'warn', text: `A meta “${g.title}” fica em ${Math.round((newSpent / st.limit) * 100)}%.` });
  }
  const jarsOpen = fun(state).jars.filter((j) => !j.doneAt);
  if (level === 0 && jarsOpen.length) {
    const j = jarsOpen[0];
    reasons.push({ tone: 'info', text: `Dica: o mesmo valor colocaria ${Math.min(100, Math.round((amountCents / j.targetCents) * 100))}% do cofrinho “${j.name}” mais perto.` });
  }
  const verdict = [
    { emoji: '🟢', title: 'Dá sim!', sub: 'Pode ir sem culpa.' },
    { emoji: '🟡', title: 'Dá, mas aperta', sub: 'Pensa mais um pouquinho.' },
    { emoji: '🔴', title: 'Melhor esperar', sub: 'Agora não é uma boa.' },
  ][level];
  return { level, verdict, reasons, ym, forecast: fc, cardInfo };
}
const fmtMoney = (c) => (c / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

// ---------------------------------------------------------------------------
// Assinaturas esquecidas
// ---------------------------------------------------------------------------
const STREAMING = /netflix|prime|amazon|disney|hbo|max|globoplay|paramount|star\+|apple tv|crunchyroll|deezer|spotify|youtube|tidal|mubi/;
export function subscriptionReview(state) {
  const ym = ymOf(state.today);
  const subs = state.transactions.filter((t) => t.kind === 'expense' && monthlyActiveIn(t, ym) && !t.masked);
  const streaming = subs.filter((t) => t.category === 'assinaturas' || STREAMING.test(norm(t.name)));
  const total = subs.reduce((s, t) => s + t.amountCents, 0);
  const suspects = subs.filter((t) => {
    const age = daysBetween(`${monthlyStartYm(t)}-01`, state.today);
    const lastOk = t.confirmedAt ? daysBetween(t.confirmedAt, state.today) : Infinity;
    return age >= 75 && lastOk > 90 && (t.category === 'assinaturas' || STREAMING.test(norm(t.name)));
  }).sort((a, b) => b.amountCents - a.amountCents);
  return { subs, streaming, total, suspects, streamingTotal: streaming.reduce((s, t) => s + t.amountCents, 0) };
}

// ---------------------------------------------------------------------------
// Calendário de calor
// ---------------------------------------------------------------------------
export function heatmap(state, ym) {
  const days = daysInMonth(ym);
  const byDay = new Map();
  for (const e of monthEntries(state, ym, 'expense')) byDay.set(budgetDate(e), (byDay.get(budgetDate(e)) || 0) + e.cents);
  const list = Array.from({ length: days }, (_, i) => {
    const d = `${ym}-${String(i + 1).padStart(2, '0')}`;
    return { date: d, cents: byDay.get(d) || 0, wd: weekday(d), future: d > state.today };
  });
  const vals = list.filter((x) => x.cents > 0).map((x) => x.cents).sort((a, b) => a - b);
  const q = (p) => vals.length ? vals[Math.min(vals.length - 1, Math.floor(p * vals.length))] : 0;
  const cuts = [q(0.25), q(0.5), q(0.75), q(0.92)];
  for (const x of list) x.lvl = x.cents <= 0 ? 0 : 1 + cuts.filter((c) => x.cents > c).length;
  // dia da semana mais caro (últimos 3 meses)
  const wdSum = Array(7).fill(0);
  const wdCount = Array(7).fill(0);
  for (let k = 0; k < 3; k++) {
    const m = addMonths(ym, -k);
    for (let i = 1; i <= daysInMonth(m); i++) {
      const d = `${m}-${String(i).padStart(2, '0')}`;
      if (d > state.today) continue;
      wdCount[weekday(d)]++;
    }
    for (const e of monthEntries(state, m, 'expense')) if (e.tx.type === 'variavel' && !isMonthly(e.tx) && budgetDate(e) <= state.today) wdSum[weekday(budgetDate(e))] += e.cents;
  }
  const avg = wdSum.map((s, i) => (wdCount[i] ? s / wdCount[i] : 0));
  const top = avg.indexOf(Math.max(...avg));
  const zeroDays = list.filter((x) => !x.future && x.cents === 0).length;
  return { list, firstWd: list[0].wd, avg, topWd: avg[top] > 0 ? top : null, zeroDays, max: vals[vals.length - 1] || 0 };
}

// ---------------------------------------------------------------------------
// Retrospectiva ("Suemari Wrapped")
// ---------------------------------------------------------------------------
export function wrapped(state, period) {
  const isYear = /^\d{4}$/.test(period);
  const months = isYear ? Array.from({ length: 12 }, (_, i) => `${period}-${String(i + 1).padStart(2, '0')}`) : [period];
  const inPeriod = (d) => months.includes(ymOf(d)) && d <= state.today;
  const entries = months.flatMap((m) => monthEntries(state, m)).filter((e) => budgetDate(e) <= state.today);
  const exp = entries.filter((e) => e.tx.kind === 'expense');
  const t = totals(entries);
  const prevPeriod = isYear ? String(Number(period) - 1) : addMonths(period, -1);
  const prevMonths = isYear ? Array.from({ length: 12 }, (_, i) => `${prevPeriod}-${String(i + 1).padStart(2, '0')}`) : [prevPeriod];
  const prevExp = prevMonths.flatMap((m) => monthEntries(state, m, 'expense')).reduce((s, e) => s + e.cents, 0);

  const cats = sumBy(exp, (e) => e.tx.category);
  const byPerson = state.users.map((u) => {
    const mine = exp.filter((e) => e.tx.owner === u.email);
    const top = sumBy(mine, (e) => e.tx.category)[0] || null;
    const created = state.transactions.filter((x) => x.createdBy === u.email && inPeriod(localDate(x.createdAt))).length;
    return { user: u, total: mine.reduce((s, e) => s + e.cents, 0), top, created };
  });
  const delivery = exp.filter((e) => e.tx.category === 'delivery' || /ifood|rappi|delivery/.test(norm(`${e.tx.name} ${e.tx.merchant}`)));
  const delWd = Array(7).fill(0);
  delivery.forEach((e) => delWd[weekday(e.date)]++);
  const delTopWd = delivery.length ? delWd.indexOf(Math.max(...delWd)) : null;
  const byDay = new Map();
  exp.forEach((e) => byDay.set(e.date, (byDay.get(e.date) || 0) + e.cents));
  const priciest = [...byDay.entries()].sort((a, b) => b[1] - a[1])[0] || null;
  const wdTotals = Array(7).fill(0);
  exp.filter((e) => e.tx.type === 'variavel').forEach((e) => { wdTotals[weekday(e.date)] += e.cents; });
  const topWd = wdTotals.some(Boolean) ? wdTotals.indexOf(Math.max(...wdTotals)) : null;
  const biggest = [...exp].sort((a, b) => b.cents - a.cents)[0] || null;
  const merchants = sumBy(exp.filter((e) => e.tx.merchant), (e) => e.tx.merchant)[0] || null;
  const ev = pointEvents(state).filter((e) => months.includes(e.ym));
  const pts = Object.fromEntries(state.users.map((u) => [u.email, ev.filter((e) => e.email === u.email).reduce((s, e) => s + e.pts, 0)]));
  const [a, b] = state.users.map((u) => u.email);
  const champion = pts[a] === pts[b] ? 'empate' : pts[a] > pts[b] ? a : b;
  const saved = fun(state).jars.flatMap((j) => j.deposits).filter((d) => inPeriod(d.date)).reduce((s, d) => s + d.amountCents, 0);
  const dreams = fun(state).jars.filter((j) => j.doneAt && inPeriod(j.doneAt));
  const zeroDays = (() => {
    let n = 0;
    for (const m of months) for (let i = 1; i <= daysInMonth(m); i++) { const d = `${m}-${String(i).padStart(2, '0')}`; if (d <= state.today && !byDay.has(d)) n++; }
    return n;
  })();
  const best = Math.max(...state.users.map((u) => streak(state, u.email).best || 0));
  return {
    period, isYear, months, t, count: entries.length, expCount: exp.length, prevExp, cats, byPerson, delivery: delivery.length,
    deliveryCents: delivery.reduce((s, e) => s + e.cents, 0), delTopWd, priciest, topWd, biggest, merchants, pts, champion, saved, dreams, zeroDays, best,
  };
}
