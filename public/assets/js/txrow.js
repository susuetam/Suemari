// Linha de lançamento reutilizada no painel e no histórico + ações (editar, duplicar, pagar, excluir com desfazer).
import { state, category, method, ownerInfo, deleteTx, createTx, payTx, updateTx } from './store.js';
import { esc, money, dateLabel, dayNum, monthShort, ymOf, addMonths } from './fmt.js';
import { toast, toastError, confirmDialog, pointsPop, confetti } from './ui.js';
import { openTxForm } from './txform.js';
import { monthlyStartYm } from './domain.js';
import { avatarHtml, avatarText } from './avatars.js';

/** @param entry opcional: {cents, inst, n} quando a linha representa uma parcela */
export function txRow(tx, entry = null, { actions = true } = {}) {
  const c = category(tx.kind, tx.category);
  const o = ownerInfo(tx.owner);
  const isExp = tx.kind === 'expense';
  const tags = [];
  tags.push(`<span class="tag">${esc(c.label)}</span>`);
  const cardInfo = tx.card && state.catalog.CARDS.find((x) => x.key === tx.card);
  const mLabel = cardInfo ? `${method(tx.paymentMethod).label} ${cardInfo.label}` : tx.autoDay ? `${method(tx.paymentMethod).label} · todo dia ${tx.autoDay}` : method(tx.paymentMethod).label;
  if (isExp && tx.paymentMethod) tags.push(`<span class="tag ${tx.autoDay ? 'income' : ''}">${method(tx.paymentMethod).emoji} ${esc(mLabel)}</span>`);
  const monthlySub = tx.recurrence === 'mensal' && (tx.paymentMethod === 'credito' || !!tx.autoDay);
  if (monthlySub) tags.push(tx.endMonth ? `<span class="tag">⏹️ encerrada · última em ${monthShort(tx.endMonth)}</span>` : '<span class="tag lime">🔁 mensal</span>');
  if (tx.type === 'fixo' && !monthlySub) tags.push(`<span class="tag dark">📌 ${isExp ? 'Fixo' : 'Fixa'}</span>`);
  if (tx.precision === 'estimado') tags.push('<span class="tag warn">≈ estimado</span>');
  if (monthlySub) { /* já marcada como mensal */ } else if (entry && entry.n > 1) tags.push(`<span class="tag lime">parcela ${entry.inst}/${entry.n}</span>`);
  else if (tx.installments > 1) tags.push(`<span class="tag lime">${tx.installments}x</span>`);
  if (isExp && tx.dueDate) {
    if (tx.status === 'pendente') {
      const late = tx.dueDate < state.today;
      tags.push(`<span class="tag ${late ? 'bad' : 'warn'}">${late ? '⚠️ venceu' : '⏳ vence'} ${tx.type === 'fixo' ? `dia ${dayNum(tx.dueDate)}` : dateLabel(tx.dueDate)}</span>`);
    } else tags.push(`<span class="tag good">✓ pago${tx.paidOnTime ? ' em dia' : ''}</span>`);
  }
  if (tx.merchant) tags.push(`<span class="tag">🏪 ${esc(tx.merchant)}</span>`);

  const amount = entry ? entry.cents : tx.amountCents;
  const sub = monthlySub ? 'por mês' : entry && entry.n > 1 ? `de ${money(tx.amountCents)}` : '';
  return `
  <div class="tx" data-tx="${esc(tx.id)}">
    <div class="t-ico" aria-hidden="true">${c.emoji}<span class="avatar ${o.color}" title="${esc(o.name)}">${avatarHtml(o.avatar)}</span></div>
    <div class="t-main">
      <div class="t-name" title="${esc(tx.description || tx.name)}">${esc(tx.name)}</div>
      <div class="t-meta">${tags.join('')}</div>
    </div>
    <div class="t-amount num ${isExp ? '' : 'income'}">${isExp ? '−' : '+'}${money(amount)}<small>${esc(sub || o.name)}</small></div>
    ${actions ? `<div class="t-actions">
      ${isExp && tx.status === 'pendente' ? `<button class="icon-btn" data-act="pay" title="Marcar como pago" aria-label="Marcar ${esc(tx.name)} como pago">✅</button>` : ''}
      ${monthlySub ? (tx.endMonth
        ? `<button class="icon-btn" data-act="resume" title="Reativar assinatura" aria-label="Reativar ${esc(tx.name)}">▶️</button>`
        : `<button class="icon-btn" data-act="end" title="Encerrar assinatura" aria-label="Encerrar ${esc(tx.name)}">⏹️</button>`) : ''}
      <button class="icon-btn" data-act="edit" title="Editar" aria-label="Editar ${esc(tx.name)}">✏️</button>
      <button class="icon-btn" data-act="dup" title="Duplicar" aria-label="Duplicar ${esc(tx.name)}">⧉</button>
      <button class="icon-btn" data-act="del" title="Excluir" aria-label="Excluir ${esc(tx.name)}">🗑️</button>
    </div>` : ''}
  </div>`;
}

