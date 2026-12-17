// Detalhe dos cards Receitas e Despesas do Painel: tocar no card abre uma janela com tudo destrinchado.
import { state, category, method, ownerInfo, isCouple } from './store.js';
import { whenKey, monthEntries, totals, sumBy, budgetDate, isMonthly, monthBills, cardSplit } from './domain.js';
import { esc, money, pct, monthName, monthShort, addMonths, ymOf, dateShort, daysInMonth } from './fmt.js';
import { openTxForm } from './txform.js';
import { modal } from './ui.js';
import { hbars, splitBar } from './charts.js';
import { txIconHtml } from './brands.js';
import { lookOf } from './cardart.js';
import { avatarHtml } from './avatars.js';

const CARD_COLOR = { itau: '#ff6a00', picpay: '#16d47c', bb: '#f8d800' };
const cardColor = (key) => state.cards?.[key]?.color || CARD_COLOR[key] || CARD_COLOR[state.cards?.[key]?.bank] || '#5b6472';
const sum = (list) => list.reduce((s, e) => s + e.cents, 0);
const isCard = (e) => e.tx.paymentMethod === 'credito' && e.tx.card;

/** Últimos 6 meses em barrinhas, com o mês aberto em destaque. */
function trend(month, kind) {
  const months = Array.from({ length: 6 }, (_, i) => addMonths(month, i - 5));
  const vals = months.map((m) => totals(monthEntries(state, m))[kind]);
  const max = Math.max(...vals.map(Math.abs), 1);
  return `<div class="kd-trend" role="img" aria-label="${esc(months.map((m, i) => `${monthName(m)}: ${money(vals[i])}`).join(', '))}">
    ${months.map((m, i) => `<div class="kd-tb${m === month ? ' on' : ''}${vals[i] < 0 ? ' neg' : ''}"><span class="kd-tv">${vals[i] ? money(vals[i]).replace(/,\d\d$/, '') : '—'}</span><i style="height:${Math.max(4, (Math.abs(vals[i]) / max) * 100)}%"></i><small>${esc(monthShort(m).split('/')[0])}</small></div>`).join('')}
  </div>`;
}

function delta(now, before, { goodWhenUp }) {
  if (!before) return '<span class="muted">sem dados do mês passado</span>';
  const d = (now - before) / before;
  if (Math.abs(d) < 0.005) return '<span class="muted">igual ao mês passado</span>';
  const good = goodWhenUp ? d > 0 : d < 0;
  return `<span class="delta ${good ? 'down-good' : 'up-bad'}">${d > 0 ? '▲' : '▼'} ${pct(Math.abs(d))}</span> vs. mês passado <span class="muted">(${money(before)})</span>`;
}

/** Uma linha de lançamento (sem ações: é só para ler). Surpresas aparecem sem nome. */
function line(e, { sub = '' } = {}) {
  const tx = e.tx;
  const c = category(tx.kind, tx.category);
  const o = ownerInfo(tx.owner);
  const name = tx.masked ? '🎁 Surpresa' : esc(tx.name);
  return `<li class="kd-line">
    <span class="kd-ico" aria-hidden="true">${tx.masked ? '🎁' : txIconHtml(tx, c.emoji)}</span>
    <span class="kd-who"><b>${name}${e.n > 1 ? ` <span class="tag">${e.inst}/${e.n}</span>` : ''}${tx.precision === 'estimado' ? ' <span class="tag warn">≈</span>' : ''}</b>
      <small>${esc(dateShort(budgetDate(e)))}${sub ? ` · ${sub}` : ''}${isCouple() ? ` · <span class="avatar xs ${o.color}">${avatarHtml(o.avatar)}</span> ${esc(o.name)}` : ''}</small></span>
    <b class="kd-v num">${money(e.cents)}</b></li>`;
}

const hero = (label, cents, foot, tone) => `<div class="kd-hero ${tone}" tabindex="-1" autofocus>
  <span class="kd-h-l">${label}</span><b class="kd-h-v num">${money(cents)}</b><span class="kd-h-f">${foot}</span></div>`;

