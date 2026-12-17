import { mountPage } from '../shell.js';
import { txIconHtml } from '../brands.js';
import { state, category, method, ownerInfo, we, isCouple } from '../store.js';
import { whenKey, monthEntries, totals, sumBy, allEntries, monthlyActiveIn, monthCents } from '../domain.js';
import { esc, money, pct, monthName, monthShort, monthLabel, addMonths } from '../fmt.js';
import { hbars, splitBar, groupedBars } from '../charts.js';
import { txRow } from '../txrow.js';
import { emptyState, modal } from '../ui.js';
import { avatarHtml, avatarText } from '../avatars.js';
import { heatCard, subsReviewCard, wrappedCta, bindInsights } from '../insights.js';

const PERSON_COLOR = { sue: 'var(--sue)', mari: 'var(--mari)', casal: 'var(--casal)' };

function story(month, t, prev, cats, prevCats) {
  if (!t.income && !t.expense) return `Ainda não há lançamentos em <b>${esc(monthLabel(month))}</b>. Que tal começar pelas receitas e contas fixas?`;
  const parts = [];
  parts.push(`Em ${esc(monthName(month))}, ${we('vocês receberam', 'você recebeu')} <b>${money(t.income)}</b> e ${we('gastaram', 'gastou')} <b>${money(t.expense)}</b>, ${t.balance >= 0 ? `sobrando <b>${money(t.balance)}</b> 💚` : `ficando <b>${money(-t.balance)}</b> no vermelho`}.`);
  if (prev.expense) {
    const d = (t.expense - prev.expense) / prev.expense;
    parts.push(Math.abs(d) < 0.02 ? 'Os gastos ficaram praticamente iguais aos do mês anterior.' : `Os gastos ${d > 0 ? 'subiram' : 'caíram'} <b>${pct(Math.abs(d))}</b> em relação a ${esc(monthName(addMonths(month, -1)))}${d < 0 ? we(' — mandaram bem!', ' — mandou bem!') : '.'}`);
  }
  if (cats[0]) parts.push(`A maior fatia foi <b>${esc(category('expense', cats[0].key).label)}</b> (${pct(cats[0].cents / t.expense)} das despesas).`);
  const prevMap = Object.fromEntries(prevCats.map((c) => [c.key, c.cents]));
  const jumps = cats.filter((c) => prevMap[c.key] && c.cents > prevMap[c.key] * 1.3 && c.cents - prevMap[c.key] > 5000).sort((a, b) => b.cents - prevMap[b.key] - (a.cents - prevMap[a.key]));
  if (jumps[0]) parts.push(`De olho em <b>${esc(category('expense', jumps[0].key).label)}</b>: ${money(jumps[0].cents - prevMap[jumps[0].key])} a mais que no mês passado.`);
  if (t.estimated) parts.push(`${money(t.estimated)} ainda são valores estimados.`);
  return parts.join(' ');
}

