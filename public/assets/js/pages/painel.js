import { mountPage } from '../shell.js';
import { txIconHtml } from '../brands.js';
import { state, partner, category, method, ownerInfo, createTxBulk, currentMonth, isCouple, bulkTx } from '../store.js';
import { whenKey, monthEntries, budgetDate, cardSplit, totals, sumBy, scoreboard, streak, goalStatus, monthBills, fixedToCopy, level } from '../domain.js';
import { esc, money, pct, parseMoney, monthName, addMonths, ymOf, sameDayIn, dayNum, monShort, dateLabel } from '../fmt.js';
import { $, countUp, emptyState, toast, toastError, confetti, confirmDialog } from '../ui.js';
import { txDayList, txRow, bindTxActions, togglePay } from '../txrow.js';
import { mountBulkSelect, selectButtonHtml } from '../bulksel.js';
import { openTxForm } from '../txform.js';
import { openIncomeDetail, openExpenseDetail, openBalanceDetail } from '../kpidetail.js';
import { hbars } from '../charts.js';
import { avatarHtml, avatarText } from '../avatars.js';
import { ICON } from '../icons.js';
import { billCalendar, billsView, setBillsView, pickDay } from '../billcal.js';
import { swapKeepScroll, revealIn, collapseFrom } from '../listanim.js';
import { EMPTY_TX, EMPTY_BILL, txMatches, billMatches, countActive, isFiltering, dayCounts } from '../pfilter.js';
import { pfCalHtml } from '../pfcal.js';
import { petCard, forecastCard, splitCard, muralCard, betBanner, bindWidgets, celebrateBet } from '../widgets.js';

const TIPS = [
  ['🍳', 'Que tal um duelo “quem pede menos iFood” este mês? Crie em Metas.'],
  ['📌', 'Cadastre os gastos fixos uma vez e repita todo mês com um clique.'],
  ['≈', 'Não sabe o valor exato da conta de luz? Lance como estimado e ajuste depois.'],
  ['⏰', 'Marcar contas como pagas até o vencimento vale +5 pontos.'],
  ['💳', 'Parcelou no cartão? As parcelas aparecem certinhas no mês de cada fatura.'],
  ['🔥', 'Registre algo todo dia e mantenha sua ofensiva acesa.'],
  ['🐷', 'Uma meta de economia do mês dá +40 pontos para cada um quando batida.'],
  ['⌨️', 'Atalhos: N abre um novo gasto, R uma nova receita.'],
];

/** Modo Casal com convite pendente: lembra de chamar a outra pessoa. */
function inviteBanner() {
  const inv = state.space?.invite;
  if (isCouple() || state.space?.mode !== 'casal') return '';
  return `<div class="banner invite-banner" style="margin-bottom:1.1rem">
    <p>💞 ${inv ? `Convite enviado para <b>${esc(inv.email)}</b>. Assim que a pessoa criar a conta, vocês passam a ver tudo juntos.` : 'Você escolheu o modo Casal, mas ainda não convidou ninguém.'}</p>
    <a class="btn btn-sm btn-primary" href="/app/ajustes#espaco">${inv ? 'Gerar novo link' : 'Convidar agora'}</a></div>`;
}

/** Placar no modo Solo: só os seus pontos, nível e ofensiva. */
function soloScore(month, myS, st, lvl) {
  const next = lvl.next;
  const pct = next ? Math.min(100, Math.round(((myS.total - lvl.min) / (next - lvl.min)) * 100)) : 100;
  return `<div class="card card-dark solo-score">
        <div class="card-head"><h3>🏆 Seus pontos em ${esc(monthName(month))}</h3><a href="/app/placar?m=${month}" style="color:#b8b8b3">Detalhes →</a></div>
        <div class="ss-main"><span class="avatar lg ${state.me.color}">${avatarHtml(state.me.avatar)}</span>
          <div><b class="ss-pts num">${myS.month}<small> pts</small></b><span class="small" style="color:#b8b8b3">${myS.total} no total · ${lvl.emoji} ${esc(lvl.name)}</span></div></div>
        <div class="ss-bar" role="img" aria-label="${pct}% até o próximo nível"><i style="width:${pct}%"></i></div>
        <div class="row" style="justify-content:space-between;margin-top:.8rem;flex-wrap:wrap">
          <span class="streak ${st.current ? '' : 'cold'}">🔥 ${st.current} ${st.current === 1 ? 'dia seguido' : 'dias seguidos'}${st.today ? '' : st.current ? ' — registre hoje!' : ''}</span>
          <span class="small" style="color:#b8b8b3">${next ? `faltam ${next - myS.total} pts para subir` : 'nível máximo!'}</span>
        </div>
      </div>`;
}

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite';
}