const stat = (emoji, label, value, note = '') => `<div class="kd-stat"><span aria-hidden="true">${emoji}</span><small>${label}</small><b class="num">${value}</b>${note ? `<em>${note}</em>` : ''}</div>`;

// ---------------------------------------------------------------- Receitas
export function openIncomeDetail(month) {
  const list = monthEntries(state, month, 'income').sort((a, b) => whenKey(budgetDate(a), a.tx).localeCompare(whenKey(budgetDate(b), b.tx)));
  const total = sum(list);
  const prev = totals(monthEntries(state, addMonths(month, -1))).income;
  const isCurrent = month === ymOf(state.today);
  const arrived = list.filter((e) => budgetDate(e) <= state.today);
  const coming = list.filter((e) => budgetDate(e) > state.today);
  const estimated = sum(list.filter((e) => e.tx.precision === 'estimado'));
  const fixed = sum(list.filter((e) => e.tx.type === 'fixo' || isMonthly(e.tx)));
  const expense = totals(monthEntries(state, month)).expense;
  const cats = sumBy(list, (e) => e.tx.category).map((c) => ({ ...category('income', c.key), cents: c.cents, color: 'var(--income)' }));
  const people = isCouple() ? sumBy(list, (e) => e.tx.owner).map((p) => { const o = ownerInfo(p.key); return { label: o.name, cents: p.cents, color: `var(--${o.color || 'casal'})` }; }) : [];
  const biggest = [...list].sort((a, b) => b.cents - a.cents)[0];
  const covers = expense ? total / expense : null;

  const body = !list.length
    ? `<div class="kd-empty"><span aria-hidden="true">🌱</span><p>Nenhuma receita em ${esc(monthName(month))} ainda.</p><button class="btn btn-lime" data-close data-kd-new="income">💰 Lançar uma receita</button></div>`
    : `${hero(`Receitas de ${esc(monthName(month))}`, total, delta(total, prev, { goodWhenUp: true }), 'income')}
    <div class="kd-stats">
      ${isCurrent ? stat('✅', 'Já caiu', money(sum(arrived)), `${arrived.length} ${arrived.length === 1 ? 'entrada' : 'entradas'}`) : stat('🧾', 'Entradas', String(list.length))}
      ${isCurrent ? stat('⏳', 'Ainda vai cair', money(sum(coming)), coming[0] ? `próxima ${esc(dateShort(budgetDate(coming[0])))}` : 'nada pendente') : stat('🏆', 'Maior', money(biggest.cents), esc(biggest.tx.masked ? 'surpresa' : biggest.tx.name))}
      ${stat('🔁', 'Fixas', money(fixed), total ? `${pct(fixed / total)} do total` : '')}
      ${stat('🛟', 'Cobre as despesas', covers == null ? '—' : covers >= 1 ? `${covers.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}×` : pct(covers), covers == null ? 'sem gastos' : covers >= 1 ? `sobra ${money(total - expense)}` : `faltam ${money(expense - total)}`)}
    </div>
    ${estimated ? `<p class="kd-note">≈ <b>${money(estimated)}</b> ainda é valor aproximado. Ajuste quando souber o certo.</p>` : ''}
    <section class="kd-sec"><h3>📈 Últimos 6 meses</h3>${trend(month, 'income')}</section>
    <section class="kd-sec"><h3>🏷️ De onde vem</h3>${hbars(cats, { color: 'var(--income)' })}</section>
    ${people.length > 1 ? `<section class="kd-sec"><h3>👥 Por pessoa</h3>${splitBar(people)}</section>` : ''}
    <section class="kd-sec"><h3>🧾 Todas as receitas <span class="muted">(${list.length})</span></h3><ul class="kd-list">${list.map((e) => line(e, { sub: esc(category('income', e.tx.category).label) })).join('')}</ul></section>`;

  openSheet('💰 Receitas', body, month);
}

