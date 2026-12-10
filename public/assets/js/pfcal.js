// Mini calendário do filtro por data dos Lançamentos (HTML puro, sem state nem DOM).
// Mesma ordem de dias da semana do calendário de contas (billcal.js), com as classes pf-cal*.
import { esc, monthName, daysInMonth } from './fmt.js';

const WD = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];

/**
 * month 'YYYY-MM'; counts { iso: n } (dayCounts); from/to = seleção; today = 'YYYY-MM-DD'.
 * Cada dia é um botão [data-pfday]; extremos = .edge, meio do intervalo = .mid.
 */
export function pfCalHtml({ month, counts = {}, from = '', to = '', today = '' }) {
  let lo = from || '', hi = to || '';
  if (lo && hi && lo > hi) [lo, hi] = [hi, lo];
  if (!lo) lo = hi; if (!hi) hi = lo;
  const [y] = month.split('-');
  const name = monthName(month);
  const n = daysInMonth(month);
  const first = new Date(`${month}-01T12:00:00Z`).getUTCDay();
  const cells = [];
  for (let i = 0; i < first; i++) cells.push('<span class="pf-cal-cell empty" aria-hidden="true"></span>');
  for (let d = 1; d <= n; d++) {
    const iso = `${month}-${String(d).padStart(2, '0')}`;
    const c = counts[iso] || 0;
    const on = !!lo && iso >= lo && iso <= hi;
    const edge = on && (iso === lo || iso === hi);
    const cls = ['pf-cal-cell', c ? 'has' : '', on ? (edge ? 'on edge' : 'on mid') : '', iso === today ? 'today' : ''].filter(Boolean).join(' ');
    const label = `${d} de ${name}, ${c ? `${c} ${c === 1 ? 'lançamento' : 'lançamentos'}` : 'sem lançamentos'}`;
    cells.push(`<button type="button" class="${cls}" data-pfday="${iso}" aria-label="${esc(label)}" aria-pressed="${on ? 'true' : 'false'}"><b>${d}</b>${c ? `<small class="num">${c}</small>` : ''}</button>`);
  }
  return `<div class="pf-cal" data-pf-cal>
    <div class="pf-cal-head"><b>${esc(name)} ${esc(y)}</b>${lo ? '<button type="button" class="link-clear" data-pf-dateclear>Limpar datas</button>' : ''}</div>
    <div class="pf-cal-grid">${WD.map((w) => `<span class="pf-cal-wd" aria-hidden="true">${w}</span>`).join('')}${cells.join('')}</div>
  </div>`;
}