function render(el, { month, quiet = false }) {
  const entries = monthEntries(state, month);
  const t = totals(entries);
  const prev = totals(monthEntries(state, addMonths(month, -1)));
  const me = state.me;
  const couple = isCouple();
  const other = partner() || me;
  const sb = scoreboard(state, month);
  const myS = sb[me.email], otS = couple ? sb[other.email] : { month: 0, total: 0 };
  const st = streak(state, me.email);
  if (recentMonth !== month) { recentMonth = month; recentLimit = 5; billsOpen = false; Object.assign(txF, EMPTY_TX); Object.assign(billF, EMPTY_BILL); }
  const bills = monthBills(state, month);
  const billsShown = bills.filter((b) => billMatches(b, billF, { today: state.today }));
  const billsFiltering = isFiltering(billF);
  const paidCount = bills.filter((b) => b.paid).length;
  const lateCount = bills.filter((b) => b.late).length;
  const billsCents = bills.reduce((x, b) => x + b.cents, 0);
  const paidCents = bills.filter((b) => b.paid).reduce((x, b) => x + b.cents, 0);
  lastBills = billsShown;
  const goals = state.goals.filter((g) => g.month === month);
  const isCurrent = month === ymOf(state.today);
  const toCopy = fixedToCopy(state, addMonths(month, -1), month);
  const hasAny = state.transactions.length > 0;

  const sp = cardSplit(state, month);
  const cardCents = sp.pending; // o que ainda falta pagar nos cartões (adiantamentos já abatidos)
  const offCents = t.expense - cardCents; // fora do cartão + o que já foi adiantado
  const expDelta = prev.expense ? (t.expense - prev.expense) / prev.expense : null;
  const lead = !couple || myS.month === otS.month ? null : myS.month > otS.month ? me : other;
  const totalPts = myS.month + otS.month;
  const lvl = level(myS.total);

  const view = txView(month);
  const { sorted, nExp, nInc, shown, recent } = view;
  const cats = sumBy(entries.filter((e) => e.tx.kind === 'expense'), (e) => e.tx.category).slice(0, 5)
    .map((c) => ({ ...category('expense', c.key), cents: c.cents }));
  const tip = TIPS[(Number(state.today.slice(8)) + state.transactions.length) % TIPS.length];

  el.innerHTML = `
  ${!hasAny ? `<div class="card" style="margin-bottom:1.1rem;display:grid;gap:1rem;grid-template-columns:auto 1fr;align-items:center">
      <div style="font-size:3rem">👋</div>
      <div class="stack" style="gap:.6rem">
        <h2 style="font-size:1.3rem">Boas-vindas ao Suemari, ${esc(me.name)}!</h2>
        <p class="muted">Comece cadastrando as receitas e os gastos fixos do mês (aluguel, contas, assinaturas). Depois é só ir lançando o dia a dia: cada registro vale pontos${couple ? ' no placar' : ' e sobe o seu nível'}.</p>
        ${Object.keys(state.cards || {}).length ? '' : '<p class="small muted">💳 Usa cartão de crédito? Cadastre em <a href="/app/cartoes">Cartões</a> para as parcelas caírem na fatura certa.</p>'}
        <div class="row" style="flex-wrap:wrap"><button class="btn btn-lime" data-new="income">💰 Cadastrar uma receita</button><button class="btn btn-primary" data-new="expense">💸 Cadastrar um gasto</button></div>
      </div></div>` : ''}

  ${inviteBanner()}
  ${betBanner(month)}
  ${wrappedBanner(month)}
  ${toCopy.length ? `<div class="banner" style="margin-bottom:1.1rem">
      <p>📌 Você tem <b>${toCopy.length} ${toCopy.length === 1 ? 'lançamento fixo' : 'lançamentos fixos'}</b> de ${esc(monthName(addMonths(month, -1)))} que ainda não estão em ${esc(monthName(month))}.</p>
      <button class="btn btn-primary btn-sm" data-copy-fixed>Lançar fixos em ${esc(monthName(month))}</button>
    </div>` : ''}

  <div class="grid main-side">
    <div class="stack">
      <div class="grid cols-4 kpis">
        <button type="button" class="card kpi kpi-btn" data-kpi="income" aria-label="Ver as receitas de ${esc(monthName(month))} em detalhe"><span class="k-label"><i class="dot" style="background:var(--income)"></i>Receitas<span class="k-more" aria-hidden="true">›</span></span><span class="k-value num" data-count="${t.income}">${money(t.income)}</span><span class="k-foot">${prev.income ? `<span class="nw">mês passado:</span> <span class="nw">${money(prev.income)}</span>` : 'no mês'}</span></button>
        <button type="button" class="card kpi kpi-btn" data-kpi="expense" aria-label="Ver as despesas de ${esc(monthName(month))} em detalhe, com os cartões"><span class="k-label"><i class="dot" style="background:var(--expense)"></i>Despesas<span class="k-more" aria-hidden="true">›</span></span><span class="k-value num" data-count="${offCents}">${money(offCents)}</span>
          ${cardCents ? `<span class="k-sum ks-rows"><span class="ks-row"><span>💳 no cartão</span><span>+${money(cardCents)}</span></span><span class="ks-row ks-tot"><span>total</span><b>${money(t.expense)}</b></span></span>` : `<span class="k-sum">${sp.bought ? '💳 cartões já pagos' : 'sem compras no cartão'}</span>`}${sp.paid ? `<span class="k-sum k-adv">⚡ ${money(sp.paid)} do cartão já adiantado</span>` : ''}
          <span class="k-foot">${expDelta == null ? (t.estimated ? `${money(t.estimated)} estimados` : 'no mês') : `<span class="delta ${expDelta > 0 ? 'up-bad' : 'down-good'}">${expDelta > 0 ? '▲' : '▼'} ${pct(Math.abs(expDelta))}</span> <span class="nw">vs. mês passado</span>`}</span></button>
        <button type="button" class="card kpi kpi-btn dark" data-kpi="balance" aria-label="Ver o saldo de ${esc(monthName(month))} em detalhe, com e sem os cartões"><span class="k-label">Saldo do mês<span class="k-more" aria-hidden="true">›</span></span><span class="k-value num" data-count="${t.income - offCents}">${money(t.income - offCents)}</span>
          ${cardCents ? `<span class="k-sum">com 💳 cartões: <b>${money(t.balance)}</b></span>` : ''}
          <span class="k-foot">${t.balance >= 0 ? 'no azul 💚' : 'no vermelho — bora ajustar'}</span></button>
        <div class="card kpi"><span class="k-label">Economizado</span><span class="k-value num">${t.income ? pct(Math.max(0, t.savingsRate)) : '—'}</span><span class="k-foot">da renda do mês</span></div>
      </div>

      <div class="card" id="bills-card">
        <div class="card-head bills-head"><div class="bh-l"><h3>📌 Contas de ${esc(monthName(month))}</h3><span class="tag">${bills.length ? `${paidCount} de ${bills.length} pagas` : 'nenhuma'}</span></div>
          <div class="bills-head-r"><div class="view-toggle" role="tablist" aria-label="Ver contas como"><button type="button" role="tab" data-bview="lista" aria-selected="${billsView() === 'lista'}" title="Lista">☰</button><button type="button" role="tab" data-bview="calendario" aria-selected="${billsView() === 'calendario'}" title="Calendário">📅</button></div></div></div>
        ${bills.length ? billBarHtml(month, bills, billsShown) : ''}
        ${billsBulk(billsShown, month)}
        ${billsView() === 'calendario' ? billCalendar(month, billsShown) : bills.length ? `
          ${paidCount === bills.length ? `<div class="all-paid">🎉 Todas as contas do mês pagas! ${couple ? 'Vocês arrasam.' : 'Você arrasa.'}</div>` : `
          <div class="bills-progress"><span><b>${money(paidCents)}</b> pagos de ${money(billsCents)}</span><span>${lateCount ? `<b style="color:var(--bad)">${lateCount} atrasada${lateCount > 1 ? 's' : ''}</b>` : 'tudo em dia ✨'}</span></div>`}
          <div class="progress lime" style="margin-bottom:.6rem"><i style="width:${billsCents ? (paidCents / billsCents) * 100 : 0}%"></i></div>
          ${billsShown.length ? `<div class="checklist">${(billsOpen || billsFiltering ? billsShown : billsShown.slice(0, BILLS_MIN)).map((b, i) => billRow(b, i)).join('')}</div>
          ${!billsFiltering && bills.length > BILLS_MIN ? `<button type="button" class="btn btn-soft btn-sm bills-more" data-bills-more aria-expanded="${billsOpen}">${billsOpen ? 'Mostrar menos' : `Ver todas as ${bills.length} contas`}</button>` : ''}`
            : emptyState('🔍', 'Nada encontrado', 'Nenhuma conta com essa busca ou esses filtros.', '<button type="button" class="btn btn-sm btn-soft" data-pf-clear="bill">Limpar filtros</button>')}
          <p class="tiny muted" style="margin-top:.6rem">Pagou antes do vencimento? Marque na hora: conta adiantada também vale +5 pts. Dá para avançar o mês ali em cima e já marcar as do mês que vem.</p>`
        : emptyState('🧘', 'Nenhuma conta fixa neste mês', 'Contas marcadas como “Fixo” (luz, aluguel, assinaturas, débitos automáticos…) aparecem aqui com o “Paguei”.')}
      </div>

      ${forecastCard(month)}

      <div class="card">
        <div class="card-head"><h3>🧾 Lançamentos de ${esc(monthName(month))}</h3><span class="ch-acts">${entries.length ? selectButtonHtml('link-btn') : ''}<a href="/app/historico?m=${month}">Ver histórico →</a></span></div>
        ${entries.length ? txBarHtml(month, view) : ''}
        <div class="recent-bar"><div class="recent-tabs" role="tablist" aria-label="Filtrar lançamentos">
          ${[['tudo', '', 'Tudo', sorted.length], ['gastos', '💸', 'Gastos', nExp], ['receitas', '💰', 'Receitas', nInc]].map(([v, e, l, n]) => `<button type="button" role="tab" aria-selected="${recentTab === v}" class="${recentTab === v ? 'on' : ''}" data-rtab="${v}">${e ? `<i class="rt-e" aria-hidden="true">${e}</i>` : ''}<b>${l}</b><span>${n}</span></button>`).join('')}
        </div>${sortSelect()}</div>
        ${recentInner(recent, shown.length)}
      </div>
    </div>

    <div class="stack">
      ${couple ? `<div class="card card-dark">
        <div class="card-head"><h3>🏆 Placar de ${esc(monthName(month))}</h3><a href="/app/placar?m=${month}" style="color:#b8b8b3">Detalhes →</a></div>
        <div class="versus">
          ${[me, other].map((u, i) => `${i === 1 ? '<span class="vs">VS</span>' : ''}<div class="player">
            ${lead && lead.email === u.email ? '<span class="crown" aria-label="liderando">👑</span>' : ''}
            <span class="avatar lg ${u.color}">${avatarHtml(u.avatar)}</span><b>${esc(u.name)}</b>
            <span class="pts num">${sb[u.email].month}<small> pts</small></span></div>`).join('')}
        </div>
        <div class="tug" role="img" aria-label="${esc(me.name)} ${myS.month} pontos, ${esc(other.name)} ${otS.month} pontos">
          <i class="${me.color}" style="width:${totalPts ? (myS.month / totalPts) * 100 : 50}%"></i><i class="${other.color}" style="width:${totalPts ? (otS.month / totalPts) * 100 : 50}%"></i>
        </div>
        <div class="row" style="justify-content:space-between;margin-top:1rem;flex-wrap:wrap">
          <span class="streak ${st.current ? '' : 'cold'}">🔥 ${st.current} ${st.current === 1 ? 'dia seguido' : 'dias seguidos'}${st.today ? '' : st.current ? ' — registre hoje!' : ''}</span>
          <span class="small" style="color:#b8b8b3">${lvl.emoji} ${esc(lvl.name)}</span>
        </div>
      </div>` : soloScore(month, myS, st, lvl)}

      ${petCard()}

      <div class="card">
        <div class="card-head"><h3>🎯 Metas do mês</h3><a href="/app/metas?m=${month}">Gerenciar →</a></div>
        ${goals.length ? goals.slice(0, 4).map((g) => miniGoal(g)).join('') : emptyState('🎯', 'Sem metas neste mês', '', `<a class="btn btn-sm btn-primary" href="/app/metas?m=${month}">Criar meta ou duelo</a>`)}
      </div>

      <div class="card">
        <div class="card-head"><h3>🍰 Para onde foi o dinheiro</h3><a href="/app/relatorios?m=${month}">Relatórios →</a></div>
        ${hbars(cats, { total: t.expense, empty: 'Sem gastos neste mês.' })}
      </div>

      ${splitCard()}
      ${muralCard()}

      <div class="card tip"><span class="t-emoji">${esc(tip[0])}</span><div><b class="small">Dica do Suemari</b><p class="small muted">${esc(tip[1])}</p></div></div>
    </div>
  </div>`;

  if (quiet) return;
  el.querySelectorAll('[data-count]').forEach((k) => countUp(k, Number(k.dataset.count), money));
  const allPaid = bills.length > 0 && paidCount === bills.length;
  if (lastMonth === month && wasAllPaid === false && allPaid) { confetti({ count: 160, say: 'Todas as contas do mês pagas! 🏆' }); toast('Todas as contas do mês pagas! 🎉', { emoji: '🏆' }); }
  wasAllPaid = allPaid;
  lastMonth = month;
  celebrateBet(el);
  void isCurrent;
}

