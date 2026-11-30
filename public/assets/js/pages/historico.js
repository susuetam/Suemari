import { mountPage } from '../shell.js';
import { state, category, method, ownerInfo } from '../store.js';
import { monthEntries, entriesFor, allEntries, budgetDate } from '../domain.js';
import { esc, money, norm, dateLabel, monthLabel, addDays, addMonths, ymOf, parseMoney, centsToInput } from '../fmt.js';
import { $, emptyState, toast } from '../ui.js';
import { txRow, bindTxActions, txTime, dayHeader } from '../txrow.js';
import { mountBulkSelect, selectButtonHtml } from '../bulksel.js';
import { swapKeepScroll, revealIn, collapseFrom } from '../listanim.js';
import { avatarText } from '../avatars.js';
import { ICON } from '../icons.js';

// ---------------------------------------------------------------------------
// Filtros e ordenação
// ---------------------------------------------------------------------------
const EMPTY = { q: '', kind: '', category: '', owner: '', method: '', card: '', type: '', status: '', precision: '', min: '', max: '', from: '', to: '' };
const f = { ...EMPTY, period: 'mes', sort: 'date-desc' };
let limit = 60;
const moreHtml = (n) => (n > limit || limit > 60 ? `<div class="more-row" style="margin-top:1rem">
    ${n > limit ? `<button class="btn btn-soft" data-more>Carregar mais (${n - limit})</button>` : ''}
    ${limit > 60 && n > 60 ? '<button class="btn btn-ghost" data-less>Mostrar menos</button>' : ''}
  </div>` : '');
let showMore = false;

const PERIODS = [
  ['mes', '🗓️ Mês selecionado'], ['hoje', '☀️ Hoje'], ['7d', '📆 Últimos 7 dias'], ['30d', '📆 Últimos 30 dias'],
  ['mes-anterior', '⏪ Mês anterior'], ['3m', '🗂️ Últimos 3 meses'], ['ano', '📅 Este ano'], ['todos', '♾️ Todo o histórico'], ['custom', '✏️ Escolher datas'],
];
const SORTS = [
  ['date-desc', '🕒 Mais recentes'], ['date-asc', '🕰️ Mais antigos'], ['amount-desc', '💰 Maior valor'], ['amount-asc', '🪙 Menor valor'],
  ['name-asc', '🔤 Nome (A → Z)'], ['name-desc', '🔤 Nome (Z → A)'], ['category-asc', '🏷️ Por categoria'], ['due-asc', '⏳ Vencimento mais próximo'], ['created-desc', '✍️ Lançados por último'],
];
// atalhos de um toque (ligam/desligam um filtro)
const QUICK = [
  ['kind', 'expense', '💸 Gastos'], ['kind', 'income', '💰 Receitas'], ['type', 'fixo', '📌 Fixos'], ['status', 'pendente', '⏳ A pagar'],
  ['method', 'credito', '💳 Crédito'], ['card', 'mensal', '🔁 Mensais'], ['precision', 'estimado', '≈ Estimados'], ['owner', 'casal', '💞 Do casal'],
];

const opt = (v, label, cur) => `<option value="${esc(v)}" ${v === cur ? 'selected' : ''}>${esc(label)}</option>`;

function periodRange(month) {
  const t = state.today;
  switch (f.period) {
    case 'hoje': return [t, t];
    case '7d': return [addDays(t, -6), t];
    case '30d': return [addDays(t, -29), t];
    case 'mes-anterior': { const m = addMonths(ymOf(t), -1); return [`${m}-01`, `${m}-31`]; }
    case '3m': return [`${addMonths(ymOf(t), -2)}-01`, t];
    case 'ano': return [`${t.slice(0, 4)}-01-01`, `${t.slice(0, 4)}-12-31`];
    case 'custom': return [f.from || '0000-01-01', f.to || '9999-12-31'];
    default: return null;
  }
}

