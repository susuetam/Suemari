// Patolino que comenta sozinho: dicas e avisos tirados dos dados do casal (sem IA, na hora).
import { monthEntries, goalStatus, monthBills, isMonthly } from './domain.js';
import { money, ymOf, addMonths, addDays, norm } from './fmt.js';

const pct = (x) => `${Math.round(x * 100)}%`;
const isDelivery = (tx) => tx.category === 'delivery' || /ifood|rappi|delivery|ze delivery|aiqfome/.test(norm(`${tx.name} ${tx.merchant || ''}`));

/** Lista de comentários do pato, do mais importante para o menos. Cada um: { tone, text, href? } */
export function patoTips(state) {
  const today = state.today;
  const ym = ymOf(today);
  const day = Number(today.slice(8));
  const out = [];
  const exp = (m) => monthEntries(state, m, 'expense').filter((e) => !e.tx.masked);

  // contas atrasadas / vencendo nos próximos 3 dias
  const bills = monthBills(state, ym).filter((b) => !b.paid && b.due);
  const late = bills.filter((b) => b.late);
  const soon = bills.filter((b) => !b.late && b.due <= addDays(today, 3));
  if (late.length) out.push({ tone: 'bad', w: 100, text: `Quack! ${late.length === 1 ? `${late[0].tx.name} está atrasada` : `${late.length} contas estão atrasadas`}. Bora resolver hoje?`, href: '/app/painel#bills-card' });
  if (soon.length) out.push({ tone: 'warn', w: 90, text: soon.length === 1 ? `${soon[0].tx.name} (${money(soon[0].cents)}) vence ${soon[0].due === today ? 'hoje' : soon[0].due === addDays(today, 1) ? 'amanhã' : `dia ${Number(soon[0].due.slice(8))}`}.` : `${soon.length} contas vencem nos próximos 3 dias, somando ${money(soon.reduce((s, b) => s + b.cents, 0))}.`, href: '/app/painel#bills-card' });

  // tetos perto do limite
  for (const g of state.goals.filter((x) => x.month === ym && x.kind === 'teto')) {
    const s = goalStatus(state, g);
    if (s.ratio > 1) out.push({ tone: 'bad', w: 85, text: `O teto “${g.title}” estourou: ${money(s.spent)} de ${money(s.limit)}.`, href: '/app/metas' });
    else if (s.ratio >= 0.8) out.push({ tone: 'warn', w: 80, text: `O teto “${g.title}” já está em ${pct(s.ratio)} e ainda faltam ${30 - day > 0 ? `${30 - day} dias` : 'alguns dias'} no mês.`, href: '/app/metas' });
  }

  // delivery na semana
  const week = exp(ym).concat(day < 7 ? exp(addMonths(ym, -1)) : []).filter((e) => e.date > addDays(today, -7) && e.date <= today && isDelivery(e.tx));
  if (week.length >= 3) out.push({ tone: 'warn', w: 60, text: `Vocês pediram delivery ${week.length} vezes nos últimos 7 dias (${money(week.reduce((s, e) => s + e.cents, 0))}). Que tal cozinhar juntos hoje?`, href: '/app/metas' });

  // categoria que mais cresceu em relação ao mesmo ponto do mês passado
  if (day >= 5) {
    const prev = addMonths(ym, -1);
    const cut = `${prev}-${String(day).padStart(2, '0')}`;
    const sum = (list) => list.reduce((m, e) => ((m[e.tx.category] = (m[e.tx.category] || 0) + e.cents), m), {});
    const now = sum(exp(ym).filter((e) => !isMonthly(e.tx)));
    const before = sum(exp(prev).filter((e) => !isMonthly(e.tx) && e.date <= cut));
    let best = null;
    for (const [cat, c] of Object.entries(now)) {
      const b = before[cat] || 0;
      if (c < 5000 || b < 3000) continue;
      const d = (c - b) / b;
      if (d > 0.3 && (!best || d > best.d)) best = { cat, d, c, b };
    }
    if (best) {
      const label = state.catalog.EXPENSE_CATEGORIES.find((c) => c.key === best.cat)?.label || best.cat;
      out.push({ tone: 'info', w: 55, text: `${label} subiu ${pct(best.d)} em relação ao mesmo ponto do mês passado (${money(best.c)} contra ${money(best.b)}).`, href: '/app/relatorios' });
    }
  }

  // gasto grande hoje
  const big = exp(ym).filter((e) => e.date === today && e.cents >= 50000).sort((a, b) => b.cents - a.cents)[0];
  if (big) out.push({ tone: 'info', w: 40, text: `Gasto grande hoje: ${big.tx.name}, ${money(big.cents)}. Tudo planejado, né?` });

  // desejo que os dois querem
  const wish = (state.fun?.wishes || []).find((w) => !w.boughtAt && state.users.every((u) => w.votes?.[u.email] === 'quero'));
  if (wish) out.push({ tone: 'good', w: 35, text: `Os dois querem ${wish.name}${wish.priceCents ? ` (${money(wish.priceCents)})` : ''}. ${wish.jarId ? 'O cofrinho já está rolando!' : 'Que tal abrir um cofrinho para ele?'}`, href: '/app/metas#desejos' });

  // dias sem gastos variáveis
  let calm = 0;
  for (let i = 0; i < 14; i++) {
    const d = addDays(today, -i);
    if (exp(ymOf(d)).some((e) => e.date === d && !isMonthly(e.tx) && e.tx.type !== 'fixo')) break;
    calm++;
  }
  if (calm >= 2) out.push({ tone: 'good', w: 30, text: `${calm} dias seguidos sem gastos do dia a dia. Orgulho de pato!` });

  if (!out.length) out.push({ tone: 'good', w: 0, text: 'Tudo tranquilo por aqui: contas em dia e nada fora do normal. Quack!' });
  return out.sort((a, b) => b.w - a.w).slice(0, 6);
}

/** Tetos que cruzaram 80% ou 100% entre dois momentos (antes e depois de um lançamento). */
export function budgetSnapshot(state) {
  const ym = ymOf(state.today);
  return Object.fromEntries(state.goals.filter((g) => g.kind === 'teto').map((g) => [g.id, { g, ratio: goalStatus(state, g).ratio }]));
}
export function budgetCrossings(before, after) {
  const out = [];
  for (const [id, a] of Object.entries(after)) {
    const b = before[id]?.ratio ?? 0;
    if (b <= 1 && a.ratio > 1) out.push({ level: 'estourou', g: a.g, ratio: a.ratio });
    else if (b < 0.8 && a.ratio >= 0.8) out.push({ level: 'atencao', g: a.g, ratio: a.ratio });
  }
  return out;
}