let lastBills = [];
let wasAllPaid = null;
let lastMonth = null;

/** Nos primeiros dias do mês: convite para a retrospectiva do mês que passou. */
function wrappedBanner(month) {
  const today = state.today;
  if (month !== today.slice(0, 7) || Number(today.slice(8, 10)) > 7) return '';
  const prev = addMonths(month, -1);
  return `<a class="banner wrapped-banner" href="/app/retrospectiva?p=${prev}" style="margin-bottom:1.1rem">
    <p>✨ <b>A retrospectiva de ${esc(monthName(prev))} está pronta!</b> Recordes, manias e quem mandou bem no mês.</p>
    <span class="btn btn-primary btn-sm">Assistir ▶</span></a>`;
}
let recentTab = 'tudo';
// Ordem da lista de lançamentos (lembrada neste aparelho).
// 'hoje': de hoje para trás e, no fim, os que ainda vão acontecer (do mais perto ao mais longe)
const SORTS = [['hoje', 'Hoje primeiro'], ['recentes', 'Data: mais nova'], ['antigos', 'Data: mais antiga'], ['valor', 'Maior valor'], ['nome', 'Nome (A → Z)'], ['categoria', 'Por categoria'], ['vencimento', 'Vencimento mais próximo']];
const FLAT_SORTS = ['valor', 'nome', 'categoria', 'vencimento']; // sem separar por dia
let recentSort = (() => { try { const v = localStorage.getItem('suemari:psort'); return SORTS.some(([k]) => k === v) ? v : 'hoje'; } catch { return 'hoje'; } })();
// Ordena pelo horário do gasto (data + hora informada); só no empate total vale quem foi lançado por último.
const byNew = (a, b) => whenKey(b.date, b.tx).localeCompare(whenKey(a.date, a.tx)) || String(b.tx.createdAt).localeCompare(String(a.tx.createdAt));
function sortEntries(list) {
  const today = state.today;
  const xs = list.map((e) => ({ ...e, date: budgetDate(e) }));
  if (recentSort === 'recentes') return xs.sort(byNew);
  if (recentSort === 'antigos') return xs.sort((a, b) => -byNew(a, b));
  if (recentSort === 'valor') return xs.sort((a, b) => b.cents - a.cents || byNew(a, b));
  if (recentSort === 'nome') return xs.sort((a, b) => a.tx.name.localeCompare(b.tx.name, 'pt-BR') || byNew(a, b));
  if (recentSort === 'categoria') return xs.sort((a, b) => category(a.tx.kind, a.tx.category).label.localeCompare(category(b.tx.kind, b.tx.category).label, 'pt-BR') || b.cents - a.cents || byNew(a, b));
  if (recentSort === 'vencimento') return xs.sort((a, b) => (a.tx.dueDate || '9999').localeCompare(b.tx.dueDate || '9999') || byNew(a, b));
  const past = xs.filter((e) => e.date <= today).sort(byNew);
  const next = xs.filter((e) => e.date > today).sort((a, b) => whenKey(a.date, a.tx).localeCompare(whenKey(b.date, b.tx)) || String(b.tx.createdAt).localeCompare(String(a.tx.createdAt))); // futuros: do mais perto ao mais longe (data e hora crescentes)
  return [...past, ...next];
}
const sortSelect = () => `<label class="sort-pick"><span class="sr-only">Ordenar lançamentos</span>
  <select data-rsort aria-label="Ordenar lançamentos">${SORTS.map(([k, l]) => `<option value="${k}"${k === recentSort ? ' selected' : ''}>${l}</option>`).join('')}</select></label>`;
