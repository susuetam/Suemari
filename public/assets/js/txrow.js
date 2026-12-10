// Linha de lançamento reutilizada no painel e no histórico + ações (editar, duplicar, pagar, excluir com desfazer).
import { state, isCouple, category, method, ownerInfo, deleteTx, createTx, payTx, updateTx, skipMonth, reactTx } from './store.js';
import { brandIcon, txIconHtml, merchantBrand, BRAND_NOTE } from './brands.js';
import { esc, money, dateLabel, dayNum, monthShort, monthLabel, ymOf, addMonths, addDays } from './fmt.js';
import { toast, toastError, confirmDialog, pointsPop, confetti, modal, sound, settleFixed } from './ui.js';
import { openTxForm } from './txform.js';
import { monthlyStartYm, occurrence, isMonthly, entriesFor, monthBills } from './domain.js';
import { avatarHtml, avatarText } from './avatars.js';
import { ICON, checkBox } from './icons.js';
import { peekSlider, setRowRenderer } from './peek.js';

/** Horário do gasto: o informado no formulário ou, nos antigos, a hora em que foi lançado. */
export function txTime(tx) {
  if (tx.time) return tx.time;
  const d = new Date(tx.createdAt);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

const REACTIONS = ['😂', '❤️', '🤨', '😱', '👏', '🙄', '🤔 precisava?'];

function reactionsHtml(tx, actions) {
  if (!isCouple()) return '<span></span>';
  const r = tx.reactions || {};
  const list = Object.entries(r);
  const mine = r[state.me.email];
  const chips = list.map(([email, emoji]) => {
    const u = state.users.find((x) => x.email === email);
    return `<button type="button" class="rx ${email === state.me.email ? 'mine' : ''}" ${email === state.me.email && actions ? `data-act="react" data-emoji="${esc(emoji)}"` : 'tabindex="-1"'} title="${esc(u?.name || '')} reagiu">${esc(emoji)}<span class="avatar ${u?.color || ''}">${u ? avatarHtml(u.avatar) : ''}</span></button>`;
  }).join('');
  const add = actions && !mine ? `<button type="button" class="rx-add" data-act="react-open" aria-label="Reagir a ${esc(tx.name)}" title="Reagir">😊<i>+</i></button>` : '';
  return chips || add ? `<div class="rx-row">${chips}${add}</div>` : '<span></span>';
}

/** @param entry opcional: {cents, inst, n} quando a linha representa uma parcela */
export function txRow(tx, entry = null, { actions = true } = {}) {
  if (tx.masked) {
    const by = state.users.find((u) => u.email === tx.createdBy);
    return `<div class="tx surprise-row no-actions" data-tx="${esc(tx.id)}">
      <div class="t-ico" aria-hidden="true">🎁</div>
      <div class="t-main"><div class="t-name">Surpresa ${by ? `de ${esc(by.name)}` : ''} 🤫</div>
        <div class="t-when">📅 ${esc(dateLabel(entry?.date || tx.date, { weekday: true }))}</div>
        <div class="t-meta"><span class="tag lime">🎀 revela em ${esc(dateLabel(tx.surpriseUntil))}</span><span class="tag">nada de espiar!</span></div></div>
      <div class="t-amount num">R$ •••<small>segredo</small></div>
      ${peekSlider(tx)}
    </div>`;
  }
  const c = category(tx.kind, tx.category);
  const o = ownerInfo(tx.owner);
  const isExp = tx.kind === 'expense';
  const isFixoExp = isExp && tx.type === 'fixo';
  const tags = [];
  tags.push(`<span class="tag">${esc(c.label)}</span>`);
  const cardInfo = tx.card && state.catalog.CARDS.find((x) => x.key === tx.card);
  const CARD_SHORT = { bb: 'BB' };
  const mLabel = cardInfo ? `Crédito ${CARD_SHORT[cardInfo.key] || cardInfo.label}` : tx.autoDay ? `${method(tx.paymentMethod).label} · todo dia ${tx.autoDay}` : method(tx.paymentMethod).label;
  if (isExp && tx.paymentMethod) tags.push(`<span class="tag ${tx.autoDay ? 'income' : ''}">${method(tx.paymentMethod).emoji} ${esc(mLabel)}</span>`);
  const monthlySub = isMonthly(tx);
  if (monthlySub) tags.push(tx.endMonth ? `<span class="tag">⏹️ encerrada · última em ${monthShort(tx.endMonth)}</span>` : `<span class="tag lime">🔁 ${tx.kind === 'income' && tx.payDay ? `todo dia ${tx.payDay}` : 'mensal'}</span>`);
  if (tx.type === 'fixo' && !monthlySub && !isExp) tags.push(`<span class="tag dark">📌 ${isExp ? 'Fixo' : 'Fixa'}</span>`);
  if (tx.precision === 'estimado') tags.push('<span class="tag warn">≈ estimado</span>');
  if (monthlySub) { /* já marcada como mensal */ } else if (entry && entry.n > 1) tags.push(`<span class="tag lime">parcela ${entry.inst}/${entry.n}</span>`);
  else if (tx.installments > 1) tags.push(`<span class="tag lime">${tx.installments}x</span>`);
  // situação de pagamento (contas fixas de qualquer forma de pagamento e contas com vencimento)
  const isBill = isExp && (tx.type === 'fixo' || tx.dueDate) && (!isMonthly(tx) || entry);
  const oc = isBill ? occurrence(tx, entry, state.today) : null;
  if (oc) {
    const dueWord = tx.autoDay ? 'desconta' : isMonthly(tx) ? 'fatura' : 'vence';
    if (oc.paid) tags.push(`<span class="tag good">✓ paga${oc.early ? ` · ⚡ adiantada ${oc.early} dia${oc.early > 1 ? 's' : ''}` : oc.onTime ? ' em dia' : ''}</span>`);
    else if (oc.confirm) tags.push(`<span class="tag warn">🔄 descontou dia ${dayNum(oc.due)} · confirme</span>`);
    else if (oc.due) tags.push(`<span class="tag ${oc.late ? 'bad' : 'warn'}">${oc.late ? `⚠️ atrasada · venceu ${dateLabel(oc.due)}` : `⏳ ${dueWord} ${tx.type === 'fixo' ? `dia ${dayNum(oc.due)}` : dateLabel(oc.due)}`}</span>`);
  }
  if (tx.overrideOf && tx.overrideYm) tags.push(`<span class="tag warn">📅 ajustado só em ${esc(monthShort(tx.overrideYm))}</span>`);
  if (entry?.custom) tags.push(`<span class="tag warn">✏️ valor só de ${esc(monthShort(entry.ym))}</span>`);
  if (tx.merchant) { const mb = merchantBrand(tx.merchant, '', tx.category); tags.push(`<span class="tag">${mb ? brandIcon(mb, { size: '1.2em' }) : '🏪'} ${esc(tx.merchant)}</span>`); }
  { const nb = !tx.masked && merchantBrand(tx.merchant, tx.name, tx.category); if (nb && BRAND_NOTE[nb.name]) tags.push(`<span class="tag brand-note">${esc(BRAND_NOTE[nb.name])}</span>`); }
  if (tx.surpriseUntil && tx.surpriseUntil > state.today) tags.push(`<span class="tag lime">🤫 surpresa até ${esc(dateLabel(tx.surpriseUntil))}</span>`);
  if (isExp && tx.owner === 'casal' && tx.payer) { const p = state.users.find((u) => u.email === tx.payer); if (p) tags.push(`<span class="tag">💳 pago por ${esc(p.name)}</span>`); }

  const amount = entry ? entry.cents : tx.amountCents;
  const sub = monthlySub ? 'por mês' : entry && entry.n > 1 ? `de ${money(tx.amountCents)}` : '';
  const actionsHtml = actions ? `<div class="t-actions">
      ${oc ? `<button class="paybox ${oc.paid ? 'on' : ''}" data-act="toggle-pay" data-ym="${esc(entry?.ym || '')}" role="checkbox" aria-checked="${oc.paid}" aria-label="${oc.paid ? `Desmarcar pagamento de ${esc(tx.name)}` : `Marcar ${esc(tx.name)} como paga`}" title="${oc.paid ? 'Paga · toque para desmarcar' : 'Marcar como paga'}">${checkBox(oc.paid)}<span>${oc.paid ? 'Paga' : 'Paguei'}</span></button>` : ''}
      <span class="t-icons">
      ${monthlySub ? (tx.endMonth
        ? `<button class="icon-btn" data-act="resume" title="${isExp ? 'Reativar assinatura' : 'Reativar recebimento'}" aria-label="Reativar ${esc(tx.name)}">${ICON.play}</button>`
        : `<button class="icon-btn" data-act="end" title="${isExp ? 'Encerrar assinatura' : 'Parar de receber'}" aria-label="Encerrar ${esc(tx.name)}">${ICON.stop}</button>`) : ''}
      <button class="icon-btn" data-act="edit" title="Editar" aria-label="Editar ${esc(tx.name)}">${ICON.edit}</button>
      <button class="icon-btn" data-act="dup" title="Duplicar" aria-label="Duplicar ${esc(tx.name)}">${ICON.copy}</button>
      <button class="icon-btn danger-ico" data-act="del" title="Excluir" aria-label="Excluir ${esc(tx.name)}">${ICON.trash}</button>
      </span>
    </div>` : '';
  const rx = reactionsHtml(tx, actions);
  return `
  <div class="tx${actions ? '' : ' no-actions'}${isExp ? '' : ' is-income'}${isFixoExp ? ' is-fixo' : ''}" data-tx="${esc(tx.id)}"${entry?.ym ? ` data-ym="${esc(entry.ym)}"` : ''} data-cents="${amount}" tabindex="0">
    ${isFixoExp ? '<span class="fx-pin" role="img" aria-label="Gasto fixo" title="Gasto fixo">📌</span>' : ''}
    <div class="t-ico${merchantBrand(tx.merchant, tx.name, tx.category) && !tx.masked ? ' has-brand' : ''}" aria-hidden="true">${txIconHtml(tx, c.emoji)}<span class="avatar ${o.color}" title="${esc(o.name)}">${avatarHtml(o.avatar)}</span></div>
    <div class="t-head">
      <div class="t-name" title="${esc(tx.description || tx.name)}">${esc(tx.name)}</div>
      <div class="t-when"><span class="nw">${esc(dateLabel(entry?.date || tx.date, { weekday: true }))}</span>${!entry || entry.date === tx.date ? ` · <span class="nw">${esc(txTime(tx))}</span>` : ` · ${isExp ? `<span class="nw" title="Data da compra">compra ${esc(dateLabel(tx.date))}</span>` : `<span class="nw" title="Lançada em">desde ${esc(dateLabel(tx.date))}</span>`}`}</div>
    </div>
    <div class="t-amount num ${isExp ? '' : 'income'}">${isExp ? '−' : '+'}${money(amount)}<small>${esc(sub || (isCouple() ? o.name : ''))}</small></div>
    <div class="t-meta">${tags.join('')}</div>
    ${rx || actionsHtml ? `<div class="t-foot">${rx}${actionsHtml}</div>` : ''}
  </div>`;
}

/** Marca/desmarca "paguei" (no mês da ocorrência, quando a conta é mensal). */
// Pagar com sabor: o quadradinho se encolhe antes (antecipação), o check estoura com um
// anel (ação secundária) e a última conta do mês fecha com festa (final marcante).
const quiet = () => document.documentElement.classList.contains('reduce-motion');
function burstPaid(id, rect) {
  if (quiet()) return;
  // a lista se reordena ao pagar: o estouro fica no lugar onde a pessoa tocou
  if (rect && rect.width) {
    const fx = document.createElement('span');
    fx.className = 'pay-fx';
    fx.setAttribute('aria-hidden', 'true');
    fx.style.cssText = `left:${rect.left + rect.width / 2}px;top:${rect.top + rect.height / 2}px`;
    fx.innerHTML = ICON.check;
    document.body.append(fx);
    setTimeout(() => fx.remove(), 700);
  }
  requestAnimationFrame(() => {
    document.querySelectorAll(`[data-tx="${CSS.escape(id)}"] :is(.pc-box.on, .box)`).forEach((b) => {
      if (b.classList.contains('box') && !b.closest('.check-row.paid')) return;
      b.classList.remove('pay-burst'); void b.offsetWidth; b.classList.add('pay-burst');
      b.addEventListener('animationend', () => b.classList.remove('pay-burst'), { once: true });
    });
  });
}
function monthClosed(t, entry, month) {
  const yms = [...new Set([month, entry?.ym, t.dueDate && ymOf(t.dueDate), ymOf(state.today)].filter(Boolean))];
  for (const ym of yms) {
    const bills = monthBills(state, ym);
    if (bills.length >= 2 && bills.some((b) => b.tx.id === t.id) && bills.every((b) => b.paid)) return ym;
  }
  return null;
}

export async function togglePay(tx, entry, anchor) {
  const before = occurrence(tx, entry, state.today);
  const month = isMonthly(tx) ? entry?.ym : undefined;
  const box = anchor?.matches?.('.pc-box, .box') ? anchor : anchor?.querySelector?.('.pc-box, .box');
  if (!before.paid && box && !quiet()) box.classList.add('pay-wind');
  const rect = box?.getBoundingClientRect();
  try {
    const t = await payTx(tx.id, !before.paid, month);
    if (before.paid) return toast(`${t.name}: pagamento desmarcado.`, { emoji: '↩️' });
    burstPaid(t.id, rect);
    const now = occurrence(t, entry, state.today);
    const undo = { action: 'Desfazer', onAction: () => payTx(t.id, false, month).catch(toastError) };
    const closed = monthClosed(t, entry, month);
    if (now.onTime) pointsPop('+5 pts', anchor);
    if (closed) {
      { const ml = monthLabel(closed); confetti({ count: 120, say: `${ml[0].toUpperCase()}${ml.slice(1)} quitado! 🎉` }); }
      sound('tada');
      return toast(`Todas as contas de ${monthLabel(closed)} pagas! ${isCouple() ? 'Vocês arrasam.' : 'Você arrasa.'}`, { emoji: '🏁', ...undo });
    }
    if (now.onTime) {
      if (now.early) {
        confetti({ count: 70, say: `Adiantada ${now.early} dia${now.early > 1 ? 's' : ''}! ⚡` });
        toast(`${t.name} adiantada ${now.early} dia${now.early > 1 ? 's' : ''}! ⚡ Organização nível máximo.`, { emoji: '⚡', ...undo });
      } else toast(`${t.name} paga em dia! Pontualidade é tudo.`, { emoji: '⏰', ...undo });
    } else toast(`${t.name} marcada como paga.`, { emoji: '✅', ...undo });
  } catch (err) {
    toastError(err);
  } finally {
    box?.classList.remove('pay-wind');
  }
}
export const payBill = (tx, anchor) => togglePay(tx, null, anchor);

/** Delegação de eventos para listas de lançamentos. */
export function bindTxActions(container) {
  container.addEventListener('click', async (e) => {
    const btn = e.target.closest('[data-act]');
    if (!btn) return;
    const row = btn.closest('[data-tx]');
    const tx = state.transactions.find((t) => t.id === row?.dataset.tx);
    if (!tx) return;
    const act = btn.dataset.act;
    if (act === 'react-open') return openReactions(tx, btn);
    if (act === 'react') {
      try { await reactTx(tx.id, btn.dataset.emoji); } catch (err) { toastError(err); }
      return;
    }
    if (act === 'edit') {
      const ym = row.dataset.ym;
      const entry = ym && isMonthly(tx) ? entriesFor(tx, addMonths(ym, 1)).find((x) => x.ym === ym) : null;
      return openTxForm({ tx, entry });
    }
    if (act === 'dup') return openTxForm({ tx, duplicate: true });
    if (act === 'pay') return payBill(tx, btn);
    if (act === 'toggle-pay') {
      const ym = btn.dataset.ym;
      const entry = ym ? entriesFor(tx, ym).find((x) => x.ym === ym) || null : null;
      return togglePay(tx, entry, btn);
    }
    if (act === 'end') {
      const start = monthlyStartYm(tx);
      const today = ymOf(state.today);
      const last = start > today ? start : today;
      const ok = await confirmDialog({
        title: `Encerrar “${tx.name}”?`,
        message: tx.kind === 'income'
          ? `O recebimento de ${monthShort(last)} continua e ele para a partir de ${monthShort(addMonths(last, 1))}. Os meses anteriores ficam no histórico.`
          : tx.autoDay
          ? `O desconto de ${monthShort(last)} continua valendo e ele some a partir de ${monthShort(addMonths(last, 1))}. Lembre de cancelar também no banco! Os meses anteriores ficam no histórico.`
          : `Ela continua na fatura de ${monthShort(last)} e some a partir de ${monthShort(addMonths(last, 1))}. Os meses anteriores ficam no histórico.`,
        confirm: tx.kind === 'income' ? 'Parar de receber' : tx.autoDay ? 'Encerrar desconto' : 'Encerrar assinatura',
        emoji: '⏹️',
      });
      if (!ok) return;
      try {
        await updateTx(tx.id, { endMonth: last });
        toast(tx.kind === 'income' ? `${tx.name}: recebimento encerrado.` : `${tx.name} encerrada. Menos uma cobrança! 🎉`, { emoji: '⏹️', action: 'Desfazer', onAction: () => updateTx(tx.id, { endMonth: null }).catch(toastError) });
      } catch (err) { toastError(err); }
      return;
    }
    if (act === 'resume') {
      try {
        await updateTx(tx.id, { endMonth: null });
        toast(`${tx.name} reativada: volta a entrar todo mês.`, { emoji: '🔁' });
      } catch (err) { toastError(err); }
      return;
    }
    if (act === 'del' && isMonthly(tx) && row.dataset.ym) return deleteMonthly(tx, row.dataset.ym, row);
    if (act === 'del') {
      const ok = await confirmDialog({
        title: `Excluir “${tx.name}”?`,
        message: tx.overrideOf && state.transactions.some((t) => t.id === tx.overrideOf)
          ? `${monthShort(tx.overrideYm)} volta a usar o valor normal da conta que se repete.`
          : tx.recurrence === 'mensal'
          ? 'Some de TODOS os meses, inclusive os passados. Para só parar daqui para frente, use o botão Encerrar (⊘).'
          : tx.installments > 1 ? `Todas as ${tx.installments} parcelas somem junto.` : 'Você pode desfazer logo em seguida.',
        confirm: 'Excluir',
        danger: true,
        emoji: '🗑️',
      });
      if (!ok) return;
      row.classList.add('removing');
      try {
        const deleted = await deleteTx(tx.id);
        settleFixed(); // a lista encolhe: garante que a barra inferior fique no lugar
        const parent = deleted.overrideOf && state.transactions.find((t) => t.id === deleted.overrideOf);
        if (parent && deleted.overrideYm) await skipMonth(parent.id, deleted.overrideYm, false);
        toast(`“${deleted.name}” excluído.`, {
          emoji: '🗑️',
          action: 'Desfazer',
          duration: 6000,
          onAction: () => createTx(deleted).then(() => (parent && deleted.overrideYm ? skipMonth(parent.id, deleted.overrideYm, true) : null)).then(() => toast('Lançamento restaurado!', { emoji: '↩️' })).catch(toastError),
        });
      } catch (err) {
        row.classList.remove('removing');
        toastError(err);
      }
    }
  });
}

/** Excluir uma conta mensal a partir de um mês: só aquele mês, dali em diante ou tudo. */
function deleteMonthly(tx, ym, row) {
  const start = monthlyStartYm(tx);
  const opts = [
    { key: 'mes', emoji: '📅', title: `Só ${monthLabel(ym)}`, text: 'Some só desse mês. Os outros continuam.' },
    ...(ym > start ? [{ key: 'diante', emoji: '⏭️', title: `De ${monthShort(ym)} em diante`, text: `${tx.kind === 'income' ? 'Para de entrar' : 'Para de cobrar'} a partir de ${monthShort(ym)}. Os meses anteriores ficam no histórico.` }] : []),
    { key: 'tudo', emoji: '🗑️', title: 'Todos os meses', text: 'Apaga tudo, inclusive os meses passados.', danger: true },
  ];
  const { root, close } = modal({
    title: `🗑️ Excluir “${esc(tx.name)}”`,
    size: 'sm',
    body: `<p class="small muted">Isso se repete todo mês. O que você quer excluir?</p>
      <div class="del-opts">${opts.map((o) => `<button type="button" class="del-opt ${o.danger ? 'danger' : ''}" data-del="${o.key}"><span>${o.emoji}</span><div><b>${esc(o.title)}</b><small>${esc(o.text)}</small></div></button>`).join('')}</div>`,
    foot: '<button class="btn btn-soft" data-close>Cancelar</button>',
  });
  root.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-del]');
    if (!b) return;
    close();
    row?.classList.add('removing');
    try {
      if (b.dataset.del === 'mes') {
        await skipMonth(tx.id, ym, true);
        toast(`“${tx.name}” excluído só de ${monthLabel(ym)}.`, { emoji: '📅', action: 'Desfazer', duration: 6000, onAction: () => skipMonth(tx.id, ym, false).then(() => toast('Mês restaurado!', { emoji: '↩️' })).catch(toastError) });
      } else if (b.dataset.del === 'diante') {
        const prevEnd = tx.endMonth || null;
        await updateTx(tx.id, { endMonth: addMonths(ym, -1) });
        toast(`“${tx.name}” para de cobrar a partir de ${monthShort(ym)}.`, { emoji: '⏭️', action: 'Desfazer', duration: 6000, onAction: () => updateTx(tx.id, { endMonth: prevEnd }).then(() => toast('Restaurado!', { emoji: '↩️' })).catch(toastError) });
      } else {
        const deleted = await deleteTx(tx.id);
        toast(`“${deleted.name}” excluído de todos os meses.`, { emoji: '🗑️', action: 'Desfazer', duration: 6000, onAction: () => createTx(deleted).then(() => toast('Lançamento restaurado!', { emoji: '↩️' })).catch(toastError) });
      }
    } catch (err) { row?.classList.remove('removing'); toastError(err); }
  });
}