export async function payBill(tx, anchor) {
  try {
    const t = await payTx(tx.id, true);
    if (t.paidOnTime) {
      pointsPop('+5 pts', anchor);
      confetti({ count: 60 });
      toast(`${t.name} paga em dia! Pontualidade é tudo.`, { emoji: '⏰' });
    } else toast(`${t.name} marcada como paga.`, { emoji: '✅', action: 'Desfazer', onAction: () => payTx(t.id, false).catch(toastError) });
  } catch (err) {
    toastError(err);
  }
}

/** Delegação de eventos para listas de lançamentos. */
export function bindTxActions(container) {
  container.addEventListener('click', async (e) => {
    const btn = e.target.closest('[data-act]');
    if (!btn) return;
    const row = btn.closest('[data-tx]');
    const tx = state.transactions.find((t) => t.id === row?.dataset.tx);
    if (!tx) return;
    const act = btn.dataset.act;
    if (act === 'edit') return openTxForm({ tx });
    if (act === 'dup') return openTxForm({ tx, duplicate: true });
    if (act === 'pay') return payBill(tx, btn);
    if (act === 'end') {
      const start = monthlyStartYm(tx);
      const today = ymOf(state.today);
      const last = start > today ? start : today;
      const ok = await confirmDialog({
        title: `Encerrar “${tx.name}”?`,
        message: tx.autoDay
          ? `O desconto de ${monthShort(last)} continua valendo e ele some a partir de ${monthShort(addMonths(last, 1))}. Lembre de cancelar também no banco! Os meses anteriores ficam no histórico.`
          : `Ela continua na fatura de ${monthShort(last)} e some a partir de ${monthShort(addMonths(last, 1))}. Os meses anteriores ficam no histórico.`,
        confirm: tx.autoDay ? 'Encerrar desconto' : 'Encerrar assinatura',
        emoji: '⏹️',
      });
      if (!ok) return;
      try {
        await updateTx(tx.id, { endMonth: last });
        toast(`${tx.name} encerrada. Menos uma cobrança! 🎉`, { emoji: '⏹️', action: 'Desfazer', onAction: () => updateTx(tx.id, { endMonth: null }).catch(toastError) });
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
    if (act === 'del') {
      const ok = await confirmDialog({
        title: `Excluir “${tx.name}”?`,
        message: tx.recurrence === 'mensal'
          ? 'Some de TODOS os meses, inclusive os passados. Para só parar daqui para frente, use ⏹️ Encerrar.'
          : tx.installments > 1 ? `Todas as ${tx.installments} parcelas somem junto.` : 'Você pode desfazer logo em seguida.',
        confirm: 'Excluir',
        danger: true,
        emoji: '🗑️',
      });
      if (!ok) return;
      row.classList.add('removing');
      try {
        const deleted = await deleteTx(tx.id);
        toast(`“${deleted.name}” excluído.`, {
          emoji: '🗑️',
          action: 'Desfazer',
          duration: 6000,
          onAction: () => createTx(deleted).then(() => toast('Lançamento restaurado!', { emoji: '↩️' })).catch(toastError),
        });
      } catch (err) {
        row.classList.remove('removing');
        toastError(err);
      }
    }
  });
}