let recentLimit = 5;

// ---------- busca e filtros (ficam só em memória; zeram ao trocar de mês) ----------
const txF = { ...EMPTY_TX };
const billF = { ...EMPTY_BILL };
const pfAdv = { tx: false, bill: false }; // painel de filtros aberto?
const PF = { tx: txF, bill: billF };
const txCtx = () => ({ category, ownerName: (o) => ownerInfo(o).name });

/** Lançamentos do mês já filtrados (busca/filtros), ordenados, com os totais das abas. */
function txView(month) {
  const all = monthEntries(state, month);
  const ctx = txCtx();
  const filtered = all.filter((e) => txMatches(e, txF, ctx));
  const sorted = sortEntries(filtered);
  const nExp = sorted.filter((e) => e.tx.kind === 'expense').length;
  const nInc = sorted.length - nExp;
  const shown = sorted.filter((e) => recentTab === 'tudo' || (recentTab === 'gastos' ? e.tx.kind === 'expense' : e.tx.kind === 'income'));
  return { all, sorted, nExp, nInc, shown, recent: shown.slice(0, recentLimit) };
}

const sel = (scope, k, label, inner) => `<select class="input" data-pfk="${k}" aria-label="${label}">${inner}</select>`;
const opt = (v, label, cur) => `<option value="${esc(v)}"${v === cur ? ' selected' : ''}>${esc(label)}</option>`;
/** Categorias que existem no mês, com contagem. items = [{ kind, key }] */
function catOptions(items, cur) {
  const m = new Map();
  for (const { kind, key } of items) { const o = m.get(key) || { kind, n: 0 }; o.n++; m.set(key, o); }
  if (cur && !m.has(cur)) m.set(cur, { kind: 'expense', n: 0 });
  const list = [...m].map(([key, o]) => ({ key, n: o.n, ...category(o.kind, key) }))
    .sort((a, b) => b.n - a.n || String(a.label).localeCompare(String(b.label), 'pt-BR'));
  return opt('', 'Todas as categorias', cur) + list.map((c) => opt(c.key, `${c.emoji} ${c.label} (${c.n})`, cur)).join('');
}
function chipLabel(scope, k, f) {
  const find = (list, v) => list.find((x) => x.key === v) || {};
  switch (k) {
    case 'category': { const inc = state.catalog.INCOME_CATEGORIES.some((x) => x.key === f.category) && !state.catalog.EXPENSE_CATEGORIES.some((x) => x.key === f.category); const c = category(inc ? 'income' : 'expense', f.category); return `${c.emoji} ${c.label}`; }
    case 'owner': return f.owner === 'casal' ? '💞 Casal' : `${avatarText(ownerInfo(f.owner).avatar)} ${ownerInfo(f.owner).name}`;
    case 'method': return `${method(f.method).emoji} ${method(f.method).label}`;
    case 'card': return f.card === 'mensal' ? '🔁 Mensais' : `${find(state.catalog.CARDS, f.card).emoji || '💳'} ${find(state.catalog.CARDS, f.card).label || f.card}`;
    case 'type': return scope === 'bill' ? (f.type === 'fixo' ? '📌 Fixas' : '🎲 Variáveis') : (f.type === 'fixo' ? '📌 Fixos' : '🎲 Variáveis');
    case 'status': return scope === 'bill'
      ? ({ pagas: '✅ Pagas', apagar: '⏳ A pagar', atrasadas: '🔴 Atrasadas', semana: '📆 Vencem em 7 dias' })[f.status]
      : f.status === 'pendente' ? '⏳ A pagar' : '✅ Pagos';
    case 'precision': return f.precision === 'estimado' ? '≈ Estimados' : '✅ Valor certo';
    case 'date': { const sh = (d) => `${d.slice(8)}/${d.slice(5, 7)}`; const [a, b] = [f.from || f.to, f.to || f.from].sort(); return a === b ? `📅 ${sh(a)}` : `📅 ${sh(a)} → ${sh(b)}`; }
    case 'min': return `≥ ${money(parseMoney(f.min))}`;
    case 'max': return `≤ ${money(parseMoney(f.max))}`;
    default: return '';
  }
}
/** Barra de busca + botão Filtros + painel .adv + chips + contagem (um por card). */
function pfBarHtml(scope, { placeholder, label, advHtml, shown, total, noun }) {
  const f = PF[scope];
  const n = countActive(f);
  const open = pfAdv[scope];
  const chips = Object.keys(f).filter((k) => k !== 'q' && k !== 'from' && k !== 'to' && String(f[k] ?? '').trim());
  if (String(f.from ?? '').trim() || String(f.to ?? '').trim()) chips.push('date');
  const chipsHtml = chips.length
    ? chips.map((k) => `<button type="button" class="achip" data-pf-chip="${k}" aria-pressed="true" aria-label="Remover filtro ${esc(chipLabel(scope, k, f))}">${esc(chipLabel(scope, k, f))} ${ICON.close}</button>`).join('') + `<button type="button" class="link-clear" data-pf-clear="${scope}">Limpar tudo</button>`
    : '';
  const count = isFiltering(f) ? `Mostrando <b>${shown}</b> de <b>${total}</b> ${noun}` : '';
  return `<div class="pf" data-pf="${scope}">
    <div class="pf-top">
      <label class="search"><span class="sr-only">${label}</span><input class="input" type="text" data-pfk="q" placeholder="${placeholder}" value="${esc(f.q)}" autocomplete="off" enterkeyhint="search"></label>
      <button class="btn btn-soft filter-toggle${open || n ? ' on' : ''}" type="button" data-pf-toggle="${scope}" aria-expanded="${open}">⚙️ Filtros${n ? ` <span class="count">${n}</span>` : ''}</button>
    </div>
    <div class="adv${open ? ' open' : ''}"${open ? '' : ' inert'}>${advHtml}</div>
    <div class="active-chips" data-pf-chips>${chipsHtml}</div>
    <div class="pf-count" data-pf-count aria-live="polite">${count}</div>
  </div>`;
}
function txBarHtml(month, view) {
  const f = txF;
  const advHtml = [
    sel('tx', 'category', 'Categoria', catOptions(view.all.map((e) => ({ kind: e.tx.kind, key: e.tx.category })), f.category)),
    sel('tx', 'type', 'Fixo ou variável', opt('', 'Fixos e variáveis', f.type) + opt('fixo', '📌 Fixos', f.type) + opt('variavel', '🎲 Variáveis', f.type)),
    state.users.length >= 2 ? sel('tx', 'owner', 'Pessoa', opt('', 'Todo mundo', f.owner) + state.users.map((u) => opt(u.email, `${avatarText(u.avatar)} ${u.name}`, f.owner)).join('') + opt('casal', '💞 Casal', f.owner)) : '',
    sel('tx', 'method', 'Pagamento', opt('', 'Qualquer pagamento', f.method) + state.catalog.PAYMENT_METHODS.map((m) => opt(m.key, `${m.emoji} ${m.label}`, f.method)).join('')),
    sel('tx', 'card', 'Cartão', opt('', 'Qualquer cartão', f.card) + state.catalog.CARDS.map((c) => opt(c.key, `${c.emoji} ${c.label}`, f.card)).join('') + opt('mensal', '🔁 Cobranças mensais', f.card)),
    sel('tx', 'status', 'Status', opt('', 'Qualquer status', f.status) + opt('pendente', '⏳ A pagar', f.status) + opt('pago', '✅ Pagos', f.status)),
    sel('tx', 'precision', 'Precisão', opt('', 'Certos e estimados', f.precision) + opt('exato', '✅ Valor certo', f.precision) + opt('estimado', '≈ Estimados', f.precision)),
    `<div class="money-range">
        <label class="money-input sm"><span>R$</span><input class="input" data-pfk="min" inputmode="decimal" placeholder="mín." value="${esc(f.min)}" aria-label="Valor mínimo"></label>
        <span class="muted">até</span>
        <label class="money-input sm"><span>R$</span><input class="input" data-pfk="max" inputmode="decimal" placeholder="máx." value="${esc(f.max)}" aria-label="Valor máximo"></label>
      </div>`,
    pfCalHtml({ month, counts: dayCounts(view.all, f, txCtx()), from: f.from, to: f.to, today: state.today }),
  ].join('');
  return pfBarHtml('tx', { placeholder: 'Buscar lançamento, loja, categoria…', label: 'Buscar nos lançamentos do mês', advHtml, shown: view.sorted.length, total: view.all.length, noun: view.all.length === 1 ? 'lançamento' : 'lançamentos' });
}
function billBarHtml(month, bills, billsShown) {
  const f = billF;
  const advHtml = [
    sel('bill', 'status', 'Status da conta', opt('', 'Todas', f.status) + opt('pagas', '✅ Pagas', f.status) + opt('apagar', '⏳ A pagar', f.status) + opt('atrasadas', '🔴 Atrasadas', f.status) + opt('semana', '📆 Vencem em 7 dias', f.status)),
    sel('bill', 'category', 'Categoria', catOptions(bills.map((b) => ({ kind: 'expense', key: b.tx.category })), f.category)),
    sel('bill', 'type', 'Fixa ou variável', opt('', 'Fixas e variáveis', f.type) + opt('fixo', '📌 Fixas', f.type) + opt('variavel', '🎲 Variáveis', f.type)),
  ].join('');
  return pfBarHtml('bill', { placeholder: 'Buscar conta ou loja…', label: 'Buscar nas contas do mês', advHtml, shown: billsShown.length, total: bills.length, noun: bills.length === 1 ? 'conta' : 'contas' });
}
/** Atualiza só o que muda na barra (botão, chips, contagem), preservando o campo de busca e o painel. */
function pfCopy(bar, fresh) {
  const t = bar.querySelector('[data-pf-toggle]'), nt = fresh.querySelector('[data-pf-toggle]');
  if (t && nt) { t.className = nt.className; t.innerHTML = nt.innerHTML; t.setAttribute('aria-expanded', nt.getAttribute('aria-expanded')); }
  const c = bar.querySelector('[data-pf-chips]'), nc = fresh.querySelector('[data-pf-chips]');
  if (c && nc) c.innerHTML = nc.innerHTML;
  const cal = bar.querySelector('[data-pf-cal]'), ncal = fresh.querySelector('[data-pf-cal]');
  if (cal && ncal) {
    const had = cal.contains(document.activeElement) ? document.activeElement.dataset.pfday : null;
    cal.replaceWith(ncal);
    if (had) bar.querySelector(`[data-pfday="${had}"]`)?.focus({ preventScroll: true });
  }
  const n = bar.querySelector('[data-pf-count]'), nn = fresh.querySelector('[data-pf-count]');
  if (n && nn) n.innerHTML = nn.innerHTML;
}
function pfSetControls(bar, f) {
  bar.querySelectorAll('[data-pfk]').forEach((c) => { c.value = f[c.dataset.pfk] ?? ''; });
}
/** Lista de lançamentos + abas + barra, sem redesenhar o card (o campo de busca mantém foco e cursor). */
function refreshTx(el, { reveal = true } = {}) {
  const month = currentMonth();
  recentLimit = 5;
  const view = txView(month);
  const list = el.querySelector('#recent');
  if (!list) return;
  list.innerHTML = recentList(view.recent);
  el.querySelector('#recent-more').innerHTML = moreRow(view.recent.length, view.shown.length);
  const counts = { tudo: view.sorted.length, gastos: view.nExp, receitas: view.nInc };
  el.querySelectorAll('[data-rtab]').forEach((b) => { const sp = b.querySelector('span'); if (sp) sp.textContent = String(counts[b.dataset.rtab]); });
  const bar = el.querySelector('[data-pf="tx"]');
  if (bar) { const tmp = document.createElement('div'); tmp.innerHTML = txBarHtml(month, view); pfCopy(bar, tmp.firstElementChild); }
  if (reveal) revealIn([...list.children].slice(0, 12));
}
function pfApply(el, scope, typing) {
  if (scope === 'tx') refreshTx(el, { reveal: !typing });
  else morphBills(el, { soft: true, instant: typing });
}