/** Balãozinho de reações em cima do botão. */
function openReactions(tx, anchor) {
  document.querySelector('.rx-pop')?.remove();
  const pop = document.createElement('div');
  pop.className = 'rx-pop';
  pop.setAttribute('role', 'menu');
  pop.innerHTML = REACTIONS.map((e) => `<button type="button" role="menuitem" data-rx="${esc(e)}">${esc(e)}</button>`).join('');
  document.body.appendChild(pop);
  const r = anchor.getBoundingClientRect();
  const w = pop.offsetWidth;
  pop.style.left = `${Math.max(8, Math.min(window.innerWidth - w - 8, r.left + r.width / 2 - w / 2))}px`;
  pop.style.top = `${Math.max(8, r.top - pop.offsetHeight - 8)}px`;
  const close = () => { pop.remove(); document.removeEventListener('pointerdown', outside, true); };
  const outside = (e) => { if (!pop.contains(e.target)) close(); };
  setTimeout(() => document.addEventListener('pointerdown', outside, true), 0);
  pop.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-rx]');
    if (!b) return;
    close();
    sound('pop');
    try { await reactTx(tx.id, b.dataset.rx); } catch (err) { toastError(err); }
  });
}

setRowRenderer(txRow);

const WD_SHORT = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
/** Cabeçalho de um dia: selo de calendário, nome do dia (Hoje/Ontem) e saldo do dia. */
export function dayHeader(date, net = null) {
  const [y, m, d] = date.split('-').map(Number);
  const wd = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  const rel = date === state.today ? 'Hoje' : date === addDays(state.today, -1) ? 'Ontem' : date === addDays(state.today, 1) ? 'Amanhã' : '';
  const full = dateLabel(date, { weekday: true });
  const title = rel || full.charAt(0).toUpperCase() + full.slice(1);
  const sub = rel ? full : (y !== Number(state.today.slice(0, 4)) ? String(y) : '');
  const tone = net == null ? '' : net > 0 ? 'pos' : net < 0 ? 'neg' : '';
  return `<div class="tx-day${rel === 'Hoje' ? ' is-today' : ''}${date > state.today ? ' is-future' : ''}">
    <span class="d-badge" aria-hidden="true"><b>${d}</b><i>${WD_SHORT[wd]}</i></span>
    <span class="d-title"><b>${esc(title)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</span>
    ${net == null || net === 0 ? '' : `<span class="d-net num ${tone}">${net >= 0 ? '+' : '−'}${money(Math.abs(net))}</span>`}
  </div>`;
}

/**
 * Lista agrupada por dia: cabeçalho com a data e o saldo do dia, com espaço entre os dias.
 * @param items [{ tx, entry?, date, cents? }] já ordenados por data
 */
export function txDayList(items, { actions = true, total = true } = {}) {
  let html = '', cur = null, chunk = [];
  const flush = () => {
    if (!chunk.length) return;
    const net = chunk.reduce((s, it) => s + (it.tx.masked ? 0 : (it.tx.kind === 'income' ? 1 : -1) * (it.cents ?? it.entry?.cents ?? it.tx.amountCents)), 0);
    html += dayHeader(cur, total ? net : null)
      + chunk.map((it) => txRow(it.tx, it.entry || null, { actions })).join('');
    chunk = [];
  };
  for (const it of items) {
    if (it.date !== cur) { flush(); cur = it.date; }
    chunk.push(it);
  }
  flush();
  return html;
}