// Detalhe de uma categoria no mês: total, fatia, comparação, 6 meses, onde mais gastou e todos os lançamentos
function openCategory(key, month) {
  const cat = category('expense', key);
  const inCat = (m) => monthEntries(state, m).filter((e) => e.tx.kind === 'expense' && e.tx.category === key);
  const list = inCat(month).sort((a, b) => whenKey(b.date || b.tx.date, b.tx).localeCompare(whenKey(a.date || a.tx.date, a.tx)) || b.cents - a.cents);
  const total = list.reduce((s, e) => s + e.cents, 0);
  const monthExp = totals(monthEntries(state, month)).expense;
  const prevTotal = inCat(addMonths(month, -1)).reduce((s, e) => s + e.cents, 0);
  const d = prevTotal ? (total - prevTotal) / prevTotal : null;
  const hist = Array.from({ length: 6 }, (_, i) => addMonths(month, i - 5)).map((m) => ({ m, cents: inCat(m).reduce((s, e) => s + e.cents, 0) }));
  const hmax = Math.max(...hist.map((h) => h.cents), 1);
  const avg = Math.round(hist.slice(0, 5).reduce((s, h) => s + h.cents, 0) / Math.max(1, hist.slice(0, 5).filter((h) => h.cents).length));
  const places = sumBy(list, (e) => (e.tx.merchant || e.tx.name || '').trim()).filter((p) => p.key);
  const n = list.length;
  modal({
    title: `${cat.emoji || ''} ${cat.label}`,
    size: 'lg',
    body: `<div class="catd">
      <div class="catd-head">
        <div><span class="catd-total">${money(total)}</span>
          <small>${monthExp ? `${pct(total / monthExp)} das despesas de ${esc(monthName(month))}` : esc(monthLabel(month))} · ${n} ${n === 1 ? 'lançamento' : 'lançamentos'}</small></div>
        ${d == null ? (total ? '<span class="tag">novo este mês</span>' : '') : Math.abs(d) < 0.005 ? `<span class="tag">igual a ${esc(monthShort(addMonths(month, -1)))}</span>` : `<span class="delta ${d > 0 ? 'up-bad' : 'down-good'}">${d > 0 ? '▲' : '▼'} ${pct(Math.abs(d))} vs. ${esc(monthShort(addMonths(month, -1)))}</span>`}
      </div>
      <div class="catd-hist" role="img" aria-label="Gastos em ${esc(cat.label)} nos últimos 6 meses">
        ${hist.map((h) => `<div class="ch-col${h.m === month ? ' on' : ''}"><span class="ch-v">${h.cents ? money(h.cents).replace(/,\d\d$/, '') : ''}</span><i style="height:${Math.max(4, Math.round((h.cents / hmax) * 100))}%"></i><small>${esc(monthShort(h.m))}</small></div>`).join('')}
      </div>
      ${avg && total ? `<p class="small muted">Média dos meses anteriores: <b>${money(avg)}</b>${total > avg * 1.15 ? ' — este mês está acima.' : total < avg * 0.85 ? ' — este mês está abaixo. 👏' : ' — este mês está na média.'}</p>` : ''}
      ${places.length > 1 ? `<div class="catd-places"><b>Para onde foi</b><div>${places.slice(0, 4).map((p) => `<span class="tag">${esc(p.key)} <b>${money(p.cents)}</b></span>`).join('')}</div></div>` : ''}
      <div class="tx-list catd-list">${n ? list.map((e) => txRow(e.tx, e, { actions: false })).join('') : emptyState('🌵', 'Nada nesta categoria no mês')}</div>
    </div>`,
  });
}