/** Lista de lançamentos do mês + botões mais/menos (redesenhada sozinha, sem mexer no resto da página). */
function recentData(month) {
  const { recent, shown } = txView(month);
  return { recent, total: shown.length };
}
function recentList(recent) {
  const items = recent.map((e) => ({ tx: e.tx, entry: e, date: e.date, cents: e.cents }));
  if (items.length && recentSort === 'hoje') {
    const past = items.filter((i) => i.date <= state.today), next = items.filter((i) => i.date > state.today);
    if (next.length) {
      return `${past.length ? txDayList(past) : ''}<div class="tx-future-h" role="heading" aria-level="4">🗓️ Ainda vão acontecer <span>${next.length}</span></div>${txDayList(next)}`;
    }
  }
  if (FLAT_SORTS.includes(recentSort) && items.length) return items.map((it) => txRow(it.tx, it.entry, {})).join('');
  if (!recent.length && isFiltering(txF)) return emptyState('🔍', 'Nada encontrado', 'Tente outra busca ou outros filtros.', '<button type="button" class="btn btn-sm btn-soft" data-pf-clear="tx">Limpar filtros</button>');
  return recent.length ? txDayList(items) : emptyState('🌵', recentTab === 'receitas' ? 'Nenhuma receita neste mês' : recentTab === 'gastos' ? 'Nenhum gasto neste mês' : 'Nenhum lançamento neste mês', 'Toque no + para registrar.');
}
function moreRow(shownCount, total) {
  const rest = total - shownCount;
  if (!(rest > 0 || shownCount > 8)) return '';
  return `${rest > 0 ? `<button type="button" class="btn btn-soft show-more" data-more>Mostrar mais ${Math.min(rest, 15)} <span class="muted">(faltam ${rest})</span></button>` : ''}
    ${shownCount > 8 ? '<button type="button" class="btn btn-ghost show-less" data-less>Mostrar menos</button>' : ''}`;
}
function recentInner(recent, total) {
  return `<div class="tx-list" id="recent">${recentList(recent)}</div>
        <div class="more-row" id="recent-more">${moreRow(recent.length, total)}</div>`;
}
let recentMonth = null;

