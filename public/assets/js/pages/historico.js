import { mountPage } from '../shell.js';
import { state, category, method, ownerInfo } from '../store.js';
import { monthEntries, entriesFor } from '../domain.js';
import { esc, money, norm, dateLabel, monthLabel } from '../fmt.js';
import { $, emptyState, toast } from '../ui.js';
import { txRow, bindTxActions } from '../txrow.js';
import { avatarHtml, avatarText } from '../avatars.js';

const f = { q: '', kind: '', category: '', owner: '', method: '', card: '', type: '', status: '', precision: '', period: 'mes', sort: 'date-desc' };
let limit = 60;

const opt = (v, label, cur) => `<option value="${esc(v)}" ${v === cur ? 'selected' : ''}>${esc(label)}</option>`;

function filtersHtml() {
  const cats = [...state.catalog.EXPENSE_CATEGORIES.map((c) => ({ ...c, g: 'Gastos' })), ...state.catalog.INCOME_CATEGORIES.map((c) => ({ ...c, g: 'Receitas' }))];
  return `
  <div class="card" style="margin-bottom:1.1rem">
    <div class="filters" id="filters">
      <label class="search"><span class="sr-only">Buscar</span><input class="input" name="q" placeholder="Buscar por nome, estabelecimento, descrição…" value="${esc(f.q)}"></label>
      <select class="input" name="period" aria-label="Período">${opt('mes', 'Mês selecionado', f.period)}${opt('todos', 'Todo o histórico', f.period)}</select>
      <select class="input" name="kind" aria-label="Tipo">${opt('', 'Gastos e receitas', f.kind)}${opt('expense', '💸 Só gastos', f.kind)}${opt('income', '💰 Só receitas', f.kind)}</select>
      <select class="input" name="category" aria-label="Categoria">${opt('', 'Todas as categorias', f.category)}
        <optgroup label="Gastos">${cats.filter((c) => c.g === 'Gastos').map((c) => opt(c.key, `${c.emoji} ${c.label}`, f.category)).join('')}</optgroup>
        <optgroup label="Receitas">${cats.filter((c) => c.g === 'Receitas').map((c) => opt(c.key, `${c.emoji} ${c.label}`, f.category)).join('')}</optgroup></select>
      <select class="input" name="owner" aria-label="Pessoa">${opt('', 'Todo mundo', f.owner)}${state.users.map((u) => opt(u.email, `${avatarText(u.avatar)} ${u.name}`, f.owner)).join('')}${opt('casal', '💞 Casal', f.owner)}</select>
      <select class="input" name="method" aria-label="Pagamento">${opt('', 'Qualquer pagamento', f.method)}${state.catalog.PAYMENT_METHODS.map((m) => opt(m.key, `${m.emoji} ${m.label}`, f.method)).join('')}</select>
      <select class="input" name="card" aria-label="Cartão">${opt('', 'Qualquer cartão', f.card)}${state.catalog.CARDS.map((c) => opt(c.key, `${c.emoji} ${c.label}`, f.card)).join('')}${opt('mensal', '🔁 Assinaturas mensais', f.card)}</select>
      <select class="input" name="type" aria-label="Fixo ou variável">${opt('', 'Fixos e variáveis', f.type)}${opt('fixo', '📌 Fixos', f.type)}${opt('variavel', '🎲 Variáveis', f.type)}</select>
      <select class="input" name="status" aria-label="Status">${opt('', 'Qualquer status', f.status)}${opt('pendente', '⏳ A pagar', f.status)}${opt('pago', '✅ Pagos', f.status)}</select>
      <select class="input" name="precision" aria-label="Precisão">${opt('', 'Certos e estimados', f.precision)}${opt('exato', '✅ Valor certo', f.precision)}${opt('estimado', '≈ Estimados', f.precision)}</select>
      <select class="input" name="sort" aria-label="Ordenar">${opt('date-desc', 'Mais recentes', f.sort)}${opt('date-asc', 'Mais antigos', f.sort)}${opt('amount-desc', 'Maior valor', f.sort)}${opt('amount-asc', 'Menor valor', f.sort)}</select>
    </div>
    <div class="summary-bar" id="summary"></div>
  </div>
  <div class="card"><div class="tx-list" id="list"></div><div id="more" style="text-align:center"></div></div>`;
}

function filtered(month) {
  const base = f.period === 'mes'
    ? monthEntries(state, month)
    : state.transactions.map((tx) => ({ tx, ym: tx.date.slice(0, 7), date: tx.date, cents: tx.amountCents, inst: 1, n: entriesFor(tx).length }));
  const q = norm(f.q);
  const list = base.filter(({ tx }) => {
    if (f.kind && tx.kind !== f.kind) return false;
    if (f.category && tx.category !== f.category) return false;
    if (f.owner && tx.owner !== f.owner) return false;
    if (f.method && tx.paymentMethod !== f.method) return false;
    if (f.card === 'mensal' && tx.recurrence !== 'mensal') return false;
    if (f.card && f.card !== 'mensal' && tx.card !== f.card) return false;
    if (f.type && tx.type !== f.type) return false;
    if (f.status && (tx.kind !== 'expense' || tx.status !== f.status)) return false;
    if (f.precision && tx.precision !== f.precision) return false;
    if (q) {
      const hay = norm(`${tx.name} ${tx.merchant} ${tx.description} ${category(tx.kind, tx.category).label} ${ownerInfo(tx.owner).name}`);
      if (!q.split(/\s+/).every((w) => hay.includes(w))) return false;
    }
    return true;
  });
  const [key, dir] = f.sort.split('-');
  const s = dir === 'asc' ? 1 : -1;
  list.sort((a, b) => (key === 'amount' ? (a.cents - b.cents) * s : a.date.localeCompare(b.date) * s || a.tx.createdAt.localeCompare(b.tx.createdAt) * s));
  return list;
}