function render(el, { month }) {
  const entries = monthEntries(state, month);
  const exp = entries.filter((e) => e.tx.kind === 'expense');
  const inc = entries.filter((e) => e.tx.kind === 'income');
  const t = totals(entries);
  const prevEntries = monthEntries(state, addMonths(month, -1));
  const prev = totals(prevEntries);
  const cats = sumBy(exp, (e) => e.tx.category);
  const prevCats = sumBy(prevEntries.filter((e) => e.tx.kind === 'expense'), (e) => e.tx.category);
  const prevMap = Object.fromEntries(prevCats.map((c) => [c.key, c.cents]));

  const months = Array.from({ length: 6 }, (_, i) => addMonths(month, i - 5));
  const series = months.map((m) => totals(monthEntries(state, m)));

  const byType = (list) => {
    const s = Object.fromEntries(sumBy(list, (e) => e.tx.type).map((x) => [x.key, x.cents]));
    return [{ label: '📌 Fixos', cents: s.fixo || 0, color: 'var(--ink)' }, { label: '🎲 Variáveis', cents: s.variavel || 0, color: '#8a8a86' }];
  };
  const byOwner = (list) => {
    const s = Object.fromEntries(sumBy(list, (e) => e.tx.owner).map((x) => [x.key, x.cents]));
    return [...state.users.map((u) => ({ label: `${avatarText(u.avatar)} ${u.name}`, cents: s[u.email] || 0, color: PERSON_COLOR[u.color] })), { label: '💞 Casal', cents: s.casal || 0, color: PERSON_COLOR.casal }];
  };
  const precision = (() => {
    const s = Object.fromEntries(sumBy(exp, (e) => e.tx.precision).map((x) => [x.key, x.cents]));
    return [{ label: '✅ Valor certo', cents: s.exato || 0, color: 'var(--ink)' }, { label: '≈ Estimado', cents: s.estimado || 0, color: '#e5a100' }];
  })();
  const methods = sumBy(exp, (e) => e.tx.paymentMethod).map((m) => ({ ...method(m.key), cents: m.cents }));
  const top = [...exp].sort((a, b) => b.cents - a.cents).slice(0, 5);

  const futureCredit = allEntries(state).filter((e) => e.tx.paymentMethod === 'credito' && !e.monthly && e.ym > month);
  const cardName = (k) => state.catalog.CARDS.find((c) => c.key === k) || { label: 'Cartão não informado', emoji: '💳' };
  const byCard = sumBy(exp.filter((e) => e.tx.paymentMethod === 'credito'), (e) => e.tx.card || 'nenhum')
    .map((c) => ({ label: cardName(c.key).label, emoji: cardName(c.key).emoji, cents: c.cents }));
  const subs = state.transactions.filter((t) => t.kind === 'expense' && monthlyActiveIn(t, month)).sort((a, b) => monthCents(b, month) - monthCents(a, month));
  const subsTotal = subs.reduce((x, t) => x + monthCents(t, month), 0);
  const futureTotal = futureCredit.reduce((s, e) => s + e.cents, 0);
  const futureByMonth = sumBy(futureCredit, (e) => e.ym).sort((a, b) => a.key.localeCompare(b.key)).slice(0, 6);
  const creditThis = exp.filter((e) => e.tx.paymentMethod === 'credito').reduce((s, e) => s + e.cents, 0);

  el.innerHTML = `
  ${wrappedCta(month)}
  <div class="grid cols-4" style="margin-bottom:1.1rem">
    <div class="card kpi"><span class="k-label"><i class="dot" style="background:var(--income)"></i>Receitas</span><span class="k-value num">${money(t.income)}</span><span class="k-foot">${inc.length} lançamento(s)</span></div>
    <div class="card kpi"><span class="k-label"><i class="dot" style="background:var(--expense)"></i>Despesas</span><span class="k-value num">${money(t.expense)}</span><span class="k-foot">${exp.length} lançamento(s)</span></div>
    <div class="card kpi dark"><span class="k-label">Saldo</span><span class="k-value num">${money(t.balance)}</span><span class="k-foot">${t.income ? `${pct(Math.max(0, t.savingsRate))} da renda guardada` : '—'}</span></div>
    <div class="card kpi"><span class="k-label">💳 Faturas do mês</span><span class="k-value num">${money(creditThis)}</span><span class="k-foot">${money(futureTotal)} em parcelas futuras${subsTotal ? ` + ${money(subsTotal)}/mês de assinaturas` : ''}</span></div>
  </div>

  <div class="card" style="margin-bottom:1.1rem"><div class="card-head"><h3>📖 ${we('Resumo do casal', 'Resumo do mês')}</h3></div><p class="story">${story(month, t, prev, cats, prevCats)}</p></div>

  <div class="grid cols-2">
    <div class="card span-2">
      <div class="card-head"><h3>📅 Comparativo mensal</h3><span class="tag">últimos 6 meses</span></div>
      <div id="monthly"></div>
      <details class="table-view"><summary>Ver como tabela</summary>
        <table class="tbl"><thead><tr><th>Mês</th><th class="r">Receitas</th><th class="r">Despesas</th><th class="r">Saldo</th></tr></thead>
        <tbody>${months.map((m, i) => `<tr><td>${esc(monthLabel(m))}</td><td class="r">${money(series[i].income)}</td><td class="r">${money(series[i].expense)}</td><td class="r">${money(series[i].balance)}</td></tr>`).join('')}</tbody></table>
      </details>
    </div>

    <div class="card">
      <div class="card-head"><h3>🍰 Gastos por categoria</h3></div>
      <p class="small muted cat-hint">Toque numa categoria para ver os gastos dela.</p>
      ${hbars(cats.map((c) => ({ ...category('expense', c.key), cents: c.cents })), { total: t.expense, pick: 'Ver gastos de' })}
    </div>

    <div class="card">
      <div class="card-head"><h3>↕️ Categorias vs. mês passado</h3></div>
      ${cats.length || prevCats.length ? `<table class="tbl cmp-tbl"><thead><tr><th>Categoria</th><th class="r">${esc(monthShort(month))}</th><th class="r">${esc(monthShort(addMonths(month, -1)))}</th><th class="r">Variação</th></tr></thead><tbody>
        ${[...new Set([...cats.map((c) => c.key), ...prevCats.map((c) => c.key)])].map((k) => {
          const now = cats.find((c) => c.key === k)?.cents || 0;
          const before = prevMap[k] || 0;
          const d = before ? (now - before) / before : null;
          return `<tr><td>${category('expense', k).emoji} ${esc(category('expense', k).label)}</td><td class="r">${money(now)}</td><td class="r muted">${money(before)}</td>
            <td class="r">${d == null ? '<span class="tag">novo</span>' : `<span class="delta ${d > 0 ? 'up-bad' : 'down-good'}">${d > 0 ? '▲' : '▼'} ${pct(Math.abs(d))}</span>`}</td></tr>`;
        }).join('')}</tbody></table>` : '<p class="muted small">Sem dados para comparar.</p>'}
    </div>

    <div class="card">
      <div class="card-head"><h3>📌 Fixo vs. variável</h3></div>
      <p class="small muted" style="margin-bottom:.5rem">Despesas</p>${splitBar(byType(exp))}
      <p class="small muted" style="margin:1.1rem 0 .5rem">Receitas</p>${splitBar(byType(inc).map((p, i) => ({ ...p, color: i === 0 ? 'var(--income)' : '#b4a6f0' })))}
    </div>

    ${isCouple() ? `<div class="card">
      <div class="card-head"><h3>👫 Quem gastou o quê</h3></div>
      <p class="small muted" style="margin-bottom:.5rem">Despesas por pessoa</p>${splitBar(byOwner(exp))}
      <p class="small muted" style="margin:1.1rem 0 .5rem">Receitas por pessoa</p>${splitBar(byOwner(inc))}
    </div>` : ''}

    <div class="card">
      <div class="card-head"><h3>💳 Métodos de pagamento</h3></div>
      ${hbars(methods, { total: t.expense, color: 'var(--bar-2)' })}
    </div>

    <div class="card">
      <div class="card-head"><h3>💳 Faturas por cartão</h3><span class="tag">${esc(monthLabel(month))}</span></div>
      ${hbars(byCard, { total: creditThis, color: 'var(--bar-2)', empty: 'Nenhuma compra no crédito neste mês.' })}
      <p class="tiny muted" style="margin-top:.6rem">Soma das parcelas e assinaturas que caem na fatura deste mês.</p>
    </div>

    <div class="card">
      <div class="card-head"><h3>🔁 Cobranças mensais</h3><span class="tag">${subs.length} ${subs.length === 1 ? 'ativa' : 'ativas'} · ${money(subsTotal)}/mês</span></div>
      ${subs.length ? `<table class="tbl subs-tbl"><tbody>${subs.map((t) => `<tr><td>${txIconHtml(t, '')} ${esc(t.name)}</td><td class="muted">${t.autoDay
        ? `🔄 ${esc(method(t.paymentMethod).label)} · dia ${t.autoDay}`
        : `${cardName(t.card).emoji} ${esc(cardName(t.card).label)} · dia ${Number(t.cardDueDate.slice(8))}`}</td><td class="r"><b>${money(monthCents(t, month))}</b></td></tr>`).join('')}</tbody></table>
        <p class="tiny muted" style="margin-top:.6rem">Num ano, isso dá <b>${money(subsTotal * 12)}</b>. Para cancelar uma, use o botão ⊘ no Histórico.</p>`
      : '<p class="muted small">Nenhuma cobrança mensal ativa neste mês. Cadastre com Pix automático, débito automático ou assinatura mensal no cartão.</p>'}
    </div>

    <div class="card">
      <div class="card-head"><h3>🎯 Certo vs. estimado</h3></div>
      ${splitBar(precision)}
      <p class="small muted" style="margin-top:.8rem">Valores estimados são previsões (ex.: conta de luz antes de chegar). Ajuste quando souber o valor certo.</p>
      ${futureByMonth.length ? `<div class="card-head" style="margin-top:1.4rem;margin-bottom:.6rem"><h3>🔮 Parcelas futuras do cartão</h3></div>
        ${hbars(futureByMonth.map((m) => ({ label: monthLabel(m.key), emoji: '🗓️', cents: m.cents })), { total: futureTotal, color: 'var(--bar-2)' })}` : ''}
    </div>

    ${heatCard(month)}

    ${subsReviewCard()}

    <div class="card span-2">
      <div class="card-head"><h3>🔥 Os 5 maiores gastos do mês</h3></div>
      <div class="tx-list">${top.length ? top.map((e) => txRow(e.tx, e, { actions: false })).join('') : emptyState('🌵', 'Sem gastos neste mês')}</div>
    </div>
  </div>`;

  groupedBars(el.querySelector('#monthly'), months.map(monthShort), [
    { name: 'Receitas', color: 'var(--income)', values: series.map((s) => s.income) },
    { name: 'Despesas', color: 'var(--expense)', values: series.map((s) => s.expense) },
  ], { highlight: 5 });
  void ownerInfo;
}

mountPage({
  page: 'relatorios',
  title: 'Relatórios',
  monthPicker: true,
  sub: ({ month }) => `Raio-X financeiro de ${monthLabel(month)}`,
  render(el, ctx) {
    render(el, ctx);
    el.dataset.month = ctx.month;
    if (el.dataset.bound) return;
    el.dataset.bound = '1';
    bindInsights(el);
    el.addEventListener('click', (e) => {
      const b = e.target.closest('.hbars-pick [data-pick]');
      if (b) openCategory(b.dataset.pick, el.dataset.month);
    });
  },
});