// ---------- contas: pagar / desmarcar todas de uma vez ----------
// no Painel aparecem as mais urgentes (atrasadas → a pagar → pagas); o resto fica em "Ver todas"
const BILLS_MIN = 5;
let billsOpen = false;
const itemOf = (b) => ({ id: b.tx.id, month: b.entry?.ym });
const sumCents = (list) => list.reduce((x, b) => x + b.cents, 0);
/** Grupos de contas para as ações em lote (do mês mostrado no Painel). */
function billGroups(bills) {
  const unpaid = bills.filter((b) => !b.paid);
  return {
    unpaid,
    paid: bills.filter((b) => b.paid),
    due: unpaid.filter((b) => b.late || b.dueToday || b.confirm), // já venceu, vence hoje ou já descontou
    week: unpaid.filter((b) => !(b.late || b.dueToday || b.confirm) && b.due && b.due <= addDays(state.today, 7)),
  };
}
function addDays(iso, n) { const d = new Date(`${iso}T12:00:00`); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); }

function billsBulk(bills, month) {
  if (bills.length < 2 || month < ymOf(state.today)) return '';
  const g = billGroups(bills);
  const future = month > ymOf(state.today);
  const btn = (key, cls, label, list) => `<button type="button" class="btn ${cls} btn-sm" data-bills-all="${key}"><span>${label}</span><small>${list.length} · ${money(sumCents(list))}</small></button>`;
  const opts = [];
  if (g.unpaid.length) opts.push(btn('pay', 'btn-lime', future ? '⚡ Adiantar todas' : '✅ Pagar todas', g.unpaid));
  if (!future && g.due.length && g.due.length < g.unpaid.length) opts.push(btn('due', 'btn-soft', '⏰ Só as vencidas', g.due));
  if (!future && g.week.length && g.week.length < g.unpaid.length) opts.push(btn('week', 'btn-soft', '📆 Vencem em 7 dias', g.week));
  if (g.paid.length) opts.push(btn('unpay', 'btn-ghost', g.unpaid.length ? '↩️ Desmarcar as pagas' : '↩️ Desmarcar todas', g.paid));
  if (!opts.length) return '';
  return `<div class="bills-bulk" role="group" aria-label="Ações para várias contas">${opts.join('')}</div>`;
}

async function billsAll(kind, el) {
  const g = billGroups(lastBills);
  const list = kind === 'unpay' ? g.paid : kind === 'due' ? g.due : kind === 'week' ? g.week : g.unpaid;
  if (!list.length) return;
  const pay = kind !== 'unpay';
  const n = list.length;
  const names = list.slice(0, 6).map((b) => `• ${esc(b.tx.name)} — ${money(b.cents)}`).join('<br>') + (n > 6 ? `<br>• e mais ${n - 6}…` : '');
  const ok = await confirmDialog({
    title: pay ? `Marcar ${n} conta${n > 1 ? 's' : ''} como paga${n > 1 ? 's' : ''}?` : `Desmarcar ${n} conta${n > 1 ? 's' : ''}?`,
    message: `${names}<br><br><b>Total: ${money(sumCents(list))}</b>${pay && currentMonth() > ymOf(state.today) ? '<br>Ficam como pagas adiantado, com a data de hoje.' : ''}${!pay ? '<br>Elas voltam para “a pagar”.' : ''}`,
    html: true,
    confirm: pay ? 'Marcar como pagas' : 'Desmarcar',
    emoji: pay ? '✅' : '↩️',
  });
  if (!ok) return;
  const items = list.map(itemOf);
  el.querySelectorAll('[data-bills-all]').forEach((b) => { b.disabled = true; });
  try {
    const r = await bulkTx(pay ? 'pay' : 'unpay', items);
    const undo = () => bulkTx(pay ? 'unpay' : 'pay', items).then(() => toast('Desfeito.', { emoji: '↩️' })).catch(toastError);
    if (pay) confetti({ count: Math.min(150, 50 + r.done * 12), say: `${r.done} conta${r.done > 1 ? 's' : ''} paga${r.done > 1 ? 's' : ''}! 💸` });
    toast(pay ? `${r.done} conta${r.done > 1 ? 's' : ''} marcada${r.done > 1 ? 's' : ''} como paga${r.done > 1 ? 's' : ''}.` : `${r.done} conta${r.done > 1 ? 's' : ''} de volta para “a pagar”.`, { emoji: pay ? '✅' : '↩️', action: 'Desfazer', duration: 7000, onAction: undo });
  } catch (err) {
    toastError(err);
    el.querySelectorAll('[data-bills-all]').forEach((b) => { b.disabled = false; });
  }
}

