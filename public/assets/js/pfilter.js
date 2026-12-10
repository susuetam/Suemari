// Busca e filtros do Painel (cards de Contas e de Lançamentos do mês).
// Funções puras, sem DOM e sem `state`: tudo o que precisam vem por parâmetro.
import { norm, parseMoney, addDays } from './fmt.js';

export { norm };

/** Filtros dos lançamentos do mês (valores vazios = sem filtro). */
export const EMPTY_TX = { q: '', category: '', type: '', owner: '', method: '', card: '', status: '', precision: '', min: '', max: '', from: '', to: '' };
/** Filtros das contas do mês. status: '' | 'pagas' | 'apagar' | 'atrasadas' | 'semana' */
export const EMPTY_BILL = { q: '', status: '', category: '', type: '' };

/** Quantos filtros (fora a busca por texto) estão ligados. A data (from/to) conta como UM filtro. */
export function countActive(f) {
  const n = Object.keys(f).filter((k) => k !== 'q' && k !== 'from' && k !== 'to' && String(f[k] ?? '').trim()).length;
  return n + (String(f.from ?? '').trim() || String(f.to ?? '').trim() ? 1 : 0);
}

/** Tem busca ou algum filtro ligado? */
export const isFiltering = (f) => !!norm(f.q) || countActive(f) > 0;

/** Todas as palavras da busca precisam aparecer (sem acento e sem maiúsculas). */
function matchWords(q, text) {
  const words = norm(q).split(/\s+/).filter(Boolean);
  if (!words.length) return true;
  const hay = norm(text);
  return words.every((w) => hay.includes(w));
}

/**
 * Um lançamento do mês passa nos filtros?
 * entry = { tx, cents, ... } (como monthEntries devolve).
 * ctx = { category(kind, key) → {label}, ownerName(owner) → string }
 * Data (f.from / f.to, 'YYYY-MM-DD'): usa a data de orçamento do lançamento, `entry.bdate || entry.date`
 * (a mesma de budgetDate() em domain.js, que o Painel usa para ordenar e agrupar a lista; as
 * entradas já ordenadas do Painel trazem `date: budgetDate(e)`, e `bdate || date` dá o mesmo dia).
 * Se from > to, os dois são ordenados; só um preenchido = sem limite do outro lado.
 */
export function txMatches(entry, f, ctx = {}) {
  const { tx, cents } = entry;
  let lo = f.from || '', hi = f.to || '';
  if (lo && hi && lo > hi) [lo, hi] = [hi, lo];
  if (lo || hi) {
    const d = entry.bdate || entry.date || '';
    if (lo && d < lo) return false;
    if (hi && d > hi) return false;
  }
  if (f.category && tx.category !== f.category) return false;
  if (f.type && tx.type !== f.type) return false;
  if (f.owner && tx.owner !== f.owner) return false;
  if (f.method && tx.paymentMethod !== f.method) return false;
  if (f.card === 'mensal' && tx.recurrence !== 'mensal') return false;
  if (f.card && f.card !== 'mensal' && tx.card !== f.card) return false;
  if (f.status && (tx.kind !== 'expense' || tx.status !== f.status)) return false;
  if (f.precision && tx.precision !== f.precision) return false;
  const min = parseMoney(f.min);
  const max = parseMoney(f.max);
  if (Number.isFinite(min) && cents < min) return false;
  if (Number.isFinite(max) && cents > max) return false;
  if (norm(f.q)) {
    const cat = ctx.category ? ctx.category(tx.kind, tx.category)?.label : '';
    const who = ctx.ownerName ? ctx.ownerName(tx.owner) : '';
    if (!matchWords(f.q, `${tx.name || ''} ${tx.merchant || ''} ${tx.description || ''} ${cat || ''} ${who || ''}`)) return false;
  }
  return true;
}

/**
 * Quantos lançamentos há em cada dia, passando em todos os filtros MENOS a data.
 * Devolve { 'YYYY-MM-DD': n } (só dias com lançamentos). Alimenta o mini calendário.
 */
export function dayCounts(entries, f, ctx = {}) {
  const g = { ...f, from: '', to: '' };
  const out = {};
  for (const e of entries) {
    if (!txMatches(e, g, ctx)) continue;
    const d = e.bdate || e.date;
    if (d) out[d] = (out[d] || 0) + 1;
  }
  return out;
}

/**
 * Uma conta do mês passa nos filtros?
 * bill = item de monthBills ({ tx, entry, cents, paid, late, dueToday, confirm, due, ... }).
 * "Vencem em 7 dias" segue a regra das ações em lote do Painel: a pagar, sem estar
 * atrasada, vencendo hoje ou já descontada, com vencimento até hoje + 7.
 */
export function billMatches(bill, f, { today } = {}) {
  const { tx } = bill;
  if (f.category && tx.category !== f.category) return false;
  if (f.type && tx.type !== f.type) return false;
  switch (f.status) {
    case 'pagas': if (!bill.paid) return false; break;
    case 'apagar': if (bill.paid) return false; break;
    case 'atrasadas': if (bill.paid || !bill.late) return false; break;
    case 'semana':
      if (bill.paid || bill.late || bill.dueToday || bill.confirm || !bill.due || !today || bill.due > addDays(today, 7)) return false;
      break;
    default: break;
  }
  if (norm(f.q) && !matchWords(f.q, `${tx.name || ''} ${tx.merchant || ''}`)) return false;
  return true;
}
