// Linha de lançamento reutilizada no painel e no histórico + ações (editar, duplicar, pagar, excluir com desfazer).
import { state, category, method, ownerInfo, deleteTx, createTx, payTx } from './store.js';
import { esc, money, dateLabel, dayNum } from './fmt.js';
import { toast, toastError, confirmDialog, pointsPop, confetti } from './ui.js';
import { openTxForm } from './txform.js';
import { avatarHtml, avatarText } from './avatars.js';

/** @param entry opcional: {cents, inst, n} quando a linha representa uma parcela */
export function txRow(tx, entry = null, { actions = true } = {}) {
  const c = category(tx.kind, tx.category);
  const o = ownerInfo(tx.owner);
  const isExp = tx.kind === 'expense';
  const tags = [];
  tags.push(`<span class="tag">${esc(c.label)}</span>`);
  if (isExp && tx.paymentMethod) tags.push(`<span class="tag">${method(tx.paymentMethod).emoji} ${esc(method(tx.paymentMethod).label)}</span>`);
  if (tx.type === 'fixo') tags.push(`<span class="tag dark">📌 ${isExp ? 'Fixo' : 'Fixa'}</span>`);
  if (tx.precision === 'estimado') tags.push('<span class="tag warn">≈ estimado</span>');
  if (entry && entry.n > 1) tags.push(`<span class="tag lime">parcela ${entry.inst}/${entry.n}</span>`);
  else if (tx.installments > 1) tags.push(`<span class="tag lime">${tx.installments}x</span>`);
  if (isExp && tx.dueDate) {
    if (tx.status === 'pendente') {
      const late = tx.dueDate < state.today;
      tags.push(`<span class="tag ${late ? 'bad' : 'warn'}">${late ? '⚠️ venceu' : '⏳ vence'} ${tx.type === 'fixo' ? `dia ${dayNum(tx.dueDate)}` : dateLabel(tx.dueDate)}</span>`);
    } else tags.push(`<span class="tag good">✓ pago${tx.paidOnTime ? ' em dia' : ''}</span>`);
  }
  if (tx.merchant) tags.push(`<span class="tag">🏪 ${esc(tx.merchant)}</span>`);

  const amount = entry ? entry.cents : tx.amountCents;
  const sub = entry && entry.n > 1 ? `de ${money(tx.amountCents)}` : '';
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
    if (act === 'del') {
      const ok = await confirmDialog({
        title: `Excluir “${tx.name}”?`,
        message: tx.installments > 1 ? `Todas as ${tx.installments} parcelas somem junto.` : 'Você pode desfazer logo em seguida.',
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