function billRow(b, i) {
  const t = b.tx;
  const how = t.autoDay ? `🔄 ${t.paymentMethod === 'pix_auto' ? 'Pix' : 'débito'} automático`
    : t.paymentMethod === 'credito' ? `💳 ${(state.catalog.CARDS.find((c) => c.key === t.card) || {}).label || 'cartão'}`
    : (() => { const m = state.catalog.PAYMENT_METHODS.find((x) => x.key === t.paymentMethod); return m ? `${m.emoji || ''} ${m.label}`.trim() : ''; })();
  const dueWord = t.autoDay ? 'desconta' : t.recurrence === 'mensal' ? 'fatura' : 'vence';
  const status = b.paid
    ? `✓ paga ${b.paidAt ? dateLabel(b.paidAt) : ''}${b.early ? ` · ⚡ ${b.early} dia${b.early > 1 ? 's' : ''} adiantada` : ''}`
    : b.confirm ? `descontou dia ${dayNum(b.due)} · confirme` : b.late ? `atrasada` : b.dueToday ? 'vence hoje!' : b.due ? `${dueWord} ${dateLabel(b.due)}` : 'sem vencimento';
  return `<div class="check-row ${b.paid ? 'paid' : ''} ${b.late ? 'late' : ''}" data-tx="${esc(t.id)}"${b.entry?.ym ? ` data-ym="${esc(b.entry.ym)}"` : ''}>
    <button class="box" data-bill="${i}" role="checkbox" aria-checked="${b.paid}" aria-label="${b.paid ? 'Desmarcar' : 'Marcar'} ${esc(t.name)} como paga">${ICON.check}</button>
    <div style="min-width:0" class="c-main" data-act="edit" role="button" tabindex="0" title="Editar ${esc(t.name)}"><div class="c-name">${txIconHtml(t, category('expense', t.category).emoji)} ${esc(t.name)}${b.carried ? ' <span class="tag bad">mês passado</span>' : ''}</div>
      <div class="c-meta"><span>${esc(how)}</span>${b.due ? `<span>· ${t.type === 'fixo' ? `todo dia ${dayNum(b.due)}` : dateLabel(b.due)}</span>` : ''}</div></div>
    <div class="c-amt">${money(b.cents)}${b.entry?.custom ? ' <span class="tag warn" title="Valor ajustado só neste mês">só este mês</span>' : ''}<small style="color:${b.paid ? 'var(--good)' : b.late ? 'var(--bad)' : b.confirm ? 'var(--warn)' : 'var(--muted)'}">${esc(status)}</small></div>
    <div class="c-acts"><button class="icon-btn c-edit" data-act="edit" title="Editar" aria-label="Editar ${esc(t.name)}">${ICON.edit}</button><button class="icon-btn c-edit danger-ico" data-act="del" title="Excluir" aria-label="Excluir ${esc(t.name)}">${ICON.trash}</button></div>
  </div>`;
}

function miniGoal(g) {
  const s = goalStatus(state, g);
  if (g.kind === 'duelo') {
    const leader = s.leader === 'empate' ? 'Empate técnico 🤝' : `${state.users.find((u) => u.email === s.leader).name} na frente`;
    return `<div class="goal"><div class="g-top"><span class="g-emoji">${esc(g.emoji)}</span><span class="g-title">${esc(g.title)}<small>${esc(leader)}</small></span><span class="tag dark">duelo</span></div></div>`;
  }
  const ratio = Math.min(1, s.ratio);
  const cls = g.kind === 'teto' ? (s.status === 'ok' ? 'good' : s.status === 'atencao' ? 'warn' : 'bad') : s.ratio >= 1 ? 'good' : 'lime';
  const label = g.kind === 'teto' ? `${money(s.spent)} de ${money(s.limit)}` : `${money(Math.max(0, s.saved))} de ${money(s.target)}`;
  return `<div class="goal"><div class="g-top"><span class="g-emoji">${esc(g.emoji)}</span><span class="g-title">${esc(g.title)}<small>${label}</small></span><b class="small">${pct(s.ratio)}</b></div>
    <div class="progress ${cls}"><i style="width:${ratio * 100}%"></i></div></div>`;
}

async function copyFixed(month) {
  const from = addMonths(month, -1);
  const list = fixedToCopy(state, from, month);
  const items = list.map((t) => ({
    kind: t.kind, name: t.name, category: t.category, amount: t.amountCents / 100, precision: t.precision,
    type: 'fixo', date: sameDayIn(t.date, month), owner: t.owner, description: t.description, merchant: t.merchant,
    paymentMethod: t.paymentMethod, installments: 1,
    cardDueDate: t.paymentMethod === 'credito' && t.cardDueDate ? sameDayIn(t.cardDueDate, addMonths(ymOf(t.cardDueDate), 1)) : null,
    dueDate: t.dueDay ? sameDayIn(`2000-01-${String(t.dueDay).padStart(2, '0')}`, addMonths(ymOf(t.dueDate || t.date), 1))
      : t.dueDate ? sameDayIn(t.dueDate, addMonths(ymOf(t.dueDate), 1)) : null,
    dueDay: t.dueDay || null,
    status: t.kind === 'expense' && t.dueDate ? 'pendente' : 'pago',
  }));
  try {
    const created = await createTxBulk(items);
    confetti({ count: 80 });
    toast(`${created.length} ${created.length === 1 ? 'lançamento fixo adicionado' : 'lançamentos fixos adicionados'} em ${monthName(month)}. Confira os valores estimados!`, { emoji: '📌' });
  } catch (err) {
    toastError(err);
  }
}