// ---------------------------------------------------------------- Despesas
export function openExpenseDetail(month) {
  const list = monthEntries(state, month, 'expense').sort((a, b) => whenKey(budgetDate(a), a.tx).localeCompare(whenKey(budgetDate(b), b.tx)));
  const total = sum(list);
  const prev = totals(monthEntries(state, addMonths(month, -1))).expense;
  const onCard = list.filter(isCard);
  const offCard = list.filter((e) => !isCard(e));
  const sp = cardSplit(state, month);
  const cardTotal = sp.bought;
  const pending = sp.pending;
  const advanced = sp.paid;
  const estimated = sum(list.filter((e) => e.tx.precision === 'estimado'));
  const fixed = sum(list.filter((e) => e.tx.type === 'fixo' || isMonthly(e.tx)));
  const income = totals(monthEntries(state, month)).income;
  const isCurrent = month === ymOf(state.today);
  const days = isCurrent ? Number(state.today.slice(8)) : daysInMonth(month);
  const variable = sum(list.filter((e) => e.tx.type !== 'fixo' && !isMonthly(e.tx) && !(e.n > 1)));
  const perDay = days ? variable / days : 0;

  // por cartão: quanto foi comprado no mês e em que fatura vai cair
  const cards = sp.cards.map((c) => ({ ...c, cents: c.bought, look: lookOf(c.key), dues: [...new Set(c.items.map((e) => e.ym))].sort() }));
  const parts = [{ label: 'Pix, débito e boletos', cents: sum(offCard), color: 'var(--expense)' }, { label: 'Já adiantado no cartão', cents: advanced, color: '#f5b400' }, ...cards.map((c) => ({ label: `${c.look.name} a pagar`, cents: c.pending, color: cardColor(c.key) }))];

  const methods = sumBy(offCard, (e) => e.tx.paymentMethod).map((m) => { const x = method(m.key); return { label: x.label, emoji: x.emoji, cents: m.cents, color: 'var(--expense)' }; });
  const cats = sumBy(list, (e) => e.tx.category).slice(0, 6).map((c) => ({ ...category('expense', c.key), cents: c.cents, color: 'var(--expense)' }));
  const top = [...list].sort((a, b) => b.cents - a.cents).slice(0, 5);

  const cardBlock = (c) => `<details class="kd-card">
      <summary><span class="kd-swatch" style="background:${c.look.grad}" aria-hidden="true"></span>
        <span class="kd-who"><b>${esc(c.look.name)}</b><small>${c.items.length} ${c.items.length === 1 ? 'compra' : 'compras'} · fatura de ${c.dues.map((y) => esc(monthName(y).toLowerCase())).join(' e ')}</small></span>
        <span class="kd-v"><b class="num">${money(c.pending)}</b>${c.paid ? `<small>${c.pending ? 'falta pagar' : 'tudo pago ✅'}</small>` : ''}</span></summary>
      ${c.paid ? `<p class="kd-adv"><span>${money(c.bought)} em compras</span><span>− ⚡ ${money(c.paid)} já ${state.cards?.[c.key]?.paidInvoices && c.pending === 0 ? 'pago' : 'adiantado'}</span><b>= ${money(c.pending)} falta pagar</b></p>` : ''}
      <ul class="kd-list">${c.items.map((e) => line(e, { sub: `fatura ${esc(monthShort(e.ym))}` })).join('')}</ul>
    </details>`;

  const body = !list.length
    ? `<div class="kd-empty"><span aria-hidden="true">🌵</span><p>Nenhum gasto em ${esc(monthName(month))} ainda.</p><button class="btn btn-primary" data-close data-kd-new="expense">💸 Lançar um gasto</button></div>`
    : `${hero(`Despesas de ${esc(monthName(month))}${pending ? ' · sem o que falta no cartão' : ''}`, total - pending, `${pending ? `com 💳 cartões: <b class="num">${money(total)}</b><br>` : ''}${delta(total, prev, { goodWhenUp: false })}`, 'expense')}
    <p class="kd-sum">${cardTotal ? `<span>${money(sum(offCard))} <small>fora do cartão</small></span>${advanced ? `<i>+</i><span>⚡ ${money(advanced)} <small>já adiantado</small></span>` : ''}<i>+</i><span>💳 ${money(pending)} <small>falta pagar no cartão</small></span><i>=</i><b>${money(total)}</b>` : `<span>Nada no cartão em ${esc(monthName(month))}.</span>`}</p>
    <div class="kd-stats">
      ${stat('💳', 'Falta no cartão', money(pending), advanced ? `${money(cardTotal)} em compras − ${money(advanced)} adiantado` : total ? `${pct(cardTotal / total)} do total` : '')}
      ${stat('📌', 'Fixas', money(fixed), total ? `${pct(fixed / total)} do total` : '')}
      ${stat('☕', 'Dia a dia', `${money(perDay)}/dia`, `${days} ${days === 1 ? 'dia' : 'dias'} · só variáveis`)}
      ${stat('⚖️', 'Da renda', income ? pct(total / income) : '—', income ? (total <= income ? `sobra ${money(income - total)}` : `passou ${money(total - income)}`) : 'sem receitas')}
    </div>
    ${estimated ? `<p class="kd-note">≈ <b>${money(estimated)}</b> ainda é valor aproximado.</p>` : ''}
    <section class="kd-sec"><h3>🧮 Como se divide</h3>${splitBar(parts.filter((p) => p.cents))}</section>
    ${cards.length ? `<section class="kd-sec"><h3>💳 Cartões <span class="muted">· compras feitas em ${esc(monthName(month).toLowerCase())}</span></h3>${cards.map(cardBlock).join('')}
      <p class="hint">As compras contam no mês em que foram feitas. A cobrança continua na fatura certa, em <a href="/app/cartoes">Cartões</a>.</p></section>` : ''}
    ${methods.length ? `<section class="kd-sec"><h3>💸 Fora do cartão</h3>${hbars(methods, { color: 'var(--expense)' })}</section>` : ''}
    <section class="kd-sec"><h3>🏷️ Para onde foi</h3>${hbars(cats, { color: 'var(--expense)', total })}</section>
    <section class="kd-sec"><h3>📈 Últimos 6 meses</h3>${trend(month, 'expense')}</section>
    <section class="kd-sec"><h3>🔝 Maiores gastos</h3><ul class="kd-list">${top.map((e) => line(e, { sub: esc(isCard(e) ? `💳 ${lookOf(e.tx.card).name}` : method(e.tx.paymentMethod).label) })).join('')}</ul></section>
    <details class="kd-sec kd-all"><summary><h3>🧾 Todos os gastos <span class="muted">(${list.length})</span></h3></summary><ul class="kd-list">${list.map((e) => line(e, { sub: esc(isCard(e) ? `💳 ${lookOf(e.tx.card).name}` : category('expense', e.tx.category).label) })).join('')}</ul></details>`;

  openSheet('💸 Despesas', body, month);
}