function filtersHtml() {
  const cats = [...state.catalog.EXPENSE_CATEGORIES.map((c) => ({ ...c, g: 'Gastos' })), ...state.catalog.INCOME_CATEGORIES.map((c) => ({ ...c, g: 'Receitas' }))];
  const advanced = activeCount() > 0 || showMore;
  return `
  <div class="card filter-card" style="margin-bottom:1.1rem">
    <div class="filter-top">
      <label class="search"><span class="sr-only">Buscar</span><input class="input" name="q" placeholder="Buscar gasto, loja, descrição…" value="${esc(f.q)}"></label>
      <select class="input" name="period" aria-label="Período">${PERIODS.map(([v, l]) => opt(v, l, f.period)).join('')}</select>
      <select class="input" name="sort" aria-label="Ordenar">${SORTS.map(([v, l]) => opt(v, l, f.sort)).join('')}</select>
      <button class="btn btn-soft filter-toggle ${advanced ? 'on' : ''}" type="button" data-toggle-adv aria-expanded="${advanced}">⚙️ Filtros${activeCount() ? ` <span class="count">${activeCount()}</span>` : ''}</button>
    </div>
    ${f.period === 'custom' ? `<div class="range-row">
      <label>De <input class="input" type="date" name="from" value="${esc(f.from)}"></label>
      <label>Até <input class="input" type="date" name="to" value="${esc(f.to)}"></label></div>` : ''}
    <div class="quick-chips" role="group" aria-label="Filtros rápidos">
      ${QUICK.map(([k, v, l]) => `<button type="button" class="qchip ${f[k] === v ? 'on' : ''}" data-quick="${k}:${v}" aria-pressed="${f[k] === v}">${l}</button>`).join('')}
    </div>
    <div class="adv ${advanced ? 'open' : ''}" id="filters">
      <select class="input" name="kind" aria-label="Tipo">${opt('', 'Gastos e receitas', f.kind)}${opt('expense', '💸 Só gastos', f.kind)}${opt('income', '💰 Só receitas', f.kind)}</select>
      <select class="input" name="category" aria-label="Categoria">${opt('', 'Todas as categorias', f.category)}
        <optgroup label="Gastos">${cats.filter((c) => c.g === 'Gastos').map((c) => opt(c.key, `${c.emoji} ${c.label}`, f.category)).join('')}</optgroup>
        <optgroup label="Receitas">${cats.filter((c) => c.g === 'Receitas').map((c) => opt(c.key, `${c.emoji} ${c.label}`, f.category)).join('')}</optgroup></select>
      ${state.users.length >= 2 ? `<select class="input" name="owner" aria-label="Pessoa">${opt('', 'Todo mundo', f.owner)}${state.users.map((u) => opt(u.email, `${avatarText(u.avatar)} ${u.name}`, f.owner)).join('')}${opt('casal', '💞 Casal', f.owner)}</select>` : ''}
      <select class="input" name="method" aria-label="Pagamento">${opt('', 'Qualquer pagamento', f.method)}${state.catalog.PAYMENT_METHODS.map((m) => opt(m.key, `${m.emoji} ${m.label}`, f.method)).join('')}</select>
      <select class="input" name="card" aria-label="Cartão">${opt('', 'Qualquer cartão', f.card)}${state.catalog.CARDS.map((c) => opt(c.key, `${c.emoji} ${c.label}`, f.card)).join('')}${opt('mensal', '🔁 Cobranças mensais', f.card)}</select>
      <select class="input" name="type" aria-label="Fixo ou variável">${opt('', 'Fixos e variáveis', f.type)}${opt('fixo', '📌 Fixos', f.type)}${opt('variavel', '🎲 Variáveis', f.type)}</select>
      <select class="input" name="status" aria-label="Status">${opt('', 'Qualquer status', f.status)}${opt('pendente', '⏳ A pagar', f.status)}${opt('pago', '✅ Pagos', f.status)}</select>
      <select class="input" name="precision" aria-label="Precisão">${opt('', 'Certos e estimados', f.precision)}${opt('exato', '✅ Valor certo', f.precision)}${opt('estimado', '≈ Estimados', f.precision)}</select>
      <div class="money-range">
        <label class="money-input sm"><span>R$</span><input class="input" name="min" inputmode="decimal" placeholder="mín." value="${esc(f.min)}" aria-label="Valor mínimo"></label>
        <span class="muted">até</span>
        <label class="money-input sm"><span>R$</span><input class="input" name="max" inputmode="decimal" placeholder="máx." value="${esc(f.max)}" aria-label="Valor máximo"></label>
      </div>
    </div>
    <div class="active-chips" id="active-chips"></div>
    <div class="summary-bar" id="summary"></div>
  </div>
  <div class="card"><div class="tx-list" id="list"></div><div id="more" style="text-align:center"></div></div>`;
}