mountPage({
  page: 'painel',
  title: 'Painel',
  monthPicker: true,
  sub: () => `${greeting()}, ${state.me.name}! ${avatarText(state.me.avatar)}`,
  render(el, ctx) {
    render(el, ctx);
    if (!el.dataset.bound) {
      el.dataset.bound = '1';
      bindTxActions(el);
      mountBulkSelect(el, '#recent');
      bindWidgets(el);
      // busca e filtros: texto e valores com debounce (só a lista é atualizada, o campo não perde foco)
      const pfTimers = {};
      el.addEventListener('input', (e) => {
        const c = e.target.closest('[data-pfk]');
        const scope = c?.closest('[data-pf]')?.dataset.pf;
        if (!scope || c.tagName === 'SELECT') return;
        PF[scope][c.dataset.pfk] = c.value;
        clearTimeout(pfTimers[scope]);
        pfTimers[scope] = setTimeout(() => pfApply(el, scope, true), 120);
      });
      el.addEventListener('change', (e) => {
        const c = e.target.closest('select[data-pfk]');
        const scope = c?.closest('[data-pf]')?.dataset.pf;
        if (scope) { PF[scope][c.dataset.pfk] = c.value; clearTimeout(pfTimers[scope]); pfApply(el, scope, false); return; }
        const sel = e.target.closest('[data-rsort]');
        if (!sel) return;
        recentSort = sel.value; recentLimit = Math.max(5, recentLimit);
        try { localStorage.setItem('suemari:psort', recentSort); } catch { /* ok */ }
        const { recent, total } = recentData(currentMonth());
        const list = el.querySelector('#recent');
        list.innerHTML = recentList(recent);
        el.querySelector('#recent-more').innerHTML = moreRow(recent.length, total);
        revealIn([...list.children].slice(0, 12));
      });
      el.addEventListener('click', (e) => {
        const tg = e.target.closest('[data-pf-toggle]');
        if (tg) {
          const scope = tg.dataset.pfToggle;
          const open = pfAdv[scope] = !pfAdv[scope];
          const adv = tg.closest('[data-pf]').querySelector('.adv');
          adv.classList.toggle('open', open);
          adv.inert = !open;
          tg.setAttribute('aria-expanded', String(open));
          tg.classList.toggle('on', open || countActive(PF[scope]) > 0);
          return;
        }
        const day = e.target.closest('[data-pfday]');
        if (day) {
          const d = day.dataset.pfday;
          if (!txF.from && !txF.to) { txF.from = d; txF.to = d; }
          else if (txF.from === txF.to) { if (d === txF.from) { txF.from = ''; txF.to = ''; } else { [txF.from, txF.to] = [txF.from, d].sort(); } }
          else { txF.from = d; txF.to = d; }
          pfApply(el, 'tx', false);
          return;
        }
        if (e.target.closest('[data-pf-dateclear]')) { txF.from = ''; txF.to = ''; pfApply(el, 'tx', false); return; }
        const chip = e.target.closest('[data-pf-chip]');
        if (chip) {
          const bar = chip.closest('[data-pf]');
          const scope = bar.dataset.pf;
          if (chip.dataset.pfChip === 'date') { PF[scope].from = ''; PF[scope].to = ''; } else PF[scope][chip.dataset.pfChip] = '';
          pfSetControls(bar, PF[scope]);
          pfApply(el, scope, false);
          return;
        }
        const clr = e.target.closest('[data-pf-clear]');
        if (clr) {
          const scope = clr.dataset.pfClear;
          Object.assign(PF[scope], scope === 'tx' ? EMPTY_TX : EMPTY_BILL);
          const bar = el.querySelector(`[data-pf="${scope}"]`);
          if (bar) pfSetControls(bar, PF[scope]);
          pfApply(el, scope, false);
          return;
        }
        const n = e.target.closest('[data-new]');
        if (n) openTxForm({ kind: n.dataset.new });
        const k = e.target.closest('[data-kpi]');
        if (k) return ({ income: openIncomeDetail, expense: openExpenseDetail, balance: openBalanceDetail })[k.dataset.kpi]?.(currentMonth());
        const box = e.target.closest('[data-bill]');
        if (box) {
          const b = lastBills[Number(box.dataset.bill)];
          if (b) togglePay(b.tx, b.entry, box);
        }
        if (e.target.closest('[data-bills-more]')) {
          billsOpen = !billsOpen;
          const y = el.querySelector('#bills-card').getBoundingClientRect().top;
          morphBills(el);
          if (!billsOpen) { const nt = el.querySelector('#bills-card').getBoundingClientRect().top; if (nt < 0 || nt !== y) el.querySelector('#bills-card').scrollIntoView({ block: 'start', behavior: 'smooth' }); }
          return;
        }
        const ba = e.target.closest('[data-bills-all]');
        if (ba) return billsAll(ba.dataset.billsAll, el);
        if (e.target.closest('[data-copy-fixed]')) copyFixed(currentMonth());
        const bv = e.target.closest('[data-bview]');
        if (bv) { if (bv.getAttribute('aria-selected') === 'true') return; setBillsView(bv.dataset.bview); morphBills(el); return; }
        const cd = e.target.closest('[data-calday]');
        if (cd) { pickDay(cd.dataset.calday); morphBills(el, { soft: true }); return; }
        const rt = e.target.closest('[data-rtab]');
        if (rt) {
          recentTab = rt.dataset.rtab; recentLimit = 5;
          el.querySelectorAll('[data-rtab]').forEach((b) => { const on = b === rt; b.classList.toggle('on', on); b.setAttribute('aria-selected', String(on)); });
          const { recent, total } = recentData(currentMonth());
          const list = el.querySelector('#recent');
          list.innerHTML = recentList(recent);
          el.querySelector('#recent-more').innerHTML = moreRow(recent.length, total);
          revealIn([...list.children].slice(0, 12));
          return;
        }
        const less = e.target.closest('[data-less]');
        if (less) {
          less.disabled = true;
          recentLimit = 8;
          const { recent, total } = recentData(currentMonth());
          const list = el.querySelector('#recent');
          const tmp = document.createElement('div');
          tmp.innerHTML = recentList(recent);
          const anchor = el.querySelector('#recent-more');
          collapseFrom(list, tmp.children.length, anchor).then(() => {
            anchor.innerHTML = moreRow(recent.length, total);
          });
          return;
        }
        if (e.target.closest('[data-more]')) {
          recentLimit += 15;
          const { recent, total } = recentData(currentMonth());
          const added = swapKeepScroll(el.querySelector('#recent'), recentList(recent));
          el.querySelector('#recent-more').innerHTML = moreRow(recent.length, total);
          revealIn(added);
        }
      });
    }
  },
});
void $;

/**
 * Troca só o card das contas, sem redesenhar a página: a página não pula para o topo.
 * A altura do card desliza da antiga para a nova e o conteúdo novo entra com um fade curto.
 */
function morphBills(el, { soft = false, instant = false } = {}) {
  const old = el.querySelector('#bills-card');
  if (!old) { render(el, { month: currentMonth() }); return; }
  const tmp = document.createElement('div');
  render(tmp, { month: currentMonth(), quiet: true });
  const fresh = tmp.querySelector('#bills-card');
  if (!fresh) return;
  const reduce = document.documentElement.classList.contains('reduce-motion');
  const h0 = old.offsetHeight;
  const head = old.querySelector('.card-head');
  const newHead = fresh.querySelector('.card-head');
  // o cabeçalho fica (só troca o que mudou dentro dele), o resto é substituído
  // a barra de busca/filtros também fica (senão o campo perderia foco e cursor a cada tecla)
  const bar = old.querySelector('.pf');
  const newBar = fresh.querySelector('.pf');
  let keep = null;
  if (head && newHead) {
    head.querySelector('.tag')?.replaceWith(newHead.querySelector('.tag') || '');
    head.querySelectorAll('[data-bview]').forEach((b) => b.setAttribute('aria-selected', newHead.querySelector(`[data-bview="${b.dataset.bview}"]`)?.getAttribute('aria-selected') || 'false'));
    newHead.remove();
    if (bar && newBar) { pfCopy(bar, newBar); newBar.remove(); keep = bar; }
    else if (newBar) { head.after(newBar); keep = newBar; }
    else if (bar) bar.remove();
    [...old.children].forEach((c) => { if (c !== head && c !== keep) c.remove(); });
    old.append(...fresh.children);
  } else {
    old.innerHTML = fresh.innerHTML;
  }
  if (reduce || instant) return;
  const h1 = old.offsetHeight;
  const body = [...old.children].filter((c) => c !== head && c !== keep);
  body.forEach((c) => c.animate(
    soft ? [{ opacity: 0.4 }, { opacity: 1 }] : [{ opacity: 0, transform: 'translateY(6px)', filter: 'blur(3px)' }, { opacity: 1, transform: 'none', filter: 'blur(0)' }],
    { duration: soft ? 180 : 320, easing: 'cubic-bezier(.22,1,.36,1)', delay: soft ? 0 : 60, fill: 'backwards' },
  ));
  if (Math.abs(h1 - h0) > 1) {
    old.style.overflow = 'hidden';
    old.animate([{ height: `${h0}px` }, { height: `${h1}px` }], { duration: 380, easing: 'cubic-bezier(.22,1,.36,1)' })
      .finished.then(() => { old.style.overflow = ''; }, () => { old.style.overflow = ''; });
  }
}