// ---------------------------------------------------------------- Saldo
export function openBalanceDetail(month) {
  const all = monthEntries(state, month);
  const t = totals(all);
  const sp = cardSplit(state, month);
  const card = sp.pending;
  const adv = sp.paid;
  const off = t.expense - sp.bought;
  const noCard = t.income - off - adv;
  const prevT = totals(monthEntries(state, addMonths(month, -1)));
  const isCurrent = month === ymOf(state.today);
  const left = isCurrent ? daysInMonth(month) - Number(state.today.slice(8)) + 1 : 0;
  const incomeToCome = isCurrent ? sum(all.filter((e) => e.tx.kind === 'income' && budgetDate(e) > state.today)) : 0;
  const billsOpen = monthBills(state, month).filter((b) => !b.paid);
  const billsToPay = billsOpen.reduce((s2, b) => s2 + b.cents, 0);
  const free = t.balance;
  const row = (sign, label, cents, cls = '') => `<li class="kd-eq ${cls}"><span class="kd-sign">${sign}</span><span>${label}</span><b class="num">${money(cents)}</b></li>`;
  const tone = t.balance >= 0 ? 'good' : 'bad';
  const body = !all.length
    ? `<div class="kd-empty"><span aria-hidden="true">🪙</span><p>Nada lançado em ${esc(monthName(month))} ainda.</p></div>`
    : `${hero(`Saldo de ${esc(monthName(month))}${card ? ' · sem os cartões' : ''}`, noCard, `${card ? `com 💳 cartões: <b class="num">${money(t.balance)}</b><br>` : ''}${t.balance >= 0 ? 'no azul 💚' : 'no vermelho — bora ajustar'}`, `balance ${tone}`)}
    <section class="kd-sec"><h3>🧮 A conta do mês</h3>
      <ul class="kd-eqs">
        ${row('', '💰 Receitas', t.income, 'inc')}
        ${row('−', '💸 Despesas fora do cartão', off, 'exp')}
        ${adv ? row('−', '⚡ Já adiantado no cartão', adv, 'exp') : ''}
        ${row('=', '<b>Saldo sem os cartões</b>', noCard, 'sub')}
        ${card ? row('−', '💳 Falta pagar nos cartões', card, 'exp') : ''}
        ${card ? row('=', '<b>Saldo com os cartões</b>', t.balance, `tot ${tone}`) : ''}
      </ul></section>
    <div class="kd-stats">
      ${stat('🐷', 'Guardado', t.income ? pct(Math.max(0, t.savingsRate)) : '—', 'da renda do mês')}
      ${stat('📅', 'Mês passado', money(prevT.balance), prevT.income || prevT.expense ? (t.balance >= prevT.balance ? `▲ ${money(t.balance - prevT.balance)} melhor` : `▼ ${money(prevT.balance - t.balance)} pior`) : 'sem dados')}
      ${isCurrent ? stat('⏳', 'Ainda vai cair', money(incomeToCome), 'receitas até o fim do mês') : stat('💳', 'Peso do cartão', t.expense ? pct(card / t.expense) : '—', 'das despesas')}
      ${stat('🧾', 'Contas a pagar', money(billsToPay), billsOpen.length ? `${billsOpen.length} ${billsOpen.length === 1 ? 'conta aberta' : 'contas abertas'}` : 'tudo pago ✅')}
    </div>
    ${isCurrent && left > 0 ? `<p class="kd-note kd-free">${free > 0 ? `Dá para gastar <b>${money(Math.floor(free / left))}</b> por dia nos ${left} ${left === 1 ? 'dia que falta' : 'dias que faltam'} e ainda fechar no azul.` : `O mês já fechou no vermelho em <b>${money(-free)}</b>. Segurar os gastos nos ${left} ${left === 1 ? 'dia que falta' : 'dias que faltam'} ajuda.`}</p>` : ''}
    <section class="kd-sec"><h3>📊 Receitas × despesas</h3>${splitBar([{ label: 'Fora do cartão', cents: off, color: 'var(--expense)' }, { label: 'Já adiantado', cents: adv, color: '#f5b400' }, { label: 'Falta no cartão', cents: card, color: '#ff8a2a' }, { label: 'Sobra', cents: Math.max(0, t.balance), color: 'var(--income)' }].filter((p2) => p2.cents))}</section>
    <section class="kd-sec"><h3>📈 Saldo nos últimos 6 meses</h3>${trend(month, 'balance')}</section>
    <div class="kd-links"><button class="btn btn-soft" data-kd-go="income">💰 Ver receitas</button><button class="btn btn-soft" data-kd-go="expense">💸 Ver despesas</button></div>`;
  openSheet('🪙 Saldo do mês', body, month);
}

function openSheet(title, body, month) {
  modal({
    title,
    body: `<div class="kd">${body}</div>`,
    foot: `<a class="btn btn-ghost" href="/app/relatorios">📊 Relatórios</a><button class="btn btn-primary" data-close>Fechar</button>`,
    onMount(root, close) {
      root.classList.add('kd-modal');
      root.addEventListener('click', (e) => {
        const b = e.target.closest('[data-kd-new]');
        if (b) setTimeout(() => openTxForm({ kind: b.dataset.kdNew }), 220);
        const g = e.target.closest('[data-kd-go]');
        if (g) { close(); setTimeout(() => (g.dataset.kdGo === 'income' ? openIncomeDetail : openExpenseDetail)(month), 220); }
      });
    },
  });
}