function activeCount() {
  return Object.keys(EMPTY).filter((k) => !['q', 'from', 'to'].includes(k) && f[k]).length;
}

function chipLabel(k) {
  const find = (list, v) => (list.find((x) => x.key === v) || {});
  switch (k) {
    case 'kind': return f.kind === 'expense' ? '💸 Só gastos' : '💰 Só receitas';
    case 'category': { const c = category(f.category in Object.fromEntries(state.catalog.INCOME_CATEGORIES.map((x) => [x.key, 1])) ? 'income' : 'expense', f.category); return `${c.emoji} ${c.label}`; }
    case 'owner': return f.owner === 'casal' ? '💞 Casal' : `${avatarText(ownerInfo(f.owner).avatar)} ${ownerInfo(f.owner).name}`;
    case 'method': return `${method(f.method).emoji} ${method(f.method).label}`;
    case 'card': return f.card === 'mensal' ? '🔁 Mensais' : `${find(state.catalog.CARDS, f.card).emoji} ${find(state.catalog.CARDS, f.card).label}`;
    case 'type': return f.type === 'fixo' ? '📌 Fixos' : '🎲 Variáveis';
    case 'status': return f.status === 'pendente' ? '⏳ A pagar' : '✅ Pagos';
    case 'precision': return f.precision === 'estimado' ? '≈ Estimados' : '✅ Valor certo';
    case 'min': return `≥ ${money(parseMoney(f.min))}`;
    case 'max': return `≤ ${money(parseMoney(f.max))}`;
    default: return '';
  }
}

function filtered(month) {
  const range = periodRange(month);
  let base;
  if (f.period === 'mes') base = monthEntries(state, month).map((e) => ({ ...e, date: budgetDate(e) }));
  else if (f.period === 'todos') base = state.transactions.map((tx) => ({ tx, ym: tx.date.slice(0, 7), date: tx.date, cents: tx.amountCents, inst: 1, n: entriesFor(tx).length }));
  else base = allEntries(state).filter((e) => e.date >= range[0] && e.date <= range[1]);

  const q = norm(f.q);
  const min = parseMoney(f.min);
  const max = parseMoney(f.max);
  const list = base.filter(({ tx, cents }) => {
    if (f.kind && tx.kind !== f.kind) return false;
    if (f.category && tx.category !== f.category) return false;
    if (f.owner && tx.owner !== f.owner) return false;
    if (f.method && tx.paymentMethod !== f.method) return false;
    if (f.card === 'mensal' && tx.recurrence !== 'mensal') return false;
    if (f.card && f.card !== 'mensal' && tx.card !== f.card) return false;
    if (f.type && tx.type !== f.type) return false;
    if (f.status && (tx.kind !== 'expense' || tx.status !== f.status)) return false;
    if (f.precision && tx.precision !== f.precision) return false;
    if (Number.isFinite(min) && cents < min) return false;
    if (Number.isFinite(max) && cents > max) return false;
    if (q) {
      const hay = norm(`${tx.name} ${tx.merchant} ${tx.description} ${category(tx.kind, tx.category).label} ${ownerInfo(tx.owner).name}`);
      if (!q.split(/\s+/).every((w) => hay.includes(w))) return false;
    }
    return true;
  });
  const [key, dir] = f.sort.split('-');
  list.sort(sorter(key, dir === 'asc' ? 1 : -1));
  return list;
}

