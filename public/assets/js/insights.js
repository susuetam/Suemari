// Relatórios divertidos: calendário de calor, revisão de assinaturas e atalho da retrospectiva.
import { state, confirmSub, updateTx, we } from './store.js';
import { txIconHtml } from './brands.js';
import { esc, money, monthLabel, monthName, dateLabel, ymOf, addMonths } from './fmt.js';
import { toast, toastError, confirmDialog, sound } from './ui.js';
import { heatmap, subscriptionReview, WEEKDAYS } from './fun.js';
import { monthlyStartYm } from './domain.js';

export function heatCard(month) {
  const h = heatmap(state, month);
  const pad = (h.firstWd + 6) % 7; // semana começa na segunda
  const cells = [...Array(pad).fill(null), ...h.list];
  const wdShort = ['seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom'];
  return `<div class="card span-2 heat-card">
    <div class="card-head"><h3>🗓️ Calendário de gastos</h3><span class="tag">${esc(monthLabel(month))}</span></div>
    <div class="heat-wrap">
      <div class="heat">
        ${wdShort.map((d) => `<span class="heat-wd">${d}</span>`).join('')}
        ${cells.map((c, i) => (c ? `<span class="heat-day l${c.lvl} ${c.future ? 'future' : ''} ${c.date === state.today ? 'today' : ''}" style="--i:${i}" title="${esc(dateLabel(c.date, { weekday: true }))}: ${c.cents ? money(c.cents) : 'nada gasto 🎉'}"><b>${Number(c.date.slice(8))}</b>${c.cents ? `<small>${c.cents >= 100000 ? `${Math.round(c.cents / 100000)}k` : Math.round(c.cents / 100)}</small>` : ''}</span>` : '<span class="heat-pad"></span>')).join('')}
      </div>
      <div class="heat-side">
        <div class="heat-legend"><span>menos</span>${[0, 1, 2, 3, 4, 5].map((l) => `<i class="l${l}"></i>`).join('')}<span>mais</span></div>
        ${h.topWd != null ? `<div class="insight warn"><span>📅</span><p><b>${esc(WEEKDAYS[h.topWd][0].toUpperCase() + WEEKDAYS[h.topWd].slice(1))}</b> é o dia mais caro de vocês (média de ${money(Math.round(h.avg[h.topWd]))} em gastos variáveis nos últimos 3 meses).</p></div>` : ''}
        <div class="insight good"><span>🧘</span><p><b>${h.zeroDays}</b> dia${h.zeroDays === 1 ? '' : 's'} sem gastar nada ${month === ymOf(state.today) ? 'até agora' : 'no mês'}.</p></div>
        <div class="heat-wds">${[1, 2, 3, 4, 5, 6, 0].map((w) => { const mx = Math.max(...h.avg) || 1; return `<div><span>${WEEKDAYS[w].slice(0, 3)}</span><i style="width:${(h.avg[w] / mx) * 100}%"></i><b class="num">${money(Math.round(h.avg[w]))}</b></div>`; }).join('')}<p class="tiny muted">Média por dia da semana (gastos variáveis, últimos 3 meses)</p></div>
      </div>
    </div>
  </div>`;
}

export function subsReviewCard() {
  const r = subscriptionReview(state);
  if (!r.subs.length) return '';
  return `<div class="card span-2 subs-card">
    <div class="card-head"><h3>🕵️ Detetive de assinaturas</h3><span class="tag">${money(r.total)}/mês · ${money(r.total * 12)}/ano</span></div>
    ${r.streaming.length >= 3 ? `<div class="insight warn"><span>📺</span><p>${we('Vocês pagam', 'Você paga')} <b>${r.streaming.length} assinaturas/streamings</b> (${money(r.streamingTotal)}/mês). Será que usam todos?</p></div>` : ''}
    ${r.suspects.length ? `<p class="small muted" style="margin:.6rem 0">Essas estão rodando há um tempo e ninguém confirmou que ainda usa:</p>
      ${r.suspects.map((t) => `<div class="sub-suspect">
        <div><b>${txIconHtml(t, '')} ${esc(t.name)}</b><small class="muted">desde ${esc(monthLabel(monthlyStartYm(t)))} · ${money(t.amountCents)}/mês = ${money(t.amountCents * 12)}/ano</small></div>
        <div class="row" style="gap:.4rem"><button class="btn btn-soft btn-sm" data-sub-ok="${t.id}">✅ Ainda usamos</button><button class="btn btn-ghost btn-sm" data-sub-end="${t.id}">⊘ Cancelar</button></div>
      </div>`).join('')}`
    : '<div class="insight good"><span>🕵️</span><p>Nada suspeito: todas as assinaturas foram confirmadas nos últimos 3 meses.</p></div>'}
  </div>`;
}

export function wrappedCta(month) {
  const isPast = month < ymOf(state.today);
  const yr = month.slice(0, 4);
  return `<div class="wrapped-cta">
    <a class="wc-main" href="/app/retrospectiva?p=${month}"><span>✨</span><div><b>Retrospectiva de ${esc(monthName(month))}</b><small>${isPast ? 'Recordes, manias e o campeão do mês' : 'Parcial até hoje: recordes e manias'}</small></div><i>▶</i></a>
    <a class="wc-year" href="/app/retrospectiva?p=${yr}"><b>${yr}</b><small>retrospectiva do ano</small></a>
  </div>`;
}

export function bindInsights(el) {
  el.addEventListener('click', async (e) => {
    const ok = e.target.closest('[data-sub-ok]');
    if (ok) {
      try { await confirmSub(ok.dataset.subOk); sound('pop'); toast('Anotado! Pergunto de novo daqui a 3 meses. 🕵️', { emoji: '✅' }); } catch (err) { toastError(err); }
      return;
    }
    const end = e.target.closest('[data-sub-end]');
    if (end) {
      const tx = state.transactions.find((t) => t.id === end.dataset.subEnd);
      if (!tx) return;
      const last = ymOf(state.today) < monthlyStartYm(tx) ? monthlyStartYm(tx) : ymOf(state.today);
      if (!(await confirmDialog({ title: `Cancelar “${tx.name}”?`, message: `Ela continua em ${monthLabel(last)} e some a partir de ${monthLabel(addMonths(last, 1))}. Lembre de cancelar também no app/banco!`, confirm: 'Cancelar assinatura', emoji: '⊘' }))) return;
      try {
        await updateTx(tx.id, { endMonth: last });
        sound('tada');
        toast(`${tx.name} cancelada: ${money(tx.amountCents * 12)} a menos por ano! 🎉`, { emoji: '💸' });
      } catch (err) { toastError(err); }
    }
  });
}
