// Calendário de contas: o mês inteiro com os vencimentos marcados em cada dia (contas + faturas de cartão).
import { state, category } from './store.js';
import { txIconHtml } from './brands.js';
import { cardInvoices, cardKeys } from './domain.js';
import { esc, money, daysInMonth, dateLabel } from './fmt.js';

const WD = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];
let picked = null;

export const billsView = () => { try { return localStorage.getItem('suemari:billsView') || 'lista'; } catch { return 'lista'; } };
export const setBillsView = (v) => { try { localStorage.setItem('suemari:billsView', v); } catch { /* ok */ } };

/** Itens do calendário: contas do mês + faturas de cartão com valor. */
function items(month, bills) {
  const out = bills.filter((b) => b.due && b.due.slice(0, 7) === month).map((b) => ({
    day: b.due, name: b.tx.name, cents: b.cents, emoji: category('expense', b.tx.category).emoji, icon: txIconHtml(b.tx, ''),
    st: b.paid ? 'paid' : b.late ? 'late' : 'due',
  }));
  for (const key of cardKeys(state)) {
    const inv = cardInvoices(state, key, month, 1)[0];
    if (!inv || !inv.total || inv.due.slice(0, 7) !== month) continue;
    const label = state.catalog.CARDS.find((c) => c.key === key)?.label || key;
    out.push({ day: inv.due, name: `Fatura ${label}`, cents: inv.paid ? inv.total : inv.remaining || inv.total, emoji: '💳', st: inv.paid || inv.status === 'quitada' ? 'paid' : inv.status === 'atrasada' ? 'late' : 'due', card: true });
  }
  return out;
}

export function billCalendar(month, bills) {
  const list = items(month, bills);
  const byDay = {};
  for (const it of list) (byDay[it.day] ||= []).push(it);
  const n = daysInMonth(month);
  const first = new Date(`${month}-01T12:00:00Z`).getUTCDay();
  if (picked && picked.slice(0, 7) !== month) picked = null;
  const sel = picked || (state.today.slice(0, 7) === month ? state.today : null);
  const cells = [];
  for (let i = 0; i < first; i++) cells.push('<span class="bc-cell empty" aria-hidden="true"></span>');
  for (let d = 1; d <= n; d++) {
    const iso = `${month}-${String(d).padStart(2, '0')}`;
    const its = byDay[iso] || [];
    const total = its.reduce((s, x) => s + x.cents, 0);
    const worst = its.some((x) => x.st === 'late') ? 'late' : its.some((x) => x.st === 'due') ? 'due' : its.length ? 'paid' : '';
    cells.push(`<button type="button" class="bc-cell ${worst} ${iso === state.today ? 'today' : ''} ${iso === sel ? 'sel' : ''}" data-calday="${iso}" aria-label="${d}${its.length ? `: ${its.length} conta(s), ${money(total)}` : ''}">
      <b>${d}</b>${its.length ? `<i class="bc-dots">${its.slice(0, 3).map((x) => `<s class="${x.st}"></s>`).join('')}</i><small class="num">${total >= 100000 ? `${Math.round(total / 100000)}k` : Math.round(total / 100)}</small>` : ''}
    </button>`);
  }
  const dayItems = sel ? byDay[sel] || [] : [];
  const pend = list.filter((x) => x.st !== 'paid').reduce((s, x) => s + x.cents, 0);
  return `<div class="bill-cal">
    <div class="bc-legend tiny"><span><s class="due"></s>a pagar</span><span><s class="late"></s>atrasada</span><span><s class="paid"></s>paga</span><span class="bc-sum">Falta pagar <b class="num">${money(pend)}</b></span></div>
    <div class="bc-grid" role="grid">${WD.map((w) => `<span class="bc-wd" aria-hidden="true">${w}</span>`).join('')}${cells.join('')}</div>
    <div class="bc-day" aria-live="polite">${sel ? `<b>${esc(dateLabel(sel, { weekday: true }))}</b>${dayItems.length
      ? dayItems.map((x) => `<div class="bc-item ${x.st}"><span>${x.icon || esc(x.emoji)} ${esc(x.name)}</span><span class="num">${money(x.cents)}<small>${x.st === 'paid' ? 'paga' : x.st === 'late' ? 'atrasada' : 'a pagar'}</small></span></div>`).join('')
      : '<p class="small muted">Nenhuma conta vence neste dia.</p>'}` : '<p class="small muted">Toque num dia para ver as contas.</p>'}</div>
  </div>`;
}

export function pickDay(iso) { picked = iso; }