function sorter(key, s) {
  const when = (e) => `${e.date} ${e.date === e.tx.date ? txTime(e.tx) : '00:00'}`;
  const byDate = (a, b) => when(a).localeCompare(when(b)) * s || a.tx.createdAt.localeCompare(b.tx.createdAt) * s;
  switch (key) {
    case 'amount': return (a, b) => (a.cents - b.cents) * s || byDate(b, a);
    case 'name': return (a, b) => a.tx.name.localeCompare(b.tx.name, 'pt-BR') * s || byDate(b, a);
    case 'category': return (a, b) => category(a.tx.kind, a.tx.category).label.localeCompare(category(b.tx.kind, b.tx.category).label, 'pt-BR') * s || b.cents - a.cents;
    case 'due': return (a, b) => (a.tx.dueDate || '9999').localeCompare(b.tx.dueDate || '9999') * s || byDate(b, a);
    case 'created': return (a, b) => a.tx.createdAt.localeCompare(b.tx.createdAt) * s;
    default: return byDate;
  }
}

function periodText(month) {
  if (f.period === 'mes') return `em ${esc(monthLabel(month))}`;
  if (f.period === 'todos') return 'no histórico todo';
  const r = periodRange(month);
  return r ? `de ${esc(dateLabel(r[0].startsWith('0000') ? state.today : r[0]))} a ${esc(dateLabel(r[1].startsWith('9999') ? state.today : r[1]))}` : '';
}

function renderList(month, mode = '') {
  const list = filtered(month);
  let inc = 0, exp = 0;
  for (const e of list) e.tx.kind === 'income' ? (inc += e.cents) : (exp += e.cents);
  const active = Object.keys(EMPTY).filter((k) => !['q', 'from', 'to'].includes(k) && f[k]);
  $('#active-chips').innerHTML = active.length
    ? active.map((k) => `<button type="button" class="achip" data-clear-one="${k}" aria-label="Remover filtro ${esc(chipLabel(k))}">${esc(chipLabel(k))} ${ICON.close}</button>`).join('') + '<button type="button" class="link-clear" data-clear>Limpar tudo</button>'
    : '';
  $('#summary').innerHTML = `
    <span><b>${list.length}</b> ${list.length === 1 ? 'lançamento' : 'lançamentos'} ${periodText(month)}</span>
    <span style="color:var(--income)">Receitas <b>${money(inc)}</b></span>
    <span style="color:var(--expense)">Despesas <b>${money(exp)}</b></span>
    <span>Saldo <b>${money(inc - exp)}</b></span>
    ${list.length ? `<span class="muted">Média <b>${money(Math.round((inc + exp) / list.length))}</b></span>` : ''}
    <span class="sum-acts" style="margin-left:auto">${list.length ? selectButtonHtml() : ''}<button class="btn btn-ghost btn-sm" data-csv ${list.length ? '' : 'disabled'}>⬇️ Exportar CSV</button></span>`;

  if (!list.length) {
    $('#list').innerHTML = emptyState(state.transactions.length ? '🔍' : '🌱', state.transactions.length ? 'Nada encontrado' : 'Seu histórico começa aqui', state.transactions.length ? 'Tente outros filtros ou outro período.' : 'Use o botão + para registrar o primeiro gasto ou receita.');
    $('#more').innerHTML = '';
    return;
  }
  const shown = list.slice(0, limit);
  const showEntry = f.period !== 'todos';
  let html = '';
  if (f.sort.startsWith('date')) {
    let cur = null, chunk = [];
    const flush = () => {
      if (!chunk.length) return;
      const net = chunk.reduce((s, e) => s + (e.tx.masked ? 0 : e.tx.kind === 'income' ? e.cents : -e.cents), 0);
      html += `${dayHeader(cur, net)}${chunk.map((e) => txRow(e.tx, showEntry ? e : null)).join('')}`;
      chunk = [];
    };
    for (const e of shown) { if (e.date !== cur) { flush(); cur = e.date; } chunk.push(e); }
    flush();
  } else html = shown.map((e) => txRow(e.tx, showEntry ? e : null)).join('');
  const listEl = $('#list');
  if (mode === 'more') {
    revealIn(swapKeepScroll(listEl, html)); // só os novos entram, sem pular a página
  } else if (mode === 'less') {
    const tmp = document.createElement('div');
    tmp.innerHTML = html;
    const keep = tmp.children.length;
    const anchor = $('#more');
    collapseFrom(listEl, keep, anchor).then(() => { anchor.innerHTML = moreHtml(list.length); });
    return;
  } else {
    listEl.innerHTML = html;
    listEl.querySelectorAll('.tx').forEach((r, i) => { if (i < 14) { r.style.animationDelay = `${i * 22}ms`; r.classList.add('fade-row'); } });
  }
  $('#more').innerHTML = moreHtml(list.length);
}