function renderList(month) {
  const list = filtered(month);
  let inc = 0, exp = 0;
  for (const e of list) e.tx.kind === 'income' ? (inc += e.cents) : (exp += e.cents);
  $('#summary').innerHTML = `
    <span><b>${list.length}</b> lançamento(s)${f.period === 'mes' ? ` em ${esc(monthLabel(month))}` : ''}</span>
    <span style="color:var(--income)">Receitas <b>${money(inc)}</b></span>
    <span style="color:var(--expense)">Despesas <b>${money(exp)}</b></span>
    <span>Saldo <b>${money(inc - exp)}</b></span>
    <span style="margin-left:auto;display:flex;gap:.4rem">
      ${Object.entries(f).some(([k, v]) => !['period', 'sort'].includes(k) && v) ? '<button class="btn btn-soft btn-sm" data-clear>Limpar filtros</button>' : ''}
      <button class="btn btn-ghost btn-sm" data-csv ${list.length ? '' : 'disabled'}>⬇️ Exportar CSV</button>
    </span>`;

  if (!list.length) {
    $('#list').innerHTML = emptyState(state.transactions.length ? '🔍' : '🌱', state.transactions.length ? 'Nada encontrado' : 'Seu histórico começa aqui', state.transactions.length ? 'Tente outros filtros ou outro mês.' : 'Use o botão + para registrar o primeiro gasto ou receita.');
    $('#more').innerHTML = '';
    return;
  }
  const shown = list.slice(0, limit);
  let html = '';
  if (f.sort.startsWith('date')) {
    let cur = null, chunk = [];
    const flush = () => {
      if (!chunk.length) return;
      const net = chunk.reduce((s, e) => s + (e.tx.kind === 'income' ? e.cents : -e.cents), 0);
      html += `<div class="tx-day"><span>${esc(dateLabel(cur, { weekday: true }))}</span><span class="num">${net >= 0 ? '+' : '−'}${money(Math.abs(net))}</span></div>${chunk.map((e) => txRow(e.tx, f.period === 'mes' ? e : null)).join('')}`;
      chunk = [];
    };
    for (const e of shown) { if (e.date !== cur) { flush(); cur = e.date; } chunk.push(e); }
    flush();
  } else html = shown.map((e) => txRow(e.tx, f.period === 'mes' ? e : null)).join('');
  $('#list').innerHTML = html;
  $('#more').innerHTML = list.length > limit ? `<button class="btn btn-soft" data-more style="margin-top:1rem">Carregar mais (${list.length - limit})</button>` : '';
}

function exportCsv(month) {
  const rows = filtered(month);
  const head = ['data', 'tipo', 'nome', 'categoria', 'valor', 'certo_ou_estimado', 'fixo_ou_variavel', 'metodo', 'cartao', 'parcela', 'vencimento_conta', 'vencimento_cartao', 'status', 'de_quem', 'estabelecimento', 'descricao'];
  const q = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const lines = rows.map(({ tx, date, cents, inst, n }) => [
    date, tx.kind === 'income' ? 'receita' : 'gasto', tx.name, category(tx.kind, tx.category).label, (cents / 100).toFixed(2).replace('.', ','),
    tx.precision, tx.type, tx.paymentMethod ? method(tx.paymentMethod).label : '', (state.catalog.CARDS.find((c) => c.key === tx.card) || {}).label || '', tx.recurrence === 'mensal' ? 'mensal' : n > 1 ? `${inst}/${n}` : '', tx.dueDate || '', tx.cardDueDate || '',
    tx.kind === 'expense' ? tx.status : '', ownerInfo(tx.owner).name, tx.merchant, tx.description,
  ].map(q).join(';'));
  const blob = new Blob(['﻿' + [head.join(';'), ...lines].join('\n')], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `suemari-${f.period === 'mes' ? month : 'historico'}.csv`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  toast('CSV gerado — abre direto no Excel ou Google Sheets.', { emoji: '📄' });
}

let curMonth;
mountPage({
  page: 'historico',
  title: 'Histórico',
  monthPicker: true,
  sub: () => 'Tudo o que vocês lançaram. Busque, filtre, edite ou exclua.',
  render(el, { month }) {
    curMonth = month;
    const hadFocus = document.activeElement?.name === 'q';
    el.innerHTML = filtersHtml();
    renderList(month);
    if (hadFocus) { const i = $('[name=q]'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }
    if (!el.dataset.bound) {
      el.dataset.bound = '1';
      bindTxActions(el);
      let t;
      el.addEventListener('input', (e) => {
        if (!e.target.closest('#filters')) return;
        f[e.target.name] = e.target.value;
        limit = 60;
        clearTimeout(t);
        t = setTimeout(() => renderList(curMonth), e.target.name === 'q' ? 120 : 0);
      });
      el.addEventListener('click', (e) => {
        if (e.target.closest('[data-more]')) { limit += 60; renderList(curMonth); }
        if (e.target.closest('[data-csv]')) exportCsv(curMonth);
        if (e.target.closest('[data-clear]')) {
          Object.assign(f, { q: '', kind: '', category: '', owner: '', method: '', card: '', type: '', status: '', precision: '' });
          el.innerHTML = filtersHtml();
          renderList(curMonth);
        }
      });
    }
  },
});