function exportCsv(month) {
  const rows = filtered(month);
  const head = ['data', 'horario', 'tipo', 'nome', 'categoria', 'valor', 'certo_ou_estimado', 'fixo_ou_variavel', 'metodo', 'cartao', 'parcela', 'vencimento_conta', 'vencimento_cartao', 'status', 'de_quem', 'estabelecimento', 'descricao'];
  const q = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const lines = rows.map(({ tx, date, cents, inst, n }) => [
    date, txTime(tx), tx.kind === 'income' ? 'receita' : 'gasto', tx.name, category(tx.kind, tx.category).label, (cents / 100).toFixed(2).replace('.', ','),
    tx.precision, tx.type, tx.paymentMethod ? method(tx.paymentMethod).label : '', (state.catalog.CARDS.find((c) => c.key === tx.card) || {}).label || '',
    tx.recurrence === 'mensal' ? 'mensal' : n > 1 ? `${inst}/${n}` : '', tx.dueDate || '', tx.cardDueDate || '',
    tx.kind === 'expense' ? tx.status : '', ownerInfo(tx.owner).name, tx.merchant, tx.description,
  ].map(q).join(';'));
  const blob = new Blob(['﻿' + [head.join(';'), ...lines].join('\n')], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `suemari-${f.period === 'mes' ? month : f.period}.csv`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  toast('CSV gerado — abre direto no Excel ou Google Sheets.', { emoji: '📄' });
}

let curMonth;
let el;
function redraw(keepFocus) {
  const focused = keepFocus && document.activeElement?.name;
  const pos = focused && document.activeElement.selectionStart;
  el.innerHTML = filtersHtml();
  renderList(curMonth);
  if (focused) {
    const i = el.querySelector(`[name="${focused}"]`);
    if (i) { i.focus(); try { i.setSelectionRange(pos, pos); } catch { /* selects */ } }
  }
}

mountPage({
  page: 'historico',
  title: 'Histórico',
  monthPicker: true,
  sub: () => 'Tudo o que vocês lançaram. Busque, filtre, ordene, edite ou exclua.',
  render(page, { month }) {
    el = page;
    curMonth = month;
    redraw(true);
    if (page.dataset.bound) return;
    page.dataset.bound = '1';
    bindTxActions(page);
    mountBulkSelect(page, '#list');
    let t;
    page.addEventListener('input', (e) => {
      const n = e.target.name;
      if (!n || !(n in f)) return;
      f[n] = e.target.value;
      limit = 60;
      clearTimeout(t);
      // período/ordem redesenham os filtros (podem aparecer as datas); texto e valores só a lista
      if (['period', 'sort'].includes(n)) return redraw(false);
      if (['q', 'min', 'max', 'from', 'to'].includes(n)) { t = setTimeout(() => renderList(curMonth), 180); return; }
      redraw(true); // selects: atualiza também os atalhos e o contador
    });
    page.addEventListener('click', (e) => {
      const qc = e.target.closest('[data-quick]');
      if (qc) {
        const [k, v] = qc.dataset.quick.split(':');
        f[k] = f[k] === v ? '' : v;
        limit = 60;
        return redraw(false);
      }
      const one = e.target.closest('[data-clear-one]');
      if (one) { f[one.dataset.clearOne] = ''; return redraw(false); }
      if (e.target.closest('[data-toggle-adv]')) { showMore = !showMore; return redraw(false); }
      if (e.target.closest('[data-more]')) { limit += 60; renderList(curMonth, 'more'); }
      if (e.target.closest('[data-less]')) { e.target.closest('[data-less]').disabled = true; limit = 60; renderList(curMonth, 'less'); }
      if (e.target.closest('[data-csv]')) exportCsv(curMonth);
      if (e.target.closest('[data-clear]')) { Object.assign(f, EMPTY); redraw(false); }
    });
  },
});
void centsToInput;
